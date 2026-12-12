import { expect, it } from 'vitest';
import { generateDeletionToken } from '../src/index.js';
import { issueLesson } from '../src/lesson-mirror.js';
import { startLessonMirror } from '../src/mirror-http.js';
import { runDrill } from '../src/drill.js';

const lesson = { format: 'commons.pagination/1', fixture: 'distinct', cursor: 'pair', order: 'ascending' };

it('rejects unknown parameters and keeps unsafe text out of HTTP errors', async () => {
  const issuer = issueLesson(lesson, generateDeletionToken());
  const server = await startLessonMirror(issuer.publicKey);
  try {
    expect(server.url).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
    for (const [path, body] of [
      ['/notices', { ...issuer.release, email: 'synthetic@example.org' }],
      ['/analyze', { name: 'example.replay', input: { lesson, email: 'synthetic@example.org' } }],
      ['/analyze', { name: 'example.replay', input: { lesson }, email: 'synthetic@example.org' }]
    ] as const) {
      const response = await fetch(server.url + path, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
      });
      expect(response.ok).toBe(false);
      expect(await response.text()).not.toContain('example.org');
    }
    expect((await fetch(server.url + '/lessons/1')).status).toBe(404);
    expect((await fetch(server.url + '/notices', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'x'.repeat(5000)
    })).status).toBe(413);
  } finally {
    await server.close();
  }
});

it('does not even start a replica on cancellation', async () => {
  let started = 0;
  await runDrill({ print() {}, ask: async () => '' }, async key => {
    started++;
    return startLessonMirror(key);
  });
  expect(started).toBe(0);
});

it('lets a second developer challenge both replicas, verify a correction and withdraw', async () => {
  const output: string[] = [];
  const servers = new Set<string>();
  await runDrill({
    print: text => output.push(text),
    ask: async prompt => prompt.match(/[0-9a-f]{8}/)?.[0] ?? 'mixed'
  }, async key => {
    const server = await startLessonMirror(key);
    servers.add(server.url);
    return server;
  });
  const log = output.join('\n');
  expect(servers.size).toBe(2);
  expect(log).toContain('Rejected locally');
  expect(log).not.toContain('example.org');
  expect(log).toContain('BC instead of BAC');
  expect(log).toContain('B offline');
  expect(log).toContain('A and B verified BAC');
  expect(log).toContain('A and B returned 404');
  expect(log).not.toMatch(/[0-9a-f]{64}/);
});

it('withdraws on refusal of a correction', async () => {
  const output: string[] = [];
  await runDrill({
    print: line => output.push(line),
    ask: async prompt => prompt.match(/[0-9a-f]{8}/)?.[0] ?? ''
  }, startLessonMirror);
  expect(output.join('\n')).not.toContain('verified BAC');
  expect(output.join('\n')).toContain('A and B returned 404');
});
