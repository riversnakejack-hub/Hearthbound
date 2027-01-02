import type { Graphics } from 'pixi.js';
import { getReefTakenMult, isAct3Boss, isAct3Piece } from '../sim/act3Moves';
import type { MobCharge, MobEntity, MobKind } from '../sim/types';
import { type Act3BossFight, type Act3FightsHost, FightKit } from './act3FightKit';
import { BarnacleKingFight } from './barnacleKingFight';
import { ClackclawFight } from './clackclawFight';
import { KrakenFight } from './krakenFight';
import { WispFight } from './wispFight';

const WAKE_RANGE = 760;

/** Runs the four bosses of the Amber Tidecoast. Each has a module of its own. */
export class Act3Fights {
  private readonly kit: FightKit;
  private readonly king: BarnacleKingFight;
  private readonly fights: Partial<Record<MobKind, Act3BossFight>>;

  constructor(private readonly host: Act3FightsHost) {
    this.kit = new FightKit(host);
    this.king = new BarnacleKingFight(this.kit);
    this.fights = {
      captain_clackclaw: new ClackclawFight(this.kit),
      lighthouse_wisp: new WispFight(this.kit),
      tideglass_kraken: new KrakenFight(this.kit),
      old_barnacle_king: this.king,
    };
  }

  clear(): void {
    this.kit.clears += 1;
    for (const fight of Object.values(this.fights)) fight.clear();
  }

  removeFrom(mobId: string): void {
    const mob = this.host.getMobs().find((m) => m.id === mobId);
    if (mob) this.fights[mob.kind]?.stop();
  }

  /** One of these bosses is awake and free to act. True when it is ours to handle. */
  stepSpecial(mob: MobEntity, distToHero: number, dt: number): boolean {
    const fight = this.fights[mob.kind];
    if (!fight) return isAct3Piece(mob.kind);
    fight.shoot?.(mob, distToHero);
    mob.specialCooldown -= dt;
    if (mob.specialCooldown <= 0 && distToHero < WAKE_RANGE) fight.startMove(mob);
    return true;
  }

  /** Call for every finished charge. */
  onChargeDone(mob: MobEntity, charge: MobCharge): void {
    this.fights[mob.kind]?.onChargeDone?.(mob, charge.rush?.crashes === true);
  }

  /** Called after a hit that did not beat the boss. */
  onHit(mob: MobEntity): void {
    this.fights[mob.kind]?.onHit?.(mob);
  }

  onKingPhase(mob: MobEntity, phase: 2 | 3): void {
    this.king.onPhase(mob, phase);
  }

  onPieceBroken(piece: MobEntity): void {
    const boss = this.host.getMobs().find((m) => m.alive && isAct3Boss(m.kind));
    if (boss) this.fights[boss.kind]?.onPieceBroken?.(piece, boss);
  }

  /** Share of the hero's hit that gets through. */
  getTakenMult(mob: MobEntity): number {
    if (mob.kind !== 'old_barnacle_king') return 1;
    return getReefTakenMult(this.host.getMobs().filter((m) => m.kind === 'harbor_buoy' && m.alive).length);
  }

  /** Moves and draws everything in the air. Call once a frame, after the hazard layer is cleared. */
  step(dt: number, g: Graphics): void {
    const boss = this.host.getMobs().find((m) => m.alive && isAct3Boss(m.kind));
    if (boss) this.fights[boss.kind]?.step(boss, dt, g);
  }
}
