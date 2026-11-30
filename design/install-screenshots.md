# Install screenshots: copy deck

Written with the App Store Screenshots skill (ParthJadhav/app-store-screenshots @ e889033), Step 3 "Coach
the user on copy". LinkEye has no App Store or Play listing. These slides are for the **PWA install sheet**:
Chrome on Android shows the manifest's `screenshots` when someone taps "Install app".

The skill's editor (a Next.js scaffold) will render them in the PWA phase, after its dependencies are vetted
like every other package (docs/DECISIONS.md D-004). Until then this file is the brief.

## Rules applied

- One idea per headline, short common words, 3 to 5 words a line, deliberate line breaks.
- Narrative arc: hero, differentiator, core features, trust signal, closer.
- Background is never plain white: Lens White `#f2f8fb`, with one inverted Night Ink `#0e1a23` slide.
- Emphasis: the skill asks for one styled word per headline. LinkEye's design rules ban accenting a single
  word in a headline, so the emphasis lives in the picture instead: the highlighted real domain (the lens).
- Proof only on slide 1, and only real proof. LinkEye has no awards or user counts yet, so there is none.
- Thumbnail test at 160 px wide before export.
- Format: portrait 1080 x 1920 (`form_factor: "narrow"`), plus one 1920 x 1080 wide shot for desktop.

## Slides

Each slide lists three options (paint a moment / state an outcome / kill a pain). The chosen one is bold.

### 1. Hero: main benefit (layout `hero`)

- Paint a moment: "Check the link / before you tap it"
- **State an outcome: "See where a link / really goes"**
- Kill a pain: "Fake parcel texts, / caught early"

Device: the Likely scam example, cropped to the verdict and the lens.

### 2. Differentiator: the lens (layout `device-top`)

- Paint a moment: "The fake name / sits in front"
- **State an outcome: "Spot the real / website at once"**
- Kill a pain: "No more / lookalike links"

Device: the lens close up, `royalmail.com.` muted and `secure-login.example` highlighted.

### 3. Core feature: the route (layout `device-bottom`)

- **Paint a moment: "Every stop, / before you go"**
- State an outcome: "Redirects, / followed for you"
- Kill a pain: "No more / hidden shorteners"

Device: the trace with three stops.

### 4. Core feature: QR codes (layout `two-devices`)

- Paint a moment: "Scan the parking / sign first"
- **State an outcome: "Check a QR code / from a photo"**
- Kill a pain: "Stickers over / real QR codes"

Devices: the Scan QR code button, then the QR result.

### 5. Trust signal (layout `no-device`, inverted)

- **State an outcome: "Nothing you paste / is saved"**
- Paint a moment: "Your messages / stay yours"
- Kill a pain: "No sign-up. / No tracking."

### 6. Closer: feature wall (layout `no-device`)

Big type, one item per line: Text messages / QR codes / Plain-English verdicts / Free.
