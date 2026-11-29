// Design states for the screenshot tests. main.ts only loads this file when built with `--mode demo`,
// so none of it reaches the production bundle.
import { FIELD } from './copy';
import { blockedPartial, careful, long, lookalike, offlinePartial, qr, safe, scam, timeoutPartial } from './fixtures';
import type { LinkResult, View } from './model';

export interface DemoState {
  view: View;
  /** Text to put in the input box. */
  text?: string;
  /** Show the message under the input box as an error. */
  field?: string;
  offline?: boolean;
}

export function demoState(name: string): DemoState | null {
  const text = (...links: LinkResult[]): View => ({ kind: 'results', source: 'text', links });
  switch (name) {
    case 'empty':
      return { view: { kind: 'empty' } };
    case 'checking':
      return { view: { kind: 'checking', hop: 3, host: 'click.track.example' } };
    case 'safe':
      return { view: text(safe) };
    case 'careful':
      return { view: text(careful) };
    case 'scam':
      return { view: text(scam) };
    case 'long':
      return { view: text(long) };
    case 'multi':
      return { view: text(lookalike, careful, safe) };
    case 'qr':
      return { view: { kind: 'results', source: 'qr', links: [qr] } };
    case 'invalid':
      return { view: { kind: 'empty' }, text: 'hello, is this the right shop?', field: FIELD.noLink };
    case 'timeout':
      return { view: { kind: 'error', code: 'timeout', partial: timeoutPartial } };
    case 'blocked':
      return { view: { kind: 'error', code: 'blocked', partial: blockedPartial } };
    case 'offline':
      return { view: { kind: 'error', code: 'offline', partial: offlinePartial }, offline: true };
    case 'server':
      return { view: { kind: 'error', code: 'server' } };
    case 'preview':
      return { view: { kind: 'error', code: 'preview' } };
    default:
      return null;
  }
}
