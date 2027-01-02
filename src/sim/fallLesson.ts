import { BOSS_MOVES } from '../data/bossMoves';
import type { CodexState, MobKind } from './types';

/** One blow the hero took: what the fight calls it, and how it came. */
export interface HurtNote {
  source: string;
  how: 'blow' | 'shot' | 'venom';
  amount: number;
  atSec: number;
}

/** How far back a fall is looked into. */
const LOOK_BACK_SEC = 14;

export class HurtLog {
  private notes: HurtNote[] = [];

  add(note: HurtNote): void {
    this.notes = [...this.notes.filter((n) => note.atSec - n.atSec <= LOOK_BACK_SEC), note];
  }

  /** Everything since the fight began to go wrong. */
  take(): HurtNote[] {
    const taken = this.notes;
    this.notes = [];
    return taken;
  }
}

export interface FallLesson {
  /** The move's name in the Codex. */
  move: string;
  answer: string;
}

/** The boss move that cost the most health before a fall, or null when it was something the Codex has no line for. */
export function findFallLesson(kind: MobKind, notes: readonly HurtNote[]): FallLesson | null {
  const costs = new Map<string, number>();
  for (const n of notes) {
    const move = BOSS_MOVES[kind]?.find((m) => m.hits?.some((h) => h === n.source || h === n.how));
    if (move) costs.set(move.name, (costs.get(move.name) ?? 0) + n.amount);
  }
  const worst = [...costs].sort((a, b) => b[1] - a[1])[0]?.[0];
  const move = BOSS_MOVES[kind]?.find((m) => m.name === worst);
  return move ? { move: move.name, answer: move.answer } : null;
}

/** Marks the move on the boss's page until the boss is beaten. */
export function noteFall(codex: CodexState, kind: MobKind, move: string): CodexState {
  return { ...codex, fellTo: { ...codex.fellTo, [kind]: move } };
}

export function forgetFall(codex: CodexState, kind: MobKind): CodexState {
  if (!codex.fellTo?.[kind]) return codex;
  const { [kind]: _, ...rest } = codex.fellTo;
  return { ...codex, fellTo: rest };
}

/** From a save: only moves that are still in the Codex. */
export function cleanFellTo(raw: unknown): CodexState['fellTo'] {
  if (!raw || typeof raw !== 'object') return {};
  return Object.fromEntries(Object.entries(raw).filter(([kind, move]) => BOSS_MOVES[kind as MobKind]?.some((m) => m.name === move)));
}
