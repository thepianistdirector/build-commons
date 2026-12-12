'use strict';
const { createHash } = require('node:crypto');

const hash = text => createHash('sha256').update(text).digest('hex');
const digest = value => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const sha = value => typeof value === 'string' && /^[0-9a-f]{40}$/.test(value);
const text = value => typeof value === 'string' && value.trim().length > 0;
const high = effort => effort === 'high' || effort === 'xhigh';
const marker = '<!-- review-bound v1 -->';
const family = (models, id) => typeof id === 'string' && Object.hasOwn(models, id) &&
  text(models[id]) ? models[id] : undefined;

// The declaration is a consistency check. Only an owner record can attest it.
function declaration(pr, models, ownerId) {
  const body = pr.body || '';
  const lines = body.split(/\r?\n/);
  const field = prefix => lines.filter(line => line.startsWith(prefix)).map(line => line.slice(prefix.length).trim());
  const names = field('Built-by:');
  const efforts = field('Built-by-effort:');
  if (!names.length && pr.user?.id && pr.user.id !== ownerId && !efforts.length) {
    return { model: 'external', family: 'external', body: hash(body.trim()) };
  }
  const model = names[0];
  const author = family(models, model);
  if (names.length !== 1 || !author || efforts.length > 1) return;
  if ((model === 'gpt-6.3-astra' || efforts.length) && !high(efforts[0])) return;
  return { model, family: author, effort: efforts[0], body: hash(body.trim()) };
}

function ownerRecords(comments, owner) {
  const result = new Map();
  for (const comment of comments) {
    if (comment.user?.id !== owner.id || comment.user.login?.toLowerCase() !== owner.login.toLowerCase()) continue;
    const body = comment.body?.trimStart();
    if (!body?.startsWith(marker)) continue;
    const blocks = [...body.matchAll(/```json\s*([\s\S]*?)```/g)];
    if (blocks.length !== 1) continue;
    try {
      const entry = JSON.parse(blocks[0][1]);
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) result.set(comment.id, entry);
    } catch { /* Invalid JSON grants no authority. */ }
  }
  return result;
}

// A correction is a disposition, never a vote. Resolve the referenced owner
// comments in this PR instead of accepting verdicts copied into a summary.
async function correction(record, records, binding, compare) {
  const { models, author, head, target } = binding;
  if (record.round !== 3 || record.reviewer_model !== undefined || !digest(record.evidence_sha256) ||
      !Array.isArray(record.rounds) || record.rounds.length !== 3 ||
      !Array.isArray(record.fixes) || !record.fixes.length) return false;
  const findings = new Set();
  let prior;
  for (const [i, step] of record.rounds.entries()) {
    if (step?.round !== i + 1 || !sha(step.head_sha) || !sha(step.base_sha)) return false;
    if (prior && prior !== step.head_sha && (await compare(prior, step.head_sha)).status !== 'ahead') return false;
    if ((await compare(target, step.head_sha)).merge_base_commit?.sha !== step.base_sha) return false;
    prior = step.head_sha;
    const technical = records.get(step.technical);
    const supplementary = records.get(step.supplementary);
    if (!['CHANGES', 'NEEDS_EVIDENCE', 'APPROVE'].includes(technical?.verdict) ||
        !['FINDINGS', 'UNVERIFIED', 'CLEAR'].includes(supplementary?.verdict) ||
        technical.pr_body_sha256 !== supplementary.pr_body_sha256 ||
        family(models, technical.reviewer_model) === author.family ||
        technical.reviewer_model === supplementary.reviewer_model) return false;
    for (const review of [technical, supplementary]) {
      if (review.round !== step.round || review.head_sha !== step.head_sha || review.base_sha !== step.base_sha ||
          review.author_model !== author.model || review.author_effort !== author.effort ||
          !digest(review.pr_body_sha256) || !family(models, review.reviewer_model) || !high(review.effort) ||
          !Array.isArray(review.findings) || !review.findings.every(text)) return false;
      if (['CHANGES', 'FINDINGS', 'NEEDS_EVIDENCE'].includes(review.verdict) && !review.findings.length) return false;
      for (const id of review.findings) findings.add(id);
    }
  }
  if (prior === head || (await compare(prior, head)).status !== 'ahead') return false;
  for (const fix of record.fixes) {
    if (!findings.delete(fix?.id) || !text(fix.finding) || !text(fix.test) ||
        !text(fix.correction) || !text(fix.before) ||
        !text(fix.after) || fix.before.trim() === fix.after.trim()) return false;
  }
  return findings.size === 0;
}

async function decision(records, binding, compare) {
  const { author, head, base, models } = binding;
  const approvals = new Map();
  let fixed;
  for (const rec of records.values()) {
    if (rec.head_sha !== head) {
      if (rec.verdict === 'BUILDER_FIXED' && !sha(rec.head_sha)) return [false, 'Invalid correction head'];
      continue;
    }
    const bound = rec.base_sha === base && rec.pr_body_sha256 === author.body &&
      rec.author_model === author.model &&
      Number.isInteger(rec.round) && rec.round >= 1 && rec.round <= 3;
    if (rec.verdict === 'BUILDER_FIXED') {
      fixed = bound && rec.author_effort === author.effort && await correction(rec, records, binding, compare);
      continue;
    }
    const reviewer = family(models, rec.reviewer_model);
    if (!bound || !reviewer || reviewer === author.family) continue;
    // A later objection revokes approval even if effort is missing or low.
    if (rec.verdict !== 'APPROVE' || !high(rec.effort) || rec.author_effort !== author.effort) {
      approvals.delete(reviewer);
    } else approvals.set(reviewer, rec.reviewer_model);
  }
  if (fixed === false) return [false, 'Incomplete BUILDER_FIXED record'];
  const prefix = fixed ? 'BUILDER_FIXED recorded. ' : '';
  if (approvals.size < 2) return [false, prefix + 'Need two independent cross-family approvals on this head'];
  return [true, prefix + 'Approved by ' + [...approvals.values()].join(' + ')];
}

async function verify({ github, context, core }) {
  const repo = context.repo;
  const { payload, sha: trusted } = context;
  const owner = payload.repository.owner;
  if (!sha(trusted) || !Number.isSafeInteger(owner.id) || owner.login.toLowerCase() !== repo.owner.toLowerCase()) {
    throw new Error('Missing trusted repository identity');
  }
  const { pulls, issues, repos } = github.rest;
  const get = async number => (await pulls.get({ ...repo, pull_number: number })).data;
  const open = async () => github.paginate(pulls.list, { ...repo, state: 'open', per_page: 100 });
  let number;
  if (context.eventName === 'issue_comment' && payload.issue?.pull_request) {
    number = payload.issue.number;
  } else if (context.eventName === 'workflow_run' && payload.workflow_run.event === 'pull_request') {
    // A completed run is only a wake-up signal. Do not trust the run's PR
    // numbers, artifacts, conclusion or checkout for the verdict.
    const trigger = payload.workflow_run.head_sha;
    if (!sha(trigger)) return;
    const matches = (await open()).filter(p => p.head.sha === trigger);
    if (!matches.length) return;
    number = matches[0].number;
  } else return;
  const pr = await get(number);
  if (pr.state !== 'open' || pr.merged) return;
  const head = pr.head.sha;
  if (!sha(head) || (context.eventName === 'workflow_run' && head !== payload.workflow_run.head_sha)) return;
  const readBranch = async branch => (await repos.getBranch({ ...repo, branch })).data.commit.sha;
  const compare = async (left, right) =>
    (await repos.compareCommitsWithBasehead({ ...repo, basehead: left + '...' + right })).data;
  const readRecords = async () => ownerRecords(await github.paginate(issues.listComments,
    { ...repo, issue_number: number, per_page: 100 }), owner);
  const defaultBranch = payload.repository.default_branch;
  let pass = false;
  let message = 'Could not verify review evidence';
  let target, records;
  try {
    if (pr.base.repo.full_name !== repo.owner + '/' + repo.repo || (await readBranch(defaultBranch)) !== trusted) {
      throw new Error('Untrusted revision');
    }
    // A stacked PR's cached base.sha may be the earlier common ancestor.
    target = await readBranch(pr.base.ref);
    if (!sha(target)) throw new Error('Missing live target');
    const base = (await compare(target, head)).merge_base_commit?.sha;
    if (!sha(base)) throw new Error('Missing merge base');
    const { data } = await repos.getContent({ ...repo, path: '.github/review-models.json', ref: trusted });
    const models = JSON.parse(Buffer.from(data.content, 'base64').toString('utf8')).models;
    const author = declaration(pr, models, owner.id);
    if (!author) message = 'Missing or unsupported author identity or effort';
    else {
      records = await readRecords();
      [pass, message] = await decision(records, { author, head, base, target, models }, compare);
    }
    if (pass) {
      const candidates = (await open()).filter(p => p.head.sha === head);
      if (candidates.length !== 1 || candidates[0].number !== number ||
          await readBranch(defaultBranch) !== trusted || await readBranch(pr.base.ref) !== target ||
          JSON.stringify([...(await readRecords())]) !== JSON.stringify([...records])) {
        pass = false;
        message = 'Ambiguous head or changed evidence';
      }
    }
  } catch {
    pass = false;
    message = 'Could not verify trusted policy, revision or review records';
  }
  const current = await get(number);
  if (current.state !== 'open' || current.merged || current.head.sha !== head) return;
  if (current.body !== pr.body || current.base.ref !== pr.base.ref || current.user.id !== pr.user.id) {
    pass = false;
    message = 'PR changed during verification';
  }
  const description = message.slice(0, 140);
  await repos.createCommitStatus({ ...repo, sha: head, state: pass ? 'success' : 'failure',
    context: 'review-bound', description,
    target_url: 'https://github.com/' + repo.owner + '/' + repo.repo + '/actions/runs/' + context.runId });
  if (!pass) core.setFailed(description);
  else core.info(description);
}

module.exports = { verify, declaration, family, high };
