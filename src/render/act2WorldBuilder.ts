import { Container, Graphics, Rectangle, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { GodrayFilter } from 'pixi-filters';
import {
  ACT2_CLEARINGS,
  ACT2_FLOODGATES,
  ACT2_HEIGHT,
  ACT2_OBSTACLES,
  ACT2_PORTALS,
  ACT2_ROWAN_POS,
  ACT2_SKIFF_POS,
  ACT2_STASH_POS,
  ACT2_TIDAL_LANES,
  ACT2_WATER_POOLS,
  ACT2_WAYSTONE_POS,
  ACT2_WIDTH,
  BELFRY_GATE_HALF_OPENING,
  BELFRY_GATE_X,
  BELFRY_GATE_Y,
  BELL_SHRINE_POS,
  DRY_PIER_POS,
  ORIN_NPC_POS,
} from '../sim/act2World';
import { FRONTIER_ROADS } from '../sim/act2Frontier';
import { createRng } from '../sim/rng';
import type { PortalDef, RoadLantern } from '../sim/types';
import { LASTING_WAYSTONES } from '../sim/waystones';
import { buildAct2Frontier, isFrontierProp, isOnFrontierRoad, NORTH_HEIGHT } from './act2FrontierBuilder';
import { createNorthRuin, dressNorth, pave } from './act2Ground';
import { KETTLE_HATCH_ACT2_POS } from '../sim/deepKettle';
import { COTTAGE_GATE_ACT2_POS } from '../sim/housing';
import { createPortalArchway } from './dungeonBuilder';
import { createCottageGateProp } from './housingRenderer';
import { createKettleHatchProp } from './kettleVisuals';
import { createMasonry, type RoadCurve } from './scenery';
import { createWaystone, type WaystoneVisual } from './southlandsBuilder';
import { addTalkBubble } from './talkBubble';

export interface Act2WorldVisuals {
  campfireGlow: Graphics;
  campfireFlame: Graphics;
  waterShimmer: Graphics;
  waystoneGlow: Graphics;
  waystoneLabel: Text;
  shrineFlame: Graphics;
  shrineLabel: Text;
  belfryGateBarrier: Container;
  belfryGateLabel: Text;
  lanternGlows: Map<string, Graphics>;
  poolGraphics: Map<string, Graphics>;
  floodgateLabels: Map<string, Text>;
  tidalGraphics: Map<string, Graphics>;
  portalRings: Graphics[];
  kettleHatchLabel: Text;
  cottageGateLabel: Text;
  waystones: WaystoneVisual[];
  godray: GodrayFilter | null;
}

export function buildAct2World(
  groundLayer: Container,
  entityLayer: Container,
  roadLanterns: readonly RoadLantern[],
  elderTex: Texture | null,
  orinTex: Texture | null,
  callbacks: {
    onClickRowan: () => void;
    onClickOrin: () => void;
    onClickStash: () => void;
    onClickSkiff: () => void;
    onClickFloodgate: (id: string) => void;
    onClickPortal: (portal: PortalDef) => void;
    onClickGate: () => void;
    onClickKettle: () => void;
    kettleBestFloor: number;
    onClickCottage?: () => void;
    gardenReadyCount?: number;
  },
): Act2WorldVisuals {
  const rng = createRng(26005);

  // Submerged teal-slate ruin basin floor
  const floor = new Graphics();
  floor.rect(0, 0, ACT2_WIDTH, ACT2_HEIGHT).fill({ color: 0x0f1f24 });
  groundLayer.addChild(floor);

  // Apply gentle GPU underwater light shafts via pixi-filters GodrayFilter!
  let godray: GodrayFilter | null = null;
  try {
    godray = new GodrayFilter({
      angle: 28,
      gain: 0.32,
      lacunarity: 2.2,
      alpha: 0.55,
      parallel: true,
    });
    floor.filters = [godray];
  } catch {
    godray = null;
  }

  // Flooded stone clearings
  const clearingsG = new Graphics();
  for (const z of ACT2_CLEARINGS) {
    clearingsG.circle(z.x, z.y, z.radius + 95).fill({ color: 0x162b31, alpha: 0.72 });
    clearingsG.circle(z.x, z.y, z.radius).fill({ color: z.groundTint });
    clearingsG.circle(z.x, z.y, z.radius * 0.6).fill({ color: 0x2f4d52, alpha: 0.32 });
  }
  groundLayer.addChild(clearingsG);

  // Cracked marble causeways connecting all 5 zones
  const trails = new Graphics();
  const roads: RoadCurve[] = [];
  const drawRoad = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, w = 68) => {
    roads.push({ from: { x: x1, y: y1 }, bend: { x: cx, y: cy }, to: { x: x2, y: y2 }, width: w });
    trails
      .moveTo(x1, y1)
      .quadraticCurveTo(cx, cy, x2, y2)
      .stroke({ color: 0x26353a, width: w + 18, cap: 'round', alpha: 0.6 });
    trails
      .moveTo(x1, y1)
      .quadraticCurveTo(cx, cy, x2, y2)
      .stroke({ color: 0x4b5c5e, width: w, cap: 'round', alpha: 0.85 });
  };
  drawRoad(DRY_PIER_POS.x, DRY_PIER_POS.y, 920, 1180, 1350, 880);
  drawRoad(1350, 880, 1820, 790, 2240, 760);
  drawRoad(2240, 760, 2760, 1080, 3100, 1500);
  drawRoad(DRY_PIER_POS.x, DRY_PIER_POS.y, 980, 1900, 1850, 2180);
  drawRoad(1850, 2180, 2520, 2020, 3100, 1500);
  drawRoad(3100, 1500, 3600, 1500, 4160, 1500, 76);
  // Side spur to Barnacle Vault
  drawRoad(1850, 2180, 2320, 2280, 2740, 2290, 56);
  for (const r of FRONTIER_ROADS) drawRoad(r.from.x, r.from.y, r.bend.x, r.bend.y, r.to.x, r.to.y, r.width);
  groundLayer.addChild(trails);
  pave(groundLayer, roads);
  dressNorth(groundLayer, roads, NORTH_HEIGHT);

  // Shallow Water Pools (slow hero unless drained by Floodgates or Tideglass Rune!)
  const poolGraphics = new Map<string, Graphics>();
  for (const pool of ACT2_WATER_POOLS) {
    const pg = new Graphics();
    pg.ellipse(pool.x, pool.y, pool.rx + 12, pool.ry + 10).fill({ color: 0x1a4854, alpha: 0.55 });
    pg.ellipse(pool.x, pool.y, pool.rx, pool.ry)
      .fill({ color: 0x22687a, alpha: 0.78 })
      .stroke({ color: 0x6ff5dd, width: 2.5, alpha: 0.45 });
    // Stepping stones across water
    for (let s = -2; s <= 2; s++) {
      pg.ellipse(pool.x + s * 46, pool.y + Math.sin(s * 1.4) * 16, 15, 9)
        .fill({ color: 0x64706e })
        .stroke({ color: 0x222c2e, width: 2 });
    }
    groundLayer.addChild(pg);
    poolGraphics.set(pool.id, pg);
  }

  buildAct2Frontier(groundLayer, entityLayer);

  // Dynamic Tidal Surge Lane overlays (Zone 2D Sunken Aqueduct)
  const tidalGraphics = new Map<string, Graphics>();
  for (const lane of ACT2_TIDAL_LANES) {
    const base = new Graphics();
    base
      .roundRect(lane.xMin, lane.yCenter - lane.halfHeight, lane.xMax - lane.xMin, lane.halfHeight * 2, 10)
      .fill({ color: 0x173a47, alpha: 0.42 })
      .stroke({ color: 0x4ba8c2, width: 2, alpha: 0.45 });
    groundLayer.addChild(base);

    const dyn = new Graphics();
    groundLayer.addChild(dyn);
    tidalGraphics.set(lane.id, dyn);
  }

  const waterShimmer = new Graphics();
  groundLayer.addChild(waterShimmer);

  // Wooden Dry Pier Wharf Plaza
  const pier = new Graphics();
  pier
    .roundRect(DRY_PIER_POS.x - 190, DRY_PIER_POS.y - 120, 340, 240, 14)
    .fill({ color: 0x5c422c })
    .stroke({ color: 0x24170d, width: 4 });
  for (let px = DRY_PIER_POS.x - 170; px < DRY_PIER_POS.x + 140; px += 22) {
    pier.moveTo(px, DRY_PIER_POS.y - 116).lineTo(px, DRY_PIER_POS.y + 116).stroke({ color: 0x402c1b, width: 2 });
  }
  groundLayer.addChild(pier);

  // Zone signpost labels
  for (const z of ACT2_CLEARINGS) {
    const sign = new Text({
      text: `${z.name} · ${z.levelLabel}`,
      style: new TextStyle({
        fontFamily: 'Georgia, serif',
        fontSize: 14,
        fontWeight: 'bold',
        fill: z.id === 'belfry_approach' ? '#7ef5e3' : '#b7dced',
        dropShadow: { alpha: 0.85, blur: 3, distance: 1, color: '#071114' },
      }),
    });
    sign.anchor.set(0.5);
    sign.x = z.x;
    sign.y = z.y - z.radius + 46;
    sign.alpha = 0.86;
    groundLayer.addChild(sign);
  }

  // Glowing ruin sea-glass & bioluminescent reeds
  const flora = new Graphics();
  const glowCols = [0x6ff5dd, 0x85d7ff, 0xffe27a, 0x9b8cff];
  for (let i = 0; i < 210; i++) {
    const fx = 180 + rng() * (ACT2_WIDTH - 360);
    const fy = 160 + rng() * (NORTH_HEIGHT - 320);
    const col = glowCols[Math.floor(rng() * glowCols.length)];
    flora.circle(fx, fy, 2.5 + rng() * 2.5).fill({ color: col, alpha: 0.52 });
  }
  groundLayer.addChild(flora);

  // Solid marble ruin columns & Belfry wall pillars
  for (const obs of ACT2_OBSTACLES) {
    if (isFrontierProp(obs)) continue;
    const g = createMasonry(obs);
    g.x = obs.x;
    g.y = obs.y;
    g.zIndex = obs.y;
    entityLayer.addChild(g);
  }

  // Ruined Belfry wall: one block per row so the hero passes in front of and behind it correctly
  const southWallRng = createRng(26006);
  for (let y = 70; y < ACT2_HEIGHT; y += 74) {
    // The southern stretch draws from its own stream, so the scatter below stays where it was
    const wallRng = y < NORTH_HEIGHT ? rng : southWallRng;
    if (Math.abs(y - BELFRY_GATE_Y) < BELFRY_GATE_HALF_OPENING + 120) continue;
    const h = 96 + wallRng() * 34;
    const block = new Graphics();
    block.ellipse(0, 10, 46, 18).fill({ color: 0x071012, alpha: 0.5 });
    block.roundRect(-34, -h, 68, h + 12, 9).fill({ color: 0x4a5c61 }).stroke({ color: 0x1d2629, width: 4 });
    block.moveTo(-30, -h * 0.45).lineTo(30, -h * 0.45).moveTo(wallRng() * 30 - 15, -h * 0.45).lineTo(wallRng() * 30 - 15, 4);
    block.stroke({ color: 0x2b3a3e, width: 3, alpha: 0.8 });
    block.roundRect(-32, -h - 3, 64, 15, 7).fill({ color: 0x3b7a60, alpha: 0.85 });
    block.position.set(BELFRY_GATE_X, y);
    block.zIndex = y;
    entityLayer.addChild(block);
  }

  // Decorative background ruin arches & cypresses
  const ruinRng = createRng(26012);
  for (let i = 0; i < 110; i++) {
    const tx = 110 + rng() * (ACT2_WIDTH - 220);
    const ty = 110 + rng() * (NORTH_HEIGHT - 220);
    let tooClose = false;
    for (const z of ACT2_CLEARINGS) {
      if (Math.hypot(tx - z.x, ty - z.y) < z.radius - 10) {
        tooClose = true;
        break;
      }
    }
    if (tooClose || isOnFrontierRoad({ x: tx, y: ty }, 60)) continue;
    const sc = 0.85 + rng() * 0.45;
    const col = createNorthRuin({ x: tx, y: ty }, sc, ruinRng(), roads);
    if (!col) continue;
    col.x = tx;
    col.y = ty;
    col.zIndex = ty;
    entityLayer.addChild(col);
  }

  // Roadside Brass Lanterns
  const lanternGlows = new Map<string, Graphics>();
  for (const lan of roadLanterns) {
    const glow = new Graphics();
    glow.circle(0, 0, 64).fill({ color: 0x6ff5dd, alpha: 0.22 });
    glow.circle(0, 0, 26).fill({ color: 0xffe699, alpha: 0.34 });
    glow.x = lan.x;
    glow.y = lan.y;
    glow.visible = lan.lit;
    groundLayer.addChild(glow);
    lanternGlows.set(lan.id, glow);

    const post = new Graphics();
    post.ellipse(0, 6, 12, 5).fill({ color: 0x071012, alpha: 0.45 });
    post.roundRect(-4, -24, 8, 30, 2).fill({ color: 0x6e5c3e }).stroke({ color: 0x241d12, width: 2 });
    post.roundRect(-8, -36, 16, 14, 3).fill({ color: 0x9c7f49 }).stroke({ color: 0x241d12, width: 2 });
    post.circle(0, -29, 4.5).fill({ color: 0x7ef5e3 });
    post.x = lan.x;
    post.y = lan.y;
    post.zIndex = lan.y;
    entityLayer.addChild(post);
  }

  // 2 Interactive Brass Floodgate Wheels
  const floodgateLabels = new Map<string, Text>();
  for (const fg of ACT2_FLOODGATES) {
    const c = new Container();
    c.x = fg.x;
    c.y = fg.y;
    c.zIndex = fg.y;
    c.eventMode = 'static';
    c.cursor = 'pointer';
    c.on('pointerdown', (ev) => {
      if (ev.button === 0) callbacks.onClickFloodgate(fg.id);
    });
    const g = new Graphics();
    g.ellipse(0, 12, 28, 11).fill({ color: 0x081112, alpha: 0.5 });
    g.roundRect(-18, -16, 36, 26, 6).fill({ color: 0x4c595c }).stroke({ color: 0x1b2326, width: 3 });
    g.circle(0, -28, 22).stroke({ color: 0xd9a84e, width: 6 });
    g.moveTo(-20, -28).lineTo(20, -28).moveTo(0, -48).lineTo(0, -8).stroke({ color: 0xffe27a, width: 3.5 });
    const lbl = new Text({
      text: `⚙️ ${fg.label} [E]`,
      style: new TextStyle({
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: 11,
        fontWeight: 'bold',
        fill: '#ffe285',
        dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
      }),
    });
    lbl.anchor.set(0.5, 1);
    lbl.y = -56;
    c.addChild(g, lbl);
    entityLayer.addChild(c);
    floodgateLabels.set(fg.id, lbl);
  }

  // Drowned Causeway Waystone
  const waystoneGlow = new Graphics();
  waystoneGlow.circle(0, 0, 76).fill({ color: 0x6ff5dd, alpha: 0.24 });
  waystoneGlow.x = ACT2_WAYSTONE_POS.x;
  waystoneGlow.y = ACT2_WAYSTONE_POS.y;
  waystoneGlow.visible = false;
  groundLayer.addChild(waystoneGlow);

  const waystone = new Container();
  waystone.x = ACT2_WAYSTONE_POS.x;
  waystone.y = ACT2_WAYSTONE_POS.y;
  waystone.zIndex = ACT2_WAYSTONE_POS.y;
  const wsG = new Graphics();
  wsG.ellipse(0, 10, 28, 12).fill({ color: 0x071012, alpha: 0.5 });
  wsG.poly([0, -78, -22, -16, -16, 10, 16, 10, 22, -16]).fill({ color: 0x526970 }).stroke({ color: 0x1b2629, width: 3.5 });
  wsG.poly([0, -58, -9, -28, 0, -10, 9, -28]).fill({ color: 0x7ef5e3 });
  const waystoneLabel = new Text({
    text: '✦ Causeway Waystone (Walk near to light)',
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#9ef7e8',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  waystoneLabel.anchor.set(0.5, 1);
  waystoneLabel.y = -84;
  waystone.addChild(wsG, waystoneLabel);
  entityLayer.addChild(waystone);

  const waystones = LASTING_WAYSTONES.filter((w) => w.act === 2).map((w) => createWaystone(w, groundLayer, entityLayer));

  // 3-Bell Resonance Shrine (Moss-Choked Cloister)
  const shrine = new Container();
  shrine.x = BELL_SHRINE_POS.x;
  shrine.y = BELL_SHRINE_POS.y;
  shrine.zIndex = BELL_SHRINE_POS.y;
  const shG = new Graphics();
  shG.ellipse(0, 10, 32, 13).fill({ color: 0x071012, alpha: 0.5 });
  shG.roundRect(-24, -28, 48, 36, 8).fill({ color: 0x4b585c }).stroke({ color: 0x1a2226, width: 3 });
  shG.circle(0, -34, 14).fill({ color: 0xd9a84e }).stroke({ color: 0x261a0c, width: 2.5 });
  const shrineFlame = new Graphics();
  shrineFlame.y = -48;
  const shrineLabel = new Text({
    text: '🔔 3-Bell Resonance Shrine (Walk near for Ambush Loot!)',
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe285',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  shrineLabel.anchor.set(0.5, 1);
  shrineLabel.y = -58;
  shrine.addChild(shG, shrineFlame, shrineLabel);
  entityLayer.addChild(shrine);

  // Sealed Belfry Gate Barrier (blocks Sunken Belfry until 3 Bell Seals claimed!)
  const belfryGateBarrier = new Container();
  belfryGateBarrier.x = BELFRY_GATE_X;
  belfryGateBarrier.y = BELFRY_GATE_Y;
  belfryGateBarrier.zIndex = BELFRY_GATE_Y;
  belfryGateBarrier.eventMode = 'static';
  belfryGateBarrier.cursor = 'pointer';
  belfryGateBarrier.hitArea = new Rectangle(-46, -230, 92, 415);
  belfryGateBarrier.on('pointerdown', (ev) => {
    if (ev.button === 0) callbacks.onClickGate();
  });
  const bg = new Graphics();
  bg.roundRect(-12, -180, 24, 360, 8).fill({ color: 0x5cf2d6, alpha: 0.3 }).stroke({ color: 0xffe27a, width: 3.5, alpha: 0.9 });
  bg.circle(0, -70, 14).fill({ color: 0x182b30 }).stroke({ color: 0xffe27a, width: 3 });
  bg.circle(0, 0, 14).fill({ color: 0x182b30 }).stroke({ color: 0xffe27a, width: 3 });
  bg.circle(0, 70, 14).fill({ color: 0x182b30 }).stroke({ color: 0xffe27a, width: 3 });
  const gateText = new Text({
    text: '🔒 Sealed Belfry Gate',
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#9ef7e8',
      align: 'center',
      dropShadow: { alpha: 0.95, blur: 3, distance: 1, color: '#000' },
    }),
  });
  gateText.anchor.set(0.5, 1);
  gateText.y = -188;
  belfryGateBarrier.addChild(bg, gateText);
  entityLayer.addChild(belfryGateBarrier);

  // Dry Pier Campfire
  const campfireGlow = new Graphics();
  campfireGlow.circle(0, 0, 145).fill({ color: 0xffa63d, alpha: 0.16 });
  campfireGlow.circle(0, 0, 76).fill({ color: 0xffc66d, alpha: 0.24 });
  campfireGlow.x = DRY_PIER_POS.x;
  campfireGlow.y = DRY_PIER_POS.y;
  groundLayer.addChild(campfireGlow);

  const props = new Graphics();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    props.circle(Math.cos(a) * 24, Math.sin(a) * 16, 7).fill({ color: 0x6b6760 }).stroke({ color: 0x2e2a26, width: 2 });
  }
  props.roundRect(-14, -4, 28, 8, 3).fill({ color: 0x5c3a21 });
  props.x = DRY_PIER_POS.x;
  props.y = DRY_PIER_POS.y;
  props.zIndex = DRY_PIER_POS.y;
  entityLayer.addChild(props);

  const campfireFlame = new Graphics();
  campfireFlame.x = DRY_PIER_POS.x;
  campfireFlame.y = DRY_PIER_POS.y - 4;
  campfireFlame.zIndex = DRY_PIER_POS.y + 1;
  entityLayer.addChild(campfireFlame);

  // Lantern Skiff (Sail back to Act 1: Misty Pinewood!)
  const skiff = new Container();
  skiff.x = ACT2_SKIFF_POS.x;
  skiff.y = ACT2_SKIFF_POS.y;
  skiff.zIndex = ACT2_SKIFF_POS.y;
  skiff.eventMode = 'static';
  skiff.cursor = 'pointer';
  skiff.on('pointerdown', (ev) => {
    if (ev.button === 0) callbacks.onClickSkiff();
  });
  const skG = new Graphics();
  skG.ellipse(0, 8, 42, 18).fill({ color: 0x7c4f2b }).stroke({ color: 0x24160b, width: 3 });
  skG.ellipse(0, 5, 32, 11).fill({ color: 0x5c381c });
  skG.circle(26, -6, 7).fill({ color: 0xffe27a }).stroke({ color: 0x3b2810, width: 2 });
  const skLbl = new Text({
    text: '⛵ Lantern Skiff → Act 1 [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#9ef7e8',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  skLbl.anchor.set(0.5, 1);
  skLbl.y = -20;
  skiff.addChild(skG, skLbl);
  entityLayer.addChild(skiff);

  // Tinker-Smith Orin (Act 2 Hearth-Forging & Rune Socketing NPC!)
  const orinC = new Container();
  orinC.x = ORIN_NPC_POS.x;
  orinC.y = ORIN_NPC_POS.y;
  orinC.zIndex = ORIN_NPC_POS.y;
  orinC.eventMode = 'static';
  orinC.cursor = 'pointer';
  orinC.on('pointerdown', (ev) => {
    if (ev.button === 0) callbacks.onClickOrin();
  });
  const orinShadow = new Graphics().ellipse(0, 4, 22, 9).fill({ color: 0x071012, alpha: 0.45 });
  const orinSprite = orinTex ? new Sprite(orinTex) : new Graphics().circle(0, -34, 20).fill({ color: 0xd9a84e });
  if (orinSprite instanceof Sprite) {
    orinSprite.anchor.set(0.5, 0.92);
    orinSprite.scale.set(0.45);
  }
  const orinLbl = new Text({
    text: '⚒️ Tinker-Smith Orin [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffd980',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  orinLbl.anchor.set(0.5, 1);
  orinLbl.y = -104;
  orinC.addChild(orinShadow, orinSprite, orinLbl);
  addTalkBubble(orinC);
  entityLayer.addChild(orinC);

  // Kettle-Keeper Rowan at The Dry Pier
  const rowanC = new Container();
  rowanC.x = ACT2_ROWAN_POS.x;
  rowanC.y = ACT2_ROWAN_POS.y;
  rowanC.zIndex = ACT2_ROWAN_POS.y;
  rowanC.eventMode = 'static';
  rowanC.cursor = 'pointer';
  rowanC.on('pointerdown', (ev) => {
    if (ev.button === 0) callbacks.onClickRowan();
  });
  const rShadow = new Graphics().ellipse(0, 4, 22, 9).fill({ color: 0x071012, alpha: 0.45 });
  const rSprite = elderTex ? new Sprite(elderTex) : new Graphics().circle(0, -34, 20).fill({ color: 0xc9883a });
  if (rSprite instanceof Sprite) {
    rSprite.anchor.set(0.5, 0.92);
    rSprite.scale.set(0.42);
  }
  const rLbl = new Text({
    text: 'Kettle-Keeper Rowan [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe49e',
      dropShadow: { alpha: 0.85, blur: 2, distance: 1, color: '#000' },
    }),
  });
  rLbl.anchor.set(0.5, 1);
  rLbl.y = -104;
  rowanC.addChild(rShadow, rSprite, rLbl);
  addTalkBubble(rowanC);
  entityLayer.addChild(rowanC);

  // Shared 48-Slot Campfire Vault Chest at The Dry Pier
  const stashC = new Container();
  stashC.x = ACT2_STASH_POS.x;
  stashC.y = ACT2_STASH_POS.y;
  stashC.zIndex = ACT2_STASH_POS.y;
  stashC.eventMode = 'static';
  stashC.cursor = 'pointer';
  stashC.on('pointerdown', (ev) => {
    if (ev.button === 0) callbacks.onClickStash();
  });
  const stG = new Graphics();
  stG.circle(0, 0, 34).fill({ color: 0xffd56b, alpha: 0.16 });
  stG.ellipse(0, 12, 26, 10).fill({ color: 0x081012, alpha: 0.5 });
  stG.roundRect(-22, -16, 44, 26, 5).fill({ color: 0x6b3e1f }).stroke({ color: 0x24150c, width: 3 });
  stG.roundRect(-22, -22, 44, 11, 5).fill({ color: 0x8f562c }).stroke({ color: 0x24150c, width: 3 });
  stG.rect(-15, -22, 5, 32).fill({ color: 0xd9a84e });
  stG.rect(10, -22, 5, 32).fill({ color: 0xd9a84e });
  stG.roundRect(-5, -11, 10, 11, 2).fill({ color: 0xffe27a }).stroke({ color: 0x24150c, width: 2 });
  const stLbl = new Text({
    text: '📦 Campfire Vault [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe49e',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  stLbl.anchor.set(0.5, 1);
  stLbl.y = -28;
  stashC.addChild(stG, stLbl);
  entityLayer.addChild(stashC);

  const kettleHatch = createKettleHatchProp(KETTLE_HATCH_ACT2_POS, callbacks.kettleBestFloor, callbacks.onClickKettle);
  entityLayer.addChild(kettleHatch.container);

  const cottageGate = createCottageGateProp(COTTAGE_GATE_ACT2_POS, callbacks.gardenReadyCount ?? 0, () => callbacks.onClickCottage?.());
  entityLayer.addChild(cottageGate.container);

  // 5 Act 2 Dungeon & Belfry Archway Portals
  const portalRings: Graphics[] = [];
  for (const p of ACT2_PORTALS) {
    const { container, ring } = createPortalArchway(p, () => callbacks.onClickPortal(p));
    entityLayer.addChild(container);
    portalRings.push(ring);
  }

  return {
    campfireGlow,
    campfireFlame,
    waterShimmer,
    waystoneGlow,
    waystoneLabel,
    shrineFlame,
    shrineLabel,
    belfryGateBarrier,
    belfryGateLabel: gateText,
    lanternGlows,
    poolGraphics,
    floodgateLabels,
    tidalGraphics,
    portalRings,
    kettleHatchLabel: kettleHatch.label,
    cottageGateLabel: cottageGate.label,
    waystones,
    godray,
  };
}
