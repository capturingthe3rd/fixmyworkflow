# fixmyworkflow.today — Claude Code Operating Manual

> Read this file first, every session. It is the source of truth for what this
> repo is, what rules apply, what's done, and what's next. If the code or git
> history contradicts this file, trust the code and flag the drift — this file
> is only useful if it stays current.

---

## 🛑 Hackathon rules — read before writing code

This repo is a submission to **[Built with Opus 4.7: a Claude Code hackathon](https://cerebralvalley.ai/e/built-with-4-7-hackathon)** (Cerebral Valley). Hackathon deadline: **Sunday 2026-04-26, 8:00 PM EST**.

**Hard rules that shape every decision:**

1. **No pre-existing code reuse.** Every runtime file in `src/` must have been authored during the hackathon (started 2026-04-22). The old MVP code still exists on the `feat/mvp-implementation` and `main` branches — **never copy, port, or "reference" code from those branches into `src/`**. If an old pattern was good, recreate it from scratch.
2. **Open source.** MIT license, committed. Don't add dependencies with incompatible licenses.
3. **Built with Claude Code.** Claude Code sessions are the primary dev loop. If you're about to write code by hand outside of Claude Code, stop and ask why.
4. **Bonus prizes in scope:**
   - *Best Use of Claude Managed Agents* ($5K) — the 6-agent orchestration is the showcase. Don't regress to single-agent patterns for convenience.
   - *Keep Thinking Prize* ($5K) — the product's opinionated stance ("AI tools you don't need") is load-bearing. Don't soften it toward generic AI hype.

**If a proposed change would violate rule 1**, push back on the user before implementing. Point at this section.

---

## What the product is

**fixmyworkflow.today** — a free AI consultant for non-technical small business owners. Visitors land on the site, talk to **Orch** (a warm AI character), answer a few conversational questions, and receive a personalized **AI Fit Report**: the three highest-leverage AI moves for their specific business, ranked by impact, with honest cost estimates and DIY paths.

**Tagline:** *"An honest AI consultant for every small business on earth."*

**Positioning wedge:** 400M+ SMBs globally are being sold AI they don't need. The honest middle layer — tells owners what to ignore as much as what to adopt — has to exist. No upsell, free forever; separate from the builder's consulting practice.

**Long-term:** becomes a lead-gen layer for **[id2r](https://id2r.app)** consulting. Users who want recommendations built hire the founder; users who prefer DIY get a step-by-step path in the report. Never mention the lead-gen side to judges — it dilutes the "free, honest" positioning.

Full product brief: [`hackathon/fixmyworkflow-handoff-brief.md`](./hackathon/fixmyworkflow-handoff-brief.md).

---

## Architecture — six agents, one orchestrator

Orchestration via **[Claude Managed Agents](https://docs.claude.com/en/docs/managed-agents/overview)** (beta, `managed-agents-2026-04-01`):

```
                    ┌─────────────────────┐
                    │        Orch         │  ← user-facing, the only voice the user hears
                    │   (orchestrator)    │
                    └──────────┬──────────┘
                               │
        ┌───────────┬──────────┼──────────┬────────────┬──────────┐
        ▼           ▼          ▼          ▼            ▼          ▼
    Research      Ops      Finance    Marketing       CX         Tech
      Agent      Agent      Agent       Agent        Agent      Agent
   (web search)
```

- **Orch** is the user-visible consultant. Personality in [`src/ai/orch-prompt.ts`](./src/ai/orch-prompt.ts).
- **Specialists** analyze in parallel, each in their domain. Day 1 ships Ops only ([`src/ai/specialists/ops.ts`](./src/ai/specialists/ops.ts)) as proof of pattern; Day 2 adds the rest.
- **Research agent** does silent web-search reality-check (weak online footprint? reputation issues?) during Orch's first user turn.
- All agents are **Managed Agents** — persistent `agents.create()` config, ephemeral `sessions.create()` per conversation. Agent IDs live in `.agents.json` (gitignored) or Vercel env vars.

---

## Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 16 App Router | Fastest to ship, Turbopack dev, SSE-friendly route handlers |
| UI | React 19 + Tailwind v4 | Brief-mandated, monochrome aesthetic |
| Typography | Monospace (ui-monospace stack) | Editorial, considered feel over SaaS generic |
| AI | `@anthropic-ai/sdk@^0.90.0` Managed Agents | Managed-agents beta, Opus 4.7 (`claude-opus-4-7`) |
| Deploy | Vercel | Domain `fixmyworkflow.today` |
| License | MIT | Hackathon requirement |

**Do not add:** Supabase, auth, database, analytics, error tracking, feature flags, testing infra beyond what's strictly needed. Every dep is a build-time liability.

---

## File map (trust this; if reality diverges, update this section)

```
CLAUDE.md                  ← you are here
HANDOVER.md                ← session-starter for VS Code + Claude Code
README.md                  ← public-facing, linked from submission
LICENSE                    ← MIT

src/
  app/
    layout.tsx             ← metadata (title, OG), monochrome body class
    page.tsx               ← renders <OrchChat />
    globals.css            ← Tailwind v4 import + theme vars + keyframes
    api/
      orch/route.ts        ← POST /api/orch → create/resume session, stream SSE
  ai/
    orch-prompt.ts         ← Orch persona system prompt + ORCH_GREETING
    specialists/
      ops.ts               ← Day 1 Ops specialist persona
      (finance|marketing|cx|tech|research).ts  ← Day 2 TBD
  components/
    OrchCharacter.tsx      ← glowing orb, moods: idle|listening|thinking|speaking
    OrchChat.tsx           ← minimal chat UI (replaced by subway map Day 3)
  lib/
    anthropic.ts           ← SDK singleton
    agents.ts              ← loadAgentRegistry() — reads env or .agents.json

scripts/
  setup-agents.ts          ← one-time: create environment + Orch + Ops, write .agents.json
                             (excluded from Next.js tsconfig — runs via tsx)

hackathon/
  fixmyworkflow-handoff-brief.md   ← canonical product spec (read before design decisions)
  fixmyworkflow-orch-v3-subway.jsx ← subway visual mockup (Day 3 starting point)

.claude/
  settings.json            ← project tool permissions (committed)
  commands/                ← slash commands: /day2, /day3, /ship, etc. (committed)
  agents/                  ← build-time Claude Code subagents (committed)

.agents.json               ← Managed Agents IDs (GITIGNORED — never commit)
.env.local                 ← ANTHROPIC_API_KEY etc. (GITIGNORED)
```

---

## Day 1 state (2026-04-22 — done)

- ✅ Orphan branch `hackathon` created, MVP code not reused
- ✅ Next.js + Tailwind + TS scaffold
- ✅ Managed Agents: environment create, Orch agent, Ops agent, setup script
- ✅ `/api/orch` SSE endpoint wired to streaming session
- ✅ Day-1 chat UI + placeholder Orch character
- ✅ `npm run build` passes
- ✅ First commit: `e4a8a2d day 1: fresh hackathon scaffold`
- ⏳ Vercel deploy — requires user to create GitHub remote + Vercel project

## 5-day plan (from the brief)

- **Day 1 — Wed 04-22:** Foundation *(done)*
- **Day 2 — Thu 04-23:** Conversation engine
  - Add 4 remaining specialists (Finance, Marketing, CX, Tech) following `ops.ts` template
  - Add Research agent with web search tool (needs tool config, not just `agent_toolset_20260401`)
  - Wire Orch to delegate: custom tools `analyze_ops`, `analyze_finance`, etc. that spawn specialist sessions in parallel
  - Structured output extraction from Orch's responses → typed `Card` events for UI
  - Session state management (persist sessionId per visitor)
  - End-to-end test with 3-5 synthetic SMB profiles (don't ship real SMB data in test fixtures)
- **Day 3 — Fri 04-24:** Subway map UI
  - Port `hackathon/fixmyworkflow-orch-v3-subway.jsx` into a working React component with real data binding
  - Five lines (Ops/Finance/Marketing/CX/Tech) radiating from Orch center
  - Station reveals animate as cards arrive from specialist agents
  - Orch character moods bound to session state
  - Report generation UI
- **Day 4 — Sat 04-25:** Curated tool database + polish
  - 100-200 AI tool entries in `src/data/tools.ts` with Capt.'s opinionated pros/cons/costs
  - Recommendation engine matches user context → curated DB (no hallucinated tools)
  - Report PDF export (investigate `react-pdf` or server-side `puppeteer` — brief says PDF, check scope)
  - First draft of demo video (Capt. using it himself)
  - Recruit real SMB owner for Sunday filming
- **Day 5 — Sun 04-26:** Demo + submit
  - Film real SMB owner using the tool
  - Edit 3-min video (target 2:45 with buffer)
  - 100-200 word submission summary
  - Final QA, `npm run build`, push to GitHub
  - Submit via Cerebral Valley by **8:00 PM EST**

Run `/day2`, `/day3`, etc. to load the specific day's plan as a prompt.

---

## Managed Agents SDK — gotchas we already learned

These cost time on Day 1. Save future-you.

1. **SDK version.** `@anthropic-ai/sdk@^0.78.0` **does not** have Managed Agents types. Use `^0.90.0` or later. Check with `node -e "console.log(Object.keys(new (require('@anthropic-ai/sdk'))({apiKey:'x'}).beta))"` — you should see `agents`, `environments`, `sessions`, `vaults`.
2. **Stream method path.** Events stream lives at `client.beta.sessions.events.stream(sessionId)` — **not** `client.beta.sessions.stream()`. The Sessions resource only has `create/retrieve/list/update/delete/archive`.
3. **`scripts/` must be excluded from Next.js tsconfig.** Setup scripts use Node APIs (`fs`, `path`) that Next.js would try to type-check into the app bundle. Already excluded in `tsconfig.json`.
4. **Tool type literal.** The agent toolset string is `agent_toolset_20260401` (a dated version tag). Don't change it unless upgrading the whole API.
5. **Agent FIRST, session every call.** `agents.create()` is a one-time setup; `sessions.create()` per conversation. Never inline `{model, system, tools}` on a session body — those belong on the agent.
6. **Stream-first.** Open the stream *before or concurrently with* sending the user message. If you send first then stream, early agent events arrive buffered in one batch.
7. **Event type strings.** Dot-notation: `"agent.message"`, `"session.status_idle"`, `"session.status_terminated"`, `"user.message"`, `"user.custom_tool_result"`. Matches the `type:` discriminator in the TS types.
8. **MCP auth via vaults, not env.** If you add MCP servers on the agent, credentials live in `client.beta.vaults.credentials.create()` and attach to sessions via `vault_ids` — never in container env.

**When in doubt, check docs:**
- [Managed Agents overview (GitHub skills source)](https://raw.githubusercontent.com/anthropics/skills/main/skills/claude-api/shared/managed-agents-overview.md) — canonical reference
- [TypeScript SDK quickstart](https://raw.githubusercontent.com/anthropics/skills/main/skills/claude-api/typescript/managed-agents/README.md)
- Don't extrapolate from the legacy Messages API or the Claude Agent SDK — they're different products.

Invoke the `managed-agents-expert` subagent (`/agents` → select `managed-agents-expert`) for any non-trivial SDK question. See `.claude/agents/managed-agents-expert.md`.

---

## Git hygiene — branch rules

| Branch | Don't | Do |
|---|---|---|
| `main` | Don't merge into, don't commit to | Leave as a historical marker of MVP state |
| `feat/mvp-implementation` | Don't check out for code, don't cherry-pick from | Reference only — existence reminds you MVP code exists but is out of scope |
| `hackathon` | — | All hackathon work lives here. This is production for fixmyworkflow.today until submission. |

**Orphan structure is intentional.** `hackathon` branch has no common ancestor with `main` — clean hackathon history, clean submission artifact. If you need something from the old branches, recreate it from scratch per rule 1.

---

## Commands

```bash
# Dev
npm install                         # install deps
npm run dev                         # localhost:3000
npm run build                       # production build (MUST pass before ship)
npm run lint                        # eslint
npm run setup:agents                # one-time: create/update Orch + specialists, write .agents.json

# Git
git status                          # check state — always before commits
git log --oneline -10               # recent history
git checkout hackathon              # always code on hackathon branch

# One-off utilities
node -e "..."                       # for SDK introspection
```

## Environment

Required in `.env.local` (gitignored):
```
ANTHROPIC_API_KEY=sk-ant-...
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

After `npm run setup:agents` runs, `.agents.json` is written with Managed Agent IDs. For Vercel, copy those IDs into env vars:
```
ENVIRONMENT_ID, ORCH_AGENT_ID, ORCH_AGENT_VERSION, OPS_AGENT_ID, OPS_AGENT_VERSION
```
`src/lib/agents.ts#loadAgentRegistry` prefers env vars over file for prod.

---

## Related — external context

- **CT3 second brain:** `~/Projects/obsidian-ct3/CT3/` — Capt.'s vault. Project notes at `Brain/10-Projects/fixmyworkflow/overview.md`. Parent-brand docs at `Brain/10-Projects/id2r/`. Session output logs at `Brain/60-Output/`.
- **Parent brand:** id2r (Idea to Reality) — global AI automation studio. FixMyWorkflow is one of id2r's products.
- **Capt.:** solo founder, Manila, PH. Email `capturingthe3rd@gmail.com`. Works in the [Capt.]-as-builder persona for the hackathon submission.

---

## Working agreement

- **Execution-first.** Capt.'s preference: step-by-step implementation with clear outputs, no fluff. Only escalate when blocked or sensitive (git force-push, delete, archive, secrets, financial actions, anything touching `main`/`feat/mvp-implementation`).
- **No fabrication.** If you don't know something, say so — don't invent SDK methods or hallucinate tool names. `managed-agents-expert` subagent is there for SDK doubts.
- **Update this file when reality changes.** Out-of-date CLAUDE.md is worse than none.
- **Have fun** 🚀

---

*Last updated: 2026-04-22 (Day 1 handover).*
