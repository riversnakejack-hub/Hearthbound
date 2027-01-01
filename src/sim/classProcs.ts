import type { ClassId, SpellId } from './types';

/**
 * Reactive Class Proc Loops ("Can't Stop Pressing Buttons"):
 * - Hearth Warden: Lantern Resonance (3 melee/basic hits -> next Hearthbolt / Starlight Lance crits + 140px shockwave)
 * - Ember Pyromancer: Pyre Surge / Hot Streak (2 crits in 6s or 4 hits -> free 0-CD, +30% radius, double-burn Mortar / Kindle Ring)
 * - Ironbark Knight: Briar Retaliate (Ward block or Shield Bash stagger -> +45% dmg, +40% radius, 8% Max HP heal Bastion Slam)
 */

export interface ClassProcState {
  classId: ClassId;
  /** Building charges toward ready (Warden 0..3, Pyromancer 0..2 crit / 0..4 hit, Knight 0..1). */
  stacks: number;
  maxStacks: number;
  /** Remaining duration when the proc is lit and ready to spend (0 = not ready). */
  readySec: number;
  /** Internal crit-streak decay timer for Pyromancer Hot Streak. */
  streakDecaySec: number;
  /** Secondary hit-pity counter for Pyromancer so non-crit streaks still ignite Pyre Surge. */
  hitPity: number;
}

export interface ClassProcMeta {
  name: string;
  icon: string;
  color: number;
  accent: number;
  empoweredSpells: readonly SpellId[];
  readyBanner: string;
  shortTip: string;
}

export const CLASS_PROC_META: Record<ClassId, ClassProcMeta> = {
  hearth_warden: {
    name: 'Lantern Resonance',
    icon: '✦',
    color: 0x63f2d6,
    accent: 0xffe48a,
    empoweredSpells: ['hearthbolt', 'starlight_lance'],
    readyBanner: '✦ LANTERN RESONANCE!',
    shortTip: 'Next Hearthbolt or Starlight Lance guaranteed-crits + starlight shockwave (+35% dmg)',
  },
  ember_pyromancer: {
    name: 'Pyre Surge',
    icon: '🔥',
    color: 0xff6b2b,
    accent: 0xfff099,
    empoweredSpells: ['kindle_ring', 'phoenix_mortar'],
    readyBanner: '🔥 PYRE SURGE!',
    shortTip: 'Next Kindle Ring or Phoenix Mortar is instant (no CD), +30% radius & double ember burn!',
  },
  ironbark_knight: {
    name: 'Briar Retaliate',
    icon: '🛡️',
    color: 0x7ef08a,
    accent: 0xffd56b,
    empoweredSpells: ['bastion_slam'],
    readyBanner: '🛡️ BRIAR RETALIATE!',
    shortTip: 'Next Bastion Slam deals +45% dmg, +40% radius, and heals 8% Max HP!',
  },
};

export const CLASS_PROC_READY_DURATION_SEC = 8.0;
const PYRO_CRIT_WINDOW_SEC = 6.0;

export function createClassProcState(classId: ClassId): ClassProcState {
  return {
    classId,
    stacks: 0,
    maxStacks: classId === 'hearth_warden' ? 3 : classId === 'ember_pyromancer' ? 2 : 1,
    readySec: 0,
    streakDecaySec: 0,
    hitPity: 0,
  };
}

export function isClassProcReady(state: ClassProcState): boolean {
  return state.readySec > 0;
}

export function isSpellEmpoweredByProc(state: ClassProcState, spellId: SpellId): boolean {
  return state.readySec > 0 && CLASS_PROC_META[state.classId].empoweredSpells.includes(spellId);
}

export function stepClassProc(state: ClassProcState, dt: number): ClassProcState {
  let { readySec, streakDecaySec, stacks } = state;
  if (readySec > 0) {
    readySec = Math.max(0, readySec - dt);
  }
  if (streakDecaySec > 0) {
    streakDecaySec = Math.max(0, streakDecaySec - dt);
    if (streakDecaySec === 0 && state.classId === 'ember_pyromancer' && readySec === 0) {
      stacks = 0;
    }
  }
  if (readySec === state.readySec && streakDecaySec === state.streakDecaySec && stacks === state.stacks) {
    return state;
  }
  return { ...state, readySec, streakDecaySec, stacks };
}

/** Triggers a proc charge from a spell hit, crit, Ward block, stagger, or Perfect Hop. */
export function advanceClassProc(
  state: ClassProcState,
  event:
    | { kind: 'spell_hit'; spellId: SpellId; isCrit: boolean }
    | { kind: 'ward_absorb' }
    | { kind: 'stagger_or_interrupt' }
    | { kind: 'perfect_hop' },
): { next: ClassProcState; justIgnited: boolean } {
  // Always ensure class matches
  const base = state;

  if (event.kind === 'perfect_hop' || event.kind === 'stagger_or_interrupt') {
    if (base.classId === 'ironbark_knight' || event.kind === 'stagger_or_interrupt') {
      const wasReady = base.readySec > 0;
      return {
        next: { ...base, stacks: base.maxStacks, readySec: CLASS_PROC_READY_DURATION_SEC, hitPity: 0 },
        justIgnited: !wasReady,
      };
    }
    // Perfect Hop gives +1 charge for Warden/Pyro (or ignites if already at max-1)
    const nextStacks = Math.min(base.maxStacks, base.stacks + 1);
    if (nextStacks >= base.maxStacks) {
      const wasReady = base.readySec > 0;
      return {
        next: { ...base, stacks: 0, readySec: CLASS_PROC_READY_DURATION_SEC, streakDecaySec: 0, hitPity: 0 },
        justIgnited: !wasReady,
      };
    }
    return { next: { ...base, stacks: nextStacks, streakDecaySec: PYRO_CRIT_WINDOW_SEC }, justIgnited: false };
  }

  if (base.classId === 'hearth_warden' && event.kind === 'spell_hit') {
    if (event.spellId === 'ember_strike' || event.spellId === 'briar_nova') {
      if (base.readySec > 0) return { next: base, justIgnited: false };
      const nextStacks = base.stacks + (event.isCrit ? 2 : 1);
      if (nextStacks >= base.maxStacks) {
        return {
          next: { ...base, stacks: 0, readySec: CLASS_PROC_READY_DURATION_SEC },
          justIgnited: true,
        };
      }
      return { next: { ...base, stacks: nextStacks }, justIgnited: false };
    }
  }

  if (base.classId === 'ember_pyromancer' && event.kind === 'spell_hit') {
    if (base.readySec > 0) return { next: base, justIgnited: false };
    if (event.spellId === 'cinder_dart' || event.spellId === 'hearthbolt') {
      const nextPity = base.hitPity + 1;
      const nextStacks = event.isCrit ? base.stacks + 1 : base.stacks;
      if (nextStacks >= base.maxStacks || nextPity >= 4) {
        return {
          next: { ...base, stacks: 0, readySec: CLASS_PROC_READY_DURATION_SEC, streakDecaySec: 0, hitPity: 0 },
          justIgnited: true,
        };
      }
      return {
        next: {
          ...base,
          stacks: nextStacks,
          streakDecaySec: event.isCrit ? PYRO_CRIT_WINDOW_SEC : base.streakDecaySec,
          hitPity: nextPity,
        },
        justIgnited: false,
      };
    }
  }

  if (base.classId === 'ironbark_knight') {
    if (event.kind === 'ward_absorb') {
      const wasReady = base.readySec > 0;
      return {
        next: { ...base, stacks: base.maxStacks, readySec: CLASS_PROC_READY_DURATION_SEC },
        justIgnited: !wasReady,
      };
    }
    if (event.kind === 'spell_hit' && event.spellId === 'shield_bash') {
      const wasReady = base.readySec > 0;
      return {
        next: { ...base, stacks: base.maxStacks, readySec: CLASS_PROC_READY_DURATION_SEC },
        justIgnited: !wasReady,
      };
    }
  }

  return { next: base, justIgnited: false };
}

export interface ProcSpendResult {
  next: ClassProcState;
  consumed: boolean;
  damageMult: number;
  radiusMult: number;
  guaranteedCrit: boolean;
  skipCooldown: boolean;
  shockwaveRadius: number;
  healPctMaxHp: number;
  doubleBurnPatch: boolean;
}

/** Consumes an active class proc when casting an empowered spell. */
export function consumeClassProc(state: ClassProcState, spellId: SpellId): ProcSpendResult {
  if (!isSpellEmpoweredByProc(state, spellId)) {
    return {
      next: state,
      consumed: false,
      damageMult: 1,
      radiusMult: 1,
      guaranteedCrit: false,
      skipCooldown: false,
      shockwaveRadius: 0,
      healPctMaxHp: 0,
      doubleBurnPatch: false,
    };
  }
  const cleared: ClassProcState = { ...state, stacks: 0, readySec: 0, streakDecaySec: 0, hitPity: 0 };
  if (state.classId === 'hearth_warden') {
    return {
      next: cleared,
      consumed: true,
      damageMult: 1.35,
      radiusMult: 1,
      guaranteedCrit: true,
      skipCooldown: false,
      shockwaveRadius: 140,
      healPctMaxHp: 0,
      doubleBurnPatch: false,
    };
  }
  if (state.classId === 'ember_pyromancer') {
    return {
      next: cleared,
      consumed: true,
      damageMult: 1.2,
      radiusMult: 1.3,
      guaranteedCrit: false,
      skipCooldown: true,
      shockwaveRadius: 0,
      healPctMaxHp: 0,
      doubleBurnPatch: true,
    };
  }
  return {
    next: cleared,
    consumed: true,
    damageMult: 1.45,
    radiusMult: 1.4,
    guaranteedCrit: false,
    skipCooldown: false,
    shockwaveRadius: 0,
    healPctMaxHp: 0.08,
    doubleBurnPatch: false,
  };
}
