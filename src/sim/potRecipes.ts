import { FISH, FISH_MAP } from '../data/camp';
import { MATERIALS } from '../data/harbor';
import { GARDEN_SEEDS, SEED_MAP } from '../data/housing';
import { POT_RECIPE_MAP, POT_RECIPES, type PotGoods, type PotRecipe, type PotRecipeId, type PotThing } from '../data/potRecipes';
import { createHarborState } from './harbor';
import type { FishId, PersistentRpgState, SeedId } from './types';

type Pantry = Pick<PersistentRpgState, 'housing' | 'camp' | 'harbor' | 'sunAmber'>;

const split = (thing: PotThing) => thing.split(':') as [string, string | undefined];

export function nameThing(thing: PotThing): { icon: string; name: string } {
  const [kind, id] = split(thing);
  if (kind === 'crop') return { icon: SEED_MAP[id as SeedId].icon, name: SEED_MAP[id as SeedId].cropName };
  if (kind === 'fish') return FISH_MAP[id as FishId];
  return kind === 'timber' ? { icon: MATERIALS.timber.icon, name: 'Timber' } : { icon: MATERIALS.amber.icon, name: 'Sun-Amber' };
}

export function countThing(s: Pantry, thing: PotThing): number {
  const [kind, id] = split(thing);
  if (kind === 'crop') return s.housing?.harvests[id as SeedId] ?? 0;
  if (kind === 'fish') return s.camp.fish[id as FishId] ?? 0;
  return (kind === 'timber' ? s.harbor?.timber : s.sunAmber) ?? 0;
}

/** Everything in the pantry that could go into the pot. */
export const getPantry = (s: Pantry): PotThing[] =>
  ([...GARDEN_SEEDS.map((c) => `crop:${c.id}`), ...FISH.map((f) => `fish:${f.id}`), 'timber', 'amber'] as PotThing[]).filter((t) => countThing(s, t) > 0);

/** One of each thing leaves the pantry. */
export function takeThings(s: Pantry, things: readonly PotThing[]): Partial<PersistentRpgState> {
  const harvests = { ...s.housing?.harvests } as Record<SeedId, number>;
  const fish = { ...s.camp.fish };
  const harbor = s.harbor ?? createHarborState();
  let { timber } = harbor;
  let amber = s.sunAmber ?? 0;
  for (const thing of things) {
    const [kind, id] = split(thing);
    if (kind === 'crop') harvests[id as SeedId] -= 1;
    else if (kind === 'fish') fish[id as FishId] = (fish[id as FishId] ?? 0) - 1;
    else if (kind === 'timber') timber -= 1;
    else amber -= 1;
  }
  return { ...(s.housing ? { housing: { ...s.housing, harvests } } : {}), camp: { ...s.camp, fish }, harbor: { ...harbor, timber }, sunAmber: amber };
}

export const matchRecipe = (things: readonly PotThing[]): PotRecipe | null => POT_RECIPES.find((r) => new Set(things).size === 3 && r.things.every((t) => things.includes(t))) ?? null;

/** How close a wrong pot came to something not found yet: 2 when two of its things belong together. */
export const countBelonging = (things: readonly PotThing[], found: readonly string[]): number =>
  Math.max(0, ...POT_RECIPES.filter((r) => !found.includes(r.id)).map((r) => r.things.filter((t) => things.includes(t)).length));

export function describeGoods(goods: PotGoods): string {
  return [
    goods.dust && `✨ ${goods.dust} Dust`,
    goods.bait && `🪱 bait for ${goods.bait} casts`,
    goods.timber && `🪵 ${goods.timber} Timber`,
    goods.amber && `🔶 ${goods.amber} Sun-Amber`,
    goods.key && '🗝️ a brass key',
    goods.seeds && `${SEED_MAP[goods.seeds.id].icon} ${goods.seeds.count} ${SEED_MAP[goods.seeds.id].name}`,
    goods.rune && '🔮 a rune',
  ]
    .filter(Boolean)
    .join(' · ');
}

export const cleanPotRecipes = (raw: unknown): PotRecipeId[] =>
  Array.isArray(raw) ? [...new Set(raw.filter((id): id is PotRecipeId => typeof id === 'string' && Object.hasOwn(POT_RECIPE_MAP, id)))] : [];
