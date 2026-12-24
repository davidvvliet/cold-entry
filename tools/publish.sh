#!/bin/sh
# Publishes a snapshot: source to main, the built game to gh-pages. The working history stays local.
# sh tools/publish.sh "message"      add --dry to stop before pushing
set -e
cd "$(dirname "$0")/.."; msg="${1:-Update}"; out="$(mktemp -d)"; tree="$(mktemp -d)"
trap 'git worktree remove --force "$tree" 2>/dev/null || true; rm -rf "$out" "$tree"' EXIT
# build exactly what is committed, not half-finished files in the working folder
git worktree add --detach --force "$tree" HEAD >/dev/null 2>&1; ln -s "$PWD/node_modules" "$tree/node_modules"
(cd "$tree" && npx tsc --noEmit && npx vite build --outDir "$out" --emptyOutDir)
touch "$out/.nojekyll"
if git grep -nIiE '/Users/|claude-501|marketradar|gmail\.com|david vv|BEGIN [A-Z ]*PRIVATE KEY|gh[pousr]_[A-Za-z0-9]{20}' HEAD -- . ':!package-lock.json' ':!tools/publish.sh'; then echo "Private details in the source (above). Not publishing."; exit 1; fi
if grep -rlIE '/Users/|claude-501|marketradar' "$out"; then echo "Private details in the build (above). Not publishing."; exit 1; fi
big="$(find "$out" -type f -size +24M)"; [ -z "$big" ] || { echo "Too large: $big"; exit 1; }
commit() { # branch, tree
  p="$(git rev-parse -q --verify "refs/heads/$1" || true)"; c="$(git commit-tree "$2" ${p:+-p "$p"} -m "$msg")"; git update-ref "refs/heads/$1" "$c"; echo "$1 -> $c"; }
commit public "$(git rev-parse 'HEAD^{tree}')"
idx="$(mktemp -u)"; GIT_INDEX_FILE="$idx" git --work-tree="$out" add -A -f .; commit gh-pages "$(GIT_INDEX_FILE="$idx" git write-tree)"; rm -f "$idx"
du -sh "$out"; [ "$2" = "--dry" ] && { echo "dry run, nothing pushed"; exit 0; }
git push origin public:main gh-pages:gh-pages
