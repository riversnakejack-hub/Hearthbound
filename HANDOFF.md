# Hearthbound — Session Handoff & Continuation Brief

> **How to resume in a brand-new chat:** Open workspace `C:\Users\marco\OneDrive\Desktop\Hearthbound` and tell the agent:
> *"Read `AGENTS.md` and `HANDOFF.md` first, check `npm test`, and pick the next item in `ROADMAP.md`."*

---

## 1. Current Project Status
- **Location:** `C:\Users\marco\OneDrive\Desktop\Hearthbound`
- **Dev Server:** `npm run dev -- --port 5173 --strictPort` → `http://localhost:5173/`
- **Checks (Last Verified Green):** `npm run typecheck` (`0` errors) · `npm test` (**140/140 Vitest tests across 21 suites**) · `npm run test:e2e` (**2/2 Playwright E2E tests** covering Act 1 + Act 2 & Orin Forging, `0` console errors) · `npm run assets:pack` · `npm run build` (clean `dist/` bundle).
- **Act 1 (*Misty Pinewood*, Lv 1–10):** **COMPLETE**, including 3 dungeons, Old Grumblepaw, Elder Bramble Slime, Honey Badger gate ambush, 3-phase Marcus De Rattlesnake, and the Act 1 Finale cinematic.
- **Act 2 (*Sunken Lantern Ruins*, Lv 11–20):** **COMPLETE!** (~2.5×–3× Act 1 scale): `4600 × 3000` flooded overworld with GPU `GodrayFilter`, 5 zones, *The Dry Pier* hub, **Tinker-Smith Orin (`O`)** with 100% cozy guaranteed **Hearth-Forging (`+0→+5`) + 15% Masterwork Crits** & **6 swappable Hearth Runes**, **Spell Rank IV (Lv 12)**, **Tier 4 Capstone Talents (Lv 15)**, **8 Act 2 Chase Epics**, 2 Floodgate Wheels, Shallow Water + Aqueduct Tidal Surge Lanes, 3-Bell Resonance Shrine, **4 Dungeons + The Sunken Belfry** (5 bosses including 3-Phase **☠ Bellkeeper Sentinel** with GPU `ShockwaveFilter` + cathedral-bell boss score + Act 2 Finale card teasing Act 3: *Amber Tidecoast*).
- **Music & volume:** campfire waltz, trail tune (muffled in dungeons), Act 1 boss theme, Act 2 *Sunken Lantern Ruins* theme (`ruins`, with bronze `bell` instrument), and Act 2 *Bellkeeper Sentinel* boss score (`bellkeeper`) in `src/data/music.ts`. The 🔊 button opens Overall / Music / Effects sliders (`hearthbound.audio.v1`).
- **Pause menu & Dev Console:** `Esc` / ⏸ pauses everything cleanly (`gameMs()`), and `F9` opens the dev-only Tweakpane live tuning & Act 1 / Act 2 teleport console (`src/render/devConsole.ts`).
- **Next up:** [`ROADMAP.md`](./ROADMAP.md), the proposed Act 1 and Act 2 to-do list. Pacing and the Act 2 mini-bosses' second moves are done; a reason to fight on the way to the Belfry is the best next step.
- **After that:** **Act 3 (*Amber Tidecoast*, Lv 21–30)** — sun-drenched coastal cliffs, tidal coves, new crafting/endgame hooks, and Act 3 Chase Epics.

---

## 2. Everything Implemented So Far

### Core Combat, Classes & Progression
- **3 Playable Classes** (`src/data/classes.ts`, `src/data/spells.ts`, `src/data/talents.ts`, `src/data/morphs.ts`):
  - **Hearth Warden** (Spellblade: `Ember Strike`, `Hearthbolt`, `Briar Nova`, `Warmth Mend`, `Starlight Lance`)
  - **Ember Pyromancer** (5-spell ranged mage: `Cinder Dart`, `Hearthbolt`, `Kindle Ring`, `Soothe Flame`, `Phoenix Mortar` w/ 4s Burning Hearth Patch)
  - **Ironbark Knight** (Sturdy bruiser: `Oak Cleave`, `Shield Bash` stagger, `Thorn Whirlwind`, `Hearth Rally` -30% dmg ward, `Bastion Slam`)
- **Controls:** `WASD`/Arrows or Right-Click move, `Space` hop/dodge, `Tab` target, `1`–`5` spells (Rank I/II/III + Level 3+ Spell Morphs), `Q` Hearth Flask (3 charges, 35% Max HP + cleanses 1 Venom stack, +1 charge per 3 kills / 3/3 at Campfire), `E` interact, `H` Hearthstone, `C` Gear, `V` Campfire Vault Stash, `R` Rowan, `B` Camp Hub, `N` Talents, `M` Acts, `Esc` close drawer.
- **Difficulty & Tension (`src/sim/difficulty.ts`):**
  - **World Tiers:** `Cozy` (classic Lv 1–7), `Adventurer` (scales to hero Lv, +35% HP/Dmg, +40% MF, +25% XP), `Heroic` (scales to Lv+2, Elite Affixes `Swift`/`Venomous`/`Ember-Ringed`, +75% HP, +90% MF, **2× Epic odds**).
  - **Tier feel:** Cozy is forgiving, Adventurer asks for some dodging, Heroic should beat careless play and be winnable by dodging. Tune avoidable damage with `groundAttackMult`, pacing with `bossTempo`/`chargeChain`/`trackLockSec`, and Knight staggers on every boss with `bossStaggerMult` (`getStaggerSec`). A stagger that breaks a boss's move makes it brace for `bossBraceSec`, so the next move gets through.
  - **Chasing packs (`src/sim/encounters.ts`):** every foe has its own aggro radius, chase speed and leash; packs alert each other, boars and vipers open with a charge aimed ahead of a running hero, and being hit hobbles the hero until they hop. Foes past their leash walk home and heal.
  - **Bosses reset** to full health if the hero falls or leaves (`restoreBosses`).

### Act 1 World, Multi-Area Dungeon Engine & Bosses
- **Overworld (`3400 × 2200`, `src/sim/world.ts`, `src/render/worldBuilder.ts`):** Campfire Sanctuary, Lantern Outskirts (Waystone), Whispering Bramblewood (2-Wave Lantern Brazier Shrine), Whispering Creek + 2 wooden/stone bridges + collision (`src/sim/collision.ts`), Serpent's Causeway (Cursed Chest viper ambush), 12 ignitable road lanterns, Secret **★ Hollow Lantern Stalker** (north pocket), Starlight Tea secret **Astral Chamomile Wisp**, and Sealed Serpent Gate.
- **Multi-Area Portal Engine (`src/sim/dungeons.ts`, `src/render/areaRuntime.ts`, `src/render/dungeonBuilder.ts`):**
  - Persistent per-area mob/herb/chest/ground-loot state during an Expedition Run.
  - **Dungeon seals:** a root wall at x=1150 in both dungeons opens after 5 regular foes (`getSealProgress`); `guardianId` adds a mini-boss that must fall too.
  - **The Mossy Burrow** (Outskirts portal): Pulsing venomous **Spore Traps**, **★ Old Grumblepaw** (`src/sim/bear.ts`, `src/render/bearHazards.ts`: a sleeping bear who guards the seal. His straight charge can be baited into a stone pillar to daze him for +50% damage, and his slam sends out rings to hop through) + **★ Elder Bramble Slime** (Hearth Shard 1; `src/sim/slime.ts`, `src/render/slimeGoo.ts`: bounces to where the hero is heading and leaves sticky goo, and bursts at 66%/33% health into slimelings that heal him if they crawl home. Popping them all dazes him. Slimelings give no XP or loot and never count toward the run).
  - **Thornback Hollow** (Bramblewood portal): Boar chokepoints + Cursed Vault Chest + **★ Thornback Matriarch** (Hearth Shard 2).
  - **Marcus's Sunken Sanctum** (Behind Sealed Serpent Gate): Torch-lit arena for **☠ Marcus De Rattlesnake** (Venom DoT, obnoxiously loud 3.0s Web Audio Enrage Rattle AoE dealing 50% Max HP + centered Boss Health Bar). Three phases in `src/sim/boss.ts` (`MARCUS_PHASES`), none of which can be skipped by burst damage: venom rain, then hatchlings, then chained lunges (1/2/3 by tier). Cleansing venom heals at least 20% and blocks new venom for 2.5s.
- **Serpent Gate (`src/sim/quest.ts`, `src/sim/badger.ts`):** needs both shards **and** 20 regular foes, on every run. Opening it (click, `E`, or walking into it) wakes the **★ Honey Badger** and her two cubs: she burrows (untouchable, tracked by a dirt mound) and erupts where the mound stops, ignores staggers and knockback, and is faster but takes more damage once both cubs are down. She sleeps as a `dormant` mob that still counts in the run total, so her defeat survives a reload.

### Gear, Loot, Inventory, Stash & Town Hub
- **Pawn-Style `% DPS Upgrade` Scoring (`src/sim/stats.ts`, `src/ui/ItemTooltip.tsx`):** Class-specific DPS stat weights (`Power`, `Crit`, `Haste`, `Vitality`, `MoveSpeed` + Chase Epic passive bonuses) shown as green `▲+X%` corner badges on bag/vault tiles, upgrade count pill in Backpack header, color-coded upgrade/downgrade banners in tooltips, and inline toast tags.
- **Inventory & Town Stash (`src/sim/inventory.ts`, `src/ui/CharacterPanel.tsx`, `src/ui/StashPanel.tsx`):**
  - **30-Slot Backpack** + **48-Slot Campfire Vault (Town Stash)** shared across all 3 classes (interactive chest in Campfire Sanctuary, `V` hotkey, slot filter tabs, `⇅ Sort`, 1-click Deposit/Withdraw).
  - **Item Lock (`Shift+Click` → `🔒`)** protects items from right-click salvage, `Salvage Junk`, and **`Salvage ↓`** (one-click Salvage All Unlocked Non-Upgrades).
- **Campfire Sanctuary Hub:**
  - **Kettle-Keeper Rowan (`R`/`E`, `src/ui/RowanDialog.tsx`):** Contextual quest lore, World Tier switcher, and **5-Slot Mystery Relic Gambling** (`35–50 Dust`) with boosted Rare/Chase Epic odds.
  - **Campfire Hub (`B`, `src/ui/CampfireHubPanel.tsx`, `src/sim/bounties.ts`):** Rolling Bounties, 4 Permanent Camp Upgrades (including live orbiting **Lantern Owl** companion that magnets loot & pecks foes), Bestiary & Epic Codex (`+5%` permanent MF per unique Epic).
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
- **Levels (`xpForLevel`)** grow gently to 20, then steeply. **Regular foes drop gear 22% of the time**, mostly uncommon or better.
- **Off balance:** on Adventurer and Heroic each ground attack that lands makes the next within 7s hurt more (`getOffBalanceMult`). Send new ground attacks through `hitByGroundAttack`, not `damageHero`. Straight volleys from Veyra and the Crab use `volleyMult` instead.
- **Second moves (`src/sim/act2Moves.ts`):** Mosskeeper's Cogwheel Burst (step out, then back in), Frog's Belly Flop (lands where the hero is heading), Veyra's Spilled Ink (trails from her feet; never while her mirrors are up, or it would give her away) and the Crab's Tidal Scuttle (bait him into a pillar and he flips over). Mosskeeper, Frog and Crab alternate them with their first move through `takeSecondMove`.
- **Act 1 ending:** the closing card offers Continue to Act 2 or Keep farming Act 1 (`chooseAct1Ending`). Both pick up Marcus's drops first.
- **Sprites that face left** (boar, Matriarch, badgers, bear) must be listed in `LEFT_FACING_ART` in `HearthboundCanvas.tsx`, or they walk backwards.
- **Boss damage goes through `computeBossDamage` (`src/sim/difficulty.ts`):** author numbers at the boss's native level; World Tiers scale them.
- **Keep `HearthboundCanvas.tsx` Clean:** `src/render/HearthboundCanvas.tsx` is very large (~4,000 lines). For Act 2, extract biome rendering (`act2WorldBuilder.ts`), boss AI behaviors (`bossAI.ts`), and act-switching helpers into dedicated modules under `src/render/` and `src/sim/`.
- **WebGL Browser QA Note:** If a long-lived automated browser session stops mounting `#root`, start a fresh browser session; `src/main.tsx` includes `RootErrorBoundary` to surface any real runtime error visibly.

---

## 5. Act 2 Modules Implemented & Next Up: Act 3 (*Amber Tidecoast*)
- **Act 2 Simulation & Data:** `src/sim/act2World.ts`, `src/sim/act2Dungeons.ts`, `src/sim/act2Bosses.ts`, `src/sim/act2Quest.ts`, `src/sim/forging.ts`, `src/sim/saveSchema.ts` (`zod`), `src/data/act2Finale.ts`, `src/sim/act2.test.ts`, `src/sim/forging.test.ts`, `src/sim/save.test.ts`.
- **Act 2 Rendering, Audio & UI:** `src/render/act2WorldBuilder.ts`, `src/render/entityVisuals.ts`, `src/render/vfxManager.ts`, `src/render/devConsole.ts`, `src/ui/OrinForgePanel.tsx`, plus 11 custom storybook SVGs under `public/assets/sprites/`.
- **Ready for Act 3 (*Amber Tidecoast*, Lv 21–30):** Build on the same `ActId` + `ALL_INTERIOR_SPECS` + `ActsPanel` travel pattern established in Act 2!
