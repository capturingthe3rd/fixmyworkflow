# Orch · figure out where to start with AI

> A free 10-minute AI consultation for small business owners.

**Live:** https://orch-fixmyworkflow.vercel.app

Built for the **[Built with Opus 4.7 hackathon](https://cerebralvalley.ai/e/built-with-4-7-hackathon)** by Cerebral Valley · April 2026.

## What it is

Non-technical small business owners land on the page, talk to **Orch** (a sharp, warm AI consultant character), and walk away with a personalized AI Fit Report: 3-5 ranked moves with named tools, real cost estimates, and clear "what to do tomorrow morning" details.

No upsell. No retainer. No corporate jargon. Just an honest 10-minute consultation.

## How it works

A two-phase architecture:

**Phase 1 — Interview (single agent).** The user chats with Orch directly. Orch is a single Claude Opus 4.7 instance with a sharp consultancy persona. He runs a structured but adaptive interview: 8-15 turns covering business, bottleneck, scale, tools, and ideal customer. He acknowledges what the user said before each next probe, pushes back on vague answers with one warm reframe, and naturally winds down when he has enough to recommend.

**Phase 2 — Report (multi-agent).** When Orch decides he has enough, five domain specialists run in parallel via [Claude Managed Agents](https://docs.claude.com/en/docs/managed-agents/overview):

```
                 ┌──────────────┐
                 │     Orch     │  ← the only character the user talks to
                 │ (orchestrator)│
                 └──────┬───────┘
                        │
        ┌───────┬───────┼───────┬───────┐
        ▼       ▼       ▼       ▼       ▼
       Ops  Finance Marketing  CX     Tech
     specialist specialist specialist specialist specialist
       (parallel cloud-side Managed Agents)
                        │
                        ▼
                   Synthesizer
              (ranks top 3-5 moves)
```

Each specialist returns 1-2 candidate moves from their domain. Orch then synthesizes the candidates into a final ranked plan, biasing toward category diversity and impact for this specific business.

## Architecture choices

The codebase ships with two report-generation backends behind a single `ReportGenerator` interface:

- **`direct.ts`** (Path A) — five parallel `messages.create()` calls with specialist system prompts. Fast (~10s), simple, no infra.
- **`managed-agents.ts`** (Path B) — five cloud-side Managed Agents invoked via `client.beta.sessions`. ~30s, prize-targeted.

Production runs Path B (`USE_MANAGED_AGENTS=true`). The interface boundary makes them runtime-swappable. If Path B fails for any reason, the route auto-falls back to Path A on the same request.

## Stack

- **Frontend:** Next.js 16 (App Router) · React 19 · Tailwind v4 · TypeScript strict
- **AI:** Claude Opus 4.7 via `@anthropic-ai/sdk@^0.90.0` (`messages.create` + `client.beta.{agents,sessions,environments}`)
- **Deployment:** Vercel
- **License:** MIT

## Design

- Black `#0a0a0a` background, white at 90% body / 35% secondary
- Single accent `#ff5722` (deep orange) — the orb, active states, accents
- Monospace throughout (`ui-monospace, "SF Mono", Menlo, Consolas`)
- CSS-only animated orb with four moods: idle / listening / thinking / speaking
- Five specialist orbs activate around the main orb during report generation as the multi-agent reveal beat

## Local development

```bash
npm install
cp .env.local.example .env.local
# fill in ANTHROPIC_API_KEY

# Path A only (no setup needed):
npm run dev

# Path B (Managed Agents):
npm run setup:agents              # provisions 5 specialist agents in your Anthropic account
USE_MANAGED_AGENTS=true npm run dev
```

## Project layout

```
src/
├── app/
│   ├── api/
│   │   ├── orch/route.ts         POST /api/orch — interview turn (single Opus call)
│   │   └── report/route.ts       POST /api/report — dispatches to direct or managed-agents
│   ├── globals.css               editorial dark theme
│   ├── layout.tsx
│   └── page.tsx                  cold-open intro → chat → report stage flow
├── components/
│   ├── OrchOrb.tsx               main orb, 4 moods
│   ├── OrchChat.tsx              chat UI, typewriter on assistant replies
│   ├── OrchReport.tsx            report cards + soft email capture
│   └── SpecialistOrbs.tsx        5 orbs that fade in during report generation
└── lib/
    ├── anthropic.ts              SDK client
    ├── agents.ts                 loads .agents.json (or env vars on Vercel)
    ├── orch-persona.ts           interview + synthesizer system prompts
    ├── specialists.ts            5 specialist system prompts
    ├── tool-catalog.ts           17 tools across 5 categories
    ├── types.ts                  Message, Move, Report, ReportGenerator
    └── report-generators/
        ├── direct.ts             Path A: parallel messages.create()
        └── managed-agents.ts     Path B: parallel beta.sessions
scripts/
└── setup-agents.ts               one-time: provisions 5 specialist agents
docs/
├── superpowers/
│   ├── specs/
│   │   └── 2026-04-27-fixmyworkflow-mvp-design.md   ← design spec
│   └── plans/
│       └── 2026-04-27-fixmyworkflow-mvp.md           ← implementation plan
└── demo/
    └── voiceover-script.md       3-min demo voiceover script
```

## Hackathon prize lanes

- **Best Use of Claude Managed Agents** — five cloud-side specialist agents orchestrated in parallel during report generation, with the architecture made invisible to the user but real in the request path.
- **Keep Thinking Prize** — Orch's interview behavior includes warm-but-sharp reframes when users give vague answers, pushing toward better data instead of nodding through.

## License

MIT. Use it, fork it, learn from it.

---

Built by [Capt.](https://id2r.app) and [Paolo Garciano](https://id2r.app) — Manila, PH. Parent brand: [id2r](https://id2r.app).
