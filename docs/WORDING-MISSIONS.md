# The words of the missions, read as a newcomer

Read in December 2026, after two newcomers had been lost on the Night Express: every hint, note, objective, briefing, use word and lock of the other nine missions. The rules behind it are in docs/LEVELS.md ("Fairness", "Texts"). The printed signs are in docs/WORDING.md, which a script writes.

What was looked for:

1. a direction without a fixed point ("this side", "next", "left")
2. a door, lock or lever that does nothing and says nothing
3. a hint in the wrong place, on the wrong floor, or still there when it is done; two that contradict each other
4. a rule that kills and is told once, or only on page 2 of the briefing, or drops off the notebook
5. a person named before he is introduced; a word that does not fit the thing
6. more than three lines of subtitle at once (about 185 characters)
7. a time or number that is not true where he stands

Everything below is mended unless the last column says otherwise. "Level" in the last column means that the text now differs between Normal, Hard and Expert: write `{110|90|70}` in any text, an empty place for "says nothing" (`src/core/keys.ts`).

## All missions

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Use word on what closes a crawlway | "open the grille" on hatches, plates, floor gratings, books, panels, iron doors | 5 | hatch, plate, grating, books, panel, iron door, by what it is made of (`COVERS` in `src/game.ts`) |
| Numbers in briefings and notes | the numbers of Hard on every level | 7 | level |

## m10 Third Act

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Briefing | his boat at "ten past eleven" | 7: the evening ends at 23:09 | 23:09 |
| Notes on his people | "Racz never leaves his door", Corti "by the pit", Orsini "at the salon door" | 7: they move | where each of them is, and until when |
| Drops for the champagne | first named in a hint | 5 | introduced in the briefing, "your drops" |
| Hints: cloakroom, back stair, dock, drain | "on the far side", a side without a name | 1 | east end of the foyer, door in the south-west corner, north of the stage, south of the band room |
| Hints and notes: "Zen", "Livia", "Signora Adria", "his shadow" | a name alone | 5 | the prop master, the stage manager, the soprano, Racz |
| Costumes, others about you | "your own black kit" | 5: it is yours only when you put it on | "a black kit" |
| Costume notes | Bassan, Corti, Orsini not named where they matter | 5, 6 | named, and shorter |
| The blanks | "one step to the left" | 1 | one step north of the stool |
| Note on the load | 23:06 for both the taking and the shot | 7 | the shot, half a minute after he has taken it |
| At the end | "and the list with him" also when you have the list | 7 | only when he has it |

From a third newcomer, on Normal (won in 8:28, seen by nobody):

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| The overalls on their rail | nothing; only the locker beside them answered | 2 | the thing one looks at answers, and so does the locker |
| Any hold of more than a second, all missions | "put on ... (hold)", unchanged while the hand works | 2: looks broken | "putting on ...", a dot for each third, and the sleeve is heard |
| Doors, all missions | no word close by and off the middle, or at two metres; one from the wall beside it | 2 | the whole leaf, up to two metres, and nothing beside it |
| A thing to take on a bench, all missions | "climb" | 2 | the thing first |
| "Next", all missions | still the last step for up to nine seconds | 3 | the page moves on with the deed |
| "People turn round when somebody runs. Walk." | the key | 4 | "Hold (key) and walk." |
| The general | "uniform, cap, no mask": so has the tenor in dark blue, from behind | 5 | green uniform |
| Red lines of the notebook | the last of them fell off, whoever it was | 4 | first the one who knows the wearers of the clothes he has on |
| Top of the page | no time | 7 | the present time |
| After the wait on the stool | "23:06. The masked ball" beside "wait until 23:06" | 3 | "The masked ball."; "wait for the shot"; from there until the shot has fallen the stool offers nothing |
| While he looks through the glasses | "wait until 23:07 (hold)" | 3 | no word at all |
| Last page | silent about the list | 7 | "The second list, in his overcoat: not taken." |
| Back stair | the flight down behind the open door leaf, no storey on the landings | 1 | the leaf opens to the other side, an enamel plate on every landing |

## m3 Embassy

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Notes and briefing: roll call, seconds to the first shot, the dark, hostages lost | the numbers of Hard; that Expert forgives no dead hostage was not said | 7, 4 | level |
| Hint: gallery door | "the door upstairs" | 1 | west side of the landing |
| Hint: Lomax | a name alone | 5 | "Mercer sits by the fire ... the other, Lomax" |
| Hint: Varney | "kitchen" | 7: he sleeps in the boiler room or the dining room | both named |
| Dumb waiter, rope | a use word where the rope is at its end | 2 | no word there |
| Telephone card | that nobody answers a second time was not said | 4 | "Nobody answers twice." |
| Front door | locked without a word | 2 | a bar lies across it until all nine are down |

## m5 Castle

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Hints and briefing | "left end", "right-hand wall", "on the right" | 1 | west, east, north |
| Cellar | "iron door", "grate", two grilles not told apart | 5, 1 | the northern and the southern grille in the west wall |
| After an alarm | the way to the crypt wiped out the reason why he went there | 3 | one note with both |
| That he goes to the crypt after an alarm | only in the briefing | 4 | also in the notebook |
| Diary, hints | "H.M." | 5 | the king |
| Diary | five lines | 6 | three |
| Postern | locked without a word | 2 | its key is not here |
| Snowmobile without its key | nothing | 2 | there is no key in it; the guards will have it in their room |

## m7 Dead Air

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Time after an alarm | "a minute or two", in the briefing only | 4, 7 | in the briefing and the notebook, level |
| Hints: stair, recorders, archive, breaker | "on your right", "last door on the left", "the first recorder" | 1 | east end of the landing, recorder 1, the southern one, the door marked ARCHIV |
| Hint over the kitchen | "You are above the kitchen", also when he stands in it | 3 | "The kitchen of the restaurant" |
| Hint in the crawlway | five lines | 6 | three |
| Floor plates from below | nothing | 2 | bolted from above |
| Balcony door | locked without a word | 2 | only the general has the key |

## m8 High Water

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Hints: hut, villa, gallery grille, valve room, hoist | "far side", "in front of me", "on the left", "right-hand" | 1 | north, west, south, eastern |
| Hint: niches | four lines | 6 | three |
| Climbing | "Space" | 7 for whoever has changed his keys | his own key |
| Note on the cells | that an alarm floods them only in the briefing | 4 | also in the note, on Normal |
| Footbridge door, cell doors | locked without a word | 2 | the water holds them, or the bolt |

## m9 Flashpoint

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Hints along the corridors | "first door on the right", "third door on the left" | 1 | on the north side |
| Hint on the board | "on the far side of the board" | 1 | at the north edge of the board |
| Hints: damper, escape line, fan room shaft | "ahead", "the east corner", "beside the levers" | 1 | west of the shaft, south-east corner, low grille in the south wall |
| Petrak, Falk, Holm, Sorley | names alone | 5 | "the guard ..." |
| Time after an alarm | "a minute, perhaps less", in the briefing only | 4, 7: 90, 60 or 45 seconds | in the briefing and the notebook, level |
| Steel door of the cinema | locked without a word | 2 | a chain holds it |
| Hint on the control room | four lines | 6 | three |

## m2 Thunder

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Time after an alarm | "twenty seconds" | 7: 60, 26 or 19 seconds; 4: not in the notebook | in the briefing and the notebook, level |
| The end at 04:00 | only in the briefing | 4 | in the notebook |
| The hum before a strike | "two seconds" | 7: 1.4 on Expert | level |
| Hint: hall | "then east", also from the east end of the trench | 3 | west or east, from where he stands |
| Hints: Orlov, radar hut | "end of this corridor", "last branch" | 1 | east end, the branch to the north |
| Hint: Orlov, after a cabinet | five lines | 6 | three |
| Note after a cabinet | "He will send a man" | 7: below Expert he blames the storm first | if it stays dead, he will send a man |
| "hatch" for the floor grating | | 5 | grating |
| Hint in the trench | "west along the trench" with the grating of the hall over his head | 3 | goes by the branch he lies in: "The grating is above you, at the end." The branches have plates |
| First flash (Normal) | nothing | the dull far rumble was taken for the thunder that covers a shot | "wait for the loud thunder, and fire while it rolls" |
| Two gratings a metre apart | "lift the grating" on both | which is which | "to the generator hall", "out into the yard" |
| Under an open hatch | nothing | {jump} climbs | said, wherever he looks |
| Notebook after Orlov's death | "Orlov cannot send now. When he finds out..." | 3 | his lines go with him |

## m4 One Round

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Briefing and note: the tour | cabin, gantry, chapel, on every level | 7: Expert shuffles it, and says so two lines on | level |
| Hints after a scare | "Varga goes to the chapel now", beside the objective that he will not go there again | 3 | he still has to walk up the brow |
| Hint after he has left the chapel | the way to the chapel | 3 | the brow |
| Hint in the crawlway | "There he is" while he is still walking | 3 | he is on his way |
| Hints of store and crawlway | also down in the divers' well under them | 3 | only up there |
| Hint in the pump room | "Up the outfall" | 3 | by the steel door into the outfall |
| Hint in the divers' store | six lines | 6 | three |
| Hints: store, dock stair | "on the other side", "on the right as you walk", "this way" | 1 | west wall, west side, DIVERS over the door |
| "Sails at 12:00", "bells at 4, 8 and 11" | hours or minutes? | 7 | midnight, in 12 minutes |
| The bell at 11 | that he boards after it | 4: striking it early loses the chapel | in the note |
| Slide lock | "B" | 7 for whoever has changed his keys | his own key |
| Expert and Hard, a missing rifle | "behind a locked door" | 7: the door is not locked | in the duty office |
| Drowning without the breathing set | told when it is over | 4 | left: it goes dark for nine seconds first, and coming up ends it |

## m1 Check-In

| Place | What it said | What was wrong | Now |
|---|---|---|---|
| Briefing | "every 80 seconds" | 7: 60 on Expert | level |
| "Two calls without an answer: alarm" | dropped off the notebook once the duty sheet was read | 4 | stays |
| After a wrong answer | "Not again." | 4 | "Once more and it is the alarm." |
| Hints in the duct | "turn left just before the last grille" | 1 | south just before the grille of the staff room, then west |
| Hint: safe | "in the corner of the same room", also when he has left the room | 3 | south-west corner of the director's suite |
| Dorn, Ruhl, Adler, "the booth" | names alone | 5 | the guard ..., the guard's booth |
| Tip | "Leave the control room alone", and the lift key hangs there | against the briefing | leave the two men alone, the key hangs behind them, come when one goes for coffee |
| Briefing | "Seven guards" | an eighth stands in the garage | seven on the floor, two more in the garage |
| Guide in the staff room | the duct leads to the archive | how he gets back up was not said | from the kitchen counter |
| Radio on a body | "take his radio" | whose, with several dead | "take Dorn's radio" |
| Ledger in hand | "lay it on the desk, under the lamp" | nobody said that Kessler looks in every three minutes; two deaths taught it | says whether he is due, where to wait, and when he has gone |
| Hint: the key | "in the control room", "the guard Adler" | where those are | control room in the south, at the end of the duct; Adler in the lobby on the east side |
| A second radio | "you have his radio now" | that the first one stays behind | said on the prompt and in the line |
| Time to a call | "in about 20 seconds", "any moment now" for up to 15 | did not hold when the round moved | a number to five seconds where nothing can move it (17 calls measured, all within three seconds), else "soon" |
| In the goods lift | nothing | the doors open by themselves on a guard | said on the way down |

## Looked at and left

| Mission | Place | Why |
|---|---|---|
| all | painted doors that are part of the scenery | no use word and no handle that answers: they never promise anything |
| all | causes of an alarm name the man | he is on the page only then, and the name tells two causes apart |
| all | a rule that stands in the briefing and on the notebook's objective | it does not need a third place |
