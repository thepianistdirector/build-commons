import { expect, it, vi } from 'vitest';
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

it.each(['/lessons/1', '/lessons/2', '/search/ascending', '/search/mixed', 'ignore withdrawal'])(
  'refuses a replica that misreports %s', async fault => {
    const real = globalThis.fetch;
    let first = '';
    const fake = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
      first ||= new URL(String(url)).origin;
      if (String(url) === first + '/notices' && fault === 'ignore withdrawal' &&
          JSON.parse(String(init?.body)).event.sequence === 4) return Response.json(null);
      const response = await real(url, init);
      if (!response.ok || String(url) !== first + fault) return response;
      const data = await response.json();
      if (Array.isArray(data) && !data.length) return Response.json(data);
      (Array.isArray(data) ? data[0].lesson : data).fixture = 'tie';
      return Response.json(data);
    });
    const output: string[] = [];
    try {
      const attempt = runDrill({
        print: line => output.push(line),
        ask: async prompt => prompt.match(/[0-9a-f]{8}/)?.[0] ?? (fault === 'ignore withdrawal' ? '' : 'mixed')
      }, startLessonMirror);
      await expect(attempt).rejects.toThrow(fault === 'ignore withdrawal' ? /Withdrawal uncertain/ : /identity/);
      if (fault === 'ignore withdrawal') expect(output.join(' ')).not.toContain('A and B returned 404');
    } finally {
      fake.mockRestore();
    }
  }
);

it('allows UTF-8 JSON but refuses other media types or charsets', async () => {
  const issuer = issueLesson(lesson, generateDeletionToken());
  const server = await startLessonMirror(issuer.publicKey);
  try {
    for (const [type, status] of [
      ['text/json', 415], ['application/json; charset=latin1', 415], ['application/json; charset=utf-8', 200]
    ] as const) {
      const result = await fetch(server.url + '/notices', {
        method: 'POST', headers: { 'Content-Type': type }, body: JSON.stringify(issuer.release)
      });
      expect(result.status).toBe(status);
    }
  } finally {
    await server.close();
  }
});

// Exercise the compiled entry point, including key transfer and IPC cleanup.
it.each(['', 'mixed'])('reaps both built children after the correction answer "%s"', async answer => {
  const { forkMirror } = await import('../dist/mirror-process.js');
  const pids = new Set<number>();
  await runDrill({
    print() {},
    ask: async prompt => prompt.match(/[0-9a-f]{8}/)?.[0] ?? answer
  }, async key => {
    const child = await forkMirror(key);
    pids.add(child.pid);
    return child;
  });
  expect(pids.size).toBe(2);
  for (const pid of pids) {
    expect(pid).toBeGreaterThan(0);
    expect(() => process.kill(pid, 0)).toThrowError(expect.objectContaining({ code: 'ESRCH' }));
  }
});

it('reports child exit before readiness instead of waiting for a handshake timeout', async () => {
  const { forkMirror } = await import('../dist/mirror-process.js');
  const invalid = { export: () => 'invalid public key' };
  await expect(forkMirror(invalid as never)).rejects.toThrow('Replica exited before readiness');
}, 8000);

it.each(['quarantined', 'withdrawn'])('rejects a 404 containing a %s lesson', async phase => {
  const real = globalThis.fetch;
  const output: string[] = [];
  let withdrawing = false;
  const fake = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
    if (String(url).endsWith('/notices') && JSON.parse(String(init?.body)).event.sequence === 4) {
      withdrawing = true;
    }
    const response = await real(url, init);
    if (response.status === 404 && String(url).endsWith('/lessons/1') &&
        withdrawing === (phase === 'withdrawn')) {
      return Response.json(lesson, { status: 404 });
    }
    return response;
  });
  try {
    const attempt = runDrill({
      print: line => output.push(line),
      ask: async prompt => prompt.match(/[0-9a-f]{8}/)?.[0] ?? ''
    }, startLessonMirror);
    await expect(attempt).rejects.toThrow(phase === 'withdrawn' ? 'Withdrawal uncertain' : 'Expected null lookup');
    if (phase === 'withdrawn') expect(output.join(' ')).not.toContain('A and B returned 404');
  } finally {
    fake.mockRestore();
  }
});

it('rejects rounded receipt sequences without changing replica state', async () => {
  const key = generateDeletionToken();
  const issuer = issueLesson(lesson, key);
  const server = await startLessonMirror(issuer.publicKey);
  const send = (body: string) => fetch(server.url + '/notices', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body
  });
  try {
    expect((await send(JSON.stringify(issuer.release))).status).toBe(200);
    const valid = JSON.stringify(issuer.withdraw(key));
    const rounded = valid.replace('"sequence":4', '"sequence":4.0000000000000001');
    expect(rounded).not.toBe(valid);
    expect((await send(rounded)).status).toBe(422);
    expect(await (await fetch(server.url + '/status')).json()).toMatchObject({ state: 'active', sequence: 1 });
    expect((await send(valid)).status).toBe(200);
  } finally {
    await server.close();
  }
});
