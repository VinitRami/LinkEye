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

Next:
- Phase 0 step 2: research current state (Vercel Hobby limits, Node LTS, OWASP SSRF, UTS #39, RDAP,
  URLhaus and Web Risk terms, Web Share Target).
- Phase 0 step 3: competitor scan into `docs/RESEARCH.md`.
