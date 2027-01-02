import type { GardenToolId } from '../data/garden';
import { FURNITURE_MAP } from '../data/housing';
import { buyGardenTool, declineOrder, fillOrder } from './garden';
import type { FurnitureId, HousingState, SeedId } from './types';

export type GardenAction = { kind: 'tool'; id: GardenToolId } | { kind: 'fill'; orderId: number } | { kind: 'decline'; orderId: number } | { kind: 'pick'; seedId: SeedId };

export interface GardenResult {
  housing: HousingState;
  /** What the hero's Dust changes by. */
  dust: number;
  sound: 'pay' | 'pick' | null;
  message: string;
  gift?: { id: FurnitureId; note: string };
}

/** Everything the garden window can ask for, apart from planting, water and harvest. */
export function runGardenAction(housing: HousingState, action: GardenAction, dust: number, nowMs: number): GardenResult {
  switch (action.kind) {
    case 'tool': {
      const res = buyGardenTool(housing, action.id, dust);
      return { housing: res.housing, dust: -res.dustSpent, sound: res.ok ? 'pay' : null, message: res.message };
    }
    case 'fill': {
      const res = fillOrder(housing, action.orderId, nowMs);
      return {
        housing: res.housing,
        dust: res.dust,
        sound: res.ok ? 'pay' : null,
        message: res.message,
        ...(res.gift ? { gift: { id: res.gift, note: `${FURNITURE_MAP[res.gift].name}: a thank-you from everybody you fed.` } } : {}),
      };
    }
    case 'decline':
      return { housing: declineOrder(housing, action.orderId, nowMs), dust: 0, sound: 'pick', message: '📋 You take the note down. Somebody else will be hungry soon.' };
    case 'pick':
      return { housing: { ...housing, pickedSeed: action.seedId }, dust: 0, sound: null, message: '' };
  }
}
