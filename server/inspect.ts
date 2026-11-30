// Checks the links in a text: up to 3, in parallel, inside one overall deadline.
import type { InspectResponse, Level, LinkResult } from '../src/model.js';
import { hostingPlatform, icannDomain } from './domain.js';
import { follow } from './follow.js';
import { extractLinks, toUrl } from './links.js';
import type { Fetcher } from './request.js';
import { buildResult } from './verdict.js';

export interface Deps {
  fetcher: Fetcher;
  age: (domain: string, signal: AbortSignal) => Promise<number | null>;
  maxHops: number;
  hopMs: number;
  totalMs: number;
}

export const MAX_LINKS = 3;
const RANK: Record<Level, number> = { scam: 0, careful: 1, safe: 2 };

export class NoLinkError extends Error {}

async function inspectOne(start: URL, deps: Deps, signal: AbortSignal): Promise<LinkResult> {
  const route = await follow(start, { fetcher: deps.fetcher, maxHops: deps.maxHops, hopMs: deps.hopMs, signal });
  const last = route.hops.at(-1)!;
  // A site on a hosting platform has no registration of its own: asking would return the platform's age.
  const host = last.url.hostname;
  const domain = route.stopped === 'blocked' || hostingPlatform(host) ? null : icannDomain(host);
  let ageDays: number | null = null;
  if (domain && !signal.aborted) {
    try {
      ageDays = await deps.age(domain, signal);
    } catch {
      ageDays = null;
    }
  }
  return buildResult(start, route, ageDays);
}

export async function inspectText(text: string, deps: Deps): Promise<InspectResponse> {
  const urls = extractLinks(text)
    .map(toUrl)
    .filter((u): u is URL => u !== null);
  if (urls.length === 0) throw new NoLinkError();
  const picked = urls.slice(0, MAX_LINKS);
  const signal = AbortSignal.timeout(deps.totalMs);
  const results = await Promise.all(picked.map((u) => inspectOne(u, deps, signal)));
  results.sort((a, b) => RANK[a.level] - RANK[b.level]);
  return { results, more: urls.length - picked.length };
}
