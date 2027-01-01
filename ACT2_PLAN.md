# Hearthbound — Act 2: Sunken Lantern Ruins (Lv 11–20) Master Plan

**Goal:** Build Act 2 to be **2×–3× the length, encounter variety, and build-crafting depth** of Act 1 (*Misty Pinewood*) while preserving 100% of Act 1's 86+ unit tests, Playwright E2E suite, and backward-compatible player saves.

---

## Core Design Locks
- **Hearth-Forging (`+0` → `+5` at Tinker-Smith Orin):** **100% guaranteed upgrades** (zero breakage or lost materials; costs Hearth Dust + Act 2 *Sunken Brass Shards*) **+ 15% Masterwork Crit chance** on each forge that grants an extra bonus stat (`+2% Crit`, `+2% Haste`, or `+3 Power`) with a golden anvil burst!
- **Hearth Rune Sockets (Weapon, Chest, Trinket):** 6 swappable Act 2 Runes (*Bellstrike*, *Tideglass*, *Mossguard*, *Amberfang*, *Lantern-Eye*, *Cinderheart*).
- **Lv 11–20 Class Spikes:** **Spell Rank IV** (Lv 12) + **Tier 4 Capstone Talent Row** (Lv 15) across all 3 classes.
- **8 Act 2 Chase Epics (All 5 Slots):** *Chimebell Focus*, *Sunken Stoneguard*, *Clockwork Gear-Helm*, *Mirehopper Treads*, *Veyra's Mirror Lantern*, *Bellkeeper's Clapper*, *Dredge-King's Carapace*, *Tideglass Band*.
- **World & Dungeons (~2.5×–3× Act 1):**
  - Hub: **The Dry Pier** (Campfire Outpost, Rowan's skiff, Tinker-Smith Orin, shared 48-slot Vault, Training Dummy)
  - 5 Overworld Zones (`4600 × 3000`): *Drowned Causeway*, *Moss-Choked Cloister* (3-Bell Resonance Shrine), *The Amber Mire*, *Sunken Aqueduct* (Tidal Surge Currents), *Belfry Approach* + 2 interactive **Floodgate Wheels**
  - 4 Dungeons + 1 Boss Sanctum:
    1. **The Clockwork Cistern** → ★ *Clockwork Mosskeeper* (steam-valve armor overheat)
    2. **Mire-Lantern Grotto** → ★ *Mire-Lantern Frog* (lantern fog + tongue yank + croak wave)
    3. **The Drowned Scriptorium** → ★ *Archivist Wraith Veyra* (3 illusions, unlit bronze lantern tell)
    4. **The Barnacle Vault** *(Secret — unlock both Floodgates)* → ★ *Gilded Dredge-Crab*
    5. **The Sunken Belfry** → ☠ *Bellkeeper Sentinel* (3-Phase: Toll Shockwaves, 3 Chime Pylons, Great Peal `ShockwaveFilter` + Bellkeeper Boss Theme + Act 2 Finale teasing Act 3: *Amber Tidecoast*)

---

## Multi-Session Phase Checklist

- [x] **Phase 0: Architecture & Act Engine Foundation**
  - Extract PixiJS entity builders (`entityVisuals.ts`) & VFX lifecycle (`vfxManager.ts`) from `HearthboundCanvas.tsx`
  - Add `ActId` (`1 | 2`), `sunkenBrass`, `act2Completed` to save state with **`zod`** schema validation (`saveSchema.ts` + `save.test.ts`)
  - Wire dev-only **`F9` Tweakpane** live balance/debug console (`devConsole.ts`)
  - Gate: `typecheck` + Vitest (100/100 tests) + Playwright E2E (2/2) + `vite build` green
- [x] **Phase 1: Act 2 Overworld (*Sunken Lantern Ruins*) & Atmosphere**
  - Act 1 ↔ Act 2 travel (`ActsPanel [M]` + Dry Pier Lantern Skiff)
  - Build *The Dry Pier* hub + `4600 × 3000` flooded ruin basin (`act2WorldBuilder.ts`)
  - Shallow Water slow + stepping stones + 2 interactive Floodgate Wheels
  - `pixi-filters` underwater `GodrayFilter` + Act 2 procedural Ruins soundtrack (`ruins` + bronze `bell` voice)
- [x] **Phase 2: Act 2 Mob Ecosystem & Art**
  - Custom storybook sprites + AI for *Moss Golem*, *Ruin Sprite*, *Amber Bog Toad*, *Lantern Leech*, *Tide-Clock Automaton*
  - Tidal Surge Aqueduct hazard, Act 2 Bestiary Codex entries, and Act 2 Sunken Brass & Rune drops
- [x] **Phase 3: Tinker-Smith Orin, Hearth-Forging (`+0→+5`) & Hearth Runes**
  - Orin NPC drawer (`O`), guaranteed Hearth-Forging + 15% Masterwork Crit, 6 swappable Hearth Runes
  - Spell Rank IV (Lv 12) & Tier 4 Capstone Talents (Lv 15) + updated `% DPS Upgrade` math
- [x] **Phase 4: Dungeons 2-1 & 2-2**
  - *The Clockwork Cistern* + ★ *Clockwork Mosskeeper* (steam-valve overheat) + *Clockwork Gear-Helm*
  - *Mire-Lantern Grotto* + ★ *Mire-Lantern Frog* (lantern fog + tongue yank + croak wave) + *Mirehopper Treads*
- [x] **Phase 5: Dungeons 2-3, Secret Vault & 3-Bell Shrine**
  - *The Drowned Scriptorium* + ★ *Archivist Wraith Veyra* (3-copy mirror split) + *Veyra's Mirror Lantern*
  - *The Barnacle Vault* (unlocks after draining both Floodgates) + ★ *Gilded Dredge-Crab* + *Dredge-King's Carapace*
  - *Moss-Choked Cloister* 3-Bell Resonance Shrine (2-wave Rune & Rare/Epic loot fountain)
- [x] **Phase 6: The Sunken Belfry & Act 2 Finale**
  - 3-Phase ☠ *Bellkeeper Sentinel* + `ShockwaveFilter` Great Peal + Bellkeeper Boss Score (`bellkeeper`)
  - All 8 Act 2 Chase Epics (*Bellkeeper's Clapper*, *Chimebell Focus*, *Sunken Stoneguard*, *Tideglass Band*, *Clockwork Gear-Helm*, *Mirehopper Treads*, *Veyra's Mirror Lantern*, *Dredge-King's Carapace*)
  - Act 2 Finale Card teasing **Act 3: *Amber Tidecoast***
- [x] **Phase 7: Heroic Balance, Polish & Release**
  - `tweakpane` F9 debug console with Act 1 & Act 2 teleports, expanded Playwright E2E (Act 1 + Act 2), AssetPack build, live visual browser QA (`0` console errors), `HANDOFF.md` & GitHub push
