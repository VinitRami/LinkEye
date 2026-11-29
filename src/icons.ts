// Hand-built marks. One stroke weight, one voice. Each verdict has its own outline, so the verdict
// can be read without colour: circle with a tick, triangle with a bar, octagon with a cross.
import { s } from './dom';
import type { Level, Severity } from './model';

function svg(viewBox: string, cls: string, ...kids: SVGElement[]): SVGSVGElement {
  return s('svg', { viewBox, class: cls, 'aria-hidden': 'true', focusable: 'false' }, ...kids);
}

export function verdictMark(level: Level, cls = 'vmark'): SVGSVGElement {
  if (level === 'safe') {
    return svg('0 0 48 48', cls, s('circle', { cx: '24', cy: '24', r: '20' }), s('path', { d: 'M15 25l7 7 12-14' }));
  }
  if (level === 'careful') {
    return svg(
      '0 0 48 48',
      cls,
      s('path', { d: 'M24 6L43 40H5Z' }),
      s('path', { d: 'M24 18v11' }),
      s('circle', { cx: '24', cy: '34', r: '1.8', class: 'vmark__dot' }),
    );
  }
  return svg(
    '0 0 48 48',
    cls,
    s('path', { d: 'M16.35 5.52h15.3l10.83 10.83v15.3L31.65 42.48h-15.3L5.52 31.65v-15.3Z' }),
    s('path', { d: 'M17 17l14 14M31 17L17 31' }),
  );
}

export function flagIcon(severity: Severity): SVGSVGElement {
  if (severity === 'warn') {
    return svg(
      '0 0 16 16',
      'ficon',
      s('path', { d: 'M8 2l6.5 11.5h-13Z' }),
      s('path', { d: 'M8 6.5v3.2' }),
      s('circle', { cx: '8', cy: '11.6', r: '0.8', class: 'vmark__dot' }),
    );
  }
  return svg(
    '0 0 16 16',
    'ficon',
    s('path', { d: 'M5.45 1.84h5.1l3.61 3.61v5.1l-3.61 3.61h-5.1l-3.61-3.61v-5.1Z' }),
    s('path', { d: 'M5.7 5.7l4.6 4.6M10.3 5.7l-4.6 4.6' }),
  );
}

export function chevron(): SVGSVGElement {
  return svg('0 0 16 16', 'chev', s('path', { d: 'M4 6l4 4 4-4' }));
}

/** Ten segments, one per possible hop. `done` of them are filled. */
export function ring(done: number, max = 10): SVGSVGElement {
  const step = 360 / max;
  const gap = 9;
  const segments: SVGElement[] = [];
  for (let i = 0; i < max; i++) {
    const from = ((-90 + i * step + gap / 2) * Math.PI) / 180;
    const to = ((-90 + (i + 1) * step - gap / 2) * Math.PI) / 180;
    const p = (a: number) => `${(60 + 50 * Math.cos(a)).toFixed(2)} ${(60 + 50 * Math.sin(a)).toFixed(2)}`;
    const state = i < done - 1 ? 'is-done' : i === done - 1 ? 'is-now' : 'is-wait';
    segments.push(s('path', { d: `M${p(from)}A50 50 0 0 1 ${p(to)}`, class: `ring__seg ${state}` }));
  }
  return svg(
    '0 0 120 120',
    'ring',
    ...segments,
    s('text', { x: '60', y: '60', class: 'ring__num', 'text-anchor': 'middle', 'dominant-baseline': 'central' }, String(done)),
  );
}
