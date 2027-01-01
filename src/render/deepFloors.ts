import { Container, Graphics, Text, TextStyle } from 'pixi.js';
import { createPuzzle, getEchoFlash, getRiddleLines, pressPlate, type PuzzleState } from '../sim/puzzles';
import { createRng } from '../sim/rng';
import { findNextStep, getBlockers, hasClearLine, pushOutOfWalls, type DoorSpec, type WallRect } from '../sim/rooms';
import { getDeepEliteId, isSecondFloor, SECOND_FLOORS, type SecondFloorId, type SecondFloorSpec } from '../sim/secondFloors';
import type { MobEntity, Vec2, WorldTier } from '../sim/types';
import type { AreaRuntimeState } from './areaRuntime';

export interface DeepFloorsHost {
  hero: Vec2 & { hopTimer: number; screenShake: number };
  groundLayer: Container;
  entityLayer: Container;
  getArea: () => AreaRuntimeState;
  getTier: () => WorldTier;
  /** The current act's run seed: a puzzle stays the same until the next run. */
  getSeed: () => number;
  ring: (x: number, y: number, radius: number, color: number, sec: number) => void;
  text: (x: number, y: number, text: string, color: string, big: boolean) => void;
  dust: (x: number, y: number) => void;
  status: (text: string) => void;
  sound: (name: 'door' | 'key' | 'locked' | 'wrong' | 'solved' | number) => void;
  persist: () => void;
}

const INK = 0x17110d;
/** How far a wall stands up from the floor. */
const RISE = 40;
const TILE = 84;
const PLATE_REACH = 36;
const DOOR_REACH = 118;
/** A half-finished echo or an idle hero: show the order again after this long. */
const ECHO_PATIENCE_SEC = 5;

interface Look {
  top: number;
  topEdge: number;
  face: number;
}

const LOOKS: Record<SecondFloorId, Look> = {
  rootway_deep: { top: 0x3f5a48, topEdge: 0x5f8a68, face: 0x4b3a2b },
  engine_deeps: { top: 0x8a6a3c, topEdge: 0xc99a52, face: 0x54402c },
  sunken_stacks: { top: 0x4c3552, topEdge: 0x7d5c86, face: 0x35252f },
};

const BOOKS = [0xb5573f, 0x3f7f86, 0xd3a04a, 0x6a5aa8, 0x588a52, 0xa84f72];

const spread = (n: number) => Math.abs(Math.sin(n * 127.1) * 43758.5453) % 1;

const labelStyle = (size: number, fill = '#ffe9a8') =>
  new TextStyle({
    fontFamily: 'Georgia, serif',
    fontSize: size,
    fontWeight: 'bold',
    fill,
    align: 'center',
    lineHeight: size * 1.45,
    dropShadow: { alpha: 0.95, blur: 3, distance: 1, color: '#000' },
  });

/** Dressing for the front of a wall, drawn from its top left corner. */
function drawFace(g: Graphics, floor: SecondFloorId, w: number, seed: number): void {
  const top = -RISE;
  if (floor === 'sunken_stacks') {
    g.rect(0, top + RISE * 0.9, w, RISE * 0.1).fill({ color: 0x1d131a });
    for (let x = 4, i = 0; x < w - 8; i++) {
      const width = 6 + spread(seed + i) * 6;
      const height = RISE * (0.5 + spread(seed + i * 3) * 0.3);
      g.rect(x, top + RISE * 0.9 - height, Math.min(width, w - 4 - x), height).fill({ color: BOOKS[Math.floor(spread(seed + i * 7) * BOOKS.length)] }).stroke({ color: INK, width: 1.4 });
      x += width + (spread(seed + i * 11) > 0.85 ? 9 : 1);
    }
    return;
  }
  if (floor === 'engine_deeps') {
    g.rect(0, top + RISE * 0.62, w, 7).fill({ color: 0xa67a3e }).stroke({ color: INK, width: 1.6 });
    for (let x = 14; x < w - 6; x += 28) g.circle(x, top + 11, 3.4).fill({ color: 0xd9ab60 }).stroke({ color: INK, width: 1.4 });
    return;
  }
  for (let x = 6, i = 0; x < w - 4; i++) {
    const lean = (spread(seed + i) - 0.5) * 14;
    g.moveTo(x, top + 2).quadraticCurveTo(x + lean, top + RISE * 0.5, x + lean * 0.4, -1).stroke({ color: i % 2 ? 0x5f4a35 : 0x38291d, width: 5, cap: 'round' });
    x += 11 + spread(seed + i * 5) * 9;
  }
  if (spread(seed) > 0.55) g.circle(w * 0.5, top + RISE * 0.5, 4.5).fill({ color: 0x8ff7dc, alpha: 0.9 }).circle(w * 0.5, top + RISE * 0.5, 11).fill({ color: 0x6fe0c8, alpha: 0.18 });
}

/** One piece of wall, drawn so that whoever walks behind it is hidden by it. */
function createWallPiece(floor: SecondFloorId, r: WallRect, ends: { first: boolean; last: boolean; down: boolean }): Graphics {
  const look = LOOKS[floor];
  const g = new Graphics();
  g.position.set(r.x, r.y + r.h);
  g.zIndex = r.y + r.h;
  const seed = r.x * 0.37 + r.y * 0.91;
  g.rect(0, -r.h - RISE, r.w, r.h).fill({ color: look.top });
  if (ends.last || !ends.down) {
    g.rect(0, -RISE, r.w, RISE).fill({ color: look.face });
    drawFace(g, floor, r.w, seed);
    g.moveTo(0, 0).lineTo(r.w, 0).stroke({ color: INK, width: 3.5 });
    g.moveTo(0, -RISE).lineTo(r.w, -RISE).stroke({ color: look.topEdge, width: 3 });
  }
  for (let i = 0; i < 3; i++) {
    g.ellipse(8 + spread(seed + i) * (r.w - 16), -RISE - 6 - spread(seed + i * 9) * Math.max(1, r.h - 12), 7, 3).fill({ color: look.topEdge, alpha: 0.35 });
  }
  const line = { color: INK, width: 3.5 };
  if (ends.down) {
    const foot = ends.last ? 0 : -RISE;
    g.moveTo(0, -r.h - RISE).lineTo(0, foot).stroke(line);
    g.moveTo(r.w, -r.h - RISE).lineTo(r.w, foot).stroke(line);
    if (ends.first) g.moveTo(0, -r.h - RISE).lineTo(r.w, -r.h - RISE).stroke(line);
  } else {
    g.moveTo(0, -r.h - RISE).lineTo(r.w, -r.h - RISE).stroke(line);
    if (ends.first) g.moveTo(0, -r.h - RISE).lineTo(0, 0).stroke(line);
    if (ends.last) g.moveTo(r.w, -r.h - RISE).lineTo(r.w, 0).stroke(line);
  }
  return g;
}

function buildWalls(spec: SecondFloorSpec, layer: Container): void {
  for (const r of spec.rooms!.walls) {
    const down = r.h > r.w;
    const length = down ? r.h : r.w;
    const count = Math.max(1, Math.round(length / TILE));
    const size = length / count;
    for (let i = 0; i < count; i++) {
      const piece = down ? { x: r.x, y: r.y + i * size, w: r.w, h: size } : { x: r.x + i * size, y: r.y, w: size, h: r.h };
      layer.addChild(createWallPiece(spec.id, piece, { first: i === 0, last: i === count - 1, down }));
    }
  }
}

function drawKey(g: Graphics, scale = 1): void {
  g.circle(-8 * scale, 0, 7 * scale).stroke({ color: INK, width: 7 * scale });
  g.moveTo(-1 * scale, 0).lineTo(15 * scale, 0).stroke({ color: INK, width: 7 * scale, cap: 'round' });
  g.circle(-8 * scale, 0, 7 * scale).stroke({ color: 0xffd65c, width: 4 * scale });
  g.moveTo(-1 * scale, 0).lineTo(15 * scale, 0).stroke({ color: 0xffd65c, width: 4 * scale, cap: 'round' });
  for (const x of [9, 14]) g.moveTo(x * scale, 0).lineTo(x * scale, 7 * scale).stroke({ color: 0xffd65c, width: 3.5 * scale, cap: 'round' });
}

/** Things lying about, kept off the plates, doors and portals. */
function dressFloor(spec: SecondFloorSpec, layer: Container): void {
  const g = new Graphics();
  const busy: Vec2[] = [...spec.puzzle!.plates, spec.puzzle!.signAt, ...spec.portals, ...spec.rooms!.waypoints, ...spec.obstacles];
  const rng = createRng(spec.width + spec.height);
  const walls = [...spec.rooms!.walls, ...spec.rooms!.doors];
  for (let i = 0; i < 74; i++) {
    const at = { x: 130 + rng() * (spec.width - 260), y: 130 + rng() * (spec.height - 260) };
    const kept = pushOutOfWalls(at, 62, walls);
    if (kept.x !== at.x || kept.y !== at.y || busy.some((b) => Math.hypot(b.x - at.x, b.y - at.y) < 96)) continue;
    const s = 0.8 + rng() * 0.5;
    const pick = rng();
    if (spec.id === 'rootway_deep') {
      if (pick < 0.5) {
        for (const [dx, dy, r] of [[0, 0, 9], [13, 5, 6], [-11, 6, 5]]) {
          g.circle(at.x + dx * s, at.y + dy * s, r * 2.3 * s).fill({ color: 0x6fe0c8, alpha: 0.07 });
          g.ellipse(at.x + dx * s, at.y + dy * s, r * s, r * 0.72 * s).fill({ color: 0x3c8f88 }).stroke({ color: INK, width: 2 });
          g.circle(at.x + (dx - r * 0.25) * s, at.y + (dy - r * 0.2) * s, r * 0.24 * s).fill({ color: 0xc8fff0 });
        }
      } else {
        g.moveTo(at.x - 46 * s, at.y).bezierCurveTo(at.x - 18 * s, at.y - 24 * s, at.x + 12 * s, at.y + 22 * s, at.x + 48 * s, at.y - 6 * s).stroke({ color: INK, width: 11 * s, cap: 'round', alpha: 0.75 });
        g.moveTo(at.x - 46 * s, at.y).bezierCurveTo(at.x - 18 * s, at.y - 24 * s, at.x + 12 * s, at.y + 22 * s, at.x + 48 * s, at.y - 6 * s).stroke({ color: 0x4d3c2d, width: 6.5 * s, cap: 'round' });
      }
    } else if (spec.id === 'engine_deeps') {
      if (pick < 0.45) {
        const teeth = 9;
        for (let t = 0; t < teeth; t++) {
          const a = (t / teeth) * Math.PI * 2 + pick * 6;
          g.circle(at.x + Math.cos(a) * 21 * s, at.y + Math.sin(a) * 14 * s, 4.6 * s).fill({ color: 0x6b5233 }).stroke({ color: INK, width: 1.5 });
        }
        g.ellipse(at.x, at.y, 20 * s, 13.5 * s).fill({ color: 0x7c5f39 }).stroke({ color: INK, width: 2.5 });
        g.ellipse(at.x, at.y, 7 * s, 4.8 * s).fill({ color: 0x241c17 }).stroke({ color: INK, width: 2 });
      } else {
        g.roundRect(at.x - 40 * s, at.y - 24 * s, 80 * s, 48 * s, 5).fill({ color: 0x3a302a }).stroke({ color: 0x1a1411, width: 2.5 });
        for (let b = 1; b < 6; b++) g.moveTo(at.x - 40 * s + b * 13.3 * s, at.y - 18 * s).lineTo(at.x - 40 * s + b * 13.3 * s, at.y + 18 * s);
        g.stroke({ color: 0x15100d, width: 4 });
      }
    } else if (pick < 0.62) {
      for (let b = 0; b < 3; b++) {
        const x = at.x + (b - 1) * 21 * s;
        const y = at.y + (b % 2) * 11 * s;
        g.poly([x - 13 * s, y - 5 * s, x + 8 * s, y - 10 * s, x + 13 * s, y + 5 * s, x - 8 * s, y + 10 * s]).fill({ color: BOOKS[Math.floor(rng() * BOOKS.length)] }).stroke({ color: INK, width: 2, join: 'round' });
        g.moveTo(x - 8 * s, y + 12 * s).lineTo(x + 13 * s, y + 7 * s).stroke({ color: 0xf0e4c8, width: 2.5 });
      }
    } else {
      g.ellipse(at.x, at.y, 66 * s, 32 * s).fill({ color: 0x5c2f4e, alpha: 0.5 }).stroke({ color: 0xcaa05c, width: 3, alpha: 0.45 });
      g.ellipse(at.x, at.y, 46 * s, 21 * s).stroke({ color: 0xcaa05c, width: 1.8, alpha: 0.35 });
    }
  }
  layer.addChild(g);
}

interface DoorVisual {
  spec: DoorSpec;
  container: Container;
  opening: number;
}

function createDoor(floor: SecondFloorId, spec: DoorSpec): Container {
  const c = new Container();
  c.position.set(spec.x, spec.y + spec.h);
  c.zIndex = spec.y + spec.h;
  const g = new Graphics();
  const look = LOOKS[floor];
  const keyed = spec.lock === 'key';
  const wood = keyed ? 0x8a4f34 : 0x3d6a70;
  const glow = keyed ? 0xffc95c : 0x7ef5e3;
  g.rect(0, -spec.h - RISE, spec.w, spec.h).fill({ color: wood });
  g.rect(0, -RISE, spec.w, RISE).fill({ color: wood });
  g.rect(0, -RISE, spec.w, RISE).fill({ color: 0x000000, alpha: 0.28 });
  const down = spec.h > spec.w;
  const length = down ? spec.h : spec.w;
  for (let at = 20; at < length; at += 20) {
    if (down) g.moveTo(3, -RISE - at).lineTo(spec.w - 3, -RISE - at);
    else g.moveTo(at, -spec.h - RISE + 3).lineTo(at, -3);
    g.stroke({ color: INK, width: 2, alpha: 0.6 });
  }
  g.rect(0, -spec.h - RISE, spec.w, spec.h + RISE).stroke({ color: INK, width: 4 });
  g.rect(4, -spec.h - RISE + 4, spec.w - 8, spec.h + RISE - 8).stroke({ color: look.topEdge, width: 2, alpha: 0.7 });
  const mx = spec.w / 2;
  const my = down ? -RISE - spec.h / 2 : -RISE / 2 - 6;
  g.circle(mx, my, 34).fill({ color: glow, alpha: 0.16 });
  g.circle(mx, my, 16).fill({ color: 0x2a201a }).stroke({ color: glow, width: 3 });
  if (keyed) g.circle(mx, my - 3, 4.5).fill({ color: glow }).poly([mx - 3, my - 1, mx + 3, my - 1, mx + 5, my + 9, mx - 5, my + 9]).fill({ color: glow });
  else g.star(mx, my, 5, 9, 4).fill({ color: glow });
  const label = new Text({ text: spec.label, style: labelStyle(13) });
  label.anchor.set(0.5, 1);
  label.position.set(mx, -spec.h - RISE - 8);
  c.addChild(g, label);
  return c;
}

/** Everything that makes a second floor more than one room: walls, doors, the key and the puzzle. */
export class DeepFloors {
  private floor: SecondFloorSpec | null = null;
  private blockers: readonly WallRect[] = [];
  private doors: DoorVisual[] = [];
  private puzzle: PuzzleState | null = null;
  private plates: Graphics[] = [];
  /** Plates that have been stepped off again since they were last pressed. */
  private armed: boolean[] = [];
  private keyMark: Graphics | null = null;
  private hasKey = false;
  private clock = 0;
  private sincePress = 99;
  private flashed: number | null = null;
  private toastWait = 0;
  private greeted = false;

  constructor(private readonly host: DeepFloorsHost) {}

  clear(): void {
    this.floor = null;
    this.blockers = [];
    this.doors = [];
    this.puzzle = null;
    this.plates = [];
    this.keyMark = null;
  }

  /** Call once the area's own scene stands. */
  enterArea(): void {
    this.clear();
    const area = this.host.getArea();
    if (!isSecondFloor(area.id)) return;
    const floor = SECOND_FLOORS[area.id];
    this.floor = floor;
    this.hasKey = !this.getCarrier()?.alive;
    this.clock = 0;
    this.sincePress = 99;
    this.toastWait = 0;
    this.greeted = false;
    dressFloor(floor, this.host.groundLayer);
    buildWalls(floor, this.host.entityLayer);
    for (const spec of floor.rooms!.doors) {
      if (this.isOpen(spec.id)) continue;
      const container = createDoor(floor.id, spec);
      this.host.entityLayer.addChild(container);
      this.doors.push({ spec, container, opening: 0 });
    }
    this.refreshBlockers();
    this.buildPuzzle(floor);
    if (!this.hasKey) {
      this.keyMark = new Graphics();
      drawKey(this.keyMark, 1.15);
      this.host.entityLayer.addChild(this.keyMark);
    }
  }

  get walls(): readonly WallRect[] {
    return this.blockers;
  }

  /** Nothing solid between two spots. Always true where there are no rooms. */
  isClear(a: Vec2, b: Vec2): boolean {
    return this.blockers.length === 0 || hasClearLine(a, b, this.blockers);
  }

  canSee(mob: Vec2): boolean {
    return this.isClear(this.host.hero, mob);
  }

  /** Where to head next to get from one spot to another without walking into a wall. */
  nextStep(from: Vec2, goal: Vec2): Vec2 {
    return this.floor ? findNextStep(from, goal, this.blockers, this.floor.rooms!.waypoints) : goal;
  }

  /** What is left to do down here, for the tracker under the map. */
  getObjective(): string | null {
    const { floor } = this;
    if (!floor) return null;
    const bossDoor = floor.rooms!.doors.find((d) => d.lock === 'key')!;
    const elite = this.host.getArea().mobs.find((m) => m.id === getDeepEliteId(floor.id));
    const puzzleOpen = this.isOpen(floor.puzzle!.doorId);
    const extra = puzzleOpen ? '' : ` · 🧩 ${floor.puzzle!.title}`;
    if (!this.isOpen(bossDoor.id)) return (this.hasKey ? `🗝️ Open the ${bossDoor.label} with the ${floor.keyName}` : `🗝️ Something down here jingles. Find the ${floor.keyName}`) + extra;
    if (elite?.alive) return `★ Beat ${elite.name}${extra}`;
    return puzzleOpen ? 'This floor is yours. The shortcut up is open' : `🧩 ${floor.puzzle!.title}: ${floor.puzzle!.hint}`;
  }

  /** The stone plates, until their puzzle is solved. */
  getPlates(): readonly Vec2[] {
    return this.floor && !this.isOpen(this.floor.puzzle!.doorId) ? this.floor.puzzle!.plates : [];
  }

  getShutDoors(): Vec2[] {
    return this.doors.filter((d) => d.opening === 0).map(({ spec }) => ({ x: spec.x + spec.w / 2, y: spec.y + spec.h / 2 }));
  }

  step(dt: number): void {
    const { floor, host } = this;
    if (!floor) return;
    this.clock += dt;
    this.toastWait = Math.max(0, this.toastWait - dt);
    this.stepKey(floor);
    this.stepPuzzle(floor, dt);
    for (const door of this.doors) {
      if (door.opening === 0) {
        this.tryDoor(floor, door);
        continue;
      }
      door.opening += dt;
      door.container.alpha = Math.max(0, 1 - door.opening / 0.7);
      door.container.pivot.x = Math.sin(door.opening * 60) * 2;
    }
    for (const door of this.doors.filter((d) => d.opening > 0.7)) door.container.destroy({ children: true });
    this.doors = this.doors.filter((d) => d.opening <= 0.7);
    if (!this.greeted && Math.hypot(host.hero.x - floor.puzzle!.signAt.x, host.hero.y - floor.puzzle!.signAt.y) < 460 && this.isClear(host.hero, floor.puzzle!.signAt)) {
      this.greeted = true;
      if (!this.puzzle!.solved) host.status(`🧩 ${floor.puzzle!.title}: ${floor.puzzle!.hint}`);
    }
  }

  private getCarrier(): MobEntity | undefined {
    return this.host.getArea().mobs.find((m) => m.id === this.floor?.carrierId);
  }

  private isOpen(doorId: string): boolean {
    return this.host.getArea().doors?.find((d) => d.id === doorId)?.open === true;
  }

  private refreshBlockers(): void {
    this.blockers = this.floor ? getBlockers(this.floor.rooms!, this.host.getArea().doors ?? []) : [];
  }

  private stepKey(floor: SecondFloorSpec): void {
    const { host } = this;
    const carrier = this.getCarrier();
    if (this.hasKey || !carrier) return;
    if (carrier.alive) {
      this.keyMark?.position.set(carrier.x, carrier.y - 104 + Math.sin(this.clock * 4) * 5);
      if (this.keyMark) this.keyMark.zIndex = carrier.y + 1;
      return;
    }
    this.hasKey = true;
    this.keyMark?.destroy();
    this.keyMark = null;
    host.sound('key');
    host.ring(carrier.x, carrier.y - 18, 110, 0xffd65c, 0.6);
    host.text(carrier.x, carrier.y - 122, `🗝️ ${floor.keyName}!`, '#ffd65c', true);
    host.status(`🗝️ You have the ${floor.keyName}. Somewhere down here is a door it fits.`);
  }

  private tryDoor(floor: SecondFloorSpec, door: DoorVisual): void {
    const { host } = this;
    const { spec } = door;
    const at = { x: spec.x + spec.w / 2, y: spec.y + spec.h / 2 };
    if (Math.hypot(host.hero.x - at.x, host.hero.y - at.y) > DOOR_REACH) return;
    if (spec.lock === 'key' && this.hasKey) {
      this.open(door);
      host.status(`🗝️ The ${floor.keyName} turns. Mind your step.`);
      return;
    }
    if (this.toastWait > 0) return;
    this.toastWait = 5;
    host.sound('locked');
    host.status(spec.lock === 'key' ? `🔒 ${spec.label}: locked. Somebody on this floor is jingling.` : `🔒 ${spec.label}: no keyhole. ${floor.puzzle!.title} might open it.`);
  }

  private open(door: DoorVisual): void {
    const { host } = this;
    const state = host.getArea().doors?.find((d) => d.id === door.spec.id);
    if (state) state.open = true;
    door.opening = 0.001;
    this.refreshBlockers();
    const at = { x: door.spec.x + door.spec.w / 2, y: door.spec.y + door.spec.h / 2 };
    host.sound('door');
    host.ring(at.x, at.y, 130, 0xffe27a, 0.6);
    for (let i = 0; i < 6; i++) host.dust(at.x + (i - 2.5) * 16, at.y + (i % 2) * 14);
    host.hero.screenShake = Math.max(host.hero.screenShake, 5);
    host.persist();
  }

  // ===== Puzzle =====

  private buildPuzzle(floor: SecondFloorSpec): void {
    const spec = floor.puzzle!;
    const solved = this.isOpen(spec.doorId);
    this.puzzle = createPuzzle(spec, this.host.getTier(), (this.host.getSeed() ^ (floor.width * 7 + floor.height)) >>> 0);
    if (solved) this.puzzle = { ...this.puzzle, solved, lit: this.puzzle.lit.map(() => true) };
    this.armed = spec.plates.map(() => true);
    for (const [i, at] of spec.plates.entries()) {
      const g = new Graphics();
      g.position.set(at.x, at.y);
      this.host.groundLayer.addChild(g);
      this.plates.push(g);
      if (!spec.names) continue;
      const name = new Text({ text: spec.names[i], style: labelStyle(14, '#efe0ff') });
      name.anchor.set(0.5, 1);
      name.position.set(at.x, at.y - 42);
      this.host.groundLayer.addChild(name);
    }
    const sign = new Container();
    const lines = spec.kind === 'riddle' ? getRiddleLines(this.puzzle, spec.names!) : [spec.title];
    const text = new Text({ text: lines.join('\n'), style: labelStyle(spec.kind === 'riddle' ? 14 : 16) });
    text.anchor.set(0.5);
    const board = new Graphics();
    board
      .roundRect(-text.width / 2 - 18, -text.height / 2 - 11, text.width + 36, text.height + 22, 10)
      .fill({ color: 0x1d1512, alpha: 0.86 })
      .stroke({ color: floor.accentColor, width: 2.5, alpha: 0.75 });
    sign.addChild(board, text);
    sign.position.set(spec.signAt.x, spec.signAt.y);
    this.host.groundLayer.addChild(sign);
  }

  private stepPuzzle(floor: SecondFloorSpec, dt: number): void {
    const { host } = this;
    const spec = floor.puzzle!;
    let state = this.puzzle!;
    this.sincePress += dt;
    const centre = spec.plates.reduce((sum, p) => ({ x: sum.x + p.x / spec.plates.length, y: sum.y + p.y / spec.plates.length }), { x: 0, y: 0 });
    const isNear = Math.hypot(host.hero.x - centre.x, host.hero.y - centre.y) < 620 && this.isClear(host.hero, centre);

    if (!state.solved && isNear) {
      for (const [i, at] of spec.plates.entries()) {
        const gap = Math.hypot(host.hero.x - at.x, host.hero.y - at.y);
        if (gap > PLATE_REACH + 16) this.armed[i] = true;
        // A hop clears a plate, so nobody has to walk round one
        if (gap > PLATE_REACH || !this.armed[i] || host.hero.hopTimer > 0.05) continue;
        this.armed[i] = false;
        this.sincePress = 0;
        const pressed = pressPlate(state, i);
        state = pressed.state;
        this.puzzle = state;
        this.onPress(floor, i, pressed.press);
      }
    }

    // An echo only plays while nobody is answering it
    const listening = state.kind === 'echo' && !state.solved && isNear && this.sincePress > (state.step > 0 ? ECHO_PATIENCE_SEC : 1.2);
    if (listening && state.step > 0) {
      state = { ...state, step: 0 };
      this.puzzle = state;
      this.clock = 0;
    }
    const flash = listening ? getEchoFlash(state, this.clock) : null;
    if (flash !== null && flash !== this.flashed) host.sound(flash);
    this.flashed = flash;

    this.plates.forEach((g, i) => {
      const standing = this.sincePress < 0.45 && !this.armed[i];
      this.drawPlate(g, floor, state.lit[i] || flash === i || (state.kind === 'echo' && standing), standing, i);
    });
  }

  private onPress(floor: SecondFloorSpec, i: number, press: ReturnType<typeof pressPlate>['press']): void {
    const { host } = this;
    const at = floor.puzzle!.plates[i];
    if (press === 'nothing') return;
    if (press === 'wrong') {
      host.sound('wrong');
      host.text(at.x, at.y - 56, 'Hmm. From the top!', '#ffb59c', false);
      this.clock = 0;
      return;
    }
    host.sound(i);
    host.ring(at.x, at.y, 54, floor.accentColor, 0.35);
    if (press !== 'solved') return;
    host.sound('solved');
    host.text(at.x, at.y - 72, '🧩 Click!', '#9cffe6', true);
    const door = this.doors.find((d) => d.spec.id === floor.puzzle!.doorId);
    if (door) this.open(door);
    host.status(`🧩 ${floor.puzzle!.title}: solved! The ${door?.spec.label ?? 'door'} slides open.`);
  }

  private drawPlate(g: Graphics, floor: SecondFloorSpec, lit: boolean, pressed: boolean, i: number): void {
    const glow = floor.accentColor;
    g.clear();
    if (lit) g.circle(0, 0, 58).fill({ color: glow, alpha: 0.16 + Math.sin(this.clock * 3 + i) * 0.03 });
    g.ellipse(0, 5, 38, 26).fill({ color: 0x0b0907, alpha: 0.5 });
    const y = pressed ? 2 : -3;
    if (floor.id === 'rootway_deep') {
      // A fat glowcap, asleep or awake
      g.ellipse(0, y, 35, 23).fill({ color: lit ? 0x58cdb4 : 0x465a58 }).stroke({ color: INK, width: 3.5 });
      for (const [x, dy, r] of [[-15, -5, 5], [4, -10, 4], [16, 1, 6], [-3, 7, 4.5]]) g.ellipse(x, y + dy, r, r * 0.66).fill({ color: lit ? 0xeafff8 : 0x718582 });
      return;
    }
    if (floor.id === 'engine_deeps') {
      g.roundRect(-34, y - 21, 68, 42, 9).fill({ color: lit ? 0xffb45c : 0x6d5636 }).stroke({ color: INK, width: 3.5 });
      g.roundRect(-25, y - 14, 50, 28, 6).stroke({ color: lit ? 0xfff0c2 : 0x9a7b4b, width: 2.5 });
      for (let p = 0; p <= i; p++) g.circle((p - i / 2) * 11, y, 3.2).fill({ color: lit ? 0x5d2e08 : 0xc9a468 });
      return;
    }
    g.ellipse(0, y + 3, 30, 19).fill({ color: 0x3a2c44 }).stroke({ color: INK, width: 3.5 });
    g.moveTo(0, y).lineTo(0, y - 17).stroke({ color: 0xb48b52, width: 5 });
    g.poly([-15, y - 15, 15, y - 15, 9, y - 33, -9, y - 33]).fill({ color: lit ? 0xffe08a : 0x6b5a78 }).stroke({ color: INK, width: 3, join: 'round' });
  }
}
