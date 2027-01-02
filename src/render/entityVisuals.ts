import { createHarborBuoyGraphic, createKrakenArmGraphic } from './act3Pieces';
import { Container, Graphics, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { getItemLook } from '../sim/relics';
import { ELITE_TRAITS } from '../data/wilds';
import type { GroundLootEntity, HerbNode, MobEntity } from '../sim/types';

export interface SpriteTextures {
  slimeTex: Texture | null;
  boarTex: Texture | null;
  wispTex: Texture | null;
  viperTex: Texture | null;
  matriarchTex: Texture | null;
  badgerTex: Texture | null;
  badgerKitTex: Texture | null;
  bearTex: Texture | null;
  bearAsleepTex: Texture | null;
  marcusTex: Texture | null;
  // Act 2 sprites (optional until loaded)
  mossGolemTex?: Texture | null;
  ruinSpriteTex?: Texture | null;
  bogToadTex?: Texture | null;
  lanternLeechTex?: Texture | null;
  tideClockTex?: Texture | null;
  clockworkMosskeeperTex?: Texture | null;
  mireFrogTex?: Texture | null;
  archivistVeyraTex?: Texture | null;
  dredgeCrabTex?: Texture | null;
  bellkeeperTex?: Texture | null;
  lanternThiefTex?: Texture | null;
  puffcapTex: Texture | null;
  owlTex: Texture | null;
  hedgehogTex: Texture | null;
  mouseTex: Texture | null;
  baronTex: Texture | null;
  teapotTex: Texture | null;
  mimicTex: Texture | null;
  mothTex: Texture | null;
  diverTex: Texture | null;
  pumpkinTex: Texture | null;
  admiralTex: Texture | null;
  gullTex: Texture | null;
  marchingTeapotTex?: Texture | null;
  turnipKnightTex?: Texture | null;
  bouncingCheeseTex?: Texture | null;
  sovereignKettleTex?: Texture | null;
  // Act 3
  coralCrabTex: Texture | null;
  tideJellyTex: Texture | null;
  driftShadeTex: Texture | null;
  saltGullTex: Texture | null;
  kelpAutomatonTex: Texture | null;
  clackclawTex: Texture | null;
  lighthouseWispTex: Texture | null;
  krakenTex: Texture | null;
  barnacleKingTex: Texture | null;
}

export interface MobVisualEntry {
  container: Container;
  sprite: Sprite | Graphics;
  shadow: Graphics;
  hpBarBg: Graphics;
  hpBarFill: Graphics;
  markRing: Graphics;
  label: Text;
  barW: number;
  barY: number;
  /** Whether the health bar has been drawn. After that it is only stretched. */
  barDrawn?: boolean;
  mound?: Graphics;
}

export function createChimePylonGraphic(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 8, 22, 9).fill({ color: 0x071012, alpha: 0.55 });
  g.circle(0, -34, 34).fill({ color: 0x6ff5dd, alpha: 0.16 });
  g.roundRect(-14, -18, 28, 24, 5).fill({ color: 0x6e5a36 }).stroke({ color: 0x241a0d, width: 2.5 });
  g.poly([0, -76, -15, -24, 0, -14, 15, -24]).fill({ color: 0x6ff5dd, alpha: 0.92 }).stroke({ color: 0xffe27a, width: 2.8 });
  g.circle(0, -44, 6).fill({ color: 0xfff5c2 });
  return g;
}

export function createTargetDummyGraphic(): Graphics {
  const d = new Graphics();
  d.roundRect(-5, -52, 10, 56, 3).fill({ color: 0x6b472b }).stroke({ color: 0x26170e, width: 2.5 });
  d.roundRect(-30, -44, 60, 10, 4).fill({ color: 0x7d5332 }).stroke({ color: 0x26170e, width: 2.5 });
  d.roundRect(-16, -54, 32, 34, 8).fill({ color: 0xd9b36c }).stroke({ color: 0x3b2a14, width: 2.5 });
  d.circle(0, -37, 11).fill({ color: 0xe6493e }).stroke({ color: 0xfff3d1, width: 2 });
  d.circle(0, -37, 4.5).fill({ color: 0xfff3d1 });
  d.circle(0, -68, 13).fill({ color: 0xc99f57 }).stroke({ color: 0x3b2a14, width: 2.5 });
  d.moveTo(-6, -80).lineTo(0, -89).lineTo(6, -80).stroke({ color: 0xe8c468, width: 3 });
  return d;
}

export function resolveMobTexture(mob: MobEntity, textures: SpriteTextures): Texture | null {
  switch (mob.kind) {
    case 'target_dummy':
      return null;
    case 'marcus_rattlesnake':
      return textures.marcusTex;
    case 'thornback_matriarch':
      return textures.matriarchTex;
    case 'grumble_bear':
      return mob.asleep ? textures.bearAsleepTex : textures.bearTex;
    case 'honey_badger':
      return textures.badgerTex;
    case 'admiral_pelican':
      return textures.admiralTex ?? textures.owlTex;
    case 'deck_gull':
      return textures.gullTex ?? textures.owlTex;
    case 'honey_badger_kit':
      return textures.badgerKitTex;
    case 'pine_viper':
    case 'rattling_hatchling':
      return textures.viperTex;
    case 'bramble_boar':
      return textures.boarTex;
    case 'lantern_wisp':
    case 'hollow_stalker':
    case 'chime_wisp':
      return textures.wispTex;
    case 'moss_golem':
      return textures.mossGolemTex ?? textures.slimeTex;
    case 'ruin_sprite':
      return textures.ruinSpriteTex ?? textures.wispTex;
    case 'amber_bog_toad':
      return textures.bogToadTex ?? textures.slimeTex;
    case 'lantern_leech':
      return textures.lanternLeechTex ?? textures.viperTex;
    case 'tide_clock_automaton':
      return textures.tideClockTex ?? textures.boarTex;
    case 'clockwork_mosskeeper':
      return textures.clockworkMosskeeperTex ?? textures.mossGolemTex ?? textures.slimeTex;
    case 'mire_lantern_frog':
      return textures.mireFrogTex ?? textures.bogToadTex ?? textures.slimeTex;
    case 'archivist_veyra':
    case 'veyra_illusion':
      return textures.archivistVeyraTex ?? textures.ruinSpriteTex ?? textures.wispTex;
    case 'gilded_dredge_crab':
      return textures.dredgeCrabTex ?? textures.boarTex;
    case 'bellkeeper_sentinel':
      return textures.bellkeeperTex ?? textures.clockworkMosskeeperTex ?? textures.marcusTex;
    case 'chime_pylon':
    case 'harbor_buoy':
    case 'kraken_tentacle':
      return null;
    case 'coral_hermit_crab':
      return textures.coralCrabTex ?? textures.boarTex;
    case 'tidepool_jelly':
      return textures.tideJellyTex ?? textures.slimeTex;
    case 'driftwood_shade':
      return textures.driftShadeTex ?? textures.wispTex;
    case 'saltglass_gull':
      return textures.saltGullTex ?? textures.gullTex;
    case 'kelp_automaton':
      return textures.kelpAutomatonTex ?? textures.boarTex;
    case 'captain_clackclaw':
      return textures.clackclawTex ?? textures.boarTex;
    case 'lighthouse_wisp':
      return textures.lighthouseWispTex ?? textures.wispTex;
    case 'tideglass_kraken':
      return textures.krakenTex ?? textures.slimeTex;
    case 'old_barnacle_king':
      return textures.barnacleKingTex ?? textures.boarTex;
    case 'lantern_thief':
      return textures.lanternThiefTex ?? textures.badgerKitTex;
    case 'spore_puffcap':
      return textures.puffcapTex ?? textures.slimeTex;
    case 'dusk_owl':
      return textures.owlTex ?? textures.wispTex;
    case 'thistle_hedgehog':
      return textures.hedgehogTex ?? textures.boarTex;
    case 'mill_mouse':
      return textures.mouseTex ?? textures.badgerKitTex;
    case 'mouse_baron':
      return textures.baronTex ?? textures.badgerTex;
    case 'chest_mimic':
      return textures.mimicTex ?? textures.slimeTex;
    case 'snapping_teapot':
      return textures.teapotTex ?? textures.slimeTex;
    case 'mirror_moth':
      return textures.mothTex ?? textures.wispTex;
    case 'diving_knight':
      return textures.diverTex ?? textures.boarTex;
    case 'prize_pumpkin':
      return textures.pumpkinTex ?? textures.slimeTex;
    case 'marching_teapot':
      return textures.marchingTeapotTex ?? textures.teapotTex ?? textures.slimeTex;
    case 'turnip_knight':
      return textures.turnipKnightTex ?? textures.diverTex ?? textures.boarTex;
    case 'bouncing_cheese':
      return textures.bouncingCheeseTex ?? textures.slimeTex;
    case 'sovereign_kettle':
      return textures.sovereignKettleTex ?? textures.teapotTex ?? textures.marcusTex;
    default:
      return textures.slimeTex;
  }
}

export function createHerbVisual(herb: HerbNode, onClick: () => void): Container {
  const c = new Container();
  c.x = herb.x;
  c.y = herb.y;
  c.visible = herb.available;
  c.eventMode = 'static';
  c.cursor = 'pointer';
  const g = new Graphics();
  g.ellipse(0, 6, 16, 7).fill({ color: 0x0a130e, alpha: 0.4 });
  g.circle(-7, -2, 8).fill({ color: 0x4ad67f }).stroke({ color: 0x1b3322, width: 2 });
  g.circle(7, -1, 7).fill({ color: 0x62e896 }).stroke({ color: 0x1b3322, width: 2 });
  g.circle(0, -9, 6).fill({ color: 0xffe478 }).stroke({ color: 0x3b2c12, width: 1.8 });
  c.addChild(g);
  c.on('pointerdown', (ev) => {
    if (ev.button === 0) onClick();
  });
  return c;
}

export function createMobVisualEntry(
  mob: MobEntity,
  textures: SpriteTextures,
  onSelect: () => void,
): MobVisualEntry {
  const isBoss = mob.tier === 'actboss';
  const shadow = new Graphics();
  shadow
    .ellipse(0, 0, isBoss ? 48 : mob.isElite ? 34 : 24, isBoss ? 19 : mob.isElite ? 14 : 10)
    .fill({ color: 0x0b120e, alpha: 0.48 });

  const container = new Container();
  container.eventMode = 'static';
  container.cursor = 'pointer';
  container.on('pointerdown', (ev) => {
    if (ev.button === 0) onSelect();
  });

  const tex = resolveMobTexture(mob, textures);
  let sprite: Sprite | Graphics;
  if (mob.kind === 'target_dummy') {
    sprite = createTargetDummyGraphic();
  } else if (mob.kind === 'chime_pylon') {
    sprite = createChimePylonGraphic();
  } else if (mob.kind === 'harbor_buoy') {
    sprite = createHarborBuoyGraphic();
  } else if (mob.kind === 'kraken_tentacle') {
    sprite = createKrakenArmGraphic();
  } else {
    sprite = tex
      ? new Sprite(tex)
      : new Graphics().circle(0, -28, isBoss ? 34 : 20).fill({ color: isBoss ? 0x6ca349 : 0x3ec48f });
  }

  if (sprite instanceof Sprite) {
    sprite.anchor.set(0.5, 0.92);
    sprite.scale.set(mob.scale);
  }

  const markRing = new Graphics();
  markRing.visible = false;

  const trait = mob.traits?.[0];
  if (trait) {
    // A pool of colour at its feet tells an elite apart from across the clearing
    const rx = mob.isElite ? 46 : 31;
    shadow
      .ellipse(0, 0, rx, rx * 0.42)
      .fill({ color: ELITE_TRAITS[trait].color, alpha: 0.2 })
      .stroke({ color: ELITE_TRAITS[trait].color, width: 2.2, alpha: 0.75 });
  }

  const barW = isBoss ? 118 : mob.isElite ? 82 : 58;
  const barY = mob.isDummy ? -96 : isBoss ? -182 : mob.isElite ? -148 : -114;
  const hpBarBg = new Graphics();
  if (!mob.isDummy) {
    hpBarBg.roundRect(-barW / 2, barY, barW, isBoss ? 9 : 7, 3).fill({ color: 0x181412, alpha: 0.88 });
  }

  const hpBarFill = new Graphics();
  const prefix = mob.isDummy ? '🎯 ' : mob.wanted ? '📌 WANTED: ' : isBoss ? '☠ ' : mob.isElite ? '★ ' : mob.heroicAffix || mob.wildRank === 'champion' ? '✦ ' : '';
  const label = new Text({
    text: `${prefix}${mob.name}`,
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: isBoss ? 14 : mob.isElite ? 12 : 11,
      fontWeight: 'bold',
      fill: mob.isDummy
        ? '#ffe999'
        : isBoss
          ? '#ffcf66'
          : mob.isElite
            ? '#f7c96d'
            : mob.wildRank === 'champion'
              ? '#9fd8ff'
              : mob.heroicAffix
              ? '#ffb87a'
              : '#dfead8',
      dropShadow: { alpha: 0.85, blur: 2, distance: 1, color: '#0b100d' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = barY - 4;

  container.addChild(markRing, sprite, hpBarBg, hpBarFill, label);
  return { container, sprite, shadow, hpBarBg, hpBarFill, markRing, label, barW, barY };
}

export function createGroundLootVisual(
  entity: GroundLootEntity,
  onPickup: () => void,
): { container: Container; beam: Graphics; better: Text } {
  const { item } = entity;
  const rarity = getItemLook(item);
  const container = new Container();
  container.x = entity.x;
  container.y = entity.y;
  container.eventMode = 'static';
  container.cursor = 'pointer';

  const beamHeight = item.rarity === 'epic' ? 122 : item.rarity === 'rare' ? 84 : item.rarity === 'uncommon' ? 56 : 36;
  const beam = new Graphics();
  beam.rect(-4, -beamHeight, 8, beamHeight).fill({ color: rarity.hex, alpha: item.rarity === 'epic' ? 0.58 : 0.34 });
  beam.ellipse(0, 0, 14, 6).fill({ color: rarity.hex, alpha: 0.42 });
  beam.circle(0, -6, 7).fill({ color: rarity.hex }).stroke({ color: 0x1b1410, width: 2 });

  const pillBg = new Graphics();
  const label = new Text({
    text: item.rarity === 'epic' ? `★ ${item.name}` : item.setId || item.spellPower ? `✦ ${item.name}` : item.name,
    style: new TextStyle({
      fontFamily: 'system-ui, -apple-system, sans-serif',
      fontSize: item.rarity === 'epic' ? 12 : 11,
      fontWeight: 'bold',
      fill: rarity.color,
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000000' },
    }),
  });
  label.anchor.set(0.5, 1);
  label.y = -18;
  const padX = 7;
  pillBg
    .roundRect(-label.width / 2 - padX, -35, label.width + padX * 2, 19, 5)
    .fill({ color: 0x16120f, alpha: 0.88 })
    .stroke({ color: rarity.hex, width: 1.2, alpha: 0.82 });

  /** Shown while the piece beats what is worn. */
  const better = new Text({
    text: '▲',
    style: new TextStyle({ fontFamily: 'system-ui, -apple-system, sans-serif', fontSize: 15, fontWeight: 'bold', fill: '#7dff9a', stroke: { color: '#12210f', width: 4 } }),
  });
  better.anchor.set(0.5);
  better.position.set(label.width / 2 + padX + 11, -26);
  better.visible = false;

  container.addChild(beam, pillBg, label, better);
  container.on('pointerdown', (ev) => {
    if (ev.button === 0) onPickup();
  });

  return { container, beam, better };
}
