import type { ActId, AreaId, EliteTrait, GearSlot, MobKind, StoryQuestId, Vec2, WorldTier } from '../sim/types';

/** Who turns up, in order round the spot. */
export type QuestCast = ReadonlyArray<readonly [MobKind, string]>;

export type QuestProp = 'post' | 'flame' | 'tool' | 'page' | 'hatch' | 'lamp' | 'clock' | 'chest' | 'basket' | 'bell';

export type CompanionId = 'pip' | 'wren' | 'maren';

interface StepBase {
  area: AreaId;
  /** What the log and the tracker say while this step is on. */
  objective: string;
  /** Said once the step is done. */
  done: string;
}

export type QuestStep =
  /** Walk up to each spot to light it. */
  /** `words` are read one by one as the lights go on, in whatever order the hero comes by. */
  | (StepBase & { kind: 'light'; prop: QuestProp; spots: readonly Vec2[]; words: readonly string[] })
  /** Each spot is guarded: beat what springs out to get what lies there. */
  | (StepBase & { kind: 'recover'; prop: QuestProp; item: string; spots: readonly Vec2[]; guards: readonly QuestCast[] })
  /** Nothing marks the exact spot, only the area to look in. */
  | (StepBase & { kind: 'search'; prop: QuestProp; item: string; radius: number; areas: readonly Vec2[]; spots: readonly Vec2[]; lowTide?: boolean })
  /** Touch each spot in order before the time is up. The first one starts the clock. */
  | (StepBase & { kind: 'race'; prop: QuestProp; item: string; sec: Record<WorldTier, number>; spots: readonly Vec2[] })
  | (StepBase & { kind: 'hunt'; at: Vec2; foe: { kind: MobKind; name: string; trait: EliteTrait; helper: string; quip: string } })
  | (StepBase & { kind: 'escort'; who: CompanionId; hello: string; path: readonly Vec2[]; ambushes: ReadonlyArray<{ at: number; cast: QuestCast }> })
  /** Foes come in waves; the snuffers among them go for the light. */
  | (StepBase & { kind: 'defend'; at: Vec2; from: readonly Vec2[]; waves: readonly QuestCast[] });

/** Somebody who could be given the lantern, and what comes of it for good. */
export interface QuestGift {
  id: string;
  label: string;
  effect: string;
  reply: string;
  /** Where the lantern hangs afterwards, if it is somewhere a hero passes. */
  lantern?: Vec2 & { area: AreaId };
}

export interface StoryQuest {
  id: StoryQuestId;
  act: ActId;
  title: string;
  level: number;
  /** Spoken by the giver. */
  offer: string;
  thanks: string;
  steps: readonly QuestStep[];
  /** Gear on offer at the end, besides the pouch. */
  rewardSlots: readonly [GearSlot, GearSlot];
  gifts?: readonly QuestGift[];
}

export const QUEST_GIVERS: Record<ActId, { id: 'rowan' | 'orin'; name: string; home: string }> = {
  1: { id: 'rowan', name: 'Kettle-Keeper Rowan', home: 'Campfire Sanctuary' },
  2: { id: 'orin', name: 'Tinker-Smith Orin', home: 'The Dry Pier' },
  3: { id: 'orin', name: 'Tinker-Smith Orin', home: 'Lanternkeep Harbor' },
};

export const COMPANIONS: Record<CompanionId, { name: string; home: Vec2 & { area: AreaId }; idle: string; from: StoryQuestId }> = {
  pip: { name: 'Pip', home: { area: 'overworld', x: 310, y: 1180 }, idle: 'Pip', from: 'a1_pip' },
  wren: { name: 'Wren', home: { area: 'act2_overworld', x: 355, y: 1625 }, idle: 'Wren', from: 'a2_wren' },
  maren: { name: 'Keeper Maren', home: { area: 'act3_overworld', x: 565, y: 1770 }, idle: 'Maren', from: 'a3_maren' },
};

/** In the order they are told: each one opens when the one before it is finished. */
export const STORY_QUESTS: readonly StoryQuest[] = [
  // ===== Act 1: Rowan's lost lanterns =====
  {
    id: 'a1_round',
    act: 1,
    title: 'The Keeper’s Round',
    level: 1,
    offer:
      '“See the old posts along the road? I lit them every night for thirty years. Then one morning my lanterns were gone, all seven of them. Start me off again, would you? Put a flame to four of the posts, so whoever took my lanterns knows we’re not asleep.”',
    thanks:
      '“Look at that. A lit road. I’d nearly forgotten the shape of it. Those were the last flames I had, mind, and something out there is already sniffing at them.”',
    steps: [
      {
        kind: 'light',
        area: 'overworld',
        prop: 'post',
        objective: 'Light the old way-posts',
        done: 'The road is lit, all the way to the Outskirts.',
        words: [
          '‘First post. Mind the dog.’ There has been no dog here for twenty years.',
          '‘Second post. Halfway to soup.’',
          '‘Third post. Sing here, it echoes.’',
          '‘Last post. Somebody is always glad you came.’',
        ],
        spots: [
          { x: 700, y: 985 },
          { x: 840, y: 870 },
          { x: 1070, y: 780 },
          { x: 1305, y: 715 },
        ],
      },
    ],
    rewardSlots: ['boots', 'trinket'],
  },
  {
    id: 'a1_flames',
    act: 1,
    title: 'Runaway Flames',
    level: 2,
    offer:
      '“When the lanterns were taken, the flames inside slipped out. A flame with no lantern gets lonely, and lonely things keep poor company. Three of mine are still out there. Be kind to the flames. Be firm with the company.”',
    thanks:
      '“Three good flames, and not a scorch on them. Did you hear them humming on the way back? They know the road home better than we do.”',
    steps: [
      {
        kind: 'recover',
        area: 'overworld',
        prop: 'flame',
        item: 'Runaway Flame',
        objective: 'Win back the runaway flames',
        done: 'All three flames are safe in your lantern.',
        spots: [
          { x: 730, y: 630 },
          { x: 1460, y: 700 },
          { x: 1340, y: 1500 },
        ],
        guards: [
          [
            ['lantern_wisp', 'Flame-Napper'],
            ['moss_slime', 'Warm Slime'],
            ['lantern_wisp', 'Flame-Napper'],
          ],
          [
            ['moss_slime', 'Warm Slime'],
            ['lantern_wisp', 'Flame-Napper'],
            ['moss_slime', 'Warm Slime'],
          ],
          [
            ['bramble_boar', 'Toasty Boar'],
            ['lantern_wisp', 'Flame-Napper'],
            ['bramble_boar', 'Toasty Boar'],
          ],
        ],
      },
    ],
    rewardSlots: ['weapon', 'chest'],
  },
  {
    id: 'a1_pip',
    act: 1,
    title: 'Somebody Small',
    level: 3,
    offer:
      '“There’s a light in Bramblewood that isn’t one of mine. It wobbles. I think somebody small is carrying something much too big for them. Would you walk them home? Slowly, now. Small legs.”',
    thanks:
      '“One lantern, and one fox cub asleep in my second-best blanket. Pip says an owl dropped it. A big owl, with a sack.”',
    steps: [
      {
        kind: 'escort',
        area: 'overworld',
        who: 'pip',
        objective: 'Walk Pip home to the campfire',
        hello: '“I’m not lost! I’m just not anywhere I know. I’m Pip. Is that way home?”',
        done: 'Pip is home, and already asking about supper.',
        path: [
          { x: 1290, y: 1720 },
          { x: 1130, y: 1610 },
          { x: 880, y: 1450 },
          { x: 740, y: 1270 },
          { x: 570, y: 1110 },
        ],
        ambushes: [
          {
            at: 1,
            cast: [
              ['bramble_boar', 'Lantern-Chasing Boar'],
              ['pine_viper', 'Lantern-Chasing Viper'],
              ['bramble_boar', 'Lantern-Chasing Boar'],
            ],
          },
          {
            at: 2,
            cast: [
              ['pine_viper', 'Lantern-Chasing Viper'],
              ['lantern_wisp', 'Jealous Wisp'],
              ['lantern_wisp', 'Jealous Wisp'],
              ['pine_viper', 'Lantern-Chasing Viper'],
            ],
          },
        ],
      },
    ],
    rewardSlots: ['helm', 'boots'],
  },
  {
    id: 'a1_owl',
    act: 1,
    title: 'The Owl with the Sack',
    level: 5,
    offer:
      '“I know that owl. Old Snuffwing. He roosts in Moonmoss Hollow, where it’s properly dark. He can’t bear a light he can’t carry off. Go and get my lanterns out of that sack, and mind the swoop.”',
    thanks:
      '“Four in the sack! That makes five. An owl doesn’t want lanterns for himself, though. Somebody was paying him in mice. Somebody with a rattle, I’d wager.”',
    steps: [
      {
        kind: 'hunt',
        area: 'overworld',
        objective: 'Find Old Snuffwing in Moonmoss Hollow',
        done: 'Four of Rowan’s lanterns tumble out of the sack.',
        at: { x: 850, y: 2680 },
        foe: {
          kind: 'dusk_owl',
          name: 'Old Snuffwing',
          trait: 'moonstep',
          helper: 'Sack-Carrier',
          quip: 'What lantern? This is a sack of soup.',
        },
      },
    ],
    rewardSlots: ['trinket', 'weapon'],
  },
  {
    id: 'a1_cellar',
    act: 1,
    title: 'The Keeper’s Cellar',
    level: 6,
    offer:
      '“There was a keeper at the Old Mill before my time. They dug a cellar behind the wheat, for spares, and I never could find the hatch. Pip swears the ground hums there. Would you go and have a listen?”',
    thanks:
      '“Six. And a letter with it: ‘To whoever keeps the road after me. One lantern is always for somebody else.’ …Well. That’ll be the seventh, then.”',
    steps: [
      {
        kind: 'search',
        area: 'overworld',
        prop: 'hatch',
        item: 'Hidden Hatch',
        objective: 'Listen for the hidden hatch behind the Old Mill',
        done: 'A hatch, under a hundred years of straw! Press E to climb down.',
        radius: 270,
        areas: [{ x: 2650, y: 2880 }],
        spots: [{ x: 2770, y: 2960 }],
      },
      {
        kind: 'light',
        area: 'keepers_cellar',
        prop: 'lamp',
        objective: 'Light the lamps in the Keeper’s Cellar',
        done: 'The lamps catch. Something on the shelves does not like it.',
        words: [
          'A row of boots on the shelf, each pair smaller than the last.',
          'A tea cup, still on its saucer, set out for a guest.',
          'The third lamp finds a lot of small eyes.',
        ],
        spots: [
          { x: 420, y: 230 },
          { x: 420, y: 560 },
          { x: 760, y: 390 },
        ],
      },
      {
        kind: 'recover',
        area: 'keepers_cellar',
        prop: 'chest',
        item: 'The Sixth Lantern',
        objective: 'Take the old keeper’s lantern',
        done: 'The sixth lantern, still warm, with a letter tied to the handle.',
        spots: [{ x: 940, y: 390 }],
        guards: [
          [
            ['spore_puffcap', 'Cellar Puffcap'],
            ['mill_mouse', 'Shelf Mouse'],
            ['thistle_hedgehog', 'Boot-Drawer Hedgehog'],
            ['mill_mouse', 'Shelf Mouse'],
            ['spore_puffcap', 'Cellar Puffcap'],
          ],
        ],
      },
    ],
    rewardSlots: ['chest', 'helm'],
  },
  {
    id: 'a1_last',
    act: 1,
    title: 'One for Somebody Else',
    level: 6,
    offer:
      '“The seventh has to be lit out past the camp, where the dark can see it. And the dark won’t like it. Stand by it until it catches. Watch for snuffers: they’ll walk right past you to get at the flame. Then we’ll settle whose lantern it is.”',
    thanks: '“Seven lanterns. …Would you look at that. Sit down, traveler. The kettle’s on. It’s always on for you.”',
    steps: [
      {
        kind: 'defend',
        area: 'overworld',
        objective: 'Guard the seventh lantern until it catches',
        done: 'The flame stands up straight, and the dark goes looking for somewhere else to be.',
        at: { x: 770, y: 1000 },
        from: [
          { x: 1110, y: 880 },
          { x: 820, y: 1340 },
          { x: 790, y: 700 },
        ],
        waves: [
          [
            ['lantern_wisp', 'Snuffer'],
            ['bramble_boar', 'Night Boar'],
            ['bramble_boar', 'Night Boar'],
          ],
          [
            ['dusk_owl', 'Snuffer'],
            ['pine_viper', 'Night Viper'],
            ['lantern_wisp', 'Snuffer'],
            ['pine_viper', 'Night Viper'],
          ],
          [
            ['lantern_wisp', 'Snuffer'],
            ['thistle_hedgehog', 'Night Hedgehog'],
            ['dusk_owl', 'Snuffer'],
            ['bramble_boar', 'Night Boar'],
            ['lantern_wisp', 'Snuffer'],
          ],
        ],
      },
    ],
    rewardSlots: ['weapon', 'trinket'],
    gifts: [
      {
        id: 'rowan',
        label: 'Rowan, for the campfire',
        effect: '+3% XP, for good',
        reply: 'Rowan hangs it over the kettle and pretends to have something in one eye.',
        lantern: { area: 'overworld', x: 500, y: 1150 },
      },
      {
        id: 'pemberton',
        label: 'Pemberton, for the cart',
        effect: 'The Peddler’s relics cost 20 Dust instead of 30',
        reply: 'The next time you meet Pemberton, the cart will have a light on it.',
      },
      {
        id: 'hollow',
        label: 'Whoever is lost in the Hollow next',
        effect: 'Wayside Shrine blessings last half as long again',
        reply: 'It hangs in Moonmoss Hollow now, low enough for somebody small to reach.',
        lantern: { area: 'overworld', x: 830, y: 2800 },
      },
    ],
  },

  // ===== Act 2: why Orin stayed =====
  {
    id: 'a2_beacons',
    act: 2,
    title: 'Why Anyone Stays',
    level: 12,
    offer:
      '“Everyone asks why I stayed. The water came up, the crew went home, and I said I’d be right along. That was eleven years ago. Do me a kindness? Light the four beacons on the Causeway road. I do it every night, but my knees would rather I didn’t.”',
    thanks: '“There. She’ll see those from anywhere. …Did I say ‘she’? Never mind me. Pass that spanner.”',
    steps: [
      {
        kind: 'light',
        area: 'act2_overworld',
        prop: 'post',
        objective: 'Light the Causeway beacons',
        done: 'Four beacons, burning blue over the water.',
        words: [
          'Scratched into the brass: ‘W. was here’.',
          'Scratched into the brass: ‘W. was here AGAIN’.',
          'Scratched into the brass: ‘O. says to stop it’.',
          'Scratched into the brass, very neatly: ‘I miss it. O.’',
        ],
        spots: [
          { x: 800, y: 1330 },
          { x: 960, y: 1080 },
          { x: 1280, y: 1020 },
          { x: 1440, y: 910 },
        ],
      },
    ],
    rewardSlots: ['boots', 'helm'],
  },
  {
    id: 'a2_tools',
    act: 2,
    title: 'The Left-Behind Toolbox',
    level: 13,
    offer:
      '“My apprentice, Wren, never put a tool away in her life. I was forever tripping over them. Then one day I wasn’t. Three of them are still lying out there, and things have grown around them. Would you?”',
    thanks:
      '“That’s her spanner. That’s her awful little hammer. She scratched her name on everything, see? W, R, E… and then she got bored.”',
    steps: [
      {
        kind: 'recover',
        area: 'act2_overworld',
        prop: 'tool',
        item: 'One of Wren’s Tools',
        objective: 'Bring back Wren’s tools',
        done: 'A spanner, a hammer, and a tin of very old biscuits.',
        spots: [
          { x: 1700, y: 760 },
          { x: 2110, y: 480 },
          { x: 2440, y: 790 },
        ],
        guards: [
          [
            ['lantern_leech', 'Tool-Tangled Leech'],
            ['moss_golem', 'Cobbled Keeper'],
            ['lantern_leech', 'Tool-Tangled Leech'],
          ],
          [
            ['ruin_sprite', 'Magpie Sprite'],
            ['moss_golem', 'Cobbled Keeper'],
            ['ruin_sprite', 'Magpie Sprite'],
          ],
          [
            ['tide_clock_automaton', 'Lost-Property Clock'],
            ['ruin_sprite', 'Magpie Sprite'],
            ['tide_clock_automaton', 'Lost-Property Clock'],
          ],
        ],
      },
    ],
    rewardSlots: ['weapon', 'chest'],
  },
  {
    id: 'a2_pages',
    act: 2,
    title: 'Pages in the Mud',
    level: 15,
    offer:
      '“She kept a notebook. Drew every gear in the Belfry. If any pages are left, they’ll be in the Amber Mire, where the water was going. I never went to look. I’d have had to read them.”',
    thanks:
      '“‘The bell doesn’t ring the hours, Orin. It keeps them. Stand close when it tolls, and your minute just… stays.’ She worked it out. She worked it out, and then she went back in to stop it.”',
    steps: [
      {
        kind: 'search',
        area: 'act2_overworld',
        prop: 'page',
        item: 'Muddy Page',
        objective: 'Search the Amber Mire for Wren’s pages',
        done: 'Three pages. The handwriting gets faster towards the end.',
        radius: 190,
        areas: [
          { x: 1620, y: 2330 },
          { x: 2100, y: 2480 },
          { x: 2420, y: 2060 },
        ],
        spots: [
          { x: 1560, y: 2420 },
          { x: 2190, y: 2520 },
          { x: 2500, y: 2010 },
        ],
      },
    ],
    rewardSlots: ['trinket', 'helm'],
  },
  {
    id: 'a2_toll',
    act: 2,
    title: 'The Self-Appointed Toll Knight',
    level: 16,
    offer:
      '“The last page is a map to the Glass Gardens, with a key drawn beside it. I’ve seen that key. It’s on the belt of a diver who charges a toll at the Lily Market. Nobody hired him. He just started.”',
    thanks: '“Brass. Clock-cut. One tooth missing. She made this. Careful with it. Careful, careful, careful.”',
    steps: [
      {
        kind: 'hunt',
        area: 'act2_overworld',
        objective: 'Take the key from the Toll Knight at the Lily Market',
        done: 'A brass key, with a W scratched on the handle.',
        at: { x: 1060, y: 3480 },
        foe: {
          kind: 'diving_knight',
          name: 'Sir Clankbury of the Toll',
          trait: 'stormkissed',
          helper: 'Toll Assistant',
          quip: 'That will be one shiny thing, please',
        },
      },
    ],
    rewardSlots: ['chest', 'boots'],
  },
  {
    id: 'a2_wren',
    act: 2,
    title: 'The Stopped Clock',
    level: 18,
    offer:
      '“There’s a clock in the Glass Gardens that hasn’t moved since that night. I always thought it was broken. Take the key. I’d come with you, but if I’m wrong, I’d rather be wrong from here.”',
    thanks: '“Eleven years, and she asks me if supper’s gone cold. …It had. I made it again. I make it every night.”',
    steps: [
      {
        kind: 'recover',
        area: 'act2_overworld',
        prop: 'clock',
        item: 'The Clock Strikes One',
        objective: 'Wind the stopped clock in the Glass Gardens',
        done: 'The key turns. The clock ticks, once, and somebody inside sneezes.',
        spots: [{ x: 2900, y: 3660 }],
        guards: [
          [
            ['tide_clock_automaton', 'Minute-Keeper'],
            ['mirror_moth', 'Borrowed Reflection'],
            ['snapping_teapot', 'Four O’Clock Teapot'],
            ['mirror_moth', 'Borrowed Reflection'],
          ],
        ],
      },
      {
        kind: 'escort',
        area: 'act2_overworld',
        who: 'wren',
        objective: 'Walk Wren to the Glass Gardens Waystone',
        hello: '“Is Orin cross? I’ve only been gone an hour. Why is everything so green?”',
        done: 'Wren touches the waystone, says “ooh”, and is home.',
        path: [
          { x: 2840, y: 3540 },
          { x: 3060, y: 3480 },
          { x: 2960, y: 3300 },
          { x: 2760, y: 3270 },
        ],
        ambushes: [
          {
            at: 1,
            cast: [
              ['mirror_moth', 'Borrowed Reflection'],
              ['diving_knight', 'Late Patrol'],
              ['mirror_moth', 'Borrowed Reflection'],
            ],
          },
          {
            at: 2,
            cast: [
              ['tide_clock_automaton', 'Minute-Keeper'],
              ['snapping_teapot', 'Four O’Clock Teapot'],
              ['tide_clock_automaton', 'Minute-Keeper'],
            ],
          },
        ],
      },
    ],
    rewardSlots: ['weapon', 'trinket'],
  },
  {
    id: 'a2_watch',
    act: 2,
    title: 'The Long Watch',
    level: 19,
    offer:
      '“The Belfry knows it’s missing a minute, and it’ll send for her. So we light the Long Lamp, out past the pier, and we don’t let it go out. Watch for the snuffers. Afterwards, Wren says you should choose where the lamp goes.”',
    thanks: '“People ask me why I stayed. I think from now on I’ll tell them I like the view.”',
    steps: [
      {
        kind: 'defend',
        area: 'act2_overworld',
        objective: 'Keep the Long Lamp burning',
        done: 'Far off, the bell misses a beat. The lamp does not.',
        at: { x: 860, y: 1440 },
        from: [
          { x: 1160, y: 1230 },
          { x: 1130, y: 1620 },
          { x: 960, y: 1040 },
        ],
        waves: [
          [
            ['lantern_leech', 'Snuffer'],
            ['tide_clock_automaton', 'Minute-Keeper'],
            ['moss_golem', 'Belfry Cobble'],
          ],
          [
            ['ruin_sprite', 'Snuffer'],
            ['tide_clock_automaton', 'Minute-Keeper'],
            ['lantern_leech', 'Snuffer'],
            ['amber_bog_toad', 'Belfry Toad'],
          ],
          [
            ['lantern_leech', 'Snuffer'],
            ['diving_knight', 'Belfry Diver'],
            ['ruin_sprite', 'Snuffer'],
            ['tide_clock_automaton', 'Minute-Keeper'],
            ['lantern_leech', 'Snuffer'],
          ],
          [
            ['ruin_sprite', 'Snuffer'],
            ['snapping_teapot', 'Belfry Teapot'],
            ['lantern_leech', 'Snuffer'],
            ['diving_knight', 'Belfry Diver'],
            ['ruin_sprite', 'Snuffer'],
            ['mirror_moth', 'Borrowed Reflection'],
          ],
        ],
      },
    ],
    rewardSlots: ['helm', 'weapon'],
    gifts: [
      {
        id: 'orin',
        label: 'Orin, for the forge',
        effect: 'Mini-bosses and bosses in Act 2 drop 3 more Brass',
        reply: 'Orin hangs it where it lights two workbenches instead of one.',
        lantern: { area: 'act2_overworld', x: 300, y: 1445 },
      },
      {
        id: 'wren',
        label: 'Wren, for going exploring',
        effect: 'Chests in Act 2 always hold a rune',
        reply: 'Wren is already gone with it. She says she’ll be back in an hour. Orin laughs, eventually.',
      },
      {
        id: 'road',
        label: 'The road, for anyone coming home',
        effect: '+5% Move Speed, for good',
        reply: 'It hangs where the pier meets the road, and every step past it feels shorter.',
        lantern: { area: 'act2_overworld', x: 860, y: 1440 },
      },
    ],
  },

  // ===== Act 3: the keeper who would not leave =====
  {
    id: 'a3_buns',
    act: 3,
    title: 'While They’re Hot',
    level: 21,
    offer:
      '“First morning here, and the baker’s already in tears. Six baskets of cinnamon sea-buns for the pier folk, and nobody brave enough to carry them past the crabs. They go cold in no time. Take the snail, if he’ll let you. Ride with the wind and don’t stop to fight.”',
    thanks:
      '“Look at you, all sugar. The pier folk say the lighthouse keeper used to do that run. Every morning, till the lamp went dark. Maren, her name was. Nobody’s seen her since. …Eat something, traveler.”',
    steps: [
      {
        kind: 'race',
        area: 'act3_overworld',
        prop: 'basket',
        item: 'Hot sea-buns',
        objective: 'Bring the sea-buns round the piers while they’re hot',
        done: 'Six baskets, still steaming. Somebody on a roof is clapping.',
        sec: { cozy: 46, adventurer: 34, heroic: 27 },
        spots: [
          { x: 880, y: 1400 },
          { x: 1250, y: 1110 },
          { x: 1460, y: 690 },
          { x: 1850, y: 900 },
          { x: 1620, y: 1300 },
          { x: 1060, y: 1390 },
        ],
      },
    ],
    rewardSlots: ['boots', 'trinket'],
  },
  {
    id: 'a3_log',
    act: 3,
    title: 'The Keeper’s Log',
    level: 23,
    offer:
      '“Wren’s been reading again. Says a keeper writes in a log every night, and a log is only paper, and paper floats. So. The tide took it into the coves. When the water’s out you can walk right up to it. When the water’s in, have a biscuit and wait.”',
    thanks:
      '“‘Ninth night. He came up out of the water in a crown and asked me to turn the lamp off. He asked so politely. I said no, and he took the lenses instead.’ …So that’s how it went dark. She never turned it off.”',
    steps: [
      {
        kind: 'search',
        area: 'act3_overworld',
        prop: 'page',
        item: 'Salt-Stiff Page',
        objective: 'Search the coves for the keeper’s log at low tide',
        done: 'Three pages, and a pressed sea-pink.',
        radius: 185,
        lowTide: true,
        areas: [
          { x: 1330, y: 1230 },
          { x: 2150, y: 1100 },
          { x: 2610, y: 1470 },
        ],
        spots: [
          { x: 1400, y: 1275 },
          { x: 2060, y: 1070 },
          { x: 2690, y: 1500 },
        ],
      },
    ],
    rewardSlots: ['helm', 'chest'],
  },
  {
    id: 'a3_hat',
    act: 3,
    title: 'The Baker’s Hat',
    level: 24,
    offer:
      '“There’s a gull on the Tidepools wearing a baker’s hat. It’s the baker’s. He’d like it back, and I’d like to know what’s shining underneath it. Gulls don’t wear hats for the weather.”',
    thanks:
      '“A bell clapper, stuffed up in the lining. ‘Property of the Lighthouse.’ There’s a bell out on the wrecks she used to ring in fog. Three rings for ‘come home’. Somebody’s been picking it apart.”',
    steps: [
      {
        kind: 'hunt',
        area: 'act3_overworld',
        objective: 'Take the baker’s hat back from the gull on the Tidepools',
        done: 'One hat. Slightly pecked. Something rattles inside.',
        at: { x: 2060, y: 1640 },
        foe: { kind: 'saltglass_gull', name: 'Gerald, Who Wears the Hat', trait: 'swift', helper: 'Jealous Gull', quip: 'KRAA! (Finders, keepers.)' },
      },
    ],
    rewardSlots: ['weapon', 'boots'],
  },
  {
    id: 'a3_bells',
    act: 3,
    title: 'Three Rings for Home',
    level: 26,
    offer:
      '“The fog bell’s in three pieces across Shipwreck Reef, and every piece has made friends. Bring them back. If she’s anywhere she can hear it, she’ll know what three rings mean. Everybody on this coast does.”',
    thanks:
      '“There. Listen. One. Two. Three. …Hush a moment. There! Out past the causeway. Three rings back. Traveler, somebody just rang three rings back.”',
    steps: [
      {
        kind: 'recover',
        area: 'act3_overworld',
        prop: 'bell',
        item: 'Piece of the Fog Bell',
        objective: 'Bring back the three pieces of the fog bell',
        done: 'A crown, a lip and a yoke. It hums when you hold them together.',
        spots: [
          { x: 1440, y: 2560 },
          { x: 2060, y: 2940 },
          { x: 2640, y: 2340 },
        ],
        guards: [
          [
            ['coral_hermit_crab', 'Bell-Backed Crab'],
            ['tidepool_jelly', 'Ringing Jelly'],
            ['coral_hermit_crab', 'Bell-Backed Crab'],
          ],
          [
            ['driftwood_shade', 'Fog-Lost Sailor'],
            ['saltglass_gull', 'Magpie Gull'],
            ['driftwood_shade', 'Fog-Lost Sailor'],
          ],
          [
            ['kelp_automaton', 'Salvage Automaton'],
            ['coral_hermit_crab', 'Bell-Backed Crab'],
            ['saltglass_gull', 'Magpie Gull'],
          ],
        ],
      },
    ],
    rewardSlots: ['chest', 'trinket'],
  },
  {
    id: 'a3_maren',
    act: 3,
    title: 'The Keeper',
    level: 28,
    offer:
      '“She’s out on the Causeway, and she won’t come in unless there’s light to come in by. Keepers are like that. Light the three old braziers so she can see the road. Then walk with her. She’s been alone out there a long while. Talk about anything but the sea.”',
    thanks:
      '“She sat down, looked at the kettle, and asked what it does for a living. I like her. She says he was a keeper too, once. The king. He kept the first lamp on this coast, and the sea came for it, and he went in after it. He’s been putting lamps out ever since, so nobody else will have to.”',
    steps: [
      {
        kind: 'light',
        area: 'act3_overworld',
        prop: 'post',
        objective: 'Light the braziers on the Causeway',
        done: 'Three lights in a row. Out by the shoal, someone stands up.',
        words: [
          'Far out on the shoal, something grey lifts its head.',
          'It is a person. She is counting the lights.',
          'She folds her blanket, very carefully.',
        ],
        spots: [
          { x: 2900, y: 1540 },
          { x: 3240, y: 1540 },
          { x: 3480, y: 1880 },
        ],
      },
      {
        kind: 'escort',
        area: 'act3_overworld',
        who: 'maren',
        objective: 'Walk Keeper Maren off the Causeway',
        hello: '“You’re not a fish. Good. I’ve had quite enough of fish.”',
        done: 'Maren stops, turns round, and salutes the dark tower. Then she walks on alone, quite fast.',
        path: [
          { x: 3500, y: 2020 },
          { x: 3380, y: 1780 },
          { x: 3190, y: 1650 },
          { x: 2940, y: 1580 },
          { x: 2700, y: 1470 },
        ],
        ambushes: [
          {
            at: 1,
            cast: [
              ['driftwood_shade', 'Shade in a Crown of Weed'],
              ['tidepool_jelly', 'Lamp-Dimmer Jelly'],
              ['driftwood_shade', 'Shade in a Crown of Weed'],
            ],
          },
          {
            at: 3,
            cast: [
              ['kelp_automaton', 'King’s Ferryman'],
              ['saltglass_gull', 'King’s Herald'],
              ['coral_hermit_crab', 'King’s Footman'],
              ['saltglass_gull', 'King’s Herald'],
            ],
          },
        ],
      },
    ],
    rewardSlots: ['helm', 'weapon'],
  },
  {
    id: 'a3_lamp',
    act: 3,
    title: 'One Small Light',
    level: 29,
    offer:
      '“Maren carried a hand lamp all that time. Never let it out. She wants to hang it above the harbor tonight, and she says he’ll feel it, and he’ll send for it. I told her we’ve done this before, you and I. She said, ‘Then you’ll know to go for the snuffers.’ I like her a lot.”',
    thanks:
      '“It burned all night. You know what I saw, right at the end? Something big, out in the water, with a crown on. Not fighting. Just looking at it. …Go gently with him, traveler. As gently as he’ll let you.”',
    steps: [
      {
        kind: 'defend',
        area: 'act3_overworld',
        objective: 'Keep Maren’s lamp burning above the harbor',
        done: 'The last wave slides back. The little lamp is still there.',
        at: { x: 1080, y: 1680 },
        from: [
          { x: 1400, y: 1860 },
          { x: 1380, y: 1470 },
          { x: 1180, y: 2010 },
        ],
        waves: [
          [
            ['tidepool_jelly', 'Snuffer'],
            ['coral_hermit_crab', 'King’s Footman'],
            ['driftwood_shade', 'Fog-Lost Sailor'],
          ],
          [
            ['saltglass_gull', 'Snuffer'],
            ['coral_hermit_crab', 'King’s Footman'],
            ['tidepool_jelly', 'Snuffer'],
            ['kelp_automaton', 'King’s Ferryman'],
          ],
          [
            ['tidepool_jelly', 'Snuffer'],
            ['driftwood_shade', 'Shade in a Crown of Weed'],
            ['saltglass_gull', 'Snuffer'],
            ['kelp_automaton', 'King’s Ferryman'],
            ['tidepool_jelly', 'Snuffer'],
          ],
          [
            ['saltglass_gull', 'Snuffer'],
            ['kelp_automaton', 'King’s Ferryman'],
            ['tidepool_jelly', 'Snuffer'],
            ['driftwood_shade', 'Shade in a Crown of Weed'],
            ['saltglass_gull', 'Snuffer'],
            ['coral_hermit_crab', 'King’s Footman'],
          ],
        ],
      },
    ],
    rewardSlots: ['trinket', 'weapon'],
    gifts: [
      {
        id: 'maren',
        label: 'Maren, who kept it',
        effect: 'Your Hearth Flask heals 15% more, for good',
        reply: 'She holds it a while. Then she tops up your flask from it, somehow, and won’t explain.',
        lantern: { area: 'act3_overworld', x: 360, y: 1790 },
      },
      {
        id: 'boats',
        label: 'The boats, for the way in',
        effect: '+8% Magic Find, for good',
        reply: 'It goes up on the mast of the smallest boat. By morning the whole fleet is following it.',
        lantern: { area: 'act3_overworld', x: 235, y: 1745 },
      },
      {
        id: 'king',
        label: 'The king, who lost his',
        effect: 'You take 3% less damage, for good',
        reply: 'You set it afloat past the breakwater. It goes a long way out. Then, very carefully, something picks it up.',
      },
    ],
  },
];

export const STORY_QUEST_MAP = Object.fromEntries(STORY_QUESTS.map((q) => [q.id, q])) as Record<StoryQuestId, StoryQuest>;

/** What a quest's named foe says on meeting the hero. */
export function getHuntedQuip(name: string): string | undefined {
  for (const { steps } of STORY_QUESTS) for (const step of steps) if (step.kind === 'hunt' && step.foe.name === name) return step.foe.quip;
  return undefined;
}
