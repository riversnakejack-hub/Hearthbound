import { generateSmartLootItem } from './loot';
import type { Rng } from './rng';
import type { ClassId, GearItem, GearSlot, MobEntity, WorldTier } from './types';

export interface WorldTierConfig {
  id: WorldTier;
  label: string;
  badge: string;
  description: string;
  scaleToHeroLevel: boolean;
  levelOffset: number;
  hpMult: number;
  dmgMult: number;
  magicFindBonus: number;
  xpBonusPct: number;
  epicChanceMult: number;
  enableHeroicAffixes: boolean;
}

export const WORLD_TIERS: Record<WorldTier, WorldTierConfig> = {
  cozy: {
    id: 'cozy',
    label: 'Cozy',
    badge: '🌿 Cozy',
    description: 'Classic Act 1 Lv 1–7 chill pacing.',
    scaleToHeroLevel: false,
    levelOffset: 0,
    hpMult: 1.0,
    dmgMult: 1.0,
    magicFindBonus: 0,
    xpBonusPct: 0,
    epicChanceMult: 1.0,
    enableHeroicAffixes: false,
  },
  adventurer: {
    id: 'adventurer',
    label: 'Adventurer',
    badge: '⚔️ Adventurer',
    description: 'Scales all foes to your Level · +35% HP/Dmg · +40% MF & +25% XP.',
    scaleToHeroLevel: true,
    levelOffset: 0,
    hpMult: 1.35,
    dmgMult: 1.35,
    magicFindBonus: 0.4,
    xpBonusPct: 0.25,
    epicChanceMult: 1.35,
    enableHeroicAffixes: false,
  },
  heroic: {
    id: 'heroic',
    label: 'Heroic',
    badge: '🔥 Heroic',
    description: 'Foes scale to Lv+2 with Elite Affixes · +75% HP · +90% MF & 2× Epics!',
    scaleToHeroLevel: true,
    levelOffset: 2,
    hpMult: 1.75,
    dmgMult: 1.65,
    magicFindBonus: 0.9,
    xpBonusPct: 0.55,
    epicChanceMult: 2.0,
    enableHeroicAffixes: true,
  },
};

const HEROIC_AFFIXES: ReadonlyArray<{ id: 'swift' | 'venomous' | 'ember_ringed'; label: string }> = [
  { id: 'swift', label: 'Swift' },
  { id: 'venomous', label: 'Venomous' },
  { id: 'ember_ringed', label: 'Ember-Ringed' },
];

export function scaleMobForWorldTier(
  mob: MobEntity,
  heroLevel: number,
  tier: WorldTier,
  rng: Rng,
): MobEntity {
  if (mob.isDummy) return { ...mob };
  const cfg = WORLD_TIERS[tier];
  const baseLevel = mob.level;
  const scaledLevel = cfg.scaleToHeroLevel
    ? Math.max(baseLevel, heroLevel + cfg.levelOffset + (mob.tier === 'actboss' ? 1 : 0))
    : baseLevel;
  const levelDiff = Math.max(0, scaledLevel - baseLevel);
  const levelHpMult = Math.pow(1.16, levelDiff);
  const scaledHp = Math.round(mob.maxHp * levelHpMult * cfg.hpMult);

  let heroicAffix = mob.heroicAffix;
  let affix = mob.affix;
  if (cfg.enableHeroicAffixes && mob.tier !== 'actboss' && rng() < (mob.isElite ? 0.85 : 0.35)) {
    const picked = HEROIC_AFFIXES[Math.floor(rng() * HEROIC_AFFIXES.length) % HEROIC_AFFIXES.length];
    heroicAffix = picked.id;
    affix = affix ? `${affix} · ${picked.label}` : picked.label;
  }

  return {
    ...mob,
    level: scaledLevel,
    hp: scaledHp,
    maxHp: scaledHp,
    heroicAffix,
    affix,
  };
}

export const GAMBLE_SLOT_COSTS: Record<GearSlot, number> = {
  weapon: 50,
  trinket: 50,
  chest: 40,
  helm: 35,
  boots: 35,
};

/** Kettle-Keeper Rowan's Mystery Relic Gamble: targeted-slot Smart-Loot with boosted Rare/Epic odds. */
export function rollMysteryRelic(params: {
  slot: GearSlot;
  heroLevel: number;
  classId: ClassId;
  magicFind: number;
  worldTier: WorldTier;
  rng: Rng;
  idSeed: string;
}): GearItem {
  const { slot, heroLevel, classId, magicFind, worldTier, rng, idSeed } = params;
  const tierCfg = WORLD_TIERS[worldTier];
  const epicChance = Math.min(0.26, 0.08 * tierCfg.epicChanceMult * (1 + magicFind * 0.35));
  const rareChance = 0.44;
  const roll = rng();
  const forcedRarity = roll < epicChance ? 'epic' : roll < epicChance + rareChance ? 'rare' : 'uncommon';

  // Roll smart-loot targeting the exact chosen slot!
  let candidate = generateSmartLootItem({
    itemLevel: Math.max(2, heroLevel + (worldTier === 'heroic' ? 1 : 0)),
    classId,
    tier: 'miniboss',
    magicFind,
    rng,
    idSeed,
    forcedRarity,
    sourceLabel: "Rowan's Mystery Relic Gamble",
  });

  // Ensure returned item matches the requested slot unless a Chase Epic rolled naturally for that slot
  if (candidate.slot !== slot) {
    candidate = {
      ...generateSmartLootItem({
        itemLevel: Math.max(2, heroLevel + (worldTier === 'heroic' ? 1 : 0)),
        classId,
        tier: 'normal',
        magicFind,
        rng,
        idSeed,
        forcedRarity,
        sourceLabel: "Rowan's Mystery Relic Gamble",
      }),
      slot,
    };
  }

  return candidate;
}
