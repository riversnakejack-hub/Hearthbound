import type {
  ActId,
  BountyEntry,
  BountyKind,
  CampUpgradeId,
  CampUpgradeRanks,
  CodexState,
  MobEntity,
  MobKind,
  ResidentId,
  WorldTier,
} from './types';
import { xpForLevel } from './combat';
import { JOB_NOTES, type JobNote } from '../data/jobNotes';
import { getJobCount, hasHardJobs } from './standing';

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
  /** Only once this one lives in camp. */
  needs?: ResidentId;
}

/** What a job is worth at least, as a share of the hero's level. Deep into an act the numbers above are only small change. */
const XP_SHARE = { job: 0.02, big: 0.05, hard: 0.06 } as const;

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
    title: 'Beat ☠ Marcus De Rattlesnake',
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

const ACT3_BOUNTIES: readonly BountyTemplate[] = [
  { kind: 'slay_mobs', title: 'Defeat 8 Foes', goal: 8, dustReward: 28, xpReward: 900, grantsLootCache: false },
  { kind: 'gather_herbs', title: 'Forage 3 Herbs', goal: 3, dustReward: 24, xpReward: 700, grantsLootCache: false },
  { kind: 'defeat_miniboss', title: 'Defeat 2 Mini-Bosses (★)', goal: 2, dustReward: 42, xpReward: 1700, grantsLootCache: true },
  { kind: 'open_chest', title: 'Pop Open 2 Chests', goal: 2, dustReward: 30, xpReward: 800, grantsLootCache: false },
  { kind: 'defeat_king', title: 'Topple ☠ Old Barnacle King', goal: 1, dustReward: 75, xpReward: 2600, grantsLootCache: true },
  { kind: 'clear_run', title: '100% Clear an Expedition', goal: 1, dustReward: 80, xpReward: 2800, grantsLootCache: true },
];

/** The same in every act. `dust` grows with it. */
const ANYWHERE: ReadonlyArray<Omit<BountyTemplate, 'dustReward' | 'xpReward'> & { dust: number; hard?: boolean }> = [
  { kind: 'help_travelers', title: 'Help 2 Travelers on the Road', goal: 2, dust: 18, grantsLootCache: false },
  { kind: 'gather_piles', title: 'Gather 2 Piles of Timber or Sun-Amber', goal: 2, dust: 14, grantsLootCache: false },
  { kind: 'catch_fish', title: 'Catch 3 Fish', goal: 3, dust: 16, grantsLootCache: false, needs: 'fisher' },
  { kind: 'perfect_hops', title: 'Land 10 Perfect Hops', goal: 10, dust: 45, grantsLootCache: true, hard: true },
  { kind: 'beat_named', title: 'Beat 3 Elites with a Name', goal: 3, dust: 50, grantsLootCache: true, hard: true },
  { kind: 'dry_boss', title: 'Beat a Boss Without a Sip from Your Flask', goal: 1, dust: 45, grantsLootCache: true, hard: true },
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

/** The jobs that were not finished before and are now. */
export const getFinishedJobs = (before: readonly BountyEntry[], after: readonly BountyEntry[]): BountyEntry[] =>
  after.filter((b) => b.progress >= b.goal && before.some((old) => old.id === b.id && old.progress < old.goal));

/** Who pinned this job up. It goes by the job's number, so it reads the same after a reload and the next one of its kind differs. */
export function getJobNote({ id, kind }: Pick<BountyEntry, 'id' | 'kind'>): JobNote {
  const notes = JOB_NOTES[kind];
  return notes[Number(id.replace(/\D/g, '') || 0) % notes.length];
}

/** Who is asking for a new job, and what for. */
export interface JobSeeker {
  act: ActId;
  level: number;
  residents: readonly ResidentId[];
  standing: number;
}
const NEWCOMER: JobSeeker = { act: 1, level: 1, residents: [], standing: 0 };

const isHardKind = (kind: BountyKind): boolean => ANYWHERE.some((t) => t.hard && t.kind === kind);

/** The next job for this place on the board. Never one that is up already, and at most one hard one at a time. */
function dealJob(others: readonly BountyEntry[], seq: number, { act, level, residents, standing }: JobSeeker): BountyEntry {
  const taken = new Set(others.map((b) => b.kind));
  const dustMult = { 1: 1, 2: 1.5, 3: 2 }[act];
  const wide = ANYWHERE.filter((t) => !t.needs || residents.includes(t.needs)).map((t) => ({ ...t, dustReward: Math.round(t.dust * dustMult), xpReward: 0 }));
  const isHardTurn = hasHardJobs(standing) && seq % 3 === 2 && !others.some((b) => b.hard ?? isHardKind(b.kind));
  const pool: readonly BountyTemplate[] = isHardTurn ? wide.filter((t) => t.hard) : [...BOUNTY_POOLS[act], ...wide.filter((t) => !t.hard)];
  const free = pool.filter((t) => !taken.has(t.kind));
  // Every third turn is a hard one, so counting turns would always land on the same
  const pick = isHardTurn ? Math.floor(seq / 3) : seq;
  const { kind, title, goal, dustReward, xpReward, grantsLootCache } = free[pick % free.length] ?? pool[pick % pool.length];
  const share = isHardTurn ? XP_SHARE.hard : grantsLootCache ? XP_SHARE.big : XP_SHARE.job;
  return {
    id: `bounty-${seq + 10}`,
    kind,
    title,
    goal,
    dustReward,
    xpReward: Math.max(xpReward, Math.round(xpForLevel(level) * share)),
    grantsLootCache,
    progress: 0,
    claimed: false,
    ...(isHardTurn ? { hard: true } : {}),
  };
}

export function replaceClaimedBounty(
  bounties: readonly BountyEntry[],
  bountyId: string,
  cycleSeq: number,
  seeker: JobSeeker = NEWCOMER,
): { bounties: BountyEntry[]; nextSeq: number; claimed: BountyEntry | null } {
  const target = bounties.find((b) => b.id === bountyId);
  if (!target || target.progress < target.goal) return { bounties: [...bounties], nextSeq: cycleSeq, claimed: null };
  const fresh = dealJob(bounties.filter((b) => b !== target), cycleSeq, seeker);
  return { bounties: bounties.map((b) => (b === target ? fresh : b)), nextSeq: cycleSeq + 1, claimed: target };
}

/** Hands an unfinished job back for another one. Costs nothing but the work already done on it. */
export function swapBounty(
  bounties: readonly BountyEntry[],
  bountyId: string,
  cycleSeq: number,
  seeker: JobSeeker,
): { bounties: BountyEntry[]; nextSeq: number } {
  const target = bounties.find((b) => b.id === bountyId);
  if (!target || target.progress >= target.goal) return { bounties: [...bounties], nextSeq: cycleSeq };
  // Counting the one handed back as still up, so it cannot come straight back
  const fresh = dealJob(bounties, cycleSeq, seeker);
  return { bounties: bounties.map((b) => (b === target ? fresh : b)), nextSeq: cycleSeq + 1 };
}

/** Somebody the camp trusts gets more to choose from. */
export function fillBoard(bounties: readonly BountyEntry[], cycleSeq: number, seeker: JobSeeker): { bounties: BountyEntry[]; nextSeq: number } {
  const full = [...bounties];
  let seq = cycleSeq;
  while (full.length < getJobCount(seeker.standing)) full.push(dealJob(full, seq++, seeker));
  return { bounties: full, nextSeq: seq };
}

const KINDS: readonly string[] = [...Object.values(BOUNTY_POOLS).flat(), ...ANYWHERE].map((t) => t.kind);

/** Drops anything a damaged save claims is a job. */
export function cleanBounties(raw: unknown, fallback: BountyEntry[]): BountyEntry[] {
  if (!Array.isArray(raw)) return fallback;
  const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  const clean = (raw as Array<Partial<BountyEntry> | null>).filter(
    (b): b is BountyEntry => !!b && typeof b.id === 'string' && typeof b.title === 'string' && KINDS.includes(b.kind ?? '') && [b.goal, b.progress, b.dustReward, b.xpReward].every(isCount),
  );
  return clean.length > 0 ? clean.slice(0, 6) : fallback;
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
