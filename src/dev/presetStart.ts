import { makeStartingSave, readPreset, STARTS, TIERS, type PresetRequest } from './startingPoints';

/**
 * `?preset=…`: start as a ready-made hero. While it is on, every `hearthbound.*` key lives in memory only, so the
 * player's real saves are neither read nor written, whatever happens in the test. A reload starts it afresh.
 */
export function installPreset(): PresetRequest | null {
  const asked = new URLSearchParams(window.location.search).get('preset');
  if (asked === null) return null;
  const preset = readPreset(window.location.search);
  if (!preset) {
    console.warn(`[Hearthbound] No starting point "${asked}". Use one of: ${Object.keys(STARTS).join(', ')}, then -${TIERS.join(', -')}`);
    return null;
  }
  const kept = new Map<string, string>([['hearthbound.save.v2', JSON.stringify(makeStartingSave(preset.classId, preset.tier, preset.start))]]);
  const isOurs = (key: string) => key.startsWith('hearthbound.');
  const { getItem, setItem, removeItem } = Storage.prototype;
  Storage.prototype.getItem = function (key) {
    return isOurs(key) ? (kept.get(key) ?? null) : getItem.call(this, key);
  };
  Storage.prototype.setItem = function (key, value) {
    if (isOurs(key)) kept.set(key, String(value));
    else setItem.call(this, key, value);
  };
  Storage.prototype.removeItem = function (key) {
    if (isOurs(key)) kept.delete(key);
    else removeItem.call(this, key);
  };
  document.title = `TEST ${preset.name} · Hearthbound`;
  (window as { __hbPreset?: PresetRequest }).__hbPreset = preset;
  return preset;
}
