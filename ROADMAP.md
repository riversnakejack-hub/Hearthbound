# Hearthbound: Act 1 and Act 2 To-Do List

Work through this over several sessions. Unticked items are not built yet.

## 1. Pacing and difficulty

**Done.** Simulated runs, 60 each, Warden, every surprise and quest played, with Lantern Glow and kettle XP, without
chests, bounties or gambling. The player's own Adventurer save matches (level 12 after 177 foes).

| | Cozy | Adventurer | Heroic |
|---|---|---|---|
| Hero level after 1 / 2 / 3 full Act 1 clears | 9 / 11 / 12 | 9 / 12 / 15 | 10 / 14 / 17 |
| Gear drops per full clear (first one, with quest rewards) | 30 (39) | 33 (40) | 35 (44) |
| Epics per full clear | 0.8 | 1.4 | 2.4 |

Talent points come every second level plus one per first act boss win: 12 for a finished Act 2 hero, in a 27-point tree.

**Every boss after the full retune** (stage 9, bot fights that dodge about 85% of warnings, no camp upgrades. Act 1 in
uncommon gear, Act 2 in rares, always of the hero's level. P = Pyromancer, W = Warden, K = Knight; seconds to win and
the lowest health on the way, one fight each):

| | Cozy | Adventurer | Heroic |
|---|---|---|---|
| Old Grumblepaw (level 6) | P 8 s 100%, W 6 s 92%, K 11 s 88% | P 18 s 100%, W 18 s 86%, K 31 s 59% | P 24 s 100%, W 21 s 43%, K 46 s 48% |
| Elder Slime (7) | P 12 s 100%, W 12 s 100%, K 11 s 96% | P 17 s 100%, W 23 s 96%, K 33 s 80% | P 29 s 9%, W 26 s 61%, K 56 s 33% |
| Matriarch (7) | P 11 s 100%, W 9 s 92%, K 15 s 96% | P 27 s 84%, W 22 s 51%, K 43 s 57% | P lost, W 28 s 29%, K 57 s 23% |
| Mouse Baron (7) | | P 21 s 62%, W 22 s 58%, K 36 s 79% | P 26 s 13%, W 30 s 48%, K 47 s 41% |
| Marcus (9) | | P lost, W 35 s 14%, K 71 s 22% | all lost; in rares P 47 s 18% |
| Mosskeeper (13) | | P 51 s 100%, W 58 s 100%, K 69 s 87% | P 65 s 17%, W 69 s 65%, K 84 s 66% |
| Lantern-Frog (14) | | P 42 s 66%, W 52 s 86%, K 61 s 90% | P 51 s 100%, W 61 s 56%, K 68 s 100% |
| Archivist Veyra (16) | | P 36 s 89%, W 59 s 100%, K 55 s 100% | P 42 s 42%, W 66 s 37%, K 61 s 100% |
| Dredge-Crab (17) | | P 41 s 68%, W 58 s 59%, K 58 s 57% | P 45 s 100%, W 63 s 29%, K 66 s 53% |
| Bellkeeper (18) | | P 48 s 72%, W 67 s 48%, K 72 s 57% | P 52 s 37%, W 75 s 56%, K 90 s 75% |

Marcus looks harder here than he is: this bot does not know how to get away from his Enrage Rattle, which alone
took 100 to 200% of its health. Earlier bots that did know won on every tier.

Still open:
- [x] **Veyra was the softest boss.** She aims ahead now; standing still against her on Adventurer costs half the
      Knight's health and nearly all of the Warden's.
- [x] **Act 1 bosses** are retuned like Act 2's, Old Grumblepaw included.
- [x] **A Knight** can still scrape past some bosses standing still, using flasks and Shield Bash. (done 2027-01-01: `computeWardMitigationMult` cracks Ward on repeated Off-Balance boss ground hits on Adventurer/Heroic)
- [x] **Regular Act 2 foes** were far too soft (packs died in 1 to 2 seconds). Retuned with `ACT2_TOUGHNESS`.
- [ ] Play it by hand: the fights were tuned with a bot that dodges 88% of warned attacks.

## 2. Act 1
- [x] **Each act has its own run.**
- [x] Offer the Continue / Keep farming choice on later Marcus kills too.
- [x] Roaming named elites, champion packs and surprise events.
- [x] Quests from Rowan (plan step 3).

## 3. Act 2
- [x] **A reason to fight on the way to the Belfry:** a kill requirement at the gate, and an ambush like the Honey Badger.
- [x] **A real ending scene** in place of the card, to match Act 1.
- [x] **A second move for each mini-boss.**
- [x] **Livelier ground between zones:** ruins, reeds and lily pads. Roaming elites, champions and surprises are in.
- [x] Quests from Orin (plan step 3).
- [x] A long boss name or trait pushes the target frame under the boss bar on smaller windows.

## 4. The long plan (agreed 2027-01-01; from stage 4 on, built straight down the list without stopping)

Goal: a full clear grows from 48 to about 85 foes in Act 1, and from 60 to about 110 in Act 2. Times are Claude's own
building and testing time, judged from the living wilds (about 20 minutes).

Rules for every stage: old saves keep working, drops per minute and epics stay where they are, each stage is playable
on its own, and every new foe is fought by all three classes on all three tiers.

- [x] **0. Living wilds:** separate act runs, named elites, champion packs, surprises.
- [x] **1. New land in Act 1: Moonmoss Hollow and the Old Mill.** A wider map with two zones (Lv 4 to 7).
      Moonmoss is a glowing mushroom wood; the Old Mill has a river, a broken wheel and a cellar dungeon with its own
      mini-boss. Three new foes: a mushroom that bursts into spores, an owl that swoops, and a hedgehog that rolls.
      More waystones, with a travel list. New elites and surprise spots.
- [x] **2. New land in Act 2: the Lily Market and the Glass Gardens.** Two zones (Lv 14 to 19): a drowned market
      on lily pads, and broken greenhouses full of overgrown clockwork. Three new foes: a snapping teapot, a mirror moth
      that splits its bolts, and a diving-bell knight with a front shield. One more dungeon and mini-boss.
- [x] **3. Quests: six per act.** A quest log (`J`), markers on the map, and a reward choice at the end of each.
      Act 1 follows Rowan's lost lanterns; Act 2 follows why Orin stayed when everyone else left. Mixed jobs: escort,
      hunt a named elite, light a path, find a hidden cellar, defend the camp, choose who gets the lantern.
- [x] **4. The road to the Belfry, and a real Act 2 ending.** A kill requirement and an ambush at the gate,
      then an ending scene to match Act 1, with the same travel on or keep farming choice.
- [x] **5. Deeper dungeons.** A second floor for the three best dungeons, with locked doors, a key carrier,
      a puzzle room, a treasure room, and a shortcut back.
- [x] **6. Loot worth chasing.** Four sets (two per act) with 2 and 4 piece bonuses, twelve named rares that
      change how a spell works, rune pairs that combine, and treasure maps. More kinds of drop, not more drops.
      **Loot chests** (asked for by the player): wooden, brass and royal, opened with keys that foes and quests give.
      The lid rattles, the light shows the best thing inside, and the loot hops out one piece at a time. What they hold
      comes out of the same drop budget. Now and then one has teeth.
- [x] **7. Talents and spells.** (done 2027-01-01) Fifteen new talents, five per class, each changing how a spell plays, and a
      third version of one spell per class. No extra talent points, so it means harder choices, not stronger heroes.
- [x] **8. Camp life.** (done 2027-01-01) Rescued villagers move in and the camp grows with them: a cook (meals for one run),
      a fisher (fishing spots in both acts), a hunt board (harder elites for better rewards), and Pemberton's stall.
      The pet that fetches loot is the Lantern Owl, who was already there.
- [x] **9. Full retune.** (done 2027-01-01, results in §1) Levels, drops and every fight again, because each stage above adds experience.

Asked for while stage 3 was being built:

- [x] **A gentler start on Cozy.** Hits grow with the hero until level 8, bolts can be sidestepped, foes take turns,
      champions wait until level 5, and every named elite has at least 700 px to itself on every tier.
- [x] **Spell Morphs as milestones** at levels 3, 5 and 8, with an alert, and a little **i** that explains each system.
- [x] **A. More camp upgrades, paid for with boss keepsakes.** (done 2027-01-01) Four upgrades with three ranks used to cost 12 to 55 Dust,
      so they are all bought early. Dust stays as it is, because relics and forging need it. Upgrades move to a keepsake
      that only mini-bosses and act bosses drop, priced so each unlock takes a boss or two. New upgrades are small but
      easy to notice, and everything already bought stays bought.
- [x] **B. A check of every spell, class by class.** Real range against the range shown, how each one looks and lands,
      and a proper weapon swing for every melee spell.
- [x] **C. Epics you can see.** (done 2027-01-01) Every chase epic changes how the hero looks while worn: a glowing blade, a crown, a trail.

Asked for on 2027-01-01: polish what is there before adding more content.

- [x] **P1. First-time hints.** (done 2027-01-01) A switch in the pause menu and on the title screen. While on, the game explains a thing
      the first time the hero comes near it: lanterns, waystones, shrines, chests, events, elites, portals, and so on.
- [x] **P2. A fine-tooth pass over both acts.** Overlapping panels on small windows, messages that outstay their
      welcome, sounds that repeat too much, drawings that are cruder than the rest, and frame rate in busy fights.
      (done 2027-01-01) Panels, messages, labels, sounds, dungeon rooms, the land of both acts, and frame rate.
- [x] **P3. Old weak spots.** (done 2027-01-01) Veyra, the ending choice after later wins, the long boss name, livelier
      ground between Act 2's zones, and the lamp drawn over the puzzle sign in the Rootway.

More ideas, to take in this order once everything above is done ("anything else you can think of, add it to the list"):

- [x] **D. The Deep Kettle.** (done 2027-01-01) An endless dungeon under the camp (accessible from both Campfire Sanctuary and The Dry Pier). Every floor scales tougher with a rotating mutator, every fifth has a boss met before with an extra trait and guaranteed Keepsake, and the best floor reached is shown on the hatch plaque and HUD badge.
- [x] **E. A bestiary.** (done 2027-01-01, ahead of D because it deepens what is there) Each foe fills in a page with a drawing, a joke and a tip, and a
      full chapter gives a small reward. Losing to a foe gives its tip away at once.
- [x] **F. Deeds and titles.** (done 2027-01-01) "Never touched by Marcus", "Badger's Friend", worn under the hero's name.
- [x] **G. Night falls.** (done 2027-01-01) After dark, a tougher version of each act (`src/sim/nightfall.ts`, `src/render/nightfallOverlay.ts`): toggleable at Campfire Sanctuary or The Dry Pier, deep twilight veil with golden lantern light pools & fireflies, +10% Haste & regen inside lit lamp pools, +15% foe damage, +25% MF & 1.25× Epic odds, plus Nightfall Deeds & Midnight Lantern Mantle look.
- [x] **H. A quest for each class.** (done 2027-01-01) Three 3-chapter origin stories (`src/data/classQuests.ts`, `src/sim/classQuests.ts`) about who each hero was before the campfire, accessible in Quest Log (`J`) at Lv 5+, each ending in a signature weapon look (`Oathblade of the First Watch`, `Dean’s Singed Sun-Kettle Staff`, `Living Heartwood Greatmaul`) plus the `Keeper of Three Oaths` deed.
- [x] **I. Falling stars.** (done 2027-01-01) Now and then a shooting star streaks across Act 1 or Act 2 (`src/sim/fallingStars.ts`, `src/render/fallingStarsVisuals.ts`), pinging the minimap as a nearby elite races you to the crater: win for Starlight Surge (+15% Power, +12% Haste) + Dust & Rare+ cache + `Faster Than Starlight` deed, or lose and fight a ★ Star-Crowned powerhouse!
- [x] **J. A snail to ride.** (done 2027-01-02) **Mossback** the Giant Moss-Snail (`src/data/mount.ts`, `src/sim/mount.ts`, `src/render/snailMount.ts`) camps at Campfire Sanctuary (and Dry Pier once befriended). Feed 3× (prefers garden crops, falls back to 12 Dust) to mount outdoors with `Z` (plus HUD pill) for `+45%` road speed / `+25%` off-road speed with a sparkle trail and dyeable shell matching Orin's Cloak dye; enemy hits knock you off (`4.0s` CD) and casting dismounts (`1.2s` CD). Includes `Snail Whisperer` deed & First-Time Hint.
- [x] **K. Dyes at Orin's forge.** (done 2027-01-01) 12 collectible dyes (`src/data/dyes.ts`, `src/sim/dyes.ts`)—2 starter dyes plus 10 found in Wooden, Brass, Treasure & Royal chests with no duplicates—applied freely at Orin’s Forge (`O` → `🎨 Dye Vat`) across Outfit & Cloak, Weapon & Glow, and Helm & Crown channels, recoloring both hero sprites and worn Epic Looks/Transmogs.
- [x] **L. Boss rush.** (done 2027-01-01) Act 1 (5 bosses) and Grand (10 bosses) Boss Rush Gauntlets (`src/sim/bossRush.ts`, `src/ui/BossRushModal.tsx`) with 1 Hearth Flask (+1 every 3 kills), live split timer, Personal Best Times per Class & World Tier, and `Gauntlet Champion` deed.
- [x] **M. A hidden joke level** (done 2027-01-02) — **The Steeped Pasture** (`src/data/jokeLevel.ts`, `src/sim/jokeLevel.ts`, `src/render/jokeLevelBuilder.ts`), unlocked at the **Suspicious Kettle Stone → The Strange Portal** in southern Campfire Sanctuary (Act 1 clear or Lv 7 + 25 Dust, or free with Act 1 clear + tea/cheese cottage decor). Whimsical picnic-blanket arena with giant teacup pillars, custom `'joke'` music & teapot whistle SFX, 9 comedic foes (Marching Teapot, Sir Turnip-at-Arms, Bouncing Wheel of Cheddar), and **The Sovereign of Steeped Tea** (3 dodgeable telegraphed moves). Unlocks **Sovereign’s Tea-Cosy Trophy** (Cottage trophy with front & side views + shake), **Royal Tea-Cosy Crown** (Wardrobe helm), 4 Bestiary pages, and the `Guest of Honor` deed.
- [x] **N. Player Housing & Garden.** (done 2027-01-01) Walkable `Hearthside Cottage & Garden` (`src/data/housing.ts`, `src/sim/housing.ts`, `src/render/housingRenderer.ts`, `src/ui/HousingPanel.tsx`) accessible from Act 1 Campfire Sanctuary, Act 2 The Dry Pier, or `🏡 Home`. Includes 14 cozy & boss-trophy furniture pieces with click-anywhere placement, 6 garden beds with 6 crops grown via real time, watering, and wild kills (-8s/kill), plus 6 temporary 15–20m combat & XP buff dishes cookable at both the cottage hearth and Hattie Crumb’s kitchen (`ResidentPanel.tsx`). Extended the same day with 14 rare boss-dropped pieces, furniture dyes, redrawn furniture, and Pip and the Lantern Owl living in the cottage (`cottageLife.ts`, `furnitureArt.ts`, `homeCompanions.ts`). Then again with a bigger room, walls, a loft, holiday gifts, comfort, sets, visitors, golden and giant crops and packed suppers. Since then also a Sunroom, a Root Cellar and a Great Hall to buy one at a time (`ROOM_CATALOG`, `cottageRooms.ts`). The mouse wheel turns furniture: rugs and wall pieces by 30°, and 15 standing pieces to show their side. Chairs and the bed can be sat in, lamps put out and lit, presents and the snow globe shaken.

## 5. Next Roadmap (`v1.1` → `v2.1` — Approved 2027-01-02)

### Phase 1 — `v1.1` Polish, QoL & Endgame Flow *(Acts 1 & 2 Tightening)*
- [x] **1A. Two-Channel Toasts & Smart Combat Readability:** (done 2027-01-02)
  - Separated important **Milestone/Reward/Unlock Toasts** (`statusMessage`) from fleeting **Combat Warnings** (`combatWarning` in `ActionBar.tsx`) so spell alerts never overwrite boss victories, deeds, or unlocks.
  - **Smart `Tab` Targeting:** `selectNextTabTarget` skips `Campfire Training Dummy` whenever any real hostile mob is within target range.
  - **Clustered Nameplate Declutter:** vertical HP/name bar de-stacking pass (`stackAbove`) over visible mobs in dense packs.
- [x] **1B. Cottage & Small-Screen UX Polish:** (done 2027-01-02)
  - Live **Cottage Minimap floorplan** (`Minimap.tsx`) showing the active room, garden courtyard, 6 garden bed dots (green when ready), and active visitor.
  - Auto-closes the `Home` drawer on `Step Back Outside to Camp`, lifted `Decorate & Cook [E]` cleanly above the fireplace flame (`y: -24`), and nudged right drawers (`top: 102px` under `<= 1560px`) clear of the 2-row top nav bar.
- [x] **1C. Cozy Loot Filter & Saved Build Loadouts:** (done 2027-01-02)
  - Pure headless **Auto-Salvage Loot Filter** (`src/sim/loadouts.ts`: `off` | `common` | `uncommon`) in Bag actions (auto-dusts non-upgrade, non-collectible, non-epic drops when slot is filled).
  - **3 Saved Build Loadouts** per class (`CharacterPanel.tsx` → `⚡ Loadouts`): save & 1-click swap Gear (Equipped/Bag), Talents, Spell Morphs, and Wardrobe Transmog.
- [ ] **1D. Steeped Pasture Speed Medals & 2nd-Floor Balance Verification:**
  - [x] Bronze / Silver / Gold **Teacup Speed-Clear Medals** (`getJokeLevelMedal`) on the Strange Portal & Steeped Pasture HUD.
  - [ ] Verify all 3 classes across 2nd-floor dungeons (`Rootway Below`, `Engine Deeps`, `Sunken Stacks`) on Adventurer & Heroic.

### Phase 2 — Pre-Act 3 Architecture Refactor *(Zero Behavior Change)*
- [x] (done 2027-01-02) Extracted 4 cohesive controllers out of `src/render/HearthboundCanvas.tsx` (`interactController.ts`, `heroInputController.ts`, `hudSnapshotBuilder.ts`, `bossAiController.ts` — ~1,210 net lines removed), verified by `typecheck` (0 errors), Vitest (487/487), `build`, and Playwright E2E (5/5).

### Phase 3 — `v2.0` Act 3: Amber Tidecoast *(Lv 21–30 Expansion)*
- [ ] Sun-drenched coastal cliffs, tidal coves, shipwreck reefs, and **Lanternkeep Harbor** hub.
- [ ] **Coastal Mechanics:** Rising/falling Tides (timed shortcuts & sunken treasure coves), Coastal Gust Lanes (*Tide-Shell Saddle* boost for Mossback), and Act 3 Sun-Amber Runes & rune pairs.
- [ ] **Content & Progression:** 3 Coastal Zones + 3 Dungeons + 1 Second-Floor Lighthouse Vault, 6 Act 3 Story Quests, Bestiary chapter, Gate Ambush, **Act 3 Final Boss** atop the Great Amber Lighthouse (+ original coastal & boss music scores + ending scene).
- [ ] **Lv 21–30 Progression & Cozy Tie-Ins:** Spell Rank V (Lv 24), **Ultimate Morphs** (Lv 25 — 2 choices per class Ultimate), 8 Act 3 Chase Epics + 2 Coastal Gear Sets, 3 coastal garden seeds (*Sea-Kelp*, *Sun-Fig*, *Amber Lotus*) + 3 buff dishes, Coastal Sun-Balcony cottage room, and Lighthouse Trophies.

### Phase 4 — `v2.1` Forever Endgame & Release Prep
- [ ] **Deep Kettle Mythic Keystones** (F15–F30 scaling + cosmetic lantern auras & titles) & **Grand 3-Act Boss Rush**.
- [ ] **Controller / Gamepad Support** (`Gamepad API` + live button glyphs) and optional desktop packaging prep.
