import type { Graphics } from 'pixi.js';
import { countDueRaidMoves, FIREFLIES, isInPool, isOnOwnSide, RAID_MOVES, splitRoom, TWO_BELLS, type TwoBells, VENOM_MARK, WOUND_SPRING } from '../sim/raidMoves';
import type { MobEntity, Vec2 } from '../sim/types';
import { type Act3FightsHost, FightKit } from './act3FightKit';

const INK = 0x1c120c;
const VENOM = 0x8fd14a;
const FIREFLY = 0xffe27a;
const STEEL = 0xff9a3d;
const SUN = 0xffc24d;
const MOON = 0x8fb8ff;

/** One raid move each for four bosses of Acts 1 and 2, on Heroic. They run beside whatever else the boss does. */
export class RaidMoves {
  private readonly kit: FightKit;
  private readonly started = new Map<string, number>();
  private mark: { leftSec: number } | null = null;
  private patches: Array<Vec2 & { graceSec: number; leftSec: number }> = [];
  private patchTick = 0;
  private pool: (Vec2 & { warnSec: number; leftSec: number; told: boolean }) | null = null;
  private spring: { warnSec: number; leftSec: number; waitSec: number } | null = null;
  private bells: (TwoBells & { leftSec: number }) | null = null;

  constructor(
    private readonly host: Act3FightsHost,
    private readonly heal: (mob: MobEntity, amount: number) => void,
    /** For what comes in many small bits. Unlike a real blow, it does not make the next one hurt more. */
    private readonly sting: (damage: number, label: string) => void,
  ) {
    this.kit = new FightKit(host);
  }

  clear(): void {
    this.kit.clears += 1;
    this.started.clear();
    this.stop();
  }

  /** A blow of the hero's own landed. A wound spring hits back. */
  onHit(mob: MobEntity): void {
    const { spring } = this;
    if (!spring || spring.warnSec > 0 || spring.waitSec > 0 || RAID_MOVES[mob.kind]?.id !== 'wound_spring') return;
    spring.waitSec = WOUND_SPRING.everySec;
    this.host.ring(mob.x, mob.y - 24, 90, STEEL, 0.25);
    this.host.sound('clang');
    this.sting(this.kit.groundDamage(mob, WOUND_SPRING.damage), 'Wound Spring');
  }

  /** Call once a frame, after the hazard layer is cleared. */
  step(dt: number, g: Graphics): void {
    const { host, kit } = this;
    const mob = host.getMobs().find((m) => m.alive && !m.dormant && RAID_MOVES[m.kind] && m.tier !== 'normal');
    if (!mob) {
      this.stop();
      return;
    }
    const begun = this.started.get(mob.id) ?? 0;
    if (begun < countDueRaidMoves(mob, kit.tier) && !mob.charge && !this.mark && !this.pool && !this.spring && !this.bells) {
      this.started.set(mob.id, begun + 1);
      this.start(mob);
    }
    const clears = kit.clears;
    this.stepMark(mob, dt, g);
    if (kit.clears === clears) this.stepPatches(mob, dt, g);
    if (kit.clears === clears) this.stepPool(mob, dt, g);
    if (kit.clears === clears) this.stepSpring(mob, dt, g);
    if (kit.clears === clears) this.stepBells(mob, dt, g);
  }

  private stop(): void {
    this.mark = null;
    this.patches = [];
    this.pool = null;
    this.spring = null;
    this.bells = null;
  }

  private start(mob: MobEntity): void {
    const { host, kit } = this;
    switch (RAID_MOVES[mob.kind]!.id) {
      case 'venom_mark':
        this.mark = { leftSec: VENOM_MARK.warnSec };
        kit.shout(mob, 'THIS ONE IS YOURS!', '#b6ef74');
        host.status('🧪 You are marked. Carry it to the edge of the room: it leaves a puddle that stays.');
        host.sound('warn');
        break;
      case 'fireflies':
        this.pool = { x: mob.x, y: mob.y, warnSec: FIREFLIES.warnSec, leftSec: FIREFLIES.sec, told: false };
        kit.shout(mob, 'Dinner time!', '#ffe27a');
        host.status('✨ Fireflies! The frog heals while it sits among them. Walk away, and it follows you out.');
        host.sound('light');
        break;
      case 'wound_spring':
        this.spring = { warnSec: WOUND_SPRING.warnSec, leftSec: WOUND_SPRING.sec, waitSec: 0 };
        kit.shout(mob, 'SPRING WOUND', '#ff9a3d');
        host.status('⚙️ Hands off! While his spring is wound, every blow comes back at you.');
        host.sound('warn');
        break;
      case 'two_bells': {
        this.bells = { ...splitRoom(host.getRoom().bounds, host.rng(), host.rng()), leftSec: TWO_BELLS.warnSec };
        const mine = this.bells.hero;
        kit.shout(mob, 'SUN BELL. MOON BELL.', mine === 'sun' ? '#ffd27a' : '#a9c8ff');
        host.status(`${mine === 'sun' ? '☀️ You carry the sun' : '🌙 You carry the moon'}. Stand on that half of the room before the bells ring.`);
        host.sound('bell');
      }
    }
  }

  private stepMark(mob: MobEntity, dt: number, g: Graphics): void {
    const { mark, host } = this;
    if (!mark) return;
    mark.leftSec -= dt;
    const { x, y } = host.hero;
    const done = 1 - mark.leftSec / VENOM_MARK.warnSec;
    g.ellipse(x, y, VENOM_MARK.radius, VENOM_MARK.radius * 0.8).fill({ color: VENOM, alpha: 0.08 + done * 0.14 }).stroke({ color: VENOM, width: 3, alpha: 0.8 });
    g.ellipse(x, y, VENOM_MARK.radius * done, VENOM_MARK.radius * 0.8 * done).stroke({ color: 0xd8ff9a, width: 2, alpha: 0.7 });
    if (mark.leftSec > 0) return;
    this.mark = null;
    this.patches.push({ x, y, graceSec: VENOM_MARK.graceSec, leftSec: VENOM_MARK.sec });
    host.text(x, y - 96, 'Get off it!', '#b6ef74');
    host.ring(x, y, VENOM_MARK.radius, VENOM, 0.4);
    host.sound('bubble');
    this.kit.rest(mob, 0.6);
  }

  private stepPatches(mob: MobEntity, dt: number, g: Graphics): void {
    const { host, kit } = this;
    this.patchTick -= dt;
    let inside = false;
    for (const p of this.patches) {
      p.graceSec -= dt;
      p.leftSec -= dt;
      const alpha = Math.min(1, p.leftSec) * (p.graceSec > 0 ? 0.55 : 1);
      g.ellipse(p.x, p.y, VENOM_MARK.radius, VENOM_MARK.radius * 0.8).fill({ color: 0x4f7a2a, alpha: 0.5 * alpha }).stroke({ color: INK, width: 3, alpha: 0.6 * alpha });
      for (let i = 0; i < 4; i++) g.circle(p.x + Math.cos(i * 1.9) * 48, p.y + Math.sin(i * 1.9) * 36, 5 + ((p.leftSec * 6 + i * 3) % 6)).stroke({ color: VENOM, width: 2, alpha: 0.7 * alpha });
      inside ||= p.graceSec <= 0 && isInPool(host.hero, p, VENOM_MARK.radius);
    }
    this.patches = this.patches.filter((p) => p.leftSec > 0);
    if (!inside || kit.isHopping || this.patchTick > 0) return;
    this.patchTick = VENOM_MARK.tickSec;
    this.sting(kit.groundDamage(mob, VENOM_MARK.damage), 'Your own puddle');
  }

  private stepPool(mob: MobEntity, dt: number, g: Graphics): void {
    const { pool, host } = this;
    if (!pool) return;
    if (pool.warnSec > 0) pool.warnSec -= dt;
    else pool.leftSec -= dt;
    const alpha = Math.min(1, pool.leftSec) * (pool.warnSec > 0 ? 0.5 : 1);
    g.ellipse(pool.x, pool.y, FIREFLIES.radius, FIREFLIES.radius * 0.8).fill({ color: FIREFLY, alpha: 0.13 * alpha }).stroke({ color: FIREFLY, width: 2.5, alpha: 0.6 * alpha });
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4 + pool.leftSec * (i % 2 ? 0.7 : -0.5);
      const r = FIREFLIES.radius * (0.25 + 0.7 * ((i * 0.37) % 1));
      g.circle(pool.x + Math.cos(a) * r, pool.y + Math.sin(a) * r * 0.8 - 14 - Math.sin(pool.leftSec * 3 + i) * 8, 3.2).fill({ color: 0xfff3b0, alpha: (0.5 + 0.5 * Math.sin(pool.leftSec * 6 + i * 1.7)) * alpha });
    }
    if (pool.warnSec <= 0 && isInPool(mob, pool, FIREFLIES.radius)) {
      this.heal(mob, mob.maxHp * FIREFLIES.healPerSec * dt);
      if (!pool.told) {
        pool.told = true;
        host.text(mob.x, mob.y - 120, 'Gulp! It heals', '#85f2a6', true);
      }
    }
    if (pool.leftSec <= 0) this.pool = null;
  }

  private stepSpring(mob: MobEntity, dt: number, g: Graphics): void {
    const { spring, host } = this;
    if (!spring) return;
    const winding = spring.warnSec > 0;
    if (winding) spring.warnSec -= dt;
    else spring.leftSec -= dt;
    spring.waitSec -= dt;
    const turn = spring.leftSec * 4 + spring.warnSec * 9;
    const r = 74 + (winding ? spring.warnSec * 30 : 0);
    g.ellipse(mob.x, mob.y - 6, r, r * 0.72).stroke({ color: STEEL, width: winding ? 3 : 6, alpha: winding ? 0.6 : 0.95 });
    for (let i = 0; i < 8; i++) {
      const a = turn + (i / 8) * Math.PI * 2;
      const from = { x: mob.x + Math.cos(a) * r, y: mob.y - 6 + Math.sin(a) * r * 0.72 };
      g.moveTo(from.x, from.y).lineTo(from.x + Math.cos(a) * 18, from.y + Math.sin(a) * 13).stroke({ color: winding ? 0xd9b46a : 0xffd27a, width: 5, alpha: 0.9 });
    }
    if (spring.leftSec > 0) return;
    this.spring = null;
    host.text(mob.x, mob.y - 130, 'The spring runs down', '#85f2a6', true);
    host.sound('snap');
  }

  private stepBells(mob: MobEntity, dt: number, g: Graphics): void {
    const { bells, host, kit } = this;
    if (!bells) return;
    bells.leftSec -= dt;
    const { bounds } = host.getRoom();
    const glow = 0.1 + 0.14 * (1 - bells.leftSec / TWO_BELLS.warnSec);
    const midY = (bounds.minY + bounds.maxY) / 2;
    for (const side of ['left', 'right'] as const) {
      const isSun = (side === 'left') === (bells.left === 'sun');
      const from = side === 'left' ? bounds.minX : bells.middleX;
      const width = (bounds.maxX - bounds.minX) / 2;
      g.rect(from, bounds.minY, width, bounds.maxY - bounds.minY).fill({ color: isSun ? SUN : MOON, alpha: glow });
      this.drawSign(g, from + width / 2, midY, 46, isSun, 0.55);
    }
    g.moveTo(bells.middleX, bounds.minY).lineTo(bells.middleX, bounds.maxY).stroke({ color: 0xfff3d0, width: 4, alpha: 0.7 });
    // The sign over the hero can vanish behind a big boss, the ring at the feet does not
    g.ellipse(host.hero.x, host.hero.y + 2, 46, 30).fill({ color: bells.hero === 'sun' ? SUN : MOON, alpha: 0.3 }).stroke({ color: bells.hero === 'sun' ? SUN : MOON, width: 5, alpha: 0.95 });
    this.drawSign(g, host.hero.x, host.hero.y - 132, 18, bells.hero === 'sun', 1);
    if (bells.leftSec > 0) return;
    const safe = isOnOwnSide(bells, host.hero);
    this.bells = null;
    kit.shake(9);
    host.sound('bell');
    if (safe) {
      host.text(host.hero.x, host.hero.y - 96, 'In tune!', '#85f2a6');
      host.dodged();
    } else host.hitHero(kit.groundDamage(mob, TWO_BELLS.damage), 'The Wrong Bell');
  }

  /** A sun with rays or a crescent, so nobody has to tell the two colors apart. */
  private drawSign(g: Graphics, x: number, y: number, size: number, isSun: boolean, alpha: number): void {
    if (isSun) {
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.moveTo(x + Math.cos(a) * size * 0.78, y + Math.sin(a) * size * 0.78).lineTo(x + Math.cos(a) * size * 1.15, y + Math.sin(a) * size * 1.15).stroke({ color: SUN, width: Math.max(3, size * 0.12), alpha });
      }
      g.circle(x, y, size * 0.6).fill({ color: SUN, alpha }).stroke({ color: INK, width: 2.5, alpha });
      return;
    }
    g.moveTo(x + size * 0.35, y - size * 0.8).quadraticCurveTo(x - size * 1.15, y, x + size * 0.35, y + size * 0.8).quadraticCurveTo(x - size * 0.25, y, x + size * 0.35, y - size * 0.8).fill({ color: MOON, alpha }).stroke({ color: INK, width: 2.5, alpha });
  }
}
