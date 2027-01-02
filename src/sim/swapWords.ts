import { PASSIVE_TEXTS } from '../data/items';
import { HEARTH_RUNE_MAP } from './forging';
import { getRunePairs, getRuneSong, getSetProgress, getSpellPower } from './relics';
import type { ClassId, EquipmentMap, GearItem, RuneId } from './types';

const getRunes = (worn: EquipmentMap): Set<RuneId> => new Set(Object.values(worn).flatMap((i) => (i?.runeId ? [i.runeId] : [])));

/** Every power that wearing these things gives, by name. */
function getPowers(worn: EquipmentMap, classId: ClassId): Map<string, string> {
  const powers = new Map<string, string>();
  for (const item of Object.values(worn)) {
    if (!item) continue;
    if (item.passiveId && PASSIVE_TEXTS[item.passiveId]) powers.set(item.passiveId, `the power of ${item.name}`);
    const spell = getSpellPower(item, classId);
    if (spell) powers.set(spell, `the power of ${item.name}`);
  }
  for (const { set, two, four } of getSetProgress(worn)) {
    if (two) powers.set(`${set.id}2`, `the 2-piece bonus of ${set.name}`);
    if (four) powers.set(`${set.id}4`, `the 4-piece bonus of ${set.name}`);
  }
  for (const pair of getRunePairs(getRunes(worn))) powers.set(pair.id, `the rune pair ${pair.name}`);
  const song = getRuneSong(worn);
  if (song) powers.set(song.id, `the rune song ${song.name}`);
  return powers;
}

/** Powers, set bonuses and rune pairs won or lost by wearing another piece. A score alone hides these. */
export function getSwapPowers(candidate: GearItem, worn: EquipmentMap, classId: ClassId): { won: string[]; lost: string[] } {
  const now = getPowers(worn, classId);
  const then = getPowers({ ...worn, [candidate.slot]: candidate }, classId);
  const old = worn[candidate.slot];
  const lost = [...now].filter(([id]) => !then.has(id)).map(([, text]) => text);
  if (old?.runeId && !candidate.runeId) lost.push(`its ${HEARTH_RUNE_MAP[old.runeId].name}`);
  return { won: [...then].filter(([id]) => !now.has(id)).map(([, text]) => text), lost };
}
