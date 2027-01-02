/** What can be heard of a place while nothing happens: birds, frogs, drips and gulls. Pure, so it can be tested. */
export interface Place {
  act: 1 | 2 | 3;
  isNight: boolean;
  /** Caves, towers and cellars. */
  isInside: boolean;
  isHome: boolean;
}

/** One short tone of a call. */
export interface CallNote {
  at: number;
  freq: number;
  endFreq: number;
  sec: number;
  volume: number;
  wave: 'sine' | 'triangle';
}

export type Ground = 'grass' | 'sand' | 'stone' | 'wood';

/** Seconds between two calls. Rare enough to stay a surprise. */
export const CALL_GAP_SEC = [5, 13] as const;

type Call = (rnd: () => number) => CallNote[];

const songbird: Call = (rnd) => {
  const base = 2100 + rnd() * 900;
  return Array.from({ length: 3 + Math.floor(rnd() * 4) }, (_, i) => {
    const freq = base * (1 + (rnd() - 0.4) * 0.35);
    return { at: i * 0.13, freq, endFreq: freq * (rnd() < 0.5 ? 1.25 : 0.82), sec: 0.09, volume: 0.011, wave: 'sine' };
  });
};
const cuckoo: Call = () => [
  { at: 0, freq: 659, endFreq: 650, sec: 0.2, volume: 0.014, wave: 'sine' },
  { at: 0.34, freq: 523, endFreq: 515, sec: 0.28, volume: 0.014, wave: 'sine' },
];
const cricket: Call = (rnd) => {
  const freq = 3900 + rnd() * 500;
  return Array.from({ length: 9 }, (_, i) => ({ at: Math.floor(i / 3) * 0.32 + (i % 3) * 0.055, freq, endFreq: freq, sec: 0.04, volume: 0.006, wave: 'sine' }));
};
const owl: Call = () => [
  { at: 0, freq: 340, endFreq: 318, sec: 0.26, volume: 0.02, wave: 'sine' },
  { at: 0.5, freq: 345, endFreq: 300, sec: 0.6, volume: 0.022, wave: 'sine' },
];
const frog: Call = (rnd) => {
  const freq = 150 + rnd() * 70;
  return Array.from({ length: 2 + Math.floor(rnd() * 2) }, (_, i) => ({ at: i * 0.27, freq, endFreq: freq * 0.66, sec: 0.16, volume: 0.03, wave: 'triangle' }));
};
const drip: Call = (rnd) => {
  const freq = 820 + rnd() * 500;
  // And once more, from the far wall
  return [1, 0.35, 0.14].map((loud, i) => ({ at: i * 0.19, freq, endFreq: freq * 1.7, sec: 0.07, volume: 0.022 * loud, wave: 'sine' }));
};
const gull: Call = (rnd) => {
  const freq = 1250 + rnd() * 250;
  return Array.from({ length: 2 + Math.floor(rnd() * 3) }, (_, i) => ({ at: i * 0.3, freq: freq * 1.12, endFreq: freq * 0.72, sec: 0.24, volume: 0.011, wave: 'triangle' }));
};

export function getCalls(place: Place): readonly Call[] {
  // At home there is the fire, and that is plenty
  if (place.isHome) return [];
  if (place.isInside) return [drip];
  if (place.act === 2) return place.isNight ? [frog, cricket, drip] : [frog, drip, songbird];
  if (place.act === 3) return place.isNight ? [cricket] : [gull];
  return place.isNight ? [cricket, cricket, owl] : [songbird, songbird, songbird, cuckoo];
}

export function pickCall(place: Place, rnd: () => number): CallNote[] {
  const calls = getCalls(place);
  return calls.length === 0 ? [] : calls[Math.floor(rnd() * calls.length)](rnd);
}

/** How wide a step sounds on each ground: low for earth, bright for stone. */
export const STEPS: Record<Ground, { freq: number; endFreq: number; sec: number; volume: number }> = {
  grass: { freq: 950, endFreq: 420, sec: 0.07, volume: 0.022 },
  sand: { freq: 2300, endFreq: 1100, sec: 0.1, volume: 0.016 },
  stone: { freq: 1500, endFreq: 700, sec: 0.045, volume: 0.024 },
  wood: { freq: 420, endFreq: 210, sec: 0.06, volume: 0.045 },
};
