import {
  MAX_SCROLLS,
  SCROLL_DROP,
  SCROLL_DUNGEON_MAP,
  SCROLL_DUNGEONS,
  SCROLL_NUMBERS,
  SCROLL_PAY,
  SCROLL_RULE_MAP,
  SCROLL_RULES,
  TWO_RULES_CHANCE,
  TWO_RULES_FROM,
  type ScrollDungeonId,
  type ScrollReward,
  type ScrollRuleId,
} from '../data/mapScrolls';
import { WILD_SEEDS } from '../data/garden';
import { CHAMPION_TRAITS, ELITE_TRAITS } from '../data/wilds';
import { ACT2_INTERIOR_AREAS } from './act2Dungeons';
import { ACT3_INTERIOR_SPECS } from './act3Dungeons';
import { ACT_HOMES } from './actHomes';
import { ELITE_HP_GROWTH, NORMAL_HP_GROWTH, scaleMobForWorldTier, WORLD_TIERS } from './difficulty';
import { INTERIOR_AREAS, type InteriorAreaSpec } from './dungeons';
import { generateSmartLootItem } from './loot';
import { createRng, type Rng } from './rng';
import type { ActId, CodexState, EliteTrait, GearItem, GearSlot, HeroComputedStats, MobEntity, PersistentRpgState, WorldTier } from './types';

export interface MapScroll {
  id: number;
  dungeon: ScrollDungeonId;
  rules: ScrollRuleId[];
  reward: ScrollReward;
}

export interface MapScrollState {
  held: MapScroll[];
  /** How many were ever found. */
  seq: number;
  done: number;
  /** Dungeons finished by scroll at least once. */
  inked: ScrollDungeonId[];
}

export const createMapScrollState = (): MapScrollState => ({ held: [], seq: 0, done: 0, inked: [] });

const SPECS: Record<ScrollDungeonId, InteriorAreaSpec> = {
  mossy_burrow: INTERIOR_AREAS.mossy_burrow,
  thornback_hollow: INTERIOR_AREAS.thornback_hollow,
  mill_cellar: INTERIOR_AREAS.mill_cellar,
  clockwork_cistern: ACT2_INTERIOR_AREAS.clockwork_cistern,
  mire_grotto: ACT2_INTERIOR_AREAS.mire_grotto,
  drowned_scriptorium: ACT2_INTERIOR_AREAS.drowned_scriptorium,
  barnacle_vault: ACT2_INTERIOR_AREAS.barnacle_vault,
  seaglass_grotto: ACT3_INTERIOR_SPECS.seaglass_grotto,
  signal_tower: ACT3_INTERIOR_SPECS.signal_tower,
  barnacle_drydock: ACT3_INTERIOR_SPECS.barnacle_drydock,
};

export const knowsDungeon = (codex: Pick<CodexState, 'killsByKind'>, id: ScrollDungeonId): boolean => (codex.killsByKind[SCROLL_DUNGEON_MAP[id].bossKind] ?? 0) > 0;

const pick = <T>(list: readonly T[], rng: Rng): T => list[Math.floor(rng() * list.length) % list.length];
const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

/** One more scroll, for a dungeon the hero has beaten. Null when the bundle is full or nothing is known yet. */
export function findScroll(state: MapScrollState, codex: Pick<CodexState, 'killsByKind'>, rng: Rng): { state: MapScrollState; scroll: MapScroll } | null {
  if (state.held.length >= MAX_SCROLLS) return null;
  const known = SCROLL_DUNGEONS.filter((d) => knowsDungeon(codex, d.id));
  const fresh = known.filter((d) => !state.held.some((s) => s.dungeon === d.id));
  if (known.length === 0) return null;
  const pool = fresh.length > 0 ? fresh : known;
  // Places not on the map yet turn up first
  const open = pool.filter((d) => !state.inked.includes(d.id));
  const { id: dungeon, act } = pick(open.length > 0 && rng() < 0.7 ? open : pool, rng);
  const first = pick(SCROLL_RULES, rng);
  const second = state.done >= TWO_RULES_FROM && rng() < TWO_RULES_CHANCE ? pick(SCROLL_RULES.filter((r) => r.about !== first.about), rng) : null;
  const roll = rng();
  const reward: ScrollReward =
    roll < 0.5 ? { kind: 'gear', slot: pick(SLOTS, rng) } : roll < 0.62 && act > 1 ? { kind: 'rune' } : roll < 0.78 ? { kind: 'keepsakes' } : roll < 0.89 ? { kind: 'garden' } : { kind: 'harbor' };
  const scroll: MapScroll = { id: state.seq + 1, dungeon, rules: second ? [first.id, second.id] : [first.id], reward };
  return { state: { ...state, seq: scroll.id, held: [...state.held, scroll] }, scroll };
}

/** The very first one comes from the first act boss for sure. */
export function rollScrollDrop(mob: Pick<MobEntity, 'tier' | 'wildRank' | 'isSummon' | 'isDummy' | 'eventId'>, state: MapScrollState, rng: Rng): boolean {
  if (mob.isSummon || mob.isDummy || mob.eventId) return false;
  const chance = mob.wildRank === 'named' ? SCROLL_DROP.named : mob.wildRank || mob.tier === 'normal' ? 0 : SCROLL_DROP[mob.tier];
  if (chance === 0) return false;
  return rng() < (mob.tier === 'actboss' && state.seq === 0 ? 1 : chance);
}

/** The dungeon as the scroll draws it: upside down, with one way out and no second floor. */
export function buildScrollSpec(scroll: MapScroll, backTo: ActId): InteriorAreaSpec {
  const base = SPECS[scroll.dungeon];
  const { bossId } = SCROLL_DUNGEON_MAP[scroll.dungeon];
  const flip = <T extends { x: number; y: number }>(at: T): T => ({ ...at, y: base.height - at.y });
  const home = ACT_HOMES[backTo];
  const out = { label: 'Back to Camp', subtitle: 'The scroll keeps until you finish it', targetArea: home.area, targetX: home.pos.x - 70, targetY: home.pos.y + 72, color: 0x7ef5e3 };
  return {
    ...base,
    name: `${base.name}, Redrawn`,
    subtitle: scroll.rules.map((id) => `${SCROLL_RULE_MAP[id].icon} ${SCROLL_RULE_MAP[id].name}`).join(' · '),
    spawnPos: flip(base.spawnPos),
    portals: [
      { ...out, ...flip({ x: base.portals[0].x, y: base.portals[0].y }), id: 'portal-scroll-out' },
      { ...out, x: base.width - 150, y: base.height / 2, id: 'portal-scroll-done', subtitle: 'Well played', requiresSlain: bossId },
    ],
    obstacles: base.obstacles.map(flip),
    sporeTraps: base.sporeTraps.map(flip),
    createMobs: () => base.createMobs().map((m) => ({ ...m, y: base.height - m.y, homeY: base.height - m.homeY })),
    createHerbs: () => base.createHerbs().map((h) => ({ ...flip(h), id: `scroll-${h.id}` })),
    createChests: () => base.createChests().map((c) => ({ ...flip(c), id: `scroll-${c.id}` })),
  };
}

/** An old dungeon keeps up with the hero, on Cozy too. */
function keepUp(mob: MobEntity, level: number): MobEntity {
  const up = Math.max(0, level - mob.level);
  if (up === 0) return mob;
  const hp = Math.round(mob.maxHp * Math.pow(mob.isElite ? ELITE_HP_GROWTH : NORMAL_HP_GROWTH, up));
  return { ...mob, level: mob.level + up, hp, maxHp: hp };
}

const toughen = (mob: MobEntity, mult: number): MobEntity => {
  const hp = Math.max(1, Math.round(mob.maxHp * mult));
  return { ...mob, hp, maxHp: hp };
};
const withTrait = (mob: MobEntity, trait: EliteTrait): MobEntity => ({ ...mob, traits: [trait], affix: ELITE_TRAITS[trait].label });

/** Everybody in the dungeon, with the scroll's rules. The same scroll always gives the same foes. */
export function dealScrollFoes(scroll: MapScroll, heroLevel: number, worldTier: WorldTier): MobEntity[] {
  const rng = createRng((scroll.id * 0x9e3779b1 + 0x5c4011) >>> 0);
  const has = (id: ScrollRuleId) => scroll.rules.includes(id);
  const base = buildScrollSpec(scroll, 1);
  const needed = base.seal?.requiredKills ?? 0;
  let mobs = base.createMobs().map((m) => scaleMobForWorldTier(keepUp(m, heroLevel - 1), heroLevel, worldTier, rng));
  const isSmall = (m: MobEntity) => m.tier === 'normal';
  if (has('full_house')) {
    mobs = mobs.flatMap((m) => {
      if (!isSmall(m)) return [m];
      const one = toughen(m, SCROLL_NUMBERS.crowdHealth);
      const x = m.x + 46;
      const y = m.y + (m.y < base.height / 2 ? 38 : -38);
      return [one, { ...one, id: `${m.id}-twin`, x, y, homeX: x, homeY: y, wanderPhase: m.wanderPhase + 2 }];
    });
  }
  if (has('big_folk')) {
    // Never fewer than the seal asks for
    const small = mobs.filter(isSmall);
    const keep = new Set(small.filter((_, i) => i % 2 === 0).map((m) => m.id));
    for (const m of small) if (keep.size < needed) keep.add(m.id);
    mobs = mobs.filter((m) => !isSmall(m) || keep.has(m.id)).map((m) => (isSmall(m) ? { ...toughen(m, SCROLL_NUMBERS.bigHealth), scale: m.scale * SCROLL_NUMBERS.bigScale } : m));
  }
  if (has('somebody')) {
    // A ward needs helpers, and nobody here has any
    const tricks = CHAMPION_TRAITS.filter((t) => t !== 'warded');
    mobs = mobs.map((m) => (isSmall(m) ? withTrait(m, pick(tricks, rng)) : m));
  } else if (has('double_time')) mobs = mobs.map((m) => (isSmall(m) ? withTrait(m, 'swift') : m));
  if (has('lights_out')) mobs = mobs.map((m) => toughen(m, SCROLL_NUMBERS.darkHealth));
  return mobs;
}

export function applyScrollRules(stats: HeroComputedStats, scroll: MapScroll | null): HeroComputedStats {
  let next = stats;
  if (scroll?.rules.includes('thin_glass')) next = { ...next, power: Math.round(next.power * SCROLL_NUMBERS.glassPower), damageTakenMult: next.damageTakenMult * SCROLL_NUMBERS.glassTaken };
  if (scroll?.rules.includes('double_time')) next = { ...next, haste: Math.min(0.65, next.haste + SCROLL_NUMBERS.hurryHaste), moveSpeedBonus: next.moveSpeedBonus + SCROLL_NUMBERS.hurrySpeed };
  return next;
}

const SLOT_NAMES: Record<GearSlot, string> = { weapon: 'a weapon', helm: 'a helm', chest: 'a chest piece', boots: 'boots', trinket: 'a trinket' };

/** The reward in words, shown before the hero goes. */
export function describeScrollReward({ dungeon, reward, rules }: Pick<MapScroll, 'dungeon' | 'reward' | 'rules'>): string {
  const n = rules.length;
  const { act } = SCROLL_DUNGEON_MAP[dungeon];
  const more = `✨ ${getScrollDust(act, n)} Dust`;
  switch (reward.kind) {
    case 'gear':
      return `${n > 1 ? 'Two Rares or better' : 'A Rare or better'}: ${SLOT_NAMES[reward.slot]} · ${more}`;
    case 'rune':
      return `🔮 ${n > 1 ? 'Two runes' : 'A rune'} · ${more}`;
    case 'keepsakes':
      return `🎗️ ${SCROLL_PAY.keepsakes * n} Keepsakes · ${more}`;
    case 'garden':
      return `🌱 ${SCROLL_PAY.seeds * n} seeds · 🪱 bait for ${SCROLL_PAY.bait * n} casts · ${more}`;
    case 'harbor':
      return `🪵 ${SCROLL_PAY.timber * n} Timber · 🔶 ${SCROLL_PAY.amber * n} Sun-Amber · ${more}`;
  }
}

export const getScrollDust = (act: ActId, rules: number): number => SCROLL_PAY.dust * act * rules;

export interface ScrollWin {
  state: MapScrollState;
  /** The first time this dungeon was finished by scroll. */
  isNew: boolean;
  dust: number;
  brass: number;
  keepsakes: number;
  runes: number;
  goods: { seeds?: { id: (typeof WILD_SEEDS)[ActId][number]; count: number }; bait?: number; timber?: number; amber?: number };
  /** How many pieces of gear, and for which slot. */
  gear: { slot: GearSlot; count: number } | null;
}

/** The boss fell, and the scroll is used up. Null when it is not in the bundle any more. */
export function finishScroll(state: MapScrollState, id: number): ScrollWin | null {
  const scroll = state.held.find((s) => s.id === id);
  if (!scroll) return null;
  const { act } = SCROLL_DUNGEON_MAP[scroll.dungeon];
  const n = scroll.rules.length;
  const { reward } = scroll;
  const isNew = !state.inked.includes(scroll.dungeon);
  return {
    state: { ...state, held: state.held.filter((s) => s.id !== id), done: state.done + 1, inked: isNew ? [...state.inked, scroll.dungeon] : state.inked },
    isNew,
    dust: getScrollDust(act, n),
    brass: act > 1 ? SCROLL_PAY.brass * n : 0,
    keepsakes: reward.kind === 'keepsakes' ? SCROLL_PAY.keepsakes * n : 0,
    runes: reward.kind === 'rune' ? n : 0,
    goods:
      reward.kind === 'garden'
        ? { seeds: { id: WILD_SEEDS[act][scroll.id % WILD_SEEDS[act].length], count: SCROLL_PAY.seeds * n }, bait: SCROLL_PAY.bait * n }
        : reward.kind === 'harbor'
          ? { timber: SCROLL_PAY.timber * n, amber: SCROLL_PAY.amber * n }
          : {},
    gear: reward.kind === 'gear' ? { slot: reward.slot, count: n } : null,
  };
}

export const dropScroll = (state: MapScrollState, id: number): MapScrollState => ({ ...state, held: state.held.filter((s) => s.id !== id) });

/** At least a Rare, and no better odds for an Epic than a boss has. */
export function rollScrollGear(p: { scroll: MapScroll; slot: GearSlot; hero: Pick<PersistentRpgState, 'level' | 'classId' | 'worldTier'>; magicFind: number; rng: Rng; idSeed: string; owned: readonly GearItem[] }): GearItem {
  const isEpic = p.rng() < (1 - SCROLL_PAY.rareChance) * Math.min(2, WORLD_TIERS[p.hero.worldTier].epicChanceMult);
  return generateSmartLootItem({
    itemLevel: Math.max(2, p.hero.level + 1),
    classId: p.hero.classId,
    tier: 'miniboss',
    magicFind: p.magicFind,
    rng: p.rng,
    idSeed: p.idSeed,
    forcedRarity: isEpic ? 'epic' : 'rare',
    forcedSlot: p.slot,
    actNumber: SCROLL_DUNGEON_MAP[p.scroll.dungeon].act,
    owned: p.owned,
    sourceLabel: `🧭 ${SCROLL_DUNGEON_MAP[p.scroll.dungeon].name}, Redrawn`,
  });
}

function cleanReward(raw: unknown): ScrollReward | null {
  const { kind, slot } = (raw && typeof raw === 'object' ? raw : {}) as { kind?: unknown; slot?: unknown };
  if (kind === 'gear') return SLOTS.includes(slot as GearSlot) ? { kind, slot: slot as GearSlot } : null;
  return kind === 'rune' || kind === 'keepsakes' || kind === 'garden' || kind === 'harbor' ? { kind } : null;
}

const count = (n: unknown): number => (typeof n === 'number' && Number.isFinite(n) && n > 0 ? Math.floor(n) : 0);
const isDungeon = (id: unknown): id is ScrollDungeonId => typeof id === 'string' && Object.hasOwn(SCROLL_DUNGEON_MAP, id);

export function cleanMapScrolls(raw: unknown): MapScrollState {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const held: MapScroll[] = [];
  for (const one of Array.isArray(src.held) ? src.held : []) {
    const s = (one && typeof one === 'object' ? one : {}) as Record<string, unknown>;
    const rules = Array.isArray(s.rules) ? [...new Set(s.rules)].filter((id): id is ScrollRuleId => typeof id === 'string' && Object.hasOwn(SCROLL_RULE_MAP, id)).slice(0, 2) : [];
    const reward = cleanReward(s.reward);
    const id = count(s.id);
    if (!isDungeon(s.dungeon) || rules.length === 0 || !reward || id === 0 || held.length >= MAX_SCROLLS || held.some((h) => h.id === id)) continue;
    held.push({ id, dungeon: s.dungeon, rules, reward });
  }
  return { held, seq: Math.max(count(src.seq), ...held.map((h) => h.id)), done: count(src.done), inked: Array.isArray(src.inked) ? [...new Set(src.inked.filter(isDungeon))] : [] };
}
