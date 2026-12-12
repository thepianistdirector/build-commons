import { createPublicKey } from 'node:crypto';
import { constants, mkdir, open, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { frameLessonData, parseIntegerDocument } from '@build-commons/core';
import { createLessonMirror, type issueLesson } from './lesson-mirror.js';

type Issuer = ReturnType<typeof issueLesson>;
type Receipt = Issuer['release'];

export function createReference(issuer: Issuer) {
  return {
    format: 'commons.reference/1',
    spki: issuer.publicKey.export({ format: 'der', type: 'spki' }).toString('base64'),
    release: issuer.release
  };
}

function record(input: unknown): input is Record<string, unknown> {
  return typeof input === 'object' && input !== null && !Array.isArray(input);
}

function kind(receipt: unknown, expected: string) {
  return record(receipt) && record(receipt.event) && receipt.event.kind === expected;
}

/** The pin must come from the trusted local copy, never the bulletin.
 * Absence of a valid correction cannot prove that an old copy is current.
 */
export function checkOffline(reference: unknown, bulletin?: unknown) {
  if (!record(reference) || reference.format !== 'commons.reference/1' ||
      typeof reference.spki !== 'string' || !/^[A-Za-z0-9+/]{59}=$/.test(reference.spki)) {
    throw new Error('Invalid reference');
  }
  const signer = createPublicKey({ key: Buffer.from(reference.spki, 'base64'), format: 'der', type: 'spki' });
  const mirror = createLessonMirror(signer);
  if (signer.asymmetricKeyType !== 'ed25519' || !kind(reference.release, 'release') ||
      !mirror.accept(reference.release)) throw new Error('Invalid reference');

  if (!record(bulletin)) return { status: 'unknown' };
  const proof = kind(bulletin.challenge, 'challenge') && mirror.accept(bulletin.challenge)
    ? mirror.status().proof : undefined;
  if (kind(bulletin.withdrawal, 'withdraw') && mirror.accept(bulletin.withdrawal)) {
    return proof ? { status: 'withdrawn', proof } : { status: 'withdrawn' };
  }
  return proof ? { status: 'disputed', proof } : { status: 'unknown' };
}

export function writeArchive(directory: string) {
  const save = (name: string, data: object) =>
    writeFile(join(directory, name), JSON.stringify(data, null, 2) + '\n', { flag: 'wx', mode: 0o600 });
  return {
    async saveReference(reference: ReturnType<typeof createReference>) {
      await mkdir(directory, { mode: 0o700 });
      await save('reference.json', reference);
    },
    async saveBulletin(challenge: Receipt | undefined, withdrawal: Receipt) {
      await save('bulletin.json', { challenge, withdrawal });
    }
  };
}

// A bad sequence invalidates only its own signed receipt. Do not round a
// fractional token into a valid sequence before signature verification.
function parseBulletin(text: string): unknown {
  return JSON.parse(text, (_key, value: unknown, context?: { source?: string }) => {
    if (typeof value === 'number' && (!Number.isSafeInteger(value) || context?.source !== String(value))) {
      return null;
    }
    return value;
  });
}

export function readLocalDocument(path: string) {
  return readDocument(path, parseIntegerDocument);
}

async function readDocument(path: string, parse: (text: string) => unknown) {
  const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK | constants.O_NOFOLLOW);
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > 4096) throw new Error();
    const buffer = Buffer.alloc(4097);
    const { bytesRead } = await file.read(buffer);
    if (bytesRead !== stat.size) throw new Error();
    return parse(new TextDecoder('utf-8', { fatal: true }).decode(buffer.subarray(0, bytesRead)));
  } finally {
    await file.close();
  }
}

async function main() {
  const [reference, bulletin, ...extra] = process.argv.slice(2);
  if (!reference || extra.length) throw new Error();
  const trusted = await readLocalDocument(reference);
  const result = checkOffline(trusted, bulletin ? await readDocument(bulletin, parseBulletin) : undefined);
  console.log(frameLessonData(result));
  console.log('Do not reuse this copy without a fresh verification. No network check was made.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => {
    console.error('Cannot verify this reference. Status unknown.');
    process.exitCode = 2;
  });
}
