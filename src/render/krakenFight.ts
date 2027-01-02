import type { Graphics } from 'pixi.js';
import { ACT3_BOSS_DAMAGE, createWhirlpoolWaves, planKrakenSlams } from '../sim/act3Bosses';
import { ARM_SLAM, countPassedMarks, createKrakenArms, getKrakenPace, getWhirlpoolPull, INK, KRAKEN_BURST } from '../sim/act3Moves';
import type { MobEntity, Vec2 } from '../sim/types';
import type { Act3BossFight, FightKit } from './act3FightKit';

const DAMAGE = ACT3_BOSS_DAMAGE.tideglass_kraken;
/** Share of the kraken's own health that each arm has. */
const ARM_HP_SHARE = 0.045;

/** Dodge it three times as it comes up through the dock, and it lands high and dry. */
export class KrakenFight implements Act3BossFight {
  private turn = 0;
  private armsCalled = 0;
  private pull: { leftSec: number; totalSec: number } | null = null;
  private diving = false;
  private ink: Array<Vec2 & { radius: number; waitSec: number; leftSec: number }> = [];
  private inkTick = 0;

  constructor(private readonly kit: FightKit) {}

  clear(): void {
    this.turn = 0;
    this.armsCalled = 0;
    this.ink = [];
    this.stop();
  }

  stop(): void {
    this.pull = null;
    this.diving = false;
    // Ink that has not been spilled yet never will be
    this.ink = this.ink.filter((p) => p.waitSec <= 0);
  }

  startMove(mob: MobEntity): void {
    const { kit } = this;
    const { host } = kit;
    const pace = getKrakenPace(kit.tier);
    const move = pace.moves[this.turn % pace.moves.length];
    this.turn += 1;
    kit.rest(mob, pace.cooldownSec);
    if (move === 'slams') {
      const slams = planKrakenSlams(mob, host.hero, kit.tier, Math.floor(host.rng() * 1e9));
      for (const s of slams) {
        const landsAt = s.durationSec + s.delaySec;
        host.warnGround(mob, s, s.radius, landsAt, kit.warnDamage(mob, s.damage), s.label, 0x8aa8ff);
        if (pace.inkSec > 0) this.ink.push({ x: s.x, y: s.y, radius: s.radius * 0.78, waitSec: landsAt, leftSec: pace.inkSec });
      }
      this.ink = this.ink.slice(-INK.most);
      kit.plantFeet(mob, 1.1);
      kit.shout(mob, 'SLAP! SLAP!', '#b9c8ff');
      host.sound('warn');
    } else if (move === 'whirlpool') {
      this.pull = { leftSec: pace.pullSec, totalSec: pace.pullSec };
      kit.plantFeet(mob, pace.pullSec + 0.8);
      kit.shout(mob, 'GLUG GLUG GLUG!', '#9df7ea');
      host.status('🌀 It is pulling the water in! Walk against it, then hop the wave when it lets go.');
      host.sound('wave');
    } else {
      this.diving = true;
      mob.chainedCharges = pace.dives - 1;
      host.status('🐙 It has gone under the dock! Keep moving: it comes up right where you stand.');
      this.dive(mob);
    }
  }

  onChargeDone(mob: MobEntity): void {
    if (!this.diving) return;
    const { kit } = this;
    const { host } = kit;
    kit.shake(6);
    for (let i = 0; i < 5; i++) host.dust(mob.x + (i - 2) * 24, mob.y + (i % 2) * 10);
    if ((mob.chainedCharges ?? 0) > 0) {
      mob.chainedCharges = (mob.chainedCharges ?? 0) - 1;
      this.dive(mob);
      return;
    }
    this.diving = false;
    kit.daze(mob, getKrakenPace(kit.tier).beachedSec, 'HIGH AND DRY!');
    host.status('🐙 It jumped too far and cannot get back in. Now is your chance!');
    host.sound('ink');
  }

  onHit(mob: MobEntity): void {
    const { kit } = this;
    const pace = getKrakenPace(kit.tier);
    const due = countPassedMarks(mob.hp, mob.maxHp, pace.armMarks);
    if (due <= this.armsCalled) return;
    this.armsCalled = due;
    const standing = kit.host.getMobs().filter((m) => m.kind === 'kraken_tentacle' && m.alive);
    for (const base of createKrakenArms({ x: mob.homeX, y: mob.homeY }, kit.host.hero, mob.nativeLevel ?? mob.level, pace.arms, kit.nextSeq(), standing)) {
      const arm = kit.host.addFoe(base);
      arm.maxHp = Math.round(mob.maxHp * ARM_HP_SHARE);
      arm.hp = arm.maxHp;
      kit.host.ring(arm.x, arm.y, 90, 0x8aa8ff, 0.5);
    }
    kit.shout(mob, 'MORE ARMS!', '#b9c8ff');
    kit.host.status('🐙 An arm has come up through the boards. Cut it down, or it keeps slapping where you stand!');
    kit.host.sound('ink');
  }

  step(mob: MobEntity | undefined, dt: number, g: Graphics): void {
    const { kit } = this;
    const { host } = kit;
    this.drawInk(mob, dt, g);
    if (!mob) return;
    if (mob.aggroTimer > 0) {
      for (const arm of host.getMobs()) {
        if (arm.kind !== 'kraken_tentacle' || !arm.alive) continue;
        arm.specialCooldown -= dt;
        if (arm.specialCooldown > 0) continue;
        arm.specialCooldown = getKrakenPace(kit.tier).armSec;
        host.warnGround(arm, host.hero, ARM_SLAM.radius, kit.tier === 'heroic' ? 1.1 : 1.35, kit.warnDamage(mob, DAMAGE.special * ARM_SLAM.share), 'Grasping Arm', 0xb59aff);
      }
    }
    const { pull } = this;
    if (!pull) return;
    pull.leftSec -= dt;
    host.nudgeHero(getWhirlpoolPull(mob, host.hero, kit.isHopping, kit.tier, dt));
    this.drawWhirlpool(g, mob, 1 - pull.leftSec / pull.totalSec);
    if (pull.leftSec > 0) return;
    this.pull = null;
    const damage = kit.groundDamage(mob, DAMAGE.wave);
    // The water has been coming for a while already, so the wave starts at once
    host.pushWaves(createWhirlpoolWaves(mob.id, mob, kit.tier, damage).map((w) => ({ ...w, delaySec: Math.max(0.05, w.delaySec - 0.5) })));
    host.sound('wave');
  }

  private dive(mob: MobEntity): void {
    const { host } = this.kit;
    const { diveSec } = getKrakenPace(this.kit.tier);
    const from = { x: mob.x, y: mob.y };
    const to = host.settle({ x: host.hero.x, y: host.hero.y }, from);
    mob.charge = { from, to, elapsedSec: 0, windupSec: 0.25, dashSec: diveSec - 0.25, burrow: true };
    host.warnGround(mob, to, KRAKEN_BURST.radius, diveSec, this.kit.warnDamage(mob, DAMAGE.special * KRAKEN_BURST.share), 'Up From Below', 0x6fd8ff);
    host.sound('ink');
  }

  private drawInk(mob: MobEntity | undefined, dt: number, g: Graphics): void {
    const { kit } = this;
    const { hero } = kit.host;
    this.inkTick -= dt;
    let standsInInk = false;
    for (const p of this.ink) {
      if (p.waitSec > 0) {
        p.waitSec -= dt;
        continue;
      }
      p.leftSec -= dt;
      const alpha = Math.min(1, p.leftSec * 1.4);
      g.ellipse(p.x, p.y, p.radius, p.radius * 0.8).fill({ color: 0x1b1a3a, alpha: 0.62 * alpha }).stroke({ color: 0x8f86e0, width: 3, alpha: 0.8 * alpha });
      g.ellipse(p.x - p.radius * 0.3, p.y - p.radius * 0.3, p.radius * 0.26, p.radius * 0.1).fill({ color: 0xb9b4ff, alpha: 0.4 * alpha });
      if (Math.hypot(hero.x - p.x, (hero.y - p.y) / 0.8) < p.radius) standsInInk = true;
    }
    this.ink = this.ink.filter((p) => p.leftSec > 0);
    if (!standsInInk || kit.isHopping || !mob) return;
    hero.slowTimer = Math.max(hero.slowTimer, INK.slowSec);
    if (this.inkTick > 0) return;
    this.inkTick = INK.tickSec;
    kit.host.hitHero(kit.groundDamage(mob, DAMAGE.special * INK.share), 'Spilled Ink');
  }

  private drawWhirlpool(g: Graphics, at: Vec2, ready: number): void {
    for (let ring = 0; ring < 4; ring++) {
      const r = 92 + ((ring / 4 + 1 - ((ready * 2) % 1)) % 1) * 330;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - ready * 7 + ring;
        g.moveTo(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r).arc(at.x, at.y, r, a, a + 0.75).stroke({ color: 0x9df7ea, width: 5, alpha: 0.7 * (1 - r / 440), cap: 'round' });
      }
    }
    g.circle(at.x, at.y, 92).stroke({ color: 0xffb37a, width: 4, alpha: 0.5 + ready * 0.5 });
  }
}
