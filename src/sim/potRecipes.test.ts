import { describe, expect, it } from 'vitest';
import { FISH_MAP } from '../data/camp';
import { SEED_MAP } from '../data/housing';
import { POT_FOUND_GIFT, POT_RECIPES, type PotThing } from '../data/potRecipes';
import { runCampAction } from './campActions';
import { cleanPotRecipes, countBelonging, countThing, getPantry, matchRecipe } from './potRecipes';
import { createDefaultSaveState } from './save';
import type { FishId, PersistentRpgState, SeedId } from './types';

function withPantry(count: number): PersistentRpgState {
  const s = createDefaultSaveState();
  const harvests = { ...s.housing!.harvests };
  const fish = { ...s.camp.fish };
  for (const id of Object.keys(SEED_MAP)) harvests[id as SeedId] = count;
  for (const id of Object.keys(FISH_MAP)) fish[id as FishId] = count;
  return { ...s, housing: { ...s.housing!, harvests }, camp: { ...s.camp, fish }, harbor: { ...s.harbor!, timber: count }, sunAmber: count };
}
const stir = (s: PersistentRpgState, things: readonly PotThing[]) => runCampAction(s, { kind: 'stir', things: [...things] }, 0, 5);

describe('the Old Pot', () => {
  it('has recipes of three different things, and never the same three twice', () => {
    for (const r of POT_RECIPES) expect(new Set(r.things).size, r.name).toBe(3);
    expect(new Set(POT_RECIPES.map((r) => [...r.things].sort().join())).size).toBe(POT_RECIPES.length);
    for (const r of POT_RECIPES) expect(matchRecipe([r.things[2], r.things[0], r.things[1]])?.id).toBe(r.id);
  });

  it('takes one of each and gives what it promised, with a present the first time only', () => {
    for (const r of POT_RECIPES) {
      const s = withPantry(3);
      const first = stir(s, r.things);
      expect(first.ok, r.name).toBe(true);
      const after = { ...s, ...first.patch };
      for (const t of r.things) if (!(t === 'timber' && r.goods.timber)) expect(countThing(after, t), `${r.name}: ${t}`).toBe(2);
      expect(after.keepsakes).toBe(s.keepsakes + POT_FOUND_GIFT.keepsakes);
      expect(after.hearthDust).toBe(s.hearthDust + POT_FOUND_GIFT.dust + (r.goods.dust ?? 0));
      if (r.goods.bait) expect(after.camp.angler.bait).toBe(s.camp.angler.bait + r.goods.bait);
      if (r.goods.key) expect(after.chestKeys.brass).toBe(s.chestKeys.brass + 1);
      if (r.goods.timber) expect(after.harbor!.timber).toBe(3 - 1 + r.goods.timber);
      if (r.goods.amber) expect(after.sunAmber).toBe(3 + r.goods.amber);
      if (r.goods.rune) expect(Object.values(after.runesOwned).reduce((a, b) => a + b, 0)).toBe(Object.values(s.runesOwned).reduce((a, b) => a + b, 0) + 1);
      if (r.goods.seeds) expect(after.housing!.seeds[r.goods.seeds.id] ?? 0).toBe((s.housing!.seeds[r.goods.seeds.id] ?? 0) + r.goods.seeds.count);
      const second = stir(after, r.things);
      expect({ ...after, ...second.patch }.keepsakes).toBe(after.keepsakes);
      expect({ ...after, ...second.patch }.potRecipes).toEqual([r.id]);
    }
  });

  it('loses nothing on a wrong try, and hums when two things belong together', () => {
    const [r] = POT_RECIPES;
    const wrong: PotThing[] = [r.things[0], r.things[1], 'amber'];
    const res = stir(withPantry(1), wrong);
    expect([res.ok, res.patch]).toEqual([false, {}]);
    expect(res.message).toContain('belong together');
    expect(countBelonging(wrong, [])).toBe(2);
    expect(countBelonging(['crop:salt_melon', 'fish:old_whiskers', 'crop:amber_corn'], [])).toBe(0);
  });

  it('asks for three things the hero has', () => {
    const [r] = POT_RECIPES;
    expect(stir(withPantry(0), r.things).ok).toBe(false);
    expect(stir(withPantry(2), [r.things[0], r.things[0], r.things[1]]).ok).toBe(false);
    expect(getPantry(withPantry(0))).toEqual([]);
    expect(cleanPotRecipes([r.id, r.id, 'soup', 3])).toEqual([r.id]);
  });
});
