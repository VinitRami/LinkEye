import { FIELD } from './copy';
import { flagIcon, verdictMark } from './icons';
import { inspect } from './engine';
import { EXAMPLES } from './fixtures';
import type { Level, Source, View } from './model';
import { describe, draw } from './render';

function must<T extends Element>(selector: string): T {
  const el = document.querySelector<T>(selector);
  if (!el) throw new Error(`${selector} is missing from the page`);
  return el;
}

const input = must<HTMLTextAreaElement>('#input');
const help = must<HTMLElement>('#input-help');
const submit = must<HTMLButtonElement>('#submit');
const qrInput = must<HTMLInputElement>('#qr');
const viewEl = must<HTMLElement>('#view');
const title = must<HTMLElement>('#results-title');
const note = must<HTMLElement>('#results-note');
const status = must<HTMLElement>('#status');
const banner = must<HTMLElement>('#banner');
const tabsBar = must<HTMLElement>('.t-tabs');
const pill = must<HTMLElement>('.t-tabs-pill');
const tabs = [...tabsBar.querySelectorAll<HTMLButtonElement>('.t-tab')];

const helpDefault = help.textContent ?? '';
const noteDefault = note.textContent ?? '';
const DEFAULT_EXAMPLE = 'likely-scam';
let lastText = '';
let busy = false;

const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
const cssMs = (name: string, fallback: number) => {
  const v = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallback;
};

function show(view: View, focus: boolean): void {
  draw(viewEl, view);
  status.textContent = describe(view);
  // Panel reveal (transitions.dev 07): the panel is drawn closed, then opened on the next frame.
  const slide = viewEl.querySelector<HTMLElement>('.t-panel-slide');
  if (slide) requestAnimationFrame(() => requestAnimationFrame(() => slide.setAttribute('data-open', 'true')));
  if (focus && view.kind !== 'empty' && view.kind !== 'checking') {
    viewEl.querySelector<HTMLElement>('[data-focus]')?.focus();
  }
}

// ---------- The result panel: an example until a real check runs ----------

function setLive(view: View): void {
  title.textContent = view.kind === 'checking' ? 'Checking your link' : 'Your result';
  note.textContent = '';
  tabsBar.setAttribute('data-live', '');
  for (const tab of tabs) tab.setAttribute('aria-pressed', 'false');
}

// Tabs sliding (transitions.dev 16): JS writes the active tab's position onto the pill, CSS tweens it.
function movePill(tab: HTMLElement, animate: boolean): void {
  if (!animate) {
    const prev = pill.style.transition;
    pill.style.transition = 'none';
    pill.style.transform = `translateX(${tab.offsetLeft}px)`;
    pill.style.width = `${tab.offsetWidth}px`;
    void pill.offsetWidth;
    pill.style.transition = prev;
  } else {
    pill.style.transform = `translateX(${tab.offsetLeft}px)`;
    pill.style.width = `${tab.offsetWidth}px`;
  }
}
const activeTab = () => tabs.find((t) => t.getAttribute('aria-pressed') === 'true');

function showExample(name: string, animate: boolean): void {
  const example = EXAMPLES[name];
  const tab = tabs.find((t) => t.dataset.example === name);
  if (!example || !tab) return;
  for (const t of tabs) t.setAttribute('aria-pressed', String(t === tab));
  tabsBar.removeAttribute('data-live');
  title.textContent = 'Example';
  note.textContent = noteDefault;
  movePill(tab, animate);
  show({ kind: 'results', source: 'example', links: [example] }, false);
}

for (const tab of tabs) {
  tab.addEventListener('click', () => {
    const name = tab.dataset.example ?? DEFAULT_EXAMPLE;
    try {
      history.replaceState(null, '', `#example=${name}`);
    } catch {
      // a sandboxed frame can refuse history changes; the example still shows
    }
    showExample(name, true);
  });
}
window.addEventListener('resize', () => {
  const tab = activeTab();
  if (tab) movePill(tab, false);
});
window.addEventListener('hashchange', () => applyHash(true));

function applyHash(animate: boolean): void {
  const name = /^#example=([a-z-]+)$/.exec(location.hash)?.[1];
  showExample(name && EXAMPLES[name] ? name : DEFAULT_EXAMPLE, animate);
}

// ---------- The form ----------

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
    input.classList.remove('is-error');
  }
}

// Error state shake (transitions.dev 12). The message stays until the person edits the box.
function shake(): void {
  input.classList.add('is-error');
  input.classList.remove('is-shaking');
  void input.offsetWidth;
  input.classList.add('is-shaking');
  const total = cssMs('--shake-dur-a', 80) * 2 + cssMs('--shake-dur-b', 60) * 2;
  setTimeout(() => input.classList.remove('is-shaking'), total + 20);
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
    const view: View = { kind: 'error', code: 'offline' };
    setLive(view);
    show(view, true);
    setBusy(false);
    return;
  }
  const checking: View = { kind: 'checking', hop: 1, host: 'your link' };
  setLive(checking);
  show(checking, false);
  await wait(600); // a spinner that flashes for 80 ms feels broken, so it stays at least this long
  const result = await inspect(text);
  setLive(result);
  show(result, true);
  setBusy(false);
}

must<HTMLFormElement>('#check').addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) {
    setFieldError(FIELD.empty);
    shake();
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
  if (qrInput.files?.length) {
    const view: View = { kind: 'error', code: 'preview' };
    setLive(view);
    show(view, true);
  }
  qrInput.value = '';
});

// ---------- Copy link and Try again: one listener for every result the page draws ----------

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

// Text states swap (transitions.dev 04): old label leaves upward, new one rises in.
function swapText(el: Element, next: string): void {
  el.classList.add('is-exit');
  setTimeout(() => {
    el.textContent = next;
    el.classList.remove('is-exit');
    el.classList.add('is-enter-start');
    void (el as HTMLElement).offsetHeight;
    el.classList.remove('is-enter-start');
  }, cssMs('--text-swap-dur', 150));
}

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
  if (label) swapText(label, text);
  status.textContent = message;
  setTimeout(() => {
    button.removeAttribute('data-state');
    if (label) swapText(label, 'Copy link');
  }, 2500);
}

// ---------- Page furniture ----------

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
      if (demo.view.kind !== 'empty') {
        setLive(demo.view);
        show(demo.view, false);
      }
    }
  }
}
