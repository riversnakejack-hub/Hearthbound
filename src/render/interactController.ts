import { countLanterns, isShrineAwake } from '../sim/vows';
import { isSold } from '../sim/stall';
import { getFlask } from '../sim/flask';
import { ORDERS_BOARD_POS } from '../data/garden';
import { countFillableOrders, formatGrowTime, getNextSeed } from '../sim/garden';
import { COTTAGE_EXIT_POS, COTTAGE_WORKBENCH_POS, FURNITURE_MAP, GARDEN_PLOT_SPOTS, HOME_COMPANION_MAP, SEED_MAP } from '../data/housing';
import { JOKE_EXIT_POS, STRANGE_PORTAL_CAMP_POS } from '../data/jokeLevel';
import { SNAIL_CAMP_POS, SNAIL_DUST_TREAT_COST, SNAIL_FEEDINGS_REQUIRED, SNAIL_NAME } from '../data/mount';
import { VISITOR_MAP, VISITOR_POS } from '../data/visitors';
import { ACT2_FLOODGATES } from '../sim/act2World';
import { ACT_HOMES } from '../sim/actHomes';
import { distance } from '../sim/combat';
import { getNearestDoor, isAtGardenDoor } from '../sim/cottageRoom';
import { KETTLE_DESCEND_POS, KETTLE_EXIT_POS, KETTLE_HATCH_ACT1_POS } from '../sim/deepKettle';
import { describeUse, getUsable } from '../sim/furnitureUse';
import {
  COTTAGE_GATE_ACT1_POS,
  countReadyGardenPlots,
  getPlotProgress,
  getRoomLock,
  hasRoom,
} from '../sim/housing';
import { canUnlockStrangePortal } from '../sim/jokeLevel';
import { canGrantWish, describeWish } from '../sim/visitors';
import { WAYSTONES } from '../sim/waystones';
import { ELDER_NPC_POS, STASH_POS } from '../sim/world';
import type {
  Act1QuestState,
  ActId,
  AreaId,
  BuiltRoomId,
  HeroHudSnapshot,
  HomeCompanionId,
  HomeRoomId,
  HousingState,
  JokeLevelState,
  MobEntity,
  PersistentRpgState,
  PlacedFurniture,
  PortalDef,
  ResidentId,
  SnailMountState,
  Vec2,
} from '../sim/types';
import { isOverworldArea, type AreaRuntimeState } from './areaRuntime';

export type InteractPrompt = HeroHudSnapshot['interactPrompt'];

export interface InteractFindContext {
  currentArea: AreaId;
  activeAct: ActId;
  activeArea: AreaRuntimeState;
  heroPos: Vec2;
  rpg: PersistentRpgState;
  stashMax: number;
  cottageRoom: HomeRoomId;
  cottageReturnAct: ActId;
  seat: { uid: string; from: Vec2 } | null;
  liftedPiece: PlacedFurniture | null;
  kettleFloor: number;
  kettleFloorCleared: boolean;
  openedFloodgates: ReadonlySet<string>;
  getHousing: () => HousingState;
  getSnailMount: () => SnailMountState;
  getJokeLevel: () => JokeLevelState;
  getQuestState: () => Act1QuestState;
  getStops: () => ReadonlyArray<{ id: string; lit: boolean }>;
  getGate: () => { x: number; y: number; name: string; keeper: string; keeperId: string };
  describeGateNeeds: (quest: Act1QuestState, act: ActId) => string;
  getPortalKeeper: (portal: PortalDef) => MobEntity | null | undefined;
  getWildPrompt: () => InteractPrompt;
  getFavorPrompt: () => InteractPrompt;
  getChestPrompt: () => { id: string; dist: number; title: string; subtitle: string } | null;
  getCoastPrompt: () => InteractPrompt;
  /** Doors to places that are not finished yet. */
  getQuestPrompt: () => InteractPrompt;
  /** Foes are after the hero, so a window over half the screen is the last thing meant. */
  isHunted: () => boolean;
  getTreasurePrompt: () => InteractPrompt;
  getCampLifePrompt: () => InteractPrompt;
  getNearestHomeCompanion: (pos: Vec2) => { id: HomeCompanionId; dist: number; asleep: boolean; isOn: string | null } | null;
}

export interface InteractExecuteContext {
  activeArea: AreaRuntimeState;
  onTradeMerchant: () => void;
  onClimbDownHatch: () => void;
  onLightQuestSpot: () => void;
  onGrabStar: () => void;
  onDigTreasure: () => void;
  onFish: () => void;
  onToggleDrawer: (drawer: 'character' | 'talents' | 'acts' | 'camp' | 'rowan' | 'stash' | 'orin' | 'travel' | 'quests' | 'housing' | ResidentId | null) => void;
  onTravelToAct: (act: ActId) => void;
  onReadBottle: (id: string) => void;
  onEnterCottage: () => void;
  onExitCottage: () => void;
  onPetAtHome: (id: HomeCompanionId) => void;
  onUseFurniture: (uid: string) => void;
  onUseDoor: (id: BuiltRoomId) => void;
  onGardenDoor: () => void;
  onOpenChest: (id: string | undefined) => void;
  onOpenFlaskWell: () => void;
  onOpenCampWindow: (which: 'vows' | 'stall') => void;
  onFavor: () => void;
  onHarbor: () => void;
  /** A shy animal, or the day's parcel beside it. */
  onPet: () => void;
  onTalkToVisitor: () => void;
  onGardenPlotInteract: (plotIndex: number) => void;
  onOpenOrders: () => void;
  onEnterDeepKettle: () => void;
  onExitDeepKettle: () => void;
  onDescendKettle: () => void;
  onInteractCampSnail: () => void;
  onInteractStrangePortal: () => void;
  onExitJokeLevel: () => void;
  onToggleFloodgate: (id: string) => void;
  onTouchGate: () => void;
  onTryUsePortal: (portal: PortalDef, viaKey: boolean) => void;
}

/** Out in the garden: the orders board, or the nearest bed. A giant crop can be picked from either of its beds. */
function getGardenPrompt(heroPos: Vec2, housing: HousingState): InteractPrompt {
  let bestPlot: { idx: number; d: number } | null = null;
  for (const spot of GARDEN_PLOT_SPOTS) {
    const x = housing.plots[spot.index]?.giant ? spot.x + (spot.index % 2 === 0 ? 80 : -80) : spot.x;
    const d = Math.min(distance(heroPos, spot), distance(heroPos, { x, y: spot.y }));
    if (d < 92 && (!bestPlot || d < bestPlot.d)) bestPlot = { idx: spot.index, d };
  }
  if (distance(heroPos, ORDERS_BOARD_POS) < 96) {
    const ready = countFillableOrders(housing);
    return { keyLabel: 'E', title: '📋 Orders Board', subtitle: ready > 0 ? `You can fill ${ready} right now` : 'See what camp folk are hungry for', kind: 'orders_board' };
  }
  if (bestPlot) {
    const plot = housing.plots[bestPlot.idx];
    const seed = plot?.seedId ? SEED_MAP[plot.seedId] : null;
    const prog = plot ? getPlotProgress(plot) : { ready: false, remainingSec: 0 };
    const nextSeed = getNextSeed(housing);
    return {
      keyLabel: 'E',
      title: !seed
        ? `Garden Bed ${bestPlot.idx + 1} (Empty)`
        : prog.ready
          ? `Harvest ${seed.icon} ${seed.cropName}`
          : plot.watered
            ? `${seed.icon} ${seed.cropName} (${formatGrowTime(prog.remainingSec)})`
            : `Water ${seed.icon} ${seed.cropName}`,
      subtitle: !seed
        ? nextSeed
          ? `Plant ${SEED_MAP[nextSeed].icon} ${SEED_MAP[nextSeed].cropName} (${housing.seeds[nextSeed]} left). Pick another in 🏡 Cottage`
          : 'No seeds left. Open the garden window to buy some'
        : prog.ready
          ? `Collect +${seed.yieldCount} ${seed.cropName} for buff cooking`
          : plot.watered
            ? 'Growing (wild kills ripen crops faster!)'
            : 'Water once to shave 25% off grow time',
      kind: 'garden_plot',
      targetId: String(bestPlot.idx),
    };
  }
  return null;
}

export function findNearestInteractablePrompt(ctx: InteractFindContext): InteractPrompt {
  const {
    currentArea,
    activeAct,
    activeArea,
    heroPos,
    rpg,
    stashMax,
    cottageRoom,
    cottageReturnAct,
    seat,
    liftedPiece,
    kettleFloor,
    kettleFloorCleared,
    openedFloodgates,
    getHousing,
    getSnailMount,
    getJokeLevel,
    getQuestState,
    getStops,
    getGate,
    describeGateNeeds,
    getPortalKeeper,
  } = ctx;

  const trader = ctx.getFavorPrompt() ?? ctx.getWildPrompt();
  if (trader) return trader;
  const hatch = ctx.getQuestPrompt() ?? ctx.getTreasurePrompt() ?? ctx.getCampLifePrompt();
  if (hatch) return hatch;

  if (currentArea === 'player_cottage') {
    const { visitor, placed } = getHousing();
    if (seat) {
      const { uid } = seat;
      const sat = placed.find((p) => p.uid === uid);
      return { keyLabel: 'E', title: 'Stand Up', subtitle: sat ? FURNITURE_MAP[sat.furnitureId].name : '', kind: 'furniture', targetId: uid };
    }
    const usable = getUsable(placed.filter((p) => p.uid !== liftedPiece?.uid), cottageRoom, heroPos);
    const isNearer = (at: Vec2) => !usable || distance(heroPos, at) <= usable.dist;
    if (visitor && cottageRoom === 'main' && distance(heroPos, VISITOR_POS) < 84 && isNearer(VISITOR_POS)) {
      const who = VISITOR_MAP[visitor.who];
      const ready = canGrantWish(getHousing());
      return {
        keyLabel: 'E',
        title: ready ? `Grant ${who.name}’s Wish` : `Talk to ${who.name}`,
        subtitle: describeWish(visitor.wish),
        kind: 'visitor',
      };
    }
    const door = getNearestDoor(heroPos, cottageRoom);
    if (door && isNearer(cottageRoom === 'main' ? door.door : door.exit)) {
      const isBuilt = hasRoom(getHousing(), door.id);
      return {
        keyLabel: 'E',
        title: cottageRoom !== 'main' ? 'Back to the Main Room' : isBuilt ? `Go to the ${door.name}` : `Build the ${door.name}`,
        subtitle: isBuilt
          ? (cottageRoom === 'main' ? door.blurb : 'Hearth, garden and the way out')
          : (getRoomLock(door.id, rpg) ?? `${door.blurb} · ✨ ${door.cost} Hearth Dust`),
        kind: 'cottage_door',
        targetId: door.id,
      };
    }
    if (isAtGardenDoor(heroPos, cottageRoom) && !usable) {
      const out = cottageRoom === 'main';
      return { keyLabel: 'E', title: out ? 'Out to the Garden' : 'Back Inside', subtitle: out ? 'Six beds, and the orders board' : 'Hearth, furniture and the way out', kind: 'garden_door' };
    }
    const inGarden = cottageRoom === 'garden' ? getGardenPrompt(heroPos, getHousing()) : null;
    if (inGarden) return inGarden;
    const friend = ctx.getNearestHomeCompanion(heroPos);
    if (friend && friend.dist < distance(heroPos, COTTAGE_WORKBENCH_POS) && (!usable || friend.isOn === usable.piece.uid)) {
      const { name } = HOME_COMPANION_MAP[friend.id];
      return {
        keyLabel: 'E',
        title: `Pet ${friend.id === 'owl' ? 'the ' : ''}${name}`,
        subtitle: friend.asleep ? 'Gently. Somebody is asleep' : 'Somebody is happy to see you',
        kind: 'home_companion',
        targetId: friend.id,
      };
    }
    if (usable && (cottageRoom !== 'main' || (usable.dist < distance(heroPos, COTTAGE_EXIT_POS) && usable.dist < distance(heroPos, COTTAGE_WORKBENCH_POS)))) {
      return { keyLabel: 'E', ...describeUse(usable.piece), kind: FURNITURE_MAP[usable.piece.furnitureId].use?.kind === 'trips' ? 'story_board' : 'furniture', targetId: usable.piece.uid };
    }
    if (cottageRoom !== 'main') return null;
    const dExit = distance(heroPos, COTTAGE_EXIT_POS);
    if (dExit < 96) {
      return {
        keyLabel: 'E',
        title: 'Step Back Outside to Camp',
        subtitle: `Return to ${ACT_HOMES[cottageReturnAct].name}`,
        kind: 'cottage_exit',
      };
    }
    const dWb = distance(heroPos, COTTAGE_WORKBENCH_POS);
    if (dWb < 110) {
      return {
        keyLabel: 'E',
        title: 'Decorate & Cook Hearth',
        subtitle: 'Place furniture, tend seeds & cook buff dishes',
        kind: 'cottage_workbench',
      };
    }
  }

  if (currentArea === 'steeped_pasture') {
    if (distance(heroPos, JOKE_EXIT_POS) < 120) {
      return {
        keyLabel: 'E',
        title: 'Step Back to Campfire Sanctuary',
        subtitle: 'Leave The Steeped Pasture',
        kind: 'joke_exit',
      };
    }
  }

  if (currentArea === 'deep_kettle') {
    const dExit = distance(heroPos, KETTLE_EXIT_POS);
    const dDesc = distance(heroPos, KETTLE_DESCEND_POS);
    if (dExit < 120 && dExit <= dDesc) {
      return {
        keyLabel: 'E',
        title: 'Climb Back to Camp',
        subtitle: `Leave Deep Kettle (Floor ${kettleFloor})`,
        kind: 'kettle_exit',
      };
    }
    if (dDesc < 125) {
      return {
        keyLabel: 'E',
        title: kettleFloorCleared ? `Descend to Floor ${kettleFloor + 1}` : `Floor ${kettleFloor} Sealed`,
        subtitle: kettleFloorCleared
          ? 'Next mutator, tougher foes & richer loot'
          : 'Defeat every foe on this floor to unlock',
        kind: 'kettle_descend',
      };
    }
  }

  if (isOverworldArea(currentArea) && distance(heroPos, ACT_HOMES[activeAct].vowShrine) < 74) {
    const lit = countLanterns(rpg.vows?.lit[activeAct]);
    return {
      keyLabel: 'E',
      title: 'The Vow Shrine',
      subtitle: !isShrineAwake(rpg, activeAct) ? 'Still dark. It wakes once this act’s story is over' : lit > 0 ? `${lit} ${lit === 1 ? 'lantern burns' : 'lanterns burn'}` : 'Make the road harder, and be paid for it',
      kind: 'vow_shrine',
    };
  }
  if (isOverworldArea(currentArea) && distance(heroPos, ACT_HOMES[activeAct].marketStall) < 82) {
    const sold = rpg.stall?.goods.filter((g) => isSold(g, Date.now())).length ?? 0;
    return { keyLabel: 'E', title: 'Your Market Stall', subtitle: sold > 0 ? `${sold} sold! Empty the till` : 'Put spare gear out for sale', kind: 'market_stall' };
  }

  // Right at the well, nothing else is meant
  if (isOverworldArea(currentArea) && distance(heroPos, ACT_HOMES[activeAct].flaskWell) < 62) {
    const flask = getFlask(rpg.flask);
    return { keyLabel: 'E', title: 'The Flask Well', subtitle: `Change what your Hearth Flask does. Now: ${flask.name}`, kind: 'flask_well' };
  }

  if (currentArea === 'overworld') {
    const dSnail = distance(heroPos, SNAIL_CAMP_POS[1]);
    const dStrange = distance(heroPos, STRANGE_PORTAL_CAMP_POS);
    const dCottage = distance(heroPos, COTTAGE_GATE_ACT1_POS);
    const dKettle = distance(heroPos, KETTLE_HATCH_ACT1_POS);
    const dRowan = distance(heroPos, ELDER_NPC_POS);
    const dStash = distance(heroPos, STASH_POS);
    if (
      !getSnailMount().mounted &&
      dSnail < 84 &&
      dSnail <= dCottage &&
      dSnail <= dKettle &&
      dSnail <= dRowan &&
      dSnail <= dStash &&
      dSnail <= dStrange
    ) {
      const sm = getSnailMount();
      return {
        keyLabel: 'E',
        title: sm.unlocked ? `Ride ${SNAIL_NAME}` : `Feed ${SNAIL_NAME} (${sm.feedings}/${SNAIL_FEEDINGS_REQUIRED})`,
        subtitle: sm.unlocked
          ? 'Hop aboard (+45% speed on roads · Hotkey Z)'
          : `1 garden crop or ${SNAIL_DUST_TREAT_COST} Dust a snack · After ${SNAIL_FEEDINGS_REQUIRED} he carries you`,
        kind: 'snail_npc',
      };
    }
    if (
      dStrange < 115 &&
      dStrange <= dCottage &&
      dStrange <= dKettle &&
      dStrange <= dRowan &&
      dStrange <= dStash
    ) {
      const jl = getJokeLevel();
      const check = canUnlockStrangePortal(
        { act1Completed: rpg.act1Completed, level: rpg.level, ownedFurniture: getHousing().ownedFurniture },
        rpg.hearthDust,
        jl,
      );
      return {
        keyLabel: 'E',
        title: jl.portalUnlocked ? 'The Strange Portal' : 'Suspicious Kettle Stone',
        subtitle: jl.portalUnlocked
          ? `Enter The Steeped Pasture (${jl.clears} clear${jl.clears === 1 ? '' : 's'})`
          : check.ok
            ? check.dustCost === 0
              ? 'Awaken portal (Free with tea-party cottage decor!)'
              : `Awaken portal (${check.dustCost} Hearth Dust)`
            : (check.reason ?? 'Clear Act 1 or reach Lv 7 to awaken'),
        kind: 'strange_portal',
      };
    }
    if (dCottage < 110 && dCottage <= dRowan && dCottage <= dStash && dCottage <= dKettle) {
      const ready = countReadyGardenPlots(getHousing());
      return {
        keyLabel: 'E',
        title: 'Hearthside Cottage & Garden',
        subtitle: ready > 0 ? `🌾 ${ready} garden crop${ready === 1 ? '' : 's'} ready to harvest!` : 'Decorate freely & grow buff crops',
        kind: 'cottage_gate',
      };
    }
    if (dKettle < 110 && dKettle <= dStash && dKettle <= dRowan) {
      const best = rpg.deepKettle?.bestFloor ?? 0;
      return {
        keyLabel: 'E',
        title: 'The Deep Kettle (Endless Delve)',
        subtitle: rpg.mapScrolls?.held.length ? `Map scrolls to open: ${rpg.mapScrolls.held.length}` : best > 0 ? `Enter Floor 1 · Personal Best: Floor ${best}` : 'Descend for rotating mutators, Brass & Bosses',
        kind: 'kettle_hatch',
      };
    }
    if (dStash < 115 && dStash <= dRowan) {
      return {
        keyLabel: 'E',
        title: 'Campfire Vault (Stash)',
        subtitle: `Store & withdraw gear (${rpg.stash.length}/${stashMax})`,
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

  const bottle = ctx.getCoastPrompt();
  if (bottle) return bottle;

  if (currentArea === 'act2_overworld' || currentArea === 'act3_overworld') {
    const home = ACT_HOMES[activeAct];
    const sailsTo = activeAct === 3 ? ACT_HOMES[2] : ACT_HOMES[1];
    const candidates: Array<{ dist: number; prompt: NonNullable<InteractPrompt> }> = [];
    const dOrin = distance(heroPos, home.orin!);
    if (dOrin < 120) {
      candidates.push({
        dist: dOrin,
        prompt: {
          keyLabel: 'E',
          title: 'Tinker-Smith Orin',
          subtitle: 'Hearth-Forging (+0→+5) & Hearth Runes',
          kind: 'orin',
        },
      });
    }
    const dRowan = distance(heroPos, home.rowan);
    if (dRowan < 120) {
      candidates.push({
        dist: dRowan,
        prompt: {
          keyLabel: 'E',
          title: 'Kettle-Keeper Rowan',
          subtitle: 'Mystery Relic Gamble & World Tiers',
          kind: 'rowan',
        },
      });
    }
    const dStash = distance(heroPos, home.stash);
    if (dStash < 120) {
      candidates.push({
        dist: dStash,
        prompt: {
          keyLabel: 'E',
          title: 'Campfire Vault (Stash)',
          subtitle: `Store & withdraw gear (${rpg.stash.length}/${stashMax})`,
          kind: 'stash',
        },
      });
    }
    const dSkiff = distance(heroPos, home.skiff!);
    if (dSkiff < 125) {
      candidates.push({
        dist: dSkiff,
        prompt: {
          keyLabel: 'E',
          title: `Lantern Skiff → Act ${sailsTo.act}`,
          subtitle: `Sail back to ${sailsTo.actName}`,
          kind: 'skiff',
          targetId: String(sailsTo.act),
        },
      });
    }
    const dCottage2 = distance(heroPos, home.cottageGate);
    if (dCottage2 < 115) {
      const ready = countReadyGardenPlots(getHousing());
      candidates.push({
        dist: dCottage2,
        prompt: {
          keyLabel: 'E',
          title: 'Hearthside Cottage & Garden',
          subtitle: ready > 0 ? `🌾 ${ready} garden crop${ready === 1 ? '' : 's'} ready to harvest!` : 'Decorate freely & grow buff crops',
          kind: 'cottage_gate',
        },
      });
    }
    const dKettle2 = distance(heroPos, home.kettleHatch);
    if (dKettle2 < 115) {
      const best = rpg.deepKettle?.bestFloor ?? 0;
      candidates.push({
        dist: dKettle2,
        prompt: {
          keyLabel: 'E',
          title: 'The Deep Kettle (Endless Delve)',
          subtitle: rpg.mapScrolls?.held.length ? `Map scrolls to open: ${rpg.mapScrolls.held.length}` : best > 0 ? `Enter Floor 1 · Personal Best: Floor ${best}` : 'Descend for rotating mutators, Brass & Bosses',
          kind: 'kettle_hatch',
        },
      });
    }
    if (getSnailMount().unlocked && !getSnailMount().mounted) {
      const dSnail2 = distance(heroPos, SNAIL_CAMP_POS[activeAct]);
      if (dSnail2 < 110) {
        candidates.push({
          dist: dSnail2,
          prompt: {
            keyLabel: 'E',
            title: `Ride ${SNAIL_NAME}`,
            subtitle: 'Hop aboard (+45% speed on causeways · Hotkey Z)',
            kind: 'snail_npc',
          },
        });
      }
    }
    for (const fg of activeAct === 2 ? ACT2_FLOODGATES : []) {
      if (openedFloodgates.has(fg.id)) continue;
      const dFg = distance(heroPos, fg);
      if (dFg < 125) {
        candidates.push({
          dist: dFg,
          prompt: {
            keyLabel: 'E',
            title: fg.label,
            subtitle: `Crank Floodgate (${openedFloodgates.size}/2 drained)`,
            kind: 'floodgate',
            portalId: fg.id,
          },
        });
      }
    }
    if (candidates.length > 0) {
      candidates.sort((a, b) => a.dist - b.dist);
      return candidates[0].prompt;
    }
  }

  const stone = WAYSTONES.find((w) => !w.home && w.act === activeAct && isOverworldArea(currentArea) && distance(heroPos, w.pos) < 105);
  if (stone && !ctx.isHunted() && getStops().some((s) => s.id === stone.id && s.lit)) {
    return { keyLabel: 'E', title: `${stone.name} Waystone`, subtitle: 'Travel to another lit waystone', kind: 'waystone' };
  }

  const gate = getGate();
  if (isOverworldArea(currentArea) && Math.abs(heroPos.x - gate.x) < 130 && Math.abs(heroPos.y - gate.y) < 150) {
    const quest = getQuestState();
    if (!quest.gateUnsealed) {
      return {
        keyLabel: 'E',
        title: gate.name,
        subtitle: !quest.gateReady
          ? `🔒 Sealed: ${describeGateNeeds(quest, activeAct)}`
          : activeArea.mobs.some((m) => m.id === gate.keeperId && m.dormant)
            ? 'Open the gate'
            : `Beat ${gate.keeper} first`,
        kind: 'gate',
      };
    }
  }

  const chest = ctx.getChestPrompt();
  let bestPortal: PortalDef | null = null;
  // Of a chest and a portal side by side, the nearer one counts
  let bestDist = chest?.dist ?? 115;
  for (const p of activeArea.portals) {
    const d = distance(heroPos, p);
    if (d < bestDist) {
      bestDist = d;
      bestPortal = p;
    }
  }
  if (!bestPortal && chest) return { keyLabel: 'E', title: chest.title, subtitle: chest.subtitle, kind: 'chest', targetId: chest.id };
  if (bestPortal) {
    const vaultLocked = bestPortal.id === 'portal-to-vault' && openedFloodgates.size < 2;
    const locked = Boolean(bestPortal.requiresGateUnsealed && !getQuestState().gateUnsealed);
    const portalKeeper = getPortalKeeper(bestPortal);
    return {
      keyLabel: 'E',
      title: bestPortal.label,
      subtitle: vaultLocked
        ? `🔒 Flooded: Crank both Floodgates (${openedFloodgates.size}/2)`
        : locked
          ? `🔒 Sealed: ${describeGateNeeds(getQuestState(), activeAct)}`
          : portalKeeper
            ? `🔒 Beat ${portalKeeper.name} first`
            : bestPortal.subtitle,
      kind: 'portal',
      portalId: bestPortal.id,
    };
  }
  return null;
}

export function executeInteraction(prompt: InteractPrompt, ctx: InteractExecuteContext): void {
  if (!prompt) return;
  switch (prompt.kind) {
    case 'merchant':
      ctx.onTradeMerchant();
      return;
    case 'hatch':
      ctx.onClimbDownHatch();
      return;
    case 'quest_light':
      ctx.onLightQuestSpot();
      return;
    case 'star':
      ctx.onGrabStar();
      return;
    case 'dig':
      ctx.onDigTreasure();
      return;
    case 'fish':
      ctx.onFish();
      return;
    case 'resident':
      ctx.onToggleDrawer(prompt.targetId as ResidentId);
      return;
    case 'waystone':
      ctx.onToggleDrawer('travel');
      return;
    case 'rowan':
      ctx.onToggleDrawer('rowan');
      return;
    case 'orin':
      ctx.onToggleDrawer('orin');
      return;
    case 'stash':
      ctx.onToggleDrawer('stash');
      return;
    case 'skiff':
      ctx.onTravelToAct(Number(prompt.targetId) as ActId);
      return;
    case 'drift_bottle':
      if (prompt.targetId) ctx.onReadBottle(prompt.targetId);
      return;
    case 'cottage_gate':
      ctx.onEnterCottage();
      return;
    case 'cottage_exit':
      ctx.onExitCottage();
      return;
    case 'home_companion':
      ctx.onPetAtHome(prompt.targetId as HomeCompanionId);
      return;
    case 'furniture':
      if (prompt.targetId) ctx.onUseFurniture(prompt.targetId);
      return;
    case 'cottage_door':
      ctx.onUseDoor(prompt.targetId as BuiltRoomId);
      return;
    case 'favor':
      ctx.onFavor();
      return;
    case 'flask_well':
      ctx.onOpenFlaskWell();
      return;
    case 'vow_shrine':
      ctx.onOpenCampWindow('vows');
      return;
    case 'market_stall':
      ctx.onOpenCampWindow('stall');
      return;
    case 'chest':
      ctx.onOpenChest(prompt.targetId);
      return;
    case 'garden_door':
      ctx.onGardenDoor();
      return;
    case 'visitor':
      ctx.onTalkToVisitor();
      return;
    case 'cottage_workbench':
      ctx.onToggleDrawer('housing');
      return;
    case 'story_board':
      ctx.onToggleDrawer('housing');
      return;
    case 'pile':
    case 'harbor':
      ctx.onHarbor();
      return;
    case 'parcel':
    case 'pet':
      ctx.onPet();
      return;
    case 'orders_board':
      ctx.onOpenOrders();
      return;
    case 'garden_plot':
      if (prompt.targetId !== undefined) ctx.onGardenPlotInteract(Number(prompt.targetId));
      return;
    case 'kettle_hatch':
      ctx.onEnterDeepKettle();
      return;
    case 'kettle_exit':
      ctx.onExitDeepKettle();
      return;
    case 'kettle_descend':
      ctx.onDescendKettle();
      return;
    case 'snail_npc':
      ctx.onInteractCampSnail();
      return;
    case 'strange_portal':
      ctx.onInteractStrangePortal();
      return;
    case 'joke_exit':
      ctx.onExitJokeLevel();
      return;
    case 'floodgate':
      if (prompt.portalId) ctx.onToggleFloodgate(prompt.portalId);
      return;
    case 'gate':
      ctx.onTouchGate();
      return;
    case 'portal':
      if (prompt.portalId) {
        const p = ctx.activeArea.portals.find((item) => item.id === prompt.portalId);
        if (p) ctx.onTryUsePortal(p, true);
      }
      return;
  }
}
