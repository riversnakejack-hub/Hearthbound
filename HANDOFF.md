# Hearthbound — Session Handoff & Continuation Brief

> **How to resume in a brand-new chat:** Open workspace `C:\Users\marco\OneDrive\Desktop\Hearthbound` and tell the agent:
> *"Read `AGENTS.md`, `HANDOFF.md` and `ROADMAP.md` first. Then go on at “Start here” in `HANDOFF.md`."*

---

## Start here (2027-01-02, end of a long session)
**State:** the polish round (`ROADMAP.md` section 6, part Q) is built. 807 tests, the build, all browser tests and all 18 stories pass.

**Git:** the player had everything committed and pushed to `main` at the end of that session. That covered this work only: ask again before the next commit or push.

**Waiting for somebody else:**
1. **The player's ears:** the new hit sounds (`src/audio/sfx.ts`, by weight of the hit) were measured, never heard.
2. **Antigravity's replay of the first hour** (job 6, brief in `assets-raw/reports/BRIEF-4-replay.md`, report to come in `playtest-4.md`). The player has the prompt; whether it was started is not known here. Until the report is there, copy nothing under `src/` into the project: it reloads that game, and a run was lost to this before. When it comes, check each problem in the game first. Most were real so far, a few were not.

**Next, in this order:**
1. What the replay finds, then tick Q1.
2. **Act 1 bosses are over too soon on Adventurer.** An average player needed 17 to 32 s for the bear, the slime, the Matriarch and the Baron (the aim is 35 to 80) and 41 to 60 s for Marcus (60 to 120). That was one fight per hero, so play three or more before changing `BOSS_STAMINA` (`difficulty.ts`). All 14 bosses were played with all three heroes: 47 of 48 fights won. Acts 2 and 3 last about as long as they should (47 to 118 s). Worth a look in the same round: what hurt most was Bell Toll and Rolling Cheese for the pyro, and Cogwheel Burst for the warden (the one fight lost, to the Mosskeeper).
3. **The pond behind the garden** (`ROADMAP.md` section 6, part R), the player's own idea. First settle the fish list (names, sizes, when and where they bite), then write Antigravity's art prompt from it, then build. The player was asked whether to start it and has not answered.
4. On hold until the player asks: trophy hall, secret spots from trips, a fishing contest, more raid moves. Controller and Steam come last.

**How to work here:** in a copy, never in the folder itself, because the player often plays from it.
```
python tools/workcopy.py make <empty folder> 5287     then there: npx vite --config vite.qa.config.ts
python tools/workcopy.py list                          in the copy: what would go over, and whether somebody changed the project meanwhile
python tools/workcopy.py sync                          in the copy, when everything is green
```
Ports 5173, 5174 and 5199 are the player's, 5310 is Antigravity's. For small checks of your own use `tools/playtest/lab.mjs`, for fights `play.mjs`, for stories `stories.mjs`, for windows `windows.mjs`, for drops and Dust `loot.mjs`. The game-testing skill explains them.

---

## 0. Where We Are Right Now (2027-01-02)
**Then this.** Acts 1 and 2 are finished (`v1.0`, `v1.1`, and the controller refactor are in git). **All three acts can be played from start to end**. What follows is a long round of upgrades, listed in `ROADMAP.md` section 6, before any fourth act.

- **Act 3, Amber Tidecoast, is complete:**
  - Harbor, coast and tide, three dungeons (Sea-Glass Grotto, Old Signal Tower, Barnacle Drydock), the gate (3 lenses + 45 foes), the Great Lighthouse, and an ending.
  - **Four bosses** with moves reshaped from World of Warcraft fights: Captain Clackclaw, the Lighthouse Wisp, the Tide-Glass Kraken and the three-phase Old Barnacle King. Rules in `act3Bosses.ts` + `act3Moves.ts`, fights in `act3Fights.ts` and one file per boss. More moves at once on Adventurer and Heroic.
  - **Six story quests** from Orin (Keeper Maren's story), with two new kinds of step: `race` (touch spots in order before time runs out) and `search` with `lowTide`.
  - **Six epics** with powers of their own (`EPIC_POWER` in `relics.ts`, `gearPowers.ts`), **ultimate forms** at Lv 25 (`getUltimateForm`), the **Sun-Balcony** (500 Dust after Act 3), three deeds, and a **Tidecoast Gauntlet** of its own in the Boss Rush.
- **Polish comes before new content (the player, 2027-01-02).** The list is in `ROADMAP.md` section 6, parts P and Q.
- **The big upgrade (`ROADMAP.md` section 6):**
  - **Garden:** finished, see "Player Housing & Garden". It is a place of its own behind the cottage door, painted by Antigravity, and every room now fills the screen between the panels.
  - **First steps of a new player:** a fall stays announced until the hero walks off, one health bar per boss, targets let go when far away, a moment of calm on entering a dungeon, chests open with `E` (a cursed one only with `E` or a click), posts that want a light have a gold ring, and everybody who talks has a speech bubble (`talkBubble.ts`).
  - **Starting points for tests:** `?preset=act1-boss-adventurer&hero=knight&speed=2` on any dev server. Saves live in memory only while it is on. See the game-testing skill.
  - **Loot, quests, difficulty, fishing, trips, harbor, pets, boards, talents:** done, each with a part of its own below.
  - **The last stretch (2027-01-02):** lantern vows, a market stall, roaming giants, kettle sips, sights with postcards, a collection page, boss medals and moves in the Codex, a big map (`L`), screen settings, an away card, sounds of places. See "Vows, the Stall, Giants and Postcards" and "Codex, Map and Screen".
- **Art waiting to be used:** `assets-raw/upgrade-art/` has 77 checked SVGs from Antigravity (fish, crops, pets, harbor repairs, home pieces, rods, camp). Their file names are the ids to use.

- **Done (Phase 2 Pre-Act 3 Architecture Refactor):**
  - Extracted 4 cohesive, zero-behavior-change controllers out of `src/render/HearthboundCanvas.tsx` (~1,210 net lines removed; `HearthboundCanvas.tsx` down to ~8,630 lines):
    - `src/render/interactController.ts` (`findNearestInteractablePrompt` + `executeInteraction`)
    - `src/render/heroInputController.ts` (`attachHeroInputController` — keyboard/mouse/wheel bindings, primed for Phase 4 Gamepad support)
    - `src/render/hudSnapshotBuilder.ts` (`buildHudSnapshot` + `formatQueuedFindBanner`)
    - `src/render/bossAiController.ts` (`stepMobSpecialMove` — clean dispatch for all Act 1, Act 2, and Steeped Pasture bosses/elites, ready to accept Act 3 bosses)
- **Done (Phase 1 `v1.1` Polish & QoL — committed at `e74eebe`):**
  - **1A. Two-Channel Toasts, Smart `Tab` Targeting & Nameplate Declutter:**
    - Separated fleeting combat warnings (`heroState.combatWarning` → `.hb-combat-warning` in `ActionBar.tsx`, `1.8s` timer) from milestone/reward/unlock toasts (`statusMessage`) so spell-cooldown/target prompts never overwrite boss victory or deed banners.
    - Updated `selectNextTabTarget` (`src/sim/combat.ts`) to skip `Campfire Training Dummy` (`isDummy`) whenever any real hostile mob is within target range (still targets the dummy when practicing alone in camp).
    - Added a vertical enemy nameplate & HP bar decluttering pass in `HearthboundCanvas.tsx` reusing `stackAbove` + `guessLabelWidth` from `src/render/labelSpots.ts` so clustered packs don't stack bars on top of each other.
  - **1B. Cottage & Small-Screen UX Polish:**
    - Live **Cottage Floorplan Minimap** in `src/ui/Minimap.tsx` showing the active room (`HOME_ROOMS`), garden courtyard, all 6 garden beds (glowing green when harvest-ready), and active visitor dot (`VISITOR_POS`).
    - Auto-closes the `Home` drawer when clicking `Step Back Outside to Camp` (`App.tsx`), lifted `🪑 Decorate & Cook [E]` cleanly above the hearth flame (`housingRenderer.ts`, `y: -24`), and nudged right-side drawers to `top: 102px` under `<= 1560px` (`index.css`) so they clear the 2-row top nav bar.
  - **1C. Cozy Loot Filter & 3 Saved Build Loadouts (`src/sim/loadouts.ts`):**
    - **Auto-Dust Loot Filter** (`off` | `common` | `uncommon` | `rare`, persisted in `rpg.lootFilter`): automatically salvages non-upgrade, non-collectible, non-epic drops on pickup only when the slot is already filled (`CharacterPanel.tsx` Bag actions).
    - **3 Saved Build Loadouts per Class** (`rpg.loadouts`, `CharacterPanel.tsx` → `⚡ Loadouts` tab): save & 1-click swap equipped Gear (swapping cleanly with Bag, never touching Stash), Talents, Spell Morphs, and Wardrobe Transmog.
  - **1D (Partial). Steeped Pasture Speed-Clear Teacup Medals (`getJokeLevelMedal` in `src/sim/jokeLevel.ts`):** Gold (`<= 45s`), Silver (`<= 75s`), Bronze (`any clear`) displayed on both the camp Strange Portal label (`jokeLevelBuilder.ts`) and Steeped Pasture HUD pill (`UnitFrames.tsx`).
- **Done (Committed at `76ee2b2` — `v1.0` Acts 1 & 2 Complete):**
  - **J. A Snail to Ride — `Mossback`** (`src/data/mount.ts`, `src/sim/mount.ts`, `src/render/snailMount.ts`, `mount_snail_body.svg`, `mount_snail_shell.svg`): Giant Moss-Snail camped at Act 1 Campfire Sanctuary (and Act 2 Dry Pier once befriended). Feed 3× (prefers garden crops, falls back to 12 Dust) to unlock mounting outdoors with **`Z`** (plus HUD `🐌 Ride [Z]` pill). Grants **`+45%` speed on Act 1 & Act 2 roads** (`+25%` off-road), emits a sparkle trail, tints its shell automatically to Orin's active `cloak` dye, knocks you off on enemy hit (`4.0s` remount CD) or spell cast (`1.2s` CD), and awards the `Snail Whisperer` deed + First-Time Hint.
  - **M. Hidden Joke Level — *The Steeped Pasture*** (`src/data/jokeLevel.ts`, `src/sim/jokeLevel.ts`, `src/render/jokeLevelBuilder.ts`, 4 hand-authored mob/boss SVGs + `sovereign_kettle_trophy_side.svg`): Unlocked via the **Suspicious Kettle Stone → The Strange Portal** in southern Campfire Sanctuary (`425, 1480`; requires Act 1 clear or Lv 7 + 25 Dust, or free with Act 1 clear + tea/cheese cottage decor). Standalone `steeped_pasture` arena (excluded from Act clear counts & cold-resume) with checkered picnic blankets, porcelain teacup pillars, whimsical `'joke'` music & teapot whistle SFX, 9 comedic foes (**Marching Teapot**, **Sir Turnip-at-Arms**, **Bouncing Wheel of Cheddar**), and **★ The Sovereign of Steeped Tea** (3 dodgeable telegraphed moves: *Rolling Boil Ring*, *Shortbread Squall*, *Royal Steep Slam*). Rewards **Sovereign’s Tea-Cosy Trophy** (Cottage trophy with front & side view + shake interaction), **Royal Tea-Cosy Crown** (Wardrobe helm), 4 Bestiary pages, and the `Guest of Honor` deed.
  - **K. Dyes at Orin’s Forge** & **N. Player Housing & Garden** + stages 0–9 + P1–P3 + A–I + L — all complete.
- **Next up:** see “Start here” at the top.
- **Git:** `feat/living-wilds` is merged into **`main`**. New work is committed straight on `main`, which can be ahead of `origin` (`https://github.com/riversnakejack-hub/Hearthbound`): check with `git status -sb`. Commit or push only when the player says so.
- **Working order:** the player likes work to go straight down the list. Finish a stage, run full verification (`typecheck`, Vitest, `build`, Playwright E2E, live check on `localhost:5173`), bring `AGENTS.md` / `HANDOFF.md` / `ROADMAP.md` up to date, then start the next.
- **How the player works:** simple words, and they play live on `http://localhost:5173` (currently Lv 21 `"Main Expedition"` Ironbark Knight + `"aurelius"` Lv 1 Pyromancer saved in browser `localStorage` — **NEVER corrupt or delete `"Main Expedition"` or `"aurelius"` during QA; always clone into a temporary `"QA ..."` slot via `Save As` and delete only that temporary slot afterward!**).
- **What the player wants:** Diablo 2 mixed with a cozy solo MMO. Both acts should feel extensive. Cozy is chill, Adventurer a clear step up, Heroic very hard but fair with dodging. Levels, talents and drops should come slowly.

### Known gaps
- **Ears needed:** the new sounds were measured for loudness, but nobody has listened to them yet.
- **Not tried by the bots yet:** the named rares of the pyro and the knight, and half of the rune pairs. Sets, songs, the warden's rares and seven pairs were.
- **Heroic, last full round:** a good bot won 75 of 84 fights, every boss against every hero. The closest ones are the Matriarch and the crab for the warden and the Baron for the pyro. Cozy was not played again after the last fairness changes, which only make fights easier.
- **By hand:** balance was tuned with bots, so play it yourself before trusting a number.
- **Small screens:** camp names can hide under the top-left panels.

### Setting up on another machine
1. Node 24 was used here. Run `npm install`, then `npx playwright install chromium` for the browser tests.
2. Start the game with `npm run dev -- --port 5173 --strictPort`.
3. Only for cleaning up sprites: make a `.venv` and install `tools/art-pipeline/requirements.txt` into it. The tool downloads in `tools/` are not in git; `tools/README.md` says where they come from.
4. `assets-raw/` (the sprites before clean-up) is not in git either. The game does not need it, but to rework a PNG, copy the folder from the first machine.

### Which document is which
- `AGENTS.md`: where things live and the rules that must not be broken. `HANDOFF.md`: what is built and how it works. `ROADMAP.md`: what is next, and boss results.
- `ACT2_PLAN.md` and `POST_MVP.md` are the first plans, kept for history. Where they disagree with the files above, they are out of date.

### How fights are tested
`tools/playtest/play.mjs` plays real fights in the real game with players of four skill levels (relaxed, average, good, expert), for any boss, hero and tier, at several times the speed or slowly enough to watch. How to use it, what results to aim for, and every lesson learned so far are in `.claude/skills/game-testing/SKILL.md`. Example: `node tools/playtest/play.mjs boss=king hero=all tier=heroic skill=good runs=3`.

---

## 1. Current Project Status
- **Location:** `C:\Users\marco\OneDrive\Desktop\Hearthbound`
- **Dev Server:** `npm run dev -- --port 5173 --strictPort` → `http://localhost:5173/`
- **Checks (Last Verified Green):** `npm run typecheck` (`0` errors) · `npm test` (**807 Vitest tests across 110 files**) · `npm run test:e2e` (**6/6 Playwright E2E tests** covering Act 1 + Act 2 Orin Forging/Wardrobe + Named Lv 1 Multi-Slot Save/Reload/Switch + Orin Dye Vat & Hearthside Cottage/Garden + Mossback Snail Mount, Steeped Pasture, Cozy Loot Filter & Build Loadouts, `0` console errors) · `npm run build` (clean `React.lazy` code-split `dist/` bundle).
- **Act 1 (*Misty Pinewood*, Lv 1–10):** **COMPLETE.** Camp and 6 zones on a `3400 × 3200` map, 5 dungeons (the Mossy Burrow, its second floor the Rootway Below, Thornback Hollow, the Miller's Cellar, the Keeper's Cellar) and Marcus's Sunken Sanctum, the Honey Badger gate ambush, 3-phase Marcus De Rattlesnake, and the ending scene.
- **Act 2 (*Sunken Lantern Ruins*, Lv 11–20):** **COMPLETE!** `4600 × 4200` flooded overworld with GPU `GodrayFilter`, 7 zones, *The Dry Pier* hub, **Tinker-Smith Orin (`O`)** with 100% cozy guaranteed **Hearth-Forging (`+0→+5`) + 15% Masterwork Crits**, **Mystic Stat Reforge**, **6 swappable Hearth Runes**, and **🎨 Dye Vat (12 chest dyes)**, **Spell Rank IV (Lv 12)**, **Tier 4 Capstone Talents (Lv 15)**, **8 Act 2 Chase Epics**, 2 Floodgate Wheels, Shallow Water + Aqueduct Tidal Surge Lanes, 3-Bell Resonance Shrine, **7 Dungeons** (the Clockwork Cistern, Mire-Lantern Grotto, Drowned Scriptorium, Barnacle Vault, Tangled Conservatory, and the second floors Engine Deeps and Sunken Stacks) **+ The Sunken Belfry**, Admiral Billowbeak's gate ambush (bosses include 3-Phase **☠ Bellkeeper Sentinel** with GPU `ShockwaveFilter` + cathedral-bell boss score + the Act 2 ending scene teasing Act 3: *Amber Tidecoast*).
- **Personal Hub (*Hearthside Cottage & Garden*):** **COMPLETE!** Walkable `player_cottage` area off both Act 1 Campfire Sanctuary and Act 2 The Dry Pier (and `🏡 Cottage` button), with craftable, boss-dropped and holiday furniture for floor and walls, four rooms to buy, chairs to sit in, lamps to put out, comfort, sets with titles, visitors, packed suppers, furniture dyes, Pip and the Lantern Owl living there, 6 sunlit garden beds, and 6 stackable temporary combat/XP buff dishes cookable at both the cottage hearth and Hattie Crumb’s kitchen.
- **Music & volume:** campfire waltz, trail tune (muffled in dungeons), Act 1 boss theme, Act 2 *Sunken Lantern Ruins* theme (`ruins`, with bronze `bell` instrument), and Act 2 *Bellkeeper Sentinel* boss score (`bellkeeper`) in `src/data/music.ts`. The 🔊 button opens Overall / Music / Effects sliders (`hearthbound.audio.v1`).
- **Pause menu & Dev Console:** `Esc` / ⏸ pauses everything cleanly (`gameMs()`) with 3 tabs (`Saves` | `Audio & Hints` | `Controls`), `F5` quick-saves, and `F9` opens the dev-only Tweakpane live tuning and teleport console (all three acts). Its **Last Fight** folder shows how long the last fight took and what it cost, dresses you in ordinary rares for your level, jumps to Lv 21 or 25, and sets the tide (`src/render/devConsole.ts`).
- **Next up:** see “Start here” at the top.

---

## 2. Everything Implemented So Far

### Core Combat, Classes & Progression
- **3 Playable Classes** (`src/data/classes.ts`, `src/data/spells.ts`, `src/data/talents.ts`, `src/data/morphs.ts`):
  - **Hearth Warden** (Spellblade: `Ember Strike`, `Hearthbolt`, `Briar Nova`, `Warmth Mend`, `Starlight Lance`)
  - **Ember Pyromancer** (5-spell ranged mage: `Cinder Dart`, `Hearthbolt`, `Kindle Ring`, `Soothe Flame`, `Phoenix Mortar` w/ 4s Burning Hearth Patch)
  - **Ironbark Knight** (Sturdy bruiser: `Oak Cleave`, `Shield Bash` stagger, `Thorn Whirlwind`, `Hearth Rally` -30% dmg ward, `Bastion Slam`)
- **Controls:** `WASD`/Arrows or Right-Click move, `Space` hop/dodge, `Tab` target, `1`–`5` spells (Rank I to IV + Spell Morphs at levels 3, 5 and 8), `6` the class Ultimate (2-minute cooldown, shortened by every win), `Q` Hearth Flask (3 charges, 35% Max HP + cleanses 1 Venom stack, +1 charge per 3 kills / 3/3 at Campfire), `E` interact, `H` Hearthstone, `C` Gear, `V` Campfire Vault Stash, `R` Rowan, `B` Camp Hub, `O` Orin's forge, `N` Talents, `J` Quest Log, `F` eat a packed supper, `T` travel, `M` Acts, `G` close a hint, `Esc` close drawer.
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

- **Before you choose:** `compareStats` (`spellFacts.ts`) lists what one more talent point changes, by running the hero's real stats twice. `getStats(talents)` in the canvas takes another tree for this. Spell forms show their hit and width through `previewForm`.
- **Starter builds:** `src/data/starterBuilds.ts` holds wish lists, most wanted first. `followBuild` (`talents.ts`) spends every open point on the first wish that is open. A test grows each one from level 1 to 30.
- **Gear cards:** `getSwapPowers` (`swapWords.ts`) names powers, set bonuses, rune pairs and songs won or lost by a swap.
- **Boss fights:** `.is-boss-fight` on the top HUD hides the quest cards, kettle and tier strip. The news of a fall is `heroState.fallBanner`, which no other banner can cover.

### Weapon Swings, Spell Looks and Spell Reach (item B)
- **The weight of a hit (`src/sim/combatFeel.ts`, `src/render/hitFeel.ts`):** every hit is a graze, a plain hit, a strong or a huge one, measured against the hero's own first spell. Star, sound, squash, push, number size and shake follow from that. Blows on the hero go by the share of health they cost, and the two heavy steps turn the screen's edges red (half as much with Calm screen).
- **The hero is drawn in layers** (`src/render/heroRig.ts`): a body plus what is held (`hero_*_body`, `hero_warden_sword`, `hero_knight_hammer`, `hero_knight_shield`, `hero_pyromancer_staff`). Layers of a class share one canvas size, so they line up; `HOLD` has the hand each weapon turns around. The title screen still uses the whole drawings. If a hero drawing changes, cut its layers again.
- **Each spell has a move** (`MOVES`): slash, cleave, bash, whirl, slam, thrust, point or raise. Hits count at once, so a swing starts already drawn back.
- **How spells land** is in `src/render/spellLooks.ts`: thorns, flames, cracked ground, sparks, healing motes, bolts with a tail. It is only for show.
- **Reach:** `getSpellReach` in `src/sim/twists.ts` is the one rule for how far and how wide a spell hits. The fight and the action bar both use it. Spells the target is too far away for go dim. All texts speak of paces (10 pixels), never pixels.
- **Bug fixed:** the Pyromancer used to cast the Warden's weaker Hearthbolt, because both share the id. Use `getClassSpell(classId, id)` for reach and damage, never `SPELL_MAP`.

### Multi-Slot Named Saves & Autosave Manager (`src/sim/saveSlots.ts`)
- **Multiple Named Save Slots (`hearthbound.slots.v1`):** Seamless one-time migration imports any existing `hearthbound.save.v2` save into Slot 1 (`Main Expedition`) while keeping `hearthbound.save.v2` mirrored to the active slot.
- **Per-Character Level 1 Starts:** From the tabbed Title Screen (`TitleScreen.tsx` — `Saved Expeditions` | `New Lv 1 Character`), players can name a new character, pick starting World Tier (`Cozy` / `Adventurer` / `Heroic`), and start any of the 3 classes fresh at **Level 1** in an isolated save slot without touching existing saves.
- **Save Anytime + Autosave Controls (`PauseMenu.tsx` — 3 tabs: `Saves` | `Audio & Hints` | `Controls`):** `💾 Save Now` (and `F5` quick-save), `📑 Save As` named checkpoints, inline `✎ Rename`, `Load` / `🗑 Delete` any slot (deleting the active slot cleanly remounts `HearthboundCanvas` onto the promoted slot; deleting the last slot clears `hearthbound.save.v2` and returns to Title), `🏠 Title / New Character`, independent toggles for **Autosave while playing** and **Autosave named milestone snapshot on Act Clear**, plus `.json` Backup Download/Restore (restores into a new named slot rather than overwriting active progress).

### Dyes at Orin’s Forge (item K)
- **12 Collectible Dyes (`src/data/dyes.ts`, `src/sim/dyes.ts`):** 2 starter dyes (`Hearth Amber`, `Pine Moss`) unlocked immediately, plus 10 chest-discoverable dyes (`Cinder Crimson`, `Lantern Teal`, `Moonmoss Violet`, `Sunken Cobalt`, `Honey Ochre`, `Rose Thorn`, `Frost Silver`, `Obsidian Soot`, `Starlight Gold`, `Abyssal Amethyst`) rolled with zero duplicates from Wooden (28%), Brass (55%), Buried Treasure (65%), and Royal (95%) chests (`src/sim/chests.ts`, `src/render/chestRuntime.ts`). Veteran saves with Act 1/Act 2 clears receive welcome unlocks (`Lantern Teal` / `Starlight Gold`).
- **3 Live Dye Channels (`OrinForgePanel.tsx` → `🎨 Dye Vat`, `heroRig.ts`, `epicLooks.ts`):** Free recoloring across **Outfit & Cloak**, **Weapon & Glow** (including melee swing arc trails), and **Helm & Crown**, plus `✨ Match All Slots` and `↺ Reset All`. Base hero sprites use a readable pastel tint blend (`blendHeroSpriteTint`) while worn Epic Looks and Wardrobe transmogs take the full vibrant dye palette. Saved in `rpg.dyes`.

### Player Housing & Garden (item N)
- **Walkable Personal Home (`player_cottage` — `src/data/housing.ts`, `src/sim/housing.ts`, `src/render/housingRenderer.ts`, `src/ui/HousingPanel.tsx`):** Accessible via the `🏡 Your Cottage & Garden [E]` gate in Act 1 Campfire Sanctuary (`CAMPFIRE_POS + (195, 185)`) and Act 2 The Dry Pier (`DRY_PIER_POS + (215, 195)`), or via the top-right `🏡 Cottage` button (shows a gold ready-crop count badge).
- **Rare Finds:** 14 more pieces, one carried by each of 14 bosses and second-floor elites (`find` in `src/data/housing.ts`). `rollFurnitureFind` gives 12% on Cozy (+3% Adventurer, +6% Heroic), and every dry win adds 8% (`housing.dryWins`), so a piece is certain in the end and never drops twice. Boss Rush bosses count. The banner waits its turn (the `newFinds` queue in `HearthboundCanvas.tsx`) because a boss win sets several messages at once.
- **Arrange & Dye (`🎨 Arrange` tab):** pick a placed piece (it lights up on the floor) to dye it with any unlocked dye, for free, or put it away. `R` flips the picked piece and `Delete` (or the Delete button) asks to get rid of it. The dye is saved on the placed piece (`PlacedFurniture.dye`). Pieces without a `dyePart` take none.
- **Furniture Art (`src/render/furnitureArt.ts`):** one table draws every piece, for both the floor and the ghost. Pieces are sorted by their feet so the hero can walk behind them; rugs (`flat`) lie under everybody.
- **Using furniture (`src/sim/furnitureUse.ts`):** `use` in the furniture data says what `E` does next to a piece: `sit`, `lamp` or `shake`. Sitting hides the hero's legs behind a mask and lets two boots dangle (`HeroRig.setSeated`), so a new class needs a line in `SEAT`. Moving, hopping, casting, leaving, or taking the chair away stands the hero up where they came from. A lamp that is out is saved as `off` on the placed piece. The more of a room's lamps are out, the dimmer it gets (`getRoomLight`, drawn by the Night Falls veil); the hearth and the hero's lantern always shine, and a room without lamps stays bright. The nearest thing gets the key, but a pet only comes before a piece while it rests on that piece.
- **Moving a piece:** it stays in `housing.placed` until it is put down somewhere else (`liftedPiece`), so Esc, leaving or a save in between can never lose it.
- **Who Lives There (`src/sim/cottageLife.ts`, `src/render/homeCompanions.ts`):** Pip moves in after his quest, the owl with the Lantern Owl camp upgrade. They greet the hero, pick a favorite piece to rest on (`rest` in the furniture data: how high, how loved), fall asleep, and can be petted with `E` or a click.
- **Free Furniture Placement (`🪑 Decorate` tab):** 14 hand-drawn PixiJS furniture pieces to craft or earn (3 free starters, 9 Dust-craftable cozy/craft items, plus Act 1 Marcus Rattle & Act 2 Bellkeeper Chime trophies). Up to 40 pieces on the floor and 16 on the wall, for each floor of the house. Click existing pieces to pick them up and move them, or store them anytime. The mouse wheel turns a rug or wall piece in hand by 30° (`PlacedFurniture.turn`, steps 1 to 11; `getNextTurn` skips steps that do not fit on the wall), as does **⟳ Turn** in the Arrange tab. Standing pieces never tip over: 15 of them have a side view and go front, left, right (`turn` 3 and 9, `getFacing`). Such a piece has `side` in the furniture data (half its width from the side, so it fits close to a side wall) and `public/assets/furniture/<id>_side.svg`, drawn facing right, where `#C0504D`, `#DDA09B` and `#7A302E` stand for the dyed part. The rest look the same from every side. `R` flips any piece, `Shift` lines it up with a 20 px grid, `Esc` puts it back. The ghost shows exactly where it lands, and turns red where it cannot go: a floor piece on the wall, a wall piece on the floor, or a copy right on top of its twin (`getBadSpot`). **+ Place** looks for a free bit of floor near the hero (`findFloorSpot`). Changing tabs puts the piece in hand back. While the panel is open the camera moves over, so it covers less of the house (`getHomePanelWidth` in the canvas has to match `.hb-housing-drawer` in the CSS). Saved in `rpg.housing.placed`.
- **Deleting:** `Delete` (or Backspace) with a piece in hand asks "Delete item?" (`DeleteFurnitureModal.tsx`, Y/N). No Dust comes back. Owning a piece lets you place any number of copies, so the piece itself is only lost with its last copy (`getDeleteLoss`); starters and trophies are never lost.
- **Rooms and walls (`src/sim/cottageRoom.ts`):** the main room is 840 × 480 with a back wall; pieces with `wall` in the furniture data always land on it. Walls are solid, so walking goes through the two doors (`walkInCottage`, `getGardenStep`). Rooms may only ever grow, because saves hold positions. The garden is out the right door, by a signpost, and the first visit says so (`gardenShown`). It is a room of its own (`HOME_ROOMS.garden`), where the cottage stands with its front door (`GARDEN_HOUSE`); `getHomeView` (`src/sim/homeView.ts`) picks zoom and place so that no panel covers a room.
- **Rooms to buy:** `ROOM_CATALOG` in `src/data/housing.ts` holds price, act and doors of each: Loft (120 Dust), Sunroom (160), Root Cellar (200), all after Act 1, and the Great Hall (400, after Act 2). `housing.rooms` lists what is built (older saves with `loft: true` carry over), `room` on a placed piece says where it stands. Doors ask before they charge; the **🚪 Rooms** tab builds and visits too. Looks are in `src/render/cottageRooms.ts`. A new room needs its bounds in `HOME_ROOMS`, a catalog row, and a look.
- **Holidays (`src/data/holidays.ts`, `src/sim/holidays.ts`):** Christmas (1 Dec to 6 Jan), Easter (two weeks before to one after, worked out for any year) and Halloween (15 Oct to 2 Nov) by the computer's own date. Foes drop gifts on top of ordinary loot (4% / 50% / 100% by foe size): a piece not owned yet, or 6 Dust once the set is complete. They come back every year. The Keepsake String gets a charm for each holiday played.
- **Comfort and sets (`src/sim/comfort.ts`, `src/data/homeSets.ts`):** every different piece standing in the house counts once; comfort makes garden dishes last up to 80% longer, never stronger. Six sets earn deeds with titles.
- **Visitors (`src/sim/visitors.ts`):** after 40 foes somebody waits at home with a wish (a crop, or a piece to see). It pays 30 Dust and 3 seeds, never runs out, and the third brings the Guest Book.
- **Golden and giant crops, soil, lunchbox:** golden crops make a dish last 50% longer, two neighbouring beds of one crop can become a giant, three soil ranks raise both chances, and up to 3 dishes can be packed and eaten anywhere with `F`.
- **The garden (`src/data/garden.ts`, `src/sim/garden.ts`, `src/sim/gardenActions.ts`, `gardenVisuals.ts`, `gardenGround.ts`, `GardenPages.tsx`):** 6 beds. Crops grow in real time, also while the game is closed, faster when watered and with every foe beaten, and nothing ever dies. Crops for all three acts plus night and tide plants whose seeds are found outside; two different neighbours can cross into a new plant; a journal to fill; a sprinkler and a scarecrow; and an orders board where camp folk ask for crops and pay in seeds and Dust.
- **Stackable Garden Buff Cooking (`🍲 Cook Buffs` tab & Hattie Crumb in `ResidentPanel.tsx`):** Harvested crops cook into 6 temporary **15–20m combat & XP buffs** (`Sunpetal Study Broth` +25% XP, `Blazing Pepper Chili` +12% Power/+6% Crit, `Moon-Mint Tart` +12% Haste/+10% Speed, `Ironroot Shepherd’s Pie` +15% Max HP/-8% Dmg Taken, `Starberry Glaze` +35% MF/+5% Crit, `Grand Hearthbound Feast` +20% XP/+10% Power/+10% Haste/+25% MF). Stacks cleanly with Hattie’s fish Run-Meals and shrine blessings; active buff displays in the Player Frame HUD and applies in `getStats()` via `applyGardenBuff`.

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
- **A calm first screen (`src/sim/newcomer.ts`):** kettle and tiers show from level 3, Nightfall from level 5. Whatever is in use always shows, and so does everything after Act 1. A hint tells when they arrive.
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

### The Book of Powers, Boss Bars, Rune Songs and the Flask Well
- **Book of Powers (`src/sim/powerBook.ts`, `rpg.powerBook`):** every way of salvaging goes through `salvage()` in the canvas, which writes an epic's power into the book. `computeHeroStats` takes the worn power as its last argument and adds it to `passives`, so a power already on the gear counts once.
- **Boss bars:** `BOSS_EPICS` (`src/data/powerBook.ts`) says who drops what, and the drop, the bar and the page all read it. A new boss epic needs a line there. The bar stops only for the boss's own epic (`isOwnEpic`) and does not fill in the Boss Rush.
- **Rune songs (`RUNE_SONGS` in `src/data/relics.ts`):** weapon, chest, trinket, in that order. Heard songs are kept in `powerBook.songs`.
- **Flask Well (`src/data/flasks.ts`, `src/sim/flask.ts`, `src/render/flaskWell.ts`):** `rpg.flask` decides charges, healing, shield and refills. Never write 3 charges anywhere: ask `getFlask(rpg.flask)`. The place of the well is in `ACT_HOMES`.
- **All stories in one go:** `node tools/playtest/stories.mjs port=5287` plays all eighteen from “I’ll do it” to the reward in about two minutes. It shows that they can be finished, not how they feel.
- **What a newcomer's `E` means:** the nearest thing of the story comes first, then a falling star. Windows that cover half the screen never open while `isHunted()`.
- **Good for an evening:** `getEveningPlans` in `src/sim/evening.ts` gives three plans to whoever finished Act 3. A new thing for level 30 belongs in that list.
- **Next step at home:** `getHomeStep` and `getFishingStep` in `src/sim/homeSteps.ts` name the one thing worth doing next, in the cottage window and at Barnaby’s. Anything new at home that can be waiting belongs there, and in `countWaitingAtHome` for the number on the Cottage button.
- **Jobs on the board:** each is a note from `src/data/jobNotes.ts`, picked by the job's id, so nothing extra is saved. Count every step of a job with `countJob` in the canvas: it also tells the player when one is done.
- **Novice gear:** `createStarterGear(classId)` in `src/data/items.ts` dresses a new hero, `fitStarterGear` renames it after a class switch. `starterGear.test.ts` checks that the first real find is always better. Old saves keep what they have.
- **What a relic costs:** `getRelicCost(slot, level)`. Salvage grows with the level, so any price for gear has to grow too; `relicPrice.test.ts` checks that no relic pays for itself.
- **Checks:** `node tools/playtest/loot.mjs` rolls thousands of drops. It also prints how many finds are worth wearing or a thought, and Dust earned per act against everything there is to buy. Last numbers, wins until a mini-boss's first epic on Cozy: half of all heroes 5, the unluckiest 8 (30 without the bar). `lootPowers.test.ts` tests each new power by its effect.

### Camp Life
- **Where things live:** people, fish, spots and meals in `src/data/camp.ts`; rules in `src/sim/campLife.ts`; drawing in `src/render/campLife.ts`; the drawer in `src/ui/ResidentPanel.tsx`; who is still missing in the Camp Hub's Folk tab.
- **Who moves in** is read from the Codex (`getResidents`), so older heroes find everybody home: Hattie the cook (Elder Bramble Slime), Barnaby the fisher (Thornback Matriarch), Pemberton (Mouse Baron) and the Hunt Board (any named elite). Only the announcement is saved (`camp.met`).
- **Fishing (`src/data/fishing.ts`, `src/sim/fishing.ts`, `src/render/fishingRuntime.ts`, `src/ui/FisherPage.tsx`):** a trade with a skill from 1 to 300 (`camp.angler`), once Barnaby is home. `X` casts at any water in reach (`findFloatSpot`), `E` at his stools and at the shoal. When the float goes under, click it or press either key. What is on the hook is decided at the cast.
  - **Stools** hold three good catches per run (plus the tackle box), **the shoal** four before it moves on. Both make rare fish, keys and tiny chests likelier. Anywhere else fishing never runs out.
  - **Water has a level** (`WATER_LEVEL`): below it a fish may get away, and it always teaches. Above `WATER_TEACHES_UNTIL` only something new teaches.
  - **Fish that keep hours** have `when` (night, low tide, high tide). **The three with a name** (`LEGENDS`) need a skill, come for sure after 60 catches and take three pulls.
  - **Rods, bait, hat and the aquarium** (skill 75, `catches` in `furnitureArt.ts`) come from Barnaby. Pictures are in `public/assets/fishing/`, named by `art`.
- **Meals:** six, one at a time, until the next New Run. Each is worth about half a talent.
- **Hunts:** one per act per run. `markWanted` gives a named elite 1.5x health, 1.15x hits and one more trait, for 25 or 35 Dust and a brass key. Foes are rebuilt from the seed, so it is called again after a reload.
- **The stall:** three rares dealt from the run's seed and one brass key for 60 Dust. Only what was sold is saved.
- **Keepsakes (`rpg.keepsakes`, `getKeepsakes` in `src/sim/bounties.ts`):** the only thing camp upgrades cost. Mini-bosses leave 1, act bosses 3, and 1 more each on Heroic; roaming elites, ambushes and quest foes leave none. Ranks cost 1, 2 and 3, so buying all nine upgrades takes about six runs. Older heroes start with up to 6, and keep everything they bought.
- **New upgrades:** Flask Rack, Beeswax Candles (longer blessings), Glow Jar (keep some Glow after a fall), Tackle Box (more bites) and Pemberton's Second Shelf. None of them adds damage. Every bought upgrade stands in both camps (`src/render/campProps.ts`) and grows with its rank.
- **No new pet:** the Lantern Owl camp upgrade already flies along and fetches loot.

### Trips, the Harbor, Small Friends and a New Day
- **One door for all of it:** `runCampAction` (`src/sim/campActions.ts`) takes the hero's state and a button press, and gives back only what changed. Both the window (🏡 Cottage, tabs Trips and Friends, `src/ui/TripPages.tsx`) and the world use it.
- **Story board (`src/data/trips.ts`, `src/sim/trips.ts`):** camp folk and befriended travelers go on trips of 20 minutes, 2 or 8 hours. Everything is settled when they leave (`haul`), so a reload changes nothing. The offers follow from `seq` and change only when somebody sets off. Clock-safe: nobody stays away longer than their trip. 12 souvenirs come from trips alone.
- **Harbor (`src/data/harbor.ts`, `src/sim/harbor.ts`, `src/render/harborRuntime.ts`):** five ruins in Act 3, mended with timber, Sun-Amber (`sunAmber`) and Dust. Perks hold in every act. Six piles per act and run come from dice of their own (`dealPiles`) and are remembered by the run's seed.
- **Small friends (`src/data/pets.ts`, `src/sim/pets.ts`, `src/render/petRuntime.ts`):** after enough foes of a kind a shy one sits by the fire. Three treats, and it stays.
- **A new day (`src/data/daily.ts`, `src/sim/daily.ts`):** one parcel a day, up to three waiting, from level 2. Hours away become rest (`rest`, in levels): foes give half again as much XP until it is used up.
- **Hearts (`src/data/hearts.ts`):** Hattie, Barnaby and Pemberton each love one crop, one gift a run. Five hearts make their trips go well every time.
- **Where things stand:** `campExtras.test.ts` checks that nothing at any camp stands on top of something else that answers to `E`.

### Map Scrolls (`src/data/mapScrolls.ts`, `src/sim/mapScrolls.ts`)
- Bosses drop them (the first act boss always does). Opened at the Deep Kettle in camp: a dungeon turned upside down, with one or two of six rules and a reward that is shown first. Ten dungeons, the act bosses' lairs left out.
- A scroll is only used up when its boss falls. Falling or leaving keeps it. At most six are held (`rpg.mapScrolls`).
- Foes come from the scroll's own random stream (`dealScrollFoes`), in an area of their own (`map_scroll`), so a run is never touched.
- Played from the door by the test tool with `scroll=full_house+thin_glass`: one to two minutes. Two rules on Heroic is the hardest thing in the game outside the Deep Kettle, on purpose.

### Vows, the Stall, Giants and Postcards
- **Lantern vows (`src/data/vows.ts`, `src/sim/vows.ts`, `src/ui/VowModal.tsx`):** a shrine in every camp wakes once that act's story is over. Eight vows make the act harder, worth up to 17 lanterns; each lantern pays Magic Find, XP and Dust. `applyVows` changes the hero's stats, `getVowHpMult` the foes. Best score per act, and a shelf of six ready-made challenges that never run out.
- **Market stall (`src/data/stall.ts`, `src/sim/stall.ts`, `src/ui/StallModal.tsx`):** four places, three prices (10 minutes to 6 hours), and every foe beaten brings a buyer 30 seconds closer. Somebody always looks for one thing and pays most. Epics, sets and named rares cannot be sold (`canSell`).
- **Roaming giants (`src/data/giants.ts`, `src/sim/giants.ts`):** from level 6, one at a time, two kinds per act. It stands on open ground between the other surprises and waits for days if need be. Has an `eventId`, so it never counts toward clearing. Gives up a chase only at 900 pixels, or it could be shot from afar and heal.
- **Kettle sips (`src/data/kettleSips.ts`, `src/sim/kettleSips.ts`, `src/ui/SipCard.tsx`):** in the Deep Kettle, pick one of three every few floors, for that climb only.
- **Postcards (`src/data/sights.ts`, `src/sim/sights.ts`, `src/render/sightArt.ts`):** 21 sights, six in Act 1, six in Act 2, nine in Act 3. First visit: 12 Dust, a little XP, a postcard. `half: 0` marks a place that was there before and needs no drawing. Tests check that each can be reached and nothing stands in front of it.

- **The Old Pot (`src/data/potRecipes.ts`, `src/sim/potRecipes.ts`, `src/ui/PotPage.tsx`):** under Home, Cook. Three different things out of crops, fish, timber and sun-amber. A wrong try gives everything back and says whether two of them belong together. Every answer has to follow from its riddle, and its things have to be in reach by that act.

- **Raid moves (`src/sim/raidMoves.ts`, `src/render/raidMoves.ts`):** one each for Marcus, the Frog, the Mosskeeper and the Bellkeeper, Heroic only. They go by the boss's health and run beside its own moves, so those fights are unchanged on the other tiers.
- **Runes:** Cinderheart, Sun-Amber and Saltglass do what their texts say (`RUNE_POWER` in `relics.ts`), and every rune pair does something you can see.
- **Fish plaques:** `FISH_PLAQUES` (`data/housing.ts`) hands one over for each named fish in `camp.bestCm`, also for fish caught long ago.

### Codex, Map and Screen
- **What a fall teaches (`src/sim/fallLesson.ts`):** the last 14 seconds of damage are kept by name, and the boss move that cost the most is named with its answer. `codex.fellTo` marks it on the boss's page until the boss is beaten. `hits` in `bossMoves.ts` ties the fight's names to the Codex, and a test checks that each name is really dealt.
- **Real numbers (`src/sim/spellFacts.ts`):** `getFormMult` is what a spell form does to a hit, read by both the fight and the tooltip. `getFullStats` says which stats are at their limit.
- **Where a boss lives (`src/sim/lairs.ts`):** `findLair` looks through the areas and their doors, so a new dungeon is found without a list. The Codex button opens the map with a pin, or keeps the pin when the boss is in another act.
- **Small screens (`getFieldZoom` in `src/sim/homeView.ts`):** below 1536×864 the camera steps back, down to 0.8. Anything drawn on the screen for a place in the world has to multiply by `camera.zoom`.
- **World Map (`M`):** `getActBosses` ticks off bosses by name, so a name in `acts.ts` has to start like its bestiary page.
- **Collection (`src/sim/collection.ts`, `src/ui/CollectionCard.tsx`):** one percentage over fourteen parts, each weighing the same, with a thank-you every ten percent. Holiday pieces stay out.
- **Bosses:** best time, three medals (`codex.bossBook`), and a list of every move (`src/data/bossMoves.ts`), shown once the boss was beaten or has beaten the hero.
- **Map (`L`, `src/ui/MapPanel.tsx`, drawing shared with the small map in `MapDrawing.tsx`):** names, foes and chests left in each zone, and a pin.
- **Coming back (`src/sim/returning.ts`, `src/ui/AwayCard.tsx`):** after an hour or more, what grew, sold and came home. The quest log lists the three goals nearest to done.
- **Screen settings (`src/render/screenSettings.ts`, `hearthbound.screen.v1`):** text size, calm screen, bright edges around warnings. In the pause menu.
- **Saves:** the browser is asked to keep them, and after 14 days without a backup the pause menu suggests one (`src/ui/keepSaves.ts`).

### Jobs, Standing, Hunters and Masteries
- **Job board (`src/sim/bounties.ts`):** `dealJob` picks the next job from the act's own pool plus `ANYWHERE`. Never two of a kind, at most one ★ hard job, `needs` keeps fish off the board until Barnaby is home. XP is a share of the hero's level with the written number as the least. `swapBounty` is free. Count something for a job with `countJob(kind)` in the canvas.
- **Standing (`src/data/standing.ts`, `src/sim/standing.ts`, `camp.standing`):** call `gainStanding(kindness)` in the canvas when the hero does something for somebody. It pays out every step that was reached and fills the board.
- **Hunter rank (`camp.hunted`):** `canTakeHunt` and `takeHunt` in `campLife.ts`; `hunts[act].count` is how many posters a run has used.
- **Masteries (`src/data/twists.ts`, `MASTERY_TIER`, `src/render/spellTwists.ts`):** the fifth talent row, from level 21, each behind its branch's ★ talent. One reward for a Perfect Hop: `hopSavedHero()` in the canvas. Everything a hop can dodge calls it.
- **Damage by spell:** `applyDamageToMob` gets a `spellId`; `inventory.ts` keeps the shares; a click on 🎯 DPS opens the list.
- **Levels 21 to 30:** `xpForLevel` and `getKillXp` (`combat.ts`) and `ACT3_XP_SHARE` (`storyQuests.ts`) belong together. After a change run `tools/playtest/journey.mjs`: every boss number assumes the levels it prints.

### Story Quests (six per act)
- **Where things live:** the twelve quests, their words and spots in `src/data/storyQuests.ts`; the rules in `src/sim/storyQuests.ts`; scenes, markers and timing in `src/render/questRuntime.ts`; screens in `QuestLogPanel.tsx`, `StoryQuestCard.tsx` and the tracker under the map (`storyQuestTrack.ts`).
- **Flow:** Rowan (Act 1) and Orin (Act 2) offer one quest at a time, from two levels below it. Each ends with one of three rewards: two rare items for the hero's class, or a pouch. The last quest of each act also asks who gets the lantern, which gives a small lasting perk (`getGiftPerks`).
- **Step kinds:** light, recover (guarded), search (warmer and colder), hunt, escort, defend. Only finished spots and ambushes are saved (`storyQuests` in the save), so a fall or a reload starts just the current scene over. New Run keeps quests.
- **Quest foes** have an `eventId` starting with `quest-`, never count toward clearing, and leave with the scene.
- **The Keeper's Cellar (`keepers_cellar`)** opens for good once its hatch behind the Old Mill is found.

### Small Favors (travelers on the road)
- Three travelers per act and run (`dealFavors`), dealt with dice of their own, one always near home. Foes do not pick a fight in their
  light (`CALM_RADIUS`), and they keep away from that run's named elites. `E` starts a favor; a miss costs nothing and can be tried again at once.
- The seven games are pure rules in `src/sim/favors.ts` (`stepFavor`, `pickThing`); `favorRuntime.ts` draws them and `favorArt.ts` holds the
  animals. The tests play each game as a careful, a clumsy and an idle hero in all acts. Change a number there and run them.
- Pays 15 to 32 Dust by act and stars, a little XP, a seed for three stars, sometimes gear. A favor counts as five foes toward the gate
  (`FAVOR_GATE_FOES`). Done favors are saved with the run's `doneEventIds` (`favor-…`, `guest-…`), helped counts in `save.favors`.
- After three favors a traveler is a friend: one friend per run sits by the fire with a present. Deeds: Friend of the Road, Somebody to Count On.
- Lights from finished `light` and `defend` quest steps stay lit for good (`QuestRuntime.draw`).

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
- **Extra hits from epics:** `applyDamageToMob` calls itself for them (mirror, shockwave, Dredge burst), and such a hit can finish the same foe first. The `if (!mob.alive) return` after them keeps a win from paying twice, so a new extra hit belongs above that line.
- **Boss Rush:** taking a foe off the list does not remove its drawing, so each new stage clears the beaten boss with `removeSceneMob`. Marcus and the Bellkeeper only start an act's ending in their own rooms (`isActEndedHere` in `finale.ts`), never in the gauntlet.
- **What counts toward a run (`isPartOfRun` in `quest.ts`):** only foes that stand there when the run begins. Shrine waves, boss helpers and surprises are gone after a reload, so they carry `isSummon`, `isWave` or `eventId` and never count toward the total, the gates or a full clear. The Lantern Glow is saved with the run (`lanternGlow`).
- **Ultimates (`src/sim/ultimates.ts`):** their own hits deal 20% to bosses, full damage to everything else. Pass the ultimate's spell id to `applyDamageToMob` for any new ultimate damage, or it skips that rule.
- **Act 2 boss damage** lives in `ACT2_BOSS_DAMAGE` (`src/sim/act2Bosses.ts`); their health is in `act2Dungeons.ts`.
- **Talent pacing (`src/sim/talents.ts`):** one point at level 1 and every second level, plus one for each act boss's first win. Capstones need level 15 and 5 points in their branch. `refundTalentsIfOutdated` runs on load: a saved tree the rules no longer allow comes back as free points. Any rule change must go through it.
- **Talents that change spells** use `perRankEffects` in `src/data/talents.ts`; `computeHeroStats` sums them into `stats.talentEffects`, which the canvas reads.
- **Levels (`xpForLevel`)** grow gently to 20, then steeply. **Regular foes drop gear 18% of the time** before Magic Find, mostly uncommon or better (`RARITY_DROP_CHANCES` in `src/sim/loot.ts`).
- **Off balance:** on Adventurer and Heroic each ground attack that lands makes the next within 7s hurt more (`getOffBalanceMult`). Send new ground attacks through `hitByGroundAttack`, not `damageHero`. Straight volleys from Veyra and the Crab use `volleyMult` instead. Ordinary foes skip the penalty: pass the attacker as the third argument.
- **Second moves (`src/sim/act2Moves.ts`):** Mosskeeper's Cogwheel Burst (step out, then back in), Frog's Belly Flop (lands where the hero is heading), Veyra's Spilled Ink (trails from her feet; never while her mirrors are up, or it would give her away) and the Crab's Tidal Scuttle (bait him into a pillar and he flips over). Mosskeeper, Frog and Crab alternate them with their first move through `takeSecondMove`.
- **Act endings:** both acts' closing cards go through `chooseEnding` (travel, farm a fresh run, or stay). Leaving picks up the boss's drops first.
- **Sprites that face left** (boar, Matriarch, badgers, bear) must be listed in `LEFT_FACING_ART` in `HearthboundCanvas.tsx`, or they walk backwards.
- **How long and how hard a boss is:** `BOSS_STAMINA` (`difficulty.ts`) stretches a boss's health per tier, `capHit` keeps any one hit under a share of full health, and `bite.ts` gives every elite and boss a wind-up before a plain bite. Tune with heroes of a first playthrough (`tools/playtest/journey.mjs`, `gearLevel` in `startingPoints.ts`), not with full rares.
- **Boss damage goes through `computeBossDamage` (`src/sim/difficulty.ts`):** author numbers at the boss's native level; World Tiers scale them.
- **Keep `HearthboundCanvas.tsx` Clean:** it is very large (about 9,900 lines). Put new fights, scenery and timing in modules of their own, the way `southFights.ts`, `frontierFights.ts`, `deepFloors.ts` and `gearPowers.ts` do, and only call them from the canvas.
- **WebGL Browser QA Note:** If a long-lived automated browser session stops mounting `#root`, start a fresh browser session; `src/main.tsx` includes `RootErrorBoundary` to surface any real runtime error visibly.
- **Edits reload open games:** any change to `HearthboundCanvas.tsx` or what it imports forces a full page reload in every open dev-server tab, ending the fight in progress. Work in a separate copy while someone is playing.

---

## 5. Act 3 (*Amber Tidecoast*, Lv 21–30): How It Works
- **Where things live:** map, foes, chests, letters and the tide's clock in `act3World.ts`; the shoreline, Gull Rock and the sandbar in `act3Shore.ts`; the foes' moves in `coastFoes.ts` (rules) and `coastFights.ts` (what you see). `coastBuilder.ts` draws the coast, and `coastRuntime.ts` runs it: tide, letters, waystone and shrine.
- **Each act's home** is one row in `ACT_HOMES` (`actHomes.ts`): campfire, people, boat, cottage gate, safe ring, and the lowest level of gear found there. Use it instead of asking "is this Act 2?".
- **The tide** goes round in one minute and is the same for everyone at the same second, so it is not saved. Under half height the sandbar is dry and the coves can be searched. When the water comes back, whoever stands on the sandbar is put ashore unharmed. At high tide the coves slow you like Act 2's water, and their chests and letters are out of reach.
- **Each foe's move:** the crab pinches along a lane and its claws stick open; the jelly pulses a ring around itself; the shade throws salt that flies straight (three at once on Heroic); the gull dives a long lane; the automaton drops its anchor where you stand, then has to haul it up. In a pack only one makes a big move at a time. They are in `OPENERS` (`encounters.ts`): without that, heroes beat them before they ever used it.
- **Balance:** `balance.test.ts` measures kill times and hits for all three heroes in ordinary rares, and keeps Act 3 in step with Act 2. Played by a bot at Lv 22: a foe lasts 2 to 7 seconds on Cozy, 5 to 9 on Adventurer and 4 to 8 on Heroic, for all three heroes. Five Heroic foes in a row cost a Pyromancer nearly a full health bar.
- **Anything new a hero looks for** must stand on land: `act3World.test.ts` checks every spot.
- **A new area** needs its id in `AREA_ID_SET` (`runSnapshot.ts`), in its act's check (`areaRuntime.ts`), and a look in `DRESSINGS` (`floorDressing.ts`). **A new foe** needs a row in `MOVEMENT` (`encounters.ts`), a drawing in `resolveMobTexture` (`entityVisuals.ts`) and a bestiary page.
- Where every module lives is listed in `AGENTS.md` §1.
