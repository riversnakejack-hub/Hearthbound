import { Container, Graphics, Rectangle, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { KETTLE_HATCH_ACT1_POS } from '../sim/deepKettle';
import { COTTAGE_GATE_ACT1_POS } from '../sim/housing';
import { OVERWORLD_PORTALS } from '../sim/dungeons';
import { createRng } from '../sim/rng';
import { GATE_REQUIRED_KILLS } from '../sim/quest';
import type { PortalDef, RoadLantern, Vec2 } from '../sim/types';
import { drawBoulder, drawForestFloor, drawPine, dressBanks, dressForest, wearTrails } from './act1Ground';
import { createPortalArchway } from './dungeonBuilder';
import { createCottageGateProp } from './housingRenderer';
import { createKettleHatchProp } from './kettleVisuals';
import { createMasonry, type RoadCurve } from './scenery';
import { buildSights } from './sightArt';
import { spoilsSight } from '../sim/sights';
import { buildSouthlands, isSouthlandProp, SOUTHLAND_TRAILS, type SouthlandVisuals } from './southlandsBuilder';
import {
  ACT1_BRIDGES,
  ACT1_CLEARINGS,
  ACT1_OBSTACLES,
  BRAZIER_SHRINE_POS,
  CAMPFIRE_POS,
  CREEK_CENTER_X,
  CREEK_HALF_WIDTH,
  ELDER_NPC_POS,
  SERPENT_GATE_X,
  SERPENT_GATE_Y,
  STASH_POS,
  WAYSTONE_POS,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from '../sim/world';
import { addTalkBubble } from './talkBubble';

export interface WorldDynamicVisuals {
  campfireGlow: Graphics;
  campfireFlame: Graphics;
  creekShimmer: Graphics;
  waystoneGlow: Graphics;
  waystoneLabel: Text;
  shrineFlame: Graphics;
  shrineLabel: Text;
  serpentGateBarrier: Container;
  serpentGateLabel: Text;
  lanternGlows: Map<string, Graphics>;
  portalRings: Graphics[];
  kettleHatchLabel: Text;
  cottageGateLabel: Text;
  southlands: SouthlandVisuals;
}

/** The woods down to here are scattered exactly as they were before the map grew south. */
const NORTH_WOODS_HEIGHT = 2200;

export function buildAct1World(
  groundLayer: Container,
  entityLayer: Container,
  roadLanterns: readonly RoadLantern[],
  elderTex: Texture | null,
  onClickRowan: () => void,
  onClickStash: () => void,
  onClickPortal: (portal: PortalDef) => void,
  onClickGate: () => void,
  onClickKettle: () => void,
  kettleBestFloor: number,
  onClickCottage?: () => void,
  gardenReadyCount = 0,
): WorldDynamicVisuals {
  const rng = createRng(16005);

  // Forest base
  const floor = new Graphics();
  floor.rect(0, 0, WORLD_WIDTH, WORLD_HEIGHT).fill({ color: 0x131f1a });
  groundLayer.addChild(floor);

  // Soft mossy clearings
  const clearingsG = new Graphics();
  for (const zone of ACT1_CLEARINGS) {
    clearingsG.circle(zone.x, zone.y, zone.radius + 90).fill({ color: 0x1b2e24, alpha: 0.72 });
    clearingsG.circle(zone.x, zone.y, zone.radius).fill({ color: zone.groundTint });
    clearingsG.circle(zone.x, zone.y, zone.radius * 0.56).fill({ color: 0x33533d, alpha: 0.34 });
  }
  groundLayer.addChild(clearingsG);
  drawForestFloor(groundLayer);

  // Winding dirt trails connecting Sanctuary -> Outskirts -> North Bridge -> Causeway -> Den
  // and Sanctuary -> Bramblewood -> South Bridge -> Causeway
  const trails = new Graphics();
  const trailPoints: Vec2[] = [];
  const roads: RoadCurve[] = [];
  const isOnTrail = (p: Vec2, margin: number) => trailPoints.some((t) => Math.hypot(t.x - p.x, t.y - p.y) < margin);
  const drawTrail = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, width = 62) => {
    roads.push({ from: { x: x1, y: y1 }, bend: { x: cx, y: cy }, to: { x: x2, y: y2 }, width });
    for (let t = 0; t <= 1; t += 0.04) {
      const u = 1 - t;
      trailPoints.push({ x: u * u * x1 + 2 * u * t * cx + t * t * x2, y: u * u * y1 + 2 * u * t * cy + t * t * y2 });
    }
    trails
      .moveTo(x1, y1)
      .quadraticCurveTo(cx, cy, x2, y2)
      .stroke({ color: 0x3d3529, width: width + 16, cap: 'round', alpha: 0.52 });
    trails
      .moveTo(x1, y1)
      .quadraticCurveTo(cx, cy, x2, y2)
      .stroke({ color: 0x524534, width, cap: 'round', alpha: 0.8 });
  };

  drawTrail(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 760, 820, 1140, 620, 62);
  drawTrail(1140, 620, 1620, 740, 2050, 800, 58);
  drawTrail(2050, 800, 2220, 920, 2330, 1100, 56);
  drawTrail(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 780, 1390, 1460, 1600, 62);
  drawTrail(1460, 1600, 1820, 1520, 2050, 1400, 58);
  drawTrail(2050, 1400, 2220, 1280, 2330, 1100, 56);
  drawTrail(2330, 1100, 2650, 1100, 2960, 1100, 64);
  for (const trail of SOUTHLAND_TRAILS) drawTrail(...trail);
  groundLayer.addChild(trails);
  wearTrails(groundLayer, roads);

  // Shimmering Whispering Creek flowing North -> South at x ≈ 2050
  const creek = new Graphics();
  const buildCreekPath = (g: Graphics, width: number, color: number, alpha = 1) => {
    g.moveTo(CREEK_CENTER_X, 0);
    for (let y = 0; y <= WORLD_HEIGHT; y += 60) {
      g.lineTo(CREEK_CENTER_X + Math.sin(y * 0.0045) * 28, y);
    }
    g.stroke({ color, width, cap: 'round', alpha });
  };
  buildCreekPath(creek, CREEK_HALF_WIDTH * 2 + 26, 0x3b4d3e, 0.7);
  buildCreekPath(creek, CREEK_HALF_WIDTH * 2, 0x24556e, 0.96);
  buildCreekPath(creek, CREEK_HALF_WIDTH * 1.15, 0x357894, 0.72);
  groundLayer.addChild(creek);
  dressBanks(groundLayer);
  dressForest(groundLayer, roads);

  const creekShimmer = new Graphics();
  groundLayer.addChild(creekShimmer);

  // Two Wooden/Stone Bridges spanning Whispering Creek
  const bridgesG = new Graphics();
  for (const b of ACT1_BRIDGES) {
    const bw = b.xMax - b.xMin;
    const bh = b.yMax - b.yMin;
    bridgesG
      .roundRect(b.xMin, b.yMin, bw, bh, 8)
      .fill({ color: 0x6b472b })
      .stroke({ color: 0x2b1a0e, width: 4 });
    // Wooden plank lines
    for (let px = b.xMin + 16; px < b.xMax - 8; px += 18) {
      bridgesG.moveTo(px, b.yMin + 4).lineTo(px, b.yMax - 4).stroke({ color: 0x452b17, width: 2 });
    }
    // Bridge railings
    bridgesG.roundRect(b.xMin - 4, b.yMin - 6, bw + 8, 11, 4).fill({ color: 0x855936 }).stroke({ color: 0x2b1a0e, width: 2.5 });
    bridgesG.roundRect(b.xMin - 4, b.yMax - 5, bw + 8, 11, 4).fill({ color: 0x855936 }).stroke({ color: 0x2b1a0e, width: 2.5 });
  }
  groundLayer.addChild(bridgesG);

  // Campfire stone plaza & cozy village green ring
  const plaza = new Graphics();
  plaza.circle(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 255).fill({ color: 0x3b4d38, alpha: 0.24 });
  plaza.circle(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 132).fill({ color: 0x3c3730, alpha: 0.78 });
  plaza.circle(CAMPFIRE_POS.x, CAMPFIRE_POS.y, 82).fill({ color: 0x2b2722, alpha: 0.88 });
  groundLayer.addChild(plaza);

  // Marcus De Rattlesnake's Ancient Stone Arena
  const bossZone = ACT1_CLEARINGS[4];
  const arena = new Graphics();
  arena
    .circle(bossZone.x, bossZone.y, 265)
    .fill({ color: 0x2d3026, alpha: 0.88 })
    .stroke({ color: 0x6b5a3c, width: 6, alpha: 0.78 });
  arena.circle(bossZone.x, bossZone.y, 192).stroke({ color: 0xc29248, width: 2.5, alpha: 0.42 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const lx = bossZone.x + Math.cos(a) * 256;
    const ly = bossZone.y + Math.sin(a) * 256;
    arena.circle(lx, ly, 16).fill({ color: 0x4b463c }).stroke({ color: 0x241f1a, width: 2 });
    arena.circle(lx, ly, 6).fill({ color: 0xffb74d, alpha: 0.88 });
  }
  groundLayer.addChild(arena);

  // Zone signpost labels
  for (const z of ACT1_CLEARINGS) {
    const sign = new Text({
      text: `${z.name} · ${z.levelLabel}`,
      style: new TextStyle({
        fontFamily: 'Georgia, serif',
        fontSize: 14,
        fontWeight: 'bold',
        fill: z.id === 'rattlesnake_den' ? '#f5b85b' : '#b7d4be',
        dropShadow: { alpha: 0.78, blur: 3, distance: 1, color: '#0a100c' },
      }),
    });
    sign.anchor.set(0.5);
    sign.x = z.x;
    sign.y = z.y - z.radius + 42;
    sign.alpha = 0.82;
    groundLayer.addChild(sign);
  }

  // Scattered wildflowers
  const flora = new Graphics();
  const flowerColors = [0xf7d87c, 0xf2a7c1, 0xa8e0ff, 0xe8f5cf];
  for (let i = 0; i < 180; i++) {
    const fx = 160 + rng() * (WORLD_WIDTH - 320);
    const fy = 140 + rng() * (NORTH_WOODS_HEIGHT - 280);
    if (Math.abs(fx - CREEK_CENTER_X) < 90) continue;
    const col = flowerColors[Math.floor(rng() * flowerColors.length)];
    flora.circle(fx, fy, 2.5 + rng() * 2).fill({ color: col, alpha: 0.62 });
  }
  groundLayer.addChild(flora);

  // Render Solid Collision Obstacles (boulders, pine walls, and Gate pillars matching ACT1_OBSTACLES!)
  for (const obs of ACT1_OBSTACLES) {
    if (isSouthlandProp(obs)) continue;
    const isGateWall = Math.abs(obs.x - SERPENT_GATE_X) < 10;
    const g = isGateWall ? createMasonry(obs, 0x6f6a5c, 0x4f8450) : new Graphics();
    // The pine ridge south of the camp, woodland boulders everywhere else
    if (!isGateWall && obs.y > 1050 && obs.y < 1200 && obs.x < 1600) drawPine(g, obs.radius / 42);
    else if (!isGateWall) drawBoulder(g, obs);
    g.x = obs.x;
    g.y = obs.y;
    g.zIndex = obs.y;
    entityLayer.addChild(g);
  }

  buildSights(1, groundLayer, entityLayer);

  // Decorative background pines outside trails & clearings
  for (let i = 0; i < 150; i++) {
    const tx = 80 + rng() * (WORLD_WIDTH - 160);
    const ty = 90 + rng() * (NORTH_WOODS_HEIGHT - 180);
    if (Math.abs(tx - CREEK_CENTER_X) < 110) continue;
    let tooClose = spoilsSight(1, { x: tx, y: ty }, 50);
    for (const z of ACT1_CLEARINGS) {
      if (Math.hypot(tx - z.x, ty - z.y) < z.radius - 18) {
        tooClose = true;
        break;
      }
    }
    if (Math.abs(ty - 1100) < 140 && tx > 2150 && tx < 3000) tooClose = true;
    if (tooClose) continue;

    const sc = 0.82 + rng() * 0.48;
    if (Math.abs(tx - SERPENT_GATE_X) < 85) continue;
    // The crown reaches well above the trunk, so both must clear the trail
    if (isOnTrail({ x: tx, y: ty }, 62) || isOnTrail({ x: tx, y: ty - 58 * sc }, 58)) continue;
    const tree = new Graphics();
    drawPine(tree, sc);
    tree.x = tx;
    tree.y = ty;
    tree.zIndex = ty;
    entityLayer.addChild(tree);
  }

  const southlands = buildSouthlands(groundLayer, entityLayer, isOnTrail, NORTH_WOODS_HEIGHT - 100);

  // Ignitable Roadside Stone Lanterns
  const lanternGlows = new Map<string, Graphics>();
  for (const lan of roadLanterns) {
    const glow = new Graphics();
    glow.circle(0, 0, 62).fill({ color: 0xffc35c, alpha: 0.22 });
    glow.circle(0, 0, 26).fill({ color: 0xffe699, alpha: 0.32 });
    glow.x = lan.x;
    glow.y = lan.y;
    glow.visible = lan.lit;
    groundLayer.addChild(glow);
    lanternGlows.set(lan.id, glow);

    const post = new Graphics();
    post.ellipse(0, 6, 12, 5).fill({ color: 0x0b120e, alpha: 0.45 });
    post.roundRect(-4, -22, 8, 28, 2).fill({ color: 0x5c574f }).stroke({ color: 0x24201c, width: 2 });
    post.roundRect(-8, -34, 16, 14, 3).fill({ color: 0x736c62 }).stroke({ color: 0x24201c, width: 2 });
    post.circle(0, -27, 4).fill({ color: 0xffd269 });
    post.x = lan.x;
    post.y = lan.y;
    post.zIndex = lan.y;
    entityLayer.addChild(post);
  }

  // Outskirts Waystone Monolith (Quest Step 1)
  const waystoneGlow = new Graphics();
  waystoneGlow.circle(0, 0, 74).fill({ color: 0x5cf2d6, alpha: 0.22 });
  waystoneGlow.x = WAYSTONE_POS.x;
  waystoneGlow.y = WAYSTONE_POS.y;
  waystoneGlow.visible = false;
  groundLayer.addChild(waystoneGlow);

  const waystone = new Container();
  waystone.x = WAYSTONE_POS.x;
  waystone.y = WAYSTONE_POS.y;
  waystone.zIndex = WAYSTONE_POS.y;
  const wsG = new Graphics();
  wsG.ellipse(0, 10, 28, 12).fill({ color: 0x0a130e, alpha: 0.5 });
  wsG.poly([0, -76, -22, -16, -16, 10, 16, 10, 22, -16]).fill({ color: 0x596662 }).stroke({ color: 0x222926, width: 3.5 });
  wsG.poly([0, -56, -8, -28, 0, -10, 8, -28]).fill({ color: 0x6ff5dd });
  const waystoneLabel = new Text({
    text: '✦ Outskirts Waystone (Walk near to light)',
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#9ef7e8',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  waystoneLabel.anchor.set(0.5, 1);
  waystoneLabel.y = -82;
  waystone.addChild(wsG, waystoneLabel);
  entityLayer.addChild(waystone);

  // Lantern Brazier Wave Shrine in Whispering Bramblewood
  const shrine = new Container();
  shrine.x = BRAZIER_SHRINE_POS.x;
  shrine.y = BRAZIER_SHRINE_POS.y;
  shrine.zIndex = BRAZIER_SHRINE_POS.y;
  const shG = new Graphics();
  shG.ellipse(0, 10, 30, 12).fill({ color: 0x0a130e, alpha: 0.5 });
  shG.roundRect(-22, -26, 44, 34, 8).fill({ color: 0x4d433b }).stroke({ color: 0x241d17, width: 3 });
  shG.ellipse(0, -26, 22, 9).fill({ color: 0x2b221c }).stroke({ color: 0xd19f52, width: 2 });
  const shrineFlame = new Graphics();
  shrineFlame.y = -30;
  const shrineLabel = new Text({
    text: '🔥 Lantern Brazier Shrine (Walk near for Wave Loot!)',
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffd980',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  shrineLabel.anchor.set(0.5, 1);
  shrineLabel.y = -52;
  shrine.addChild(shG, shrineFlame, shrineLabel);
  entityLayer.addChild(shrine);

  // Sealed Serpent Gate Barrier (blocks Marcus's Den until both Bramblewood Mini-Bosses fall!)
  const serpentGateBarrier = new Container();
  serpentGateBarrier.x = SERPENT_GATE_X;
  serpentGateBarrier.y = SERPENT_GATE_Y;
  serpentGateBarrier.zIndex = SERPENT_GATE_Y;
  serpentGateBarrier.eventMode = 'static';
  serpentGateBarrier.cursor = 'pointer';
  serpentGateBarrier.hitArea = new Rectangle(-46, -195, 92, 345);
  serpentGateBarrier.on('pointerdown', (ev) => {
    if (ev.button === 0) onClickGate();
  });
  const barrierG = new Graphics();
  barrierG.roundRect(-10, -145, 20, 290, 8).fill({ color: 0xff6b3d, alpha: 0.34 }).stroke({ color: 0xffd266, width: 3, alpha: 0.9 });
  barrierG.circle(0, -48, 14).fill({ color: 0x2c1b12 }).stroke({ color: 0xffcf5c, width: 3 });
  barrierG.circle(0, 48, 14).fill({ color: 0x2c1b12 }).stroke({ color: 0xffcf5c, width: 3 });
  const gateText = new Text({
    text: `🔒 Sealed Serpent Gate\n(2 Hearth Shards + ${GATE_REQUIRED_KILLS} foes)`,
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe082',
      align: 'center',
      dropShadow: { alpha: 0.95, blur: 3, distance: 1, color: '#000' },
    }),
  });
  gateText.anchor.set(0.5, 1);
  gateText.y = -152;
  serpentGateBarrier.addChild(barrierG, gateText);
  entityLayer.addChild(serpentGateBarrier);

  // Campfire Sanctuary centerpiece + Kettle-Keeper Elder NPC
  const campfireGlow = new Graphics();
  campfireGlow.circle(0, 0, 145).fill({ color: 0xffa63d, alpha: 0.14 });
  campfireGlow.circle(0, 0, 76).fill({ color: 0xffc66d, alpha: 0.22 });
  campfireGlow.x = CAMPFIRE_POS.x;
  campfireGlow.y = CAMPFIRE_POS.y;
  groundLayer.addChild(campfireGlow);

  const props = new Graphics();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    props
      .circle(Math.cos(ang) * 24, Math.sin(ang) * 16, 7)
      .fill({ color: 0x6b6760 })
      .stroke({ color: 0x2e2a26, width: 2 });
  }
  props.roundRect(-14, -4, 28, 8, 3).fill({ color: 0x5c3a21 });
  props.roundRect(-4, -10, 8, 20, 3).fill({ color: 0x4b2e19 });
  props.moveTo(-22, 6).lineTo(0, -38).lineTo(22, 6).stroke({ color: 0x5b4636, width: 3 });
  props.circle(0, -20, 8).fill({ color: 0x3b3532 }).stroke({ color: 0xd19f52, width: 1.5 });
  props.x = CAMPFIRE_POS.x;
  props.y = CAMPFIRE_POS.y;
  props.zIndex = CAMPFIRE_POS.y;
  entityLayer.addChild(props);

  const campfireFlame = new Graphics();
  campfireFlame.x = CAMPFIRE_POS.x;
  campfireFlame.y = CAMPFIRE_POS.y - 4;
  campfireFlame.zIndex = CAMPFIRE_POS.y + 1;
  entityLayer.addChild(campfireFlame);

  // Kettle-Keeper Elder NPC (Clickable & E-interactable!)
  const elderContainer = new Container();
  elderContainer.x = ELDER_NPC_POS.x;
  elderContainer.y = ELDER_NPC_POS.y;
  elderContainer.zIndex = ELDER_NPC_POS.y;
  elderContainer.eventMode = 'static';
  elderContainer.cursor = 'pointer';
  elderContainer.on('pointerdown', (ev) => {
    if (ev.button === 0) onClickRowan();
  });
  const elderShadow = new Graphics();
  elderShadow.ellipse(0, 4, 22, 9).fill({ color: 0x0b120e, alpha: 0.45 });
  const elderSprite = elderTex
    ? new Sprite(elderTex)
    : new Graphics().circle(0, -34, 20).fill({ color: 0xc9883a });
  if (elderSprite instanceof Sprite) {
    elderSprite.anchor.set(0.5, 0.92);
    elderSprite.scale.set(0.42);
  }
  const elderLabel = new Text({
    text: 'Kettle-Keeper Rowan [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe49e',
      dropShadow: { alpha: 0.85, blur: 2, distance: 1, color: '#000' },
    }),
  });
  elderLabel.anchor.set(0.5, 1);
  elderLabel.y = -104;
  elderContainer.addChild(elderShadow, elderSprite, elderLabel);
  addTalkBubble(elderContainer);
  entityLayer.addChild(elderContainer);

  // Town Stash Chest ("Campfire Vault" — 48-Slot Storage!)
  const stashContainer = new Container();
  stashContainer.x = STASH_POS.x;
  stashContainer.y = STASH_POS.y;
  stashContainer.zIndex = STASH_POS.y;
  stashContainer.eventMode = 'static';
  stashContainer.cursor = 'pointer';
  stashContainer.on('pointerdown', (ev) => {
    if (ev.button === 0) onClickStash();
  });
  const stashG = new Graphics();
  stashG.circle(0, 0, 34).fill({ color: 0xffd56b, alpha: 0.16 });
  stashG.ellipse(0, 12, 26, 10).fill({ color: 0x0b120e, alpha: 0.5 });
  stashG.roundRect(-22, -16, 44, 26, 5).fill({ color: 0x6b3e1f }).stroke({ color: 0x24150c, width: 3 });
  stashG.roundRect(-22, -22, 44, 11, 5).fill({ color: 0x8f562c }).stroke({ color: 0x24150c, width: 3 });
  // Iron & gold bands
  stashG.rect(-15, -22, 5, 32).fill({ color: 0xd9a84e });
  stashG.rect(10, -22, 5, 32).fill({ color: 0xd9a84e });
  stashG.roundRect(-5, -11, 10, 11, 2).fill({ color: 0xffe27a }).stroke({ color: 0x24150c, width: 2 });
  const stashLabel = new Text({
    text: '📦 Campfire Vault [E]',
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: '#ffe49e',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  stashLabel.anchor.set(0.5, 1);
  stashLabel.y = -28;
  stashContainer.addChild(stashG, stashLabel);
  entityLayer.addChild(stashContainer);

  const kettleHatch = createKettleHatchProp(KETTLE_HATCH_ACT1_POS, kettleBestFloor, onClickKettle);
  entityLayer.addChild(kettleHatch.container);

  const cottageGate = createCottageGateProp(COTTAGE_GATE_ACT1_POS, gardenReadyCount, () => onClickCottage?.());
  entityLayer.addChild(cottageGate.container);

  // Overworld Dungeon / Boss Sanctum Entrance Archways
  const portalRings: Graphics[] = [];
  for (const p of OVERWORLD_PORTALS) {
    const { container, ring } = createPortalArchway(p, () => onClickPortal(p));
    entityLayer.addChild(container);
    portalRings.push(ring);
  }

  return {
    campfireGlow,
    campfireFlame,
    creekShimmer,
    waystoneGlow,
    waystoneLabel,
    shrineFlame,
    shrineLabel,
    serpentGateBarrier,
    serpentGateLabel: gateText,
    lanternGlows,
    portalRings,
    kettleHatchLabel: kettleHatch.label,
    cottageGateLabel: cottageGate.label,
    southlands,
  };
}
