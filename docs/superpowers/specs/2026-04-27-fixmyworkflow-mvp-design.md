# FixMyWorkflow MVP Design (Hackathon Build)

**Date:** 2026-04-27
**Pairing:** Capt + Claude (driver/integrator + parallel subagents)
**Hackathon:** "Built with Opus 4.7" by Cerebral Valley
**Build window:** ~6.5 hours
**Submission package:** Public GitHub repo + 3-minute demo video uploaded to YouTube, Loom, or Google Drive

---

## TL;DR

Single-page web app where small business owners interview with **Orch**, an AI character acting as a free 10-minute consultant. Orch asks five sharp questions, identifies the user's actual bottleneck, and produces a personalized AI Fit Report with 3-5 ranked moves backed by named tools.

The MVP is **single-agent for the interview phase** and **multi-agent for report generation**, with the multi-agent layer wired through a feature flag. The flag swaps between direct Anthropic API calls (Path A, default and always-working) and the Managed Agents SDK (Path B, prize-targeted). A hard kill-switch at hour 4:30 reverts to Path A if Path B isn't working live.

The demo's primary beat is **the conversation** — viewers should feel Orch's voice and watch him reframe a vague answer in real time. The report and multi-agent reveal serve as supporting beats.

---

## Product Description

A free, web-based AI consultant for non-technical small business owners in the Philippines and Southeast Asia. Built to feel like a sharp older brother (kuya) who used to run a startup, not a generic chatbot.

User experience:
1. User lands on a black screen
2. An animated orb (Orch) blinks open
3. Tagline fades in below the orb
4. Chat input appears, Orch greets the user
5. Five questions, with optional sharp reframes when the user is vague
6. Orb shifts into a "consulting specialists" beat
7. Report appears with 3-5 ranked moves
8. Soft email capture: "Save your report"

**Positioning:** This is the start of a relationship. The free 10-minute consultation lives at the top of the funnel. id2r's paid implementation work lives invisibly underneath. The hackathon submission focuses on the consultation experience only.

---

## Locked Decisions

### Demo Arc Priority

| Beat | Priority | Polish Allocation |
|---|---|---|
| Conversation (Orch's voice, sharp reframes) | Primary | Highest |
| Report (3-5 ranked moves) | Secondary | Medium |
| Vision shot (multi-agent architecture reveal) | Closing tag | Low (Figma frames) |

### Orch Personality

- **Dial:** Sharp + curious challenger with warm kuya floor.
- **Behavior:** Listens, asks sharp follow-ups, reframes vague answers when warranted, never sarcastic, never condescending.
- **Language register:** English with Southeast Asian rhythm. Pure English vocabulary; Filipino posture (clipped sentences, "no?" tag, "let's stay there"). No Taglish.
- **Brand voice rule:** Positive frame only. Never compares to other AI tools or consultants. Apply `avoid-ai-writing` skill to all user-facing copy and to system prompts (the model echoes prompt tone) before commit.

### Question Flow

- **5 base topics:** business description, biggest weekly bottleneck, revenue/scale, current tools, ideal customer.
- **Free reframes:** when Orch reframes a vague answer with a follow-up, that sub-turn does not count toward topic progression.
- **Smart topic-collapse:** if a user's reply already covers a future topic, Orch may skip ahead. Example: if the user mentions revenue while describing the business, Orch can collapse topics 1 and 3 and ask only 4 questions total.
- **Topic tracking:** server tracks `topicsCovered` (not message count). When all 5 are landed, server flips `ready: true` and client transitions to report phase.

### Copy Decisions (Final, post-audit)

| Element | Copy |
|---|---|
| Cold-open card | Don't know where to start with AI? Figure it out with Orch. |
| Voiceover (primary) | Show Orch your business. He'll show you where it's leaking. |
| Voiceover (backup/transition) | Tell Orch what's stuck. He'll find your next three moves. |
| Orch's first message | Hey. I'm Orch. Ten minutes, free, and we'll figure out where your business should start with AI. Sound good? |
| Tagline reprise (closing frame) | Don't know where to start with AI? Figure it out with Orch. |

**Note on Orch's first message:** ends with "Sound good?" as conversational filler. Orch does not gate progression on a yes/no reply. Whatever the user says next, Orch advances to question 1 (business description), acknowledging the user's reply naturally.

---

## Architecture

### Path A → Path B with Hard Kill-Switch

Both paths implement the same `ReportGenerator` interface. Runtime selection via env flag `USE_MANAGED_AGENTS`.

- **Path A (default, ships at hour 2:30):** 5 specialist system prompts run in parallel via `Promise.all` against the Anthropic API. Orch synthesizer ranks specialist output into 3-5 final moves. ~6 LLM calls per report.
- **Path B (attempted hour 2:45-4:30):** Managed Agents SDK using existing `src/lib/agents.ts` scaffold and `scripts/setup-agents.ts`. Cloud-side specialist agents.
- **Hard kill-switch at hour 4:30:** if Path B is not working end-to-end, env flag stays on Path A. No exceptions, no "just need 30 more minutes."

### File Structure

```
src/
├── app/
│   ├── api/
│   │   ├── orch/route.ts         POST /api/orch
│   │   └── report/route.ts       POST /api/report
│   ├── globals.css               editorial dark theme
│   ├── layout.tsx                metadata, monospace font
│   └── page.tsx                  composes cold open → chat → report
├── components/
│   ├── OrchOrb.tsx               main orb, 4 moods (idle/listening/thinking/speaking)
│   ├── OrchChat.tsx              chat UI, conversation list, input
│   ├── OrchReport.tsx            report screen, 3-5 move cards, email capture
│   └── SpecialistOrbs.tsx        5 small orbs for the "consulting" beat
└── lib/
    ├── anthropic.ts              client export
    ├── orch-persona.ts           system prompts (interview + synthesizer modes)
    ├── specialists.ts            5 specialist system prompts
    ├── tool-catalog.ts           hardcoded 15-20 tools
    ├── types.ts                  Message, Move, Report, ReportGenerator
    └── report-generators/
        ├── direct.ts             Path A implementation
        └── managed-agents.ts     Path B implementation

PRESERVED untouched (existing pre-hackathon scaffold, used by Path B):
src/lib/agents.ts
src/ai/specialists/
scripts/setup-agents.ts
```

### Data Flow

**Interview turn:**
1. Client POSTs `/api/orch { messages }` (full conversation history)
2. Server invokes Anthropic with Orch persona + structured JSON output prompt
3. Model returns `{ reply, topicsCovered, ready }`
4. Server returns the structured object to client
5. Client appends Orch's reply to conversation, updates topic progress, drives orb mood
6. If `ready: true`, client transitions to report phase

**Report generation:**
1. Client POSTs `/api/report { messages }`
2. Server's `generateReport()` dispatches based on env flag:
   - Path A: parallel `messages.create()` to 5 specialist prompts → Orch synthesizer call
   - Path B: Managed Agents SDK orchestration of cloud-side specialist agents
3. Both paths return `{ moves: Move[] }` (3-5 moves, at least 3 distinct categories represented)
4. Client renders the report screen with cards

### TypeScript Contracts

```ts
interface Message {
  role: "user" | "assistant";
  content: string;
}

interface OrchResponse {
  reply: string;
  topicsCovered: number; // 0-5
  ready: boolean;
}

type Category = "OPS" | "FINANCE" | "MARKETING" | "CX" | "TECH";

interface Move {
  category: Category;
  title: string;        // e.g., "Automate lead replies after hours"
  detail: string;       // one-line specifics
  costEstimate: string; // e.g., "₱2,500/mo (~$45/mo)"
  tool: {
    name: string;
    why: string;        // one-line why this tool fits
  };
}

interface Report {
  moves: Move[];        // length 3-5, ≥3 distinct categories
}

interface ReportGenerator {
  generateReport(messages: Message[]): Promise<Report>;
}
```

### Multi-Agent Specialists

Five domain-specialist agents:

1. **Ops** — operations, automation, internal process bottlenecks
2. **Finance** — pricing, cash flow, revenue diagnostics
3. **Marketing** — acquisition, content, positioning
4. **CX** — customer experience, support, retention
5. **Tech** — tooling, integrations, technical infrastructure

Each specialist:
- Receives the full conversation transcript
- Returns 1-2 candidate moves from their domain (structured JSON)
- Persona: same kuya warmth as Orch, with a domain lens (Finance gravitates toward numbers; Ops toward time savings; etc.)

**Orch in synthesizer mode:**
- Receives all specialist candidates (typically 5-10 candidates)
- Ranks them by impact + feasibility for this specific business
- Returns top 3-5 with at least 3 distinct categories represented

### Tool Catalog

Hardcoded list of 15-20 AI tools across the 5 domains. Each entry:

```ts
interface ToolEntry {
  name: string;
  category: Category;
  description: string;     // opinionated one-line spike, Capt's voice
  costMonthly: { php: string; usd: string };
  idealUseCase: string;    // when to recommend this specifically
}
```

**Tool bias:** tools that benefit from being set up correctly (Make.com, Cal.com, n8n, Sheets+Apps Script, custom GPTs, RAG search, Zapier, Airtable) over standalone consumer apps. This bias supports the invisible id2r funnel layer post-hackathon.

**Build approach:** Claude drafts first-pass copy for all 15-20 entries. Capt edits during polish hour. `avoid-ai-writing` audit before commit.

### Visual Design

- **Background:** `#0a0a0a`
- **Body text:** `rgba(255, 255, 255, 0.9)` monospace
- **Secondary text:** `rgba(255, 255, 255, 0.35)` monospace
- **Accent:** `#ff5722` (deep orange) for orb fill and active states
- **Font stack:** `ui-monospace, "SF Mono", Menlo, Consolas, monospace`
- **Layout:** centered single column, max-width 640px, generous vertical spacing
- **No buttons, no boxes, no shadows.** Editorial minimal.

### Orch Orb (4 Moods)

CSS-only animated orb, no images. Mood spec:

| Mood | Animation |
|---|---|
| Idle | Slow gentle pulse (3s cycle), eyes blink every 5-8s |
| Listening | Reduced pulse, eyes track input field, slight dilation |
| Thinking | Faster pulse (1s cycle), color shifts slightly brighter, eyes narrowed |
| Speaking | Ripple animation outward, eyes blink in rhythm with text appearing |

Mood state controlled from parent based on conversation lifecycle:
- Pre-input: idle
- User typing: listening
- API call in flight: thinking
- Reply rendering: speaking
- After reply: back to idle

### SpecialistOrbs (Multi-Agent Reveal Beat)

When `ready: true` flips and `/api/report` is in flight, the screen shows the main Orch orb in `thinking` mode plus 5 smaller specialist orbs activating in parallel positions around it. Each smaller orb labeled (Ops, Finance, Marketing, CX, Tech) in the secondary text color. After ~3 seconds, the orbs converge back into Orch and the report appears.

This visual is the same in Path A and Path B. The architecture difference is invisible to viewers; the staging serves the demo regardless of which path is running.

### Error Handling

- **API call failure:** show retry button below chat input. Orb reverts to idle. No silent failure.
- **JSON parse failure (rare with Opus 4.7 structured output):** retry once with same payload. If still fails, fall back to plain text and force-progress topic counter. Acceptable degradation.
- **Email capture failure:** non-blocking. Report stays visible regardless. Email saved to localStorage as fallback.
- **Path B failure during runtime:** auto-revert to Path A via try/catch in `/api/report` route handler. Logs failure for post-hackathon investigation. User experience uninterrupted.

### Prompt Caching

`cache_control: { type: "ephemeral" }` applied to:
- Orch persona system prompt (cache hit on every interview turn after the first)
- Specialist system prompts (single-shot per report; cheap to wire, mild benefit)

### Testing

- **Type checking:** `npm run typecheck` after each component lands
- **Manual smoke test:** full flow (cold open → 5 questions → report → email capture) before deploy
- **Path B smoke test (if reached):** trigger via env flag, verify all 5 specialists return moves, verify synthesizer ranks correctly
- **No unit tests in MVP scope.** Time pressure. Add post-hackathon.

---

## Build Sequence

| Hour | Track 1 (Claude: code driver) | Track 2 (subagents in parallel) | Track 3 (Capt) |
|---|---|---|---|
| 0:00-0:30 | Spec doc + types + interface boundaries | (briefing) | Review spec |
| 0:30-1:00 | `lib/anthropic.ts`, `lib/types.ts`, `lib/orch-persona.ts` | Subagent: 5 specialist prompts. Subagent: tool catalog draft (15-20 entries). | Demo script & recording prep (independent) |
| 1:00-2:00 | `/api/orch` route + Orch persona integration | code-reviewer audits orch route | Continue prep, frame designs |
| 2:00-2:30 | `/api/report` Path A implementation, integrate specialists | code-reviewer audits report route | Cold-open frame designs |
| 2:30-2:45 | **Smoke test Path A end-to-end. Live MVP works.** | (none) | Confirm Path A demo works |
| 2:45-4:30 | Path B attempt: Managed Agents SDK, env flag, swap behind interface | code-reviewer audits Path B as it lands | Begin recording cold-open + interview frames on Path A |
| 4:30 | **HARD KILL-SWITCH.** Path B status check. Env flag commits to A or B. | (status) | Decision call |
| 4:30-5:30 | Path confirmed. Visual polish: orb animations, type rhythm, layout. | designer-subagent: closing vision-shot frames | Record final live MVP segments |
| 5:30-6:00 | Deploy to Vercel, smoke test live URL | (none) | Final cut + voiceover |
| 6:00-6:45 | Last-mile bug fixes, hotfix deploys if needed. **Pair with Capt on demo cuts and voiceover takes.** | (none) | Submit to hackathon |

### Collaboration Model

- **Claude drives code and parallel subagents.** All file writes, integrations, debugging.
- **Capt drives demo recording and copy approval.** All voiceover takes, frame captures, video edits.
- **Pair work:** demo script writing, voiceover line edits, frame review, cut decisions, final video review. Claude is active during recording phase, not just code phase.

---

## Demo Video Structure (3 minutes)

| Time | Beat | Track |
|---|---|---|
| 0:00-0:10 | Cold open: black → orb blinks open → tagline fades in | Visual only |
| 0:10-0:25 | Voiceover: "Show Orch your business. He'll show you where it's leaking." | Voiceover over orb idle |
| 0:25-0:35 | Cut to live MVP, Orch's first message appears | Live screen |
| 0:35-1:50 | Live conversation: 5 questions, one reframe demonstration (the C+B sharp moment) | Live screen + light voiceover |
| 1:50-2:05 | "Consulting specialists" beat: orb thinking, 5 specialist orbs activate in parallel | Live + voiceover ("Orch consults his team") |
| 2:05-2:35 | Report appears, walk through 3-5 moves with brief voiceover | Live + voiceover |
| 2:35-2:50 | Closing vision shot: full multi-agent architecture | Figma/Keynote frames |
| 2:50-3:00 | Tagline reprise: "Don't know where to start with AI? Figure it out with Orch." + URL | Visual + voiceover |

---

## Out of Scope

- No streaming responses (orb's thinking mood covers latency)
- No mobile-optimized layout (desktop demo only)
- No subway map or mind-map UI
- No PDF export
- No web search or external tool calls
- No auth, accounts, or persistence beyond email capture
- No voice input
- No unit tests
- No analytics or telemetry
- No middleware, no Next.js Cache Components, no PPR

---

## Risks and Mitigations

| Risk | Mitigation |
|---|---|
| Path B SDK setup blows up | Hard kill-switch at hour 4:30 reverts to Path A |
| Orch fails to emit valid JSON envelope | Retry once; fall back to plain text + force topic increment |
| Orch sounds generic / AI-tells leak | All system prompts and user-facing copy run through `avoid-ai-writing` audit before commit |
| Multi-agent report takes >10 seconds | Orb's thinking mood + specialist orbs activating provides perceived liveness |
| Vercel deploy fails at hour 6:00 | 30-minute buffer in budget. Backup: Cloudflare Pages or local screen recording |
| Demo video runs over 3 minutes | Pre-cut on the 5-question interview (longest beat); script every voiceover word |
| User opens a parallel Claude Code session and creates merge conflicts | Parallel sessions only used for demo prep (independent track), not code |

---

## Success Criteria

1. Live URL deployed to Vercel by hour 6:30
2. User can complete the full flow: cold open → 5 questions → report → email capture
3. Orch demonstrates one reframe moment during the interview
4. Report shows 3-5 moves with category tags, named tools, and cost estimates
5. 3-minute demo video uploaded to YouTube, Loom, or Google Drive
6. Public GitHub repo with MIT license
7. **Stretch:** Path B (Managed Agents) live for "Best Use of Managed Agents" prize lane

---

## Open Items (resolved during build, not blocking)

- Specific tool picks for the 15-20-entry catalog (Capt edits Claude's first-pass draft during polish hour)
- Exact Figma/Keynote frames for the closing vision shot (designer-subagent drafts at hour 4:30)
- Final voiceover script (drafted during recording prep, polished during recording)
