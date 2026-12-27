# COLD ENTRY: design and contracts

First-person stealth, 1980s SAS, silenced pistol, vents. Browser game, hosted on GitHub Pages.

## The bar
- Looks **old**: midway between a PS1/PS2 game and World at War (early 2000s). Low-res, dithered, photo-sourced
  tiny textures, baked light, fog. High *realism* in set design, props, guns and people. Never cartoonish, never "indie flat shaded".
- Plays **modern**: movement and mouse feel like CS2. Silky smooth, no input lag.
- Sounds **modern**: the one thing with no retro treatment. Heavy, detailed, positional, reverberant.
- **No HUD at all.** No ammo, health, minimap, prompts, hit markers or detection meters. At most one tiny dot (not on Expert).
  The one exception is Normal, for learning a mission: there tips, new notes and the word for what is in reach also appear on the screen.
  Everything is told by the world: sound, light, guard behaviour, the gun in your hands, a paper notebook.
- Raw gun handling (Arma Reforger): jams, slide lock, partial mags kept, checking the mag by looking at it.
- Hard and skill-based. Three levels: NORMAL (with tips), HARD and EXPERT. Never unfair: every failure must be traceable to something the player saw or heard.
- Simple to understand: do not be seen. Missions differ by one strong idea each.
- 1980s only. Fictional places, factions and people.

## Every structure could really stand there (David, 25 Dec 2026: binding for every map, both pictures)

1. **It has a reason.** For every building, shaft, wall and route: what is it, who built it, when, of what, and how is it entered, drained, heated, lit and serviced? Whatever has no answer goes.
2. **No block stairs, no staircase of cubes, no floating or unexplained shape.** A way in is a thing that exists: a shaft with climbing irons, a cat ladder, a scaffold, a coal chute, a light well, a dumb waiter, a cable duct, a ledge a man fits on. Its size, course and openings are those of the real thing.
3. **A wall is never one flat box.** Up close and from afar: plinth, courses or panel joints, reveals at least 10 cm deep, sills and lintels, eaves with overhang, gutter and downpipe to a drain, roof with ridge, flashing and vents, doors with steps, lamps with conduit, cable runs, fuse box, signs, repairs, streaks below sills, splash dirt at the foot. The classic picture keeps the large ones as shapes and paints the rest.
4. **Each map has buildings one remembers**, true to country and period, of different heights and ages, not one shed repeated.
5. **Outside views are looked at before a release**: every building from 30 m, from 5 m and from the roof, in both pictures.

## Stack
Vite + TypeScript + three.js + three-mesh-bvh. No framework. No runtime network access except our own files.
All asset URLs go through `import.meta.env.BASE_URL` (the site lives under `/cold-entry/`).

## Conventions
- Metres, Y up, right-handed. Yaw 0 looks down **-Z**; positive yaw turns left (three.js standard).
- Player standing eye 1.65, crouched eye 0.85, capsule radius 0.28. Vents have a 1.0 x 1.0 clear section.
- Simulation at fixed 120 Hz with render interpolation. Look angles are applied per rendered frame.
- All randomness in the simulation goes through the seeded `rng` in `core/rng.ts`. `Math.random` is only for cosmetics.
- Commit small. Never commit downloaded archives; only processed assets.

## Rendering
`core/psmaterial.ts` exports `psMaterial(opts)`; every visible thing uses it:
low-res textures, slight vertex snapping, part-affine UVs, fog, lightmap or vertex light, dynamic spots, optional skinning.
`core/pipeline.ts` renders to a low internal resolution, then dithers to 15-bit colour and upscales with nearest filtering.

Lighting is baked offline (`tools/bake.ts`) with bounces, **one layer per light**, so any light can be shot out,
switched off or flickered at runtime. The same bake fills a probe grid, which lights people and the gun
**and** decides how visible the player is. What looks dark is dark.

## Materials
`public/tex/<name>.png` with `src/core/materials.json`:
`{ "<name>": { "size": metresPerTile, "surface": "concrete|tile|wood|carpet|metal|snow|stone|grass|gravel|glass|fabric|dirt|water|ice", "alpha": bool } }`

## Audio contract (`src/audio/audio.ts`)
```ts
export interface PlayOpts { pos?: Vec3Like; gain?: number; rate?: number; loop?: boolean; delay?: number; bus?: 'sfx'|'gun'|'foley'|'amb'|'voice'|'ui'; ref?: number; max?: number; occlude?: boolean }
export interface Handle { stop(fade?: number): void; setPos(p): void; setGain(g, t?): void; setRate(r, t?): void; readonly ended: boolean }
export const audio: {
  init(): Promise<void>;                 // called from a user gesture
  load(onProgress?): Promise<void>;
  play(name: string, o?: PlayOpts): Handle;   // picks a round-robin variation of `name`, never the same twice running
  setListener(pos, forward, up): void;
  setSpace(space: 'vent'|'smallroom'|'office'|'corridor'|'hall'|'stonehall'|'stairwell'|'garage'|'outdoor'|'forest'|'hangar', t?: number): void;
  setOcclusionTest(fn: (from, to) => number): void; // 0 clear .. 1 fully blocked; low-pass plus level loss, smoothed
  setMuffle(x: number): void;            // 0..1 whole mix low-pass (near-miss, death)
  update(dt: number): void;
}
```

## Weapon
Browning Hi-Power (L9A1), 9 mm, 13-round double-stack, fat suppressor. Subsonic.
Every gun but the shotgun is a real 1980s weapon modelled to its real dimensions: guards carry the MP5A3, AKMS, AKS-74U, Skorpion vz. 61, Uzi or Walther P1 (`src/weapon/guns.ts`).
He also has a silenced nickel shotgun on his back in every mission (key 4), the Ferrant 12, a gun of our own: 5 in the tube, one in the chamber, 6 loose; in One Round only the one in the chamber.
A dead guard's gun can be picked up (key 1). None of those is silenced, and in the missions that call `hunt` a loud shot that is heard is not forgotten: they search in twos, and a second one within three minutes is the alarm.
- Physical aiming: the bullet leaves along the bore. ADS lines up real iron sights. Sway, breath, inertia.
- States: ready, empty (slide locked back, visible), **stovepipe** (case caught in the ejection port, visible),
  **dud** (click, hammer down), **failure to feed** (slide a little out of battery, visible).
- Clearing: `X` racks the slide. Stovepipe and dud need one rack; failure to feed needs two.
- `R` reloads: the old mag goes in the pouch with its remaining rounds. Hold `R` to pull the mag and see the witness holes.
- `T` press check. Jam odds rise with rapid fire, cold and dirt; calm, spaced shots rarely jam. Never two jams in a row.
- The suppressor's baffles wear: later shots in a mission carry further.

## Guards
Patrol, notice, investigate, alert, search. Told only through body language, torch and voice/sound.
- Sight: cone plus distance, light on the player, stance, movement; accumulates. Peripheral vision sees motion, not detail.
- Hearing: sounds travel along nav paths, not through walls in a straight line.
- They notice bodies, missing colleagues, dead lights and open doors that should be shut.
- An alarmed guard needs about 1.5 s to get to his radio. Kill him inside that window and nobody knows.
- Head shot kills. Chest shots take two or three, and he will make noise. Behind and unaware: silent takedown.

## Controls
WASD, mouse. Shift: slow silent walk. C or Ctrl: crouch. Space: jump/mantle. Mouse 5/4: lean left, right. LMB fire, RMB sights (knife: slash, stab). 1 the long gun he carries, 2 pistol, 3 knife, 4 shotgun, Q the other one. F look at the weapon.
R reload (hold: check mag). X rack slide. T press check. E use / drag body. V takedown. G throw a coin to distract (Normal 6, Hard 4, Expert 3).
Tab: notebook (paper, in the hand, with a small compass in the corner; the world keeps running). Defaults in src/core/keys.ts; every key can be changed on the controls page, and texts name keys as {use}.

## Missions (one strong idea each)
1. **THE CHECK-IN**: Frankfurt office tower, rain, 1984. Security control radios every guard by name on a fixed round.
   A dead man does not answer. Clear the floor inside one round, or take the control room first through the ducts.
   Copy the ledger from the safe, leave through the garage.
2. **THUNDER**: mountain radar station in a storm. Your suppressor is ruined: every shot is loud.
   Lightning lights you up; the thunder that follows covers the shot. Count, then fire. Sabotage three radar cabinets and silence the radio officer.
3. **TWO SECONDS**: embassy siege. Hostages. Pairs of gunmen watch each other: when one drops, the other has two seconds
   to be dropped too, or he shoots hostages. Cut the power from the basement for a short darkness, and choose how to spend it.
4. **ONE ROUND**: submarine pen. You have a pistol and a single cartridge, and it belongs to the man on the gantry.
   Everything before and after is ducts, distractions, machinery and nerve.
5. **THE WINTER KING**: snowbound castle, 1986. An exiled king, his guests and his double. Watch him to learn which man is real;
   then the chandelier, the wine, the balcony, or the pistol. Kill the double and the king goes to ground.
6. **NIGHT EXPRESS**: sleeping car train over the Alps, 1985. In a tunnel nobody hears anything, and whatever sticks out of the train is gone.
   The notebook has the timetable. Take the courier's case before the border.
7. **DEAD AIR**: television tower, 1989. The guards watch monitors, and a monitor shows only what is plugged into it.
   Record an empty corridor, play it to them, and keep a coup off the air at six.
8. **HIGH WATER**: a dam in the rains, 1983. The water is the lift: hand wheels raise and lower it, and it carries you up through the dam.
   Over four metres it drowns the prisoners in the cells.
9. **FLASHPOINT**: drilling rig in a gale, 1982. Gas moves through the rooms, and one shot in the wrong one sets it off.
   Send it where the guards are, make four charges safe, and leave with the crew.
10. **THE THIRD ACT**: opera in Venice at carnival, 1986. Being seen is no trouble, being out of place is.
    Dress for the room you are in, and get to the general before his boat comes.

An eleventh is hidden and being built (`docs/M11-CARGO.md`). More on each one: `docs/MISSIONS.md`.

NORMAL: four hits kill, one checkpoint, tips; slower guards, and the first alarms are only a search.
HARD: two hits kill, one checkpoint a mission, the dot is available.
EXPERT: one hit kills, no checkpoint, no dot, sharper guards, routines and who-is-who shuffled.
