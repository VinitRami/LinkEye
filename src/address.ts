// Splits an address into the muted label part, the registrable domain (who really runs the site) and the
// rest, following Chromium's URL display rules. Hosts are shown as they are: punycode is never decoded.
export interface Parts {
  scheme: string;
  sub: string;
  reg: string;
  path: string;
}

export function splitAddress(href: string, domain: string | null | undefined): Parts {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return { scheme: '', sub: '', reg: href, path: '' };
  }
  const host = url.hostname;
  const reg = domain && host.endsWith(domain) ? domain : host;
  const sub = host.slice(0, host.length - reg.length);
  const rest = `${url.pathname === '/' ? '' : url.pathname}${url.search}${url.hash}`;
  return { scheme: `${url.protocol}//`, sub, reg, path: rest };
}
