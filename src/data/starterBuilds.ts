import type { ClassId, TalentId } from '../sim/types';

export interface StarterBuild {
  id: string;
  name: string;
  /** How it plays, in one line. */
  text: string;
  /** What to learn, most wanted first: a talent and how many points. What is not open yet waits its turn. */
  wants: ReadonlyArray<readonly [TalentId, number]>;
}

/** Ready-made plans for players who would rather play than read 23 talents. */
export const STARTER_BUILDS: Record<ClassId, readonly StarterBuild[]> = {
  hearth_warden: [
    {
      id: 'blade',
      name: 'Burning Blade',
      text: 'Strike and bolt at one foe until it falls. The simplest.',
      wants: [['warden_shared_star', 1], ['warden_capstone_hearthlord', 1], ['ember_kindling', 1], ['ember_searing_edge', 1], ['ember_hearthfire_fury', 1], ['warden_third_charm', 1], ['ember_searing_edge', 2], ['ember_echoing_embers', 1], ['warden_leaping_bolt', 1], ['lantern_warm_cloak', 2], ['ember_kindling', 3], ['ember_echoing_embers', 2], ['briar_swift_roots', 3], ['lantern_warm_cloak', 3]],
    },
    {
      id: 'garden',
      name: 'Thorn Garden',
      text: 'Stand in the middle of a pack and let it bloom.',
      wants: [['warden_flower_bed', 1], ['warden_capstone_briarheart', 1], ['briar_swift_roots', 1], ['briar_overgrowth', 1], ['briar_bloom_surge', 1], ['briar_clinging_roots', 1], ['warden_second_spring', 1], ['lantern_warm_cloak', 2], ['briar_overgrowth', 2], ['briar_swift_roots', 3], ['ember_kindling', 3], ['ember_searing_edge', 2], ['lantern_warm_cloak', 3], ['briar_clinging_roots', 2]],
    },
    {
      id: 'lantern',
      name: 'Steady Lantern',
      text: 'More health, stronger healing, and a beam that comes back fast. The safest.',
      wants: [['warden_kept_light', 1], ['warden_capstone_last_light', 1], ['lantern_warm_cloak', 2], ['lantern_treasure_sense', 1], ['lantern_hearth_grace', 1], ['warden_warm_hands', 1], ['lantern_lingering_light', 1], ['warden_straight_beam', 1], ['lantern_warm_cloak', 3], ['ember_kindling', 3], ['ember_searing_edge', 2], ['ember_hearthfire_fury', 1], ['briar_swift_roots', 2]],
    },
  ],
  ember_pyromancer: [
    {
      id: 'streak',
      name: 'Hot Streak',
      text: 'Throw darts from afar, then one big fireball. The simplest.',
      wants: [['pyro_fan_flames', 1], ['pyro_capstone_solar_bell', 1], ['pyro_spark_focus', 1], ['pyro_ember_crit', 1], ['pyro_wildfire_crown', 1], ['pyro_ember_trail', 1], ['pyro_hot_streak', 1], ['pyro_rolling_fireball', 1], ['pyro_ember_crit', 2], ['pyro_warm_mantle', 2], ['pyro_spark_focus', 3], ['pyro_quick_cast', 3], ['pyro_ember_trail', 2], ['pyro_warm_mantle', 3]],
    },
    {
      id: 'meteor',
      name: 'Meteor Keeper',
      text: 'Set the ground on fire and keep foes standing in it.',
      wants: [['pyro_meteor_rain', 1], ['pyro_capstone_twin_phoenix', 1], ['pyro_quick_cast', 1], ['pyro_wide_mortar', 1], ['pyro_scorched_earth', 1], ['pyro_tinderbox', 1], ['pyro_lingering_coals', 1], ['pyro_restless_coals', 1], ['pyro_warm_mantle', 1], ['pyro_quick_cast', 3], ['pyro_lingering_coals', 2], ['pyro_spark_focus', 3], ['pyro_ember_crit', 2], ['pyro_warm_mantle', 3], ['pyro_wide_mortar', 2]],
    },
    {
      id: 'ash',
      name: 'Light on Your Feet',
      text: 'Quick, hard to catch, and a heal that hits back. The safest.',
      wants: [['pyro_phoenix_feather', 1], ['pyro_capstone_phoenix_heart', 1], ['pyro_warm_mantle', 2], ['pyro_ash_scavenger', 1], ['pyro_soothing_ember', 1], ['pyro_ashen_step', 1], ['pyro_warm_draught', 1], ['pyro_warm_mantle', 3], ['pyro_spark_focus', 3], ['pyro_ember_crit', 2], ['pyro_wildfire_crown', 1], ['pyro_ashen_step', 2], ['pyro_quick_cast', 3]],
    },
  ],
  ironbark_knight: [
    {
      id: 'hammer',
      name: 'Big Hammer',
      text: 'Swing hard, hit everyone in reach. The simplest.',
      wants: [['knight_timber', 1], ['knight_capstone_aegis_titan', 1], ['knight_heavy_oak', 1], ['knight_crushing_blows', 1], ['knight_follow_through', 1], ['knight_oak_champion', 1], ['knight_hammer_rhythm', 1], ['knight_shield_toss', 1], ['knight_hearty_plate', 2], ['knight_heavy_oak', 3], ['knight_crushing_blows', 2], ['knight_briar_tempo', 3], ['knight_hearty_plate', 3], ['knight_hammer_rhythm', 2]],
    },
    {
      id: 'whirl',
      name: 'Whirling Thorns',
      text: 'Pull a pack close, spin, and leap to the next one.',
      wants: [['knight_loose_thorns', 1], ['knight_capstone_endless_whirl', 1], ['knight_briar_tempo', 1], ['knight_whirl_reach', 1], ['knight_bastion_leap', 1], ['knight_iron_tempest', 1], ['knight_dragging_briars', 1], ['knight_thorn_coat', 1], ['knight_hearty_plate', 2], ['knight_briar_tempo', 3], ['knight_whirl_reach', 2], ['knight_heavy_oak', 3], ['knight_hearty_plate', 3], ['knight_dragging_briars', 2]],
    },
    {
      id: 'wall',
      name: 'Old Stone Wall',
      text: 'Take the blow, then give it back. The safest.',
      wants: [['knight_return_post', 1], ['knight_capstone_unbroken_oath', 1], ['knight_hearty_plate', 2], ['knight_relic_hunter', 1], ['knight_unyielding_bulwark', 1], ['knight_guarded_stance', 1], ['knight_long_grudge', 1], ['knight_hearty_plate', 3], ['knight_heavy_oak', 3], ['knight_crushing_blows', 2], ['knight_oak_champion', 1], ['knight_follow_through', 1], ['knight_guarded_stance', 2], ['knight_briar_tempo', 3]],
    },
  ],
};
