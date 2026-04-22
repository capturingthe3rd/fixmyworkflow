---
description: Load Day 5 (Sunday) build plan — demo filming, edit, submit 8 PM EST
---

Today is Day 5 — SUBMISSION DAY. Deadline: **8:00 PM EST**.

**Morning (target: before noon local):**
1. Real SMB owner on camera, using the tool. Film their genuine reaction to the report.
2. Secondary B-roll: architecture diagram, map building out, code snippets.

**Afternoon (target: 3 PM local):**
3. Edit 3-minute video. Structure per brief:
   - 0:00–0:20: Real SMB owner cold open. "I don't know what AI means."
   - 0:20–0:45: Capt. thesis. "400M SMBs are being sold AI they don't need."
   - 0:45–2:00: Product walkthrough with real user.
   - 2:00–2:20: Architecture flash. 6 agents. Opus 4.7.
   - 2:20–2:45: SMB owner reading their report. Face. No words.
   - 2:45–3:00: Capt. direct-to-camera close. URL fade.
4. Target actual duration: 2:45 (leaves safety margin under 3:00 hard cap).

**Evening (target: 5–7 PM local = ample buffer before 8 PM EST):**
5. Write 100-200 word submission summary. Positioning: "honest middle layer." No feature lists.
6. Final QA on live site (`fixmyworkflow.today`). End-to-end run. Check: domain resolves, HTTPS, Orch responds, cards appear, report generates, PDF downloads.
7. Final `npm run build` + push. Git state clean. Tag: `git tag v1.0-hackathon-submission`.
8. Submit via Cerebral Valley portal.

**Blocking escalations:** if ANY of the below is broken after 4 PM local, escalate to Capt. immediately:
- Site down or erroring
- Video over 3:00
- Build failing
- Managed Agents rate-limited (unlikely at hackathon traffic but check)

Use `code-reviewer` for last-minute patches. Use `demo-video-director` for final video review.

Run `/ship` to go through pre-submission checklist.
