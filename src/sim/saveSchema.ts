import { cleanFellTo } from './fallLesson';
import { cleanMapScrolls } from './mapScrolls';
import { cleanPotRecipes } from './potRecipes';
import { cleanSights } from './sights';
import { cleanGiants } from './giants';
import { cleanVows } from './vows';
import { cleanStall } from './stall';
import { sanitizeDeeds } from './deeds';
import { sanitizeDyeState } from './dyes';
import { cleanBossBook } from './collection';
import { cleanBounties, getWelcomeKeepsakes } from './bounties';
import { sanitizeCamp } from './campLife';
import { sanitizeHints } from './hints';
import { sanitizeHousingState } from './housing';
import { sanitizeJokeLevelState } from './jokeLevel';
import { sanitizeBuildLoadouts, sanitizeLootFilterMode } from './loadouts';
import { sanitizeSnailMountState } from './mount';
import { z } from 'zod';
import { getWelcomeKeys, sanitizeKeys } from './chests';
import { xpForLevel } from './combat';
import { sanitizeRunSnapshot } from './runSnapshot';
import { sanitizeStoryQuests } from './storyQuests';
import { sanitizeClassQuests } from './classQuests';
import { sanitizeBossRushBests } from './bossRush';
import { refundTalentsIfOutdated } from './talents';
import { cleanDaily } from './daily';
import { cleanFavors } from './favors';
import { cleanHarbor } from './harbor';
import { cleanPets } from './pets';
import { cleanTrips } from './trips';
import { cleanFlask } from './flask';
import { cleanPowerBook } from './powerBook';
import { sanitizeTreasureMaps } from './treasure';
import { sanitizeTransmog } from './transmog';
import { sanitizeDeepKettle } from './deepKettle';
import { sanitizeWaystones } from './waystones';
import type {
  ActId,
  ClassId,
  EquipmentMap,
  GearItem,
  PersistentRpgState,
  TalentAllocations,
  TeaId,
  WorldTier,
} from './types';

const GearSlotSchema = z.enum(['weapon', 'helm', 'chest', 'boots', 'trinket']);
const RaritySchema = z.enum(['common', 'uncommon', 'rare', 'epic']);

const GearItemSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    slot: GearSlotSchema,
    rarity: RaritySchema,
    itemLevel: z.number().finite().min(1),
    icon: z.string(),
    stats: z.record(z.string(), z.number().finite()),
  })
  .passthrough();

const RawSaveSchema = z
  .object({
    version: z.literal(2),
    activeAct: z.union([z.literal(1), z.literal(2), z.literal(3)]).optional(),
    classId: z.string().optional(),
    worldTier: z.string().optional(),
    level: z.unknown().optional(),
    xp: z.unknown().optional(),
    hearthDust: z.unknown().optional(),
    sunkenBrass: z.unknown().optional(),
    sunAmber: z.unknown().optional(),
    driftBottlesOpened: z.unknown().optional(),
    runesOwned: z.record(z.string(), z.number().finite()).optional(),
    activeTea: z.string().optional(),
    equipped: z.record(z.string(), z.unknown()),
    bag: z.unknown().optional(),
    stash: z.unknown().optional(),
    lockedItemIds: z.unknown().optional(),
    chestKeys: z.unknown().optional(),
    hints: z.unknown().optional(),
    deeds: z.unknown().optional(),
    showEpicLooks: z.unknown().optional(),
    transmog: z.unknown().optional(),
    dyes: z.unknown().optional(),
    housing: z.unknown().optional(),
    snailMount: z.unknown().optional(),
    jokeLevel: z.unknown().optional(),
    deepKettle: z.unknown().optional(),
    bossEpicPity: z.unknown().optional(),
    powerBook: z.unknown().optional(),
    flask: z.unknown().optional(),
    favors: z.unknown().optional(),
    trips: z.unknown().optional(),
    harbor: z.unknown().optional(),
    vows: z.unknown().optional(),
    stall: z.unknown().optional(),
    giants: z.unknown().optional(),
    sights: z.unknown().optional(),
    potRecipes: z.unknown().optional(),
    mapScrolls: z.unknown().optional(),
    pets: z.unknown().optional(),
    daily: z.unknown().optional(),
    nightfallMode: z.unknown().optional(),
    nightfallKills: z.unknown().optional(),
    starsCaught: z.unknown().optional(),
    bossRushBests: z.unknown().optional(),
    keepsakes: z.unknown().optional(),
    camp: z.unknown().optional(),
    treasureMaps: z.unknown().optional(),
    talents: z.record(z.string(), z.number().finite()).optional(),
    talentsByClass: z.record(z.string(), z.record(z.string(), z.number().finite())).optional(),
    spellMorphs: z.record(z.string(), z.enum(['a', 'b', 'c'])).optional(),
    campUpgrades: z.record(z.string(), z.number().finite()).optional(),
    bounties: z.unknown().optional(),
    bountyCycleSeq: z.unknown().optional(),
    codex: z
      .object({
        killsByKind: z.record(z.string(), z.number().finite()).optional(),
        discoveredEpics: z.unknown().optional(),
        namedElites: z.unknown().optional(),
        foundRelics: z.unknown().optional(),
        metFoes: z.unknown().optional(),
        lessons: z.unknown().optional(),
        chaptersClaimed: z.unknown().optional(),
      })
      .passthrough()
      .optional(),
    totalKills: z.unknown().optional(),
    bossKills: z.unknown().optional(),
    runsCleared: z.unknown().optional(),
    act1Completed: z.unknown().optional(),
    act1FinaleSeen: z.unknown().optional(),
    act2Completed: z.unknown().optional(),
    act2FinaleSeen: z.unknown().optional(),
    act3Completed: z.unknown().optional(),
    act3FinaleSeen: z.unknown().optional(),
    foundWaystones: z.unknown().optional(),
    storyQuests: z.unknown().optional(),
    classQuests: z.unknown().optional(),
    run: z.unknown().optional(),
  })
  .passthrough();

function cleanNonNegInt(val: unknown, fallback: number, min = 0): number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min ? Math.floor(val) : fallback;
}

function cleanGearArray(raw: unknown): GearItem[] {
  if (!Array.isArray(raw)) return [];
  const out: GearItem[] = [];
  for (const entry of raw) {
    const parsed = GearItemSchema.safeParse(entry);
    if (parsed.success) out.push(parsed.data as GearItem);
  }
  return out;
}

function cleanGearOrNull(raw: unknown): GearItem | null {
  if (!raw) return null;
  const parsed = GearItemSchema.safeParse(raw);
  return parsed.success ? (parsed.data as GearItem) : null;
}

const VALID_TEAS = new Set<TeaId>(['pine_classic', 'misty_mint', 'spiced_cider', 'starlight_chamomile']);

/**
 * Validates and migrates raw JSON save data using Zod without ever wiping valid hero progress.
 * Returns null if the blob is structurally invalid (version mismatch or missing equipped map).
 */
function cleanStrings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

export function parseRpgSaveWithZod(rawJson: unknown, defaults: PersistentRpgState): PersistentRpgState | null {
  const result = RawSaveSchema.safeParse(rawJson);
  if (!result.success) return null;

  const parsed = result.data;
  const classId: ClassId =
    parsed.classId === 'ember_pyromancer' || parsed.classId === 'ironbark_knight'
      ? parsed.classId
      : 'hearth_warden';

  const worldTier: WorldTier =
    parsed.worldTier === 'adventurer' || parsed.worldTier === 'heroic' ? parsed.worldTier : 'cozy';

  const activeAct: ActId = parsed.activeAct === 3 ? 3 : parsed.activeAct === 2 ? 2 : 1;

  const migratedByClass: Record<ClassId, TalentAllocations> = {
    hearth_warden: parsed.talentsByClass?.hearth_warden ?? parsed.talents ?? {},
    ember_pyromancer: parsed.talentsByClass?.ember_pyromancer ?? {},
    ironbark_knight: parsed.talentsByClass?.ironbark_knight ?? {},
  };

  const level = cleanNonNegInt(parsed.level, defaults.level, 1);
  const progress = {
    level,
    act1Completed: Boolean(parsed.act1Completed),
    act2Completed: Boolean(parsed.act2Completed),
    act3Completed: Boolean(parsed.act3Completed),
  };
  let talentsRefunded = false;
  for (const cls of Object.keys(migratedByClass) as ClassId[]) {
    const kept = refundTalentsIfOutdated(progress, migratedByClass[cls]);
    if (kept !== migratedByClass[cls]) talentsRefunded = true;
    migratedByClass[cls] = kept;
  }

  const activeTea: TeaId =
    typeof parsed.activeTea === 'string' && VALID_TEAS.has(parsed.activeTea as TeaId)
      ? (parsed.activeTea as TeaId)
      : defaults.activeTea;

  const equipped: EquipmentMap = {
    weapon: cleanGearOrNull(parsed.equipped.weapon),
    helm: cleanGearOrNull(parsed.equipped.helm),
    chest: cleanGearOrNull(parsed.equipped.chest),
    boots: cleanGearOrNull(parsed.equipped.boots),
    trinket: cleanGearOrNull(parsed.equipped.trinket),
  };

  const lockedItemIds = Array.isArray(parsed.lockedItemIds)
    ? parsed.lockedItemIds.filter((id): id is string => typeof id === 'string')
    : [];

  const discoveredEpics = cleanStrings(parsed.codex?.discoveredEpics);

  const storyQuests = sanitizeStoryQuests(parsed.storyQuests);

  return {
    ...defaults,
    activeAct,
    classId,
    worldTier,
    level,
    // Levels may need less XP than when this was saved; keep the bar at most nearly full
    xp: Math.min(cleanNonNegInt(parsed.xp, defaults.xp, 0), xpForLevel(level) - 1),
    hearthDust: cleanNonNegInt(parsed.hearthDust, defaults.hearthDust, 0),
    sunkenBrass: cleanNonNegInt(parsed.sunkenBrass, defaults.sunkenBrass, 0),
    sunAmber: cleanNonNegInt(parsed.sunAmber, defaults.sunAmber ?? 0, 0),
    driftBottlesOpened: cleanStrings(parsed.driftBottlesOpened),
    keepsakes:
      parsed.keepsakes === undefined
        ? getWelcomeKeepsakes(cleanNonNegInt(parsed.bossKills, 0, 0))
        : cleanNonNegInt(parsed.keepsakes as number, 0, 0),
    runesOwned: parsed.runesOwned ?? {},
    activeTea,
    equipped,
    bag: cleanGearArray(parsed.bag),
    stash: cleanGearArray(parsed.stash),
    lockedItemIds,
    hints: sanitizeHints(parsed.hints),
    deeds: sanitizeDeeds(parsed.deeds),
    showEpicLooks: parsed.showEpicLooks !== false,
    transmog: sanitizeTransmog(parsed.transmog),
    dyes: sanitizeDyeState(parsed.dyes, progress),
    housing: sanitizeHousingState(parsed.housing, progress),
    snailMount: sanitizeSnailMountState(parsed.snailMount),
    jokeLevel: sanitizeJokeLevelState(parsed.jokeLevel),
    lootFilter: sanitizeLootFilterMode((parsed as Record<string, unknown>).lootFilter),
    loadouts: sanitizeBuildLoadouts((parsed as Record<string, unknown>).loadouts),
    deepKettle: sanitizeDeepKettle(parsed.deepKettle),
    bossEpicPity: cleanNonNegInt(parsed.bossEpicPity, 0, 0),
    powerBook: cleanPowerBook(parsed.powerBook),
    flask: cleanFlask(parsed.flask),
    favors: cleanFavors(parsed.favors),
    trips: cleanTrips(parsed.trips),
    harbor: cleanHarbor(parsed.harbor),
    vows: cleanVows(parsed.vows),
    giants: cleanGiants(parsed.giants),
    sights: cleanSights(parsed.sights),
    potRecipes: cleanPotRecipes(parsed.potRecipes),
    mapScrolls: cleanMapScrolls(parsed.mapScrolls),
    stall: cleanStall(parsed.stall, cleanGearOrNull),
    pets: cleanPets(parsed.pets),
    daily: cleanDaily(parsed.daily),
    nightfallMode: parsed.nightfallMode === true,
    nightfallKills: cleanNonNegInt(parsed.nightfallKills, 0, 0),
    starsCaught: cleanNonNegInt(parsed.starsCaught, 0, 0),
    bossRushBests: sanitizeBossRushBests(parsed.bossRushBests),
    camp: sanitizeCamp(parsed.camp),
    chestKeys: sanitizeKeys(parsed.chestKeys, getWelcomeKeys(progress, storyQuests.done.length)),
    treasureMaps: sanitizeTreasureMaps(parsed.treasureMaps),
    talents: migratedByClass[classId] ?? {},
    talentsByClass: migratedByClass,
    ...(talentsRefunded ? { talentsRefunded } : {}),
    spellMorphs: parsed.spellMorphs ?? {},
    campUpgrades: { ...defaults.campUpgrades, ...(parsed.campUpgrades ?? {}) },
    bounties: cleanBounties(parsed.bounties, defaults.bounties),
    bountyCycleSeq: cleanNonNegInt(parsed.bountyCycleSeq, defaults.bountyCycleSeq, 1),
    codex: {
      killsByKind: parsed.codex?.killsByKind ?? {},
      discoveredEpics,
      namedElites: cleanStrings(parsed.codex?.namedElites),
      foundRelics: cleanStrings(parsed.codex?.foundRelics),
      metFoes: cleanStrings(parsed.codex?.metFoes),
      lessons: cleanStrings(parsed.codex?.lessons),
      chaptersClaimed: cleanStrings(parsed.codex?.chaptersClaimed),
      bossBook: cleanBossBook(parsed.codex?.bossBook),
      fellTo: cleanFellTo(parsed.codex?.fellTo),
    },
    totalKills: cleanNonNegInt(parsed.totalKills, defaults.totalKills, 0),
    bossKills: cleanNonNegInt(parsed.bossKills, defaults.bossKills, 0),
    runsCleared: cleanNonNegInt(parsed.runsCleared, defaults.runsCleared, 0),
    act1Completed: progress.act1Completed,
    act1FinaleSeen: Boolean(parsed.act1FinaleSeen),
    act2Completed: progress.act2Completed,
    act2FinaleSeen: Boolean(parsed.act2FinaleSeen),
    act3Completed: progress.act3Completed,
    act3FinaleSeen: Boolean(parsed.act3FinaleSeen),
    foundWaystones: sanitizeWaystones(parsed.foundWaystones),
    storyQuests,
    classQuests: sanitizeClassQuests(parsed.classQuests),
    run: sanitizeRunSnapshot(parsed.run, worldTier),
  };
}
