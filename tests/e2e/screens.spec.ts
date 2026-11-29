// Photographs every design state at 320, 375, 414, 768 and 1440 px, in light and dark, and checks the
// rules that a screenshot can't: no sideways scroll, no clickable text wrapping to two lines, touch
// targets of 44 px or more, and no console errors (the preview server sends the real CSP, so an
// inline style or an outside host shows up here).
import { expect, test, type Page } from '@playwright/test';

const states = [
  'empty',
  'checking',
  'safe',
  'careful',
  'scam',
  'long',
  'multi',
  'qr',
  'invalid',
  'timeout',
  'blocked',
  'offline',
  'server',
  'preview',
] as const;
const widths = [320, 375, 414, 768, 1440] as const;
const schemes = ['light', 'dark'] as const;

function watch(page: Page): string[] {
  const problems: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') problems.push(m.text());
  });
  page.on('pageerror', (e) => problems.push(e.message));
  return problems;
}

async function settle(page: Page): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  // the result panel opens one frame after it is drawn (transitions.dev panel reveal)
  await page.waitForFunction(() => !document.querySelector('.t-panel-slide[data-open="false"]'));
}

for (const colorScheme of schemes) {
  for (const width of widths) {
    test.describe(`${colorScheme} ${width}px`, () => {
      test.use({ viewport: { width, height: width < 500 ? 780 : 900 }, colorScheme, reducedMotion: 'reduce' });

      for (const state of states) {
        test(state, async ({ page }) => {
          const problems = watch(page);
          await page.goto(`/?demo=${state}`);
          await settle(page);

          const layout = await page.evaluate(() => {
            const wrapped: string[] = [];
            const small: string[] = [];
            for (const el of document.querySelectorAll<HTMLElement>('.btn, .t-tab, .nav__links a, .foot__links a')) {
              const label = (el.textContent ?? '').trim().slice(0, 30);
              if (el.getClientRects().length === 0) continue; // not rendered (e.g. example tabs during a live check)
              if (el.getClientRects().length > 1) wrapped.push(label);
              if (el.getBoundingClientRect().height < 44) small.push(label);
              if (el.matches('.btn') && el.getBoundingClientRect().height > 56) wrapped.push(`${label} (tall)`);
            }
            return {
              sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              wrapped,
              small,
            };
          });

          expect(layout.sideways, 'sideways scroll').toBeLessThanOrEqual(0);
          expect(layout.wrapped, 'clickable text that wraps').toEqual([]);
          expect(layout.small, 'touch targets under 44px').toEqual([]);
          expect(problems, 'console errors').toEqual([]);

          await page.screenshot({ path: `design/screenshots/${colorScheme}/${width}-${state}.png`, fullPage: true });
        });
      }
    });
  }
}

test.describe('laptop fold', () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test('the headline, the box and the Check button all fit above the fold at 1280x800', async ({ page }) => {
    await page.goto('/');
    await settle(page);
    const bottom = await page.locator('#submit').evaluate((el) => el.getBoundingClientRect().bottom);
    expect(bottom).toBeLessThanOrEqual(800);
  });
});

test.describe('behaviour at 375px', () => {
  test.use({ viewport: { width: 375, height: 780 } });

  test('examples are tabs, and only a safe result offers Open anyway', async ({ page }) => {
    const problems = watch(page);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Likely scam' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Likely scam' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('link', { name: 'Open anyway' })).toHaveCount(0);
    await expect(page.locator('.lens a, .url a, .hop__host a')).toHaveCount(0);

    await page.getByRole('button', { name: 'Looks safe' }).click();
    await expect(page.getByRole('heading', { name: 'Looks safe' })).toBeVisible();
    const open = page.getByRole('link', { name: 'Open anyway' });
    await expect(open).toHaveAttribute('rel', 'noopener noreferrer');
    await expect(open).toHaveAttribute('target', '_blank');
    expect(page.url()).toContain('#example=looks-safe');
    expect(problems).toEqual([]);
  });

  test('the address under the lens mutes the decoy and highlights the real website', async ({ page }) => {
    await page.goto('/');
    const lens = page.locator('.lens');
    await expect(lens.locator('.host__sub')).toHaveText('royalmail.com.');
    await expect(lens.locator('.host__reg')).toHaveText('secure-login.example');
    await expect(page.locator('.lens__note')).toContainText('The real website is secure-login.example');
  });

  test('Copy link puts the address on the clipboard and swaps its label', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/');
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('button', { name: 'Copied' })).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toBe('https://royalmail.com.secure-login.example/pay/redelivery?ref=RM48213');
  });

  test('an empty submit explains itself and marks the field', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.locator('#input-help')).toContainText('Nothing to check yet');
    await expect(page.locator('#input')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#input')).toHaveClass(/is-error/);
    await expect(page.locator('#input')).toBeFocused();
  });

  test('a real submit says checking is not switched on, instead of inventing a verdict', async ({ page }) => {
    await page.goto('/');
    await page.locator('#input').fill('https://example.com/a');
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByRole('heading', { name: 'Checking isn’t switched on yet.' })).toBeVisible({ timeout: 4000 });
    await expect(page.locator('#results-title')).toHaveText('Your result');
  });

  test('the first Tab stop is the skip link and focus is drawn at once', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skip = page.getByRole('link', { name: 'Skip to the checker' });
    await expect(skip).toBeFocused();
    const outline = await skip.evaluate((el) => getComputedStyle(el).outlineWidth);
    expect(outline).toBe('3px');
  });

  test('going offline shows the banner and coming back hides it', async ({ page, context }) => {
    await page.goto('/');
    await expect(page.locator('#banner')).toBeHidden();
    await context.setOffline(true);
    await expect(page.locator('#banner')).toBeVisible();
    await context.setOffline(false);
    await expect(page.locator('#banner')).toBeHidden();
  });

  test('a long chain folds its middle steps and keeps the first and last two', async ({ page }) => {
    await page.goto('/?demo=long');
    await expect(page.locator('.trace:not(.trace--nested) > .hop')).toHaveCount(5);
    await page.getByText('Show 5 more steps').click();
    await expect(page.locator('.trace--nested .hop')).toHaveCount(5);
  });
});
