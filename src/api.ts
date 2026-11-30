// The browser side of POST /api/inspect (docs/SPEC.md).
import type { ApiError, InspectResponse } from './model';

export type Outcome = { ok: true; data: InspectResponse } | { ok: false; error: ApiError | 'offline' | 'timeout' };

export async function inspect(text: string): Promise<Outcome> {
  if (!navigator.onLine) return { ok: false, error: 'offline' };
  try {
    const res = await fetch('/api/inspect', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text }),
      signal: AbortSignal.timeout(20_000),
    });
    const body = (await res.json().catch(() => ({}))) as Partial<InspectResponse> & { error?: ApiError };
    if (res.ok && Array.isArray(body.results)) return { ok: true, data: body as InspectResponse };
    return { ok: false, error: body.error ?? 'server' };
  } catch (err) {
    if ((err as Error)?.name === 'TimeoutError') return { ok: false, error: 'timeout' };
    return { ok: false, error: navigator.onLine ? 'server' : 'offline' };
  }
}
