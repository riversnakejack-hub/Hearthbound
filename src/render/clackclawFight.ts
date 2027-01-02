import type { Graphics } from 'pixi.js';
import { ACT3_BOSS_DAMAGE, planClackclawBubbles, planClackclawDrag } from '../sim/act3Bosses';
import { CLAW_SPIN, countPassedMarks, createClawCrew, CREW_MARK, getClawPace, planGlassShards } from '../sim/act3Moves';
import type { MobEntity } from '../sim/types';
import type { Act3BossFight, FightKit } from './act3FightKit';

const DAMAGE = ACT3_BOSS_DAMAGE.captain_clackclaw;

/** Steer his anchor drag into a crystal pillar: it cracks his shell and knocks him silly. */
export class ClackclawFight implements Act3BossFight {
  private turn = 0;
  private shells = 0;
  private crewCalled = false;
  private spin: { warnSec: number; leftSec: number; tickSec: number } | null = null;

  constructor(private readonly kit: FightKit) {}

  clear(): void {
    this.turn = 0;
    this.shells = 0;
    this.crewCalled = false;
    this.spin = null;
  }

  stop(): void {
    this.spin = null;
  }

  startMove(mob: MobEntity): void {
    const { kit } = this;
    const { host } = kit;
    const pace = getClawPace(kit.tier);
    const move = pace.moves[this.turn % pace.moves.length];
    this.turn += 1;
    kit.rest(mob, pace.cooldownSec);
    if (move === 'drag') {
      mob.chainedCharges = pace.drags - 1;
      this.startDrag(mob, 'ANCHORS AWAY!');
    } else if (move === 'bubbles') {
      const bubbles = planClackclawBubbles(mob, host.hero, kit.tier, Math.floor(host.rng() * 1e9));
      for (const b of bubbles) host.warnGround(mob, b, b.radius, b.durationSec + b.delaySec, kit.warnDamage(mob, b.damage), b.label, 0x7ef5e3);
      kit.plantFeet(mob, 0.9);
      kit.shout(mob, 'BATH TIME!', '#9df7ea');
      host.sound('bubble');
    } else {
      this.spin = { warnSec: pace.spinWarnSec, leftSec: pace.spinSec, tickSec: 0 };
      mob.specialCooldown += pace.spinSec;
      kit.shout(mob, 'CLACK! CLACK! CLACK!', '#ffb37a');
      host.status('🦀 He is spinning his claws! Keep your distance until he runs out of puff.');
      host.sound('warn');
    }
  }

  onChargeDone(mob: MobEntity, crashed: boolean): void {
    const { kit } = this;
    const { host } = kit;
    const pace = getClawPace(kit.tier);
    if (crashed) {
      mob.staggerTimer = pace.dazedSec;
      host.sound('glass');
      host.status('💫 Right into the crystal! His shell is open. Give him everything!');
      const shards = planGlassShards(mob, pace.shards, host.rng() * Math.PI);
      for (const s of shards) host.warnGround(mob, s, s.radius, s.landsAtSec, kit.warnDamage(mob, DAMAGE.special * 0.7), 'Falling Sea-Glass', 0xa8f0ff);
      return;
    }
    if ((mob.chainedCharges ?? 0) <= 0) return;
    mob.chainedCharges = (mob.chainedCharges ?? 0) - 1;
    this.startDrag(mob, 'AND BACK AGAIN!');
  }

  onHit(mob: MobEntity): void {
    const { kit } = this;
    const pace = getClawPace(kit.tier);
    const due = countPassedMarks(mob.hp, mob.maxHp, pace.shellMarks);
    // Not while he is on his back
    if (due > this.shells && !mob.dazed) {
      this.shells = due;
      mob.shellTimer = pace.shellSec;
      kit.host.ring(mob.x, mob.y - 24, 110, 0x7ef5e3, 0.5);
      kit.shout(mob, 'NEW SHELL!', '#9df7ea');
      kit.host.status('🛡️ A fresh sea-glass shell! Lure his anchor drag into a crystal pillar to crack it.');
      kit.host.sound('glass');
    }
    if (!this.crewCalled && pace.crew > 0 && mob.hp <= mob.maxHp * CREW_MARK) {
      this.crewCalled = true;
      for (const mate of createClawCrew(mob, mob.nativeLevel ?? mob.level, pace.crew, kit.nextSeq())) kit.host.addFoe(mate);
      kit.shout(mob, 'ALL CLAWS ON DECK!', '#ffe27a');
      kit.host.sound('horn');
    }
  }

  step(mob: MobEntity | undefined, dt: number, g: Graphics): void {
    const { spin, kit } = this;
    if (!spin || !mob) return;
    const r = CLAW_SPIN.radius;
    if (spin.warnSec > 0) {
      spin.warnSec -= dt;
      g.circle(mob.x, mob.y, r).fill({ color: 0xff8a4a, alpha: 0.16 }).stroke({ color: 0xffb37a, width: 4, alpha: 0.9 });
      return;
    }
    spin.leftSec -= dt;
    spin.tickSec -= dt;
    // His claws are busy
    mob.attackCooldown = Math.max(mob.attackCooldown, 0.6);
    g.circle(mob.x, mob.y, r).fill({ color: 0xff7a3c, alpha: 0.2 }).stroke({ color: 0xffb37a, width: 3, alpha: 0.9 });
    for (let i = 0; i < 4; i++) {
      const a = spin.leftSec * -13 + (i / 4) * Math.PI * 2;
      g.arc(mob.x, mob.y, r - 14 - (i % 2) * 22, a, a + 0.9).stroke({ color: 0xffe9c8, width: 7, alpha: 0.85, cap: 'round' });
    }
    if (spin.tickSec <= 0 && Math.hypot(kit.host.hero.x - mob.x, kit.host.hero.y - mob.y) <= r) {
      spin.tickSec = CLAW_SPIN.tickSec;
      kit.strike(kit.groundDamage(mob, DAMAGE.special * CLAW_SPIN.hitShare), 'Whirling Claws');
    }
    if (spin.leftSec <= 0) this.spin = null;
  }

  private startDrag(mob: MobEntity, shout: string): void {
    const { host } = this.kit;
    const { bounds, rocks } = host.getRoom();
    mob.charge = planClackclawDrag(mob, host.hero, this.kit.tier, rocks, bounds);
    this.kit.shout(mob, shout, '#ffcf7a');
    host.sound('clang');
  }
}
