// What the UI draws. The verdict engine (Phase 2) and POST /api/inspect will produce these shapes, so
// all wording in them is written for the reader, in plain English.

export type Level = 'safe' | 'careful' | 'scam';
export type Severity = 'warn' | 'danger';
export type HopKind = 'start' | 'shortener' | 'tracking' | 'redirect' | 'final';

export interface Flag {
  severity: Severity;
  text: string;
}

export interface Hop {
  n: number;
  /** Host as it should be shown. Punycode is shown as is, never decoded into lookalike letters. */
  host: string;
  /**
   * The registrable domain (eTLD+1) at the end of `host`, the part that says who really runs the site.
   * Shown highlighted, with everything before it muted, following Chromium's URL display rules.
   */
  domain: string;
  kind: HopKind;
  /** HTTP status, or null when the site did not answer. */
  status: number | null;
  /** One line: what this stop is. */
  note: string;
  /** Short phrases raised at this stop. */
  flags: Flag[];
}

export interface LinkResult {
  level: Level;
  summary: string;
  /** Biggest reason first. */
  reasons: Flag[];
  hops: Hop[];
  /** Shown as text. Only becomes a link for a full "Looks safe" result. */
  finalUrl: string;
  /** Some checks could not run (offline, timeout). */
  partial?: boolean;
  /** The link as found in the text (https:// added when it had no scheme). Set by the server. */
  input?: string;
  /** Registrable domain of the last stop, or null for a bare IP address. Set by the server. */
  domain?: string | null;
  /** Days since the last stop's domain was registered, or null when unknown. Set by the server. */
  ageDays?: number | null;
  /** Why following stopped early, if it did. */
  stopped?: StopReason | null;
}

export type StopReason = 'timeout' | 'blocked' | 'port' | 'unreachable' | 'too-many-hops' | 'tls' | 'scheme';

/** The body of a successful POST /api/inspect. */
export interface InspectResponse {
  results: LinkResult[];
  /** Links found beyond the ones checked. */
  more: number;
}

export type ApiError = 'invalid' | 'no-link' | 'method' | 'too-large' | 'type' | 'rate' | 'server';

export type Source = 'text' | 'qr' | 'example';

export type ErrorCode = 'timeout' | 'blocked' | 'server' | 'offline' | 'preview';

export type View =
  | { kind: 'empty' }
  | { kind: 'checking'; hop: number; host: string }
  | { kind: 'results'; source: Source; links: LinkResult[] }
  | { kind: 'error'; code: ErrorCode; partial?: LinkResult };
