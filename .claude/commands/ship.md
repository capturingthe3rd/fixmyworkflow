---
description: Pre-ship / pre-deploy checklist
---

Run every one of these checks and report pass/fail. Don't skip any — this gate is why we have it.

## Build + quality
1. `npm run build` — must exit 0
2. `npm run lint` — must exit 0 (warnings OK, errors block)
3. TypeScript: no `// @ts-ignore`, `any` usage, or `@ts-expect-error` left in `src/` (grep for them)
4. No `console.log` in `src/` (OK in `scripts/`)

## Git hygiene
5. `git status` — working tree clean
6. Current branch is `hackathon` (never push from `main` or `feat/mvp-implementation`)
7. No `.env.local`, `.agents.json`, or `node_modules/` tracked (`git ls-files | grep -E "\.env|agents\.json|node_modules"` — must be empty)

## Secrets
8. No API keys in `src/`, `scripts/`, or any committed file (grep for `sk-ant-`, `NEXT_PUBLIC_`, `ANTHROPIC_API_KEY`)
9. `.gitignore` includes `.env*` and `.agents.json`

## Product sanity
10. `src/ai/orch-prompt.ts` exists, exports `ORCH_SYSTEM_PROMPT` and `ORCH_GREETING`
11. `src/app/api/orch/route.ts` exists, uses `client.beta.sessions.events.stream`, not deprecated paths
12. LICENSE file is MIT, dated 2026
13. README.md has hackathon link, tagline, quickstart

## Deploy prerequisites (only for actual deploy)
14. Vercel env vars set: ANTHROPIC_API_KEY, ENVIRONMENT_ID, ORCH_AGENT_ID, ORCH_AGENT_VERSION, OPS_AGENT_ID, OPS_AGENT_VERSION, plus any new specialist IDs
15. Domain fixmyworkflow.today points at the current Vercel project
16. Latest commit on `hackathon` branch pushed to `origin`

Report format: "PASS X/16" or "FAIL at #N: <reason>". Don't proceed to deploy if any FAIL.
