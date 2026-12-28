#!/bin/sh
# Publishes a snapshot: source to main, the built game to gh-pages. The working history stays local.
# REV=<commit> sh tools/publish.sh "message"      add --dry to stop before pushing
# The realistic files of the released missions go with it; HD=0 leaves them out, and then H does nothing on the live page.
set -e; HD="${HD:-1}"
cd "$(dirname "$0")/.."; . tools/link.sh; msg="${1:-Update}"; [ "$2" = "--dry" ] && DRY=1 || DRY=0; out="$(mktemp -d)"; tree="$(mktemp -d)"
# the public repository, under whatever name it has here: on the PC `origin` is the private one, and nothing may go there by mistake
pub="$(git remote -v | awk '$3 == "(push)" && $2 ~ /github\.com[:\/]davidvvliet\/cold-entry(\.git)?$/ { print $1; exit }')"; [ -n "$pub" ] || [ "$DRY" = 1 ] || { echo "No remote here is the public repository davidvvliet/cold-entry. Not publishing."; exit 1; }
# what must not be in it: folders of a Mac or a Windows user, on Windows the user's own name as well (asked of the machine, for this file is published too)
own='[/\\]Users[/\\]|claude-501|marketradar'; [ "${#USERNAME}" -lt 4 ] || own="$own|$USERNAME"
trap 'unlend "$tree/node_modules"; git worktree remove --force "$tree" 2>/dev/null || true; rm -rf "$out" "$tree"' EXIT
# publish exactly the commit the robot has won (tools/test-site.sh): others commit here all the time
rev="$(cat "$(git rev-parse --git-dir)/ce-tested" 2>/dev/null || true)"; [ "$DRY" = 1 ] && rev="$(git rev-parse HEAD)"; # REV=<commit>: stop unless it is this one; someone else's test may have moved the note
[ -z "$REV" ] || [ "$(git rev-parse "$REV^{commit}")" = "$rev" ] || { echo "The note says $rev, not $REV: test $REV again"; exit 1; }
[ -n "$rev" ] || { echo "Nothing tested yet: sh tools/test-site.sh <empty folder>"; exit 1; }
git merge-base --is-ancestor "$rev" main || { echo "The tested commit $rev is not on main (a branch test overwrote the note): test main again"; exit 1; }
echo "publishing $(git log -1 --format='%h %s' "$rev")"; git worktree add --detach --force "$tree" "$rev" >/dev/null 2>&1; lend "$PWD/node_modules" "$tree/node_modules"
# the snapshot of the source (a list of its own: -f touches no file and not the real list), without the realistic files unless asked for
sidx="$(mktemp -u)"; GIT_INDEX_FILE="$sidx" git read-tree "$rev"; GIT_INDEX_FILE="$sidx" git rm -f -q --cached --ignore-unmatch docs/HD-RESEARCH.md >/dev/null
# the scripts that build the realistic files need tools and scans on the machine that made them: they stay local
GIT_INDEX_FILE="$sidx" git rm -r -f -q --cached --ignore-unmatch tools/hd-props tools/hd-people tools/hd-weapon tools/hd-textures tools/hd-land tools/venice >/dev/null
[ "$HD" = 1 ] || { GIT_INDEX_FILE="$sidx" git rm -r -f -q --cached --ignore-unmatch public/hd >/dev/null; rm -rf "${tree:?}/public/hd"; }
# with them, only what the released missions need (src/core/released.ts, tools/hd-released.json)
[ "$HD" != 1 ] || { node "$tree/tools/hd-files.mjs" --prune "$tree/public"; GIT_INDEX_FILE="$sidx" git ls-files public/hd | while IFS= read -r f; do [ -e "$tree/$f" ] || echo "$f"; done | GIT_INDEX_FILE="$sidx" git update-index --force-remove --stdin; }
src="$(GIT_INDEX_FILE="$sidx" git write-tree)"; rm -f "$sidx"
(cd "$tree" && npx tsc --noEmit && node tools/check-tables.mjs && node tools/test-asked.mjs && { npx tsx tools/check-bakes.ts && npx tsx tools/check-ducts.ts || [ "$DRY" = 1 ]; } && npx vite build --outDir "$out" --emptyOutDir)
touch "$out/.nojekyll"
if git grep -nIiE "$own"'|gmail\.com|david vv|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20}' "$src" -- . ':!package-lock.json' ':!tools/publish.sh'; then echo "Private details in the source (above). Not publishing."; exit 1; fi
if grep -rlIiE "$own" "$out"; then echo "Private details in the build (above). Not publishing."; exit 1; fi
big="$(find "$out" -type f -size +24M)"; [ -z "$big" ] || { echo "Too large: $big"; exit 1; }
[ "$2" = "--dry" ] && { du -sh "$out"; [ -z "$KEEP" ] || cp -R "$out" "$KEEP"; echo "dry run: source tree $src, nothing committed, nothing pushed"; exit 0; }
commit() { # branch, tree
  p="$(git rev-parse -q --verify "refs/heads/$1" || true)"; c="$(git commit-tree "$2" ${p:+-p "$p"} -m "$msg")"; git update-ref "refs/heads/$1" "$c"; echo "$1 -> $c"; }
commit public "$src"
idx="$(mktemp -u)"; GIT_INDEX_FILE="$idx" git --work-tree="$out" add -A -f .; commit gh-pages "$(GIT_INDEX_FILE="$idx" git write-tree)"; rm -f "$idx"
du -sh "$out"
git push "$pub" public:main gh-pages:gh-pages
