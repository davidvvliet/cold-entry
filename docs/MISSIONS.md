# The missions

Maps are small and dense (roughly 35 x 45 m, two or three storeys), 8-15 minutes for someone who knows them, much longer the first time.

**Errands, in every mission:** when the player makes somebody go somewhere (a fuse, a telephone, a noise), another errand can come in between and wipe out the first one, and the player waits for a man who never comes. So never remember only that he was *sent*: as long as the reason lasts, look again each second whether anybody is on his way, and if not send him again, or the next man if he is dead or stays away, and let the player hear who goes (`wall()` in `m7/rules.ts`).

**Everything that moves gets its place when it is built**, not in the mission's first step. Until then it lies at the origin and is seen in every picture taken before the game runs: the helicopter's pool of light lay as a pale blue floor in the stair of Dead Air, and the gondola of The Third Act was the same fault on the same day.

**One hint in every place, in the world.** Only Normal has tips on the screen; on Hard and Expert the place itself has to say it. Walk the first three minutes as somebody who has not read the briefing, and look at a picture of each place: what does he see, and what does it tell him to do?
Where the answer is nothing, hang up what such a place really has: a door plate, the board of the evening, a slate with an order, a work rule. It says what is so, not what to do ("Nobody lets go of this line"), and it hangs in the light.
How: `hang` in `src/missions/hung.ts` (Venice has its own in `m10/signs.ts`). Papers and plates are drawn when the mission starts and lit like things that move, so neither geometry nor baked light changes. Look at them from where the player stands, in both pictures.

**Before the light of a new geometry is baked** it passes `npx tsx tools/checks/doubles.mts <mission>` (things in one another, floating lamps; read it, not everything it names is a fault) and `npx tsx tools/checks/run.mts <mission>`: stairs, headroom, rails, doors, ducts, cut-off floors, open edges, floors drawn upside down and gaps too narrow for the player, against the limits in `tools/checks/limits.mts`; what is meant to be otherwise stands there with its reason.

## 1. THE CHECK-IN  `m1_checkin`
Frankfurt, November 1984, 02:10, rain. The 14th floor of Halberg Treuhand, a private bank that launders for a weapons broker. Copy the client ledger; nobody may know until morning.

**The idea: the radio round.** Every 80 s the controller, Brandt, calls each guard. 1980s German sets use five-tone selective calling, so each man has his own little tune
(`selcall_1`..`selcall_5`). The called man's shoulder set plays his tune, he answers with a click (`radio_squelch`) and a mumble (`radio_chatter`). The player hears it if near him, or through any desk set (place three around the floor, plus the player's own once he has taken one).
A dead man does not answer. Brandt repeats the call after 5 s; 9 s after that, the alarm: "Control got no answer from Weiss."
- Take the radio off a body (F on the body once; dragging is the second F) and you can answer for him: press F with the notebook down within 4 s of *his* tune. You carry one radio at a time, tuned to that man. Answer the wrong tune and Brandt gets suspicious (second mistake: alarm).
- Or do all your killing inside one round's gap. Or silence Brandt first: then no calls come, and after one missed round the guards become wary and one walks to the control room to look. That is both a risk and a gift.
- The order of the round is fixed (Weiss, Kessler, Dorn, Ruhl, Adler) and pencilled on a duty sheet in the staff room (a `g.note` when read, with which tune belongs to whom written as rising/falling marks).
**Places:** start on the roof plant deck in the rain beside the air handling unit (watch the skyline: `window_city_night`); drop into the ducts. Open-plan typing pool with rows of desks and dead terminals; glass-walled meeting room; director's suite (wood panel, exec carpet, bar, painting, floor safe); archive with rolling shelves; staff kitchen; toilets; server/tape room (loud: masks footsteps and shots, cold blue light); control room (monitor wall, glass front, two men: Brandt and Hoff, who fetches coffee every other round); lift lobby in marble; goods lift down to the garage for the exit with two men and parked cars.
**Beats:** learn the tunes from the duct over the staff room -> ledger safe (hold 7 s, dial clicks audible 4 m; the combination is on the back of the director's desk photo, otherwise 25 s) -> photograph three pages (camera shutter) -> checkpoint -> the goods lift needs the key from Adler's belt or the hook in the control room -> garage: the exit barrier guard sits in a lit booth; a car arrives with its headlights on (moving light) while you are down there.
**Expert:** the calling order and the tunes are reshuffled each time; the round is 60 s.

## 2. THUNDER  `m2_thunder`
A mountain radar station above the tree line, October 1983, night, storm. Three days ago it found one of ours. Take it off the air before 04:00.

**The idea: your suppressor flooded in the river crossing and is ruined. Every shot is loud enough for the whole mountain.** But there is a storm.
Lightning turns night to day for half a second: outdoors every guard can see you (light layer via `flash:true` sun and `G.uFlash`, `g.playerLight` follows by itself). Then comes the thunder, and for about 3 s nobody hears anything (`g.masking`).
The delay between flash and thunder is the distance: 5 s at first, down to 1.5 s as the storm arrives overhead, then growing again. Count, then fire on the roll. Early or late and the whole post is awake.
- Inside the generator hall the diesels cover shots too, until you cut the power and take that cover away.
- Strikes come every 14-24 s, irregular but never without the flash first. `thunder_far` / `thunder_near`, with the sky lit to match.
**Goal:** wreck three cabinets, one in each building (radar hut under the turning dish; radio house with the barracks; generator hall), in any order, and kill Major Orlov, the signals officer, who sends a situation report every 4 minutes from the radio house (if a cabinet is down when he tries to send, he sends a runner to that building).
**Places:** goat path and wire (crawl a drainage culvert), motor pool with truck and jeep, sandbagged gate, dish on its concrete drum with a maintenance ladder and gantry, barracks with sleeping men in bunks (noise wakes them), canteen, cable trench linking buildings under steel grating (guards' boots overhead, rain falling through), watchtower with a sweeping searchlight, cliff edge with the rope home.
**Exit:** rope at the cliff; once the third cabinet dies the post goes dark and every torch comes out: cross 60 m in the storm.
**Expert:** strikes are rarer (20-34 s) and the runner always goes.

## 3. TWO SECONDS  `m3_embassy`
The Moravan embassy, London, May 1980s, day six of a siege, 03:00. Nine gunmen, eleven hostages in three rooms. The talking has failed.

**The idea: gunmen work in pairs and watch each other.** When one drops, his partner has the time it takes to understand (about 1.4 s Hard, 1.0 s Expert) before he turns his gun on the hostages. Two heads, one breath. Any alarm anywhere and every room begins.
- One hostage dead is a tragedy; two is a failed mission (Expert: one).
- **Clockwork:** the mains board is in the basement. You do not cut it; you clip a clockwork timer to it and choose 30, 60 or 90 s (each press adds 30). Then you must be in position when the house goes black. Darkness lasts 25 s before the emergency battery lamps come up red. In the dark the gunmen freeze, shout, and see nothing beyond 3 m, except two who have torches. You have one timer. Choose the room to spend it on.
- Each room is a different puzzle: (a) the telex room: two men face each other across a table; (b) the ballroom: a chandelier, a man on the balcony and one on the floor, hostages under the grand piano; dropping the chandelier takes one and blinds the other; (c) the ambassador's study: Karim, the leader, sits holding a hostage in front of him, back to a mirror; his partner paces past the window, in and out of his sight for 5 s at a time.
- Between the rooms: three roaming men who report to Karim by calling up the stairwell; a missing voice brings a search in 60 s.
**Places:** start on the roof beside the skylight, then dumb waiter, chimney flue and service ducts; servants' stair; basement kitchens with the mains board and a gunman asleep in a chair; grand marble staircase with barricades of furniture; cracked plaster, burned carpet, six days of plates and candles; police floodlights throwing window shapes across dark rooms from outside, a police helicopter now and then (masks sound).
**Exit:** when the last gunman is down, lead them out: walk to the front door and open it. White light.

## 4. ONE ROUND  `m4_pen`
Submarine pen Kovsk-9, January 1986. Commodore Varga boards at the end of the watch with the launch codes. You came in through the outfall and the sea took your magazines. **You have one cartridge, in the chamber.**

**The idea: a stealth level played with a gun you must not use.** Everything until the shot is ducts, darkness, hands, distraction and machinery.
- `pistol: { mags: [], chambered: true, suppressor: 'good', jams: 0 }`: the one round never fails. Everything about the kill does.
- Varga walks a long circuit: control cabin window (glass deflects: the pane must be broken or open first), gantry, crew mess, chapel corner with the ship's icon, the brow, then he boards and the boat casts off at 12:00 minutes. The bell gives the watches (`bell_church` at 4, 8 and 11 min) so the player can tell time.
- The boat's horn test masks a shot for 4 s; it always comes after the red lamp on the crane turns.
- Machines are weapons: a chain hoist holding a torpedo (hand release or shoot the shackle, but that costs your round), a steam valve that blinds the catwalk, the gantry crane's travelling load (step under it, or put someone under it), a flooded inspection pit that hides bodies, a grinder whose noise covers a takedown.
- Miss, or spend the round elsewhere, and it is not over: the torpedo hoist above the brow can still do it, once, if you get back up there before he boards.
**Places:** outfall tunnel (wet, black, one lamp), pump room, dry dock floor under the boat's hull, workshop with grinders and welders' flashes, two levels of catwalk grating (you see boots above and are seen from below), control cabin on stilts, the black submarine down the middle lit by sodium lamps, enormous dripping concrete vault.
**Exit:** back into the water at the outfall, or through the escape trunk of the boat itself for the bold.
**Expert:** his circuit order is shuffled and the horn sounds only twice.

## 5. THE WINTER KING  `m5_castle`
Schloss Eisenruh, December 1986, heavy snow. King Aurel, eleven years in exile, hosts the men who will pay for his return. By spring there will be a war. The Regiment was never here.

**The idea: there are two kings.** Aurel dines with a double. They dress alike and trade places. Work out which man is real, from habits, before you act.
- The tells (consistent, discoverable by watching or from the valet's diary): the real Aurel is left-handed (glass and pen), never lets anyone walk behind him, winds a pocket watch when alone, prays in the chapel on the half hour, and the wolfhound follows him, not the double. The double coughs, and drinks.
- Kill the double and the real king goes to ground in the crypt behind an iron door with four guards, and the house wakes: still winnable, much harder.
- Ways to do it, each needing preparation: the iron **chandelier** over the banquet table (weaken the winch in the gallery, then shoot the chain when the right man is seated); the **wine** (he alone drinks the '61: find it in the cellar, dose it, and see it carried up); the **balcony** where he smokes (loosen the balustrade, then make a noise behind him); the **chapel** confessional; or the plain pistol, and the noise and the body that go with it. It is a party: 'an accident' leaves the house calm, a shot body does not.
**Places:** start at the frozen lake below the walls in falling snow: footprints stay, and guards follow them (stay on the swept path, ice or rock, or walk back in your own track); boathouse and postern; kitchens (fires, copper pans, staff who will scream); wine cellar; great hall with vault, banquet for ten and an enormous fireplace throwing moving light (`flash:true` firelight); minstrels' gallery above it; library with a passage behind the shelves; chapel with stained glass and moonlight; royal bedchamber with four-poster and balcony; armoury; servants' crawlways and chimney flues as the 'vents' of a castle; battlements in the wind with two frozen sentries who warm their hands at a brazier.
**Period:** 1980s inside a medieval shell: electric torches on the walls, telephone wires stapled to stone, a satellite dish on the tower, snowmobiles and a black saloon in the court, guards in loden with submachine guns, a gramophone playing.
**Exit:** the cable car down the mountain, or the snowmobile, or back across the lake with whatever tracks you made.
**Expert:** which man wears the darker sash, who has which routine and where the diary is are shuffled; both men have learned each other's manners except two tells.

## 6. NIGHT EXPRESS  `m6_express`  (early version)
Sleeping car train 311 over the Alps, February 1985, 01:40, snow. The courier Rehm is carrying forty names over the border. The train does not stop before it. The paper plan is the comment at the top of `src/missions/m6/plan.ts`.

**The idea: the tunnels.** The notebook lists every tunnel with its second and its length, and the watch is above it. In a tunnel nobody hears a forced lock, a scuffle or a shot; but whatever sticks out past the train's outline is gone. On a roof or a footboard you die; lying on the bellows between two coaches, or in the pocket beside them, it passes over you. Whistle, portal lamp, coaches going dark one by one, pressure in the ears: in that order.
**Three ways:** swap the case for its double in the dining car's cloakroom while he eats; take it from the frame of his bed in a tunnel; let the last coach go and take it in the silence afterwards.
**His evening can be cut short:** the dining car's light hangs on a panel in the front vestibule of the kitchen coach. Without it there is half a minute of candles, then he goes to bed; the waiter comes to the panel.
**The empty saloon:** while he eats, nobody is in his coach. Whoever gets in then can loosen the ring his chain will go through, and then lift the telephone in the parlour: it rings in the dining car, nobody speaks, and he comes home. Behind the curtain in the corner of the bedroom one waits about a minute and a half. Kolb goes through the rooms first and stops at the curtain, one hears the two talk (and learns how the coach is uncoupled), the lamp goes out, Kolb looks in once. The case then comes away without key, noise or tunnel. Crouched and still with the notebook open, the minutes go by six times as fast.
**The chain by the bed:** while he sleeps it can be laid down link by link, five of them, each only while he breathes out. One hears him breathe. A link laid down between two breaths rings, and he stirs. He breathes slower on Normal than on Hard, faster on Expert, and now and then he holds his breath. In a tunnel nobody needs to listen.
**The air ducts:** in the coaches 3 and 6 a duct runs over the corridor from one end platform to the other, over the steward's seat and over Dressler and Fink. Its grilles hang above the inner doors of the platforms, and there is one each over the washroom and the last room. The only way past the guards that asks neither the timetable nor the lookout in the dome. Dressler comes out to smoke under the grille; between two cigarettes there are 24 seconds.
**When it is missed:** three men with torches walk the train from the tail to the engine and open every room that is not bolted. It ends when they have been through.
**While you wait:** after forty quiet seconds in one place something happens nearby, at most twice in a run (`chance.ts`): a signal at caution makes the train crawl for half a minute (kept for whoever stands outside with the case and has long to wait for a ramp), a passenger finds waltzes on his wireless, the cook drops a stack of plates and the waiter leaves his bar.
**Exit:** jump into the snow on a ramp, or step off the coach that was left behind (it rolls on for about 450 metres and stops where no hut, mast or tunnel is near). Who does not want to wait for a ramp pulls the guard's valve on the tail platform: after ten seconds the train crawls for a quarter of a minute, and Kolb is on his way. **The ending** (`ending.ts`): he lies in the snow and the red lamps go round the bend. **Expert:** the train is late by an unknown amount; the kilometre boards beside the line give the true time.
**For whoever builds on it:** the train stands still and `world.ts` moves everything else by one number, the distance run. `cull.ts` draws only the coach you are in and what its open doors show. `sway.ts` moves what hangs. `sky`, moon and station light come through one animated layer (`uFlash`); the realistic picture has its own, weaker moon (`REAL_MOON` in `world.ts`), so that the snow outside stays darker than a lamp-lit corridor. Nothing beside the line is part of the bake. After uncoupling `rules.ts` writes `scene.userData.apart`, and everything in front of `LOOSE_CUT` drives off by that number, in both pictures; people in those coaches are moved with it.

## 7. DEAD AIR  `m7_deadair`
The television tower of the Moravan capital, 9 March 1989, 05:10. At six General Straka reads out a coup from Studio 2, two hundred metres up, over the fog. It must not go out.

**The idea: the guards watch monitors, and a monitor only shows what is plugged into it.** Six cameras watch the corridors. In the apparatus room stand three tape recorders and a patch bay with labelled sockets. Record a quiet corridor, plug the tape into the guards' desks, and walk through while they look at an empty floor.
- The engineer shows the trick himself, because he wants to smoke on the ledge: the player lies under the raised floor and sees his hands at the cords through a grille beside the patch bay; a small monitor there shows what the last cord brings.
- The player makes his own opening: the breaker of the engineer's monitor wall is under the floor. When it goes dark he groans and walks to the fuses in the plant. Three times, on Expert once.
- What gives a tape away: the clock in the picture, the watchman who turns his key there and is not in it, a man who comes by twice, a loop that is too short. The officer stays on a picture that bothers him, the small red lamp on that camera stays lit, he gets up, telephones, and one man goes to look. Only after 3 doubts (Normal 4, Expert 2) is it the alarm. Whoever slips into a picture once has 8 s to get out of it again before it can count as the next one.
- A camera can be shot out and a corridor put in the dark. Both count as one doubt.
- Ways to do it: the **general** at his cigarette on the balcony, and then the only copy of his proclamation from the desk behind the balcony door, before his adjutant comes to look for him; the **announcer**, sick with nerves, at the washbasin; both **transmitters**, the cooling valve of the main one and the crystal of the reserve; or a **different tape** at six, the rehearsal locked in the archive cage, on recorder 3 with the switch clock set.
**Places:** cable shaft with a lamp niche that looks out over the city, and the crawl among the cables; transmitter hall, apparatus room, tape archive, plant; lobby with the officer's glass booth, guardroom, green room, make-up, control room, Studio 2, the director's office, washroom; the round restaurant with chairs on the tables; the aerial platform; an outside ledge and stair.
**Ways in and through:** the riser with crawls over both corridors, to a grille high in the transmitter hall and into the restaurant kitchen (no tape needed), the corridors behind a tape, the ledge and stair outside. The floor plates in the archive cage and in the transmitter hall open only from above and lead back into the crawl.
**Exit:** down the window cleaners' rope from the platform, into the fog. **Alarm:** they go on the air early.
**Six o'clock:** the guests' television in the restaurant shows what the station sends. During the mission that is the test card, and snow as soon as both transmitters are dead. After the rope comes one last look (`m7/six.ts`): the men who are still alive stand before it and see the general losing his temper, snow, his empty desk, or him alone beside an empty chair.
**Expert:** every recorder records once; the rounds begin anywhere.

## 8. HIGH WATER  `m8_highwater`  (early version)
The dam of Agua Honda, republic of Valcora (invented), August 1983, 22:40, the rains. Colonel Obando has a power station, a private army and five prisoners below the waterline. The paper plan is the comment at the top of `src/missions/m8/plan.ts`.

**The idea: the water is the lift.** Everything inside the dam is one vessel with one level, and every gauge shows it. Marks 0, 3, 7, 11. Each hand wheel moves the water between two of them. At 0 the drain gallery is dry and the cells can be opened. At 3 the shaft lifts you to a crawlway. At 7 the generator drowns, and the hall is dark for good. At 11 you come up through the floor of the gatehouse. Guards climb before the water; whoever is too slow drowns.
**The price:** over 4 metres the cells fill. The first turn that would do it only warns; the second does it. Every turn shows on the board in the control room, and the engineer sends his runner to look.
**Under water** nobody sees or hears you. Stand straight to float, crouch to dive and swim where you look. Breath is all you have: heartbeat and darkness tell how much. Surfacing with empty lungs is loud.
**Ways to the colonel:** on his veranda, from the lake; or let the lake down with the lever in the gatehouse: the drowned church stands dry, he goes to see it, and the lever lets the lake back in.
**Exit:** both gates open, the launch floats on the apron, down the spillway. **Expert:** the rain closes the low levels one after another (4, 7 and 11 minutes).
**For whoever builds on it:** `water.ts` owns every surface (`planes`) and the shape of the vessel at any height is cut from the volumes, so a new room below y 12 inside the dam floods by itself. `pour.ts` draws moving water, the wet edge and the light on the bottom. `people.ts` holds one round for each level per man. The robot `levels` proves that no level is a dead end.

## 9. FLASHPOINT  `m9_flashpoint`
Drilling rig Harrow Deep, North Sea, 19 November 1982, 02:40, a full gale. Eight men have wired the rig and want it seen from three countries. The crew is locked in the cinema. The paper plan (decks, gas, men, ways) is the comment at the top of `src/missions/m9/plan.ts`.

**The idea: gas.** The well leaks, and every room holds an amount of gas from 0 to 1 (`gas.ts`). It comes up with the mud into the shaker room and moves on through doors, louvres and fans. From 0.35 on a shot in it or into it, or a lamp shot to pieces, sets it off, and with it every joined room that has gas. That goes for them too: in gas they do not fire, and they walk out to clean air and come back when it has thinned.
**How he sees it:** old safety lamps hang in the rooms, a yellow flame is clean air, a blue one is gas; the detector on his belt rattles; haze, ribbons at the louvres and a painted board with lamps.
**What moves it:** in the fan room the extract fan and the air intake (sea or mud pits); in the duct above it the damper (quarters or control room); the degasser valve by the shakers shuts the gas off; the flare valve at the end of the boom makes the decks dark and sends all the gas into the rig.
**Goal:** four charges (blowout preventer, mud pump, fuel tank, derrick), the leads off the detonator in the control room, the crew out of the cinema through the chained steel door; in any order.
**Two ways:** from below, by landing, spider deck, air trunk, fan room and duct, with the gas driving the men out of the rooms over him (the guide on Normal); or from above, by the drill floor and the derrick, then down the derrickman's escape line to the helideck.
**Alarm:** Maddern goes to the box. After 60 s (Normal 90, Expert 45) he pushes the handle, unless the leads are off or all four charges are safe. He does not push it while there is gas around him.
**Exit:** the lifeboat on the east side of the weather deck, with the crew.
**Expert:** between five and seven minutes the wind goes round to the east, and rooms that were clean are not any more. The flare swings for a minute before.
**For whoever builds on it:** gas is a game rule, no physics. `ways()` lists what is joined to what and how fast, `flow()` how each room airs; a new room needs its box in `ROOMS`, a draught, and a way.

## 10. THE THIRD ACT  `m10_thirdact`
Teatro San Zenobio, Venice, carnival, 11 February 1986, 22:59. General Sarkany sold the lists of the network in Moravan. He sits in box 14 with six guards; at ten past eleven his boat leaves.

**The idea: to be seen is not the trouble, to be out of place is.** Clothes, place and behaviour have to fit (`m10/belong.ts`). If they do, nobody reacts, however close. If not, a guard asks first, then he comes for the man in these clothes, then he shoots. Changing out of sight makes them lose him.

| Clothes | Lie in | Belong in | Known by |
|---|---|---|---|
| overall | water gate | behind the scenes, from the trap room to the gridiron | Bassan, foreman with a hat |
| tails | band room | orchestra rooms and pit; the bar in the interval | Corti, inspector of the orchestra |
| waiter's jacket | pantry | pantry, foyer, cloakroom, salon, box corridor; a box with a tray | Orsini, the maitre |
| cloak and mask | cloakroom, wardrobe | front of house; everywhere during the masked ball | the Contessa |

**The clock** (`CUE` in `m10/plan.ts`): interval, storm, blackout, aria, change of scene, masked ball, the tenor's shot, trap, curtain, bows. The orchestra plays what the act is at, a loudspeaker behind the scenes counts down to the shot, and the stage manager's book says when everything happens. Nobody waits idle: a seat moves the evening on to the next cue, or to the ball once the pistol is loaded.
**Ways:** live rounds among the tenor's blanks, or straight into his pistol; the gilded sun over the throne; drops in the champagne; one shot from above the chandelier in the thunder or the applause; bare hands, with his shadow called to the telephone. On the side: the second list in his overcoat, and what is said in box 14.
**Exit:** the gondola at the water gate, or a bow with the chorus.
**Expert:** every costume works once.
**The thunder sheet** in the west wing: shaken on the cue it makes the thunder longer, and nobody hears a thing; at any other time it brings everybody behind the scenes, and who is seen at it is out of place.
**Robots:** `pistol`, `bow`, `list`, `sun`, `shot`, `drink`, `hands`, `load`, `guest`, `below`.

## 11. CABIN ALTITUDE  `m11_cabin`  (built, still in `HIDDEN`)
Halden HM-60 "Drayman" on the way from Drosk to Skarvoy, 7,600 m, 3 February 1988, 01:12. A crate in the bay holds the one machine that reads the cipher. It goes out over the ramp while she circles over a frozen lake.

**The idea: height is a number in every section.** Under 3,500 m people are as usual, above it they tire, above 5,500 m they need a mask on four metres of hose, or they fall asleep. A door moves only when the air on both sides is nearly the same (`m11/air.ts`, numbers in `m11/plan.ts`).

| He turns | It does |
|---|---|
| red wheel | lets air out of that half: the men go to their hoses, a bell rings if the middle door is up |
| green wheel | pumps it back in |
| tap at a socket | whoever hangs on that hose falls asleep |
| call button under the floor | everybody awake in the bay goes forward to answer |
| fuse in the crawl on top | the engineer does not see that the ramp is down |

**The clock:** a round of 145 s, 100 of them over the lake. Let go over the forest and the crate is lost.
**Ways:** both halves climb (`quiet`); the middle door down behind the men (`split`); Orban at the end of his hose (`choke`); his air shut off (`sleep`); through the crawl on top (`above`).
**Exit:** after the crate with the parachute from the wheel well, pulled at 800 m; or everything back as it was, and the landing in the well.
**Expert:** fewer rounds over the lake, and the frozen valve is believed for a shorter time.
**To begin later:** `?auto=m11_cabin&at=crate` and `&at=ramp`. All measurements and reasons: `docs/M11-CARGO.md`.
