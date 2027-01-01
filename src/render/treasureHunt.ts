import { Container, Graphics } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import type { Rng } from '../sim/rng';
import { createRivals, DIG_RANGE, DIG_SEC, getTreasureSpot, RIVALS_CHANCE } from '../sim/treasure';
import type { ActId, ChestNode, HeroHudSnapshot, MobEntity, Vec2, WorldTier } from '../sim/types';

export interface TreasureHuntHost {
  hero: Vec2;
  rng: Rng;
  layer: Container;
  /** The act whose open country the hero is in, or null indoors. */
  getOutdoorAct: () => ActId | null;
  getMaps: () => Partial<Record<ActId, string>>;
  useMap: (act: ActId) => void;
  getScaling: () => { heroLevel: number; tier: WorldTier };
  openChest: (chest: ChestNode) => void;
  addMob: (mob: MobEntity) => void;
  dust: (x: number, y: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  banner: (title: string, subtitle: string, slam?: boolean) => void;
  status: (text: string) => void;
}

/** Follows a treasure map to its X and digs there. */
export class TreasureHunt {
  private mark: Container | null = null;
  private digging: { act: ActId; spot: Vec2 & { id: string }; age: number; nextPuff: number } | null = null;

  constructor(private readonly host: TreasureHuntHost) {}

  private getSpot() {
    const act = this.host.getOutdoorAct();
    const spot = act && getTreasureSpot(act, this.host.getMaps());
    return spot ? { act, spot } : null;
  }

  /** Call after the scene was rebuilt, and whenever a map was found or used. */
  redraw(): void {
    if (this.mark && !this.mark.destroyed) this.mark.destroy({ children: true });
    this.mark = null;
    const found = this.getSpot();
    if (!found) return;
    const g = new Graphics();
    g.ellipse(0, 0, 44, 25).fill({ color: 0x3a2817, alpha: 0.55 });
    for (const [x0, y0, x1, y1] of [[-22, -12, 22, 12], [22, -12, -22, 12]]) {
      g.moveTo(x0, y0).lineTo(x1, y1).stroke({ color: 0x26170e, width: 13, cap: 'round' });
      g.moveTo(x0, y0).lineTo(x1, y1).stroke({ color: 0xe0503c, width: 8, cap: 'round' });
    }
    this.mark = new Container();
    this.mark.position.set(found.spot.x, found.spot.y);
    this.mark.addChild(g);
    this.host.layer.addChild(this.mark);
  }

  enterArea(): void {
    this.digging = null;
    this.mark = null;
    this.redraw();
  }

  getBlips(): Array<Vec2 & { kind: 'treasure' }> {
    const found = this.getSpot();
    return found ? [{ x: found.spot.x, y: found.spot.y, kind: 'treasure' }] : [];
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    const found = this.getSpot();
    if (!found || this.digging || Math.hypot(this.host.hero.x - found.spot.x, this.host.hero.y - found.spot.y) > DIG_RANGE) return null;
    return { keyLabel: 'E', title: 'X marks the spot', subtitle: 'Start digging', kind: 'dig' };
  }

  dig(): void {
    const found = this.getSpot();
    if (!found || this.digging) return;
    this.digging = { act: found.act, spot: found.spot, age: 0, nextPuff: 0 };
    this.host.status('⛏️ Digging… stay close.');
  }

  step(dt: number): void {
    const dig = this.digging;
    if (!dig) return;
    const { host } = this;
    if (Math.hypot(host.hero.x - dig.spot.x, host.hero.y - dig.spot.y) > DIG_RANGE + 50) {
      this.digging = null;
      host.status('⛏️ You walked off. The X is still there.');
      return;
    }
    dig.age += dt;
    if (dig.age >= dig.nextPuff) {
      dig.nextPuff = dig.age + 0.2;
      for (let i = 0; i < 3; i++) host.dust(dig.spot.x + (host.rng() - 0.5) * 60, dig.spot.y + (host.rng() - 0.5) * 24);
      cozyAudio.playDig();
    }
    if (dig.age < DIG_SEC) return;
    this.digging = null;
    host.useMap(dig.act);
    this.redraw();
    host.openChest({ id: `treasure-${dig.spot.id}`, x: dig.spot.x, y: dig.spot.y, opened: false, respawnTimer: 0, kind: 'treasure' });
    if (host.rng() < RIVALS_CHANCE) {
      const { heroLevel, tier } = host.getScaling();
      for (const foe of createRivals(dig.act, dig.spot, heroLevel, tier)) host.addMob(foe);
      host.banner('You were followed!', 'Somebody else had the same map');
      cozyAudio.playTelegraphWarn();
    } else {
      host.banner('Buried treasure!', 'The map was right after all');
    }
  }
}
