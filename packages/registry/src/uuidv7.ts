import { randomBytes } from 'node:crypto';

let lastTimestamp = -1;
let sequence = 0n;
const lowMask = (1n << 62n) - 1n;

/** RFC 9562 §5.7. IDs expose milliseconds and ordering, never ownership.
 * They are public identifiers and must not be used as capabilities.
 */
export function uuidv7(now = Date.now, random: (size: number) => Uint8Array = randomBytes): string {
  const ms = now();
  if (!Number.isSafeInteger(ms) || ms < 0 || ms >= 2 ** 48) throw new RangeError('Invalid UUID time');

  if (ms !== lastTimestamp) {
    const seed = random(10);
    if (seed.length !== 10) throw new RangeError('Invalid UUID seed length');
    // Reserve the high bit for counter rollover within this millisecond.
    sequence = BigInt('0x' + Buffer.from(seed).toString('hex')) & ((1n << 73n) - 1n);
    lastTimestamp = ms;
  } else {
    sequence += 1n;
    if (sequence >= 1n << 74n) throw new RangeError('UUID counter exhausted');
  }

  const bits = (BigInt(ms) << 80n) | (7n << 76n) | ((sequence >> 62n) << 64n)
    | (2n << 62n) | (sequence & lowMask);
  const hex = bits.toString(16).padStart(32, '0');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}
