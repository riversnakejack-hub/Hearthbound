import { expect, it } from 'vitest';
import { GEAR_PICTURES, getGearPictureId, getItemIcon } from './gearPictures';
import { ALL_CHASE_EPICS, SLOT_ICONS } from './items';
import { GEAR_SETS, NAMED_RARES } from './relics';

it('lists exactly the gear pictures that are there, each for a real piece', () => {
  const files = Object.keys(import.meta.glob('/public/assets/icons/gear/*.svg')).map((path) => path.split('/').pop()!.replace('.svg', ''));
  expect([...GEAR_PICTURES].sort()).toEqual(files.sort());
  const real = new Set([...ALL_CHASE_EPICS.map((e) => e.key), ...NAMED_RARES.map((n) => n.id as string), ...GEAR_SETS.flatMap((s) => Object.keys(s.pieces).map((slot) => `${s.id}_${slot}`))]);
  for (const id of GEAR_PICTURES) expect(real.has(id), id).toBe(true);
});

it('knows an epic, a named rare and a set piece apart, and plain gear keeps the picture of its slot', () => {
  const epic = ALL_CHASE_EPICS[0];
  expect(getGearPictureId({ rarity: 'epic', passiveId: epic.passiveId, slot: epic.slot })).toBe(epic.key);
  expect(getGearPictureId({ rarity: 'rare', spellPower: 'knight_skillet', slot: 'weapon' })).toBe('knight_skillet');
  expect(getGearPictureId({ rarity: 'rare', setId: 'night_watch', slot: 'helm' })).toBe('night_watch_helm');
  expect(getItemIcon({ rarity: 'common', slot: 'boots' })).toBe(SLOT_ICONS.boots);
});
