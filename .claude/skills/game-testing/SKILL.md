---
name: game-testing
description: Test Hearthbound by playing it. Use after changing a boss, foe, spell, talent, gear, difficulty or area, when judging whether something is fair or fun, or when the user wants to watch a test.
---

# Testing Hearthbound

Grow the one tool in `tools/playtest/` before writing a new one. Write down here whatever turns out to work.

## Never
- Never open port 5173 or touch the player's saves ("Main Expedition", "aurelius"). The tool uses a browser of its own.
- Never edit the project while the player is playing: every source edit reloads their game. Work in a copy (`python tools/workcopy.py make <folder>`), sync finished work once.
- Never commit or push without their word.

## The tool
```
node tools/playtest/play.mjs boss=king hero=all tier=heroic skill=good runs=3
```
| Option | Meaning |
|---|---|
| `boss` | bear slime matriarch baron marcus · mosskeeper frog veyra crab bellkeeper · clackclaw wisp kraken king, or `all` |
| `hero` | warden pyro knight |
| `tier` | cozy adventurer heroic |
| `skill` | relaxed average good expert: how fast they notice, how often late, how well they hop and cast |
| `runs`, `speed` | repeats, and game speed (3 is the most that stays smooth; reactions are in game time, so it stays fair) |
| `watch` | opens a window at normal speed for the user to watch |
| `stand` | never dodges. Must lose on Adventurer and Heroic |
| `shots=8` | pictures on the way, folder printed at the end |
| `live=1` | prints every fight as it ends, so a long table can be read while it runs |
| `boss=floors`, `boss=giants` | the elites of the second floors, and the six roaming giants |
| `scroll=full_house+thin_glass` | the boss's whole dungeon as a map scroll, from the door, small foes and all |
| `wear=song:<id>,set:<id>,pair:<id>,rare:<id>` | the same fights in different outfits, side by side, with `none` to compare |
| `heals=1` | where a hero's healing came from |
| `level`, `gear=none`, `max` | another level, no gear, longest fight in game seconds |

The hero has the level and the gear of a first playthrough, and every talent point and spell form used. Where those numbers come from:
`node tools/playtest/journey.mjs tier=cozy` plays the whole story on paper and prints level, power, health and guessed fight time at every boss.
Run it after touching XP, drops or a boss's health, and bring `src/dev/startingPoints.ts` in line.

## The other tools
| Tool | For |
|---|---|
| `stories.mjs [act=2]` | every story from start to reward, in two minutes |
| `windows.mjs sizes=1366x768 preset=act2-entry only=Forge,Rowan` | pictures of every window, and what is covered, cut off or too small |
| `loot.mjs` | thousands of drops: what is worth wearing, and Dust earned against everything there is to buy |
| `journey.mjs` | the whole story on paper: level, power, health at every boss |
| `speed.mjs prof` | what costs time in a frame |
| `lab.mjs` | not a tool but a start for your own small checks: any hero, any save, with the inside of the game in `window.__…`. Read its head |

After touching quests: `node tools/playtest/stories.mjs port=5287 [act=2]` plays every story from start to reward (it jumps and hits with one blow, so it judges nothing but whether they can be finished).

## Starting points for play by hand
`http://localhost:5287/?preset=act1-boss-adventurer` (any dev server), then press Continue.
- `act1-entry act1-boss act2-entry act2-boss act3-entry act3-boss`, or any boss name from the table, then `-cozy`, `-adventurer` or `-heroic`
- `&hero=warden|pyro|knight`, `&speed=2` (0.25 to 4)
- Nothing is saved: while `?preset=` is in the address, the game keeps its saves in memory only. Real ones are neither read nor changed, and a reload starts afresh.
The bots use the same heroes (`src/dev/startingPoints.ts`), so a new boss is added there once.

## What to aim for
| Player | Tier | Result |
|---|---|---|
| relaxed | Cozy | wins nearly always, never bored |
| average | Adventurer | wins most, falls now and then |
| good | Heroic | about even on a first try |
| expert | Heroic | wins most, with health to sweat over |
| anyone with `stand` | Adventurer, Heroic | loses |

Act bosses should last 60 to 120 seconds, others 35 to 80. Compare a new boss with its neighbours, not with a feeling.
Read "what hurt": most health should go to moves that were seen and not dodged, not to plain bites or helpers.

## Order of work for a fight
1. Rules in `src/sim`, with a test that somebody who walks at 200 pixels a second and needs 0.3 s to react can get out of every move, from many spots, on every tier (`act3Bosses.test.ts` shows how).
2. All three heroes on all three tiers with this tool. One run finds what is broken; three or more before judging balance.
3. Look at pictures: is the warning visible, is the safe place obvious, does anything cover it?
4. Check what comes after: the reward, the ending, falling in the fight, and coming back.

## Learned the hard way
- Solid things near a fight get in the way: keep helpers 40 px or more from pillars, and nothing that opens by touch near a boss.
- A foe's reach must be longer than the distance it keeps, or it never hits anyone.
- Helpers' health is a share of the boss's, never a fixed number: tiers multiply it.
- Rings with a safe middle can be ignored by standing close. Every spot needs a reason to move.
- Tune for the hero of a first playthrough. With rares in every slot and a few levels extra every boss looked fine, while real first runs were a different game.
- Each page load reads the source afresh: an edit halfway done makes the next fight fail to start. While a table runs, only touch documents and new files.
- A bot that loses may be a bad player. Check whether it ran, hopped and used its points before changing the game.
- Talents live in the save twice (`talents` and `talentsByClass`); a made-up save needs both, or the hero comes without any.
- Do not edit source while browser tests run on the same dev server: the page reloads under them.
- Launch test browsers with `channel: 'chromium'`. The plain headless one has no graphics card and runs five times slower.
- Copying work into the project reloads every open game there, Antigravity's too: a run of its first hour was lost to that. Ask whether somebody is playing first.
- Two browser pages at once is the most, and not together with the full tests or a build.
- The full gate is in `AGENTS.md` section 4. Rewards that do nothing yet are marked `soon`; codex tips must stay true.
- **Let bots fight in a frozen copy.** Editing source while a table runs reloads its page and spoils the numbers. Copy `src`, `public` and `player.js` to a second folder first.
- **A bot that cannot dodge says nothing about a boss.** When a good player loses every time, look at what the bot did in that second. Marcus seemed unfair because the bot hopped early at lunges that follow the hero; the real fault was smaller (three lunges in a row with no opening).
- **After touching XP, run `journey.mjs`.** It prints the level at each boss on a first trip. Every boss table assumes those levels.
- **Flat numbers go stale.** A flat 7 health was good at level 5 and nothing at level 20. Look for plain numbers in powers and make them shares.

## Loot
`node tools/playtest/loot.mjs` (or `heroes=20000`) rolls drops with the game's own rules: wins until a boss's first epic, and what one run of an act gives on each tier. Run it after touching drop odds, pools or the boss bars.
Test a power by what it does (who was hit, for how much), never by "no errors": Lantern-Heart did nothing for the Knight for weeks without one. Check the number keys first: Hearthbolt is key 2 for the Warden and the Pyromancer.

## Windows
`node tools/playtest/windows.mjs port=5287 sizes=1366x768,1920x1080` opens every window and tab, takes a picture of each, and lists covered buttons, cut-off words, text too small to read and windows past the screen. Look at the pictures too: it cannot tell ugly from pretty. It needs the graphics card (it asks for it); without one the page is so slow that clicks fail.

`node tools/playtest/speed.mjs` builds the release and measures frames per second at camp and in a busy fight, as if the processor were 4 and 6 times slower. Run it alone. `prof` lists what takes the time. Never judge speed in the dev server: it is less than half as fast.

**Changing a boss? Fight it once without the change, too.** Otherwise an old weakness looks like a new one.

**When an expert does no better than a good player, a rule is at fault, not the numbers.** That is how these were found: a hop
away from a ring did not count, a chained rush hit twice in a row, and waiting rings could not be seen. Read the line "last blows"
in the table first: when every lost fight ends with the same two hits, look there. And check the bot as well: it once pressed all its
keys at the same time, which queued its weakest spell.

## Places
- Photograph whole maps now and then. Act 3 looked fine at every camp and turned out to be one empty beach in between.
- Every open spot in Act 3 is taken by a surprise on every run. New roaming things have to look for ground between them.
- New things at a camp: add them to `campExtras.test.ts`, which also knows the training dummy. The stall once hid it.
- Move the hero with a position. `enterArea` without one gives a hero that is nowhere (NaN).
