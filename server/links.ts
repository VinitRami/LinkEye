// Finds links in pasted text: full http(s) URLs with any ending, and bare domains only when their ending
// is a real one (so "invoice.pdf" and "e.g." are not links).
import { parse } from 'tldts';

const CANDIDATE =
  /https?:\/\/[^\s<>"'`]+|(?<![@\w.-])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]+)(?::\d{1,5})?(?:\/[^\s<>"'`]*)?/gi;
const TRAILING = /[.,;:!?'"’”]+$/;

function trimLink(raw: string): string {
  let link = raw.replace(TRAILING, '');
  // Drop closing brackets that have no opening partner inside the link: "(https://a.example/x)".
  while (/[)\]}]$/.test(link)) {
    const close = link.at(-1)!;
    const open = { ')': '(', ']': '[', '}': '{' }[close]!;
    if (link.split(open).length >= link.split(close).length) break;
    link = link.slice(0, -1).replace(TRAILING, '');
  }
  return link;
}

export function extractLinks(text: string): string[] {
  const found: string[] = [];
  for (const match of text.matchAll(CANDIDATE)) {
    const link = trimLink(match[0]);
    const bare = !/^https?:\/\//i.test(link);
    if (bare && !parse(link.split('/')[0]!).isIcann) continue;
    if (!found.includes(link)) found.push(link);
  }
  return found;
}

/** Parses a found link, adding https:// when it had no scheme. Null when it is not a usable URL. */
export function toUrl(raw: string): URL | null {
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`);
    return url.hostname ? url : null;
  } catch {
    return null;
  }
}
