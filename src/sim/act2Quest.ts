import type { Act1QuestState, MobEntity } from './types';

export const ACT2_SEAL_BOSS_IDS = [
  'clockwork-mosskeeper',
  'mire-lantern-frog',
  'archivist-veyra',
] as const;

export function computeAct2QuestState(params: {
  waystoneLit: boolean;
  mobs: readonly MobEntity[];
  act2AlreadyCompleted: boolean;
  floodgatesOpened: number;
}): Act1QuestState {
  const { waystoneLit, mobs, act2AlreadyCompleted, floodgatesOpened } = params;
  const sealsClaimed = ACT2_SEAL_BOSS_IDS.filter((id) => {
    const m = mobs.find((entry) => entry.id === id);
    return m ? !m.alive : false;
  }).length;
  const bellkeeper = mobs.find((m) => m.id === 'bellkeeper-sentinel');
  const bellkeeperDefeated = bellkeeper ? !bellkeeper.alive : false;
  const gateUnsealed = act2AlreadyCompleted || sealsClaimed >= ACT2_SEAL_BOSS_IDS.length;

  if (bellkeeperDefeated) {
    return {
      step: 4,
      waystoneLit,
      miniBossesSlain: sealsClaimed,
      miniBossesRequired: ACT2_SEAL_BOSS_IDS.length,
      gateUnsealed: true,
      gateReady: true,
      gateKills: 0,
      gateKillsRequired: 0,
      marcusDefeated: true,
      title: 'Act 2 Complete!',
      objective: 'Bellkeeper silenced! Farm Sunken Brass, Runes, or unlock The Barnacle Vault!',
    };
  }

  if (!waystoneLit && !act2AlreadyCompleted) {
    return {
      step: 1,
      waystoneLit: false,
      miniBossesSlain: sealsClaimed,
      miniBossesRequired: ACT2_SEAL_BOSS_IDS.length,
      gateUnsealed,
      gateReady: false,
      gateKills: 0,
      gateKillsRequired: 0,
      marcusDefeated: false,
      title: 'Act 2 · Step 1 / 3',
      objective: 'Light the Drowned Causeway Waystone (NE from The Dry Pier)',
    };
  }

  if (!gateUnsealed) {
    const fgHint = floodgatesOpened < 2 ? ` · Floodgates ${floodgatesOpened}/2` : ' · Barnacle Vault Open!';
    return {
      step: 2,
      waystoneLit,
      miniBossesSlain: sealsClaimed,
      miniBossesRequired: ACT2_SEAL_BOSS_IDS.length,
      gateUnsealed: false,
      gateReady: false,
      gateKills: 0,
      gateKillsRequired: 0,
      marcusDefeated: false,
      title: 'Act 2 · Step 2 / 3',
      objective: `Claim 3 Bell Seals: Cistern, Grotto & Scriptorium (${sealsClaimed}/3)${fgHint}`,
    };
  }

  return {
    step: 3,
    waystoneLit,
    miniBossesSlain: sealsClaimed,
    miniBossesRequired: ACT2_SEAL_BOSS_IDS.length,
    gateUnsealed: true,
    gateReady: true,
    gateKills: 0,
    gateKillsRequired: 0,
    marcusDefeated: false,
    title: 'Act 2 · Final Step 3 / 3',
    objective: 'Enter The Sunken Belfry (East) & silence ☠ Bellkeeper Sentinel!',
  };
}
