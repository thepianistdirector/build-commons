import type { Detector, DetectorFinding } from './types.js';

// Scan outwards from each @. This avoids repeatedly retrying a long local
// part at every offset in a file that has no address at all.
export const emailDetector: Detector = {
  id: 'email',
  category: 'emailsRedacted',
  detect(text) {
    const findings: DetectorFinding[] = [];
    const domain = /(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:xn--[a-z0-9-]{1,58}[a-z0-9]|[a-z]{2,63})(?![a-z0-9])/iy;
    for (const { index: at } of text.matchAll(/@/g)) {
      domain.lastIndex = at + 1;
      if (!domain.test(text)) continue;
      const end = domain.lastIndex;
      // Quotes immediately before @ belong to a quoted local part. Limit
      // lookback to the maximum local-part length and stay on this line.
      const quoted = text[at - 1] === '"'
        ? /"(?:[^"\\\r\n]|\\[^\r\n])*"$/.exec(text.slice(Math.max(0, at - 64), at))
        : null;
      let start = at;
      if (quoted) {
        start -= quoted[0].length;
      } else {
        while (start > 0 && /[\p{L}\p{N}.!#$%&'*+\/=?^_`{|}~-]/u.test(text[start - 1]!)) start--;
        const local = text.slice(start, at);
        if (local.startsWith('//') && /ssh:$/i.test(text.slice(Math.max(0, start - 4), start))) continue;
        // The opening string delimiter may follow a property or an index.
        // Keep punctuation inside the value, including apostrophes and equals.
        const assignment = text[end] === "'" && !local.startsWith("'") ? local.indexOf("='") : -1;
        if (assignment >= 0) start += assignment + 2;
        else start += /^(?:(?:contact|email)=|\/\/)/i.exec(local)?.[0].length ?? 0;
        for (const marker of ['__', '**', '`']) {
          if (text.startsWith(marker, start) && text.startsWith(marker, end)) {
            start += marker.length;
            break;
          }
        }
        while (start < at && /[.']/.test(text[start]!)) start++;
        if (start === at) continue;
      }

      // Leave SSH URLs and scp-style Git remotes to the network detector.
      const suffix = text.slice(end, end + 256);
      if (/^:[^\s/]+\/\S+/.test(suffix) &&
          (text.slice(start, at) === 'git' || /\.git\b/.test(suffix.split(/\s/, 1)[0]!))) continue;

      // A quoted local part can enclose several earlier matches. The
      // domain ends advance monotonically, but the start can move back.
      while (findings.length && findings.at(-1)!.end > start) {
        start = Math.min(start, findings.pop()!.start);
      }
      findings.push({ category: 'emailsRedacted', start, end });
    }
    return findings;
  }
};
