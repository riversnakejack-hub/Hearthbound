import { useEffect, useRef } from 'react';
import { Application, Assets, Container, Graphics, Sprite, Text, TextStyle, Texture } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { ART_MANIFEST } from '../data/art-manifest';
import { CLASSES } from '../data/classes';
import { RARITY_META } from '../data/items';
import { getSpellsForClass, SPELL_MAP } from '../data/spells';
import {
  applyVenomStack,
  computeMarcusRattleSlamDamage,
  MARCUS_RATTLE_DURATION_SEC,
  MARCUS_RATTLE_RADIUS,
  stepVenomDebuff,
} from '../sim/boss';
import { resolveWorldPosition } from '../sim/collision';
import { GAMBLE_SLOT_COSTS, rollMysteryRelic, scaleMobForWorldTier, WORLD_TIERS } from '../sim/difficulty';
import { createMarcusHatchlings, INTERIOR_AREAS, resolveInteriorPosition } from '../sim/dungeons';
import { computeAct1QuestState } from '../sim/quest';
import {
  BAG_MAX_SLOTS,
  computeDpsMeterSnapshot,
  moveBagToStash,
  moveStashToBag,
  salvageNonUpgrades,
  sortGearItems,
  STASH_MAX_SLOTS,
  toggleItemLock,
  type DamageEvent,
} from '../sim/inventory';
import {
  advanceBounties,
  CAMP_UPGRADE_MAP,
  canBuyCampUpgrade,
  countClaimableBounties,
  getCampUpgradeCost,
  recordCodexEpic,
  recordCodexKill,
  replaceClaimedBounty,
} from '../sim/bounties';
import {
  applyHasteToCooldown,
  awardExperience,
  distance,
  getSpellRankSpec,
  getUnlockedSpellRank,
  GLOBAL_COOLDOWN_SEC,
  isWithinSpellRange,
  rollSpellEffect,
  selectNextTabTarget,
  xpForLevel,
} from '../sim/combat';
import {
  applyCampfireEnchant,
  ENCHANT_DUST_COST,
  generateSmartLootItem,
  getSalvageDustValue,
  shouldMobDropLoot,
} from '../sim/loot';
import { createRng } from '../sim/rng';
import { clearRpgState, createDefaultSaveState, loadRpgState, saveRpgState } from '../sim/save';
import { computeHeroStats, MAX_LANTERN_GLOW_STACKS } from '../sim/stats';
import { allocateTalentPoint, getUnspentTalentPoints } from '../sim/talents';
import type {
  AreaId,
  BossTelegraph,
  CampUpgradeId,
  ChestNode,
  ClassId,
  GearItem,
  GearSlot,
  GroundLootEntity,
  HerbNode,
  HeroHudSnapshot,
  MinimapBlip,
  MobEntity,
  PersistentRpgState,
  PoisonDebuff,
  PortalDef,
  SpellId,
  SpellMorphChoice,
  SpellMorphSlot,
  TalentId,
  TeaId,
  WorldTier,
} from '../sim/types';
import {
  BRAZIER_SHRINE_POS,
  CAMPFIRE_POS,
  CAMPFIRE_TEAS,
  createAct1RoadLanterns,
  createCursedChestAmbushMobs,
  createShrineWaveMobs,
  CREEK_CENTER_X,
  ELDER_NPC_POS,
  getSubZoneName,
  SERPENT_GATE_X,
  STASH_POS,
  WAYSTONE_POS,
  WORLD_HEIGHT,
} from '../sim/world';
import {
  createAllAreaStates,
  getAllRunMobs,
  getAreaBannerInfo,
  getAreaDimensions,
  type AreaRuntimeState,
  type AreasMap,
} from './areaRuntime';
import { buildInteriorArea, type InteriorVisuals } from './dungeonBuilder';
import { CozyWeatherOverlay } from './weather';
import { buildAct1World, type WorldDynamicVisuals } from './worldBuilder';

export interface GameBridge {
  castSpell: (spellId: SpellId) => void;
  tabTarget: () => void;
  useFlask: () => void;
  interact: () => void;
  brewTea: (teaId: TeaId) => void;
  switchClass: (classId: ClassId) => void;
  setWorldTier: (tier: WorldTier) => void;
  gambleSlot: (slot: GearSlot) => void;
  hearthstone: () => void;
  teleportWaystone: () => void;
  resetRun: () => void;
  claimBounty: (bountyId: string) => void;
  buyCampUpgrade: (upgradeId: CampUpgradeId) => void;
  equipFromBag: (itemId: string) => void;
  salvageItem: (itemId: string) => void;
  salvageJunk: () => void;
  salvageDowngrades: () => void;
  toggleLock: (itemId: string) => void;
  depositToStash: (itemId: string) => void;
  withdrawFromStash: (itemId: string) => void;
  sortStash: () => void;
  resetDpsMeter: () => void;
  enchantSlot: (slot: GearSlot) => void;
  allocateTalent: (talentId: TalentId) => void;
  resetTalents: () => void;
  selectMorph: (slot: SpellMorphSlot, choice: SpellMorphChoice) => void;
  resetSave: () => void;
}

interface HearthboundCanvasProps {
  onHudUpdate: (snapshot: HeroHudSnapshot) => void;
  bridgeRef: React.MutableRefObject<GameBridge | null>;
  onToggleDrawer: (drawer: 'character' | 'talents' | 'acts' | 'camp' | 'rowan' | 'stash' | null) => void;
}

const BAG_MAX = BAG_MAX_SLOTS;
const STASH_MAX = STASH_MAX_SLOTS;
const FLASK_MAX_CHARGES = 3;
const FLASK_KILLS_PER_CHARGE = 3;

interface ProjectileVfx {
  graphic: Graphics;
  x: number;
  y: number;
  vx?: number;
  vy?: number;
  lifeSec?: number;
  targetMobId?: string;
  targetHero?: boolean;
  speed: number;
  amount: number;
  isCrit: boolean;
  spellId?: SpellId;
  appliesVenom?: boolean;
  sourceName?: string;
}

interface MortarArcVfx {
  graphic: Graphics;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  age: number;
  duration: number;
  radius: number;
  amount: number;
  isCrit: boolean;
}

interface GroundHazardVfx {
  graphic: Graphics;
  x: number;
  y: number;
  radius: number;
  remainingSec: number;
  tickAccum: number;
  tickDamage: number;
}

interface BeamVfx {
  graphic: Graphics;
  age: number;
  duration: number;
}

interface RingVfx {
  graphic: Graphics;
  x: number;
  y: number;
  age: number;
  duration: number;
  maxRadius: number;
  color: number;
}

interface DustPuffVfx {
  graphic: Graphics;
  age: number;
  duration: number;
  vx: number;
  vy: number;
}

interface FloatingTextVfx {
  text: Text;
  age: number;
  duration: number;
  vy: number;
}

interface DelayedPulse {
  delay: number;
  x: number;
  y: number;
  radius: number;
  mult: number;
}

function pointToSegmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const abx = bx - ax;
  const aby = by - ay;
  const lenSq = abx * abx + aby * aby;
  if (lenSq < 0.0001) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (py - ay) * aby) / lenSq));
  return Math.hypot(px - (ax + t * abx), py - (ay + t * aby));
}

export function HearthboundCanvas({ onHudUpdate, bridgeRef, onToggleDrawer }: HearthboundCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const hudCallbackRef = useRef(onHudUpdate);
  const toggleDrawerRef = useRef(onToggleDrawer);
  hudCallbackRef.current = onHudUpdate;
  toggleDrawerRef.current = onToggleDrawer;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let cancelled = false;
    let app: Application | null = null;
    const cleanupListeners: Array<() => void> = [];

    async function boot() {
      if (!host) return;
      const pixiApp = new Application();
      await pixiApp.init({
        background: '#14201b',
        resizeTo: host,
        antialias: true,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
      });

      if (cancelled) {
        pixiApp.destroy(true);
        return;
      }

      app = pixiApp;
      host.innerHTML = '';
      host.appendChild(pixiApp.canvas);

      const loadSafe = async (url: string): Promise<Texture | null> => {
        try {
          return await Assets.load<Texture>(url);
        } catch {
          return null;
        }
      };

      const [wardenTex, pyroTex, knightTex, slimeTex, boarTex, wispTex, viperTex, matriarchTex, marcusTex, elderTex] =
        await Promise.all([
          loadSafe(ART_MANIFEST.sprites.heroWarden),
          loadSafe(ART_MANIFEST.sprites.heroPyromancer),
          loadSafe(ART_MANIFEST.sprites.heroKnight),
          loadSafe(ART_MANIFEST.sprites.mobMossSlime),
          loadSafe(ART_MANIFEST.sprites.mobBrambleBoar),
          loadSafe(ART_MANIFEST.sprites.mobLanternWisp),
          loadSafe(ART_MANIFEST.sprites.mobPineViper),
          loadSafe(ART_MANIFEST.sprites.mobThornbackMatriarch),
          loadSafe(ART_MANIFEST.sprites.bossMarcusRattlesnake),
          loadSafe(ART_MANIFEST.sprites.npcCampfireElder),
        ]);

      if (cancelled) return;

      const world = new Container();
      const groundLayer = new Container();
      const hazardLayer = new Container();
      const telegraphLayer = new Container();
      const shadowLayer = new Container();
      const interactLayer = new Container();
      const lootLayer = new Container();
      const entityLayer = new Container();
      const vfxLayer = new Container();

      world.addChild(
        groundLayer,
        hazardLayer,
        telegraphLayer,
        shadowLayer,
        interactLayer,
        lootLayer,
        entityLayer,
        vfxLayer,
      );

      const weather = new CozyWeatherOverlay(pixiApp.screen.width, pixiApp.screen.height);
      pixiApp.stage.addChild(world, weather.container);

      // Persistent RPG state
      let rpg: PersistentRpgState = loadRpgState();
      weather.setTea(rpg.activeTea);

      const rng = createRng((Date.now() & 0xffffff) ^ 16001);
      const roadLanterns = createAct1RoadLanterns();
      let areas: AreasMap = createAllAreaStates(rpg.level, rpg.worldTier, rng);
      let currentArea: AreaId = 'overworld';
      let activeArea: AreaRuntimeState = areas.overworld;
      let worldVisuals: WorldDynamicVisuals | null = null;
      let interiorVisuals: InteriorVisuals | null = null;

      let lootSeq = 1;
      let runClearRewarded = false;
      let waystoneLit = rpg.act1Completed;
      let gateUnsealNotified = rpg.act1Completed;
      let gateBlockToastCd = 0;
      let shrineState: 'idle' | 'wave1' | 'wave2' | 'done' = 'idle';
      let shrineWaveMobIds: string[] = [];
      let dustPuffAccum = 0;
      const sporeTrapBursted = new Map<string, number>();
      let damageLog: DamageEvent[] = [];

      const heroState = {
        x: CAMPFIRE_POS.x + 88,
        y: CAMPFIRE_POS.y + 18,
        hp: 160,
        flaskCharges: FLASK_MAX_CHARGES,
        flaskKillsTowardNext: 0,
        facing: 1,
        walkBob: 0,
        hopTimer: 0,
        hopCooldown: 0,
        castLunge: 0,
        hurtFlash: 0,
        ironbarkWardTimer: 0,
        screenShake: 0,
        campfireHealAccum: 0,
        lanternGlowStacks: 0,
        owlPeckCooldown: 2.5,
        poisonDebuff: null as PoisonDebuff | null,
        gcdRemaining: 0,
        gcdTotal: GLOBAL_COOLDOWN_SEC,
        cooldowns: {} as Partial<Record<SpellId, number>>,
        moveTarget: null as { x: number; y: number } | null,
        selectedMobId: null as string | null,
        recentLootBanner: null as { item: GearItem; timestamp: number } | null,
        areaBanner: null as { title: string; subtitle: string; timestamp: number } | null,
        lastGambledItem: null as GearItem | null,
        statusMessage:
          'Talk to Rowan (R/E) for World Tiers & Mystery Relics · Delve into 3 Act 1 Dungeons · Q Hearth Flask!' as
            | string
            | null,
        statusTimer: 6.0,
      };

      const camera = { x: heroState.x, y: heroState.y };

      const getStats = () =>
        computeHeroStats(
          rpg.level,
          rpg.classId,
          rpg.equipped,
          rpg.talents,
          heroState.lanternGlowStacks,
          rpg.activeTea,
          rpg.campUpgrades,
          rpg.codex,
          rpg.worldTier,
        );

      const getTierCfg = () => WORLD_TIERS[rpg.worldTier];
      heroState.hp = getStats().maxHp;
      const persist = () => saveRpgState(rpg);

      // Persistent hero & UI graphics (re-attached cleanly across area transitions)
      const moveMarker = new Graphics();
      moveMarker.visible = false;

      const targetRing = new Graphics();
      targetRing.visible = false;

      const heroShadow = new Graphics();
      heroShadow.ellipse(0, 0, 26, 11).fill({ color: 0x0b120e, alpha: 0.5 });

      const heroContainer = new Container();
      const getHeroTexture = (cid: ClassId) =>
        cid === 'ember_pyromancer'
          ? pyroTex ?? wardenTex
          : cid === 'ironbark_knight'
            ? knightTex ?? wardenTex
            : wardenTex;
      const initialTex = getHeroTexture(rpg.classId);
      const heroSprite = initialTex
        ? new Sprite(initialTex)
        : new Graphics().circle(0, -34, 24).fill({ color: 0x4ca66b }).stroke({ color: 0x261a14, width: 3 });

      if (heroSprite instanceof Sprite) {
        heroSprite.anchor.set(0.5, 0.92);
        heroSprite.scale.set(0.42);
      }
      heroContainer.addChild(heroSprite);

      // Orbiting Lantern Owl Companion
      const owlContainer = new Container();
      const owlG = new Graphics();
      owlG.circle(0, 0, 14).fill({ color: 0xffd56b, alpha: 0.22 });
      owlG.ellipse(0, 0, 11, 13).fill({ color: 0x8f6b47 }).stroke({ color: 0x261810, width: 2.2 });
      owlG.ellipse(0, 3, 7, 7).fill({ color: 0xf2dfc0 });
      owlG.circle(-4, -3, 3.2).fill({ color: 0xffe478 }).stroke({ color: 0x261810, width: 1.5 });
      owlG.circle(4, -3, 3.2).fill({ color: 0xffe478 }).stroke({ color: 0x261810, width: 1.5 });
      owlG.poly([0, -1, -2.5, 2.5, 2.5, 2.5]).fill({ color: 0xe89a38 });
      owlContainer.addChild(owlG);
      owlContainer.visible = false;

      // Active-area visual maps & transient VFX lists
      const herbVisuals = new Map<string, Container>();
      const chestVisuals = new Map<string, Container>();
      const mobVisuals = new Map<
        string,
        {
          container: Container;
          sprite: Sprite | Graphics;
          shadow: Graphics;
          hpBarBg: Graphics;
          hpBarFill: Graphics;
          markRing: Graphics;
          label: Text;
          barW: number;
          barY: number;
        }
      >();
      const groundLoots: Array<{ entity: GroundLootEntity; container: Container; beam: Graphics }> = [];
      const telegraphs: Array<{ data: BossTelegraph; graphic: Graphics }> = [];
      const delayedPulses: DelayedPulse[] = [];
      const projectiles: ProjectileVfx[] = [];
      const mortarArcs: MortarArcVfx[] = [];
      const groundHazards: GroundHazardVfx[] = [];
      const beams: BeamVfx[] = [];
      const rings: RingVfx[] = [];
      const dustPuffs: DustPuffVfx[] = [];
      const floatTexts: FloatingTextVfx[] = [];

      const isMobActiveForTea = (mob: MobEntity) => !mob.teaOnly || mob.teaOnly === rpg.activeTea;

      const getQuestState = () =>
        computeAct1QuestState({
          waystoneLit,
          mobs: getAllRunMobs(areas),
          act1AlreadyCompleted: rpg.act1Completed,
        });

      function setStatus(msg: string) {
        heroState.statusMessage = msg;
        heroState.statusTimer = 3.8;
      }

      function spawnFloatingText(x: number, y: number, textValue: string, color: string, isCrit: boolean) {
        const text = new Text({
          text: isCrit ? `${textValue}!` : textValue,
          style: new TextStyle({
            fontFamily: 'Georgia, serif',
            fontSize: isCrit ? 24 : 18,
            fontWeight: 'bold',
            fill: color,
            stroke: { color: '#1b120c', width: 4 },
          }),
        });
        text.anchor.set(0.5);
        text.x = x + (rng() - 0.5) * 20;
        text.y = y;
        vfxLayer.addChild(text);
        floatTexts.push({ text, age: 0, duration: 0.95, vy: isCrit ? -58 : -44 });
      }

      function spawnRing(x: number, y: number, maxRadius: number, color: number, duration = 0.42) {
        const graphic = new Graphics();
        vfxLayer.addChild(graphic);
        rings.push({ graphic, x, y, age: 0, duration, maxRadius, color });
      }

      function spawnDustPuff(x: number, y: number) {
        const g = new Graphics();
        g.circle(0, 0, 5 + rng() * 3).fill({ color: currentArea === 'overworld' ? 0xc2b28f : 0x7e8a7d, alpha: 0.35 });
        g.x = x + (rng() - 0.5) * 14;
        g.y = y + 2;
        shadowLayer.addChild(g);
        dustPuffs.push({
          graphic: g,
          age: 0,
          duration: 0.42,
          vx: (rng() - 0.5) * 18,
          vy: -14 - rng() * 10,
        });
      }

      function attachHerbVisual(herb: HerbNode) {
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
          if (ev.button === 0 && herb.available && distance(heroState, herb) < 130) {
            gatherHerb(herb.id);
          }
        });
        interactLayer.addChild(c);
        herbVisuals.set(herb.id, c);
      }

      function attachChestVisual(chest: ChestNode) {
        const c = new Container();
        c.x = chest.x;
        c.y = chest.y;
        c.visible = !chest.opened;
        c.eventMode = 'static';
        c.cursor = 'pointer';
        const g = new Graphics();
        if (chest.cursed) {
          g.circle(0, 0, 34).fill({ color: 0xb05cff, alpha: 0.24 });
        }
        g.ellipse(0, 10, 22, 9).fill({ color: 0x0b120e, alpha: 0.48 });
        g.roundRect(-18, -12, 36, 22, 4)
          .fill({ color: chest.cursed ? 0x4b295e : 0x7c4a26 })
          .stroke({ color: 0x26170e, width: 2.5 });
        g.roundRect(-18, -16, 36, 9, 4)
          .fill({ color: chest.cursed ? 0x6b3a87 : 0x995e31 })
          .stroke({ color: 0x26170e, width: 2.5 });
        g.roundRect(-4, -9, 8, 9, 2)
          .fill({ color: chest.cursed ? 0xd99eff : 0xf7c96d })
          .stroke({ color: 0x26170e, width: 1.8 });
        const lbl = new Text({
          text: chest.cursed ? '☠ Cursed Chest' : 'Cozy Chest',
          style: new TextStyle({
            fontFamily: 'system-ui, -apple-system, sans-serif',
            fontSize: 10,
            fontWeight: 'bold',
            fill: chest.cursed ? '#e2b5ff' : '#ffe285',
            dropShadow: { alpha: 0.85, blur: 2, distance: 1, color: '#000' },
          }),
        });
        lbl.anchor.set(0.5, 1);
        lbl.y = -21;
        c.addChild(g, lbl);
        c.on('pointerdown', (ev) => {
          if (ev.button === 0 && !chest.opened && distance(heroState, chest) < 140) {
            openChest(chest.id);
          }
        });
        interactLayer.addChild(c);
        chestVisuals.set(chest.id, c);
      }

      function attachMobVisual(mob: MobEntity) {
        const isBoss = mob.tier === 'actboss';
        const shadow = new Graphics();
        shadow
          .ellipse(0, 0, isBoss ? 48 : mob.isElite ? 34 : 24, isBoss ? 19 : mob.isElite ? 14 : 10)
          .fill({ color: 0x0b120e, alpha: 0.48 });
        shadowLayer.addChild(shadow);

        const container = new Container();
        container.eventMode = 'static';
        container.cursor = 'pointer';
        container.on('pointerdown', (ev) => {
          if (ev.button === 0 && mob.alive && isMobActiveForTea(mob)) {
            heroState.selectedMobId = mob.id;
            cozyAudio.playTargetSelect();
            pushHud();
          }
        });

        const tex =
          mob.kind === 'target_dummy'
            ? null
            : mob.kind === 'marcus_rattlesnake'
              ? marcusTex
              : mob.kind === 'thornback_matriarch'
                ? matriarchTex
                : mob.kind === 'pine_viper' || mob.kind === 'rattling_hatchling'
                  ? viperTex
                  : mob.kind === 'bramble_boar'
                    ? boarTex
                    : mob.kind === 'lantern_wisp' || mob.kind === 'hollow_stalker'
                      ? wispTex
                      : slimeTex;

        let sprite: Sprite | Graphics;
        if (mob.kind === 'target_dummy') {
          const d = new Graphics();
          // Wooden post + crossbeam
          d.roundRect(-5, -52, 10, 56, 3).fill({ color: 0x6b472b }).stroke({ color: 0x26170e, width: 2.5 });
          d.roundRect(-30, -44, 60, 10, 4).fill({ color: 0x7d5332 }).stroke({ color: 0x26170e, width: 2.5 });
          // Stuffed straw torso
          d.roundRect(-16, -54, 32, 34, 8).fill({ color: 0xd9b36c }).stroke({ color: 0x3b2a14, width: 2.5 });
          // Painted target bullseye
          d.circle(0, -37, 11).fill({ color: 0xe6493e }).stroke({ color: 0xfff3d1, width: 2 });
          d.circle(0, -37, 4.5).fill({ color: 0xfff3d1 });
          // Burlap head with straw tuft
          d.circle(0, -68, 13).fill({ color: 0xc99f57 }).stroke({ color: 0x3b2a14, width: 2.5 });
          d.moveTo(-6, -80).lineTo(0, -89).lineTo(6, -80).stroke({ color: 0xe8c468, width: 3 });
          sprite = d;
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

        const barW = isBoss ? 118 : mob.isElite ? 82 : 58;
        const barY = mob.isDummy ? -96 : isBoss ? -182 : mob.isElite ? -148 : -114;
        const hpBarBg = new Graphics();
        if (!mob.isDummy) {
          hpBarBg.roundRect(-barW / 2, barY, barW, isBoss ? 9 : 7, 3).fill({ color: 0x181412, alpha: 0.88 });
        }

        const hpBarFill = new Graphics();
        const prefix = mob.isDummy ? '🎯 ' : isBoss ? '☠ ' : mob.isElite ? '★ ' : mob.heroicAffix ? '✦ ' : '';
        const label = new Text({
          text: `${prefix}${mob.name}`,
          style: new TextStyle({
            fontFamily: 'Georgia, serif',
            fontSize: isBoss ? 14 : mob.isElite ? 12 : 11,
            fontWeight: 'bold',
            fill: mob.isDummy ? '#ffe999' : isBoss ? '#ffcf66' : mob.isElite ? '#f7c96d' : mob.heroicAffix ? '#ffb87a' : '#dfead8',
            dropShadow: { alpha: 0.85, blur: 2, distance: 1, color: '#0b100d' },
          }),
        });
        label.anchor.set(0.5, 1);
        label.y = barY - 4;

        container.addChild(markRing, sprite, hpBarBg, hpBarFill, label);
        entityLayer.addChild(container);
        mobVisuals.set(mob.id, { container, sprite, shadow, hpBarBg, hpBarFill, markRing, label, barW, barY });
      }

      function attachGroundLootVisual(entity: GroundLootEntity) {
        const { item } = entity;
        const rarity = RARITY_META[item.rarity];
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
          text: item.rarity === 'epic' ? `★ ${item.name}` : item.name,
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

        container.addChild(beam, pillBg, label);
        lootLayer.addChild(container);

        container.on('pointerdown', (ev) => {
          if (ev.button === 0) pickupGroundLoot(entity.id);
        });

        groundLoots.push({ entity, container, beam });
      }

      function clearLayerExcept(layer: Container, keep: Set<Container>) {
        const children = [...layer.children];
        for (const child of children) {
          layer.removeChild(child);
          if (!keep.has(child as Container)) {
            child.destroy({ children: true });
          }
        }
      }

      function enterArea(targetArea: AreaId, spawnX: number, spawnY: number, opts?: { silent?: boolean }) {
        cozyAudio.stopMarcusRattle();

        // Clear active transient combat arrays
        projectiles.length = 0;
        mortarArcs.length = 0;
        groundHazards.length = 0;
        beams.length = 0;
        rings.length = 0;
        dustPuffs.length = 0;
        floatTexts.length = 0;
        telegraphs.length = 0;
        delayedPulses.length = 0;
        groundLoots.length = 0;
        mobVisuals.clear();
        herbVisuals.clear();
        chestVisuals.clear();
        sporeTrapBursted.clear();

        // Preserve persistent hero graphics while wiping scene layers cleanly
        const keepSet = new Set<Container>([heroContainer, heroShadow, targetRing, moveMarker, owlContainer]);
        clearLayerExcept(groundLayer, keepSet);
        clearLayerExcept(hazardLayer, keepSet);
        clearLayerExcept(telegraphLayer, keepSet);
        clearLayerExcept(shadowLayer, keepSet);
        clearLayerExcept(interactLayer, keepSet);
        clearLayerExcept(lootLayer, keepSet);
        clearLayerExcept(entityLayer, keepSet);
        clearLayerExcept(vfxLayer, keepSet);

        // Re-attach persistent hero visuals
        shadowLayer.addChild(targetRing, heroShadow);
        entityLayer.addChild(heroContainer);
        vfxLayer.addChild(moveMarker, owlContainer);

        currentArea = targetArea;
        activeArea = areas[targetArea];
        worldVisuals = null;
        interiorVisuals = null;

        if (targetArea === 'overworld') {
          worldVisuals = buildAct1World(
            groundLayer,
            entityLayer,
            roadLanterns,
            elderTex,
            () => toggleDrawerRef.current('rowan'),
            () => toggleDrawerRef.current('stash'),
            (portal) => tryUsePortal(portal),
          );
          weather.container.visible = true;
        } else {
          interiorVisuals = buildInteriorArea(
            INTERIOR_AREAS[targetArea],
            groundLayer,
            entityLayer,
            (portal) => tryUsePortal(portal),
          );
          weather.container.visible = false;
        }

        // Re-attach persistent entities for the active area
        for (const herb of activeArea.herbs) attachHerbVisual(herb);
        for (const chest of activeArea.chests) attachChestVisual(chest);
        for (const mob of activeArea.mobs) attachMobVisual(mob);
        for (const loot of activeArea.groundLootEntities) attachGroundLootVisual(loot);

        heroState.x = spawnX;
        heroState.y = spawnY;
        heroState.moveTarget = null;
        heroState.selectedMobId = null;
        moveMarker.visible = false;
        camera.x = spawnX;
        camera.y = spawnY;

        if (!opts?.silent) {
          cozyAudio.playPortalEnter();
          heroState.areaBanner = { ...getAreaBannerInfo(targetArea), timestamp: Date.now() };
          spawnRing(heroState.x, heroState.y - 16, 86, targetArea === 'overworld' ? 0xffe082 : 0x7ef5e3, 0.5);
        }

        pushHud();
      }

      function tryUsePortal(portal: PortalDef, viaKey = false) {
        const quest = getQuestState();
        if (portal.requiresGateUnsealed && !quest.gateUnsealed) {
          cozyAudio.playTelegraphWarn();
          setStatus(
            `🔒 ${portal.label} is sealed! Claim both Hearth Shards in The Mossy Burrow & Thornback Hollow (${quest.miniBossesSlain}/2).`,
          );
          spawnRing(portal.x, portal.y, 70, 0xff6b42, 0.4);
          pushHud();
          return;
        }

        const dist = distance(heroState, portal);
        if (!viaKey && dist > 165) {
          heroState.moveTarget = { x: portal.x, y: portal.y + 18 };
          moveMarker.clear();
          moveMarker.circle(0, 0, 10).stroke({ color: 0x7ef5e3, width: 2, alpha: 0.9 });
          moveMarker.x = heroState.moveTarget.x;
          moveMarker.y = heroState.moveTarget.y;
          moveMarker.visible = true;
          setStatus(`Walking to ${portal.label}... (press E when near)`);
          pushHud();
          return;
        }

        enterArea(portal.targetArea, portal.targetX, portal.targetY);
      }

      function grantXp(xpGain: number) {
        const next = awardExperience(rpg.level, rpg.xp, xpGain);
        rpg.level = next.level;
        rpg.xp = next.xp;
        spawnFloatingText(heroState.x, heroState.y - 102, `+${xpGain} XP`, '#a7e3ff', false);
        if (next.leveledUp) {
          const newStats = getStats();
          heroState.hp = newStats.maxHp;
          heroState.flaskCharges = FLASK_MAX_CHARGES;
          spawnRing(heroState.x, heroState.y - 20, 128, 0xffe082, 0.75);
          spawnFloatingText(heroState.x, heroState.y - 128, `Level ${rpg.level}!`, '#ffe082', true);
          cozyAudio.playLevelUp();
          setStatus(`Level ${rpg.level}! +1 Talent Point (press N) & stronger spell ranks!`);
        }
      }

      function gatherHerb(herbId: string) {
        const herb = activeArea.herbs.find((h) => h.id === herbId);
        if (!herb || !herb.available) return;
        herb.available = false;
        const stats = getStats();
        const heal = Math.round(stats.maxHp * 0.22);
        heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
        rpg.hearthDust += 2;
        rpg.bounties = advanceBounties(rpg.bounties, 'gather_herbs', 1);
        cozyAudio.playHerbPick();
        spawnRing(herb.x, herb.y, 44, 0x6ef096, 0.35);
        spawnFloatingText(herb.x, herb.y - 26, `+${heal} HP · +2 Dust`, '#85f2a6', false);
        setStatus('Gathered Dewleaf Herb (+2 Hearth Dust & soothing heal)');
        persist();
        pushHud();
      }

      function openChest(chestId: string) {
        const chest = activeArea.chests.find((c) => c.id === chestId);
        if (!chest || chest.opened) return;
        chest.opened = true;
        const stats = getStats();
        const tierCfg = getTierCfg();
        const dustGain = chest.cursed ? 12 : 8;
        rpg.hearthDust += dustGain;
        rpg.bounties = advanceBounties(rpg.bounties, 'open_chest', 1);
        cozyAudio.playChestOpen();
        spawnRing(chest.x, chest.y, chest.cursed ? 95 : 68, chest.cursed ? 0xc97dff : 0xffd966, 0.48);
        spawnFloatingText(chest.x, chest.y - 32, `+${dustGain} Hearth Dust!`, chest.cursed ? '#e2b5ff' : '#ffe07a', true);

        if (chest.cursed) {
          const ambush = createCursedChestAmbushMobs(chest.x, chest.y).map((am) =>
            scaleMobForWorldTier(am, rpg.level, rpg.worldTier, rng),
          );
          for (const am of ambush) {
            activeArea.mobs.push(am);
            attachMobVisual(am);
            spawnRing(am.x, am.y, 46, 0xc97dff, 0.35);
          }
          cozyAudio.playTelegraphWarn();
          const epicOdds = Math.min(0.45, (0.16 + stats.magicFind * 0.12) * tierCfg.epicChanceMult);
          const forcedRarity = rng() < epicOdds ? 'epic' : 'rare';
          const item = generateSmartLootItem({
            itemLevel: Math.max(5, rpg.level + 1),
            classId: rpg.classId,
            tier: 'miniboss',
            magicFind: stats.magicFind,
            epicChanceMult: tierCfg.epicChanceMult,
            rng,
            idSeed: `cursed-${Date.now()}-${lootSeq++}`,
            forcedRarity,
            sourceLabel: '☠ Cursed Chest Vault',
          });
          spawnGroundLoot(item, chest.x, chest.y + 18);
          setStatus('☠ Cursed Chest sprung a Viper Ambush — guaranteed Rare/Epic loot dropped!');
        } else {
          const item = generateSmartLootItem({
            itemLevel: Math.max(2, rpg.level + 1),
            classId: rpg.classId,
            tier: 'miniboss',
            magicFind: stats.magicFind,
            epicChanceMult: tierCfg.epicChanceMult,
            rng,
            idSeed: `${Date.now()}-${lootSeq++}`,
            sourceLabel: 'Cozy Woodland Chest · Act 1',
          });
          spawnGroundLoot(item, chest.x, chest.y + 18);
          setStatus('Popped open a Cozy Woodland Chest!');
        }
        persist();
        pushHud();
      }

      function spawnGroundLoot(item: GearItem, x: number, y: number) {
        const rarity = RARITY_META[item.rarity];
        const entity: GroundLootEntity = {
          id: `loot-${lootSeq++}`,
          item,
          x: x + (rng() - 0.5) * 44,
          y: y + (rng() - 0.5) * 28,
          age: 0,
        };
        activeArea.groundLootEntities.push(entity);
        attachGroundLootVisual(entity);
        cozyAudio.playLootDrop(item.rarity);
        spawnRing(entity.x, entity.y, item.rarity === 'epic' ? 78 : 44, rarity.hex, 0.45);
      }

      function receiveItem(item: GearItem, x: number, y: number) {
        if (item.rarity === 'epic' && item.passiveId) {
          const { codex, isNew } = recordCodexEpic(rpg.codex, item.name);
          rpg.codex = codex;
          if (isNew) {
            setStatus(`★ NEW CODEX EPIC: ${item.name}! (+5% Permanent Magic Find!)`);
          }
        }

        if (!rpg.equipped[item.slot]) {
          rpg.equipped = { ...rpg.equipped, [item.slot]: item };
          setStatus(`Equipped ${item.name} (${RARITY_META[item.rarity].label})!`);
        } else if (rpg.bag.length < BAG_MAX) {
          rpg.bag = [item, ...rpg.bag];
          setStatus(`Looted ${item.name} — Press C to compare stats.`);
        } else {
          const dust = getSalvageDustValue(item);
          rpg.hearthDust += dust;
          setStatus(`Bag full — auto-salvaged ${item.name} → +${dust} Dust`);
        }

        heroState.recentLootBanner = { item, timestamp: Date.now() };
        cozyAudio.playLootPickup();
        spawnFloatingText(x, y - 24, `+${item.name}`, RARITY_META[item.rarity].color, item.rarity === 'epic');
        heroState.hp = Math.min(getStats().maxHp, heroState.hp);
        persist();
        pushHud();
      }

      function pickupGroundLoot(lootId: string) {
        const idx = groundLoots.findIndex((g) => g.entity.id === lootId);
        if (idx === -1) return;
        const entry = groundLoots[idx];
        const { item, x, y } = entry.entity;
        entry.container.destroy({ children: true });
        groundLoots.splice(idx, 1);
        const rawIdx = activeArea.groundLootEntities.findIndex((e) => e.id === lootId);
        if (rawIdx !== -1) activeArea.groundLootEntities.splice(rawIdx, 1);
        receiveItem(item, x, y);
      }

      function damageHero(rawAmount: number, sourceName: string, opts?: { isPoison?: boolean; bypassWard?: boolean }) {
        const stats = getStats();
        const boarMult = !opts?.bypassWard && stats.passives.has('boarhide_ward') ? 0.85 : 1.0;
        const classMit = !opts?.bypassWard ? stats.damageTakenMult : 1.0;
        const rallyMult = !opts?.bypassWard && heroState.ironbarkWardTimer > 0 ? 0.7 : 1.0;
        const amount = Math.max(2, Math.round(rawAmount * boarMult * classMit * rallyMult));
        heroState.hp = Math.max(0, heroState.hp - amount);
        heroState.hurtFlash = 0.2;
        if (!opts?.isPoison) cozyAudio.playHeroHurt();
        spawnFloatingText(
          heroState.x,
          heroState.y - 78,
          opts?.isPoison ? `☠ -${amount}` : `-${amount}`,
          opts?.isPoison ? '#89f062' : '#ff8a80',
          false,
        );

        if (heroState.hp <= 0) {
          cozyAudio.stopMarcusRattle();
          heroState.hp = stats.maxHp;
          heroState.flaskCharges = FLASK_MAX_CHARGES;
          heroState.flaskKillsTowardNext = 0;
          heroState.poisonDebuff = null;
          heroState.lanternGlowStacks = 0;
          for (const m of getAllRunMobs(areas)) {
            m.aggroTimer = 0;
            m.rattlingTimer = 0;
          }
          if (currentArea !== 'overworld') {
            enterArea('overworld', CAMPFIRE_POS.x + 80, CAMPFIRE_POS.y + 18, { silent: true });
          } else {
            heroState.x = CAMPFIRE_POS.x + 80;
            heroState.y = CAMPFIRE_POS.y + 18;
            heroState.moveTarget = null;
            moveMarker.visible = false;
            for (const t of telegraphs) t.graphic.destroy();
            telegraphs.length = 0;
          }
          spawnRing(heroState.x, heroState.y - 16, 96, 0xffd57a, 0.55);
          cozyAudio.playSpell('warmth_mend', false);
          setStatus(`Warmed back at the Campfire after ${sourceName} — Flask refilled & slain foes stay dead!`);
        }
        pushHud();
      }

      function spawnBossTelegraph(params: {
        mob: MobEntity;
        x: number;
        y: number;
        radius: number;
        duration: number;
        damage: number;
        maxHpPctDamage?: number;
        followSource?: boolean;
        isRattleEnrage?: boolean;
        label: string;
        color: number;
      }) {
        const graphic = new Graphics();
        telegraphLayer.addChild(graphic);
        if (params.isRattleEnrage) cozyAudio.playMarcusEnrageRattle(params.duration);
        else cozyAudio.playTelegraphWarn();
        telegraphs.push({
          data: {
            id: `tel-${Date.now()}-${Math.floor(rng() * 9999)}`,
            sourceMobId: params.mob.id,
            x: params.x,
            y: params.y,
            radius: params.radius,
            elapsed: 0,
            duration: params.duration,
            damage: params.damage,
            maxHpPctDamage: params.maxHpPctDamage,
            followSource: params.followSource,
            isRattleEnrage: params.isRattleEnrage,
            label: params.label,
            color: params.color,
          },
          graphic,
        });
      }

      function checkRunClear() {
        if (runClearRewarded) return;
        const allMobs = getAllRunMobs(areas).filter((m) => !m.isDummy && isMobActiveForTea(m));
        if (allMobs.length > 0 && allMobs.every((m) => !m.alive)) {
          runClearRewarded = true;
          rpg.runsCleared += 1;
          rpg.hearthDust += 30;
          rpg.bounties = advanceBounties(rpg.bounties, 'clear_run', 1);
          cozyAudio.playLevelUp();
          spawnRing(heroState.x, heroState.y - 20, 160, 0xffe27a, 0.75);
          spawnFloatingText(heroState.x, heroState.y - 135, '★ ACT 1 100% CLEARED! +30 Dust', '#ffe27a', true);
          const bonusItem = generateSmartLootItem({
            itemLevel: Math.max(4, rpg.level + 1),
            classId: rpg.classId,
            tier: 'actboss',
            magicFind: getStats().magicFind,
            epicChanceMult: getTierCfg().epicChanceMult,
            rng,
            idSeed: `clear-${Date.now()}-${lootSeq++}`,
            sourceLabel: 'Act 1 100% Clear Bounty',
          });
          spawnGroundLoot(bonusItem, heroState.x + 28, heroState.y);
          setStatus('★ 100% Act 1 + All 3 Dungeons Cleared! Click ↻ New Run whenever you want fresh foes!');
          persist();
        }
      }

      function applyDamageToMob(mob: MobEntity, rawAmount: number, isCrit: boolean, spellId?: SpellId, skipProc = false) {
        if (!mob.alive) return;
        const stats = getStats();
        const tierCfg = getTierCfg();
        const markMult = (mob.lanternMarkTimer ?? 0) > 0 ? 1.2 : 1.0;
        const amount = Math.max(1, Math.round(rawAmount * markMult));
        // Log hit into rolling Live DPS Meter
        const hitNow = Date.now();
        if (damageLog.length > 0 && hitNow - damageLog[damageLog.length - 1].timestampMs > 6000) {
          damageLog = [];
        }
        damageLog.push({ timestampMs: hitNow, amount });
        if (damageLog.length > 240) damageLog.shift();

        if (mob.isDummy) {
          mob.hp = mob.maxHp;
          mob.hitFlash = 0.24;
          if (isCrit) heroState.screenShake = Math.max(heroState.screenShake, 3.5);
          spawnFloatingText(mob.x, mob.y - 78, `${amount}`, isCrit ? '#ffd452' : '#fff2d6', isCrit);
          if (!skipProc && spellId === 'hearthbolt' && isCrit && stats.passives.has('lantern_siphon')) {
            heroState.hp = Math.min(stats.maxHp, heroState.hp + 10);
          }
          if (!skipProc && isCrit && stats.passives.has('rattle_shockwave')) {
            spawnRing(mob.x, mob.y - 20, 125, 0xffe066, 0.32);
          }
          return;
        }

        mob.hp = Math.max(0, mob.hp - amount);
        mob.hitFlash = 0.16;
        mob.aggroTimer = 9.0;

        // Pack-Link Aggro: alerting a mob pulls nearby packmates within 185px!
        if (!skipProc) {
          for (const buddy of activeArea.mobs) {
            if (
              buddy.alive &&
              isMobActiveForTea(buddy) &&
              buddy.id !== mob.id &&
              buddy.aggroTimer <= 0 &&
              distance(mob, buddy) <= 185
            ) {
              buddy.aggroTimer = 8.5;
            }
          }
        }

        // Marcus De Rattlesnake Phase 2 Enrage at <50% HP -> spawns 2 Rattling Hatchlings!
        if (mob.kind === 'marcus_rattlesnake' && mob.alive && !mob.phase2Triggered && mob.hp > 0 && mob.hp <= mob.maxHp * 0.5) {
          mob.phase2Triggered = true;
          mob.specialCooldown = Math.min(mob.specialCooldown, 1.8);
          const hatchlings = createMarcusHatchlings(mob.x, mob.y, mob.level).map((h) =>
            scaleMobForWorldTier(h, rpg.level, rpg.worldTier, rng),
          );
          for (const h of hatchlings) {
            activeArea.mobs.push(h);
            attachMobVisual(h);
            spawnRing(h.x, h.y, 48, 0x89f062, 0.35);
          }
          spawnRing(mob.x, mob.y - 20, 145, 0xff5a3d, 0.55);
          spawnFloatingText(mob.x, mob.y - 145, 'PHASE 2: HATCHLINGS!', '#ffcf5c', true);
          cozyAudio.playGateUnseal();
          setStatus('🐍 PHASE 2! Marcus summons Rattling Hatchlings, Twin Venom Spit & Faster Rattles!');
        }
        if (isCrit) heroState.screenShake = Math.max(heroState.screenShake, 4.5);

        const dx = mob.x - heroState.x;
        const dy = mob.y - heroState.y;
        const len = Math.hypot(dx, dy) || 1;
        const kbMult = mob.tier === 'actboss' ? 0.22 : 1.0;
        mob.knockVx = (dx / len) * (isCrit ? 160 : 100) * kbMult;
        mob.knockVy = (dy / len) * (isCrit ? 160 : 100) * kbMult;

        spawnFloatingText(
          mob.x,
          mob.y - (mob.tier === 'actboss' ? 105 : 68),
          `${amount}`,
          isCrit ? '#ffd452' : (mob.lanternMarkTimer ?? 0) > 0 ? '#9cf7e6' : '#fff2d6',
          isCrit,
        );

        if (!skipProc) {
          if (spellId === 'hearthbolt' && isCrit && stats.passives.has('lantern_siphon')) {
            heroState.hp = Math.min(stats.maxHp, heroState.hp + 10);
            spawnFloatingText(heroState.x, heroState.y - 84, '+10', '#85f2a6', false);
          }
          if (
            (spellId === 'ember_strike' || spellId === 'hearthbolt' || spellId === 'cinder_dart' || spellId === 'oak_cleave') &&
            stats.passives.has('venom_fang')
          ) {
            mob.poisonBurnTimer = 4.0;
            mob.poisonBurnTick = 0.9;
          }
          if (isCrit && stats.passives.has('rattle_shockwave')) {
            spawnRing(mob.x, mob.y - 20, 125, 0xffe066, 0.32);
            const shockDmg = Math.max(4, Math.round(amount * 0.35));
            for (const other of activeArea.mobs) {
              if (other.alive && isMobActiveForTea(other) && other.id !== mob.id && distance(mob, other) <= 125) {
                applyDamageToMob(other, shockDmg, false, undefined, true);
              }
            }
          }
        }

        if (mob.hp <= 0) {
          mob.alive = false;
          mob.aggroTimer = 0;
          mob.lanternMarkTimer = 0;
          if (mob.kind === 'marcus_rattlesnake') {
            mob.rattlingTimer = 0;
            cozyAudio.stopMarcusRattle();
            for (let i = telegraphs.length - 1; i >= 0; i--) {
              if (telegraphs[i].data.sourceMobId === mob.id) {
                telegraphs[i].graphic.destroy();
                telegraphs.splice(i, 1);
              }
            }
          }

          spawnRing(mob.x, mob.y - 20, mob.tier === 'actboss' ? 120 : mob.isElite ? 78 : 56, 0xf7c96d, 0.55);
          cozyAudio.playDefeatChime();

          rpg.totalKills += 1;
          rpg.codex = recordCodexKill(rpg.codex, mob.kind);
          rpg.bounties = advanceBounties(rpg.bounties, 'slay_mobs', 1);
          if (mob.tier === 'miniboss') rpg.bounties = advanceBounties(rpg.bounties, 'defeat_miniboss', 1);
          if (mob.kind === 'marcus_rattlesnake') rpg.bounties = advanceBounties(rpg.bounties, 'defeat_marcus', 1);
          if (mob.isElite) rpg.bossKills += 1;
          heroState.lanternGlowStacks = Math.min(MAX_LANTERN_GLOW_STACKS, heroState.lanternGlowStacks + 1);

          // Refill Q Hearth Flask every 3 kills
          if (heroState.flaskCharges < FLASK_MAX_CHARGES) {
            heroState.flaskKillsTowardNext += 1;
            if (heroState.flaskKillsTowardNext >= FLASK_KILLS_PER_CHARGE) {
              heroState.flaskKillsTowardNext = 0;
              heroState.flaskCharges = Math.min(FLASK_MAX_CHARGES, heroState.flaskCharges + 1);
              spawnFloatingText(heroState.x, heroState.y - 118, '+1 🧪 Flask Charge', '#7ef5e3', false);
            }
          }

          const xpBonusMult = 1 + stats.xpBonusPct;
          const baseXp = mob.tier === 'actboss' ? 165 : mob.isElite ? 68 : mob.level * 18 + 10;
          grantXp(Math.round(baseXp * xpBonusMult));

          if (mob.tier === 'actboss') {
            rpg.act1Completed = true;
            setStatus('🐍 Victory! Marcus De Rattlesnake silenced — Act 1 Complete & Act 2 Unlocked!');
            rpg.hearthDust += 55;
          }

          // Check if both Dungeon Mini-Bosses just fell -> unseal Serpent Gate!
          const postQuest = getQuestState();
          if (postQuest.gateUnsealed && !gateUnsealNotified) {
            gateUnsealNotified = true;
            rpg.hearthDust += 25;
            cozyAudio.playGateUnseal();
            spawnRing(heroState.x, heroState.y, 145, 0xffd56b, 0.7);
            spawnFloatingText(heroState.x, heroState.y - 115, '🔓 Serpent Gate Unsealed! +25 Dust', '#ffe27a', true);
            setStatus('🔓 Both Hearth Shards claimed! Return to Misty Pinewood to enter Marcus’s Sunken Sanctum!');
          }

          // Advance Lantern Brazier Wave Shrine in Overworld
          if (currentArea === 'overworld' && (shrineState === 'wave1' || shrineState === 'wave2') && shrineWaveMobIds.includes(mob.id)) {
            const remaining = shrineWaveMobIds.filter((id) => activeArea.mobs.find((m) => m.id === id)?.alive);
            if (remaining.length === 0) {
              if (shrineState === 'wave1') {
                shrineState = 'wave2';
                const w2 = createShrineWaveMobs(2).map((wm) =>
                  scaleMobForWorldTier(wm, rpg.level, rpg.worldTier, rng),
                );
                shrineWaveMobIds = w2.map((m) => m.id);
                for (const wm of w2) {
                  activeArea.mobs.push(wm);
                  attachMobVisual(wm);
                  spawnRing(wm.x, wm.y, 48, 0xff9a3d, 0.35);
                }
                cozyAudio.playTelegraphWarn();
                setStatus('🔥 Lantern Brazier Wave 2 / 2 incoming!');
              } else {
                shrineState = 'done';
                shrineWaveMobIds = [];
                rpg.hearthDust += 15;
                cozyAudio.playChestOpen();
                spawnRing(BRAZIER_SHRINE_POS.x, BRAZIER_SHRINE_POS.y, 120, 0xffe27a, 0.65);
                spawnFloatingText(BRAZIER_SHRINE_POS.x, BRAZIER_SHRINE_POS.y - 60, '🔥 SHRINE CLEARED! +15 Dust', '#ffe27a', true);
                for (let k = 0; k < 2; k++) {
                  const loot = generateSmartLootItem({
                    itemLevel: Math.max(4, rpg.level + 1),
                    classId: rpg.classId,
                    tier: 'miniboss',
                    magicFind: getStats().magicFind + 0.2,
                    epicChanceMult: tierCfg.epicChanceMult,
                    rng,
                    idSeed: `shrine-${Date.now()}-${lootSeq++}`,
                    sourceLabel: 'Lantern Brazier Shrine Fountain',
                  });
                  spawnGroundLoot(loot, BRAZIER_SHRINE_POS.x + (k === 0 ? -36 : 36), BRAZIER_SHRINE_POS.y + 30);
                }
                setStatus('🔥 Lantern Brazier Shrine conquered — Rare+ Loot Fountain dropped!');
              }
            }
          }

          // Smart-Loot Drop Roll (Marcus drops 2 guaranteed items!)
          const dropCount = mob.tier === 'actboss' ? 2 : 1;
          for (let d = 0; d < dropCount; d++) {
            if (shouldMobDropLoot(mob.tier, stats.magicFind, rng)) {
              const dropped = generateSmartLootItem({
                itemLevel: Math.max(1, mob.level),
                classId: rpg.classId,
                tier: mob.tier,
                magicFind: stats.magicFind,
                epicChanceMult: tierCfg.epicChanceMult,
                rng,
                idSeed: `${Date.now()}-${lootSeq++}`,
                sourceLabel:
                  mob.tier === 'actboss'
                    ? `☠ ${mob.name} (Act 1 Boss)`
                    : mob.isElite
                      ? `★ ${mob.name} (Act 1 Mini-Boss)`
                      : `${mob.name} · Act 1`,
              });
              spawnGroundLoot(dropped, mob.x, mob.y);
            }
          }

          if (heroState.selectedMobId === mob.id) {
            heroState.selectedMobId = selectNextTabTarget(heroState, activeArea.mobs.filter(isMobActiveForTea), null);
          }

          checkRunClear();
          persist();
        }
      }

      function useFlask() {
        const stats = getStats();
        if (heroState.flaskCharges <= 0) {
          setStatus(`🧪 Hearth Flask empty — slay ${FLASK_KILLS_PER_CHARGE - heroState.flaskKillsTowardNext} more foes or visit Campfire!`);
          pushHud();
          return;
        }
        if (heroState.hp >= stats.maxHp && !heroState.poisonDebuff) {
          setStatus('🧪 Health is already full!');
          pushHud();
          return;
        }

        heroState.flaskCharges -= 1;
        const heal = Math.max(18, Math.round(stats.maxHp * 0.35));
        heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
        if (heroState.poisonDebuff) {
          if (heroState.poisonDebuff.stacks > 1) {
            heroState.poisonDebuff = { ...heroState.poisonDebuff, stacks: heroState.poisonDebuff.stacks - 1 };
          } else {
            heroState.poisonDebuff = null;
          }
          spawnFloatingText(heroState.x, heroState.y - 108, 'Venom Cleansed!', '#b8ffcf', false);
        }
        cozyAudio.playFlaskSip();
        spawnRing(heroState.x, heroState.y - 16, 72, 0x6ef096, 0.44);
        spawnFloatingText(heroState.x, heroState.y - 84, `🧪 +${heal}`, '#85f2a6', true);
        pushHud();
      }

      function findNearestInteractable(): HeroHudSnapshot['interactPrompt'] {
        if (currentArea === 'overworld') {
          const dRowan = distance(heroState, ELDER_NPC_POS);
          const dStash = distance(heroState, STASH_POS);
          if (dStash < 115 && dStash <= dRowan) {
            return {
              keyLabel: 'E',
              title: 'Campfire Vault (Stash)',
              subtitle: `Store & withdraw gear (${rpg.stash.length}/${STASH_MAX})`,
              kind: 'stash',
            };
          }
          if (dRowan < 115) {
            return {
              keyLabel: 'E',
              title: 'Kettle-Keeper Rowan',
              subtitle: 'Mystery Relic Gamble & World Tiers',
              kind: 'rowan',
            };
          }
        }
        let bestPortal: PortalDef | null = null;
        let bestDist = 115;
        for (const p of activeArea.portals) {
          const d = distance(heroState, p);
          if (d < bestDist) {
            bestDist = d;
            bestPortal = p;
          }
        }
        if (bestPortal) {
          const locked = Boolean(bestPortal.requiresGateUnsealed && !getQuestState().gateUnsealed);
          return {
            keyLabel: 'E',
            title: bestPortal.label,
            subtitle: locked ? '🔒 Sealed — Claim 2 Hearth Shards first' : bestPortal.subtitle,
            kind: 'portal',
            portalId: bestPortal.id,
          };
        }
        return null;
      }

      function interact() {
        const prompt = findNearestInteractable();
        if (!prompt) return;
        if (prompt.kind === 'rowan') {
          toggleDrawerRef.current('rowan');
          return;
        }
        if (prompt.kind === 'stash') {
          toggleDrawerRef.current('stash');
          return;
        }
        if (prompt.kind === 'portal' && prompt.portalId) {
          const p = activeArea.portals.find((item) => item.id === prompt.portalId);
          if (p) tryUsePortal(p, true);
        }
      }

      function castSpell(spellId: SpellId) {
        const spell = SPELL_MAP[spellId];
        if (!spell) return;
        if (heroState.gcdRemaining > 0.01) return;
        if ((heroState.cooldowns[spellId] ?? 0) > 0.01) {
          setStatus(`${spell.name} is recharging...`);
          pushHud();
          return;
        }

        const stats = getStats();
        const rank = getUnlockedSpellRank(rpg.level);
        const spec = getSpellRankSpec(spell, rank);
        const morphsActive = rpg.level >= 3;
        const m2 = morphsActive ? rpg.spellMorphs.slot2 : undefined;
        const m3 = morphsActive ? rpg.spellMorphs.slot3 : undefined;
        const m5 = morphsActive ? rpg.spellMorphs.slot5 : undefined;
        const cdMorphMult = spell.hotkey === '5' && m5 === 'a' ? 0.78 : 1;
        const effectiveCd = applyHasteToCooldown(spec.cooldownSec * cdMorphMult, stats.haste);
        const effectiveGcd = applyHasteToCooldown(GLOBAL_COOLDOWN_SEC, stats.haste);
        const activeMobs = activeArea.mobs.filter(isMobActiveForTea);

        const resolveTargetMob = (): MobEntity | null => {
          let targetMob = activeMobs.find((m) => m.id === heroState.selectedMobId && m.alive) ?? null;
          if (!targetMob) {
            const autoId = selectNextTabTarget(heroState, activeMobs, null);
            targetMob = activeMobs.find((m) => m.id === autoId && m.alive) ?? null;
            heroState.selectedMobId = targetMob ? targetMob.id : null;
          }
          return targetMob;
        };

        if (spell.targetMode === 'enemy') {
          const targetMob = resolveTargetMob();
          if (!targetMob) {
            setStatus('No living target in range. Press Tab or explore a dungeon portal.');
            pushHud();
            return;
          }
          if (!isWithinSpellRange(heroState, targetMob, spell)) {
            setStatus(`${spell.name} out of range (move closer).`);
            pushHud();
            return;
          }

          heroState.facing = targetMob.x >= heroState.x ? 1 : -1;
          heroState.castLunge = 0.18;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;

          const emberMult = spell.school === 'ember' ? 1 + stats.emberBonusPct : 1;
          const critBonus = spell.hotkey === '2' && m2 === 'b' ? 0.22 : 0;
          const roll = rollSpellEffect(spell, rank, stats.power, rng, Math.min(0.92, stats.critChance + critBonus), emberMult);
          cozyAudio.playSpell(spellId, roll.isCrit);

          if (spellId === 'ember_strike' || spellId === 'oak_cleave' || spellId === 'shield_bash') {
            spawnRing(targetMob.x, targetMob.y - 24, spellId === 'shield_bash' ? 68 : 54, spellId === 'shield_bash' ? 0xffe07a : 0xff9b3d, 0.28);
            applyDamageToMob(targetMob, roll.amount, roll.isCrit, spellId);
            if (spellId === 'shield_bash' && targetMob.alive) {
              targetMob.staggerTimer = m2 === 'b' ? 2.6 : 1.8;
              spawnFloatingText(targetMob.x, targetMob.y - 96, 'STAGGERED!', '#ffe082', false);
              if (m2 === 'a') {
                const splash = Math.max(5, Math.round(roll.amount * 0.5));
                for (const other of activeMobs) {
                  if (other.alive && other.id !== targetMob.id && distance(targetMob, other) <= 135) {
                    applyDamageToMob(other, splash, false, undefined, true);
                  }
                }
              }
            }
          } else {
            const isDart = spellId === 'cinder_dart';
            const launchOrb = (dmg: number, crit: boolean, offsetY = 0) => {
              const orb = new Graphics();
              orb.circle(0, 0, isDart ? 7 : 11).fill({ color: isDart ? 0xffe07a : 0xffc857, alpha: 0.96 });
              orb.circle(0, 0, isDart ? 12 : 18).fill({ color: 0xff7b29, alpha: 0.35 });
              orb.x = heroState.x;
              orb.y = heroState.y - 44 + offsetY;
              vfxLayer.addChild(orb);
              projectiles.push({
                graphic: orb,
                x: heroState.x,
                y: heroState.y - 44 + offsetY,
                targetMobId: targetMob.id,
                speed: isDart ? 690 : 580,
                amount: dmg,
                isCrit: crit,
                spellId,
              });
            };
            launchOrb(roll.amount, roll.isCrit, 0);
            if (spell.hotkey === '2' && m2 === 'a') {
              launchOrb(Math.max(4, Math.round(roll.amount * 0.42)), false, -18);
            }
            if (spell.hotkey === '2' && m2 === 'b') {
              targetMob.poisonBurnTimer = 3.0;
              targetMob.poisonBurnTick = 0.85;
            }
          }
        } else if (spell.targetMode === 'line_pierce') {
          const targetMob = resolveTargetMob();
          if (!targetMob) {
            setStatus('Select a target for Starlight Lance.');
            pushHud();
            return;
          }
          if (!isWithinSpellRange(heroState, targetMob, spell)) {
            setStatus(`${spell.name} out of range (move closer).`);
            pushHud();
            return;
          }

          heroState.facing = targetMob.x >= heroState.x ? 1 : -1;
          heroState.castLunge = 0.22;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;

          const startX = heroState.x;
          const startY = heroState.y - 36;
          const ang = Math.atan2(targetMob.y - 30 - startY, targetMob.x - startX);
          const endX = startX + Math.cos(ang) * spell.range;
          const endY = startY + Math.sin(ang) * spell.range;

          const beamWidth = m5 === 'b' ? 24 : 16;
          const beamG = new Graphics();
          beamG.moveTo(startX, startY).lineTo(endX, endY).stroke({ color: 0x5cf2d6, width: beamWidth, cap: 'round', alpha: 0.35 });
          beamG.moveTo(startX, startY).lineTo(endX, endY).stroke({ color: 0xfff3ad, width: m5 === 'b' ? 9 : 6, cap: 'round', alpha: 0.95 });
          vfxLayer.addChild(beamG);
          beams.push({ graphic: beamG, age: 0, duration: 0.34 });
          cozyAudio.playSpell(spellId, true);

          const dmgMult = m5 === 'b' ? 1.3 : 1.0;
          for (const mob of activeMobs) {
            if (!mob.alive) continue;
            const dLine = pointToSegmentDistance(mob.x, mob.y - 26, startX, startY, endX, endY);
            if (dLine <= spell.radius + (m5 === 'b' ? 18 : 0) + (mob.tier === 'actboss' ? 28 : 16)) {
              const roll = rollSpellEffect(spell, rank, stats.power, rng, stats.critChance, dmgMult);
              mob.lanternMarkTimer = 4.5;
              applyDamageToMob(mob, roll.amount, roll.isCrit, spellId);
              if (mob.alive) spawnFloatingText(mob.x, mob.y - 94, 'Lantern Marked!', '#7ef5e3', false);
            }
          }
        } else if (spell.targetMode === 'aoe_target') {
          const targetMob = resolveTargetMob();
          if (!targetMob) {
            setStatus(`Select a target for ${spell.name}.`);
            pushHud();
            return;
          }
          if (!isWithinSpellRange(heroState, targetMob, spell)) {
            setStatus(`${spell.name} out of range (move closer).`);
            pushHud();
            return;
          }

          heroState.facing = targetMob.x >= heroState.x ? 1 : -1;
          heroState.castLunge = 0.22;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;
          const emberMult =
            (1 + stats.emberBonusPct) *
            (spell.hotkey === '5' && m5 === 'b' ? 1.3 : spell.hotkey === '3' && m3 === 'b' ? 1.18 : 1);
          const extraRad = stats.briarRadiusBonus + (spell.hotkey === '3' && m3 === 'b' ? 45 : spell.hotkey === '5' && m5 === 'b' ? 35 : 0);
          const effectiveRadius = spell.radius + extraRad;
          const roll = rollSpellEffect(spell, rank, stats.power, rng, stats.critChance, emberMult);
          cozyAudio.playSpell(spellId, roll.isCrit);

          if (spellId === 'phoenix_mortar') {
            const meteor = new Graphics();
            meteor.circle(0, 0, 14).fill({ color: 0xffc857, alpha: 0.96 });
            meteor.circle(0, 0, 24).fill({ color: 0xff5a26, alpha: 0.42 });
            vfxLayer.addChild(meteor);
            mortarArcs.push({
              graphic: meteor,
              startX: heroState.x,
              startY: heroState.y - 46,
              targetX: targetMob.x,
              targetY: targetMob.y,
              age: 0,
              duration: 0.44,
              radius: effectiveRadius,
              amount: roll.amount,
              isCrit: roll.isCrit,
            });
          } else {
            spawnRing(targetMob.x, targetMob.y - 12, effectiveRadius, 0xff9a3d, 0.42);
            let hitCount = 0;
            for (const mob of activeMobs) {
              if (mob.alive && distance(targetMob, mob) <= effectiveRadius) {
                const r = rollSpellEffect(spell, rank, stats.power, rng, stats.critChance, emberMult);
                applyDamageToMob(mob, r.amount, r.isCrit, spellId);
                hitCount += 1;
              }
            }
            if (spell.hotkey === '3' && m3 === 'a' && hitCount > 0) {
              const leech = hitCount * 7;
              heroState.hp = Math.min(stats.maxHp, heroState.hp + leech);
              spawnFloatingText(heroState.x, heroState.y - 84, `+${leech}`, '#85f2a6', false);
            }
          }
        } else if (spell.targetMode === 'aoe_self') {
          const isBastion = spellId === 'bastion_slam';
          const morphRad = isBastion ? (m5 === 'b' ? 45 : 0) : m3 === 'b' ? 45 : 0;
          const morphDmgMult = isBastion
            ? (1 + stats.emberBonusPct) * (m5 === 'b' ? 1.3 : 1)
            : m3 === 'b'
              ? 1.18
              : 1;
          const effectiveRadius = spell.radius + stats.briarRadiusBonus + morphRad;
          heroState.castLunge = 0.22;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;
          spawnRing(heroState.x, heroState.y - 12, effectiveRadius, isBastion ? 0xffc857 : 0x4cd68c, 0.45);
          if (isBastion) heroState.screenShake = Math.max(heroState.screenShake, 6);
          cozyAudio.playSpell(spellId, isBastion);

          let hitCount = 0;
          for (const mob of activeMobs) {
            if (mob.alive && distance(heroState, mob) <= effectiveRadius) {
              const roll = rollSpellEffect(spell, rank, stats.power, rng, stats.critChance, morphDmgMult);
              if (isBastion) mob.lanternMarkTimer = 4.5;
              applyDamageToMob(mob, roll.amount, roll.isCrit, spellId);
              hitCount += 1;
            }
          }

          if (!isBastion && m3 === 'a' && hitCount > 0) {
            const leech = hitCount * 7;
            heroState.hp = Math.min(stats.maxHp, heroState.hp + leech);
            spawnFloatingText(heroState.x, heroState.y - 84, `+${leech}`, '#85f2a6', false);
          }

          if (!isBastion && stats.passives.has('bramble_echo')) {
            delayedPulses.push({
              delay: 0.42,
              x: heroState.x,
              y: heroState.y,
              radius: effectiveRadius,
              mult: 0.45,
            });
          }
        } else if (spell.targetMode === 'self') {
          heroState.castLunge = 0.16;
          heroState.gcdRemaining = effectiveGcd;
          heroState.gcdTotal = effectiveGcd;
          heroState.cooldowns[spellId] = effectiveCd;
          const roll = rollSpellEffect(spell, rank, stats.power, rng, stats.critChance, 1 + stats.mendBonusPct);
          heroState.hp = Math.min(stats.maxHp, heroState.hp + roll.amount);
          if (spellId === 'hearth_rally') {
            heroState.ironbarkWardTimer = 4.0;
            spawnFloatingText(heroState.x, heroState.y - 126, '🛡️ Ironbark Ward (-30% dmg)', '#ffe485', false);
          }
          if (heroState.poisonDebuff) {
            heroState.poisonDebuff = null;
            spawnFloatingText(heroState.x, heroState.y - 108, 'Venom Cleansed!', '#b8ffcf', false);
          }
          spawnRing(heroState.x, heroState.y - 18, 76, 0xffe27a, 0.5);
          spawnFloatingText(heroState.x, heroState.y - 84, `+${roll.amount}`, '#85f2a6', roll.isCrit);
          cozyAudio.playSpell(spellId, roll.isCrit);
        }

        pushHud();
      }

      function tabTarget() {
        const nextId = selectNextTabTarget(heroState, activeArea.mobs.filter(isMobActiveForTea), heroState.selectedMobId);
        heroState.selectedMobId = nextId;
        if (nextId) cozyAudio.playTargetSelect();
        else setStatus('No living enemies nearby — check Minimap or enter a Dungeon Portal!');
        pushHud();
      }

      function hearthstoneHome() {
        cozyAudio.stopMarcusRattle();
        heroState.poisonDebuff = null;
        heroState.flaskCharges = FLASK_MAX_CHARGES;
        heroState.flaskKillsTowardNext = 0;
        for (const m of activeArea.mobs) {
          m.aggroTimer = 0;
          m.rattlingTimer = 0;
        }
        if (currentArea !== 'overworld') {
          enterArea('overworld', CAMPFIRE_POS.x + 84, CAMPFIRE_POS.y + 18, { silent: true });
        } else {
          heroState.x = CAMPFIRE_POS.x + 84;
          heroState.y = CAMPFIRE_POS.y + 18;
          heroState.moveTarget = null;
          moveMarker.visible = false;
        }
        spawnRing(heroState.x, heroState.y - 18, 95, 0xffe082, 0.55);
        cozyAudio.playHearthstone();
        setStatus('Returned to Campfire Sanctuary · Hearth Flask refilled (3/3).');
        pushHud();
      }

      function teleportWaystone() {
        if (!waystoneLit) return;
        cozyAudio.stopMarcusRattle();
        if (currentArea !== 'overworld') {
          enterArea('overworld', WAYSTONE_POS.x, WAYSTONE_POS.y + 52, { silent: true });
        } else {
          heroState.x = WAYSTONE_POS.x;
          heroState.y = WAYSTONE_POS.y + 52;
          heroState.moveTarget = null;
          moveMarker.visible = false;
        }
        spawnRing(heroState.x, heroState.y - 18, 95, 0x6ff5dd, 0.55);
        cozyAudio.playWaystoneLight();
        setStatus('Fast-traveled to Outskirts Waystone.');
        pushHud();
      }

      function resetRun(reason?: string) {
        cozyAudio.stopMarcusRattle();
        runClearRewarded = false;
        shrineState = 'idle';
        shrineWaveMobIds = [];
        gateUnsealNotified = rpg.act1Completed;

        for (const lan of roadLanterns) lan.lit = lan.id === 'lan-1';
        areas = createAllAreaStates(rpg.level, rpg.worldTier, rng);

        heroState.hp = getStats().maxHp;
        heroState.flaskCharges = FLASK_MAX_CHARGES;
        heroState.flaskKillsTowardNext = 0;
        heroState.poisonDebuff = null;

        enterArea('overworld', CAMPFIRE_POS.x + 88, CAMPFIRE_POS.y + 18, { silent: true });
        heroState.areaBanner = {
          title: `Act 1 · ${WORLD_TIERS[rpg.worldTier].badge} Expedition`,
          subtitle: WORLD_TIERS[rpg.worldTier].description,
          timestamp: Date.now(),
        };
        spawnRing(heroState.x, heroState.y - 18, 108, 0xffe082, 0.55);
        cozyAudio.playHearthstone();
        setStatus(
          reason ??
            `Fresh ${WORLD_TIERS[rpg.worldTier].label} Act 1 Expedition started! Overworld & all 3 Dungeons reset.`,
        );
        pushHud();
      }

      function setWorldTier(tier: WorldTier) {
        if (rpg.worldTier === tier) return;
        rpg.worldTier = tier;
        persist();
        resetRun(`Switched to ${WORLD_TIERS[tier].badge} World Tier! All Overworld & Dungeon foes rescaled.`);
      }

      function gambleSlot(slot: GearSlot) {
        const cost = GAMBLE_SLOT_COSTS[slot];
        if (rpg.hearthDust < cost) {
          setStatus(`Need ✨ ${cost} Hearth Dust to gamble a Mystery ${slot}.`);
          pushHud();
          return;
        }
        rpg.hearthDust -= cost;
        const stats = getStats();
        const rolled = rollMysteryRelic({
          slot,
          heroLevel: rpg.level,
          classId: rpg.classId,
          magicFind: stats.magicFind,
          worldTier: rpg.worldTier,
          rng,
          idSeed: `gamble-${Date.now()}-${lootSeq++}`,
        });
        heroState.lastGambledItem = rolled;
        cozyAudio.playGambleRoll();
        spawnRing(heroState.x, heroState.y - 20, 88, RARITY_META[rolled.rarity].hex, 0.5);
        receiveItem(rolled, heroState.x, heroState.y - 40);
      }

      function switchClass(classId: ClassId) {
        if (!CLASSES[classId]?.playable || rpg.classId === classId) return;
        const byClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: rpg.talents };
        rpg.classId = classId;
        rpg.talentsByClass = byClass;
        rpg.talents = byClass[classId] ?? {};
        if (heroSprite instanceof Sprite) {
          const nextTex = getHeroTexture(classId);
          if (nextTex) heroSprite.texture = nextTex;
        }
        heroState.cooldowns = {};
        heroState.hp = Math.min(getStats().maxHp, heroState.hp);
        spawnRing(heroState.x, heroState.y - 20, 88, 0xffc857, 0.45);
        cozyAudio.playEnchant();
        setStatus(`Switched to ${CLASSES[classId].name}! Class talents & 5 spells ready.`);
        persist();
        pushHud();
      }

      bridgeRef.current = {
        castSpell,
        tabTarget,
        useFlask,
        interact,
        switchClass,
        setWorldTier,
        gambleSlot,
        hearthstone: hearthstoneHome,
        teleportWaystone,
        resetRun: () => resetRun(),
        brewTea: (teaId) => {
          rpg.activeTea = teaId;
          weather.setTea(teaId);
          cozyAudio.playTeaBrew();
          const tea = CAMPFIRE_TEAS[teaId];
          spawnRing(heroState.x, heroState.y - 16, 86, 0xffe082, 0.5);
          setStatus(`Brewed ${tea.icon} ${tea.name}: ${tea.effectSummary}`);
          persist();
          pushHud();
        },
        claimBounty: (bountyId) => {
          const { bounties, nextSeq, claimed } = replaceClaimedBounty(rpg.bounties, bountyId, rpg.bountyCycleSeq);
          if (!claimed) return;
          rpg.bounties = bounties;
          rpg.bountyCycleSeq = nextSeq;
          rpg.hearthDust += claimed.dustReward;
          cozyAudio.playChestOpen();
          grantXp(claimed.xpReward);
          if (claimed.grantsLootCache) {
            const cacheItem = generateSmartLootItem({
              itemLevel: Math.max(2, rpg.level + 1),
              classId: rpg.classId,
              tier: 'miniboss',
              magicFind: getStats().magicFind + 0.15,
              epicChanceMult: getTierCfg().epicChanceMult,
              rng,
              idSeed: `bounty-${Date.now()}-${lootSeq++}`,
              sourceLabel: 'Campfire Bounty Cache',
            });
            receiveItem(cacheItem, heroState.x, heroState.y - 40);
          }
          setStatus(`Claimed Bounty: +${claimed.dustReward} Hearth Dust & +${claimed.xpReward} XP!`);
          persist();
          pushHud();
        },
        buyCampUpgrade: (upgradeId) => {
          if (!canBuyCampUpgrade(upgradeId, rpg.campUpgrades, rpg.hearthDust)) return;
          const current = rpg.campUpgrades[upgradeId] ?? 0;
          const cost = getCampUpgradeCost(upgradeId, current);
          rpg.hearthDust -= cost;
          rpg.campUpgrades = { ...rpg.campUpgrades, [upgradeId]: current + 1 };
          heroState.hp = Math.min(getStats().maxHp, heroState.hp + 18);
          cozyAudio.playLevelUp();
          spawnRing(heroState.x, heroState.y - 20, 96, 0xffe082, 0.5);
          setStatus(`Upgraded ${CAMP_UPGRADE_MAP[upgradeId].name} to Rank ${current + 1}!`);
          persist();
          pushHud();
        },
        equipFromBag: (itemId) => {
          const idx = rpg.bag.findIndex((i) => i.id === itemId);
          if (idx === -1) return;
          const candidate = rpg.bag[idx];
          const previous = rpg.equipped[candidate.slot];
          const nextBag = [...rpg.bag];
          nextBag.splice(idx, 1);
          if (previous) nextBag.splice(idx, 0, previous);
          rpg.equipped = { ...rpg.equipped, [candidate.slot]: candidate };
          rpg.bag = nextBag;
          heroState.hp = Math.min(getStats().maxHp, heroState.hp);
          cozyAudio.playEquip();
          setStatus(`Equipped ${candidate.name}!`);
          persist();
          pushHud();
        },
        salvageItem: (itemId) => {
          if (rpg.lockedItemIds.includes(itemId)) {
            setStatus('🔒 Item is locked — Shift+Click to unlock before salvaging.');
            pushHud();
            return;
          }
          const idx = rpg.bag.findIndex((i) => i.id === itemId);
          if (idx === -1) return;
          const item = rpg.bag[idx];
          const dust = getSalvageDustValue(item);
          rpg.bag = rpg.bag.filter((i) => i.id !== itemId);
          rpg.hearthDust += dust;
          cozyAudio.playSalvage();
          setStatus(`Salvaged ${item.name} → +${dust} Hearth Dust`);
          persist();
          pushHud();
        },
        salvageJunk: () => {
          const lockSet = new Set(rpg.lockedItemIds);
          let gained = 0;
          let count = 0;
          const kept: GearItem[] = [];
          for (const item of rpg.bag) {
            if (!lockSet.has(item.id) && (item.rarity === 'common' || item.rarity === 'uncommon')) {
              gained += getSalvageDustValue(item);
              count += 1;
            } else {
              kept.push(item);
            }
          }
          if (count === 0) return;
          rpg.bag = kept;
          rpg.hearthDust += gained;
          cozyAudio.playSalvage();
          setStatus(`Salvaged ${count} junk items → +${gained} Hearth Dust`);
          persist();
          pushHud();
        },
        salvageDowngrades: () => {
          const res = salvageNonUpgrades(rpg.bag, rpg.equipped, rpg.classId, rpg.lockedItemIds);
          if (res.salvagedCount === 0) {
            setStatus('No unlocked downgrades to salvage!');
            pushHud();
            return;
          }
          rpg.bag = res.kept;
          rpg.hearthDust += res.gainedDust;
          cozyAudio.playSalvage();
          setStatus(`Salvaged ${res.salvagedCount} non-upgrades → +${res.gainedDust} Hearth Dust (locked & upgrades kept!)`);
          persist();
          pushHud();
        },
        toggleLock: (itemId) => {
          const wasLocked = rpg.lockedItemIds.includes(itemId);
          rpg.lockedItemIds = toggleItemLock(rpg.lockedItemIds, itemId);
          cozyAudio.playTargetSelect();
          setStatus(wasLocked ? '🔓 Unlocked item.' : '🔒 Locked item (protected from salvage).');
          persist();
          pushHud();
        },
        depositToStash: (itemId) => {
          const res = moveBagToStash(rpg.bag, rpg.stash, itemId, STASH_MAX);
          if (res.full) {
            setStatus(`Campfire Vault is full (${STASH_MAX}/${STASH_MAX})!`);
            pushHud();
            return;
          }
          if (!res.moved) return;
          rpg.bag = res.bag;
          rpg.stash = res.stash;
          cozyAudio.playEquip();
          setStatus(`Stored ${res.moved.name} in Campfire Vault.`);
          persist();
          pushHud();
        },
        withdrawFromStash: (itemId) => {
          const res = moveStashToBag(rpg.bag, rpg.stash, itemId, BAG_MAX);
          if (res.full) {
            setStatus(`Backpack is full (${BAG_MAX}/${BAG_MAX})! Salvage or store an item first.`);
            pushHud();
            return;
          }
          if (!res.moved) return;
          rpg.bag = res.bag;
          rpg.stash = res.stash;
          cozyAudio.playLootPickup();
          setStatus(`Withdrew ${res.moved.name} to Backpack.`);
          persist();
          pushHud();
        },
        sortStash: () => {
          rpg.stash = sortGearItems(rpg.stash, rpg.classId);
          cozyAudio.playTargetSelect();
          setStatus('Sorted Campfire Vault by slot, rarity, and DPS score.');
          persist();
          pushHud();
        },
        resetDpsMeter: () => {
          damageLog = [];
          pushHud();
        },
        enchantSlot: (slot) => {
          const item = rpg.equipped[slot];
          if (!item || item.enchanted) return;
          if (rpg.hearthDust < ENCHANT_DUST_COST) {
            setStatus(`Need ${ENCHANT_DUST_COST} Hearth Dust to enchant.`);
            pushHud();
            return;
          }
          rpg.hearthDust -= ENCHANT_DUST_COST;
          const enchanted = applyCampfireEnchant(item, rng);
          rpg.equipped = { ...rpg.equipped, [slot]: enchanted };
          cozyAudio.playEnchant();
          spawnRing(heroState.x, heroState.y - 20, 84, 0xffd56b, 0.5);
          setStatus(`${enchanted.name} — ${enchanted.enchantLabel}!`);
          persist();
          pushHud();
        },
        allocateTalent: (talentId) => {
          const next = allocateTalentPoint(talentId, rpg.level, rpg.talents);
          if (next === rpg.talents) return;
          rpg.talents = next;
          rpg.talentsByClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: next };
          cozyAudio.playEnchant();
          setStatus('Allocated Talent Point!');
          persist();
          pushHud();
        },
        resetTalents: () => {
          rpg.talents = {};
          rpg.talentsByClass = { ...(rpg.talentsByClass ?? {}), [rpg.classId]: {} };
          heroState.hp = Math.min(getStats().maxHp, heroState.hp);
          cozyAudio.playSalvage();
          setStatus('Class talents reset cleanly at the Campfire.');
          persist();
          pushHud();
        },
        selectMorph: (slot, choice) => {
          if (rpg.level < 3) return;
          rpg.spellMorphs = { ...rpg.spellMorphs, [slot]: choice };
          cozyAudio.playEnchant();
          setStatus('Spell-Rank Morph updated!');
          persist();
          pushHud();
        },
        resetSave: () => {
          clearRpgState();
          rpg = createDefaultSaveState();
          weather.setTea(rpg.activeTea);
          if (heroSprite instanceof Sprite && wardenTex) heroSprite.texture = wardenTex;
          heroState.lanternGlowStacks = 0;
          heroState.lastGambledItem = null;
          waystoneLit = false;
          resetRun('Fresh Hearthbound save started!');
        },
      };

      // Input handlers
      const pressedKeys = new Set<string>();

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Tab') {
          e.preventDefault();
          tabTarget();
          return;
        }
        if (e.key === 'Escape') {
          toggleDrawerRef.current(null);
          return;
        }
        const lower = e.key.toLowerCase();
        if (lower === 'q') {
          useFlask();
          return;
        }
        if (lower === 'e') {
          interact();
          return;
        }
        if (lower === 'r') {
          toggleDrawerRef.current('rowan');
          return;
        }
        if (lower === 'v') {
          toggleDrawerRef.current('stash');
          return;
        }
        if (lower === 'b') {
          toggleDrawerRef.current('camp');
          return;
        }
        if (lower === 'c') {
          toggleDrawerRef.current('character');
          return;
        }
        if (lower === 'n') {
          toggleDrawerRef.current('talents');
          return;
        }
        if (lower === 'm') {
          toggleDrawerRef.current('acts');
          return;
        }
        if (lower === 'h') {
          hearthstoneHome();
          return;
        }
        if (e.code === 'Space') {
          e.preventDefault();
          if (heroState.hopCooldown <= 0) {
            const st = getStats();
            heroState.hopTimer = 0.28;
            heroState.hopCooldown = 1.05 * st.hopCooldownMult;
            cozyAudio.playHop();
            spawnRing(heroState.x, heroState.y, 34, 0xdff2d8, 0.25);
            if (st.passives.has('eclipse_decoy')) {
              spawnRing(heroState.x, heroState.y - 12, 130, 0xc97dff, 0.42);
              const decoyDmg = Math.round(28 + st.power * 1.4);
              for (const m of activeArea.mobs) {
                if (m.alive && isMobActiveForTea(m) && distance(heroState, m) <= 130) {
                  applyDamageToMob(m, decoyDmg, false, undefined, true);
                }
              }
            }
          }
          return;
        }
        const activeSpells = getSpellsForClass(rpg.classId);
        const matchedSpell = activeSpells.find((s) => s.hotkey === e.key);
        if (matchedSpell) {
          e.preventDefault();
          castSpell(matchedSpell.id);
          return;
        }
        pressedKeys.add(lower);
      };

      const onKeyUp = (e: KeyboardEvent) => {
        pressedKeys.delete(e.key.toLowerCase());
      };

      const onContextMenu = (e: MouseEvent) => {
        e.preventDefault();
        const rect = pixiApp.canvas.getBoundingClientRect();
        const worldX = e.clientX - rect.left - world.x;
        const worldY = e.clientY - rect.top - world.y;
        const dims = getAreaDimensions(currentArea);
        heroState.moveTarget = {
          x: Math.max(70, Math.min(dims.width - 70, worldX)),
          y: Math.max(70, Math.min(dims.height - 70, worldY)),
        };
        moveMarker.clear();
        moveMarker.circle(0, 0, 10).stroke({ color: 0xf7c96d, width: 2, alpha: 0.85 });
        moveMarker.x = heroState.moveTarget.x;
        moveMarker.y = heroState.moveTarget.y;
        moveMarker.visible = true;
      };

      const onResize = () => weather.resize(pixiApp.screen.width, pixiApp.screen.height);

      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('resize', onResize);
      pixiApp.canvas.addEventListener('contextmenu', onContextMenu);
      cleanupListeners.push(
        () => window.removeEventListener('keydown', onKeyDown),
        () => window.removeEventListener('keyup', onKeyUp),
        () => window.removeEventListener('resize', onResize),
        () => pixiApp.canvas.removeEventListener('contextmenu', onContextMenu),
      );

      let hudSyncAccum = 0;
      function pushHud() {
        const stats = getStats();
        const allRunMobs = getAllRunMobs(areas).filter((m) => !m.isDummy && isMobActiveForTea(m));
        const areaActiveMobs = activeArea.mobs.filter(isMobActiveForTea);
        const slain = allRunMobs.filter((m) => !m.alive).length;
        const marcus = allRunMobs.find((m) => m.kind === 'marcus_rattlesnake');
        const targetMob = areaActiveMobs.find((m) => m.id === heroState.selectedMobId && m.alive) ?? null;
        const now = Date.now();
        const dpsMeter = computeDpsMeterSnapshot(damageLog, now, 6000);
        const bannerActive =
          heroState.recentLootBanner && now - heroState.recentLootBanner.timestamp < 4500
            ? heroState.recentLootBanner
            : null;
        const areaBanner =
          heroState.areaBanner && now - heroState.areaBanner.timestamp < 3200
            ? heroState.areaBanner
            : null;

        const rattleTel = telegraphs.find((t) => t.data.isRattleEnrage);
        const bossWarning = rattleTel
          ? {
              title: '🐍 MARCUS DE RATTLESNAKE IS RATTLING!',
              subtitle: 'GET OUT OF THE CIRCLE OR TAKE 50% HP DAMAGE!',
              remainingSec: Math.max(0, rattleTel.data.duration - rattleTel.data.elapsed),
              totalSec: rattleTel.data.duration,
            }
          : null;

        const bossCandidate =
          areaActiveMobs.find((m) => m.alive && m.tier === 'actboss') ??
          areaActiveMobs.find(
            (m) => m.alive && m.tier === 'miniboss' && (m.aggroTimer > 0 || m.hp < m.maxHp || distance(heroState, m) < 420),
          ) ??
          null;

        const activeBossBar = bossCandidate
          ? {
              name: `${bossCandidate.tier === 'actboss' ? '☠ ' : '★ '}${bossCandidate.name}`,
              subtitle: bossCandidate.affix ?? `Lv ${bossCandidate.level} Boss`,
              hp: bossCandidate.hp,
              maxHp: bossCandidate.maxHp,
              phase2: Boolean(bossCandidate.phase2Triggered),
            }
          : null;

        const quest = getQuestState();
        const dims = getAreaDimensions(currentArea);

        const minimapBlips: MinimapBlip[] = [
          ...(currentArea === 'overworld'
            ? [
                { x: CAMPFIRE_POS.x, y: CAMPFIRE_POS.y, kind: 'campfire' as const },
                { x: WAYSTONE_POS.x, y: WAYSTONE_POS.y, kind: 'waystone' as const },
                ...(shrineState !== 'done'
                  ? [{ x: BRAZIER_SHRINE_POS.x, y: BRAZIER_SHRINE_POS.y, kind: 'shrine' as const }]
                  : []),
              ]
            : []),
          ...activeArea.portals.map((p) => ({ x: p.x, y: p.y, kind: 'portal' as const })),
          ...activeArea.herbs.filter((h) => h.available).map((h) => ({ x: h.x, y: h.y, kind: 'herb' as const })),
          ...activeArea.chests.filter((c) => !c.opened).map((c) => ({ x: c.x, y: c.y, kind: 'chest' as const })),
          ...groundLoots.map((l) => ({ x: l.entity.x, y: l.entity.y, kind: 'loot' as const })),
          ...areaActiveMobs
            .filter((m) => m.alive && !m.isDummy)
            .map((m) => ({
              x: m.x,
              y: m.y,
              kind: (m.tier === 'actboss' ? 'actboss' : m.tier === 'miniboss' ? 'miniboss' : 'mob') as MinimapBlip['kind'],
            })),
          { x: heroState.x, y: heroState.y, kind: 'hero' },
        ];

        hudCallbackRef.current({
          name: CLASSES[rpg.classId].name,
          classId: rpg.classId,
          worldTier: rpg.worldTier,
          currentArea,
          areaName: currentArea === 'overworld' ? 'Misty Pinewood' : INTERIOR_AREAS[currentArea].name,
          areaWidth: dims.width,
          areaHeight: dims.height,
          actNumber: 1,
          actName: 'Misty Pinewood',
          subZoneName: currentArea === 'overworld' ? getSubZoneName(heroState) : INTERIOR_AREAS[currentArea].name,
          activeTea: rpg.activeTea,
          level: rpg.level,
          xp: rpg.xp,
          xpToNext: xpForLevel(rpg.level),
          hp: Math.min(stats.maxHp, Math.round(heroState.hp)),
          maxHp: stats.maxHp,
          flaskCharges: heroState.flaskCharges,
          flaskMaxCharges: FLASK_MAX_CHARGES,
          flaskKillsTowardNext: heroState.flaskKillsTowardNext,
          hearthDust: rpg.hearthDust,
          lanternGlowStacks: heroState.lanternGlowStacks,
          magicFindPct: Math.round(stats.magicFind * 100),
          unspentTalents: getUnspentTalentPoints(rpg.level, rpg.talents),
          claimableBounties: countClaimableBounties(rpg.bounties),
          bagCount: rpg.bag.length,
          bagMax: BAG_MAX,
          equipped: { ...rpg.equipped },
          bag: [...rpg.bag],
          stash: [...rpg.stash],
          stashMax: STASH_MAX,
          lockedItemIds: [...rpg.lockedItemIds],
          dpsMeter,
          talents: { ...rpg.talents },
          spellMorphs: { ...rpg.spellMorphs },
          campUpgrades: { ...rpg.campUpgrades },
          bounties: [...rpg.bounties],
          codex: { ...rpg.codex },
          runProgress: {
            slain,
            total: allRunMobs.length,
            marcusAlive: Boolean(marcus?.alive),
            cleared: allRunMobs.length > 0 && slain === allRunMobs.length,
          },
          quest,
          shrineActive:
            shrineState === 'wave1'
              ? { wave: 1, totalWaves: 2 }
              : shrineState === 'wave2'
                ? { wave: 2, totalWaves: 2 }
                : null,
          act1Completed: rpg.act1Completed,
          interactPrompt: findNearestInteractable(),
          areaBanner,
          activeBossBar,
          lastGambledItem: heroState.lastGambledItem,
          poisonDebuff: heroState.poisonDebuff
            ? {
                stacks: heroState.poisonDebuff.stacks,
                remainingSec: heroState.poisonDebuff.remainingSec,
                sourceName: heroState.poisonDebuff.sourceName,
              }
            : null,
          bossWarning,
          minimapBlips,
          stats: {
            power: stats.power,
            vitality: stats.vitality,
            critPct: Math.round(stats.critChance * 100),
            hastePct: Math.round(stats.haste * 100),
            moveSpeedPct: Math.round(stats.moveSpeedBonus * 100),
            magicFindPct: Math.round(stats.magicFind * 100),
          },
          unlockedSpellRank: getUnlockedSpellRank(rpg.level),
          gcdRemaining: heroState.gcdRemaining,
          gcdTotal: heroState.gcdTotal,
          cooldowns: { ...heroState.cooldowns },
          target: targetMob
            ? {
                id: targetMob.id,
                name: targetMob.name,
                affix: targetMob.affix,
                level: targetMob.level,
                isElite: targetMob.isElite,
                tier: targetMob.tier,
                hp: targetMob.hp,
                maxHp: targetMob.maxHp,
                distance: Math.round(distance(heroState, targetMob)),
                marked: (targetMob.lanternMarkTimer ?? 0) > 0,
              }
            : null,
          recentLootBanner: bannerActive,
          statusMessage: heroState.statusMessage,
        });
      }

      // Mount initial Overworld scene
      enterArea('overworld', heroState.x, heroState.y, { silent: true });

      let elapsed = 0;

      pixiApp.ticker.add((ticker) => {
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        elapsed += dt;
        const stats = getStats();
        const tierCfg = getTierCfg();
        const liveQuest = getQuestState();
        const flicker = 1 + Math.sin(elapsed * 9.5) * 0.08 + Math.cos(elapsed * 15) * 0.04;

        // Area-specific ambient & prop animations
        if (currentArea === 'overworld' && worldVisuals) {
          worldVisuals.campfireGlow.scale.set(flicker);
          worldVisuals.campfireFlame.clear();
          worldVisuals.campfireFlame.ellipse(0, -8 * flicker, 10, 15 * flicker).fill({ color: 0xff8c2b, alpha: 0.92 });
          worldVisuals.campfireFlame.ellipse(0, -5 * flicker, 6, 10 * flicker).fill({ color: 0xffe07a, alpha: 0.95 });

          worldVisuals.creekShimmer.clear();
          for (let sy = 40; sy < WORLD_HEIGHT - 40; sy += 130) {
            const offsetY = (sy + elapsed * 42) % (WORLD_HEIGHT - 60);
            const cxCreek = CREEK_CENTER_X + Math.sin(offsetY * 0.0045) * 28;
            worldVisuals.creekShimmer
              .moveTo(cxCreek - 12, offsetY)
              .lineTo(cxCreek + 12, offsetY + 14)
              .stroke({ color: 0x99e6ff, width: 2.2, alpha: 0.32 });
          }

          worldVisuals.shrineFlame.clear();
          if (shrineState === 'wave1' || shrineState === 'wave2' || shrineState === 'done') {
            const sf = shrineState === 'done' ? 0.65 : 1.15 * flicker;
            worldVisuals.shrineFlame.ellipse(0, -6 * sf, 12 * sf, 16 * sf).fill({ color: 0xff7b29, alpha: 0.9 });
            worldVisuals.shrineFlame.ellipse(0, -4 * sf, 7 * sf, 10 * sf).fill({ color: 0xffe27a, alpha: 0.95 });
          }
          worldVisuals.shrineLabel.text =
            shrineState === 'done'
              ? '🔥 Lantern Brazier Shrine (Conquered!)'
              : shrineState === 'wave1' || shrineState === 'wave2'
                ? `🔥 Brazier Ambush: Wave ${shrineState === 'wave1' ? 1 : 2} / 2!`
                : '🔥 Lantern Brazier Shrine (Walk near for Wave Loot!)';

          worldVisuals.serpentGateBarrier.visible = !liveQuest.gateUnsealed;
          worldVisuals.waystoneGlow.visible = waystoneLit;
          worldVisuals.waystoneLabel.text = waystoneLit
            ? '✦ Outskirts Waystone (Lit — Fast Travel Ready!)'
            : '✦ Outskirts Waystone (Walk near to light)';

          for (const pr of worldVisuals.portalRings) {
            pr.scale.set(1 + Math.sin(elapsed * 4.2) * 0.06);
          }

          // Ignite roadside stone lanterns as you walk past
          for (const lan of roadLanterns) {
            const glow = worldVisuals.lanternGlows.get(lan.id);
            if (!lan.lit && distance(heroState, lan) < 88) {
              lan.lit = true;
              cozyAudio.playLanternIgnite();
              spawnRing(lan.x, lan.y - 20, 42, 0xffd269, 0.35);
            }
            if (glow) glow.visible = lan.lit;
          }

          // Light Outskirts Waystone (Quest Step 1)
          if (!waystoneLit && distance(heroState, WAYSTONE_POS) < 82) {
            waystoneLit = true;
            rpg.hearthDust += 15;
            grantXp(45);
            cozyAudio.playWaystoneLight();
            spawnRing(WAYSTONE_POS.x, WAYSTONE_POS.y, 120, 0x6ff5dd, 0.6);
            spawnFloatingText(WAYSTONE_POS.x, WAYSTONE_POS.y - 88, '✦ Waystone Lit! +15 Dust', '#7ef5e3', true);
            setStatus('✦ Outskirts Waystone lit! Now enter The Mossy Burrow (NE) & Thornback Hollow (SW)!');
            persist();
          }

          // Ignite Lantern Brazier Shrine in Bramblewood (2-Wave Loot Ambush!)
          if (shrineState === 'idle' && distance(heroState, BRAZIER_SHRINE_POS) < 82) {
            shrineState = 'wave1';
            const w1 = createShrineWaveMobs(1).map((wm) =>
              scaleMobForWorldTier(wm, rpg.level, rpg.worldTier, rng),
            );
            shrineWaveMobIds = w1.map((m) => m.id);
            for (const wm of w1) {
              activeArea.mobs.push(wm);
              attachMobVisual(wm);
              spawnRing(wm.x, wm.y, 48, 0xff9a3d, 0.35);
            }
            cozyAudio.playTelegraphWarn();
            spawnRing(BRAZIER_SHRINE_POS.x, BRAZIER_SHRINE_POS.y, 92, 0xff9a3d, 0.45);
            setStatus('🔥 Lantern Brazier lit! Survive 2 cozy waves for a Rare+ Loot Fountain!');
          }

          // Campfire Sanctuary rest healing & Hearth Flask refill
          const distCamp = distance(heroState, CAMPFIRE_POS);
          if (distCamp < 115) {
            if (heroState.flaskCharges < FLASK_MAX_CHARGES) {
              heroState.flaskCharges = FLASK_MAX_CHARGES;
              heroState.flaskKillsTowardNext = 0;
              spawnFloatingText(heroState.x, heroState.y - 106, '🧪 Flask Refilled (3/3)', '#7ef5e3', false);
            }
            if (heroState.hp < stats.maxHp) {
              heroState.campfireHealAccum += dt;
              if (heroState.campfireHealAccum >= 1.1) {
                heroState.campfireHealAccum = 0;
                const heal = Math.max(5, Math.round(stats.maxHp * 0.07));
                heroState.hp = Math.min(stats.maxHp, heroState.hp + heal);
                spawnFloatingText(heroState.x, heroState.y - 84, `+${heal}`, '#ffe082', false);
              }
            }
          } else {
            heroState.campfireHealAccum = 0;
          }

          cozyAudio.updateAmbient(distCamp, rpg.activeTea, false);
        } else if (interiorVisuals) {
          for (const pr of interiorVisuals.portalRings) {
            pr.scale.set(1 + Math.sin(elapsed * 4.5) * 0.06);
          }
          for (const tg of interiorVisuals.torchGlows) {
            tg.scale.set(flicker);
          }

          // Pulsing Spore Traps (The Mossy Burrow)
          for (const trap of activeArea.sporeTraps) {
            const g = interiorVisuals.trapGraphics.get(trap.id);
            if (!g) continue;
            const raw = elapsed + trap.phaseOffset;
            const cycleIdx = Math.floor(raw / trap.cycleSec);
            const phase = (raw % trap.cycleSec) / trap.cycleSec;
            g.clear();

            if (phase < 0.65) {
              g.circle(trap.x, trap.y, 18)
                .fill({ color: 0x2a5c3d, alpha: 0.72 })
                .stroke({ color: 0x62e896, width: 1.5, alpha: 0.4 });
            } else {
              const warnPct = (phase - 0.65) / 0.35;
              g.circle(trap.x, trap.y, trap.radius)
                .fill({ color: 0x5be083, alpha: 0.12 + warnPct * 0.2 })
                .stroke({ color: 0xa6ff96, width: 2.5, alpha: 0.85 });
              g.circle(trap.x, trap.y, trap.radius * warnPct).fill({ color: 0x6ef096, alpha: 0.24 });
            }

            if (phase >= 0.94 && sporeTrapBursted.get(trap.id) !== cycleIdx) {
              sporeTrapBursted.set(trap.id, cycleIdx);
              spawnRing(trap.x, trap.y, trap.radius + 14, 0x6ef096, 0.38);
              if (distance(heroState, trap) <= trap.radius && heroState.hopTimer <= 0.05) {
                damageHero(Math.round(trap.damage * tierCfg.dmgMult), 'Burrow Spore Vent');
                heroState.poisonDebuff = applyVenomStack(heroState.poisonDebuff, 'Spore Vent');
                cozyAudio.playPoisonHiss();
              }
            }
          }

          cozyAudio.updateAmbient(9999, rpg.activeTea, true);
        }

        // Poison DoT ticking on Hero
        if (heroState.poisonDebuff) {
          const stepped = stepVenomDebuff(heroState.poisonDebuff, dt, stats.maxHp);
          heroState.poisonDebuff = stepped.next;
          if (stepped.tickDamage > 0) {
            damageHero(stepped.tickDamage, heroState.poisonDebuff?.sourceName ?? 'Venom', {
              isPoison: true,
              bypassWard: true,
            });
          }
        }

        // Timers
        heroState.gcdRemaining = Math.max(0, heroState.gcdRemaining - dt);
        heroState.hopCooldown = Math.max(0, heroState.hopCooldown - dt);
        heroState.hopTimer = Math.max(0, heroState.hopTimer - dt);
        heroState.castLunge = Math.max(0, heroState.castLunge - dt);
        heroState.hurtFlash = Math.max(0, heroState.hurtFlash - dt);
        heroState.ironbarkWardTimer = Math.max(0, heroState.ironbarkWardTimer - dt);
        heroState.screenShake = Math.max(0, heroState.screenShake - dt * 24);
        for (const id of Object.keys(heroState.cooldowns) as SpellId[]) {
          heroState.cooldowns[id] = Math.max(0, (heroState.cooldowns[id] ?? 0) - dt);
        }
        if (heroState.statusTimer > 0) {
          heroState.statusTimer -= dt;
          if (heroState.statusTimer <= 0) heroState.statusMessage = null;
        }

        // Movement
        let ix = 0;
        let iy = 0;
        if (pressedKeys.has('w') || pressedKeys.has('arrowup')) iy -= 1;
        if (pressedKeys.has('s') || pressedKeys.has('arrowdown')) iy += 1;
        if (pressedKeys.has('a') || pressedKeys.has('arrowleft')) ix -= 1;
        if (pressedKeys.has('d') || pressedKeys.has('arrowright')) ix += 1;

        const speedMult = 1 + stats.moveSpeedBonus;
        const baseSpeed = (heroState.hopTimer > 0 ? 355 : 225) * speedMult;
        let moving = false;

        const prevX = heroState.x;
        const prevY = heroState.y;
        let nextX = prevX;
        let nextY = prevY;

        if (ix !== 0 || iy !== 0) {
          heroState.moveTarget = null;
          moveMarker.visible = false;
          const len = Math.hypot(ix, iy);
          nextX += (ix / len) * baseSpeed * dt;
          nextY += (iy / len) * baseSpeed * dt;
          if (ix !== 0) heroState.facing = ix > 0 ? 1 : -1;
          moving = true;
        } else if (heroState.moveTarget) {
          const dx = heroState.moveTarget.x - prevX;
          const dy = heroState.moveTarget.y - prevY;
          const d = Math.hypot(dx, dy);
          if (d > 8) {
            nextX += (dx / d) * baseSpeed * dt;
            nextY += (dy / d) * baseSpeed * dt;
            if (Math.abs(dx) > 2) heroState.facing = dx > 0 ? 1 : -1;
            moving = true;
          } else {
            heroState.moveTarget = null;
            moveMarker.visible = false;
          }
        }

        if (currentArea === 'overworld') {
          const resolved = resolveWorldPosition({ x: nextX, y: nextY }, { x: prevX, y: prevY }, liveQuest.gateUnsealed);
          heroState.x = resolved.x;
          heroState.y = resolved.y;
          gateBlockToastCd = Math.max(0, gateBlockToastCd - dt);
          if (resolved.blockedByGate && gateBlockToastCd <= 0) {
            gateBlockToastCd = 2.4;
            setStatus(
              `🔒 Serpent Gate sealed! Claim both Hearth Shards in The Mossy Burrow & Thornback Hollow (${liveQuest.miniBossesSlain}/2).`,
            );
            spawnRing(SERPENT_GATE_X, heroState.y, 48, 0xff7847, 0.35);
          }
        } else {
          const resolved = resolveInteriorPosition({ x: nextX, y: nextY }, INTERIOR_AREAS[currentArea]);
          heroState.x = resolved.x;
          heroState.y = resolved.y;
        }

        // Walking dust puffs
        if (moving && heroState.hopTimer <= 0) {
          dustPuffAccum += dt;
          if (dustPuffAccum >= 0.16) {
            dustPuffAccum = 0;
            spawnDustPuff(heroState.x, heroState.y);
          }
        } else {
          dustPuffAccum = 0;
        }

        // Herbs & Chests in active area
        for (const herb of activeArea.herbs) {
          const vis = herbVisuals.get(herb.id);
          if (!vis) continue;
          vis.visible = herb.available;
          if (herb.available) {
            vis.scale.set(1 + Math.sin(elapsed * 3 + herb.x) * 0.05);
            if (distance(heroState, herb) < 38) gatherHerb(herb.id);
          }
        }

        for (const chest of activeArea.chests) {
          const vis = chestVisuals.get(chest.id);
          if (!vis) continue;
          vis.visible = !chest.opened;
          if (!chest.opened && distance(heroState, chest) < 42) openChest(chest.id);
        }

        // Ground loot pickup (Lantern Owl widens magnet!)
        const lootPickupRadius = 46 + stats.owlRank * 45;
        for (let i = groundLoots.length - 1; i >= 0; i--) {
          const g = groundLoots[i];
          g.entity.age += dt;
          g.beam.alpha = 0.8 + 0.25 * Math.sin(elapsed * 5 + i);
          if (g.entity.age > 0.45 && distance(heroState, g.entity) < lootPickupRadius) {
            pickupGroundLoot(g.entity.id);
          }
        }

        // Orbiting Lantern Owl Companion
        if (stats.owlRank > 0) {
          owlContainer.visible = true;
          owlContainer.x = heroState.x + Math.cos(elapsed * 2.2) * 52;
          owlContainer.y = heroState.y - 62 + Math.sin(elapsed * 2.2) * 18 + Math.sin(elapsed * 6) * 4;
          heroState.owlPeckCooldown -= dt;
          if (heroState.owlPeckCooldown <= 0) {
            const target = activeArea.mobs.find(
              (m) =>
                m.alive &&
                isMobActiveForTea(m) &&
                (m.id === heroState.selectedMobId || m.aggroTimer > 0) &&
                distance(heroState, m) < 320,
            );
            if (target) {
              heroState.owlPeckCooldown = Math.max(1.8, 3.2 - stats.owlRank * 0.4);
              const feather = new Graphics();
              feather.circle(0, 0, 6).fill({ color: 0xffe485 });
              feather.x = owlContainer.x;
              feather.y = owlContainer.y;
              vfxLayer.addChild(feather);
              projectiles.push({
                graphic: feather,
                x: owlContainer.x,
                y: owlContainer.y,
                targetMobId: target.id,
                speed: 620,
                amount: 8 + stats.owlRank * 6,
                isCrit: false,
              });
            }
          }
        } else {
          owlContainer.visible = false;
        }

        // Hero spring standee animation
        if (moving) heroState.walkBob += dt * 13;
        else heroState.walkBob = 0;
        const hopLift = heroState.hopTimer > 0 ? Math.sin((heroState.hopTimer / 0.28) * Math.PI) * 28 : 0;
        const walkLift = moving ? Math.abs(Math.sin(heroState.walkBob)) * 7 : 0;
        const idleBreath = Math.sin(elapsed * 3.1) * 0.025;
        const lungeScale = heroState.castLunge > 0 ? Math.sin((heroState.castLunge / 0.18) * Math.PI) * 0.1 : 0;

        heroShadow.x = heroState.x;
        heroShadow.y = heroState.y + 4;
        heroShadow.scale.set(1 - hopLift * 0.008);

        heroContainer.x = heroState.x;
        heroContainer.y = heroState.y - hopLift - walkLift;
        heroContainer.scale.set(
          heroState.facing * (1 - idleBreath + lungeScale),
          1 + idleBreath + lungeScale * 0.6,
        );
        heroContainer.rotation = moving ? Math.sin(heroState.walkBob) * 0.05 : 0;
        heroContainer.zIndex = heroState.y;
        if (heroSprite instanceof Sprite) {
          heroSprite.tint = heroState.hurtFlash > 0 ? 0xff9d94 : heroState.poisonDebuff ? 0xc2ffbe : 0xffffff;
        }

        // Smooth camera follow clamped cleanly to active area dimensions
        const dims = getAreaDimensions(currentArea);
        const halfW = pixiApp.screen.width * 0.5;
        const halfH = pixiApp.screen.height * 0.5;
        const desiredCamX = dims.width <= pixiApp.screen.width ? dims.width * 0.5 : Math.max(halfW, Math.min(dims.width - halfW, heroState.x));
        const desiredCamY = dims.height <= pixiApp.screen.height ? dims.height * 0.5 : Math.max(halfH, Math.min(dims.height - halfH, heroState.y));
        camera.x += (desiredCamX - camera.x) * Math.min(1, dt * 7.5);
        camera.y += (desiredCamY - camera.y) * Math.min(1, dt * 7.5);

        const shakeX = heroState.screenShake > 0 ? (Math.random() - 0.5) * heroState.screenShake * 2 : 0;
        const shakeY = heroState.screenShake > 0 ? (Math.random() - 0.5) * heroState.screenShake * 2 : 0;
        world.x = Math.round(halfW - camera.x + shakeX);
        world.y = Math.round(halfH - camera.y + shakeY);

        // Phoenix Mortar high-arcing meteors -> explosion + 4s Burning Hearth Patch!
        for (let i = mortarArcs.length - 1; i >= 0; i--) {
          const m = mortarArcs[i];
          m.age += dt;
          const t = Math.min(1, m.age / m.duration);
          const arcLift = Math.sin(t * Math.PI) * 125;
          m.graphic.x = m.startX + (m.targetX - m.startX) * t;
          m.graphic.y = m.startY + (m.targetY - m.startY) * t - arcLift;
          m.graphic.scale.set(0.85 + Math.sin(t * Math.PI) * 0.45);

          if (t >= 1) {
            spawnRing(m.targetX, m.targetY, m.radius, 0xff7b29, 0.48);
            heroState.screenShake = Math.max(heroState.screenShake, 6);
            cozyAudio.playRattleSlamImpact();

            for (const mob of activeArea.mobs) {
              if (mob.alive && isMobActiveForTea(mob) && distance({ x: m.targetX, y: m.targetY }, mob) <= m.radius) {
                applyDamageToMob(mob, m.amount, m.isCrit, 'phoenix_mortar');
              }
            }

            const patchG = new Graphics();
            hazardLayer.addChild(patchG);
            groundHazards.push({
              graphic: patchG,
              x: m.targetX,
              y: m.targetY,
              radius: m.radius * 0.85,
              remainingSec: 4.0,
              tickAccum: 0.45,
              tickDamage: Math.max(6, Math.round(m.amount * 0.28 * (1 + stats.mortarPatchBonusPct))),
            });

            m.graphic.destroy();
            mortarArcs.splice(i, 1);
          }
        }

        // Burning Hearth Patches
        for (let i = groundHazards.length - 1; i >= 0; i--) {
          const hz = groundHazards[i];
          hz.remainingSec -= dt;
          if (hz.remainingSec <= 0) {
            hz.graphic.destroy();
            groundHazards.splice(i, 1);
            continue;
          }
          const pulse = 0.85 + 0.15 * Math.sin(elapsed * 10 + i);
          hz.graphic.clear();
          hz.graphic
            .ellipse(hz.x, hz.y, hz.radius * pulse, hz.radius * 0.65 * pulse)
            .fill({ color: 0xff7326, alpha: Math.min(0.32, hz.remainingSec * 0.16) })
            .stroke({ color: 0xffd15c, width: 2, alpha: Math.min(0.75, hz.remainingSec * 0.4) });

          hz.tickAccum += dt;
          if (hz.tickAccum >= 0.65) {
            hz.tickAccum = 0;
            for (const mob of activeArea.mobs) {
              if (mob.alive && isMobActiveForTea(mob) && distance(hz, mob) <= hz.radius) {
                applyDamageToMob(mob, hz.tickDamage, false, undefined, true);
              }
            }
          }
        }

        // Beams fade
        for (let i = beams.length - 1; i >= 0; i--) {
          const b = beams[i];
          b.age += dt;
          if (b.age >= b.duration) {
            b.graphic.destroy();
            beams.splice(i, 1);
          } else {
            b.graphic.alpha = 1 - b.age / b.duration;
          }
        }

        // Delayed Chase Epic Briar Echo pulses
        for (let i = delayedPulses.length - 1; i >= 0; i--) {
          const dp = delayedPulses[i];
          dp.delay -= dt;
          if (dp.delay <= 0) {
            delayedPulses.splice(i, 1);
            spawnRing(dp.x, dp.y - 12, dp.radius, 0xc97dff, 0.42);
            const rank = getUnlockedSpellRank(rpg.level);
            for (const mob of activeArea.mobs) {
              if (mob.alive && isMobActiveForTea(mob) && distance(dp, mob) <= dp.radius) {
                const roll = rollSpellEffect(SPELL_MAP.briar_nova, rank, stats.power, rng, stats.critChance, dp.mult);
                applyDamageToMob(mob, roll.amount, roll.isCrit, 'briar_nova', true);
              }
            }
          }
        }

        // Telegraphs
        for (let i = telegraphs.length - 1; i >= 0; i--) {
          const t = telegraphs[i];
          t.data.elapsed += dt;
          if (t.data.followSource) {
            const srcMob = activeArea.mobs.find((m) => m.id === t.data.sourceMobId);
            if (srcMob && srcMob.alive) {
              t.data.x = srcMob.x;
              t.data.y = srcMob.y;
            }
          }

          const pct = Math.min(1, t.data.elapsed / t.data.duration);
          const flashPulse = t.data.isRattleEnrage ? 0.5 + 0.5 * Math.sin(elapsed * 26) : 0;

          t.graphic.clear();
          t.graphic
            .circle(t.data.x, t.data.y, t.data.radius)
            .fill({ color: t.data.color, alpha: 0.14 + pct * 0.2 + flashPulse * 0.08 })
            .stroke({ color: t.data.isRattleEnrage ? 0xffef7a : t.data.color, width: t.data.isRattleEnrage ? 4 : 2.5, alpha: 0.92 });
          t.graphic
            .circle(t.data.x, t.data.y, t.data.radius * pct)
            .fill({ color: t.data.color, alpha: 0.28 });

          if (pct >= 1) {
            spawnRing(t.data.x, t.data.y, t.data.radius + 18, t.data.color, 0.38);
            if (t.data.isRattleEnrage) {
              cozyAudio.playRattleSlamImpact();
              heroState.screenShake = Math.max(heroState.screenShake, 12);
            }
            const inZone = distance(heroState, t.data) <= t.data.radius;
            if (inZone && (t.data.isRattleEnrage || heroState.hopTimer <= 0.05)) {
              const finalDmg = t.data.maxHpPctDamage
                ? computeMarcusRattleSlamDamage(stats.maxHp)
                : t.data.damage;
              damageHero(finalDmg, t.data.label, { bypassWard: Boolean(t.data.isRattleEnrage) });
            } else if (t.data.isRattleEnrage) {
              spawnFloatingText(heroState.x, heroState.y - 96, 'DODGED RATTLE!', '#85f2a6', true);
            }
            t.graphic.destroy();
            telegraphs.splice(i, 1);
          }
        }

        // Update Mobs (Proximity Pack Aggro + World Tier Scaling + Heroic Affixes!)
        let selectedMob: MobEntity | null = null;
        const heroInWild = currentArea !== 'overworld' || distance(heroState, CAMPFIRE_POS) > 250;

        for (const mob of activeArea.mobs) {
          const vis = mobVisuals.get(mob.id);
          if (!vis) continue;

          if (!isMobActiveForTea(mob) || !mob.alive) {
            vis.container.visible = false;
            vis.shadow.visible = false;
            continue;
          }

          if (mob.lanternMarkTimer && mob.lanternMarkTimer > 0) {
            mob.lanternMarkTimer = Math.max(0, mob.lanternMarkTimer - dt);
            vis.markRing.visible = true;
            vis.markRing.clear();
            vis.markRing
              .ellipse(0, -4, mob.tier === 'actboss' ? 52 : 30, mob.tier === 'actboss' ? 20 : 12)
              .stroke({ color: 0x5cf2d6, width: 2.5, alpha: 0.8 });
          } else {
            vis.markRing.visible = false;
          }

          if (mob.poisonBurnTimer && mob.poisonBurnTimer > 0) {
            mob.poisonBurnTimer -= dt;
            mob.poisonBurnTick = (mob.poisonBurnTick ?? 0.9) - dt;
            if (mob.poisonBurnTick <= 0) {
              mob.poisonBurnTick = 0.95;
              applyDamageToMob(mob, Math.max(5, Math.round(stats.power * 0.45)), false, undefined, true);
              if (!mob.alive) continue;
            }
          }

          vis.container.visible = true;
          vis.shadow.visible = true;

          if (mob.isDummy) {
            vis.shadow.x = mob.x;
            vis.shadow.y = mob.y + 4;
            vis.container.x = mob.x;
            vis.container.y = mob.y;
            vis.container.zIndex = mob.y;
            if (mob.hitFlash > 0) {
              mob.hitFlash = Math.max(0, mob.hitFlash - dt);
              vis.container.rotation = Math.sin(mob.hitFlash * 55) * 0.16;
            } else {
              vis.container.rotation = 0;
            }
            if (mob.id === heroState.selectedMobId) selectedMob = mob;
            continue;
          }

          mob.wanderPhase += dt * (mob.isElite ? 0.65 : 1.0);
          mob.x += mob.knockVx * dt;
          mob.y += mob.knockVy * dt;
          mob.knockVx *= Math.pow(0.002, dt);
          mob.knockVy *= Math.pow(0.002, dt);

          const distToHero = distance(mob, heroState);
          const distFromHome = distance(mob, { x: mob.homeX, y: mob.homeY });

          // Proximity Pack Aggro outside Campfire Sanctuary
          const aggroRadius = mob.kind === 'marcus_rattlesnake' ? 275 : 168;
          if (heroInWild && distToHero < aggroRadius && mob.aggroTimer <= 0) {
            mob.aggroTimer = 9.0;
            for (const buddy of activeArea.mobs) {
              if (buddy.alive && isMobActiveForTea(buddy) && buddy.id !== mob.id && buddy.aggroTimer <= 0 && distance(mob, buddy) <= 185) {
                buddy.aggroTimer = 8.5;
              }
            }
            if (mob.kind === 'marcus_rattlesnake') {
              heroState.selectedMobId = mob.id;
              setStatus('🐍 Marcus De Rattlesnake hisses! Watch for his 3-second Enrage Rattle!');
            }
          }

          if (distFromHome > (currentArea === 'marcus_sanctum' ? 680 : 380)) {
            mob.aggroTimer = 0;
            mob.rattlingTimer = 0;
          }

          const isRattling = (mob.rattlingTimer ?? 0) > 0;
          const isStaggered = (mob.staggerTimer ?? 0) > 0;
          if (isStaggered) {
            mob.staggerTimer = Math.max(0, (mob.staggerTimer ?? 0) - dt);
          } else if (isRattling) {
            mob.rattlingTimer = Math.max(0, (mob.rattlingTimer ?? 0) - dt);
            heroState.screenShake = Math.max(heroState.screenShake, 2.2);
          } else if (mob.aggroTimer > 0) {
            mob.aggroTimer = Math.max(0, mob.aggroTimer - dt);
            if (distToHero > 74 && distToHero < 420) {
              const dx = heroState.x - mob.x;
              const dy = heroState.y - mob.y;
              const swiftMult = mob.heroicAffix === 'swift' ? 1.32 : 1.0;
              const baseChase =
                mob.kind === 'rattling_hatchling'
                  ? 110
                  : mob.kind === 'marcus_rattlesnake'
                    ? 88
                    : mob.kind === 'bramble_boar' || mob.kind === 'thornback_matriarch'
                      ? 96
                      : 72;
              mob.x += (dx / distToHero) * baseChase * swiftMult * dt;
              mob.y += (dy / distToHero) * baseChase * swiftMult * dt;
            }

            mob.attackCooldown -= dt;
            const dmgScale = tierCfg.dmgMult;

            if (mob.kind === 'marcus_rattlesnake' && mob.attackCooldown <= 0 && distToHero < 340) {
              mob.attackCooldown = mob.phase2Triggered ? 1.95 : 2.25;
              if (distToHero <= 96) {
                damageHero(Math.round(14 * dmgScale), mob.name);
                heroState.poisonDebuff = applyVenomStack(heroState.poisonDebuff, mob.name);
                cozyAudio.playPoisonHiss();
                spawnFloatingText(heroState.x, heroState.y - 102, '☠ Poisoned!', '#89f062', false);
              } else {
                const fanAngles = mob.phase2Triggered ? [-0.22, 0.22] : [0];
                const baseAng = Math.atan2(heroState.y - 36 - (mob.y - 60), heroState.x - mob.x);
                cozyAudio.playPoisonHiss();
                for (const offset of fanAngles) {
                  const glob = new Graphics();
                  glob.circle(0, 0, 9).fill({ color: 0x7df562, alpha: 0.95 }).stroke({ color: 0x1b3314, width: 2 });
                  glob.x = mob.x;
                  glob.y = mob.y - 60;
                  vfxLayer.addChild(glob);
                  projectiles.push({
                    graphic: glob,
                    x: mob.x,
                    y: mob.y - 60,
                    vx: offset !== 0 ? Math.cos(baseAng + offset) * 320 : undefined,
                    vy: offset !== 0 ? Math.sin(baseAng + offset) * 320 : undefined,
                    lifeSec: offset !== 0 ? 1.35 : undefined,
                    targetHero: true,
                    speed: 320,
                    amount: Math.round(10 * dmgScale),
                    isCrit: false,
                    appliesVenom: true,
                    sourceName: mob.name,
                  });
                }
              }
            } else if (mob.kind === 'hollow_stalker' && mob.attackCooldown <= 0 && distToHero < 340) {
              mob.attackCooldown = 2.6;
              const baseAng = Math.atan2(heroState.y - 36 - (mob.y - 44), heroState.x - mob.x);
              for (const spread of [-0.26, 0, 0.26]) {
                const orb = new Graphics();
                orb.circle(0, 0, 8).fill({ color: 0xc97dff, alpha: 0.95 }).stroke({ color: 0x261233, width: 2 });
                orb.x = mob.x;
                orb.y = mob.y - 44;
                vfxLayer.addChild(orb);
                projectiles.push({
                  graphic: orb,
                  x: mob.x,
                  y: mob.y - 44,
                  vx: Math.cos(baseAng + spread) * 270,
                  vy: Math.sin(baseAng + spread) * 270,
                  lifeSec: 1.5,
                  targetHero: true,
                  speed: 270,
                  amount: Math.round(15 * dmgScale),
                  isCrit: false,
                  appliesVenom: mob.heroicAffix === 'venomous',
                  sourceName: mob.name,
                });
              }
            } else if (mob.kind === 'lantern_wisp' && mob.attackCooldown <= 0 && distToHero < 290) {
              mob.attackCooldown = 2.5;
              const orb = new Graphics();
              orb.circle(0, 0, 7).fill({ color: 0x7ef5e3, alpha: 0.95 }).stroke({ color: 0x1e403b, width: 2 });
              orb.x = mob.x;
              orb.y = mob.y - 38;
              vfxLayer.addChild(orb);
              projectiles.push({
                graphic: orb,
                x: mob.x,
                y: mob.y - 38,
                targetHero: true,
                speed: 240,
                amount: Math.round((6 + mob.level * 2) * dmgScale),
                isCrit: false,
                appliesVenom: mob.heroicAffix === 'venomous',
                sourceName: mob.name,
              });
            } else if ((mob.kind === 'pine_viper' || mob.kind === 'rattling_hatchling') && distToHero <= 82 && mob.attackCooldown <= 0) {
              mob.attackCooldown = mob.kind === 'rattling_hatchling' ? 1.75 : 2.1;
              damageHero(Math.round((mob.kind === 'rattling_hatchling' ? 9 : 11) * dmgScale), mob.name);
              if (!heroState.poisonDebuff || heroState.poisonDebuff.stacks < 2) {
                heroState.poisonDebuff = applyVenomStack(heroState.poisonDebuff, mob.name);
                cozyAudio.playPoisonHiss();
              }
            } else if (distToHero <= 78 && mob.attackCooldown <= 0) {
              mob.attackCooldown = mob.isElite ? 2.1 : 1.9;
              damageHero(Math.round((mob.isElite ? 16 : 6 + mob.level * 2) * dmgScale), mob.name);
              if (mob.heroicAffix === 'venomous') {
                heroState.poisonDebuff = applyVenomStack(heroState.poisonDebuff, mob.name);
                cozyAudio.playPoisonHiss();
              }
            }

            // Specials + Heroic Ember-Ringed affix
            if (mob.kind === 'marcus_rattlesnake') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 340) {
                mob.specialCooldown = mob.phase2Triggered ? 6.8 : 8.8;
                mob.rattlingTimer = MARCUS_RATTLE_DURATION_SEC;
                spawnBossTelegraph({
                  mob,
                  x: mob.x,
                  y: mob.y,
                  radius: MARCUS_RATTLE_RADIUS,
                  duration: MARCUS_RATTLE_DURATION_SEC,
                  damage: computeMarcusRattleSlamDamage(stats.maxHp),
                  maxHpPctDamage: 0.5,
                  followSource: true,
                  isRattleEnrage: true,
                  label: "Marcus's Enrage Rattle",
                  color: 0xff3d3d,
                });
                spawnFloatingText(mob.x, mob.y - 145, 'RATTLING! RUN!!', '#ffdf66', true);
              }
            } else if (mob.kind === 'hollow_stalker') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 320) {
                mob.specialCooldown = 5.0;
                spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: 92,
                  duration: 1.3,
                  damage: Math.round(28 * dmgScale),
                  label: 'Lantern Eclipse Ring',
                  color: 0xc97dff,
                });
              }
            } else if (mob.kind === 'pine_viper') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 230) {
                mob.specialCooldown = 5.6;
                spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: 52,
                  duration: 1.1,
                  damage: Math.round(16 * dmgScale),
                  label: 'Viper Venom Lunge',
                  color: 0x76f065,
                });
              }
            } else if (mob.kind === 'thornback_matriarch' || mob.isElite || mob.kind === 'bramble_boar') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 290) {
                const isMatriarch = mob.kind === 'thornback_matriarch';
                mob.specialCooldown = isMatriarch ? 4.3 : mob.isElite ? 4.8 : 6.4;
                spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: isMatriarch ? 86 : mob.isElite ? 76 : 54,
                  duration: isMatriarch ? 1.25 : mob.isElite ? 1.35 : 1.1,
                  damage: Math.round((isMatriarch ? 28 : mob.isElite ? 24 : 15) * dmgScale),
                  label: isMatriarch ? 'Matriarch Thorn Rush' : mob.isElite ? 'Elder Spore Slam' : 'Bramble Charge',
                  color: isMatriarch ? 0xff914d : mob.isElite ? 0xff7043 : 0xf2a93b,
                });
              }
            } else if (mob.heroicAffix === 'ember_ringed') {
              mob.specialCooldown -= dt;
              if (mob.specialCooldown <= 0 && distToHero < 260) {
                mob.specialCooldown = 5.8;
                spawnBossTelegraph({
                  mob,
                  x: heroState.x,
                  y: heroState.y,
                  radius: 70,
                  duration: 1.25,
                  damage: Math.round(22 * dmgScale),
                  label: 'Heroic Ember Ring',
                  color: 0xff6b2b,
                });
              }
            }
          } else {
            const targetX = mob.homeX + Math.cos(mob.wanderPhase) * 26;
            const targetY = mob.homeY + Math.sin(mob.wanderPhase * 0.8) * 18;
            mob.x += (targetX - mob.x) * Math.min(1, dt * 1.8);
            mob.y += (targetY - mob.y) * Math.min(1, dt * 1.8);
          }

          const rattleJitterX = isRattling ? Math.sin(elapsed * 85) * 9 : 0;
          const rattleJitterY = isRattling ? Math.cos(elapsed * 95) * 4 : 0;
          const floatOffset =
            mob.kind === 'lantern_wisp' || mob.kind === 'hollow_stalker'
              ? Math.sin(elapsed * 3.8 + mob.wanderPhase) * 8
              : 0;
          const bounce = Math.sin(elapsed * 3.6 + mob.wanderPhase) * 0.05;

          vis.shadow.x = mob.x;
          vis.shadow.y = mob.y + 4;
          vis.container.x = mob.x + rattleJitterX;
          vis.container.y = mob.y + rattleJitterY - floatOffset;
          vis.container.zIndex = mob.y;

          if (vis.sprite instanceof Sprite) {
            const dir = mob.aggroTimer > 0 && heroState.x < mob.x ? -1 : 1;
            const rageScale = isRattling ? 1.08 + Math.sin(elapsed * 42) * 0.04 : 1;
            vis.sprite.scale.set(dir * mob.scale * (1 + bounce) * rageScale, mob.scale * (1 - bounce) * rageScale);
            if (isRattling) {
              vis.sprite.tint = Math.sin(elapsed * 32) > 0 ? 0xff9d7a : 0xffe478;
            } else if (isStaggered) {
              vis.sprite.tint = 0xffe485;
            } else if (mob.hitFlash > 0) {
              mob.hitFlash -= dt;
              vis.sprite.tint = 0xffc6a8;
            } else {
              vis.sprite.tint =
                mob.kind === 'hollow_stalker'
                  ? 0xd9a8ff
                  : mob.heroicAffix === 'ember_ringed'
                    ? 0xffcf9e
                    : 0xffffff;
            }
          }

          const pct = Math.max(0, mob.hp / mob.maxHp);
          vis.hpBarFill.clear();
          if (pct > 0) {
            vis.hpBarFill
              .roundRect(-vis.barW / 2 + 1, vis.barY + 1, Math.max(2, (vis.barW - 2) * pct), mob.tier === 'actboss' ? 7 : 5, 2)
              .fill({ color: mob.tier === 'actboss' ? 0xff6b4a : mob.isElite ? 0xf2a93b : 0xd95d52 });
          }

          if (mob.id === heroState.selectedMobId) selectedMob = mob;
        }

        // Target ground ring
        if (selectedMob) {
          targetRing.visible = true;
          targetRing.clear();
          const pulse = 1 + Math.sin(elapsed * 6) * 0.06;
          const rx = (selectedMob.tier === 'actboss' ? 56 : selectedMob.isElite ? 42 : 30) * pulse;
          const ry = (selectedMob.tier === 'actboss' ? 23 : selectedMob.isElite ? 17 : 13) * pulse;
          targetRing
            .ellipse(selectedMob.x, selectedMob.y + 4, rx, ry)
            .stroke({ color: selectedMob.tier === 'actboss' ? 0xff8a5c : 0xffcf5c, width: 2.8, alpha: 0.94 });
        } else {
          targetRing.visible = false;
        }

        // Projectiles
        for (let i = projectiles.length - 1; i >= 0; i--) {
          const p = projectiles[i];
          if (p.targetHero) {
            if (p.vx !== undefined && p.vy !== undefined) {
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.graphic.x = p.x;
              p.graphic.y = p.y;
              p.lifeSec = (p.lifeSec ?? 1.2) - dt;
              const hitDist = Math.hypot(heroState.x - p.x, heroState.y - 36 - p.y);
              if (hitDist < 24) {
                if (heroState.hopTimer <= 0.05) {
                  damageHero(p.amount, p.sourceName ?? 'Projectile');
                  if (p.appliesVenom) {
                    heroState.poisonDebuff = applyVenomStack(heroState.poisonDebuff, p.sourceName ?? 'Marcus');
                  }
                } else {
                  spawnFloatingText(heroState.x, heroState.y - 84, 'Hopped!', '#d8f5df', false);
                }
                p.graphic.destroy();
                projectiles.splice(i, 1);
              } else if (p.lifeSec <= 0) {
                p.graphic.destroy();
                projectiles.splice(i, 1);
              }
              continue;
            }
            const dx = heroState.x - p.x;
            const dy = heroState.y - 36 - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 22) {
              if (heroState.hopTimer <= 0.05) {
                damageHero(p.amount, p.sourceName ?? 'Venom Spit');
                if (p.appliesVenom) {
                  heroState.poisonDebuff = applyVenomStack(heroState.poisonDebuff, p.sourceName ?? 'Marcus');
                }
              } else {
                spawnFloatingText(heroState.x, heroState.y - 84, 'Hopped!', '#d8f5df', false);
              }
              p.graphic.destroy();
              projectiles.splice(i, 1);
            } else {
              p.x += (dx / dist) * p.speed * dt;
              p.y += (dy / dist) * p.speed * dt;
              p.graphic.x = p.x;
              p.graphic.y = p.y;
            }
            continue;
          }

          const mob = activeArea.mobs.find((m) => m.id === p.targetMobId);
          if (!mob || !mob.alive) {
            p.graphic.destroy();
            projectiles.splice(i, 1);
            continue;
          }
          const tx = mob.x;
          const ty = mob.y - 38;
          const dx = tx - p.x;
          const dy = ty - p.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 20) {
            spawnRing(tx, ty, 44, 0xffc857, 0.25);
            applyDamageToMob(mob, p.amount, p.isCrit, p.spellId);
            p.graphic.destroy();
            projectiles.splice(i, 1);
          } else {
            p.x += (dx / dist) * p.speed * dt;
            p.y += (dy / dist) * p.speed * dt;
            p.graphic.x = p.x;
            p.graphic.y = p.y;
          }
        }

        // Expanding rings
        for (let i = rings.length - 1; i >= 0; i--) {
          const r = rings[i];
          r.age += dt;
          if (r.age >= r.duration) {
            r.graphic.destroy();
            rings.splice(i, 1);
            continue;
          }
          const t = r.age / r.duration;
          const radius = 12 + (r.maxRadius - 12) * (1 - Math.pow(1 - t, 3));
          r.graphic.clear();
          r.graphic
            .circle(r.x, r.y, radius)
            .stroke({ color: r.color, width: 4 * (1 - t) + 1, alpha: (1 - t) * 0.9 });
        }

        // Dust puffs
        for (let i = dustPuffs.length - 1; i >= 0; i--) {
          const dp = dustPuffs[i];
          dp.age += dt;
          if (dp.age >= dp.duration) {
            dp.graphic.destroy();
            dustPuffs.splice(i, 1);
            continue;
          }
          const t = dp.age / dp.duration;
          dp.graphic.x += dp.vx * dt;
          dp.graphic.y += dp.vy * dt;
          dp.graphic.scale.set(1 + t * 0.9);
          dp.graphic.alpha = (1 - t) * 0.45;
        }

        // Floating combat text
        for (let i = floatTexts.length - 1; i >= 0; i--) {
          const f = floatTexts[i];
          f.age += dt;
          if (f.age >= f.duration) {
            f.text.destroy();
            floatTexts.splice(i, 1);
            continue;
          }
          const t = f.age / f.duration;
          f.text.y += f.vy * dt;
          f.text.alpha = t < 0.65 ? 1 : 1 - (t - 0.65) / 0.35;
        }

        if (currentArea === 'overworld') weather.update(dt, elapsed);
        entityLayer.sortableChildren = true;

        hudSyncAccum += dt;
        if (hudSyncAccum >= 0.08) {
          hudSyncAccum = 0;
          pushHud();
        }
      });
    }

    void boot();

    return () => {
      cancelled = true;
      cozyAudio.stopMarcusRattle();
      bridgeRef.current = null;
      for (const off of cleanupListeners) off();
      if (app) {
        app.destroy(true);
        app = null;
      }
    };
  }, [bridgeRef]);

  return <div ref={hostRef} className="hb-canvas-host" aria-label="Hearthbound Act 1 Misty Pinewood" />;
}
