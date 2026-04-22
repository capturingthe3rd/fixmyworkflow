---
description: Show current hackathon state — git, last commit, todos, what's next
---

Run through this checklist and report back concisely:

1. Run `git status` and `git log --oneline -5`. Flag if the working tree is dirty, what branch we're on, and last commit.
2. Read `CLAUDE.md` and summarize in 5 bullets: what the product is, what day we're on, what Day N's goals are, what's blocking, what's the next concrete step.
3. Check for `.agents.json` — does it exist? If yes, which agents are registered? If no, note that `npm run setup:agents` needs to run.
4. Run `npm run build` and report pass/fail. If fail, surface the error but don't try to fix it yet.
5. Summarize: "Ready to work on X. Blocking: Y. Next action: Z."

Be terse — this is a status check, not an implementation.
