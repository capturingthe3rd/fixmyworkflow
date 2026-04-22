# fixmyworkflow.today

> An honest AI consultant for every small business on earth.

Built for **[Built with Opus 4.7: a Claude Code hackathon](https://cerebralvalley.ai/e/built-with-4-7-hackathon)** — fresh build, no pre-existing code reused.

## What it is

Non-technical small business owners land on the site, talk to **Orch** — a warm AI consultant character — and walk away with a personalized **AI Fit Report**: the three highest-leverage AI moves for their specific business, ranked by impact, with honest cost estimates and a DIY path.

No upsell. No BS. Just the honest second opinion every SMB needs in a gold-rush market.

## How it works

Behind Orch sits a team of six agents orchestrated via **[Claude Managed Agents](https://docs.claude.com/en/docs/managed-agents/overview)**:

```
                   ┌─────────────────────┐
                   │       Orch          │  ← the only character the user talks to
                   │   (orchestrator)    │
                   └──────────┬──────────┘
                              │
       ┌───────────┬──────────┼──────────┬────────────┬──────────┐
       ▼           ▼          ▼          ▼            ▼          ▼
   Research      Ops      Finance    Marketing       CX         Tech
     Agent      Agent      Agent       Agent        Agent      Agent
  (web search)
```

As the user answers Orch's questions, specialist agents analyze in parallel and build a **subway-style transit map** of the business. Each of the five business domains (Ops, Finance, Marketing, CX, Tech) is a subway line; priority insights glow accent orange at station stops.

When Orch has enough context, the AI Fit Report is generated — three recommendations, each tagged, impact-estimated, and tool-matched to a curated database of 100-200 AI tools (no hallucinations).

## Stack

- **Frontend:** Next.js 16 (App Router) · React 19 · Tailwind v4 · TypeScript
- **AI:** Claude Opus 4.7 via [`@anthropic-ai/sdk`](https://www.npmjs.com/package/@anthropic-ai/sdk) Managed Agents (`client.beta.{agents,sessions,environments}`)
- **Deployment:** Vercel
- **License:** MIT

## Local dev

```bash
npm install
cp .env.local.example .env.local     # fill in ANTHROPIC_API_KEY
npm run setup:agents                  # one-time: creates the Orch + specialist agents, writes .agents.json
npm run dev                           # open http://localhost:3000
```

## Project layout

```
src/
  app/
    page.tsx                     ← landing + Orch UI
    layout.tsx
    globals.css
    api/
      orch/route.ts              ← streaming endpoint: user message → Orch session → SSE
  ai/
    orch-prompt.ts               ← Orch persona system prompt
    specialists/
      ops.ts                     ← Ops agent persona + tools
      (finance|marketing|cx|tech|research).ts ← to be added Day 2
  lib/
    agents.ts                    ← loadAgentIds() / createSession() helpers
    anthropic.ts                 ← SDK client init
scripts/
  setup-agents.ts                ← one-time: create environment + agents, save IDs
hackathon/
  fixmyworkflow-handoff-brief.md ← product spec (reference)
  fixmyworkflow-orch-v3-subway.jsx ← subway visual mockup (source material)
```

## Hackathon scope

**5-day build plan** (Wed Apr 22 → Sun Apr 26, submission 8 PM EST):

- **Day 1 (Wed):** Foundation — Next.js + Tailwind scaffold, Managed Agents skeleton, Orch persona, Ops specialist as proof of pattern, Vercel deploy.
- **Day 2 (Thu):** Conversation engine — remaining 5 specialists, Research agent with web search, structured output extraction, end-to-end synthetic tests.
- **Day 3 (Fri):** Transit map UI, Orch character moods, report generation UI.
- **Day 4 (Sat):** Curated 100-200 AI tool database, polish report design (PDF export), demo video draft.
- **Day 5 (Sun):** Real SMB owner filming, 3-min video edit, submit by 8 PM EST.

## Bonus prize targets

- **Best Use of Claude Managed Agents** ($5K) — the 6-agent orchestration is the showcase.
- **Keep Thinking Prize** ($5K) — opinionated AI consultant that tells SMBs what NOT to waste time on.

---

Built by [Capt.](https://id2r.app) — Manila, PH. Parent brand: [id2r](https://id2r.app).
