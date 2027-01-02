import { MUSIC_TRACKS, type MusicTrackId, type MusicVoice } from '../data/music';
import { readPart, type MusicCue, type ScoreNote } from './score';

interface Instrument {
  /** [multiple of the note's pitch, waveform, loudness] */
  partials: ReadonlyArray<readonly [number, OscillatorType, number]>;
  brightnessHz: number;
  attackSec: number;
  /** Plucked and struck instruments die away over this long; the rest hold for the length of the note. */
  ringSec?: number;
  releaseSec?: number;
  vibratoCents?: number;
  /** Pitch falls from this many times the note, like a drum skin. */
  dropFrom?: number;
}

const INSTRUMENTS: Record<Exclude<MusicVoice, 'shaker'>, Instrument> = {
  musicbox: { partials: [[1, 'sine', 1], [3, 'sine', 0.16], [5.4, 'sine', 0.05]], brightnessHz: 6000, attackSec: 0.004, ringSec: 1.5 },
  guitar: { partials: [[1, 'triangle', 1], [2, 'sine', 0.22]], brightnessHz: 1500, attackSec: 0.008, ringSec: 1.1 },
  pad: { partials: [[1, 'triangle', 0.6], [1.004, 'sawtooth', 0.28]], brightnessHz: 620, attackSec: 0.5, releaseSec: 0.7 },
  flute: { partials: [[1, 'sine', 1], [2, 'sine', 0.2], [3, 'sine', 0.06]], brightnessHz: 3200, attackSec: 0.07, releaseSec: 0.16, vibratoCents: 11 },
  bass: { partials: [[1, 'triangle', 1], [2, 'sine', 0.3]], brightnessHz: 560, attackSec: 0.01, ringSec: 0.8 },
  cello: { partials: [[1, 'sawtooth', 0.7], [1.006, 'sawtooth', 0.4]], brightnessHz: 760, attackSec: 0.012, ringSec: 0.34 },
  horn: { partials: [[1, 'sawtooth', 0.6], [2, 'sine', 0.25]], brightnessHz: 1050, attackSec: 0.05, releaseSec: 0.14, vibratoCents: 6 },
  drum: { partials: [[1, 'sine', 1]], brightnessHz: 900, attackSec: 0.003, ringSec: 0.3, dropFrom: 2.4 },
  bell: { partials: [[1, 'sine', 1], [2, 'sine', 0.42], [2.42, 'sine', 0.24], [4.08, 'sine', 0.12]], brightnessHz: 4200, attackSec: 0.005, ringSec: 2.5 },
};

/** Puts full volume comfortably under the spell and warning sounds. */
const TRACK_LEVEL: Record<MusicTrackId, number> = { campfire: 0.105, trail: 0.11, boss: 0.13, ruins: 0.11, bellkeeper: 0.135, joke: 0.115, tidecoast: 0.112, barnacle_king: 0.135 };
const OPEN_HZ = 16000;
const MUFFLED_HZ = 750;
/** Scheduling this far ahead rides out a slow frame while a new area loads. */
const LOOKAHEAD_SEC = 0.6;

interface Line {
  voice: MusicVoice;
  level: number;
  onPasses?: readonly number[];
  lengthEighths: number;
  starts: Map<number, ScoreNote>;
}

const LINES = Object.fromEntries(
  Object.entries(MUSIC_TRACKS).map(([id, t]) => [id, t.parts.map((p): Line => ({ ...p, ...readPart(p.notes, t.eighthsPerBar) }))]),
) as Record<MusicTrackId, Line[]>;

interface Deck {
  track: MusicTrackId;
  out: GainNode;
  nextEighth: number;
  nextAt: number;
}

/** Plays the score in `src/data/music.ts`. Takes any audio context, so a track can also be rendered offline. */
export class MusicPlayer {
  private readonly input: GainNode;
  private readonly stone: BiquadFilterNode;
  private readonly noise: AudioBuffer;
  private deck: Deck | null = null;
  /** Where each tune was left, so stepping out of camp and back does not restart it. */
  private readonly leftAt: Partial<Record<MusicTrackId, number>> = {};

  constructor(private readonly ctx: BaseAudioContext, out: AudioNode) {
    this.input = ctx.createGain();
    this.stone = ctx.createBiquadFilter();
    this.stone.type = 'lowpass';
    this.stone.frequency.value = OPEN_HZ;
    this.input.connect(this.stone);
    this.stone.connect(out);

    // A little room around the instruments
    const room = ctx.createConvolver();
    room.buffer = makeNoise(ctx, 2, 1.9);
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    this.stone.connect(room);
    room.connect(wet);
    wet.connect(out);

    this.noise = makeNoise(ctx, 1, 0.1);
  }

  get playing(): MusicTrackId | null {
    return this.deck?.track ?? null;
  }

  setCue(cue: MusicCue | null): void {
    const now = this.ctx.currentTime;
    if (cue) this.stone.frequency.setTargetAtTime(cue.muffled ? MUFFLED_HZ : OPEN_HZ, now, 0.4);
    if (this.playing === (cue?.track ?? null)) return;

    const old = this.deck;
    if (old) {
      const bar = MUSIC_TRACKS[old.track].eighthsPerBar;
      this.leftAt[old.track] = Math.floor(old.nextEighth / bar) * bar;
      old.out.gain.cancelScheduledValues(now);
      old.out.gain.setTargetAtTime(0, now, cue?.track === 'boss' ? 0.2 : 0.7);
      setTimeout(() => old.out.disconnect(), 6000);
    }
    this.deck = null;
    if (!cue) return;

    const out = this.ctx.createGain();
    out.gain.setValueAtTime(0, now);
    out.gain.setTargetAtTime(TRACK_LEVEL[cue.track], now, cue.track === 'boss' ? 0.05 : 0.9);
    out.connect(this.input);
    this.deck = {
      track: cue.track,
      out,
      nextEighth: cue.track === 'boss' ? 0 : (this.leftAt[cue.track] ?? 0),
      nextAt: now + (old ? 0.45 : 0.1),
    };
  }

  /** Call often: queues every note due before `untilSec`. */
  schedule(untilSec = this.ctx.currentTime + LOOKAHEAD_SEC): void {
    const deck = this.deck;
    if (!deck) return;
    const track = MUSIC_TRACKS[deck.track];
    const eighthSec = 30 / track.bpm;
    // Fell behind: pick up from here instead of playing every missed note at once
    if (deck.nextAt < this.ctx.currentTime) deck.nextAt = this.ctx.currentTime + 0.05;
    while (deck.nextAt < untilSec) {
      const pass = Math.floor(deck.nextEighth / (track.bars * track.eighthsPerBar)) % track.passes;
      for (const line of LINES[deck.track]) {
        if (line.onPasses && !line.onPasses.includes(pass)) continue;
        const note = line.starts.get(deck.nextEighth % line.lengthEighths);
        if (!note) continue;
        // Slightly uneven, like hands
        const level = line.level * (0.9 + Math.random() * 0.2);
        const at = deck.nextAt + Math.random() * 0.01;
        if (line.voice === 'shaker') this.playShaker(deck.out, at, level);
        else for (const midi of note.midi) this.playNote(deck.out, INSTRUMENTS[line.voice], midi, at, note.eighths * eighthSec, level);
      }
      deck.nextEighth++;
      deck.nextAt += eighthSec;
    }
  }

  private playNote(out: AudioNode, inst: Instrument, midi: number, at: number, lengthSec: number, level: number): void {
    const { ctx } = this;
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, at);
    env.gain.exponentialRampToValueAtTime(level, at + inst.attackSec);
    let end: number;
    if (inst.ringSec) {
      end = at + inst.ringSec;
    } else {
      const release = inst.releaseSec ?? 0.1;
      const letGo = at + Math.max(inst.attackSec, lengthSec - release * 0.4);
      env.gain.setValueAtTime(level, letGo);
      end = letGo + release;
    }
    env.gain.exponentialRampToValueAtTime(0.0001, end);

    const tone = ctx.createBiquadFilter();
    tone.type = 'lowpass';
    tone.frequency.value = inst.brightnessHz;
    tone.connect(env);
    env.connect(out);

    const oscs = inst.partials.map(([ratio, type, loudness]) => {
      const osc = ctx.createOscillator();
      const mix = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(hz * ratio * (inst.dropFrom ?? 1), at);
      if (inst.dropFrom) osc.frequency.exponentialRampToValueAtTime(hz * ratio, at + 0.07);
      mix.gain.value = loudness;
      osc.connect(mix);
      mix.connect(tone);
      return osc;
    });
    if (inst.vibratoCents && lengthSec > 0.4) {
      const wobble = ctx.createOscillator();
      const depth = ctx.createGain();
      wobble.frequency.value = 5.2;
      depth.gain.setValueAtTime(0, at);
      depth.gain.linearRampToValueAtTime(inst.vibratoCents, at + 0.4);
      wobble.connect(depth);
      for (const osc of oscs) depth.connect(osc.detune);
      oscs.push(wobble);
    }
    for (const osc of oscs) {
      osc.start(at);
      osc.stop(end + 0.03);
    }
  }

  private playShaker(out: AudioNode, at: number, level: number): void {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const bright = this.ctx.createBiquadFilter();
    bright.type = 'highpass';
    bright.frequency.value = 5200;
    const gain = this.ctx.createGain();
    gain.gain.value = level;
    src.connect(bright);
    bright.connect(gain);
    gain.connect(out);
    src.start(at);
  }
}

/** Noise that dies away: long and wide it is a room, short it is a shaker. */
function makeNoise(ctx: BaseAudioContext, channels: number, seconds: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(channels, len, ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  }
  return buffer;
}
