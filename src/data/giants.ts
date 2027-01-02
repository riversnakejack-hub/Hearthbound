import type { ActId, MobKind } from '../sim/types';

export interface GiantDef {
  id: string;
  name: string;
  kind: MobKind;
  act: ActId;
  quip: string;
  /** Said once it lies down. */
  farewell: string;
}

/** Far too big for the woods, and in no hurry. One at a time walks the acts, and waits until somebody finds it. */
export const GIANTS: readonly GiantDef[] = [
  { id: 'grandmother_bramble', name: 'Grandmother Bramble', kind: 'bramble_boar', act: 1, quip: 'Every boar in this wood owes her a birthday card', farewell: 'She sits down, sighs, and a small grove sits down with her.' },
  { id: 'old_milestone', name: 'Old Milestone', kind: 'moss_golem', act: 2, quip: 'Travelers used to measure the road by him. Then he moved', farewell: 'He settles by the road and is a milestone again. It is the wrong mile.' },
  { id: 'walking_reef', name: 'The Walking Reef', kind: 'coral_hermit_crab', act: 3, quip: 'Three maps show it as an island. All three are right, sometimes', farewell: 'It tucks itself in. By evening gulls are nesting on it.' },
  { id: 'hill_that_hops', name: 'The Hill That Hops', kind: 'moss_slime', act: 1, quip: 'Somebody built a shed on it once. They still miss the shed', farewell: 'It spreads out flat and hums. There is a shed inside.' },
  { id: 'lost_clocktower', name: 'The Lost Clocktower', kind: 'tide_clock_automaton', act: 2, quip: 'Walked off at noon eleven years ago. Insists it is still noon', farewell: 'It strikes twelve, content, and stands still.' },
  { id: 'grandfather_tangle', name: 'Grandfather Tangle', kind: 'kelp_automaton', act: 3, quip: 'Went out to fetch the tide in and forgot which way', farewell: 'The tide comes to fetch him instead.' },
];
export const GIANT_GIFT = { keepsakes: 2, dust: 45, pieces: 2 };
export const GIANT_EVENT = 'giant';
/** It sees the hero over the trees, so it only gives up on somebody who really leaves. */
export const GIANT_GIVES_UP_AT = 900;
/** Nobody below this level meets one. */
export const GIANT_MIN_LEVEL = 6;
