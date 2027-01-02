import type { Graphics } from 'pixi.js';
import type { RushBounds, Shockwave } from '../sim/bear';
import { computeBossDamage, getAct2BossPause, WORLD_TIERS } from '../sim/difficulty';
import type { Rng } from '../sim/rng';
import type { CollisionCircle, MobEntity, Vec2, WorldTier } from '../sim/types';

export type Act3Sound = 'warn' | 'bubble' | 'clang' | 'snap' | 'light' | 'flash' | 'glass' | 'ink' | 'wave' | 'horn' | 'bell';

export interface Act3FightsHost {
  hero: Vec2 & { hopTimer: number; slowTimer: number; screenShake: number };
  rng: Rng;
  getTier: () => WorldTier;
  getRoom: () => { bounds: RushBounds; rocks: readonly CollisionCircle[] };
  getMobs: () => readonly MobEntity[];
  /** `damage` is before the World Tier's ground attack multiplier. */
  warnGround: (mob: MobEntity, at: Vec2, radius: number, sec: number, damage: number, label: string, color: number, slowSec?: number) => void;
  hitHero: (damage: number, label: string) => void;
  pushWaves: (waves: readonly Shockwave[]) => void;
  throwBolt: (mob: MobEntity, angle: number, speed: number, damage: number, lifeSec: number) => void;
  /** Moves the hero as if walking, so walls still hold. */
  nudgeHero: (by: Vec2) => void;
  /** Brings a helper into the fight at the World Tier's strength, and hands it back. */
  addFoe: (base: MobEntity) => MobEntity;
  settle: (at: Vec2, from: Vec2) => Vec2;
  /** Takes back warnings and waves that are still on their way. */
  cancelMoves: (mobId: string) => void;
  /** A hop went through one of these attacks. */
  dodged: () => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  dust: (x: number, y: number) => void;
  status: (text: string) => void;
  sound: (name: Act3Sound) => void;
}

/** One of the four bosses of the Amber Tidecoast. */
export interface Act3BossFight {
  clear(): void;
  /** Its move was broken, or it fell. */
  stop(): void;
  /** Time for the next move. */
  startMove(mob: MobEntity): void;
  onChargeDone?(mob: MobEntity, crashed: boolean): void;
  onHit?(mob: MobEntity): void;
  onPieceBroken?(piece: MobEntity, boss: MobEntity | undefined): void;
  /** Every frame while it is awake, its own move or not. */
  step(mob: MobEntity | undefined, dt: number, g: Graphics): void;
  /** Its ordinary attack from a distance, if it has one. */
  shoot?(mob: MobEntity, distToHero: number): void;
}

/** What all four share. */
export class FightKit {
  /** Goes up on every clear, so a hit that fells the hero stops the rest of that frame's hits. */
  clears = 0;
  private seq = 0;

  constructor(readonly host: Act3FightsHost) {}

  get tier(): WorldTier {
    return this.host.getTier();
  }

  get isHopping(): boolean {
    return this.host.hero.hopTimer > 0.05;
  }

  nextSeq(): number {
    this.seq += 1;
    return this.seq;
  }

  /** Before the World Tier's ground attack multiplier, for warnings. */
  warnDamage(mob: MobEntity, authored: number): number {
    return computeBossDamage(mob, authored, this.tier);
  }

  /** For hits that are dealt directly. */
  groundDamage(mob: MobEntity, authored: number): number {
    return Math.round(computeBossDamage(mob, authored, this.tier) * WORLD_TIERS[this.tier].groundAttackMult);
  }

  rest(mob: MobEntity, sec: number): void {
    mob.specialCooldown = getAct2BossPause(mob, sec, this.tier);
  }

  plantFeet(mob: MobEntity, sec: number): void {
    const here = { x: mob.x, y: mob.y };
    mob.charge = { from: here, to: here, elapsedSec: 0, windupSec: sec, dashSec: 0.05 };
  }

  /** Strides back to the middle of its room, for moves that need the whole floor. */
  strideHome(mob: MobEntity): void {
    const from = { x: mob.x, y: mob.y };
    const to = { x: mob.homeX, y: mob.homeY };
    mob.charge = { from, to, elapsedSec: 0, windupSec: 0.2, dashSec: Math.max(0.08, Math.hypot(to.x - from.x, to.y - from.y) / 620) };
  }

  /** Open to attack, and taking half again as much. */
  daze(mob: MobEntity, sec: number, text: string): void {
    mob.charge = undefined;
    mob.chainedCharges = 0;
    mob.dazed = true;
    mob.staggerTimer = sec;
    this.host.ring(mob.x, mob.y - 20, 130, 0xffd75c, 0.5);
    this.shout(mob, text, '#ffd75c');
  }

  shout(mob: MobEntity, text: string, color: string): void {
    this.host.text(mob.x, mob.y - 150, text, color, true);
  }

  sayHopped(): void {
    this.host.text(this.host.hero.x, this.host.hero.y - 96, 'Hopped it!', '#85f2a6', false);
    this.host.dodged();
  }

  /** A hit a hop gets over. */
  strike(damage: number, label: string): void {
    if (this.isHopping) this.sayHopped();
    else this.host.hitHero(damage, label);
  }

  shake(amount: number): void {
    this.host.hero.screenShake = Math.max(this.host.hero.screenShake, amount);
  }
}
