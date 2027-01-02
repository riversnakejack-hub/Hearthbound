import { DRY_PIER_POS } from './act2World';
import { HARBOR_POS } from './act3World';
import type { AreaId, Vec2 } from './types';
import { CAMPFIRE_POS } from './world';

/**
 * Roadmap Item G: Night Falls — twilight/night mode for Acts 1 & 2.
 * Pure headless rules: tougher foes outside lantern pools, warm "Lantern-Lit" buff near lit lamps,
 * and higher Magic Find / Dust / Epic odds.
 */
export const NIGHTFALL_MODIFIERS = {
  hpMult: 1.2,
  dmgMult: 1.15,
  magicFindBonus: 0.25,
  dustMult: 1.2,
  epicChanceMult: 1.25,
  aggroBonusRadius: 55,
  lanternLightRadius: 175,
  lanternLitHasteBonus: 0.1,
  lanternLitRegenPctPerSec: 0.014,
} as const;

export interface NightLightSource {
  x: number;
  y: number;
  radius: number;
}

export function isNightfallSupportedArea(areaId: AreaId): boolean {
  return areaId === 'overworld' || areaId === 'act2_overworld' || areaId === 'act3_overworld';
}

export function canToggleNightfall(areaId: AreaId, heroPos: Vec2): boolean {
  if (areaId === 'overworld') {
    return Math.hypot(heroPos.x - CAMPFIRE_POS.x, heroPos.y - CAMPFIRE_POS.y) <= 380;
  }
  if (areaId === 'act2_overworld') {
    return Math.hypot(heroPos.x - DRY_PIER_POS.x, heroPos.y - DRY_PIER_POS.y) <= 410;
  }
  if (areaId === 'act3_overworld') {
    return Math.hypot(heroPos.x - HARBOR_POS.x, heroPos.y - HARBOR_POS.y) <= 410;
  }
  return false;
}

export function isHeroInLanternLight(heroPos: Vec2, lights: readonly NightLightSource[]): boolean {
  for (const light of lights) {
    if (Math.hypot(heroPos.x - light.x, heroPos.y - light.y) <= light.radius) {
      return true;
    }
  }
  return false;
}

export function getNightfallStatsDelta(
  nightfallActive: boolean,
  inLanternLight: boolean,
): { hasteBonus: number; magicFindBonus: number } {
  if (!nightfallActive) return { hasteBonus: 0, magicFindBonus: 0 };
  return {
    hasteBonus: inLanternLight ? NIGHTFALL_MODIFIERS.lanternLitHasteBonus : 0,
    magicFindBonus: NIGHTFALL_MODIFIERS.magicFindBonus,
  };
}

export function getNightfallMobDamageMult(nightfallActive: boolean): number {
  return nightfallActive ? NIGHTFALL_MODIFIERS.dmgMult : 1;
}

export function getNightfallMobHpMult(nightfallActive: boolean): number {
  return nightfallActive ? NIGHTFALL_MODIFIERS.hpMult : 1;
}

export function getNightfallAggroBonus(nightfallActive: boolean, inLanternLight: boolean): number {
  if (!nightfallActive) return 0;
  // Standing in a lit lantern pool keeps nocturnal ambushes at bay; stepping into the dark sharpens their senses
  return inLanternLight ? 0 : NIGHTFALL_MODIFIERS.aggroBonusRadius;
}

export function getNightfallDustReward(baseDust: number, nightfallActive: boolean): number {
  if (!nightfallActive || baseDust <= 0) return baseDust;
  return Math.max(baseDust + 1, Math.round(baseDust * NIGHTFALL_MODIFIERS.dustMult));
}
