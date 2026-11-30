// Run after `npm run build`. Serves dist/ with `vite preview`, answers POST /api/inspect with an example
// result built by LinkEye's real verdict code (reserved .example hosts only), and saves the share image
// and the README pictures: public/og.png (1200 x 630), docs/readme/hero.png, result.png and phone.png.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const root = fileURLToPath(new URL('../', import.meta.url));
const at = (p) => fileURLToPath(new URL(`../${p}`, import.meta.url));
const base = 'http://localhost:4174/';
mkdirSync(at('docs/readme'), { recursive: true });

const server = spawn('npx', ['--no-install', 'vite', 'preview', '--port', '4174', '--strictPort'], { cwd: root, stdio: 'ignore' });
for (let i = 0; ; i++) {
  try {
    if ((await fetch(base)).ok) break;
  } catch {}
  if (i > 60) throw new Error('vite preview did not start');
  await new Promise((r) => setTimeout(r, 500));
}

// The example comes from LinkEye's own verdict code, so the pictures show exactly what the site would say.
const vite = await createServer({ root, logLevel: 'error', appType: 'custom', server: { middlewareMode: true, hmr: false } });
const { buildResult } = await vite.ssrLoadModule('/server/verdict.ts');
await vite.close();
const stop = (href, status) => ({ url: new URL(href), status });
const hops = [
  stop('https://bit.ly/rm48213', 301),
  stop('https://go.parcel-track.example/r/48213', 302),
  stop('https://royalmail.com.secure-login.example/pay/redelivery?ref=RM48213', 200),
];
const example = { results: [buildResult(new URL('https://bit.ly/rm48213'), { hops, stopped: null }, 2)], more: 0 };

const browser = await chromium.launch();
async function open(viewport, deviceScaleFactor) {
  const page = await browser.newPage({ viewport, deviceScaleFactor, reducedMotion: 'reduce' });
  await page.route('**/api/inspect', (route) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(example) }));
  await page.goto(base);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  return page;
}

let page = await open({ width: 1200, height: 630 }, 1);
await page.screenshot({ path: at('public/og.png') });
await page.close();

page = await open({ width: 1440, height: 900 }, 1);
await page.screenshot({ path: at('docs/readme/hero.png') });
await page.locator('#input').fill('Royal Mail: your parcel is waiting. Pay the £1.45 fee at https://bit.ly/rm48213');
await page.locator('#go').click();
await page.waitForFunction(() => document.querySelector('#result')?.classList.contains('is-in'));
await page.waitForTimeout(400);
await page.evaluate(() => {
  for (const s of ['#site-head', '#to-top']) document.querySelector(s)?.style.setProperty('visibility', 'hidden');
});
// Page coordinates (not viewport ones), so the clip lands on the result whatever the scroll position.
const box = await page.evaluate(() => {
  const a = document.querySelector('#result .head').getBoundingClientRect();
  const b = document.querySelector('#stats').getBoundingClientRect();
  return { y: a.top + window.scrollY, height: b.bottom - a.top };
});
await page.screenshot({ path: at('docs/readme/result.png'), fullPage: true, clip: { x: 0, y: box.y - 24, width: 1440, height: box.height + 48 } });
await page.close();

page = await open({ width: 390, height: 844 }, 2);
await page.screenshot({ path: at('docs/readme/phone.png') });
await page.close();

await browser.close();
server.kill();
console.log('wrote public/og.png and docs/readme/{hero,result,phone}.png');
