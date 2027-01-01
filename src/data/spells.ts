import type { ClassId, SpellDefinition, SpellId } from '../sim/types';
import { ART_MANIFEST } from './art-manifest';

export const WARDEN_SPELLS: readonly SpellDefinition[] = [
  {
    id: 'ember_strike',
    hotkey: '1',
    name: 'Ember Strike',
    school: 'ember',
    targetMode: 'enemy',
    range: 130,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.ember_strike,
    summary: 'A swift leaf-blade slash wreathed in hearth sparks.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 15, maxValue: 21, cooldownSec: 1.0, bonusText: 'Instant melee strike.' },
      2: { rank: 2, unlockLevel: 3, minValue: 26, maxValue: 35, cooldownSec: 0.95, bonusText: 'Stronger ember sear.' },
      3: { rank: 3, unlockLevel: 6, minValue: 40, maxValue: 53, cooldownSec: 0.9, bonusText: 'Blazing hearth cleave.' },
    },
  },
  {
    id: 'hearthbolt',
    hotkey: '2',
    name: 'Hearthbolt',
    school: 'ember',
    targetMode: 'enemy',
    range: 360,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.hearthbolt,
    summary: 'Launches a cozy bolt of golden campfire embers at your target.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 19, maxValue: 27, cooldownSec: 2.1, bonusText: 'Ranged ember orb.' },
      2: { rank: 2, unlockLevel: 3, minValue: 32, maxValue: 44, cooldownSec: 1.95, bonusText: 'Faster ember burst.' },
      3: { rank: 3, unlockLevel: 6, minValue: 49, maxValue: 65, cooldownSec: 1.8, bonusText: 'Radiant campfire comet.' },
    },
  },
  {
    id: 'briar_nova',
    hotkey: '3',
    name: 'Briar Nova',
    school: 'nature',
    targetMode: 'aoe_self',
    range: 0,
    radius: 175,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.briar_nova,
    summary: 'Unleashes a ring of glowing woodland briars, damaging all nearby foes.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 17, maxValue: 24, cooldownSec: 4.8, bonusText: 'Hits all foes within 175px.' },
      2: { rank: 2, unlockLevel: 3, minValue: 29, maxValue: 40, cooldownSec: 4.4, bonusText: 'Wider emerald pulse.' },
      3: { rank: 3, unlockLevel: 6, minValue: 46, maxValue: 60, cooldownSec: 4.0, bonusText: 'Overgrown ancient nova.' },
    },
  },
  {
    id: 'warmth_mend',
    hotkey: '4',
    name: 'Warmth Mend',
    school: 'hearth',
    targetMode: 'self',
    range: 0,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.warmth_mend,
    summary: 'Bathes yourself in comforting lantern light to restore health and cleanse Venom.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 28, maxValue: 38, cooldownSec: 9.0, bonusText: 'Heals & cleanses Venom.' },
      2: { rank: 2, unlockLevel: 3, minValue: 46, maxValue: 60, cooldownSec: 8.5, bonusText: 'Deeper hearth renewal.' },
      3: { rank: 3, unlockLevel: 6, minValue: 72, maxValue: 92, cooldownSec: 8.0, bonusText: 'Golden lantern renewal.' },
    },
  },
  {
    id: 'starlight_lance',
    hotkey: '5',
    name: 'Starlight Lance',
    school: 'hearth',
    targetMode: 'line_pierce',
    range: 430,
    radius: 44,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.starlight_lance,
    summary: 'Fires a piercing beam of golden-teal lantern light through all foes in a line, applying Lantern Mark (+20% damage taken for 4.5s).',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 26, maxValue: 36, cooldownSec: 7.2, bonusText: 'Pierces & Marks (+20% dmg).' },
      2: { rank: 2, unlockLevel: 3, minValue: 42, maxValue: 56, cooldownSec: 6.6, bonusText: 'Brighter piercing lance.' },
      3: { rank: 3, unlockLevel: 6, minValue: 64, maxValue: 82, cooldownSec: 6.0, bonusText: 'Radiant starlight beam.' },
    },
  },
];

export const PYROMANCER_SPELLS: readonly SpellDefinition[] = [
  {
    id: 'cinder_dart',
    hotkey: '1',
    name: 'Cinder Dart',
    school: 'ember',
    targetMode: 'enemy',
    range: 360,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.cinder_dart,
    summary: 'Flicks a nimble ranged spark dart at your target from afar.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 13, maxValue: 19, cooldownSec: 0.9, bonusText: 'Fast ranged primary.' },
      2: { rank: 2, unlockLevel: 3, minValue: 23, maxValue: 31, cooldownSec: 0.85, bonusText: 'Crisper ember bolt.' },
      3: { rank: 3, unlockLevel: 6, minValue: 35, maxValue: 47, cooldownSec: 0.8, bonusText: 'Blazing spark flurry.' },
    },
  },
  {
    id: 'hearthbolt',
    hotkey: '2',
    name: 'Hearthbolt',
    school: 'ember',
    targetMode: 'enemy',
    range: 390,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.hearthbolt,
    summary: 'Hurls a crackling golden fireball with heavy critical impact.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 22, maxValue: 31, cooldownSec: 2.1, bonusText: 'Heavy ranged fireball.' },
      2: { rank: 2, unlockLevel: 3, minValue: 36, maxValue: 49, cooldownSec: 1.95, bonusText: 'Hotter campfire burst.' },
      3: { rank: 3, unlockLevel: 6, minValue: 54, maxValue: 72, cooldownSec: 1.8, bonusText: 'Solar hearth comet.' },
    },
  },
  {
    id: 'kindle_ring',
    hotkey: '3',
    name: 'Kindle Ring',
    school: 'ember',
    targetMode: 'aoe_target',
    range: 360,
    radius: 135,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.kindle_ring,
    summary: 'Ignites a blazing ring of embers directly beneath your target and nearby enemies.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 20, maxValue: 28, cooldownSec: 5.0, bonusText: 'Ranged 135px ember blast.' },
      2: { rank: 2, unlockLevel: 3, minValue: 34, maxValue: 45, cooldownSec: 4.5, bonusText: 'Wider cinder detonation.' },
      3: { rank: 3, unlockLevel: 6, minValue: 50, maxValue: 66, cooldownSec: 4.0, bonusText: 'Wildfire ring burst.' },
    },
  },
  {
    id: 'soothe_flame',
    hotkey: '4',
    name: 'Soothe Flame',
    school: 'hearth',
    targetMode: 'self',
    range: 0,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.soothe_flame,
    summary: 'Wraps you in gentle golden hearthfire that restores health and purifies Venom.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 26, maxValue: 36, cooldownSec: 9.0, bonusText: 'Heals & cleanses Venom.' },
      2: { rank: 2, unlockLevel: 3, minValue: 44, maxValue: 58, cooldownSec: 8.5, bonusText: 'Warm ember restoration.' },
      3: { rank: 3, unlockLevel: 6, minValue: 68, maxValue: 88, cooldownSec: 8.0, bonusText: 'Radiant phoenix mend.' },
    },
  },
  {
    id: 'phoenix_mortar',
    hotkey: '5',
    name: 'Phoenix Mortar',
    school: 'ember',
    targetMode: 'aoe_target',
    range: 440,
    radius: 145,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.phoenix_mortar,
    summary: 'Lobs a radiant campfire meteor onto your target that explodes and leaves a 4s Burning Hearth Patch ticking damage to foes inside.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 28, maxValue: 38, cooldownSec: 8.2, bonusText: 'Blast + 4s Burning Patch.' },
      2: { rank: 2, unlockLevel: 3, minValue: 45, maxValue: 60, cooldownSec: 7.5, bonusText: 'Hotter meteor & patch.' },
      3: { rank: 3, unlockLevel: 6, minValue: 68, maxValue: 88, cooldownSec: 6.8, bonusText: 'Grand Phoenix Barrage.' },
    },
  },
];

export const KNIGHT_SPELLS: readonly SpellDefinition[] = [
  {
    id: 'oak_cleave',
    hotkey: '1',
    name: 'Oak Cleave',
    school: 'ember',
    targetMode: 'enemy',
    range: 140,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.oak_cleave,
    summary: 'Swings your heavy Ironbark Warhammer in a sturdy golden arc.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 16, maxValue: 23, cooldownSec: 0.95, bonusText: 'Heavy melee swing.' },
      2: { rank: 2, unlockLevel: 3, minValue: 28, maxValue: 38, cooldownSec: 0.9, bonusText: 'Crushing oak strike.' },
      3: { rank: 3, unlockLevel: 6, minValue: 44, maxValue: 58, cooldownSec: 0.85, bonusText: 'Titan timber cleave.' },
    },
  },
  {
    id: 'shield_bash',
    hotkey: '2',
    name: 'Shield Bash',
    school: 'hearth',
    targetMode: 'enemy',
    range: 175,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.shield_bash,
    summary: 'Slams your brass-trimmed tower shield into a foe, staggering them for 1.8s.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 20, maxValue: 28, cooldownSec: 3.4, bonusText: 'Staggers foe for 1.8s.' },
      2: { rank: 2, unlockLevel: 3, minValue: 34, maxValue: 46, cooldownSec: 3.1, bonusText: 'Heavier shield stagger.' },
      3: { rank: 3, unlockLevel: 6, minValue: 52, maxValue: 68, cooldownSec: 2.8, bonusText: 'Resounding bastion bash.' },
    },
  },
  {
    id: 'thorn_whirlwind',
    hotkey: '3',
    name: 'Thorn Whirlwind',
    school: 'nature',
    targetMode: 'aoe_self',
    range: 0,
    radius: 170,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.thorn_whirlwind,
    summary: 'Spins in a briar-steel whirlwind slicing every enemy around you.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 18, maxValue: 26, cooldownSec: 4.2, bonusText: 'Hits all foes within 170px.' },
      2: { rank: 2, unlockLevel: 3, minValue: 31, maxValue: 43, cooldownSec: 3.9, bonusText: 'Fiercer briar spin.' },
      3: { rank: 3, unlockLevel: 6, minValue: 48, maxValue: 64, cooldownSec: 3.6, bonusText: 'Ironbark tempest.' },
    },
  },
  {
    id: 'hearth_rally',
    hotkey: '4',
    name: 'Hearth Rally',
    school: 'hearth',
    targetMode: 'self',
    range: 0,
    radius: 0,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.hearth_rally,
    summary: 'Lifts your shield in a warm golden rally that heals, cleanses Venom, and reduces damage taken by 30% for 4s.',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 26, maxValue: 36, cooldownSec: 9.2, bonusText: 'Heal + Cleanse + 4s Ward.' },
      2: { rank: 2, unlockLevel: 3, minValue: 44, maxValue: 58, cooldownSec: 8.6, bonusText: 'Stronger rally & ward.' },
      3: { rank: 3, unlockLevel: 6, minValue: 68, maxValue: 88, cooldownSec: 8.0, bonusText: 'Unbreakable hearth rally.' },
    },
  },
  {
    id: 'bastion_slam',
    hotkey: '5',
    name: 'Bastion Slam',
    school: 'ember',
    targetMode: 'aoe_self',
    range: 0,
    radius: 220,
    castTimeSec: 0,
    icon: ART_MANIFEST.icons.bastion_slam,
    summary: 'Crashes your warhammer into the earth in a 220px golden shockwave, applying Lantern Mark (+20% damage taken for 4.5s).',
    ranks: {
      1: { rank: 1, unlockLevel: 1, minValue: 30, maxValue: 42, cooldownSec: 7.4, bonusText: '220px slam + Lantern Mark.' },
      2: { rank: 2, unlockLevel: 3, minValue: 48, maxValue: 64, cooldownSec: 6.8, bonusText: 'Seismic oak shockwave.' },
      3: { rank: 3, unlockLevel: 6, minValue: 72, maxValue: 94, cooldownSec: 6.2, bonusText: 'Sovereign earthshatter.' },
    },
  },
];

export const SPELLS: readonly SpellDefinition[] = WARDEN_SPELLS;

export function getSpellsForClass(classId: ClassId): readonly SpellDefinition[] {
  if (classId === 'ember_pyromancer') return PYROMANCER_SPELLS;
  if (classId === 'ironbark_knight') return KNIGHT_SPELLS;
  return WARDEN_SPELLS;
}

const spellById = new Map<SpellId, SpellDefinition>();
for (const s of [...WARDEN_SPELLS, ...PYROMANCER_SPELLS, ...KNIGHT_SPELLS]) {
  if (!spellById.has(s.id)) spellById.set(s.id, s);
}
export const ALL_SPELLS: readonly SpellDefinition[] = Array.from(spellById.values());

export const SPELL_MAP: Record<SpellId, SpellDefinition> = Object.fromEntries(
  ALL_SPELLS.map((s) => [s.id, s]),
) as Record<SpellId, SpellDefinition>;
