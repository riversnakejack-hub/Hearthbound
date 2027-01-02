import { describe, expect, it } from 'vitest';
import { sanitizeScreenSettings } from './screenSettings';

describe('screen settings', () => {
  it('start plain, and calm for people whose computer asks for less motion', () => {
    expect(sanitizeScreenSettings(null)).toEqual({ text: 'normal', calmScreen: false, brightWarnings: false });
    expect(sanitizeScreenSettings(null, true).calmScreen).toBe(true);
    expect(sanitizeScreenSettings({ calmScreen: false }, true).calmScreen).toBe(false);
  });

  it('keep what was chosen and drop nonsense', () => {
    const chosen = { text: 'larger', calmScreen: true, brightWarnings: true };
    expect(sanitizeScreenSettings(chosen)).toEqual(chosen);
    expect(sanitizeScreenSettings({ text: 'gigantic', calmScreen: 'yes', brightWarnings: 1 })).toEqual({ text: 'normal', calmScreen: false, brightWarnings: false });
  });
});
