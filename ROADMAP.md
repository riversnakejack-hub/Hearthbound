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
- [x] **1D. Steeped Pasture Speed Medals & 2nd-Floor Balance Verification:**
  - [x] Bronze / Silver / Gold **Teacup Speed-Clear Medals** (`getJokeLevelMedal`) on the Strange Portal & Steeped Pasture HUD.
  - [x] (36 of 36 won by the play-test tool, 2027-01-02) Verify all 3 classes across 2nd-floor dungeons (`Rootway Below`, `Engine Deeps`, `Sunken Stacks`) on Adventurer & Heroic.

### Phase 2 — Pre-Act 3 Architecture Refactor *(Zero Behavior Change)*
- [x] (done 2027-01-02) Extracted 4 cohesive controllers out of `src/render/HearthboundCanvas.tsx` (`interactController.ts`, `heroInputController.ts`, `hudSnapshotBuilder.ts`, `bossAiController.ts` — ~1,210 net lines removed), verified by `typecheck` (0 errors), Vitest (487/487), `build`, and Playwright E2E (5/5).

### Phase 3 — `v2.0` Act 3: Amber Tidecoast *(Lv 21–30 Expansion)*
Built one playable piece at a time. The player tries each before the next starts. How it works: `HANDOFF.md` §5.
- [x] (built 2027-01-01) **Harbor and coast:** Lanternkeep Harbor, four zones, five new foes with a move each, the tide with its sandbar and coves, wind lanes for Mossback, letters in bottles, the foghorn shrine, three coast runes.
- [x] Everything else of Act 3 is done: see section 6, A.

### Phase 4 — `v2.1` Forever Endgame & Release Prep
- [ ] **Deep Kettle Mythic Keystones** (F15–F30 scaling + cosmetic lantern auras & titles) & **Grand 3-Act Boss Rush**.
- [ ] **Controller / Gamepad Support** (`Gamepad API` + live button glyphs) and optional desktop packaging prep.

## 6. The Big Upgrade (asked for 2027-01-01: "upgrade every single thing before we add any more acts")

No Act 4 until this is done. Worked from top to bottom. Every line is tested before it is ticked, and old saves keep working.

### What brings players back (this shapes every section below)

A browser game competes with bigger games by being open in seconds and always having something nearly finished.
No lost streaks and no "play today or miss it": nobody should return out of worry.

- [x] **Playing within seconds:** Continue puts you right where you were, with one clear thing to do next
- [x] **While you were away:** a short card on return says what grew, who visited and what sold
- [x] **Always nearly there:** the three closest goals on one list (a level, a deed, a recipe, a set piece, a harvest) It stands at the top of the quest log
- [x] **A good ten minutes:** every short visit can finish something, and a long evening has a bigger goal
- [x] **One small surprise a day** (a parcel by the fire): it waits for you, and a missed day costs nothing
- [x] **A home that answers:** what you do out there shows up at camp and at home
- [x] **Loot worth stopping for:** pieces that change how you play, and a way to work toward the one you want (section I)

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
- [x] Repair the harbor: bring materials, and the bakery, pier, boathouse, bell and lamp come back to life, each with a visible change and a lasting perk (Stardew Valley)
- [x] Lantern vows: choose your own extra rules for better rewards, with a best score to beat (Hades): eight vows, 17 lanterns, a shrine in every camp once that act is finished
- [x] Market stall: put spare gear out for sale at your price, and see who buys it while you adventure (Moonlighter): never for epics, sets or named rares
- [x] Rested bonus: time by the fire or at home stores bonus XP for the road (World of Warcraft)
- [x] The day's challenge: one seeded run rule a day, with a small reward (Spelunky, Slay the Spire): became the challenge shelf at the vow shrine, which never runs out

### P. Polish first (asked for 2027-01-02: "what we have isn't fully ready")
New content waits until the player asks for it again. What is there gets better first.
- [x] Every one of the 69 talents cast live with and without it: all do what they say. Two texts put right
- [x] A fall names the boss move that cost the most and its answer, and the Codex marks it until the boss is beaten
- [x] Spell tooltips show what the spell does for this hero, which talents change it, and what the next rank brings
- [x] Take back one talent point (right click), not only the whole tree
- [x] The stats explain themselves and say when one is as high as it goes
- [x] The World Map ticks off beaten bosses and found epics. Fewer short forms (MF, AoE, iLvl)
- [x] Supernova Cataclysm falls on the nearest foe, not on one across the map. The Matriarch's rush hits less hard
- [x] A picture for each of the 67 epics, set pieces and named rares, drawn by Antigravity (`public/assets/icons/gear/`, listed in `src/data/gearPictures.ts`)
- [x] A picture for every talent, all 69, drawn by Antigravity (`public/assets/icons/talents/`, listed in `src/data/talentIcons.ts`)
- [x] Before a point is spent: "Cinder Dart 162-192, then 170-201"
- [x] Three starter builds per class to follow or ignore, for players who do not want to read 23 talents
- [x] Spell forms show their damage and width side by side (swapping is free, so the dummy does the rest)
- [x] Codex page of a boss: its epics and the bar toward them
- [x] Codex page of a boss: a button that shows its lair on the map, or pins it for later when it is in another act
- [x] World Map: stories, postcards, fish and full pages counted for each act
- [x] Boss fights: quest cards, kettle and tier strip make room, the map shrinks on a laptop, and boss texts are plain words
- [x] News of a fall cannot be covered by other news, and held keys no longer waste an ultimate on the dummy
- [x] Giants keep 780 steps away from every camp
- [x] Antigravity's second play test (`assets-raw/reports/playtest-2.md`): venom and class buffs end with a fall, the training dummy is let go sooner, the Hollow Lantern Stalker leaves heroes below level 4 alone, the boss bar moves over for a drawer, Space no longer presses a clicked button, Home is called Cottage
- [x] From the same report: on a small screen the camera steps back a little (`getFieldZoom`), and the kettle and tier rows are slimmer, so the frames cover less of the camp
- [ ] Idea from the report, to weigh: a flask sip back when a Heroic boss changes phase
- [x] The Matriarch rests 5.4 s between rushes: an average Warden on Heroic went from 0 of 7 to 2 of 4, good players won 12 of 12
- [x] Gear cards: say in words what is gained and lost, not only a score
- [x] One look at every window with a new hero. The kettle and tier rows wait for level 3, Nightfall for level 5, and Rowan no longer says "welcome back" to a stranger

### Q. The next stretch (asked for 2027-01-02: "what would a world class game dev do next?")
No new talents, no new garden or house content for now. What is there has to feel finished first.

The prompt to work from:

> You are the lead designer of Hearthbound in the last weeks before release. The game has enough in it. Your job is to make every
> minute of it clear, lively and worth coming back for. Add no new systems, currencies, bosses or talents.
>
> Work through the passes below in order. In each pass:
> 1. **Play first.** Play it as the player it is meant for, with the play-test tool or by hand. Write down each moment that confuses,
>    drags, or passes without a reaction, and the minute it happens.
> 2. **Pick the three worst.** Fix those at the root. Take something away before you add something.
> 3. **Play it again** the same way, and compare. Keep a change only when the second run is better.
> 4. **Ask four questions of everything you touch:** Does the player know what to do next? Does the game answer what they just did?
>    Is there a choice with two good answers? Is something nearly finished when they stop?
>
> Rules: plain words, few of them. Show a thing when it starts to matter. Nothing is lost or punished by the clock. Old saves keep
> working. Every foe stays beatable by dodging, for all three heroes on all three tiers. All tests pass before a pass is ticked.

- [ ] **Q1. The first hour.** A new hero of each class, level 1 to the first dungeon boss. Goal: a fight within one minute, a better
  piece of gear within five, a real choice within ten, and never more than one new idea at a time
  - [x] Played by Antigravity with all three heroes (`playtest-3.md`): first fight at 0:40, first better piece at 0:52 to 3:21, first choice at 3:36 to 4:31, no stretch over two minutes without something happening
  - [x] “Salvage Junk” took upgrades with it. Now junk is only what is worse than the piece worn (`isJunk`)
  - [x] The news of a fall went by unread when somebody ran straight on. It stays 7.5 seconds now, and hints wait for it
  - [x] `E` by the road: it lights way-posts and catches the falling star, the waystone keeps its window shut while foes are near, and Mossback asks before he eats Dust
  - [x] Nobody new attacks while the hero stands still and reads a window
  - [x] The secret boss by the first road joined in when a stray spark hit it. Below level 4 it now has to be picked on purpose
  - [x] The backpack is in view on a laptop, tea and tier buttons say what they do, quest boxes no longer cover the doors at home
  - [ ] Play the first hour once more and compare (Antigravity's job 6, `assets-raw/reports/BRIEF-4-replay.md`)
- [ ] **Q2. Fight feel.** Every spell and every foe's hit: picture, sound and timing together. Goal: with the numbers switched off you can still tell a big hit from a small one
  - [x] Every hit felt the same unless it was a critical: now four weights, by picture, sound, push and number
  - [x] Losing 3% or half of your health looked and sounded the same: now a nibble is a nibble, and a real blow turns the edges red
  - [x] The screen shook at every critical, so at high critical chance it never stood still: now only heavy hits shake it
  - [x] Every boss once per hero on Adventurer with an average player: 47 of 48 won (the King twice more), Acts 2 and 3 about as long as they should be
  - [ ] Act 1 bosses end too soon there: 17 to 32 s where 35 to 80 is the aim, Marcus 41 to 60 s. Play three or more each before touching their health
  - [ ] Listen to it: only the code and the pictures were checked, so a pair of ears has to judge the sounds
- [ ] **Q3. Loot.** An hour of drops per act through the loot simulator, then by hand. Goal: most visits to the bag end in a decision,
  few in tidying up
  - [x] Measured (`loot.mjs` prints it): about 19 finds a run. Act 1: 11 to wear at once, 1 to think about, 6 for Dust. Act 3: 4, 3 and 12. Healthy, so the drops stay as they are
  - [x] Auto-Dust does the tidying but was off and nobody spoke of it. A hint now tells of it once eight worse finds sit in the bag
  - [x] Dust measured: a trip through an act brings about 460, 760 and 900, a whole first trip some 2,800. Buying everything once costs about 4,000, and forging five pieces 1,250. Not too much early on
  - [x] Found on the way: at level 30 a relic for boots or helm paid for itself when salvaged, so epics were free for whoever kept clicking. Its price now grows with the hero (`getRelicCost`)
  - [x] New heroes wear a plain Novice chest and boots next to their weapon, named for their class. Helm and trinket stay empty for the first finds. Measured: 11 to 12 finds worth wearing in Act 1, as before
  - [x] Drops on the ground: whoever stood close picked an epic up after half a second and never saw it. Now the better the piece, the longer it lies (`src/sim/dropNotice.ts`), its light fades into the sky, and a green arrow marks what beats the gear worn
  - [x] The card of an epic is no longer wiped away by the boot picked up after it
- [x] **Q4. Quests and boards.** Every story quest, job and favor in a row. Goal: each has one thing in it you would tell a friend
  - [x] Stories and favors hold up. Only lighting posts was four poles and a count: now each light has a few words to read, and they hint at what is coming
  - [x] Jobs on the board were “Defeat 3 Foes” from nobody: now each is a note somebody pinned up, with a thank-you (`src/data/jobNotes.ts`)
  - [x] A finished job said nothing at all. Now it does, whatever finished it
  - [x] Jobs come before your standing, finished ones first, and they are called jobs everywhere, no longer sometimes bounties
- [x] **Q5. Garden, house and fishing.** Only with what is already built. Goal: each of them always has one clear next step, and what
  you grow, cook or catch helps on your next run
  - [x] The cottage window has eight pages and never said what to do: one line at the top now names the next useful thing and a button goes there (`src/sim/homeSteps.ts`). Packing a dish for the next run is one of its steps
  - [x] The same line at Barnaby's: a rod you can use, a fish still missing here, or the big one
  - [x] The number on the Cottage button counted ripe beds only: now also orders you can fill and friends who are back
- [x] **Q6. Calmer windows.** Every window on a laptop screen. Goal: the most important thing is the biggest, nothing needs reading twice, and no window shows more than it must
  - [x] All 35 or so pages photographed at 1366×768. Most hold up; four hid what you came for, and now show it at once:
  - [x] Forge: a speech, a “come back later” card and two help lines pushed the Forge button off the screen
  - [x] Rowan: relics first, world tiers below (they also have their buttons on the left)
  - [x] World map: the act you are in comes first and in full, the others in one line of numbers
  - [x] Quest log: the story at hand first, then what can be started, then what is nearly there. Of the locked ones only the next
  - [x] The Vault button no longer counts what you own: a number on a button now always means something is waiting
- [x] **Q7. The last stretch.** What a hero at level 30 does on an evening: Heroic, vows, Deep Kettle, scrolls, collections. Goal: three good reasons to
  play on, and the game names them
  - [x] The reasons were there, but after the last story the game only said “Every story told”. Now the quest log names three things good for an evening, and the tracker the first of them: today's giant, the next medal, a scroll in the pocket, a vow from the shelf, the next start of the Deep Kettle (`src/sim/evening.ts`)
  - [x] The mix changes from day to day, and whatever is left comes round again. Nothing runs out

### R. The pond behind the garden (the player's idea, 2027-01-02; not before part Q is done)
Home keeps unfolding as you walk, like a house in Pokemon: the cottage fills the screen, the garden lies behind its door, and a gate at
the far end of the garden opens onto a big pond with a dock.
- [ ] The gate stands in the garden wall, in line with the cottage door, so you find it by walking on. At first it is stuck or locked, and opening it is a small moment of its own
- [ ] The pond fills the whole screen, like the cottage and the garden do. Dock, reeds, frogs, and the time of day on the water
- [ ] Fish on the dock with what is there already: the bobber, the skill from 1 to 300, rods and bait
- [ ] Fish that live only here: some by time of day, some by skill. They join the fish book and the wall plaques
- [ ] Now and then another fisherman sits down beside you. They trade lures (more skill for a while) and, rarely, a piece of fishing gear you keep (more skill for good). Each has a name, a story and a favorite fish
- [ ] They come for having fished, not by the clock, and stay until you have spoken with them. Nobody is ever missed
- [ ] Fishing gear gets its own small place beside the rod, so it never competes with fighting gear or fills the bag
- [ ] Pictures by Antigravity (the player's wish): plenty of fish, the pond, the dock, the gate, the visiting fishermen, lures and gear, and a few matching pieces for the house in the same batch (a fishing net, a rod rack, a little boat). Settle the fish list first, then write the prompt with names, sizes and the style
- [ ] Old saves: the pond is a place of its own. Cottage and garden keep their size, and every piece of furniture stays where it is

### B2. The story board: send rescued friends on trips (done 2027-01-02)
Like the mission tables in World of Warcraft, but small and cozy.
- [x] A board in the cottage. Send Barnaby, Hattie, Pemberton and others you have rescued.
- [x] Their own loot table: seeds, bait, fish, harbor materials, dyes, furniture, now and then a rare piece, and keepsakes found nowhere else. Boss epics only ever drop from bosses, so trips add to playing and never replace it
- [x] Lengths of about 20 minutes, 2 hours and 8 hours. Longer trips pay less per hour but bring nicer things, and one hour of playing always beats a day of trips
- [x] The result is settled when they set out, so reloading cannot change it, and the likely rewards are shown first
- [x] Two trips at once at first, more as the camp grows. They wait for you to collect, and nothing is ever lost
- [x] Twists: everybody is good at something, and everybody comes home with a short story. A trip that goes wrong brings back something funny
- [ ] Rarely, a trip finds a secret spot and marks it on your map
- [x] What you do out there decides which trips appear: beat a boss, and its lair can be picked over

### B3. Borrowed from games people love
- [x] **Pets (Pokemon):** eight small foes get curious, and three treats make a friend. One follows you and digs things up, the others live in the garden
- [x] **Map scrolls (Path of Exile 2):** a scroll opens a dungeon you know, remixed, with its own rule and its own reward (ten dungeons, six rules, opened at the Deep Kettle)
- [x] **Secret recipes (Diablo 2):** the Old Pot at home (Cook). Ten recipes of three things each, a riddle for every one, and a wrong try costs nothing (`src/data/potRecipes.ts`)
- [x] **A roaming giant (World of Warcraft):** one big foe somewhere in the acts each day. It waits until you find it (six giants, two per act)
- [x] **A book of looks (World of Warcraft):** the wardrobe at Orin's does this already: every epic ever found, and looks earned on the way
- [x] **Gathering (New World):** six piles of timber and Sun-Amber per act and run, for the harbor (no skill of its own, on purpose)

### B4. From the research
- [x] **Second Journey (Kingdom of Loathing):** replay an act under a chosen vow for a lasting keepsake. Always optional, never wipes the hero (this is what the lantern vows do)
- [x] **Boons in the Deep Kettle (Hades, Vampire Survivors):** pick one of three every few floors, for that run only (kettle sips, among them one for each class)
- [ ] **Trophy hall (Animal Crossing's museum):** fish, relics and bosses fill one room at home. On hold for the polish round; eight more trophies are drawn and checked in `assets-raw/trophies/`
- [x] **Supper before the road (Dave the Diver):** already there as dishes and the lunchbox
- [x] **Challenge shelf instead of a daily:** seeded challenges that stay playable, so there is no missed day (six at the vow shrine)
- [x] **Keep saves safe:** ask the browser to keep them, and now and then remind the player to export one

### B5. Raid mechanics that work for one hero
Named by the player: Barrow Deeps, Hyjal Summit, Onyxia, Molten Core, and the Season of Discovery Blackfathom, Sunken Temple and
Naxxramas. Anything that needs a tank swap, a healer or a second player is left out. For Act 1 and 2 bosses, Heroic and map scrolls.
- [ ] **Breath across the room (Onyxia):** takes off, then sweeps one marked lane; small foes hatch meanwhile. Later the floor cracks open
- [ ] **Walk into the wind (Tracker Stillwind):** a gale pushes toward a bad edge, with traps that arm after three seconds
- [ ] **Turn with the crystals (Amethrax):** ticking crystals grow one after another, always the same way round
- [x] **Do not feed him (Wild King, Gloomlurker; the Mire-Lantern Frog's fireflies, Heroic):** pools or fog that heal the boss while you, or his helpers, stand in them
- [ ] **Four totems (Elder Tangleclaw):** each does one thing, so which one falls first is your choice; all four return near the end
- [ ] **Two with one life (Ravus and Darlissa):** a pair sharing one health bar, each with half of the moves
- [x] **Leave it by the wall (Ancient of Decay, Grobbulus; Marcus, Heroic):** a marked hero drops a lasting patch, so put it somewhere harmless
- [x] **Hands off (Bandalar; the Mosskeeper's wound spring, Heroic):** thorns for a few seconds, when hitting hurts you
- [ ] **Survive the dream (Nythus, Kelris):** a hard half minute, after which the boss lies stunned and takes double
- [x] **Two colours (Thaddius; the Bellkeeper's sun and moon, Heroic):** you and the floor are charged; stand on your own colour when it goes off
- [ ] **Under the lava (Ragnaros):** he sinks away and sends helpers; beat them in time and he comes back weaker
- [ ] **The right order (Atal'alarion):** statues lit in a shown order open a secret boss

### C. Fishing as a profession (done 2027-01-02)
- [x] `X` throws a line anywhere at the water's edge, not just at marked spots
- [x] The float bobs and splashes: click the float itself to catch the fish, like in World of Warcraft. `E` and `X` still work
- [x] Fishing skill from 1 to 300 with six ranks. Below the water's level a fish may get away, and still teaches something
- [x] A shoal that wanders from place to place in every act, with more rare fish, keys and tiny chests
- [x] Two better rods, bait, and Barnaby's second-best hat at skill 100
- [x] 16 fish: five or six for each act, some only at night, at low or at high tide, and one with a name of its own per act (three pulls)
- [x] Old boots, wet purses, notes in bottles, rusty keys and tiny chests on the hook
- [x] Three dishes from Act 3 fish, and an aquarium (skill 75) where one of every kind you caught swims about
- [x] A plaque for the wall for each fish with a name
- [ ] Ideas left: a fishing contest with Barnaby, a boat

### D. Boards
- [x] Bounty board: harder jobs to choose from, for each act, with Act 3 jobs (see E2)
- [x] Hunt Board: Act 3 elites, and a wanted streak that pays more (see E2)
- [x] A reputation with the camp that grows with each job done and opens rewards (see E2)

### E. Talents and spells
- [x] Check all 60 talents: every one works, says what it does in plain numbers, and none is a must or a waste. Now 69: each class got three masteries
- [x] A fifth row of talents for Lv 20 to 30, so levels in Act 3 give something to look forward to: one mastery at the end of each branch, from Lv 21. Two of three fit, so there is a choice
- [x] Check every spell and form, with a look that grows at Rank V. Found: the three mending forms gave a flat 7 health, worth nothing at Lv 20. Now 1.5% of full health per foe. Rank V leaves splinters of sun-amber
- [x] Free practice: try a talent or form on the dummy before you keep it. Already possible: every change is free, at any time, and the dummy stands in camp
- [x] Combat readout at the dummy: damage by spell: a click on the 🎯 DPS number opens it

### E2. The boards (done 2027-01-02)
- [x] **Jobs:** swap any unfinished job for free; ★ hard jobs (10 Perfect Hops, 3 named elites, a boss without a sip) for somebody the camp knows; travelers, piles and fish count as jobs; the XP grows with the hero
- [x] **Standing with the camp:** jobs, hunts, garden orders, favors, trips and gifts add up. Eight steps: hard jobs, a fourth job, better pay, keys, a Camp Banner, a title. It never goes down
- [x] **Hunter rank:** every third Wanted elite pays 15% more Dust from then on, and from rank 3 a run has two posters
- [x] **Level curve:** levels 21 to 30 asked for up to fifty clears of Act 3. Now a first trip ends at about 20 to 22, and a few more reach 30

### F. Codex
- [x] One collection page with a percentage for each part: foes, bosses, epics, sets, fish, dishes, furniture, letters
- [x] Fish book with places, best size and hints for the ones still missing
- [x] Boss pages that list every move and how to dodge it, and your best time (`src/data/bossMoves.ts`), and three medals
- [x] Act 3 pages complete

### G. Screens and controls
- [x] From the newcomer run: Gear and Forge show their buttons, the sound window leaves the map free, the last quest in the log is whole. Left: camp names can still hide under the top-left panels
- [x] Go through every window at small and large screen sizes and fix what overlaps or is hard to read (`tools/playtest/windows.mjs` finds them)
- [x] Text size and less-motion settings, colour-safe warnings
- [x] Gear compare that says what you gain and lose in one line
- [x] Sort and mark several pieces in the backpack at once
- [x] The map: bigger view, pins, and what is left to find in each zone (`L`)

### H. Garden and housing
Already there: real-time growth, watering, golden and giant crops, visitors with wishes.
- [x] Crops for every act, and night or tide plants with seeds found out in the world
- [x] Crossing two neighbours for a new plant, with a page in the codex to fill
- [x] Crops used in more places: dishes, orders, treats for pets and gifts for camp folk
- [x] Orders board: camp folk ask for a few crops or dishes and pay in things Dust cannot buy
- [x] A sprinkler and a scarecrow, so a grown garden is less work, not more
- [x] See every growth stage on the bed itself
- [x] Favorite crops: camp folk each love one crop. Gift it to them, and they remember (Stardew Valley). No dying crops, no energy limit
- [x] Trophies for the Act 3 bosses, and a coastal furniture set with a title
- [x] The garden is a place of its own behind the cottage door, and every room fills the screen between the panels
- [x] An aquarium (skill 75)

### I. Loot (done 2027-01-01, except what is still open below)
- [x] **The Flask Well:** in every camp. Three Good Sips, One Big Gulp, or Liquid Amber (a shield that works before the hit)
- [x] **Power book:** salvaging a named epic keeps its power for good, and one kept power is worn on top of the gear
- [x] **Boss bars (bad-luck help and boss tokens in one):** 8, 6 or 4 wins without a boss's own epic (Cozy, Adventurer, Heroic), then you choose one
- [x] Which boss drops what stands in Gear (C), under Epics, before the fight
- [x] **Rune songs:** four orders of three runes, with riddles at Orin's bench until they were heard once
- [x] Six named rares for Act 3, two per class, each changing one of the class's own spells
- [x] Three epics that only changed numbers now change what you press: Boarhide, Sunken Stoneguard, Lantern-Heart (which never worked for the Knight)
- [x] Auto-Dust can take plain rares that are worse; sets, named rares and epics are never touched
- [x] **Reforge budget:** not needed, because a reforge can always be turned down with Keep Old
- [x] Went through the sets and runes: all sets did something already. Lucky Chime, Solar Prism and Trade Winds now do, too
- [x] Let the bots fight with each song and new rare, to see that none is far ahead (goes with the difficulty step): sets and songs all within reach of each other. Of pairs and rares a sample: Kindling was ahead and got trimmed; the pyro's and knight's named rares are still to do

### J. Quests
- [x] Checked all eighteen story quests: seven kinds of job, none of them "beat ten of these". Left alone
- [x] Small wandering quests that differ on every run: **small favors** (`src/data/favors.ts`, `src/sim/favors.ts`, `src/render/favorRuntime.ts`).
  Three travelers per act and run, out of seven with a little game each: a kite, an egg, a riddle, fireflies, a robin, pinecones, a quarrel
- [x] The gate no longer asks for foes alone: each favor counts as five of them
- [x] A world that remembers: lights from finished stories stay lit for good, and travelers helped three times visit the camp with a present
- [ ] Later: more quarrels and riddles of other kinds, and a favor that needs two visits

### K. Difficulty
- [x] Cozy: relaxed but never asleep. Adventurer: mistakes hurt, and a fight can be turned around. Heroic: bosses gain moves, not just health
- [x] Measure it: fight length, damage taken and falls for each hero on each tier, with a target for each (section 1 and the testing skill)
- [x] Test tools: a bot that fights every boss, a loot simulator, one table for every hero on every tier, and `journey.mjs`, which plays the
  whole story on paper to find out what level and gear a hero really has at each boss
- [x] Old saves (from three older versions) load with nothing lost. `speed.mjs` measures busy fights on a slow computer: with a processor four times
  slower than this one, 40 to 62 frames per second in a fight. The coast drew its whole shoreline anew every frame; now only what is on screen
- [x] Starting points for play by hand (`?preset=act2-entry-heroic`, dev only): an act's start or a boss door, with the gear and talents a hero
  usually has there, in a save of its own
- [ ] Targets: a relaxed player gets through Cozy, an average one manages Adventurer with some falls, and Heroic pushes an expert
- [x] Measured on Heroic: plain boss bites cost far more health than the big moves. Now bosses and elites draw back before they bite
  (`bite.ts`). Step aside and they miss, and stand open for 1.8 s, when they take 25% more
- [x] A whole volley counts as one mistake: after a hit of 22% or more, whatever lands in the next half second only grazes
- [x] Marcus’ middle spit followed the hero on the harder tiers, and up close he bit without warning. Both can be dodged now
- [x] No single hit takes more than 40, 50 or 62% of full health (Cozy, Adventurer, Heroic), so one mistake never ends a fight
- [x] Cozy: small foes and the first five levels stay gentle, but the big boss warnings bite a little more (`groundAttackMult` 0.8 → 1.0),
  and Act 1 bosses have up to three times the health (`BOSS_STAMINA`), so they are fights and not a formality
- [x] After Act 1 on Cozy, a friendly nudge: “Ready for a real fight?” with what Adventurer gives (+25% XP, +40% Magic Find). Once, never again
- [x] After a fall, say what hit you and how to dodge it. It stays up until the hero walks off
- [x] From Antigravity's run: late Act 1 mini-bosses melt after an early epic. Measured: they melted without one, too. Solved by `BOSS_STAMINA`

### L. A careful walk through each act
- [x] Act 1: play it start to end as a new hero and fix what is slow, unclear or plain
- [x] Act 2: the same
- [x] Act 3: the same
- [x] **Sights and postcards:** 21 odd places far from the roads (`src/data/sights.ts`). The first visit to each gives a postcard. The coast got nine regions with ground of their own
- [x] Second floors on Adventurer and Heroic with all three heroes (a known gap): their elites fell in seconds, so they got more stamina
- [x] The Knight can no longer scrape past bosses standing still (a known gap): standing still on Heroic he wins 2 of 8
- [x] Last balance pass: the four new Heroic moves against the same fights without them. Found on the way: waiting rings could not be seen, and the
  frog pulled a hero right into one. A hop away from a ring did not count, and chained rushes hit twice in a row. The pyro had 290 health where
  the others have 500. All fixed: every boss against every hero on Heroic, a good player won 75 of 84 fights (pyro 25 of 28)

### L2. Tools and sounds from outside (looked up 2027-01-01, nothing downloaded yet)
- **Sound packs:** the Sonniss game audio bundles may be used in a game that is sold, without credit; the raw files must not be passed on, so they must not go into a public repository, and they may not train an AI (license v2.0 read at the source). Kenney is said to be CC0, not confirmed at the source (the site turns automated readers away)
- **Made by ourselves:** ZzFX (MIT, tiny) fits our habit of making every sound in code
- **Animation:** OpenBone (MIT, with a PixiJS 8 player) is two months old. Try it on one boss before trusting it with more. Our own rigs in code stay the standard
- **Art:** keep making our own. Mixed packs would break the storybook look
- [x] A sound pass: list every sound that is weak or missing, and improve those in code first: places have birds, frogs, drips and gulls, steps differ by ground, hits have weight. Only loudness was measured, so a pair of ears has to judge

### M. Ready for Steam one day (long-term)
The game is web technology, so it can be wrapped as a desktop program later without a rewrite. Until then it has to stay
quick to load and smooth in a browser.
- [x] Keep every save exportable, so a browser hero can move to a desktop version
- [ ] Controller support (moved here from above), full screen and remappable keys
- [ ] Deeds named and described so that they can become Steam achievements
