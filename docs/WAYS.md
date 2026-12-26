# Ways and their robots

Whatever a briefing, tip, note or guide offers has a robot that has walked it and won. A way without one is not offered in a text.

- A new way enters this table in the same commit as its text, with the name of its robot (`npx tsx tools/sim.ts <mission> --route <robot> --normal|--expert --seed n`; without either it is Hard).
- "Last won" is the newest commit with a win for that difficulty: N Normal, H Hard, E Expert. A later loss is written behind it. Nothing is entered from memory: a run on the PC (`work/simlogs`, folder = commit) or on the Mac (marked so).
- "never" = it was played and lost every time. "not played" = there is no log at all.
- The guide on Normal leads along one of these robots, in the same order.

| Mission | Way the text offers | Robot | Last won |
|---|---|---|---|
| Check-In | ducts, nobody hurt, safe, key from the control room, goods lift, garage duct (guide) | careful | N, H, E (seed 1) 4e8259f7 (Mac) |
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
