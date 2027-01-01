import { Graphics } from 'pixi.js';
import { EPIC_LOOKS } from '../data/epicLooks';
import type { ChasePassiveId, ClassId, EquipmentMap, GearSlot } from '../sim/types';

const INK = 0x22150e;
type Spot = readonly [x: number, y: number];

/** Where things sit, in pixels from the hero's feet. */
const BODY: Record<ClassId, { head: Spot; ears: readonly [Spot, Spot]; shoulders: readonly [Spot, Spot] }> = {
  hearth_warden: { head: [-3, -76], ears: [[-19, -92], [9, -95]], shoulders: [[-23, -56], [18, -56]] },
  ember_pyromancer: { head: [-1, -58], ears: [[-15, -71], [13, -71]], shoulders: [[-19, -41], [18, -41]] },
  ironbark_knight: { head: [-1, -66], ears: [[-15, -80], [14, -80]], shoulders: [[-22, -44], [20, -44]] },
};

export type Worn = Partial<Record<GearSlot, ChasePassiveId>>;

export function getWornLooks(equipped: EquipmentMap): Worn {
  const worn: Worn = {};
  for (const item of Object.values(equipped)) {
    if (item?.rarity === 'epic' && item.passiveId && EPIC_LOOKS[item.passiveId]?.slot === item.slot) worn[item.slot] = item.passiveId;
  }
  return worn;
}

/** Draws what the worn epics add to the hero. The rig puts the layers where they belong. */
export class EpicLooks {
  readonly behind = new Graphics();
  readonly shoulders = new Graphics();
  readonly front = new Graphics();
  /** Lives in the weapon's own container, so it turns with every swing. */
  readonly weapon = new Graphics();
  worn: Worn = {};

  /** Color for the swing, if the weapon has one. */
  get trail(): number | undefined {
    return this.worn.weapon && EPIC_LOOKS[this.worn.weapon].color;
  }

  private isClear = false;

  /** `along` is the way the weapon points from the hand, `reach` its length in pixels. */
  draw(time: number, classId: ClassId, along: number, reach: number): void {
    const { worn } = this;
    const isPlain = Object.values(worn).every((id) => !id);
    if (isPlain && this.isClear) return;
    this.isClear = isPlain;
    for (const g of [this.behind, this.shoulders, this.front, this.weapon]) g.clear();
    const body = BODY[classId];
    if (worn.weapon) this.drawWeapon(worn.weapon, time, along, reach);
    if (worn.helm === 'grumble_crush') this.drawEars(body.ears);
    if (worn.helm === 'clockwork_overdrive') this.drawGear(body.head, time);
    if (worn.chest) this.drawShoulders(worn.chest, body.shoulders);
    if (worn.trinket) this.drawTrinket(worn.trinket, time);
  }

  private drawWeapon(id: ChasePassiveId, time: number, along: number, reach: number): void {
    const { color, accent } = EPIC_LOOKS[id];
    const g = this.weapon;
    const at = (far: number, side = 0): Spot => [Math.cos(along) * far - Math.sin(along) * side, Math.sin(along) * far + Math.cos(along) * side];
    const pulse = 0.85 + Math.sin(time * 4) * 0.15;
    for (const [width, alpha] of [[26, 0.12], [17, 0.2], [10, 0.3]]) {
      g.moveTo(...at(reach * 0.25)).lineTo(...at(reach)).stroke({ color, width: width * pulse, alpha, cap: 'round' });
    }
    for (let i = 0; i < 4; i++) {
      const t = (time * 0.7 + i / 4) % 1;
      const [x, y] = at(reach * (0.35 + 0.2 * i), Math.sin(i * 2.4) * 6);
      if (id === 'venom_fang') g.ellipse(x, y + t * 24, 1.9, 3).fill({ color: i % 2 ? accent : color, alpha: 1 - t });
      else if (id === 'lantern_siphon') g.circle(x + Math.sin(time * 3 + i) * 3, y - t * 22, 2.4 * (1 - t) + 0.6).fill({ color: accent, alpha: 1 - t });
    }
    if (id === 'chimebell_echo' || id === 'bellkeeper_toll') {
      const [x, y] = at(reach * 0.92);
      for (const shift of [0, 0.5]) {
        const t = (time * 0.6 + shift) % 1;
        g.circle(x, y, 5 + t * 18).stroke({ color: accent, width: 2 * (1 - t) + 0.4, alpha: (1 - t) * 0.75 });
      }
    }
  }

  private drawEars(ears: readonly [Spot, Spot]): void {
    const { color, accent } = EPIC_LOOKS.grumble_crush;
    for (const [x, y] of ears) {
      this.behind.circle(x, y, 9.5).fill({ color }).stroke({ color: INK, width: 2 });
      this.behind.circle(x, y - 1, 4.8).fill({ color: accent });
    }
  }

  private drawGear([x, y]: Spot, time: number): void {
    const { color, accent } = EPIC_LOOKS.clockwork_overdrive;
    const teeth: number[] = [];
    const n = 12;
    for (let i = 0; i < n * 4; i++) {
      const a = time * 0.7 + (i / (n * 4)) * Math.PI * 2;
      const r = i % 4 < 2 ? 33 : 27;
      teeth.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    this.behind.poly(teeth).fill({ color }).stroke({ color: INK, width: 2, join: 'round' });
    this.behind.circle(x, y, 22).stroke({ color: accent, width: 2, alpha: 0.9 });
  }

  private drawShoulders(id: ChasePassiveId, shoulders: readonly [Spot, Spot]): void {
    const { color, accent } = EPIC_LOOKS[id];
    const g = this.shoulders;
    for (const [i, [x, y]] of shoulders.entries()) {
      // Drawn once for the right shoulder, and mirrored for the left
      g.resetTransform().rotateTransform(0.38).scaleTransform(i === 0 ? -0.78 : 0.78, 0.78).translateTransform(x, y);
      if (id === 'boarhide_ward') {
        const fur: number[] = [];
        for (let k = 0; k <= 12; k++) {
          const a = Math.PI + (k / 12) * Math.PI;
          const r = k % 2 ? 14 : 9.5;
          fur.push(Math.cos(a) * r, 3 + Math.sin(a) * r * 0.85);
        }
        g.poly([...fur, 8, 7, -8, 7]).fill({ color }).stroke({ color: INK, width: 2, join: 'round' });
        g.moveTo(5, 4).quadraticCurveTo(15, 3, 14, -8).quadraticCurveTo(9, -1, 3, 0).closePath().fill({ color: accent }).stroke({ color: INK, width: 1.6, join: 'round' });
      } else if (id === 'sunken_ward') {
        g.roundRect(-11, -8, 22, 15, 5).fill({ color }).stroke({ color: INK, width: 2 });
        g.moveTo(-11, -3).quadraticCurveTo(-6, -13, 0, -9).quadraticCurveTo(6, -14, 11, -3).quadraticCurveTo(4, -5, 1, -1).quadraticCurveTo(-4, -5, -11, -3).fill({ color: accent }).stroke({ color: INK, width: 1.5, join: 'round' });
      } else {
        // Overlapping plates, like a crab's tail
        for (const k of [2, 1, 0]) g.moveTo(-9 + k * 7, 7 - k).quadraticCurveTo(-8 + k * 7, -11, 3 + k * 7, -7).quadraticCurveTo(7 + k * 6, 0, 3 + k * 6, 8).closePath().fill({ color }).stroke({ color: INK, width: 1.9, join: 'round' });
        g.poly([-4, -2, 0, -5, 3, -1, 0, 4]).fill({ color: accent }).stroke({ color: INK, width: 1.2 });
      }
    }
    g.resetTransform();
  }

  private drawTrinket(id: ChasePassiveId, time: number): void {
    const { color, accent } = EPIC_LOOKS[id];
    if (id === 'bramble_echo' || id === 'tideglass_haste') {
      const n = id === 'bramble_echo' ? 9 : 6;
      for (let i = 0; i < n; i++) {
        const a = time * (id === 'bramble_echo' ? 0.9 : 1.7) + (i / n) * Math.PI * 2;
        const x = Math.cos(a) * 42;
        const y = -30 + Math.sin(a) * 13 + Math.sin(time * 2 + i) * 2;
        // The far half of the circle goes behind the hero
        const g = Math.sin(a) < 0 ? this.behind : this.front;
        if (id === 'tideglass_haste') {
          g.moveTo(x, y - 6).quadraticCurveTo(x + 5, y + 1, x, y + 4).quadraticCurveTo(x - 5, y + 1, x, y - 6).fill({ color }).stroke({ color: INK, width: 1.3 });
          g.circle(x - 1, y, 1.1).fill({ color: accent });
        } else if (i % 3 === 0) {
          for (let k = 0; k < 5; k++) g.circle(x + Math.cos(k * 1.257) * 3, y + Math.sin(k * 1.257) * 3, 2.3).fill({ color: accent });
          g.circle(x, y, 1.8).fill({ color: 0xffe08a });
        } else {
          g.ellipse(x, y, 5.5, 2.9).fill({ color }).stroke({ color: INK, width: 1.3 });
        }
      }
      return;
    }
    const g = this.front;
    const x = -40;
    const y = -72 + Math.sin(time * 1.8) * 4;
    if (id === 'rattle_shockwave') {
      const shake = time % 2.6 < 0.5 ? Math.sin(time * 60) * 2 : 0;
      for (const [i, r] of [7.5, 6.3, 5, 3.6].entries()) g.ellipse(x + shake * (i + 1) * 0.4, y + 10 - i * 6.5, r, 4.3).fill({ color: i % 2 ? accent : color }).stroke({ color: INK, width: 1.7 });
    } else if (id === 'eclipse_decoy') {
      for (let i = 0; i < 8; i++) {
        const a = time * 0.5 + (i * Math.PI) / 4;
        g.moveTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11).lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16);
      }
      g.stroke({ color: accent, width: 2, alpha: 0.9, cap: 'round' });
      g.circle(x, y, 11).fill({ color: accent });
      g.circle(x + 1.5, y - 1, 9).fill({ color });
    } else {
      g.circle(x, y, 19).fill({ color, alpha: 0.18 });
      g.roundRect(x - 7, y - 9, 14, 18, 4).fill({ color }).stroke({ color: INK, width: 1.8 });
      g.poly([x - 4, y + 5, x - 4, y - 5, x + 4, y - 5]).fill({ color: accent, alpha: 0.9 });
      g.moveTo(x - 4, y - 10).quadraticCurveTo(x, y - 17, x + 4, y - 10).stroke({ color: INK, width: 1.8 });
    }
  }
}
