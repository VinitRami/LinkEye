// Search and link-preview tags: every public page names its own address, the sitemap lists exactly those
// pages, and an unknown address gets a page that search engines skip.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import config from '../../vite.config';

const site = 'https://linkeye.vinitrami.co.in';
const read = (path: string) => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8');
const pages = [
  { file: 'index.html', path: '/' },
  { file: 'about/index.html', path: '/about/' },
  { file: 'privacy/index.html', path: '/privacy/' },
];
const attr = (html: string, pattern: RegExp) => html.match(pattern)?.[1];
const meta = (html: string, key: string) =>
  attr(html, new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`));

describe.each(pages)('$file', ({ file, path }) => {
  const html = read(file);

  it('names its own address as canonical and in og:url', () => {
    expect(attr(html, /<link rel="canonical" href="([^"]*)"/)).toBe(site + path);
    expect(meta(html, 'og:url')).toBe(site + path);
  });

  it('has a full link preview', () => {
    const title = attr(html, /<title>([^<]*)<\/title>/) ?? '';
    expect(meta(html, 'og:title')).toBeTruthy();
    expect(meta(html, 'og:description')).toBeTruthy();
    expect(meta(html, 'og:image')).toBe(`${site}/og.png`);
    expect(meta(html, 'og:site_name')).toBe('LinkEye');
    expect(meta(html, 'twitter:card')).toBe('summary_large_image');
    expect(title.length).toBeGreaterThanOrEqual(30);
    expect(title.length).toBeLessThanOrEqual(60);
    expect(meta(html, 'description')?.length).toBeGreaterThanOrEqual(100);
    expect(meta(html, 'description')?.length).toBeLessThanOrEqual(160);
  });

  it('links to the maker', () => {
    expect(html).toContain('<a href="https://www.vinitrami.co.in/">Vinit Rami</a>');
  });
});

describe('the home page', () => {
  it('describes the site as WebSite structured data', () => {
    const json = attr(read('index.html'), /<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    const data = JSON.parse(json ?? '{}');
    expect(data['@type']).toBe('WebSite');
    expect(data.name).toBe('LinkEye');
    expect(data.url).toBe(`${site}/`);
  });
});

describe('crawl files', () => {
  it('list exactly the public pages in the sitemap', () => {
    const urls = [...read('public/sitemap.xml').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
    expect(urls).toEqual(pages.map((p) => site + p.path));
  });

  it('point robots.txt at the sitemap', () => {
    expect(read('public/robots.txt')).toContain(`Sitemap: ${site}/sitemap.xml`);
  });

  it('build a 404 page that search engines skip', () => {
    const input = (config.build?.rollupOptions?.input ?? {}) as Record<string, string>;
    expect(Object.values(input).some((f) => f.endsWith('404.html'))).toBe(true);
    expect(read('404.html')).toContain('<meta name="robots" content="noindex" />');
  });
});
