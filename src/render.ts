// Turns a View into elements. Every string goes through dom.h, so nothing here can inject markup.
import { h, type Child } from './dom';
import { chevron, flagIcon, ring, verdictMark } from './icons';
import type { ErrorCode, Flag, Hop, HopKind, Level, LinkResult, Source, View } from './model';

export const LABEL: Record<Level, string> = { safe: 'Looks safe', careful: 'Be careful', scam: 'Likely scam' };

const CAVEAT: Record<Level, string> = {
  safe: 'No red flags found is not a guarantee. Only open links you were expecting.',
  careful: 'Check with the company another way, such as its official app, before you go any further.',
  scam: 'Don’t open it or enter any details. If it came in a text or email, delete it.',
};

const KIND: Record<HopKind, string> = {
  start: 'Link you pasted',
  shortener: 'Link shortener',
  tracking: 'Tracking redirect',
  redirect: 'Redirect',
  final: 'Final page',
};

const OVERVIEW: Record<Level, string> = {
  safe: 'None of them has a red flag. That is not a guarantee.',
  careful: 'Look at the ones marked Be careful before you open anything.',
  scam: 'At least one looks like a scam. Open the worst one first to see why.',
};

const RANK: Record<Level, number> = { safe: 0, careful: 1, scam: 2 };

const ERRORS: Record<ErrorCode, { title: string; text: string; retry?: boolean; partial?: string }> = {
  timeout: {
    title: 'This link took too long to answer.',
    text: 'We stopped waiting after 8 seconds. Slow or silent sites are sometimes throwaway pages. Don’t open it if you weren’t expecting it.',
    retry: true,
    partial: 'What we could check without the site',
  },
  blocked: {
    title: 'LinkEye can’t follow this link.',
    text: 'It points to an address inside a private network, such as 192.168.0.1. Our server won’t connect to those, and real parcel or bank links never use them.',
    partial: 'What we could see',
  },
  server: {
    title: 'Our checker didn’t answer.',
    text: 'That’s a problem on our side, not with the link. Try again in a minute.',
    retry: true,
  },
  offline: {
    title: 'You’re offline.',
    text: 'Checks that run on your phone still work, so here is what we found. Following the link needs a connection.',
    retry: true,
    partial: 'What we found on your phone',
  },
  preview: {
    title: 'Checking isn’t switched on yet.',
    text: 'This is a design preview. It shows how results will look, using sample data. Try one of the examples under the form.',
  },
};

function reveal<T extends HTMLElement>(el: T, i: number): T {
  el.classList.add('reveal');
  el.style.setProperty('--i', String(i));
  return el;
}

/** A result panel starts closed; main.ts opens it on the next frame so the panel-reveal transition runs. */
function panel<T extends HTMLElement>(el: T): T {
  el.classList.add('t-panel-slide');
  el.setAttribute('data-open', 'false');
  return el;
}

/**
 * Splits a host into the part anyone can write (muted) and the registrable domain that says who really
 * runs the site (highlighted). "royalmail.com.secure-login.example" becomes
 * "royalmail.com." + "secure-login.example".
 */
function hostEl(host: string, domain: string, cls = 'host'): HTMLSpanElement {
  const sub = domain && host.endsWith(domain) ? host.slice(0, host.length - domain.length) : '';
  const reg = sub ? domain : host;
  return h('span', { class: cls }, sub ? h('span', { class: 'host__sub' }, sub) : null, h('span', { class: 'host__reg' }, reg));
}

/** True when the part before the domain could fool someone. "www." on its own can't. */
function hasDecoy(host: string, domain: string): boolean {
  const sub = host.endsWith(domain) ? host.slice(0, host.length - domain.length) : '';
  return sub !== '' && sub !== 'www.';
}

function flagList(flags: Flag[], cls = 'flags'): HTMLUListElement {
  return h(
    'ul',
    { class: cls },
    ...flags.map((f) =>
      h(
        'li',
        { class: `flag flag--${f.severity}` },
        flagIcon(f.severity),
        h('span', {}, h('span', { class: 'sr-only' }, f.severity === 'danger' ? 'Serious: ' : 'Warning: '), f.text),
      ),
    ),
  );
}

function reasonList(reasons: Flag[]): HTMLElement {
  const wrap = h('div', {}, flagList(reasons.slice(0, 3)));
  const rest = reasons.slice(3);
  if (rest.length) {
    wrap.append(
      h(
        'details',
        { class: 'more' },
        h('summary', {}, `Show ${rest.length} more ${rest.length === 1 ? 'reason' : 'reasons'}`),
        flagList(rest),
      ),
    );
  }
  return wrap;
}

function hopItem(hop: Hop, total: number, i: number): HTMLLIElement {
  const tone = hop.flags.some((f) => f.severity === 'danger') ? ' hop--danger' : hop.flags.length ? ' hop--warn' : '';
  // The note says in words what the code means, so the code stays a plain number for analysts.
  const status = hop.status === null ? 'No answer' : String(hop.status);
  return reveal(
    h(
      'li',
      { class: `hop${tone}` },
      h('span', { class: 'hop__node', 'aria-hidden': 'true' }, String(hop.n)),
      h(
        'div',
        { class: 'hop__body' },
        h('p', { class: 'hop__host' }, h('span', { class: 'sr-only' }, `Step ${hop.n} of ${total}: `), hostEl(hop.host, hop.domain)),
        h('p', { class: 'hop__meta' }, h('span', { class: 'tag' }, KIND[hop.kind]), h('span', { class: 'code' }, status)),
        h('p', { class: 'hop__note' }, hop.note),
        hop.flags.length ? flagList(hop.flags, 'flags flags--tight') : null,
      ),
    ),
    i,
  );
}

/** Long chains show the first two and last two stops and fold the rest away. */
function trace(hops: Hop[], nested = false): HTMLOListElement {
  const ol = h('ol', { class: nested ? 'trace trace--nested' : 'trace' });
  const total = hops.length;
  if (total <= 6 || nested) {
    hops.forEach((hop, i) => ol.append(hopItem(hop, nested ? hop.n : total, i)));
    return ol;
  }
  const mid = hops.slice(2, -2);
  hops.slice(0, 2).forEach((hop, i) => ol.append(hopItem(hop, total, i)));
  ol.append(
    reveal(
      h(
        'li',
        { class: 'hop hop--gap' },
        h('span', { class: 'hop__node', 'aria-hidden': 'true' }, '…'),
        h(
          'details',
          { class: 'hop__fold' },
          h('summary', {}, `Show ${mid.length} more steps`),
          trace(
            mid.map((hop) => hop),
            true,
          ),
        ),
      ),
      2,
    ),
  );
  hops.slice(-2).forEach((hop, i) => ol.append(hopItem(hop, total, i + 3)));
  return ol;
}

/** The link is only live for a full "Looks safe" result, and only for http or https. */
function openHref(link: LinkResult): string | null {
  if (link.level !== 'safe' || link.partial) return null;
  try {
    const url = new URL(link.finalUrl);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

function actions(link: LinkResult): HTMLElement {
  const open = openHref(link);
  return h(
    'div',
    { class: 'actions-wrap' },
    h(
      'div',
      { class: 'actions' },
      h('button', { type: 'button', class: 'btn btn--quiet', 'data-copy': link.finalUrl }, h('span', { class: 'btn__label t-text-swap' }, 'Copy link')),
      open ? h('a', { class: 'btn btn--quiet', href: open, target: '_blank', rel: 'noopener noreferrer' }, 'Open anyway') : null,
    ),
    open ? h('p', { class: 'help' }, 'Opens in a new tab. Only continue if you were expecting this link.') : null,
  );
}

function section(...kids: Child[]): HTMLElement {
  return h('section', { class: 'result__sec' }, ...kids);
}

function linkBody(link: LinkResult): HTMLElement[] {
  const last = link.hops.at(-1);
  const host = last?.host ?? '';
  const domain = last?.domain ?? host;
  const lensNote = hasDecoy(host, domain)
    ? `The real website is ${domain}. Anything written before it is only a label, and anyone can put a brand name there.`
    : `The real website is ${domain}.`;
  return [
    section(
      h('h4', { class: 'label' }, link.reasons.length ? 'Why' : 'What we checked'),
      link.reasons.length
        ? reasonList(link.reasons)
        : h('p', { class: 'plain' }, 'The website name, how the address is built, and how old the site is.'),
    ),
    section(
      h('h4', { class: 'label' }, 'It ends up at'),
      h('p', { class: 'lens' }, hostEl(host, domain)),
      h('p', { class: 'lens__note' }, lensNote),
      h('p', { class: 'url' }, link.finalUrl),
      h('p', { class: 'help' }, 'We don’t open it for you.'),
      actions(link),
    ),
    section(h('h4', { class: 'label' }, 'Every stop on the way'), trace(link.hops)),
    section(h('p', { class: 'caveat' }, CAVEAT[link.level] + (link.partial ? ' A partial check can miss things.' : ''))),
  ];
}

function sourceNote(source: Source): HTMLElement | null {
  if (source === 'qr') {
    return section(
      h('p', { class: 'note' }, 'Read from your image. The image stayed on your device. If this code was on a sign, check it hasn’t been stuck over another one.'),
    );
  }
  return null;
}

function singleResult(link: LinkResult, source: Source): HTMLElement {
  return panel(
    h(
      'article',
      { class: `result result--${link.level}` },
      h(
        'header',
        { class: 'verdict' },
        verdictMark(link.level, 'vmark verdict__mark'),
        h(
          'div',
          { class: 'verdict__text' },
          h('h3', { class: 'verdict__label', tabindex: '-1', 'data-focus': '' }, LABEL[link.level]),
          link.partial ? h('p', { class: 'verdict__tag' }, h('span', { class: 'tag tag--quiet' }, 'Partial check')) : null,
          h('p', { class: 'verdict__summary' }, link.summary),
        ),
      ),
      sourceNote(source),
      ...linkBody(link),
    ),
  );
}

function linkItem(link: LinkResult, open: boolean): HTMLLIElement {
  const host = link.hops.at(-1)?.host ?? '';
  const domain = link.hops.at(-1)?.domain ?? host;
  return h(
    'li',
    {},
    h(
      'details',
      { class: `link-item result--${link.level}`, open: open ? '' : undefined },
      h(
        'summary',
        {},
        verdictMark(link.level, 'vmark link-item__mark'),
        h('span', { class: 'link-item__text' }, hostEl(host, domain), h('span', { class: 'link-item__verdict' }, LABEL[link.level])),
        chevron(),
      ),
      h('div', { class: 'link-item__body' }, h('p', { class: 'verdict__summary' }, link.summary), ...linkBody(link)),
    ),
  );
}

function multiResult(links: LinkResult[], source: Source): HTMLElement {
  const sorted = [...links].sort((a, b) => RANK[b.level] - RANK[a.level]);
  const worst = sorted[0]?.level ?? 'safe';
  return panel(
    h(
      'article',
      { class: 'multi' },
      h(
        'header',
        { class: 'overview' },
        h('h3', { class: 'overview__title', tabindex: '-1', 'data-focus': '' }, `${links.length} links found`),
        h('p', { class: 'overview__text' }, OVERVIEW[worst]),
      ),
      sourceNote(source),
      h('ul', { class: 'links' }, ...sorted.map((link, i) => linkItem(link, i === 0))),
    ),
  );
}

function checking(hop: number, host: string): HTMLElement {
  return h(
    'div',
    { class: 'checking' },
    ring(hop),
    h(
      'div',
      { class: 'checking__text' },
      h('h3', { class: 'checking__title', tabindex: '-1', 'data-focus': '' }, 'Following the link'),
      h('p', { class: 'checking__line' }, `Step ${hop} of up to 10: `, h('span', { class: 'host' }, host)),
      h('p', { class: 'help' }, 'Each stop is checked as we reach it. Nothing is opened on your device.'),
    ),
  );
}

function errorPanel(code: ErrorCode, partial?: LinkResult): HTMLElement {
  const e = ERRORS[code];
  return panel(
    h(
      'article',
      { class: 'result result--careful result--notice' },
      h(
        'header',
        { class: 'verdict' },
        verdictMark('careful', 'vmark verdict__mark'),
        h(
          'div',
          { class: 'verdict__text' },
          h('h3', { class: 'verdict__label', tabindex: '-1', 'data-focus': '' }, e.title),
          h('p', { class: 'verdict__summary' }, e.text),
        ),
      ),
      e.retry
        ? section(h('div', { class: 'actions' }, h('button', { type: 'button', class: 'btn btn--primary', 'data-action': 'retry' }, 'Try again')))
        : null,
      partial
        ? section(h('h4', { class: 'label' }, e.partial ?? 'What we could check'), reasonList(partial.reasons), trace(partial.hops))
        : null,
    ),
  );
}

/** What a screen reader hears when the view changes. */
export function describe(view: View): string {
  switch (view.kind) {
    case 'empty':
      return '';
    case 'checking':
      return `Following the link. Step ${view.hop}.`;
    case 'error':
      return `${ERRORS[view.code].title} ${ERRORS[view.code].text}`;
    case 'results': {
      const [only] = view.links;
      if (view.links.length === 1 && only) return `${LABEL[only.level]}. ${only.summary}`;
      const worst = [...view.links].sort((a, b) => RANK[b.level] - RANK[a.level])[0];
      return `${view.links.length} links found. The worst is ${LABEL[worst?.level ?? 'safe'].toLowerCase()}.`;
    }
  }
}

export function draw(root: HTMLElement, view: View): void {
  root.setAttribute('data-view', view.kind);
  switch (view.kind) {
    case 'empty':
      root.replaceChildren();
      break;
    case 'checking':
      root.replaceChildren(checking(view.hop, view.host));
      break;
    case 'error':
      root.replaceChildren(errorPanel(view.code, view.partial));
      break;
    case 'results': {
      const [only] = view.links;
      root.replaceChildren(view.links.length === 1 && only ? singleResult(only, view.source) : multiResult(view.links, view.source));
      break;
    }
  }
}
