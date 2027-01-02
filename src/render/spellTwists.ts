import type { Graphics } from 'pixi.js';
import { TWISTS, type TwistId } from '../data/twists';
import { creepToward, getGrudgeDamage, planLeap } from '../sim/twists';
import type { HeroComputedStats, MobEntity, SpellDefinition, Vec2 } from '../sim/types';
import type { CastReport } from './gearPowers';

/** Burning ground the hero made. */
export interface FirePatch extends Vec2 {
  radius: number;
  remainingSec: number;
  look?: 'thorns';
}

export interface SpellTwistsHost {
  hero: Vec2;
  getStats: () => HeroComputedStats;
  getFoes: () => MobEntity[];
  getPatches: () => FirePatch[];
  hit: (mob: MobEntity, amount: number) => void;
  /** Little lights that fly to foes and hit them. */
  spark: (from: Vec2, mobs: readonly MobEntity[], amount: number, color: number) => void;
  shave: (hotkey: SpellDefinition['hotkey'], sec: number) => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  sound: (name: 'bloom' | 'boom' | 'ready') => void;
  heal: (amount: number) => void;
  ward: (sec: number) => void;
  isWarded: () => boolean;
}

const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);
const isBig = (mob: MobEntity) => mob.isElite || mob.isDummy;

/** Shoves ordinary foes straight away from a spot. */
export function pushAway(from: Vec2, foes: readonly MobEntity[], radius: number, speed: number): void {
  for (const mob of foes) {
    const d = gap(mob, from);
    if (isBig(mob) || d > radius) continue;
    mob.knockVx = ((mob.x - from.x) / Math.max(1, d)) * speed;
    mob.knockVy = ((mob.y - from.y) / Math.max(1, d)) * speed;
  }
}

/** The talents that change how a spell plays. */
export class SpellTwists {
  private strikes = 0;
  private darts = { mobId: '', count: 0 };
  private nova: { amount: number; radius: number; secLeft: number } | null = null;
  private bloomIn = 0;
  private warm = { casts: 0, secLeft: 0 };
  private quickSec = 0;
  private coatSec = 0;
  private coatWait = 0;
  private guard: { secLeft: number; taken: number } | null = null;
  private leap: { vx: number; vy: number; secLeft: number; land: () => void } | null = null;
  private star: { mobId: string; secLeft: number } | null = null;
  private bed: (Vec2 & { secLeft: number; healIn: number }) | null = null;
  private savedMeteors = 0;
  private falling: Array<Vec2 & { inSec: number; amount: number }> = [];
  private featherSec = 0;
  private blows = { mobId: '', count: 0 };
  private felled: { mobId: string; secLeft: number } | null = null;
  private thorns = 0;
  private clock = 0;
  private toss: { from: Vec2; to: Vec2; age: number } | null = null;

  constructor(private readonly host: SpellTwistsHost) {}

  private has(id: TwistId): boolean {
    return this.host.getStats().twists.has(id);
  }

  clear(): void {
    this.leap = null;
    this.toss = null;
    this.nova = null;
    this.bloomIn = 0;
    this.guard = null;
    this.star = null;
    this.bed = null;
    this.falling = [];
    this.felled = null;
    this.featherSec = 0;
  }

  private get isInBed(): boolean {
    return this.bed !== null && gap(this.bed, this.host.hero) <= TWISTS.warden_flower_bed.radius;
  }

  private pulse(at: Vec2, radius: number, amount: number, color: number): void {
    this.host.ring(at.x, at.y - 12, radius, color, 0.42);
    for (const mob of this.host.getFoes()) if (gap(mob, at) <= radius) this.host.hit(mob, amount);
  }

  /** Extra damage on the spell about to be cast. */
  getCastMult(spell: SpellDefinition): number {
    if (this.isSureCrit(spell)) return 1 + TWISTS.pyro_hot_streak.bonus;
    const bed = this.isInBed ? 1 + TWISTS.warden_flower_bed.bonus : 1;
    return bed * (this.warm.casts > 0 && spell.targetMode !== 'self' ? 1 + TWISTS.warden_warm_hands.bonus : 1);
  }

  isSureCrit(spell: SpellDefinition): boolean {
    return spell.id === 'hearthbolt' && this.darts.count >= TWISTS.pyro_hot_streak.darts && this.has('pyro_hot_streak');
  }

  /** What a foe takes on top, from anything the hero does. */
  getDamageMult(mob: MobEntity): number {
    return this.felled?.mobId === mob.id ? 1 + TWISTS.knight_timber.bonus : 1;
  }

  getMoveSpeed(): number {
    return this.quickSec > 0 ? TWISTS.pyro_warm_draught.moveSpeed : 0;
  }

  /** Starts a leap at the foe, and slams on landing. False when there is nobody to leap at. */
  tryLeap(target: Vec2 | null, land: () => void): boolean {
    if (!target || this.leap || !this.has('knight_bastion_leap')) return false;
    const plan = planLeap(this.host.hero, target);
    if (!plan) return false;
    this.leap = { vx: plan.vx, vy: plan.vy, secLeft: plan.sec, land };
    return true;
  }

  /** The hero's speed while in the air. */
  getLeap(): { vx: number; vy: number } | null {
    return this.leap;
  }

  onCast(spell: SpellDefinition, cast: CastReport): void {
    const { host } = this;
    const here = { x: host.hero.x, y: host.hero.y };
    const at = cast.target ? { x: cast.target.x, y: cast.target.y } : here;
    if (this.warm.casts > 0 && spell.targetMode !== 'self') this.warm.casts -= 1;
    if (this.featherSec > 0 && !spell.isUltimate) {
      this.featherSec = 0;
      host.shave(spell.hotkey, 999);
    }
    this.castMastery(spell, cast, here, at);

    switch (spell.id) {
      case 'ember_strike':
        if (!this.has('warden_third_charm')) break;
        this.strikes += 1;
        if (this.strikes % TWISTS.warden_third_charm.every === 0) {
          this.pulse(at, TWISTS.warden_third_charm.radius, Math.round(cast.amount * TWISTS.warden_third_charm.share), 0xff9b3d);
          host.sound('boom');
        }
        break;
      case 'briar_nova':
        if (this.has('warden_second_spring')) {
          this.nova = { amount: Math.round(cast.amount * TWISTS.warden_second_spring.share), radius: cast.radius, secLeft: TWISTS.warden_second_spring.windowSec };
        }
        break;
      case 'warmth_mend':
        if (this.has('warden_warm_hands')) {
          this.warm = { casts: TWISTS.warden_warm_hands.casts, secLeft: TWISTS.warden_warm_hands.sec };
          host.text(here.x, here.y - 130, 'Warm hands!', '#ffd25c', false);
        }
        break;
      case 'starlight_lance': {
        const p = TWISTS.warden_straight_beam;
        if (this.has('warden_straight_beam') && (cast.struck ?? 0) > 0) host.shave('5', p.perFoeSec * Math.min(p.maxFoes, cast.struck ?? 0));
        break;
      }
      case 'cinder_dart':
        if (!this.has('pyro_hot_streak') || !cast.targetId) break;
        this.darts = { mobId: cast.targetId, count: this.darts.mobId === cast.targetId ? this.darts.count + 1 : 1 };
        if (this.darts.count === TWISTS.pyro_hot_streak.darts) {
          host.text(here.x, here.y - 118, '🔥 Hot streak!', '#ffb347', true);
          host.sound('ready');
        }
        break;
      case 'hearthbolt':
        if (this.darts.count >= TWISTS.pyro_hot_streak.darts) this.darts = { mobId: '', count: 0 };
        break;
      case 'kindle_ring':
        if (!this.has('pyro_tinderbox')) break;
        for (const patch of host.getPatches()) {
          if (patch.look || patch.remainingSec <= 0 || gap(patch, at) > cast.radius + patch.radius * 0.6) continue;
          this.pulse(patch, patch.radius * 1.15, Math.round(cast.amount * TWISTS.pyro_tinderbox.share), 0xffe07a);
          host.sound('boom');
        }
        break;
      case 'soothe_flame': {
        if (!this.has('pyro_warm_draught')) break;
        const p = TWISTS.pyro_warm_draught;
        pushAway(here, host.getFoes(), p.radius, p.push);
        host.ring(here.x, here.y - 8, p.radius, 0xffc857, 0.5);
        this.quickSec = p.sec;
        break;
      }
      case 'oak_cleave': {
        if (!this.has('knight_follow_through')) break;
        const p = TWISTS.knight_follow_through;
        host.ring(at.x, at.y - 18, p.radius, 0xffd980, 0.28);
        for (const mob of host.getFoes()) if (mob.id !== cast.targetId && gap(mob, at) <= p.radius) host.hit(mob, Math.round(cast.amount * p.share));
        break;
      }
      case 'shield_bash':
        if (this.has('knight_shield_toss') && gap(here, at) > 150) this.toss = { from: here, to: at, age: 0 };
        break;
      case 'thorn_whirlwind':
        if (this.has('knight_thorn_coat')) this.coatSec = TWISTS.knight_thorn_coat.sec;
        break;
      case 'hearth_rally':
        if (this.has('knight_long_grudge')) this.guard = { secLeft: 4 + host.getStats().talentEffects.wardExtraSec, taken: 0 };
        break;
    }
  }

  /** The fifth row. */
  private castMastery(spell: SpellDefinition, cast: CastReport, here: Vec2, at: Vec2): void {
    const { host } = this;
    const { power } = host.getStats();
    if (this.has('pyro_meteor_rain')) {
      const p = TWISTS.pyro_meteor_rain;
      if (spell.id === 'phoenix_mortar') {
        for (let i = 0; i < this.savedMeteors; i++) {
          const a = i * 2.4;
          const out = i === 0 ? 0 : 46;
          this.falling.push({ x: at.x + Math.cos(a) * out, y: at.y + Math.sin(a) * out, inSec: 0.55 + i * p.everySec, amount: Math.round(cast.amount * p.share) });
        }
        this.savedMeteors = 0;
      } else if (!spell.isUltimate && spell.targetMode !== 'self') this.savedMeteors = Math.min(p.max, this.savedMeteors + 1);
    }
    switch (spell.id) {
      case 'ember_strike':
        if (!this.star || this.star.mobId !== cast.targetId || !this.has('warden_shared_star')) break;
        this.star = null;
        this.pulse(at, TWISTS.warden_shared_star.radius, Math.round(power * TWISTS.warden_shared_star.powerShare), 0xffe27a);
        host.sound('ready');
        break;
      case 'briar_nova':
        if (this.has('warden_flower_bed')) this.bed = { ...here, secLeft: TWISTS.warden_flower_bed.sec, healIn: 1 };
        break;
      case 'cinder_dart': {
        if (!this.has('pyro_fan_flames')) break;
        const p = TWISTS.pyro_fan_flames;
        const foe = host.getFoes().find((m) => m.id === cast.targetId);
        const patch = foe && host.getPatches().find((f) => !f.look && f.remainingSec > 0 && gap(f, foe) <= f.radius + 12);
        if (!foe || !patch) break;
        patch.remainingSec = Math.max(patch.remainingSec, Math.min(p.maxSec, patch.remainingSec + p.extraSec));
        host.spark(patch, [foe], Math.round(cast.amount * p.share), 0xff8a3c);
        break;
      }
      case 'oak_cleave': {
        if (!this.has('knight_timber') || !cast.targetId) break;
        const p = TWISTS.knight_timber;
        this.blows = { mobId: cast.targetId, count: this.blows.mobId === cast.targetId ? this.blows.count + 1 : 1 };
        if (this.blows.count < p.blows) break;
        this.blows.count = 0;
        const foe = host.getFoes().find((m) => m.id === cast.targetId);
        if (!foe) break;
        host.text(foe.x, foe.y - 116, 'Timber!', '#ffd980', true);
        host.ring(foe.x, foe.y - 8, 90, 0xffd980, 0.36);
        host.sound('boom');
        if (isBig(foe)) this.felled = { mobId: foe.id, secLeft: p.sec };
        else foe.staggerTimer = Math.max(foe.staggerTimer ?? 0, p.flatSec);
        break;
      }
      case 'thorn_whirlwind':
        if (this.has('knight_loose_thorns')) this.thorns = Math.min(TWISTS.knight_loose_thorns.max, this.thorns + (cast.struck ?? 0));
        break;
      case 'bastion_slam': {
        if (this.thorns === 0) break;
        const p = TWISTS.knight_loose_thorns;
        const near = host
          .getFoes()
          .filter((m) => gap(m, here) <= p.range)
          .sort((a, b) => gap(a, here) - gap(b, here));
        if (near.length === 0) break;
        for (let i = 0; i < this.thorns; i++) host.spark(here, [near[i % near.length]], Math.round(power * p.powerShare), 0x85f2a6);
        this.thorns = 0;
        break;
      }
    }
  }

  onPerfectHop(): void {
    const { host } = this;
    const { hero } = host;
    if (this.has('warden_kept_light')) {
      const p = TWISTS.warden_kept_light;
      host.shave('4', p.shaveSec);
      host.ring(hero.x, hero.y - 12, p.radius, 0xfff0a8, 0.5);
      for (const mob of host.getFoes()) if (gap(mob, hero) <= p.radius) mob.lanternMarkTimer = Math.max(mob.lanternMarkTimer ?? 0, p.markSec);
    }
    if (this.has('pyro_phoenix_feather')) {
      const p = TWISTS.pyro_phoenix_feather;
      this.pulse(hero, p.radius, Math.round(host.getStats().power * p.powerShare), 0xff9a3d);
      this.featherSec = p.sec;
    }
    if (this.has('knight_return_post')) host.ward(TWISTS.knight_return_post.wardSec);
  }

  /** The hero's own bolt arrived, not one of ours. */
  onBoltLand(mob: MobEntity, amount: number): void {
    const { host } = this;
    if (mob.alive && this.has('warden_shared_star')) this.star = { mobId: mob.id, secLeft: TWISTS.warden_shared_star.sec };
    if (this.has('warden_leaping_bolt')) {
      const p = TWISTS.warden_leaping_bolt;
      const next = host
        .getFoes()
        .filter((m) => m.id !== mob.id && gap(m, mob) <= p.range)
        .sort((a, b) => gap(a, mob) - gap(b, mob))
        .slice(0, p.foes);
      host.spark(mob, next, Math.round(amount * p.share), 0xffc857);
    }
    if (this.has('pyro_rolling_fireball')) {
      const p = TWISTS.pyro_rolling_fireball;
      host.ring(mob.x, mob.y - 16, p.radius, 0xff7b29, 0.34);
      for (const other of host.getFoes()) if (other.id !== mob.id && gap(other, mob) <= p.radius) host.hit(other, Math.round(amount * p.share));
    }
  }

  onHop(): void {
    // Blooms where the hop lands
    if (this.nova && this.bloomIn <= 0) this.bloomIn = 0.28;
  }

  onHurt(amount: number): void {
    const { host } = this;
    if (this.guard) this.guard.taken += amount;
    this.savedMeteors = Math.max(0, this.savedMeteors - 1);
    if (host.isWarded() && this.has('knight_return_post')) {
      host.shave('2', TWISTS.knight_return_post.shaveSec);
      host.shave('5', TWISTS.knight_return_post.shaveSec);
    }
    if (this.coatSec <= 0 || this.coatWait > 0) return;
    const attacker = host
      .getFoes()
      .filter((m) => m.aggroTimer > 0 && gap(m, host.hero) <= 320)
      .sort((a, b) => gap(a, host.hero) - gap(b, host.hero))[0];
    if (!attacker) return;
    this.coatWait = TWISTS.knight_thorn_coat.everySec;
    host.spark(host.hero, [attacker], Math.round(host.getStats().power * TWISTS.knight_thorn_coat.powerShare), 0x85f2a6);
  }

  private stepMasteries(dt: number, g: Graphics): void {
    const { host } = this;
    const { hero } = host;
    this.clock += dt;
    this.featherSec = Math.max(0, this.featherSec - dt);
    if (this.felled && (this.felled.secLeft -= dt) <= 0) this.felled = null;

    if (this.star) {
      const foe = host.getFoes().find((m) => m.id === this.star?.mobId);
      if (!foe || (this.star.secLeft -= dt) <= 0) this.star = null;
      else g.star(foe.x, foe.y - 104 + Math.sin(this.clock * 4) * 4, 5, 13, 6, this.clock * 1.6).fill({ color: 0xffe27a }).stroke({ color: 0x6b3f12, width: 2.5 });
    }

    if (this.bed) {
      const p = TWISTS.warden_flower_bed;
      const { bed } = this;
      bed.secLeft -= dt;
      const show = Math.min(1, bed.secLeft);
      g.ellipse(bed.x, bed.y, p.radius, p.radius * 0.72).fill({ color: 0x5be083, alpha: 0.13 * show }).stroke({ color: 0x9df2b4, width: 3, alpha: 0.6 * show });
      for (let i = 0; i < 14; i++) {
        const a = i * 2.4;
        const r = p.radius * Math.sqrt((i + 0.5) / 14) * 0.92;
        const x = bed.x + Math.cos(a) * r;
        const y = bed.y + Math.sin(a) * r * 0.72;
        for (let k = 0; k < 5; k++) g.circle(x + Math.cos(k * 1.257) * 4.5, y + Math.sin(k * 1.257) * 4.5, 3.2).fill({ color: [0xffb7d0, 0xfff0c2, 0xbfe3ff][i % 3], alpha: show });
        g.circle(x, y, 2.8).fill({ color: 0xffc857, alpha: show });
      }
      if (this.isInBed && (bed.healIn -= dt) <= 0) {
        bed.healIn += 1;
        host.heal(Math.round(host.getStats().maxHp * p.healPct));
      }
      if (bed.secLeft <= 0) this.bed = null;
    }

    for (let i = this.falling.length - 1; i >= 0; i--) {
      const m = this.falling[i];
      m.inSec -= dt;
      if (m.inSec <= 0) {
        this.falling.splice(i, 1);
        this.pulse(m, TWISTS.pyro_meteor_rain.radius, m.amount, 0xff8a3c);
      } else if (m.inSec < 0.5) {
        const up = m.inSec * 900;
        g.moveTo(m.x + up * 0.3 + 14, m.y - up - 44).lineTo(m.x + up * 0.3, m.y - up).stroke({ color: 0xffb347, width: 8, alpha: 0.6, cap: 'round' });
        g.circle(m.x + up * 0.3, m.y - up, 9).fill({ color: 0xff7b29 }).stroke({ color: 0x5c1f0a, width: 2.5 });
      }
    }

    // What has been saved up circles the hero, so it can be counted
    const saved = Math.max(this.savedMeteors, this.thorns);
    for (let i = 0; i < saved; i++) {
      const a = (i / saved) * Math.PI * 2 + this.clock * 1.8;
      const x = hero.x + Math.cos(a) * 46;
      const y = hero.y - 26 + Math.sin(a) * 17;
      if (this.thorns > 0) g.poly([x - 4, y + 5, x + 4, y + 5, x, y - 9]).fill({ color: 0x85f2a6 }).stroke({ color: 0x21402a, width: 1.5 });
      else g.circle(x, y, 5).fill({ color: 0xff8a3c }).stroke({ color: 0x5c1f0a, width: 1.5 });
    }
    if (this.featherSec > 0) g.circle(hero.x, hero.y - 26, 40 + Math.sin(this.clock * 9) * 3).stroke({ color: 0xffb347, width: 3, alpha: 0.7 });
  }

  step(dt: number, g: Graphics): void {
    const { host } = this;
    this.quickSec = Math.max(0, this.quickSec - dt);
    this.coatSec = Math.max(0, this.coatSec - dt);
    this.coatWait = Math.max(0, this.coatWait - dt);
    if (this.warm.secLeft > 0 && (this.warm.secLeft -= dt) <= 0) this.warm.casts = 0;

    if (this.leap) {
      this.leap.secLeft -= dt;
      if (this.leap.secLeft <= 0) {
        const { land } = this.leap;
        this.leap = null;
        land();
      }
    }
    if (this.nova) {
      if (this.bloomIn > 0 && (this.bloomIn -= dt) <= 0) {
        this.pulse(host.hero, this.nova.radius, this.nova.amount, 0x85f2a6);
        host.sound('bloom');
        this.nova = null;
      } else if ((this.nova.secLeft -= dt) <= 0 && this.bloomIn <= 0) this.nova = null;
    }
    if (this.guard && (this.guard.secLeft -= dt) <= 0) {
      const amount = getGrudgeDamage(this.guard.taken, host.getStats().power);
      this.guard = null;
      this.pulse(host.hero, TWISTS.knight_long_grudge.radius, amount, 0xffe485);
      host.text(host.hero.x, host.hero.y - 118, 'And another thing!', '#ffe485', true);
      host.sound('boom');
    }
    if (this.has('pyro_restless_coals')) {
      const { speed, sight } = TWISTS.pyro_restless_coals;
      const foes = host.getFoes();
      for (const patch of host.getPatches()) {
        if (patch.look) continue;
        let goal: MobEntity | null = null;
        for (const mob of foes) if (gap(mob, patch) < (goal ? gap(goal, patch) : sight)) goal = mob;
        if (goal) Object.assign(patch, creepToward(patch, goal, speed * dt));
      }
    }

    this.stepMasteries(dt, g);
    if (this.coatSec > 0) {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + this.coatSec * 2.4;
        const x = host.hero.x + Math.cos(a) * 36;
        const y = host.hero.y - 30 + Math.sin(a) * 20;
        g.poly([x - 4, y + 5, x + 4, y + 5, x + Math.cos(a) * 11, y + Math.sin(a) * 11]).fill({ color: 0x7ddb6a, alpha: Math.min(1, this.coatSec) }).stroke({ color: 0x21402a, width: 1.5 });
      }
    }
    if (this.toss) {
      this.toss.age += dt;
      const t = this.toss.age / 0.34;
      if (t >= 1) this.toss = null;
      else {
        // Out to the foe, then home to wherever the hero is now
        const out = t < 0.45;
        const [a, b, k] = out ? [this.toss.from, this.toss.to, t / 0.45] : [this.toss.to, host.hero, (t - 0.45) / 0.55];
        const x = a.x + (b.x - a.x) * k;
        const y = a.y + (b.y - a.y) * k - 36;
        g.ellipse(x, y, 19 * Math.abs(Math.cos(t * 16)) + 5, 19).fill({ color: 0x9a6a3a }).stroke({ color: 0x2b1b10, width: 3 });
        g.circle(x, y, 5).fill({ color: 0xffd980 });
      }
    }
  }
}
