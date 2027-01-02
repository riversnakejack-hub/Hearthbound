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
Built one playable piece at a time. The player tries each before the next starts. How it works: `HANDOFF.md` §5.
- [x] (built 2027-01-01) **Harbor and coast:** Lanternkeep Harbor, four zones, five new foes with a move each, the tide with its sandbar and coves, wind lanes for Mossback, letters in bottles, the foghorn shrine, three coast runes.
- [ ] **Ideas from similar games:** a short list for the player to pick from, before the first boss.
- [ ] **Dungeon 1:** the Sea-Glass Grotto and Captain Clackclaw. Borrow boss mechanics from World of Warcraft dungeons and raids, several at once on Heroic.
- [ ] **Dungeon 2:** the Old Signal Tower and the Lighthouse Wisp.
- [ ] **Dungeon 3:** the Barnacle Drydock and the Tideglass Kraken.
- [ ] **The Great Lighthouse:** the Old Barnacle King and the ending.
- [ ] **Quests, then balance** for all three heroes on all three tiers. Also the parts marked `soon`: epics, ultimate forms, the balcony, three deeds.
- [ ] **Content & Progression:** 3 Coastal Zones + 3 Dungeons + 1 Second-Floor Lighthouse Vault, 6 Act 3 Story Quests, Bestiary chapter, Gate Ambush, **Act 3 Final Boss** atop the Great Amber Lighthouse (+ original coastal & boss music scores + ending scene).
- [ ] **Lv 21–30 Progression & Cozy Tie-Ins:** Spell Rank V (Lv 24), **Ultimate Morphs** (Lv 25 — 2 choices per class Ultimate), 8 Act 3 Chase Epics + 2 Coastal Gear Sets, 3 coastal garden seeds (*Sea-Kelp*, *Sun-Fig*, *Amber Lotus*) + 3 buff dishes, Coastal Sun-Balcony cottage room, and Lighthouse Trophies.

### Phase 4 — `v2.1` Forever Endgame & Release Prep
- [ ] **Deep Kettle Mythic Keystones** (F15–F30 scaling + cosmetic lantern auras & titles) & **Grand 3-Act Boss Rush**.
- [ ] **Controller / Gamepad Support** (`Gamepad API` + live button glyphs) and optional desktop packaging prep.

## 6. The Big Upgrade (asked for 2027-01-01: "upgrade every single thing before we add any more acts")

No Act 4 until this is done. Worked from top to bottom. Every line is tested before it is ticked, and old saves keep working.

### What brings players back (this shapes every section below)

A browser game competes with bigger games by being open in seconds and always having something nearly finished.
No lost streaks and no "play today or miss it": nobody should return out of worry.

- [ ] **Playing within seconds:** Continue puts you right where you were, with one clear thing to do next
- [ ] **While you were away:** a short card on return says what grew, who visited and what sold
- [ ] **Always nearly there:** the three closest goals on one list (a level, a deed, a recipe, a set piece, a harvest)
- [ ] **A good ten minutes:** every short visit can finish something, and a long evening has a bigger goal
- [ ] **One small surprise a day:** it waits for you, and a missed day costs nothing
- [ ] **A home that answers:** what you do out there shows up at camp and at home
- [ ] **Loot worth stopping for:** pieces that change how you play, and a way to work toward the one you want

What the research says (2027-01-01; rankings and sizes are judgment, and why single hits keep players is thinly documented):
- People come back when the next step is clear, something is nearly done, and what they earned keeps its worth
- Loot stays exciting when a drop can plausibly be an upgrade, drops are few and readable, and crafting never destroys progress
- Blizzard said WoW's garrisons over-rewarded players and pulled them out of the world; later tables paid too little. So trips pay
  in home things and **leads** the player has to go and play, never in epics or much XP

Order after Act 3 (asked for 2027-01-01): garden, loot, quests, difficulty, then fishing and the rest. Controller support comes last.

### A. Finish Act 3
- [x] Captain Clackclaw (Sea-Glass Grotto), fought to the end by all three heroes on all three tiers
- [x] The Lighthouse Wisp (Old Signal Tower)
- [x] The Tideglass Kraken (Barnacle Drydock)
- [x] The Old Barnacle King (Great Lighthouse), three phases, and the Act 3 ending
- [x] Each boss borrows mechanics from World of Warcraft bosses, and gets extra ones on Adventurer and Heroic
- [x] Six Act 3 story quests
- [x] The six Act 3 epics get real powers and start to drop
- [x] Ultimate forms at Lv 25, two to choose from for each hero
- [x] The Coastal Sun-Balcony, with a door of its own
- [x] The three waiting deeds
- [x] Act 3 bosses in the Boss Rush

### B. New things to do (ideas from games people love)
- [ ] Repair the harbor: bring materials, and the bakery, pier, boathouse, bell and lamp come back to life, each with a visible change and a lasting perk (Stardew Valley)
- [ ] Lantern vows: choose your own extra rules for better rewards, with a best score to beat (Hades)
- [ ] Market stall: put spare gear out for sale at your price, and see who buys it while you adventure (Moonlighter)
- [ ] Rested bonus: time by the fire or at home stores bonus XP for the road (World of Warcraft)
- [ ] The day's challenge: one seeded run rule a day, with a small reward (Spelunky, Slay the Spire)

### B2. The story board: send rescued friends on trips (after garden and loot)
Like the mission tables in World of Warcraft, but small and cozy.
- [ ] A board in the cottage. Send Barnaby, Hattie, Pemberton and others you have rescued. Trips run in real time, from ten minutes to overnight
- [ ] Their own loot table: seeds, bait, fish, harbor materials, dyes, furniture, now and then a rare piece, and keepsakes found nowhere else. Boss epics only ever drop from bosses, so trips add to playing and never replace it
- [ ] Lengths of about 20 minutes, 2 hours and 8 hours. Longer trips pay less per hour but bring nicer things, and one hour of playing always beats a day of trips
- [ ] The result is settled when they set out, so reloading cannot change it, and the likely rewards are shown first
- [ ] Two trips at once at first, more as the camp grows. They wait for you to collect, and nothing is ever lost
- [ ] Twists: everybody is good at something, and everybody comes home with a short story. A trip that goes wrong brings back something funny, or asks you to come and help
- [ ] Rarely, a trip finds a secret spot and marks it on your map
- [ ] What you do out there decides which trips appear: beat a boss, and its lair can be picked over

### B3. Borrowed from games people love
- [ ] **Pets (Pokemon):** befriend a few of the foes you beat. They live at camp, follow you, and can join a trip from the story board
- [ ] **Map scrolls (Path of Exile 2):** a scroll opens a dungeon you know, remixed, with its own rule and its own reward
- [ ] **Secret recipes (Diablo 2):** put the right things in the kettle together and something new comes out. Hints are hidden in letters and books
- [ ] **A roaming giant (World of Warcraft):** one big foe somewhere in the acts each day. It waits until you find it
- [ ] **A book of looks (World of Warcraft):** every weapon and helm you ever found, to wear over your gear
- [ ] **Gathering (New World):** wood, ore and herbs with a skill of their own, for cooking, bait, harbor repairs and crafting

### B4. From the research
- [ ] **Second Journey (Kingdom of Loathing):** replay an act under a chosen vow for a lasting keepsake. Always optional, never wipes the hero
- [ ] **Boons in the Deep Kettle (Hades, Vampire Survivors):** pick one of three every few floors, for that run only
- [ ] **Trophy hall (Animal Crossing's museum):** fish, relics and bosses fill one room at home
- [ ] **Supper before the road (Dave the Diver):** a dish gives one chosen perk for the next outing, pleasant and never needed
- [ ] **Challenge shelf instead of a daily:** seeded challenges that stay playable, so there is no missed day
- [ ] **Keep saves safe:** ask the browser to keep them, and now and then remind the player to export one

### B5. Raid mechanics that work for one hero
Named by the player: Barrow Deeps, Hyjal Summit, Onyxia, Molten Core, and the Season of Discovery Blackfathom, Sunken Temple and
Naxxramas. Anything that needs a tank swap, a healer or a second player is left out. For Act 1 and 2 bosses, Heroic and map scrolls.
- [ ] **Breath across the room (Onyxia):** takes off, then sweeps one marked lane; small foes hatch meanwhile. Later the floor cracks open
- [ ] **Walk into the wind (Tracker Stillwind):** a gale pushes toward a bad edge, with traps that arm after three seconds
- [ ] **Turn with the crystals (Amethrax):** ticking crystals grow one after another, always the same way round
- [ ] **Do not feed him (Wild King, Gloomlurker):** pools or fog that heal the boss while you, or his helpers, stand in them
- [ ] **Four totems (Elder Tangleclaw):** each does one thing, so which one falls first is your choice; all four return near the end
- [ ] **Two with one life (Ravus and Darlissa):** a pair sharing one health bar, each with half of the moves
- [ ] **Leave it by the wall (Ancient of Decay, Grobbulus):** a marked hero drops a lasting patch, so put it somewhere harmless
- [ ] **Hands off (Bandalar):** thorns for a few seconds, when hitting hurts you
- [ ] **Survive the dream (Nythus, Kelris):** a hard half minute, after which the boss lies stunned and takes double
- [ ] **Two colours (Thaddius):** you and the floor are charged; stand on your own colour when it goes off
- [ ] **Under the lava (Ragnaros):** he sinks away and sends helpers; beat them in time and he comes back weaker
- [ ] **The right order (Atal'alarion):** statues lit in a shown order open a secret boss

### C. Fishing as a profession
- [ ] Throw a line anywhere at the water's edge, not just at marked spots
- [ ] The float bobs and splashes: click the float itself to catch the fish, like in World of Warcraft. E still works
- [ ] Fishing skill from 1 to 300, with ranks, and no-catch "got away" below the water's level
- [ ] Shoals that move around the map, richer and worth a detour
- [ ] Better rods and bait, and a fishing hat
- [ ] More fish: a full set for every act, at night, at high and low tide, and one legendary fish per act
- [ ] Junk, treasure and the odd surprise on the hook
- [ ] Fish dishes for Act 3, and an aquarium at home that shows what you caught

### D. Boards
- [ ] Bounty board: harder jobs to choose from, for each act, with Act 3 jobs
- [ ] Hunt Board: Act 3 elites, and a wanted streak that pays more
- [ ] A reputation with the camp that grows with each job done and opens rewards

### E. Talents and spells
- [ ] Check all 60 talents: every one works, says what it does in plain numbers, and none is a must or a waste
- [ ] A fifth row of talents for Lv 20 to 30, so levels in Act 3 give something to look forward to
- [ ] Check every spell and form, with a look that grows at Rank V
- [ ] Free practice: try a talent or form on the dummy before you keep it
- [ ] Combat readout at the dummy: damage by spell

### F. Codex
- [ ] One collection page with a percentage for each part: foes, bosses, epics, sets, fish, dishes, furniture, letters
- [ ] Fish book with places, best size and hints for the ones still missing
- [ ] Boss pages that list every move and how to dodge it, and your best time
- [ ] Act 3 pages complete

### G. Screens and controls
- [ ] Go through every window at small and large screen sizes and fix what overlaps or is hard to read
- [ ] Text size and less-motion settings, colour-safe warnings
- [ ] Gear compare that says what you gain and lose in one line
- [ ] Sort and mark several pieces in the backpack at once
- [ ] The map: bigger view, pins, and what is left to find in each zone

### H. Garden and housing
Already there: real-time growth, watering, golden and giant crops, visitors with wishes.
- [ ] Crops for every act, and night or tide plants with seeds found out in the world
- [ ] Crossing two neighbours for a new plant, with a page in the codex to fill
- [ ] Crops used in more places: dishes, bait, potions, harbor repairs and orders from camp
- [ ] Orders board: camp folk ask for a few crops or dishes and pay in things Dust cannot buy
- [ ] A sprinkler and a scarecrow, so a grown garden is less work, not more
- [ ] See every growth stage on the bed itself
- [ ] An aquarium, trophies for the Act 3 bosses, and a coastal furniture set with a title

### I. Loot
- [ ] Go through every epic, set and rune: each must change what you press or where you stand
- [ ] Bad-luck help: every boss win without its epic fills a visible bar toward it
- [ ] Say which boss drops what, before the fight
- [ ] **Power book (Diablo 4):** salvaging a named epic keeps its power for good. One kept power can be worn at a time
- [ ] **Boss tokens:** every win pays one, and a few buy the piece you are after
- [ ] **Rune recipes (Diablo 2):** a handful of rune orders that wake something special
- [ ] **A shown reforge budget (Last Epoch):** a reforge never ruins a piece, and you see how many are left
- [ ] New rare effects that work with a class's own spells
- [ ] Fewer pieces nobody wants: smarter junk handling and one-press salvage

### J. Quests
- [ ] Check all twelve quests of Acts 1 and 2: no "beat ten of these" without a twist
- [ ] Act 3's six quests follow one story, each with a different kind of job
- [ ] Small wandering quests that differ on every run
- [ ] Quests that change the world you walk through afterwards

### K. Difficulty
- [ ] Cozy: relaxed but never asleep. Adventurer: mistakes hurt, and a fight can be turned around. Heroic: bosses gain moves, not just health
- [ ] Measure it: fight length, damage taken and falls for each hero on each tier, with a target for each
- [ ] Test tools: a bot that fights every boss (made for Act 3), one that plays a whole act as a new hero, a loot simulator that rolls
  thousands of drops, and one table of fight times and falls for every hero on every tier
- [ ] More for the same tool: load old saves and check nothing is lost, pictures of every window at small and large sizes, the speed of busy
  fights on a slow computer, and a fast-forward for garden and trip timers
- [ ] Starting points for play by hand (`?preset=act2-entry-heroic`, dev only): an act's start or a boss door, with the gear and talents a hero
  usually has there, in a save of its own
- [ ] Targets: a relaxed player gets through Cozy, an average one manages Adventurer with some falls, and Heroic pushes an expert
- [ ] Measured on Heroic: plain boss bites cost far more health than the big moves. Turn them around: give each bite a short wind-up that can
  be stepped out of, so health is lost to mistakes and not to standing next to a boss
- [ ] Cozy: small foes and the first five levels stay gentle, but the big boss warnings bite a little more (`groundAttackMult` 0.8 → 1.0, still
  never one-shot). Try it with the relaxed test player first
- [ ] After Act 1 on Cozy, a friendly nudge: “Ready for a real fight?” with what Adventurer gives (+25% XP, +40% Magic Find). Once, never again
- [ ] After a fall, say what hit you and how to dodge it

### L. A careful walk through each act
- [ ] Act 1: play it start to end as a new hero and fix what is slow, unclear or plain
- [ ] Act 2: the same
- [ ] Act 3: the same
- [ ] Second floors on Adventurer and Heroic with all three heroes (a known gap)
- [ ] The Knight can no longer scrape past bosses standing still (a known gap)
- [ ] Last balance pass over everything new, and the speed of the game on a slow computer

### M. Ready for Steam one day (long-term)
The game is web technology, so it can be wrapped as a desktop program later without a rewrite. Until then it has to stay
quick to load and smooth in a browser.
- [ ] Keep every save exportable, so a browser hero can move to a desktop version
- [ ] Controller support (moved here from above), full screen and remappable keys
- [ ] Deeds named and described so that they can become Steam achievements
