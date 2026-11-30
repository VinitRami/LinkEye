// Reads src/styles/tokens.css and checks the colour pairs the site really renders (one light palette).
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

// [foreground, background, minimum ratio, what it is]
const text = 4.5;
const ui = 3;
const pairs = [
  ['black', 'white', 7, 'body text'],
  ['grey', 'white', text, 'secondary text and help'],
  ['sub', 'white', text, 'muted part of an address, before the real website'],
  ['white', 'blue', text, 'hero text, header links and captions on the blue field'],
  ['yellow', 'blue', ui, 'focus ring and highlight edge on the blue field'],
  ['black', 'yellow', 7, 'text on the highlighter, yellow buttons and the How it works band'],
  ['yellow', 'black', text, 'footer headings, back-to-top arrow, tags on black'],
  ['white', 'black', 7, 'text on black bands'],
  ['mute-dark', 'black', text, 'small print on black'],
  ['mute-dark-2', 'black', text, 'notes and stop codes on black'],
  ['red', 'white', text, 'Likely scam verdict and stop labels'],
  ['white', 'red', text, 'Likely scam stamp'],
  ['red', 'scam-wash', text, 'last stop label on its wash'],
  ['black', 'scam-wash', 7, 'last stop text on its wash'],
  ['green-ink', 'white', text, 'Looks safe heading'],
  ['amber-ink', 'white', text, 'Be careful heading'],
  ['black', 'green', text, 'Looks safe stamp'],
  ['black', 'amber', text, 'Be careful stamp'],
  ['blue', 'white', text, 'stop numbers and counters'],
  ['black', 'tint', 7, 'text on tinted cards, the questions band and the text box'],
  ['grey', 'tint', text, 'placeholder text in the box'],
  ['black', 'white', ui, 'focus outline, borders and button edges on white'],
];

let failures = 0;
for (const [mode, tokens] of [['palette', light]]) {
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
console.log(failures ? `\n${failures} check(s) failed.` : '\nAll contrast checks passed.');
process.exit(failures ? 1 : 0);
