import { createServer, type IncomingMessage } from 'node:http';
import { once } from 'node:events';
import type { KeyObject } from 'node:crypto';
import { lessonOperation } from '@build-commons/core';
import { createLessonMirror, parseReceiptDocument } from './lesson-mirror.js';

async function readJson(request: IncomingMessage) {
  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > 4096) return undefined;
    chunks.push(chunk);
  }
  const text = new TextDecoder('utf8', { fatal: true }).decode(Buffer.concat(chunks));
  return request.url === '/notices' ? parseReceiptDocument(text) : JSON.parse(text);
}

export interface LocalMirror {
  url: string;
  close(): Promise<void>;
}

/** Loopback only. Synthetic input and signed events, no registry or general search routes. */
export async function startLessonMirror(publicKey: KeyObject): Promise<LocalMirror> {
  const mirror = createLessonMirror(publicKey);
  const server = createServer({ requestTimeout: 5000, headersTimeout: 5000 }, async (req, res) => {
    function send(status: number, data: unknown = null) {
      res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff', Connection: 'close' });
      res.end(JSON.stringify(data));
    }
    try {
      if (req.headers.origin || req.headers.host !== `127.0.0.1:${req.socket.localPort}`) return send(403);
      const path = req.url;
      if (req.method === 'GET') {
        if (path === '/status') return send(200, mirror.status());
        if (path === '/lessons/1' || path === '/lessons/2') {
          const row = mirror.get(path === '/lessons/1' ? 1 : 2);
          return send(row ? 200 : 404, row);
        }
        if (path === '/search/ascending' || path === '/search/mixed') {
          return send(200, mirror.search(path === '/search/mixed' ? 'mixed' : 'ascending'));
        }
      }
      if (req.method !== 'POST' || (path !== '/analyze' && path !== '/notices')) return send(404);
      const mediaType = req.headers['content-type'] ?? '';
      if (!/^application\/json(?:\s*;\s*charset\s*=\s*(?:utf-8|"utf-8"))?$/i.test(mediaType)) return send(415);
      const body = await readJson(req);
      if (body === undefined) return send(413);
      if (path === '/notices') return send(mirror.accept(body) ? 200 : 422);
      if (!body || typeof body.name !== 'string' || Object.keys(body).length !== 2 || !('input' in body)) {
        return send(400);
      }
      return send(200, lessonOperation(body.name, body.input));
    } catch {
      send(400);
    }
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Missing loopback address');
  return {
    url: `http://127.0.0.1:${address.port}`,
    async close() {
      const closed = once(server, 'close');
      server.close();
      server.closeAllConnections();
      await closed;
    }
  };
}
