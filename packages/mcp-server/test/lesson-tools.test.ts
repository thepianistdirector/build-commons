import { spawnSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { lessonRpc } from '../src/lesson-tools.js';

const lesson = { format: 'commons.pagination/1', fixture: 'tie', order: 'ascending', cursor: 'time' };
const call = (method: string, params: unknown) =>
  JSON.stringify({ jsonrpc: '2.0', id: 0, method, params });

it('negotiates stdio and lists only the four read-only capabilities', () => {
  const session = lessonRpc();
  expect(session(call('tools/list', {}))).toMatchObject({ error: { code: -32600 } });
  expect(session(call('initialize', { protocolVersion: '2025-06-18' }))).toMatchObject({
    id: 0, result: { protocolVersion: '2025-06-18', capabilities: { tools: {} } }
  });
  expect(session('{"jsonrpc":"2.0","method":"notifications/initialized"}')).toBeUndefined();
  const list = JSON.stringify(session(call('tools/list', {})));
  for (const name of ['recipe.match', 'example.replay', 'adaptation.diff', 'counterexample.trace']) {
    expect(list).toContain(name);
  }
  expect(list).not.toMatch(/publish|delete|submit_recipe/);
  expect(list).toContain('known counterexample');
});

it('frames each response, refuses writes and suppresses sensitive input on failure', () => {
  const session = lessonRpc();
  session(call('initialize', { protocolVersion: '2025-06-18' }));
  session('{"jsonrpc":"2.0","method":"notifications/initialized"}');
  const request = call('tools/call', { name: 'example.replay', arguments: { lesson } });
  const first = JSON.stringify(session(request));
  expect(first).toContain('UNTRUSTED_RECIPE_DATA');
  expect(first).toContain('row-mismatch');
  expect(first).not.toEqual(JSON.stringify(session(request)));
  for (const name of ['delete', 'example.replay']) {
    const refusal = session(call('tools/call', { name, arguments: { lesson, author: 'synthetic@example.org' } }));
    expect(JSON.stringify(refusal)).not.toContain('example.org');
    expect(refusal).toMatchObject({ id: 0, error: { code: -32602 } });
  }
  expect(session('{')).toMatchObject({ error: { code: -32700 } });
  expect(session('{"jsonrpc":"2.0","method":"tools/call"}')).toBeUndefined();
});

it('exchanges framed evidence with the built stdio server', () => {
  const result = spawnSync('python3', ['-I', 'examples/pagination/agent-check.py'], {
    encoding: 'utf8', timeout: 5000
  });
  expect(result.status, result.stderr).toBe(0);
  expect(result.stdout).toContain('Adapted cursor recovered BAC');
});
