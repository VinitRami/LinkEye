// The favicon is its own file and can't read CSS, so it repeats three brand colours. This keeps them equal to
// src/styles/tokens.css, and keeps the mark the same as the header's: white ring, yellow dot, blue field.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const tokens = readFileSync(new URL('../../src/styles/tokens.css', import.meta.url), 'utf8');
const svg = readFileSync(new URL('../../public/favicon.svg', import.meta.url), 'utf8');
const hexOf = (name: string) => new RegExp(`--color-${name}:[^;]+;\\s*/\\*\\s*(#[0-9a-f]{6})`, 'i').exec(tokens)?.[1]?.toLowerCase();

describe('favicon', () => {
  it('uses only the brand blue, white and yellow from tokens.css', () => {
    const used = new Set((svg.match(/#[0-9a-f]{6}/gi) ?? []).map((h) => h.toLowerCase()));
    expect(used).toEqual(new Set([hexOf('blue'), hexOf('white'), hexOf('yellow')]));
  });

  it('is the header mark: a white ring around a yellow dot on blue', () => {
    expect(svg).toMatch(new RegExp(`fill="${hexOf('blue')}"`, 'i'));
    expect(svg).toMatch(new RegExp(`stroke="${hexOf('white')}"`, 'i'));
    expect(svg).toMatch(new RegExp(`<circle[^>]*fill="${hexOf('yellow')}"`, 'i'));
  });
});
