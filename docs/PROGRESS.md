# Progress log

## 2026-11-29: Phase 0, step 1 (setup and plugin vetting)

Done:
- Local repo created at `/home/user/linkeye` on `main`, commit identity `ramivinit@gmail.com`.
- `.gitignore` (with `.env*`), MIT `LICENSE`, `CLAUDE.md` written.
- Vetted 7 plugin candidates by reading their code. Results in `docs/DECISIONS.md` (D-001).
- Found the real "Elephant-Goldfish Model": `google/elephant-goldfish-model`. It is a spec-and-review
  workflow, not a memory plugin.

Owner decisions (2026-11-29): Unslop none for now; Agent Reach rejected; AccessLint, security-guidance
and claude-security installed.

Installed (local scope), with proof in `docs/DECISIONS.md`:
- `claude-code-setup` 1.0.0-0fbfda5a91f4, identical to the vetted copy.
- `egm` 0.1.1, folder-linked to the vetted clone. Needs a durable pin in Phase 2.
- `security-guidance` 2.0.21-0fbfda5a91f4, identical to the vetted copy.
- `claude-security` 0.13.1, verbatim copy, `live_view=false` (read back and confirmed).
- `accesslint` 0.10.3 with the MCP pinned to `@accesslint/mcp@0.11.1` (one-line change from vetted).
- None of these are active until a new session starts.

Blocked:
- `GH_TOKEN` in this container is invalid and the GitHub API is blocked, so the GitHub repo
  `vinitrami-Soc/linkeye` cannot be created or pushed to from here yet. Needs the owner (see D-002).

## 2026-11-29: GitHub, then Phase 3 design (first pass)

The owner said: push to GitHub if possible, otherwise start the front-end design. Both are done.

- `main` is on GitHub (`vinitrami-Soc/LinkEye`), 3 commits, pushed with no force.
- Branch `design/frontend-foundation`: Vite + TypeScript scaffold, the full design system and every UI
  state from the brief, built from sample data. See `docs/DESIGN.md`.
- Evidence: 22 contrast pairs pass in light and dark; 147 Playwright tests pass (14 states x 5 widths x
  2 colour schemes, plus 7 behaviour tests); AccessLint finds 0 WCAG 2.2 violations on 7 pages; Hallmark
  slop test passes after fixes; `npm audit` finds 0 vulnerabilities.
- Order changed on the owner's word: design ran before Phase 0 research and Phases 1 and 2. A real
  submit says checking isn't switched on yet, instead of faking a verdict.

## 2026-11-29: Design pass two, with the owner's nine design skills

The owner asked for nine named skills to be used properly. Four were missing; all four were found, vetted
and pinned (D-004). Every skill was then used for its own job (table in `docs/DESIGN.md`).

What changed in the UI:
- Display font: Fraunces out, Atkinson Hyperlegible Next 800 in (one family plus mono). About 146 KB less.
- New signature: the address under the lens. Registrable domain bold and highlighted, decoy part muted,
  with a plain sentence naming the real website. Runs through every stop in the trace too.
- First visit shows a real example result with tabs (Likely scam / Be careful / Looks safe) instead of an
  empty box. The tagline under the buttons is gone.
- New "How LinkEye checks a link" route section.
- Four transitions.dev motions: tabs slide, Copy label swap, panel reveal, error shake.
- New assets: theme `design/theme-opticians-lens.md`, share image `public/og.png`, install-screenshot copy
  deck, private preview artifact for the owner.

Evidence: contrast 24 pairs pass in both schemes; 149 Playwright tests pass; AccessLint 0 violations on 5
pages; `npm audit` 0 vulnerabilities.

## 2026-11-30: Round three, four animated prototypes

The owner did not like pass two and asked for 3 or 4 prototypes with animation, effects and 3D. Built
four as private artifacts (Glass Lens with WebGL, Clay, X-ray, Kinetic Type) plus a comparison board.
Details, links, skills used and evidence are in `docs/DESIGN.md` under "Round three".

Evidence: all four pass the local check at 1440 px, 390 px and 390 px with reduced motion (no sideways
scroll, targets of 44 px or more, no console errors, check flow works); AccessLint 0 violations on all
four. Not tested on real phones or in Safari and Firefox.

Owner picked Kinetic Type and asked for more. Version 2 is live at the same link: reacting headline,
3D route tunnel where the fake brand name falls away, magnetic and rolling buttons, spinning counters,
scroll-reactive marquee. Local check passes at all three sizes; AccessLint 0 after fixing 3 serious
label errors it found. Details in `docs/DESIGN.md`.

Version 3, the final prototype, at the same link: tunnel grid removed, sticky header with a phone menu,
back-to-top button, How it works filled in, plus Verdicts, Privacy, Already tapped, Questions and a full
footer. Local check, click-through test and AccessLint (0) all pass.

Next:
- Owner: sign off the final prototype.
- Then the real backend (Phase 0 research, Phase 1 spec and threat model, Phase 2 engine with TDD), and
  the chosen design rebuilt on the tokens in `src/`.
- Owner: look at the screenshots and the PR. Compare with the portfolio and PhishHawk, which the build
  container could not load.
- Phase 0 step 2: research current state (Vercel Hobby limits, Node LTS, OWASP SSRF, UTS #39, RDAP,
  URLhaus and Web Risk terms, Web Share Target).
- Phase 0 step 3: competitor scan into `docs/RESEARCH.md`.
