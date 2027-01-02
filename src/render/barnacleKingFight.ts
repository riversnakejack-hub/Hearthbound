import type { Graphics } from 'pixi.js';
import { ACT3_BOSS_DAMAGE, createHarborBuoys, createUndertowWaves } from '../sim/act3Bosses';
import {
  createReefGuards,
  getKingPace,
  isCaughtInStorm,
  isSafeSlice,
  planScepterLine,
  planStorms,
  planTideWalls,
  startSearchlight,
  stepSearchlight,
  stepTideWall,
  STORM_EYE,
  type Searchlight,
  type Storm,
  type TideWall,
} from '../sim/act3Moves';
import type { MobEntity } from '../sim/types';
import type { Act3BossFight, FightKit } from './act3FightKit';
import { drawSearchlight } from './searchlightArt';

const DAMAGE = ACT3_BOSS_DAMAGE.old_barnacle_king;
/** Share of the king's own health that each buoy has. */
const BUOY_HP_SHARE = 0.03;

/** Three phases: his scepter and storms, his buoys and tides, and last of all the lamp he stole. */
export class BarnacleKingFight implements Act3BossFight {
  private turn = 0;
  private storms: Storm[] = [];
  private walls: TideWall[] = [];
  private light: Searchlight | null = null;
  private stormNext = false;

  constructor(private readonly kit: FightKit) {}

  clear(): void {
    this.turn = 0;
    this.light = null;
    this.stop();
  }

  /** The lamp is not his to stop. */
  stop(): void {
    this.storms = [];
    this.walls = [];
    this.stormNext = false;
  }

  startMove(mob: MobEntity): void {
    const { kit } = this;
    const { host } = kit;
    const pace = getKingPace(kit.tier);
    const phase = mob.bossPhase ?? 1;
    const moves = pace.moves[phase];
    const move = moves[this.turn % moves.length];
    this.turn += 1;
    kit.rest(mob, pace.cooldownSec);
    if (move === 'scepter') {
      const blows = planScepterLine(mob, host.hero, kit.tier);
      for (const b of blows) host.warnGround(mob, b, b.radius, b.landsAtSec, kit.warnDamage(mob, DAMAGE.special), 'Scepter Blow', 0xffa552);
      kit.plantFeet(mob, Math.max(...blows.map((b) => b.landsAtSec)));
      kit.shout(mob, 'KNEEL!', '#ffcf7a');
      host.sound('warn');
    } else if (move === 'undertow') {
      host.pushWaves(createUndertowWaves(mob.id, mob, kit.tier, pace.rings[phase], kit.groundDamage(mob, DAMAGE.undertow)));
      kit.plantFeet(mob, 0.9);
      kit.shout(mob, 'MIND YOUR FEET!', '#9df7ea');
      host.sound('wave');
    } else if (move === 'maelstrom') {
      this.stormNext = true;
      kit.strideHome(mob);
    } else if (move === 'tide') {
      const { bounds } = host.getRoom();
      this.walls.push(...planTideWalls(host.hero, bounds, kit.tier, host.rng));
      if (kit.tier === 'cozy') kit.plantFeet(mob, 1.2);
      kit.shout(mob, 'COME IN, TIDE!', '#9fd8ff');
      host.status('🌊 A wall of water! Stand in line with the gap, or hop as it reaches you.');
      host.sound('wave');
    } else {
      this.light = startSearchlight({ x: mob.homeX, y: mob.homeY }, host.hero, host.rng, { beams: kit.tier === 'heroic' ? 2 : 1, warnSec: 1.4, turns: 0.8, pace: 0.6 });
      kit.shout(mob, 'LAMP! FIND THEM!', '#ffe27a');
      host.status('💡 The great lamp is turning! The lens pillars cast a shadow, and a hop goes through the light.');
      host.sound('light');
    }
  }

  onChargeDone(mob: MobEntity): void {
    if (!this.stormNext) return;
    this.stormNext = false;
    const { kit } = this;
    const pace = getKingPace(kit.tier);
    const count = pace.storms[mob.bossPhase ?? 1];
    this.storms = planStorms(mob, kit.host.hero, kit.tier, count, kit.host.rng);
    kit.plantFeet(mob, 60);
    kit.shout(mob, count > 1 ? 'DANCE FOR ME!' : 'MAELSTROM!', '#9fd8ff');
    kit.host.status(
      count > 1
        ? `🌀 ${count} storms in a row! The green slices move on by one each time, always the same way.`
        : '🌀 Step into a green slice before the storm breaks!',
    );
    kit.host.sound('horn');
  }

  /** Called once for each phase he enters. */
  onPhase(mob: MobEntity, phase: 2 | 3): void {
    const { kit } = this;
    const { host } = kit;
    const level = mob.nativeLevel ?? mob.level;
    this.stop();
    host.cancelMoves(mob.id);
    mob.charge = undefined;
    this.turn = 0;
    mob.specialCooldown = Math.max(mob.specialCooldown, 2.4);
    kit.shake(13);
    host.ring(mob.x, mob.y - 20, 170, 0x6fd8ff, 0.6);
    host.sound('horn');
    if (phase === 2) {
      for (const base of createHarborBuoys({ x: mob.homeX, y: mob.homeY }, level, kit.nextSeq())) {
        const buoy = host.addFoe(base);
        buoy.maxHp = Math.round(mob.maxHp * BUOY_HP_SHARE);
        buoy.hp = buoy.maxHp;
      }
      kit.shout(mob, 'PHASE 2 · MY HARBOR!', '#6fd8ff');
      host.status('🛟 His buoys shield him from half of every hit. Break all three, and the lamp turns on him!');
      return;
    }
    for (const base of createReefGuards(mob, level, getKingPace(kit.tier).crew, kit.nextSeq())) host.addFoe(base);
    kit.shout(mob, 'PHASE 3 · MY LIGHT!', '#ffe27a');
    host.status('👑 He has taken hold of the great lamp. This is the last of him!');
  }

  onPieceBroken(piece: MobEntity, boss: MobEntity | undefined): void {
    if (piece.kind !== 'harbor_buoy' || !boss) return;
    const { kit } = this;
    const left = kit.host.getMobs().filter((m) => m.kind === 'harbor_buoy' && m.alive).length;
    if (left > 0) {
      kit.host.status(`🛟 Buoy broken! ${left} to go.`);
      return;
    }
    this.stop();
    kit.host.cancelMoves(boss.id);
    kit.daze(boss, getKingPace(kit.tier).dazzledSec, 'AAH! MY EYES!');
    kit.host.ring(boss.x, boss.y - 40, 260, 0xffe27a, 0.7);
    kit.host.status('💡 With the buoys gone, the lamp shines right in his face. Go!');
    kit.host.sound('flash');
  }

  step(mob: MobEntity | undefined, dt: number, g: Graphics): void {
    if (!mob) return;
    this.stepWalls(mob, dt, g);
    this.stepStorm(mob, dt, g);
    this.stepLamp(mob, dt, g);
    for (const m of this.kit.host.getMobs()) {
      if (m.kind !== 'harbor_buoy' || !m.alive) continue;
      g.moveTo(m.x, m.y - 34).quadraticCurveTo((m.x + mob.x) / 2, Math.max(m.y, mob.y) + 40, mob.x, mob.y - 40).stroke({ color: 0x6fd8ff, width: 4, alpha: 0.5 });
    }
  }

  private stepLamp(mob: MobEntity, dt: number, g: Graphics): void {
    if (!this.light) return;
    const { kit } = this;
    const { rocks } = kit.host.getRoom();
    const started = kit.clears;
    const step = stepSearchlight(this.light, kit.host.hero, kit.isHopping, kit.tier, rocks, dt);
    this.light = step.done ? null : step.light;
    drawSearchlight(g, step.light, rocks);
    if (step.touchesHero) kit.host.hitHero(kit.groundDamage(mob, DAMAGE.special * 0.6), 'The Great Lamp');
    if (kit.clears !== started) this.light = null;
  }

  private stepWalls(mob: MobEntity, dt: number, g: Graphics): void {
    if (this.walls.length === 0) return;
    const { kit } = this;
    const { bounds } = kit.host.getRoom();
    const started = kit.clears;
    const steps = this.walls.map((w) => stepTideWall(w, kit.host.hero, bounds, dt));
    this.walls = steps.filter((s) => !s.done).map((s) => s.wall);
    for (const w of this.walls) this.drawWall(g, w, bounds.minY, bounds.maxY);
    for (const s of steps) {
      if (s.touchesHero) kit.strike(kit.groundDamage(mob, DAMAGE.undertow), 'Wall of Water');
      if (kit.clears !== started) return;
    }
  }

  private stepStorm(mob: MobEntity, dt: number, g: Graphics): void {
    const storm = this.storms[0];
    if (!storm) return;
    const { kit } = this;
    const { host } = kit;
    storm.leftSec -= dt;
    this.drawStorm(g, storm);
    if (storm.leftSec > 0) return;
    this.storms.shift();
    kit.shake(9);
    host.sound('wave');
    host.ring(storm.at.x, storm.at.y, 300, 0x9fd8ff, 0.4);
    if (this.storms.length === 0) mob.charge = undefined;
    // Too wide to hop over: the dry slices are the way out
    if (isCaughtInStorm(storm, host.hero)) host.hitHero(kit.groundDamage(mob, DAMAGE.wedge), 'Maelstrom');
  }

  private drawStorm(g: Graphics, storm: Storm): void {
    const ready = 1 - Math.max(0, storm.leftSec) / storm.warnSec;
    const span = (Math.PI * 2) / storm.slices;
    for (let i = 0; i < storm.slices; i++) {
      const safe = isSafeSlice(storm, i);
      const a = storm.turn + i * span;
      const wedge = (r: number) => g.moveTo(storm.at.x, storm.at.y).arc(storm.at.x, storm.at.y, r, a, a + span).lineTo(storm.at.x, storm.at.y);
      if (safe) wedge(storm.radius).fill({ color: 0x59e0a0, alpha: 0.2 }).stroke({ color: 0x9dffcb, width: 4, alpha: 0.9 });
      else {
        wedge(storm.radius).fill({ color: 0x3f7bd6, alpha: 0.16 + ready * 0.14 }).stroke({ color: 0x9fd8ff, width: 2, alpha: 0.6 });
        wedge(Math.max(STORM_EYE, storm.radius * ready)).fill({ color: 0x6fb4ff, alpha: 0.2 });
      }
    }
  }

  private drawWall(g: Graphics, w: TideWall, top: number, bottom: number): void {
    const waiting = w.delaySec > 0;
    const part = (from: number, to: number) => {
      if (to - from < 8) return;
      g.rect(w.x - 30, from, 60, to - from).fill({ color: 0x3f8fd6, alpha: waiting ? 0.25 : 0.62 });
      g.rect(w.x + w.dir * 22 - 5, from, 10, to - from).fill({ color: 0xe9fbff, alpha: waiting ? 0.35 : 0.95 });
    };
    part(top - 20, w.gapY - w.gapHalf);
    part(w.gapY + w.gapHalf, bottom + 20);
    // The way through, marked across the floor
    const far = w.x + w.dir * 1500;
    g.rect(Math.min(w.x, far), w.gapY - w.gapHalf, 1500, w.gapHalf * 2).fill({ color: 0x59e0a0, alpha: 0.1 });
    for (const y of [w.gapY - w.gapHalf, w.gapY + w.gapHalf]) g.moveTo(w.x, y).lineTo(far, y).stroke({ color: 0x9dffcb, width: 3, alpha: 0.7 });
  }
}
