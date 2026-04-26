# Demo Recording Plan

## Setup (you do this)

1. **Open QuickTime Player** → File → New Screen Recording (or press `Cmd+Shift+5` and choose "Record Selected Portion")
2. **Position the browser window** at 1280x720 minimum, centered, no other windows visible
3. **Hide menu bar** if possible (Mission Control settings) for a cleaner top edge
4. **Mute system sounds** — no notification dings during the take
5. **Start recording** the browser window area only (not full screen, to keep aspect tight)
6. **Type "go" in chat** when you're ready and I'll drive the bakery flow

## What I'll do

When you say go, I run a script that:
- Navigates to localhost:3000 (the polished local prod build)
- Holds 6 seconds on the cold-open intro
- Clicks "start the conversation"
- Waits for Orch's first message
- Types each user reply at human speed via playwright
- Holds the right beats for typewriter and reading
- Triggers wind-down, multi-agent reveal, report
- Slow-scrolls through the report
- Total runtime: ~2:30-2:45

## After the take

1. **Stop QuickTime** when I say "done"
2. **Export** the recording as MP4 to `~/Projects/FixMyWorkflow/docs/demo/output/raw-take.mp4`
3. **Tell me where it landed** — I'll handle the rest:
   - Trim head/tail dead time
   - Append the closing card (I'll generate via ffmpeg)
   - Render silent timeline at exactly 3:00
4. **Then you record voiceover** following `docs/demo/voiceover-script.md`
5. **Save voiceover takes** in `docs/demo/voiceover/` with the filenames in the script
6. **I mix it in** with ffmpeg and output the final 3-minute MP4

## If anything goes wrong mid-take

- I can hit pause on the script
- We restart from the intro
- We're using the local build which is identical to production but faster, so retries are cheap
