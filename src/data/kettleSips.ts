/** Small swigs from the bottom of the Deep Kettle. They last until you climb out. */
export type PlainSipId = 'strong' | 'quick' | 'sharp' | 'thick' | 'hearty' | 'kind' | 'light' | 'lucky';

export interface PlainSip {
  id: PlainSipId;
  icon: string;
  name: string;
  /** What one swig of it does. */
  text: string;
}

/** How often the same one can be taken. */
export const MOST_OF_ONE = 4;

export const PLAIN_SIPS: readonly PlainSip[] = [
  { id: 'strong', icon: '🔥', name: 'Strong Brew', text: '+10% Power' },
  { id: 'quick', icon: '⚡', name: 'Quick Infusion', text: '+7% Haste' },
  { id: 'sharp', icon: '🌶️', name: 'Sharp Ginger', text: '+6% Crit Chance' },
  { id: 'thick', icon: '🐢', name: 'Thick Broth', text: '7% less damage taken' },
  { id: 'hearty', icon: '🥔', name: 'Hearty Stew', text: '+12% Health' },
  { id: 'kind', icon: '🍯', name: 'Spoonful of Honey', text: 'Your own heals work 20% better' },
  { id: 'light', icon: '🪶', name: 'Light Foam', text: '+6% Move Speed, and hops are ready 10% sooner' },
  { id: 'lucky', icon: '🍀', name: 'Lucky Leaves', text: '+20% Magic Find' },
];
