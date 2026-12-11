import { expect, it } from 'vitest';
import { emailDetector } from '../../src/detectors/email.js';
import { expectDetectorContract, spanOf } from './helpers.js';

it('locates email spans without retaining names or swallowing quotes', () => {
  expect(emailDetector).toMatchObject({ id: 'email', category: 'emailsRedacted' });
  const examples = [
    ['dev@example.com', 'dev@example.com'],
    ['📄 by test+draft@example.org.', 'test+draft@example.org'],
    ['// <first.last@sub.example.com>', 'first.last@sub.example.com'],
    ['let x = "owner@example.org"', 'owner@example.org'],
    ["to: 'one_two@example.com'", 'one_two@example.com'],
    ['mailto:x-1@EXAMPLE.ORG?subject=test', 'x-1@EXAMPLE.ORG'],
    ["o'canary@example.org", "o'canary@example.org"],
    ['one@example.com,two@example.org', 'one@example.com', 'two@example.org'],
    ['x@example.org:docs/readme', 'x@example.org'],
    ['a@b.example.org@example.com', 'a@b.example.org@example.com'],
    ['contact=sample@example.com', 'sample@example.com']
  ] as const;
  expectDetectorContract(emailDetector, {
    positive: examples.map(([text, ...matches]) => ({
      text, spans: matches.map(match => spanOf(text, match))
    })),
    negative: [
      '@types/node', '@Injectable()', 'user@host', 'git@example.com:org/repo.git',
      'ssh://user@example.org/project.git', 'not@', '@example.com', 'name@single',
      'a'.repeat(65_536), 'x@-bad.example.org'
    ]
  });
});
