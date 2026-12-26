#!/usr/bin/env bash
# many.sh <out folder> <workers> < list     one line of the list: <mission> <route and flags>. Starts nothing while less than 27 % of the Mac's memory is free. Results in <out>/results.txt, whole logs beside it.
cd "$(dirname "$0")/../.."; O=$1; W=${2:-2}; mkdir -p "$O"
free() { command -v memory_pressure >/dev/null || { echo 99; return; }; memory_pressure | awk '/free percentage/{gsub("%","",$NF); print $NF}'; }
one() { local m=$1; shift; local a="$*" f; f="$O/${m}_${a// /_}.log"; while [ "$(free)" -lt 27 ]; do sleep 5; done; npx tsx tools/sim.ts $m --route $a --max 1500 --notes > "$f" 2>&1; local r; r=$(grep -E '"won"|"reason"|"time"' "$f" | head -3 | tr -s ' \n' ' '); echo "$(echo "$r" | grep -q '"won": true' && echo WON || echo LOST) $m $a: ${r#*reason\": }" >> "$O/results.txt"; }
trap 'kill $(jobs -p) 2>/dev/null' EXIT INT TERM
while read -r l; do [ -z "$l" ] && continue; while [ "$(jobs -rp | wc -l)" -ge "$W" ]; do sleep 1; done; one $l < /dev/null & sleep 2; done; wait
