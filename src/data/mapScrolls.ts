import type { ActId, GearSlot, MobKind } from '../sim/types';

/** Dungeons whose boss ends no act, so that playing one again changes nothing else. */
export type ScrollDungeonId =
  | 'mossy_burrow'
  | 'thornback_hollow'
  | 'mill_cellar'
  | 'clockwork_cistern'
  | 'mire_grotto'
  | 'drowned_scriptorium'
  | 'barnacle_vault'
  | 'seaglass_grotto'
  | 'signal_tower'
  | 'barnacle_drydock';

export interface ScrollDungeon {
  id: ScrollDungeonId;
  act: ActId;
  name: string;
  /** Who has to fall. Beaten once in the real dungeon, they make it one the hero knows. */
  bossId: string;
  bossKind: MobKind;
  bossName: string;
}

/** Ids never change, because saves hold them. */
export const SCROLL_DUNGEONS: readonly ScrollDungeon[] = [
  { id: 'mossy_burrow', act: 1, name: 'The Mossy Burrow', bossId: 'elder-moss-slime', bossKind: 'elder_bramble_slime', bossName: 'Elder Bramble Slime' },
  { id: 'thornback_hollow', act: 1, name: 'Thornback Hollow', bossId: 'thornback-matriarch', bossKind: 'thornback_matriarch', bossName: 'Thornback Matriarch' },
  { id: 'mill_cellar', act: 1, name: 'The Miller’s Cellar', bossId: 'baron-von-crumb', bossKind: 'mouse_baron', bossName: 'Baron von Crumb' },
  { id: 'clockwork_cistern', act: 2, name: 'The Clockwork Cistern', bossId: 'clockwork-mosskeeper', bossKind: 'clockwork_mosskeeper', bossName: 'Clockwork Mosskeeper' },
  { id: 'mire_grotto', act: 2, name: 'The Mire Grotto', bossId: 'mire-lantern-frog', bossKind: 'mire_lantern_frog', bossName: 'Mire-Lantern Frog' },
  { id: 'drowned_scriptorium', act: 2, name: 'The Drowned Scriptorium', bossId: 'archivist-veyra', bossKind: 'archivist_veyra', bossName: 'Archivist Wraith Veyra' },
  { id: 'barnacle_vault', act: 2, name: 'The Barnacle Vault', bossId: 'gilded-dredge-crab', bossKind: 'gilded_dredge_crab', bossName: 'Gilded Dredge-Crab' },
  { id: 'seaglass_grotto', act: 3, name: 'The Sea-Glass Grotto', bossId: 'captain-clackclaw', bossKind: 'captain_clackclaw', bossName: 'Captain Clackclaw' },
  { id: 'signal_tower', act: 3, name: 'The Old Signal Tower', bossId: 'lighthouse-wisp', bossKind: 'lighthouse_wisp', bossName: 'The Lighthouse Wisp' },
  { id: 'barnacle_drydock', act: 3, name: 'The Barnacle Drydock', bossId: 'tideglass-kraken', bossKind: 'tideglass_kraken', bossName: 'Tide-Glass Kraken' },
];
export const SCROLL_DUNGEON_MAP = Object.fromEntries(SCROLL_DUNGEONS.map((d) => [d.id, d])) as Record<ScrollDungeonId, ScrollDungeon>;

export type ScrollRuleId = 'full_house' | 'thin_glass' | 'double_time' | 'big_folk' | 'somebody' | 'lights_out';

export interface ScrollRule {
  id: ScrollRuleId;
  icon: string;
  name: string;
  /** Everything it does, in the numbers below. */
  text: string;
  /** Who it changes. Two rules on one scroll never share this. */
  about: 'crowd' | 'hero' | 'sight';
}

/** What the rules do. The texts below say the same numbers. */
export const SCROLL_NUMBERS = {
  crowdHealth: 0.65,
  glassPower: 1.5,
  glassTaken: 1.35,
  hurryHaste: 0.25,
  hurrySpeed: 0.15,
  bigHealth: 2.2,
  bigScale: 1.35,
  darkHealth: 0.8,
  darkSight: 250,
} as const;

export const SCROLL_RULES: readonly ScrollRule[] = [
  { id: 'full_house', icon: '🐾', name: 'Full House', text: 'Every small foe brought a twin. All of them have 35% less health.', about: 'crowd' },
  { id: 'big_folk', icon: '🏔️', name: 'Big Folk', text: 'Half as many small foes, each with more than twice the health.', about: 'crowd' },
  { id: 'somebody', icon: '⭐', name: 'Everybody Is Somebody', text: 'Every small foe has a champion’s trick of its own.', about: 'crowd' },
  { id: 'thin_glass', icon: '🫙', name: 'Thin Glass', text: 'You have 50% more Power, and everything hits you 35% harder.', about: 'hero' },
  { id: 'double_time', icon: '⏩', name: 'Double Time', text: 'You get 25% Haste and 15% speed. Small foes are swift, too.', about: 'hero' },
  { id: 'lights_out', icon: '🌑', name: 'Lights Out', text: 'You only see well close by. Everybody has 20% less health.', about: 'sight' },
];
export const SCROLL_RULE_MAP = Object.fromEntries(SCROLL_RULES.map((r) => [r.id, r])) as Record<ScrollRuleId, ScrollRule>;

export type ScrollReward = { kind: 'gear'; slot: GearSlot } | { kind: 'rune' } | { kind: 'keepsakes' } | { kind: 'garden' } | { kind: 'harbor' };

/** What a scroll with one rule pays besides what falls on the way. Two rules pay double. */
export const SCROLL_PAY = { dust: 30, brass: 6, keepsakes: 2, seeds: 3, bait: 8, timber: 5, amber: 4, rareChance: 0.88 } as const;
export const MAX_SCROLLS = 6;
/** After this many, some scrolls come with two rules. */
export const TWO_RULES_FROM = 3;
export const TWO_RULES_CHANCE = 0.35;
export const SCROLL_DROP = { actboss: 0.5, miniboss: 0.16, named: 0.05 } as const;
