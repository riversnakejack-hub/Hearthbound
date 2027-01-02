import { FAVOR_GATE_FOES } from '../data/favors';
import { isPartOfRun } from './quest';
import { ADMIRAL_ID } from './admiral';
import type { Act1QuestState, MobEntity } from './types';

export const ACT2_SEAL_BOSS_IDS = [
  'clockwork-mosskeeper',
  'mire-lantern-frog',
  'archivist-veyra',
] as const;

/** Regular foes to defeat each run, anywhere in Act 2, before the Belfry Gate opens (besides the three seals). */
export const BELFRY_REQUIRED_KILLS = 45;

export function computeAct2QuestState(params: {
  waystoneLit: boolean;
  mobs: readonly MobEntity[];
  act2AlreadyCompleted: boolean;
  /** Small favors done on this run. Each is worth a few foes. */
  favorsDone?: number;
  floodgatesOpened: number;
}): Act1QuestState {
  const { waystoneLit, mobs, act2AlreadyCompleted, floodgatesOpened } = params;
  const sealsClaimed = ACT2_SEAL_BOSS_IDS.filter((id) => mobs.find((entry) => entry.id === id)?.alive === false).length;
  const bellkeeperDefeated = mobs.find((m) => m.id === 'bellkeeper-sentinel')?.alive === false;
  const slain = mobs.filter((m) => m.tier === 'normal' && !m.isDummy && isPartOfRun(m) && !m.alive).length;
  const gateKills = Math.min(slain + (params.favorsDone ?? 0) * FAVOR_GATE_FOES, BELFRY_REQUIRED_KILLS);
  const admiral = mobs.find((m) => m.id === ADMIRAL_ID);
  // He only wakes for a hero who has earned passage, so a beaten Admiral means the gate was already won
  const gateReady = admiral?.alive === false || (sealsClaimed >= ACT2_SEAL_BOSS_IDS.length && gateKills >= BELFRY_REQUIRED_KILLS);
  const gateUnsealed = bellkeeperDefeated || (gateReady && !admiral?.alive);
  const shared = {
    waystoneLit,
    miniBossesSlain: sealsClaimed,
    miniBossesRequired: ACT2_SEAL_BOSS_IDS.length,
    gateUnsealed,
    gateReady: gateReady || gateUnsealed,
    gateKills,
    gateKillsRequired: BELFRY_REQUIRED_KILLS,
    marcusDefeated: bellkeeperDefeated,
  };

  if (bellkeeperDefeated) {
    return {
      ...shared,
      step: 4,
      title: 'Act 2 Complete!',
      objective: 'Bellkeeper silenced! Farm Sunken Brass, Runes, or unlock The Barnacle Vault!',
    };
  }

  if (!waystoneLit && !act2AlreadyCompleted) {
    return {
      ...shared,
      step: 1,
      title: 'Act 2 · Step 1 / 3',
      objective: 'Light the Drowned Causeway Waystone (NE from The Dry Pier)',
    };
  }

  if (!gateUnsealed) {
    const vaultHint = floodgatesOpened < 2 ? ` · Floodgates ${floodgatesOpened}/2` : ' · Barnacle Vault Open!';
    return {
      ...shared,
      step: 2,
      title: 'Act 2 · Step 2 / 3',
      objective: !gateReady
        ? `Open the Belfry Gate: ${sealsClaimed}/${ACT2_SEAL_BOSS_IDS.length} Bell Seals · ${gateKills}/${BELFRY_REQUIRED_KILLS} foes${vaultHint}`
        : admiral?.dormant
          ? 'Open the Belfry Gate (East)'
          : 'Beat Admiral Billowbeak to open the Belfry Gate!',
    };
  }

  return {
    ...shared,
    step: 3,
    title: 'Act 2 · Final Step 3 / 3',
    objective: 'Enter The Sunken Belfry (East) & silence ☠ Bellkeeper Sentinel!',
  };
}
