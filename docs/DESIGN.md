# LinkEye design

Phase 3, first pass. Checked 2026-11-29. Branch `design/frontend-foundation`.

## Design read

An optician's chart for links: plain words, a lens that shows the whole route, and a verdict you can read
without the colour.

The brief was inferred from the session prompt, not asked. If any of these is wrong, say so and the design
changes with it.

- **Audience:** ordinary people in the UK checking a scam text on a phone, many of them over 45. Analysts and
  students are the second group.
- **Use:** paste a link, a whole message or a QR code, then read the route and the verdict.
- **Tone:** utilitarian. Calm, plain-spoken, precise. Nothing that feels like a hacker movie.

## System

| Choice | Pick | Why |
|---|---|---|
| Genre | editorial (Hallmark default) | The page is mostly reading: a verdict, reasons, a route |
| Macrostructure | Workbench | The tool is the page. No marketing hero, no feature grid |
| Nav | N1a, wordmark and two links | There are exactly two other destinations (About, Privacy) |
| Footer | Ft2, one line under a rule | The footer carries one honest sentence and three links |
| Theme | custom, tuned | The owner asked for an eye and lens motif |
| Enrichment | none | A hand-built SVG lens mark is the only drawing |

Tokens live in `src/styles/tokens.css`. Every colour and font in the site references a token, and
`npm run contrast` fails the build if a pair drops below WCAG AA or a colour falls outside sRGB.

### Colour

Cool near-white paper with a faint blue tint, deep blue-black ink, and one accent: a lens teal-blue,
`oklch(46% 0.09 228)`. Neutrals all lean toward the accent hue (chroma 0.007 to 0.025), so nothing is flat grey.

The three verdicts each have an ink and a wash: green for Looks safe, amber for Be careful, red for Likely
scam. Colour is never the only signal. Each verdict also has its own outline (circle with a tick, triangle
with a bar, octagon with a cross), its own words, and a "Serious" or "Warning" prefix for screen readers.

Dark mode follows the system setting. Same hues, lighter inks, darker washes, and body weight drops from 400
to 350 so light text doesn't look bold.

**Deviation from Hallmark, on purpose:** Hallmark asks for accent chroma of 0.12 or more. At this hue and
lightness the sRGB gamut stops at 0.092, so the accent is 0.09. Anything higher would be clipped by the
screen and look different from the token. The contrast script prints the gamut limit for any colour that
goes over.

### Type

- **Fraunces** for headings and the wordmark. A soft, upright serif. Never italic.
- **Atkinson Hyperlegible Next** for body text. The Braille Institute designed it so that easily confused
  letters stay distinct, which suits older readers.
- **Atkinson Hyperlegible Mono** for anything a machine wrote: host names, full addresses, HTTP codes,
  step numbers. In this face `l`, `1`, `I`, `O` and `0` all look different, which matters on a site whose
  job is spotting lookalike addresses. It carries that one role and nothing else.

Five sizes on the whole site (`--text-sm` to `--text-display`). Body text is 17 px. All three fonts are
self-hosted through Fontsource packages and served from the site's own origin.

### Motif

- The wordmark is a lens: a ring, a teal pupil and a small glint.
- The empty state on wide screens is a large, quiet lens outline.
- "What the verdicts mean" reads like an optician's chart: one row per verdict, mark, name, meaning.
- While a link is being followed, a ring of ten segments fills one segment per hop, up to the ten-hop limit.

### Motion

One entrance: a result fades up and its stops settle in, 60 ms apart, capped at 480 ms. The current ring
segment pulses while checking. Everything else is still. With reduced motion turned on, nothing moves.

## States

Every state can be opened in the demo build at `/?demo=<name>` (`npm run build:demo`). The demo code is
left out of the production bundle. A test checks that.

| State | `?demo=` | Notes |
|---|---|---|
| Empty | `empty` | On phones the form is the page. On wide screens a lens outline holds the result column |
| Invalid input | `invalid` | The message under the box turns into the error. The box gets `aria-invalid` |
| Checking | `checking` | Ring plus "Step 3 of up to 10: host". Stays at least 600 ms so it never flashes |
| Looks safe | `safe` | The only state with "Open anyway" (new tab, `rel="noopener noreferrer"`, a warning) |
| Be careful | `careful` | Reasons ranked, biggest first |
| Likely scam | `scam` | Ends with what to do: don't open it, delete the message |
| Long chain | `long` | Shows the first two and last two stops, folds the middle behind "Show 5 more steps" |
| Several links | `multi` | Worst first, worst one open, the rest collapsed |
| QR result | `qr` | Says the image stayed on the device, and to check the code wasn't stuck over another |
| Timeout | `timeout` | Shows the checks that didn't need the site |
| Blocked address | `blocked` | Private network address, not followed, explained in plain words |
| Offline | `offline` | Banner at the top, plus the checks that ran on the phone |
| Server error | `server` | Says the problem is on LinkEye's side, offers Try again |
| Preview | `preview` | What a real submit shows until the engine exists (see below) |

The "See an example" links under the form (`#example=likely-scam`, `be-careful`, `looks-safe`) show sample
results in production too. They carry a line saying "Example result with sample data. This is not a live
check." Every sample host ends in `.example`, so none of them can be a real site.

## Safety rules the UI follows

- No `innerHTML` anywhere. All text goes in through `textContent` (`src/dom.ts`).
- The destination is shown as text, never as a link. "Open anyway" only appears for a full Looks safe
  result, and only for an `http` or `https` address.
- No inline scripts or inline styles. The preview server sends the planned CSP
  (`default-src 'none'`, `script-src 'self'`, `style-src 'self'`, and so on), and the tests fail on any
  console error, so a CSP violation breaks the build.
- No data: URIs (`assetsInlineLimit: 0`), no third-party hosts, no CDNs.

## Evidence

- `npm run contrast`: 22 text and UI pairs pass in both light and dark, every colour inside sRGB.
- `npm run test:e2e`: 147 tests pass. 140 of them photograph 14 states at 320, 375, 414, 768 and 1440 px in
  light and dark, and fail on sideways scroll, clickable text that wraps, touch targets under 44 px, or any
  console error. The other 7 cover behaviour: example links, the empty-submit error, the preview message,
  keyboard skip link and focus ring, going offline and back, the folded long chain, and the hero fitting
  above the fold at 1280 x 800.
- AccessLint (WCAG 2.2 rule engine) on the live preview: 0 violations on `scam`, `multi`, `offline`,
  `invalid`, `long`, About and Privacy. The first run found two landmark issues (`#status`, `#banner`),
  both now fixed.
- Hallmark 58-gate slop test: passes after fixes for gates 20, 24, 25, 35, 36, 46 and 51, and the
  five-size type rule.
- Production build: 14.4 KB JS and 19.9 KB CSS before gzip (5.7 KB and 5.2 KB gzipped), plus fonts.

## Looking different from the owner's other sites

Aperture (read on 2026-11-29) is dark and black-led, built around a camera, with red and blue accents.
LinkEye is light, built around an optician's chart, with one teal accent, so the two are far apart.
The portfolio and PhishHawk did not resolve from the build container, so they were **not** compared.
The owner should look at both side by side with LinkEye.

## Shortcuts and open items

- `src/engine.ts` is a stub. A real submit says "Checking isn't switched on yet." The engine is Phase 2.
- QR decoding is a stub with the same honest message.
- Font fallback metrics (`size-adjust` and friends) are not set yet. Check layout shift in Lighthouse.
- The timeout copy says "8 seconds". That number must match the resolver's real deadline.
- The privacy page describes the planned data flow (Vercel, RDAP, Vercel Web Analytics). Re-check every
  sentence against the code before launch.
- Not done yet: PWA and share target, Lighthouse, the `impeccable` and `web-design-guidelines` reviews,
  and a manual theme toggle (the site follows the system setting).
