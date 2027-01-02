import { Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { blendHeroSpriteTint, DYE_MAP } from '../data/dyes';
import type { ClassId, DyeChannel, DyeId, SpellId } from '../sim/types';
import { EpicLooks, type Worn } from './epicLooks';

/** The hero in layers: whatever is held can move on its own. All layers of a class share one canvas. */
export interface HeroLayers {
  body: Texture | null;
  /** Held in front of the hero's facing: sword, hammer or staff. */
  weapon: Texture | null;
  shield?: Texture | null;
}

interface Hold {
  /** Canvas size of the drawing, and the hand that holds the weapon in it. */
  size: readonly [number, number];
  hand: readonly [number, number];
  /** Way the weapon points at rest, in radians. Right is 0, up is negative. */
  rest: number;
  behind: boolean;
  /** From the hand to the tip, in canvas pixels. */
  reach: number;
}

const HOLD: Record<ClassId, Hold> = {
  hearth_warden: { size: [214, 264], hand: [149, 176], rest: 0.72, behind: false, reach: 84 },
  ember_pyromancer: { size: [230, 265], hand: [174, 172], rest: -1.6, behind: true, reach: 128 },
  ironbark_knight: { size: [240, 265], hand: [189, 168], rest: -1.52, behind: true, reach: 126 },
};
const SHIELD_CENTER = [63, 178] as const;
export const HERO_SCALE = 0.42;
/** Sitting down: where the legs start, as a share of the drawing's height, and the boots that dangle instead. */
const SEAT: Record<ClassId, { cut: number; boots: number; half: number }> = {
  hearth_warden: { cut: 0.8, boots: 0x7a5233, half: 11 },
  ember_pyromancer: { cut: 0.86, boots: 0x5a3b28, half: 13 },
  ironbark_knight: { cut: 0.85, boots: 0xa9b8a8, half: 14 },
};
const FOOT = 0.92;

type Move = 'slash' | 'cleave' | 'bash' | 'whirl' | 'slam' | 'thrust' | 'point' | 'raise';
const MOVES: Partial<Record<SpellId, Move>> = {
  ember_strike: 'slash',
  hearthbolt: 'point',
  briar_nova: 'whirl',
  warmth_mend: 'raise',
  starlight_lance: 'thrust',
  cinder_dart: 'point',
  kindle_ring: 'point',
  soothe_flame: 'raise',
  phoenix_mortar: 'raise',
  oak_cleave: 'cleave',
  shield_bash: 'bash',
  thorn_whirlwind: 'whirl',
  hearth_rally: 'raise',
  bastion_slam: 'slam',
  astral_hearthstorm: 'raise',
  supernova_cataclysm: 'raise',
  worldtree_titan: 'raise',
};
const SECONDS: Record<Move, number> = { slash: 0.3, cleave: 0.36, bash: 0.3, whirl: 0.44, slam: 0.42, thrust: 0.32, point: 0.24, raise: 0.4 };
/** Turned from where the weapon rests. The hit counts right away, so a swing starts already drawn back. */
const ARCS: Partial<Record<Move, readonly [from: number, to: number]>> = { slash: [-2.5, 0.35], cleave: [-0.75, 2.05], slam: [-0.95, 2.45] };
const TRAIL: Partial<Record<Move, number>> = { slash: 0xff9b3d, cleave: 0xffc857, slam: 0xffe07a };
const WHIRL_TRAIL: Partial<Record<SpellId, number>> = { briar_nova: 0x6ee09a, thorn_whirlwind: 0x8be36a };

const easeOut = (t: number) => 1 - (1 - t) ** 3;
/** Up fast, down slowly, for anything that goes out and comes back. */
const outAndBack = (t: number) => (t < 0.3 ? easeOut(t / 0.3) : 1 - easeOut((t - 0.3) / 0.7));

export class HeroRig {
  readonly container = new Container();
  private readonly body = new Sprite();
  private readonly weapon = new Container();
  private readonly weaponSprite = new Sprite();
  private readonly shield = new Container();
  private readonly shieldSprite = new Sprite();
  private readonly trail = new Graphics();
  private readonly flare = new Graphics();
  private readonly looks = new EpicLooks();
  private readonly dangling = new Graphics();
  private readonly lap = new Graphics();
  private isSeated = false;
  private time = 0;
  private hold: Hold = HOLD.hearth_warden;
  private classId: ClassId = 'hearth_warden';
  private move: { kind: Move; spellId: SpellId; age: number; aim: number } | null = null;
  private bodyDyeTint = 0xffffff;
  private weaponDyeTint = 0xffffff;
  private overrideTint = 0xffffff;

  constructor(private readonly layers: Record<ClassId, HeroLayers>) {
    this.weapon.addChild(this.looks.weapon, this.weaponSprite);
    this.shield.addChild(this.shieldSprite);
    this.container.sortableChildren = true;
    this.trail.zIndex = 4;
    this.flare.zIndex = 5;
    this.body.zIndex = 1;
    this.shield.zIndex = 3;
    this.looks.behind.zIndex = -1;
    this.looks.shoulders.zIndex = 2.5;
    this.looks.front.zIndex = 6;
    this.dangling.zIndex = 2.2;
    this.container.addChild(this.lap, this.dangling, this.body, this.weapon, this.shield, this.trail, this.flare, this.looks.behind, this.looks.shoulders, this.looks.front);
  }

  /** From a spot in the drawing to a spot around the hero's feet. */
  private at([x, y]: readonly [number, number]): { x: number; y: number } {
    const [w, h] = this.hold.size;
    return { x: (x - w / 2) * HERO_SCALE, y: (y - h * FOOT) * HERO_SCALE };
  }

  setClass(classId: ClassId): void {
    this.classId = classId;
    this.hold = HOLD[classId];
    this.move = null;
    const { body, weapon, shield } = this.layers[classId];
    const place = (sprite: Sprite, tex: Texture | null | undefined, pivot: readonly [number, number], holder?: Container) => {
      sprite.visible = Boolean(tex);
      if (tex) sprite.texture = tex;
      sprite.scale.set(HERO_SCALE);
      const spot = this.at(pivot);
      if (holder) holder.position.set(spot.x, spot.y);
      const corner = this.at([0, 0]);
      sprite.position.set(corner.x - (holder ? spot.x : 0), corner.y - (holder ? spot.y : 0));
    };
    place(this.body, body, [0, 0]);
    place(this.weaponSprite, weapon, this.hold.hand, this.weapon);
    place(this.shieldSprite, shield, SHIELD_CENTER, this.shield);
    this.rest();
    if (this.isSeated) {
      // Every class has other legs to hide
      this.isSeated = false;
      this.setSeated(true);
    }
  }

  /** Seated, the hero rests on (0, 0) with both hands free. */
  setSeated(on: boolean): void {
    if (on === this.isSeated) return;
    this.isSeated = on;
    const { cut, boots, half } = SEAT[this.classId];
    const [w, h] = this.hold.size;
    const seatY = h * (cut - FOOT) * HERO_SCALE;
    this.lap.clear();
    this.dangling.clear();
    if (on) {
      // Rounded below, so the coat falls over the seat
      this.lap.roundRect((-w / 2) * HERO_SCALE, -h * HERO_SCALE, w * HERO_SCALE, h * HERO_SCALE + seatY, 14).fill(0xffffff);
      for (const x of [-half, half]) this.dangling.roundRect(x - 7, seatY - 5, 15, 17, 6).fill(boots).stroke({ color: 0x22150e, width: 2.4 });
    }
    this.body.mask = on ? this.lap : null;
    this.lap.visible = on;
    this.weapon.visible = !on;
    this.shield.visible = !on;
    this.container.y = on ? -seatY : 0;
  }

  setWorn(worn: Worn): void {
    this.looks.worn = worn;
  }

  setDyes(applied: Partial<Record<DyeChannel, DyeId>>): void {
    this.looks.dyes = applied;
    this.bodyDyeTint = applied.cloak && DYE_MAP[applied.cloak] ? blendHeroSpriteTint(DYE_MAP[applied.cloak].color, 0.45) : 0xffffff;
    this.weaponDyeTint = applied.weapon && DYE_MAP[applied.weapon] ? blendHeroSpriteTint(DYE_MAP[applied.weapon].color, 0.56) : 0xffffff;
    this.applyCurrentTints();
  }

  set tint(color: number) {
    this.overrideTint = color;
    this.applyCurrentTints();
  }

  private applyCurrentTints(): void {
    if (this.overrideTint !== 0xffffff) {
      this.body.tint = this.overrideTint;
      this.weaponSprite.tint = this.overrideTint;
      this.shieldSprite.tint = this.overrideTint;
      return;
    }
    this.body.tint = this.bodyDyeTint;
    this.weaponSprite.tint = this.weaponDyeTint;
    this.shieldSprite.tint = this.bodyDyeTint;
  }

  /** `aim` is the way to the target, already turned for the hero's facing: 0 is straight ahead. */
  play(spellId: SpellId, aim = 0): void {
    const kind = MOVES[spellId];
    if (!kind) return;
    this.rest();
    this.move = { kind, spellId, age: 0, aim: Math.max(-0.9, Math.min(0.9, aim)) };
  }

  private rest(): void {
    const hand = this.at(this.hold.hand);
    this.weapon.position.set(hand.x, hand.y);
    this.weapon.rotation = 0;
    this.weapon.scale.set(1);
    this.weapon.zIndex = this.hold.behind ? 0 : 2;
    const shield = this.at(SHIELD_CENTER);
    this.shield.position.set(shield.x, shield.y);
    this.shield.rotation = 0;
    this.shield.scale.set(1);
    this.body.rotation = 0;
    this.container.scale.x = 1;
    this.container.rotation = 0;
    this.trail.clear();
    this.flare.clear();
  }

  step(dt: number): void {
    this.time += dt;
    this.looks.draw(this.time, this.classId, this.hold.rest, this.hold.reach * HERO_SCALE);
    if (!this.move) return;
    this.move.age += dt;
    const t = this.move.age / SECONDS[this.move.kind];
    if (t >= 1) {
      this.move = null;
      this.rest();
      return;
    }
    this.trail.clear();
    this.flare.clear();
    const { kind, spellId, aim } = this.move;
    const hand = this.at(this.hold.hand);
    const out = outAndBack(t);
    const arc = ARCS[kind];
    if (arc) {
      const swing = easeOut(Math.min(1, t / 0.5));
      const back = Math.max(0, (t - 0.68) / 0.32);
      const turn = arc[0] + (arc[1] - arc[0]) * swing + aim * swing;
      this.weapon.zIndex = 3.5;
      this.weapon.rotation = turn * (1 - back * back * (3 - 2 * back));
      this.weapon.scale.set(1 + 0.22 * out);
      this.container.rotation = (kind === 'slam' ? 0.2 : 0.12) * out;
      this.drawArc(hand, this.hold.rest + arc[0], this.hold.rest + turn, this.looks.trail ?? TRAIL[kind] ?? 0xffffff, t);
      return;
    }
    if (kind === 'whirl') {
      // Seen from the side, a full turn is the hero getting narrow, showing the back, and coming round again
      this.container.scale.x = Math.cos(easeOut(t) * Math.PI * 4);
      this.weapon.zIndex = 3.5;
      this.weapon.rotation = (0.1 - this.hold.rest) * Math.min(1, (1 - t) * 4);
      const color = WHIRL_TRAIL[spellId] ?? 0xffffff;
      for (const [i, lift] of [-16, -34, -52].entries()) {
        const a = t * 15 + i * 2.1;
        this.trail.ellipse(0, lift, 46 + 26 * easeOut(t) + i * 5, 15 + i * 2).stroke({ color, width: 3.5 * (1 - t) + 0.5, alpha: (1 - t) * 0.5 });
        this.trail.moveTo(Math.cos(a) * 58, lift + Math.sin(a) * 17).lineTo(Math.cos(a + 0.5) * 66, lift + Math.sin(a + 0.5) * 19).stroke({ color: 0xffffff, width: 3, alpha: (1 - t) * 0.8, cap: 'round' });
      }
      return;
    }
    if (kind === 'bash') {
      const s = this.at(SHIELD_CENTER);
      this.shield.position.set(s.x + 64 * out * Math.cos(aim), s.y + 64 * out * Math.sin(aim) - 6 * out);
      this.shield.scale.set(1 + 0.25 * out);
      this.container.rotation = 0.14 * out;
      return;
    }
    if (kind === 'thrust') {
      this.weapon.zIndex = 3.5;
      this.weapon.rotation = (aim - this.hold.rest) * Math.min(1, out * 1.6);
      this.weapon.position.set(hand.x + 24 * out * Math.cos(aim), hand.y + 24 * out * Math.sin(aim));
      this.glow(hand.x + (24 + 40) * Math.cos(aim), hand.y + 64 * Math.sin(aim), 0x7ef5e3, out);
      return;
    }
    const isStaff = this.classId === 'ember_pyromancer';
    const spark = isStaff ? { x: hand.x, y: hand.y - 50 } : this.classId === 'hearth_warden' ? this.at([38, 42]) : this.at(SHIELD_CENTER);
    if (kind === 'point') {
      if (isStaff) {
        this.weapon.rotation = 0.5 * out;
        this.glow(hand.x + 24 * out, hand.y - 46, 0xffa13d, out);
      } else this.glow(spark.x, spark.y, 0xffc857, out);
      this.container.rotation = 0.09 * out;
      return;
    }
    // Raise: staff, shield or lantern goes up
    const lift = -16 * out;
    if (this.layers[this.classId].shield) this.shield.position.set(this.at(SHIELD_CENTER).x + 8 * out, this.at(SHIELD_CENTER).y + lift * 1.4);
    else if (isStaff) this.weapon.position.set(hand.x, hand.y + lift);
    else this.container.rotation = -0.05 * out;
    this.glow(spark.x, spark.y + lift, 0xffe08a, out);
  }

  private glow(x: number, y: number, color: number, strength: number): void {
    this.flare.circle(x, y, 20 * strength + 4).fill({ color, alpha: 0.3 * strength });
    this.flare.circle(x, y, 11 * strength + 3).fill({ color, alpha: 0.35 * strength });
    this.flare.circle(x, y, 4 * strength + 1).fill({ color: 0xfff6d8, alpha: 0.8 * strength });
  }

  /** A crescent that follows the tip: thick where the weapon is, thin where it came from. */
  private drawArc(hand: { x: number; y: number }, from: number, to: number, color: number, t: number): void {
    const reach = this.hold.reach * HERO_SCALE * 1.22 + 26;
    const steps = 14;
    const outer: number[] = [];
    const inner: number[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = from + ((to - from) * i) / steps;
      const depth = (i / steps) * 26;
      outer.push(hand.x + Math.cos(a) * reach, hand.y + Math.sin(a) * reach);
      inner.unshift(hand.x + Math.cos(a) * (reach - depth), hand.y + Math.sin(a) * (reach - depth));
    }
    const fade = t < 0.5 ? 1 : 1 - (t - 0.5) / 0.5;
    this.trail.poly([...outer, ...inner]).fill({ color, alpha: 0.55 * fade });
    this.trail.poly(outer, false).stroke({ color: 0xfff6d8, width: 2.5, alpha: 0.85 * fade, cap: 'round', join: 'round' });
  }
}
