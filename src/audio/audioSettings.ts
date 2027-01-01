export interface AudioSettings {
  /** All volumes are 0 to 100. */
  overall: number;
  music: number;
  effects: number;
  muted: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = { overall: 100, music: 70, effects: 100, muted: false };

/** Kept apart from the hero's save, so resetting a save never resets the volume. */
const STORAGE_KEY = 'hearthbound.audio.v1';

export function sanitizeAudioSettings(raw: unknown): AudioSettings {
  const from = (typeof raw === 'object' && raw !== null ? raw : {}) as Partial<Record<keyof AudioSettings, unknown>>;
  const volume = (key: 'overall' | 'music' | 'effects') => {
    const v = from[key];
    return typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(100, Math.max(0, v))) : DEFAULT_AUDIO_SETTINGS[key];
  };
  return { overall: volume('overall'), music: volume('music'), effects: volume('effects'), muted: from.muted === true };
}

export function loadAudioSettings(): AudioSettings {
  try {
    return sanitizeAudioSettings(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null'));
  } catch {
    return DEFAULT_AUDIO_SETTINGS;
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage full or blocked: the volume still applies for this visit
  }
}

/** Squared, because ears hear loudness in ratios: halfway on the slider should sound about half as loud. */
export function toGain(volume: number): number {
  return (volume / 100) ** 2;
}
