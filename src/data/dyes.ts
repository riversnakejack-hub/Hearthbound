import type { ChestKind, DyeChannel, DyeId } from '../sim/types';

export interface DyeDef {
  id: DyeId;
  name: string;
  /** Primary vibrant hex color for Epic Looks, weapon glow, and swatches. */
  color: number;
  /** Secondary highlight hex color. */
  accent: number;
  cssHex: string;
  accentCss: string;
  /** Where this dye can drop: 'starter' (unlocked by default), 'chest' (any chest), 'brass' (brass/treasure/royal), 'royal' (rare chest drop). */
  source: 'starter' | 'chest' | 'brass' | 'royal';
  sourceHint: string;
}

export const DYE_CHANNELS: ReadonlyArray<{ id: DyeChannel; label: string; icon: string; desc: string }> = [
  { id: 'cloak', label: 'Outfit & Cloak', icon: '🧥', desc: 'Tints your tunic, armor, robes & cloak.' },
  { id: 'weapon', label: 'Weapon & Glow', icon: '⚔️', desc: 'Tints your weapon, aura glow & swing trail.' },
  { id: 'helm', label: 'Helm & Crown', icon: '👑', desc: 'Tints worn helms, hats, crowns & trinket glow.' },
];

export const DYES: readonly DyeDef[] = [
  {
    id: 'hearth_amber',
    name: 'Hearth Amber',
    color: 0xf2a84b,
    accent: 0xffe29a,
    cssHex: '#f2a84b',
    accentCss: '#ffe29a',
    source: 'starter',
    sourceHint: 'Starter Dye (Orin’s gift)',
  },
  {
    id: 'pine_moss',
    name: 'Pine Moss',
    color: 0x56b877,
    accent: 0xa8f0bc,
    cssHex: '#56b877',
    accentCss: '#a8f0bc',
    source: 'starter',
    sourceHint: 'Starter Dye (Orin’s gift)',
  },
  {
    id: 'cinder_crimson',
    name: 'Cinder Crimson',
    color: 0xe04e3d,
    accent: 0xffa082,
    cssHex: '#e04e3d',
    accentCss: '#ffa082',
    source: 'chest',
    sourceHint: 'Found in Wooden, Brass & Royal Chests',
  },
  {
    id: 'lantern_teal',
    name: 'Lantern Teal',
    color: 0x42d9c8,
    accent: 0xa6fff4,
    cssHex: '#42d9c8',
    accentCss: '#a6fff4',
    source: 'chest',
    sourceHint: 'Found in Wooden, Brass & Royal Chests',
  },
  {
    id: 'moonmoss_violet',
    name: 'Moonmoss Violet',
    color: 0x9b6bff,
    accent: 0xd6b8ff,
    cssHex: '#9b6bff',
    accentCss: '#d6b8ff',
    source: 'chest',
    sourceHint: 'Found in Wooden, Brass & Royal Chests',
  },
  {
    id: 'sunken_cobalt',
    name: 'Sunken Cobalt',
    color: 0x4c8ef5,
    accent: 0xa3ccff,
    cssHex: '#4c8ef5',
    accentCss: '#a3ccff',
    source: 'chest',
    sourceHint: 'Found in Wooden, Brass & Royal Chests',
  },
  {
    id: 'honey_ochre',
    name: 'Honey Ochre',
    color: 0xf0c446,
    accent: 0xfff0a8,
    cssHex: '#f0c446',
    accentCss: '#fff0a8',
    source: 'chest',
    sourceHint: 'Found in Wooden, Brass & Royal Chests',
  },
  {
    id: 'rose_thorn',
    name: 'Rose Thorn',
    color: 0xe8649b,
    accent: 0xffb3d3,
    cssHex: '#e8649b',
    accentCss: '#ffb3d3',
    source: 'brass',
    sourceHint: 'Found in Brass, Treasure & Royal Chests',
  },
  {
    id: 'frost_silver',
    name: 'Frost Silver',
    color: 0xc6d8ec,
    accent: 0xffffff,
    cssHex: '#c6d8ec',
    accentCss: '#ffffff',
    source: 'brass',
    sourceHint: 'Found in Brass, Treasure & Royal Chests',
  },
  {
    id: 'obsidian_soot',
    name: 'Obsidian Soot',
    color: 0x525b6e,
    accent: 0x9aa7bf,
    cssHex: '#525b6e',
    accentCss: '#9aa7bf',
    source: 'brass',
    sourceHint: 'Found in Brass, Treasure & Royal Chests',
  },
  {
    id: 'starlight_gold',
    name: 'Starlight Gold',
    color: 0xffe169,
    accent: 0xffffff,
    cssHex: '#ffe169',
    accentCss: '#ffffff',
    source: 'royal',
    sourceHint: 'Rare drop from Brass, Treasure & Royal Chests',
  },
  {
    id: 'abyssal_amethyst',
    name: 'Abyssal Amethyst',
    color: 0xc44dff,
    accent: 0xff9ef5,
    cssHex: '#c44dff',
    accentCss: '#ff9ef5',
    source: 'royal',
    sourceHint: 'Rare drop from Brass, Treasure & Royal Chests',
  },
  {
    id: 'amber_sunburst',
    name: 'Amber Sunburst',
    color: 0xf4a836,
    accent: 0xffe49e,
    cssHex: '#f4a836',
    accentCss: '#ffe49e',
    source: 'chest',
    sourceHint: 'Found along Amber Tidecoast & Driftwood Bottles',
  },
  {
    id: 'seafoam_glass',
    name: 'Seafoam Glass',
    color: 0x5ae6cc,
    accent: 0xd4fff7,
    cssHex: '#5ae6cc',
    accentCss: '#d4fff7',
    source: 'brass',
    sourceHint: 'Found in Amber Tidecoast Brass & Royal Chests',
  },
  {
    id: 'deep_kelp',
    name: 'Deep Kelp',
    color: 0x267a63,
    accent: 0x7fd9b8,
    cssHex: '#267a63',
    accentCss: '#7fd9b8',
    source: 'royal',
    sourceHint: 'Rare drop along Amber Tidecoast & Lighthouse Vaults',
  },
];

export const DYE_MAP = Object.fromEntries(DYES.map((d) => [d.id, d])) as Record<DyeId, DyeDef>;
export const ALL_DYE_IDS: readonly DyeId[] = DYES.map((d) => d.id);
export const STARTER_DYE_IDS: readonly DyeId[] = DYES.filter((d) => d.source === 'starter').map((d) => d.id);

export function canDyeDropFromChest(dye: DyeDef, kind: ChestKind): boolean {
  if (dye.source === 'starter') return false;
  if (dye.source === 'chest') return true;
  if (dye.source === 'brass') return kind === 'brass' || kind === 'treasure' || kind === 'royal';
  return kind === 'royal' || kind === 'treasure' || kind === 'brass';
}

/**
 * Gently blends a vibrant dye hex toward white so PixiJS `sprite.tint` visibly recolors
 * the base hero sprite without darkening ink outlines or facial details into mud.
 */
export function blendHeroSpriteTint(hex: number, strength = 0.48): number {
  const s = Math.max(0, Math.min(1, strength));
  const r = Math.round(((hex >> 16) & 0xff) * s + 255 * (1 - s));
  const g = Math.round(((hex >> 8) & 0xff) * s + 255 * (1 - s));
  const b = Math.round((hex & 0xff) * s + 255 * (1 - s));
  return (r << 16) | (g << 8) | b;
}
