// Reads src/styles/tokens.css and checks the colour pairs the site really renders, in light and dark.
// WCAG 2.x contrast. Also flags any colour that falls outside the sRGB gamut (it would be clipped).
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles/tokens.css', import.meta.url), 'utf8');

function readBlock(from) {
  const start = css.indexOf('{', from);
  const end = css.indexOf('}', start);
  return css.slice(start + 1, end);
}
function readTokens(block) {
  const out = {};
  for (const m of block.matchAll(/--color-([\w-]+):\s*oklch\(([\d.]+)%\s+([\d.]+)\s+([\d.]+)\)/g)) {
    out[m[1]] = { L: Number(m[2]) / 100, C: Number(m[3]), H: Number(m[4]) };
  }
  return out;
}

const light = readTokens(readBlock(css.indexOf(':root')));
const mediaAt = css.indexOf('@media (prefers-color-scheme: dark)');
const dark = { ...light, ...readTokens(readBlock(css.indexOf(':root', mediaAt))) };

function toLinear({ L, C, H }) {
  const h = (H * Math.PI) / 180;
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const clip = (x) => Math.min(1, Math.max(0, x));
const inGamut = (rgb) => rgb.every((x) => x > -0.002 && x < 1.002);
const luminance = (rgb) => {
  const [r, g, b] = rgb.map(clip);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [hi, lo] = [luminance(toLinear(a)), luminance(toLinear(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
// Largest chroma that still fits in sRGB at this lightness and hue (binary search).
function maxChroma({ L, H }) {
  let lo = 0;
  let hi = 0.4;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (inGamut(toLinear({ L, C: mid, H }))) lo = mid;
    else hi = mid;
  }
  return lo;
}
const gamma = (x) => (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
const hex = (c) =>
  '#' +
  toLinear(c)
    .map((x) => Math.round(gamma(clip(x)) * 255).toString(16).padStart(2, '0'))
    .join('');

// [foreground, background, minimum ratio, what it is]
const text = 4.5;
const ui = 3;
const pairs = [
  ['ink', 'paper', 7, 'body text'],
  ['ink', 'paper-2', 7, 'body text on a panel'],
  ['ink-2', 'paper', text, 'secondary text'],
  ['muted', 'paper', text, 'helper text'],
  ['muted', 'paper-2', text, 'helper text on a panel'],
  ['muted', 'paper-3', text, 'helper text on the offline banner'],
  ['accent', 'paper', text, 'links'],
  ['accent-ink', 'accent', text, 'primary button label'],
  ['accent-ink', 'accent-hover', text, 'primary button label, hover'],
  ['ink', 'paper-3', text, 'text on the offline banner'],
  ['ink-2', 'paper-3', text, 'example tab labels on the tab bar'],
  ['muted', 'paper', text, 'muted part of an address (before the real domain)'],
  ['focus', 'paper', ui, 'focus ring on the page'],
  ['focus', 'paper-2', ui, 'focus ring on a panel'],
  ['edge', 'paper', ui, 'input and button outline'],
  ['safe-ink', 'safe-wash', text, 'Looks safe label'],
  ['careful-ink', 'careful-wash', text, 'Be careful label'],
  ['scam-ink', 'scam-wash', text, 'Likely scam label'],
  ['ink', 'safe-wash', 7, 'verdict summary, safe'],
  ['ink', 'careful-wash', 7, 'verdict summary, careful'],
  ['ink', 'scam-wash', 7, 'verdict summary, scam'],
  ['safe-ink', 'paper', ui, 'safe icon on the page'],
  ['careful-ink', 'paper', text, 'warning icon and text on the page'],
  ['scam-ink', 'paper', text, 'danger icon and text on the page'],
];

let failures = 0;
for (const [mode, tokens] of [['light', light], ['dark', dark]]) {
  console.log(`\n${mode}`);
  for (const [name, t] of Object.entries(tokens)) {
    if (!inGamut(toLinear(t))) {
      failures++;
      console.log(
        `  FAIL gamut   ${name} oklch(${(t.L * 100).toFixed(1)}% ${t.C} ${t.H}) is outside sRGB; max chroma here is ${maxChroma(t).toFixed(3)}`,
      );
    }
  }
  for (const [fg, bg, min, what] of pairs) {
    const a = tokens[fg];
    const b = tokens[bg];
    if (!a || !b) {
      failures++;
      console.log(`  FAIL missing ${fg} or ${bg}`);
      continue;
    }
    const r = ratio(a, b);
    const ok = r >= min;
    if (!ok) failures++;
    console.log(`  ${ok ? 'ok  ' : 'FAIL'} ${r.toFixed(2).padStart(5)} (needs ${min})  ${fg} on ${bg}: ${what}`);
  }
}
console.log('\nHex values (for the favicon and theme-color meta tags only):');
for (const mode of ['light', 'dark']) {
  const t = mode === 'light' ? light : dark;
  console.log(`  ${mode}: paper ${hex(t.paper)} ink ${hex(t.ink)} accent ${hex(t.accent)}`);
}
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll contrast checks passed.');
process.exit(failures ? 1 : 0);
