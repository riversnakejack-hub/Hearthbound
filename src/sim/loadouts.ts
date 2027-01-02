import { isCollectible } from './relics';
import { evaluateItemUpgrade } from './stats';
import type {
  ClassId,
  EquipmentMap,
  GearItem,
  GearSlot,
  SpellMorphChoice,
  SpellMorphSlot,
  TalentId,
  TransmogMap,
} from './types';

export type LootFilterMode = 'off' | 'common' | 'uncommon' | 'rare';

export const MAX_BUILD_LOADOUTS = 3;

export interface BuildLoadout {
  id: string;
  name: string;
  classId: ClassId;
  equippedIds: Partial<Record<GearSlot, string>>;
  talents: Partial<Record<TalentId, number>>;
  spellMorphs: Partial<Record<SpellMorphSlot, SpellMorphChoice>>;
  transmog: TransmogMap;
}

const SLOTS: readonly GearSlot[] = ['weapon', 'helm', 'chest', 'boots', 'trinket'];

/**
 * Pure Cozy Loot Filter guard:
 * Only auto-salvages plain drops of the chosen rarity or below, when the slot is already filled, the drop is NOT a
 * collectible (Set / Named Rare), NOT an Epic, and NOT a class-weighted upgrade.
 */
export function shouldAutoSalvageDrop(
  item: GearItem,
  mode: LootFilterMode,
  equipped: EquipmentMap,
  classId: ClassId,
): boolean {
  if (mode === 'off') return false;
  if (item.rarity === 'epic' || (item.rarity === 'rare' && mode !== 'rare')) return false;
  if (mode === 'common' && item.rarity !== 'common') return false;
  if (isCollectible(item)) return false;
  if (!equipped[item.slot]) return false;
  const evalRes = evaluateItemUpgrade(item, equipped[item.slot], classId, equipped);
  if (evalRes.verdict === 'upgrade') return false;
  return true;
}

/** What “Salvage Junk” takes: common and uncommon pieces that are neither better than what is worn nor part of something. */
export const isJunk = (item: GearItem, equipped: EquipmentMap, classId: ClassId, lockedIds: readonly string[]): boolean =>
  !lockedIds.includes(item.id) && shouldAutoSalvageDrop(item, 'uncommon', equipped, classId);

export function sanitizeLootFilterMode(raw: unknown): LootFilterMode {
  return raw === 'common' || raw === 'uncommon' || raw === 'rare' ? raw : 'off';
}

export function sanitizeBuildLoadouts(raw: unknown): BuildLoadout[] {
  if (!Array.isArray(raw)) return [];
  const out: BuildLoadout[] = [];
  const validClasses = new Set<ClassId>(['hearth_warden', 'ember_pyromancer', 'ironbark_knight']);
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    if (typeof rec.id !== 'string' || typeof rec.name !== 'string') continue;
    if (!validClasses.has(rec.classId as ClassId)) continue;
    const equippedIds: Partial<Record<GearSlot, string>> = {};
    if (rec.equippedIds && typeof rec.equippedIds === 'object') {
      const eRec = rec.equippedIds as Record<string, unknown>;
      for (const s of SLOTS) {
        if (typeof eRec[s] === 'string' && eRec[s]) equippedIds[s] = eRec[s] as string;
      }
    }
    const talents: Partial<Record<TalentId, number>> = {};
    if (rec.talents && typeof rec.talents === 'object') {
      for (const [k, v] of Object.entries(rec.talents as Record<string, unknown>)) {
        if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
          talents[k as TalentId] = Math.floor(v);
        }
      }
    }
    const spellMorphs: Partial<Record<SpellMorphSlot, SpellMorphChoice>> = {};
    if (rec.spellMorphs && typeof rec.spellMorphs === 'object') {
      for (const s of ['slot2', 'slot3', 'slot5', 'slot6'] as const) {
        const mv = (rec.spellMorphs as Record<string, unknown>)[s];
        if (mv === 'a' || mv === 'b' || mv === 'c') spellMorphs[s] = mv;
      }
    }
    const transmog: TransmogMap = {};
    if (rec.transmog && typeof rec.transmog === 'object') {
      for (const s of SLOTS) {
        const tv = (rec.transmog as Record<string, unknown>)[s];
        if (typeof tv === 'string' && tv) transmog[s] = tv as TransmogMap[GearSlot];
      }
    }
    out.push({
      id: rec.id.slice(0, 40),
      name: rec.name.trim().slice(0, 26) || 'Saved Build',
      classId: rec.classId as ClassId,
      equippedIds,
      talents,
      spellMorphs,
      transmog,
    });
    if (out.length >= MAX_BUILD_LOADOUTS * 3) break;
  }
  return out;
}

/** Captures current gear IDs, talents, morphs, and transmog into a named preset for the active class (up to 3 per class). */
export function saveBuildLoadout(
  existing: readonly BuildLoadout[],
  slotIdx: number,
  name: string,
  current: {
    classId: ClassId;
    equipped: EquipmentMap;
    talents: Partial<Record<TalentId, number>>;
    spellMorphs: Partial<Record<SpellMorphSlot, SpellMorphChoice>>;
    transmog: TransmogMap;
  },
): { loadouts: BuildLoadout[]; saved: BuildLoadout } {
  const safeSlot = Math.max(0, Math.min(MAX_BUILD_LOADOUTS - 1, Math.floor(slotIdx)));
  const id = `${current.classId}-preset-${safeSlot + 1}`;
  const cleanName = name.trim().slice(0, 26) || `Preset ${safeSlot + 1}`;
  const equippedIds: Partial<Record<GearSlot, string>> = {};
  for (const s of SLOTS) {
    const it = current.equipped[s];
    if (it) equippedIds[s] = it.id;
  }
  const saved: BuildLoadout = {
    id,
    name: cleanName,
    classId: current.classId,
    equippedIds,
    talents: { ...current.talents },
    spellMorphs: { ...current.spellMorphs },
    transmog: { ...current.transmog },
  };
  const filtered = existing.filter((l) => l.id !== id);
  return { loadouts: [...filtered, saved], saved };
}

export function deleteBuildLoadout(existing: readonly BuildLoadout[], id: string): BuildLoadout[] {
  return existing.filter((l) => l.id !== id);
}

/**
 * Applies a saved loadout cleanly without duplicating or losing items:
 * Pulls matching items from Equipped or Bag (never steals from Stash so vault stays sacred),
 * swapping displaced items into Bag. Also restores Talents, Spell Morphs, and Transmog.
 */
export function applyBuildLoadout(
  loadout: BuildLoadout,
  current: {
    classId: ClassId;
    equipped: EquipmentMap;
    bag: readonly GearItem[];
    talents: Partial<Record<TalentId, number>>;
    spellMorphs: Partial<Record<SpellMorphSlot, SpellMorphChoice>>;
    transmog: TransmogMap;
  },
): {
  ok: boolean;
  equipped: EquipmentMap;
  bag: GearItem[];
  talents: Partial<Record<TalentId, number>>;
  spellMorphs: Partial<Record<SpellMorphSlot, SpellMorphChoice>>;
  transmog: TransmogMap;
  swappedCount: number;
  missingCount: number;
  message: string;
} {
  if (loadout.classId !== current.classId) {
    return {
      ok: false,
      equipped: current.equipped,
      bag: [...current.bag],
      talents: current.talents,
      spellMorphs: current.spellMorphs,
      transmog: current.transmog,
      swappedCount: 0,
      missingCount: 0,
      message: `Switch to ${loadout.classId.replace('_', ' ')} to equip “${loadout.name}”.`,
    };
  }

  const nextEquipped: EquipmentMap = { ...current.equipped };
  const nextBag: GearItem[] = [...current.bag];
  let swappedCount = 0;
  let missingCount = 0;

  for (const slot of SLOTS) {
    const wantId = loadout.equippedIds[slot];
    if (!wantId) continue;
    if (nextEquipped[slot]?.id === wantId) continue;
    const bagIdx = nextBag.findIndex((i) => i.id === wantId && i.slot === slot);
    if (bagIdx === -1) {
      missingCount += 1;
      continue;
    }
    const [picked] = nextBag.splice(bagIdx, 1);
    const prev = nextEquipped[slot];
    nextEquipped[slot] = picked;
    if (prev) nextBag.unshift(prev);
    swappedCount += 1;
  }

  const missNote = missingCount > 0 ? ` (${missingCount} saved item${missingCount === 1 ? '' : 's'} not in bag)` : '';
  return {
    ok: true,
    equipped: nextEquipped,
    bag: nextBag,
    talents: { ...loadout.talents },
    spellMorphs: { ...loadout.spellMorphs },
    transmog: { ...loadout.transmog },
    swappedCount,
    missingCount,
    message: `⚡ Loaded build “${loadout.name}” (${swappedCount} gear swap${swappedCount === 1 ? '' : 's'}, talents & morphs restored)${missNote}.`,
  };
}
