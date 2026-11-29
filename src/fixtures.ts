// Sample results. Every host here uses the reserved .example ending, so none of them can be a real site.
// They power the "See an example" links, and the design states that the end-to-end tests photograph.
import type { LinkResult } from './model';

const shortenerNote = 'A link shortener. It hides where the link is really going.';
const trackingNote = 'A tracking redirect. It records the click, then passes you on.';
const sentOn = 'Sent you on to another address.';
const landing = 'The page you would land on.';

export const scam: LinkResult = {
  level: 'scam',
  summary: 'This link pretends to be Royal Mail and ends up on a website made two days ago.',
  reasons: [
    { severity: 'danger', text: 'The website was registered 2 days ago. Real delivery companies don’t use brand-new sites.' },
    {
      severity: 'danger',
      text: 'The address puts “royalmail.com” in front of a different website. Scammers do this to fool a quick glance.',
    },
    { severity: 'warn', text: 'The first link is a shortener, so you couldn’t see where it was heading.' },
  ],
  hops: [
    {
      n: 1,
      host: 'rml-track.example',
      domain: 'rml-track.example',
      kind: 'shortener',
      status: 301,
      note: shortenerNote,
      flags: [{ severity: 'warn', text: 'Hides the real address' }],
    },
    {
      n: 2,
      host: 'go.parcel-track.example',
      domain: 'parcel-track.example',
      kind: 'tracking',
      status: 302,
      note: trackingNote,
      flags: [],
    },
    {
      n: 3,
      host: 'royalmail.com.secure-login.example',
      domain: 'secure-login.example',
      kind: 'final',
      status: 200,
      note: landing,
      flags: [
        { severity: 'danger', text: 'Brand name used as a decoy' },
        { severity: 'danger', text: 'Registered 2 days ago' },
      ],
    },
  ],
  finalUrl: 'https://royalmail.com.secure-login.example/pay/redelivery?ref=RM48213',
};

export const careful: LinkResult = {
  level: 'careful',
  summary: 'Nothing here is certain, but a few things are worth a second look.',
  reasons: [
    { severity: 'warn', text: 'The website was registered 19 days ago.' },
    { severity: 'warn', text: 'The link went through a shortener, so the real address was hidden at first.' },
  ],
  hops: [
    {
      n: 1,
      host: 'go.example',
      domain: 'go.example',
      kind: 'shortener',
      status: 301,
      note: shortenerNote,
      flags: [{ severity: 'warn', text: 'Hides the real address' }],
    },
    {
      n: 2,
      host: 'news-offers.example',
      domain: 'news-offers.example',
      kind: 'final',
      status: 200,
      note: landing,
      flags: [{ severity: 'warn', text: 'Registered 19 days ago' }],
    },
  ],
  finalUrl: 'https://news-offers.example/win?id=88213',
};

export const safe: LinkResult = {
  level: 'safe',
  summary: 'We followed this link and found no red flags.',
  reasons: [],
  hops: [
    { n: 1, host: 'gov.uk', domain: 'gov.uk', kind: 'start', status: 301, note: sentOn, flags: [] },
    { n: 2, host: 'www.gov.uk', domain: 'gov.uk', kind: 'final', status: 200, note: landing, flags: [] },
  ],
  finalUrl: 'https://www.gov.uk/',
};

export const long: LinkResult = {
  level: 'careful',
  summary: 'It went through 9 addresses before landing. That many is unusual.',
  reasons: [
    { severity: 'warn', text: '9 redirects in a row. That is far more than an ordinary link needs.' },
    { severity: 'warn', text: 'Several of the stops look like ad or tracking services.' },
    { severity: 'warn', text: 'The final website was registered 31 days ago.' },
  ],
  hops: [
    { n: 1, host: 'ads-1.example', domain: 'ads-1.example', kind: 'tracking', status: 302, note: trackingNote, flags: [] },
    { n: 2, host: 'click.track.example', domain: 'track.example', kind: 'tracking', status: 302, note: trackingNote, flags: [] },
    { n: 3, host: 'redir.example', domain: 'redir.example', kind: 'redirect', status: 301, note: sentOn, flags: [] },
    { n: 4, host: 'cdn-hop.example', domain: 'cdn-hop.example', kind: 'redirect', status: 302, note: sentOn, flags: [] },
    { n: 5, host: 'go.partner.example', domain: 'partner.example', kind: 'tracking', status: 302, note: trackingNote, flags: [] },
    { n: 6, host: 'offer-path.example', domain: 'offer-path.example', kind: 'redirect', status: 307, note: sentOn, flags: [] },
    { n: 7, host: 'landing-pre.example', domain: 'landing-pre.example', kind: 'redirect', status: 302, note: sentOn, flags: [] },
    { n: 8, host: 'lp.deals.example', domain: 'deals.example', kind: 'redirect', status: 301, note: sentOn, flags: [] },
    {
      n: 9,
      host: 'deals.example',
      domain: 'deals.example',
      kind: 'final',
      status: 200,
      note: landing,
      flags: [{ severity: 'warn', text: 'Registered 31 days ago' }],
    },
  ],
  finalUrl: 'https://deals.example/offer',
};

export const lookalike: LinkResult = {
  level: 'scam',
  summary: 'This address is built to look like PayPal. It uses a letter from another alphabet.',
  reasons: [
    {
      severity: 'danger',
      text: 'The name uses a Cyrillic “а” that looks like an English “a”. It is shown here in its safe form, xn--pypal-4ve.example.',
    },
    { severity: 'danger', text: 'It copies “paypal”, a name scammers often use.' },
  ],
  hops: [
    {
      n: 1,
      host: 'xn--pypal-4ve.example',
      domain: 'xn--pypal-4ve.example',
      kind: 'final',
      status: 200,
      note: landing,
      flags: [{ severity: 'danger', text: 'Looks like paypal.com but isn’t' }],
    },
  ],
  finalUrl: 'https://xn--pypal-4ve.example/signin',
};

export const qr: LinkResult = {
  level: 'careful',
  summary: 'Nothing proves this is a scam, but the website is brand new.',
  reasons: [{ severity: 'warn', text: 'The website was registered 4 days ago.' }],
  hops: [
    {
      n: 1,
      host: 'pay-parking.example',
      domain: 'pay-parking.example',
      kind: 'final',
      status: 200,
      note: landing,
      flags: [{ severity: 'warn', text: 'Registered 4 days ago' }],
    },
  ],
  finalUrl: 'https://pay-parking.example/p/20418',
};

export const offlinePartial: LinkResult = {
  level: 'careful',
  partial: true,
  summary: 'We couldn’t follow the link, so this is only a partial check.',
  reasons: [{ severity: 'warn', text: 'The name starts with “evri” but isn’t on evri.com.' }],
  hops: [
    {
      n: 1,
      host: 'evri-parcel-fee.example',
      domain: 'evri-parcel-fee.example',
      kind: 'start',
      status: null,
      note: 'Not followed.',
      flags: [{ severity: 'warn', text: 'Name copies a delivery company' }],
    },
  ],
  finalUrl: 'https://evri-parcel-fee.example/pay',
};

export const timeoutPartial: LinkResult = {
  level: 'careful',
  partial: true,
  summary: 'The site didn’t answer, so this is only a partial check.',
  reasons: [{ severity: 'warn', text: 'The name starts with “hmrc” but isn’t a gov.uk address.' }],
  hops: [
    {
      n: 1,
      host: 'hmrc-refund-claim.example',
      domain: 'hmrc-refund-claim.example',
      kind: 'start',
      status: null,
      note: 'Didn’t answer in time.',
      flags: [{ severity: 'warn', text: 'Name copies a government service' }],
    },
  ],
  finalUrl: 'https://hmrc-refund-claim.example/claim',
};

export const blockedPartial: LinkResult = {
  level: 'careful',
  partial: true,
  summary: 'This link points inside a private network, so we didn’t follow it.',
  reasons: [{ severity: 'danger', text: 'A private network address. Real parcel and bank links never use one.' }],
  hops: [
    {
      n: 1,
      host: '192.168.0.1',
      domain: '192.168.0.1',
      kind: 'start',
      status: null,
      note: 'A private network address. We don’t connect to these.',
      flags: [{ severity: 'danger', text: 'Private network address' }],
    },
  ],
  finalUrl: 'http://192.168.0.1/login',
};

/** The three "See an example" links under the input box. */
export const EXAMPLES: Record<string, LinkResult> = {
  'likely-scam': scam,
  'be-careful': careful,
  'looks-safe': safe,
};
