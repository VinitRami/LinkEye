// What an address says about who runs the site: the registrable domain (Public Suffix List, via tldts),
// borrowed brand names, look-alike letters, other alphabets, shorteners and cheap endings.
// Brand names appear here as plain text only (CLAUDE.md: no logos).
import { domainToUnicode } from 'node:url';
import { getDomain, parse } from 'tldts';

interface Brand {
  name: string;
  /** Words that name the brand in an address. Names under 8 letters only match as a whole word. */
  keys: string[];
  /** Registrable domains (or public suffixes) the brand really uses. */
  real: string[];
}

const BRANDS: Brand[] = [
  { name: 'Royal Mail', keys: ['royalmail', 'royal-mail'], real: ['royalmail.com', 'royalmail.co.uk'] },
  { name: 'Evri', keys: ['evri', 'myhermes'], real: ['evri.com', 'myhermes.co.uk'] },
  { name: 'DPD', keys: ['dpd'], real: ['dpd.co.uk', 'dpd.com', 'dpdlocal.co.uk'] },
  { name: 'DHL', keys: ['dhl'], real: ['dhl.com', 'dhl.co.uk'] },
  { name: 'Parcelforce', keys: ['parcelforce'], real: ['parcelforce.com'] },
  { name: 'Yodel', keys: ['yodel'], real: ['yodel.co.uk'] },
  { name: 'HMRC', keys: ['hmrc'], real: ['gov.uk'] },
  { name: 'DVLA', keys: ['dvla'], real: ['gov.uk'] },
  { name: 'NHS', keys: ['nhs'], real: ['nhs.uk', 'nhs.net'] },
  { name: 'GOV.UK', keys: ['govuk', 'gov-uk'], real: ['gov.uk'] },
  { name: 'TV Licensing', keys: ['tvlicensing', 'tv-licensing', 'tvlicence'], real: ['tvlicensing.co.uk'] },
  { name: 'Barclays', keys: ['barclays'], real: ['barclays.co.uk', 'barclays.com'] },
  { name: 'HSBC', keys: ['hsbc'], real: ['hsbc.co.uk', 'hsbc.com'] },
  { name: 'Lloyds', keys: ['lloyds', 'lloydsbank'], real: ['lloydsbank.com', 'lloyds.com', 'lloydsbankinggroup.com'] },
  { name: 'NatWest', keys: ['natwest'], real: ['natwest.com'] },
  { name: 'Santander', keys: ['santander'], real: ['santander.co.uk', 'santander.com'] },
  { name: 'Halifax', keys: ['halifax'], real: ['halifax.co.uk', 'halifax-online.co.uk'] },
  { name: 'Nationwide', keys: ['nationwide'], real: ['nationwide.co.uk'] },
  { name: 'Monzo', keys: ['monzo'], real: ['monzo.com', 'monzo.me'] },
  { name: 'Starling', keys: ['starlingbank'], real: ['starlingbank.com'] },
  { name: 'Revolut', keys: ['revolut'], real: ['revolut.com', 'revolut.me'] },
  { name: 'PayPal', keys: ['paypal'], real: ['paypal.com', 'paypal.me', 'paypal.co.uk'] },
  { name: 'Amazon', keys: ['amazon'], real: ['amazon.co.uk', 'amazon.com', 'amazon.de'] },
  { name: 'Apple', keys: ['apple', 'icloud'], real: ['apple.com', 'icloud.com'] },
  { name: 'Microsoft', keys: ['microsoft', 'outlook', 'office365'], real: ['microsoft.com', 'live.com', 'outlook.com', 'office.com'] },
  { name: 'Netflix', keys: ['netflix'], real: ['netflix.com'] },
];

const SHORTENERS = new Set([
  'bit.ly', 'bitly.com', 'tinyurl.com', 't.co', 'ow.ly', 'is.gd', 'v.gd', 'cutt.ly', 'rb.gy', 'shorturl.at', 'tiny.cc',
  'rebrand.ly', 'buff.ly', 't.ly', 's.id', 'lnkd.in', 'bit.do', 'shorturl.com', 'qrco.de', 'tiny.one', 'urlz.fr', 'goo.su',
]);

const RISKY_TLDS = ['top', 'xyz', 'zip', 'mov', 'click', 'icu', 'cfd', 'sbs', 'buzz', 'rest'];

// A small slice of Unicode UTS #39 confusables: letters that pass for Latin ones, and digit swaps.
const CONFUSABLE: Record<string, string> = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ј: 'j', ѕ: 's', ԁ: 'd', һ: 'h', ӏ: 'l', ԛ: 'q', ԝ: 'w',
  α: 'a', ο: 'o', ρ: 'p', ν: 'v', τ: 't', ι: 'i', κ: 'k', ε: 'e', '0': 'o', '1': 'l', '3': 'e', '5': 's',
};

function skeleton(label: string): string {
  return [...label.toLowerCase()].map((c) => CONFUSABLE[c] ?? c).join('').replace(/rn/g, 'm').replace(/vv/g, 'w');
}

function bare(host: string): string {
  return host.replace(/^\[|\]$/g, '').toLowerCase().replace(/\.$/, '');
}

/** Who really runs the site, counting hosting platforms (pages.dev, github.io) as separate owners. */
export function registrable(host: string): string | null {
  const h = bare(host);
  if (parse(h).isIp) return null;
  return getDomain(h, { allowPrivateDomains: true }) ?? h;
}

/** The domain a registry knows about, for the age lookup. */
export function icannDomain(host: string): string | null {
  const h = bare(host);
  if (parse(h).isIp) return null;
  return getDomain(h) ?? null;
}

export function isIpHost(host: string): boolean {
  return parse(bare(host)).isIp === true;
}

export function isShortener(host: string): boolean {
  const domain = registrable(host);
  return domain !== null && SHORTENERS.has(domain);
}

export function scriptWarning(host: string): boolean {
  const h = bare(host);
  if (h.split('.').some((label) => label.startsWith('xn--'))) return true;
  const text = domainToUnicode(h);
  return /[a-z]/i.test(text) && /[Ͱ-ϿЀ-ӿ]/.test(text);
}

export function riskyTld(host: string): string | null {
  const tld = bare(host).split('.').at(-1) ?? '';
  return RISKY_TLDS.includes(tld) ? `.${tld}` : null;
}

function isReal(brand: Brand, domain: string, suffix: string): boolean {
  return brand.real.some((r) => domain === r || domain.endsWith(`.${r}`) || suffix === r);
}

function words(text: string): string[] {
  return text.split(/[.\-_]/).filter(Boolean);
}

function distanceOne(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1 || a === b) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i);
}

export interface BrandHit {
  brand: string;
  kind: 'disguise' | 'lookalike';
}

/** A brand named in an address that the brand does not own, or a look-alike of its name. */
export function brandCheck(host: string): BrandHit | null {
  const h = bare(host);
  const info = parse(h, { allowPrivateDomains: true });
  if (info.isIp || !info.domain) return null;
  const domain = info.domain;
  const suffix = parse(h).publicSuffix ?? '';
  const label = domainToUnicode(info.domainWithoutSuffix ?? '').toLowerCase();
  const hostText = domainToUnicode(h);
  for (const brand of BRANDS) {
    if (isReal(brand, domain, suffix)) continue;
    for (const key of brand.keys) {
      // Long, distinctive names match anywhere; short or everyday ones only as a whole word.
      const named = key.length >= 8 ? hostText.includes(key) : words(hostText).includes(key);
      if (named) return { brand: brand.name, kind: 'disguise' };
    }
  }
  const sk = skeleton(label);
  for (const brand of BRANDS) {
    if (isReal(brand, domain, suffix)) continue;
    for (const key of brand.keys.filter((k) => k.length >= 5)) {
      if (sk === key || (label !== sk && sk.includes(key)) || (key.length >= 6 && distanceOne(sk, key))) {
        return { brand: brand.name, kind: 'lookalike' };
      }
    }
  }
  return null;
}
