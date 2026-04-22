# fixmyworkflow.today — Handoff Brief

## Project Status
Hackathon submission for **Built with Opus 4.7: a Claude Code hackathon**.
- Solo builder: Capt. (Paolo)
- Timeline: Now through Sunday April 26, 8:00 PM EST (submission deadline)
- Must be built entirely during hackathon, no pre-existing work reused

## The Product

**fixmyworkflow.today** is a free AI consultant for non-technical small business owners. They land on the site, talk to an AI character named **Orch**, answer a few conversational questions about their business, and receive a personalized "AI Fit Report" identifying the highest-leverage AI tools and workflow improvements for their specific situation.

### Tagline
"An honest AI consultant for every small business on earth."

### Business model (long-term, not for demo)
Free tool funnels warm qualified leads to Capt. as an AI architect for clients who want the recommendations actually built. Users who prefer DIY get a step-by-step self-implementation path in the report.

### Target user for demo
Non-technical small business owners globally. Primary demo user will be a real Filipino SMB (to be recruited by Capt.). Demo video should include one real human moment of an owner using the tool.

## Core Experience

### The conversation flow
1. User lands on the site. Orch (a warm, friendly AI character in the center) greets them and asks about their business.
2. User responds via voice or text.
3. As the conversation progresses, behind the scenes:
   - One agent organizes and structures what the user is saying
   - One agent silently web-searches the user's business for a reality check (flags weak online footprint, surfaces relevant public info)
   - Multiple domain agents analyze by category
4. The prompt box in the center stays as the anchor. Orch is visibly near it, animated, alive.
5. As Orch asks questions, a **subway-style transit map** of the user's business builds outward from the center.
6. Each of five business domains (Ops, Finance, Marketing, CX, Tech) is a subway line extending in a different direction.
7. Cards appear at station stops along these lines as insights are discovered.
8. Priority insights glow accent orange. Normal insights are monochrome.
9. When Orch has enough context, he announces he's pulling the team for the report.
10. The AI Fit Report appears: three highest-leverage moves, each with category, title, detail, estimated impact, and a DIY path or option to hire Capt.

### Agents under the hood
- **Orch**: the visible orchestrator/interviewer. Warm, concise, direct, slightly playful. The only character the user talks to.
- **Research Agent**: silently web-searches the user's business during conversation
- **Ops Agent**: analyzes operational bottlenecks
- **Finance Agent**: analyzes revenue, margins, capacity
- **Marketing Agent**: analyzes digital presence, customer acquisition, brand
- **CX Agent**: analyzes customer experience, service quality
- **Tech Agent**: analyzes current stack, integration opportunities, tool recommendations

Hidden from user. Only Orch speaks.

### Report deliverable
A one-page "AI Fit Report" with:
- Three highest-leverage moves ranked
- Each move tagged with category (Ops, Finance, Marketing, CX, Tech)
- Estimated impact (hours saved per week, revenue uplift, etc.)
- Specific tool recommendations (with honest cost estimates)
- DIY implementation path for self-implementers
- Optional "have Capt. build this for you" handoff

Should be downloadable as PDF, shareable as link.

## Visual Direction

### Aesthetic
**Monochrome editorial + one accent.** Black background (#0a0a0a), white-to-grey typography, one accent color for Orch and priority items. Current accent: deep orange (#ff5722). Can iterate.

### Typography
Monospace for all UI text (ui-monospace, SFMono-Regular, Menlo). This gives it an editorial, considered feel instead of generic SaaS.

### The transit map
- Subway map aesthetic (Massimo Vignelli, London Underground inspiration)
- 90-degree and 45-degree angles only, no curves
- Five lines, each extending in a different direction from Orch's central terminal
- Start state: sparse, mostly ghost tracks, just Orch visible
- Grows dense: as cards appear, lines brighten and stations populate
- Living motion: pulses travel down active lines, station dots breathe
- Cards attach to station stops with small subway-station-style dots

### Orch character
Currently a placeholder glowing orange orb with eyes. For production:
- Needs a proper 2D illustrated character
- Warm, friendly, approachable
- Has moods: idle, listening, thinking, speaking
- Eyes squint when thinking, mouth pulses when speaking
- Should feel like a friendly consultant, not a cartoon
- Generate with Midjourney, Krea, or similar AI image tools

### Still to refine
- Line intersections: should lines share tracks before splitting (classic transit map detail)?
- Line badges: add subway-line-style colored circles at the start/end of each line?
- Station callouts: cards could be styled more like classic subway station callouts with pointer lines
- Motion density: ambient breath vs. only-on-activity

## Technical Architecture

### Stack
- **Frontend**: Next.js (App Router) + React + Tailwind CSS
- **Backend**: Next.js API routes or serverless functions
- **AI**: Claude Opus 4.7 via Anthropic API
- **Multi-agent orchestration**: Claude Managed Agents (eligible for $5K bonus prize)
- **Deployment**: Vercel
- **Database** (optional for MVP): Supabase for session persistence
- **Search**: Web search tool via Anthropic API for the Research Agent
- **Open source**: MIT license, required by hackathon rules

### Agent architecture
```
┌─────────────────────────────────────────┐
│         Orch Orchestrator               │
│   (user-facing, voice/text, Claude)     │
└────────────┬────────────────────────────┘
             │
             ├──► Research Agent (web search)
             ├──► Ops Agent
             ├──► Finance Agent
             ├──► Marketing Agent
             ├──► CX Agent
             └──► Tech Agent

Each specialist analyzes the user's input in parallel.
Orch synthesizes and drives the conversation.
All agents share session context.
```

### Key implementation notes
- Multi-agent parallelism should be visible in architecture diagrams (credibility with judges)
- Web search should happen within first user turn for the reality-check moment
- Structured output extraction from Orch's responses drives the card generation
- Cards are categorized at insertion, not after
- Every recommendation in the final report must be citable/verifiable (no hallucination)
- Real tool recommendations curated by Capt. in advance, Opus 4.7 matches user context to this curated list rather than generating tool names freely

### Curated tool database
Pre-built list of 100-200 AI tools, each with:
- Name, URL
- Category
- Real cost
- Known pros/cons
- Integration requirements
- Capt.'s opinionated take

Opus 4.7 recommends from this list. Not from its training data. This prevents hallucinated tools and gives the product its taste.

## The 3-Minute Demo Video

### Opening (0:00-0:20)
A real Filipino SMB owner on camera. "Everyone keeps telling me I need AI. I don't know what that means." Cut to black.

### Thesis (0:20-0:45)
Capt. on camera. "400 million SMBs on earth are being sold AI tools they don't need. I built fixmyworkflow.today because the honest middle layer has to exist."

### Product walkthrough (0:45-2:00)
Screen recording of the real SMB owner using the tool. Show:
- Orch greeting
- Conversation unfolding
- Transit map building out
- Silent web search flagging weak online footprint
- Station stops appearing at priority insights
- Report generating

### Architecture flash (2:00-2:20)
Quick architecture diagram. Six agents orchestrated with Claude Managed Agents. Opus 4.7 under the hood. 5 seconds of technical credibility.

### The moment (2:20-2:45)
Cut back to the SMB owner reading their AI Fit Report. Their face. No words needed.

### Close (2:45-3:00)
Capt. direct to camera. "Every small business on earth is being sold AI they don't need. This is the honest second opinion every one of them needs. It's free. Always will be. If you want someone to actually build what it recommends, I do that too."

Fade to URL. End.

## Hackathon Rubric Fit

- **Impact (30%)**: 400M+ SMBs globally. Honest middle layer in a gold-rush market.
- **Demo (25%)**: Subway map interface building live + real SMB owner reading real report = memorable.
- **Opus 4.7 Use (25%)**: Multi-agent orchestration with Claude Managed Agents. Real-time structured extraction. Opinionated recommendations. This is 4.7-class work.
- **Depth & Execution (20%)**: Curated tool database with real opinions, architecture clarity, honest handoff pattern.

Bonus prize targets:
- **Best Use of Claude Managed Agents** ($5K): The 6-agent orchestration is the showcase.
- **Keep Thinking Prize** ($5K): Opinionated AI consultant that tells SMBs what NOT to waste time on is a surprising angle.

## 5-Day Build Plan (Wed April 22 through Sun April 26)

### Day 1 (Wed) — Foundation
- Set up Next.js + Tailwind repo, MIT license, GitHub
- Stand up Claude Managed Agents orchestration skeleton
- Build Orch character (prompt + basic persona)
- Build one specialist agent (Ops) as proof of pattern
- Deploy to Vercel, get fixmyworkflow.today pointed at it

### Day 2 (Thu) — Conversation engine
- Build all five specialist agents
- Add Research Agent with web search tool
- Implement structured output extraction from conversation
- Session state management
- Test end-to-end with synthetic SMB profiles

### Day 3 (Fri) — The transit map
- Build subway map component
- Animate station reveals
- Implement line activation logic
- Add Orch character UI with moods
- Report generation UI

### Day 4 (Sat) — Curated tool database + polish
- Curate 100-200 tool entries (Capt.'s opinions)
- Wire recommendation engine to the curated DB
- Polish report design (make it beautiful, PDF-exportable)
- Record first draft of demo video with Capt. using it himself
- Recruit real SMB owner for Sunday filming

### Day 5 (Sun) — Demo + submit
- Film real SMB owner using the tool
- Edit 3-minute video (aim for 2.5 to leave safety margin)
- Write 100-200 word submission summary
- Final QA, push to GitHub
- Submit by 8:00 PM EST

## Key Decisions Already Locked
- Product name: **fixmyworkflow.today**
- Character name: **Orch**
- Aesthetic: Monochrome editorial, black + accent orange
- Layout: Subway map with Orch as central terminal
- Five domain categories: Ops, Finance, Marketing, CX, Tech
- Demo user: real Filipino SMB (specific person TBD)
- Tech stack: Next.js + Claude Opus 4.7 + Managed Agents

## Open Questions for Cowork to Resolve
- Exact Orch character design (illustration style)
- Final accent color (orange vs. another option)
- Subway line intersections/sharing — worth implementing?
- PDF export vs. shareable HTML link for the report
- Voice input via browser Web Speech API or upload-and-transcribe flow?
- Demo SMB owner recruitment — who specifically?

## Current Work In Progress
The latest visual mockup (subway map v3) is the starting point for the real build. Located in the artifact/files from today's session:
- `fixmyworkflow-orch-v3-subway.jsx` — subway map direction, closest to vision
- Earlier versions (`shapes.jsx`, `orch.jsx`, `orch-v2.jsx`) show the evolution for reference

The subway map needs refinement (closer to vision but not there yet). Suggested next moves:
1. Lines sharing tracks before splitting
2. Subway-line-style badge labels
3. Station callout boxes for cards (classic transit map style)
4. More ambient motion

## Hackathon Resources (from organizers)
- Discord: https://anthropic.com/discord
- Docs: https://docs.claude.com
- Claude Managed Agents docs particularly important
- Office hours daily 5-6 PM EST in #office-hours
- Submission: via Cerebral Valley hackathon platform, due Sun 8 PM EST

## Capt.'s Position
- Lives in Philippines, builds as id2r (idea to reality)
- Plays soccer recreationally, has a French Bulldog
- Uses Claude Max + Claude Code as primary stack
- Runs Shift + Clank (multi-agent system) in production
- Accepted to hackathon based on an Alam Mo Ba? application
- This project (fixmyworkflow.today) is a different, fresh build that doesn't reuse any prior work
- Long-term business vision: fixmyworkflow.today becomes a lead-gen layer for id2r consulting practice

---

**End of handoff. Cowork should start from Day 1 of the build plan above, using the subway map v3 mockup as the visual starting point.**
