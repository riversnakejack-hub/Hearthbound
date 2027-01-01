import { describe, expect, it } from 'vitest';
import {
  advanceClassProc,
  consumeClassProc,
  createClassProcState,
  isClassProcReady,
  isSpellEmpoweredByProc,
  stepClassProc,
} from './classProcs';

describe('Reactive Class Proc Loops (Warden, Pyromancer, Knight)', () => {
  it('Hearth Warden builds 3 Lantern Resonance stacks and spends them for a guaranteed-crit shockwave', () => {
    let s = createClassProcState('hearth_warden');
    expect(isClassProcReady(s)).toBe(false);

    s = advanceClassProc(s, { kind: 'spell_hit', spellId: 'ember_strike', isCrit: false }).next;
    expect(s.stacks).toBe(1);
    const res2 = advanceClassProc(s, { kind: 'spell_hit', spellId: 'ember_strike', isCrit: true });
    s = res2.next;
    expect(res2.justIgnited).toBe(true);
    expect(isClassProcReady(s)).toBe(true);
    expect(isSpellEmpoweredByProc(s, 'hearthbolt')).toBe(true);
    expect(isSpellEmpoweredByProc(s, 'starlight_lance')).toBe(true);
    expect(isSpellEmpoweredByProc(s, 'ember_strike')).toBe(false);

    const spent = consumeClassProc(s, 'starlight_lance');
    expect(spent.consumed).toBe(true);
    expect(spent.guaranteedCrit).toBe(true);
    expect(spent.damageMult).toBe(1.35);
    expect(spent.shockwaveRadius).toBe(140);
    expect(isClassProcReady(spent.next)).toBe(false);
  });

  it('Ember Pyromancer ignites Pyre Surge on 2 crits or 4 hit-pity casts for a free wide Mortar/Kindle Ring', () => {
    let s = createClassProcState('ember_pyromancer');
    s = advanceClassProc(s, { kind: 'spell_hit', spellId: 'cinder_dart', isCrit: true }).next;
    expect(isClassProcReady(s)).toBe(false);
    const ignited = advanceClassProc(s, { kind: 'spell_hit', spellId: 'hearthbolt', isCrit: true });
    expect(ignited.justIgnited).toBe(true);
    expect(isSpellEmpoweredByProc(ignited.next, 'phoenix_mortar')).toBe(true);

    const spent = consumeClassProc(ignited.next, 'phoenix_mortar');
    expect(spent.consumed).toBe(true);
    expect(spent.skipCooldown).toBe(true);
    expect(spent.radiusMult).toBe(1.3);
    expect(spent.doubleBurnPatch).toBe(true);

    // Non-crit pity still triggers after 4 casts
    let pity = createClassProcState('ember_pyromancer');
    for (let i = 0; i < 3; i++) {
      pity = advanceClassProc(pity, { kind: 'spell_hit', spellId: 'cinder_dart', isCrit: false }).next;
      expect(isClassProcReady(pity)).toBe(false);
    }
    const fourth = advanceClassProc(pity, { kind: 'spell_hit', spellId: 'cinder_dart', isCrit: false });
    expect(fourth.justIgnited).toBe(true);
  });

  it('Ironbark Knight triggers Briar Retaliate on Ward absorb or Shield Bash and heals on Bastion Slam', () => {
    let s = createClassProcState('ironbark_knight');
    const absorbed = advanceClassProc(s, { kind: 'ward_absorb' });
    expect(absorbed.justIgnited).toBe(true);
    expect(isSpellEmpoweredByProc(absorbed.next, 'bastion_slam')).toBe(true);

    const spent = consumeClassProc(absorbed.next, 'bastion_slam');
    expect(spent.consumed).toBe(true);
    expect(spent.damageMult).toBe(1.45);
    expect(spent.radiusMult).toBe(1.4);
    expect(spent.healPctMaxHp).toBe(0.08);

    // Decays cleanly over time
    const decayed = stepClassProc(absorbed.next, 9.0);
    expect(isClassProcReady(decayed)).toBe(false);
  });
});
