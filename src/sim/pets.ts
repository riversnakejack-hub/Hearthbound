import { PET_FIND_EVERY, PETS, TREATS_NEEDED, type PetDef } from '../data/pets';
import type { ActId, CodexState, PetId, PetState, Vec2 } from './types';

export const createPetState = (): PetState => ({ friends: [], fed: {}, with: null, kills: 0 });

const isPet = (id: unknown): id is PetId => PETS.some((p) => p.id === id);

export function cleanPets(raw: unknown): PetState {
  const clean = createPetState();
  if (!raw || typeof raw !== 'object') return clean;
  const from = raw as Partial<Record<keyof PetState, unknown>>;
  if (Array.isArray(from.friends)) clean.friends = PETS.filter((p) => (from.friends as unknown[]).includes(p.id)).map((p) => p.id);
  const fed = from.fed && typeof from.fed === 'object' ? (from.fed as Record<string, unknown>) : {};
  for (const { id } of PETS) {
    const n = fed[id];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 1 && !clean.friends.includes(id)) clean.fed[id] = Math.min(TREATS_NEEDED - 1, Math.floor(n));
  }
  if (isPet(from.with) && clean.friends.includes(from.with)) clean.with = from.with;
  if (typeof from.kills === 'number' && Number.isFinite(from.kills)) clean.kills = Math.max(0, Math.min(PET_FIND_EVERY, Math.floor(from.kills)));
  return clean;
}

/** How far along the hero is with its bigger relatives. */
export const countRelatives = (pet: PetDef, codex: Pick<CodexState, 'killsByKind'>): number =>
  Math.min(pet.after.count, pet.after.kinds.reduce((sum, kind) => sum + (codex.killsByKind[kind] ?? 0), 0));

/** The shy one that sits near this act's fire right now. One at a time. */
export function getShyPet(pets: PetState, codex: Pick<CodexState, 'killsByKind'>, act: ActId): PetDef | null {
  // Act 2 has no little ones of its own, so those from the pinewood look in there, too
  const home = act === 2 ? 1 : act;
  return PETS.find((p) => p.act === home && !pets.friends.includes(p.id) && countRelatives(p, codex) >= p.after.count) ?? null;
}

/** One treat. After the third it stays, and comes along at once if nobody else does. */
export function feedPet(pets: PetState, id: PetId): { pets: PetState; isFriend: boolean } {
  if (pets.friends.includes(id)) return { pets, isFriend: true };
  const fed = (pets.fed[id] ?? 0) + 1;
  if (fed < TREATS_NEEDED) return { pets: { ...pets, fed: { ...pets.fed, [id]: fed } }, isFriend: false };
  const { [id]: _done, ...others } = pets.fed;
  return { pets: { ...pets, fed: others, friends: [...pets.friends, id], with: pets.with ?? id }, isFriend: true };
}

export const walkWith = (pets: PetState, id: PetId | null): PetState => (id === null || pets.friends.includes(id) ? { ...pets, with: id } : pets);

/** Counts a foe beaten together. True when the pet has just dug something up. */
export function countPetKill(pets: PetState): { pets: PetState; finds: boolean } {
  if (!pets.with) return { pets, finds: false };
  const kills = pets.kills + 1;
  return kills >= PET_FIND_EVERY ? { pets: { ...pets, kills: 0 }, finds: true } : { pets: { ...pets, kills }, finds: false };
}

const HEEL = 62;
const PET_SPEED = 330;

/** Trots after the hero, stops a little short, and catches up at once after a long jump. */
export function stepPetWalk(pet: Vec2 & { facing: number }, hero: Vec2 & { facing: number }, dt: number): { at: Vec2 & { facing: number }; moving: boolean } {
  const spot = { x: hero.x - hero.facing * HEEL, y: hero.y + 14 };
  const dx = spot.x - pet.x;
  const dy = spot.y - pet.y;
  const gap = Math.hypot(dx, dy);
  if (gap > 900) return { at: { ...spot, facing: hero.facing }, moving: false };
  if (gap < 26) return { at: pet, moving: false };
  const step = Math.min(gap, PET_SPEED * Math.min(1.6, 0.35 + gap / 160) * dt);
  return { at: { x: pet.x + (dx / gap) * step, y: pet.y + (dy / gap) * step, facing: Math.abs(dx) > 6 ? Math.sign(dx) : pet.facing }, moving: true };
}
