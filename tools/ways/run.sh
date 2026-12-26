#!/usr/bin/env bash
# run.sh <mission> "<args>" ...   one after the other, one line each
cd "$(dirname "$0")/../.."; m=$1; shift; L=${TMPDIR:-/tmp}/cold-entry-ways; mkdir -p "$L"
for a in "$@"; do f="$L/${m}_${a// /_}.log"; npx tsx tools/sim.ts $m --route $a --max 1500 --notes > $f 2>&1; r=$(grep -E '"won"|"reason"|"time"' $f | head -3 | tr -s ' \n' ' '); echo "== $m $a: $r"; echo "$r" | grep -q '"won": true' || grep -E "^ +[0-9.]+s" $f | tail -6 | cut -c1-200; done
