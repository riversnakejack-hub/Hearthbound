import { getSpellRankSpec, POWER_SHARE } from './combat';
import { createDefaultSaveState } from './save';
import { parseRpgSaveWithZod } from './saveSchema';
import type { PersistentRpgState, SpellDefinition, SpellId, SpellRank } from './types';

/** Classic MMO spell-queue window: pressing a spell just before GCD/CD clears queues it cleanly. */
export const SPELL_QUEUE_WINDOW_SEC = 0.22;

/** Short, crisp freeze-frames on big moments (Ultimates & Boss defeats) for tactile impact. */
export const HIT_STOP_ULTIMATE_SEC = 0.038;
export const HIT_STOP_BOSS_DEFEAT_SEC = 0.048;

/** 0 a graze, 1 a plain hit, 2 a strong one, 3 a huge one. Steps rather than a slope, so a wide spell does not play ten sounds at once. */
export type HitLevel = 0 | 1 | 2 | 3;

/** What the hero's first spell does without a critical: the hit every other one is measured against. */
export function getUsualHit(firstSpell: SpellDefinition, rank: SpellRank, power: number): number {
  const spec = getSpellRankSpec(firstSpell, rank);
  return (spec.minValue + spec.maxValue) / 2 + power * POWER_SHARE;
}

const toLevel = (share: number, [plain, strong, huge]: readonly [number, number, number]): HitLevel => (share >= huge ? 3 : share >= strong ? 2 : share >= plain ? 1 : 0);

export const getHitLevel = (amount: number, usual: number): HitLevel => toLevel(amount / Math.max(1, usual), [0.5, 1.22, 2]);
/** From a nibble to a blow that costs more than a fifth of the hero's health. */
export const getHurtLevel = (amount: number, maxHp: number): HitLevel => toLevel(amount / Math.max(1, maxHp), [0.05, 0.12, 0.22]);

export interface QueuedSpell {
  spellId: SpellId;
  remainingSec: number;
}

/**
 * A spell pressed a moment too early waits for its turn. One that will still be recharging then does not, or mashing keys
 * would push out the good spell already waiting.
 */
export const canQueueSpell = (gcdSec: number, cooldownSec: number): boolean => gcdSec <= 0.3 && cooldownSec <= gcdSec + 0.25;

export function queueSpellInput(spellId: SpellId, windowSec = SPELL_QUEUE_WINDOW_SEC): QueuedSpell {
  return { spellId, remainingSec: windowSec };
}

export function stepSpellQueue(queue: QueuedSpell | null, dt: number): QueuedSpell | null {
  if (!queue) return null;
  const remainingSec = queue.remainingSec - dt;
  return remainingSec > 0 ? { ...queue, remainingSec } : null;
}

export function canFireQueuedSpell(
  queue: QueuedSpell | null,
  gcdRemaining: number,
  spellCooldown: number,
  isLeaping: boolean,
): boolean {
  if (!queue || isLeaping) return false;
  return gcdRemaining <= 0.01 && spellCooldown <= 0.01;
}

export function stepHitStop(hitStopSec: number, dt: number): { remainingSec: number; frozen: boolean } {
  if (hitStopSec <= 0) return { remainingSec: 0, frozen: false };
  return { remainingSec: Math.max(0, hitStopSec - dt), frozen: true };
}

export function exportSaveBackupJson(state: PersistentRpgState): string {
  return JSON.stringify(state, null, 2);
}

/** Validates and migrates an imported save backup JSON string without mutating existing saves on error. */
export function parseSaveBackupJson(rawText: string): { ok: true; state: PersistentRpgState } | { ok: false; error: string } {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  const defaults = createDefaultSaveState();
  const state = parseRpgSaveWithZod(parsedJson, defaults);
  if (!state) {
    return { ok: false, error: 'Not a valid Hearthbound v2 save backup.' };
  }
  return { ok: true, state };
}
