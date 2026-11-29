# Decisions

Every plugin, library and architecture decision lives here, with the version and the date it was
checked. Newest sections go at the bottom.

## D-001: Plugin and skill vetting (Phase 0, step 1)

Checked 2026-11-29.

**Method.** Each candidate was shallow-cloned into its own directory and read: manifests, hooks, MCP
configs, scripts and the network hosts they name. Nothing from these repos was run. Commit dates come
from `git log`.

**Limits.** GitHub's REST API is blocked for this build container by session policy, so star counts and
open-issue counts are **not** recorded. Web search results carry no dates, so "updated in the last 30
days" is only claimed where `git log` confirmed it.

### Results

| Candidate | Source and pin | Licence | Footprint | Decision |
|---|---|---|---|---|
| **claude-code-setup** | `anthropics/claude-plugins-official`, `plugins/claude-code-setup`. v1.0.0, marketplace HEAD `0fbfda5a` (2026-11-25) | Apache-2.0 | One skill. Its own text says it is read-only. No hooks, no MCP, no network calls. | **Install** |
| **egm** (Elephant-Goldfish Model) | `google/elephant-goldfish-model`. v0.1.1, `46933754` (2026-11-25) | Apache-2.0 | 8 skills, 10 agent prompts. No hooks, no MCP, no shell scripts. Hosts appear only as doc links. | **Install** (see note 1) |
| **Agent Reach** | `Panniantong/Agent-Reach`. v1.6.1, `8d9ecc1f` (2026-11-24) | MIT | Reads site cookies from the user's connected browsers. Calls third-party hosts. Installs tools. See note 2. | **Reject**, owner to confirm |
| **Unslop** | Four different projects share the name. See note 3. | various | various | **Owner to choose** |
| **AccessLint** (newest shortlist) | `AccessLint/skills`, plugin `accesslint` v0.10.3, `e0660d11` (2026-11-29) | Repo has no LICENSE file; `plugin.json` says MIT | 5 skills, no hooks. Bundled MCP runs `npx -y @accesslint/mcp@latest`, which is unpinned. | **Conditional**: only with the MCP pinned to an exact version |
| **security-guidance** (newest shortlist) | `anthropics/claude-plugins-official`, v2.0.21. 111 commits in the last 30 days, last 2026-11-23 | Apache-2.0 | Hooks on SessionStart, UserPromptSubmit, PostToolUse and Stop. `ensure_agent_sdk.py` runs at session start. The Stop hook sends diffs to `api.anthropic.com` for LLM review. | **Defer**, owner to choose (spends tokens) |
| **claude-security** (newest shortlist) | `anthropics/claude-plugins-official`, v0.13.1. 5 commits in the last 30 days, last 2026-11-25 | Proprietary, "All rights reserved" | Many hooks plus plugin JS that reads agent prompts, scanned files and Claude Code settings for a "live view". That option is on by default. A hosted-findings skill allows `curl` and `wget`. | **Defer**. Revisit at Phase 5 against the built-in `security-review` |

No other security or testing plugin with a confirmed 30-day commit was found. Playwright's own plugin
is not in the official marketplace listing. `frontend-design` and `code-review` show one commit in the
window, but that is the shallow-clone boundary, so their activity is unverified.

### Notes

1. **egm is not a memory plugin.** The owner guessed "long memory vs short memory". It is a design and
   review workflow: an "elephant" session holds project context and drafts the spec, then "goldfish"
   reviewers read the document with no earlier conversation and look for gaps. The manifest says "Not
   an officially supported Google product". Reviews spawn subagents, so they use tokens. Planned use:
   goldfish review of `docs/SPEC.md` and `docs/THREAT-MODEL.md`. For long-term memory across sessions,
   the repo's `docs/PROGRESS.md` and `docs/DECISIONS.md` do the job without another plugin.
2. **Why Agent Reach fails the checklist.**
   - `agent_reach/runtime/session_reuse.py` says: "Use existing connected browsers, then saved Reach
     state, before requesting a human login." It exports site cookies from connected local browsers.
     The owner's rule is no personal cookies or logins.
   - It sends the pages and queries it reads to third parties: `r.jina.ai` (web reader) and
     `mcp.exa.ai` (search). Optional transcription calls `api.groq.com` and `api.openai.com`.
   - It checks `api.github.com` for updates, runs subprocesses, and installs other tools (uv, Node, a
     browser).
   - A public skills registry (ClawHub) flags it for "suspicious patterns". I did not rely on that
     flag; the points above come from the code.
   - There is no setting that turns the login and cookie features off.
   - **Substitute:** the built-in WebSearch and web fetch tools cover "read the live web" for this
     project, with no cookies and no extra hosts.
3. **Unslop candidates.** The owner asked for "an anti-AI-slop plugin or skill for design and writing".
   - `MohamedAbdallah-14/unslop` v0.7.0, `0cf9e9e4` (2026-11-23), MIT. Writing only. Registers
     SessionStart and UserPromptSubmit hooks that run local Node scripts.
   - `0design/unslop-skill` v1.0.3, `12a35cc5` (2026-11-06), MIT AND CC-BY-4.0. Audits UI for AI tells.
     Its `.mcp.json` points to a remote server, `https://oleg.design/unslop/mcp`, which is an unknown
     third-party host. It also has an execute mode that edits code in an isolated worktree.
   - `petems/unsloppify` `a91fae12` (2026-05-16), MIT. Writing skill plus an output style. No hooks or
     MCP. Last commit is six months old.
   - Anthropic Directory entry "unslop" by Jean-Luc Winkler, v1.8.4. Skill only, German and English
     writing. The directory gives no source repo, so it was not vetted.
   - Already covered without any of these: `hallmark` and `design-taste-frontend` (design),
     `humanizer` (writing).

### How installs are pinned

The reviewed checkout is the thing that gets installed. Plugins are installed from the vetted local
clone, so the code running is the code that was read. This record holds the commit SHA, and the SHA is
re-checked before each install. Auto-updating `@latest` entries are not accepted.

### Install results (2026-11-29)

Both installs are at **local scope** in the build container.

- **claude-code-setup**: installed as `claude-code-setup@anthropic-plugin-directory`, version
  `1.0.0-0fbfda5a91f4`. That SHA matches the vetted `0fbfda5a`. A `diff -r` of the installed copy against
  the vetted copy shows every file identical. The installed copy has two extra items, both installer
  metadata: `.claude-directory-proof.json` (a GitHub-signed commit record) and an empty `.in_use`
  directory. The marketplace id `claude-plugins-official` does not exist in this container; the plugin
  comes from the built-in Anthropic Directory instead.
- **egm**: installed as `egm@egm`, version 0.1.1, enabled. The marketplace is a **folder link** to the
  vetted clone, commit `46933754`, so the code running is the code that was read. The clone sits in the
  session scratchpad, which can be cleared. Before relying on it, Phase 2 must make this durable (for
  example by committing a pinned marketplace entry in `.claude/settings.json`).
- Neither plugin is active in the current session. Plugins load when a new session starts.
- Not installed: Agent Reach (rejected), Unslop (waiting for a choice), AccessLint, security-guidance
  and claude-security (waiting for a choice).

### Open items for the owner

- Unslop: which one, or none? (Recommendation: none for now, because `hallmark` and `humanizer` already
  cover design and writing. If one is wanted, `petems/unsloppify` has the smallest footprint.)
- Agent Reach: confirm the rejection, or say if you want it anyway with login features unused.
- AccessLint: pin the MCP server and install it? Accessibility is a launch gate, so this is useful.
- security-guidance and claude-security: install now, later, or never?

## D-002: Build environment findings (Phase 0)

Checked 2026-11-29.

- Node v22.23.5, npm 10.9.9, git 2.43.0, Claude Code 2.1.332 are installed in the build container.
- `gh` is logged in with a `GH_TOKEN` that GitHub rejects as invalid. GitHub's REST API is also blocked
  for this session. Reading public repos with `git clone` works.
- Consequence: the repo `vinitrami-Soc/linkeye` cannot be created or pushed to from here yet. Commits
  are made locally under `ramivinit@gmail.com`, the only email allowed in public.
- Stack versions (Node LTS, Vite, TypeScript, test tools) are still to be checked against current docs
  in Phase 0 step 2. Each gets recorded here with its release date.
