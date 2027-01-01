import type {
  ActId,
  BountyEntry,
  BountyKind,
  CampUpgradeId,
  CampUpgradeRanks,
  CodexState,
  MobKind,
} from './types';

export interface CampUpgradeDefinition {
  id: CampUpgradeId;
  name: string;
  icon: string;
  maxRank: number;
  baseCost: number;
  costStep: number;
  description: (rank: number) => string;
}

export const CAMP_UPGRADES: readonly CampUpgradeDefinition[] = [
  {
    id: 'lantern_owl',
    name: 'Lantern Owl Companion',
    icon: '🦉',
    maxRank: 3,
    baseCost: 15,
    costStep: 20,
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
    baseCost: 12,
    costStep: 18,
    description: (r) => `Permanent +${(r || 1) * 8}% Magic Find & +${(r || 1) * 8}% XP across all classes.`,
  },
  {
    id: 'reforged_anvil',
    name: 'Campfire Anvil',
    icon: '⚒️',
    maxRank: 3,
    baseCost: 12,
    costStep: 18,
    description: (r) => `Permanent +${(r || 1) * 4} Power & +${(r || 1) * 18} Max HP across all classes.`,
  },
  {
    id: 'swift_trailboots',
    name: 'Trailblazer Signposts',
    icon: '🥾',
    maxRank: 3,
    baseCost: 12,
    costStep: 18,
    description: (r) => `Permanent +${(r || 1) * 6}% Move Speed & -${(r || 1) * 10}% Dodge Hop cooldown.`,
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
  };
}

export function getCampUpgradeCost(id: CampUpgradeId, currentRank: number): number {
  const def = CAMP_UPGRADE_MAP[id];
  return def.baseCost + currentRank * def.costStep;
}

export function canBuyCampUpgrade(
  id: CampUpgradeId,
  ranks: CampUpgradeRanks,
  dust: number,
): boolean {
  const def = CAMP_UPGRADE_MAP[id];
  const current = ranks[id] ?? 0;
  if (current >= def.maxRank) return false;
  return dust >= getCampUpgradeCost(id, current);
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

const BOUNTY_POOLS: Record<ActId, readonly BountyTemplate[]> = { 1: ACT1_BOUNTIES, 2: ACT2_BOUNTIES };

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

export const BESTIARY_ENTRIES: ReadonlyArray<{ kind: MobKind; name: string; lore: string }> = [
  {
    kind: 'moss_slime',
    name: 'Mossy & Dewcap Slimes',
    lore: 'Bouncy woodland jellies that grow tiny lantern-mushrooms on their heads after rain.',
  },
  {
    kind: 'lantern_wisp',
    name: 'Lantern & Astral Wisps',
    lore: 'Shy twilight spirits that borrow spare brass lanterns from sleepy travelers.',
  },
  {
    kind: 'bramble_boar',
    name: 'Bramble & Tuskroot Boars',
    lore: 'Grumpy berry-loving hogs tangled in mossy vines; surprisingly polite around campfires.',
  },
  {
    kind: 'pine_viper',
    name: 'Pine & Mossfang Vipers',
    lore: 'Sly emerald serpents patrolling the Causeway. Keep your slot-4 cleanse ready!',
  },
  {
    kind: 'elder_bramble_slime',
    name: '★ Elder Bramble Slime',
    lore: 'A century-old moss jelly guarding the first Hearth Shard. Falls to pieces under pressure, then pulls himself together.',
  },
  {
    kind: 'thornback_matriarch',
    name: '★ Thornback Matriarch',
    lore: 'Enormous briar-crowned boar queen guarding the second Hearth Shard to Marcus’s Den.',
  },
  {
    kind: 'grumble_bear',
    name: '★ Old Grumblepaw',
    lore: 'Hibernates in the Mossy Burrow, whatever the season. Runs fast, thinks slowly, and loses to pillars.',
  },
  {
    kind: 'honey_badger',
    name: '★ Honey Badger',
    lore: 'Sleeps beneath the Serpent Gate with her two cubs. Has never once been sorry about anything.',
  },
  {
    kind: 'hollow_stalker',
    name: '★ Hollow Lantern Stalker',
    lore: 'Secret spectral wisp lurking north of the Outskirts; fires triple lantern volleys and guards the Eclipse Band.',
  },
  {
    kind: 'marcus_rattlesnake',
    name: '☠ Marcus De Rattlesnake',
    lore: 'Self-proclaimed crowned monarch of Act 1. Rattles at earsplitting volume when offended.',
  },
  // Act 2: Sunken Lantern Ruins
  {
    kind: 'moss_golem',
    name: 'Moss & Sunken Golems',
    lore: 'Ancient masonry guardians roused by the submerged cathedral bell.',
  },
  {
    kind: 'ruin_sprite',
    name: 'Ruin & Ink-Lantern Sprites',
    lore: 'Mischievous lantern wisps that blink out of reach when cornered.',
  },
  {
    kind: 'amber_bog_toad',
    name: 'Amber Bog Toads',
    lore: 'Glow-bellied swamp hoppers that coat marsh stones in sticky amber sap.',
  },
  {
    kind: 'lantern_leech',
    name: 'Lantern Leeches',
    lore: 'Fast bioluminescent marsh swarmers drawn to warm campfire magic.',
  },
  {
    kind: 'tide_clock_automaton',
    name: 'Tide-Clock Automatons',
    lore: 'Bronze gear-knights built to patrol the cisterns and aqueduct arches.',
  },
  {
    kind: 'clockwork_mosskeeper',
    name: '★ Clockwork Mosskeeper',
    lore: 'Armored brass titan guarding Bell Seal 1. Lure him over erupting steam valves to overheat his plating!',
  },
  {
    kind: 'mire_lantern_frog',
    name: '★ Mire-Lantern Frog',
    lore: 'Giant bog monarch guarding Bell Seal 2 with a long snapping tongue and booming croak waves.',
  },
  {
    kind: 'archivist_veyra',
    name: '★ Archivist Wraith Veyra',
    lore: 'Keeper of the Drowned Scriptorium. Among her mirror copies, only the real Veyra holds an unlit bronze lantern.',
  },
  {
    kind: 'gilded_dredge_crab',
    name: '★ Gilded Dredge-Crab',
    lore: 'Treasure-hoarding leviathan hidden behind the dual Floodgates in the Barnacle Vault.',
  },
  {
    kind: 'bellkeeper_sentinel',
    name: '☠ Bellkeeper Sentinel',
    lore: 'Towering bronze cathedral sentinel beneath the Sunken Belfry whose tolls shook all of Misty Pinewood.',
  },
];
