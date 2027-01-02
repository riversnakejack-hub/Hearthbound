export type MusicTrackId = 'campfire' | 'trail' | 'boss' | 'ruins' | 'bellkeeper' | 'joke' | 'tidecoast' | 'barnacle_king';
export type MusicVoice = 'musicbox' | 'guitar' | 'pad' | 'flute' | 'bass' | 'cello' | 'horn' | 'drum' | 'shaker' | 'bell';

/**
 * One instrument's line. Notes are `pitch:eighths`, chords join pitches with `+`, `-` is a rest and
 * `|` ends a bar. A line shorter than the track repeats.
 */
export interface MusicPart {
  voice: MusicVoice;
  level: number;
  notes: string;
  /** Times through the track on which this part plays, counted within `MusicTrack.passes`. Omit to always play. */
  onPasses?: readonly number[];
}

export interface MusicTrack {
  bpm: number;
  eighthsPerBar: number;
  bars: number;
  /** The arrangement repeats after this many times through. */
  passes: number;
  parts: readonly MusicPart[];
}

/** Plucks through each chord, lowest note first, in the order given by `[chord note, eighths]`. */
function arpeggiate(chords: readonly string[], pattern: ReadonlyArray<readonly [number, number]>): string {
  return chords.map((c) => pattern.map(([i, len]) => `${c.split('+')[i]}:${len}`).join(' ')).join(' | ');
}

function sustain(chords: readonly string[], eighths: number): string {
  return chords.map((c) => `${c}:${eighths}`).join(' | ');
}

const CAMPFIRE_CHORDS = [
  'D3+A3+D4+F#4', 'B2+F#3+B3+D4', 'G2+D3+G3+B3', 'A2+E3+A3+C#4',
  'D3+A3+D4+F#4', 'B2+F#3+B3+D4', 'E3+B3+E4+G4', 'A2+E3+A3+C#4',
  'G2+D3+G3+B3', 'F#2+D3+A3+D4', 'E3+B3+E4+G4', 'B2+F#3+B3+D4',
  'G2+D3+G3+B3', 'D3+A3+D4+F#4', 'A2+E3+A3+C#4', 'D3+A3+D4+F#4',
];

const CAMPFIRE_TUNE = `
  A4:2 D5:2 F#5:2 | E5:3 D5:1 B4:2 | D5:4 B4:2 | A4:6 |
  A4:2 D5:2 F#5:2 | A5:3 F#5:1 D5:2 | E5:2 G5:2 F#5:2 | E5:6 |
  B5:3 A5:1 G5:2 | F#5:3 E5:1 D5:2 | E5:2 G5:2 B5:2 | F#5:6 |
  G5:3 F#5:1 D5:2 | F#5:2 D5:2 A4:2 | B4:2 C#5:2 E5:2 | D5:6`;

const TRAIL_CHORDS = [
  'D3+A3+D4+F#4', 'D3+A3+D4+F#4', 'G2+D3+G3+B3', 'D3+A3+D4+F#4',
  'B2+F#3+B3+D4', 'G2+D3+G3+B3', 'A2+E3+A3+C#4', 'A2+E3+A3+C#4',
  'G2+D3+G3+B3', 'A2+E3+A3+C#4', 'F#2+C#3+F#3+A3', 'B2+F#3+B3+D4',
  'G2+D3+G3+B3', 'E3+B3+E4+G4', 'A2+E3+A3+C#4', 'A2+E3+A3+C#4',
];

const TRAIL_TUNE = `
  D5:3 E5:1 F#5:2 A5:2 | F#5:5 E5:1 D5:2 | B4:3 D5:1 G5:2 F#5:2 | E5:2 D5:6 |
  D5:3 E5:1 F#5:2 B5:2 | A5:3 G5:1 D5:4 | E5:3 F#5:1 E5:2 C#5:2 | E5:6 -:2 |
  B5:4 A5:2 G5:2 | A5:4 E5:4 | F#5:2 A5:2 C#5:4 | D5:6 -:2 |
  G5:3 F#5:1 G5:2 B5:2 | G5:2 F#5:2 E5:4 | C#5:2 D5:2 E5:2 F#5:2 | E5:6 -:2`;

const BOSS_CHORDS = [
  'B2+F#3+B3+D4', 'B2+F#3+B3+D4', 'G2+D3+G3+B3', 'A2+E3+A3+C#4',
  'B2+F#3+B3+D4', 'B2+F#3+B3+D4', 'E2+B2+E3+G3', 'F#2+C#3+F#3+A#3',
  'G2+D3+G3+B3', 'A2+E3+A3+C#4', 'B2+F#3+B3+D4', 'B2+F#3+B3+D4',
  'E2+B2+E3+G3', 'G2+D3+G3+B3', 'F#2+C#3+F#3+A#3', 'F#2+C#3+F#3+A#3',
];

const BOSS_TUNE = `
  B4:6 C#5:2 | D5:4 C#5:2 B4:2 | D5:6 B4:2 | C#5:4 E5:4 |
  F#5:6 E5:2 | D5:4 C#5:2 D5:2 | E5:4 G5:4 | F#5:6 -:2 |
  G5:4 F#5:2 D5:2 | E5:6 C#5:2 | D5:4 F#5:4 | B4:6 -:2 |
  E5:4 G5:2 B5:2 | B5:4 G5:4 | A#4:2 C#5:2 F#5:4 | F#5:4 E5:2 C#5:2`;

const RUINS_CHORDS = [
  'B2+F#3+B3+D4', 'G2+D3+G3+B3', 'A2+E3+A3+C#4', 'F#2+C#3+F#3+A3',
  'G2+D3+G3+B3', 'E2+B2+E3+G3', 'F#2+C#3+F#3+A3', 'B2+F#3+B3+D4',
  'E2+B2+E3+G3', 'B2+F#3+B3+D4', 'G2+D3+G3+B3', 'A2+E3+A3+C#4',
  'G2+D3+G3+B3', 'F#2+C#3+F#3+A3', 'E2+B2+E3+G3', 'B2+F#3+B3+D4',
];

const RUINS_TUNE = `
  F#5:4 D5:2 B4:2 | G5:4 F#5:2 D5:2 | E5:4 C#5:2 A4:2 | F#5:6 -:2 |
  B4:2 D5:2 G5:2 F#5:2 | E5:4 B4:4 | C#5:4 F#5:4 | D5:6 -:2 |
  G5:4 E5:2 B4:2 | F#5:4 D5:2 B4:2 | B5:3 A5:1 G5:2 D5:2 | E5:6 -:2 |
  G5:4 F#5:2 D5:2 | C#5:4 A4:4 | B4:2 E5:2 G5:2 F#5:2 | B4:6 -:2`;

const BELLKEEPER_TUNE = `
  B4:4 F#5:4 | D5:4 B4:4 | G5:4 D5:4 | A5:4 E5:4 |
  B5:6 A5:2 | F#5:4 D5:4 | E5:4 G5:4 | F#5:6 -:2 |
  G5:4 B5:4 | A5:4 E5:4 | F#5:4 D5:4 | B4:6 -:2 |
  E5:4 G5:4 | B5:4 G5:4 | F#5:4 C#5:4 | B4:6 -:2`;

const JOKE_TUNE = `
  D5:2 F#5:2 A5:2 F#5:2 | G5:2 B5:2 A5:2 -:2 | F#5:2 G5:2 A5:2 D5:2 | E5:4 A4:4 |
  D5:2 F#5:2 A5:2 B5:2 | A5:2 G5:2 F#5:2 D5:2 | E5:2 F#5:2 G5:2 E5:2 | D5:6 -:2`;

const TIDECOAST_CHORDS = [
  'D3+A3+D4+F#4', 'A2+E3+A3+C#4', 'G2+D3+G3+B3', 'D3+A3+D4+F#4',
  'G2+D3+G3+B3', 'B2+F#3+B3+D4', 'E3+B3+E4+G4', 'A2+E3+A3+C#4',
];

const TIDECOAST_TUNE = `
  A4:2 D5:2 F#5:3 E5:1 | C#5:4 A4:4 | B4:2 D5:2 G5:3 F#5:1 | D5:6 -:2 |
  G5:2 B5:2 A5:2 G5:2 | F#5:4 D5:4 | E5:2 G5:2 B5:2 A5:2 | E5:6 -:2`;

const BARNACLE_KING_TUNE = `
  B4:3 D5:1 F#5:4 | B5:4 A5:2 F#5:2 | G5:3 A5:1 B5:4 | A5:4 E5:4 |
  D5:2 F#5:2 B5:4 | A5:3 G5:1 F#5:4 | E5:2 G5:2 B5:2 A5:2 | F#5:6 -:2`;

/** Everything is in D major or its relative minor, so loot and spell chimes always fit on top. */
export const MUSIC_TRACKS: Record<MusicTrackId, MusicTrack> = {
  // A slow fireside waltz
  campfire: {
    bpm: 76,
    eighthsPerBar: 6,
    bars: 16,
    passes: 3,
    parts: [
      { voice: 'guitar', level: 0.5, notes: arpeggiate(CAMPFIRE_CHORDS, [[0, 1], [1, 1], [2, 1], [3, 1], [2, 1], [1, 1]]) },
      { voice: 'pad', level: 0.16, notes: sustain(CAMPFIRE_CHORDS, 6) },
      { voice: 'musicbox', level: 0.5, notes: CAMPFIRE_TUNE, onPasses: [0] },
      { voice: 'flute', level: 0.2, notes: CAMPFIRE_TUNE, onPasses: [1] },
    ],
  },
  // Brisk walking tune
  trail: {
    bpm: 100,
    eighthsPerBar: 8,
    bars: 16,
    passes: 3,
    parts: [
      { voice: 'bass', level: 0.55, notes: arpeggiate(TRAIL_CHORDS, [[0, 3], [1, 1], [0, 2], [1, 2]]) },
      { voice: 'guitar', level: 0.36, notes: arpeggiate(TRAIL_CHORDS, [[1, 1], [2, 1], [3, 1], [2, 1], [1, 1], [3, 1], [2, 1], [3, 1]]) },
      { voice: 'pad', level: 0.1, notes: sustain(TRAIL_CHORDS, 8) },
      { voice: 'shaker', level: 0.1, notes: '-:2 A4:1 A4:1 -:2 A4:1 A4:1' },
      { voice: 'flute', level: 0.21, notes: TRAIL_TUNE, onPasses: [0] },
      { voice: 'musicbox', level: 0.42, notes: TRAIL_TUNE, onPasses: [1] },
    ],
  },
  // Storybook menace
  boss: {
    bpm: 138,
    eighthsPerBar: 8,
    bars: 16,
    passes: 2,
    parts: [
      { voice: 'cello', level: 0.42, notes: arpeggiate(BOSS_CHORDS, [[0, 1], [0, 1], [2, 1], [0, 1], [1, 1], [0, 1], [2, 1], [1, 1]]) },
      { voice: 'drum', level: 0.75, notes: 'B1:3 B1:3 B1:2' },
      { voice: 'shaker', level: 0.14, notes: '-:1 A4:1 -:1 A4:1 -:1 A4:1 A4:1 A4:1' },
      { voice: 'pad', level: 0.13, notes: sustain(BOSS_CHORDS, 8) },
      { voice: 'horn', level: 0.3, notes: BOSS_TUNE },
      { voice: 'musicbox', level: 0.28, notes: BOSS_TUNE, onPasses: [1] },
    ],
  },
  // Hauntingly cozy Act 2 Sunken Lantern Ruins exploration
  ruins: {
    bpm: 86,
    eighthsPerBar: 8,
    bars: 16,
    passes: 3,
    parts: [
      { voice: 'pad', level: 0.16, notes: sustain(RUINS_CHORDS, 8) },
      { voice: 'guitar', level: 0.32, notes: arpeggiate(RUINS_CHORDS, [[0, 2], [1, 2], [2, 2], [3, 2]]) },
      { voice: 'bell', level: 0.24, notes: 'B3:8 | -:8 | A3:8 | -:8 | G3:8 | -:8 | F#3:8 | -:8' },
      { voice: 'musicbox', level: 0.44, notes: RUINS_TUNE, onPasses: [0, 2] },
      { voice: 'flute', level: 0.22, notes: RUINS_TUNE, onPasses: [1] },
    ],
  },
  // Grand cathedral bell boss fight (Bellkeeper Sentinel)
  bellkeeper: {
    bpm: 132,
    eighthsPerBar: 8,
    bars: 16,
    passes: 2,
    parts: [
      { voice: 'cello', level: 0.46, notes: arpeggiate(BOSS_CHORDS, [[0, 2], [0, 1], [2, 1], [1, 2], [2, 2]]) },
      { voice: 'drum', level: 0.78, notes: 'B1:4 B1:2 B1:2' },
      { voice: 'bell', level: 0.38, notes: 'B3:8 | B3:8 | G3:8 | A3:8' },
      { voice: 'horn', level: 0.32, notes: BELLKEEPER_TUNE },
      { voice: 'musicbox', level: 0.26, notes: BELLKEEPER_TUNE, onPasses: [1] },
    ],
  },
  // Bouncy whimsical tea-party jaunt (The Steeped Pasture)
  joke: {
    bpm: 126,
    eighthsPerBar: 8,
    bars: 8,
    passes: 2,
    parts: [
      { voice: 'bass', level: 0.55, notes: 'D3:2 A2:2 D3:2 A2:2 | G2:2 D3:2 A2:2 E3:2 | D3:2 A2:2 F#2:2 A2:2 | A2:2 E3:2 A2:2 E3:2 | D3:2 A2:2 G2:2 B2:2 | A2:2 E3:2 D3:2 A2:2 | E3:2 B2:2 A2:2 E3:2 | D3:4 A2:4' },
      { voice: 'shaker', level: 0.14, notes: '-:2 A4:1 A4:1 -:2 A4:1 A4:1' },
      { voice: 'musicbox', level: 0.52, notes: JOKE_TUNE },
      { voice: 'flute', level: 0.24, notes: JOKE_TUNE, onPasses: [1] },
    ],
  },
  // Sun-drenched golden-hour coastal breeze (Act 3: Amber Tidecoast)
  tidecoast: {
    bpm: 94,
    eighthsPerBar: 8,
    bars: 8,
    passes: 3,
    parts: [
      { voice: 'pad', level: 0.14, notes: sustain(TIDECOAST_CHORDS, 8) },
      { voice: 'guitar', level: 0.4, notes: arpeggiate(TIDECOAST_CHORDS, [[0, 2], [1, 1], [2, 1], [3, 2], [2, 1], [1, 1]]) },
      { voice: 'shaker', level: 0.11, notes: '-:2 A4:1 A4:1 -:2 A4:1 A4:1' },
      { voice: 'flute', level: 0.24, notes: TIDECOAST_TUNE, onPasses: [0, 2] },
      { voice: 'musicbox', level: 0.42, notes: TIDECOAST_TUNE, onPasses: [1] },
    ],
  },
  // Harbor horn & sea-drum shanty storm (Old Barnacle King / Act 3 Bosses)
  barnacle_king: {
    bpm: 136,
    eighthsPerBar: 8,
    bars: 8,
    passes: 2,
    parts: [
      { voice: 'cello', level: 0.48, notes: arpeggiate(BOSS_CHORDS.slice(0, 8), [[0, 2], [0, 1], [2, 1], [1, 2], [2, 2]]) },
      { voice: 'drum', level: 0.8, notes: 'B1:3 B1:2 B1:3' },
      { voice: 'horn', level: 0.36, notes: BARNACLE_KING_TUNE },
      { voice: 'bell', level: 0.3, notes: 'B3:8 | -:8 | G3:8 | A3:8 | B3:8 | -:8 | E3:8 | F#3:8' },
      { voice: 'musicbox', level: 0.26, notes: BARNACLE_KING_TUNE, onPasses: [1] },
    ],
  },
};
