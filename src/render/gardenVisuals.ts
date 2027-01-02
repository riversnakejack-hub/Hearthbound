import { Assets, Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import { ORDERS_BOARD_POS, SCARECROW_POS, SPRINKLER_POS } from '../data/garden';
import { GARDEN_PLOT_SPOTS, SEED_MAP } from '../data/housing';
import { countFillableOrders, formatGrowTime, hasTool, isWildSeed } from '../sim/garden';
import { getPlotProgress } from '../sim/housing';
import type { GardenPlotState, HousingState, SeedId, Vec2 } from '../sim/types';

const INK = 0x2a1a10;
/** The drawings stand on this line of their 200 by 200 sheet. */
const SHEET_FLOOR = 0.9;

const pictures = new Map<string, Promise<Texture | null>>();
/** Only fetched once something in the garden needs it. */
function loadPicture(name: string): Promise<Texture | null> {
  const wait = pictures.get(name) ?? Assets.load<Texture>({ src: `/assets/garden/${name}.svg`, data: { resolution: 2 } }).catch(() => null);
  pictures.set(name, wait);
  return wait;
}

/** Stands on its own feet, `size` pixels for the whole sheet. */
export function setPicture(sprite: Sprite, name: string, size: number): void {
  if (sprite.label === name) return;
  sprite.label = name;
  sprite.anchor.set(0.5, SHEET_FLOOR);
  void loadPicture(name).then((texture) => {
    if (!texture || sprite.destroyed || sprite.label !== name) return;
    sprite.texture = texture;
    sprite.setSize(size);
  });
}

const words = (text: string, y: number, fill = '#e6dac4'): Text => {
  const label = new Text({
    text,
    // The view at home is drawn bigger than life, so its words need the pixels for it
    resolution: 2,
    style: new TextStyle({ fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: 10.5, fontWeight: 'bold', fill, dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' } }),
  });
  label.anchor.set(0.5, 1);
  label.y = y;
  return label;
};

const PLANTS: readonly Vec2[] = [
  { x: -22, y: -10 },
  { x: 0, y: -10 },
  { x: 22, y: -10 },
  { x: -22, y: 12 },
  { x: 0, y: 12 },
  { x: 22, y: 12 },
];

/** Where the painted crops stand in their bed: fewer, and bigger. */
const PAINTED: readonly Vec2[] = [
  { x: -30, y: 8 },
  { x: 0, y: 22 },
  { x: 30, y: 8 },
];

interface BedVisual {
  crop: Graphics;
  sprites: Sprite[];
  big: Sprite;
  label: Text;
  sparkle: Graphics;
  bar: Graphics;
}

/** Beds, crops, the two helpers and the orders board. */
export class GardenVisuals {
  private readonly beds = new Map<number, BedVisual>();
  private readonly sprinkler = new Container();
  private readonly spray = new Graphics();
  private readonly scarecrow = new Container();
  private readonly boardLabel: Text;
  private time = 0;

  constructor(
    private readonly layer: Container,
    private readonly callbacks: { onClickGardenPlot: (plotIndex: number) => void; onOpenOrders: () => void },
  ) {
    for (const spot of GARDEN_PLOT_SPOTS) this.buildBed(spot);
    this.buildHelper(this.sprinkler, SPRINKLER_POS, 'sprinkler', 62);
    this.sprinkler.addChild(this.spray);
    this.buildHelper(this.scarecrow, SCARECROW_POS, 'scarecrow', 104);

    const board = new Container();
    board.position.copyFrom(ORDERS_BOARD_POS);
    board.zIndex = ORDERS_BOARD_POS.y;
    board.eventMode = 'static';
    board.cursor = 'pointer';
    board.on('pointerdown', (ev) => ev.button === 0 && callbacks.onOpenOrders());
    board.addChild(new Graphics().ellipse(0, 4, 58, 13).fill({ color: 0x0b0806, alpha: 0.34 }));
    const picture = board.addChild(new Sprite());
    setPicture(picture, 'orders_board', 150);
    this.boardLabel = board.addChild(words('📋 Orders [E]', -126, '#fff1d0'));
    this.boardLabel.style.fontSize = 12.5;
    layer.addChild(board);
  }

  private buildHelper(c: Container, at: Vec2, name: string, size: number): void {
    c.position.copyFrom(at);
    c.zIndex = at.y;
    c.eventMode = 'none';
    c.addChild(new Graphics().ellipse(0, 2, size * 0.24, size * 0.07).fill({ color: 0x0b0806, alpha: 0.34 }));
    setPicture(c.addChild(new Sprite()), name, size);
    this.layer.addChild(c);
  }

  private buildBed(spot: { index: number; x: number; y: number }): void {
    const c = new Container();
    c.position.copyFrom(spot);
    c.zIndex = spot.y;
    c.eventMode = 'static';
    c.cursor = 'pointer';
    c.on('pointerdown', (ev) => ev.button === 0 && this.callbacks.onClickGardenPlot(spot.index));
    const bed = new Graphics();
    bed.roundRect(-54, -36, 108, 72, 10).fill({ color: 0x5a3e28 }).stroke({ color: 0x8f6b47, width: 3 });
    bed.roundRect(-46, -28, 92, 56, 7).fill({ color: 0x3b2617 });
    for (let ry = -16; ry <= 16; ry += 16) bed.moveTo(-38, ry).lineTo(38, ry).stroke({ color: 0x2a1a0f, width: 2.2 });
    const crop = new Graphics();
    const sprites = PAINTED.map(({ x, y }) => {
      const s = new Sprite();
      s.position.set(x, y);
      return s;
    });
    const big = new Sprite();
    big.position.set(-80, 30);
    const sparkle = new Graphics();
    const bar = new Graphics();
    const label = words(`Bed ${spot.index + 1} · Empty`, -40);
    c.addChild(bed, crop, ...sprites, big, sparkle, bar, label);
    this.layer.addChild(c);
    this.beds.set(spot.index, { crop, sprites, big, label, sparkle, bar });
  }

  step(housing: HousingState, nowMs: number, dt: number): void {
    this.time += dt;
    this.sprinkler.visible = hasTool(housing, 'sprinkler');
    this.scarecrow.visible = hasTool(housing, 'scarecrow');
    if (this.scarecrow.visible) this.scarecrow.rotation = Math.sin(this.time * 1.1) * 0.03;
    this.spray.clear();
    if (this.sprinkler.visible) {
      for (let i = 0; i < 10; i++) {
        const t = (this.time * 0.9 + i / 10) % 1;
        const reach = (i % 2 ? 1 : -1) * (24 + (i % 5) * 7) * t;
        this.spray.circle(reach, -40 - Math.sin(t * Math.PI) * 18 + t * 34, 2).fill({ color: 0x9fe4ff, alpha: 0.8 * (1 - t) });
      }
    }
    const ready = countFillableOrders(housing);
    this.boardLabel.text = ready > 0 ? `📋 ${ready} order${ready === 1 ? '' : 's'} ready! [E]` : `📋 Orders (${housing.orders?.length ?? 0}) [E]`;
    this.boardLabel.style.fill = ready > 0 ? '#a8ffbc' : '#fff1d0';
    for (const plot of housing.plots) this.drawBed(plot, nowMs);
  }

  private drawBed(plot: GardenPlotState, nowMs: number): void {
    const vis = this.beds.get(plot.index);
    if (!vis) return;
    const { crop, sparkle, bar, label, sprites, big } = vis;
    crop.clear();
    sparkle.clear();
    bar.clear();
    label.visible = true;
    label.position.set(0, -40);
    for (const s of sprites) s.visible = false;
    big.visible = false;
    if (!plot.seedId) {
      label.text = `Bed ${plot.index + 1} · Empty [Click / E]`;
      label.style.fill = '#cbb996';
      return;
    }
    const seed = SEED_MAP[plot.seedId];
    const { progress, remainingSec, ready } = getPlotProgress(plot, nowMs);
    const sway = Math.sin(this.time * 3 + plot.index) * 2;
    const drops = plot.watered ? ' 💧' : '';
    label.style.fill = ready ? '#a8ffbc' : plot.giant ? '#ffd98a' : '#ffe299';
    const pulse = 0.5 + Math.sin(this.time * 5 + plot.index) * 0.4;

    // A giant is drawn once, across the gap between its two beds
    if (plot.giant) {
      // Its glow belongs to the bed underneath, and its name to the one on top
      const isUnder = plot.index % 2 === 0;
      if (isUnder) {
        label.visible = false;
        if (ready) sparkle.roundRect(-52, -34, 264, 68, 10).stroke({ color: 0xffe484, width: 2.5, alpha: pulse });
        return;
      }
      if (isWildSeed(plot.seedId)) this.paint([big], plot.seedId, progress, ready, 170, sway);
      else drawGiant(crop, seed, progress, sway);
      label.x = -80;
      label.y = isWildSeed(plot.seedId) ? -104 : -58;
      label.text = ready ? `✨ GIANT ${seed.cropName}! [E]` : `GIANT ${seed.icon} · ${formatGrowTime(remainingSec)}${drops}`;
      return;
    }

    if (isWildSeed(plot.seedId)) this.paint(sprites, plot.seedId, progress, ready, 72, sway);
    else for (const { x, y } of PLANTS) drawPlant(crop, x, y, seed, progress, ready, sway);
    if (ready) {
      sparkle.roundRect(-48, -30, 96, 60, 8).stroke({ color: 0xffe484, width: 2.5, alpha: pulse });
      label.text = `✨ ${seed.cropName} [E]`;
    } else {
      bar.roundRect(-40, 30, 80, 5, 2.5).fill({ color: 0x1b120b, alpha: 0.85 });
      bar.roundRect(-40, 30, Math.max(5, 80 * progress), 5, 2.5).fill({ color: 0x8df5a6 });
      label.text = `${seed.icon} ${seed.cropName} · ${formatGrowTime(remainingSec)}${drops}`;
    }
  }

  private paint(sprites: readonly Sprite[], id: SeedId, progress: number, ready: boolean, size: number, sway: number): void {
    const stage = ready ? 'ripe' : progress < 0.4 ? 'sprout' : 'half';
    for (const s of sprites) {
      s.visible = true;
      s.skew.x = sway * 0.012;
      setPicture(s, `${id}_${stage}`, size);
    }
  }
}

function drawPlant(g: Graphics, x: number, y: number, seed: { color: number; accent: number }, progress: number, ready: boolean, sway: number): void {
  if (ready) {
    g.circle(x, y - 2, 8.5).fill({ color: 0x3a9454 }).stroke({ color: INK, width: 1.3 });
    g.circle(x + sway * 0.5, y - 6, 5.2).fill({ color: seed.color }).stroke({ color: INK, width: 1.2 });
    g.circle(x + sway * 0.5 - 1, y - 7, 2.1).fill({ color: seed.accent });
  } else if (progress < 0.45) {
    const s = 0.55 + progress;
    g.ellipse(x - 3 * s, y - 3, 4 * s, 2.2 * s).fill({ color: 0x62d97c });
    g.ellipse(x + 3 * s, y - 3, 4 * s, 2.2 * s).fill({ color: 0x4db865 });
  } else {
    g.circle(x, y - 3, 4 + progress * 4).fill({ color: 0x3f9e59 }).stroke({ color: INK, width: 1.2 });
    g.circle(x + sway * 0.4, y - 6, 1 + progress * 3).fill({ color: seed.color });
  }
}

function drawGiant(g: Graphics, seed: { color: number; accent: number }, progress: number, sway: number): void {
  const s = 0.35 + Math.min(1, progress) * 0.65;
  const x = -80 + sway * 0.6;
  for (const [dx, dy] of [[-44, 10], [44, 10], [-24, 20], [24, 20]]) g.ellipse(-80 + dx * s, 8 + dy * s * 0.6, 26 * s, 12 * s).fill({ color: 0x3f9e59 }).stroke({ color: INK, width: 2 });
  g.ellipse(x, -10 * s, 46 * s, 38 * s).fill({ color: progress < 0.5 ? 0x6fbf6a : seed.color }).stroke({ color: INK, width: 3 });
  for (const dx of [-22, 0, 22]) g.ellipse(x + dx * s, -10 * s, 11 * s, 36 * s).stroke({ color: INK, width: 1.4, alpha: 0.35 });
  g.ellipse(x - 20 * s, -26 * s, 9 * s, 6 * s).fill({ color: seed.accent, alpha: 0.85 });
  g.moveTo(x, -46 * s).quadraticCurveTo(x + 4, -60 * s, x + 14 * s, -62 * s).stroke({ color: 0x2f7a45, width: 6 * s, cap: 'round' });
}
