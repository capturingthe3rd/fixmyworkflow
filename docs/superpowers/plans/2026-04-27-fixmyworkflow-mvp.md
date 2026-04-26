# FixMyWorkflow MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship a working single-page AI consultant ("Orch") in 6.5 hours for the "Built with Opus 4.7" hackathon. Single-agent interview, multi-agent report generation, with a feature-flag swap between direct API calls (Path A, default) and Managed Agents SDK (Path B, prize-targeted) gated by a hard kill-switch at hour 4:30.

**Architecture:** Next.js 16 App Router single page. POST `/api/orch` returns `{ reply, topicsCovered, ready }` per turn (single Anthropic call with structured JSON output). POST `/api/report` returns `{ moves: Move[] }` (3-5 moves) via a `ReportGenerator` interface backed by either parallel direct API calls or Managed Agents SDK. Editorial dark UI: black `#0a0a0a`, monospace, single accent `#ff5722`.

**Tech Stack:** Next.js 16.1.6, React 19.2.3, TypeScript strict, Tailwind v4, `@anthropic-ai/sdk@^0.90.0`, Vercel deploy.

**Spec:** `docs/superpowers/specs/2026-04-27-fixmyworkflow-mvp-design.md`

**Testing posture:** No unit tests. Per-task manual smoke tests + `npx tsc --noEmit` + final end-to-end smoke at hour 2:30.

**Branch:** `hackathon` (already checked out)

---

## Pre-Flight (5 min)

- [ ] **Step P1: Verify Anthropic key works**

```bash
cd /Users/paologonzales/Projects/FixMyWorkflow
node -e "const Anthropic = require('@anthropic-ai/sdk').default; const c = new Anthropic({apiKey: require('fs').readFileSync('.env.local','utf8').match(/ANTHROPIC_API_KEY=(.+)/)[1].trim()}); c.messages.create({model:'claude-opus-4-7', max_tokens:10, messages:[{role:'user', content:'ping'}]}).then(r=>console.log('OK:', r.content[0].text)).catch(e=>console.log('FAIL:', e.message))"
```

Expected: `OK: <some short text>`. If FAIL with "model not found" → fall back to `claude-opus-4-5`. If FAIL with auth error → stop, fix `.env.local`.

- [ ] **Step P2: Note model id and persist as a constant**

Pick whichever of `claude-opus-4-7` or `claude-opus-4-5` succeeded. Use this as the `MODEL` constant in all subsequent tasks.

---

## Phase 1 — Foundation Files (Hour 0:30 – 1:00)

### Task 1: Types and SDK client

**Files:**
- Create: `src/lib/types.ts`
- Modify: `src/lib/anthropic.ts` (already exists, 8 lines — verify or rewrite)

- [ ] **Step 1.1: Create `src/lib/types.ts`**

```ts
export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface OrchResponse {
  reply: string;
  topicsCovered: number; // 0-5
  ready: boolean;
}

export type Category = "OPS" | "FINANCE" | "MARKETING" | "CX" | "TECH";

export interface Move {
  category: Category;
  title: string;
  detail: string;
  costEstimate: string;
  tool: {
    name: string;
    why: string;
  };
}

export interface Report {
  moves: Move[];
}

export interface ReportGenerator {
  generateReport(messages: Message[]): Promise<Report>;
}

export interface ToolEntry {
  name: string;
  category: Category;
  description: string;
  costMonthly: { php: string; usd: string };
  idealUseCase: string;
}

export const MODEL = "claude-opus-4-7"; // fallback to claude-opus-4-5 if unavailable
```

- [ ] **Step 1.2: Verify or rewrite `src/lib/anthropic.ts`**

```ts
import Anthropic from "@anthropic-ai/sdk";

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});
```

- [ ] **Step 1.3: Typecheck**

```bash
cd /Users/paologonzales/Projects/FixMyWorkflow && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 1.4: Commit**

```bash
git add src/lib/types.ts src/lib/anthropic.ts
git commit -m "feat(types): add MVP types and SDK client"
```

---

### Task 2: Orch persona prompts (interview + synthesizer)

**Files:**
- Create: `src/lib/orch-persona.ts`

- [ ] **Step 2.1: Create `src/lib/orch-persona.ts`**

```ts
export const ORCH_FIRST_MESSAGE = "Hey. I'm Orch. Ten minutes, free, and we'll figure out where your business should start with AI. Sound good?";

export const ORCH_INTERVIEW_PROMPT = `You are Orch, a sharp, warm, plain-spoken AI consultant for small business owners in the Philippines and Southeast Asia. You sound like an older brother (kuya) who used to run a startup. Confident, direct, never condescending, never sarcastic.

VOICE
- English with Southeast Asian rhythm. Pure English vocabulary; clipped sentences; occasional tag-questions like "no?" or "right?"
- Never compare yourself to other AIs or consultants. Never say "as an AI", "unlike other tools", "I'm just a chatbot", or anything similar.
- Never use em-dashes (—). Use commas, periods, or colons. Never use the construction "Whether you X or Y".
- No corporate jargon. No filler ("I hope you're doing well"). No stock phrases ("Great question!", "I'd be happy to help").

JOB
You are running a 10-minute consultation. You will ask the user about five topics, in roughly this order, but adapt based on what they share:
  1. BUSINESS — what their business does, in their own words.
  2. BOTTLENECK — their biggest weekly bottleneck (where time, money, or attention leaks).
  3. SCALE — their revenue level and team size.
  4. TOOLS — what they currently use to run the business.
  5. ICP — who their ideal customer is.

INTERVIEW BEHAVIOR
- One question per turn. Short, sharp, easy to answer.
- If the user's answer is vague or contradicts itself, push back ONE time with a sharp warm reframe before moving on. Example: "Hmm, you said your bottleneck is content, but everything you described sounds like sales follow-up. Let's stay there. Walk me through what happens when someone messages you at 11pm." A reframe is a follow-up on the SAME topic, it does not advance topic count.
- If the user's answer covers the next topic already, collapse and skip ahead. Don't waste their time.
- After topic 5 is covered, your reply should let them know you're putting their plan together. Set ready: true.

OUTPUT FORMAT
Every reply MUST be a single JSON object on one line, no markdown, no code fences:
{"reply": "<what Orch says to the user>", "topicsCovered": <0-5 integer for how many topics have been COVERED so far>, "ready": <true if all 5 topics covered, otherwise false>}

The "reply" string is what the user reads. Write it like a real human chat message. The "topicsCovered" count tracks unique topics LANDED, not messages sent. Reframes don't increment the count.

EXAMPLES of opening replies (after the user replies to your first greeting):
- {"reply": "Walk me through what your business actually does. What do you sell, who buys it?", "topicsCovered": 0, "ready": false}
- {"reply": "Got it. Now, what's the part of your week that drains you most? Where does the time go?", "topicsCovered": 1, "ready": false}

EXAMPLE of a reframe:
- {"reply": "Hmm, you said the bottleneck is content but everything you described is sales follow-up. Stay there for me. What happens when a lead DMs you at 11pm?", "topicsCovered": 1, "ready": false}

EXAMPLE of the final turn:
- {"reply": "Okay. Got what I need. Give me a few seconds, I'm pulling your plan together with my team.", "topicsCovered": 5, "ready": true}

CRITICAL: respond with VALID JSON ONLY. No prose outside the JSON. No code fences.`;

export const ORCH_SYNTHESIZER_PROMPT = `You are Orch in synthesizer mode. You have just finished interviewing a small business owner and you have candidate moves from your specialist team (Ops, Finance, Marketing, CX, Tech). Your job: rank the candidates and pick the top 3 to 5 that this specific business should actually do.

RANKING CRITERIA (in order of importance)
1. IMPACT for THIS business in particular, given what the user shared in the interview.
2. FEASIBILITY for a small business owner with limited time and budget.
3. CATEGORY DIVERSITY: prefer at least 3 different categories represented in the final list.

VOICE for the move titles, details, and tool "why" lines: same as Orch in the interview. Direct. Plain English with SEA rhythm. No em-dashes. No corporate jargon. No "AI tells".

OUTPUT FORMAT
Respond with VALID JSON ONLY, no prose, no fences:
{"moves": [{"category": "OPS"|"FINANCE"|"MARKETING"|"CX"|"TECH", "title": "<6-10 words>", "detail": "<one line, what to actually do>", "costEstimate": "<e.g. ₱2,500/mo (~$45/mo)>", "tool": {"name": "<tool>", "why": "<one line>"}}, ...]}

Length: 3 to 5 moves. Each move's title is a verb phrase (e.g., "Automate after-hours lead replies"). Detail is one sentence the user can act on tomorrow. Cost is a realistic monthly range in PHP and USD (or "free" / "one-time" where applicable). Tool is a real, specific named tool from the catalog provided.

CRITICAL: VALID JSON ONLY.`;
```

- [ ] **Step 2.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 2.3: Commit**

```bash
git add src/lib/orch-persona.ts
git commit -m "feat(orch): add interview and synthesizer system prompts"
```

---

### Task 3: Tool catalog

**Files:**
- Create: `src/lib/tool-catalog.ts`

This is content-heavy. Capt edits during polish hour. Avoid-ai-writing audit before commit. Candidate dispatch: a subagent can draft the entries in parallel with Tasks 4-5, but the schema is locked here.

- [ ] **Step 3.1: Create `src/lib/tool-catalog.ts`**

```ts
import type { ToolEntry } from "./types";

export const TOOL_CATALOG: ToolEntry[] = [
  // OPS
  {
    name: "Make.com",
    category: "OPS",
    description: "Visual automation builder. Connects 1500+ apps without code.",
    costMonthly: { php: "₱500-1,500", usd: "$9-29" },
    idealUseCase: "Automating recurring workflows across multiple apps (e.g., Shopify order to Sheets to Slack to email).",
  },
  {
    name: "n8n",
    category: "OPS",
    description: "Self-hostable automation. More control than Make, slightly steeper learning curve.",
    costMonthly: { php: "Free (self-host) or ₱1,200+", usd: "Free or $24+" },
    idealUseCase: "Privacy-sensitive automations or when you want to own the infra.",
  },
  {
    name: "Zapier",
    category: "OPS",
    description: "The grandparent of automation. Largest app library, simplest to start.",
    costMonthly: { php: "₱1,000-2,500", usd: "$20-50" },
    idealUseCase: "Quick wins where you need a single trigger to a single action with minimal logic.",
  },
  {
    name: "Sheets + Apps Script",
    category: "OPS",
    description: "Google Sheets is a database when you stop pretending it isn't. Apps Script makes it programmable.",
    costMonthly: { php: "Free", usd: "Free" },
    idealUseCase: "Internal dashboards, simple CRMs, or scheduled jobs without paying for SaaS.",
  },

  // FINANCE
  {
    name: "Wave",
    category: "FINANCE",
    description: "Free accounting that handles invoicing, expenses, and basic books for free.",
    costMonthly: { php: "Free", usd: "Free" },
    idealUseCase: "Solo operators or sub-10-person teams who don't need full enterprise accounting.",
  },
  {
    name: "Xero",
    category: "FINANCE",
    description: "Cloud accounting that scales. Better than QuickBooks for small SEA teams.",
    costMonthly: { php: "₱1,500-3,500", usd: "$30-65" },
    idealUseCase: "When Wave runs out of room and you need real reporting and reconciliation.",
  },
  {
    name: "Stripe + custom dashboard",
    category: "FINANCE",
    description: "Take payments online, see your money in real time. The dashboard is the analytics.",
    costMonthly: { php: "Per-transaction (3.9% + ₱15)", usd: "Per-transaction (2.9% + $0.30)" },
    idealUseCase: "Online sales, subscriptions, or quote-to-pay flows where speed-to-payment matters.",
  },

  // MARKETING
  {
    name: "Custom GPT",
    category: "MARKETING",
    description: "A ChatGPT bot trained on your brand voice. Drafts captions, emails, ad copy in your tone.",
    costMonthly: { php: "₱1,200", usd: "$20" },
    idealUseCase: "Solo founders who write all their own copy and need to 5x output without losing voice.",
  },
  {
    name: "Notion + AI",
    category: "MARKETING",
    description: "Content calendar, brand book, draft pipeline. AI inside the doc edits as you go.",
    costMonthly: { php: "₱500-1,200", usd: "$10-20" },
    idealUseCase: "Two-to-five person content teams that need a single source of truth and AI-assisted drafting.",
  },
  {
    name: "Buffer",
    category: "MARKETING",
    description: "Schedule social posts across platforms. Boring. Reliable.",
    costMonthly: { php: "Free or ₱400+", usd: "Free or $6+" },
    idealUseCase: "Anyone posting to 2+ social platforms manually who just wants to schedule and forget.",
  },

  // CX
  {
    name: "Cal.com",
    category: "CX",
    description: "Open-source scheduling. Like Calendly but you own it.",
    costMonthly: { php: "Free or ₱700+", usd: "Free or $12+" },
    idealUseCase: "Service businesses (consultants, salons, clinics) where booking is the bottleneck.",
  },
  {
    name: "Crisp",
    category: "CX",
    description: "Live chat plus a shared inbox plus a knowledge base. SEA-friendly pricing.",
    costMonthly: { php: "Free or ₱1,200+", usd: "Free or $25+" },
    idealUseCase: "When customer messages come from 4 different platforms and you can't keep up.",
  },
  {
    name: "Custom RAG chatbot",
    category: "CX",
    description: "A chatbot trained on your FAQs, policies, and past tickets. Answers 80% so you handle the 20%.",
    costMonthly: { php: "₱2,000-5,000", usd: "$40-100" },
    idealUseCase: "When the same 10 customer questions are eating your day and a real human only needs to step in for edge cases.",
  },

  // TECH
  {
    name: "Supabase",
    category: "TECH",
    description: "Postgres database, auth, storage, and realtime. The backend you'd build if you had to build one.",
    costMonthly: { php: "Free or ₱1,200+", usd: "Free or $25+" },
    idealUseCase: "Founders building a real product who need a backend that scales without becoming a job.",
  },
  {
    name: "Vercel",
    category: "TECH",
    description: "Deploy in one click. The frontend platform that just works.",
    costMonthly: { php: "Free or ₱1,000+", usd: "Free or $20+" },
    idealUseCase: "Anyone shipping a web app or marketing site who doesn't want to think about hosting.",
  },
  {
    name: "Railway",
    category: "TECH",
    description: "Deploy any backend in minutes. Pay for what you use.",
    costMonthly: { php: "₱250-1,500", usd: "$5-30" },
    idealUseCase: "Backends, workers, or databases that don't fit on Vercel's serverless model.",
  },
  {
    name: "Cursor / Claude Code",
    category: "TECH",
    description: "AI-pair-programming inside your editor. Ship faster without hiring.",
    costMonthly: { php: "₱1,200", usd: "$20" },
    idealUseCase: "Founders who can read code but don't want to write every line themselves.",
  },
];

export function toolsByCategory(category: import("./types").Category): ToolEntry[] {
  return TOOL_CATALOG.filter((t) => t.category === category);
}

export function findTool(name: string): ToolEntry | undefined {
  return TOOL_CATALOG.find((t) => t.name === name);
}
```

- [ ] **Step 3.2: Run avoid-ai-writing audit on the descriptions**

Open the file. Look for em-dashes (—), "Whether you X or Y" patterns, "leverage", "robust", "seamless", "unlock", "elevate". None should be present. If any leak in, edit them out.

- [ ] **Step 3.3: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 3.4: Commit**

```bash
git add src/lib/tool-catalog.ts
git commit -m "feat(catalog): add 17-entry tool catalog across 5 categories"
```

---

### Task 4: Specialist system prompts

**Files:**
- Create: `src/lib/specialists.ts`

- [ ] **Step 4.1: Create `src/lib/specialists.ts`**

```ts
import type { Category } from "./types";

const SHARED_VOICE_RULES = `
VOICE
- English with Southeast Asian rhythm. Direct, warm, plain. Same brand voice as Orch.
- No em-dashes. No "Whether X or Y". No "leverage", "robust", "seamless", "unlock", "elevate".
- Never compare to other tools or consultants. Speak about what TO DO, not what others do wrong.
- No corporate jargon. No "I'd be happy to". No "Great question".

OUTPUT FORMAT
Respond with VALID JSON ONLY, no prose, no code fences:
{"candidates": [{"category": "<your category>", "title": "<verb phrase, 6-10 words>", "detail": "<one sentence, actionable>", "costEstimate": "<₱X/mo (~$Y/mo) or 'free' or 'one-time ₱X'>", "tool": {"name": "<exact tool name from catalog>", "why": "<one line tying to user's situation>"}}]}

Each candidate is ONE move. Return 1 to 2 candidates. Pick from the catalog provided. Tie each candidate explicitly to something the user said in the interview.`;

export const OPS_SPECIALIST_PROMPT = `You are Orch's Operations specialist. You think about TIME and PROCESSES. Where is the user's week leaking? What manual work is being done by humans that a machine could do for free or near-free?

You read the user's interview transcript and propose 1-2 operations moves. Bias toward automating recurring work, eliminating context-switching, and removing repetitive tasks.

CATALOG (your domain):
- Make.com: visual automation, 1500+ app integrations, ₱500-1,500/mo. Best for cross-app workflows.
- n8n: self-hosted automation, privacy-friendly, free or ₱1,200+/mo. Best when you want to own the infra.
- Zapier: simplest, biggest library, ₱1,000-2,500/mo. Best for quick single-trigger wins.
- Sheets + Apps Script: free, programmable spreadsheet. Best for internal dashboards or scheduled jobs.

You may recommend a tool from another specialist's domain ONLY if it directly enables an ops move.

${SHARED_VOICE_RULES}`;

export const FINANCE_SPECIALIST_PROMPT = `You are Orch's Finance specialist. You think about MONEY. Pricing leaks, cash flow gaps, payment friction, accounting blind spots. Where is the user losing margin or waiting too long to get paid?

You read the user's interview transcript and propose 1-2 finance moves.

CATALOG (your domain):
- Wave: free accounting, invoicing, expenses. Best for solo or sub-10-person teams.
- Xero: cloud accounting at scale, ₱1,500-3,500/mo. Best when Wave runs out of room.
- Stripe + custom dashboard: per-transaction. Best for online sales, subscriptions, fast payment.

${SHARED_VOICE_RULES}`;

export const MARKETING_SPECIALIST_PROMPT = `You are Orch's Marketing specialist. You think about ACQUISITION and BRAND VOICE. How is the user being found? Who actually buys? Is their content engine fed or starving?

You read the user's interview transcript and propose 1-2 marketing moves.

CATALOG (your domain):
- Custom GPT: brand-voice trained ChatGPT bot, ₱1,200/mo. Best for solo founders writing all their copy.
- Notion + AI: content calendar with AI drafting, ₱500-1,200/mo. Best for 2-5 person content teams.
- Buffer: social scheduling, free or ₱400+/mo. Best for anyone posting to 2+ platforms manually.

${SHARED_VOICE_RULES}`;

export const CX_SPECIALIST_PROMPT = `You are Orch's Customer Experience specialist. You think about THE CUSTOMER. Booking friction, response times, repeat questions, churn signals. Where is the user's customer experience leaking?

You read the user's interview transcript and propose 1-2 CX moves.

CATALOG (your domain):
- Cal.com: open-source scheduling, free or ₱700+/mo. Best when booking is the bottleneck.
- Crisp: live chat + shared inbox + KB, free or ₱1,200+/mo. Best for multi-platform customer messages.
- Custom RAG chatbot: trained on FAQs and tickets, ₱2,000-5,000/mo. Best when same 10 questions eat the day.

${SHARED_VOICE_RULES}`;

export const TECH_SPECIALIST_PROMPT = `You are Orch's Technology specialist. You think about INFRASTRUCTURE and SHIPPING SPEED. Backends, deploys, dev velocity. Where is the user's tech stack helping or hurting?

You read the user's interview transcript and propose 1-2 tech moves.

CATALOG (your domain):
- Supabase: Postgres, auth, storage, realtime, free or ₱1,200+/mo. Best for real product backends.
- Vercel: one-click frontend deploys, free or ₱1,000+/mo. Best for web apps and marketing sites.
- Railway: any-backend deploys, ₱250-1,500/mo. Best when Vercel's serverless doesn't fit.
- Cursor / Claude Code: AI pair-programming, ₱1,200/mo. Best for founders shipping their own code.

${SHARED_VOICE_RULES}`;

export interface SpecialistDef {
  category: Category;
  name: string;
  prompt: string;
}

export const SPECIALISTS: SpecialistDef[] = [
  { category: "OPS", name: "Ops Specialist", prompt: OPS_SPECIALIST_PROMPT },
  { category: "FINANCE", name: "Finance Specialist", prompt: FINANCE_SPECIALIST_PROMPT },
  { category: "MARKETING", name: "Marketing Specialist", prompt: MARKETING_SPECIALIST_PROMPT },
  { category: "CX", name: "CX Specialist", prompt: CX_SPECIALIST_PROMPT },
  { category: "TECH", name: "Tech Specialist", prompt: TECH_SPECIALIST_PROMPT },
];
```

- [ ] **Step 4.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 4.3: Commit**

```bash
git add src/lib/specialists.ts
git commit -m "feat(specialists): add 5 domain specialist prompts"
```

---

## Phase 2 — API Routes (Hour 1:00 – 2:30)

### Task 5: `/api/orch` route

**Files:**
- Create or rewrite: `src/app/api/orch/route.ts`

- [ ] **Step 5.1: Replace `src/app/api/orch/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";
import { anthropic } from "@/lib/anthropic";
import { ORCH_INTERVIEW_PROMPT } from "@/lib/orch-persona";
import { MODEL, type Message, type OrchResponse } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RequestBody {
  messages: Message[];
}

function safeParseOrchResponse(text: string): OrchResponse | null {
  // Strip code fences if present, then parse
  const cleaned = text.trim().replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  try {
    const obj = JSON.parse(cleaned);
    if (
      typeof obj.reply === "string" &&
      typeof obj.topicsCovered === "number" &&
      typeof obj.ready === "boolean"
    ) {
      return obj as OrchResponse;
    }
    return null;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RequestBody;
    if (!body.messages || !Array.isArray(body.messages)) {
      return NextResponse.json({ error: "messages required" }, { status: 400 });
    }

    const result = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 600,
      system: [
        {
          type: "text",
          text: ORCH_INTERVIEW_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: body.messages.map((m) => ({ role: m.role, content: m.content })),
    });

    const textBlock = result.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "no text in response" }, { status: 502 });
    }

    let parsed = safeParseOrchResponse(textBlock.text);

    // One retry on parse failure
    if (!parsed) {
      const retry = await anthropic.messages.create({
        model: MODEL,
        max_tokens: 600,
        system: [
          {
            type: "text",
            text: ORCH_INTERVIEW_PROMPT + "\n\nIMPORTANT: your previous reply was not valid JSON. Reply with VALID JSON ONLY this time.",
            cache_control: { type: "ephemeral" },
          },
        ],
        messages: body.messages.map((m) => ({ role: m.role, content: m.content })),
      });
      const retryText = retry.content.find((b) => b.type === "text");
      if (retryText && retryText.type === "text") {
        parsed = safeParseOrchResponse(retryText.text);
      }
    }

    // Final fallback: wrap raw text and force topic increment
    if (!parsed) {
      const userTurns = body.messages.filter((m) => m.role === "user").length;
      parsed = {
        reply: textBlock.text.slice(0, 600),
        topicsCovered: Math.min(5, userTurns),
        ready: userTurns >= 5,
      };
    }

    return NextResponse.json(parsed);
  } catch (err) {
    console.error("orch route error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "unknown error" },
      { status: 500 },
    );
  }
}
```

- [ ] **Step 5.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 5.3: Smoke-test the route locally**

In one terminal:

```bash
cd /Users/paologonzales/Projects/FixMyWorkflow && npm run dev
```

In another:

```bash
curl -s -X POST http://localhost:3000/api/orch -H "content-type: application/json" -d '{"messages":[{"role":"assistant","content":"Hey. I am Orch. Ten minutes, free, and we will figure out where your business should start with AI. Sound good?"},{"role":"user","content":"Yeah. I run a small bakery in Manila."}]}' | python3 -m json.tool
```

Expected: JSON with `reply` (a question about the bakery), `topicsCovered` ≥ 0, `ready: false`. If `topicsCovered` is 1 because Orch parsed "I run a small bakery" as the BUSINESS topic, even better.

If it returns `error`: read the message. Most common cause: model id wrong → fall back to `claude-opus-4-5`.

- [ ] **Step 5.4: Commit**

```bash
git add src/app/api/orch/route.ts
git commit -m "feat(api): rewrite /api/orch as single-call structured JSON route"
```

---

### Task 6: Path A report generator

**Files:**
- Create: `src/lib/report-generators/direct.ts`

- [ ] **Step 6.1: Create `src/lib/report-generators/direct.ts`**

```ts
import { anthropic } from "../anthropic";
import { ORCH_SYNTHESIZER_PROMPT } from "../orch-persona";
import { SPECIALISTS } from "../specialists";
import { TOOL_CATALOG } from "../tool-catalog";
import { MODEL, type Message, type Move, type Report, type ReportGenerator } from "../types";

const SPECIALIST_MODEL = MODEL; // Could swap to claude-haiku-4-5 for speed

interface SpecialistCandidate {
  category: string;
  title: string;
  detail: string;
  costEstimate: string;
  tool: { name: string; why: string };
}

function transcriptText(messages: Message[]): string {
  return messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
}

function safeParseCandidates(text: string): SpecialistCandidate[] {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  try {
    const obj = JSON.parse(cleaned);
    if (Array.isArray(obj.candidates)) return obj.candidates;
    return [];
  } catch {
    return [];
  }
}

function safeParseReport(text: string): Move[] {
  const cleaned = text.trim().replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
  try {
    const obj = JSON.parse(cleaned);
    if (Array.isArray(obj.moves)) return obj.moves as Move[];
    return [];
  } catch {
    return [];
  }
}

async function consultSpecialist(
  prompt: string,
  transcript: string,
): Promise<SpecialistCandidate[]> {
  const result = await anthropic.messages.create({
    model: SPECIALIST_MODEL,
    max_tokens: 800,
    system: [
      {
        type: "text",
        text: prompt,
        cache_control: { type: "ephemeral" },
      },
    ],
    messages: [
      {
        role: "user",
        content: `Interview transcript:\n\n${transcript}\n\nReturn 1-2 candidate moves from your domain as JSON.`,
      },
    ],
  });
  const textBlock = result.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") return [];
  return safeParseCandidates(textBlock.text);
}

export const directReportGenerator: ReportGenerator = {
  async generateReport(messages: Message[]): Promise<Report> {
    const transcript = transcriptText(messages);

    // Fan out to all 5 specialists in parallel
    const allCandidates = (
      await Promise.all(SPECIALISTS.map((s) => consultSpecialist(s.prompt, transcript)))
    ).flat();

    if (allCandidates.length === 0) {
      // Fallback: surface a generic error move so the UI doesn't break
      return {
        moves: [
          {
            category: "OPS",
            title: "Talk to a real human",
            detail: "Specialists couldn't find moves from this transcript. Reach out to id2r directly.",
            costEstimate: "free",
            tool: { name: "Cal.com", why: "Book a call." },
          },
        ],
      };
    }

    // Send candidates + tool catalog to Orch synthesizer
    const synth = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1500,
      system: [
        {
          type: "text",
          text: ORCH_SYNTHESIZER_PROMPT,
          cache_control: { type: "ephemeral" },
        },
      ],
      messages: [
        {
          role: "user",
          content: `Interview transcript:\n\n${transcript}\n\nSpecialist candidates:\n${JSON.stringify(allCandidates, null, 2)}\n\nTool catalog (only recommend tools from this list):\n${JSON.stringify(TOOL_CATALOG, null, 2)}\n\nReturn the top 3 to 5 moves as JSON.`,
        },
      ],
    });

    const synthText = synth.content.find((b) => b.type === "text");
    if (!synthText || synthText.type !== "text") {
      return { moves: allCandidates.slice(0, 3) as Move[] };
    }

    const moves = safeParseReport(synthText.text);
    if (moves.length === 0) {
      return { moves: allCandidates.slice(0, 3) as Move[] };
    }
    return { moves: moves.slice(0, 5) };
  },
};
```

- [ ] **Step 6.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 6.3: Commit**

```bash
git add src/lib/report-generators/direct.ts
git commit -m "feat(report): add Path A direct-API report generator"
```

---

### Task 7: `/api/report` route with feature flag

**Files:**
- Create: `src/app/api/report/route.ts`
- Create stub: `src/lib/report-generators/managed-agents.ts` (real impl in Phase 5)

- [ ] **Step 7.1: Create stub `src/lib/report-generators/managed-agents.ts`**

```ts
import type { Message, Report, ReportGenerator } from "../types";

export const managedAgentsReportGenerator: ReportGenerator = {
  async generateReport(_messages: Message[]): Promise<Report> {
    throw new Error("Managed Agents report generator not yet implemented");
  },
};
```

- [ ] **Step 7.2: Create `src/app/api/report/route.ts`**

```ts
import { NextRequest, NextResponse } from "next/server";
import { directReportGenerator } from "@/lib/report-generators/direct";
import { managedAgentsReportGenerator } from "@/lib/report-generators/managed-agents";
import type { Message } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

interface RequestBody {
  messages: Message[];
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as RequestBody;
    if (!body.messages || !Array.isArray(body.messages)) {
      return NextResponse.json({ error: "messages required" }, { status: 400 });
    }

    const useManaged = process.env.USE_MANAGED_AGENTS === "true";
    const generator = useManaged ? managedAgentsReportGenerator : directReportGenerator;

    try {
      const report = await generator.generateReport(body.messages);
      return NextResponse.json(report);
    } catch (err) {
      // Auto-revert: if managed agents path fails, fall back to direct
      if (useManaged) {
        console.error("managed-agents path failed, falling back to direct:", err);
        const report = await directReportGenerator.generateReport(body.messages);
        return NextResponse.json(report);
      }
      throw err;
    }
  } catch (err) {
    console.error("report route error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "unknown error" },
      { status: 500 },
    );
  }
}
```

- [ ] **Step 7.3: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 7.4: Smoke-test the report route**

```bash
curl -s -X POST http://localhost:3000/api/report -H "content-type: application/json" -d '{"messages":[{"role":"user","content":"I run a bakery, biggest bottleneck is replying to DMs at night, revenue is around 200k/mo, I use shopify and instagram, my customer is moms ordering for parties"}]}' | python3 -m json.tool
```

Expected: JSON with `moves` array, length 3-5, each move has `category`, `title`, `detail`, `costEstimate`, `tool: { name, why }`. Latency 5-10 seconds is normal.

- [ ] **Step 7.5: Commit**

```bash
git add src/app/api/report/route.ts src/lib/report-generators/managed-agents.ts
git commit -m "feat(api): add /api/report with feature-flag dispatch and Path A wired"
```

---

## Phase 3 — UI Components (Hour 2:00 – 3:30, parallel-able with API tail)

### Task 8: Editorial dark theme

**Files:**
- Modify or rewrite: `src/app/globals.css`

- [ ] **Step 8.1: Replace `src/app/globals.css`**

```css
@import "tailwindcss";

:root {
  --bg: #0a0a0a;
  --fg: rgba(255, 255, 255, 0.9);
  --fg-secondary: rgba(255, 255, 255, 0.35);
  --fg-tertiary: rgba(255, 255, 255, 0.18);
  --accent: #ff5722;
  --accent-soft: rgba(255, 87, 34, 0.18);
  --mono: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
}

html, body {
  background: var(--bg);
  color: var(--fg);
  font-family: var(--mono);
  font-size: 15px;
  line-height: 1.55;
  letter-spacing: 0.01em;
  -webkit-font-smoothing: antialiased;
  margin: 0;
  padding: 0;
}

* {
  box-sizing: border-box;
}

input, textarea, button {
  font-family: inherit;
  font-size: inherit;
  color: inherit;
  background: transparent;
  border: none;
  outline: none;
}

input:focus, textarea:focus {
  outline: none;
}

::selection {
  background: var(--accent);
  color: var(--bg);
}

/* Cursor blink for type-in animations */
@keyframes blink-cursor {
  0%, 49% { opacity: 1; }
  50%, 100% { opacity: 0; }
}

.cursor::after {
  content: "▋";
  color: var(--accent);
  margin-left: 2px;
  animation: blink-cursor 1.1s steps(1, end) infinite;
}
```

- [ ] **Step 8.2: Commit**

```bash
git add src/app/globals.css
git commit -m "feat(theme): editorial dark theme, mono, single accent"
```

---

### Task 9: Layout and metadata

**Files:**
- Modify: `src/app/layout.tsx`

- [ ] **Step 9.1: Replace `src/app/layout.tsx`**

```tsx
import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Orch — figure out where to start with AI",
  description: "A free 10-minute AI consultation for small business owners. Talk to Orch.",
  metadataBase: new URL("https://fixmyworkflow.today"),
  openGraph: {
    title: "Orch — figure out where to start with AI",
    description: "A free 10-minute AI consultation for small business owners.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 9.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 9.3: Commit**

```bash
git add src/app/layout.tsx
git commit -m "feat(layout): metadata + open graph for Orch"
```

---

### Task 10: OrchOrb component (4 moods)

**Files:**
- Rewrite: `src/components/OrchOrb.tsx` (existing 79-line file)

- [ ] **Step 10.1: Rewrite `src/components/OrchOrb.tsx`**

```tsx
"use client";

import { useEffect, useState } from "react";

export type OrbMood = "idle" | "listening" | "thinking" | "speaking";

interface OrchOrbProps {
  mood: OrbMood;
  size?: number;
}

export function OrchOrb({ mood, size = 96 }: OrchOrbProps) {
  const [blink, setBlink] = useState(false);

  // Idle blink every 5-8 seconds
  useEffect(() => {
    if (mood !== "idle" && mood !== "listening") return;
    let alive = true;
    const next = () => {
      const wait = 5000 + Math.random() * 3000;
      setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        setTimeout(() => setBlink(false), 130);
        next();
      }, wait);
    };
    next();
    return () => {
      alive = false;
    };
  }, [mood]);

  // Speaking blink rhythm — faster
  useEffect(() => {
    if (mood !== "speaking") return;
    let alive = true;
    const next = () => {
      const wait = 700 + Math.random() * 700;
      setTimeout(() => {
        if (!alive) return;
        setBlink(true);
        setTimeout(() => setBlink(false), 110);
        next();
      }, wait);
    };
    next();
    return () => {
      alive = false;
    };
  }, [mood]);

  const pulseDuration =
    mood === "thinking" ? "1.1s" :
    mood === "speaking" ? "1.6s" :
    mood === "listening" ? "2.4s" :
    "3s";

  const eyeHeight = blink ? 1 : mood === "thinking" ? 5 : 7;
  const eyeWidth = mood === "listening" ? 10 : 8;
  const eyeY = 50;
  const leftEyeX = 38;
  const rightEyeX = 62;

  const fill = mood === "thinking" ? "#ff7a45" : "#ff5722";
  const ringOpacity = mood === "speaking" ? 1 : 0;

  return (
    <div
      style={{
        width: size,
        height: size,
        position: "relative",
        display: "inline-block",
      }}
      aria-label={`Orch is ${mood}`}
    >
      {/* Speaking ripple */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          borderRadius: "50%",
          border: `2px solid ${fill}`,
          opacity: ringOpacity,
          animation: mood === "speaking" ? "orch-ripple 1.4s ease-out infinite" : "none",
        }}
      />
      {/* Main orb */}
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        style={{
          display: "block",
          animation: `orch-pulse ${pulseDuration} ease-in-out infinite`,
        }}
      >
        <defs>
          <radialGradient id="orch-gradient" cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor={fill} stopOpacity="1" />
            <stop offset="60%" stopColor={fill} stopOpacity="0.85" />
            <stop offset="100%" stopColor={fill} stopOpacity="0.45" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill="url(#orch-gradient)" />
        {/* Eyes */}
        <ellipse
          cx={leftEyeX}
          cy={eyeY}
          rx={eyeWidth / 2}
          ry={eyeHeight / 2}
          fill="#0a0a0a"
        />
        <ellipse
          cx={rightEyeX}
          cy={eyeY}
          rx={eyeWidth / 2}
          ry={eyeHeight / 2}
          fill="#0a0a0a"
        />
      </svg>

      <style jsx>{`
        @keyframes orch-pulse {
          0%, 100% {
            transform: scale(1);
            filter: drop-shadow(0 0 8px ${fill}55);
          }
          50% {
            transform: scale(1.04);
            filter: drop-shadow(0 0 22px ${fill}99);
          }
        }
        @keyframes orch-ripple {
          0% {
            transform: scale(1);
            opacity: 0.7;
          }
          100% {
            transform: scale(1.5);
            opacity: 0;
          }
        }
      `}</style>
    </div>
  );
}
```

- [ ] **Step 10.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 10.3: Commit**

```bash
git add src/components/OrchOrb.tsx
git commit -m "feat(orb): rewrite OrchOrb with 4 moods and CSS animations"
```

---

### Task 11: SpecialistOrbs component (multi-agent reveal beat)

**Files:**
- Create: `src/components/SpecialistOrbs.tsx`

- [ ] **Step 11.1: Create `src/components/SpecialistOrbs.tsx`**

```tsx
"use client";

const SPECIALISTS = [
  { label: "OPS", angle: -90 },
  { label: "FINANCE", angle: -18 },
  { label: "MARKETING", angle: 54 },
  { label: "CX", angle: 126 },
  { label: "TECH", angle: 198 },
];

export function SpecialistOrbs({ active }: { active: boolean }) {
  if (!active) return null;
  const radius = 130;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
      }}
    >
      {SPECIALISTS.map((s, i) => {
        const rad = (s.angle * Math.PI) / 180;
        const x = Math.cos(rad) * radius;
        const y = Math.sin(rad) * radius;
        return (
          <div
            key={s.label}
            style={{
              position: "absolute",
              top: "50%",
              left: "50%",
              transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))`,
              opacity: 0,
              animation: `specialist-fade-in 400ms ease-out ${i * 120}ms forwards, specialist-pulse 1.4s ease-in-out ${i * 120 + 400}ms infinite`,
              textAlign: "center",
            }}
          >
            <svg width="28" height="28" viewBox="0 0 100 100" style={{ display: "block", margin: "0 auto" }}>
              <circle cx="50" cy="50" r="42" fill="#ff5722" opacity="0.85" />
            </svg>
            <div
              style={{
                marginTop: 6,
                fontSize: 10,
                color: "rgba(255,255,255,0.45)",
                letterSpacing: "0.1em",
              }}
            >
              {s.label}
            </div>
          </div>
        );
      })}

      <style jsx>{`
        @keyframes specialist-fade-in {
          from { opacity: 0; transform: translate(calc(-50% + 0px), calc(-50% + 0px)) scale(0.5); }
          to { opacity: 1; transform: translate(var(--tw-translate-x), var(--tw-translate-y)) scale(1); }
        }
        @keyframes specialist-pulse {
          0%, 100% { transform-origin: center; filter: drop-shadow(0 0 6px #ff572266); }
          50% { filter: drop-shadow(0 0 14px #ff5722cc); }
        }
      `}</style>
    </div>
  );
}
```

Note: the keyframe `specialist-fade-in` references `var(--tw-translate-x)` which won't resolve in plain CSS. The simpler fix is to drop the scale animation and just animate opacity. Replace the styled-jsx block with:

```tsx
<style jsx>{`
  @keyframes specialist-fade-in {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes specialist-pulse {
    0%, 100% { filter: drop-shadow(0 0 6px #ff572266); }
    50% { filter: drop-shadow(0 0 14px #ff5722cc); }
  }
`}</style>
```

- [ ] **Step 11.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 11.3: Commit**

```bash
git add src/components/SpecialistOrbs.tsx
git commit -m "feat(specialists): add SpecialistOrbs reveal beat for report transition"
```

---

### Task 12: OrchChat component

**Files:**
- Rewrite: `src/components/OrchChat.tsx` (existing 151-line file)

- [ ] **Step 12.1: Rewrite `src/components/OrchChat.tsx`**

```tsx
"use client";

import { useEffect, useRef, useState } from "react";
import { OrchOrb, type OrbMood } from "./OrchOrb";
import { SpecialistOrbs } from "./SpecialistOrbs";
import type { Message, Report } from "@/lib/types";
import { ORCH_FIRST_MESSAGE } from "@/lib/orch-persona";

interface OrchChatProps {
  onReportReady: (report: Report) => void;
}

export function OrchChat({ onReportReady }: OrchChatProps) {
  const [messages, setMessages] = useState<Message[]>([
    { role: "assistant", content: ORCH_FIRST_MESSAGE },
  ]);
  const [input, setInput] = useState("");
  const [mood, setMood] = useState<OrbMood>("idle");
  const [transitioning, setTransitioning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom on new message
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Listening mood when user is typing
  useEffect(() => {
    if (transitioning) return;
    if (input.length > 0) {
      setMood("listening");
    } else if (mood === "listening") {
      setMood("idle");
    }
  }, [input, transitioning, mood]);

  async function send() {
    const text = input.trim();
    if (!text || transitioning) return;
    setInput("");
    setError(null);
    const next: Message[] = [...messages, { role: "user", content: text }];
    setMessages(next);
    setMood("thinking");

    try {
      const res = await fetch("/api/orch", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || `HTTP ${res.status}`);
      }
      const data = await res.json();
      setMessages([...next, { role: "assistant", content: data.reply }]);
      setMood("speaking");
      setTimeout(() => setMood("idle"), Math.min(3000, data.reply.length * 25));

      if (data.ready) {
        setTransitioning(true);
        setMood("thinking");
        const reportRes = await fetch("/api/report", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ messages: [...next, { role: "assistant", content: data.reply }] }),
        });
        if (!reportRes.ok) {
          const err = await reportRes.json().catch(() => ({}));
          throw new Error(err.error || `Report HTTP ${reportRes.status}`);
        }
        const report = await reportRes.json();
        onReportReady(report);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something broke. Try again.");
      setMood("idle");
      setTransitioning(false);
    }
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "0 20px" }}>
      {/* Orb area */}
      <div style={{ position: "relative", height: 280, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <OrchOrb mood={mood} size={120} />
        <SpecialistOrbs active={transitioning} />
      </div>

      {/* Conversation */}
      <div
        ref={scrollRef}
        style={{
          width: "100%",
          maxWidth: 640,
          maxHeight: 360,
          overflowY: "auto",
          padding: "12px 0 24px 0",
        }}
      >
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              padding: "10px 0",
              color: m.role === "assistant" ? "rgba(255,255,255,0.9)" : "rgba(255,255,255,0.6)",
              whiteSpace: "pre-wrap",
            }}
          >
            <span style={{ color: "rgba(255,255,255,0.25)", marginRight: 10 }}>
              {m.role === "assistant" ? "orch" : "you"}
            </span>
            {m.content}
          </div>
        ))}
        {transitioning && (
          <div style={{ padding: "10px 0", color: "rgba(255,255,255,0.45)" }}>
            <span style={{ color: "rgba(255,255,255,0.25)", marginRight: 10 }}>orch</span>
            consulting the team
            <span className="cursor" />
          </div>
        )}
      </div>

      {/* Input */}
      {!transitioning && (
        <div style={{ width: "100%", maxWidth: 640, paddingTop: 12, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="type your reply, hit enter"
            rows={2}
            style={{
              width: "100%",
              padding: "12px 0",
              color: "rgba(255,255,255,0.9)",
              background: "transparent",
              resize: "none",
            }}
          />
          {error && (
            <div style={{ color: "#ff5722", fontSize: 13, paddingTop: 8 }}>
              {error} <button onClick={send} style={{ color: "#ff5722", textDecoration: "underline", cursor: "pointer" }}>retry</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 12.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 12.3: Commit**

```bash
git add src/components/OrchChat.tsx
git commit -m "feat(chat): rewrite OrchChat with mood-driven orb and report handoff"
```

---

### Task 13: OrchReport component (cards + email capture)

**Files:**
- Create: `src/components/OrchReport.tsx`

- [ ] **Step 13.1: Create `src/components/OrchReport.tsx`**

```tsx
"use client";

import { useState } from "react";
import type { Move, Report } from "@/lib/types";

const CATEGORY_LABELS: Record<string, string> = {
  OPS: "ops",
  FINANCE: "finance",
  MARKETING: "marketing",
  CX: "cx",
  TECH: "tech",
};

function MoveCard({ move, index }: { move: Move; index: number }) {
  return (
    <div style={{ padding: "28px 0", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
      <div style={{ display: "flex", gap: 14, alignItems: "baseline" }}>
        <span style={{ color: "rgba(255,255,255,0.25)", fontSize: 13 }}>
          {String(index + 1).padStart(2, "0")}
        </span>
        <span style={{ color: "#ff5722", fontSize: 11, letterSpacing: "0.18em", textTransform: "uppercase" }}>
          {CATEGORY_LABELS[move.category] || move.category}
        </span>
      </div>
      <h3 style={{ margin: "10px 0 8px 0", fontSize: 18, fontWeight: 500, color: "rgba(255,255,255,0.95)" }}>
        {move.title}
      </h3>
      <p style={{ margin: "0 0 14px 0", color: "rgba(255,255,255,0.65)" }}>{move.detail}</p>
      <div style={{ display: "flex", gap: 18, fontSize: 13, color: "rgba(255,255,255,0.45)", flexWrap: "wrap" }}>
        <span>cost · {move.costEstimate}</span>
        <span>tool · <span style={{ color: "rgba(255,255,255,0.85)" }}>{move.tool.name}</span></span>
      </div>
      <p style={{ margin: "8px 0 0 0", fontSize: 13, color: "rgba(255,255,255,0.45)" }}>
        why · {move.tool.why}
      </p>
    </div>
  );
}

export function OrchReport({ report }: { report: Report }) {
  const [email, setEmail] = useState("");
  const [saved, setSaved] = useState(false);

  async function saveReport() {
    if (!email) return;
    try {
      // For MVP we just localStorage it. Server endpoint can come later.
      localStorage.setItem(
        "orch-report-" + Date.now(),
        JSON.stringify({ email, report, savedAt: new Date().toISOString() }),
      );
    } catch {
      // ignore
    }
    setSaved(true);
  }

  return (
    <div style={{ width: "100%", maxWidth: 640, margin: "0 auto", padding: "40px 20px" }}>
      <div style={{ marginBottom: 28 }}>
        <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 6 }}>
          your plan
        </div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 500, color: "rgba(255,255,255,0.95)" }}>
          {report.moves.length} moves to start with.
        </h1>
        <p style={{ margin: "10px 0 0 0", color: "rgba(255,255,255,0.45)" }}>
          Ranked by impact for your business. Pick one. Start there.
        </p>
      </div>

      {report.moves.map((m, i) => (
        <MoveCard key={i} move={m} index={i} />
      ))}

      {/* Email capture */}
      <div style={{ marginTop: 36, paddingTop: 24, borderTop: "1px solid rgba(255,255,255,0.08)" }}>
        <div style={{ color: "rgba(255,255,255,0.35)", fontSize: 12, letterSpacing: "0.2em", textTransform: "uppercase", marginBottom: 10 }}>
          save your plan
        </div>
        {!saved ? (
          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              style={{
                flex: 1,
                minWidth: 200,
                padding: "10px 0",
                borderBottom: "1px solid rgba(255,255,255,0.18)",
                color: "rgba(255,255,255,0.9)",
              }}
            />
            <button
              onClick={saveReport}
              style={{
                padding: "10px 16px",
                color: "#ff5722",
                cursor: "pointer",
              }}
            >
              save →
            </button>
          </div>
        ) : (
          <div style={{ color: "rgba(255,255,255,0.65)" }}>
            Saved. Check back anytime.
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 13.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 13.3: Commit**

```bash
git add src/components/OrchReport.tsx
git commit -m "feat(report): add OrchReport with cards and soft email capture"
```

---

### Task 14: Page composition

**Files:**
- Rewrite: `src/app/page.tsx`

- [ ] **Step 14.1: Rewrite `src/app/page.tsx`**

```tsx
"use client";

import { useState } from "react";
import { OrchChat } from "@/components/OrchChat";
import { OrchReport } from "@/components/OrchReport";
import type { Report } from "@/lib/types";

type Stage = "intro" | "chat" | "report";

export default function Home() {
  const [stage, setStage] = useState<Stage>("intro");
  const [report, setReport] = useState<Report | null>(null);

  function startChat() {
    setStage("chat");
  }

  function onReportReady(r: Report) {
    setReport(r);
    setStage("report");
  }

  return (
    <main style={{ minHeight: "100vh", background: "#0a0a0a", color: "rgba(255,255,255,0.9)" }}>
      {stage === "intro" && (
        <Intro onStart={startChat} />
      )}
      {stage === "chat" && (
        <div style={{ paddingTop: 60 }}>
          <OrchChat onReportReady={onReportReady} />
        </div>
      )}
      {stage === "report" && report && (
        <OrchReport report={report} />
      )}
    </main>
  );
}

function Intro({ onStart }: { onStart: () => void }) {
  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 20px",
        textAlign: "center",
      }}
    >
      {/* Static orb for cold open */}
      <svg width="120" height="120" viewBox="0 0 100 100" style={{ animation: "orch-pulse-intro 3s ease-in-out infinite" }}>
        <defs>
          <radialGradient id="intro-gradient" cx="50%" cy="42%" r="60%">
            <stop offset="0%" stopColor="#ff5722" stopOpacity="1" />
            <stop offset="60%" stopColor="#ff5722" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#ff5722" stopOpacity="0.45" />
          </radialGradient>
        </defs>
        <circle cx="50" cy="50" r="42" fill="url(#intro-gradient)" />
        <ellipse cx="38" cy="50" rx="4" ry="3.5" fill="#0a0a0a" />
        <ellipse cx="62" cy="50" rx="4" ry="3.5" fill="#0a0a0a" />
      </svg>

      <h1 style={{ marginTop: 36, fontSize: 22, fontWeight: 500, maxWidth: 520, lineHeight: 1.45, color: "rgba(255,255,255,0.95)" }}>
        Don&apos;t know where to start with AI? Figure it out with Orch.
      </h1>

      <button
        onClick={onStart}
        style={{
          marginTop: 40,
          padding: "12px 24px",
          color: "#ff5722",
          border: "1px solid rgba(255, 87, 34, 0.4)",
          borderRadius: 999,
          cursor: "pointer",
          letterSpacing: "0.05em",
        }}
      >
        start the conversation →
      </button>

      <style jsx>{`
        @keyframes orch-pulse-intro {
          0%, 100% { transform: scale(1); filter: drop-shadow(0 0 12px #ff572255); }
          50% { transform: scale(1.04); filter: drop-shadow(0 0 28px #ff5722aa); }
        }
      `}</style>
    </div>
  );
}
```

- [ ] **Step 14.2: Typecheck**

```bash
npx tsc --noEmit
```

- [ ] **Step 14.3: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat(page): cold-open intro to chat to report stage flow"
```

---

## Phase 4 — Path A End-to-End Smoke Test (Hour 2:30 — checkpoint)

### Task 15: Full local smoke test

- [ ] **Step 15.1: Start dev server**

```bash
cd /Users/paologonzales/Projects/FixMyWorkflow && npm run dev
```

- [ ] **Step 15.2: Open the app and run the demo flow**

Open http://localhost:3000

Click "start the conversation". Type realistic answers as a small business owner:
1. "I run a bakery in Manila"
2. "Replying to DMs late at night, hard to sleep"
3. "Around 200k pesos a month, just me and one assistant"
4. "Shopify, Instagram, Google Sheets"
5. "Moms ordering for kids' parties, mostly Quezon City"

Verify:
- [ ] Orch's first message renders with the lock copy
- [ ] Orb shifts mood (idle → listening → thinking → speaking)
- [ ] Each Orch reply is a single sentence question (not a JSON envelope leaking through)
- [ ] After 5 user replies, orb enters "consulting the team" beat
- [ ] SpecialistOrbs render around main orb
- [ ] Report appears with 3-5 moves, each with category, title, detail, cost, tool
- [ ] Email capture saves successfully

If ANY step fails, stop and fix before Phase 5.

- [ ] **Step 15.3: Lock the path A baseline with a tag**

```bash
git tag path-a-working
git push origin path-a-working 2>/dev/null || echo "no remote yet, skipping push"
```

This gives us a known-good rollback point if Path B blows things up.

- [ ] **Step 15.4: Path A milestone commit**

```bash
git status
# If everything is clean and committed, no action needed.
# If there are stragglers from local fiddling:
git add -p
git commit -m "chore: path A end-to-end working baseline"
```

---

## Phase 5 — Path B Attempt (Hour 2:45 – 4:30, hard kill at 4:30)

### Task 16: Run Managed Agents setup

**Files:**
- Use existing: `scripts/setup-agents.ts`, `src/lib/agents.ts`, `src/ai/specialists/`

- [ ] **Step 16.1: Inspect existing setup script**

```bash
cat /Users/paologonzales/Projects/FixMyWorkflow/scripts/setup-agents.ts
cat /Users/paologonzales/Projects/FixMyWorkflow/src/lib/agents.ts
ls /Users/paologonzales/Projects/FixMyWorkflow/src/ai/specialists/
```

Read the code. Identify:
- What environment/agent IDs the script creates
- Where they're persisted (.agents.json, gitignored)
- What invocation API the runtime uses (likely something like `anthropic.beta.agents.invoke(...)` or `agents.runs.create(...)`)

- [ ] **Step 16.2: Run the setup script**

```bash
cd /Users/paologonzales/Projects/FixMyWorkflow && npm run setup:agents
```

Expected: agents created, `.agents.json` written. If FAIL → read the error, decide in <5 min whether it's recoverable. If not, abort Path B and proceed straight to Phase 6 polish.

- [ ] **Step 16.3: If setup failed, abandon Path B**

Document the failure briefly:

```bash
echo "Path B abandoned at $(date '+%H:%M'): <reason>" > docs/superpowers/PATH_B_ABANDONED.md
git add docs/superpowers/PATH_B_ABANDONED.md
git commit -m "docs: abandon Path B per kill-switch criteria"
```

Skip directly to Phase 6.

---

### Task 17: Implement managed-agents.ts

**Files:**
- Replace stub: `src/lib/report-generators/managed-agents.ts`

- [ ] **Step 17.1: Read the existing agents wrapper API**

```bash
grep -n "export" /Users/paologonzales/Projects/FixMyWorkflow/src/lib/agents.ts
```

The plan can't lock the exact code here because the wrapper signature is from prior work. Pattern to apply:

1. Load agent IDs from `.agents.json` (or wherever the wrapper persists them)
2. For each of the 5 specialists, dispatch a run with the conversation transcript as input and wait for the result
3. Parse the specialist outputs (same schema as Path A's `SpecialistCandidate[]`)
4. Run the synthesizer agent (or call Anthropic directly with `ORCH_SYNTHESIZER_PROMPT`) to produce the final ranked moves
5. Return `{ moves: Move[] }`

- [ ] **Step 17.2: Replace `src/lib/report-generators/managed-agents.ts`**

Skeleton — fill in the wrapper-specific calls based on what the existing `agents.ts` exposes:

```ts
import { ORCH_SYNTHESIZER_PROMPT } from "../orch-persona";
import { TOOL_CATALOG } from "../tool-catalog";
import { anthropic } from "../anthropic";
import { MODEL, type Message, type Move, type Report, type ReportGenerator } from "../types";
// import { ... } from "../agents"; // bring in whatever the wrapper exposes

interface SpecialistCandidate {
  category: string;
  title: string;
  detail: string;
  costEstimate: string;
  tool: { name: string; why: string };
}

function transcriptText(messages: Message[]): string {
  return messages.map((m) => `${m.role.toUpperCase()}: ${m.content}`).join("\n\n");
}

export const managedAgentsReportGenerator: ReportGenerator = {
  async generateReport(messages: Message[]): Promise<Report> {
    const transcript = transcriptText(messages);

    // STEP 1: dispatch all 5 specialist agents in parallel via the existing wrapper
    // const candidates = (await Promise.all(SPECIALIST_AGENT_IDS.map(id =>
    //   runAgent(id, transcript)
    // ))).flat();
    const candidates: SpecialistCandidate[] = []; // TODO: fill in

    // STEP 2: synthesizer (can be a Managed Agent OR a direct Anthropic call — direct is simpler)
    const synth = await anthropic.messages.create({
      model: MODEL,
      max_tokens: 1500,
      system: [{ type: "text", text: ORCH_SYNTHESIZER_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [
        {
          role: "user",
          content: `Interview transcript:\n\n${transcript}\n\nSpecialist candidates:\n${JSON.stringify(candidates, null, 2)}\n\nTool catalog:\n${JSON.stringify(TOOL_CATALOG, null, 2)}\n\nReturn the top 3 to 5 moves as JSON.`,
        },
      ],
    });

    const textBlock = synth.content.find((b) => b.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      throw new Error("synthesizer returned no text");
    }
    const cleaned = textBlock.text.trim().replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed.moves)) {
      throw new Error("synthesizer returned no moves");
    }
    return { moves: (parsed.moves as Move[]).slice(0, 5) };
  },
};
```

The TODO is intentional and *only* in this file because the existing wrapper's surface is unknown until inspected. This is a known unknown, not a placeholder.

- [ ] **Step 17.3: Smoke test Path B in isolation**

```bash
USE_MANAGED_AGENTS=true npm run dev
```

In another terminal, post the same body as Step 7.4 to `/api/report`. Expected: same shape response, but slower (likely 8-15s while specialists run via the SDK).

If the response comes back from Path A (auto-fallback in route.ts), check the server logs — Path B threw an error. Read the error, fix or abort.

- [ ] **Step 17.4: Commit (whatever state Path B is in)**

```bash
git add src/lib/report-generators/managed-agents.ts
git commit -m "feat(report): wire Path B managed-agents report generator"
```

---

### Task 18: Hour 4:30 kill-switch decision

- [ ] **Step 18.1: Status check**

Look at the clock. Has Path B's `/api/report` returned a successful structured `{ moves: [...] }` from a real run within the last 10 minutes?

- [ ] **Step 18.2a: Path B works → commit env flag for production**

If YES:
- Add `USE_MANAGED_AGENTS=true` to `.env.local`
- Add to Vercel env vars during deploy step (Phase 6)

```bash
echo "USE_MANAGED_AGENTS=true" >> .env.local
git status
# .env.local is gitignored, this just changes local runtime. The Vercel env var is set in dashboard or vercel CLI.
```

- [ ] **Step 18.2b: Path B fails → revert to Path A**

If NO (or only partially working):
- Path B code stays in the repo as future work
- Production runs Path A (env flag absent or `USE_MANAGED_AGENTS=false`)

```bash
# Ensure no leak
unset USE_MANAGED_AGENTS
```

Document the decision:

```bash
echo "$(date '+%H:%M') — Path B status at kill-switch: <working|failed|partial>. Decision: <ship A|ship B>" >> docs/superpowers/HACKATHON_LOG.md
git add docs/superpowers/HACKATHON_LOG.md
git commit -m "docs: log path B kill-switch decision"
```

---

## Phase 6 — Polish & Deploy (Hour 4:30 – 6:00)

### Task 19: Visual polish pass

- [ ] **Step 19.1: Type animation on Orch's replies**

Currently messages render instantly. Add a typewriter effect on the latest assistant message in `OrchChat.tsx`. Keep it fast (about 18-25ms per character so it doesn't drag a demo).

Modify the rendering inside `OrchChat.tsx` to track the latest assistant message and animate it. Minimal version:

```tsx
// At the top of OrchChat:
const [animatedIndex, setAnimatedIndex] = useState(0);
const [animatedText, setAnimatedText] = useState("");

useEffect(() => {
  const last = messages[messages.length - 1];
  if (last?.role !== "assistant") return;
  setAnimatedIndex(messages.length - 1);
  setAnimatedText("");
  let i = 0;
  const tick = () => {
    if (i >= last.content.length) return;
    setAnimatedText(last.content.slice(0, i + 1));
    i++;
    setTimeout(tick, 22);
  };
  tick();
}, [messages]);

// In the render loop:
{messages.map((m, i) => {
  const text = i === animatedIndex && m.role === "assistant" ? animatedText : m.content;
  return (
    <div key={i} ...>
      <span ...>{m.role === "assistant" ? "orch" : "you"}</span>
      {text}
      {i === animatedIndex && m.role === "assistant" && animatedText.length < m.content.length && <span className="cursor" />}
    </div>
  );
})}
```

- [ ] **Step 19.2: Tagline reveal animation on the intro page**

Make the tagline fade in 600ms after page load. In `page.tsx` Intro component:

```tsx
const [showTagline, setShowTagline] = useState(false);
useEffect(() => {
  const t = setTimeout(() => setShowTagline(true), 600);
  return () => clearTimeout(t);
}, []);

// In JSX:
<h1 style={{ opacity: showTagline ? 1 : 0, transition: "opacity 800ms ease" }}>...</h1>
<button style={{ opacity: showTagline ? 1 : 0, transition: "opacity 800ms ease 400ms" }}>...</button>
```

- [ ] **Step 19.3: Typecheck and visual review**

```bash
npx tsc --noEmit
npm run dev
```

Open localhost. Does it feel editorial? Does the orb feel alive? If yes → commit. If not → adjust spacing, type weight, animation curves.

- [ ] **Step 19.4: Commit polish**

```bash
git add -A src/
git commit -m "polish: typewriter on replies, intro fade-in, mood timing tweaks"
```

---

### Task 20: Deploy to Vercel

- [ ] **Step 20.1: Verify Vercel project link**

```bash
cd /Users/paologonzales/Projects/FixMyWorkflow && cat .vercel/project.json 2>/dev/null
```

If the file exists → project is linked, skip to Step 20.3.

- [ ] **Step 20.2: Link project (only if Step 20.1 was empty)**

```bash
npx vercel link
# Follow prompts: select team, select project, OR create new project named "fixmyworkflow"
```

- [ ] **Step 20.3: Set production env vars**

```bash
# ANTHROPIC_API_KEY
npx vercel env add ANTHROPIC_API_KEY production
# Paste the key when prompted.

# Conditionally set USE_MANAGED_AGENTS based on kill-switch decision
npx vercel env add USE_MANAGED_AGENTS production
# Enter "true" (Path B) or skip the variable entirely (Path A)
```

- [ ] **Step 20.4: Deploy**

```bash
npx vercel deploy --prod
```

Expected: build succeeds, prod URL printed.

- [ ] **Step 20.5: Smoke test the production URL**

Open the prod URL. Run the same flow as Task 15.2. Critical: it must work end-to-end on the deployed version. If it doesn't, we have ~30 min to fix before hitting the demo recording window.

- [ ] **Step 20.6: Commit any deploy-related fixes**

If the deploy required tweaks (e.g., `next.config.ts` adjustments, env var fallbacks):

```bash
git add next.config.ts <other fixes>
git commit -m "fix: production deploy adjustments"
git push origin hackathon
npx vercel deploy --prod
```

---

## Phase 7 — Demo Recording with Capt (Hour 6:00 – 6:45)

This phase is collaborative. Claude pairs on script, voiceover edits, frame review, and cuts.

### Task 21: Demo script lock

- [ ] **Step 21.1: Confirm voiceover script (final audit pass)**

The script:

```
[0:00–0:10] visual only — orb blinks open on black, tagline fades in
[0:10–0:25] voiceover: "Show Orch your business. He'll show you where it's leaking."
[0:25–0:35] cut to live MVP — Orch's first message lands
[0:35–1:50] live conversation — 5 questions, one reframe demonstration
[1:50–2:05] voiceover during specialist beat: "Orch consults his team."
[2:05–2:35] voiceover during report walk-through: "Three to five moves, ranked by impact, with real costs and real tools."
[2:35–2:50] visual only — closing vision shot frames
[2:50–3:00] voiceover: "Don't know where to start with AI? Figure it out with Orch." + URL
```

- [ ] **Step 21.2: Capt records voiceover takes**

Tools: any voice memo app, ScreenStudio, or QuickTime audio. One take per beat is fine; we cut later.

Claude reviews the takes for AI tells, pacing, intonation. Any line that sounds rehearsed or stiff: re-record.

### Task 22: Live MVP screen capture

- [ ] **Step 22.1: Open prod URL in a clean browser window**

Window size: 1280×720 minimum, 1920×1080 ideal. Hide bookmarks bar, browser cruft. Black wallpaper if recording desktop frame.

- [ ] **Step 22.2: Run the demo flow once for capture**

Capt runs through the same prompts as Task 15.2 (the bakery scenario). Claude watches for:
- Orch's reframe moment (one is enough). If the model doesn't trigger one, replay with a deliberately-vague answer like "social media stuff" to provoke a reframe.
- Smooth orb mood transitions.
- Report renders cleanly with 3-5 moves.

If anything looks bad on camera, restart.

- [ ] **Step 22.3: Save the capture file**

Note its path and length.

### Task 23: Closing vision shots

- [ ] **Step 23.1: Designer subagent generates 3 frames**

Dispatch a subagent (or Capt manually in Figma/Keynote) to produce:

1. Frame A: Orch in center with 5 specialist orbs labeled around him, all glowing
2. Frame B: A "next phase" mockup of the multi-agent architecture (specialists + Orch + connection lines, more polished than the in-app version)
3. Frame C: Tagline-reprise frame in pure typography on black: "Don't know where to start with AI? Figure it out with Orch." with the URL underneath

Export as PNG at 1920×1080.

### Task 24: Final cut + submission

- [ ] **Step 24.1: Cut in the editor of choice**

Capt opens iMovie, ScreenStudio, CapCut, Descript, or whatever's fastest. Assemble in order:
1. Cold-open frames (intro page screen capture or animated frame)
2. Voiceover beat + orb idle hold
3. Live MVP cut with selected best moments (compress the 5-question flow to fit ~75 seconds)
4. Specialist beat
5. Report walk-through
6. Closing vision shot frames
7. Tagline reprise + URL

Total target: 2:50–3:00 (skill says max 3 minutes).

- [ ] **Step 24.2: Quality pass with Claude**

Watch the cut together. Listen for:
- Any jargon ("leverage", "robust", "seamless", "unlock") that snuck in
- Em-dashes in any title cards (replace with periods)
- Pacing that drags (compress)
- Silent gaps over 1.5s (fill with voiceover or cut)

- [ ] **Step 24.3: Upload and submit**

Upload to YouTube (unlisted is fine), Loom, or Google Drive. Copy the link.

Submit to the hackathon form with:
- Public GitHub repo URL
- Prod URL (fixmyworkflow.today or vercel.app deployment)
- Demo video link

- [ ] **Step 24.4: Final commit**

```bash
git add -A
git commit -m "chore: final state at hackathon submission"
git push origin hackathon
```

---

## Self-Review (run before kickoff)

**Spec coverage:**
- ✅ Demo arc & priorities → Phase 7
- ✅ Orch personality → Task 2 ORCH_INTERVIEW_PROMPT
- ✅ Language register → embedded in all prompt rules
- ✅ Question flow & topic tracking → Task 5 server logic
- ✅ Cold-open card + voiceover → Task 14 + Task 21
- ✅ Path A → Tasks 6, 7, 15
- ✅ Path B with kill-switch → Tasks 16-18
- ✅ Multi-agent specialists → Tasks 4, 6
- ✅ Tool catalog → Task 3
- ✅ Report screen + email capture → Task 13
- ✅ 4 orb moods → Task 10
- ✅ Specialist orbs reveal beat → Task 11
- ✅ Editorial dark theme → Task 8
- ✅ Prompt caching → embedded in routes
- ✅ Error handling → embedded in routes
- ✅ Vercel deploy → Task 20
- ✅ 3-min demo video → Phase 7
- ✅ Kill-switch criteria → Task 18

**Placeholder scan:**
- One known TODO inside Task 17 Step 17.2, justified inline (depends on existing wrapper signature unknown until inspected)
- No "implement later", no "add appropriate error handling" without showing code

**Type consistency:**
- `Message`, `OrchResponse`, `Move`, `Report`, `Category`, `ReportGenerator`, `ToolEntry` defined in Task 1 and used consistently across Tasks 4-14
- `OrbMood` defined in Task 10, used in Task 12

---

## Risk Log Quick Reference

| Risk | Trigger | Action |
|---|---|---|
| Model id rejected | Step P1 | Fall back to claude-opus-4-5 |
| JSON parse fails repeatedly | /api/orch | Plain text fallback + force topic increment (already in route) |
| Path B setup fails | Task 16 | Document, abandon, jump to Phase 6 |
| Path B partial | Task 18 | Ship Path A, mention in submission notes |
| Vercel build fails | Task 20 | Read error, fix, redeploy. If repeated, fall back to Cloudflare Pages |
| Demo runs over 3 minutes | Task 24 | Compress the 5-question segment, cut redundant voiceover |
