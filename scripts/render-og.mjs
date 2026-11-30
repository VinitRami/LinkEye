// Renders design/og-source.html to public/og.png at exactly 1200 x 630 (the Open Graph size).
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const source = new URL('../design/og-source.html', import.meta.url);
const out = fileURLToPath(new URL('../public/og.png', import.meta.url));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.goto(source.href);
await page.waitForFunction(() => document.body.dataset.ready === 'yes');
await page.screenshot({ path: out });
await browser.close();
console.log(`wrote ${out}`);
