# Optician's Lens

A custom Theme Factory theme for LinkEye. Cool clinic white, deep night ink and one lens teal, with three
verdict tones that are never used as decoration. It reads calm and exact, like a sight test, and it is built
for people who need to read every letter of a web address.

The source of truth is `src/styles/tokens.css`. These hex values are computed from its OKLCH tokens and are
for tools that can't read CSS: the Open Graph image, the install screenshots and review artifacts.

## Color Palette

- **Lens White**: `#f2f8fb` - page background (dark mode: `#0a1016`)
- **Clinic Mist**: `#e8f0f4` - panels and hover surfaces (dark: `#10181f`)
- **Night Ink**: `#0e1a23` - headings and body text (dark: `#e9f0f3`)
- **Slate Ink**: `#2d3a44` - secondary text (dark: `#c2ccd3`)
- **Lens Teal**: `#00617f` - the one accent: primary button, links, the pupil in the mark (dark: `#6bbde1`)
- **Hairline**: `#cdd6db` - rules and dividers (dark: `#262f36`)

Verdict tones (ink on wash), only for results:

- **Looks safe**: `#00572e` on `#ddf6e4`
- **Be careful**: `#6c4302` on `#feefcb`
- **Likely scam**: `#970818` on `#fee9e6`

## Typography

- **Headers**: Atkinson Hyperlegible Next, ExtraBold (800), tight tracking
- **Body Text**: Atkinson Hyperlegible Next, Regular (400)
- **Addresses and codes**: Atkinson Hyperlegible Mono, Regular and Bold

One family on purpose. Atkinson Hyperlegible was designed by the Braille Institute to keep easily confused
letters apart, which is exactly the job of a site that spots lookalike web addresses.

## Signature

The address under the lens: the part of a host that anyone can write is muted, and the registrable domain
(the part that says who runs the site) is bold with a highlighter band behind its x-height, in the verdict's
wash colour.

## Best Used For

LinkEye's own surfaces: the site, social share images, install screenshots, launch posters and review pages.
Not for anything that should look like a bank, a delivery company or a government service.
