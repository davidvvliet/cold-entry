# Playing by pictures

For a playtest by somebody (or an agent) who knows nothing but what is on the screen: the game stands still between two commands, takes keys and mouse, and gives back pictures and what one would have heard. No code is read, no position is told.

    node tools/player/driver.mjs $PWD m1_checkin [--level normal|hard|expert] [--menu] &     waits for `ready`
    tools/player/go 'hold w 1.5; turn right 40; shot; press e; wait 1'
    tools/player/play quit

Start it in the background and leave it running: `(nohup node tools/player/driver.mjs $PWD m6_express --level normal > /tmp/player.log 2>&1 &)`. It may wait minutes for a browser place; when the log says `ready`, the first picture is due with `go shot`. After every `go`, look at `shots/player/s.png`; the text it prints is what one hears and the names of the pictures. When it says `still waiting for a place`, call `go` with nothing after it to wait on; never send the same line twice.

| Keys | |
|---|---|
| `w a s d` | walk; with `shift` slow and silent |
| `c` | crouch and stand up · `space` climb, jump |
| `e` | use, open, take, drag · `v` choke a man from behind |
| `lmb` `rmb` | fire, aim (`hold rmb 1`) · `r` reload |
| `leanl` `leanr` | lean round a corner (`hold leanl 1`) |
| `g` `tab` | throw a coin; the notebook (`hold tab 1`): the task, the plan and what to do next stand in it |
| `1` to `4`, `x` | weapons he has, the slide after a stoppage |

How to play for a report: start at the notebook. Go in steps of a second or two and look at every picture before the next one, as a person would. Write down at once, with the picture's number, every place where you did not know what to do, where a key did nothing, where you could not see something you should have, and every death you did not understand. Read no code, no other docs and no `js` before you have finished; afterwards say which troubles were yours and which are the game's.

| Command | What it does |
|---|---|
| `hold w+shift 2 right 30 up 5` | holds keys for seconds; the turn after it, over the same time, may be left out |
| `keep w` … `let w` | keeps keys down over the next commands |
| `press e` · `fire` · `turn left 45` · `wait 1` | |
| `click x y`, then `load` | menus; `load` after a button that starts a mission: it comes back when the mission stands there |
| `shot` | a picture; one is always taken at the end |
| `js code` | alone on its line, for trying out a repair (`ce.game` is the game); a playtest never uses it |
| `strip 1` | four small pictures over one second, to see who moves and which way |

With `--menu` it begins at the title page, with the level of `--level` chosen. When the mission is over the line stops too, and the picture shows the last page.

A line stops at once when somebody notices him, sees him, raises the alarm, shoots or hits, and says which parts were not done: a person would let go of the keys too.

Pictures, `log.txt` and the sheet `s.png` lie in `shots/player/` (not in git). `see` puts pictures on one sheet. `bright.py` shows what is in a black picture; no player sees that, so say so when you use it. One of the two browser places (`tools/slot.mjs`) is held only while a command runs.
