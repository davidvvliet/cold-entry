# COLD ENTRY

A first-person stealth game for the browser. The 1980s, a silenced pistol, a silenced shotgun, ten missions. Don't let them see you.

**Play: https://davidvvliet.github.io/cold-entry/** (desktop browser, mouse and keyboard or gamepad, headphones)

There is no HUD. Darkness hides you, light gives you away, and so does your shadow. Shoot lamps out, cut the power, use the ducts, listen.
There are two looks for every mission, chosen in the settings: a late-nineties console, or a realistic picture for browsers with WebGPU.
The pistol is a machine: it jams, it runs dry without telling you, it gets hot, and the suppressor's first shot is the loudest.

| Key | |
|---|---|
| W A S D | move |
| Shift | slow, silent walk |
| C / Ctrl | crouch (C stays down; in a window use C, since Ctrl+W closes the tab on Windows) |
| Space | jump, climb |
| Z + A / D | lean left, right (also Mouse 5 / Mouse 4) |
| Mouse | look, fire, sights |
| 1 | the long gun you carry |
| 2 / 3 / Q | pistol, knife, the other one. Knife: left mouse cuts, right mouse stabs, silent from behind |
| 4 | silenced nickel shotgun |
| F | look at the weapon |
| R | reload (hold: check the magazine) |
| X | rack the slide, clears a jam |
| B | lock the slide shut: quieter, one shot, then rack |
| T | press check |
| E | use, open, drag a body |
| V | silent takedown from behind |
| G | throw a coin |
| Tab | notebook (hold) |
| Esc / P | pause, settings |

Every key can be changed under CONTROLS.

## Running it

    npm install
    npm run dev        # http://localhost:5199/cold-entry/
    npm run build

`docs/DESIGN.md` explains how it works and `docs/LEVELS.md` how to build a mission. Lighting is baked offline with `npx tsx tools/bake.ts <mission>`.

## Sources

Every photo texture and recording is CC0. The full lists with authors and links are in `docs/TEXTURES.md` and `docs/SOUNDS.md`.
Built with [three.js](https://threejs.org) and [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) (both MIT, notices in `public/licences.txt`). All people, places and countries are invented.
