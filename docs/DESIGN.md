# LinkEye design

Phase 3, second pass. Checked 2026-11-29. Branch `design/frontend-foundation`.

## Design read

An optician's chart for links: plain words, a lens that shows the whole route, and a verdict you can read
without the colour.

Brief (inferred, not asked; the owner can redirect any of it):

- **Audience:** ordinary people in the UK checking a scam text on a phone, many of them over 45. Analysts
  and students are the second group.
- **Use:** paste a link, a whole message or a QR code, then read the route and the verdict.
- **Tone:** utilitarian. Calm, plain-spoken, precise.

Taste skill read: "a consumer safety tool (half landing page, half working instrument) for UK phone users
including older people, with a calm trust-first language, on native CSS and custom tokens." Dials:
variance 5, motion 3, density 4.

## How each design skill was used

The owner asked for nine named skills. Each one did the job it is built for. Where two skills disagreed,
Hallmark won (the owner's rule), and the outcome is listed under "Conflicts".

| Skill | What it did here |
|---|---|
| **Hallmark** | System, macrostructure (Workbench), tokens, the 58-gate slop test, final say on conflicts |
| **Taste** (`design-taste-frontend`) | Design read and dials. Flagged Fraunces, the tagline under the buttons and the empty right column |
| **Frontend Design** (Anthropic) | "Spend boldness in one place": made the address under the lens the signature. Hero opens on a live demo |
| **UX Designer** (szilu) | QR safety rules: show the registrable domain, mute the rest, show punycode. "One dominant element" |
| **UI UX Pro Max** | Design-system query for a security tool: confirmed the palette family and status colours, added "How it works" |
| **Theme Factory** | Custom theme "Optician's Lens" (`design/theme-opticians-lens.md`) for every non-CSS surface |
| **Transitions.dev** | Four transitions: example tabs slide, Copy label swap, result panel reveal, error shake |
| **Canvas Design** | Philosophy "Measured Sight" (`design/canvas-philosophy.md`) and the share image `public/og.png` |
| **App Store Screenshots** | Copy deck for the PWA install sheet (`design/install-screenshots.md`). Its editor runs in the PWA phase |
| **Web Artifacts** | One-file bundle of the real build, published as a private preview for the owner |

Also used: **humanizer** on all copy (no dashes, no rule-of-three filler), **AccessLint** for WCAG 2.2.

## System

| Choice | Pick | Why |
|---|---|---|
| Genre | editorial (Hallmark default) | The page is mostly reading: a verdict, reasons, a route |
| Macrostructure | Workbench | The tool is the page. The example panel is a real component, not a screenshot |
| Nav | N1a, wordmark and two links | There are exactly two other destinations (About, Privacy) |
| Footer | Ft2, one line under a rule | One honest sentence and three links |
| Theme | custom, tuned | The owner asked for an eye and lens motif |

Tokens live in `src/styles/tokens.css`. Every colour and font in the site references a token, and
`npm run contrast` fails if a pair drops below WCAG AA or a colour leaves the sRGB gamut.

### Layout

```
LinkEye                                                    About  Privacy
See where a link goes before you tap it.            (headline, full width)
Paste a link, a text or a QR code. ...              (20 words)
+--------------------------+   +----------------------------------------+
| Paste a link or the ...  |   | Example   [Likely scam|Be careful|Looks safe]
| [ textarea            ]  |   | Sample data, not a live check.         |
| help                     |   | (real result component)                |
| [Check] [Scan QR code]   |   |   It ends up at                        |
+--------------------------+   |   royalmail.com. secure-login.example  |
                               +----------------------------------------+
How LinkEye checks a link:   (1) Follow ---- (2) Inspect ---- (3) Explain
What the verdicts mean:      chart rows, one per verdict
```

On a phone the same order stacks in one column. The form column is sticky on wide screens. After a real
check the panel title changes to "Your result" and the example tabs step aside, so they can't be mistaken
for a filter on the result.

### Colour

Cool near-white paper, deep blue-black ink, one accent: lens teal `oklch(46% 0.09 228)`. Neutrals lean
toward the accent hue. Three verdict tones (green, amber, red), each an ink on a wash. Colour is never the
only signal: every verdict has its own outline (circle, triangle, octagon), its own words, and a
"Serious" or "Warning" prefix for screen readers. Dark mode follows the system setting.

Deviation, on purpose: Hallmark asks for accent chroma of 0.12 or more, but at this hue and lightness sRGB
stops at 0.092. The accent is 0.09 so the screen shows what the token says.

### Type

One family on purpose: **Atkinson Hyperlegible Next** (800 for headings, 400 for text) and **Atkinson
Hyperlegible Mono** for anything a machine wrote: hosts, addresses, HTTP codes, step numbers. The Braille
Institute designed Atkinson to keep easily confused letters apart (`l`, `1`, `I`, `O`, `0`), which is the
job of a site that spots lookalike addresses. Hallmark allows a single-family page when the font is the
design; Taste and Frontend Design both pushed away from the earlier Fraunces display serif. Five sizes
on the whole site. Self-hosted from Fontsource. Dropping Fraunces also removed about 146 KB of fonts.

### The signature: the address under the lens

The registrable domain (eTLD+1) is the part that says who runs a site. LinkEye sets it bold, in mono, with
a highlighter band behind its x-height in the verdict's wash colour. Everything before it is muted, because
anyone can write a brand name there. A plain sentence says it too: "The real website is
secure-login.example. Anything written before it is only a label, and anyone can put a brand name there."
On a phone the muted part sits on its own line so the real domain never breaks in two. The same split runs
through every stop in the trace. This follows Chromium's URL display rules, which the UX Designer skill
cites for QR safety.

### Motion

Automatic: the result panel reveals (12 px rise, cross-blur), stops in the trace settle in 60 ms apart, and
the current ring segment pulses while checking. On a person's action: the example tabs' pill slides, the
Copy link label swaps to "Copied", and an empty submit shakes the box. All of it stops with reduced motion.

The four transitions come from transitions.dev's free tier, adapted, with a comment on each block:

- Tabs: 44 px targets instead of 30 px, `aria-pressed` buttons, spacing on the 4 px scale.
- Easing: Hallmark's cubic-bezier tokens instead of the `ease-in-out` and `ease-out` keywords.
- Error shake: the message stays until the person edits the box. The original fades it after 3 seconds,
  which loses it for slow readers.

## States

Every state opens in the demo build at `/?demo=<name>` (`npm run build:demo`). Demo code is left out of the
production bundle, and a test checks that.

| State | `?demo=` | Notes |
|---|---|---|
| First visit | `empty` | The Likely scam example, with tabs for the other two |
| Invalid input | `invalid` | Message under the box turns into the error, box gets `aria-invalid` and a shake |
| Checking | `checking` | Ring plus "Step 3 of up to 10: host". Stays at least 600 ms so it never flashes |
| Looks safe | `safe` | The only state with "Open anyway" (new tab, `rel="noopener noreferrer"`, a warning) |
| Be careful | `careful` | Reasons ranked, biggest first |
| Likely scam | `scam` | The lens shows the decoy. Ends with what to do |
| Long chain | `long` | First two and last two stops, the middle folded behind "Show 5 more steps" |
| Several links | `multi` | Worst first, worst one open |
| QR result | `qr` | Says the image stayed on the device, and to check the sticker |
| Timeout | `timeout` | Shows the checks that didn't need the site |
| Blocked address | `blocked` | Private network address, not followed |
| Offline | `offline` | Banner at the top, plus the checks that ran on the phone |
| Server error | `server` | Says the problem is on LinkEye's side |
| Preview | `preview` | What a real submit shows until the engine exists |

## Safety rules the UI follows

- No `innerHTML`. All text goes in through text nodes (`src/dom.ts`).
- The destination is text, never a link. "Open anyway" appears only for a full Looks safe result and only
  for `http` or `https`.
- No inline scripts or styles in the page markup (the pill position is set through the CSSOM, which CSP
  allows). The preview server sends the planned CSP and the tests fail on any console error.
- No data: URIs in the site, no third-party hosts, no CDNs.

## Evidence (2026-11-29)

- `npm run typecheck` passes.
- `npm run contrast`: 24 text and UI pairs pass in light and dark; every colour is inside sRGB.
- `npm run test:e2e`: 149 passed. 140 photograph 14 states at 320, 375, 414, 768 and 1440 px in light and
  dark, failing on sideways scroll, wrapped clickable text, touch targets under 44 px, or console errors.
  The other 9 cover the example tabs, the lens split, Copy link and the clipboard, the empty-submit error
  and shake, the preview message, the skip link and focus ring, going offline, the folded long chain, and
  the hero above the fold at 1280 x 800.
- AccessLint (WCAG 2.2) on the live preview: 0 violations on the first visit, `multi`, `invalid`,
  `timeout` and About.
- Hallmark slop test: passes. Fixed along the way: tab spacing off the 4 px scale (gate 24), a
  `max-width` media query (mobile-first rule).
- Production build: 16.9 KB JS and 24.3 KB CSS before gzip (6.5 KB and 6.1 KB gzipped), plus two fonts.
- `npm audit`: 0 vulnerabilities.

## Conflicts between skills, and who won

| Conflict | Outcome |
|---|---|
| Taste bans Fraunces as a default; Hallmark allowed it | Switched to Atkinson, which both accept |
| Taste says never hand-draw SVG icons | Kept the verdict marks: simple geometric shapes, which Taste allows |
| Taste wants real images on landing pages | The page is a tool; a live result component is the visual |
| UI UX Pro Max suggested a bouncy "tactile" style | Rejected: its own anti-pattern list and Hallmark both ban it |
| UI UX Pro Max suggested Google-hosted fonts | Rejected: self-hosting and the CSP |
| Transitions.dev easing keywords and 30 px tabs | Hallmark tokens and 44 px targets |
| App Store Screenshots wants one accented word per headline | Rejected by Hallmark and Frontend Design; the lens band carries emphasis |
| Web Artifacts scaffolds a React app | The real build was bundled into one file instead of rewritten |

## Looking different from the owner's other sites

Aperture is dark, built around a camera, with red and blue accents. LinkEye is light, built around an
optician's chart, with one teal accent. The portfolio and PhishHawk did not resolve from the build
container, so the owner should compare those by eye.

## Shortcuts and open items

- `src/engine.ts` is a stub: a real submit says "Checking isn't switched on yet." The engine is Phase 2.
  The registrable domain will come from the Public Suffix List there; the samples carry it by hand.
- QR decoding is a stub with the same honest message.
- Font fallback metrics are not set yet. Check layout shift in Lighthouse.
- The timeout copy says "8 seconds"; it must match the resolver's real deadline.
- The privacy page describes the planned data flow. Re-check every sentence against the code before launch.
- `og:image` points at the production domain, so share previews only work after launch.
- Not done yet: PWA, share target and install screenshots (copy deck ready), Lighthouse, the `impeccable`
  and `web-design-guidelines` reviews.
