import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, it } from 'vitest';

const { preflight } = createRequire(import.meta.url)('../.github/review-preflight.cjs');
const repo = 'thepianistdirector/build-commons';
const path = '.github/workflows/review-bound.yml';
const head = 'a'.repeat(40);
const tip = 'b'.repeat(40);
const author = 'gpt-6.3-astra';
const opus = 'claude-opus-5-5';
const neon = 'gemini-4-neon';
const args = ['41', author + '@high', opus + '@high', neon + '@high'];
const pr = { head: { sha: head }, state: 'open', number: 41, locked: false, user: { id: 7 },
  body: 'Built-by: ' + author + '\nBuilt-by-effort: high' };
const url = 'https://github.com/' + repo + '/actions/runs/15';
const status = { state: 'failure', creator: { login: 'github-actions[bot]' }, context: 'review-bound',
  target_url: url, description: 'Need two independent cross-family approvals on this head' };
const run = { path, head_sha: tip, event: 'workflow_run', status: 'completed', conclusion: 'failure', workflow_id: 10 };
function read(changes: Record<string, unknown> = {}) {
  const api: Record<string, unknown> = {
    user: { id: 7 }, ['repos/' + repo]: { owner: { id: 7 }, default_branch: 'main', permissions: { push: true } },
    'branches/main': { commit: { sha: tip } }, 'pulls/41': pr, 'issues/41/comments?per_page=1': [],
    'actions/workflows/review-bound.yml': { id: 10, path, state: 'active' },
    ['commits/' + head + '/statuses?per_page=100']: [status], 'actions/runs/15': run, ...changes
  };
  return (route: string) => {
    const key = route.replace('repos/' + repo + '/', '');
    if (Object.hasOwn(api, key)) return api[key];
    if (key.startsWith('contents/') && key.endsWith('?ref=' + tip)) {
      return { content: readFileSync(key.slice(9).split('?')[0]!).toString('base64') };
    }
    throw new Error('Unexpected request ' + key);
  };
}

it('requires an installed reader, live status and owner receipt path before spending a round', () => {
  expect(preflight(args, read())).toBe(head);
  for (const change of [
    { user: { id: 8 } }, { 'pulls/41': { ...pr, locked: true } },
    { 'issues/41/comments?per_page=1': null },
    { 'actions/workflows/review-bound.yml': { path, state: 'disabled' } },
    { ['contents/' + path + '?ref=' + tip]: { content: '' } },
    { ['commits/' + head + '/statuses?per_page=100']: [] },
    { ['commits/' + head + '/statuses?per_page=100']: [{ ...status, target_url: url + '/other' }] },
    { 'actions/runs/15': { ...run, conclusion: 'startup_failure' } },
    { 'actions/runs/15': { ...run, path: '.github/workflows/ci.yml' } }
  ]) expect(() => preflight(args, read(change))).toThrow();
});

it('blocks aliases, low effort, self-review, duplicate families and partial plans', () => {
  for (const plan of [args.slice(0, 3), [...args.slice(0, 3), opus + '@high'],
    [...args.slice(0, 3), author + '@high'], [...args.slice(0, 3), neon + '@low'],
    ['41', 'codex@high', ...args.slice(2)], ['41', author + '@xhigh', ...args.slice(2)]]) {
    expect(() => preflight(plan, read())).toThrow();
  }
});

it('checks external contributors separately from registered model authors', () => {
  const external = { ...pr, user: { id: 9 }, body: 'An external contribution' };
  const plan = ['41', 'external', opus + '@high', neon + '@high'];
  expect(preflight(plan, read({ 'pulls/41': external }))).toBe(head);
  expect(() => preflight(plan, read())).toThrow();
  expect(() => preflight(plan, read({ 'pulls/41': { ...external, user: { id: 7 } } }))).toThrow();
  expect(() => preflight(['41','external',opus+'@high',opus+'@high'], read({ 'pulls/41': external }))).toThrow();
  expect(() => preflight([...args.slice(0, 3), neon + '-medium@high'], read())).toThrow();
  expect(() => preflight([...args.slice(0, 3), neon + '-medium@medium'], read())).toThrow();
});
