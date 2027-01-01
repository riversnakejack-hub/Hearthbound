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
} as const;

export type TwistId = keyof typeof TWISTS;

/** The third form of one spell per class. */
export const THIRD_FORMS = {
  /** Starlight Lance: three thinner beams in a fan. A foe is struck once, however many cross it. */
  lanceFan: { angles: [0, -0.3, 0.3], share: 0.85 },
  /** Kindle Ring: burns around the hero and shoves ordinary foes back. */
  hearthMoat: { share: 1.1, push: 380 },
  /** Bastion Slam: a crack that runs straight ahead. */
  longCrack: { length: 390, halfWidth: 62, share: 1.35 },
} as const;
