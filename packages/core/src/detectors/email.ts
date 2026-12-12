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
        // Strip a single-quoted assignment or a known field label. An
        // unquoted equals sign can be part of the address itself.
        const assignment = text[end] === "'" ? /^[\w$]+='/.exec(local) : null;
        const prefix = assignment ?? /^(?:(?:contact|email)=|\/\/)/i.exec(local);
        if (prefix) start += prefix[0].length;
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

      // A shared label in a chain like a@b.example.org@example.com is
      // sensitive on both sides. Cover the union rather than truncating it.
      const previous = findings.at(-1);
      if (previous && previous.end > start) {
        previous.start = Math.min(previous.start, start);
        previous.end = end;
      } else findings.push({ category: 'emailsRedacted', start, end });
    }
    return findings;
  }
};
