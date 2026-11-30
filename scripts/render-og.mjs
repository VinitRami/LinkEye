// Run after `npm run build`. Serves dist/ with `vite preview`, answers POST /api/inspect with an example
// result (reserved .example hosts only), and saves the share image and the README pictures:
// public/og.png (1200 x 630), docs/readme/hero.png, docs/readme/result.png, docs/readme/phone.png.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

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

const hop = (n, host, domain, kind, status) => ({ n, host, domain, kind, status, note: '', flags: [] });
const example = {
  results: [
    {
      level: 'scam',
      summary: 'This link pretends to be Royal Mail. It ends up on secure-login.example.',
      reasons: [
        { severity: 'danger', text: 'The address puts Royal Mail’s real address in front of a different website, secure-login.example. Scammers do this to fool a quick glance.' },
        { severity: 'danger', text: 'The website was registered 2 days ago. Scam websites are usually brand new.' },
        { severity: 'warn', text: 'A link shortener hid where the link was going.' },
      ],
      hops: [
        hop(1, 'bit.ly', 'bit.ly', 'shortener', 301),
        hop(2, 'go.parcel-track.example', 'parcel-track.example', 'redirect', 302),
        hop(3, 'royalmail.com.secure-login.example', 'secure-login.example', 'final', 200),
      ],
      finalUrl: 'https://royalmail.com.secure-login.example/pay/redelivery?ref=RM48213',
      domain: 'secure-login.example',
      ageDays: 2,
      stopped: null,
    },
  ],
  more: 0,
};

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
