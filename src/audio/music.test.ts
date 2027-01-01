import { describe, expect, it } from 'vitest';
import { MUSIC_TRACKS } from '../data/music';
import { DEFAULT_AUDIO_SETTINGS, sanitizeAudioSettings, toGain } from './audioSettings';
import { pickMusic, readPart, toMidi, type MusicScene } from './score';

/** D major plus A#, the boss theme's one leading note. */
const D_MAJOR = new Set([2, 4, 6, 7, 9, 11, 1]);
const A_SHARP = 10;

describe('Music score', () => {
  for (const [id, track] of Object.entries(MUSIC_TRACKS)) {
    it(`${id}: every bar adds up and every line fits the track`, () => {
      for (const part of track.parts) {
        const line = readPart(part.notes, track.eighthsPerBar);
        expect((track.bars * track.eighthsPerBar) % line.lengthEighths).toBe(0);
        for (const pass of part.onPasses ?? []) expect(pass).toBeLessThan(track.passes);
      }
    });

    it(`${id}: stays in the key of the loot chimes`, () => {
      for (const part of track.parts) {
        for (const { midi } of readPart(part.notes, track.eighthsPerBar).starts.values()) {
          for (const m of midi) expect(D_MAJOR.has(m % 12) || (id === 'boss' && m % 12 === A_SHARP)).toBe(true);
        }
      }
    });
  }

  it('reads notes, and refuses wrong ones', () => {
    expect(toMidi('A4')).toBe(69);
    expect(toMidi('F#3')).toBe(54);
    expect(() => toMidi('H2')).toThrow();
    expect(() => readPart('A4:5', 6)).toThrow(/lasts 5/);
    expect(readPart('-:2 D3+A3:4', 6).starts).toEqual(new Map([[2, { midi: [50, 57], eighths: 4 }]]));
  });
});

describe('Choosing what to play', () => {
  const scene: MusicScene = { playing: null, distToCampfire: 2000, inDungeon: false, bossFight: false, finaleBeat: null };
  const track = (over: Partial<MusicScene>) => pickMusic({ ...scene, ...over })?.track ?? null;

  it('follows the hero between camp, trail, dungeon and boss', () => {
    expect(track({ distToCampfire: 100 })).toBe('campfire');
    expect(track({})).toBe('trail');
    expect(pickMusic({ ...scene, inDungeon: true })).toEqual({ track: 'trail', muffled: true });
    expect(pickMusic({ ...scene, inDungeon: true, bossFight: true })).toEqual({ track: 'boss', muffled: false });
  });

  it('does not flip back and forth at the edge of camp', () => {
    expect(track({ distToCampfire: 560, playing: 'campfire' })).toBe('campfire');
    expect(track({ distToCampfire: 560, playing: 'trail' })).toBe('trail');
  });

  it('leaves the quiet after Marcus quiet, until the chapter card', () => {
    expect(track({ finaleBeat: 'silenced', bossFight: true })).toBeNull();
    expect(track({ finaleBeat: 'bell', distToCampfire: 0 })).toBeNull();
    expect(track({ finaleBeat: 'card' })).toBe('campfire');
  });
});

describe('Volume settings', () => {
  it('repairs anything odd in storage', () => {
    expect(sanitizeAudioSettings(null)).toEqual(DEFAULT_AUDIO_SETTINGS);
    expect(sanitizeAudioSettings({ overall: 400, music: -5, effects: 'loud', muted: 'yes' })).toEqual({
      overall: 100,
      music: 0,
      effects: DEFAULT_AUDIO_SETTINGS.effects,
      muted: false,
    });
    expect(sanitizeAudioSettings({ music: 35, muted: true })).toMatchObject({ music: 35, muted: true });
  });

  it('is silent at 0, and today’s loudness at 100', () => {
    expect([toGain(0), toGain(100)]).toEqual([0, 1]);
    expect(toGain(50)).toBeLessThan(0.5);
  });
});
