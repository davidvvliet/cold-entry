# 11. CABIN ALTITUDE (design; the shell of the real aircraft stands, the mission is in no menu)

Four-engined freighter over the northern mountains, 3 February 1988, 01:12, four hours after full moon.
**Line:** "Every section of this aircraft has its own height. You can change it."

## What he has to do
The army of Moravan has built one machine that reads our cipher. It weighs two tonnes, stands in a crate, and flies tonight from Drosk to Skarvoy, where a railway takes it into a mountain. Nobody will see it again.

- **Goal:** the crate goes out over the ramp while the aircraft crosses the frozen lake Innervatn. Our people wait on the ice. The lake lasts 50 seconds.
- **Then:** off the aircraft himself.
- **Why only in flight:** at Drosk it stood in a barracks, at Skarvoy it stands under rock. In between it is alone for two hours with eleven people and a door that opens downwards.
- **Aboard:** at Drosk the aircraft waits at the end of the runway for its engines to warm. He climbs the main leg into the left wheel well. Forty playable seconds, until the wheels fold in beside him. Cut to 01:12, high up, a hatch in front of him.
- **Off:** behind the crate, by parachute; or he stays in the wheel well until Skarvoy and walks away across a dark field. His parachute hangs in the well: he has to come back for it. See "The end".

## The one idea: height is a number in every section
The aircraft flies at 7,600 m. Each section is kept at a height of its own, shown on dials beside every door and on his wrist. A valve lets a section climb or sink. The number does three things at once.

| Section at | People | Sound | Doors |
|---|---|---|---|
| under 3,500 m | normal | carries as usual | open |
| 3,500 to 5,500 | tired: sit down, yawn, look around less | three quarters | open slowly, with a hiss |
| over 5,500 | mask on. On a wall socket with 4 m of hose, or walking with a bottle for 8 minutes | half | held shut by the difference; equal again, they open |
| over 5,500, no mask | asleep after 4 minutes, 2 if he works; wakes when the air returns, dies if it does not | | |

The player has a bottle for 12 minutes and can refill it at any socket. A man on a hose is a man on a lead: whoever counts the metres walks past him. *(25,000 ft gives a resting man about 3 to 5 minutes; the game says 4.)*

Flashpoint and High Water also keep a number per room. The difference has to be felt: there it drives people out or lifts him; here it **ties people down, locks doors and makes the place quieter**. If the first grey map does not feel different, the idea is not good enough.

## The aircraft: Halden HM-60 "Drayman"
Invented type, late 1950s, four turboprops, high wing, tall nose with the flight deck on top, a spine fairing along the back. Operator Corvane Air Freight, grey, orange tail band, registration MV-KTD. Length 44 m, span 50 m, body 5.6 m across, 95 t tonight. +X is the tail, y = 0 the hold floor.

**Drawn in true measure:** `npx tsx tools/m11-plan.ts <folder>` writes four sheets (side, three decks, five cross sections, the end) from the measurements the map itself uses; `tools/m11-sight.ts` counts the long looks. The coordinator sees them before anything is built.

What true measure changed:
- A round body of 5.6 m cannot hold keel crawl, bay and spine crawl. It carries a keel 1.3 m wide below and a spine on top; the forward body has a second, narrower lobe for the flight deck. Height over all 6.4 m, without the fin.
- The spine crawl ran through the wing box. It climbs over it (x 17.4-21.1) and is only 0.62 m high there: he lies flat (`player.flat`).
- The walls of the bay lean inward from 3.0 m up: 4.2 m wide at the floor, 3.4 m at the ceiling.
- The wheel wells stand outside the body in blisters, 2.25 to 3.55 m from the middle. A crawl of 1.8 m leads to each from the keel, at x 23.
- The keel floor lies at y -1.25, as built and played.

What building it changed (the sheets show it as built):
- **Stair.** Nothing steeper than 45° can be walked, so it is 2.6 m long. The airlock is x 7.75-11.2 and the flight deck ends at x 7.6. The upper lobe has a radius of 2.6 m instead of 2.35, for his head on the stair.
- **Wells.** Wheels at x 19.0 and 21.0; before, the crawl at x 23 ended in a tyre. The well is 1.84 m high, so he can stand. He hides behind the rear tyre, x 22.2.
- **Ramp.** Hinge at x 35.2, 4.3 m long; at x 34 it cut through the tail grille.
- **Drain tank** at x 27.0-28.4 fills the crawl. The way round it is on the left; the red pipe runs on the right.
- **Down from the spine** by rungs over the rear door, x 32.3. The free fall of 3.8 m kills.
- **Air plant** (x 4.6-9.9, under the flight deck) is a room, with a door to the bay and a grille from the crawl.
- **Steel cradles** with skids, one per load, bolted to an aluminium pallet and open below. Same measures as the old feet.
- `tools/m11-ways.ts` walks nine ways through all of it with the player's own body.

| Place | Metres | Height kept at | What it is |
|---|---|---|---|
| Flight deck | x 3-7.6, 4.4 wide, 2.0 high | 2,400 | three seats and a map table; the engineer's panel with the dials |
| Crew rest | x 7.75-12.95, 2.0 high | 2,400 | four bunks, galley, toilet, a card table; hatch into the spine |
| Airlock | x 7.75-11.2, two doors | between | stair down; one door opens only when the other is shut |
| Cargo bay | x 10-33, 4.2 wide | 2,400, can rise | six loads on a rail, 2.0 m wide, a walkway of 1.1 m on each side |
| Keel crawl | under the bay, x 6-33, shutters under both doors | as the half above it | cables, drain valves, floor grilles between the loads, hatches to both wells |
| Spine crawl | over the bay, x 13-33 | as the half below it | control rods that move, grilles down; narrow at the wing box |
| Ramp well | x 33-39.5 | 7,600 | behind the rear pressure door (RD, 3.0 x 2.9): ice, two red lamps, the ramp |
| Wheel wells | 6 x 1.3 x 1.84 | 7,600 | warm tyres, frost, a strip of moonlight along the door |

Loads, by the middle of each: P1 x 11.5 a spare engine; P2 x 15 field telephones; P3 x 19 the escort's cabin on a pallet, 2.1 high (heater, two bunks, window); P4 x 23.3 the cooling plant; **P5 x 26.6 the machine**; P6 x 30.6 sand, 2.2 t, "to keep the tail down". Under P6 (x 28.8-32.6) the floor is a mat of steel balls, where a load can be turned aside by hand. The sand lies on a pallet only 1.0 m wide and 0.65 m high, with its sheet over hoops as high as the crate. A second load of 2 m did not work: the crate could not get back to the middle before the rear door. Turned to the right wall the sand leaves the rail free by 0.10 m and shuts the right walkway.

**Long looks.** With the middle door up one sees 22.5 m along both walkways: 10,716 pairs of standing places over 12 m apart see each other. A cloth beside the loads at x 16.85 and 24.3, on both sides, leaves 50, none over 13.8 m. It stops the eye and nobody has to stop for it. With the rear door up, looks of up to 18.6 m out over the ramp remain, on purpose.

## What makes it play like no other
- **Engines.** The noise follows the power: climb covers a run, cruise covers a walk, in the descent one hears a buckle. The flight plan in the notebook says when the power changes.
- **Rough air.** Two stretches. The seat belt lamp comes on, everybody holds on or sits, chains clank and cover him. Loose loads roll. Standing without a grip he stumbles and is heard.
- **Weight and balance.** Nobody notices one man. Two tonnes going aft they do: the trim wheel between the pilots starts to turn by itself, and the engineer looks up. Whatever goes out has to be replaced, explained or timed.
- **Three lamps in the cockpit** tell on him: hold height, RAMP UNLOCKED, trim. The lamp has a fuse in the spine. The trim has the sand or the clock. The height has an excuse: the hold valve of the Drayman freezes in every winter, the crew knows it, and Paszek only says "masks on back there" and sends Jansa when the air is smooth again. The rear pressure door opens only when the hold is as high as the ramp well, so that excuse is needed once, and it holds for about four minutes.
- **Cold and light.** Four light sections, white when Nygaard walks, otherwise red. Below -20 °C every handle takes half as long again.
- **Shooting** makes a hole. It whistles, and the section climbs slowly: a bullet is also a valve. A window goes at once. The escort knows this and does not like to fire forward.

- **What a man short of air looks like,** to be read from ten metres without a dial. Everybody in a mask has a yellow breathing bag on his chest. *Awake:* upright, the bag fills every four seconds. *Going:* the head sinks and jerks up again, he sways, the bag flutters, small and quick. *Asleep:* he sits, chin on his chest, the bag swells slowly, every eight seconds. *Waking:* the head comes up first.
- **One thing at a time.** The first three minutes teach only the number: one valve, one man on a hose. Until 3:00 the engines run evenly and Orban stays in his cabin. The trim comes only when the first load moves.

**The evening** (mission time; about 14 minutes when played well)

| | |
|---|---|
| 0:00 | climbing, full power, loud |
| 4:00 | level, power back; masks are checked, Nygaard starts his first round |
| 6:30-7:50 | rough air |
| 10:40-11:20 | rough air again. The captain slows down. **Only now is the ramp allowed to open** |
| 11:40-12:30 | the lake |
| 13:00 | power up |
| 15:00 | descent, nearly quiet |
| 19:00 | wheels down at Skarvoy |

## People
| Who | Where, habit |
|---|---|
| Arvay, captain | left seat; slows down in rough air, always, and swears by it |
| Ulven, co-pilot | right seat, awake; sees whoever comes onto the flight deck |
| Paszek, engineer | the panel. Reads his dials every 40 s from left to right; taps the one he distrusts. Telephones before he sends anybody |
| Ekdal, navigator | map table, back to the door; at 9:00 takes a star sight through the roof and leaves his chart alone |
| Nygaard, loadmaster | hold, every 4 minutes, torch: checks each chain with his boot, counts the six loads by their tarpaulins, signs the slip |
| Jansa, mechanic | in the galley until something is wrong; then he crawls, keel first, with a bottle |
| Major Tessin | crew rest, writes; telephones the hold every 5 minutes and expects a word back |
| Hadek | walks the left side of the hold, 60 s; warms his hands at P4 |
| Orban | sits in P3 at the window; on a hose as soon as the hold climbs |
| Yelin | rear pressure door, on a crate; airsick, in rough air his head is down |
| Wirth, technician | sleeps beside her machine, unarmed. If its fans stop, she wakes at once |

## Three ways through
1. **Below.** Well, keel crawl, floor grilles between the loads. Slow, boots overhead, Jansa may come the other way. Ends under P5 beside Wirth.
2. **Through the hold.** Side to side between the loads, in step with Nygaard's lamps. Quickest, and the only way past the sockets that decide who can walk where.
3. **Above.** Up the stair, across the crew rest while Tessin writes, through the spine. It passes the fuse of the ramp lamp and looks down on everything; it also starts between Tessin and Jansa.

**By force:** let the hold climb and deal with the men on their hoses one by one. It works, it is tight, and nobody believes in a frozen valve for long.

## Two clever ways to win unseen
- **The sand.** Turn the sand aside on the ball mat in the first rough air. In the second, freeze the valve: the hold climbs, Hadek, Orban and Wirth go into the escort's cabin, which has its own air, and Yelin hangs on his hose with his head down. At the lake the crate goes, and the sand is winched into its place under the same tarpaulin. The trim wheel returns, Nygaard counts five tarpaulins and the empty mat, and he has changed the slip: no sand tonight. At Skarvoy they unload a pallet of sand with great care.
- **The procedure.** The loadmaster's book says what a crew does about fire in a load: masks, air out, throw it off. So the cooling plant smokes at the right minute, and they do all the work themselves, with their own ramp and their own lamps. He only chooses the minute. Too early, and it lies in the forest.

*Expert:* the wind is not the one in the flight plan. Ekdal's chart has the true time of the lake. *Normal:* a second lake at 13:40, and the captain stays slow until then.

## When the alarm goes
Tessin takes the telephone; white light, masks on, airlock shut. Two men stand at the crate, Jansa searches the keel, Nygaard the spine. Before 8:00 they search for two minutes, stay on course and remain awake afterwards. Later than that Arvay turns away and goes down: 90 seconds are left in which the lake can still be reached. The descent takes the engine noise, and his thin air, away. Still possible: the emergency handle in the ramp well drops the ramp without power. If the lake is gone he can only wreck the machine and jump: the mission is lost, and the text says why.

## The end
He must see it go. Everything before this happens in a tube with red lamps; now one end of it opens.

1. **The ramp comes down.** Frost, roar, and a strip of moonlight that grows over the rollers until the red has lost. It is the only blue light of the night. The captain has slowed down, the nose is up, and the crate wants to go.
2. **It goes.** He hooks his own strap to the rail and pulls the release at the right wall. For a second nothing gives. Then two tonnes roll by at arm's length, tip over the edge, and the floor jumps.
3. **He sees where it falls.** After five seconds a crate is a few pixels, so it carries a small orange streamer and a lamp that blinks once a second. It gets smaller and smaller, into the only hole in the clouds. Down there is a white lake, and on it six fires in a row: our people. For twenty seconds nothing is asked of him.
4. **Then he chooses.**
   - **Jump.** Only with the parachute from the left well. Whoever has none learns it before the drop: the empty hook in the well, and his own hand going to his shoulder at the ramp. He has to have fetched it, and with it on his back he does not fit over the wing box. The number that stood on other people's dials all night is now his own, on his wrist, and it runs: 7,600, 5,000, white cloud at 3,000, the lake. Nothing on the screen says when. A red mark on the dial is at 800 m: there he pulls. Below him three orange canopies open over the crate. About 40 seconds; the cloud hides the cut that shortens a real fall of some 100. Too late and he is hurt or dead, too early and the wind takes him off the ice.
   - **Stay.** He shuts the ramp, turns the sand onto the empty place, lets every section down to 2,400 m and crawls back to the tyre. All the dials fall together and the men wake. The wheels fold out beside him with a strip of dawn. At Skarvoy he drops off the leg while the aircraft rolls, and from the dark field he sees them unload a pallet of sand with great care.
5. Who jumps saw it land. Who stays was never there. The last page says which.
6. Who stays has until the landing. When the rounds over the lake are used up the captain says so: about five minutes, then two. Whoever is not back in the well by then lands with her and is found.

**Cheapest first:** steps 1 to 3 need a sky, a sheet of clouds with one hole, and a lake seen through it; no ground. The jump uses the same three and one dial. Staying uses the well that exists anyway, and one short field.

## What we have, what is new
**We have:** the world passing by, a view that rolls, swinging lamps and straps (Night Express); a number per room, joined by doors, with people who leave and come back, and men's paths swapped while the mission runs, for a load that blocks a walkway (Flashpoint); heavy things that fall when released (One Round, The Winter King); noise cover by place and time, light by section, crawl ways, irons and grilles (all).

| New | Risk |
|---|---|
| Player moves a two-tonne load: rail, ball mat, winch; collision, sight, light and people's paths follow it | **high.** Nothing in the game does this. Kept to fixed places (six on the rail, two on the mat), never free pushing |
| Mask, hose, sleep and waking for people, with models and animation | **high** for looks, medium for rules. Guards must stay readable in a mask |
| Doors held shut by pressure; saving in the middle of it | medium: player or robot can lock himself in. Every section needs a valve on both sides |
| Open ramp at night: clouds, moonlit mountains and a lake from above, in both looks | medium to high, mostly the realistic one |
| One long room with grilles above and below | medium: much is visible at once. The loads must hide it from the renderer too |
| Fairness | medium: three lamps, a clock and a number per section are a lot. Normal has to introduce them one at a time |

**Begin with** a grey hold, two sections, Hadek and Orban, one valve and one movable load, and a robot that wins it. If hose and load are not good there, only a small map is lost.

## What the grey map said
`src/missions/m11_cabin.ts`: a cargo bay in two halves with a door between them, the tail, Hadek and Orban, five sockets, one load. Only at `?auto=m11_cabin` on the development server. Measured by robots with `tools/m11-check.ts`, looked at in a browser with real keys by `tools/m11-keys.mjs`; no person has played it yet.

### First round: one section, one valve
| Question | Answer |
|---|---|
| Does the number change the place? | Yes. With both men free he was found on 9 of 10 spots, on their hoses on 3 of 10. |
| Does the beat matter? | Only since a man on a hose who hears something pulls the plug, takes a bottle and comes to look. **Keep that rule.** |
| What was weak? | Turn a wheel, wait 40 to 60 s, act. And once the valve was open nobody could disturb him. |

### Second round: the rules that came out of it
- **The rule is seen first.** The mission begins behind the crate with a stuck valve: the bell, Hadek runs to the socket, plugs in, walks towards the player, and the hose stops him. Nobody has to choose it, and it explains the bell for the rest of the night.
- **Four heights** in each half: 1,200, 2,400, 4,500 and 7,600 m. One turn of the red wheel is one step up, one of the green wheel one step down. 4,500 m is a state of its own: tired men who sit down, hear badly, and wear no mask.
- **Five sockets, and men who change them** every quarter to three quarters of a minute. Between two sockets they walk without air. Whoever finds one tap shut turns back; after the second he takes a bottle and is free. Greed is punished.
- **The excuse of the frozen valve runs out**, and then somebody comes to look. The second time it is shorter.
- **Air on the move is loud.** The minute of the climb is the minute for loud work: chains, crate.
- **The middle door is the reason to lower one half while the other climbs.** Thick air forward keeps the bell silent and holds the door shut, and the aft half alone climbs faster. The price: the men forward hear better, look through the window, and telephone when the door stays stuck.
- **Loads stand half a metre off the floor** (feet then, steel cradles now). From an open hole in the floor he sees boots go by, and nobody sees him. Without that gap every wait under the floor was blind.
- **No numbers on the screen in the real mission.** The line at the top left is for the trial only. What replaces it: the altimeter and the needle of the bottle on his left wrist (the key for a look at the weapon), paper and straps that go to the valve, mist, frost, ears that close, and his own breath in the mask.

**Measured** (12 evenings for each way and level; won / not noticed once / share of the time in which he neither moves nor watches a man he must avoid):

| Way | Normal | Hard | Expert | Hard, looking at nobody |
|---|---|---|---|---|
| quiet: both halves climb | 12 / 6 / 20 % | 12 / 7 / 18 % | 10 / 9 / 12 % | 1 won |
| split: middle door down | 12 / 11 / 26 % | 12 / 5 / 24 % | 8 / 0 / 23 % | 3 won |
| choke: Orban at the end of his hose | 12 / 12 / 28 % | 12 / 9 / 30 % | 10 / 1 / 27 % | 0 won |
| sleep: Orban's air shut off | 12 / 12 / 27 % | 11 / 11 / 27 % | 9 / 8 / 26 % | 0 won |

- **The danger is real:** on Hard the robots that watch win 47 of 48, the ones that look at nobody 4 of 48.
- **Waiting** is under a quarter on the quiet way at every level and on split from Hard up. Choke and sleep stay at 26 to 30 %, nearly all of it for the moment when Orban stands with his back turned (25 to 35 s).
- **The beat of the propellers no longer matters.** Robots that ignore it win 46 of 48. The air on the move covers the crate already. Either the beat goes, or the last push has to happen in still air.
- **No dead ends:** 40,936 states, all of them can still be won; 52 places at doors tried in the map, none without a way. 44 saves loaded; one differs by 0.30 m, because he was falling through a hole when it was made.
- **Split on Expert** is long (up to eleven minutes) and never went unnoticed.

**Sound, measured in the browser:** engines and hiss lie at about -30 dB, the bell 3 to 4 dB over them. At first both drowned it. Loops that begin before the first click have no sound device and stay dumb, so the mission begins them again.

### Third round: what a hand on the keys changed
The coordinator played the second round with real keys: won at 4:02, noticed once. "The idea carries a mission." What changed after it:
- **The first look.** He stands in the open floor grille aft, eyes just over the floor, hands empty. Hadek has his back turned, the bell rings, he runs to the socket, plugs in, goes back to his list, and at second 12 the hose stops him in front of the player. At second 23 he walks off forward.
- **The hose** is one tube, thick as a wrist and yellow, coiled while it is loose. At its end it is a straight line that trembles; he is jerked back, turns to it, and a hand goes to the mask.
- **An open hole does not swallow a walking man.** Crouching or the use key takes him down.
- **Two tonnes.** The pistol goes away by itself, both palms lie on the wood, nothing gives for half a second, and the eyes sink with every step. To pull it there is a strap across each end, and he holds that in both fists.
- **Hadek is heard before he is seen:** breath through the valve every three to four seconds, up to 13 m, and the hose dragging over the plate.
- **Hints** are one sentence. The wrist altimeter is named once, at the first bell.
- **The beat of the propellers is gone,** here and in the plan above.
- **A fault found on the way:** men cut straight through the crate, because the path was straightened over cells that had been shut. Any map that shuts cells of the path net while it runs has to lower their `room` as well.

**Measured** (won of 12, Expert of 24 / not noticed once / only waiting):

| Way | Normal | Hard | Expert |
|---|---|---|---|
| quiet | 11 / 5 / 19 % | 12 / 3 / 21 % | 15 of 24 / 4 / 19 % |
| split | 11 / 11 / 25 % | 7 / 3 / 23 % | 20 of 24 / 0 / 27 % |
| choke | 12 / 12 / 30 % | 10 / 3 / 34 % | 13 of 24 / 1 / 31 % |
| sleep | 12 / 12 / 31 % | 12 / 11 / 31 % | 15 of 24 / 4 / 26 % |

Expert became harder: 63 of 96, after 36 of 48 in the second round. On Hard, 41 of 48 after 47. Four of the five lost evenings on split are one case: the robot finds no moment for the middle door, changes to the quiet way, and is at the rear wheel when Hadek walks up. Hard was measured with the finished version, Normal and Expert before the last changes to hands and to Hadek's first minute.

**Ordered for the real map:** the bell waits for him. It rings when he looks out of any grille from which Hadek and a socket can be seen, at the latest when he comes up into the bay. Hard has to be won in 90 % or more on each way, Expert in 75 % or more by robots that watch; waiting on choke under 30 % on Hard.

**Traps for the real map:** no grille on the rail of the loads. No seat or tap within reach of a door handle: a body that falls there cannot be taken hold of. Whoever opens the valve before he lowers the middle door calls the men aft, and never gets them forward again.

## What people, air and loads changed (steps b to e)
Built and running; what differs from the plan above, and why.

| Plan | Built | Reason |
|---|---|---|
| One lake at 11:40, the captain slow only at 10:40 | A loop of 145 s: smooth 20, turn 10, rough 15, lake 100. He circles over Innervatn until the runway at Skarvoy is free. Easy 99 passes, Hard 7, Expert 6 (with 4 the clock beat the robots, not the men), then he flies on | One clock for everybody made good players wait. The number of passes keeps the pressure |
| The ramp opens only in the slow stretch | It opens as soon as the rear door is up. Over the forest the crate can be released too, and the mission is lost | The player decides, and learns from the text |
| Excuse of the frozen valve holds about four minutes | 600 / 250 / 235 s (Easy, Hard, Expert), the second time 300 / 130 / 130 s. Before he goes into thin air Jansa puts on mask and bottle at a locker, 12 to 16 s | Jansa now comes the whole way down from the galley. On Easy, Orban leaves his cabin a minute later than on Hard, so the way past the sleeping man takes 600 s there: with 320 s the easier level was the harder one (4 of 8 against 14 of 14) |
| Sick man only in rough air | Yelin's head is down in a rhythm, and he has a socket of his own, f, beside the rear door | He is the last man between the player and the ramp, and has to be readable |
| Stair with two doors | Works as a lock: one door at a time, both close by themselves, the crew obeys it too | The rule can be seen before he needs it |
| Crawls to the wheel wells | Pressure chambers with two hatches each | The well is at 7,600 m. A single hatch would empty the crawl |
| Nygaard counts loads | He also ties a loose chain again, and goes upstairs when the air is thin | Chains undone too early have a price |

- **The clock is said aloud.** After every pass the captain tells the hold over the loudspeaker why they still circle and how many rounds are left: the plough stuck in a drift, the plough moving again, half the runway clear, the last round. After an alarm he announces the last round at once.
- **The flight crew are airmen:** shirt-sleeves, headsets, bare faces, hands on the yokes. Their masks hang ready on the hose beside them and go on when the air thins.
- **A man tries a dead socket again** after about 45 s if he has no other one. Without that, a tap opened again was never found.
- **No numbers on the screen.** The old line at the top left appears only with `&air=1`. The wrist comes up by itself on the way into thin air, and when the needle of the bottle enters the red (150 s left) and near its end (45 s).
- **Three lamps** at the engineer's panel: height, RAMP UNLOCKED, TRIM. Paszek reads them every 32 to 55 s, taps a lamp that has only just come on for ten seconds before he believes it, and sends Jansa. The fuse for the ramp lamp is in the spine at x 22.7.
- **Killing one of the three who fly** ends the mission. If the crew rest itself climbs (its hatch to the spine left open), the masks fall out up there and Paszek sets both halves back to 2,400 m.
- **Jump:** only with the parachute from the left well, and not before five seconds after the crate, so that he sees it go. With the pack on his back he does not fit over the wing box, and is told so there. Pulled between 240 and 2,600 m over the lake he is home; below 450 m the text mentions his ankle.
- **Two ways, two endings.** The parachute does not fit over the wing, and the fuse of the ramp lamp lies beyond it. So whoever goes above can stay unseen, and whoever goes through the hold can jump. Without the fuse Paszek reads RAMP UNLOCKED within 40 s and Jansa stands before the middle door about 35 s after the ramp came down: enough to jump, too little to put the sand in place.
- **Stay:** ramp up, sand on the place of the crate, rear door down, both halves at their old height, back in the well.

### Sides, and what the robots taught
- **Left and right:** player texts mean left and right as seen facing the tail, as he stands when he works. The map's −z is the aircraft's right side seen towards the nose; the captain sits at z +0.66.
- **A dead tap works on a round, too.** Orban goes to and fro between sockets b and d only. With no air on d, beside the crate, he turns back and stays forward on b. This is the best move of the quiet way.
- **A man on a hose keeps time:** b 50 s, d 22 s, a 22 s, c 15 s. To shut a tap one has to be unseen for six seconds. To choke him, he must have his back turned and Hadek must be settled on a hose.
- **Between crate and sand is a trap** as soon as Orban is due on d: he stops right beside it. Move the sand when both have just gone forward.
- **Beside the crate he has to crouch:** the cooling plant (1.45 m) hides a crouched man from the fore half. Upright he is seen over it.
- **His shadow counts** at an open grille: with his head in the light of a lamp it falls on the floor, and a man who sees it comes.

### After the drop, the way above, and the light

- **An open rear door is a crew's ordinary trouble.** If the aft half does not come down after the drop, the engineer sends Jansa with bottle and mask: ramp up, rear door shut, then both halves down. Where the air holds the middle door before him, the engineer lets the fore half climb until it moves. Whoever left the door open sees him come. An alarm follows only if he sees the player or finds the place of the crate empty.
- **The way above has a means of its own.** In the crawl over the middle door: a red bleed valve (aft half one step up), a hand crank with a pawl (the middle door down, and it stays down), a green feed cock (fore half one step down, which stops the bell). All slow and heard six metres away. Whoever of the crew then needs the door has to send a man up to knock the pawl out, which takes 50 s. A telephone call does not undo it: when a man on his hose reports that the door is stuck, Jansa goes to look first. He is heard pulling at it every five seconds, and only after that are both halves levelled.
- **Orban, asleep in his cabin or not.** A stop cock in the keel shuts his second air line and brings him to the cabin. It gives the player something to do on the way with the thin air.
- **The landing.** One man leaves the fire, runs a few steps toward him and stops. No word.
- **Lamps.** Red cages along the ceiling of the bay, four metres apart, with dark between them. White only where somebody works: Yelin, the engineer; warm over the card table and the map. Green over the airlock. White battens over the whole bay once they look for him.
- **The crawls** have no lamp. Under each grille lie bars of light in the colour of what is above it, drawn at run time (the baked light has a sample every 25 cm and cannot draw a bar); they go out with the lamp that makes them. Rime grows round the rivets there when the half beside it is cold.
- **The moon** comes through six round windows and wanders over the opposite wall in the course of a round. It uses the free places among the three live spotlights; the torches of the crew come first, for a beam that finds him has to be seen.
- **The ramp open:** moonlight from aft in ten steps, the red of the tail and of the bay gives way to it. The realistic picture knows a lamp only as on or off, so its strength is written into the mission's own row of `CIRCUIT` (`src/core/hd/power.ts`).
- **Things in the crawls** take their light from the middle of the crawl. The light grid has a sample a metre, and beside the middle the red of the bay is mixed in.

### The call button
A red button in a yellow frame hangs in the crawl under the bay, with the plate CREW CALL / FWD STATION. It rings the forward station, and whoever is awake in the bay goes there to answer. So he can make the moment he needs, and does not have to wait for it. On Hard Hadek stands at the station 1 to 7 s after the ring and leaves it 53 to 57 s after it. Orban goes too, unless he is in the cabin. The first call passes for a bad contact. After the second one somebody is sent down to look; on Normal that happens after the third.

### The quiet way, and riding on, as a person walks it
1. In the wheel well: leave the parachute on its hook if you mean to ride on. Two hatches lead inside; each wants one hold to even out the air and a second one to open.
2. Follow the red pipe through the crawl, round the tank, to the grille marked VALVE. Look out until the first bell is over and the men have gone back to their work.
3. Turn the red wheel until the aft half climbs. The men go to their hoses, and the hiss covers small noises.
4. Turn the sand aside, then loosen the chains of the crate. Go down through a grille whenever boots come near.
5. Press the call button. As soon as they are forward, come up and let the middle door down behind them, then set the fore half one step up: now the air holds the door.
6. Push the crate on to the mat. Wait below until the sick man at the rear door sleeps.
7. When both sides of the rear door stand at the same height and the lake is about half a minute away, open it, put the ramp down and push the crate on to it.
8. Over the lake: pull the release. Who has the parachute walks off the end of the ramp and pulls at the red mark, 800 m.
9. Who rides on works quickly now: ramp up, sand into the empty place, rear door shut. The engineer sends somebody to that door.
10. Set both halves back to 2,400 m with the green wheels, go down, back to the well, shut the outer hatch and sit still until she lands.

### While he waits for Orban (choke and sleep)
He sees Orban through the bars go from socket to socket, a little sooner each time, and Hadek's boots pass over the grille; the needles on his wrist climb. He hears the hiss, the bell and their steps, and he decides which socket he shuts next and when he comes up behind him.

### Measured before the merge of 27 December
Fresh evenings that no robot had been tuned on, 14 for each way on Hard and Expert, 8 on Normal (won / not noticed once / only waiting):

| Way | Normal | Hard | Expert |
|---|---|---|---|
| quiet, jumps | 8 of 8 / 8 / 27 % | 14 of 14 / 14 / 25 % | 14 of 14 / 13 / 26 % |
| quiet, rides on | 8 of 8 / 4 / 27 % | 13 of 14 / 8 / 25 % | 12 of 14 / 11 / 26 % |
| split, jumps | 8 of 8 / 8 / 32 % | 14 of 14 / 4 / 32 % | 14 of 14 / 6 / 30 % |
| split, rides on | 8 of 8 / 6 / 30 % | 14 of 14 / 6 / 26 % | 7 of 14 / 4 / 28 % |
| choke | 8 of 8 / 8 / 40 % | 12 of 14 / 11 / 38 % | 9 of 14 / 5 / 42 % |
| sleep | 8 of 8 / 8 / 43 % | 12 of 14 / 10 / 43 % | 12 of 14 / 11 / 45 % |
| above | 8 of 8 / 5 / 54 % | 14 of 14 / 7 / 59 % | 8 of 14 / 3 / 54 % |

Wanted were 95 % on Normal; on Hard 90 % (quiet 85 %, riding on 70 %, above 75 %); on Expert 60 %, and 40 % for riding on. Choke and sleep on Hard stay under theirs with 86 %, and above on Expert with 57 %. One of the lost evenings is the same in choke and in sleep, for both begin alike. The row of choke on Expert is its second run: in the first one an evening that broke off had ended the eight after it, a fault of the robot (`quit` in `bot.ts` was never set back).

### Measured after the merge
Another fresh row, 6 evenings for each way on Hard and Expert, 4 on Normal (won / not noticed once). Above was also run again on the 8 Normal and 14 Hard evenings of the table before, with the same result to the second.

| Way | Normal | Hard | Expert |
|---|---|---|---|
| quiet, jumps | 4 of 4 / 3 | 6 of 6 / 6 | 6 of 6 / 6 |
| quiet, rides on | not run | 5 of 6 / 5 | 6 of 6 / 6 |
| split, jumps | not run | 6 of 6 / 2 | 4 of 6 / 2 |
| split, rides on | 4 of 4 / 4 | 6 of 6 / 3 | 3 of 6 / 1 |
| choke | not run | 5 of 6 / 4 | 3 of 6 / 2 |
| sleep | not run | 6 of 6 / 6 | 6 of 6 / 4 |
| above | 4 of 4 / 0 | 4 of 6 / 1 | 5 of 6 / 2 |

### Measured after the first newcomer
The same row as above, six evenings for each way on each level, with the guards' new aim (won / not noticed once). In brackets what the table above had, where it differs.

| Way | Normal | Hard | Expert |
|---|---|---|---|
| quiet, jumps | 6 of 6 / 5 | 6 of 6 / 6 | 6 of 6 / 6 |
| quiet, rides on | 6 of 6 / 2 | 5 of 6 / 5 | 6 of 6 / 6 |
| split, jumps | 6 of 6 / 5 | 6 of 6 / 2 | 3 of 6 / 2 (4 won) |
| split, rides on | 5 of 6 / 4 | 6 of 6 / 3 | 3 of 6 / 1 |
| choke | 6 of 6 / 5 | 5 of 6 / 4 | 3 of 6 / 2 |
| sleep | 6 of 6 / 6 | 6 of 6 / 6 | 5 of 6 / 4 (6 won) |
| above | 6 of 6 / 2 | 4 of 6 / 1 | 5 of 6 / 2 |

What changed after the newcomer had played from Drosk to the forward bay: the page loses no line; Next puts the middle door before the valve; "(hold)" only where holding helps, and a shut door says what opens it; the pins of the sand have red ribbons; crouch means legs in while the wheels come up; under an open grille both keys say what they do, and the jump key takes whichever edge is free; whoever has an open hole in view for some seconds notices it, and a head in it; the last page gives one line of advice.

**To start later in the mission:** `?auto=m11_cabin&normal&at=crate` (under the floor beside the crate, the first bell is over) and `&at=ramp` (middle door down, thin air aft, crate and sand loose, fuse pulled). Both skip Drosk.

### Objects and surfaces
Made for this map by two helpers, all original: `src/props/freighter.ts` (names `m11_*`) and the textures `m11_*` in `docs/HD-TEXTURES-NEW.md`. The engine stops shots only where it is: frame, body, shoulders and nose have a box each.

## Decided
1. Height is different enough from gas and water: the grey map was played by hand and carries a mission. The mission stays in `HIDDEN` (only at `?auto=m11_cabin`) until it has been played from beginning to end.
2. If the crew rest climbs, so does the flight deck. The pilots always get their masks on in time; the aircraft never crashes.
3. None of the three who fly her may die, on any level. The escort may.
