// Best-effort rate limit, per function instance (serverless instances don't share memory). Keys are
// client addresses, held only in memory and never logged (THREAT-MODEL T2, T4).
export interface Limiter {
  allow(key: string): boolean;
}

export function makeLimiter(max = 20, windowMs = 600_000, now: () => number = Date.now): Limiter {
  const seen = new Map<string, number[]>();
  return {
    allow(key) {
      const t = now();
      if (seen.size > 10_000) seen.clear();
      const recent = (seen.get(key) ?? []).filter((at) => t - at < windowMs);
      if (recent.length >= max) {
        seen.set(key, recent);
        return false;
      }
      recent.push(t);
      seen.set(key, recent);
      return true;
    },
  };
}
