# LinkEye v1 spec

Phase 1. Written 2026-11-30. The final design is the Kinetic Type prototype (version 3), recorded in
`docs/DESIGN.md`. Safety rules live in `docs/THREAT-MODEL.md`; this file says what the product does.

## What v1 does

1. A visitor pastes a link or a whole message, or picks a QR image (decoded on the phone).
2. The browser sends the text to `POST /api/inspect`.
3. The server finds up to 3 links, follows each one hop by hop without loading any page body, and checks
   every stop.
4. The page shows, per link: a verdict, the reasons, every stop, the real website highlighted, and what to
   do next.

Not in v1: threat feeds (owner decision, see `docs/RESEARCH.md`), redirects made by page scripts or
`<meta refresh>` (only HTTP redirects are followed), accounts, history, browser extensions.

## API

`POST /api/inspect`

Request: `Content-Type: application/json`, body at most 4 KB:

```json
{ "text": "Royal Mail: pay the fee at https://rml-track.example/p/48213" }
```

`text` is 1 to 2,000 characters after trimming.

Success, `200`:

```json
{ "results": [LinkResult, ...], "more": 0 }
```

`results` holds up to 3 links in the order found, the worst verdict first. `more` counts the links found
beyond those 3.

Errors (JSON body `{ "error": code }`, never echoing the input):

| Status | `error` | When |
|---|---|---|
| 400 | `invalid` | Body is not JSON, `text` missing, empty or too long |
| 400 | `no-link` | No link found in the text |
| 405 | `method` | Anything but `POST` |
| 413 | `too-large` | Body over 4 KB |
| 415 | `type` | `Content-Type` is not `application/json` |
| 429 | `rate` | Too many checks from one address (see limits) |
| 500 | `server` | Anything unexpected; details never leave the server |

Every response: `Cache-Control: no-store`, `Content-Type: application/json; charset=utf-8`,
`X-Content-Type-Options: nosniff`. No CORS headers, so other websites cannot read the answers.

### LinkResult

The shapes are the ones in `src/model.ts`, shared by the server and the page:

| Field | Meaning |
|---|---|
| `input` | The link as found in the text, after adding `https://` when it had no scheme |
| `level` | `safe` (shown as "Looks safe"), `careful` ("Be careful"), `scam` ("Likely scam") |
| `summary` | One plain sentence |
| `reasons` | Biggest first; each `{ severity: 'danger' \| 'warn', text }` |
| `hops` | Every stop: `n`, `host` (shown as is, punycode never decoded), `domain` (registrable domain), `kind` (`start`, `shortener`, `redirect`, `final`), `status` (HTTP code or null), `note`, `flags` |
| `finalUrl` | Where it ends, as text. Credentials removed |
| `domain` | Registrable domain of the last stop, or null when it is an IP address |
| `ageDays` | Days since the last stop's domain was registered, or null when unknown |
| `stopped` | Why following stopped early, if it did: `timeout`, `blocked`, `unreachable`, `too-many-hops`, `tls`, `scheme` |
| `partial` | True when some checks could not run |

## Following a link

- Only `http:` and `https:`, only ports 80 and 443. Anything else is reported, not followed.
- Every hop: parse, check the host and port, resolve DNS, check every address, connect only to a checked
  address (rules in `docs/THREAT-MODEL.md`).
- Request: `HEAD` first; if the server answers `405` or `501`, one `GET` whose body is never read (the
  socket closes once the headers arrive). No cookies, no `Referer`, an honest user agent:
  `LinkEyeBot/1.0 (+https://linkeye.vinitrami.co.in/about/)`.
- Redirect codes 301, 302, 303, 307, 308 with a `Location` are followed; the location is resolved against
  the current URL and checked again from scratch.
- Limits: 10 hops, 4 s per hop, 8 s for the whole request (all links in parallel), response headers at
  most 16 KB.
- The page is never rendered, no script runs, and no body is stored or returned.

## Checks and verdict

Each check adds a reason. **Danger** reasons make the link "Likely scam"; otherwise any **warn** reason
makes it "Be careful"; with none it "Looks safe", worded as "No red flags found", never as a promise.

| Check | Severity | Reason (plain words) |
|---|---|---|
| A known brand name sits in the address but the real website is someone else's | danger | "The address puts “royalmail.com” in front of a different website." |
| The registrable domain looks like a brand with swapped letters (look-alike) | danger | "secure-paypa1.example looks like PayPal but isn't." |
| Domain registered less than 30 days ago | danger | "The website was registered 2 days ago." |
| The host is a bare IP address | danger | "The link goes to a bare number, not a named website." |
| `user@host` trick (text before an `@` in the address) | danger | "Everything before the @ is ignored; the real website is …" |
| Following was blocked for safety (private network address) | danger | "This link points into a private network, which a real website never does." |
| Punycode label (`xn--`) or mixed alphabets | warn | "The address uses letters from another alphabet that can look like English ones." |
| Domain registered 30 to 180 days ago | warn | "The website is only a few months old." |
| A link shortener in the route | warn | "A shortener hid where the link was going." |
| More than 3 hops | warn | "The link bounced through 5 addresses before landing." |
| Ends on plain `http:` | warn | "The last page isn't encrypted." |
| A TLD often seen in scam texts (`.top`, `.xyz`, `.zip`, `.mov`, `.click`, `.icu`, `.cfd`, `.sbs`, `.buzz`, `.rest`) | warn | "The ending .xyz is cheap and common in scam texts." |
| Could not finish (timeout, TLS error, no answer) | warn, `partial: true` | "The website didn't answer in time, so we couldn't check where it ends." |

Brands for the disguise and look-alike checks (plain text only): Royal Mail, Evri, DPD, DHL, Parcelforce,
Yodel, HMRC, DVLA, NHS, GOV.UK, TV Licensing, Barclays, HSBC, Lloyds, NatWest, Santander, Halifax,
Nationwide, Monzo, Starling, Revolut, PayPal, Amazon, Apple, Microsoft, Netflix. Each maps to its
real registrable domains, so the real site never triggers a warning.

## Limits and abuse

- At most 3 links per request, 10 hops each.
- Rate limit: 20 checks per client address per 10 minutes, kept in each function instance's memory. This
  is best effort on serverless (instances do not share memory) and is recorded as a shortcut.
- The client address comes from Vercel's `x-forwarded-for` and is used only for the counter, never logged.

## The page

The Kinetic Type final design, built from `src/styles/tokens.css`, self-hosted fonts, no third-party hosts,
the CSP in `vite.config.ts`. The hero loupe and the route tunnel show the real result after a check.
Example data stays clearly marked "Example". Offline, the page says so and runs nothing.
