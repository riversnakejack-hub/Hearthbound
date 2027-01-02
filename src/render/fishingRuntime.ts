import { Assets, Circle, Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { FISH_MAP, FISHING_SPOTS, type FishingSpot } from '../data/camp';
import { AQUARIUM_SKILL, BOTTLE_NOTES, HAT, LEGENDS, ROD_MAP, WATER_LEVEL, BAIT } from '../data/fishing';
import { getBitesLeft, getCatchXp, landCatch } from '../sim/campLife';
import {
  castLine,
  findFloatSpot,
  findShoalSpot,
  getEscapeChance,
  getRank,
  getSkillGain,
  isBiteOver,
  isBiting,
  noteBite,
  pullLine,
  rollCatch,
  SHOAL,
  type Catch,
  type FishingHour,
  type Line,
  type Shoal,
  type WaterNow,
} from '../sim/fishing';
import type { Rng } from '../sim/rng';
import type { ActId, CampState, HeroHudSnapshot, MinimapBlip, Vec2 } from '../sim/types';
import { makeLabel } from './labels';

export interface FishingHost {
  hero: Vec2 & { facing: number };
  rng: Rng;
  layer: Container;
  groundLayer: Container;
  /** Above everybody, for the line and the float. */
  topLayer: Container;
  getOutdoorAct: () => ActId | null;
  /** Barnaby has moved in, and lends his rod. */
  hasRod: () => boolean;
  getCamp: () => CampState;
  setCamp: (next: CampState) => void;
  /** A fish, not a boot. */
  onFish: () => void;
  getLevel: () => number;
  /** More fish in every good spot, from the tackle box. */
  getExtraBites: () => number;
  getHour: () => Pick<FishingHour, 'isNight' | 'isLowTide'>;
  getWater: () => WaterNow;
  getMapSize: () => Vec2;
  isGround: (p: Vec2) => boolean;
  isHunted: () => boolean;
  giveDust: (amount: number) => void;
  giveXp: (amount: number) => void;
  giveKey: (at: Vec2) => void;
  dropLoot: (at: Vec2) => void;
  /** For the house. Does nothing for somebody who has one. */
  giveAquarium: () => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  banner: (title: string, subtitle: string) => void;
  status: (text: string) => void;
}

const INK = 0x22150e;
const STOOL_RANGE = 78;
const ART = (name: string) => `/assets/fishing/${name}.svg`;

interface Cast {
  act: ActId;
  /** The stool it was thrown from, while that spot still has fish to give. */
  spot: FishingSpot | null;
  isInShoal: boolean;
  line: Line;
  water: Vec2;
  from: Vec2;
  dipped: number;
  called: boolean;
}

interface Flying {
  art: Container;
  from: Vec2;
  sec: number;
}

/** Fishing: from Barnaby's stools, into the wandering shoal, or anywhere there is water. */
export class FishingRuntime {
  private stools = new Map<string, Container>();
  private cast: Cast | null = null;
  private lineG: Graphics | null = null;
  private float: Container | null = null;
  private shoal: Shoal | null = null;
  private shoalG: Graphics | null = null;
  private shoalAct: ActId | null = null;
  private flying: Flying[] = [];
  private textures = new Map<string, Texture>();
  private clock = 0;

  constructor(private readonly host: FishingHost) {}

  /** The old drawings went with the old scene. */
  enterArea(): void {
    this.stools.clear();
    this.flying = [];
    this.shoalG = null;
    this.stop();
    const act = this.getAct();
    if (!act) return;
    for (const spot of FISHING_SPOTS) {
      if (spot.act !== act) continue;
      const c = new Container();
      c.position.set(spot.x, spot.y);
      c.zIndex = spot.y;
      const sign = makeLabel('', 0, -52, '#ffe49e');
      sign.label = 'sign';
      c.addChild(drawStool(), sign);
      this.host.layer.addChild(c);
      this.stools.set(spot.id, c);
    }
    if (this.shoalAct !== act) this.moveShoal(act);
    this.shoalG = new Graphics();
    this.host.groundLayer.addChild(this.shoalG);
  }

  redraw(): void {
    for (const c of this.stools.values()) if (!c.destroyed) c.destroy({ children: true });
    if (this.shoalG && !this.shoalG.destroyed) this.shoalG.destroy();
    this.enterArea();
  }

  isFishing(): boolean {
    return this.cast !== null;
  }

  private getAct(): ActId | null {
    return this.host.hasRod() ? this.host.getOutdoorAct() : null;
  }

  private bitesLeft(spot: Pick<FishingSpot, 'id'>): number {
    return getBitesLeft(spot, this.host.getCamp(), this.host.getExtraBites());
  }

  private moveShoal(act: ActId): void {
    const { host } = this;
    const at = findShoalSpot(act, host.getMapSize(), host.getWater(), host.isGround, host.rng, this.shoalAct === act && this.shoal ? this.shoal : undefined);
    this.shoalAct = act;
    this.shoal = at && { ...at, left: SHOAL.fish + host.getExtraBites(), sec: SHOAL.sec };
  }

  private nearestStool(): FishingSpot | null {
    const act = this.getAct();
    if (!act) return null;
    const { hero } = this.host;
    return FISHING_SPOTS.find((s) => s.act === act && Math.hypot(s.x - hero.x, s.y - hero.y) < STOOL_RANGE) ?? null;
  }

  private isShoalNear(): boolean {
    const { hero } = this.host;
    return this.shoal !== null && this.getAct() !== null && Math.hypot(this.shoal.x - hero.x, this.shoal.y - hero.y) < 190;
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    if (this.cast) {
      const biting = isBiting(this.cast.line);
      return { keyLabel: 'E', title: biting ? 'Now! Pull!' : 'Wait for it…', subtitle: biting ? 'Click the float, or press E' : 'Small dips mean nothing', kind: 'fish' };
    }
    const spot = this.nearestStool();
    if (spot) {
      const left = this.bitesLeft(spot);
      return { keyLabel: 'E', title: spot.name, subtitle: left > 0 ? `Cast a line. The fish are thick here (${left} left)` : 'Cast a line', kind: 'fish' };
    }
    if (this.isShoalNear()) return { keyLabel: 'E', title: 'A shoal!', subtitle: 'Cast into it before it moves on', kind: 'fish' };
    return null;
  }

  getBlips(): MinimapBlip[] {
    const act = this.getAct();
    if (!act) return [];
    const spots: Vec2[] = FISHING_SPOTS.filter((s) => s.act === act && this.bitesLeft(s) > 0);
    if (this.shoal && this.shoalAct === act) spots.push(this.shoal);
    return spots.map(({ x, y }) => ({ x, y, kind: 'fish' }));
  }

  /** E at a good spot, X at any water, or a click on the float: cast, or pull. */
  press(): void {
    if (this.cast) this.pull(this.cast);
    else this.throwLine();
  }

  private throwLine(): void {
    const { host } = this;
    const act = this.getAct();
    if (!act) {
      if (host.getOutdoorAct()) host.status('🎣 You have no fishing rod. Somebody stuck in Thornback Hollow has a spare one.');
      return;
    }
    if (host.isHunted()) {
      host.status('🎣 Not while something is chasing you.');
      return;
    }
    const { hero } = host;
    const stool = this.nearestStool();
    const aim = this.isShoalNear() ? this.shoal! : { x: hero.x + hero.facing * 100, y: hero.y };
    const water = stool ? stool.water : findFloatSpot(act, hero, aim, host.getWater());
    if (!water) {
      host.status('🎣 No water in reach. Step closer to the edge.');
      return;
    }
    const spot = stool && this.bitesLeft(stool) > 0 ? stool : null;
    const isInShoal = spot !== null || (this.shoal !== null && Math.hypot(this.shoal.x - water.x, this.shoal.y - water.y) < SHOAL.radius);
    hero.facing = water.x >= hero.x ? 1 : -1;
    this.cast = { act, spot, isInShoal, line: this.newLine(act, isInShoal), water: { ...water }, from: { x: hero.x, y: hero.y }, dipped: 0, called: false };
    this.lineG = new Graphics();
    this.float = this.makeFloat();
    host.topLayer.addChild(this.lineG, this.float);
    host.ring(water.x, water.y, 26, 0xbfeaf5, 0.5);
    cozyAudio.playWaterPlop();
  }

  private newLine(act: ActId, inShoal: boolean): Line {
    const { host } = this;
    const { angler } = host.getCamp();
    const got = rollCatch(angler, { act, inShoal, ...host.getHour() }, host.rng);
    return castLine(got, ROD_MAP[angler.rod].waitMult * (angler.bait > 0 ? BAIT.waitMult : 1), host.rng);
  }

  private makeFloat(): Container {
    const c = new Container();
    c.addChild(
      new Graphics()
        .moveTo(0, -13).lineTo(0, -22).stroke({ color: INK, width: 5, cap: 'round' })
        .moveTo(0, -13).lineTo(0, -22).stroke({ color: 0xfff3dd, width: 2.5, cap: 'round' })
        .circle(0, -4, 10).fill({ color: 0xfff3dd })
        .moveTo(-10, -4).arc(0, -4, 10, Math.PI, 0).closePath().fill({ color: 0xe25b46 })
        .circle(0, -4, 10).stroke({ color: INK, width: 2.5 })
        .circle(-3.5, -8, 2).fill({ color: 0xffffff, alpha: 0.8 }),
    );
    c.eventMode = 'static';
    c.cursor = 'pointer';
    // Easy to hit, also with a shaky hand
    c.hitArea = new Circle(0, -4, 40);
    c.on('pointerdown', (ev) => {
      if (ev.button === 0) this.press();
    });
    return c;
  }

  private pull(cast: Cast): void {
    const { host } = this;
    const { water, line } = cast;
    if (!isBiting(line)) {
      host.text(water.x, water.y - 34, 'Too soon!', '#cfe3ea');
      this.recast(cast);
      return;
    }
    if (!pullLine(line, host.rng)) {
      cast.dipped = 0;
      cast.called = false;
      host.ring(water.x, water.y, 60, 0xffe27a, 0.5);
      host.text(water.x, water.y - 44, line.pullsLeft > 1 ? 'Something BIG! Again' : 'Almost! Once more', '#ffe27a', true);
      cozyAudio.playBottlePop();
      return;
    }
    this.stop();
    this.land(cast, line.fish);
  }

  private land(cast: Cast, got: Catch): void {
    const { host } = this;
    const { hero } = host;
    const { act } = cast;
    const before = host.getCamp();
    const { x, y } = hero;
    const isLegend = got.kind === 'fish' && got.id === LEGENDS[act].id;
    const gotAway = got.kind === 'fish' && !isLegend && host.rng() < getEscapeChance(before.angler, act, cast.isInShoal);
    let camp: CampState = before;
    let isNew = false;
    if (gotAway) {
      host.text(cast.water.x, cast.water.y - 34, 'It got away', '#cfe3ea', true);
      host.status(`🎣 It slipped off. These waters are easy from skill ${WATER_LEVEL[act]}, and you learn from every one that leaves.`);
    } else {
      isNew = got.kind === 'fish' && before.bestCm[got.id] === undefined;
      const res = landCatch(before, cast.spot?.id ?? null, got);
      camp = { ...res.camp, angler: noteBite(before.angler, act, got) };
      if (got.kind === 'fish') host.onFish();
      this.show(got, cast, res.isRecord, isNew, before.angler.notes);
      if (this.shoal && cast.isInShoal && !cast.spot && --this.shoal.left <= 0) {
        host.status('🎣 The shoal has had enough of you, and moves on.');
        this.moveShoal(act);
      }
    }
    const gain = getSkillGain(before.angler, act, { isNew, isLegend }, host.rng);
    if (gain > 0) {
      const skill = before.angler.skill + gain;
      camp = { ...camp, angler: { ...camp.angler, skill } };
      host.text(x + 34, y - 74, `+${gain} Fishing (${skill})`, '#9be8ff');
      const rank = getRank(skill);
      if (rank !== getRank(before.angler.skill)) {
        host.banner(`🎣 ${rank.name}`, rank.line);
        cozyAudio.playLevelUp();
      }
      if (skill >= HAT.skill && before.angler.skill < HAT.skill) host.status(`🎩 Barnaby gives you his second-best fishing hat. +${HAT.bonus} to your fishing skill, always.`);
    }
    if (camp.angler.skill >= AQUARIUM_SKILL) host.giveAquarium();
    host.giveXp(getCatchXp(host.getLevel()));
    host.ring(cast.water.x, cast.water.y, 44, 0xbfeaf5, 0.5);
    cozyAudio.playFishCaught();
    host.setCamp(camp);
  }

  private show(got: Catch, cast: Cast, isRecord: boolean, isNew: boolean, notes: number): void {
    const { host } = this;
    const { x, y } = host.hero;
    const say = (text: string, color: string) => host.text(x, y - 112, text, color, true);
    switch (got.kind) {
      case 'fish': {
        const fish = FISH_MAP[got.id];
        this.fly(fish.art, cast.water);
        say(`${fish.name}, ${got.cm} cm`, fish.legend ? '#ffe27a' : '#a8f0ea');
        if (fish.legend) {
          host.banner(`🏆 ${fish.name}!`, fish.note);
          cozyAudio.playEpicDropGong();
        } else host.status(isRecord ? `🎣 Your biggest ${fish.name} yet: ${got.cm} cm! ${fish.note}` : `🎣 ${fish.name}, ${got.cm} cm. ${fish.note}`);
        if (isNew) host.text(x, y - 140, '✦ Never caught before', '#9be8ff', true);
        else if (isRecord) host.text(x, y - 140, '★ New record', '#ffe27a', true);
        return;
      }
      case 'boot':
        this.fly('soggy_boot', cast.water);
        say('An old boot', '#d9c29a');
        host.status('🎣 Somebody is walking around with one cold foot.');
        return;
      case 'bottle':
        this.fly('message_bottle', cast.water);
        say('A note in a bottle', '#a8f0ea');
        host.status(`🍾 ${BOTTLE_NOTES[notes % BOTTLE_NOTES.length]}`);
        return;
      case 'key':
        this.fly('rusty_key', cast.water);
        host.giveKey(host.hero);
        host.status('🎣 A key! The fish had no use for it.');
        return;
      case 'chest':
        this.fly('tiny_chest', cast.water);
        say('A tiny chest', '#ffe27a');
        host.dropLoot({ x: x + 34, y: y + 16 });
        host.status('🎣 It was stuck on a hook before yours. Finders keepers.');
        return;
      case 'purse':
        host.giveDust(got.dust);
        say(`A wet purse, +${got.dust} Dust`, '#ffe27a');
        host.status('🎣 Somebody dropped this a long time ago.');
    }
  }

  /** What was caught jumps out of the water and over to the hero. */
  private fly(art: string, from: Vec2): void {
    const c = new Container();
    const put = (tex: Texture) => {
      const s = new Sprite(tex);
      s.anchor.set(0.5);
      s.width = 62;
      s.height = 62;
      c.addChild(s);
    };
    const known = this.textures.get(art);
    if (known) put(known);
    else {
      void Assets.load<Texture>(ART(art)).then((tex) => {
        this.textures.set(art, tex);
        if (!c.destroyed) put(tex);
      }).catch(() => {});
    }
    this.host.topLayer.addChild(c);
    this.flying.push({ art: c, from: { ...from }, sec: 0 });
  }

  private recast(cast: Cast): void {
    cast.line = this.newLine(cast.act, cast.isInShoal);
    cast.dipped = 0;
    cast.called = false;
    cozyAudio.playWaterPlop();
  }

  private stop(): void {
    this.cast = null;
    for (const c of [this.lineG, this.float]) if (c && !c.destroyed) c.destroy({ children: true });
    this.lineG = null;
    this.float = null;
  }

  // ===== Every frame =====

  step(dt: number): void {
    this.clock += dt;
    const { host } = this;
    for (const [id, c] of this.stools) {
      const left = this.bitesLeft({ id });
      const sign = c.getChildByLabel('sign') as Text;
      sign.text = left > 0 ? `🎣 They’re biting (${left}) [E]` : '🎣 [E]';
      // Standing here, the prompt says it
      sign.visible = Math.hypot(c.x - host.hero.x, c.y - host.hero.y) >= STOOL_RANGE;
      c.alpha = left > 0 ? 1 : 0.7;
    }
    const act = this.getAct();
    if (act && this.shoal && this.shoalAct === act) {
      this.shoal.sec -= dt;
      const isWatched = Math.hypot(this.shoal.x - host.hero.x, this.shoal.y - host.hero.y) < 700;
      if (this.shoal.sec <= 0 && !this.cast && !isWatched) this.moveShoal(act);
    }
    if (this.shoalG && !this.shoalG.destroyed) this.drawShoal(this.shoalG);
    this.flying = this.flying.filter((f) => {
      f.sec += dt;
      const t = Math.min(1, f.sec / 0.75);
      if (f.art.destroyed) return false;
      f.art.position.set(f.from.x + (host.hero.x - f.from.x) * t, f.from.y + (host.hero.y - 74 - f.from.y) * t - Math.sin(t * Math.PI) * 90);
      f.art.rotation = Math.sin(f.sec * 16) * 0.25 * (1 - t);
      if (f.sec > 1.5) {
        f.art.destroy({ children: true });
        return false;
      }
      f.art.alpha = f.sec > 1.1 ? 1 - (f.sec - 1.1) / 0.4 : 1;
      return true;
    });
    if (this.cast) this.stepCast(this.cast, dt);
  }

  private stepCast(cast: Cast, dt: number): void {
    const { host, clock } = this;
    const { hero } = host;
    const { line, water } = cast;
    if (Math.hypot(hero.x - cast.from.x, hero.y - cast.from.y) > 26 || host.isHunted()) {
      this.stop();
      host.status('🎣 You reel the line in. The fish will still be here.');
      return;
    }
    line.sec += dt;
    if (cast.dipped < line.nibbles.length && line.sec >= line.nibbles[cast.dipped]) {
      cast.dipped += 1;
      host.ring(water.x, water.y, 13, 0xbfeaf5, 0.3);
    }
    const biting = isBiting(line);
    if (biting && !cast.called) {
      cast.called = true;
      host.ring(water.x, water.y, 46, 0xffffff, 0.45);
      host.text(water.x, water.y - 40, '', '#ffe27a', true);
      cozyAudio.playFishBite();
    }
    if (isBiteOver(line)) {
      host.text(water.x, water.y - 34, line.pullsLeft < 3 && line.biteSec < 1.2 ? 'It tore free! It knows you now…' : 'It let go. Try again…', '#cfe3ea');
      this.recast(cast);
      return;
    }
    const nibble = line.nibbles.some((n) => line.sec >= n && line.sec < n + 0.22);
    const at = { x: water.x + (biting ? Math.sin(clock * 34) * 4 : 0), y: water.y + (biting ? 9 : nibble ? 5 : Math.sin(clock * 2.4) * 2) };
    const side = water.x >= hero.x ? 1 : -1;
    const tip = { x: hero.x + side * 46, y: hero.y - 84 };
    const hand = { x: hero.x + side * 12, y: hero.y - 34 };
    const rod = ROD_MAP[host.getCamp().angler.rod].color;
    const g = this.lineG!;
    g.clear();
    g.moveTo(hand.x, hand.y).lineTo(tip.x, tip.y).stroke({ color: INK, width: 7, cap: 'round' });
    g.moveTo(hand.x, hand.y).lineTo(tip.x, tip.y).stroke({ color: rod, width: 3.5, cap: 'round' });
    g.moveTo(tip.x, tip.y).quadraticCurveTo((tip.x + at.x) / 2, Math.max(tip.y, at.y) - (biting ? 30 : 4), at.x, at.y - 20).stroke({ color: 0xf3ead2, width: 1.5, alpha: 0.9 });
    g.ellipse(water.x, water.y + 5, 19, 7).stroke({ color: 0xbfeaf5, width: 2, alpha: 0.7 });
    if (biting) {
      const r = ((clock * 2.4) % 1) * 26 + 16;
      g.ellipse(water.x, water.y + 5, r, r * 0.4).stroke({ color: 0xffffff, width: 2.5, alpha: 0.8 });
    }
    this.float!.position.set(at.x, at.y);
    this.float!.rotation = biting ? Math.sin(clock * 30) * 0.3 : Math.sin(clock * 1.8) * 0.08;
    this.float!.alpha = biting ? 0.85 : 1;
  }

  private drawShoal(g: Graphics): void {
    g.clear();
    const { shoal, clock } = this;
    if (!shoal || this.shoalAct !== this.getAct()) return;
    for (let i = 0; i < 3 + shoal.left; i++) {
      const a = clock * (0.7 + (i % 3) * 0.14) + (i * Math.PI * 2) / (3 + shoal.left);
      const r = 24 + (i % 3) * 13;
      const x = shoal.x + Math.cos(a) * r * 1.3;
      const y = shoal.y + Math.sin(a) * r * 0.7;
      const ahead = { x: -Math.sin(a), y: Math.cos(a) * 0.55 };
      g.ellipse(x, y, 9, 4.5).fill({ color: 0x0c2430, alpha: 0.5 });
      g.poly([x - ahead.x * 7, y - ahead.y * 7, x - ahead.x * 16 - ahead.y * 6, y - ahead.y * 16 + ahead.x * 6, x - ahead.x * 16 + ahead.y * 6, y - ahead.y * 16 - ahead.x * 6]).fill({ color: 0x0c2430, alpha: 0.5 });
    }
    for (let i = 0; i < 3; i++) {
      const t = (clock * 0.5 + i / 3) % 1;
      g.ellipse(shoal.x + Math.sin(i * 2.4 + Math.floor(clock * 0.5 + i / 3)) * 34, shoal.y + Math.cos(i * 1.7) * 16, 5 + t * 16, 2 + t * 6.5).stroke({ color: 0xdff6ff, width: 2, alpha: 0.75 * (1 - t) });
    }
  }
}

function drawStool(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 4, 24, 8).fill({ color: 0x0b120e, alpha: 0.4 });
  for (const x of [-12, 12]) g.moveTo(x * 0.7, -12).lineTo(x, 3).stroke({ color: INK, width: 7, cap: 'round' }).moveTo(x * 0.7, -12).lineTo(x, 3).stroke({ color: 0x8a5f39, width: 3.5, cap: 'round' });
  g.ellipse(0, -14, 17, 6.5).fill({ color: 0xb98a55 }).stroke({ color: INK, width: 3 });
  g.moveTo(25, 2).quadraticCurveTo(18, -30, 30, -46).stroke({ color: INK, width: 6, cap: 'round' }).moveTo(25, 2).quadraticCurveTo(18, -30, 30, -46).stroke({ color: 0xa87442, width: 3, cap: 'round' });
  return g;
}

