// The Kinetic Type motion layer (docs/DESIGN.md, final prototype). Everything here is decoration on top of
// working HTML: with reduced motion, or without this file, the page still reads and works.
import { h } from './dom';

export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
const $ = <T extends Element>(s: string) => document.querySelector<T>(s);

/** Button labels: the readable label stays one text node; the rolling letters are a hidden copy. */
export function setLabel(span: Element, text: string): void {
  const b = h('span', { class: 'roll__b', 'aria-hidden': 'true' });
  [...text].forEach((c, i) => {
    const s = h('span', { class: 'c' }, c);
    s.style.setProperty('--i', String(i));
    b.append(s);
  });
  span.replaceChildren(h('span', { class: 'roll__a' }, text), b);
}

/** Headline: letters rise and widen on load, then lift and light up near the pointer. */
export function initHeadline(): () => void {
  const h1 = $<HTMLElement>('#hero-title');
  const text = $<HTMLElement>('#h1-text');
  const zone = $<HTMLElement>('#hz');
  if (!h1 || !text || !zone) return () => {};
  const chars: HTMLElement[] = [];
  const words = (text.textContent ?? '').trim().split(/\s+/);
  text.textContent = '';
  let i = 0;
  for (const w of words) {
    const word = h('span', { class: 'word' });
    for (const c of w) {
      const s = h('span', { class: 'ch' }, c);
      s.style.setProperty('--i', String(i++));
      word.append(s);
      chars.push(s);
    }
    text.append(word, ' ');
  }
  let centers: { x: number; y: number }[] = [];
  const measure = () => {
    centers = chars.map((c) => {
      const w = c.parentElement as HTMLElement;
      return { x: w.offsetLeft + c.offsetLeft + c.offsetWidth / 2, y: w.offsetTop + c.offsetTop + c.offsetHeight / 2 };
    });
  };
  const yellow = getComputedStyle(document.documentElement).getPropertyValue('--color-yellow').trim();
  const wave = () => {
    if (reduce) return;
    chars.forEach((c, n) => {
      c.animate(
        [{ transform: 'translateY(0)' }, { transform: 'translateY(-.22em) rotateX(20deg)', color: yellow, offset: 0.4 }, { transform: 'translateY(0)' }],
        { duration: 700, delay: n * 22, easing: 'cubic-bezier(.34,1.56,.64,1)' },
      );
    });
  };
  requestAnimationFrame(() => requestAnimationFrame(() => h1.classList.add('in')));
  setTimeout(() => {
    h1.classList.add('live');
    measure();
    wave();
  }, 1700);
  const extrude = (dx: number, dy: number) => {
    let s = '';
    for (let k = 1; k <= 8; k++) s += `${(dx * k).toFixed(1)}px ${(dy * k).toFixed(1)}px 0 var(--color-blue-deep),`;
    h1.style.textShadow = `${s}${(dx * 16).toFixed(0)}px ${(dy * 20).toFixed(0)}px 24px var(--shade-ink-35)`;
  };
  let ptr: { x: number; y: number } | null = null;
  let raf = 0;
  const react = () => {
    raf = 0;
    if (!ptr || !h1.classList.contains('live')) return;
    const R = parseFloat(getComputedStyle(h1).fontSize) * 1.7;
    chars.forEach((c, n) => {
      const p = centers[n];
      if (!p || !ptr) return;
      const k = Math.max(0, 1 - Math.hypot(ptr.x - p.x, ptr.y - p.y) / R);
      c.style.setProperty('--ly', `${(-k * 0.2).toFixed(3)}em`);
      c.style.setProperty('--lr', `${(k * 22).toFixed(1)}deg`);
      c.style.setProperty('--ls', (1 + k * 0.1).toFixed(3));
      c.classList.toggle('hot', k > 0.55);
    });
    const r = h1.getBoundingClientRect();
    const clamp = (v: number) => Math.max(-1.2, Math.min(1.2, v));
    extrude(clamp((r.width / 2 - ptr.x) / (r.width / 2)) || 0.1, clamp((r.height / 2 - ptr.y) / (r.height / 2)) || 0.1);
  };
  zone.addEventListener('pointermove', (e) => {
    if (reduce || e.pointerType !== 'mouse') return;
    const r = h1.getBoundingClientRect();
    ptr = { x: e.clientX - r.left, y: e.clientY - r.top };
    if (!raf) raf = requestAnimationFrame(react);
  });
  zone.addEventListener('pointerleave', () => {
    ptr = null;
    for (const c of chars) {
      c.style.removeProperty('--ly');
      c.style.removeProperty('--lr');
      c.style.removeProperty('--ls');
      c.classList.remove('hot');
    }
    h1.style.removeProperty('text-shadow');
  });
  zone.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') wave();
  });
  addEventListener('resize', measure);
  return wave;
}

/** The Check button leans toward the pointer (one focal element only). Returns a release function. */
export function initMagnet(row: HTMLElement, button: HTMLElement): () => void {
  const release = () => {
    button.classList.remove('is-magnet');
    button.style.removeProperty('--mx');
    button.style.removeProperty('--my');
  };
  row.addEventListener('pointermove', (e) => {
    if (reduce || !fine) return;
    const r = button.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    if (Math.hypot(dx, dy) > 140) return release();
    button.classList.add('is-magnet');
    button.style.setProperty('--mx', `${(dx * 0.22).toFixed(1)}px`);
    button.style.setProperty('--my', `${(dy * 0.32).toFixed(1)}px`);
  });
  row.addEventListener('pointerleave', release);
  return release;
}

/** The marquee leans and runs faster while you scroll fast, then settles. */
export function initMarquee(): void {
  const rows = [...document.querySelectorAll<HTMLElement>('.mrow')];
  const tracks = [...document.querySelectorAll<HTMLElement>('.track')];
  let lastY = scrollY;
  let vel = 0;
  let raf = 0;
  const decay = () => {
    vel *= 0.9;
    for (const r of rows) r.style.setProperty('--skew', `${(-vel * 0.35).toFixed(2)}deg`);
    for (const t of tracks) {
      const a = t.getAnimations()[0];
      if (a) a.playbackRate = 1 + Math.abs(vel) / 6;
    }
    raf = Math.abs(vel) > 0.05 ? requestAnimationFrame(decay) : 0;
  };
  addEventListener(
    'scroll',
    () => {
      vel = Math.max(-40, Math.min(40, scrollY - lastY));
      lastY = scrollY;
      if (!raf && !reduce) raf = requestAnimationFrame(decay);
    },
    { passive: true },
  );
}

/** A spinning counter (transitions.dev 26, simplified): each digit spins one full turn and lands. */
export function setReel(el: HTMLElement, value: string): void {
  const cols = [...value].map((ch) => {
    if (!/\d/.test(ch)) return h('span', { class: 'col', 'data-to': '0' }, h('span', {}, ch));
    const col = h('span', { class: 'col', 'data-to': String(10 + Number(ch)) });
    for (let k = 0; k < 20; k++) col.append(h('span', {}, String(k % 10)));
    return col;
  });
  for (const col of cols) col.setAttribute('aria-hidden', 'true');
  el.replaceChildren(...cols, h('span', { class: 'sr' }, value));
  for (const col of cols) col.style.transform = `translateY(-${col.dataset.to}em)`;
}

export function spinReels(scope: ParentNode): void {
  [...scope.querySelectorAll<HTMLElement>('.reel .col')].forEach((col, i) => {
    col.style.transition = 'none';
    col.style.transform = 'translateY(0)';
    void col.offsetHeight;
    col.style.transition = '';
    col.style.setProperty('--d', `${i * 120}ms`);
    col.style.transform = `translateY(-${col.dataset.to}em)`;
  });
}

/** Stop cards lean toward the pointer, and their block shadow moves the other way. */
export function tilt(card: HTMLElement): void {
  card.addEventListener('pointermove', (e) => {
    if (reduce || e.pointerType !== 'mouse') return;
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width - 0.5;
    const py = (e.clientY - r.top) / r.height - 0.5;
    card.classList.add('is-tilting');
    card.style.setProperty('--ry', `${(px * 14).toFixed(1)}deg`);
    card.style.setProperty('--rx', `${(-py * 14).toFixed(1)}deg`);
    card.style.setProperty('--sx', `${(6 - px * 14).toFixed(1)}px`);
    card.style.setProperty('--sy', `${(6 - py * 14).toFixed(1)}px`);
  });
  card.addEventListener('pointerleave', () => {
    card.classList.remove('is-tilting');
    for (const p of ['--rx', '--ry', '--sx', '--sy']) card.style.removeProperty(p);
  });
}

/** Footer wordmark: each letter is its own element so it can light up under the pointer. */
export function initGiant(): void {
  const g = $<HTMLElement>('#giant');
  if (!g) return;
  const t = g.textContent ?? '';
  g.replaceChildren(...[...t].map((c) => h('span', {}, c)));
}

/** Header turns black and slims after you scroll; on phones a Menu button opens the links; back to top. */
export function initHeader(): void {
  const head = $<HTMLElement>('#site-head');
  const menuBtn = $<HTMLButtonElement>('#menu-btn');
  const menuLabel = $<HTMLElement>('#menu-label');
  const navLinks = $<HTMLElement>('#nav-links');
  const toTop = $<HTMLAnchorElement>('#to-top');
  const h1 = $<HTMLElement>('#hero-title');
  if (!head) return;
  let raf = 0;
  const onScroll = () => {
    raf = 0;
    head.classList.toggle('is-stuck', scrollY > 24);
    if (!toTop) return;
    const max = document.documentElement.scrollHeight - innerHeight;
    toTop.style.setProperty('--p', (1 - (max > 0 ? Math.min(1, scrollY / max) : 0)).toFixed(3));
    toTop.classList.toggle('show', scrollY > innerHeight * 0.8);
  };
  addEventListener('scroll', () => {
    if (!raf) raf = requestAnimationFrame(onScroll);
  }, { passive: true });
  onScroll();
  if (menuBtn && menuLabel && navLinks) {
    const setMenu = (open: boolean) => {
      head.classList.toggle('open', open);
      menuBtn.setAttribute('aria-expanded', String(open));
      menuLabel.textContent = open ? 'Close' : 'Menu';
    };
    menuBtn.addEventListener('click', () => setMenu(!head.classList.contains('open')));
    navLinks.addEventListener('click', (e) => {
      if ((e.target as Element).closest('a')) setMenu(false);
    });
    head.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && head.classList.contains('open')) {
        setMenu(false);
        menuBtn.focus();
      }
    });
  }
  toTop?.addEventListener('click', (e) => {
    e.preventDefault();
    scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    h1?.focus({ preventScroll: true });
  });
}
