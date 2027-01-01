# Hearthbound — Session Handoff & Continuation Brief

> **How to resume in a brand-new chat:** Open workspace `C:\Users\marco\OneDrive\Desktop\Hearthbound` and tell the agent:
> *"Read `AGENTS.md` and `HANDOFF.md` first, check `npm test`, and pick the next item in `ROADMAP.md`."*

---

## 0. Where We Are Right Now (2027-01-01)
**Read this first.** Both acts are built and polished. The plan is `ROADMAP.md` §4: stages 0 to 9, P1 to P3, and ideas A, B, C, D, E, F, G, and H are done. Ideas I to M are left, and all of them are new content.

- **Done:** stage 0 living wilds, stage 1 Moonmoss Hollow and the Old Mill, stage 2 the Lily Market and the Glass Gardens, stage 3 quests (six per act), stage 4 the road to the Belfry (kill requirement, Admiral Billowbeak's ambush) and a real Act 2 ending scene, stage 5 deeper dungeons (three second floors), stage 6 sets, named rares, rune pairs, loot chests, mimics and treasure maps, stage 7 talents and spell forms that change how you play, stage 8 camp life, stage 9 the full retune, P1 first-time hints, P2 and P3 polish, A camp upgrades paid with keepsakes, B every spell checked and weapons that swing, C epics you can see + full Wardrobe Transmog (`C → ✨ Wardrobe`), **D The Deep Kettle** (endless delve + F5/F10 checkpoint starts + milestone titles/looks + 3 Boss Chase Epics + Boss Epic Pity), E the bestiary, F deeds and titles (25 deeds), **G Night Falls** (twilight lighting overlay, golden lantern pools, Lantern-Lit +10% Haste/regen, boosted Nightfall rewards & Deeds), **H Class Origin Quests** (3 three-chapter class backstories in Quest Log `J` rewarding signature weapon looks), widened Act 1 Campfire Sanctuary & Act 2 Dry Pier, Ironbark Knight Ward Off-Balance tuning, and Multi-Slot Named Saves (`F5` Quick-Save, Lv 1 per-character starts, Act-Clear Autosave).
- **Next:** I, Falling stars (`ROADMAP.md`): now and then a star lands somewhere on the map; whoever reaches it first, hero or elite, keeps it.
- **Git:** the work is on the branch `feat/living-wilds`, on GitHub too. `main` is older and does not have it. Commit or push only when the player says so.
- **Working order:** the player likes work to go straight down the list. Finish a stage, test it, copy it over, bring this file up to date, then start the next.
- **How the player works:** simple words, and they play on `http://localhost:5173` while work goes on. Edit a copy of the project, then copy the changed files over once, when everything passes.
- **What the player wants:** Diablo 2 mixed with a cozy solo MMO. Both acts should feel extensive. Cozy is chill, Adventurer a clear step up, Heroic very hard but fair with dodging. Levels, talents and drops should come slowly.

### Known gaps
- **Second floors:** not every class has been tried on every floor on Adventurer and Heroic.
- **Knight:** can still scrape past some bosses standing still, using flasks and Shield Bash.
- **Marcus on Heroic:** the newest bot loses because it never runs from his Enrage Rattle. Earlier bots that did run won.
- **By hand:** balance was tuned with bots, so play it yourself before trusting a number. Nobody has played the bestiary and the deeds by hand yet.

### Setting up on another machine
1. Node 24 was used here. Run `npm install`, then `npx playwright install chromium` for the browser tests.
2. Start the game with `npm run dev -- --port 5173 --strictPort`.
3. Only for cleaning up sprites: make a `.venv` and install `tools/art-pipeline/requirements.txt` into it. The tool downloads in `tools/` are not in git; `tools/README.md` says where they come from.
4. `assets-raw/` (the sprites before clean-up) is not in git either. The game does not need it, but to rework a PNG, copy the folder from the first machine.

### Which document is which
- `AGENTS.md`: where things live and the rules that must not be broken. `HANDOFF.md`: what is built and how it works. `ROADMAP.md`: what is next, and boss results.
- `ACT2_PLAN.md` and `POST_MVP.md` are the first plans, kept for history. Where they disagree with the files above, they are out of date.

### How fights are tested
A Playwright bot plays real fights in the real game: it circles at its class's range, casts on cooldown, and dodges about 85% of warned attacks. A second mode stands still, which must lose on Adventurer. Always test all three classes, all three tiers, and both ordinary and good gear. The bots were throwaway scripts outside the project, so the next agent has to write new ones. The trick is to drive `requestAnimationFrame` three to four times faster and expose `heroState` by patching `const gameMs` in the served file.

---

## 1. Current Project Status
- **Location:** `C:\Users\marco\OneDrive\Desktop\Hearthbound`
- **Dev Server:** `npm run dev -- --port 5173 --strictPort` → `http://localhost:5173/`
- **Checks (Last Verified Green):** `npm run typecheck` (`0` errors) · `npm test` (**383/383 Vitest tests across 49 suites**) · `npm run test:e2e` (**3/3 Playwright E2E tests** covering Act 1 + Act 2 Orin Forging/Wardrobe + Named Lv 1 Save Creation/Nightfall/Pause Save Now, `0` console errors) · `npm run assets:pack` · `npm run build` (clean chunked `dist/` bundle).
- **Act 1 (*Misty Pinewood*, Lv 1–10):** **COMPLETE.** Camp and 6 zones on a `3400 × 3200` map, 5 dungeons (the Mossy Burrow, its second floor the Rootway Below, Thornback Hollow, the Miller's Cellar, the Keeper's Cellar) and Marcus's Sunken Sanctum, the Honey Badger gate ambush, 3-phase Marcus De Rattlesnake, and the ending scene.
- **Act 2 (*Sunken Lantern Ruins*, Lv 11–20):** **COMPLETE!** `4600 × 4200` flooded overworld with GPU `GodrayFilter`, 7 zones, *The Dry Pier* hub, **Tinker-Smith Orin (`O`)** with 100% cozy guaranteed **Hearth-Forging (`+0→+5`) + 15% Masterwork Crits** & **6 swappable Hearth Runes**, **Spell Rank IV (Lv 12)**, **Tier 4 Capstone Talents (Lv 15)**, **8 Act 2 Chase Epics**, 2 Floodgate Wheels, Shallow Water + Aqueduct Tidal Surge Lanes, 3-Bell Resonance Shrine, **7 Dungeons** (the Clockwork Cistern, Mire-Lantern Grotto, Drowned Scriptorium, Barnacle Vault, Tangled Conservatory, and the second floors Engine Deeps and Sunken Stacks) **+ The Sunken Belfry**, Admiral Billowbeak's gate ambush (bosses include 3-Phase **☠ Bellkeeper Sentinel** with GPU `ShockwaveFilter` + cathedral-bell boss score + the Act 2 ending scene teasing Act 3: *Amber Tidecoast*).
- **Music & volume:** campfire waltz, trail tune (muffled in dungeons), Act 1 boss theme, Act 2 *Sunken Lantern Ruins* theme (`ruins`, with bronze `bell` instrument), and Act 2 *Bellkeeper Sentinel* boss score (`bellkeeper`) in `src/data/music.ts`. The 🔊 button opens Overall / Music / Effects sliders (`hearthbound.audio.v1`).
- **Pause menu & Dev Console:** `Esc` / ⏸ pauses everything cleanly (`gameMs()`), and `F9` opens the dev-only Tweakpane live tuning & Act 1 / Act 2 teleport console (`src/render/devConsole.ts`).
- **Next up:** I. Falling stars in [`ROADMAP.md`](./ROADMAP.md).
- **After that:** **Act 3 (*Amber Tidecoast*, Lv 21–30)** — sun-drenched coastal cliffs, tidal coves, new crafting/endgame hooks, and Act 3 Chase Epics.

---

## 2. Everything Implemented So Far

### Core Combat, Classes & Progression
- **3 Playable Classes** (`src/data/classes.ts`, `src/data/spells.ts`, `src/data/talents.ts`, `src/data/morphs.ts`):
  - **Hearth Warden** (Spellblade: `Ember Strike`, `Hearthbolt`, `Briar Nova`, `Warmth Mend`, `Starlight Lance`)
  - **Ember Pyromancer** (5-spell ranged mage: `Cinder Dart`, `Hearthbolt`, `Kindle Ring`, `Soothe Flame`, `Phoenix Mortar` w/ 4s Burning Hearth Patch)
  - **Ironbark Knight** (Sturdy bruiser: `Oak Cleave`, `Shield Bash` stagger, `Thorn Whirlwind`, `Hearth Rally` -30% dmg ward, `Bastion Slam`)
- **Controls:** `WASD`/Arrows or Right-Click move, `Space` hop/dodge, `Tab` target, `1`–`5` spells (Rank I to IV + Spell Morphs at levels 3, 5 and 8), `6` the class Ultimate (2-minute cooldown, shortened by every win), `Q` Hearth Flask (3 charges, 35% Max HP + cleanses 1 Venom stack, +1 charge per 3 kills / 3/3 at Campfire), `E` interact, `H` Hearthstone, `C` Gear, `V` Campfire Vault Stash, `R` Rowan, `B` Camp Hub, `O` Orin's forge, `N` Talents, `J` Quest Log, `T` travel, `M` Acts, `G` close a hint, `Esc` close drawer.
- **Difficulty & Tension (`src/sim/difficulty.ts`):**
  - **World Tiers:** `Cozy` (classic Lv 1–7), `Adventurer` (scales to hero Lv, +35% HP/Dmg, +40% MF, +25% XP, 1.35× Epic odds), `Heroic` (scales to Lv+2, Elite Affixes `Swift`/`Venomous`/`Ember-Ringed`, +75% HP, +65% Dmg, +90% MF, +55% XP, **2× Epic odds**).
  - **Tier feel:** Cozy is forgiving, Adventurer asks for some dodging, Heroic should beat careless play and be winnable by dodging. Tune avoidable damage with `groundAttackMult`, pacing with `bossTempo`/`chargeChain`/`trackLockSec`, and Knight staggers on every boss with `bossStaggerMult` (`getStaggerSec`). A stagger that breaks a boss's move makes it brace for `bossBraceSec`, so the next move gets through.
  - **Chasing packs (`src/sim/encounters.ts`):** every foe has its own aggro radius, chase speed and leash; packs alert each other, boars and vipers open with a charge aimed ahead of a running hero, and being hit hobbles the hero until they hop. Foes past their leash walk home and heal.
  - **Bosses reset** to full health if the hero falls or leaves (`restoreBosses`).

### Act 1 World, Multi-Area Dungeon Engine & Bosses
- **Overworld, northern half (`src/sim/world.ts`, `src/render/worldBuilder.ts`):** Campfire Sanctuary, Lantern Outskirts (Waystone), Whispering Bramblewood (2-Wave Lantern Brazier Shrine), Whispering Creek + 2 wooden/stone bridges + collision (`src/sim/collision.ts`), Serpent's Causeway (Cursed Chest viper ambush), 12 ignitable road lanterns, Secret **★ Hollow Lantern Stalker** (north pocket), Starlight Tea secret **Astral Chamomile Wisp**, and Sealed Serpent Gate.
- **Multi-Area Portal Engine (`src/sim/dungeons.ts`, `src/render/areaRuntime.ts`, `src/render/dungeonBuilder.ts`):**
  - Persistent per-area mob/herb/chest/ground-loot state during an Expedition Run.
  - **Dungeon seals:** a root wall at x=1150 in the Burrow and the Hollow opens after 5 regular foes (`getSealProgress`); `guardianId` adds a mini-boss that must fall too.
  - **The Mossy Burrow** (Outskirts portal): Pulsing venomous **Spore Traps**, **★ Old Grumblepaw** (`src/sim/bear.ts`, `src/render/bearHazards.ts`: a sleeping bear who guards the seal. His straight charge can be baited into a stone pillar to daze him for +50% damage, and his slam sends out rings to hop through) + **★ Elder Bramble Slime** (Hearth Shard 1; `src/sim/slime.ts`, `src/render/slimeGoo.ts`: bounces to where the hero is heading and leaves sticky goo, and bursts at 66%/33% health into slimelings that heal him if they crawl home. Popping them all dazes him. Slimelings give no XP or loot and never count toward the run).
  - **Thornback Hollow** (Bramblewood portal): Boar chokepoints + Cursed Vault Chest + **★ Thornback Matriarch** (Hearth Shard 2).
  - **Marcus's Sunken Sanctum** (Behind Sealed Serpent Gate): Torch-lit arena for **☠ Marcus De Rattlesnake** (Venom DoT, obnoxiously loud 3.0s Web Audio Enrage Rattle AoE dealing 50% Max HP + centered Boss Health Bar). Three phases in `src/sim/boss.ts` (`MARCUS_PHASES`), none of which can be skipped by burst damage: venom rain, then hatchlings, then chained lunges (1/2/3 by tier). Cleansing venom heals at least 20% and blocks new venom for 2.5s.
- **Serpent Gate (`src/sim/quest.ts`, `src/sim/badger.ts`):** needs both shards **and** 30 regular foes (`GATE_REQUIRED_KILLS`), on every run. Opening it (click, `E`, or walking into it) wakes the **★ Honey Badger** and her two cubs: she burrows (untouchable, tracked by a dirt mound) and erupts where the mound stops, ignores staggers and knockback, and is faster but takes more damage once both cubs are down. She sleeps as a `dormant` mob that still counts in the run total, so her defeat survives a reload.

### Act 1's Southern Half (Moonmoss Hollow & the Old Mill, Lv 4-6)
- **Where things live:** foes, herbs, chests and lanterns in `src/sim/southlands.ts`; scenery and trails in `src/render/southlandsBuilder.ts`. New foes are appended after the older ones, so runs saved before the south existed keep their foes.
- **New foes (`src/sim/southFoes.ts`, run by `src/render/southFights.ts`):** Spore Puffcap (bursts, and once more when beaten), Dusk Owl (swoops over rocks), Thistle Hedgehog (rolls, then sits dizzy; takes 40% damage while curled). `PACK_TURN_SEC` makes a pack take turns.
- **The Miller's Cellar (`mill_cellar`, optional, no shard):** seal opens after 7 foes. **★ Baron von Crumb** (`src/sim/baron.ts`) rolls cheese wheels that pillars stop, throws slowing flour bombs, and calls guards at 2/3 and 1/3 health.
- **Waystones (`src/sim/waystones.ts`):** Moonmoss and Mill stones stay lit for good (`rpg.foundWaystones`); the Outskirts and Causeway ones follow the run's quest. `T`, the map's ✦ button, or `E` at a lit stone opens the travel list.
- **Levels:** `ACT1_EXTRA_XP` and `ACT2_EXTRA_XP` in `combat.ts` pay for the longer acts. Measured with quests, Lantern Glow (up to +30% XP) and the kettle counted: Cozy 9/11/12, Adventurer 9/12/15, Heroic 10/14/17 after 1/2/3 Act 1 clears. The player's own Adventurer save hit level 12 at 177 foes, exactly as simulated. Always include those bonuses: older numbers left them out and came out one to two levels low.

### Act 2's Southern Half (the Lily Market & the Glass Gardens, Lv 14-19)
- **Where things live:** zones, foes, herbs, chests, lanterns and waystones in `src/sim/act2Frontier.ts`; scenery in `src/render/act2FrontierBuilder.ts`. The map grew from 3000 to 4200 tall and nothing older moved. New foes are scaled after the older ones, so saved runs keep their foes.
- **New foes (`src/sim/frontierFoes.ts`, run by `src/render/frontierFights.ts`):** Snapping Teapot (pours a line of tea, then sits empty), Mirror Moth (a slow bolt that shatters into a fan), Diving-Bell Knight (`shieldFacing` blocks 80% from the front and turns slowly; his anchor gets stuck). Packs take turns (`PACK_TURN_SEC`).
- **The Tangled Conservatory (`tangled_conservatory`, optional, no Bell Seal):** opens after 6 foes. **★ Lord Marrowby** (`src/sim/marrowby.ts`) lashes vines and spits pips, and swells at 68% and 34% health: enough damage pops him and leaves him dazed, otherwise he bursts. Staggers cannot cancel a swell.
- **Measured:** a full clear each time takes Cozy from level 11 to 20 in about five Act 2 clears, as before.

### The Road to the Belfry and the Act 2 Ending
- **The gate (`src/sim/act2Quest.ts`):** it asks for 3 Bell Seals and 45 regular foes (`BELFRY_REQUIRED_KILLS`) every run, like the Serpent Gate in Act 1. Then a click or `E` wakes the ambush. A run whose Bellkeeper is already beaten stays open.
- **★ Admiral Billowbeak (`src/sim/admiral.ts`, `src/render/admiralFight.ts`):** a pelican with two gull deckhands, and two more at half health. He flies bombing runs along a marked line of fish barrels, and inhales before The Big Gulp: walk away, or hop as it snaps. If he misses he gets hiccups and takes extra damage. He sleeps on the gate and is dealt last, so saved runs keep their other foes.
- **Everyone else salutes (`isBystander`):** while he is on deck, and for 4 seconds after, no other foe on the road can hit or be hit, and the tides wait. Falling puts him back to sleep and sends the gulls home.
- **Measured (level 17 to 19, ordinary rare gear):** about 15 to 25 seconds on Cozy, 47 to 64 on Adventurer, 57 to 82 on Heroic. All three classes win with dodging on every tier; a Pyromancer standing still on Heroic falls in 18 seconds.
- **The ending (`src/sim/finale.ts`, words in `src/data/finale.ts`, `FinaleOverlay.tsx`):** one scene engine now plays both acts. The camera follows the lit road home, Orin and Rowan talk, and a lighthouse turns on across the bay. Then: keep farming Act 2, sail back to Act 1, or stay with the run as it is. A hero who beat Act 2 before this existed sees it once at the pier. `src/data/act2Finale.ts` is gone.

### Second Floors (stage 5)
- **Where:** The Rootway Below (Mossy Burrow), The Engine Deeps (Clockwork Cistern) and The Sunken Stacks (Drowned Scriptorium). A stair behind each dungeon boss opens once that boss falls (`requiresSlain` on a portal). Specs in `src/sim/secondFloors.ts`, drawing and timing in `src/render/deepFloors.ts`.
- **Rooms (`src/sim/rooms.ts`):** walls, doors, line of sight and `findNextStep` through doorways. Foes cannot notice, aim or charge through walls, heroes cannot target through them, and everyone walks round. Any new floor only needs a `rooms` plan.
- **Each floor:** a foe with a jingling key opens the boss door, a puzzle opens the treasure room (`src/sim/puzzles.ts`: ring, echo, riddle), a named elite (`DEEP_ELITES`) runs the place, and a shortcut up opens when it falls. Opened doors are saved as `openedDoorIds`; an unfinished puzzle starts over.
- **Saved runs** keep their other foes: the floors draw from a random stream of their own.
- **Levels:** `ACT1_EXTRA_XP` is 50 and `ACT2_EXTRA_XP` 120 (measured in stage 9): one full Cozy clear of Act 1 reaches level 9, three reach 12, and about five clears of Act 2 reach 20. Full clears are about 118 foes in Act 1 and 145 in Act 2, counting surprises.
- **Measured:** bots that dodge finished every floor they tried: one class per floor on Cozy, and five class and floor pairs on Adventurer and four on Heroic. **Still to do:** the other class and floor pairs on Adventurer and Heroic. Elite shield knights now block 50% from the front, not 80%, because Sir Overdue took a Heroic Pyromancer nearly five minutes.

### Talents and Spell Forms That Change How You Play (stage 7)
- **Fifteen talents**, one for each of the first five spells of every class: one rank, third row, same points as before, so taking one means leaving out something else. Numbers in `src/data/twists.ts`, pure rules in `src/sim/twists.ts` (tested), what they do in a fight in `src/render/spellTwists.ts` (same shape as `gearPowers.ts`; its hits never set off other powers). `HeroComputedStats.twists` holds the learned ones.
- **Third forms** (`choice: 'c'` in `src/data/morphs.ts`): Scattered Stars (Lance in a fan of three), Hearth Moat (Kindle Ring around yourself, no target needed), The Long Crack (Bastion Slam in a straight line).
- **Checked for scaling:** with luck averaged out, each talent is worth about the same share of damage at level 8 in uncommon gear as at level 20 in rare gear. Single target 0 to 13%, four foes 0 to 25%, next to 13 to 26% for the old third-row damage talents. Whole builds made of them beat the Heroic Bellkeeper 12 to 15 s slower than the old builds and ordinary groups in about the same time. Nearly every number is a share of the spell's own hit or of Power, and new ones should be too.

### Weapon Swings, Spell Looks and Spell Reach (item B)
- **The hero is drawn in layers** (`src/render/heroRig.ts`): a body plus what is held (`hero_*_body`, `hero_warden_sword`, `hero_knight_hammer`, `hero_knight_shield`, `hero_pyromancer_staff`). Layers of a class share one canvas size, so they line up; `HOLD` has the hand each weapon turns around. The title screen still uses the whole drawings. If a hero drawing changes, cut its layers again.
- **Each spell has a move** (`MOVES`): slash, cleave, bash, whirl, slam, thrust, point or raise. Hits count at once, so a swing starts already drawn back.
- **How spells land** is in `src/render/spellLooks.ts`: thorns, flames, cracked ground, sparks, healing motes, bolts with a tail. It is only for show.
- **Reach:** `getSpellReach` in `src/sim/twists.ts` is the one rule for how far and how wide a spell hits. The fight and the action bar both use it. Spells the target is too far away for go dim. All texts speak of paces (10 pixels), never pixels.
- **Bug fixed:** the Pyromancer used to cast the Warden's weaker Hearthbolt, because both share the id. Use `getClassSpell(classId, id)` for reach and damage, never `SPELL_MAP`.

### Multi-Slot Named Saves & Autosave Manager (`src/sim/saveSlots.ts`)
- **Multiple Named Save Slots (`hearthbound.slots.v1`):** Seamless one-time migration imports any existing `hearthbound.save.v2` save into Slot 1 (`Main Expedition`) while keeping `hearthbound.save.v2` mirrored to the active slot.
- **Per-Character Level 1 Starts:** From the Title Screen (`TitleScreen.tsx`), players can name a new character, pick starting World Tier (`Cozy` / `Adventurer` / `Heroic`), and start any of the 3 classes fresh at **Level 1** in an isolated save slot without touching existing saves.
- **Save Anytime + Autosave Controls (`PauseMenu.tsx`):** `💾 Save Now`, `📑 Save As` named checkpoints, inline `✎ Rename`, `Load` / `🗑 Delete` any slot, `🏠 Title Screen / New Character`, independent toggles for **Autosave while playing** and **Autosave named milestone snapshot on Act Clear** (auto-snapshots `· Act 1 Complete` / `· Act 2 Complete` when Marcus or Bellkeeper Sentinel falls), plus `.json` Backup Download/Restore.

### The Deep Kettle & Loot Table Closure (item D)
- **Endless Subterranean Delve (`src/sim/deepKettle.ts`, `src/render/kettleVisuals.ts`):** Glowing brass hatch beside Campfire Sanctuary (Act 1) and The Dry Pier (Act 2) showing personal best floor plaque (`Best F{N}`). Enters `deep_kettle` (completely independent of Act 1/Act 2 run clears!).
- **Rotating Mutators & Scaling:** 5 mutators (`Boiling Steam`, `Gilded Spoils`, `Ember Surge`, `Tideglass Calm`, `Ironbound Vault`) apply real haste/HP/reward/chest modifiers; every floor scales HP, Magic Find, Hearth Dust, and Sunken Brass rewards, unlocking the glowing East Descend archway upon clearing all foes.
- **5th-Floor Traited Bosses:** Every 5th floor (`F5, F10, F15...`) spawns a returning boss with an extra heroic trait, boosted epic drop odds, and a guaranteed `+1 🎗️ Keepsake`. Saved in `rpg.deepKettle` (`bestFloor`, `totalFloorsCleared`).
- **Boss Chase Epic Closure + Soft Bad-Luck Pity (`src/data/items.ts`, `src/sim/loot.ts`):** Added 3 signature Helm/Boot Boss Chase Epics for bosses that previously lacked one — **Baron’s Gilded Baker Crown** (`crumb_crown`, Baron von Crumb), **Marrowby’s Living Vine Greaves** (`marrowby_roots`, Lord Marrowby), and **Admiral’s Brass-Trimmed Tricorne** (`admiral_tricorne`, Admiral Billowbeak) — all with visible hero looks & Wardrobe unlocks. Added soft Boss Epic Pity (`+4%` per dry boss kill up to `+24%`, resetting on any boss Epic drop, saved in `rpg.bossEpicPity`).

### Epics You Can See (item C)
- **Every Chase Epic changes the hero while worn, plus full Cosmetic Wardrobe / Transmogs (`src/sim/transmog.ts`):** 28 total looks in `src/data/epicLooks.ts` (all 16 Chase Epics + 12 milestone/class transmogs including *Cinder-Weaver Robes*, *Ironbark Gilded Bulwark Plate*, *Starlight Warden Cloak*, *Crown of the First Hearth*, *Ironbark Antler Greathelm*, *Clockmaker's Top Hat*, *Drowned Choir Halo*, *Solaris Sunfire Relic*, *Astral Constellation Edge*, *Admiral's Gilded Anchor*, *Phoenix Ember Stride*, and *Astral Starlight Walk*), drawn by `src/render/epicLooks.ts` & `spellLooks.ts`.
- **Wardrobe Tab (`C → ✨ Wardrobe`):** Pick any unlocked look per slot (or `Auto` / `Hide Slot`) purely cosmetically over whatever gear you equip, saved in `rpg.transmog` alongside `showEpicLooks`.

### The Full Retune (stage 9)
- **Act 1 bosses:** Grumblepaw 2000 health, Elder Slime 1800, Matriarch 2700, and `ACT1_MINI_BOSS_HP` in `src/sim/difficulty.ts` for the higher tiers. Results are in `ROADMAP.md` §1.
- **Bosses no longer walk home and heal indoors** (`givesUpChase` in `src/sim/encounters.ts`): a ranged hero backing up to the door of a lair used to reset the fight. The Elder Slime still gains a little health when a slimeling reaches him, which is his own move.
- **Veyra** aims her pages ahead of a walking hero and sends every third cast out as a ring, from Adventurer up (`planPages` in `src/sim/act2Moves.ts`). On Cozy she aims straight and never sends a ring.
- **The Bellkeeper's toll and slam** can always be dodged: the slam lands right with the ring, or late enough for a second hop (`getSlamWarnSec` in `src/sim/act2Bosses.ts`). Before, a Heroic hero at some distances could not clear both.

### The Bestiary (roadmap idea E)
- **Where:** the Foes tab of the Campfire Hub (`B`), `src/ui/BestiaryPages.tsx`. 33 pages in 5 chapters, written in `src/data/bestiary.ts`, rules in `src/sim/bestiary.ts`.
- **A page** is a dark shape until the hero first fights that foe, then shows its drawing, a joke and its moves. Enough wins (10 for ordinary foes, 1 for bosses) fill it and add how to beat it.
- **Losing teaches:** a foe that beats the hero gives its tip away at once, on the banner and on its page (`learnFromFall`). The banner stays up as long as its text takes to read.
- **A full chapter** pays 2 keepsakes (Tricksters 1), once per save: 9 in all, about one run's worth.
- **Saved** in `rpg.codex` as `metFoes`, `lessons` and `chaptersClaimed`. Older saves open pages from their kill counts.
- **Keep the tips true:** when a foe's rules change, check its page. A new kind of foe needs a page; a test fails without one.

### Deeds and Titles (roadmap idea F)
- **Where:** the Deeds tab of the Campfire Hub (`B`), `src/ui/DeedsList.tsx`. 20 deeds in `src/data/deeds.ts`, rules in `src/sim/deeds.ts`. Each gives a title to wear under the hero's name, and nothing else: no deed changes balance.
- **Two kinds:** most are counted from the save (`COUNTS`), so older heroes get theirs on the first load. Five are won in a single fight (`getFightDeeds`): any mini-boss unhurt, and Marcus and the Bellkeeper on Heroic, or unhurt on Adventurer and up.
- **Unhurt** means nothing at all hurt the hero since that boss took notice (`fightSince` and `lastHurtAt` in the canvas).
- **Saved** as `rpg.deeds` (`done`, `title`). The message waits until the one before it has been read.

### Polish So Far (P2 and P3)
- **Ending choice on every win:** beating Marcus or the Bellkeeper again shows the closing card where the hero stands, with fresh run, sail, or stay. Loot on the ground comes along on leaving.
- **Drawers** start higher, so small windows show about twice as much. While a drawer is open on a window up to 1440 px wide, the prompt pill is left out (E still works). Messages show on top of drawers.
- **Labels** (`src/render/labelSpots.ts`): floating texts stack, loot names get rows of their own, and messages stay as long as they take to read.
- **Dungeon rooms** (`src/render/floorDressing.ts`): each has a surface (earth, flagstone, plates or planks), a back wall with something on it, pillars that fit the place, braziers, and clutter that keeps clear of doors, chests, herbs, vents and boss circles. A new room needs an entry in `DRESSINGS`. Keep it dim, so attack warnings stand out.
- **Open country:** `act1Ground.ts` (grass, worn trails, creek banks, ferns, logs, flowers, pines, boulders) and `act2Ground.ts` (paved roads, silt, reeds, broken slabs, ruins between the zones). Shared shapes are in `scenery.ts`. Nothing there is solid and nothing hides what a hero looks for; tests check that.
- **Frame rate:** foes' health bars are stretched instead of redrawn, and `offscreen.ts` leaves out of the drawing whatever stands far off screen. Standing at the Dry Pier costs about half of what it did. Measured at 1600×900 on the player's PC: 230 to 240 frames a second, also in a fight with a whole pack.
- **Sounds:** the same tone asked for many times at once plays once, and thuds vary a little. Sine tones carry tunes, so they never drift.
- **Combat feel & player safety (`src/sim/combatFeel.ts`):** 220ms spell input queue (no more dropped presses right before GCD ends), hold-`1` filler repeat, hold right-click continuous mouse steering, `window.blur` stuck-key clearing, 38–48ms hit-stop on Ultimates & boss kills, live HUD status pills (`⚡ Off-Balance`, `🛡️ Ward`, `🕸️ Hobbled`), `Space` Hop recharge pip + low-HP edge vignette & urgent `Q` Flask pulse, off-GCD `[6]` visual fix, updated `PauseMenu` controls & Zod-validated `.json` Save Backup Download/Restore, and Vite `pixi`/`vendor` chunk splitting.

### First-Time Hints (P1)
- **What the player sees:** a small card on the left and a bouncing arrow over the thing it is about, once per thing. `G` or "Got it" closes it, and it also closes by itself. The switch is on the title screen and in the pause menu, which also has "Show all again". New heroes start with hints on, older saves with them off.
- **Where:** texts, ranges and priority (the order of the list) in `src/data/hints.ts`; the pure rules in `src/sim/hints.ts` (`pickHint`, tested); what is near and what is true right now in `src/render/hintSources.ts`; timing and the arrow in `src/render/hintRuntime.ts`; `src/ui/HintCard.tsx` and `HintSwitch.tsx`. Saved as `hints: { on, seen }`.
- **Adding one:** add it to the list, then one line in `collectHintSpots` (stands somewhere) or `collectHintMoments` (is true of the hero). Only `urgent` hints may appear during a fight. Add a hint whenever a new kind of thing goes into the world.

### Sets, Named Rares, Chests, Mimics and Treasure (stage 6)
- **What can drop:** a rare may turn out to be a set piece (teal, `GEAR_SETS`, two sets per act, bonuses at 2 and 4 worn) or a named rare (amber, `NAMED_RARES`, four per class, each changing one spell). Names and texts are in `src/data/relics.ts`; odds, numbers and lookups in `src/sim/relics.ts`. `generateSmartLootItem` takes `owned` so missing pieces come first, and `plain` for quest rewards. In the canvas always roll through `rollGear`, which fills in `owned`.
- **What they do:** `src/render/gearPowers.ts` runs every set, named-rare and rune-pair effect from a few hooks (`onCast`, `onCrit`, `onFlask`, `onHop`, `onHurt`, `step`). Its own hits are passed with `skipProc`, so powers never set each other off.
- **Rune pairs (`RUNE_PAIRS`):** six pairs, both runes worn in any two pieces. Listed at Orin's forge and in the gear panel.
- **Chests (`src/sim/chests.ts`, `src/render/chestRuntime.ts`, `src/render/chestVisuals.ts`):** wooden, brass 🔑, royal 👑 and buried treasure. Everything is rolled, handed over and saved the moment the chest is touched. Loot lies in `groundLootEntities` with a negative `age` and a `from` point until it hops out, so leaving or reloading mid-show loses nothing.
- **Keys:** `rpg.chestKeys`, at most 9 of each. From named elites, mini-bosses, champions and finished quests; act bosses always give a royal one. Measured per run: about 3 brass keys for 3 to 4 brass chests, and 1.3 royal for 1.
- **Drop budget:** chests give about 10 things in Act 1 (9 before) and 13 in Act 2 (13 before), treasure and mimics counted, with slightly fewer epics than before.
- **Mimics (`src/sim/mimic.ts`, `src/render/mimicFight.ts`):** 14% of wooden chests from hero level 5, decided by the run's seed. A leap, a leap, then coins; a missed leap leaves it dazed. All three classes beat it on every tier; standing still on Heroic costs over 80% of the health bar for the Warden and Pyromancer.
- **Treasure maps (`src/data/treasure.ts`, `src/sim/treasure.ts`, `src/render/treasureHunt.ts`):** one per act at a time, eight spots each, only where the hero can cope. A red X on the map and ground, `E` to dig, and half the time two rivals turn up.
- **Epic texts:** several said something the code never did. They now match, and are looked up by passive (`PASSIVE_TEXTS`) so old items read right. Mirehopper's hop splash and Tideglass's faster spell 5 were missing and are now real.
- **Camera:** in dungeons the view slides 250 px past the right wall, so nothing hides under the map panel.

### Camp Life
- **Where things live:** people, fish, spots and meals in `src/data/camp.ts`; rules in `src/sim/campLife.ts`; drawing and fishing in `src/render/campLife.ts`; the drawer in `src/ui/ResidentPanel.tsx`; who is still missing in the Camp Hub's Folk tab.
- **Who moves in** is read from the Codex (`getResidents`), so older heroes find everybody home: Hattie the cook (Elder Bramble Slime), Barnaby the fisher (Thornback Matriarch), Pemberton (Mouse Baron) and the Hunt Board (any named elite). Only the announcement is saved (`camp.met`).
- **Fishing:** three spots per act, three bites each per run. `E` casts, and `E` again within 1.15 s of the float going under. A miss costs nothing.
- **Meals:** six, one at a time, until the next New Run. Each is worth about half a talent.
- **Hunts:** one per act per run. `markWanted` gives a named elite 1.5x health, 1.15x hits and one more trait, for 25 or 35 Dust and a brass key. Foes are rebuilt from the seed, so it is called again after a reload.
- **The stall:** three rares dealt from the run's seed and one brass key for 60 Dust. Only what was sold is saved.
- **Keepsakes (`rpg.keepsakes`, `getKeepsakes` in `src/sim/bounties.ts`):** the only thing camp upgrades cost. Mini-bosses leave 1, act bosses 3, and 1 more each on Heroic; roaming elites, ambushes and quest foes leave none. Ranks cost 1, 2 and 3, so buying all nine upgrades takes about six runs. Older heroes start with up to 6, and keep everything they bought.
- **New upgrades:** Flask Rack, Beeswax Candles (longer blessings), Glow Jar (keep some Glow after a fall), Tackle Box (more bites) and Pemberton's Second Shelf. None of them adds damage. Every bought upgrade stands in both camps (`src/render/campProps.ts`) and grows with its rank.
- **No new pet:** the Lantern Owl camp upgrade already flies along and fetches loot.

### Story Quests (six per act)
- **Where things live:** the twelve quests, their words and spots in `src/data/storyQuests.ts`; the rules in `src/sim/storyQuests.ts`; scenes, markers and timing in `src/render/questRuntime.ts`; screens in `QuestLogPanel.tsx`, `StoryQuestCard.tsx` and the tracker under the map (`storyQuestTrack.ts`).
- **Flow:** Rowan (Act 1) and Orin (Act 2) offer one quest at a time, from two levels below it. Each ends with one of three rewards: two rare items for the hero's class, or a pouch. The last quest of each act also asks who gets the lantern, which gives a small lasting perk (`getGiftPerks`).
- **Step kinds:** light, recover (guarded), search (warmer and colder), hunt, escort, defend. Only finished spots and ambushes are saved (`storyQuests` in the save), so a fall or a reload starts just the current scene over. New Run keeps quests.
- **Quest foes** have an `eventId` starting with `quest-`, never count toward clearing, and leave with the scene.
- **The Keeper's Cellar (`keepers_cellar`)** opens for good once its hatch behind the Old Mill is found.

### A Gentler Start on Cozy
- `getNewHeroMercy` softens every hit from 58% at level 1 to full at level 8. `PLAIN_HIT_GAP_SEC` makes foes take turns with plain hits. Cozy bolts aim once (`trackLockSec: null`), so a sidestep beats them. Champions wait for level 5 ground and come two to a pack (`CHAMPION_MIN_LEVEL`, `CHAMPIONS_PER_PACK`).
- **Named elites stay in the fight (`givesUpChase`):** they go home and heal only once the hero has really left them, never because a swoop or blink carried the fight too far.
- On every tier, named elites keep `ELITE_SPACING` (700 px) from each other and from mini-bosses, and the wandering mini-boss stays `WANDERER_CAMP_GAP` from the Act 1 campfire.
- **Info buttons:** `HelpTip` shows the texts in `src/data/help.ts`. Update them when a rule they describe changes.

### How Sturdy Act 2 Is (`ACT2_TOUGHNESS` in `src/sim/difficulty.ts`)
- **Why:** the player's level 13 Pyromancer (165 Power, 43% Crit, 50% Haste) deleted everything on Adventurer. Tests agreed: packs died in 1 to 2 seconds, and the Mosskeeper lost to a hero standing still.
- **Regular foes** from native level 11 up have 2.4x health on Cozy, 4.2x on Adventurer and 2.2x on Heroic, where the tier itself already adds health, two levels and damage. **Mini-bosses and elites** have 1.1x / 1.7x / 1.5x, the Bellkeeper 1.1x / 1.5x / 1x.
- **Act 2 bosses act more often** (`getAct2BossPause`) on Adventurer, and faster again below 40% health on Adventurer and Heroic. Warnings never got shorter.
- Lord Marrowby's swell is measured before the extra health, so popping him asks for the same damage as before. Quest waves use lighter foes (`COMPANY_HP`).
- **Measured after:** with the player's gear, packs take 4 to 10 seconds and the Mosskeeper about a minute, and standing still loses. See `ROADMAP.md` §1 for every boss. Heroic at 4.2x and 2.8x was tried: ordinary packs beat a level 16 Pyromancer, so do not raise it without testing that class.

### The Living Wilds (both acts)
- **Separate runs:** each act has its own seed, hero level and progress (`createActRun`). **New Run** restarts only the current act. Runs saved before this keep their progress.
- **Named elites:** 28 written foes (`src/data/wilds.ts`). Each run deals 5 in Act 1 and 6 in Act 2 onto random open spots, with helpers and 1/2/3 traits on Cozy/Adventurer/Heroic. Three more (`DEEP_ELITES`) run the second floors. The Foes tab records each one beaten.
- **Champion packs:** three packs in each overworld and one in most dungeons are crowned with a shared trait (on Cozy only from level 5 ground).
- **Surprises:** each run deals 4 in each act (peddler under attack, lantern thief, burrowing ambush, wandering mini-boss), plus wayside shrines with a timed blessing. Only finished ones are saved.
- **Code:** rules in `src/sim/wilds.ts`, drawing and timing in `src/render/wildsRuntime.ts`. The wilds use their own random stream, so adding to them never changes a saved run's other foes.
- **Reloads and falls:** a reload inside a dungeon resumes at its entrance, a fall names what beat you, and `H` asks twice during a boss fight.

### Gear, Loot, Inventory, Stash & Town Hub
- **Pawn-Style `% DPS Upgrade` Scoring (`src/sim/stats.ts`, `src/ui/ItemTooltip.tsx`):** Class-specific DPS stat weights (`Power`, `Crit`, `Haste`, `Vitality`, `MoveSpeed` + Chase Epic passive bonuses) shown as green `▲+X%` corner badges on bag/vault tiles, upgrade count pill in Backpack header, color-coded upgrade/downgrade banners in tooltips, and inline toast tags.
- **Inventory & Town Stash (`src/sim/inventory.ts`, `src/ui/CharacterPanel.tsx`, `src/ui/StashPanel.tsx`):**
  - **30-Slot Backpack** + **48-Slot Campfire Vault (Town Stash)** shared across all 3 classes (interactive chest in Campfire Sanctuary, `V` hotkey, slot filter tabs, `⇅ Sort`, 1-click Deposit/Withdraw).
  - **Item Lock (`Shift+Click` → `🔒`)** protects items from right-click salvage, `Salvage Junk`, and **`Salvage ↓`** (one-click Salvage All Unlocked Non-Upgrades).
- **Campfire Sanctuary Hub:**
  - **Kettle-Keeper Rowan (`R`/`E`, `src/ui/RowanDialog.tsx`):** Contextual quest lore, World Tier switcher, and **5-Slot Mystery Relic Gambling** (`35–50 Dust`) with boosted Rare/Chase Epic odds.
  - **Campfire Hub (`B`, `src/ui/CampfireHubPanel.tsx`, `src/sim/bounties.ts`):** Six tabs: Bounties, Upgrades (nine, including the orbiting **Lantern Owl** that fetches loot & pecks foes), Folk (who has moved in), Foes (the bestiary), Deeds, and Relics (epics found, `+5%` permanent MF each, plus sets and named rares).
  - **Campfire Kettle Teas (`src/render/weather.ts`):** 4 brews changing weather/mood/buffs (`Pine Classic`, `Misty Mint` rain, `Spiced Cider` embers, `Starlight Chamomile` fireflies + secret wisp).
  - **Campfire Training Dummy + Live DPS Meter:** Southeast of the campfire (`isDummy: true`), Tab-targetable, wobbles on hit, excluded from Act 1 clear counts, drives the top-left rolling **Live DPS Meter** (`DPS`, `Peak`, `Total`, `↺` reset).

---

## 3. Installed Local Tooling (`tools/` & System)
- **`@assetpack/core` (`.assetpack.js`, `npm run assets:pack`):** Official PixiJS v8 asset pipeline—compresses PNGs to WebP (50–84% smaller), packs `{tps}` sprite folders into texture atlases, and generates `public/assets-packed/manifest.json`.
- **`pixi-filters` (v6 for PixiJS v8):** GPU post-processing shaders (`GodrayFilter`, `ShockwaveFilter`, `GlowFilter`, `DropShadowFilter`) ready for Act 2 sunbeams/caustics, boss shockwaves, and Epic glow.
- **`zod`:** Runtime schema validation for save migrations & LDtk level JSONs.
- **`tweakpane` (devDependency):** Lightweight dev-only in-game tuning/debug panel for live balancing.
- **Playwright (`@playwright/test`, `npm run test:e2e`, `tests/smoke.spec.ts`):** Headless Chromium E2E smoke tests against `http://localhost:5173`.
- **`tools/art-pipeline/process_sprites.py`:** Flood-fill `#FF00FF` chroma-key cleaner (handles enclosed magenta pockets; supports `.png`/`.jpg`/`.webp`). Run via `npm run art:process` using project `.venv` (Python 3.14, `pillow`, `numpy`).
- **`tools/ldtk/LDtk-1.5.3-installer.exe`:** LDtk level editor installer.
- **`tools/audacity/` + System FFmpeg + LMMS 1.2.2:** Portable Audacity 4.0.2 (`Audacity4.exe`) for audio editing, FFmpeg on PATH for batch loudness/OGG conversion, and **LMMS** DAW (`winget`) for composing looping Act background music.
- **Desktop Art Editors:** **Krita 5.3.5** (painterly 2D sprites/backdrops) & **Inkscape 1.4.4** (SVG standees/icons) installed via `winget`.

---

## 4. Save State & Important Gotchas
- **Save Key:** `localStorage['hearthbound.save.v2']` (`src/sim/save.ts`). Always preserve backward compatibility—the user plays on a real persistent save (currently Lv 15+, 1700+ Dust, Epics in gear/bag/vault).
- **Runs are saved (`rpg.run`, `src/sim/runSnapshot.ts`):** foes are rebuilt from the run's seed + starting hero level, then kills/chests/herbs/lanterns/ground loot are replayed. Keep mob, chest and herb `id`s stable, and call `persist()` after anything that changes run state.
- **Act 2 is part of the saved run** (`run.act2` holds the waystone, shrine, floodgates and clear reward). A new area must be added to `AREA_ID_SET` in `runSnapshot.ts`; leaving one out is a type error.
- **Ultimates (`src/sim/ultimates.ts`):** their own hits deal 20% to bosses, full damage to everything else. Pass the ultimate's spell id to `applyDamageToMob` for any new ultimate damage, or it skips that rule.
- **Act 2 boss damage** lives in `ACT2_BOSS_DAMAGE` (`src/sim/act2Bosses.ts`); their health is in `act2Dungeons.ts`.
- **Talent pacing (`src/sim/talents.ts`):** one point at level 1 and every second level, plus one for each act boss's first win. Capstones need level 15 and 5 points in their branch. `refundTalentsIfOutdated` runs on load: a saved tree the rules no longer allow comes back as free points. Any rule change must go through it.
- **Talents that change spells** use `perRankEffects` in `src/data/talents.ts`; `computeHeroStats` sums them into `stats.talentEffects`, which the canvas reads.
- **Levels (`xpForLevel`)** grow gently to 20, then steeply. **Regular foes drop gear 18% of the time** before Magic Find, mostly uncommon or better (`RARITY_DROP_CHANCES` in `src/sim/loot.ts`).
- **Off balance:** on Adventurer and Heroic each ground attack that lands makes the next within 7s hurt more (`getOffBalanceMult`). Send new ground attacks through `hitByGroundAttack`, not `damageHero`. Straight volleys from Veyra and the Crab use `volleyMult` instead. Ordinary foes skip the penalty: pass the attacker as the third argument.
- **Second moves (`src/sim/act2Moves.ts`):** Mosskeeper's Cogwheel Burst (step out, then back in), Frog's Belly Flop (lands where the hero is heading), Veyra's Spilled Ink (trails from her feet; never while her mirrors are up, or it would give her away) and the Crab's Tidal Scuttle (bait him into a pillar and he flips over). Mosskeeper, Frog and Crab alternate them with their first move through `takeSecondMove`.
- **Act endings:** both acts' closing cards go through `chooseEnding` (travel, farm a fresh run, or stay). Leaving picks up the boss's drops first.
- **Sprites that face left** (boar, Matriarch, badgers, bear) must be listed in `LEFT_FACING_ART` in `HearthboundCanvas.tsx`, or they walk backwards.
- **Boss damage goes through `computeBossDamage` (`src/sim/difficulty.ts`):** author numbers at the boss's native level; World Tiers scale them.
- **Keep `HearthboundCanvas.tsx` Clean:** it is very large (about 7,300 lines). Put new fights, scenery and timing in modules of their own, the way `southFights.ts`, `frontierFights.ts`, `deepFloors.ts` and `gearPowers.ts` do, and only call them from the canvas.
- **WebGL Browser QA Note:** If a long-lived automated browser session stops mounting `#root`, start a fresh browser session; `src/main.tsx` includes `RootErrorBoundary` to surface any real runtime error visibly.
- **Edits reload open games:** any change to `HearthboundCanvas.tsx` or what it imports forces a full page reload in every open dev-server tab, ending the fight in progress. Work in a separate copy while someone is playing.

---

## 5. Later: Act 3 (*Amber Tidecoast*, Lv 21–30)
- Comes after the roadmap, once Acts 1 and 2 feel right. Build it on the same `ActId` + `ALL_INTERIOR_SPECS` + `ActsPanel` travel pattern as Act 2.
- **A new area** needs its id in `AREA_ID_SET` (`runSnapshot.ts`), in `isAct2Area` or its own act's check (`areaRuntime.ts`), and a look in `DRESSINGS` (`floorDressing.ts`). **A new foe** needs a row in `MOVEMENT` (`encounters.ts`), a drawing in `resolveMobTexture` (`entityVisuals.ts`) and a bestiary page.
- Where every module lives is listed in `AGENTS.md` §1.
