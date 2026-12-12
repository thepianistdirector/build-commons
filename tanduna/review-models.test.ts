import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { expect, it } from 'vitest';

const policy = readFileSync('.github/review-models.json', 'utf8');
const workflow = readFileSync('.github/workflows/review-bound.yml', 'utf8');
const script = workflow.split('          script: |\n')[1]!;
const astra = 'gpt-6.3-astra';
const previous = 'gpt-6.2-astra';
const opus = 'claude-opus-5-5';
const neon = 'gemini-4-neon';
const head = 'a'.repeat(40);
const base = 'b'.repeat(40);
const mergeBase = 'c'.repeat(40);
const built = (model: string, effort = 'high') => `Built-by: ${model}\nBuilt-by-effort: ${effort}`;

// Run the actual inline reader against synthetic events. All GitHub calls stay in memory.
async function check(body: string, reviewers: string[], overrides = {}, basePolicy = policy, options: {
  raw?: Record<number, string>;
  state?: 'open' | 'closed'; merged?: boolean; branchPolicy?: string; records?: Record<number, object>;
} = {}) {
  const user = { login: 'fixture' };
  const pr = { user, body, state: options.state ?? 'open', merged: options.merged ?? false, head: { sha: head }, base: { ref: 'main', sha: base } };
  const comments = reviewers.map((model, id) => {
    const record = {
      author_model: body.split('\n')[0]!.slice('Built-by: '.length),
      reviewer_model: model, effort: 'high', verdict: 'APPROVE', round: 1,
      head_sha: head, base_sha: mergeBase,
      pr_body_sha256: createHash('sha256').update(body.trim()).digest('hex'),
      ...(id === 0 ? overrides : {}), ...options.records?.[id]
    };
    return { id, user, body: '<!-- review-bound v1 -->\n```json\n' + (options.raw?.[id] ?? JSON.stringify(record)) + '\n```' };
  });
  const statuses: unknown[] = [];
  const repos = {
    compareCommitsWithBasehead({ basehead }: { basehead: string }) {
      if (basehead !== base + '...' + head) throw new Error('Unexpected comparison');
      return { data: { merge_base_commit: { sha: mergeBase } } };
    },
    getContent({ ref, path }: { ref: string; path: string }) {
      if (path !== '.github/review-models.json') throw new Error('Wrong policy path');
      if (ref === 'main') {
        const moving = options.branchPolicy ?? basePolicy;
        return { data: { content: Buffer.from(moving).toString('base64') } };
      }
      if (ref !== base) throw new Error('Wrong policy source');
      return { data: { content: Buffer.from(basePolicy).toString('base64') } };
    },
    createCommitStatus(status: unknown) { statuses.push(status); }
  };
  await runInNewContext('(async () => {\n' + script + '\n})()', {
    Buffer,
    require(name: string) {
      if (name !== 'crypto') throw new Error('Unexpected import');
      return { createHash };
    },
    core: { info() {}, setFailed() {} },
    context: { repo: { owner: user.login, repo: 'fixture' }, eventName: options.state === 'closed' ? 'issue_comment' : 'pull_request_target',
      payload: { pull_request: { number: 1 }, issue: { number: 1 } } },
    github: { rest: { repos, pulls: { get: () => ({ data: pr }) }, issues: {} }, paginate: () => comments }
  });
  if (options.state === 'closed') {
    expect(statuses).toHaveLength(0);
    return;
  }
  expect(statuses).toHaveLength(1);
  expect(statuses[0]).toMatchObject({ sha: head, context: 'review-bound' });
  return (statuses[0] as { state: string }).state;
}

it.each(['high', 'xhigh'])('accepts exact Astra attribution at %s effort in either role', async effort => {
  expect(JSON.parse(policy).models[astra]).toBe('openai');
  expect(await check(built(astra, effort), [opus, neon])).toBe('success');
  expect(await check(built(opus), [astra, neon], { effort })).toBe('success');
});

it.each([previous, 'gpt', 'gpt-6.3', 'gpt-6.3-astra-high', 'constructor'])(
  'rejects %s as a current author or reviewer', async model => {
    expect(await check(built(model), [opus, neon])).toBe('failure');
    expect(await check(built(opus), [model, neon])).toBe('failure');
  }
);

it.each(['low', 'medium', 'unknown', undefined])('rejects insufficient or missing Astra effort (%s)', async effort => {
  const author = effort ? built(astra, effort) : 'Built-by: ' + astra;
  expect(await check(author, [opus, neon])).toBe('failure');
  expect(await check(built(opus), [astra, neon], { effort })).toBe('failure');
});

it('requires two different families outside the author family', async () => {
  expect(await check(built(astra), [astra, neon])).toBe('failure');
  expect(await check(built(astra), [neon, neon + '-high'])).toBe('failure');
  expect(await check(built(opus), [astra, neon + '-medium'])).toBe('success');
});

it('binds the author, head, merge base and body without reinterpreting old records', async () => {
  for (const change of [{ author_model: previous }, { head_sha: base }, { base_sha: base },
    { pr_body_sha256: 'stale' }, { reviewer_model: [opus] }]) {
    expect(await check(built(astra), [opus, neon], change)).toBe('failure');
  }
  const historical = JSON.stringify({ models: { [previous]: 'openai', [opus]: 'anthropic', [neon]: 'google' } });
  expect(await check('Built-by: ' + previous, [opus, neon], {}, historical)).toBe('success');
  expect(await check(built(astra), [opus, neon], {}, historical)).toBe('failure');
});

it('rejects conflicting author declarations and ambiguous effort evidence', async () => {
  const author = built(astra);
  expect(await check(author + '\nBuilt-by: ' + previous, [opus, neon])).toBe('failure');
  expect(await check(author + '\nBuilt-by-effort: low', [opus, neon])).toBe('failure');
  expect(await check(built(opus), [astra, neon], { effort: ['high'] })).toBe('failure');
});

it.each([true, false])('never posts a new status on a closed PR (merged=%s)', async merged => {
  await check('Built-by: ' + previous, [opus, neon], {}, policy, { state: 'closed', merged });
});

it('uses the captured base SHA even when main has moved to the other policy', async () => {
  const old = policy.replace(astra, previous);
  expect(await check(built(astra), [opus, neon], {}, policy, { branchPolicy: old })).toBe('success');
  expect(await check(built(astra), [opus, neon], {}, old, { branchPolicy: policy })).toBe('failure');
});

it('honors a later bound objection and requires a qualifying reapproval', async () => {
  const objection = { verdict: 'CHANGES', effort: 'medium', round: 2 };
  const assess = (later: object[], first: object = objection) => check(built(opus),
    [astra, neon, astra, ...later.map(() => astra)], {}, policy, {
      records: { 2: first, ...Object.fromEntries(later.map((value, i) => [i + 3, value])) }
    });
  expect(await assess([])).toBe('failure');
  expect(await assess([{ effort: 'low', round: 3 }])).toBe('failure');
  expect(await assess([{ effort: 'high', round: 3 }])).toBe('success');
  expect(await assess([], { ...objection, head_sha: base })).toBe('success');
});

it.each(['null', 'true', '[]', '"text"', '0', '{'])(
  'reports an explicit status when the record is malformed (%s)', async raw => {
    expect(await check(built(astra), [opus, neon], {}, policy, { raw: { 0: raw } })).toBe('failure');
    expect(await check(built(astra), [opus, neon, opus], {}, policy, { raw: { 0: raw } })).toBe('success');
  }
);

it('reports a status without coercing malformed evidence fields to strings', async () => {
  for (const field of ['author_model', 'reviewer_model', 'verdict']) {
    expect(await check(built(astra), [opus, neon], { [field]: { toString: null } })).toBe('failure');
  }
});
