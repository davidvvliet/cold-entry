#!/bin/sh
# The robot plays the finished (minified) game as committed: one winning route per mission.   sh tools/test-site.sh <empty folder for the build>
# A win is noted in .git/ce-tested, and publish.sh publishes that commit and no other. REV=<commit> tests another one than HEAD.
# The build is the one publish.sh makes, plus the robot as a second entry, so both use the same code.
set -e
cd "$(dirname "$0")/.."; . tools/link.sh; root="$PWD"; py=python3; "$py" -c "" 2>/dev/null || py=python; out="$1/cold-entry"; [ -n "$1" ] && [ ! -e "$out" ] || { echo "give a folder without a cold-entry folder in it"; exit 1; }
tree="$(mktemp -d)"; srv=""; trap '[ -z "$srv" ] || kill $srv 2>/dev/null; unlend "$tree/node_modules"; git worktree remove --force "$tree" 2>/dev/null || true' EXIT
rev="$(git rev-parse "${REV:-HEAD}")"; git worktree add --detach --force "$tree" "$rev" >/dev/null 2>&1; lend "$root/node_modules" "$tree/node_modules"; rm -rf "${tree:?}/public/hd"
cat > "$tree/vite.site.ts" <<'C'
import { defineConfig, mergeConfig } from 'vite'; import base from './vite.config';
export default mergeConfig(base, defineConfig({ build: { rollupOptions: { input: { bot: 'src/bot.ts' }, preserveEntrySignatures: 'exports-only', output: { entryFileNames: (c) => c.name === 'bot' ? 'src/bot.js' : 'assets/[name]-[hash].js' } } } }));
C
sed "s/input: pages.filter((p) => p === 'index.html')/input: { index: 'index.html' }/" "$tree/vite.config.ts" > "$tree/vite.new"; mv "$tree/vite.new" "$tree/vite.config.ts"
(cd "$tree" && npx vite build -c vite.site.ts --outDir "$out" --emptyOutDir > "$1/build.txt" 2>&1) || { tail -20 "$1/build.txt"; exit 1; }
"$py" -I -m http.server 5215 --bind 127.0.0.1 --directory "$1" > "$1/server.txt" 2>&1 & srv=$!; sleep 1
# ONE=1: one robot after another, for a machine with little memory to spare
jobs=""; bad=0; for a in "m1_checkin --plan careful" "m2_thunder --route ghost" "m3_embassy --plan careful" "m4_pen --route shot" "m5_castle --route wine" "m6_express --route swap" "m7_deadair --route general" "m8_highwater --route shaft" "m9_flashpoint --route below" "m10_thirdact --route pistol" "m11_cabin --route quiet"; do set -- $a; PORT=5215 BOT=/cold-entry/src/bot.js node tools/play.mjs $a --every 0 --max 1500 > "${out%/cold-entry}/$1.txt" 2>&1 & if [ -n "$ONE" ]; then wait $! || bad=$((bad+1)); else jobs="$jobs $!"; fi; done
for j in $jobs; do wait $j || bad=$((bad+1)); done; for f in "${out%/cold-entry}"/m*.txt; do echo "$(basename "$f" .txt) $(grep -oE '"(won|time|spotted|noticed)": [^,]*' "$f" | tr '\n' ' ') $(grep -E 'rror' "$f" | head -1 | cut -c1-140)"; done
lost="$(grep -hoE '"GET [^ ]* [^"]*" 404' "${out%/cold-entry}/server.txt" | sort -u)"; [ -z "$lost" ] || { echo "FILES MISSING on the site:"; echo "$lost"; bad=$((bad+1)); }
[ $bad = 0 ] && { echo "$rev" > "$(git rev-parse --git-dir)/ce-tested"; echo "all won $rev"; } || { echo "$bad not won"; exit 1; }
