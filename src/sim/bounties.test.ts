import { describe, expect, it } from 'vitest';
import { getSpellsForClass } from '../data/spells';
import { createActRun } from '../render/areaRuntime';
import {
  advanceBounties,
  CAMP_UPGRADES,
  canBuyCampUpgrade,
  createDefaultCampUpgrades,
  createDefaultCodex,
  createInitialBounties,
  getCampUpgradeCost,
  getKeepsakes,
  recordCodexEpic,
  replaceClaimedBounty,
} from './bounties';
import { computeHeroStats } from './stats';
import type { EquipmentMap } from './types';

function emptyGear(): EquipmentMap {
  return { weapon: null, helm: null, chest: null, boots: null, trinket: null };
}

describe('Hearthbound Milestone 4: 5-Spell Kits, Bounties, Camp Upgrades & Codex', () => {
  it('provides 6 distinct spells with hotkeys 1-6 (incl. 2m Ultimate) for both Warden and Ember Pyromancer', () => {
    const warden = getSpellsForClass('hearth_warden');
    const pyro = getSpellsForClass('ember_pyromancer');

    expect(warden).toHaveLength(6);
    expect(pyro).toHaveLength(6);
    expect(warden.map((s) => s.hotkey)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(pyro.map((s) => s.hotkey)).toEqual(['1', '2', '3', '4', '5', '6']);
    expect(pyro[4].id).toBe('phoenix_mortar');
    expect(warden[4].id).toBe('starlight_lance');
    expect(pyro[5].id).toBe('supernova_cataclysm');
    expect(warden[5].id).toBe('astral_hearthstorm');
  });

  it('tracks bounty progress and cycles in a fresh bounty when claimed', () => {
    let bounties = createInitialBounties();
    bounties = advanceBounties(bounties, 'slay_mobs', 3);
    const slay = bounties.find((b) => b.kind === 'slay_mobs')!;
    expect(slay.progress).toBe(slay.goal);

    const { bounties: next, claimed } = replaceClaimedBounty(bounties, slay.id, 1);
    expect(claimed?.id).toBe(slay.id);
    expect(next).toHaveLength(3);
    expect(next.some((b) => b.id === slay.id)).toBe(false);
  });

  it('only real bosses leave keepsakes, and buying everything takes several runs of them', () => {
    const boss = { tier: 'miniboss' } as const;
    expect(getKeepsakes(boss, 'cozy')).toBe(1);
    expect(getKeepsakes({ tier: 'actboss' }, 'heroic')).toBe(4);
    for (const other of [{ tier: 'normal' } as const, { ...boss, wildRank: 'named' as const }, { ...boss, eventId: 'x' }, { ...boss, isSummon: true }]) expect(getKeepsakes(other, 'cozy')).toBe(0);
    const all = CAMP_UPGRADES.reduce((sum, u) => sum + Array.from({ length: u.maxRank }, (_, r) => getCampUpgradeCost(r)).reduce((a, b) => a + b, 0), 0);
    for (const act of [1, 2] as const) {
      const { areas } = createActRun(act, 10, 'cozy', 5);
      const perRun = Object.values(areas).flatMap((a) => a!.mobs).reduce((sum, m) => sum + getKeepsakes(m, 'cozy'), 0);
      expect(perRun, `act ${act}`).toBeGreaterThanOrEqual(7);
      expect(all / perRun, `act ${act}`).toBeGreaterThan(4);
    }
  });

  it('applies permanent Camp Upgrades and Codex Chase Epic Magic Find to hero stats', () => {
    const upgrades = { ...createDefaultCampUpgrades(), lantern_owl: 2, wider_kettle: 1, reforged_anvil: 1 };
    expect(canBuyCampUpgrade('lantern_owl', upgrades, 3)).toBe(true);
    expect(canBuyCampUpgrade('lantern_owl', upgrades, 2)).toBe(false);
    expect(canBuyCampUpgrade('lantern_owl', { ...upgrades, lantern_owl: 3 }, 99)).toBe(false);

    const { codex } = recordCodexEpic(createDefaultCodex(), "Marcus's Golden Rattle");
    const base = computeHeroStats(3, 'ember_pyromancer', emptyGear(), {}, 0, 'pine_classic');
    const boosted = computeHeroStats(3, 'ember_pyromancer', emptyGear(), {}, 0, 'pine_classic', upgrades, codex);

    expect(boosted.owlRank).toBe(2);
    expect(boosted.power).toBe(base.power + 4);
    expect(boosted.magicFind).toBeCloseTo(base.magicFind + 0.13, 4); // +8% kettle +5% codex epic
  });
});
