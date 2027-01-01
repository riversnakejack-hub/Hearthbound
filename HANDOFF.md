# Hearthbound — Session Handoff & Continuation Brief

> **How to resume in a brand-new chat:** Open workspace `C:\Users\marco\OneDrive\Desktop\Hearthbound` and tell the agent:
> *"Read `AGENTS.md` and `HANDOFF.md` first, check `npm test`, and let's continue building Act 2: Sunken Lantern Ruins."*

---

## 1. Current Project Status
- **Location:** `C:\Users\marco\OneDrive\Desktop\Hearthbound`
- **Dev Server:** `npm run dev -- --port 5173 --strictPort` → `http://localhost:5173/`
- **Checks (Last Verified Green):** `npm run typecheck` (`0` errors) · `npm test` (**86/86 Vitest tests across 14 suites**) · `npm run test:e2e` (Playwright smoke green) · `npm run build` (clean `dist/` bundle).
- **Act 1 (*Misty Pinewood*, Lv 1–10):** **COMPLETE ("Steam Demo Ready")**, including the ending scene (`src/sim/finale.ts` script, `src/data/finale.ts` text, `src/ui/FinaleOverlay.tsx`). It plays on the first Marcus kill while `act1FinaleSeen` is false, and tolls the bell that sets up Act 2.
- **Music & volume:** campfire waltz, trail tune (muffled in dungeons) and boss theme, written as text in `src/data/music.ts` and played with plain Web Audio (`tone` is installed but unused). Silent during the finale until the chapter card. The 🔊 button opens Overall / Music / Effects sliders, stored in `hearthbound.audio.v1`, apart from the hero's save.
- **Pause menu:** Esc (after closing any open panel), the ⏸ button, or switching tabs freezes the whole frame update (`src/ui/PauseMenu.tsx`). Time anything in the game with `gameMs()`, never `Date.now()`, so it stops too. Not available on the title screen or during the finale.
- **Act 1 polish still open:** nothing. Ideas not built: roaming elites, a mid-act event, Rowan side quests.
- **Next Major Milestone:** **Act 2 (*Sunken Lantern Ruins*, Lv 11–20)** — portal/act travel, new biome & dungeon interiors, Act 2 mobs/mini-bosses/boss (**Bellkeeper Sentinel**), Act 2 Chase Epics, and Lv 11–20 progression.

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
  - **Tier feel:** Cozy is forgiving, Adventurer asks for some dodging, Heroic should beat careless play and be winnable by dodging. Tune avoidable damage with `groundAttackMult`, pacing with `bossTempo`/`chargeChain`/`trackLockSec`, and Knight staggers on Marcus with `bossStaggerMult`.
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
- **Sprites that face left** (boar, Matriarch, badgers, bear) must be listed in `LEFT_FACING_ART` in `HearthboundCanvas.tsx`, or they walk backwards.
- **Boss damage goes through `computeBossDamage` (`src/sim/difficulty.ts`):** author numbers at the boss's native level; World Tiers scale them.
- **Keep `HearthboundCanvas.tsx` Clean:** `src/render/HearthboundCanvas.tsx` is very large (~4,000 lines). For Act 2, extract biome rendering (`act2WorldBuilder.ts`), boss AI behaviors (`bossAI.ts`), and act-switching helpers into dedicated modules under `src/render/` and `src/sim/`.
- **WebGL Browser QA Note:** If a long-lived automated browser session stops mounting `#root`, start a fresh browser session; `src/main.tsx` includes `RootErrorBoundary` to surface any real runtime error visibly.

---

## 5. Ready-to-Build Blueprint: Act 2 (*Sunken Lantern Ruins*, Lv 11–20)
Defined in `src/data/acts.ts` (already scaffolded in `ActsPanel.tsx`):
1. **Unlock & Travel:** Clicking Act 2 in `ActsPanel` (`M`) or using an East Act-Travel Waystone (unlocked once `rpg.act1Completed === true`) transitions seamlessly between **Act 1: Misty Pinewood** and **Act 2: Sunken Lantern Ruins** (sharing hero gear, 30-slot bag, 48-slot Campfire Vault, Camp Upgrades, and Talents!).
2. **Biome & Interiors:** Flooded ancient stone courtyards, shimmering teal/indigo ruins, mossy stone bridges, 2 mini-boss ruin chambers (**★ Clockwork Mosskeeper**, **★ Mire-Lantern Frog**), and the **Bellkeeper's Belfry** boss arena.
3. **New Mobs & Boss Mechanics:**
   - **Moss Golem** (heavy telegraphed ground slam), **Ruin Sprite** (teleports + arcane bolt), **Amber Bog Toad** (leaping bog-sludge puddle hazard).
   - **Act 2 Final Boss — ☠ Bellkeeper Sentinel:** Resonant **Toll Bell Shockwaves** (expanding concentric rings you hop `Space` over or step between; reuse `stepShockwave`/`drawShockwave` from the bear) + Phase 2 **Sunken Chime Pylons** (destroy/silence pylons or dodge amplified toll pulses).
4. **Act 2 Loot & Progression:**
   - Raise item-level / Chase Epic pool for Lv 11–20 (`Chimebell Focus`, `Sunken Stoneguard`, plus 2–3 new Act 2 Chase Epics with build-defining passives).
   - Optional Act 2 hook: **Rune Sockets / Hearth Gems** (slot 1 socketable gem into Weapon/Chest/Trinket at the Campfire Anvil) or **Rank IV Spells** at Level 12!
