import type { Graphics } from 'pixi.js';
import { ACT3_BOSS_DAMAGE, planPrismRings, type PrismRingPlan } from '../sim/act3Bosses';
import { FLASH_SHARE, getWispPace, isSheltered, startSearchlight, stepSearchlight, type Searchlight, WISP_RANGE } from '../sim/act3Moves';
import { WORLD_TIERS } from '../sim/difficulty';
import type { MobEntity } from '../sim/types';
import type { Act3BossFight, FightKit } from './act3FightKit';
import { drawSearchlight, drawShelter } from './searchlightArt';

const DAMAGE = ACT3_BOSS_DAMAGE.lighthouse_wisp;

/** Everything about this fight is light and shade. The prism pillars are the only cover there is. */
export class WispFight implements Act3BossFight {
  private turn = 0;
  private light: Searchlight | null = null;
  private rings: Array<PrismRingPlan & { ageSec: number }> = [];
  private flash: { leftSec: number; totalSec: number } | null = null;
  private onArrival: 'beam' | 'flash' | null = null;

  constructor(private readonly kit: FightKit) {}

  clear(): void {
    this.turn = 0;
    this.stop();
  }

  stop(): void {
    this.light = null;
    this.rings = [];
    this.flash = null;
    this.onArrival = null;
  }

  startMove(mob: MobEntity): void {
    const { kit } = this;
    const { host } = kit;
    const pace = getWispPace(kit.tier);
    const move = pace.moves[this.turn % pace.moves.length];
    this.turn += 1;
    kit.rest(mob, pace.cooldownSec);
    if (move === 'rings') {
      this.rings = planPrismRings({ x: mob.x, y: mob.y }, kit.tier).map((r) => ({ ...r, ageSec: -r.delaySec }));
      kit.plantFeet(mob, this.rings[0].durationSec);
      kit.shout(mob, 'IN AND OUT!', '#ffe27a');
      host.sound('glass');
      return;
    }
    this.onArrival = move;
    kit.strideHome(mob);
  }

  onChargeDone(mob: MobEntity): void {
    const move = this.onArrival;
    this.onArrival = null;
    if (!move) return;
    const { kit } = this;
    const { host } = kit;
    const pace = getWispPace(kit.tier);
    if (move === 'beam') {
      const beams = pace.beams[mob.hp < mob.maxHp * 0.5 ? 1 : 0];
      // Two beams cover the floor twice as fast
      this.light = startSearchlight(mob, host.hero, host.rng, { beams, warnSec: pace.beamWarnSec, turns: pace.beamTurns, pace: beams > 1 ? 0.8 : 1 });
      kit.plantFeet(mob, 60);
      kit.shout(mob, 'WHO GOES THERE?', '#ffe27a');
      host.status('💡 The searchlight is coming round! Run ahead of it, hop through it, or hide behind a pillar.');
      host.sound('light');
    } else {
      this.flash = { leftSec: pace.flashSec, totalSec: pace.flashSec };
      kit.plantFeet(mob, 60);
      kit.shout(mob, 'FULL LAMP!', '#fff3c4');
      host.status('☀️ A blinding flash is building! Get behind a pillar, into the green shade.');
      host.sound('flash');
    }
  }

  shoot(mob: MobEntity, distToHero: number): void {
    if (mob.attackCooldown > 0 || distToHero > WISP_RANGE) return;
    const { kit } = this;
    const pace = getWispPace(kit.tier);
    mob.attackCooldown = pace.boltSec;
    const aim = Math.atan2(kit.host.hero.y - 36 - (mob.y - 42), kit.host.hero.x - mob.x);
    const damage = Math.round(kit.warnDamage(mob, DAMAGE.melee * 0.8) * WORLD_TIERS[kit.tier].volleyMult);
    for (let i = 0; i < pace.bolts; i++) kit.host.throwBolt(mob, aim + (i - (pace.bolts - 1) / 2) * 0.32, pace.boltSpeed, damage, 2);
  }

  step(mob: MobEntity | undefined, dt: number, g: Graphics): void {
    if (!mob) return;
    this.stepRings(mob, dt, g);
    this.stepLight(mob, dt, g);
    this.stepFlash(mob, dt, g);
  }

  private stepLight(mob: MobEntity, dt: number, g: Graphics): void {
    if (!this.light) return;
    const { kit } = this;
    const { rocks } = kit.host.getRoom();
    const started = kit.clears;
    const step = stepSearchlight(this.light, kit.host.hero, kit.isHopping, kit.tier, rocks, dt);
    this.light = step.light;
    drawSearchlight(g, step.light, rocks);
    if (step.touchesHero) kit.host.hitHero(kit.groundDamage(mob, DAMAGE.beam * 0.75), 'Searchlight');
    if (kit.clears !== started || !step.done) return;
    this.light = null;
    mob.charge = undefined;
  }

  private stepRings(mob: MobEntity, dt: number, g: Graphics): void {
    const { kit } = this;
    const started = kit.clears;
    for (const r of this.rings) {
      const before = r.ageSec;
      r.ageSec += dt;
      if (r.ageSec < 0) continue;
      const ready = Math.min(1, r.ageSec / r.durationSec);
      const mid = (r.innerRadius + r.outerRadius) / 2;
      const wide = r.outerRadius - r.innerRadius;
      if (r.innerRadius > 0) {
        g.circle(r.x, r.y, mid).stroke({ color: 0xffc94d, width: wide, alpha: 0.14 + ready * 0.2 });
        g.circle(r.x, r.y, r.innerRadius).stroke({ color: 0xffe9a8, width: 4, alpha: 0.95 });
      } else g.circle(r.x, r.y, r.outerRadius).fill({ color: 0xffc94d, alpha: 0.14 + ready * 0.2 });
      g.circle(r.x, r.y, r.outerRadius).stroke({ color: 0xffe9a8, width: 4, alpha: 0.95 });
      if (before >= r.durationSec || r.ageSec < r.durationSec) continue;
      kit.host.ring(r.x, r.y, r.outerRadius, 0xffe27a, 0.35);
      kit.host.sound('glass');
      const dist = Math.hypot(kit.host.hero.x - r.x, kit.host.hero.y - r.y);
      if (dist >= r.innerRadius && dist <= r.outerRadius) kit.strike(kit.groundDamage(mob, r.damage), r.label);
      if (kit.clears !== started) return;
    }
    this.rings = this.rings.filter((r) => r.ageSec < r.durationSec);
  }

  private stepFlash(mob: MobEntity, dt: number, g: Graphics): void {
    const { flash, kit } = this;
    if (!flash) return;
    const { host } = kit;
    const { rocks } = host.getRoom();
    flash.leftSec -= dt;
    const ready = 1 - Math.max(0, flash.leftSec) / flash.totalSec;
    drawShelter(g, mob, rocks, 0.5 + Math.sin(ready * 40) * 0.5);
    g.circle(mob.x, mob.y - 30, 60 + ready * 560).fill({ color: 0xfff0b0, alpha: 0.05 + ready * 0.1 });
    g.circle(mob.x, mob.y - 30, 40 + ready * 46).fill({ color: 0xfff6d8, alpha: 0.5 + ready * 0.4 });
    if (flash.leftSec > 0) return;
    this.flash = null;
    mob.charge = undefined;
    host.ring(mob.x, mob.y - 30, 640, 0xfff3c4, 0.45);
    kit.shake(12);
    host.sound('flash');
    if (!isSheltered(mob, host.hero, rocks)) {
      host.hitHero(kit.groundDamage(mob, DAMAGE.special * FLASH_SHARE), 'Blinding Flash');
      return;
    }
    kit.daze(mob, getWispPace(kit.tier).dimSec, 'BURNED OUT!');
    host.status('🌑 The lamp has burned itself out! Now, while it is dark!');
  }
}
