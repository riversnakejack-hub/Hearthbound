import { Container, Graphics } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { JOKE_FOE_TEMPLATES, type JokeMobKind } from '../data/jokeLevel';
import {
  ACT2_BOSS_DAMAGE,
  createBellTollWaves,
  YANK_EXTRA_SEC,
  DREDGE_SHELL_DURATION_SEC,
  FROG_TONGUE_RANGE,
  getDredgeShardCount,
  getSlamWarnSec,
} from '../sim/act2Bosses';
import { getFrogFlop, INK_DAMAGE, planCogBurst, planInkTrails, type GroundSpot } from '../sim/act2Moves';
import { BEAR_RUSH, type Shockwave } from '../sim/bear';
import {
  computeMarcusRattleSlamDamage,
  getMarcusRattleRadius,
  getVenomRainSpots,
  MARCUS_LUNGE,
  MARCUS_MOST_LUNGES,
  MARCUS_RATTLE_DURATION_SEC,
  VENOM_RAIN_DAMAGE,
  VENOM_RAIN_DURATION_SEC,
  VENOM_RAIN_RADIUS,
} from '../sim/boss';
import { computeBossDamage, getAct2BossPause, getRegularMobHit, WORLD_TIERS } from '../sim/difficulty';
import { leadTarget, type ChargeSpec } from '../sim/encounters';
import { planJokeBossMove } from '../sim/jokeLevel';
import type { Rng } from '../sim/rng';
import { getSlimePace } from '../sim/slime';
import type { MobEntity, WorldTier } from '../sim/types';

export interface BossTelegraphParams {
  mob: MobEntity;
  x: number;
  y: number;
  radius: number;
  duration: number;
  damage: number;
  maxHpPctDamage?: number;
  followSource?: boolean;
  isRattleEnrage?: boolean;
  tracksHero?: boolean;
  slowSec?: number;
  label: string;
  color: number;
}

export interface HostileProjectileSpec {
  graphic: Graphics;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  lifeSec?: number;
  targetHero: true;
  speed: number;
  amount: number;
  isCrit: false;
  sourceName: string;
}

export interface BossSpecialContext {
  worldTier: WorldTier;
  heroPos: { x: number; y: number; vx: number; vy: number };
  heroMaxHp: number;
  heroInWild: boolean;
  elapsed: number;
  activeMobs: readonly MobEntity[];
  vfxLayer: Container;
  rng: Rng;
  marcusPhase: { moveCooldownSec: number; rattleCooldownSec: number };
  chargeSpec: ChargeSpec | null;
  nextJokeMoveIndex: () => number;
  startCharge: (mob: MobEntity, spec: ChargeSpec) => void;
  startBearMove: (mob: MobEntity) => void;
  startScuttle: (mob: MobEntity) => void;
  takeSecondMove: (mob: MobEntity) => boolean;
  strikeGround: (mob: MobEntity, spots: readonly GroundSpot[], attack: { damage: number; label: string; color: number; slowSec?: number }) => void;
  spawnBossTelegraph: (params: BossTelegraphParams) => void;
  pushShockwaves: (...waves: Shockwave[]) => void;
  pushProjectile: (proj: HostileProjectileSpec) => void;
  addBogPuddle: (sting: number) => void;
  triggerFrogTonguePull: (mobId: string) => void;
  triggerBellkeeperShockwave: (x: number, y: number) => void;
  spawnRing: (x: number, y: number, radius: number, color: number, duration?: number) => void;
  spawnFloatingText: (x: number, y: number, text: string, color: string, isCrit: boolean) => void;
  setStatus: (msg: string) => void;
  stepExternalSpecials: (mob: MobEntity, distToHero: number, dt: number) => boolean;
}

/** Dispatches per-mob and per-boss special moves cleanly outside the main ticker loop. */
export function stepMobSpecialMove(mob: MobEntity, distToHero: number, dt: number, ctx: BossSpecialContext): void {
  const tierCfg = WORLD_TIERS[ctx.worldTier];
  const { chargeSpec } = ctx;

  if (mob.kind === 'marcus_rattlesnake') {
    mob.specialCooldown -= dt;
    mob.phaseMoveCooldown = (mob.phaseMoveCooldown ?? ctx.marcusPhase.moveCooldownSec) - dt;
    // The ring goes where he goes, so while he rattles he stays put and does nothing else
    if ((mob.rattlingTimer ?? 0) > 0) mob.phaseMoveCooldown = Math.max(0.8, mob.phaseMoveCooldown);
    if (mob.phaseMoveCooldown <= 0 && mob.specialCooldown > 1.5) {
      mob.phaseMoveCooldown = ctx.marcusPhase.moveCooldownSec * tierCfg.bossTempo;
      if (mob.bossPhase === 3) {
        // Two in a row is his limit: he still spits in between, and a hop needs a second to come back
        mob.chainedCharges = Math.min(MARCUS_MOST_LUNGES, tierCfg.chargeChain) - 1;
        ctx.startCharge(mob, MARCUS_LUNGE);
      } else {
        const aim = leadTarget(ctx.heroPos, { x: ctx.heroPos.vx, y: ctx.heroPos.vy }, VENOM_RAIN_DURATION_SEC * 0.7);
        for (const [i, spot] of getVenomRainSpots(aim, ctx.rng() * Math.PI).entries()) {
          ctx.spawnBossTelegraph({
            mob,
            x: spot.x,
            y: spot.y,
            radius: VENOM_RAIN_RADIUS,
            duration: VENOM_RAIN_DURATION_SEC,
            damage: computeBossDamage(mob, VENOM_RAIN_DAMAGE, ctx.worldTier),
            tracksHero: i === 0,
            label: 'Venom Rain',
            color: 0x7df562,
          });
        }
      }
    } else if (mob.specialCooldown <= 0 && distToHero < 480) {
      mob.specialCooldown = ctx.marcusPhase.rattleCooldownSec * tierCfg.bossTempo;
      mob.rattlingTimer = MARCUS_RATTLE_DURATION_SEC;
      ctx.spawnBossTelegraph({
        mob,
        x: mob.x,
        y: mob.y,
        radius: getMarcusRattleRadius(ctx.worldTier),
        duration: MARCUS_RATTLE_DURATION_SEC,
        damage: computeMarcusRattleSlamDamage(ctx.heroMaxHp),
        maxHpPctDamage: 0.5,
        followSource: true,
        isRattleEnrage: true,
        label: "Marcus's Enrage Rattle",
        color: 0xff3d3d,
      });
      ctx.spawnFloatingText(mob.x, mob.y - 145, 'RATTLING! RUN!!', '#ffdf66', true);
    }
    return;
  }

  if (mob.kind === 'hollow_stalker') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 320) {
      mob.specialCooldown = 5.0;
      ctx.spawnBossTelegraph({
        mob,
        x: ctx.heroPos.x,
        y: ctx.heroPos.y,
        radius: 92,
        duration: 1.3,
        damage: computeBossDamage(mob, 40, ctx.worldTier),
        label: 'Lantern Eclipse Ring',
        color: 0xc97dff,
      });
    }
    return;
  }

  if (mob.kind === 'clockwork_mosskeeper') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 360) {
      mob.specialCooldown = getAct2BossPause(mob, 4.6, ctx.worldTier);
      if (ctx.takeSecondMove(mob)) {
        ctx.strikeGround(mob, planCogBurst(mob, ctx.worldTier), {
          damage: ACT2_BOSS_DAMAGE.clockwork_mosskeeper.special,
          label: 'Cogwheel Burst',
          color: 0xffae52,
        });
        ctx.spawnFloatingText(mob.x, mob.y - 125, '⚙️ COGWHEEL! OUT, THEN IN!', '#ffcf8a', true);
      } else {
        ctx.spawnBossTelegraph({
          mob,
          x: ctx.heroPos.x,
          y: ctx.heroPos.y,
          radius: 105,
          duration: 1.35,
          damage: computeBossDamage(mob, ACT2_BOSS_DAMAGE.clockwork_mosskeeper.special, ctx.worldTier),
          slowSec: 1.0,
          label: 'Clockwork Steam Stomp',
          color: 0xffae52,
        });
      }
    }
    return;
  }

  if (mob.kind === 'mire_lantern_frog') {
    mob.specialCooldown -= dt;
    const ready = mob.specialCooldown <= 0 && distToHero < FROG_TONGUE_RANGE;
    if (ready) mob.specialCooldown = getAct2BossPause(mob, 5.2, ctx.worldTier);
    if (ready && ctx.takeSecondMove(mob)) {
      mob.chainedCharges = tierCfg.chargeChain - 1;
      ctx.startCharge(mob, getFrogFlop(ctx.worldTier));
      ctx.spawnFloatingText(mob.x, mob.y - 125, '🐸 BELLY FLOP!', '#6ef096', true);
    } else if (ready) {
      const yanks = distToHero > 165;
      if (yanks) {
        ctx.triggerFrogTonguePull(mob.id);
        cozyAudio.playSquelch(0.7);
        ctx.spawnFloatingText(mob.x, mob.y - 125, '👅 TONGUE YANK!', '#ff96b4', true);
      }
      const waveDmg = Math.round(computeBossDamage(mob, ACT2_BOSS_DAMAGE.mire_lantern_frog.special, ctx.worldTier) * tierCfg.groundAttackMult);
      ctx.pushShockwaves(...createBellTollWaves(mob.id, mob, ctx.worldTier, 1, waveDmg, 'Croak Wave').map((w) => ({ ...w, delaySec: w.delaySec + (yanks ? YANK_EXTRA_SEC : 0) })));
      ctx.spawnFloatingText(mob.x, mob.y - 102, '🐸 CROAK WAVE! HOP!', '#6ef096', false);
    }
    return;
  }

  if (mob.kind === 'archivist_veyra') {
    const hidden = ctx.activeMobs.some((m) => m.kind === 'veyra_illusion' && m.alive);
    mob.specialCooldown = Math.max(hidden ? 1.5 : -1, mob.specialCooldown - dt);
    if (mob.specialCooldown <= 0 && distToHero < 480) {
      mob.specialCooldown = getAct2BossPause(mob, 5.6, ctx.worldTier);
      ctx.strikeGround(mob, planInkTrails(mob, ctx.heroPos, ctx.worldTier), {
        damage: INK_DAMAGE,
        label: 'Spilled Ink',
        color: 0x9b8cff,
      });
      ctx.spawnFloatingText(mob.x, mob.y - 135, '🖋️ SPILLED INK!', '#d9b5ff', true);
    }
    return;
  }

  if (mob.kind === 'gilded_dredge_crab') {
    mob.specialCooldown -= dt;
    const ready = mob.specialCooldown <= 0 && distToHero < 380;
    if (ready) mob.specialCooldown = getAct2BossPause(mob, 5.4, ctx.worldTier);
    if (ready && ctx.takeSecondMove(mob)) {
      mob.chainedCharges = tierCfg.chargeChain - 1;
      ctx.startScuttle(mob);
      ctx.spawnFloatingText(mob.x, mob.y - 125, '🦀 TIDAL SCUTTLE!', '#ffb37a', true);
      ctx.setStatus('🦀 Sidestep the scuttle, or bait him into a stone pillar!');
    } else if (ready) {
      mob.shellTimer = DREDGE_SHELL_DURATION_SEC;
      ctx.spawnRing(mob.x, mob.y - 20, 110, 0xffd56b, 0.48);
      ctx.spawnFloatingText(mob.x, mob.y - 125, '🛡️ JEWELED SHELL + VOLLEY!', '#ffe27a', true);
      const shardCount = getDredgeShardCount(ctx.worldTier);
      for (let s = 0; s < shardCount; s++) {
        const ang = (s / shardCount) * Math.PI * 2 + ctx.elapsed;
        const shard = new Graphics();
        shard.circle(0, 0, 7.5).fill({ color: 0x6ff5dd, alpha: 0.95 }).stroke({ color: 0xffe27a, width: 2 });
        shard.x = mob.x;
        shard.y = mob.y - 36;
        ctx.vfxLayer.addChild(shard);
        ctx.pushProjectile({
          graphic: shard,
          x: mob.x,
          y: mob.y - 36,
          vx: Math.cos(ang) * 285,
          vy: Math.sin(ang) * 285,
          lifeSec: 1.5,
          targetHero: true,
          speed: 285,
          amount: Math.round(computeBossDamage(mob, ACT2_BOSS_DAMAGE.gilded_dredge_crab.special, ctx.worldTier) * tierCfg.volleyMult),
          isCrit: false,
          sourceName: 'Sea-Glass Volley',
        });
      }
    }
    return;
  }

  if (mob.kind === 'bellkeeper_sentinel') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 520) {
      const phase = mob.bossPhase ?? 1;
      mob.specialCooldown = getAct2BossPause(mob, phase === 3 ? 4.4 : 5.2, ctx.worldTier);
      const rings = phase === 3 ? 2 : 1;
      const waveDmg = Math.round(computeBossDamage(mob, ACT2_BOSS_DAMAGE.bellkeeper_sentinel.special, ctx.worldTier) * tierCfg.groundAttackMult);
      ctx.pushShockwaves(...createBellTollWaves(mob.id, mob, ctx.worldTier, rings, waveDmg, 'Bell Toll'));
      ctx.spawnBossTelegraph({
        mob,
        x: ctx.heroPos.x,
        y: ctx.heroPos.y,
        radius: 108,
        duration: getSlamWarnSec(distToHero, ctx.worldTier, rings),
        damage: computeBossDamage(mob, ACT2_BOSS_DAMAGE.bellkeeper_sentinel.slam, ctx.worldTier),
        label: 'Bellkeeper Clapper Slam',
        color: 0xffe27a,
      });
      cozyAudio.playDistantBell();
      if (phase === 3) {
        ctx.triggerBellkeeperShockwave(mob.x, mob.y);
        mob.overheatedTimer = 4.2;
      }
      ctx.spawnFloatingText(mob.x, mob.y - 155, phase === 3 ? '🔔 GREAT PEAL!!' : '🔔 BELL TOLL!', '#ffe27a', true);
    }
    return;
  }

  if (mob.kind === 'sovereign_kettle') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 540) {
      const plan = planJokeBossMove(mob, ctx.heroPos, ctx.nextJokeMoveIndex(), ctx.worldTier);
      mob.specialCooldown = ctx.worldTier === 'heroic' ? 3.2 : ctx.worldTier === 'adventurer' ? 3.8 : 4.4;
      cozyAudio.playTeapotWhistle();
      ctx.spawnFloatingText(mob.x, mob.y - 132, plan.quip, '#ffe484', true);
      if (plan.kind === 'tea_ring') {
        ctx.pushShockwaves({
          mobId: mob.id,
          x: plan.center.x,
          y: plan.center.y,
          delaySec: plan.windupSec,
          radius: plan.startRadius,
          speed: plan.expandSpeed,
          damage: plan.damage,
          label: plan.label,
          spent: false,
        });
        ctx.spawnRing(plan.center.x, plan.center.y, 110, 0xf7d26b, 0.45);
      } else if (plan.kind === 'biscuit_rain') {
        for (const spot of plan.spots) {
          ctx.spawnBossTelegraph({
            mob,
            x: spot.x,
            y: spot.y,
            radius: spot.radius,
            duration: spot.landsAtSec,
            damage: plan.damage,
            label: plan.label,
            color: 0xe6b566,
          });
        }
      } else {
        ctx.spawnBossTelegraph({
          mob,
          x: plan.center.x,
          y: plan.center.y,
          radius: plan.radius,
          duration: plan.windupSec,
          damage: plan.damage,
          label: plan.label,
          color: 0xd96b4e,
        });
      }
    }
    return;
  }

  if (mob.kind === 'marching_teapot' || mob.kind === 'turnip_knight' || mob.kind === 'bouncing_cheese') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 280) {
      const tmpl = JOKE_FOE_TEMPLATES[mob.kind as JokeMobKind];
      mob.specialCooldown = tmpl.specialCooldown;
      if (mob.kind === 'marching_teapot') cozyAudio.playTeapotWhistle();
      ctx.spawnBossTelegraph({
        mob,
        x: ctx.heroPos.x,
        y: ctx.heroPos.y,
        radius: tmpl.telegraphRadius,
        duration: tmpl.telegraphWindupSec,
        damage: Math.round(tmpl.telegraphDamage * tierCfg.dmgMult),
        label: tmpl.name,
        color: mob.kind === 'bouncing_cheese' ? 0xf5cc58 : mob.kind === 'turnip_knight' ? 0xb47bd9 : 0xf29f6d,
      });
    }
    return;
  }

  if (mob.kind === 'moss_golem') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 210) {
      mob.specialCooldown = 5.4;
      ctx.spawnBossTelegraph({
        mob,
        x: mob.x,
        y: mob.y,
        radius: 108,
        duration: 1.35,
        damage: Math.round(getRegularMobHit(mob.level) * 1.35 * tierCfg.dmgMult),
        label: 'Moss Golem Quake',
        color: 0x6ef096,
      });
    }
    return;
  }

  if (mob.kind === 'amber_bog_toad') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 260) {
      mob.specialCooldown = 5.0;
      const sting = Math.round(getRegularMobHit(mob.level) * 0.65 * tierCfg.dmgMult);
      ctx.addBogPuddle(sting);
      cozyAudio.playSquelch(1.1);
    }
    return;
  }

  if (mob.kind === 'tide_clock_automaton') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 290) {
      mob.specialCooldown = 5.2;
      ctx.spawnBossTelegraph({
        mob,
        x: ctx.heroPos.x,
        y: ctx.heroPos.y,
        radius: 76,
        duration: 1.15,
        damage: Math.round(getRegularMobHit(mob.level) * 1.3 * tierCfg.dmgMult),
        label: 'Clockwork Brass Ram',
        color: 0xd9a84e,
      });
    }
    return;
  }

  if (ctx.stepExternalSpecials(mob, distToHero, dt)) {
    return;
  }

  if (mob.kind === 'grumble_bear') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < BEAR_RUSH.maxLength) ctx.startBearMove(mob);
    return;
  }

  if (chargeSpec) {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && ctx.heroInWild && distToHero < chargeSpec.range) {
      mob.specialCooldown = chargeSpec.cooldownSec;
      if (mob.kind === 'honey_badger') mob.chainedCharges = tierCfg.chargeChain - 1;
      if (mob.kind === 'elder_bramble_slime') mob.chainedCharges = getSlimePace(ctx.worldTier).bounces - 1;
      ctx.startCharge(mob, chargeSpec);
    }
    return;
  }

  if (mob.heroicAffix === 'ember_ringed') {
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < 260) {
      mob.specialCooldown = 5.8;
      ctx.spawnBossTelegraph({
        mob,
        x: ctx.heroPos.x,
        y: ctx.heroPos.y,
        radius: 70,
        duration: 1.25,
        damage: computeBossDamage(mob, 24, ctx.worldTier),
        label: 'Heroic Ember Ring',
        color: 0xff6b2b,
      });
    }
  }
}
