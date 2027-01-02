---
name: game-testing
description: Test Hearthbound by playing it. Use after changing a boss, foe, spell, talent, gear, difficulty or area, when judging whether something is fair or fun, or when the user wants to watch a test.
---

# Testing Hearthbound

Grow the one tool in `tools/playtest/` before writing a new one. Write down here whatever turns out to work.

## Never
- Never open port 5173 or touch the player's saves ("Main Expedition", "aurelius"). The tool uses a browser of its own.
- Never edit the project while the player is playing: every source edit reloads their game. Work in a copy, sync finished work once.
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
| `level`, `gear=none`, `max` | another level, no gear, longest fight in game seconds |

The hero wears ordinary rares for the level and has every talent point and spell form used. Without those, results are far too harsh.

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
- A bot that loses may be a bad player. Check whether it ran, hopped and used its points before changing the game.
- Two browser pages at once is the most, and not together with the full tests or a build.
- The full gate is in `AGENTS.md` section 4. Rewards that do nothing yet are marked `soon`; codex tips must stay true.
