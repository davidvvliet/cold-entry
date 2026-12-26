# Read in by publish.sh and test-site.sh (. tools/link.sh): lends node_modules to a second worktree. Git Bash on Windows copies the whole folder for `ln -s`; there it is a junction,
# which has to go BEFORE the worktree is deleted: whoever deletes through it empties the real folder.
win() { case "$(uname -s)" in MINGW*|MSYS*|CYGWIN*) true;; *) false;; esac; }
lend() { if win; then MSYS2_ARG_CONV_EXCL='*' cmd /c mklink /J "$(cygpath -w "$2")" "$(cygpath -w "$1")" >/dev/null; else ln -s "$1" "$2"; fi; }
unlend() { [ -e "$1" ] || return 0; if win; then MSYS2_ARG_CONV_EXCL='*' cmd /c rmdir "$(cygpath -w "$1")"; else unlink "$1"; fi; [ ! -e "$1" ] || { echo "the link $1 is still there: nothing is deleted"; exit 1; }; }
