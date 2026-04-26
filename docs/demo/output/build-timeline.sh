#!/bin/bash
# Build the explanatory timeline: frames + snippets + closing card.
set -e
cd "$(dirname "$0")"

FPS=30
FADE=0.4

frame_to_video() {
  # $1 = input png, $2 = duration s, $3 = output mp4
  local in=$1
  local dur=$2
  local out=$3
  local fade_out_start=$(echo "$dur - 1" | bc -l)
  ffmpeg -y -loop 1 -i "$in" -t "$dur" \
    -vf "fade=t=in:st=0:d=${FADE},fade=t=out:st=${fade_out_start}:d=1,format=yuv420p" \
    -r $FPS -c:v libx264 -preset fast -crf 22 "$out" 2>&1 | tail -2
}

trim_snippet() {
  # $1 = source, $2 = start s, $3 = duration s, $4 = output
  local src=$1
  local start=$2
  local dur=$3
  local out=$4
  ffmpeg -y -ss "$start" -i "$src" -t "$dur" \
    -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p -r $FPS -an "$out" 2>&1 | tail -2
}

echo "[1/13] Frame A — Orch hook (5s)"
frame_to_video frame-a.png 5 seg-01-frame-a.mp4

echo "[2/13] Snippet 1 — intro to first message (12s, take 0:00-0:12)"
trim_snippet take.mp4 0 12 seg-02-intro.mp4

echo "[3/13] Frame B — interview philosophy (4s)"
frame_to_video frame-b.png 4 seg-03-frame-b.mp4

echo "[4/13] Snippet 2 — acknowledge-then-probe (18s, take 0:12-0:30)"
trim_snippet take.mp4 12 18 seg-04-rhythm.mp4

echo "[5/13] Frame C — the reframe (4s)"
frame_to_video frame-c.png 4 seg-05-frame-c.mp4

echo "[6/13] Snippet 3 — vague + reframe (25s, take 0:30-0:55)"
trim_snippet take.mp4 30 25 seg-06-reframe.mp4

echo "[7/13] Frame D — 5 specialists (6s)"
frame_to_video frame-d.png 6 seg-07-frame-d.mp4

echo "[8/13] Snippet 4 — wind-down + specialist orbs (17s, take 1:35-1:52)"
trim_snippet take.mp4 95 17 seg-08-windown.mp4

echo "[9/13] Frame E — managed agents (5s)"
frame_to_video frame-e.png 5 seg-09-frame-e.mp4

echo "[10/13] Snippet 5 — consulting + report begins (13s, take 1:52-2:05)"
trim_snippet take.mp4 112 13 seg-10-consulting.mp4

echo "[11/13] Frame F — the plan (4s)"
frame_to_video frame-f.png 4 seg-11-frame-f.mp4

echo "[12/13] Snippet 6 — report scroll (9s, take 2:05-2:14)"
trim_snippet take.mp4 125 9 seg-12-report.mp4

echo "[13/13] Closing card (8s)"
cp closing-card.mp4 seg-13-closing.mp4

echo ""
echo "[concat] assembling silent-timeline-v2.mp4"
cat > concat-list-v2.txt <<EOF
file 'seg-01-frame-a.mp4'
file 'seg-02-intro.mp4'
file 'seg-03-frame-b.mp4'
file 'seg-04-rhythm.mp4'
file 'seg-05-frame-c.mp4'
file 'seg-06-reframe.mp4'
file 'seg-07-frame-d.mp4'
file 'seg-08-windown.mp4'
file 'seg-09-frame-e.mp4'
file 'seg-10-consulting.mp4'
file 'seg-11-frame-f.mp4'
file 'seg-12-report.mp4'
file 'seg-13-closing.mp4'
EOF

ffmpeg -y -f concat -safe 0 -i concat-list-v2.txt \
  -c:v libx264 -preset fast -crf 22 -pix_fmt yuv420p -r $FPS \
  silent-timeline-v2.mp4 2>&1 | tail -3

echo ""
ffprobe -v error -show_entries format=duration,size -of default=noprint_wrappers=1 silent-timeline-v2.mp4
ls -lh silent-timeline-v2.mp4
