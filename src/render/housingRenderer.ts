import { Container, Graphics, Rectangle, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import {
  COTTAGE_EXIT_POS,
  COTTAGE_WORKBENCH_POS,
  FURNITURE_MAP,
  GARDEN_DOOR,
  GARDEN_HOUSE,
  HOME_ROOMS,
  ROOM_CATALOG,
  ROOM_MAP,
} from '../data/housing';
import { VISITOR_MAP, VISITOR_POS } from '../data/visitors';
import { type BadSpot, fitInRoom, getBadSpot, getFacing, getRoomOf, getTilt, snapToGrid } from '../sim/cottageRoom';
import { getCharmColors } from '../sim/holidays';
import { hasRoom } from '../sim/housing';
import { GardenVisuals } from './gardenVisuals';
import type { Rng } from '../sim/rng';
import type { BuiltRoomId, DyeId, FurnitureId, HomeCompanionId, HomeRoomId, HousingState, PlacedFurniture, Vec2, VisitorId } from '../sim/types';
import { createFurnitureArt, type FurnitureArt } from './furnitureArt';
import { drawDoor, drawRoom } from './cottageRooms';
import { HomeCompanions } from './homeCompanions';
import { addGardenScenery, addWoods } from './gardenGround';
import { makeLabel } from './labels';
import { addTalkBubble } from './talkBubble';

const INK = 0x20150e;
const SHAKE_SEC = 0.9;

/** Cozy timber garden gate placed in Campfire Sanctuary & The Dry Pier. */
export function createCottageGateProp(
  pos: Vec2,
  readyCount: number,
  onClick: () => void,
): { container: Container; label: Text } {
  const c = new Container();
  c.x = pos.x;
  c.y = pos.y;
  c.zIndex = pos.y;
  c.eventMode = 'static';
  c.cursor = 'pointer';
  c.on('pointerdown', (ev) => {
    if (ev.button === 0) onClick();
  });

  const g = new Graphics();
  // Soft warm glow & stepping stones
  g.circle(0, 0, 42).fill({ color: 0xffd27a, alpha: 0.14 });
  g.ellipse(0, 18, 30, 10).fill({ color: 0x0c110d, alpha: 0.45 });
  g.ellipse(-10, 18, 10, 5).fill({ color: 0x8f8371 }).stroke({ color: INK, width: 1.4 });
  g.ellipse(10, 22, 9, 4.5).fill({ color: 0x9c907d }).stroke({ color: INK, width: 1.4 });
  // Timber archway posts + pitched cozy shingle roof
  g.roundRect(-24, -22, 8, 38, 2).fill({ color: 0x6e472b }).stroke({ color: INK, width: 2 });
  g.roundRect(16, -22, 8, 38, 2).fill({ color: 0x6e472b }).stroke({ color: INK, width: 2 });
  g.poly([-30, -18, 0, -38, 30, -18, 24, -14, 0, -28, -24, -14])
    .fill({ color: 0x9c4632 })
    .stroke({ color: INK, width: 2, join: 'round' });
  // Hanging warm lantern & flower blossoms
  g.circle(0, -12, 6).fill({ color: 0xffd56b, alpha: 0.95 }).stroke({ color: INK, width: 1.6 });
  g.circle(0, -12, 13).fill({ color: 0xffc857, alpha: 0.25 });
  g.circle(-20, -14, 4).fill({ color: 0x5be083 });
  g.circle(20, -14, 4).fill({ color: 0xff8ab8 });

  const label = new Text({
    text: readyCount > 0 ? `🏡 Your Cottage [E] · 🌾 ${readyCount} Ready!` : '🏡 Your Cottage & Garden [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: readyCount > 0 ? '#a8ffbc' : '#ffe49e',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = -40;

  c.addChild(g, label);
  return { container: c, label };
}

export interface HousingSceneCallbacks {
  onExit: () => void;
  onOpenPanel: (tab?: 'decorate' | 'garden' | 'cook') => void;
  onClickFloor: (pos: Vec2) => void;
  onBadSpot: (why: BadSpot) => void;
  onClickPlacedFurniture: (piece: PlacedFurniture) => void;
  onClickGardenPlot: (plotIndex: number) => void;
  onOpenOrders: () => void;
  onPet: (id: HomeCompanionId) => void;
  onDoor: (id: BuiltRoomId) => void;
  onGardenDoor: (to: 'garden' | 'main') => void;
  onTalkToVisitor: () => void;
}

/** What the hero is about to put down. */
export interface HeldFurniture {
  /** A lamp that is out stays out while it is carried. */
  off?: boolean;
  id: FurnitureId;
  dye?: DyeId;
  flip?: boolean;
  turn?: number;
  /** Lines up with a grid. */
  snap?: boolean;
}

export class HousingSceneController {
  private readonly floorLayer = new Container();
  /** What hangs on the back wall. */
  private readonly wallLayer = new Container();
  /** Rugs, under everybody's feet. */
  private readonly rugLayer = new Container();
  private readonly gardenLayer = new Container();
  private readonly ghost = new Container();
  private readonly mark = new Graphics();
  private ghostSig = '';
  private held: HeldFurniture | null = null;
  private standing: readonly PlacedFurniture[] = [];
  private markedUid: string | null = null;
  private readonly companions: HomeCompanions;
  /** Only when this is the garden. */
  private garden: GardenVisuals | null = null;
  private readonly pieces = new Map<string, { sig: string; art: FurnitureArt }>();
  private readonly doors: { id: BuiltRoomId; c: Container; art: Graphics; label: Text; isBuilt: boolean | null }[] = [];
  private readonly visitor: { c: Container; body: Container; label: Text };
  private visitorWho: VisitorId | null = null;
  /** Pieces that are being shaken: how long still, and how far their own clock runs ahead. */
  private readonly shaken = new Map<string, { left: number; ahead: number }>();
  private charms: readonly number[] = [];
  /** What swims in the aquarium: one color for every kind caught. */
  private catches: readonly number[] = [];
  private charmSig = '';
  private time = 0;

  constructor(
    private readonly groundLayer: Container,
    private readonly entityLayer: Container,
    private readonly callbacks: HousingSceneCallbacks,
    companionTex: { pip: Texture | null; pipAsleep: Texture | null },
    private readonly visitorTex: Record<VisitorId, Texture | null>,
    rng: Rng,
    private readonly room: HomeRoomId,
  ) {
    this.buildRoom();
    if (room === 'main') this.buildMainFloor();
    if (room === 'garden') this.buildGarden();
    this.buildDoors();
    this.visitor = this.buildVisitor();
    this.rugLayer.sortableChildren = true;
    this.groundLayer.addChild(this.floorLayer, this.wallLayer, this.rugLayer, this.mark);
    this.entityLayer.addChild(this.gardenLayer, this.ghost);
    this.companions = new HomeCompanions(entityLayer, companionTex, rng, callbacks.onPet, room);
    this.ghost.eventMode = 'none';
    this.ghost.visible = false;
    this.ghost.zIndex = 9999;
  }

  /** Floor, back wall and side walls. All of it is a place to put things. */
  private buildRoom(): void {
    const bg = drawRoom(this.room);
    bg.eventMode = 'static';
    bg.on('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      const at = bg.toLocal(ev.global);
      if (this.isInRoom(at)) this.putDown(at);
    });
    this.floorLayer.addChild(bg);
    const { xMin, xMax, yMax } = HOME_ROOMS[this.room];
    if (this.room === 'main') {
      const woods = new Container({ sortableChildren: true });
      addWoods(woods, xMin - 150, xMax + 130, yMax);
      this.floorLayer.addChild(woods);
    }
  }

  private isInRoom({ x, y }: Vec2): boolean {
    const { xMin, xMax, yMax, wall } = HOME_ROOMS[this.room];
    return x >= xMin && x <= xMax && y >= wall.yMin && y <= yMax;
  }

  /** Where the piece in hand ends up when it is dropped here. */
  private land(at: Vec2): Vec2 {
    return this.held ? fitInRoom(this.held.snap ? snapToGrid(at) : at, this.held.id, this.room, this.held.turn) : at;
  }

  private getBadSpot(at: Vec2): BadSpot | null {
    return this.held && getBadSpot(this.standing, this.held.id, this.held.snap ? snapToGrid(at) : at, this.room, this.held.turn);
  }

  private putDown(at: Vec2): void {
    const why = this.getBadSpot(at);
    if (why) this.callbacks.onBadSpot(why);
    else this.callbacks.onClickFloor(this.land(at));
  }

  private buildMainFloor(): void {
    const { yMin } = HOME_ROOMS.main;
    const { x: fx } = COTTAGE_WORKBENCH_POS;
    const g = new Graphics();
    // Chimney breast and hearth
    g.rect(fx - 62, 78, 124, yMin - 78).fill({ color: 0x6e4f43 }).stroke({ color: INK, width: 2.4 });
    for (let y = 92, row = 0; y < 160; y += 14, row++) {
      g.moveTo(fx - 60, y).lineTo(fx + 60, y);
      for (let x = fx - 46 + (row % 2) * 16; x < fx + 60; x += 32) g.moveTo(x, y).lineTo(x, y + 14);
    }
    g.stroke({ color: 0x54392f, width: 1.5 });
    g.roundRect(fx - 32, yMin - 32, 64, 30, 6).fill({ color: 0x1e130c }).stroke({ color: INK, width: 2 });
    g.circle(fx, yMin - 12, 14).fill({ color: 0xff9b3d, alpha: 0.9 }).circle(fx, yMin - 10, 8).fill({ color: 0xffe08a });
    g.circle(fx, yMin - 14, 46).fill({ color: 0xffb648, alpha: 0.14 });
    // The two doors: back to camp on the left, out to the garden on the right
    const { yMin: dTop, yMax: dBottom } = GARDEN_DOOR;
    for (const x of [176, GARDEN_DOOR.x - 12]) {
      g.rect(x, dTop, 24, dBottom - dTop).fill({ color: 0x6f6350 });
      for (const y of [dTop - 9, dBottom]) g.roundRect(x - 4, y, 32, 9, 3).fill({ color: 0x8a5f3c }).stroke({ color: INK, width: 2 });
    }
    // Daylight and a bit of green show through the garden door
    g.rect(GARDEN_DOOR.x - 12, dTop, 24, dBottom - dTop).fill({ color: 0x6d9a58 });
    g.poly([GARDEN_DOOR.x - 12, dTop, GARDEN_DOOR.x - 12, dBottom, GARDEN_DOOR.x - 104, dBottom + 20, GARDEN_DOOR.x - 104, dTop - 20]).fill({ color: 0xe6f0a8, alpha: 0.13 });
    this.floorLayer.addChild(g);
    this.addGardenSign();

    const wb = new Container();
    wb.position.copyFrom(COTTAGE_WORKBENCH_POS);
    wb.zIndex = COTTAGE_WORKBENCH_POS.y;
    wb.eventMode = 'static';
    wb.cursor = 'pointer';
    wb.on('pointerdown', (ev) => {
      if (ev.button === 0) this.callbacks.onOpenPanel('decorate');
    });
    const shelf = new Graphics();
    shelf.roundRect(-72, -2, 144, 13, 4).fill({ color: 0x8f5b34 }).stroke({ color: 0xffd56b, width: 2.2 });
    shelf.circle(-20, -9, 6).fill({ color: 0x42d9c8 }).stroke({ color: INK, width: 1.6 }).circle(2, -9, 6).fill({ color: 0xff9a3d }).stroke({ color: INK, width: 1.6 });
    wb.addChild(shelf, makeLabel('🪑 Decorate & Cook [E]', 0, -24));
    this.entityLayer.addChild(wb);

    const exit = new Container();
    exit.position.copyFrom(COTTAGE_EXIT_POS);
    exit.zIndex = COTTAGE_EXIT_POS.y;
    exit.eventMode = 'static';
    exit.cursor = 'pointer';
    exit.on('pointerdown', (ev) => {
      if (ev.button === 0) this.callbacks.onExit();
    });
    const exG = new Graphics();
    exG.circle(0, 0, 38).fill({ color: 0x9cf5b8, alpha: 0.16 });
    exG.roundRect(-22, -20, 44, 40, 8).fill({ color: 0x5c3d26 }).stroke({ color: 0x9cf5b8, width: 2.6 });
    exit.addChild(exG, makeLabel('🌲 Back to Camp [E]', 0, -26, '#b5ffd0'));
    this.entityLayer.addChild(exit);
  }

  private buildGarden(): void {
    addGardenScenery(this.floorLayer, this.entityLayer);
    const door = new Container();
    door.position.set(GARDEN_HOUSE.doorX, GARDEN_HOUSE.y);
    door.zIndex = GARDEN_HOUSE.y + 1;
    door.eventMode = 'static';
    door.cursor = 'pointer';
    door.hitArea = new Rectangle(-38, -120, 76, 124);
    door.on('pointerdown', (ev) => ev.button === 0 && this.callbacks.onGardenDoor('main'));
    // On a plank of its own, or the roof tiles swallow the words
    const plank = new Graphics().roundRect(-50, -152, 100, 24, 6).fill({ color: 0x5c3d26 }).stroke({ color: 0x2a1c12, width: 2.5 });
    door.addChild(plank, makeLabel('🏡 Inside [E]', 0, -133, '#fff1d0'));
    this.entityLayer.addChild(door);
    this.garden = new GardenVisuals(this.gardenLayer, { onClickGardenPlot: this.callbacks.onClickGardenPlot, onOpenOrders: this.callbacks.onOpenOrders });
  }

  /** Points through the garden door, and can be clicked. */
  private addGardenSign(): void {
    const sign = new Container();
    sign.position.set(GARDEN_DOOR.x - 52, GARDEN_DOOR.yMin - 32);
    sign.zIndex = GARDEN_DOOR.yMin;
    sign.eventMode = 'static';
    sign.cursor = 'pointer';
    sign.on('pointerdown', (ev) => ev.button === 0 && !this.held && this.callbacks.onGardenDoor('garden'));
    const board = new Graphics().poly([-54, -15, 42, -15, 58, 0, 42, 15, -54, 15]).fill({ color: 0xa8733f }).stroke({ color: INK, width: 2.6, join: 'round' });
    sign.addChild(board, makeLabel('🌱 Garden [E]', -4, 8, '#fff1d0'));
    this.entityLayer.addChild(sign);
  }

  /** Every door in the main room, or the one that leads back to it. */
  private buildDoors(): void {
    if (this.room === 'garden') return;
    const isInside = this.room !== 'main';
    for (const def of ROOM_CATALOG) {
      if (isInside && def.id !== this.room) continue;
      const c = new Container();
      c.position.copyFrom(isInside ? def.exit : def.door);
      // The doors in the front wall lie flat: whoever stands there stands on their mat
      c.zIndex = isInside || def.id === 'loft' ? c.y - 30 : 0;
      c.cursor = 'pointer';
      c.on('pointerdown', (ev) => {
        if (ev.button === 0) this.callbacks.onDoor(def.id);
      });
      const art = new Graphics();
      const label = makeLabel('', 0, def.id === 'loft' ? (isInside ? -52 : 4) : isInside ? 4 : def.id === 'balcony' ? -60 : -24);
      // Inside the wall it hangs on, not across it
      if (!isInside && def.id === 'balcony') label.anchor.x = 1;
      c.addChild(art, label);
      this.entityLayer.addChild(c);
      this.doors.push({ id: def.id, c, art, label, isBuilt: null });
    }
  }

  private syncDoors(housing: HousingState): void {
    for (const door of this.doors) {
      // A piece in hand can be put down on a mat
      door.c.eventMode = this.held ? 'none' : 'static';
      const isBuilt = hasRoom(housing, door.id);
      if (isBuilt === door.isBuilt) continue;
      door.isBuilt = isBuilt;
      drawDoor(door.art, door.id, this.room !== 'main', isBuilt);
      const { icon, name } = ROOM_MAP[door.id];
      door.label.text = this.room !== 'main' ? '🏡 Main Room [E]' : isBuilt ? `${icon} ${name} [E]` : `🔨 Build: ${name}`;
      door.label.alpha = isBuilt ? 1 : 0.75;
    }
  }

  private buildVisitor() {
    const c = new Container();
    c.position.copyFrom(VISITOR_POS);
    c.zIndex = VISITOR_POS.y;
    c.visible = false;
    c.eventMode = 'static';
    c.cursor = 'pointer';
    c.on('pointerdown', (ev) => {
      if (ev.button !== 0 || this.held) return;
      ev.stopPropagation();
      this.callbacks.onTalkToVisitor();
    });
    const body = new Container();
    const label = makeLabel('', 0, -104, '#ffe49e');
    c.addChild(new Graphics().ellipse(0, 2, 26, 9).fill({ color: 0x0b120e, alpha: 0.42 }), body, label);
    addTalkBubble(c);
    this.entityLayer.addChild(c);
    return { c, body, label };
  }

  private syncVisitor(who: VisitorId | null): void {
    const { c, body, label } = this.visitor;
    c.visible = who !== null && this.room === 'main';
    if (!c.visible || !who) {
      this.visitorWho = null;
      return;
    }
    if (who !== this.visitorWho) {
      this.visitorWho = who;
      for (const old of body.removeChildren()) old.destroy();
      const texture = this.visitorTex[who];
      if (texture) {
        const s = new Sprite(texture);
        s.anchor.set(0.5, 0.95);
        s.scale.set(100 / texture.height);
        body.addChild(s);
      }
      label.text = `${VISITOR_MAP[who].icon} ${VISITOR_MAP[who].name} [E]`;
    }
    body.scale.set(1, 1 + Math.sin(this.time * 2.2) * 0.012);
    label.y = -104 + Math.sin(this.time * 2.6) * 2;
  }

  updateGhost(held: HeldFurniture | null, worldMouse: Vec2 | null): void {
    this.held = held;
    this.ghost.visible = held !== null && worldMouse !== null && this.isInRoom(worldMouse);
    if (!held || !worldMouse || !this.ghost.visible) return;
    const bad = this.getBadSpot(worldMouse);
    const sig = `${bad ? 'bad' : 'ok'}:${held.id}:${held.dye ?? ''}:${held.flip ?? ''}:${held.turn ?? ''}:${held.off ?? ''}`;
    if (sig !== this.ghostSig) {
      this.ghostSig = sig;
      for (const old of this.ghost.removeChildren()) old.destroy({ children: true });
      const { wall, radius, side } = FURNITURE_MAP[held.id];
      const r = getFacing(held.id, held.turn) === 'front' ? radius : (side ?? radius);
      const ring = new Graphics();
      if (wall) ring.roundRect(-wall.w - 4, -wall.h - 4, wall.w * 2 + 8, wall.h * 2 + 8, 8);
      else ring.ellipse(0, 4, r * 1.25, radius * 0.6);
      ring.stroke({ color: bad ? 0xff6a55 : 0x9cf5b8, width: bad ? 4 : 2, alpha: 0.9 });
      ring.rotation = getTilt(held.id, held.turn);
      const { container } = createFurnitureArt(held.id, { ...held, charms: this.charms, catches: this.catches });
      container.alpha = bad ? 0.35 : 0.62;
      this.ghost.addChild(ring, container);
    }
    // Shown where it will really land, which near a wall is not under the mouse
    this.ghost.position.copyFrom(bad === 'needs_wall' || bad === 'needs_floor' ? worldMouse : this.land(worldMouse));
  }

  setCatches(colors: readonly number[]): void {
    this.catches = colors;
  }

  /** Points out one piece, so the panel can say which of two chairs it means. */
  setMarked(uid: string | null): void {
    this.markedUid = uid;
  }

  private syncFurniture(placed: readonly PlacedFurniture[], dt: number): void {
    const gone = new Set(this.pieces.keys());
    for (const piece of placed) {
      gone.delete(piece.uid);
      const sig = `${piece.x},${piece.y}:${piece.dye ?? ''}:${piece.flip ?? ''}:${piece.turn ?? ''}:${piece.off ?? ''}:${piece.furnitureId === 'keepsake_string' ? this.charmSig : piece.furnitureId === 'aquarium' ? this.catches.length : ''}`;
      const old = this.pieces.get(piece.uid);
      if (old?.sig === sig) continue;
      old?.art.container.destroy({ children: true });
      const art = createFurnitureArt(piece.furnitureId, { ...piece, charms: this.charms, catches: this.catches });
      const c = art.container;
      const { flat, wall } = FURNITURE_MAP[piece.furnitureId];
      c.position.set(piece.x, piece.y);
      // Sorted by its feet, so the hero can walk behind it
      c.zIndex = piece.y + 12;
      c.eventMode = 'static';
      c.cursor = 'pointer';
      c.on('pointerdown', (ev) => {
        if (ev.button !== 0) return;
        ev.stopPropagation();
        // With something in hand, a rug is a place to put it, not a thing to pick up
        if (this.held) this.putDown(this.floorLayer.toLocal(ev.global));
        else this.callbacks.onClickPlacedFurniture(piece);
      });
      (wall ? this.wallLayer : flat ? this.rugLayer : this.entityLayer).addChild(c);
      this.pieces.set(piece.uid, { sig, art });
    }
    for (const uid of gone) {
      this.pieces.get(uid)?.art.container.destroy({ children: true });
      this.pieces.delete(uid);
      this.shaken.delete(uid);
    }
    for (const piece of placed) {
      const art = this.pieces.get(piece.uid)?.art;
      if (!art) continue;
      const shake = this.shaken.get(piece.uid);
      // The snow keeps whirling for as long as the globe moves
      art.animate(this.time + (shake?.ahead ?? 0));
      if (!shake || shake.left <= 0) continue;
      shake.left = Math.max(0, shake.left - dt);
      shake.ahead += dt * 14 * (shake.left / SHAKE_SEC);
      const strength = shake.left / SHAKE_SEC;
      art.container.rotation = getTilt(piece.furnitureId, piece.turn) + Math.sin(this.time * 34) * 0.13 * strength;
      art.container.y = piece.y - Math.abs(Math.sin(this.time * 17)) * 10 * strength;
    }

    this.mark.clear();
    this.mark.rotation = 0;
    this.mark.position.set(0, 0);
    const marked = placed.find((p) => p.uid === this.markedUid);
    if (!marked) return;
    const { wall, radius } = FURNITURE_MAP[marked.furnitureId];
    if (wall) {
      const grow = 7 + Math.sin(this.time * 5) * 2;
      this.mark.position.copyFrom(marked);
      this.mark.rotation = getTilt(marked.furnitureId, marked.turn);
      this.mark.roundRect(-wall.w - grow, -wall.h - grow, (wall.w + grow) * 2, (wall.h + grow) * 2, 10).stroke({ color: 0xffe484, width: 3, alpha: 0.95 });
      return;
    }
    const r = radius * (1.5 + Math.sin(this.time * 5) * 0.08);
    this.mark.ellipse(marked.x, marked.y + 4, r, r * 0.55).fill({ color: 0xffe484, alpha: 0.2 }).stroke({ color: 0xffe484, width: 3, alpha: 0.95 });
  }

  shake(uid: string): void {
    this.shaken.set(uid, { left: SHAKE_SEC, ahead: this.shaken.get(uid)?.ahead ?? 0 });
  }

  /** How far a rocking chair leans right now. */
  getRock(): number {
    return Math.sin(this.time * 1.2) * 0.035;
  }

  callCompanions(): void {
    this.companions.comeOver();
  }

  getNearestCompanion(hero: Vec2) {
    return this.companions.getNearest(hero);
  }

  petCompanion(id: HomeCompanionId): string | null {
    return this.companions.pet(id);
  }

  sync(housing: HousingState, home: readonly HomeCompanionId[], hero: Vec2, dt: number, liftedUid?: string, seatUid?: string, nowMs = Date.now()): void {
    this.time += dt;
    // The piece being moved is in the hero's hands, not on the floor
    const standing = housing.placed.filter((p) => p.uid !== liftedUid && getRoomOf(p) === this.room);
    this.standing = standing;
    const charmSig = (housing.keepsakes ?? []).join();
    if (charmSig !== this.charmSig) {
      this.charmSig = charmSig;
      this.charms = getCharmColors(housing.keepsakes ?? []);
    }
    this.syncFurniture(standing, dt);
    this.syncVisitor(housing.visitor?.who ?? null);
    this.syncDoors(housing);
    // Nobody naps on a chair the hero is sitting in
    this.companions.step(home, hero, seatUid ? standing.filter((p) => p.uid !== seatUid) : standing, dt);

    this.garden?.step(housing, nowMs, dt);
  }
}
