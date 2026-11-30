// The production headers (vercel.json) must carry the same CSP the end-to-end tests run under.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { csp } from '../../vite.config';

const vercel = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8')) as {
  regions: string[];
  headers: { source: string; headers: { key: string; value: string }[] }[];
};
const all = vercel.headers.find((h) => h.source === '/(.*)')?.headers ?? [];
const header = (key: string) => all.find((h) => h.key.toLowerCase() === key.toLowerCase())?.value;

describe('production headers', () => {
  it('send the CSP the tests use', () => {
    expect(header('Content-Security-Policy')).toBe(csp);
  });

  it('keep the CSP strict', () => {
    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).not.toContain('unsafe-inline');
    expect(csp).not.toMatch(/'unsafe-eval'/);
  });

  it('run the function in London, near the people and the UK websites it checks (D-009)', () => {
    expect(vercel.regions).toEqual(['lhr1']);
  });

  it('send nosniff and no referrer', () => {
    expect(header('X-Content-Type-Options')).toBe('nosniff');
    expect(header('Referrer-Policy')).toBe('no-referrer');
  });
});
