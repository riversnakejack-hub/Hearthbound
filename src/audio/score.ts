import type { MusicTrackId } from '../data/music';
import type { FinaleBeatId } from '../sim/types';

export interface ScoreNote {
  midi: number[];
  eighths: number;
}

const SEMITONES: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function toMidi(pitch: string): number {
  const match = /^([A-G])(#?)(\d)$/.exec(pitch);
  if (!match) throw new Error(`Not a note: "${pitch}"`);
  return 12 * (Number(match[3]) + 1) + SEMITONES[match[1]] + (match[2] ? 1 : 0);
}

/** Reads a line of music into notes keyed by the eighth they start on. Throws if any bar is the wrong length. */
export function readPart(notes: string, eighthsPerBar: number): { lengthEighths: number; starts: Map<number, ScoreNote> } {
  const starts = new Map<number, ScoreNote>();
  let at = 0;
  for (const bar of notes.split('|')) {
    const barStart = at;
    for (const token of bar.trim().split(/\s+/)) {
      const [pitch, len] = token.split(':');
      const eighths = Number(len);
      if (!(eighths > 0)) throw new Error(`No length on "${token}"`);
      if (pitch !== '-') starts.set(at, { midi: pitch.split('+').map(toMidi), eighths });
      at += eighths;
    }
    if (at - barStart !== eighthsPerBar) throw new Error(`Bar "${bar.trim()}" lasts ${at - barStart}, not ${eighthsPerBar}`);
  }
  return { lengthEighths: at, starts };
}

export interface MusicCue {
  track: MusicTrackId;
  /** Heard through stone: the trail tune carries on, distant, underground. */
  muffled: boolean;
}

export interface MusicScene {
  playing: MusicTrackId | null;
  distToCampfire: number;
  inDungeon: boolean;
  bossFight: boolean;
  finaleBeat: FinaleBeatId | null;
  actNumber?: 1 | 2 | 3;
  inJokeLevel?: boolean;
}

const CAMP_ENTER = 480;
const CAMP_LEAVE = 640;

/** What should be playing. `null` is silence. */
export function pickMusic({ playing, distToCampfire, inDungeon, bossFight, finaleBeat, actNumber = 1, inJokeLevel = false }: MusicScene): MusicCue | null {
  // The wood has gone quiet and a bell tolls: nothing may play over that until the chapter card
  if (finaleBeat) return finaleBeat === 'card' ? { track: 'campfire', muffled: false } : null;
  if (inJokeLevel) return { track: 'joke', muffled: false };
  if (bossFight) return { track: actNumber === 3 ? 'barnacle_king' : actNumber === 2 ? 'bellkeeper' : 'boss', muffled: false };
  if (inDungeon) return { track: actNumber === 3 ? 'tidecoast' : actNumber === 2 ? 'ruins' : 'trail', muffled: true };
  // Leaving takes longer than arriving, so pacing the edge of camp never flips the tune back and forth
  const atCamp = distToCampfire < (playing === 'campfire' ? CAMP_LEAVE : CAMP_ENTER);
  return { track: atCamp ? 'campfire' : actNumber === 3 ? 'tidecoast' : actNumber === 2 ? 'ruins' : 'trail', muffled: false };
}
