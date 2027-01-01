# Hearthbound — Project Map & Engineering Invariants

Cozy 2D Solo-MMO Action-RPG built with **TypeScript + Vite 6 + React 19 + PixiJS v8 + Tone.js/Web Audio + Vitest**.
Read [`HANDOFF.md`](./HANDOFF.md) for what is built, how it works, known gaps and setup, and [`ROADMAP.md`](./ROADMAP.md) for what comes next.

## 1. Architecture Boundaries (Strict)
- **`src/sim/`** — Pure headless TypeScript RPG simulation (`types.ts`, `rng.ts`, `stats.ts`, `loot.ts`, `talents.ts`, `combat.ts`, `combatFeel.ts`, `classProcs.ts`, `perfectHop.ts`, `reforge.ts`, `fallingStars.ts`, `bossRush.ts`, `transmog.ts`, `deepKettle.ts`, `nightfall.ts`, `classQuests.ts`, `saveSlots.ts`, `encounters.ts`, `boss.ts`, `badger.ts`, `admiral.ts`, `bear.ts`, `slime.ts`, `finale.ts`, `runSnapshot.ts`, `ultimates.ts`, `act2World.ts`, `act2Dungeons.ts`, `act2Quest.ts`, `act2Bosses.ts`, `act2Moves.ts`, `forging.ts`, `southlands.ts`, `southFoes.ts`, `baron.ts`, `waystones.ts`, `storyQuests.ts`, `morphs.ts`, `act2Frontier.ts`, `bestiary.ts`, `deeds.ts`, `frontierFoes.ts`, `marrowby.ts`, `relics.ts`, `chests.ts`, `mimic.ts`, `treasure.ts`, `hints.ts`, `twists.ts`, `campLife.ts`, `secondFloors.ts`, `rooms.ts`, `puzzles.ts`, `wilds.ts`, `bounties.ts`, `collision.ts`, `difficulty.ts`, `dungeons.ts`, `inventory.ts`, `quest.ts`, `save.ts`, `saveSchema.ts`, `world.ts`). **ZERO `pixi.js`, `react`, or DOM imports** (except `save.ts` which guards `typeof window === 'undefined'`). Every rule uses deterministic PRNG (`src/sim/rng.ts`) and must have Vitest coverage.
- **`src/data/`** — Pure declarative data definitions (`acts.ts`, `art-manifest.ts`, `bestiary.ts`, `deeds.ts`, `camp.ts`, `classQuests.ts`, `epicLooks.ts`, `classes.ts`, `finale.ts`, `items.ts`, `morphs.ts`, `music.ts`, `relics.ts`, `treasure.ts`, `twists.ts`, `spells.ts`, `storyQuests.ts`, `talents.ts`, `wilds.ts`, `help.ts`, `hints.ts`). No side effects.
- **`src/render/`** — PixiJS v8 2D world/dungeon canvas (`HearthboundCanvas.tsx`, `areaRuntime.ts`, `worldBuilder.ts`, `act2WorldBuilder.ts`, `kettleVisuals.ts`, `nightfallOverlay.ts`, `procVisuals.ts`, `combatJuice.ts`, `lootBeams.ts`, `fallingStarsVisuals.ts`, `southlandsBuilder.ts`, `southFights.ts`, `act2FrontierBuilder.ts`, `frontierFights.ts`, `admiralFight.ts`, `deepFloors.ts`, `gearPowers.ts`, `spellTwists.ts`, `heroRig.ts`, `spellLooks.ts`, `epicLooks.ts`, `labelSpots.ts`, `floorDressing.ts`, `act1Ground.ts`, `act2Ground.ts`, `scenery.ts`, `offscreen.ts`, `campLife.ts`, `campProps.ts`, `hintRuntime.ts`, `hintSources.ts`, `chestRuntime.ts`, `chestVisuals.ts`, `mimicFight.ts`, `treasureHunt.ts`, `dungeonBuilder.ts`, `wildsRuntime.ts`, `questRuntime.ts`, `weather.ts`, `entityVisuals.ts`, `vfxManager.ts`, `bearHazards.ts`, `slimeGoo.ts`, `dirtMound.ts`, `fleeingMobs.ts`, and the dev-only `devConsole.ts`). Keep new biome/boss builders in focused sibling modules rather than bloating `HearthboundCanvas.tsx`.
- **`src/audio/`** — Procedural Web Audio SFX & ambient mixing (`sfx.ts`: outdoor/subterranean ambience, rarity chimes, Marcus loud Enrage Rattle, flask/portal/gamble cues; `music.ts`: plays the score in `src/data/music.ts`; `score.ts`: pure note reading and track choice; `audioSettings.ts`: saved volumes). Connect every new sound to the effects channel, never straight to `ctx.destination`, or the volume sliders will miss it.
- **`src/ui/`** — React + CSS HUD overlay (`UnitFrames.tsx`, `ActionBar.tsx`, `Minimap.tsx`, `ItemTooltip.tsx`, `InspectorFlyout.tsx`, `CharacterPanel.tsx`, `StashPanel.tsx`, `ResidentPanel.tsx`, `TalentPanel.tsx`, `CampfireHubPanel.tsx`, `BestiaryPages.tsx`, `DeedsList.tsx`, `RowanDialog.tsx`, `QuestLogPanel.tsx`, `StoryQuestCard.tsx`, `HelpTip.tsx`, `HintCard.tsx`, `HintSwitch.tsx`, `ActsPanel.tsx`, `TitleScreen.tsx`, `PauseMenu.tsx`, `KettleModal.tsx`, `BossRushModal.tsx`, `SoundPanel.tsx`, `SoundControls.tsx`, `OrinForgePanel.tsx`, `TravelPanel.tsx`, `FinaleOverlay.tsx`, and the quest tracker's words in `storyQuestTrack.ts`). Heavy drawers and modals are code-split via `React.lazy`.

## 2. Game Design & Technical Invariants
- **3 Playable Classes (5-Spell Kits + Ultimate + Rank I–IV + Spell Morphs + 20-Node Talent Trees):** `hearth_warden`, `ember_pyromancer`, `ironbark_knight`.
- **Universal 5-Slot Gear + Smart Class Loot:** No armor-type locks (`weapon`, `helm`, `chest`, `boots`, `trinket` equip on every class). Drops weight stats to the active class; gear cards show Pawn-style class-weighted `% DPS Upgrade` scores (`src/sim/stats.ts`).
- **Ultra-Rare Epics & Chase Passives:** Keep Epics scarce (of the gear that drops: ~0.5% normal, ~6% mini-boss, ~18% act boss; `Adventurer` 1.35×, `Heroic` 2×) with named Boss Chase Epics carrying build-changing passives.
- **Persistent Expedition Clearing:** Slain mobs stay dead during a run (no respawn timer) until the player clicks **↻ New Run** (which restarts only the act they are in) or changes World Tier (both acts). Each act has its own seed. Foes with an `eventId` belong to a surprise and never count toward clearing. Exclude `mob.isDummy` (`Campfire Training Dummy`) from run totals, clear checks, aggro, and World Tier scaling.
- **Cozy Safety Net:** Falling softly returns the hero to Campfire Sanctuary, refills the `Q` Hearth Flask (`3/3`), and preserves all XP, gear, stash, and Hearth Dust.
- **Save Compatibility (`hearthbound.save.v2`):** Never break existing `localStorage` saves—always add backward-compatible defaults and finite-number sanitization in `src/sim/save.ts`.
- **Tooltip & Inspector UX:** Action Bar spell tooltips use `popover="hint"` + `interestfor` (with conditional polyfills in `src/main.tsx`). Backpack/Stash item inspection uses the detached fixed `.hb-inspector-flyout` so drawer scrolling never jumps or clips.

- **New foes and areas:** a new kind of foe needs movement numbers (`encounters.ts`), a drawing (`entityVisuals.ts`) and a bestiary page with a true tip (`bestiary.ts`). Keep mob, chest and herb ids stable, and give new content its own random stream, or saved runs change.
- **Fights:** every new foe has to be beatable by dodging, by all three classes on all three tiers. Tiers, warnings and damage go through `difficulty.ts`.

## 3. Art & Asset Pipeline
- **Style Lock:** Cozy Storybook Painterly 2.5D (warm dark-sepia ink outlines, soft gouache shading, golden lantern & biome palettes). Handcrafted storybook SVGs in `public/assets/` also load natively in PixiJS v8.
- **Chroma-Key Cleanup:** Place raw `#FF00FF`-background sprites in `assets-raw/sprites/` and run `npm run art:process` (`.venv\Scripts\python.exe tools/art-pipeline/process_sprites.py`) to output clean PNGs to `public/assets/sprites/`. Never install Python packages globally—use project `.venv`.

## 4. Verification Gate
Before finishing any feature or milestone, run in the project folder:
1. `npm run typecheck`
2. `npm test`
3. `npm run build`
4. `npm run test:e2e`
5. Verify live on `http://localhost:5173/` (`0` console errors, save intact, visual check).

Then bring `HANDOFF.md` and `ROADMAP.md` up to date, and this file if a module or rule changed. Edits reload the game in every open dev-server tab, so work in a copy while someone is playing.
