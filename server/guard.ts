// SSRF guard (docs/THREAT-MODEL.md, T1). Two checks:
//  - checkUrl: scheme, port, IP literals and local names, before anything leaves the function.
//  - guardedLookup: the DNS lookup the socket uses. It checks every address at connect time and hands
//    the socket only checked addresses, so DNS rebinding cannot swap a private address in.
import { promises as dns } from 'node:dns';
import { BlockList, isIP, type LookupFunction } from 'node:net';

const v4Refused = new BlockList();
for (const [net, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) v4Refused.addSubnet(net, prefix, 'ipv4');

// IPv6: only global unicast (2000::/3) can pass, minus the special blocks inside it. IPv4-mapped, NAT64,
// link-local, unique-local and multicast all sit outside 2000::/3, so they are refused.
const v6Global = new BlockList();
v6Global.addSubnet('2000::', 3, 'ipv6');
const v6Refused = new BlockList();
for (const [net, prefix] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]] as const) {
  v6Refused.addSubnet(net, prefix, 'ipv6');
}

/** True only for a public unicast IP address. Anything else, names included, is false. */
export function isPublicAddress(address: string): boolean {
  const ip = address.replace(/^\[|\]$/g, '').replace(/%.*$/, '');
  switch (isIP(ip)) {
    case 4:
      return !v4Refused.check(ip, 'ipv4');
    case 6:
      return v6Global.check(ip, 'ipv6') && !v6Refused.check(ip, 'ipv6');
    default:
      return false;
  }
}

const LOCAL_SUFFIXES = ['.localhost', '.local', '.internal', '.home.arpa', '.lan', '.intranet', '.corp'];

function isLocalName(host: string): boolean {
  const h = host.toLowerCase().replace(/\.$/, '');
  return h === 'localhost' || !h.includes('.') || LOCAL_SUFFIXES.some((s) => h.endsWith(s));
}

export type Refusal = 'scheme' | 'port' | 'address';

/** Checks a URL before any request. Names are checked again, with DNS, by guardedLookup. */
export function checkUrl(url: URL): Refusal | null {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'scheme';
  if (url.port !== '' && url.port !== '80' && url.port !== '443') return 'port';
  const host = url.hostname.replace(/^\[|\]$/g, '');
  if (isIP(host)) return isPublicAddress(host) ? null : 'address';
  return isLocalName(host) ? 'address' : null;
}

export class BlockedError extends Error {
  readonly code = 'LINKEYE_BLOCKED';
  constructor() {
    super('Refused: the address is not a public internet address');
    this.name = 'BlockedError';
  }
}

export type Resolve = (host: string) => Promise<{ address: string; family: number }[]>;

export const systemResolve: Resolve = (host) => dns.lookup(host, { all: true, verbatim: true });

/** A lookup for http.request that refuses the whole host if any of its addresses is not public. */
export function guardedLookup(resolve: Resolve = systemResolve): LookupFunction {
  return (hostname, options, callback) => {
    const done = callback as (err: Error | null, address?: unknown, family?: number) => void;
    if (isLocalName(hostname)) {
      done(new BlockedError());
      return;
    }
    resolve(hostname)
      .then((answers) => {
        if (answers.length === 0) throw Object.assign(new Error(`No address for ${hostname}`), { code: 'ENOTFOUND' });
        if (answers.some((a) => !isPublicAddress(a.address))) throw new BlockedError();
        const wanted = options.family === 4 || options.family === 6 ? answers.filter((a) => a.family === options.family) : answers;
        if (wanted.length === 0) throw Object.assign(new Error(`No IPv${options.family} address`), { code: 'ENOTFOUND' });
        const list = wanted.map((a) => ({ address: a.address, family: a.family }));
        if (options.all) done(null, list);
        else done(null, list[0]!.address, list[0]!.family);
      })
      .catch((err: Error) => done(err));
  };
}
