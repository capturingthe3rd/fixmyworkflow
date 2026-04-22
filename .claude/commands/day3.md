---
description: Load Day 3 (Friday) build plan — subway map UI
---

Today is Day 3 of the hackathon. Build plan:

1. **Port `hackathon/fixmyworkflow-orch-v3-subway.jsx`** into a working React component (`src/components/SubwayMap.tsx`). Reference file is inline-styled single-file mockup — your job is to bind it to real data.
2. **Five subway lines** radiating from Orch center, one per specialist domain: Ops (up-right), Finance (right-up), Marketing (right-down), CX (down-left), Tech (left). 90°/45° angles only, no curves.
3. **Station reveals**: as Specialist agents emit `Card` events (from Day 2), station stops appear along the line. Priority insights glow accent orange (`#ff5722`); normal stations are monochrome (`#e5e5e5`).
4. **Orch character moods** bound to session state:
   - `idle` — visitor hasn't started typing
   - `listening` — input focused
   - `thinking` — waiting on specialist results
   - `speaking` — agent.message streaming
5. **Report generation UI** — when Orch finishes, the map resolves into a one-page AI Fit Report with the 3 recommendations.
6. **Invoke `subway-viz-dev` subagent** for the line-routing math, SVG optimization, and animation tuning.

**Design constraints:**
- Monochrome editorial + one accent. Don't add colors.
- Monospace typography everywhere. Keep the editorial feel.
- 90/45 angles only — no curves. This is load-bearing for the Vignelli aesthetic.
- No icon libraries or design system deps. Hand-crafted SVG.

**Quality gates:**
- `npm run build` passes
- Visual QA at 1440×900, 1920×1080, and a mobile width (hackathon demo may be mobile)
- Animation runs at 60fps on laptop
- No layout shift when new stations appear

Use `subway-viz-dev` subagent for implementation. Use `code-reviewer` before committing.
