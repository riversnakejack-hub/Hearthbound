import type { GearItem, GearSlot } from '../sim/types';
import { ALL_CHASE_EPICS, SLOT_ICONS } from './items';

/**
 * Gear with a picture of its own in `public/assets/icons/gear/<id>.svg`: an epic by its key, a named rare by its id, a set piece as
 * `<set>_<slot>`. Anything that is not here shows the picture of its slot.
 */
export const GEAR_PICTURES: ReadonlySet<string> = new Set<string>([
  'admiral_brass_tricorne', 'amber_tidecaller_chest', 'amber_tidecaller_helm', 'amber_tidecaller_trinket', 'amber_tidecaller_weapon',
  'badger_burrow_boots', 'barnacle_king_crown', 'bellkeeper_clapper', 'boarhide_hearthcloak', 'bramblecrown_signet', 'chimebell_focus',
  'clackclaw_reefbreaker', 'clockwork_gear_helm', 'crumb_baker_crown', 'dredge_king_carapace', 'drowned_choir_chest', 'drowned_choir_helm',
  'drowned_choir_trinket', 'drowned_choir_weapon', 'eclipse_lantern_band', 'grumblepaw_helm', 'harbor_watch_boots', 'harbor_watch_chest',
  'harbor_watch_helm', 'harbor_watch_weapon', 'harborlight_boots', 'honey_thief_boots', 'honey_thief_chest', 'honey_thief_trinket',
  'honey_thief_weapon', 'knight_breadbasket', 'knight_dropped_anchor', 'knight_ebb_cleaver', 'knight_skillet', 'knight_spinning_top',
  'knight_welcome_mat', 'kraken_ink_greaves', 'lantern_heart_blade', 'lighthouse_prism_mantle', 'marcus_fangblade', 'marcus_golden_rattle',
  'marrowby_vine_greaves', 'mirehopper_treads', 'night_watch_boots', 'night_watch_chest', 'night_watch_helm', 'night_watch_trinket', 'pyro_egg_cosy',
  'pyro_far_harbor', 'pyro_hot_coals', 'pyro_matches', 'pyro_sensible_retreat', 'pyro_singed_nightcap', 'sunday_best_boots', 'sunday_best_helm',
  'sunday_best_trinket', 'sunday_best_weapon', 'sunken_stoneguard', 'tideglass_band', 'tideglass_charm', 'veyra_mirror_lantern', 'warden_last_lamp',
  'warden_long_goodbye', 'warden_slow_kettle', 'warden_star_chart', 'warden_thorn_garden', 'warden_twice_told',
]);

export const getEpicPictureId = (passiveId: string | undefined): string | undefined => ALL_CHASE_EPICS.find((e) => e.passiveId === passiveId)?.key;

export function getGearPictureId(item: Pick<GearItem, 'rarity' | 'passiveId' | 'spellPower' | 'setId' | 'slot'>): string | undefined {
  if (item.rarity === 'epic' && item.passiveId) return getEpicPictureId(item.passiveId);
  if (item.spellPower) return item.spellPower;
  return item.setId && `${item.setId}_${item.slot}`;
}

const getPicture = (id: string | undefined, slot: GearSlot): string => (id && GEAR_PICTURES.has(id) ? `/assets/icons/gear/${id}.svg` : SLOT_ICONS[slot]);

/** Asked for when it is shown, so old saves get new pictures too. */
export const getItemIcon = (item: Pick<GearItem, 'rarity' | 'passiveId' | 'spellPower' | 'setId' | 'slot'>): string => getPicture(getGearPictureId(item), item.slot);
export const getEpicIcon = (epic: { key: string; slot: GearSlot }): string => getPicture(epic.key, epic.slot);
