---
description: Load Day 2 (Thursday) build plan — conversation engine
---

Today is Day 2 of the hackathon. Build plan from the brief:

1. **Add 4 remaining specialists** following `src/ai/specialists/ops.ts` as template:
   - `finance.ts` — revenue, margins, capacity, pricing, cash flow
   - `marketing.ts` — digital presence, customer acquisition, brand, funnel
   - `cx.ts` — customer experience, service quality, retention, reviews
   - `tech.ts` — current stack, integration opportunities, tool recommendations
2. **Add Research agent** with web search tool. Needs `tools: [{type: "web_search_20250305", ...}, ...]` or MCP server for search. Check SDK docs before implementing — web_search tool may not be on Managed Agents yet; fallback plan is a server-side fetch tool exposed as a custom tool.
3. **Wire Orch to delegate.** Add custom tools to Orch's agent config: `analyze_ops`, `analyze_finance`, `analyze_marketing`, `analyze_cx`, `analyze_tech`, `research_business`. Each tool spawns a specialist session in parallel via `sessions.create({agent: specialist_id, ...})` and returns the structured JSON result. See Managed Agents custom tool pattern in the expert subagent's reference.
4. **Structured output extraction** — Orch emits cards. Define a `Card` type. Use Orch's tool calls to emit cards as side effects the UI can pick up.
5. **Session state management** — persist sessionId per visitor. Day 1 keeps it in React state; Day 2 should store in a cookie so refresh doesn't lose context (but no full user auth — this is free, anonymous).
6. **Synthetic test fixtures** — 3-5 fake SMB profiles in `scripts/test-profiles.ts`. Run a smoke test end-to-end. No real SMB data in fixtures.

**Pre-flight:** run `/resume` first. Do NOT start if Day 1 is not deployed to Vercel yet — that's the blocking prerequisite.

**Quality gates before commit:**
- `npm run build` passes
- `npm run lint` passes
- One synthetic SMB profile produces a 3-recommendation report end-to-end

Commit message prefix: `day 2:`. Small commits preferred over one big one.

Use the `managed-agents-expert` subagent for any SDK question.
