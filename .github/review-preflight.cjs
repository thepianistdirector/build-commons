#!/usr/bin/env node
'use strict';
// Read-only. Run from a trusted checkout of the default branch, never a PR.
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { declaration, family, high } = require('./review-bound.cjs');

const repo = 'thepianistdirector/build-commons';
const workflow = '.github/workflows/review-bound.yml';

function requireCheck(ok, detail) {
  if (!ok) throw new Error(detail);
}

function preflight(args, read) {
  const get = path => read('repos/' + repo + '/' + path);
  const [number, ...roles] = args;
  requireCheck(/^[1-9]\d*$/.test(number) && roles.length === 3, 'Expected PR, author and two reviewers');
  const repository = read('repos/' + repo);
  const owner = repository.owner.id;
  const pr = get('pulls/' + number);
  requireCheck(pr.number === Number(number) && pr.state === 'open' && !pr.locked &&
    /^[0-9a-f]{40}$/.test(pr.head.sha), 'Need an open unlocked PR');
  const tip = get('branches/' + encodeURIComponent(repository.default_branch)).commit.sha;
  const consumer = get('actions/workflows/review-bound.yml');
  requireCheck(consumer.path === workflow && consumer.state === 'active', 'Review consumer inactive');
  for (const file of [workflow, '.github/workflows/review-metadata.yml', '.github/review-bound.cjs',
    '.github/review-preflight.cjs', '.github/review-models.json']) {
    const remote = get('contents/' + file + '?ref=' + tip);
    requireCheck(readFileSync(join(__dirname, '..', file)).equals(Buffer.from(remote.content, 'base64')),
      'Consumer or model policy differs from the default branch');
  }
  const { models } = JSON.parse(readFileSync(join(__dirname, 'review-models.json'), 'utf8'));
  const declared = declaration(pr, models, owner);
  const families = roles.map((role, index) => {
    if (index === 0 && role === 'external') {
      requireCheck(declared?.model === 'external' && pr.user.id !== owner,
        'External author does not match the pull request');
      return declared.family;
    }
    const [model, effort, ...rest] = role.split('@');
    const id = family(models, model);
    requireCheck(!rest.length && id && model !== 'gemini-4-neon-medium' && high(effort), 'Unsupported model or effort');
    if (index === 0) requireCheck(declared?.model === model && declared.effort === effort,
      'Author declaration does not match the plan');
    return id;
  });
  requireCheck(new Set(families).size === 3, 'Plan needs three distinct model families');
  requireCheck(read('user').id === owner && repository.permissions?.push &&
    Array.isArray(get('issues/' + number + '/comments?per_page=1')), 'Owner receipt path unavailable');

  // A normal missing-approvals failure proves that the reader ran. A missing
  // status, startup failure or unrelated status producer does not.
  const status = get('commits/' + pr.head.sha + '/statuses?per_page=100')
    .find(item => item.context === 'review-bound');
  const prefix = 'https://github.com/' + repo + '/actions/runs/';
  const id = status?.target_url?.slice(prefix.length);
  requireCheck(status?.creator?.login === 'github-actions[bot]' &&
    status.target_url === prefix + id && /^[1-9]\d*$/.test(id) &&
    (status.state === 'success' || (status.state === 'failure' &&
      status.description?.includes('Need two independent cross-family approvals'))),
  'No usable review-bound status for this head');
  const run = get('actions/runs/' + id);
  requireCheck(run.workflow_id === consumer.id && run.path === workflow && run.head_sha === tip &&
    ['workflow_run', 'issue_comment'].includes(run.event) && run.status === 'completed' &&
    run.conclusion === status.state, 'No verified default-branch consumer run');
  const current = get('pulls/' + number);
  requireCheck(current.head.sha === pr.head.sha && current.body === pr.body && current.state === 'open' &&
    !current.locked, 'PR changed during preflight');
  return pr.head.sha;
}

if (require.main === module) {
  try {
    const sha = preflight(process.argv.slice(2), route => JSON.parse(execFileSync('gh',
      ['api', '--method', 'GET', route], { encoding: 'utf8', timeout: 15000, stdio: ['ignore', 'pipe', 'pipe'] })));
    console.log('Preflight passed for ' + sha + '. This grants no review or integration approval.');
  } catch (error) {
    console.error('Stop before requesting reviews. ' + (error.status === undefined && !error.code
      ? error.message : 'The required GitHub read failed.'));
    process.exitCode = 1;
  }
}

module.exports = { preflight };
