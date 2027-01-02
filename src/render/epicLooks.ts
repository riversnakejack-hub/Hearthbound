import { Graphics } from 'pixi.js';
import { DYE_MAP } from '../data/dyes';
import { ALL_LOOKS } from '../data/epicLooks';
import type { ClassId, DyeChannel, DyeId, EquipmentMap, GearSlot, LookId } from '../sim/types';

const INK = 0x22150e;
type Spot = readonly [x: number, y: number];

/** Where things sit, in pixels from the hero's feet. */
const BODY: Record<
  ClassId,
  { head: Spot; crown: Spot; ears: readonly [Spot, Spot]; shoulders: readonly [Spot, Spot]; chest: Spot; cloakTopY: number }
> = {
  hearth_warden: {
    head: [-3, -76],
    crown: [-3, -95],
    ears: [[-19, -92], [9, -95]],
    shoulders: [[-23, -56], [18, -56]],
    chest: [-2, -45],
    cloakTopY: -62,
  },
  ember_pyromancer: {
    head: [-1, -58],
    crown: [-1, -76],
    ears: [[-15, -71], [13, -71]],
    shoulders: [[-19, -41], [18, -41]],
    chest: [-1, -33],
    cloakTopY: -48,
  },
  ironbark_knight: {
    head: [-1, -66],
    crown: [-1, -85],
    ears: [[-15, -80], [14, -80]],
    shoulders: [[-22, -44], [20, -44]],
    chest: [-1, -36],
    cloakTopY: -52,
  },
};

export type Worn = Partial<Record<GearSlot, LookId>>;

export function getWornLooks(equipped: EquipmentMap): Worn {
  const worn: Worn = {};
  for (const item of Object.values(equipped)) {
    if (item?.rarity === 'epic' && item.passiveId && ALL_LOOKS[item.passiveId]?.slot === item.slot) {
      worn[item.slot] = item.passiveId;
    }
  }
  return worn;
}

/** Draws what the worn epics & Wardrobe transmogs add to the hero. The rig puts the layers where they belong. */
export class EpicLooks {
  readonly behind = new Graphics();
  readonly shoulders = new Graphics();
  readonly front = new Graphics();
  /** Lives in the weapon's own container, so it turns with every swing. */
  readonly weapon = new Graphics();
  worn: Worn = {};
  dyes: Partial<Record<DyeChannel, DyeId>> = {};

  /** Color for the swing, if the weapon has one (recolored by weapon dye if set). */
  get trail(): number | undefined {
    const dyed = this.dyes.weapon && DYE_MAP[this.dyes.weapon]?.color;
    return dyed ?? (this.worn.weapon && ALL_LOOKS[this.worn.weapon]?.color);
  }

  private palette(channel: DyeChannel, look: { color: number; accent: number }): { color: number; accent: number } {
    const dyeId = this.dyes[channel];
    if (dyeId && DYE_MAP[dyeId]) return { color: DYE_MAP[dyeId].color, accent: DYE_MAP[dyeId].accent };
    return look;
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
    if (worn.helm) this.drawHelm(worn.helm, body, time);
    if (worn.chest) this.drawChest(worn.chest, body, time);
    if (worn.trinket) this.drawTrinket(worn.trinket, time);
  }

  private drawWeapon(id: LookId, time: number, along: number, reach: number): void {
    const look = ALL_LOOKS[id];
    if (!look) return;
    const { color, accent } = this.palette('weapon', look);
    const g = this.weapon;
    const at = (far: number, side = 0): Spot => [
      Math.cos(along) * far - Math.sin(along) * side,
      Math.sin(along) * far + Math.cos(along) * side,
    ];
    const pulse = 0.85 + Math.sin(time * 4) * 0.15;
    for (const [width, alpha] of [
      [26, 0.12],
      [17, 0.2],
      [10, 0.3],
    ]) {
      g.moveTo(...at(reach * 0.25))
        .lineTo(...at(reach))
        .stroke({ color, width: width * pulse, alpha, cap: 'round' });
    }

    if (id === 'tmog_solaris_blade') {
      const [tx, ty] = at(reach * 0.94);
      g.circle(tx, ty, 13 * pulse).fill({ color, alpha: 0.28 });
      for (let i = 0; i < 8; i++) {
        const a = time * 1.4 + (i * Math.PI) / 4;
        g.moveTo(tx + Math.cos(a) * 6, ty + Math.sin(a) * 6)
          .lineTo(tx + Math.cos(a) * 13, ty + Math.sin(a) * 13)
          .stroke({ color: accent, width: 2.2, cap: 'round' });
      }
      g.circle(tx, ty, 6.5).fill({ color: accent }).stroke({ color: INK, width: 1.6 });
      g.circle(tx, ty, 3).fill({ color: 0xffffff });
      return;
    }

    if (id === 'tmog_astral_edge') {
      const tip = at(reach * 1.05);
      const midL = at(reach * 0.65, -7);
      const midR = at(reach * 0.65, 7);
      const base = at(reach * 0.25);
      g.poly([...tip, ...midL, ...base, ...midR])
        .fill({ color, alpha: 0.45 })
        .stroke({ color: accent, width: 2, join: 'round' });
      for (let i = 0; i < 4; i++) {
        const t = (time * 0.9 + i / 4) % 1;
        const [sx, sy] = at(reach * (0.35 + 0.18 * i), Math.sin(time * 4 + i * 2) * 8);
        g.circle(sx, sy, 2.4 * (1 - t * 0.4)).fill({ color: i % 2 ? 0xffffff : accent, alpha: 0.95 - t * 0.5 });
      }
      return;
    }

    if (id === 'tmog_admiral_anchor') {
      const [tx, ty] = at(reach * 0.88);
      const [flukeL1, flukeL2] = at(reach * 0.72, -13);
      const [flukeR1, flukeR2] = at(reach * 0.72, 13);
      const [crossL1, crossL2] = at(reach * 0.55, -8);
      const [crossR1, crossR2] = at(reach * 0.55, 8);
      g.moveTo(crossL1, crossL2).lineTo(crossR1, crossR2).stroke({ color, width: 3.5, cap: 'round' });
      g.moveTo(flukeL1, flukeL2).quadraticCurveTo(tx, ty, flukeR1, flukeR2).stroke({ color, width: 4.2, cap: 'round' });
      g.circle(tx, ty, 5).fill({ color: accent }).stroke({ color: INK, width: 1.6 });
      return;
    }

    if (id === 'tmog_warden_oathblade') {
      const tip = at(reach * 1.06);
      const edgeL = at(reach * 0.58, -6.5);
      const edgeR = at(reach * 0.58, 6.5);
      const hilt = at(reach * 0.24);
      g.poly([...tip, ...edgeL, ...hilt, ...edgeR])
        .fill({ color, alpha: 0.42 })
        .stroke({ color: accent, width: 2.2, join: 'round' });
      for (let i = 0; i < 4; i++) {
        const a = time * 2.2 + (i * Math.PI) / 2;
        const [rx, ry] = at(reach * (0.42 + i * 0.16), Math.sin(a) * 9);
        g.circle(rx, ry, 2.5).fill({ color: i % 2 ? accent : 0xffffff, alpha: 0.92 });
      }
      return;
    }

    if (id === 'tmog_pyro_hearthstaff') {
      const [tx, ty] = at(reach * 0.95);
      g.circle(tx, ty, 12 * pulse).fill({ color, alpha: 0.34 });
      g.ellipse(tx, ty, 8.5, 6.5).fill({ color: 0xc9744a }).stroke({ color: INK, width: 1.8 });
      g.circle(tx, ty - 1, 4.2).fill({ color: accent });
      for (let i = 0; i < 3; i++) {
        const t = (time * 1.2 + i / 3) % 1;
        g.circle(tx + Math.sin(time * 5 + i * 2) * 5, ty - 5 - t * 18, 2.2 * (1 - t) + 0.8).fill({ color: accent, alpha: 1 - t });
      }
      return;
    }

    if (id === 'tmog_knight_worldhammer') {
      const [tx, ty] = at(reach * 0.9);
      const [l1, l2] = at(reach * 0.9, -12);
      const [r1, r2] = at(reach * 0.9, 12);
      g.moveTo(l1, l2).lineTo(r1, r2).stroke({ color, width: 9.5, cap: 'round' });
      g.moveTo(l1, l2).lineTo(r1, r2).stroke({ color: INK, width: 2.2, cap: 'round' });
      g.circle(tx, ty, 5.2 * pulse).fill({ color: accent }).stroke({ color: INK, width: 1.5 });
      for (const side of [-1, 1]) {
        const [lx, ly] = at(reach * 0.78, side * 12);
        g.ellipse(lx, ly, 5.5, 3).fill({ color: accent, alpha: 0.92 }).stroke({ color: INK, width: 1.2 });
      }
      return;
    }

    if (id === 'clackclaw_snare') {
      const tip = at(reach * 1.05);
      const pincerL = at(reach * 0.72, -10);
      const pincerR = at(reach * 0.72, 10);
      const base = at(reach * 0.35);
      g.poly([...tip, ...pincerL, ...base, ...pincerR])
        .fill({ color, alpha: 0.5 })
        .stroke({ color: accent, width: 2.2, join: 'round' });
      for (let i = 0; i < 3; i++) {
        const t = (time * 0.9 + i / 3) % 1;
        const [sx, sy] = at(reach * (0.45 + i * 0.2), Math.sin(time * 4 + i * 2) * 7);
        g.circle(sx, sy, 2.5 * (1 - t * 0.4)).fill({ color: accent, alpha: 1 - t * 0.6 });
      }
      return;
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

  private drawHelm(id: LookId, body: (typeof BODY)[ClassId], time: number): void {
    const look = ALL_LOOKS[id];
    if (!look) return;
    const { color, accent } = this.palette('helm', look);
    if (id === 'grumble_crush') {
      for (const [x, y] of body.ears) {
        this.behind.circle(x, y, 9.5).fill({ color }).stroke({ color: INK, width: 2 });
        this.behind.circle(x, y - 1, 4.8).fill({ color: accent });
      }
      return;
    }
    if (id === 'clockwork_overdrive') {
      const [x, y] = body.head;
      const teeth: number[] = [];
      const n = 12;
      for (let i = 0; i < n * 4; i++) {
        const a = time * 0.7 + (i / (n * 4)) * Math.PI * 2;
        const r = i % 4 < 2 ? 33 : 27;
        teeth.push(x + Math.cos(a) * r, y + Math.sin(a) * r);
      }
      this.behind.poly(teeth).fill({ color }).stroke({ color: INK, width: 2, join: 'round' });
      this.behind.circle(x, y, 22).stroke({ color: accent, width: 2, alpha: 0.9 });
      return;
    }
    const [cx, cy] = body.crown;
    if (id === 'tmog_hearth_crown') {
      const g = this.front;
      g.poly([cx - 16, cy + 5, cx - 18, cy - 8, cx - 8, cy - 1, cx, cy - 14, cx + 8, cy - 1, cx + 18, cy - 8, cx + 16, cy + 5])
        .fill({ color })
        .stroke({ color: INK, width: 2, join: 'round' });
      const bob = Math.sin(time * 5) * 2;
      g.circle(cx, cy - 18 + bob, 6.5).fill({ color: accent, alpha: 0.35 });
      g.poly([cx, cy - 24 + bob, cx - 4, cy - 16 + bob, cx, cy - 12 + bob, cx + 4, cy - 16 + bob])
        .fill({ color: 0xfff3ad })
        .stroke({ color: accent, width: 1.5 });
      return;
    }
    if (id === 'tmog_antler_greathelm') {
      const g = this.behind;
      for (const side of [-1, 1]) {
        const bx = cx + side * 12;
        const by = cy + 6;
        g.moveTo(bx, by)
          .quadraticCurveTo(bx + side * 14, by - 10, bx + side * 22, by - 24)
          .moveTo(bx + side * 12, by - 9)
          .lineTo(bx + side * 8, by - 22)
          .moveTo(bx + side * 17, by - 16)
          .lineTo(bx + side * 27, by - 18)
          .stroke({ color, width: 4.5, cap: 'round' });
        g.circle(bx + side * 22, by - 24, 3.2).fill({ color: accent });
      }
      return;
    }
    if (id === 'tmog_clockmaker_hat') {
      const g = this.front;
      g.ellipse(cx, cy + 4, 21, 5.5).fill({ color }).stroke({ color: INK, width: 2 });
      g.roundRect(cx - 13, cy - 20, 26, 24, 4).fill({ color }).stroke({ color: INK, width: 2 });
      g.rect(cx - 13, cy - 4, 26, 5).fill({ color: accent });
      // Brass goggles resting on the brim
      g.circle(cx - 5.5, cy - 2, 4.5).fill({ color: 0x7ef5e3 }).stroke({ color: accent, width: 2.2 });
      g.circle(cx + 5.5, cy - 2, 4.5).fill({ color: 0x7ef5e3 }).stroke({ color: accent, width: 2.2 });
      return;
    }
    if (id === 'tmog_choir_halo') {
      const hover = Math.sin(time * 2.8) * 2.5;
      this.behind
        .ellipse(cx, cy - 11 + hover, 22, 7.5)
        .stroke({ color: accent, width: 4, alpha: 0.92 })
        .stroke({ color, width: 2, alpha: 0.95 });
      for (let i = 0; i < 4; i++) {
        const a = time * 1.6 + (i * Math.PI) / 2;
        this.front
          .circle(cx + Math.cos(a) * 24, cy - 11 + hover + Math.sin(a) * 7, 2.2)
          .fill({ color: i % 2 ? accent : color, alpha: 0.9 });
      }
      return;
    }
    if (id === 'crumb_crown') {
      const g = this.front;
      g.roundRect(cx - 14, cy - 3, 28, 9, 3).fill({ color: accent }).stroke({ color: INK, width: 1.8 });
      g.circle(cx - 9, cy - 11, 8).fill({ color }).stroke({ color: INK, width: 1.8 });
      g.circle(cx + 9, cy - 11, 8).fill({ color }).stroke({ color: INK, width: 1.8 });
      g.circle(cx, cy - 16, 10).fill({ color }).stroke({ color: INK, width: 1.8 });
      return;
    }
    if (id === 'admiral_tricorne') {
      const g = this.front;
      g.poly([cx - 24, cy + 4, cx - 14, cy - 14, cx, cy - 8, cx + 14, cy - 14, cx + 24, cy + 4])
        .fill({ color })
        .stroke({ color: accent, width: 2.2, join: 'round' });
      g.moveTo(cx + 12, cy - 12).quadraticCurveTo(cx + 25, cy - 26, cx + 28, cy - 14).stroke({ color: 0xf7f2e6, width: 3.5, cap: 'round' });
      return;
    }
    if (id === 'tmog_soot_crown') {
      const g = this.front;
      g.poly([cx - 17, cy + 5, cx - 16, cy - 9, cx - 7, cy - 2, cx, cy - 13, cx + 7, cy - 2, cx + 16, cy - 9, cx + 17, cy + 5])
        .fill({ color })
        .stroke({ color: accent, width: 2.2, join: 'round' });
      g.circle(cx, cy - 13, 3.6 + Math.sin(time * 5) * 0.8).fill({ color: accent, alpha: 0.95 });
    }
    if (id === 'tmog_teacosy_crown') {
      const g = this.front;
      // Quilted puffy tea-cosy dome with scalloped gold brim & bobbing pom-pom
      g.ellipse(cx, cy - 6, 17, 13).fill({ color }).stroke({ color: INK, width: 2 });
      g.moveTo(cx - 7, cy - 17).lineTo(cx - 8, cy + 3).moveTo(cx + 7, cy - 17).lineTo(cx + 8, cy + 3).stroke({ color: accent, width: 1.5, alpha: 0.85 });
      g.roundRect(cx - 18, cy + 1, 36, 6, 3).fill({ color: accent }).stroke({ color: INK, width: 1.8 });
      const bob = Math.sin(time * 4.2) * 1.4;
      g.circle(cx, cy - 20 + bob, 4.8).fill({ color: accent }).stroke({ color: INK, width: 1.6 });
      // Tiny rising steam puffs
      const t = (time * 0.8) % 1;
      g.circle(cx + Math.sin(time * 3) * 4, cy - 25 - t * 14, 2.6 * (1 - t * 0.5)).fill({ color: 0xffffff, alpha: (1 - t) * 0.75 });
      return;
    }
    if (id === 'barnacle_king_crown') {
      const g = this.front;
      // Sea-carved coral-gold crown with a spinning miniature lighthouse beacon!
      g.poly([cx - 18, cy + 5, cx - 19, cy - 9, cx - 9, cy - 2, cx, cy - 15, cx + 9, cy - 2, cx + 19, cy - 9, cx + 18, cy + 5])
        .fill({ color })
        .stroke({ color: INK, width: 2, join: 'round' });
      const sweep = Math.sin(time * 3.5);
      g.poly([cx, cy - 15, cx + sweep * 26, cy - 24, cx + sweep * 26, cy - 8]).fill({ color: accent, alpha: 0.3 });
      g.circle(cx, cy - 15, 4.2).fill({ color: 0xffffff }).stroke({ color: accent, width: 1.8 });
    }
  }

  private drawChest(id: LookId, body: (typeof BODY)[ClassId], time: number): void {
    const look = ALL_LOOKS[id];
    if (!look) return;
    const { color, accent } = this.palette('cloak', look);
    const sway = Math.sin(time * 3.2) * 5;

    // Flowing Robes, Heavy Armor & Cloaks (back cape + ornate shoulders + chest emblem!)
    if (
      id === 'tmog_cinder_robes' ||
      id === 'tmog_bulwark_plate' ||
      id === 'tmog_starlight_cloak' ||
      id === 'tmog_midnight_mantle' ||
      id === 'tmog_boilerplate_mantle' ||
      id === 'lighthouse_prism'
    ) {
      const topY = body.cloakTopY;
      // Billowing cape/robe silhouette behind the hero
      this.behind
        .moveTo(-20, topY)
        .quadraticCurveTo(-30 + sway * 0.5, topY + 26, -28 + sway, -5)
        .quadraticCurveTo(sway * 0.6, 2, 26 + sway * 0.7, -5)
        .quadraticCurveTo(28 + sway * 0.3, topY + 24, 19, topY)
        .closePath()
        .fill({ color, alpha: 0.94 })
        .stroke({ color: INK, width: 2.2, join: 'round' });
      // Gold/teal hem trim along the bottom of the robe/cape
      this.behind
        .moveTo(-25 + sway * 0.9, -9)
        .quadraticCurveTo(sway * 0.5, -2, 23 + sway * 0.7, -9)
        .stroke({ color: accent, width: 3.2, cap: 'round' });

      if (id === 'tmog_starlight_cloak') {
        for (let s = 0; s < 5; s++) {
          const sx = -14 + s * 7 + sway * 0.4;
          const sy = topY + 18 + (s % 2) * 14;
          this.behind.circle(sx, sy, 1.8).fill({ color: accent, alpha: 0.75 + Math.sin(time * 4 + s) * 0.25 });
        }
      }

      // Layered ornate pauldrons / mantle collar
      const g = this.shoulders;
      for (const [i, [x, y]] of body.shoulders.entries()) {
        g.resetTransform().rotateTransform(0.32).scaleTransform(i === 0 ? -0.88 : 0.88, 0.88).translateTransform(x, y);
        if (id === 'tmog_bulwark_plate') {
          g.roundRect(-14, -10, 28, 17, 6).fill({ color }).stroke({ color: accent, width: 2.6 });
          g.poly([-12, -10, 0, -16, 12, -10]).fill({ color: accent }).stroke({ color: INK, width: 1.5 });
        } else if (id === 'tmog_cinder_robes') {
          g.poly([-13, 6, -15, -10, 0, -14, 13, -7, 11, 7]).fill({ color }).stroke({ color: accent, width: 2.2, join: 'round' });
          g.circle(0, -3, 3.2).fill({ color: 0xfff0a8 });
        } else {
          g.roundRect(-12, -7, 24, 14, 6).fill({ color }).stroke({ color: accent, width: 2 });
        }
      }
      g.resetTransform();

      // Front chest crest / clasp
      const [chX, chY] = body.chest;
      if (id === 'tmog_bulwark_plate') {
        this.front
          .poly([chX - 9, chY - 6, chX + 9, chY - 6, chX + 7, chY + 12, chX, chY + 17, chX - 7, chY + 12])
          .fill({ color })
          .stroke({ color: accent, width: 2.2 });
        this.front.circle(chX, chY + 3, 3.5).fill({ color: accent });
      } else {
        this.front.circle(chX, chY - 2, 4.5).fill({ color: accent }).stroke({ color: INK, width: 1.5 });
      }
      return;
    }

    // Classic Epic Pauldrons (Boarhide, Sunken Stoneguard, Dredge-King's Carapace)
    const g = this.shoulders;
    for (const [i, [x, y]] of body.shoulders.entries()) {
      g.resetTransform().rotateTransform(0.38).scaleTransform(i === 0 ? -0.78 : 0.78, 0.78).translateTransform(x, y);
      if (id === 'boarhide_ward') {
        const fur: number[] = [];
        for (let k = 0; k <= 12; k++) {
          const a = Math.PI + (k / 12) * Math.PI;
          const r = k % 2 ? 14 : 9.5;
          fur.push(Math.cos(a) * r, 3 + Math.sin(a) * r * 0.85);
        }
        g.poly([...fur, 8, 7, -8, 7]).fill({ color }).stroke({ color: INK, width: 2, join: 'round' });
        g.moveTo(5, 4)
          .quadraticCurveTo(15, 3, 14, -8)
          .quadraticCurveTo(9, -1, 3, 0)
          .closePath()
          .fill({ color: accent })
          .stroke({ color: INK, width: 1.6, join: 'round' });
      } else if (id === 'sunken_ward') {
        g.roundRect(-11, -8, 22, 15, 5).fill({ color }).stroke({ color: INK, width: 2 });
        g.moveTo(-11, -3)
          .quadraticCurveTo(-6, -13, 0, -9)
          .quadraticCurveTo(6, -14, 11, -3)
          .quadraticCurveTo(4, -5, 1, -1)
          .quadraticCurveTo(-4, -5, -11, -3)
          .fill({ color: accent })
          .stroke({ color: INK, width: 1.5, join: 'round' });
      } else {
        for (const k of [2, 1, 0]) {
          g.moveTo(-9 + k * 7, 7 - k)
            .quadraticCurveTo(-8 + k * 7, -11, 3 + k * 7, -7)
            .quadraticCurveTo(7 + k * 6, 0, 3 + k * 6, 8)
            .closePath()
            .fill({ color })
            .stroke({ color: INK, width: 1.9, join: 'round' });
        }
        g.poly([-4, -2, 0, -5, 3, -1, 0, 4]).fill({ color: accent }).stroke({ color: INK, width: 1.2 });
      }
    }
    g.resetTransform();
  }

  private drawTrinket(id: LookId, time: number): void {
    const look = ALL_LOOKS[id];
    if (!look) return;
    const { color, accent } = this.palette('helm', look);
    if (id === 'bramble_echo' || id === 'tideglass_haste' || id === 'tideglass_surge') {
      const n = id === 'bramble_echo' ? 9 : 6;
      for (let i = 0; i < n; i++) {
        const a = time * (id === 'bramble_echo' ? 0.9 : 1.7) + (i / n) * Math.PI * 2;
        const x = Math.cos(a) * 42;
        const y = -30 + Math.sin(a) * 13 + Math.sin(time * 2 + i) * 2;
        const g = Math.sin(a) < 0 ? this.behind : this.front;
        if (id === 'tideglass_haste' || id === 'tideglass_surge') {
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
      for (const [i, r] of [7.5, 6.3, 5, 3.6].entries()) {
        g.ellipse(x + shake * (i + 1) * 0.4, y + 10 - i * 6.5, r, 4.3).fill({ color: i % 2 ? accent : color }).stroke({ color: INK, width: 1.7 });
      }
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
