import { generateKeyPairSync, sign, verify, type KeyObject } from 'node:crypto';
import { parseLesson, replayLesson, type Lesson } from '@build-commons/core';
import { hashDeletionToken, verifyDeletionTokenHash } from './index.js';

// A bad sequence invalidates only its own signed receipt. Do not round a
// fractional token into a valid sequence before signature verification.
export function parseReceiptDocument(text: string): unknown {
  return JSON.parse(text, (_key, value: unknown, context?: { source?: string }) => {
    if (typeof value === 'number' && (!Number.isSafeInteger(value) || context?.source !== String(value))) {
      return null;
    }
    return value;
  });
}

type Order = Lesson['order'];
type Event =
  | { sequence: 1; kind: 'release'; lesson: Lesson }
  | { sequence: 2; kind: 'challenge'; order: Order }
  | { sequence: 3; kind: 'correct'; lesson: Lesson }
  | { sequence: 4; kind: 'withdraw' };

export interface Notice {
  event: Event;
  signature: string;
}

type State =
  | { sequence: 0; state: 'empty' }
  | { sequence: 1 | 3; state: 'active'; version: 1 | 2; lesson: Lesson }
  | { sequence: 2; state: 'quarantined'; target: Lesson; proof: ReturnType<typeof replayLesson> }
  | { sequence: 4; state: 'withdrawn' };

function valid(lesson: Lesson) {
  return ['distinct', 'tie', 'across-pages'].every(fixture =>
    replayLesson({ ...lesson, fixture }).verdict === 'pass');
}

// Each lesson has one pinned signer. A challenge disputes the transfer, not
// the original sort. Hide the candidate conservatively until it is corrected.
function advance(previous: State, event: Event): State {
  if (previous.sequence < 4 && event.kind === 'withdraw' && event.sequence === 4) {
    return { sequence: 4, state: 'withdrawn' };
  }
  if (previous.sequence === 0 && event.kind === 'release' && event.sequence === 1) {
    const lesson = parseLesson(event.lesson);
    if (valid(lesson)) return { sequence: 1, state: 'active', version: 1, lesson };
  }
  if (previous.sequence === 1 && event.kind === 'challenge' && event.sequence === 2) {
    const target = parseLesson({ ...previous.lesson, order: event.order });
    const proof = replayLesson({ ...target, fixture: 'tie' });
    if (proof.reason === 'row-mismatch') return { sequence: 2, state: 'quarantined', target, proof };
  }
  if (previous.sequence === 2 && event.kind === 'correct' && event.sequence === 3) {
    const lesson = parseLesson(event.lesson);
    if (lesson.order === previous.target.order && lesson.fixture === previous.target.fixture && valid(lesson)) {
      return { sequence: 3, state: 'active', version: 2, lesson };
    }
  }
  throw new Error('Invalid lesson transition');
}

function bytes(event: Event) {
  return Buffer.from('commons.lesson-notice/1\n' + JSON.stringify(event));
}

/** Local issuer for one consented synthetic lesson. Never send the deletion key to a mirror. */
export function issueLesson(input: unknown, deletionKey: string) {
  if (!/^[a-f0-9]{64}$/.test(deletionKey)) throw new Error('Invalid key');
  const digest = hashDeletionToken(deletionKey);
  const { publicKey, privateKey } = generateKeyPairSync('ed25519');
  let state: State = { sequence: 0, state: 'empty' };
  function issue(event: Event): Notice {
    const next = advance(state, event);
    const signature = sign(null, bytes(event), privateKey).toString('hex');
    state = next;
    return { event, signature };
  }
  let initial: Notice | undefined = issue({ sequence: 1, kind: 'release', lesson: parseLesson(input) });
  return {
    publicKey,
    get release() {
      if (!initial) throw new Error('Release no longer active');
      return structuredClone(initial);
    },
    challenge(order: Order) {
      const notice = issue({ sequence: 2, kind: 'challenge', order });
      initial = undefined;
      return notice;
    },
    correct(lesson: unknown) {
      return issue({ sequence: 3, kind: 'correct', lesson: parseLesson(lesson) });
    },
    withdraw(key: string) {
      if (!verifyDeletionTokenHash(key, digest)) throw new Error('Invalid withdrawal');
      const notice = issue({ sequence: 4, kind: 'withdraw' });
      initial = undefined;
      return notice;
    }
  };
}

function isNotice(input: unknown): input is Notice {
  if (typeof input !== 'object' || !input || Object.keys(input).length !== 2) return false;
  if (!('event' in input) || !('signature' in input)) return false;
  const { event, signature } = input;
  if (typeof signature !== 'string' || !/^[a-f0-9]{128}$/.test(signature)) return false;
  if (typeof event !== 'object' || !event || !('kind' in event) || !('sequence' in event)) return false;
  const fields = Object.keys(event).length;
  switch (event.kind) {
    case 'release': case 'correct': return fields === 3 && 'lesson' in event;
    case 'challenge': return fields === 3 && 'order' in event;
    case 'withdraw': return fields === 2;
    default: return false;
  }
}

/** An independent in-memory replica. Every receipt is checked locally.
 * Discarded epochs cannot be recovered after process exit. A new replica
 * needs a fresh trusted checkpoint before being made available.
 */
export function createLessonMirror(publicKey: KeyObject) {
  let state: State = { sequence: 0, state: 'empty' };
  return {
    accept(input: unknown) {
      try {
        if (!isNotice(input)) return false;
        const { event, signature } = input;
        if (!verify(null, bytes(event), publicKey, Buffer.from(signature, 'hex'))) return false;
        state = advance(state, event);
        return true;
      } catch {
        return false;
      }
    },
    get(version: number) {
      return state.state === 'active' && state.version === version ? structuredClone(state.lesson) : null;
    },
    search(order: Order) {
      if (state.state !== 'active' || state.lesson.order !== order) return [];
      return [{ version: state.version, lesson: structuredClone(state.lesson) }];
    },
    status() {
      const { sequence, state: phase } = state;
      if (state.state === 'quarantined') return { sequence, state: phase, proof: structuredClone(state.proof) };
      return { sequence, state: phase };
    }
  };
}
