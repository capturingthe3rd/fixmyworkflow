# Handover — Cowork → VS Code + Claude Code

> One-time session starter for switching the hackathon dev loop from Cowork mode into **Claude Code inside VS Code**. After you've run through this once, you shouldn't need this file again — everything you need is in `CLAUDE.md` + `.claude/commands/` + `.claude/agents/`.

---

## Pre-flight (on your Mac)

```bash
cd ~/Projects/FixMyWorkflow

# 1. Confirm branch
git branch --show-current
# Expected: hackathon
# If not: git checkout hackathon

# 2. Confirm tree is clean
git status
# Expected: nothing to commit, working tree clean

# 3. Confirm SDK version (must be ≥ 0.90.0)
node -p "require('@anthropic-ai/sdk/package.json').version"
# Expected: 0.90.x or higher

# 4. Install deps (fresh from sandbox, your local Mac needs its own node_modules)
rm -rf node_modules
npm install
# Expected: ~367 packages added, no errors
```

If any of those fail, fix before moving on — do not proceed to Claude Code until the ground state is green.

## Environment + agents

```bash
# 5. Verify .env.local has what we need
grep -E "ANTHROPIC_API_KEY=sk-" .env.local && echo "OK" || echo "MISSING KEY"

# 6. Provision Managed Agents (one-time per project)
npm run setup:agents
# Expected output includes:
#   environment:  env_...
#   orch:         agent_... v1
#   ops:          agent_... v1
#   ✅ Registry written to .agents.json

# 7. Quick end-to-end smoke test
npm run dev
# Open http://localhost:3000
# - Say "I run a dental clinic in Manila, 500 patients, struggle with rescheduling"
# - Orch should respond in ~2-4 seconds
# - If it hangs, check browser devtools Network tab for /api/orch response
# Ctrl-C to stop when satisfied
```

If any step fails, invoke the `managed-agents-expert` subagent in Claude Code with the error and the command you ran.

## Switching to Claude Code

```bash
# 8. Open in VS Code (or Cursor, etc.)
code .

# 9. Inside VS Code, open Claude Code (either the CLI via Cmd+Esc or the sidebar panel)
# First session will auto-read CLAUDE.md and .claude/settings.json
```

## Your first Claude Code session — validation pass

Paste this into Claude Code to confirm the handover landed cleanly:

```
Run /resume and then /ship. Report PASS/FAIL for each check. If FAIL, stop and tell me what to fix.
```

Claude Code should:
- Read `CLAUDE.md`
- Run `git status`, `git log --oneline -5`
- Verify `.agents.json` exists
- Run `npm run build` and `npm run lint`
- Go through the 16-item ship checklist
- Report concisely

If PASS across the board: you're ready for Day 2. Kick off with `/day2`.

If any FAIL: fix the specific failure first. Common ones and their fixes live in the `test-runner` subagent.

## What's available to you in Claude Code

### Slash commands (`/` autocompletes)
- `/resume` — current state snapshot
- `/day2` `/day3` `/day4` `/day5` — load the day's plan
- `/ship` — pre-deploy 16-item checklist
- `/managed-agents-cheat` — SDK API reference

### Subagents (`/agents` or auto-delegation)
- `code-reviewer` — before every commit
- `test-runner` — verifies build/lint/tests
- `managed-agents-expert` — SDK deep questions
- `subway-viz-dev` — Day 3 visualization work
- `demo-video-director` — Day 4-5 video review

### Allowed by default (from `.claude/settings.json`)
- All file reads/edits/writes
- `npm run build/lint/dev/setup:agents`
- All read-only git commands
- `git add/commit/checkout/stash`

### Requires your confirmation
- `git push`, `git merge`, `git rebase`, `git reset`
- `gh` (GitHub CLI) and `vercel` commands
- `rm`, `mv`, `npm uninstall`

### Always denied
- `git push --force`, `git reset --hard origin`
- Switching to `main` or `feat/mvp-implementation` branches (they hold MVP code you cannot reuse)
- `curl`, `wget` (use the WebFetch tool instead — audit trail)
- Reading `.env.local`, `.env`, `.agents.json` (secrets — keep them out of prompts)

## Deploy (when ready — likely end of Day 2 or start of Day 3)

Claude Code will prompt you for each step:

```
In Claude Code, say: "Push to a new GitHub repo and set up Vercel deploy"
```

Claude will:
1. Ask you for a repo name (suggest: `fixmyworkflow-hackathon`)
2. Run `gh repo create ... --source=. --push --remote=origin` (requires your approval)
3. Tell you to go to [vercel.com](https://vercel.com) to import the repo
4. List exact env vars to set in Vercel dashboard (they're in the output of `npm run setup:agents`)
5. Once deployed, point `fixmyworkflow.today` DNS at the Vercel project

## Delete this file after first successful session

Seriously — `git rm HANDOVER.md && git commit -m "chore: remove one-time handover"`. It'll be in git history if you ever need to recreate the setup. Keeping it around clutters the project root.

---

## If something's weird

1. `/resume` first — confirms current state
2. `/ship` — what's broken in the ship checklist
3. Invoke `managed-agents-expert` subagent for SDK issues
4. Invoke `test-runner` for build/lint issues
5. Invoke `code-reviewer` for "does this change make sense"
6. If still stuck: stop coding, open CLAUDE.md, re-read the "Hackathon rules" + "Managed Agents SDK — gotchas" sections. Most stuck moments are a rules violation (accidentally reusing MVP code) or a known SDK gotcha.

Have fun. Ship it. 🚀

— Day 1 handover, 2026-04-22
