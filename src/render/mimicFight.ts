import { getRegularMobHit, WORLD_TIERS } from '../sim/difficulty';
import { getMimicPace, isCoinTurn, MIMIC_COINS, MIMIC_LEAP, planCoins } from '../sim/mimic';
import type { MobEntity, Vec2 } from '../sim/types';
import type { SouthFightsHost } from './southFights';

export interface MimicFightHost extends Pick<SouthFightsHost, 'hero' | 'getTier' | 'warnGround' | 'text' | 'dust'> {
  resolve: (to: Vec2, from: Vec2) => Vec2;
  sound: (name: 'snap' | 'coins' | 'tongue') => void;
}

/** The chest with teeth: two leaps, then a mouthful of loose change. */
export class MimicFight {
  private moves = new Map<string, number>();
  private leaping = new Set<string>();

  constructor(private readonly host: MimicFightHost) {}

  clear(): void {
    this.leaping.clear();
  }

  /** It is awake and chasing. True when it is ours to handle. */
  stepSpecial(mob: MobEntity, distToHero: number, dt: number): boolean {
    if (mob.kind !== 'chest_mimic') return false;
    mob.specialCooldown -= dt;
    if (mob.specialCooldown > 0 || distToHero > MIMIC_LEAP.range) return true;
    const { host } = this;
    const tier = host.getTier();
    const pace = getMimicPace(tier);
    const hit = getRegularMobHit(mob.level) * WORLD_TIERS[tier].dmgMult;
    const turn = this.moves.get(mob.id) ?? 0;
    this.moves.set(mob.id, turn + 1);
    mob.specialCooldown = pace.cooldownSec;
    mob.attackCooldown = Math.max(mob.attackCooldown, pace.warnSec + 0.4);
    const from = { x: mob.x, y: mob.y };

    if (isCoinTurn(turn)) {
      const coins = planCoins(mob, host.hero, tier);
      for (const c of coins) host.warnGround(mob, c, MIMIC_COINS.radius, c.landsAtSec, hit * MIMIC_COINS.hitMult, 'Loose Change', 0xffd24a);
      mob.charge = { from, to: from, elapsedSec: 0, windupSec: coins[coins.length - 1].landsAtSec, dashSec: 0.05 };
      host.text(mob.x, mob.y - 92, 'Ptooey!', '#ffe27a', true);
      host.sound('coins');
      return true;
    }
    const to = host.resolve({ x: host.hero.x, y: host.hero.y }, mob);
    host.warnGround(mob, to, MIMIC_LEAP.radius, pace.warnSec, hit * MIMIC_LEAP.hitMult, 'Chomp', 0xff7a5c);
    mob.charge = { from, to, elapsedSec: 0, windupSec: pace.warnSec - MIMIC_LEAP.dashSec, dashSec: MIMIC_LEAP.dashSec, leap: true };
    this.leaping.add(mob.id);
    return true;
  }

  onChargeDone(mob: MobEntity): void {
    if (!this.leaping.delete(mob.id)) return;
    mob.dazed = true;
    mob.staggerTimer = getMimicPace(this.host.getTier()).dazedSec;
    this.host.text(mob.x, mob.y - 92, '👅 Bit its tongue!', '#ffd75c', false);
    for (let i = 0; i < 4; i++) this.host.dust(mob.x + (i - 1.5) * 22, mob.y + 6);
    this.host.sound('tongue');
  }
}
