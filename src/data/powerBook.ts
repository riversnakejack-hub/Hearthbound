import type { MobKind } from '../sim/types';

/** Which named epics (keys in `items.ts`) each boss can leave behind. The drop, the bar and the page all read this. */
export const BOSS_EPICS: Partial<Record<MobKind, readonly string[]>> = {
  grumble_bear: ['grumblepaw_helm'],
  elder_bramble_slime: ['bramblecrown_signet'],
  honey_badger: ['badger_burrow_boots'],
  hollow_stalker: ['eclipse_lantern_band'],
  mouse_baron: ['crumb_baker_crown'],
  marcus_rattlesnake: ['marcus_golden_rattle', 'marcus_fangblade'],
  clockwork_mosskeeper: ['clockwork_gear_helm'],
  mire_lantern_frog: ['mirehopper_treads'],
  archivist_veyra: ['veyra_mirror_lantern'],
  prize_pumpkin: ['marrowby_vine_greaves'],
  gilded_dredge_crab: ['dredge_king_carapace'],
  admiral_pelican: ['admiral_brass_tricorne'],
  bellkeeper_sentinel: ['bellkeeper_clapper', 'sunken_stoneguard', 'tideglass_band'],
  captain_clackclaw: ['clackclaw_reefbreaker'],
  lighthouse_wisp: ['lighthouse_prism_mantle'],
  tideglass_kraken: ['kraken_ink_greaves'],
  old_barnacle_king: ['barnacle_king_crown'],
};

/** Epics any foe of an act can drop. A full bar at the act's last boss may be spent on one of these as well. */
export const WANDERING_EPICS: Partial<Record<MobKind, readonly string[]>> = {
  marcus_rattlesnake: ['lantern_heart_blade', 'boarhide_hearthcloak'],
  bellkeeper_sentinel: ['chimebell_focus'],
  old_barnacle_king: ['tideglass_charm', 'harborlight_boots'],
};

/** Points for a win without the boss's epic, by world tier. A full bar lets the hero pick. 8, 6 or 4 wins. */
export const MARKS_PER_WIN = { cozy: 3, adventurer: 4, heroic: 6 } as const;
export const MARKS_FULL = 24;
