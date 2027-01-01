import type { Act1QuestState, MobEntity } from './types';

export const BRAMBLE_MINIBOSS_IDS = ['elder-moss-slime', 'thornback-matriarch'] as const;

export function computeAct1QuestState(params: {
  waystoneLit: boolean;
  mobs: readonly MobEntity[];
  act1AlreadyCompleted: boolean;
}): Act1QuestState {
  const { waystoneLit, mobs, act1AlreadyCompleted } = params;
  const miniBossesSlain = BRAMBLE_MINIBOSS_IDS.filter((id) => {
    const mob = mobs.find((m) => m.id === id);
    return mob ? !mob.alive : false;
  }).length;
  const marcus = mobs.find((m) => m.id === 'marcus-de-rattlesnake');
  const marcusDefeated = marcus ? !marcus.alive : false;
  const gateUnsealed = act1AlreadyCompleted || miniBossesSlain >= BRAMBLE_MINIBOSS_IDS.length;

  if (marcusDefeated) {
    return {
      step: 4,
      waystoneLit,
      miniBossesSlain,
      miniBossesRequired: BRAMBLE_MINIBOSS_IDS.length,
      gateUnsealed: true,
      marcusDefeated: true,
      title: 'Act 1 Complete!',
      objective: 'Marcus silenced! Farm loot, claim Bounties, or click ↻ New Run.',
    };
  }

  if (!waystoneLit && !act1AlreadyCompleted) {
    return {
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
      step: 2,
      waystoneLit,
      miniBossesSlain,
      miniBossesRequired: BRAMBLE_MINIBOSS_IDS.length,
      gateUnsealed: false,
      marcusDefeated: false,
      title: 'Act 1 · Step 2 / 3',
      objective: `Clear Mossy Burrow & Thornback Hollow dungeons (${miniBossesSlain}/${BRAMBLE_MINIBOSS_IDS.length} Shards)`,
    };
  }

  return {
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
