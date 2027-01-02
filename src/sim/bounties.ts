import type {
  ActId,
  BountyEntry,
  BountyKind,
  CampUpgradeId,
  CampUpgradeRanks,
  CodexState,
  MobEntity,
  MobKind,
  WorldTier,
} from './types';

export interface CampUpgradeDefinition {
  id: CampUpgradeId;
  name: string;
  icon: string;
  maxRank: number;
  description: (rank: number) => string;
}

export const CAMP_UPGRADES: readonly CampUpgradeDefinition[] = [
  {
    id: 'lantern_owl',
    name: 'Lantern Owl Companion',
    icon: '🦉',
    maxRank: 3,
    description: (r) =>
      r === 0
        ? 'Summons a cozy glowing Lantern Owl that orbits you, scoops nearby loot, and pecks foes!'
        : `Rank ${r}: Orbits hero, +${r * 45}px loot magnet, and pecks enemies for ${8 + r * 6} damage.`,
  },
  {
    id: 'wider_kettle',
    name: 'Copper Brew Kettle',
    icon: '🫖',
    maxRank: 3,
    description: (r) => `Permanent +${(r || 1) * 8}% Magic Find & +${(r || 1) * 8}% XP across all classes.`,
  },
  {
    id: 'reforged_anvil',
    name: 'Campfire Anvil',
    icon: '⚒️',
    maxRank: 3,
    description: (r) => `Permanent +${(r || 1) * 4} Power & +${(r || 1) * 18} Max HP across all classes.`,
  },
  {
    id: 'swift_trailboots',
    name: 'Trailblazer Signposts',
    icon: '🥾',
    maxRank: 3,
    description: (r) => `Permanent +${(r || 1) * 6}% Move Speed & -${(r || 1) * 10}% Dodge Hop cooldown.`,
  },
  {
    id: 'flask_rack',
    name: 'Flask Rack',
    icon: '🧪',
    maxRank: 3,
    description: (r) => `Hearth Flasks heal ${(r || 1) * 8}% more.`,
  },
  {
    id: 'long_candles',
    name: 'Beeswax Candles',
    icon: '🕯️',
    maxRank: 3,
    description: (r) => `Blessings from wayside shrines last ${(r || 1) * 25}% longer.`,
  },
  {
    id: 'glow_jar',
    name: 'Glow Jar',
    icon: '🫙',
    maxRank: 3,
    description: (r) => `Keep up to ${(r || 1) * 2} stacks of Lantern Glow when you fall.`,
  },
  {
    id: 'tackle_box',
    name: 'Barnaby’s Tackle Box',
    icon: '🎣',
    maxRank: 3,
    description: (r) => `Every fishing spot gives ${r || 1} more bite${(r || 1) > 1 ? 's' : ''} on each run.`,
  },
  {
    id: 'second_shelf',
    name: 'Pemberton’s Second Shelf',
    icon: '🧺',
    maxRank: 2,
    description: (r) => `The stall shows ${r || 1} more rare piece${(r || 1) > 1 ? 's' : ''} on each run.`,
  },
];

export const CAMP_UPGRADE_MAP: Record<CampUpgradeId, CampUpgradeDefinition> = Object.fromEntries(
  CAMP_UPGRADES.map((u) => [u.id, u]),
) as Record<CampUpgradeId, CampUpgradeDefinition>;

export function createDefaultCampUpgrades(): CampUpgradeRanks {
  return {
    lantern_owl: 0,
    wider_kettle: 0,
    reforged_anvil: 0,
    swift_trailboots: 0,
    flask_rack: 0,
    long_candles: 0,
    glow_jar: 0,
    tackle_box: 0,
    second_shelf: 0,
  };
}

/** In keepsakes: one, two, then three. */
export const getCampUpgradeCost = (currentRank: number): number => currentRank + 1;

/** What a beaten foe leaves for the camp. Only real bosses do: no roaming elites, ambushes or quest foes. */
export function getKeepsakes(mob: Pick<MobEntity, 'tier' | 'wildRank' | 'eventId' | 'isSummon'>, worldTier: WorldTier): number {
  if (mob.wildRank || mob.eventId || mob.isSummon || (mob.tier !== 'miniboss' && mob.tier !== 'actboss')) return 0;
  return (mob.tier === 'actboss' ? 3 : 1) + (worldTier === 'heroic' ? 1 : 0);
}

/** Heroes from before keepsakes existed have earned a few already. */
export const getWelcomeKeepsakes = (bossKills: number): number => Math.min(6, bossKills);

export function canBuyCampUpgrade(
  id: CampUpgradeId,
  ranks: CampUpgradeRanks,
  keepsakes: number,
): boolean {
  const def = CAMP_UPGRADE_MAP[id];
  const current = ranks[id] ?? 0;
  if (current >= def.maxRank) return false;
  return keepsakes >= getCampUpgradeCost(current);
}

interface BountyTemplate {
  kind: BountyKind;
  title: string;
  goal: number;
  dustReward: number;
  xpReward: number;
  grantsLootCache: boolean;
}

const ACT1_BOUNTIES: readonly BountyTemplate[] = [
  {
    kind: 'slay_mobs',
    title: 'Defeat 3 Foes',
    goal: 3,
    dustReward: 14,
    xpReward: 40,
    grantsLootCache: false,
  },
  {
    kind: 'gather_herbs',
    title: 'Forage 2 Dewleaf Herbs',
    goal: 2,
    dustReward: 12,
    xpReward: 30,
    grantsLootCache: false,
  },
  {
    kind: 'defeat_miniboss',
    title: 'Defeat a Mini-Boss (★)',
    goal: 1,
    dustReward: 20,
    xpReward: 65,
    grantsLootCache: true,
  },
  {
    kind: 'open_chest',
    title: 'Pop Open a Chest',
    goal: 1,
    dustReward: 15,
    xpReward: 35,
    grantsLootCache: false,
  },
  {
    kind: 'defeat_marcus',
    title: 'Best ☠ Marcus De Rattlesnake',
    goal: 1,
    dustReward: 35,
    xpReward: 120,
    grantsLootCache: true,
  },
  {
    kind: 'clear_run',
    title: '100% Clear an Expedition',
    goal: 1,
    dustReward: 40,
    xpReward: 130,
    grantsLootCache: true,
  },
];

/** Shared kinds count in either act, so a bounty is never stuck behind the skiff; only the final boss differs. */
const ACT2_BOUNTIES: readonly BountyTemplate[] = [
  { kind: 'slay_mobs', title: 'Defeat 6 Foes', goal: 6, dustReward: 22, xpReward: 420, grantsLootCache: false },
  { kind: 'gather_herbs', title: 'Forage 3 Herbs', goal: 3, dustReward: 18, xpReward: 300, grantsLootCache: false },
  { kind: 'defeat_miniboss', title: 'Defeat 2 Mini-Bosses (★)', goal: 2, dustReward: 34, xpReward: 800, grantsLootCache: true },
  { kind: 'open_chest', title: 'Pop Open 2 Chests', goal: 2, dustReward: 24, xpReward: 360, grantsLootCache: false },
  { kind: 'defeat_bellkeeper', title: 'Silence the ☠ Bellkeeper Sentinel', goal: 1, dustReward: 55, xpReward: 1400, grantsLootCache: true },
  { kind: 'clear_run', title: '100% Clear an Expedition', goal: 1, dustReward: 60, xpReward: 1600, grantsLootCache: true },
];

/** No final boss here until the lighthouse opens. */
const ACT3_BOUNTIES: readonly BountyTemplate[] = [
  { kind: 'slay_mobs', title: 'Defeat 8 Foes', goal: 8, dustReward: 28, xpReward: 900, grantsLootCache: false },
  { kind: 'gather_herbs', title: 'Forage 3 Herbs', goal: 3, dustReward: 24, xpReward: 700, grantsLootCache: false },
  { kind: 'defeat_miniboss', title: 'Defeat 2 Mini-Bosses (★)', goal: 2, dustReward: 42, xpReward: 1700, grantsLootCache: true },
  { kind: 'open_chest', title: 'Pop Open 2 Chests', goal: 2, dustReward: 30, xpReward: 800, grantsLootCache: false },
];

const BOUNTY_POOLS: Record<ActId, readonly BountyTemplate[]> = { 1: ACT1_BOUNTIES, 2: ACT2_BOUNTIES, 3: ACT3_BOUNTIES };

export function createInitialBounties(): BountyEntry[] {
  return [0, 1, 4].map((idx, slot) => {
    const t = ACT1_BOUNTIES[idx];
    return {
      id: `bounty-${slot + 1}`,
      ...t,
      progress: 0,
      claimed: false,
    };
  });
}

export function advanceBounties(
  bounties: readonly BountyEntry[],
  kind: BountyKind,
  amount = 1,
): BountyEntry[] {
  return bounties.map((b) => {
    if (b.claimed || b.kind !== kind) return b;
    return { ...b, progress: Math.min(b.goal, b.progress + amount) };
  });
}

export function replaceClaimedBounty(
  bounties: readonly BountyEntry[],
  bountyId: string,
  cycleSeq: number,
  act: ActId = 1,
): { bounties: BountyEntry[]; nextSeq: number; claimed: BountyEntry | null } {
  const target = bounties.find((b) => b.id === bountyId);
  if (!target || target.progress < target.goal) {
    return { bounties: [...bounties], nextSeq: cycleSeq, claimed: null };
  }

  const activeKinds = new Set(bounties.filter((b) => b.id !== bountyId).map((b) => b.kind));
  const pool = BOUNTY_POOLS[act];
  const candidates = pool.filter((t) => !activeKinds.has(t.kind));
  const nextTemplate = candidates[cycleSeq % candidates.length] ?? pool[cycleSeq % pool.length];

  const nextBounties = bounties.map((b) =>
    b.id === bountyId
      ? {
          id: `bounty-${cycleSeq + 10}`,
          ...nextTemplate,
          progress: 0,
          claimed: false,
        }
      : b,
  );

  return { bounties: nextBounties, nextSeq: cycleSeq + 1, claimed: target };
}

export function countClaimableBounties(bounties: readonly BountyEntry[]): number {
  return bounties.filter((b) => !b.claimed && b.progress >= b.goal).length;
}

export function createDefaultCodex(): CodexState {
  return {
    killsByKind: {},
    discoveredEpics: [],
  };
}

export function recordCodexKill(codex: CodexState, kind: MobKind): CodexState {
  return {
    ...codex,
    killsByKind: {
      ...codex.killsByKind,
      [kind]: (codex.killsByKind[kind] ?? 0) + 1,
    },
  };
}

export function recordNamedElite(codex: CodexState, eliteId: string): CodexState {
  const met = codex.namedElites ?? [];
  return met.includes(eliteId) ? codex : { ...codex, namedElites: [...met, eliteId] };
}

export function recordRelic(codex: CodexState, name: string): { codex: CodexState; isNew: boolean } {
  const found = codex.foundRelics ?? [];
  return found.includes(name) ? { codex, isNew: false } : { codex: { ...codex, foundRelics: [...found, name] }, isNew: true };
}

export function recordCodexEpic(codex: CodexState, itemName: string): { codex: CodexState; isNew: boolean } {
  if (codex.discoveredEpics.includes(itemName)) return { codex, isNew: false };
  return {
    codex: {
      ...codex,
      discoveredEpics: [...codex.discoveredEpics, itemName],
    },
    isNew: true,
  };
}
