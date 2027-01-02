import { ALL_LOOKS, ALL_LOOK_IDS } from '../data/epicLooks';
import { ALL_CHASE_EPICS } from '../data/items';
import type { EquipmentMap, GearSlot, LookId, PersistentRpgState, TransmogMap } from './types';

export type DisplayedLooks = Partial<Record<GearSlot, LookId>>;

const EPIC_NAME_TO_PASSIVE = new Map<string, LookId>(ALL_CHASE_EPICS.map((e) => [e.name, e.passiveId]));
const VALID_SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

/** Computes every Wardrobe Transmog unlocked by the hero's Codex, items, level, and boss milestones. */
export function getUnlockedTransmogs(
  state: Pick<
    PersistentRpgState,
    'level' | 'act1Completed' | 'act2Completed' | 'codex' | 'equipped' | 'bag' | 'stash' | 'deepKettle' | 'nightfallKills' | 'classQuests' | 'jokeLevel'
  >,
): LookId[] {
  const unlocked = new Set<LookId>();

  // 1. Auto-unlock every Chase Epic ever discovered in Codex or currently owned in Equipped / Bag / Stash
  for (const epicName of state.codex.discoveredEpics) {
    const id = EPIC_NAME_TO_PASSIVE.get(epicName);
    if (id) unlocked.add(id);
  }
  const allGear = [...Object.values(state.equipped), ...state.bag, ...state.stash];
  for (const item of allGear) {
    if (item?.passiveId && item.passiveId in ALL_LOOKS) {
      unlocked.add(item.passiveId);
    }
  }

  // 2. Milestone, Class Armor/Robe, Weapon & Trophy Transmogs
  if (state.level >= 6) {
    unlocked.add('tmog_cinder_robes');
    unlocked.add('tmog_starlight_cloak');
  }
  if (state.level >= 8) {
    unlocked.add('tmog_bulwark_plate');
    unlocked.add('tmog_antler_greathelm');
  }
  if (state.level >= 10 || state.act1Completed) {
    unlocked.add('tmog_solaris_blade');
    unlocked.add('tmog_phoenix_stride');
  }
  if (state.act1Completed || (state.codex.killsByKind.marcus_rattlesnake ?? 0) > 0) {
    unlocked.add('tmog_hearth_crown');
  }
  if (state.level >= 12) {
    unlocked.add('tmog_astral_edge');
  }
  if (state.level >= 14) {
    unlocked.add('tmog_clockmaker_hat');
  }
  if (state.level >= 15) {
    unlocked.add('tmog_astral_walk');
  }
  if (state.level >= 16 || (state.codex.killsByKind.admiral_pelican ?? 0) > 0) {
    unlocked.add('tmog_admiral_anchor');
  }
  if (state.act2Completed || (state.codex.killsByKind.bellkeeper_sentinel ?? 0) > 0) {
    unlocked.add('tmog_choir_halo');
  }
  if ((state.nightfallKills ?? 0) >= 50) {
    unlocked.add('tmog_midnight_mantle');
  }
  if ((state.deepKettle?.bestFloor ?? 0) >= 5) {
    unlocked.add('tmog_soot_crown');
  }
  if ((state.deepKettle?.bestFloor ?? 0) >= 10) {
    unlocked.add('tmog_boilerplate_mantle');
  }
  if (state.classQuests?.hearth_warden?.completed) {
    unlocked.add('tmog_warden_oathblade');
  }
  if (state.classQuests?.ember_pyromancer?.completed) {
    unlocked.add('tmog_pyro_hearthstaff');
  }
  if (state.classQuests?.ironbark_knight?.completed) {
    unlocked.add('tmog_knight_worldhammer');
  }
  if ((state.jokeLevel?.clears ?? 0) > 0) {
    unlocked.add('tmog_teacosy_crown');
  }

  return ALL_LOOK_IDS.filter((id) => unlocked.has(id));
}

/** Resolves the final visual look per slot: Wardrobe override (if unlocked) > equipped Chase Epic look. */
export function resolveDisplayedLooks(
  equipped: EquipmentMap,
  transmog: TransmogMap | undefined,
  unlocked: readonly LookId[],
  showEpicLooks: boolean,
): DisplayedLooks {
  if (!showEpicLooks) return {};
  const unlockedSet = new Set(unlocked);
  const out: DisplayedLooks = {};

  for (const slot of VALID_SLOTS) {
    const override = transmog?.[slot];
    if (override === 'none') continue;
    if (override && unlockedSet.has(override) && ALL_LOOKS[override]?.slot === slot) {
      out[slot] = override;
      continue;
    }
    const item = equipped[slot];
    if (item?.rarity === 'epic' && item.passiveId && ALL_LOOKS[item.passiveId]?.slot === slot) {
      out[slot] = item.passiveId;
    }
  }

  return out;
}

export function sanitizeTransmog(raw: unknown): TransmogMap {
  if (!raw || typeof raw !== 'object') return {};
  const rec = raw as Record<string, unknown>;
  const out: TransmogMap = {};
  for (const slot of VALID_SLOTS) {
    const val = rec[slot];
    if (val === 'none') {
      out[slot] = 'none';
    } else if (typeof val === 'string' && val in ALL_LOOKS && ALL_LOOKS[val as LookId].slot === slot) {
      out[slot] = val as LookId;
    }
  }
  return out;
}
