import { FLASK_MAP, type FlaskDef } from '../data/flasks';
import type { FlaskId } from './types';

export const getFlask = (id: FlaskId | undefined): FlaskDef => FLASK_MAP[id ?? 'sips'] ?? FLASK_MAP.sips;
export const cleanFlask = (raw: unknown): FlaskId => (typeof raw === 'string' && Object.hasOwn(FLASK_MAP, raw) ? (raw as FlaskId) : 'sips');

export interface FlaskShield {
  left: number;
  sec: number;
}

/** What gets through the amber shield, and what is left of it. Spent shields are gone at once. */
export function soakWithShield(amount: number, shield: FlaskShield | null): { amount: number; soaked: number; shield: FlaskShield | null } {
  if (!shield || shield.sec <= 0) return { amount, soaked: 0, shield: null };
  const soaked = Math.min(amount, shield.left);
  const left = shield.left - soaked;
  return { amount: amount - soaked, soaked, shield: left > 0 ? { ...shield, left } : null };
}

/** Full health is no reason to keep a shield in the bottle. */
export function canDrink(def: FlaskDef, hp: number, maxHp: number, isPoisoned: boolean): boolean {
  return hp < maxHp || isPoisoned || def.shield > 0;
}
