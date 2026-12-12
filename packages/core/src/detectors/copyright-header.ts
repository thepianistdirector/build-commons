import type { Detector, DetectorFinding } from './types.js';

const commentPrefix = /^\s*(?:(?:\/[/*]+|\*+|#+|--|<!--)\s*)?/;
const ownership = /^(?:copyright\s*(?:\(c\)|©|\d{4}\b)|©|@author\b|\(c\)\s*\d{4}\b|__author__\s*=|(?:authors?|maintainer|spdx-filecopyrighttext)\s*:)/i;

export const copyrightHeaderDetector: Detector = {
  id: 'copyright-header',
  category: 'copyrightHeadersRedacted',
  detect(text) {
    const findings: DetectorFinding[] = [];
    for (const { 0: line, index: start } of text.matchAll(/[^\r\n\u2028\u2029]+/g)) {
      if (ownership.test(line.replace(commentPrefix, ''))) {
        findings.push({ category: 'copyrightHeadersRedacted', start, end: start + line.length });
      }
    }
    return findings;
  }
};
