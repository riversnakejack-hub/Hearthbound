import { shouldAutoSalvageDrop } from '../sim/loadouts';
import { getPantry } from '../sim/potRecipes';
import type { HintId } from '../data/hints';
import { CHESTS, getChestKind } from '../sim/chests';
import type { HintSpot } from '../sim/hints';
import { isGiant } from '../sim/giants';
import { isCollectible } from '../sim/relics';
import { getTripWorld } from '../sim/campActions';
import { getTripFolk } from '../sim/trips';
import { evaluateItemUpgrade } from '../sim/stats';
import type { ActId, ChestNode, GroundLootEntity, HerbNode, MobEntity, PersistentRpgState, PortalDef, RoadLantern, SporeTrap, Vec2, WildEvent } from '../sim/types';

/** Everything around the hero that a hint could be about. */
export interface HintScene {
  act: ActId;
  outdoors: boolean;
  people: ReadonlyArray<Vec2 & { id: 'rowan' | 'vault' | 'orin' | 'cook' | 'hunt_board' | 'stall' | 'snail_mount' | 'strange_portal' | 'vow_shrine' | 'market_stall' }>;
  /** Where something still bites. */
  fishing: readonly Vec2[];
  lanterns: readonly RoadLantern[];
  darkStones: readonly Vec2[];
  /** The two-wave brazier, while nobody has lit it. */
  brazier: Vec2 | null;
  gate: Vec2 | null;
  floodgates: readonly Vec2[];
  travelers: readonly Vec2[];
  treasure: readonly Vec2[];
  events: readonly WildEvent[];
  mobs: readonly MobEntity[];
  chests: readonly ChestNode[];
  herbs: readonly HerbNode[];
  loot: readonly GroundLootEntity[];
  portals: readonly PortalDef[];
  isPortalShut: (portal: PortalDef) => boolean;
  traps: readonly SporeTrap[];
  shutDoors: readonly Vec2[];
  plates: readonly Vec2[];
}

const EVENT_HINTS = { merchant: 'merchant', thief: 'thief', shrine: 'wayside_shrine' } as const;

export function collectHintSpots(scene: HintScene): HintSpot[] {
  const spots: HintSpot[] = scene.people.map(({ id, x, y }) => ({ id, x, y }));
  const add = (id: HintId, list: readonly Vec2[]) => {
    for (const { x, y } of list) spots.push({ id, x, y });
  };
  if (scene.outdoors) {
    add('lantern', scene.lanterns.filter((l) => !l.lit));
    add('waystone', scene.darkStones);
    add('floodgate', scene.floodgates);
    add('favor', scene.travelers);
    add('treasure_spot', scene.treasure);
    add('fishing', scene.fishing);
    if (scene.brazier) add('shrine_waves', [scene.brazier]);
    if (scene.gate) add('gate', [scene.gate]);
    for (const event of scene.events) {
      // A burrow and a mini-boss out for a walk are meant to be a surprise
      if (event.kind in EVENT_HINTS && event.stage !== 'done') spots.push({ id: EVENT_HINTS[event.kind as keyof typeof EVENT_HINTS], x: event.x, y: event.y });
    }
  }
  for (const mob of scene.mobs) {
    if (!mob.alive || mob.dormant) continue;
    if (mob.isDummy) add('dummy', [mob]);
    else if (isGiant(mob)) add('giant', [mob]);
    else if (mob.wildRank === 'named') add('named_elite', [mob]);
    else if (mob.wildRank === 'champion') add('champions', [mob]);
    else if (mob.tier === 'normal') add('first_foe', [mob]);
  }
  for (const chest of scene.chests) {
    if (!chest.opened) add(chest.cursed ? 'chest_cursed' : CHESTS[getChestKind(chest)].key ? 'chest_locked' : 'chest', [chest]);
  }
  for (const portal of scene.portals) add(scene.isPortalShut(portal) ? 'locked_portal' : 'portal', [portal]);
  add('herb', scene.herbs.filter((h) => h.available));
  add('loot', scene.loot.filter((l) => l.age > 0));
  add('trap', scene.traps);
  add('door', scene.shutDoors);
  add('plates', scene.plates);
  return spots;
}

/** Things true of the hero right now, wherever they stand. */
export interface HintMoment {
  rpg: PersistentRpgState;
  hpShare: number;
  flasks: number;
  glow: number;
  talentPoints: number;
  morphWaiting: boolean;
  bountyDone: boolean;
  blessed: boolean;
  wading: boolean;
  mimicAwake: boolean;
  /** A warned attack is about to land where the hero stands. */
  inMarkedGround: boolean;
  /** Own heals do less right now. */
  healsWeakened: boolean;
  /** A boss has drawn back to bite. */
  bossBites: boolean;
  atCamp: boolean;
  /** Share of this act's foes beaten on this run. */
  cleared: number;
  playedSec: number;
}

/** So many worse finds in the bag that clearing them by hand gets old. */
const TIRESOME_DUST = 8;
/** Enough for a first relic with something left over. */
const DUST_WORTH_SPENDING = 60;

export function collectHintMoments(now: HintMoment): Set<HintId> {
  const { rpg } = now;
  const gear = [...rpg.bag, ...Object.values(rpg.equipped)].filter((i) => i !== null);
  const due: Array<[HintId, boolean]> = [
    ['ground_mark', now.inMarkedGround],
    ['boss_bite', now.bossBites],
    ['weak_heal', now.healsWeakened && now.hpShare < 0.7],
    ['low_health', now.hpShare > 0 && now.hpShare < 0.4 && now.flasks > 0],
    ['mimic', now.mimicAwake],
    ['moving', now.playedSec > 1 && rpg.level === 1 && rpg.totalKills === 0],
    ['water', now.wading],
    ['upgrade', rpg.bag.some((item) => evaluateItemUpgrade(item, rpg.equipped[item.slot], rpg.classId, rpg.equipped).verdict === 'upgrade')],
    ['talent', now.talentPoints > 0 && rpg.totalKills > 2],
    ['morph', now.morphWaiting],
    ['glow', now.glow >= 4],
    ['dust', rpg.hearthDust >= DUST_WORTH_SPENDING],
    ['keepsake', rpg.keepsakes > 0],
    ['bounty', now.bountyDone],
    ['collectible', gear.some(isCollectible)],
    ['auto_dust', (rpg.lootFilter ?? 'off') === 'off' && rpg.bag.filter((i) => shouldAutoSalvageDrop(i, 'rare', rpg.equipped, rpg.classId)).length >= TIRESOME_DUST],
    ['key', rpg.chestKeys.brass + rpg.chestKeys.royal > 0],
    ['map', Object.keys(rpg.treasureMaps).length > 0],
    ['rune', Object.values(rpg.runesOwned).some((n) => (n ?? 0) > 0)],
    ['blessing', now.blessed],
    ['kettle', rpg.level >= 3 && now.playedSec > 60],
    ['nightfall', rpg.level >= 5 && now.atCamp],
    ['next_tier', rpg.act1Completed && rpg.worldTier === 'cozy' && now.atCamp],
    ['trips', now.atCamp && !rpg.trips?.done && !rpg.trips?.away.length && getTripFolk(getTripWorld(rpg)).length > 0],
    ['harbor', rpg.act2Completed && !!rpg.harbor?.timber && rpg.harbor.fixed.length === 0],
    ['map_scroll', !rpg.mapScrolls?.done && Boolean(rpg.mapScrolls?.held.length)],
    ['old_pot', now.atCamp && !rpg.potRecipes?.length && getPantry(rpg).length >= 3],
    ['run_clear', now.cleared > 0.75],
  ];
  return new Set(due.filter(([, isDue]) => isDue).map(([id]) => id));
}
