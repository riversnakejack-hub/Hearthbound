import { createGiantState } from './giants';
import { createVowState } from './vows';
import { createStallState } from './stall';
import { createPowerBook } from './powerBook';
import { createCampState } from './campLife';
import { createDeedState } from './deeds';
import { createDefaultDyeState } from './dyes';
import { createHintState } from './hints';
import { createDefaultHousingState } from './housing';
import { createDefaultJokeLevelState } from './jokeLevel';
import { createDefaultSnailMountState } from './mount';
import { createStarterWeapon } from '../data/items';
import { createDefaultCampUpgrades, createDefaultCodex, createInitialBounties } from './bounties';
import { parseRpgSaveWithZod } from './saveSchema';
import { createClassQuestState } from './classQuests';
import { createStoryQuestState } from './storyQuests';
import { createDailyState } from './daily';
import { createHarborState } from './harbor';
import { createPetState } from './pets';
import { createTripState } from './trips';
import type { PersistentRpgState } from './types';

const STORAGE_KEY = 'hearthbound.save.v2';

export function createDefaultSaveState(): PersistentRpgState {
  return {
    version: 2,
    activeAct: 1,
    classId: 'hearth_warden',
    worldTier: 'cozy',
    level: 1,
    xp: 0,
    hearthDust: 15,
    sunkenBrass: 0,
    sunAmber: 0,
    driftBottlesOpened: [],
    keepsakes: 0,
    runesOwned: {},
    activeTea: 'pine_classic',
    equipped: {
      weapon: createStarterWeapon(),
      helm: null,
      chest: null,
      boots: null,
      trinket: null,
    },
    bag: [],
    stash: [],
    lockedItemIds: [],
    chestKeys: { brass: 0, royal: 0 },
    hints: createHintState(true),
    showEpicLooks: true,
    transmog: {},
    dyes: createDefaultDyeState(),
    housing: createDefaultHousingState(),
    snailMount: createDefaultSnailMountState(),
    jokeLevel: createDefaultJokeLevelState(),
    deepKettle: { bestFloor: 0, totalFloorsCleared: 0 },
    bossEpicPity: 0,
    powerBook: createPowerBook(),
    flask: 'sips',
    favors: { helped: {} },
    trips: createTripState(),
    harbor: createHarborState(),
    vows: createVowState(),
    giants: createGiantState(),
    sights: [],
    potRecipes: [],
    stall: createStallState(),
    pets: createPetState(),
    daily: createDailyState(),
    nightfallMode: false,
    nightfallKills: 0,
    starsCaught: 0,
    bossRushBests: {},
    camp: createCampState(),
    treasureMaps: {},
    talents: {},
    talentsByClass: {
      hearth_warden: {},
      ember_pyromancer: {},
      ironbark_knight: {},
    },
    spellMorphs: {},
    campUpgrades: createDefaultCampUpgrades(),
    bounties: createInitialBounties(),
    bountyCycleSeq: 1,
    codex: createDefaultCodex(),
    deeds: createDeedState(),
    totalKills: 0,
    bossKills: 0,
    runsCleared: 0,
    act1Completed: false,
    act1FinaleSeen: false,
    act2Completed: false,
    act2FinaleSeen: false,
    act3Completed: false,
    act3FinaleSeen: false,
    foundWaystones: [],
    storyQuests: createStoryQuestState(),
    classQuests: createClassQuestState(),
    lootFilter: 'off',
    loadouts: [],
  };
}

export function loadRpgState(): PersistentRpgState {
  if (typeof window === 'undefined') return createDefaultSaveState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSaveState();
    const defaults = createDefaultSaveState();
    return parseRpgSaveWithZod(JSON.parse(raw), defaults) ?? defaults;
  } catch {
    return createDefaultSaveState();
  }
}

export function saveRpgState(state: PersistentRpgState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function clearRpgState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
}
