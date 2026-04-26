#!/bin/bash
# Drives the bakery scenario through localhost:3000 at demo pace.
# Capt records the screen via QuickTime/ScreenStudio while this runs.
set -e

S=demo
URL=http://localhost:3000

cd /Users/paologonzales/Projects/FixMyWorkflow

# Fresh session, clean state
playwright-cli -s=$S close 2>/dev/null || true
sleep 1

echo "[take] opening browser at 1280x720..."
playwright-cli -s=$S open --browser=chrome > /dev/null
playwright-cli -s=$S resize 1280 720 > /dev/null

echo "[take] navigating to $URL"
playwright-cli -s=$S goto $URL > /dev/null

echo "[take] HOLD intro 6s — orb fades in, eyes open, tagline rises, button rises"
sleep 6

echo "[take] click 'start the conversation'"
playwright-cli -s=$S click e9 > /dev/null
sleep 4

# Get textarea ref
TBOX=$(playwright-cli -s=$S --raw snapshot | grep -oE 'textbox.*ref=e[0-9]+' | head -1 | grep -oE 'e[0-9]+')
echo "[take] textbox ref = $TBOX"

send_turn() {
  local n=$1
  local hold=$2
  shift 2
  local text="$*"
  echo "[take] turn $n: $text"
  playwright-cli -s=$S fill $TBOX "$text" --submit > /dev/null
  sleep $hold
}

send_turn 1 9  "Bakery in Manila, custom cakes for parties."
send_turn 2 11 "Biggest leak is DM replies at night. People message at 11pm and I sleep through it."
send_turn 3 12 "honestly just like the social media stuff and answering people i dunno"
send_turn 4 11 "IG and FB Messenger, around 15 to 20 inquiries a day."
send_turn 5 11 "Half are real but I lose them by morning, they go elsewhere."
send_turn 6 11 "About 200k pesos a month, just me and one assistant."
send_turn 7 11 "Shopify for the website, Sheets for tracking, Canva for designs."
send_turn 8 12 "QC moms ordering for kids parties, 3500 average ticket. Could handle 30 percent more if leads closed."

echo "[take] HOLD 14s — wind-down, specialist orbs activate, report renders"
sleep 14

echo "[take] scroll through report"
playwright-cli -s=$S eval "window.scrollTo({top: 0, behavior: 'smooth'})" > /dev/null
sleep 3
playwright-cli -s=$S eval "window.scrollTo({top: 350, behavior: 'smooth'})" > /dev/null
sleep 4
playwright-cli -s=$S eval "window.scrollTo({top: 700, behavior: 'smooth'})" > /dev/null
sleep 4
playwright-cli -s=$S eval "window.scrollTo({top: 1100, behavior: 'smooth'})" > /dev/null
sleep 4
playwright-cli -s=$S eval "window.scrollTo({top: 1500, behavior: 'smooth'})" > /dev/null
sleep 4
echo "[take] final hold 3s"
sleep 3

echo "[take] DONE — stop your screen recording"
