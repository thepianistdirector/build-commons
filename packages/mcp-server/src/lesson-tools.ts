import { pathToFileURL } from 'node:url';
import { once } from 'node:events';
import { frameLessonData, lessonOperation } from '@build-commons/core';

const object = (properties: Record<string, unknown>) => ({
  type: 'object', properties, required: Object.keys(properties), additionalProperties: false
});
const order = { type: 'string', enum: ['ascending', 'mixed'] };
const cursor = { type: 'string', enum: ['time', 'pair', 'mixed'] };
const lesson = object({
  format: { type: 'string', const: 'commons.pagination/1' },
  fixture: { type: 'string', enum: ['tie', 'across-pages', 'distinct'] },
  order, cursor
});
const flag = { type: 'boolean' };
const target = object({ order, fixedSnapshot: flag, uniqueIds: flag, nullableTimes: flag });
const proposal = object({ base: { type: 'string', pattern: '^[0-9a-f]{64}$' }, cursor });
const tools = [
  {
    name: 'recipe.match', inputSchema: object({ lesson, target }),
    description: 'Check a pagination rule against explicit target assumptions. Never guess missing facts. For adapt, pass local as lesson and proposal to adaptation.diff.'
  },
  {
    name: 'example.replay', inputSchema: object({ lesson }),
    description: 'Compare page order with a complete snapshot. Mixed means increasing time and decreasing IDs within ties.'
  },
  {
    name: 'adaptation.diff', inputSchema: object({ lesson, proposal }),
    description: 'Inspect a cursor change bound to the current target and replay a known counterexample. Human review required.'
  },
  {
    name: 'counterexample.trace', inputSchema: object({ lesson }),
    description: 'Find a synthetic tie that disproves the cursor. A null result covers only the built-in cases.'
  }
].map(tool => ({ ...tool, annotations: { readOnlyHint: true, openWorldHint: false } }));

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

const protocols = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const failure = (id: unknown, code: number, message: string) =>
  ({ jsonrpc: '2.0', id, error: { code, message } });

/** One private session per stdio connection. No remote services or filesystem access. */
export function lessonRpc() {
  let state: 'new' | 'initializing' | 'ready' = 'new';
  return (line: string) => {
    let request: unknown;
    try {
      request = JSON.parse(line);
    } catch {
      return failure(null, -32700, 'Parse error');
    }
    if (!record(request) || request.jsonrpc !== '2.0' || typeof request.method !== 'string') {
      return failure(null, -32600, 'Invalid request');
    }
    const { id, method, params } = request;
    if (id === undefined) {
      if (method === 'notifications/initialized' && state === 'initializing') state = 'ready';
      return;
    }
    if (typeof id !== 'string' && !Number.isSafeInteger(id)) {
      return failure(null, -32600, 'Invalid request');
    }
    const ok = (result: object) => ({ jsonrpc: '2.0', id, result });
    const invalid = () => failure(id, -32602, 'Invalid parameters');
    if (method === 'initialize' && state === 'new') {
      if (!record(params) || typeof params.protocolVersion !== 'string') return invalid();
      state = 'initializing';
      return ok({
        protocolVersion: protocols.includes(params.protocolVersion) ? params.protocolVersion : protocols[0],
        capabilities: { tools: {} }, serverInfo: { name: 'commons-lessons', version: '0.1.0' }
      });
    }
    if (method === 'ping') return ok({});
    if (state !== 'ready') return failure(id, -32600, 'Initialization required');
    if (method === 'tools/list') return ok({ tools });
    if (method !== 'tools/call') return failure(id, -32601, 'Method not found');
    if (!record(params) || typeof params.name !== 'string') return invalid();
    try {
      const data = lessonOperation(params.name, params.arguments);
      return ok({ content: [{ type: 'text', text: frameLessonData(data) }] });
    } catch {
      return invalid();
    }
  };
}

async function serve() {
  const dispatch = lessonRpc();
  let buffer = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    buffer += chunk;
    let end: number;
    while ((end = buffer.indexOf('\n')) >= 0) {
      if (end > 16384) throw new Error();
      const result = dispatch(buffer.slice(0, end));
      buffer = buffer.slice(end + 1);
      if (result && !process.stdout.write(JSON.stringify(result) + '\n')) {
        await once(process.stdout, 'drain');
      }
    }
    if (buffer.length > 16384) throw new Error();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  serve().catch(() => {
    process.stderr.write('Lesson session stopped.\n');
    process.exitCode = 2;
  });
}
