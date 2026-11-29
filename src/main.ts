import { FIELD } from './copy';
import { flagIcon, verdictMark } from './icons';
import { inspect } from './engine';
import { EXAMPLES } from './fixtures';
import type { Level, Source, View } from './model';
import { describe, draw } from './render';

function must<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`#${id} is missing from the page`);
  return el as T;
}

const form = must<HTMLFormElement>('check');
const input = must<HTMLTextAreaElement>('input');
const help = must<HTMLElement>('input-help');
const submit = must<HTMLButtonElement>('submit');
const qrInput = must<HTMLInputElement>('qr');
const viewEl = must<HTMLElement>('view');
const emptyEl = must<HTMLElement>('empty');
const status = must<HTMLElement>('status');
const banner = must<HTMLElement>('banner');

const helpDefault = help.textContent ?? '';
let lastText = '';
let busy = false;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

function show(view: View, focus: boolean): void {
  draw(viewEl, emptyEl, view);
  status.textContent = describe(view);
  if (focus && view.kind !== 'empty' && view.kind !== 'checking') {
    viewEl.querySelector<HTMLElement>('[data-focus]')?.focus();
  }
}

function setFieldError(message: string | null): void {
  help.replaceChildren();
  if (message) {
    help.setAttribute('data-state', 'error');
    help.append(flagIcon('danger'), message);
    input.setAttribute('aria-invalid', 'true');
  } else {
    help.removeAttribute('data-state');
    help.textContent = helpDefault;
    input.removeAttribute('aria-invalid');
  }
}

function setBusy(on: boolean): void {
  busy = on;
  submit.setAttribute('aria-disabled', String(on));
  submit.textContent = on ? 'Checking…' : 'Check';
}

async function run(text: string, _source: Source): Promise<void> {
  if (busy) return;
  lastText = text;
  setBusy(true);
  if (!navigator.onLine) {
    show({ kind: 'error', code: 'offline' }, true);
    setBusy(false);
    return;
  }
  show({ kind: 'checking', hop: 1, host: 'your link' }, false);
  await wait(600); // a spinner that flashes for 80 ms feels broken, so it stays at least this long
  show(await inspect(text), true);
  setBusy(false);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    setFieldError(FIELD.empty);
    input.focus();
    return;
  }
  setFieldError(null);
  void run(text, 'text');
});

input.addEventListener('input', () => {
  if (input.hasAttribute('aria-invalid')) setFieldError(null);
});

qrInput.addEventListener('change', () => {
  // shortcut: QR decoding arrives in Phase 2 (a maintained in-browser decoder). Say so, don't guess.
  if (qrInput.files?.length) show({ kind: 'error', code: 'preview' }, true);
  qrInput.value = '';
});

// Copy link, and Try again. One listener for every result the page will ever draw.
document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const copy = target.closest<HTMLButtonElement>('[data-copy]');
  if (copy) {
    void copyLink(copy);
    return;
  }
  if (target.closest('[data-action="retry"]')) {
    if (lastText) void run(lastText, 'text');
    else input.focus();
  }
});

async function copyLink(button: HTMLButtonElement): Promise<void> {
  const label = button.querySelector('.btn__label');
  let message = 'Link copied.';
  let text = 'Copied';
  try {
    await navigator.clipboard.writeText(button.dataset.copy ?? '');
    button.setAttribute('data-state', 'copied');
  } catch {
    message = 'Couldn’t copy the link. Select it and copy it by hand.';
    text = 'Couldn’t copy';
    button.setAttribute('data-state', 'failed');
  }
  if (label) label.textContent = text;
  status.textContent = message;
  setTimeout(() => {
    button.removeAttribute('data-state');
    if (label) label.textContent = 'Copy link';
  }, 2500);
}

// "See an example" links look like #example=likely-scam.
function applyHash(focus: boolean): void {
  const name = /^#example=([a-z-]+)$/.exec(location.hash)?.[1];
  const example = name ? EXAMPLES[name] : undefined;
  if (example) show({ kind: 'results', source: 'example', links: [example] }, focus);
}
window.addEventListener('hashchange', () => applyHash(true));

for (const el of document.querySelectorAll<HTMLElement>('[data-mark]')) {
  const level = el.dataset.mark as Level | undefined;
  if (level === 'safe' || level === 'careful' || level === 'scam') el.replaceChildren(verdictMark(level));
}

const syncOnline = () => {
  banner.hidden = navigator.onLine;
};
window.addEventListener('online', syncOnline);
window.addEventListener('offline', syncOnline);
syncOnline();

applyHash(false);

// Only in `vite build --mode demo`. Dropped from the production build.
if (import.meta.env.MODE === 'demo') {
  const state = new URLSearchParams(location.search).get('demo');
  if (state) {
    const { demoState } = await import('./demo');
    const demo = demoState(state);
    if (demo) {
      if (demo.text) input.value = demo.text;
      if (demo.field) setFieldError(demo.field);
      if (demo.offline) banner.hidden = false;
      show(demo.view, false);
    }
  }
}
