import type { TalentDefinition, TalentId } from '../sim/types';

/** Talents with a picture of their own in `public/assets/icons/talents/<id>.svg`. One that is not here borrows a spell's. */
export const TALENT_PICTURES: ReadonlySet<TalentId> = new Set<TalentId>([
  'ember_kindling', 'ember_searing_edge', 'ember_hearthfire_fury', 'briar_swift_roots',
  'briar_overgrowth', 'briar_bloom_surge', 'lantern_warm_cloak', 'lantern_treasure_sense',
  'lantern_hearth_grace', 'warden_capstone_hearthlord', 'ember_echoing_embers', 'briar_clinging_roots',
  'lantern_lingering_light', 'warden_capstone_briarheart', 'warden_capstone_last_light', 'warden_third_charm',
  'warden_leaping_bolt', 'warden_second_spring', 'warden_warm_hands', 'warden_straight_beam',
  'pyro_spark_focus', 'pyro_ember_crit', 'pyro_wildfire_crown', 'pyro_quick_cast',
  'pyro_wide_mortar', 'pyro_scorched_earth', 'pyro_warm_mantle', 'pyro_ash_scavenger',
  'pyro_soothing_ember', 'pyro_capstone_solar_bell', 'pyro_ember_trail', 'pyro_lingering_coals',
  'pyro_ashen_step', 'pyro_capstone_twin_phoenix', 'pyro_capstone_phoenix_heart', 'pyro_hot_streak',
  'pyro_rolling_fireball', 'pyro_tinderbox', 'pyro_restless_coals', 'pyro_warm_draught',
  'knight_heavy_oak', 'knight_crushing_blows', 'knight_oak_champion', 'knight_briar_tempo',
  'knight_whirl_reach', 'knight_iron_tempest', 'knight_hearty_plate', 'knight_relic_hunter',
  'knight_unyielding_bulwark', 'knight_capstone_aegis_titan', 'knight_hammer_rhythm', 'knight_dragging_briars',
  'knight_guarded_stance', 'knight_capstone_endless_whirl', 'knight_capstone_unbroken_oath', 'knight_follow_through',
  'knight_shield_toss', 'knight_thorn_coat', 'knight_bastion_leap', 'knight_long_grudge',
  'warden_shared_star', 'warden_flower_bed', 'warden_kept_light', 'pyro_fan_flames',
  'pyro_meteor_rain', 'pyro_phoenix_feather', 'knight_timber', 'knight_loose_thorns',
  'knight_return_post',
]);

export const getTalentIcon = (talent: Pick<TalentDefinition, 'id' | 'icon'>): string =>
  TALENT_PICTURES.has(talent.id) ? `/assets/icons/talents/${talent.id}.svg` : talent.icon;
