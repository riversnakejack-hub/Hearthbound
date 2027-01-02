import type { FurnitureId } from '../sim/types';
import { FOUND_FURNITURE, FURNITURE_CATALOG } from './housing';

export interface ComfortLevel {
  points: number;
  name: string;
  mealBonus: number;
}

/** Points are different pieces standing in the house, both floors together. */
export const COMFORT_LEVELS: readonly ComfortLevel[] = [
  { points: 0, name: 'Bare', mealBonus: 0 },
  { points: 6, name: 'Snug', mealBonus: 0.2 },
  { points: 12, name: 'Cozy', mealBonus: 0.4 },
  { points: 20, name: 'Homely', mealBonus: 0.6 },
  { points: 30, name: 'Splendid', mealBonus: 0.8 },
];

/** Also the id of the deed that the finished set earns. */
export type HomeSetId = 'winter_home' | 'egg_home' | 'spooky_home' | 'lair_home_1' | 'lair_home_2' | 'reading_home';

export interface HomeSet {
  id: HomeSetId;
  name: string;
  icon: string;
  pieces: readonly FurnitureId[];
}

const ofHoliday = (id: 'christmas' | 'easter' | 'halloween') => FURNITURE_CATALOG.filter((f) => f.holiday === id).map((f) => f.id);
const ofAct = (act: 1 | 2) => FOUND_FURNITURE.filter((f) => f.find.act === act).map((f) => f.id);

export const HOME_SETS: readonly HomeSet[] = [
  { id: 'reading_home', name: 'Reading Corner', icon: '📚', pieces: ['armchair', 'bookshelf', 'lantern_stand', 'hearth_rug', 'tea_kettle_set', 'wall_painting'] },
  { id: 'lair_home_1', name: 'Pinewood Lair', icon: '🐻', pieces: ofAct(1) },
  { id: 'lair_home_2', name: 'Sunken Lair', icon: '🦪', pieces: ofAct(2) },
  { id: 'winter_home', name: 'Christmas at Home', icon: '🎄', pieces: ofHoliday('christmas') },
  { id: 'egg_home', name: 'The Great Egg Hunt', icon: '🐣', pieces: ofHoliday('easter') },
  { id: 'spooky_home', name: 'Halloween Night', icon: '🎃', pieces: ofHoliday('halloween') },
];
