import { FAVOR_GATE_FOES } from '../data/favors';
import { ACT3_DRIFT_BOTTLES } from './act3World';
import { isPartOfRun } from './quest';
import type { Act1QuestState, MobEntity } from './types';

export const ACT3_LENS_BOSS_IDS = [
  'captain-clackclaw',
  'lighthouse-wisp',
  'tideglass-kraken',
] as const;

export const OLD_BARNACLE_KING_ID = 'old-barnacle-king';

/** Regular foes to defeat each run, anywhere in Act 3, before the Lighthouse Gate opens (besides the three lenses). */
export const LIGHTHOUSE_REQUIRED_KILLS = 45;

export function computeAct3QuestState(params: {
  waystoneLit: boolean;
  mobs: readonly MobEntity[];
  act3AlreadyCompleted: boolean;
  /** Small favors done on this run. Each is worth a few foes. */
  favorsDone?: number;
  bottlesOpened: number;
}): Act1QuestState {
  const { waystoneLit, mobs, act3AlreadyCompleted, bottlesOpened } = params;
  const lensesClaimed = ACT3_LENS_BOSS_IDS.filter((id) => mobs.find((entry) => entry.id === id)?.alive === false).length;
  const barnacleKingDefeated = mobs.find((m) => m.id === OLD_BARNACLE_KING_ID)?.alive === false;
  const slain = mobs.filter((m) => m.tier === 'normal' && !m.isDummy && isPartOfRun(m) && !m.alive).length;
  const gateKills = Math.min(slain + (params.favorsDone ?? 0) * FAVOR_GATE_FOES, LIGHTHOUSE_REQUIRED_KILLS);
  const gateReady = barnacleKingDefeated || (lensesClaimed >= ACT3_LENS_BOSS_IDS.length && gateKills >= LIGHTHOUSE_REQUIRED_KILLS);
  const gateUnsealed = gateReady;

  const shared = {
    waystoneLit,
    miniBossesSlain: lensesClaimed,
    miniBossesRequired: ACT3_LENS_BOSS_IDS.length,
    gateUnsealed,
    gateReady,
    gateKills,
    gateKillsRequired: LIGHTHOUSE_REQUIRED_KILLS,
    marcusDefeated: barnacleKingDefeated,
  };

  if (barnacleKingDefeated) {
    return {
      ...shared,
      step: 4,
      title: 'Act 3 Complete!',
      objective: 'The Great Lighthouse shines again! Farm coastal relics, open low-tide bottles, or start a New Run.',
    };
  }

  if (!waystoneLit && !act3AlreadyCompleted) {
    return {
      ...shared,
      step: 1,
      title: 'Act 3 · Step 1 / 3',
      objective: 'Light the Sunlit Driftwood Piers Waystone (NE from Lanternkeep Harbor)',
    };
  }

  if (!gateUnsealed) {
    const totalBottles = ACT3_DRIFT_BOTTLES.length;
    const clampedBottles = Math.max(0, Math.min(totalBottles, bottlesOpened));
    const bottleHint =
      clampedBottles < totalBottles
        ? ` · Drift Bottles ${clampedBottles}/${totalBottles}`
        : ' · All Drift Bottles Read!';
    return {
      ...shared,
      step: 2,
      title: 'Act 3 · Step 2 / 3',
      objective: `Unseal the Lighthouse Gate: ${lensesClaimed}/${ACT3_LENS_BOSS_IDS.length} Lighthouse Lenses · ${gateKills}/${LIGHTHOUSE_REQUIRED_KILLS} foes${bottleHint}`,
    };
  }

  return {
    ...shared,
    step: 3,
    title: 'Act 3 · Final Step 3 / 3',
    objective: 'Enter The Great Lighthouse (East) & dethrone ☠ Old Barnacle King!',
  };
}
