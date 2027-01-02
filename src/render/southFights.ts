import type { Graphics } from 'pixi.js';
import type { GroundSpot } from '../sim/act2Moves';
import {
  BARON_MOVE_COOLDOWN_SEC,
  BARON_RANGE,
  CHEESE_DAMAGE,
  countGuardCalls,
  FLOUR_DAMAGE,
  FLOUR_SLOW_SEC,
  getBaronPace,
  planCheeseWheels,
  planFlourBombs,
  stepCheeseWheel,
  type CheeseWheel,
} from '../sim/baron';
import type { RushBounds } from '../sim/bear';
import { computeBossDamage, WORLD_TIERS } from '../sim/difficulty';
import type { Rng } from '../sim/rng';
import {
  getHedgehogPace,
  getSporeDamage,
  HEDGEHOG_COOLDOWN_SEC,
  HEDGEHOG_ROLL_RANGE,
  OWL_SWOOP_COOLDOWN_SEC,
  OWL_SWOOP_RANGE,
  PACK_TURN_SEC,
  planHedgehogRoll,
  planOwlSwoop,
  PUFFCAP_BURST,
  PUFFCAP_POP,
} from '../sim/southFoes';
import type { CollisionCircle, MobCharge, MobEntity, Vec2, WorldTier } from '../sim/types';
import { drawCheeseWheel } from './southlandsBuilder';

export interface SouthFightsHost {
  hero: Vec2 & { hopTimer: number; screenShake: number };
  rng: Rng;
  getTier: () => WorldTier;
  /** Where foes may run in the current area. */
  getRoom: () => { bounds: RushBounds; rocks: readonly CollisionCircle[] };
  /** `damage` is before the World Tier's ground attack multiplier. */
  warnGround: (mob: MobEntity, at: Vec2, radius: number, sec: number, damage: number, label: string, color: number, slowSec?: number) => void;
  strikeGround: (mob: MobEntity, spots: readonly GroundSpot[], attack: { damage: number; label: string; color: number; slowSec?: number }) => void;
  hitHero: (damage: number, label: string) => void;
  callGuards: (baron: MobEntity, count: number) => void;
  dismissGuards: () => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  dust: (x: number, y: number) => void;
  status: (text: string) => void;
  /** A hop went through one of these attacks. */
  dodged: () => void;
  sound: (name: 'warn' | 'squeak' | 'puff' | 'bonk') => void;
}

/** Runs the fights of Act 1's southern half: puffcaps, owls, hedgehogs and the Mouse King. */
export class SouthFights {
  private wheels: CheeseWheel[] = [];
  private turnTimer = 0;

  constructor(private readonly host: SouthFightsHost) {}

  clear(): void {
    this.wheels = [];
  }

  removeFrom(mobId: string): void {
    this.wheels = this.wheels.filter((w) => w.mobId !== mobId);
  }

  /** One of these foes is awake and chasing. True when it is ours to handle. */
  stepSpecial(mob: MobEntity, distToHero: number, dt: number): boolean {
    const { host } = this;
    const tier = host.getTier();
    if (mob.kind === 'spore_puffcap') {
      mob.specialCooldown -= dt;
      if (mob.specialCooldown <= 0 && distToHero < PUFFCAP_BURST.range && this.takeTurn()) {
        mob.specialCooldown = PUFFCAP_BURST.cooldownSec;
        // Plants its feet, so the swelling cap shows exactly where it will burst
        const here = { x: mob.x, y: mob.y };
        mob.charge = { from: here, to: here, elapsedSec: 0, windupSec: PUFFCAP_BURST.warnSec, dashSec: 0.05 };
        this.warnSpores(mob, PUFFCAP_BURST, 'Spore Burst');
      }
      return true;
    }
    if (mob.kind === 'dusk_owl') {
      mob.specialCooldown -= dt;
      if (mob.specialCooldown <= 0 && distToHero < OWL_SWOOP_RANGE && this.takeTurn()) {
        mob.specialCooldown = OWL_SWOOP_COOLDOWN_SEC;
        mob.charge = planOwlSwoop(mob, host.hero, tier, host.getRoom().bounds);
        host.sound('warn');
      }
      return true;
    }
    if (mob.kind === 'thistle_hedgehog') {
      mob.specialCooldown -= dt;
      if (mob.specialCooldown <= 0 && distToHero < HEDGEHOG_ROLL_RANGE && this.takeTurn()) {
        mob.specialCooldown = HEDGEHOG_COOLDOWN_SEC;
        mob.chainedCharges = getHedgehogPace(tier).rolls - 1;
        this.roll(mob, true);
        host.sound('warn');
      }
      return true;
    }
    if (mob.kind === 'mouse_baron') {
      this.stepBaron(mob, distToHero, dt);
      return true;
    }
    return false;
  }

  /** A swoop or roll just ended. */
  onRushDone(mob: MobEntity, charge: MobCharge): void {
    if (mob.kind !== 'thistle_hedgehog' || !charge.rush) return;
    if (!charge.rush.crashes && (mob.chainedCharges ?? 0) > 0) {
      mob.chainedCharges = (mob.chainedCharges ?? 0) - 1;
      this.roll(mob, false);
      return;
    }
    mob.chainedCharges = 0;
    mob.dazed = true;
    mob.staggerTimer = getHedgehogPace(this.host.getTier()).dizzySec;
    this.host.text(mob.x, mob.y - 84, charge.rush.crashes ? '💫 BONK! Dizzy!' : '💫 Dizzy!', '#ffd75c', false);
    for (let i = 0; i < 4; i++) this.host.dust(mob.x + (i - 1.5) * 14, mob.y);
    if (charge.rush.crashes) this.host.sound('bonk');
  }

  /** Called after a hit that did not beat the foe. */
  onHit(mob: MobEntity): void {
    if (mob.kind !== 'mouse_baron') return;
    const due = countGuardCalls(mob.hp, mob.maxHp);
    if (due <= (mob.guardCalls ?? 0)) return;
    mob.guardCalls = due;
    this.host.callGuards(mob, getBaronPace(this.host.getTier()).guards);
    this.host.ring(mob.x, mob.y - 24, 130, 0xffe27a, 0.5);
    this.host.text(mob.x, mob.y - 150, due === 1 ? 'GUARDS! MY CHEESE!' : 'MORE GUARDS!!', '#ffe27a', true);
    this.host.status('🐭 The Baron squeaks for his Palace Guards!');
    this.host.sound('squeak');
  }

  onDefeated(mob: MobEntity): void {
    if (mob.kind === 'spore_puffcap') {
      this.warnSpores(mob, PUFFCAP_POP, 'Spore Pop');
      this.host.sound('puff');
    }
    if (mob.kind === 'mouse_baron') {
      this.clear();
      this.host.dismissGuards();
      this.host.status('👑 The Mouse King surrenders the cellar. His crown was a bottle cap all along.');
    }
  }

  /** Rolls and draws every cheese. Returns early when one of them fells the hero. */
  stepWheels(dt: number, g: Graphics): void {
    this.turnTimer = Math.max(0, this.turnTimer - dt);
    for (const pending of [...this.wheels]) {
      const step = stepCheeseWheel(pending, this.host.hero, dt);
      const i = this.wheels.indexOf(pending);
      if (i < 0) continue;
      if (step.done) {
        this.wheels.splice(i, 1);
        const end = { x: pending.from.x + pending.dir.x * pending.length, y: pending.from.y + pending.dir.y * pending.length };
        for (let d = 0; d < 4; d++) this.host.dust(end.x + (d - 1.5) * 12, end.y);
      } else {
        this.wheels[i] = step.wheel;
        drawCheeseWheel(g, step.wheel);
      }
      if (!step.touchesHero) continue;
      if (this.host.hero.hopTimer > 0.05) {
        this.host.text(this.host.hero.x, this.host.hero.y - 96, 'Hopped it!', '#85f2a6', false);
        this.host.dodged();
      }
      else {
        this.host.hero.screenShake = Math.max(this.host.hero.screenShake, 7);
        this.host.hitHero(pending.damage, 'Rolling Cheese');
      }
    }
  }

  private takeTurn(): boolean {
    if (this.turnTimer > 0) return false;
    this.turnTimer = PACK_TURN_SEC[this.host.getTier()];
    return true;
  }

  private roll(mob: MobEntity, first: boolean): void {
    const { bounds, rocks } = this.host.getRoom();
    mob.charge = planHedgehogRoll(mob, this.host.hero, this.host.getTier(), first, rocks, bounds);
  }

  private warnSpores(mob: MobEntity, burst: { radius: number; warnSec: number; hitMult: number }, label: string): void {
    const damage = getSporeDamage(mob, burst) * WORLD_TIERS[this.host.getTier()].dmgMult;
    this.host.warnGround(mob, mob, burst.radius, burst.warnSec, damage, label, 0x6fe6d8);
  }

  private stepBaron(mob: MobEntity, distToHero: number, dt: number): void {
    const { host } = this;
    const tier = host.getTier();
    mob.specialCooldown -= dt;
    if (mob.specialCooldown > 0 || distToHero > BARON_RANGE) return;
    mob.specialCooldown = BARON_MOVE_COOLDOWN_SEC * WORLD_TIERS[tier].bossTempo;
    const flour = mob.rushNext === true;
    mob.rushNext = !flour;
    if (flour) {
      host.strikeGround(mob, planFlourBombs(host.hero, tier, host.rng() * Math.PI * 2), {
        damage: FLOUR_DAMAGE,
        label: 'Flour Bomb',
        color: 0xfff1d0,
        slowSec: FLOUR_SLOW_SEC,
      });
      host.text(mob.x, mob.y - 150, 'FLOUR BOMBS!', '#fff1d0', true);
      return;
    }
    const { bounds, rocks } = host.getRoom();
    const damage = Math.round(computeBossDamage(mob, CHEESE_DAMAGE, tier) * WORLD_TIERS[tier].groundAttackMult);
    this.wheels.push(...planCheeseWheels(mob.id, mob, host.hero, tier, damage, rocks, bounds));
    const here = { x: mob.x, y: mob.y };
    mob.charge = { from: here, to: here, elapsedSec: 0, windupSec: getBaronPace(tier).warnSec, dashSec: 0.05 };
    host.text(mob.x, mob.y - 150, '🧀 HAVE SOME CHEESE!', '#ffd75c', true);
    host.sound('warn');
  }
}
