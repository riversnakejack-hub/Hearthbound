import {
  ANCHOR_SLAM,
  BRINE_PULSE,
  COAST_COOLDOWN_SEC,
  COAST_RANGE,
  getCoastPace,
  isCoastFoe,
  planDive,
  planPinch,
  planSaltBolts,
  SALT_BOLT,
  stopAtShore,
} from '../sim/coastFoes';
import { getRegularMobHit, WORLD_TIERS } from '../sim/difficulty';
import { PACK_TURN_SEC } from '../sim/southFoes';
import type { MobCharge, MobEntity, Vec2 } from '../sim/types';
import { getFoeHit } from '../sim/wilds';
import type { SouthFightsHost } from './southFights';

export interface CoastFightsHost extends Pick<SouthFightsHost, 'hero' | 'getTier' | 'getRoom' | 'warnGround' | 'text' | 'dust'> {
  /** Rushes end at the water. */
  isLand: (at: Vec2) => boolean;
  throwBolt: (mob: MobEntity, angle: number, speed: number, damage: number, lifeSec: number) => void;
  sound: (name: 'warn' | 'snap' | 'brine' | 'cry' | 'clang' | 'throw') => void;
}

/** Runs the fights of the Amber Tidecoast's five foes. Plain hits are handled where every other foe's are. */
export class CoastFights {
  private turnTimer = 0;

  constructor(private readonly host: CoastFightsHost) {}

  clear(): void {
    this.turnTimer = 0;
  }

  step(dt: number): void {
    this.turnTimer = Math.max(0, this.turnTimer - dt);
  }

  /** One big move at a time in a pack, so there is always somewhere to stand. */
  private takeTurn(): boolean {
    if (this.turnTimer > 0) return false;
    this.turnTimer = PACK_TURN_SEC[this.host.getTier()];
    return true;
  }

  private plantFeet(mob: MobEntity, sec: number): void {
    const here = { x: mob.x, y: mob.y };
    mob.charge = { from: here, to: here, elapsedSec: 0, windupSec: sec, dashSec: 0.05 };
  }

  /** One of these foes is awake and chasing. True when it is ours to handle. */
  stepSpecial(mob: MobEntity, distToHero: number, dt: number): boolean {
    if (!isCoastFoe(mob.kind)) return false;
    mob.specialCooldown -= dt;
    if (mob.specialCooldown > 0) return true;
    const { host } = this;
    const tier = host.getTier();
    const pace = getCoastPace(tier);
    const regular = getRegularMobHit(mob.level) * WORLD_TIERS[tier].dmgMult;

    if (mob.kind === 'coral_hermit_crab' && distToHero < COAST_RANGE.crab && this.takeTurn()) {
      mob.specialCooldown = COAST_COOLDOWN_SEC.crab;
      const { bounds, rocks } = host.getRoom();
      mob.charge = stopAtShore(planPinch(mob, host.hero, tier, rocks, bounds), host.isLand);
      host.sound('warn');
    } else if (mob.kind === 'saltglass_gull' && distToHero < COAST_RANGE.gull && this.takeTurn()) {
      mob.specialCooldown = COAST_COOLDOWN_SEC.gull;
      mob.charge = stopAtShore(planDive(mob, host.hero, tier, host.getRoom().bounds), host.isLand);
      host.sound('cry');
    } else if (mob.kind === 'tidepool_jelly' && distToHero < COAST_RANGE.jelly && this.takeTurn()) {
      mob.specialCooldown = COAST_COOLDOWN_SEC.jelly;
      host.warnGround(mob, mob, BRINE_PULSE.radius, pace.brineWarnSec, regular * BRINE_PULSE.hitMult, 'Brine Pulse', 0xffd166);
      this.plantFeet(mob, pace.brineWarnSec);
      host.sound('brine');
    } else if (mob.kind === 'kelp_automaton' && distToHero < COAST_RANGE.automaton && this.takeTurn()) {
      mob.specialCooldown = COAST_COOLDOWN_SEC.automaton;
      host.warnGround(mob, host.hero, ANCHOR_SLAM.radius, pace.anchorWarnSec, regular * ANCHOR_SLAM.hitMult, 'Anchor Ring', 0xd9a84e);
      this.plantFeet(mob, pace.anchorWarnSec);
      host.sound('warn');
    } else if (mob.kind === 'driftwood_shade' && distToHero < COAST_RANGE.shade) {
      mob.specialCooldown = COAST_COOLDOWN_SEC.shade;
      const damage = Math.round(getFoeHit(mob) * SALT_BOLT.hitMult * WORLD_TIERS[tier].dmgMult);
      for (const angle of planSaltBolts(mob, host.hero, tier)) host.throwBolt(mob, angle, pace.boltSpeed, damage, SALT_BOLT.lifeSec);
      host.sound('throw');
    }
    return true;
  }

  /** Call for every finished charge: this is when the foe is open. */
  onChargeDone(mob: MobEntity, charge: MobCharge): void {
    const { host } = this;
    const pace = getCoastPace(host.getTier());
    const open = (sec: number, text: string) => {
      mob.dazed = true;
      mob.staggerTimer = sec;
      host.text(mob.x, mob.y - 84, text, '#ffd75c');
    };
    if (mob.kind === 'coral_hermit_crab' && charge.rush) {
      host.sound('snap');
      for (let i = 0; i < 4; i++) host.dust(mob.x + (i - 1.5) * 14, mob.y + (i % 2) * 8);
      open(pace.openSec, '🦀 Claws wide open!');
    } else if (mob.kind === 'kelp_automaton' && !charge.rush) {
      host.sound('clang');
      open(pace.haulSec, '⚓ Hauling its anchor!');
    }
  }
}
