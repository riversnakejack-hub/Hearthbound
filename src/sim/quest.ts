import { FAVOR_GATE_FOES } from '../data/favors';
import { HONEY_BADGER_ID } from './badger';
import type { Act1QuestState, ActId, MobEntity } from './types';

export const BRAMBLE_MINIBOSS_IDS = ['elder-moss-slime', 'thornback-matriarch'] as const;

/** Regular foes to defeat each run, anywhere in Act 1, before the Serpent Gate opens (besides both shards). */
export const GATE_REQUIRED_KILLS = 30;

/**
 * Foes that were there when the run began. Shrine waves, boss helpers and surprises come and go,
 * and none of them are there any more after a reload, so counting them would make the numbers jump.
 */
export const isPartOfRun = (mob: Pick<MobEntity, 'isDummy' | 'isSummon' | 'isWave' | 'eventId'>): boolean =>
  !mob.isDummy && !mob.isSummon && !mob.isWave && !mob.eventId;

export function computeAct1QuestState(params: {
  waystoneLit: boolean;
  mobs: readonly MobEntity[];
  act1AlreadyCompleted: boolean;
  /** Small favors done on this run. Each is worth a few foes. */
  favorsDone?: number;
}): Act1QuestState {
  const { waystoneLit, mobs, act1AlreadyCompleted } = params;
  const miniBossesSlain = BRAMBLE_MINIBOSS_IDS.filter((id) => {
    const mob = mobs.find((m) => m.id === id);
    return mob ? !mob.alive : false;
  }).length;
  const marcus = mobs.find((m) => m.id === 'marcus-de-rattlesnake');
  const marcusDefeated = marcus ? !marcus.alive : false;
  const slain = mobs.filter((m) => m.tier === 'normal' && isPartOfRun(m) && !m.alive).length;
  const gateKills = Math.min(slain + (params.favorsDone ?? 0) * FAVOR_GATE_FOES, GATE_REQUIRED_KILLS);
  const badger = mobs.find((m) => m.id === HONEY_BADGER_ID);
  // She only wakes for a hero who has earned passage, so a beaten badger means the gate was already won
  const gateReady =
    badger?.alive === false || (miniBossesSlain >= BRAMBLE_MINIBOSS_IDS.length && gateKills >= GATE_REQUIRED_KILLS);
  const gateUnsealed = gateReady && !badger?.alive;
  const gate = { gateReady, gateKills, gateKillsRequired: GATE_REQUIRED_KILLS };

  if (marcusDefeated) {
    return {
      ...gate,
      step: 4,
      waystoneLit,
      miniBossesSlain,
      miniBossesRequired: BRAMBLE_MINIBOSS_IDS.length,
      gateUnsealed: true,
      marcusDefeated: true,
      title: 'Act 1 Complete!',
      objective: 'Marcus silenced! Farm loot, do jobs for the camp, or click ↻ New Run.',
    };
  }

  if (!waystoneLit && !act1AlreadyCompleted) {
    return {
      ...gate,
      step: 1,
      waystoneLit: false,
      miniBossesSlain,
      miniBossesRequired: BRAMBLE_MINIBOSS_IDS.length,
      gateUnsealed,
      marcusDefeated: false,
      title: 'Act 1 · Step 1 / 3',
      objective: 'Light the Outskirts Waystone (NE in Lantern Outskirts)',
    };
  }

  if (!gateUnsealed) {
    return {
      ...gate,
      step: 2,
      waystoneLit,
      miniBossesSlain,
      miniBossesRequired: BRAMBLE_MINIBOSS_IDS.length,
      gateUnsealed: false,
      marcusDefeated: false,
      title: 'Act 1 · Step 2 / 3',
      objective: gateReady
        ? badger?.dormant
          ? 'Open the Serpent Gate (East)'
          : 'Beat the Honey Badger to open the Serpent Gate!'
        : `Open the Serpent Gate: ${miniBossesSlain}/${BRAMBLE_MINIBOSS_IDS.length} Hearth Shards · ${gateKills}/${GATE_REQUIRED_KILLS} foes`,
    };
  }

  return {
    ...gate,
    step: 3,
    waystoneLit,
    miniBossesSlain,
    miniBossesRequired: BRAMBLE_MINIBOSS_IDS.length,
    gateUnsealed: true,
    marcusDefeated: false,
    title: 'Act 1 · Final Step 3 / 3',
    objective: "Enter Marcus's Sunken Sanctum (East) & silence ☠ Marcus!",
  };
}

/** What still holds the act's gate shut, in the player's words. */
export function describeGateNeeds(
  quest: Pick<Act1QuestState, 'miniBossesSlain' | 'miniBossesRequired' | 'gateKills' | 'gateKillsRequired'>,
  act: ActId = 1,
): string {
  const needs: string[] = [];
  if (quest.miniBossesSlain < quest.miniBossesRequired) {
    needs.push(`claim ${act === 3 ? 'all three Lighthouse Lenses' : act === 2 ? 'all three Bell Seals' : 'both Hearth Shards'} (${quest.miniBossesSlain}/${quest.miniBossesRequired})`);
  }
  if (quest.gateKills < quest.gateKillsRequired) {
    needs.push(`defeat more foes (${quest.gateKills}/${quest.gateKillsRequired})`);
  }
  return needs.length > 0 ? needs.join(' and ') : 'open the gate itself first (press E beside it)';
}
