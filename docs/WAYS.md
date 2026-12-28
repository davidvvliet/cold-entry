# Ways and their robots

Whatever a briefing, tip, note or guide offers has a robot that has walked it and won. A way without one is not offered in a text.

- A new way enters this table in the same commit as its text, with the name of its robot (`npx tsx tools/sim.ts <mission> --route <robot> --normal|--expert --seed n`; without either it is Hard).
- "Last won" is the newest commit with a win for that difficulty: N Normal, H Hard, E Expert. A later loss is written behind it. Nothing is entered from memory: a run on the PC (`work/simlogs`, folder = commit) or on the Mac (marked so).
- "never" = it was played and lost every time. "not played" = there is no log at all.
- The guide on Normal leads along one of these robots, in the same order.

## The normal check: several dice

Glances, recoil, who starts where and how long somebody stays differ from game to game, but only on Expert: there the game's own dice start from the clock (in tools/sim.ts from `--seed`). On Normal and Hard they always start from the same number (src/game.ts, `rng`), in the real game too. There `--seed` reaches only Math.random, so mostly how long the robot itself dawdles: four seeds on Hard are often the same evening, though not always (the Embassy's main way was lost on Hard with other seeds than 1). So the weight lies on Expert:

    node tools/ways/chance.mjs <out folder> --seeds H2-3,N2,E1-10         first pass, every way in tools/ways/all.txt
    node tools/ways/chance.mjs <out folder> m8:shaft,nave                 the full number, for ways that lost more than two of ten on Expert or one on Hard or Normal: Hard 1-4, Normal 1-2, Expert 1-20
    node tools/ways/chance.mjs <out folder> m8:shaft --again              after a change
    node tools/ways/chance.mjs <out folder> --table                       only print what is there

- Enough is every one on Hard and Normal and 8 of 10 on Expert. The script marks what is below and names the seed and the reason of each loss; the whole log lies beside the results.
- Every result is written as its run ends. The same command goes on where it was stopped. `--jobs 1` plays one at a time. It starts nothing below 27 % free memory and shares the three places for simulations with everybody else (tools/slot.mjs).
- Lost ones are first looked at with `tools/sim.ts … --seed n --trace id,id --step 1`. Mostly it is the robot. The mission is changed only where a player could not have heard or seen it coming, never so that the robot wins.
- three.js draws the ids of its objects from the same Math.random: one more object in a map moves every later draw. A lost seed after a change that only adds objects does not prove that the change broke the way; compare many seeds.
- A change in a function that several ways share means playing all of them again.
- A new way gets a word in tools/ways/all.txt.

## The table

| Mission | Way the text offers | Robot | Last won |
|---|---|---|---|
| Check-In | ducts, nobody hurt, safe, key from the control room, goods lift, garage duct (guide) | careful | N, H, E (seed 1) 4e8259f7 (Mac) |
| | with the ledger in hand into the low duct beside the safe until Kessler has looked in, then the photographs (guide) | patience | N, H, E (seeds 1 and 2) with the commit of this line (Mac) |
| | down for the duty sheet, back into the duct from the kitchen counter (guide) | counter | N, H, E (seeds 1 and 2) 337799f9 (Mac) |
| | duty sheet in the staff room, then a dead man's radio and his tune | kill (reads the sheet since critic-ways) | H 4e8259f7 (Mac); N, E not played |
| | the lift key from Adler's belt | belt | off him dead: part of silence, H 4e8259f7 (Mac); off him alive, from behind: no robot yet |
| | silence the control room | silence | H 4e8259f7 (Mac); N, E not played |
| Thunder | Major, radio house, radar hut, generator hall (guide) | ghost | N 226118cf + guide (Mac), 8aa34fbc; H 71e5e1d, lost dafdfe98; E 71e5e1d |
| | Major first, then the others | major | N 8aa34fbc; H 71e5e1d, lost dafdfe98; E 71e5e1d |
| | radar hut first | careful | N 8aa34fbc; H b3ef4fb, lost dafdfe98; E never |
| | generator hall first | loud | N, H 71e5e1d, both lost since; E never. No text offers it any more |
| Two Seconds | flue, telex duct, mirror, gallery (guide) | careful | H, E c6e65329 (Mac; E 1 of 3 seeds); N seeds 1 and 2 with the commit of this line (Mac) |
| | timer and dark | dark | H, E c6e65329 (Mac; E seed 1); N 69f8a40 |
| | telephones, card, tray, dumb waiter | house | H, E c6e65329 (Mac; E seed 1); N 69f8a40 |
| One Round | the chapel, under the horn (guide) | shot | N, H, E 01a4b1e1 (Mac), Expert seeds 1, 3, 5, 8 |
| | strike the bell twice from the divers' store, then the same (guide) | bell | N, H, E 01a4b1e1 (Mac), Expert seeds 1, 3, 5, 8 |
| | the torpedo over the brow; the same after a miss | torpedo; miss | both N, H, E 01a4b1e1 (Mac), Expert seeds 1, 3, 5, 8 |
| | the load on the landing square | crane | N, H, E 01a4b1e1 (Mac), Expert seeds 3, 5, 8. With seed 1 (and 2) Varga goes to the chapel first: there shot, bell and crane all play the torpedo |
| | heating up, the cabin window opens, shot through it | none yet, being written | - |
| The Winter King | the priest's lamp and the grille (guide) | confession | N, H, E 51edb1a6 (Mac), Expert seed 1 |
| | from behind, while he kneels after the single stroke (tip) | chapel | N, H, E 51edb1a6 (Mac), Expert seed 1 |
| | Tobias' diary, the cellar book, the bottle they name | read | N, H, E 711cf462 (Mac), Expert seeds 1 to 4 |
| | the same bottle without reading | wine | N, H, E 51edb1a6 (Mac), Expert seed 1 |
| | balcony, pins, a coin | balcony | N, H, E 51edb1a6 (Mac), Expert seed 1 |
| | chandelier, out by snowmobile | sled | N, H, E 711cf462 (Mac), Expert seeds 1 to 3 |
| | chandelier, out over the ice; out by cable car | chandelier; car | both N, H, E 51edb1a6 (Mac), Expert seed 1 |
| | the desk, from behind the shelves | pistol | N, H, E 51edb1a6 (Mac), Expert seed 1 |
| | the wrong man, then the crypt | crypt | N, H, E 711cf462 (Mac), Expert seeds 1 to 5 |
| Night Express | roofs, wait for bed, the ramp | sleep | H 4e8259f7 (Mac); N, E 14ca9aa |
| | empty coach, telephone, brake | duct | N, H 4e8259f7 (Mac); E b4b9eb21 |
| | the niche by the window | niche | H 4e8259f7 (Mac) |
| | uncouple the coach | loose | H 4e8259f7 (Mac) |
| | swap in the cloakroom; light out in the dining car; ramp missed | swap; dark; missed | all three H 4e8259f7 (Mac); missed takes 972 s, so --max 1500 |
| Dead Air | rehearsal tape | tape | N, H, E 711cf462 (Mac), Expert seeds 1 to 3 |
| | both transmitters | valve | N, H, E df887eef (Mac), Expert seeds 1 to 3 |
| | the general and the proclamation | general | N, H, E df887eef (Mac), Expert seeds 1 to 3 |
| | the announcer, from the crawl over the washroom | hala | N, H, E 711cf462 (Mac), Expert seeds 1 to 3; on seed 3 the body is found and he has to shoot the sentry on the stair |
| | after the alarm there is still time | none, with the builder | - |
| High Water | on the water, veranda | shaft | N, H, E d39d8d1f (Mac), Expert seeds 1 to 3 |
| | lake down, he goes to his church | flood, once church (he dies there without us) | N, H, E cd58eae1 (Mac), Expert seeds 1 to 3 |
| | meet him in the church | nave | N cd58eae1, H, E d39d8d1f (Mac), Expert seeds 1 to 3 |
| | on foot through the hall | hall | N, H (1112 s), E d39d8d1f (Mac), Expert seeds 1 to 6, up to 1402 s, so --max 1500. On Expert the prisoners are out after 216 to 222 s and the gallery closes at 240: only for who takes both men in the passage in the first cigarette break, at 30 s |
| | alarm, the cells flood, a wheel saves them | rescue (ends when the five are out) | H cd58eae1 (Mac) |
| Flashpoint | from below with the gas (guide) | below | N, H (seeds 1, 2), E (10 of 10 seeds) 283861c2 |
| | from above, derrick first | above | N, H, E 711cf462 (Mac), Expert seeds 1 to 6 |
| | after the alarm: pull the leads in time | alarm; alarm_low (both end at the box) | alarm N, H, E bea8595e (Mac), Expert seeds 1 to 5, leads off after 16 to 22 s; alarm_low N, H, E bea8595e (Mac), Expert seeds 1 to 3, 34 s. Allowed: N 90, H 60, E 45 s. On Normal the script sets off the alarm itself, because the first one there is only a search |
| The Third Act | blanks in the arms store | pistol | N, H, E 1a2c5572 (Mac; H seeds 1 to 3) |
| | own rounds into the pistol on the prop table (guide) | load | N, H, E 1a2c5572 (Mac; H seeds 1 to 3) |
| | sun; drops in his glass; bow; bare hands | sun; drink; bow; hands | N, H, E 1a2c5572 (Mac; H seeds 1 to 3) |
| | from the rose, under the thunder | shot | N, H, E 1a2c5572 (Mac; H seeds 1 to 3) |
| | the second list | list | N, H, E 1a2c5572 (Mac; H seeds 1 to 3) |
| | the cloak from the cloakroom | guest; list, on Expert only | N, H, E 1a2c5572 (Mac); guest H seeds 1 to 3, the last two on 68be8291 |
| | he survives and the trap takes him down (guide) | below | N, H, E 1a2c5572 (Mac; H seeds 1 to 3) |

## Dice check of 26 December (PC)

First pass with Hard 2-3, Normal 2 and Expert 1-10; ways that were repaired also with evenings they were not tuned on (Hard 1 and 4, Normal 1, Expert 11-20 or further). Won of played.

| Mission | Robot | Hard | Normal | Expert | |
|---|---|---|---|---|---|
| Check-In | careful, kill, silence | 2/2 each | 1/1 each | 10/10 each | |
| Thunder | ghost | 2/2 | 1/1 | 10/10 | |
| | major | 4/4 | 2/2 | 17/20 | repaired aca6446b, 5e793371 |
| | careful | 2/2 | 1/1 | 2/10 | never on Expert, as above |
| One Round | shot, bell | 2/2 each | 1/1 each | 10/10 each | |
| | crane | 2/2 | 1/1 | 8/10 | |
| | miss; torpedo | 4/4 each | 2/2 each | 18/20; 17/20 | repaired bbf3d456, 86887af1 |
| The Winter King | balcony, car, chandelier, chapel, confession, crypt, wine | 2/2 each | 1/1 each | 10/10 each | |
| | read; pistol | 2/2 each | 1/1 each | 9/10; 8/10 | |
| | sled | 4/4 | 2/2 | 25/30 | repaired with the commit of this line; takes up to 840 s |
| Night Express | sleep, niche, loose, swap, missed | 2/2 each | 1/1 each | 10/10 each | |
| | dark | 2/2 | 1/1 | 19/20 | |
| | duct | 1/1 | 1/1 | 31/31 | repaired with the commit of this line: lets Fink go back from the grille, waits at the valve; 18 of the 31 are evenings it was not tuned on |
| Dead Air | tape; valve; general | 2/2 each | 1/1 each | 9/10; 10/10; 10/10 | |
| | hala | 2/2 | 1/1 | 27/30 | 7/10, then 20/20: on Expert Lisec looks for her after 30 s, and which way he turns in the washroom is chance |
| High Water | shaft; flood | 4/4 each | 2/2 each | 19/20; 20/20 | repaired 622c185f |
| | nave | 2/2 | 1/1 | 10/10 | repaired 622c185f |
| | rescue | 2/2 | 1/1 | 20/20 | was 9/10: went out under Ibarra as he crossed the footbridge; now waits until he is in from the rain, like the other ways. Repaired with the commit of this line |
| | hall | 4/4 | 2/2 | 16/20 | repaired e5df87f6 |

Again on join21 51d87685, where Fink walks to the far end after his lookout and Lisec looks for the announcer later: duct 20/20 and hala 20/20 on Expert; every other way of both missions once on Hard and three times on Expert, all won but swap and missed on Expert 1 and 2 (they share their beginning). There the robot stepped out in front of the conductor and of Kolb, who gets up early when the waiter passes him. Repaired: swap 30/30, missed 10/10.

With the shotgun, on join21 9bdf4274 (17 games of m3, m8 and m9 on c80cef8b): every way of all ten missions once on Hard and once on Normal, all 108 won. On Expert three evenings for each way of m1 to m5 and m8 to m10; Night Express swap, missed and duct 20, sleep, niche, loose and dark 5; Dead Air not. All won but Thunder careful (0/3, never meant for Expert) and rescue on evening 1, a mistake of the robot, repaired.
