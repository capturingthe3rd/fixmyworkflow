---
description: Load Day 4 (Saturday) build plan — tool database, PDF export, video draft
---

Today is Day 4. Build plan:

1. **Curate tool database.** Create `src/data/tools.ts` with 100-200 AI tools. Each entry:
   ```ts
   { id: string; name: string; url: string; category: "ops"|"finance"|"marketing"|"cx"|"tech";
     cost: string; pros: string[]; cons: string[];
     integration: string[]; capt_take: string; // 1-2 sentence opinionated note
   }
   ```
   Opinionated pros/cons are Capt.'s voice — not marketing copy. If you don't have a strong take on a tool, drop it.
2. **Wire recommendation engine.** Specialists' `candidate_solutions` field matches to entries in the database. If nothing fits, recommend a manual process improvement rather than hallucinate.
3. **Polish report design.** Make it beautiful. Shareable link (`/report/[sessionId]`) and PDF export (investigate `@react-pdf/renderer` vs server-side rendering — pick the faster-to-ship option). Report fits on one page ideally.
4. **Demo video draft.** Capt. uses the tool on himself. 3-minute target, rough first edit. See brief for the 5-section structure (opening / thesis / walkthrough / architecture flash / the moment / close).
5. **Recruit real SMB owner** for Sunday filming. Capt. task — assistant's job is to have a shoot checklist ready and the deployed app working flawlessly.

**Quality gates:**
- `npm run build` passes
- One full run from landing → chat → report → PDF export with no errors
- Recommendation engine returns >0 tools for 3 test profiles with different industries
- Video draft reviewed by `demo-video-director` subagent

Use `demo-video-director` for video draft review. Use `code-reviewer` before every commit — Day 4 is polish day, bugs are expensive.
