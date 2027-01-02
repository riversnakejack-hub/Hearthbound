import { SPELL_MORPHS_BY_CLASS } from '../data/morphs';
import { GEAR_SETS, NAMED_RARES, RUNE_PAIRS, RUNE_SONGS } from '../data/relics';
import { TALENTS } from '../data/talents';
import { createFreshCharacterState } from '../sim/saveSlots';
import { allocateTalentPoint } from '../sim/talents';
import { makeFirstRunGear } from '../sim/testGear';
import type { ActId, AreaId, ClassId, GearSlot, MobKind, PersistentRpgState, WorldTier } from '../sim/types';

/** Ready-made heroes for tests, by hand and by bot. Only ever loaded in development. */

export interface StartingPoint {
  act: ActId;
  /** The level a hero has there on a first time through (`node tools/playtest/journey.mjs`). Foes are often higher. */
  level: number;
  /** What those foes drop is of their level, not the hero's. */
  gearLevel?: number;
  /** Where the hero is put. Without it, the campfire of the act. */
  area?: AreaId;
  boss?: MobKind;
  /** How many giants lie down already, which decides the one that is out. */
  giantsBeaten?: number;
}

type FightStart = StartingPoint & Required<Pick<StartingPoint, 'gearLevel' | 'area' | 'boss'>>;

export const BOSS_STARTS: Record<string, FightStart> = {
  bear: { area: 'mossy_burrow', boss: 'grumble_bear', act: 1, level: 5, gearLevel: 5 },
  slime: { area: 'mossy_burrow', boss: 'elder_bramble_slime', act: 1, level: 5, gearLevel: 5 },
  matriarch: { area: 'thornback_hollow', boss: 'thornback_matriarch', act: 1, level: 7, gearLevel: 6 },
  baron: { area: 'mill_cellar', boss: 'mouse_baron', act: 1, level: 7, gearLevel: 6 },
  marcus: { area: 'marcus_sanctum', boss: 'marcus_rattlesnake', act: 1, level: 7, gearLevel: 7 },
  mosskeeper: { area: 'clockwork_cistern', boss: 'clockwork_mosskeeper', act: 2, level: 9, gearLevel: 13 },
  frog: { area: 'mire_grotto', boss: 'mire_lantern_frog', act: 2, level: 11, gearLevel: 15 },
  veyra: { area: 'drowned_scriptorium', boss: 'archivist_veyra', act: 2, level: 12, gearLevel: 17 },
  crab: { area: 'barnacle_vault', boss: 'gilded_dredge_crab', act: 2, level: 12, gearLevel: 18 },
  bellkeeper: { area: 'sunken_belfry', boss: 'bellkeeper_sentinel', act: 2, level: 13, gearLevel: 19 },
  clackclaw: { area: 'seaglass_grotto', boss: 'captain_clackclaw', act: 3, level: 16, gearLevel: 22 },
  wisp: { area: 'signal_tower', boss: 'lighthouse_wisp', act: 3, level: 17, gearLevel: 24 },
  kraken: { area: 'barnacle_drydock', boss: 'tideglass_kraken', act: 3, level: 20, gearLevel: 26 },
  king: { area: 'great_lighthouse', boss: 'old_barnacle_king', act: 3, level: 22, gearLevel: 28 },
};

/** Whoever runs a second floor, with the helpers that stand around them. */
export const FLOOR_STARTS: Record<string, FightStart> = {
  morel: { area: 'rootway_deep', boss: 'spore_puffcap', act: 1, level: 6, gearLevel: 6 },
  ticktock: { area: 'engine_deeps', boss: 'tide_clock_automaton', act: 2, level: 10, gearLevel: 15 },
  overdue: { area: 'sunken_stacks', boss: 'diving_knight', act: 2, level: 12, gearLevel: 18 },
};

/** The big ones that walk the open map. */
export const GIANT_STARTS: Record<string, FightStart> = {
  bramble: { area: 'overworld', boss: 'bramble_boar', act: 1, level: 7, gearLevel: 6, giantsBeaten: 0 },
  hill: { area: 'overworld', boss: 'moss_slime', act: 1, level: 7, gearLevel: 6, giantsBeaten: 1 },
  milestone: { area: 'act2_overworld', boss: 'moss_golem', act: 2, level: 12, gearLevel: 16, giantsBeaten: 1 },
  clocktower: { area: 'act2_overworld', boss: 'tide_clock_automaton', act: 2, level: 12, gearLevel: 16, giantsBeaten: 3 },
  reef: { area: 'act3_overworld', boss: 'coral_hermit_crab', act: 3, level: 17, gearLevel: 24, giantsBeaten: 2 },
  tangle: { area: 'act3_overworld', boss: 'kelp_automaton', act: 3, level: 17, gearLevel: 24, giantsBeaten: 5 },
};

export const STARTS: Record<string, StartingPoint> = {
  'act1-entry': { act: 1, level: 1 },
  'act1-boss': BOSS_STARTS.marcus,
  'act2-entry': { act: 2, level: 9, gearLevel: 10 },
  'act2-boss': BOSS_STARTS.bellkeeper,
  'act3-entry': { act: 3, level: 14, gearLevel: 20 },
  'act3-boss': BOSS_STARTS.king,
  ...BOSS_STARTS,
  ...FLOOR_STARTS,
  ...GIANT_STARTS,
};

export const HEROES: Record<string, ClassId> = { warden: 'hearth_warden', pyro: 'ember_pyromancer', knight: 'ironbark_knight' };
export const TIERS: readonly WorldTier[] = ['cozy', 'adventurer', 'heroic'];

/** A hero as they are at that point on a first time through: what they found on the way, every talent point spent, every spell form chosen. */
export function makeStartingSave(classId: ClassId, worldTier: WorldTier, start: Pick<StartingPoint, 'act' | 'level' | 'gearLevel' | 'giantsBeaten'>, wearsGear = true): PersistentRpgState {
  const { act, level } = start;
  const save: PersistentRpgState = {
    ...createFreshCharacterState(classId, worldTier),
    level,
    activeAct: act,
    // A little over the 15 that make the title screen offer Continue
    hearthDust: level > 1 ? 300 : 16,
    act1Completed: act > 1,
    act1FinaleSeen: act > 1,
    act2Completed: act > 2,
    act2FinaleSeen: act > 2,
  };
  // A brand-new hero is a brand-new hero
  if (level === 1) return save;
  if (start.giantsBeaten) save.giants = { beaten: start.giantsBeaten, day: 0 };
  save.hints = { on: false, seen: [] };
  if (wearsGear) save.equipped = makeFirstRunGear(classId, start.gearLevel ?? level, act);
  const tree = TALENTS.filter((t) => t.classId === classId);
  const order = [...new Set(tree.map((t) => t.branch))].flatMap((b) => tree.filter((t) => t.branch === b).sort((x, y) => x.tier - y.tier));
  for (let spent = true; spent; ) {
    spent = false;
    for (const t of order) {
      const next = allocateTalentPoint(t.id, save, save.talents);
      if (next === save.talents) continue;
      save.talents = next;
      spent = true;
      break;
    }
  }
  save.talentsByClass = { ...save.talentsByClass, [classId]: save.talents };
  for (const group of SPELL_MORPHS_BY_CLASS[classId]) if (level >= group.unlockLevel) save.spellMorphs = { ...save.spellMorphs, [group.slot]: 'a' };
  return save;
}

/** Changes what a ready-made hero wears: `song:long_night`, `pair:kindling`, `set:<id>` or `rare:<id>`. False when there is no such thing for this class. */
export function dressUp(save: PersistentRpgState, wear: string): boolean {
  const [what, id] = wear.split(':');
  const worn = save.equipped;
  const put = (slot: GearSlot, change: object) => {
    const item = worn[slot];
    if (item) worn[slot] = { ...item, ...change };
  };
  if (what === 'song' || what === 'pair') {
    const runes = (what === 'song' ? RUNE_SONGS : RUNE_PAIRS).find((s) => s.id === id)?.runes;
    (['weapon', 'chest', 'trinket'] as const).forEach((slot, i) => runes?.[i] && put(slot, { runeId: runes[i] }));
    return runes !== undefined;
  }
  if (what === 'set') {
    const set = GEAR_SETS.find((s) => s.id === id);
    for (const slot of Object.keys(set?.pieces ?? {}) as GearSlot[]) put(slot, { setId: set!.id, spellPower: undefined });
    return set !== undefined;
  }
  const rare = what === 'rare' ? NAMED_RARES.find((r) => r.id === id && r.classId === save.classId) : undefined;
  if (rare) put(rare.slot, { spellPower: rare.id, setId: undefined });
  return rare !== undefined;
}

export interface PresetRequest {
  name: string;
  start: StartingPoint;
  tier: WorldTier;
  classId: ClassId;
  speed: number;
}

/** Reads `?preset=act1-boss-adventurer&hero=knight&speed=2`. Null when no such starting point exists. */
export function readPreset(search: string): PresetRequest | null {
  const params = new URLSearchParams(search);
  const asked = params.get('preset')?.toLowerCase() ?? '';
  const tier = TIERS.find((t) => asked.endsWith(`-${t}`)) ?? 'cozy';
  const name = asked.replace(new RegExp(`-${tier}$`), '');
  const start = Object.hasOwn(STARTS, name) ? STARTS[name] : undefined;
  if (!start) return null;
  const hero = params.get('hero') ?? 'warden';
  const speed = Number(params.get('speed') ?? 1);
  return { name: `${name}-${tier}`, start, tier, classId: Object.hasOwn(HEROES, hero) ? HEROES[hero] : HEROES.warden, speed: speed >= 0.25 && speed <= 4 ? speed : 1 };
}
