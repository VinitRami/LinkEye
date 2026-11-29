# Progress log

## 2026-11-29: Phase 0, step 1 (setup and plugin vetting)

Done:
- Local repo created at `/home/user/linkeye` on `main`, commit identity `ramivinit@gmail.com`.
- `.gitignore` (with `.env*`), MIT `LICENSE`, `CLAUDE.md` written.
- Vetted 7 plugin candidates by reading their code. Results in `docs/DECISIONS.md` (D-001).
- Found the real "Elephant-Goldfish Model": `google/elephant-goldfish-model`. It is a spec-and-review
  workflow, not a memory plugin.

Blocked or waiting on the owner:
- Unslop has four different projects under that name. Need a choice.
- Agent Reach fails vetting (reads cookies from connected browsers, calls third-party hosts). Need the
  owner to confirm the rejection.
- `GH_TOKEN` in this container is invalid and GitHub API is blocked, so the GitHub repo cannot be
  created from here yet.

Next:
- Install the two approved plugins from the vetted checkouts and show proof.
- Phase 0 step 2: research current state (Vercel Hobby limits, Node LTS, OWASP SSRF, UTS #39, RDAP,
  URLhaus and Web Risk terms, Web Share Target).
- Phase 0 step 3: competitor scan into `docs/RESEARCH.md`.
