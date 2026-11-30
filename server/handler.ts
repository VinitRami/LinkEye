// POST /api/inspect (docs/SPEC.md). Validates the request, applies the rate limit and answers JSON.
// Errors carry a code only: the input is never echoed, and nothing a visitor sent is logged.
import type { ApiError } from '../src/model.js';
import { type Deps, NoLinkError, inspectText } from './inspect.js';
import type { Limiter } from './ratelimit.js';

const MAX_BODY = 4096;
const MAX_TEXT = 2000;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  });
}

const fail = (status: number, error: ApiError) => json(status, { error });

export async function handleInspect(request: Request, deps: Deps, limiter: Limiter): Promise<Response> {
  try {
    if (request.method !== 'POST') return fail(405, 'method');
    if (!(request.headers.get('content-type') ?? '').toLowerCase().startsWith('application/json')) return fail(415, 'type');
    const declared = Number(request.headers.get('content-length') ?? 0);
    if (declared > MAX_BODY) return fail(413, 'too-large');
    const raw = await request.text();
    if (new TextEncoder().encode(raw).length > MAX_BODY) return fail(413, 'too-large');

    let text: unknown;
    try {
      text = (JSON.parse(raw) as { text?: unknown })?.text;
    } catch {
      return fail(400, 'invalid');
    }
    if (typeof text !== 'string' || text.trim().length === 0 || text.trim().length > MAX_TEXT) return fail(400, 'invalid');

    const client = (request.headers.get('x-forwarded-for') ?? '').split(',')[0]!.trim() || 'unknown';
    if (!limiter.allow(client)) return fail(429, 'rate');

    return json(200, await inspectText(text.trim(), deps));
  } catch (err) {
    if (err instanceof NoLinkError) return fail(400, 'no-link');
    console.error('inspect failed:', (err as { name?: string })?.name ?? 'unknown');
    return fail(500, 'server');
  }
}
