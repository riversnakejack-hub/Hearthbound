import { Graphics, type Container } from 'pixi.js';
import { HINT_MAP, type HintId } from '../data/hints';
import { getHintSeconds, markHintSeen, pickHint, type DueHint, type HintSpot } from '../sim/hints';
import type { HintState, Vec2 } from '../sim/types';

export interface HintRuntimeHost {
  hero: Vec2;
  layer: Container;
  getState: () => HintState;
  setState: (next: HintState) => void;
  getSpots: () => HintSpot[];
  getMoments: () => Set<HintId>;
  /** Foes are after the hero. */
  isInFight: () => boolean;
  sound: () => void;
}

const LOOK_EVERY_SEC = 0.25;
/** Time to breathe between two hints. */
const GAP_SEC = 3.5;
const URGENT_GAP_SEC = 0.4;

/** Shows each first-time hint once, with an arrow over whatever it is about. */
export class HintRuntime {
  private current: (DueHint & { age: number }) | null = null;
  private lookIn = 1.5;
  private quietSec = 0;
  private clock = 0;
  private arrow: Graphics | null = null;

  constructor(private readonly host: HintRuntimeHost) {}

  getHint(): { id: HintId; icon: string; title: string; text: string } | null {
    if (!this.current) return null;
    const { icon, title, text } = HINT_MAP[this.current.id];
    return { id: this.current.id, icon, title, text };
  }

  dismiss(): void {
    this.current = null;
    this.quietSec = GAP_SEC;
    this.dropArrow();
  }

  /** The scene was rebuilt, arrow and all, so a hint about a place no longer points anywhere. */
  enterArea(): void {
    this.arrow = null;
    if (this.current?.at) this.current = null;
    this.lookIn = 1.5;
  }

  private dropArrow(): void {
    if (this.arrow && !this.arrow.destroyed) this.arrow.destroy();
    this.arrow = null;
  }

  step(dt: number): void {
    const { host } = this;
    this.clock += dt;
    this.quietSec += -dt;
    this.lookIn -= dt;
    const state = host.getState();
    if (!state.on) {
      if (this.current) this.dismiss();
      return;
    }
    if (this.current) {
      this.current.age += dt;
      const { at, age, id } = this.current;
      const walkedOff = at && age > 2 && Math.hypot(at.x - host.hero.x, at.y - host.hero.y) > (HINT_MAP[id].range ?? 0) * 1.9;
      if (age > getHintSeconds(id) || walkedOff) this.dismiss();
      else this.drawArrow();
    }
    if (this.lookIn > 0) return;
    this.lookIn = LOOK_EVERY_SEC;
    const due = pickHint(state, host.hero, host.getSpots(), host.getMoments(), host.isInFight());
    if (!due) return;
    const urgent = HINT_MAP[due.id].urgent === true;
    const busy = this.current && !(urgent && !HINT_MAP[this.current.id].urgent);
    if (busy || this.quietSec > (urgent ? GAP_SEC - URGENT_GAP_SEC : 0)) return;
    this.dropArrow();
    this.current = { ...due, age: 0 };
    host.setState(markHintSeen(state, due.id));
    host.sound();
  }

  private drawArrow(): void {
    const at = this.current?.at;
    if (!at) return;
    if (!this.arrow) {
      this.arrow = new Graphics();
      this.arrow.poly([-13, -20, 13, -20, 13, -6, 24, -6, 0, 20, -24, -6, -13, -6]).fill({ color: 0xffd76a }).stroke({ color: 0x26170e, width: 3.5, join: 'round' });
      this.host.layer.addChild(this.arrow);
    }
    this.arrow.position.set(at.x, at.y - 118 + Math.sin(this.clock * 5) * 9);
  }
}
