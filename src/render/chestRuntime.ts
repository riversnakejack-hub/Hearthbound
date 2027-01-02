import type { Container } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { getLiesSec } from '../sim/dropNotice';
import { CHESTS, getChestKind, getLandingSpot, HOP_GAP_SEC, HOP_HEIGHT, HOP_SEC, isMimic, planChest, RARITY_RANK, type ChestPlan } from '../sim/chests';
import { createMimic, getMimicId } from '../sim/mimic';
import { getItemLook } from '../sim/relics';
import type { Rng } from '../sim/rng';
import type { ActId, ChestKey, ChestKind, ChestNode, GearItem, GroundLootEntity, MobEntity, MobTier, Vec2, WorldTier } from '../sim/types';
import { createChestVisual, type ChestVisual } from './chestVisuals';

export interface ChestRuntimeHost {
  hero: Vec2 & { screenShake: number };
  rng: Rng;
  layer: Container;
  getAct: () => ActId;
  getChests: () => ChestNode[];
  getMobs: () => MobEntity[];
  /** Under water right now: shown faintly, and out of reach. */
  isSunk: (chest: ChestNode) => boolean;
  getRun: () => { seed: number; heroLevel: number };
  getScaling: () => { heroLevel: number; tier: WorldTier };
  /** What level foes around this spot are. */
  getLevelAt: (at: Vec2) => number;
  getKeys: () => Record<ChestKey, number>;
  useKey: (key: ChestKey) => void;
  /** Hands over everything but the gear at once. Call what it returns to tell the player about it. */
  giveSpoils: (spoils: ChestSpoils, at: Vec2) => () => void;
  /** Some gifts from Act 2's story make every chest there hold a rune. */
  hasRuneGift: () => boolean;
  makeItem: (tier: MobTier, chest: ChestNode) => GearItem;
  /** Cursed chests hold one certain prize, and friends who want it back. */
  makeCursedItem: () => GearItem;
  springAmbush: (chest: ChestNode) => void;
  addLoot: (loot: Omit<GroundLootEntity, 'id'>) => void;
  addMob: (mob: MobEntity) => void;
  onOpened: () => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  banner: (title: string, subtitle: string, slam?: boolean) => void;
  status: (text: string) => void;
}

export type ChestSpoils = Pick<ChestPlan, 'dust' | 'brass' | 'rune' | 'key' | 'map' | 'dye'> & { kind?: ChestKind };

const TOUCH_RANGE = 42;
const CLICK_RANGE = 140;
const PROMPT_RANGE = 86;
const LID_SEC = 0.22;
const BITE_WARN_SEC = 0.65;

interface Show {
  chest: ChestNode;
  age: number;
  rattleSec: number;
  color: number;
  nextKnock: number;
  /** Runs once, when the lid flies open. */
  open: (() => void) | null;
}

/** Every chest in the game: keys, rattling lids, loot that hops out one piece at a time, and the odd set of teeth. */
export class ChestRuntime {
  private visuals = new Map<string, ChestVisual>();
  private shows: Show[] = [];
  private lockedHintSec = 0;
  private refused: { id: string; age: number } | null = null;

  constructor(private readonly host: ChestRuntimeHost) {}

  /** Draws the chests of a new scene. The old drawings went with the old scene. */
  enterArea(): void {
    this.visuals.clear();
    this.shows = [];
    this.refused = null;
    for (const chest of this.host.getChests()) this.attach(chest);
  }

  attach(chest: ChestNode): void {
    const visual = createChestVisual(chest, () => {
      if (Math.hypot(this.host.hero.x - chest.x, this.host.hero.y - chest.y) < CLICK_RANGE) this.touch(chest);
    });
    this.visuals.set(chest.id, visual);
    this.host.layer.addChild(visual.container);
  }

  private isAwake(chest: ChestNode): boolean {
    return this.host.getMobs().some((m) => m.alive && m.id === getMimicId(chest.id));
  }

  private isBusy(chest: ChestNode): boolean {
    return chest.opened || this.shows.some((s) => s.chest === chest) || this.isAwake(chest);
  }

  /** The shut chest the hero stands at, for the E prompt. */
  getPrompt(): { id: string; dist: number; title: string; subtitle: string } | null {
    const { hero } = this.host;
    let near: ChestNode | null = null;
    let dist = PROMPT_RANGE;
    for (const chest of this.host.getChests()) {
      const d = Math.hypot(hero.x - chest.x, hero.y - chest.y);
      if (d < dist && !this.isBusy(chest) && !this.host.isSunk(chest)) [near, dist] = [chest, d];
    }
    if (!near) return null;
    const { name, key } = CHESTS[getChestKind(near)];
    if (near.cursed) return { id: near.id, dist, title: 'Open the Cursed Chest', subtitle: 'Something good is inside, and its friends want it back' };
    const keys = key ? this.host.getKeys()[key] : 0;
    const needs = key === 'brass' ? 'a Brass Chest Key' : 'a Royal Chest Key';
    return { id: near.id, dist, title: `Open the ${name}`, subtitle: !key ? 'Or walk into it' : keys > 0 ? `Uses ${needs} (you have ${keys})` : `🔒 Needs ${needs}` };
  }

  openById(id: string | undefined): void {
    const chest = this.host.getChests().find((c) => c.id === id);
    if (chest) this.touch(chest);
  }

  touch(chest: ChestNode): void {
    if (this.isBusy(chest) || this.host.isSunk(chest)) return;
    const { host } = this;
    const run = host.getRun();
    if (isMimic(chest, run.seed, run.heroLevel)) {
      this.shows.push({ chest, age: 0, rattleSec: BITE_WARN_SEC, color: 0xff6a4d, nextKnock: 0, open: () => this.wake(chest) });
      return;
    }
    const spec = CHESTS[getChestKind(chest)];
    if (spec.key && !chest.cursed) {
      if (host.getKeys()[spec.key] <= 0) {
        this.refuse(chest, spec.key);
        return;
      }
      host.useKey(spec.key);
    }
    this.open(chest);
  }

  private refuse(chest: ChestNode, key: ChestKey): void {
    if (this.lockedHintSec > 0) return;
    this.lockedHintSec = 4;
    this.refused = { id: chest.id, age: 0 };
    this.host.text(chest.x, chest.y - 52, '🔒 Locked', '#ffd980');
    this.host.status(
      key === 'brass'
        ? '🔑 This one needs a Brass Chest Key. Named elites ★ often carry one, and finished quests give them too.'
        : '👑 This one needs a Royal Chest Key. Act bosses always have one, and dungeon bosses now and then.',
    );
    cozyAudio.playChestKnock(0.6);
  }

  /** Everything is decided, given and saved now. Only the drawing of it takes its time. */
  open(chest: ChestNode): void {
    const { host } = this;
    const kind = getChestKind(chest);
    const spec = CHESTS[kind];
    chest.opened = true;
    const act = host.getAct();
    const items = chest.cursed ? [host.makeCursedItem()] : [];
    const plan: ChestPlan = chest.cursed
      ? { loot: [], dust: act === 3 ? 24 : act === 2 ? 18 : 12, brass: act === 3 ? 7 : act === 2 ? 5 : 0, rune: act >= 2, key: false, map: false, dye: host.rng() < 0.4 }
      : planChest(kind, act, host.rng);
    for (const tier of plan.loot) items.push(host.makeItem(tier, chest));
    const rattleSec = chest.cursed ? 0.9 : spec.rattleSec;
    this.dropFrom(chest, items, rattleSec + LID_SEC * 0.6);
    const best = items.reduce<GearItem | null>((top, i) => (!top || RARITY_RANK[i.rarity] > RARITY_RANK[top.rarity] ? i : top), null);
    const color = best ? getItemLook(best).hex : 0xffe27a;
    const announce = host.giveSpoils({ ...plan, kind, rune: plan.rune || (act >= 2 && host.hasRuneGift()) }, chest);
    host.onOpened();
    this.shows.push({
      chest,
      age: 0,
      rattleSec,
      color,
      nextKnock: 0,
      open: () => {
        host.ring(chest.x, chest.y - 10, kind === 'royal' ? 170 : 96, color, 0.55);
        host.hero.screenShake = Math.max(host.hero.screenShake, kind === 'royal' ? 7 : 3);
        cozyAudio.playLidPop(kind === 'royal');
        announce();
        if (chest.cursed) host.springAmbush(chest);
        else if (items.length === 0) host.status('🧰 Somebody got here first, but they left the small change.');
      },
    });
  }

  /** Loot goes straight into the run, still "inside": its age starts below zero and counts up to the hop. */
  private dropFrom(chest: ChestNode, items: GearItem[], waitSec: number): void {
    const sorted = [...items].sort((a, b) => RARITY_RANK[a.rarity] - RARITY_RANK[b.rarity]);
    sorted.forEach((item, i) => {
      const to = getLandingSpot(chest, i, sorted.length);
      this.host.addLoot({ item, x: to.x, y: to.y, age: -(waitSec + i * HOP_GAP_SEC), from: { x: chest.x, y: chest.y - 16 } });
    });
  }

  private wake(chest: ChestNode): void {
    const { host } = this;
    const { heroLevel, tier } = host.getScaling();
    const mimic = createMimic(chest, host.getAct(), host.getLevelAt(chest), heroLevel, tier);
    host.addMob(mimic);
    host.ring(chest.x, chest.y - 16, 120, 0xff6a4d, 0.5);
    host.hero.screenShake = Math.max(host.hero.screenShake, 8);
    host.banner('It has teeth!', 'That was never a chest', true);
    host.status('🦷 A mimic! Step out of its leap, then hit it while its tongue is stuck.');
    cozyAudio.playMimicSnap();
  }

  /** True when the foe was a mimic, whose loot is the chest it was pretending to be. */
  onDefeated(mob: MobEntity): boolean {
    if (mob.kind !== 'chest_mimic') return false;
    const { host } = this;
    const chest = host.getChests().find((c) => getMimicId(c.id) === mob.id);
    if (chest) chest.opened = true;
    const at = { id: mob.id, x: mob.x, y: mob.y, opened: true, respawnTimer: 0 } satisfies ChestNode;
    const items = [host.makeItem('normal', at)];
    if (host.rng() < 0.2) items.push(host.makeItem('normal', at));
    this.dropFrom(at, items, 0.15);
    const spec = CHESTS.wooden;
    const act = host.getAct();
    host.giveSpoils({ dust: spec.dust[act] * 2, brass: act >= 2 ? spec.brass * 2 : 0, rune: false, key: host.rng() < 0.3, map: false, dye: host.rng() < 0.45, kind: 'wooden' }, at)();
    host.onOpened();
    host.status('🦷 The mimic coughs up everything it ever swallowed.');
    return true;
  }

  step(dt: number, canTouch: boolean): void {
    this.lockedHintSec = Math.max(0, this.lockedHintSec - dt);
    const { hero } = this.host;
    for (const chest of this.host.getChests()) {
      const visual = this.visuals.get(chest.id);
      if (!visual) continue;
      visual.container.visible = !this.isAwake(chest);
      visual.container.alpha = this.host.isSunk(chest) ? 0.35 : 1;
      // A cursed one waits for a yes: its ambush should never come out of nowhere
      if (canTouch && !chest.opened && !chest.cursed && Math.hypot(hero.x - chest.x, hero.y - chest.y) < TOUCH_RANGE) this.touch(chest);
    }
    if (this.refused) {
      this.refused.age += dt;
      const visual = this.visuals.get(this.refused.id);
      const left = 1 - this.refused.age / 0.4;
      visual?.shake(Math.max(0, left), this.refused.age);
      if (left <= 0) this.refused = null;
    }
    for (const show of this.shows) this.stepShow(show, dt);
    this.shows = this.shows.filter((s) => s.age < s.rattleSec + 3.2);
  }

  private stepShow(show: Show, dt: number): void {
    const visual = this.visuals.get(show.chest.id);
    show.age += dt;
    if (show.age < show.rattleSec) {
      const near = show.age / show.rattleSec;
      visual?.shake(0.3 + near * 0.8, show.age);
      visual?.setLid(near * 0.16 * Math.abs(Math.sin(show.age * 23)));
      visual?.setLight(show.color, near * 0.45);
      if (show.age >= show.nextKnock) {
        cozyAudio.playChestKnock(0.7 + near * 0.6);
        show.nextKnock = show.age + 0.26 - near * 0.13;
      }
      return;
    }
    if (show.open) {
      const { open } = show;
      show.open = null;
      open();
    }
    if (!show.chest.opened) return;
    const since = show.age - show.rattleSec;
    visual?.shake(0, 0);
    visual?.setLid(Math.min(1, since / LID_SEC));
    visual?.setLight(show.color, Math.max(0, 1 - Math.max(0, since - 1.4) / 1.6));
    if (since > 3) visual?.settle();
  }

  /** Moves loot that is still hopping. Returns false until it can be picked up. */
  stepLoot(entity: GroundLootEntity, visual: Container): boolean {
    if (!entity.from) return entity.age > getLiesSec(entity.item);
    visual.visible = entity.age >= 0;
    if (entity.age < 0) return false;
    const t = Math.min(1, entity.age / HOP_SEC);
    visual.x = entity.from.x + (entity.x - entity.from.x) * t;
    visual.y = entity.from.y + (entity.y - entity.from.y) * t - Math.sin(t * Math.PI) * HOP_HEIGHT;
    visual.scale.set(0.45 + 0.55 * t);
    if (t < 1) return false;
    entity.from = undefined;
    entity.age = 0;
    cozyAudio.playLootDrop(entity.item.rarity);
    this.host.ring(entity.x, entity.y, entity.item.rarity === 'epic' ? 78 : 44, getItemLook(entity.item).hex, 0.4);
    return false;
  }
}
