// The example shown before any check: a typical parcel scam. Every host uses the reserved .example ending,
// so none of them can be a real site. It is always labelled "Example".
import type { LinkResult } from './model';

export const SAMPLE_TEXT =
  'Royal Mail: your parcel could not be delivered. Pay the £1.45 redelivery fee at https://rml-track.example/p/48213';

export const SAMPLE: LinkResult = {
  level: 'scam',
  summary: 'This link pretends to be Royal Mail. It ends up on secure-login.example.',
  reasons: [
    { severity: 'danger', text: 'The address uses the name Royal Mail, but the website belongs to secure-login.example. Scammers do this to fool a quick glance.' },
    { severity: 'danger', text: 'The website was registered 2 days ago. Real companies rarely use brand-new sites.' },
    { severity: 'warn', text: 'A link shortener hid where the link was going.' },
  ],
  hops: [
    { n: 1, host: 'rml-track.example', domain: 'rml-track.example', kind: 'shortener', status: 301, note: 'A link shortener. It hides where the link is really going.', flags: [] },
    { n: 2, host: 'go.parcel-track.example', domain: 'parcel-track.example', kind: 'redirect', status: 302, note: 'Sent you on to another address.', flags: [] },
    { n: 3, host: 'royalmail.com.secure-login.example', domain: 'secure-login.example', kind: 'final', status: 200, note: 'The page you would land on.', flags: [] },
  ],
  finalUrl: 'https://royalmail.com.secure-login.example/pay/redelivery?ref=RM48213',
  domain: 'secure-login.example',
  ageDays: 2,
  stopped: null,
};
