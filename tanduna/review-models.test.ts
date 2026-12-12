import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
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
const trusted = 'd'.repeat(40);
const history = ['1', '2', '3'].map(value => value.repeat(40));
const fixture = createRequire(import.meta.url);
const built = (model: string, effort = 'high') => `Built-by: ${model}\nBuilt-by-effort: ${effort}`;

// Run the actual inline reader against synthetic events. All GitHub calls stay in memory.
async function check(body: string, reviewers: string[], overrides = {}, basePolicy = policy, options: {
  raw?: Record<number, string>; untrusted?: number; run?: boolean; changed?: boolean;
  description?: RegExp; target?: string; unrelated?: boolean; staleHistory?: boolean;
  verifiedRun?: boolean; wrongParent?: boolean; edited?: number; closedAfter?: boolean; duplicate?: boolean;
  state?: 'open' | 'closed'; merged?: boolean; branchPolicy?: string; records?: Record<number, object>;
} = {}) {
  const user = { login: 'fixture', id: 42 };
  const pr = { number: 1, user, body, state: options.state ?? 'open', merged: options.merged ?? false, head: { sha: head }, base: { ref: options.target ?? 'main', sha: options.target ? base : trusted, repo: { full_name: 'fixture/fixture' } } };
  const comments = reviewers.map((model, id) => {
    const record = {
      author_model: body.split('\n')[0]!.slice('Built-by: '.length),
      author_effort: body.match(/^Built-by-effort: (.+)$/m)?.[1], reviewer_model: model, effort: 'high', verdict: 'APPROVE', round: 1,
      head_sha: head, base_sha: mergeBase,
      pr_body_sha256: createHash('sha256').update(body.trim()).digest('hex'),
      ...(id === 0 ? overrides : {}), ...options.records?.[id]
    };
    return { id: id + 1, created_at: '2026-12-11T11:00:00Z',
      updated_at: options.edited === id ? '2026-12-11T12:00:00Z' : '2026-12-11T11:00:00Z', user: id === options.untrusted ? { ...user, id: 99 } : user, body: '<!-- review-bound v1 -->\n```json\n' + (options.raw?.[id] ?? JSON.stringify(record)) + '\n```' };
  });
  const statuses: unknown[] = [];
  const repos = {
    getCommit() { return { data: { sha: head, parents: [{ sha: options.wrongParent ? base : history[2] }] } }; },
    getBranch({ branch }: { branch: string }) {
      return { data: { commit: { sha: branch === 'main' ? trusted : base } } };
    },
    compareCommitsWithBasehead({ basehead }: { basehead: string }) {
      const [left, right] = basehead.split('...');
      if (history.includes(left!)) {
        const valid = !options.staleHistory && history.indexOf(left!) < [...history, head].indexOf(right!);
        return { data: { status: valid ? 'ahead' : 'diverged', merge_base_commit: { sha: valid ? left : base } } };
      }
      if (left !== (options.target ? base : trusted) || ![head, ...history].includes(right!)) {
        throw new Error('Unexpected comparison');
      }
      return { data: { merge_base_commit: { sha: mergeBase } } };
    },
    getContent({ ref, path }: { ref: string; path: string }) {
      if (path !== '.github/review-models.json') throw new Error('Wrong policy path');
      if (ref === 'main') {
        const moving = options.branchPolicy ?? basePolicy;
        return { data: { content: Buffer.from(moving).toString('base64') } };
      }
      if (ref !== trusted) throw new Error('Wrong policy source');
      return { data: { content: Buffer.from(basePolicy).toString('base64') } };
    },
    createCommitStatus(status: unknown) { statuses.push(status); }
  };
  let reads = 0;
  const pulls = {
    list() {},
    get() {
      const again = reads++ > 0;
      return { data: { ...pr, ...(again && options.changed ? { body: 'changed' } : {}),
        ...(again && options.closedAfter ? { state: 'closed' } : {}) } };
    }
  };
  const issues = { listComments() {} };
  await runInNewContext('(async () => {\n' + script + '\n})()', {
    Buffer,
    require(name: string) {
      if (name === 'crypto') return { createHash };
      if (name === './.github/review-bound.cjs') return fixture('../.github/review-bound.cjs');
      throw new Error('Unexpected import');
    },
    core: { info() {}, setFailed() {} },
    context: { sha: trusted, runId: 100, repo: { owner: user.login, repo: 'fixture' },
      eventName: options.run ? 'workflow_run' : 'issue_comment',
      payload: { repository: { default_branch: 'main', owner: user },
        workflow_run: { event: 'pull_request', head_sha: options.unrelated ? base : head },
        issue: { number: 1, pull_request: {} } } },
    github: { rest: { repos, pulls, issues, actions: {
      getWorkflowRun: () => ({ data: { id: 123, path: '.github/workflows/ci.yml', head_sha: head,
        event: 'pull_request', status: 'completed', conclusion: options.verifiedRun ? 'success' : 'failure',
        head_repository: { full_name: 'fixture/fixture' }, pull_requests: [{ number: 1 }] } })
    } }, paginate: (endpoint: unknown) =>
      endpoint === pulls.list ? (options.duplicate ? [pr, { ...pr, number: 2 }] : [pr]) : comments }
  });
  if (options.state === 'closed' || options.unrelated || options.closedAfter) {
    expect(statuses).toHaveLength(0);
    return;
  }
  if (options.description) expect((statuses[0] as { description: string }).description).toMatch(options.description);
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
  expect(await check(built(opus), [astra, neon + '-high'])).toBe('success');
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

it('loads policy from the immutable default revision, never a candidate branch', async () => {
  const old = policy.replace(astra, previous);
  expect(await check(built(astra), [opus, neon], {}, policy, { target: 'topic', branchPolicy: old })).toBe('success');
  expect(await check(built(astra), [opus, neon], {}, old, { target: 'topic', branchPolicy: policy })).toBe('failure');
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

it('uses a default-branch consumer and an unprivileged edit notification', () => {
  expect(workflow).not.toContain('pull_request_target');
  expect(workflow).toContain('workflow_run:');
  expect(workflow).toContain('issue_comment:');
  expect(workflow).toContain('ref: ${{ github.sha }}');
  expect(workflow).not.toMatch(/download-artifact|head_ref|head_sha|npm (ci|test)/);
  const edits = readFileSync('.github/workflows/review-metadata.yml', 'utf8');
  expect(edits).toContain('types: [edited]');
  expect(edits).toContain('permissions: {}');
  expect(edits).not.toMatch(/checkout|script:|write/);
});

it('binds notifications to live open PRs and refuses ambiguous heads or changed metadata', async () => {
  expect(await check(built(astra), [opus, neon], {}, policy, { run: true })).toBe('success');
  await check(built(astra), [opus, neon], {}, policy, { run: true, unrelated: true });
  await check(built(astra), [opus, neon], {}, policy, { closedAfter: true });
  for (const options of [{ changed: true }, { duplicate: true }, { untrusted: 1 }]) {
    expect(await check(built(astra), [opus, neon], {}, policy, options)).toBe('failure');
  }
});

it('never treats a body, a self-review or ambiguous evidence as authorization', async () => {
  expect(await check(built(astra) + '\nGrouped review evidence\nAPPROVE', [])).toBe('failure');
  expect(await check('Built-by: codex', [opus, neon])).toBe('failure');
  for (const record of [{ round: 4 }, { round: 1.5 }, { author_effort: 'low' },
    { effort: 'low' }, { reviewer_model: astra }, { author_model: undefined }]) {
    expect(await check(built(astra), [opus, neon], record)).toBe('failure');
  }
});

function correction() {
  const records: Record<number, Record<string, unknown>> = {};
  for (const [i, sha] of history.entries()) {
    records[2*i] = { round: i+1, head_sha: sha, verdict: i === 0 ? 'CHANGES' : 'NEEDS_EVIDENCE', findings: ['F1'] };
    records[2*i+1] = { round: i+1, head_sha: sha, verdict: 'FINDINGS', findings: ['F2'] };
  }
  records[6] = {
    verdict: 'BUILDER_FIXED', reviewer_model: undefined, round: 3, evidence_sha256: 'e'.repeat(64),
    rounds: history.map((head_sha, i) => ({ round: i+1, head_sha, base_sha: mergeBase,
      technical: 2*i+1, supplementary: 2*i+2 })),
    fixes: ['F1', 'F2'].map(id => ({ id, finding: 'Rounded input accepted', test: 'npm test', correction: 'Preserve receipt bytes',
      before: 'Fractional input was accepted', after: 'The same regression is rejected' }))
  };
  return records;
}

it('records three real rounds separately from final head approvals', async () => {
  const roles = [opus, astra, opus, astra, opus, astra, astra];
  const records = correction();
  expect(await check(built(astra), roles, {}, policy, { records, description: /BUILDER_FIXED/ })).toBe('failure');
  expect(await check(built(astra), [...roles, neon], {}, policy, { records })).toBe('failure');
  expect(await check(built(astra), [...roles, opus, neon], {}, policy, { records, description: /BUILDER_FIXED/ })).toBe('success');
});

it('blocks partial or unbound corrections even alongside two otherwise valid reviews', async () => {
  const roles = [opus, astra, opus, astra, opus, astra, astra, opus, neon];
  for (const [i, patch] of [
    [6, { fixes: [] }], [6, { fixes: [{ id: 'F1', correction: 'fix', before: '', after: 'pass' }] }],
    [6, { rounds: [] }], [6, { evidence_sha256: 'short' }], [6, { head_sha: undefined }],
    [4, { verdict: 'UNKNOWN' }], [4, { base_sha: head }], [5, { effort: 'low' }],
    [0, { reviewer_model: astra }], [0, { findings: ['unresolved'] }], [2, { round: 3 }]
  ] as const) {
    const records = correction();
    Object.assign(records[i]!, patch);
    expect(await check(built(astra), roles, {}, policy, { records })).toBe('failure');
  }
  for (const options of [{ staleHistory: true }, { untrusted: 0 }]) {
    expect(await check(built(astra), roles, {}, policy, { records: correction(), ...options })).toBe('failure');
  }
});

it('keeps prior objections effective even if their optional effort evidence is absent', async () => {
  expect(await check(built(astra), [opus, neon, opus], {}, policy, {
    records: { 2: { verdict: 'CHANGES', author_effort: undefined, effort: undefined, round: 2 } }
  })).toBe('failure');
});

it('requires a concrete regression and supporting observations for every corrected finding', async () => {
  for (const field of ['finding', 'test', 'before', 'after', 'correction']) {
    const records = correction();
    const fixes = records[6]!.fixes as Record<string, string>[];
    delete fixes[0]![field];
    expect(await check(built(astra), [opus, astra, opus, astra, opus, astra, astra, opus, neon],
      {}, policy, { records })).toBe('failure');
  }
});

// A prior grouped inspection is usable only with a separately bound, immutable
// owner record. A summary in the description or one same-family vote never counts.
function archived(fixed = false) {
  return JSON.stringify({ ...JSON.parse(policy), groupedReviews: {
    repository: 'fixture/fixture', quotaEvidence: (fixed ? '7' : '4').repeat(64),
    sources: fixed ? {
      '1': { opus: '1'.repeat(64), astra: '2'.repeat(64) },
      '2': { opus: '3'.repeat(64), astra: '4'.repeat(64) },
      '3': { opus: '5'.repeat(64), astra: '6'.repeat(64) }
    } : { '3': { opus: '2'.repeat(64), astra: '3'.repeat(64) } },
    pulls: {
      '1': { candidate: head, round: 3, opus: 'APPROVE', astra: fixed ? 'FINDINGS' : 'CLEAR', reviewed: fixed ? history[2] : head, base: mergeBase, digest: (fixed ? 'e' : '1').repeat(64) }
    }
  } });
}
const groupRoles = [opus, astra, astra];
function outageRecords(): Record<number, Record<string, unknown>> {
  const common = { findings: [], round: 3, evidence_sha256: '1'.repeat(64) };
  return {
    0: { ...common, verdict: 'APPROVE', review_id: '2'.repeat(64) },
    1: { ...common, verdict: 'CLEAR', review_id: '3'.repeat(64) },
    2: { kind: 'grouped_review', round: 3, reviewer_model: undefined, verdict: 'RECORDED',
      evidence_sha256: common.evidence_sha256, technical: 1, supplementary: 2,
      quota_evidence_sha256: '4'.repeat(64), mode: 'neon-quota-outage',
      target_sha: trusted, pull_number: 1, repo: 'fixture/fixture' }
  };
}

it('recognizes a verified outage record without counting an Astra self-approval', async () => {
  const records = outageRecords();
  expect(await check(built(astra), groupRoles, {}, policy, { records })).toBe('failure');
  expect(await check(built(astra), groupRoles, {}, archived(), { records, edited: 0 })).toBe('failure');
  expect(await check(built(astra), groupRoles, {}, archived(), { records })).toBe('success');
  for (const [i, patch] of [
    [0, { verdict: 'CHANGES' }], [0, { reviewer_model: astra }], [0, { findings: ['missing'] }],
    [0, { reviewer_model: previous }], [1, { effort: 'medium' }], [1, { verdict: 'APPROVE' }],
    [1, { review_id: '2'.repeat(64) }], [1, { verdict: 'UNVERIFIED' }], [1, { base_sha: head }],
    [1, { head_sha: base }], [2, { mode: 'ordinary' }], [2, { quota_evidence_sha256: undefined }],
    [2, { pull_number: 2 }], [2, { repo: 'fixture/another' }], [2, { target_sha: base }],
    [2, { evidence_sha256: '9'.repeat(64) }], [2, { supplementary: 1 }]
  ] as const) {
    const changed = outageRecords();
    Object.assign(changed[i]!, patch);
    expect(await check(built(astra), groupRoles, {}, archived(), { records: changed })).toBe('failure');
  }
  expect(await check(built(astra), [...groupRoles, opus], {}, archived(), {
    records, raw: { 3: '{' }
  })).toBe('failure');
  for (const untrusted of [0, 1, 2]) {
    expect(await check(built(astra), groupRoles, {}, archived(), { records, untrusted })).toBe('failure');
  }
  for (const [role, verdict] of [[opus, 'CHANGES'], [astra, 'FINDINGS'], [neon, 'CHANGES']] as const) {
    expect(await check(built(astra), [...groupRoles, role], {}, archived(), {
      records: { ...records, 3: { verdict } }
    })).toBe('failure');
  }
});

it('binds a final correction to all rounds, the direct parent and independent evidence', async () => {
  const roles = [opus, astra, opus, astra, opus, astra, astra];
  const records = correction();
  for (let i = 0; i < 6; i++) records[i]!.review_id = String(i+1).repeat(64);
  Object.assign(records[6]!, {
    kind: 'builder_correction', mode: 'neon-quota-outage', quota_evidence_sha256: '7'.repeat(64),
    target_sha: trusted, pull_number: 1, repo: 'fixture/fixture', reviewed_parent: history[2],
    checks: 'npm test', check_run_id: 123
  });
  // The final independent review must actually authorize the reviewed revision.
  expect(await check(built(astra), roles, {}, archived(true), { records })).toBe('failure');
  Object.assign(records[4]!, { verdict: 'APPROVE', findings: [] });
  expect(await check(built(astra), roles, {}, archived(true), { records, verifiedRun: true })).toBe('success');
  const other = JSON.parse(archived(true));
  other.groupedReviews.pulls['1'].candidate = base;
  expect(await check(built(astra), roles, {}, JSON.stringify(other),
    { records, verifiedRun: true })).toBe('failure');
  for (const options of [{ verifiedRun: false }, { verifiedRun: true, wrongParent: true },
    { verifiedRun: true, edited: 2 }]) {
    expect(await check(built(astra), roles, {}, archived(true), { records, ...options })).toBe('failure');
  }
  for (const [i, change] of [[2,{ review_id: records[0]!.review_id }],
    [3,{ reviewer_model: neon }], [4,{ verdict: 'NEEDS_EVIDENCE' }],
    [6,{ reviewed_parent: base }], [6,{ quota_evidence_sha256: '' }]] as const) {
    const bad = { ...records, [i]: { ...records[i], ...change } };
    expect(await check(built(astra), roles, {}, archived(true), { records: bad, verifiedRun: true })).toBe('failure');
  }
});

it('revokes earlier votes when the latest owner record is malformed', async () => {
  for (const broken of ['null', '{', '{}']) {
    expect(await check(built(astra), [opus, neon, opus], {}, policy,
      { raw: { 2: broken } })).toBe('failure');
  }
  expect(await check(built(astra), [opus, neon, opus], {}, policy,
    { records: { 2: { verdict: 'CHANGES', round: 0 } } })).toBe('failure');
});

it('refuses a withdrawn parent approval between final review records', async () => {
  const records = correction();
  for (let i = 0; i < 6; i++) records[i]!.review_id = String(i + 1).repeat(64);
  Object.assign(records[4]!, { verdict: 'APPROVE', findings: [] });
  records[7] = { ...records[6], kind: 'builder_correction', mode: 'neon-quota-outage',
    quota_evidence_sha256: '7'.repeat(64), target_sha: trusted, pull_number: 1,
    repo: 'fixture/fixture', reviewed_parent: history[2], checks: 'npm test', check_run_id: 123 };
  (records[7].rounds as Array<{supplementary: number}>)[2]!.supplementary = 7;
  records[6] = records[5]!;
  records[5] = { ...records[4], verdict: 'CHANGES', findings: ['withdrawn'] };
  const roles = [opus, astra, opus, astra, opus, opus, astra, astra];
  expect(await check(built(astra), roles, {}, archived(true), { records, verifiedRun: true })).toBe('failure');
  expect(await check(built(astra), roles, {}, archived(true), {
    records, verifiedRun: true, raw: { 5: 'null' }
  })).toBe('failure');
});

it('invalidates existing votes on a current objection with no recognized reviewer', async () => {
  for (const reviewer_model of [undefined, 'other', previous]) {
    expect(await check(built(astra), [opus, neon, opus], {}, policy, {
      records: { 2: { verdict: 'CHANGES', reviewer_model } }
    })).toBe('failure');
  }
});

it('refuses high effort attributed to the literal medium Neon model', async () => {
  expect(await check(built(opus), [astra, neon + '-medium'])).toBe('failure');
  expect(await check(built(opus), [astra, neon + '-medium'], {}, policy, {
    records: { 1: { effort: 'medium' } }
  })).toBe('failure');
});
