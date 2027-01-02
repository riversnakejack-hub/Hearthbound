/** Talents that change how one spell plays, one per spell and class. Shares are of the spell's own hit unless they say Power. */
export const TWISTS = {
  warden_third_charm: { every: 3, radius: 130, share: 1 },
  warden_leaping_bolt: { foes: 2, range: 230, share: 0.5 },
  warden_second_spring: { windowSec: 2, share: 0.5 },
  warden_warm_hands: { casts: 2, sec: 7, bonus: 0.4 },
  warden_straight_beam: { perFoeSec: 1.2, maxFoes: 4 },

  pyro_hot_streak: { darts: 3, bonus: 0.3 },
  pyro_rolling_fireball: { radius: 115, share: 0.45 },
  pyro_tinderbox: { share: 0.7 },
  pyro_restless_coals: { speed: 55, sight: 300 },
  pyro_warm_draught: { radius: 190, push: 420, moveSpeed: 0.3, sec: 3 },

  knight_follow_through: { radius: 125, share: 0.6 },
  knight_shield_toss: { extraRange: 190 },
  knight_thorn_coat: { sec: 4, powerShare: 0.5, everySec: 0.35 },
  knight_bastion_leap: { range: 240, sec: 0.26 },
  knight_long_grudge: { returned: 1.2, basePower: 0.6, maxPower: 2.5, radius: 170 },

  // Masteries: the fifth row, for the road through Act 3
  warden_shared_star: { sec: 6, radius: 140, powerShare: 1.1 },
  warden_flower_bed: { sec: 5, radius: 120, bonus: 0.2, healPct: 0.015 },
  warden_kept_light: { shaveSec: 3, markSec: 4, radius: 240 },

  pyro_fan_flames: { share: 0.4, extraSec: 0.7, maxSec: 9 },
  pyro_meteor_rain: { max: 5, share: 0.18, radius: 95, everySec: 0.16 },
  pyro_phoenix_feather: { sec: 4, powerShare: 0.9, radius: 150 },

  knight_timber: { blows: 3, flatSec: 1.2, bonus: 0.15, sec: 5 },
  knight_loose_thorns: { max: 6, powerShare: 0.35, range: 420 },
  knight_return_post: { shaveSec: 1.5, wardSec: 1.5 },
} as const;

export type TwistId = keyof typeof TWISTS;

/** The fifth row's talents. */
export const MASTERY_TIER = 5;

/** The third form of one spell per class. */
export const THIRD_FORMS = {
  /** Starlight Lance: three thinner beams in a fan. A foe is struck once, however many cross it. */
  lanceFan: { angles: [0, -0.3, 0.3], share: 0.85 },
  /** Kindle Ring: burns around the hero and shoves ordinary foes back. */
  hearthMoat: { share: 1.1, push: 380 },
  /** Bastion Slam: a crack that runs straight ahead. */
  longCrack: { length: 390, halfWidth: 62, share: 1.35 },
} as const;
