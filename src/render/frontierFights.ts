import type { Graphics } from 'pixi.js';
import { computeBossDamage, getRegularMobHit, getAct2BossPause, WORLD_TIERS } from '../sim/difficulty';
import {
  createMothBolt,
  getKnightPace,
  getMothPace,
  getShieldTakenMult,
  getTeapotDrySec,
  KNIGHT_ANCHOR,
  MOTH_BOLT_HIT_MULT,
  MOTH_RANGE,
  MOTH_TURN_SHARE,
  planTeaSpout,
  stepMothBolts,
  TEAPOT_COOLDOWN_SEC,
  TEAPOT_RANGE,
  TEAPOT_SPOUT_HIT_MULT,
  turnShield,
  type MothBolt,
} from '../sim/frontierFoes';
import {
  getSwellDazedSec,
  getSwellSize,
  hitSwell,
  MARROWBY_DAMAGE,
  MARROWBY_MOVE_COOLDOWN_SEC,
  MARROWBY_RANGE,
  planPipSpiral,
  planVineRounds,
  shouldSwell,
  startSwell,
  stepSwell,
  stepVineRound,
  SWELL_BURST_RADIUS,
  type SwellState,
  type VineRound,
} from '../sim/marrowby';
import { PACK_TURN_SEC } from '../sim/southFoes';
import type { MobEntity } from '../sim/types';
import { getFoeHit } from '../sim/wilds';
import { drawMothBolt, drawShield, drawSwell, drawVineRound } from './act2FrontierBuilder';
import type { SouthFightsHost } from './southFights';

export interface FrontierFightsHost
  extends Pick<SouthFightsHost, 'hero' | 'getTier' | 'warnGround' | 'strikeGround' | 'hitHero' | 'ring' | 'text' | 'dust' | 'status' | 'dodged'> {
  hitByBolt: (bolt: MothBolt) => void;
  sound: (name: 'warn' | 'pour' | 'glass' | 'clang' | 'pop') => void;
}

const TEAPOT = 'snapping_teapot';
const MOTH = 'mirror_moth';
const KNIGHT = 'diving_knight';
const PUMPKIN = 'prize_pumpkin';

/** Runs the fights of Act 2's southern half: teapots, moths, diving-bell knights and Lord Marrowby. */
export class FrontierFights {
  private bolts: MothBolt[] = [];
  private vines: VineRound[] = [];
  private swelling: { mob: MobEntity; state: SwellState } | null = null;
  /** Goes up on every clear, so a hit that fells the hero stops the rest of that frame's hits. */
  private clears = 0;
  private turnTimer = 0;
  private blockedTimer = 0;

  constructor(private readonly host: FrontierFightsHost) {}

  clear(): void {
    this.bolts = [];
    this.vines = [];
    this.swelling = null;
    this.clears += 1;
  }

  /** Bolts already in the air fly on. */
  removeFrom(mobId: string): void {
    this.vines = this.vines.filter((v) => v.mobId !== mobId);
    if (this.swelling?.mob.id === mobId) this.swelling = null;
  }

  /** One of these foes is awake and chasing. True when it is ours to handle. */
  stepSpecial(mob: MobEntity, distToHero: number, dt: number): boolean {
    const { host } = this;
    const tier = host.getTier();
    if (mob.kind === KNIGHT) mob.shieldFacing = turnShield(mob.shieldFacing, mob, host.hero, tier, dt);
    else if (mob.kind !== TEAPOT && mob.kind !== MOTH && mob.kind !== PUMPKIN) return false;

    mob.specialCooldown -= dt;
    if (mob.specialCooldown > 0) return true;
    const regular = getRegularMobHit(mob.level) * WORLD_TIERS[tier].dmgMult;

    if (mob.kind === TEAPOT && distToHero < TEAPOT_RANGE && this.takeTurn()) {
      mob.specialCooldown = TEAPOT_COOLDOWN_SEC;
      const spots = planTeaSpout(mob, host.hero, tier);
      for (const s of spots) host.warnGround(mob, s, s.radius, s.landsAtSec, regular * TEAPOT_SPOUT_HIT_MULT, 'Scalding Tea', 0xe8a04c);
      this.plantFeet(mob, spots[spots.length - 1].landsAtSec);
      host.sound('pour');
    } else if (mob.kind === MOTH && distToHero < MOTH_RANGE && this.takeTurn(MOTH_TURN_SHARE)) {
      mob.specialCooldown = getMothPace(tier).cooldownSec;
      const damage = Math.round(getFoeHit(mob) * MOTH_BOLT_HIT_MULT * WORLD_TIERS[tier].dmgMult);
      this.bolts.push(createMothBolt(mob, host.hero, tier, damage));
    } else if (mob.kind === KNIGHT && distToHero < KNIGHT_ANCHOR.range && this.takeTurn()) {
      mob.specialCooldown = KNIGHT_ANCHOR.cooldownSec;
      const { anchorWarnSec } = getKnightPace(tier);
      host.warnGround(mob, host.hero, KNIGHT_ANCHOR.radius, anchorWarnSec, regular * KNIGHT_ANCHOR.hitMult, 'Anchor Drop', 0xd9a84e);
      this.plantFeet(mob, anchorWarnSec);
      host.sound('warn');
    } else if (mob.kind === PUMPKIN && distToHero < MARROWBY_RANGE) this.startMarrowbyMove(mob);
    return true;
  }

  /** Call for every finished charge. Teapots run dry and anchors get stuck. */
  onChargeDone(mob: MobEntity): void {
    const tier = this.host.getTier();
    if (mob.kind !== TEAPOT && mob.kind !== KNIGHT) return;
    mob.dazed = true;
    mob.staggerTimer = mob.kind === TEAPOT ? getTeapotDrySec(tier) : getKnightPace(tier).stuckSec;
    this.host.text(mob.x, mob.y - 88, mob.kind === TEAPOT ? '🫖 Out of tea!' : '⚓ Stuck! Get behind it!', '#ffd75c', false);
    if (mob.kind === KNIGHT) this.host.sound('clang');
  }

  /** Share of the hero's hit that gets past a knight's shield. */
  getTakenMult(mob: MobEntity): number {
    return mob.kind === KNIGHT ? getShieldTakenMult(mob.shieldFacing, mob, this.host.hero) : 1;
  }

  isSwelling(mob: MobEntity): boolean {
    return this.swelling?.mob === mob;
  }

  /** How much bigger than usual to draw the foe. */
  getSize(mob: MobEntity): number {
    return this.swelling?.mob === mob ? getSwellSize(this.swelling.state, this.host.getTier()) : 1;
  }

  /** Called after a hit of `amount` that did not beat the foe. */
  onHit(mob: MobEntity, amount: number): void {
    if (mob.kind === KNIGHT && this.blockedTimer <= 0 && this.getTakenMult(mob) < 1) {
      this.blockedTimer = 1.6;
      this.host.text(mob.x, mob.y - 92, '🛡️ Shielded! Get behind it', '#bfe3ff', false);
    }
    if (mob.kind !== PUMPKIN) return;
    const { host } = this;
    const tier = host.getTier();
    if (this.swelling) {
      const hit = hitSwell(this.swelling.state, amount);
      this.swelling.state = hit.swell;
      if (!hit.popped) return;
      this.swelling = null;
      mob.charge = undefined;
      mob.dazed = true;
      mob.staggerTimer = getSwellDazedSec(tier);
      host.ring(mob.x, mob.y - 30, 150, 0xffb347, 0.5);
      host.text(mob.x, mob.y - 150, 'PFFFFFFT!', '#ffd75c', true);
      host.status('🎃 Popped! Lord Marrowby needs a moment. Do not give him one!');
      host.sound('pop');
      return;
    }
    // Waits until he is back on his feet
    if ((mob.staggerTimer ?? 0) > 0 || !shouldSwell(mob.hp, mob.maxHp, mob.swells ?? 0)) return;
    mob.swells = (mob.swells ?? 0) + 1;
    // Vines already on their way still land
    const state = startSwell(mob.maxHp, tier);
    this.swelling = { mob, state };
    // Ends with the swell, which takes the charge away itself
    this.plantFeet(mob, state.remainingSec + 1);
    host.text(mob.x, mob.y - 150, 'BEHOLD MY GIRTH!', '#ffb347', true);
    host.status('🎃 Lord Marrowby swells with pride! Pop him, or get well clear!');
    host.sound('warn');
  }

  onDefeated(mob: MobEntity): void {
    if (mob.kind !== PUMPKIN) return;
    this.removeFrom(mob.id);
    this.host.status('🏅 Lord Marrowby takes second place, for the first time in his life.');
  }

  /** Moves and draws every bolt, vine and shield. Call once a frame, after the hazard layer is cleared. */
  stepHazards(mobs: readonly MobEntity[], dt: number, g: Graphics): void {
    this.turnTimer = Math.max(0, this.turnTimer - dt);
    this.blockedTimer = Math.max(0, this.blockedTimer - dt);
    for (const mob of mobs) {
      if (mob.kind === KNIGHT && mob.alive && mob.aggroTimer > 0 && mob.shieldFacing !== undefined) drawShield(g, mob, mob.shieldFacing);
    }
    this.stepSwelling(dt, g);
    this.stepVines(dt, g);
    this.stepBolts(dt, g);
  }

  /** A pack takes turns, like Act 1's southern foes. */
  private takeTurn(share = 1): boolean {
    if (this.turnTimer > 0) return false;
    this.turnTimer = PACK_TURN_SEC[this.host.getTier()] * share;
    return true;
  }

  private plantFeet(mob: MobEntity, sec: number): void {
    const here = { x: mob.x, y: mob.y };
    mob.charge = { from: here, to: here, elapsedSec: 0, windupSec: sec, dashSec: 0.05 };
  }

  private getGroundDamage(mob: MobEntity, authored: number): number {
    const tier = this.host.getTier();
    return Math.round(computeBossDamage(mob, authored, tier) * WORLD_TIERS[tier].groundAttackMult);
  }

  private startMarrowbyMove(mob: MobEntity): void {
    const { host } = this;
    const tier = host.getTier();
    mob.specialCooldown = getAct2BossPause(mob, MARROWBY_MOVE_COOLDOWN_SEC, tier);
    const pips = mob.rushNext === true;
    mob.rushNext = !pips;
    if (pips) {
      host.strikeGround(mob, planPipSpiral(mob, host.hero, tier), { damage: MARROWBY_DAMAGE.pip, label: 'Pip Spiral', color: 0xffe0a0 });
      host.text(mob.x, mob.y - 150, 'MIND THE PIPS!', '#ffe0a0', true);
      return;
    }
    const rounds = planVineRounds(mob.id, mob, host.hero, tier, this.getGroundDamage(mob, MARROWBY_DAMAGE.vine));
    this.vines.push(...rounds);
    const last = rounds[rounds.length - 1];
    this.plantFeet(mob, last.delaySec + last.warnSec);
    host.text(mob.x, mob.y - 150, 'OFF MY FLOWERBED!', '#b7e86a', true);
    host.sound('warn');
  }

  private stepSwelling(dt: number, g: Graphics): void {
    if (!this.swelling) return;
    const { mob } = this.swelling;
    const step = stepSwell(this.swelling.state, dt);
    this.swelling.state = step.swell;
    const { host } = this;
    if (!step.bursts) {
      const ready = (getSwellSize(step.swell, host.getTier()) - 1) * 2;
      drawSwell(g, mob, ready, step.swell.damageLeft / startSwell(mob.maxHp, host.getTier()).damageLeft);
      return;
    }
    this.swelling = null;
    mob.charge = undefined;
    host.ring(mob.x, mob.y - 20, SWELL_BURST_RADIUS, 0xffb347, 0.5);
    host.hero.screenShake = Math.max(host.hero.screenShake, 11);
    host.sound('pop');
    if (Math.hypot(host.hero.x - mob.x, host.hero.y - mob.y) > SWELL_BURST_RADIUS) return;
    if (host.hero.hopTimer > 0.05) this.sayHopped();
    else host.hitHero(this.getGroundDamage(mob, MARROWBY_DAMAGE.burst), 'Burst of Pride');
  }

  private stepVines(dt: number, g: Graphics): void {
    const steps = this.vines.map((v) => stepVineRound(v, this.host.hero, dt));
    this.vines = steps.filter((s) => !s.done).map((s) => s.round);
    for (const v of this.vines) drawVineRound(g, v);
    const started = this.clears;
    for (const s of steps) {
      if (this.clears !== started) return;
      if (s.strikes) this.host.hero.screenShake = Math.max(this.host.hero.screenShake, 5);
      if (!s.touchesHero) continue;
      if (this.host.hero.hopTimer > 0.05) this.sayHopped();
      else this.host.hitHero(s.round.damage, 'Vine Lash');
    }
  }

  private stepBolts(dt: number, g: Graphics): void {
    if (this.bolts.length === 0) return;
    const step = stepMothBolts(this.bolts, this.host.hero, dt);
    this.bolts = step.bolts;
    for (const b of step.bolts) drawMothBolt(g, b);
    for (const at of step.splits) this.host.ring(at.x, at.y - 30, 26, 0xd8f6ff, 0.25);
    if (step.splits.length > 0) this.host.sound('glass');
    const started = this.clears;
    for (const hit of step.hits) {
      if (this.clears !== started) return;
      if (this.host.hero.hopTimer > 0.05) this.sayHopped();
      else this.host.hitByBolt(hit);
    }
  }

  private sayHopped(): void {
    this.host.text(this.host.hero.x, this.host.hero.y - 96, 'Hopped it!', '#85f2a6', false);
    this.host.dodged();
  }
}
