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

it.each([
  ['"a@example.org b@example.com"@example.com', '"a@example.org b@example.com"@example.com'],
  ["settings.recipient='dev@example.com'", 'dev@example.com'],
  ["settings['recipient']='dev@example.org'", 'dev@example.org'],
  ["settings.to='o'canary=tag@example.org'", "o'canary=tag@example.org"],
  ["'first='last@example.com'", "first='last@example.com"],
  ["const recipient='dev@example.com'", 'dev@example.com'],
  ["let dst='first=last@example.org'", 'first=last@example.org'],
  ['"first last"@example.org', '"first last"@example.org'],
  ['to: "first\\"last"@example.org', '"first\\"last"@example.org'],
  ['EMAIL=dev@example.com', 'dev@example.com'],
  ['//dev@example.com', 'dev@example.com'],
  ['first&last@example.org', 'first&last@example.org'],
  ['dev@example.com_', 'dev@example.com'],
  ['dev@example.com-old', 'dev@example.com'],
  ['__dev@example.org__', 'dev@example.org'],
  ['**first!two#three$four@example.com**', 'first!two#three$four@example.com'],
  ['dev@xn--p1ai.example.org', 'dev@xn--p1ai.example.org'],
  ["first='last@example.org", "first='last@example.org"],
  ['first=last@example.org', 'first=last@example.org'],
  ['x*/?^{}|~`y@example.com', 'x*/?^{}|~`y@example.com']
])('covers the full address in %s', (text, address) => {
  expectDetectorContract(emailDetector, {
    positive: [{ text, spans: [spanOf(text, address)] }], negative: []
  });
});
