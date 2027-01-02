import type { Graphics } from 'pixi.js';
import {
  ADMIRAL_DAMAGE,
  ADMIRAL_MOVE_COOLDOWN_SEC,
  ADMIRAL_RANGE,
  createDeckhands,
  getAdmiralPace,
  getBoardingSpot,
  getGulpPull,
  GULP_SNAP_RADIUS,
  GULP_TAKEN_MULT,
  planBombRun,
  shouldCallDeckhands,
} from '../sim/admiral';
import { BELFRY_GATE_X, BELFRY_GATE_Y } from '../sim/act2World';
import { computeBossDamage, getAct2BossPause, WORLD_TIERS } from '../sim/difficulty';
import type { MobEntity, Vec2 } from '../sim/types';
import type { SouthFightsHost } from './southFights';

export interface AdmiralFightHost
  extends Pick<SouthFightsHost, 'getTier' | 'warnGround' | 'hitHero' | 'ring' | 'text' | 'dust' | 'status' | 'dodged'> {
  hero: SouthFightsHost['hero'] & { selectedMobId: string | null };
  addFoe: (base: MobEntity) => void;
  /** Keeps a foe out of walls and pillars. */
  settle: (at: Vec2, from: Vec2) => Vec2;
  /** Moves the hero as if walking, so walls still hold. */
  nudgeHero: (by: Vec2) => void;
  banner: (title: string, subtitle: string) => void;
  sendDeckhandsHome: () => void;
  sound: (name: 'honk' | 'gulp' | 'hiccup' | 'splash') => void;
}

const KIND = 'admiral_pelican';
const INK = 0x1c120c;
const BREATH = 0xbdf3ff;

/** The ambush at the Belfry Gate. */
export class AdmiralFight {
  private gulp: { mob: MobEntity; leftSec: number; totalSec: number } | null = null;
  private flying: MobEntity | null = null;

  constructor(private readonly host: AdmiralFightHost) {}

  clear(): void {
    this.gulp = null;
    this.flying = null;
  }

  removeFrom(mobId: string): void {
    if (this.gulp?.mob.id === mobId) this.gulp = null;
    if (this.flying?.id === mobId) this.flying = null;
  }

  /** Somebody tried the gate. */
  wake(admiral: MobEntity): void {
    const { host } = this;
    const from = { x: BELFRY_GATE_X - 20, y: BELFRY_GATE_Y };
    const to = host.settle(getBoardingSpot(host.hero), host.hero);
    admiral.dormant = false;
    admiral.guardCalls = 0;
    admiral.x = from.x;
    admiral.y = from.y;
    admiral.homeX = to.x;
    admiral.homeY = to.y;
    admiral.aggroTimer = 14;
    admiral.specialCooldown = 1.6;
    admiral.rushNext = false;
    admiral.charge = { from, to, elapsedSec: 0, windupSec: 0.35, dashSec: 1.1 };
    this.flying = admiral;
    for (const gull of createDeckhands(to, admiral.nativeLevel ?? admiral.level)) host.addFoe(gull);
    host.hero.selectedMobId = admiral.id;
    host.hero.screenShake = 14;
    host.banner('ADMIRAL ON DECK!!', 'You touched his gate without saluting');
    host.status('🎖️ Step sideways out of his bombing line, and get clear when he inhales!');
    host.sound('honk');
  }

  stepSpecial(mob: MobEntity, distToHero: number, dt: number): boolean {
    if (mob.kind !== KIND) return false;
    mob.specialCooldown -= dt;
    if (mob.specialCooldown > 0 || distToHero > ADMIRAL_RANGE) return true;
    const tier = this.host.getTier();
    mob.specialCooldown = getAct2BossPause(mob, ADMIRAL_MOVE_COOLDOWN_SEC, tier);
    const gulps = mob.rushNext === true;
    mob.rushNext = !gulps;
    if (gulps) this.startGulp(mob);
    else {
      mob.chainedCharges = getAdmiralPace(tier).runs - 1;
      this.startBombRun(mob, 'ALL HANDS, DROP BARRELS!');
    }
    return true;
  }

  /** Call for every finished charge. */
  onChargeDone(mob: MobEntity): void {
    if (mob.kind !== KIND || this.gulp?.mob === mob) return;
    this.flying = null;
    this.host.hero.screenShake = Math.max(this.host.hero.screenShake, 5);
    for (let i = 0; i < 4; i++) this.host.dust(mob.x + (i - 1.5) * 24, mob.y + (i % 2) * 10);
    if ((mob.chainedCharges ?? 0) <= 0) return;
    mob.chainedCharges = (mob.chainedCharges ?? 0) - 1;
    this.startBombRun(mob, 'AND AGAIN!');
  }

  getTakenMult(mob: MobEntity): number {
    return this.gulp?.mob === mob ? GULP_TAKEN_MULT : 1;
  }

  /** Height above the ground to draw him at. */
  getLift(mob: MobEntity): number {
    if (this.flying !== mob || !mob.charge) return 0;
    const t = (mob.charge.elapsedSec - mob.charge.windupSec) / mob.charge.dashSec;
    return t <= 0 ? Math.max(0, mob.charge.elapsedSec / mob.charge.windupSec) * 22 : 22 + Math.sin(Math.min(1, t) * Math.PI) * 76;
  }

  /** How much bigger than usual to draw the foe. He fills up as he inhales. */
  getSize(mob: MobEntity): number {
    return this.gulp?.mob === mob ? 1 + 0.22 * (1 - this.gulp.leftSec / this.gulp.totalSec) : 1;
  }

  onHit(mob: MobEntity): void {
    if (mob.kind !== KIND || !shouldCallDeckhands(mob.hp, mob.maxHp, mob.guardCalls ?? 0)) return;
    mob.guardCalls = (mob.guardCalls ?? 0) + 1;
    for (const gull of createDeckhands(mob, mob.nativeLevel ?? mob.level)) this.host.addFoe(gull);
    this.host.text(mob.x, mob.y - 150, 'MATES! TO ME!', '#ffe27a', true);
    this.host.sound('honk');
  }

  onDefeated(mob: MobEntity): void {
    if (mob.kind !== KIND) return;
    this.removeFrom(mob.id);
    this.host.sendDeckhandsHome();
  }

  /** Runs the gulp and draws it. Call once a frame, after the hazard layer is cleared. */
  step(dt: number, g: Graphics): void {
    const { gulp, host } = this;
    if (!gulp) return;
    const { mob } = gulp;
    // A stagger claps his beak shut
    if (!mob.alive || !mob.charge) {
      this.gulp = null;
      return;
    }
    gulp.leftSec -= dt;
    const tier = host.getTier();
    const hopping = host.hero.hopTimer > 0.05;
    host.nudgeHero(getGulpPull(mob, host.hero, hopping, tier, dt));
    if (gulp.leftSec > 0) {
      this.drawGulp(g, mob, 1 - gulp.leftSec / gulp.totalSec);
      return;
    }
    this.gulp = null;
    mob.charge = undefined;
    // The snap is the bite
    mob.attackCooldown = Math.max(mob.attackCooldown, 1.3);
    host.ring(mob.x, mob.y - 20, GULP_SNAP_RADIUS, 0xff9a53, 0.35);
    host.hero.screenShake = Math.max(host.hero.screenShake, 9);
    const caught = Math.hypot(host.hero.x - mob.x, host.hero.y - mob.y) <= GULP_SNAP_RADIUS;
    if (caught && !hopping) {
      host.sound('splash');
      host.text(mob.x, mob.y - 150, 'Hmm. Needs salt.', '#ffb37a', true);
      const damage = computeBossDamage(mob, ADMIRAL_DAMAGE.snap, tier) * WORLD_TIERS[tier].groundAttackMult;
      host.hitHero(Math.round(damage), 'The Big Gulp');
      return;
    }
    if (caught) {
      host.text(host.hero.x, host.hero.y - 96, 'Hopped it!', '#85f2a6', false);
      host.dodged();
    }
    mob.dazed = true;
    mob.staggerTimer = getAdmiralPace(tier).hiccupSec;
    host.sound('hiccup');
    host.text(mob.x, mob.y - 150, 'HIC!', '#ffe27a', true);
    host.status('🎖️ Nothing but air! He has the hiccups. Now is your chance!');
  }

  private startBombRun(mob: MobEntity, shout: string): void {
    const { host } = this;
    const tier = host.getTier();
    const pace = getAdmiralPace(tier);
    const run = planBombRun(mob, host.hero, tier);
    for (const s of run.spots) {
      host.warnGround(mob, s, s.radius, s.landsAtSec, computeBossDamage(mob, ADMIRAL_DAMAGE.barrel, tier), 'Fish Barrel', 0xffa552);
    }
    const from = { x: mob.x, y: mob.y };
    mob.charge = { from, to: host.settle(run.landing, from), elapsedSec: 0, windupSec: pace.warnSec, dashSec: pace.flySec };
    this.flying = mob;
    host.text(mob.x, mob.y - 150, shout, '#ffcf7a', true);
    host.sound('honk');
  }

  private startGulp(mob: MobEntity): void {
    const { host } = this;
    const sec = getAdmiralPace(host.getTier()).gulpSec;
    const here = { x: mob.x, y: mob.y };
    // Ends with the gulp, which takes the charge away itself
    mob.charge = { from: here, to: here, elapsedSec: 0, windupSec: sec + 1, dashSec: 0.05 };
    mob.chainedCharges = 0;
    this.gulp = { mob, leftSec: sec, totalSec: sec };
    host.text(mob.x, mob.y - 150, 'THE BIG GULP!', '#bdf3ff', true);
    host.status('🎖️ He is inhaling! Walk away from his beak, or hop as it snaps shut.');
    host.sound('gulp');
  }

  private drawGulp(g: Graphics, at: Vec2, ready: number): void {
    const r = GULP_SNAP_RADIUS;
    g.circle(at.x, at.y, r).fill({ color: 0xff7a3c, alpha: 0.1 + ready * 0.16 }).stroke({ color: 0xffb37a, width: 4, alpha: 0.95 });
    g.circle(at.x, at.y, r * ready).fill({ color: 0xff7a3c, alpha: 0.18 });
    // Gusts running in toward him
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2;
      const t = (ready * 3.2 + i * 0.37) % 1;
      const far = 470 - t * 330;
      const near = far - 54;
      const bend = 0.16;
      g.moveTo(at.x + Math.cos(a) * far, at.y + Math.sin(a) * far * 0.8)
        .quadraticCurveTo(
          at.x + Math.cos(a + bend) * (far - 24),
          at.y + Math.sin(a + bend) * (far - 24) * 0.8,
          at.x + Math.cos(a + bend * 0.5) * near,
          at.y + Math.sin(a + bend * 0.5) * near * 0.8,
        )
        .stroke({ color: BREATH, width: 4, alpha: 0.75 * Math.sin(t * Math.PI), cap: 'round' });
    }
    g.ellipse(at.x, at.y + 6, 54, 18).stroke({ color: INK, width: 3, alpha: 0.35 });
  }
}
