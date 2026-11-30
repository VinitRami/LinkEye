// One request to one hop. Reads the status line and the Location header, then closes the socket: the body
// is never read (THREAT-MODEL T2). No cookies, no Referer, an honest user agent.
import http from 'node:http';
import https from 'node:https';
import type { LookupFunction } from 'node:net';

export const USER_AGENT = 'LinkEyeBot/1.0 (+https://linkeye.vinitrami.co.in/about/)';

export interface HopAnswer {
  status: number;
  location: string | null;
}

export type Fetcher = (url: URL, method: 'HEAD' | 'GET', signal: AbortSignal) => Promise<HopAnswer>;

export function makeRequest(lookup: LookupFunction): Fetcher {
  return (url, method, signal) =>
    new Promise<HopAnswer>((resolve, reject) => {
      const client = url.protocol === 'https:' ? https : http;
      const req = client.request(
        url,
        {
          method,
          lookup,
          signal,
          agent: false,
          maxHeaderSize: 16_384,
          headers: { 'user-agent': USER_AGENT, accept: '*/*', 'accept-encoding': 'identity' },
        },
        (res) => {
          const location = res.headers.location;
          resolve({ status: res.statusCode ?? 0, location: typeof location === 'string' ? location : null });
          res.destroy();
        },
      );
      req.on('error', reject);
      req.end();
    });
}
