import { drawCampProps } from './campProps';
import { Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { FISH_MAP, FISHING_SPOTS, RESIDENT_MAP, type FishingSpot } from '../data/camp';
import { castLine, getBitesLeft, getCatchXp, isBiteOver, isBiting, landCatch, rollCatch, type Line } from '../sim/campLife';
import type { Rng } from '../sim/rng';
import type { ActId, CampState, CampUpgradeRanks, HeroHudSnapshot, MinimapBlip, ResidentId, Vec2 } from '../sim/types';

export interface CampLifeHost {
  hero: Vec2 & { hopTimer: number };
  rng: Rng;
  layer: Container;
  /** Above everybody, for the line and the float. */
  topLayer: Container;
  tex: Partial<Record<ResidentId, Texture | null>>;
  getOutdoorAct: () => ActId | null;
  getResidents: () => readonly ResidentId[];
  getCamp: () => CampState;
  setCamp: (next: CampState) => void;
  getLevel: () => number;
  getUpgrades: () => CampUpgradeRanks;
  banner: (title: string, subtitle: string) => void;
  isHunted: () => boolean;
  giveDust: (amount: number) => void;
  giveXp: (amount: number) => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  status: (text: string) => void;
}

const INK = 0x22150e;
const TALK_RANGE = 74;
const FISH_RANGE = 78;

const sign = (text: string, y: number, color = '#ffe49e') => {
  const t = new Text({
    text,
    style: new TextStyle({ fontFamily: 'Georgia, serif', fontSize: 11, fontWeight: 'bold', fill: color, align: 'center', dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' } }),
  });
  t.anchor.set(0.5, 1);
  t.y = y;
  return t;
};

/** The people who moved into camp, and fishing. */
export class CampLife {
  private drawn: Container[] = [];
  private spotMarks = new Map<string, Container>();
  private steam: Graphics | null = null;
  private clock = 0;
  private newsSec = 0;
  private fishing: { spot: FishingSpot; line: Line; at: Vec2; dipped: number; called: boolean } | null = null;
  private lineG: Graphics | null = null;

  constructor(private readonly host: CampLifeHost) {}

  /** Draws everything afresh after the scene was rebuilt. The old drawings went with the old scene. */
  enterArea(): void {
    this.drawn = [];
    this.spotMarks.clear();
    this.steam = null;
    this.stopFishing();
    this.draw();
  }

  redraw(): void {
    for (const c of [...this.drawn, ...this.spotMarks.values()]) if (!c.destroyed) c.destroy({ children: true });
    this.enterArea();
  }

  private place(at: Vec2): Container {
    const c = new Container();
    c.position.set(at.x, at.y);
    c.zIndex = at.y;
    this.host.layer.addChild(c);
    return c;
  }

  private draw(): void {
    const act = this.host.getOutdoorAct();
    if (!act) return;
    const residents = this.host.getResidents();
    for (const { at, art } of drawCampProps(act, this.host.getUpgrades(), residents)) {
      const c = this.place(at);
      c.addChild(art);
      this.drawn.push(c);
    }
    for (const id of residents) {
      const def = RESIDENT_MAP[id];
      const c = this.place(def.home[act]);
      c.addChild(new Graphics().ellipse(0, 3, id === 'peddler' ? 62 : 26, 10).fill({ color: 0x0b120e, alpha: 0.42 }));
      if (id === 'board') c.addChild(drawBoard());
      if (id === 'peddler') c.addChild(drawStallBack());
      const tex = this.host.tex[id];
      if (tex) {
        const s = new Sprite(tex);
        s.anchor.set(0.5, 0.93);
        s.scale.set(id === 'peddler' ? 0.4 : 0.46);
        if (id === 'peddler') s.y = -14;
        c.addChild(s);
      }
      if (id === 'peddler') c.addChild(drawStallFront());
      if (id === 'cook') {
        const pot = drawPot();
        pot.position.set(act === 1 ? -46 : 50, 8);
        this.steam = new Graphics();
        this.steam.position.set(pot.x, -30);
        c.addChild(pot, this.steam);
      }
      c.addChild(sign(`${def.name} [E]`, id === 'board' ? -76 : id === 'peddler' ? -108 : -100));
      this.drawn.push(c);
    }
    if (residents.includes('fisher')) {
      for (const spot of FISHING_SPOTS) {
        if (spot.act !== act) continue;
        const c = this.place(spot);
        c.addChild(drawStool());
        const label = sign('', -52);
        label.label = 'sign';
        c.addChild(label);
        this.spotMarks.set(spot.id, c);
      }
    }
  }

  /** What the first-time hints can point at. */
  getPeople(): Array<Vec2 & { id: 'cook' | 'hunt_board' | 'stall' }> {
    const act = this.host.getOutdoorAct();
    if (!act) return [];
    const names = { cook: 'cook', board: 'hunt_board', peddler: 'stall' } as const;
    return this.host.getResidents().flatMap((id) => (id === 'fisher' ? [] : [{ id: names[id], ...RESIDENT_MAP[id].home[act] }]));
  }

  /** A few seconds after the fight that set them free, when nothing else is shouting. */
  private announce(dt: number): void {
    const { host } = this;
    const camp = host.getCamp();
    const fresh = host.getResidents().filter((id) => !camp.met.includes(id));
    if (fresh.length === 0 || host.isHunted()) {
      this.newsSec = 0;
      return;
    }
    this.newsSec += dt;
    if (this.newsSec < 4.5) return;
    this.newsSec = 0;
    const defs = fresh.map((id) => RESIDENT_MAP[id]);
    if (defs.length === 1) {
      host.banner(`${defs[0].icon} ${defs[0].name}`, 'New at your camp');
      host.status(`${defs[0].icon} ${defs[0].freedText}.`);
    } else {
      const names = defs.map((d) => d.name.replace(/^The /, 'the '));
      host.banner('🏕️ Your camp has grown', 'New faces by the fire');
      host.status(`🏕️ Word got round about you. New at camp: ${names.slice(0, -1).join(', ')} and ${names.at(-1)}.`);
    }
    cozyAudio.playHint();
    host.setCamp({ ...camp, met: [...camp.met, ...fresh] });
    this.redraw();
  }

  private nearestResident(): ResidentId | null {
    const act = this.host.getOutdoorAct();
    if (!act) return null;
    let best: ResidentId | null = null;
    let bestDist = TALK_RANGE;
    for (const id of this.host.getResidents()) {
      const home = RESIDENT_MAP[id].home[act];
      const d = Math.hypot(home.x - this.host.hero.x, home.y - this.host.hero.y);
      if (d < bestDist) [best, bestDist] = [id, d];
    }
    return best;
  }

  private bitesLeft(spot: Pick<FishingSpot, 'id'>): number {
    return getBitesLeft(spot, this.host.getCamp(), this.host.getUpgrades().tackle_box);
  }

  private nearestSpot(): FishingSpot | null {
    const act = this.host.getOutdoorAct();
    if (!act || !this.host.getResidents().includes('fisher')) return null;
    return FISHING_SPOTS.find((s) => s.act === act && Math.hypot(s.x - this.host.hero.x, s.y - this.host.hero.y) < FISH_RANGE) ?? null;
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    if (this.fishing) {
      const biting = isBiting(this.fishing.line);
      return { keyLabel: 'E', title: biting ? 'Now! Pull!' : 'Wait for it…', subtitle: biting ? 'It has the hook' : 'Pull when the float goes under', kind: 'fish' };
    }
    const spot = this.nearestSpot();
    if (spot) {
      const left = this.bitesLeft(spot);
      if (left <= 0) return null;
      return { keyLabel: 'E', title: spot.name, subtitle: `Cast a line (${left} more bite${left > 1 ? 's' : ''} this run)`, kind: 'fish' };
    }
    const id = this.nearestResident();
    return id && { keyLabel: 'E', title: RESIDENT_MAP[id].name, subtitle: RESIDENT_MAP[id].prompt, kind: 'resident', targetId: id };
  }

  getBlips(): MinimapBlip[] {
    const act = this.host.getOutdoorAct();
    if (!act || !this.host.getResidents().includes('fisher')) return [];
    return FISHING_SPOTS.filter((s) => s.act === act && this.bitesLeft(s) > 0).map(({ x, y }) => ({ x, y, kind: 'fish' }));
  }

  /** E at the water: cast, or pull. */
  fish(): void {
    const { host } = this;
    if (!this.fishing) {
      const spot = this.nearestSpot();
      if (!spot || this.bitesLeft(spot) <= 0) return;
      if (host.isHunted()) {
        host.status('🎣 Not while something is chasing you.');
        return;
      }
      this.fishing = { spot, line: castLine(host.rng), at: { x: host.hero.x, y: host.hero.y }, dipped: 0, called: false };
      this.lineG = new Graphics();
      host.topLayer.addChild(this.lineG);
      host.ring(spot.water.x, spot.water.y, 26, 0xbfeaf5, 0.5);
      cozyAudio.playWaterPlop();
      return;
    }
    const { spot, line } = this.fishing;
    if (!isBiting(line)) {
      host.text(spot.water.x, spot.water.y - 24, 'Too soon!', '#cfe3ea');
      this.recast();
      return;
    }
    const act = spot.act;
    const got = rollCatch(act, host.rng);
    const { camp, isRecord } = landCatch(host.getCamp(), spot.id, got);
    this.stopFishing();
    const { x, y } = host.hero;
    if (got.kind === 'fish') {
      const fish = FISH_MAP[got.id];
      host.text(x, y - 110, `${fish.icon} ${fish.name}, ${got.cm} cm`, '#a8f0ea', true);
      host.status(isRecord ? `🎣 Your biggest ${fish.name} yet: ${got.cm} cm! ${fish.note}` : `🎣 ${fish.name}, ${got.cm} cm. ${fish.note}`);
      if (isRecord) host.text(x, y - 138, '★ New record', '#ffe27a', true);
    } else if (got.kind === 'boot') {
      host.text(x, y - 110, '🥾 An old boot', '#d9c29a', true);
      host.status('🎣 Somebody is walking around with one cold foot.');
    } else {
      host.giveDust(got.dust);
      host.text(x, y - 110, `👛 A wet purse, +${got.dust} Dust`, '#ffe27a', true);
      host.status('🎣 Somebody dropped this a long time ago.');
    }
    host.giveXp(getCatchXp(host.getLevel()));
    host.ring(spot.water.x, spot.water.y, 44, 0xbfeaf5, 0.5);
    cozyAudio.playFishCaught();
    host.setCamp(camp);
  }

  private recast(): void {
    if (!this.fishing) return;
    this.fishing.line = castLine(this.host.rng);
    this.fishing.dipped = 0;
    this.fishing.called = false;
    cozyAudio.playWaterPlop();
  }

  private stopFishing(): void {
    this.fishing = null;
    if (this.lineG && !this.lineG.destroyed) this.lineG.destroy();
    this.lineG = null;
  }

  step(dt: number): void {
    this.clock += dt;
    this.announce(dt);
    for (const [id, c] of this.spotMarks) {
      const left = this.bitesLeft({ id });
      const label = c.getChildByLabel('sign') as Text;
      label.text = left > 0 ? `🎣 They’re biting (${left}) [E]` : 'Quiet water';
      // Standing here, the prompt says it
      label.visible = Math.hypot(c.x - this.host.hero.x, c.y - this.host.hero.y) >= FISH_RANGE;
      c.alpha = left > 0 ? 1 : 0.55;
    }
    if (this.steam) {
      this.steam.clear();
      for (let i = 0; i < 3; i++) {
        const t = (this.clock * 0.45 + i / 3) % 1;
        this.steam.circle(Math.sin(this.clock * 1.6 + i * 2) * 7, -t * 36, 5 + t * 8).fill({ color: 0xfff3dd, alpha: 0.28 * (1 - t) });
      }
    }
    if (this.fishing) this.stepFishing(dt);
  }

  private stepFishing(dt: number): void {
    const { host } = this;
    const f = this.fishing!;
    if (Math.hypot(host.hero.x - f.at.x, host.hero.y - f.at.y) > 26 || host.isHunted()) {
      this.stopFishing();
      host.status('🎣 You reel the line in. The fish will still be here.');
      return;
    }
    f.line.sec += dt;
    if (f.dipped < f.line.nibbles.length && f.line.sec >= f.line.nibbles[f.dipped]) {
      f.dipped += 1;
      host.ring(f.spot.water.x, f.spot.water.y, 13, 0xbfeaf5, 0.3);
    }
    const biting = isBiting(f.line);
    if (biting && !f.called) {
      f.called = true;
      host.ring(f.spot.water.x, f.spot.water.y, 40, 0xffffff, 0.45);
      host.text(f.spot.water.x, f.spot.water.y - 34, '', '#ffe27a', true);
      cozyAudio.playFishBite();
    }
    if (isBiteOver(f.line)) {
      host.text(f.spot.water.x, f.spot.water.y - 24, 'It let go. Try again…', '#cfe3ea');
      this.recast();
    }
    const nibble = f.line.nibbles.some((n) => f.line.sec >= n && f.line.sec < n + 0.22);
    const { water } = f.spot;
    const float = { x: water.x + (biting ? Math.sin(this.clock * 34) * 3 : 0), y: water.y + (biting ? 7 : nibble ? 4 : Math.sin(this.clock * 2.4) * 1.8) };
    const side = water.x >= host.hero.x ? 1 : -1;
    const tip = { x: host.hero.x + side * 44, y: host.hero.y - 82 };
    const g = this.lineG!;
    g.clear();
    g.moveTo(host.hero.x + side * 12, host.hero.y - 34).lineTo(tip.x, tip.y).stroke({ color: INK, width: 7, cap: 'round' });
    g.moveTo(host.hero.x + side * 12, host.hero.y - 34).lineTo(tip.x, tip.y).stroke({ color: 0xa87442, width: 3.5, cap: 'round' });
    g.moveTo(tip.x, tip.y).quadraticCurveTo((tip.x + float.x) / 2, Math.max(tip.y, float.y) - (biting ? 30 : 4), float.x, float.y - 6).stroke({ color: 0xf3ead2, width: 1.5, alpha: 0.9 });
    g.ellipse(float.x, water.y + 3, 15, 5).stroke({ color: 0xbfeaf5, width: 1.5, alpha: 0.6 });
    g.circle(float.x, float.y, 6).fill({ color: biting ? 0xff6a4d : 0xe25b46, alpha: biting ? 0.75 : 1 }).stroke({ color: INK, width: 2 });
    g.rect(float.x - 1.5, float.y - 12, 3, 7).fill({ color: 0xfff3dd });
  }
}

function drawPot(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 6, 24, 8).fill({ color: 0x0b120e, alpha: 0.4 });
  for (const [x, c] of [[-10, 0xff8a3d], [0, 0xffc857], [10, 0xff8a3d]] as const) g.ellipse(x, 1, 6, 9).fill({ color: c, alpha: 0.9 });
  g.moveTo(-20, 7).lineTo(20, 1).stroke({ color: INK, width: 8, cap: 'round' }).moveTo(-20, 7).lineTo(20, 1).stroke({ color: 0x7a5230, width: 4, cap: 'round' });
  g.moveTo(-20, 1).lineTo(20, 7).stroke({ color: INK, width: 8, cap: 'round' }).moveTo(-20, 1).lineTo(20, 7).stroke({ color: 0x8a5f39, width: 4, cap: 'round' });
  g.moveTo(-21, -23).bezierCurveTo(-27, 2, 27, 2, 21, -23).closePath().fill({ color: 0x4a4e57 }).stroke({ color: INK, width: 3.5, join: 'round' });
  g.ellipse(0, -23, 22, 7).fill({ color: 0xd98b45 }).stroke({ color: INK, width: 3.5 });
  g.circle(-7, -24, 3).fill({ color: 0xf3c16b }).circle(6, -22, 2.5).fill({ color: 0x7fae5a }).circle(1, -25, 2).fill({ color: 0xe8694b });
  g.moveTo(-15, -14).quadraticCurveTo(-15, -6, -8, -3).stroke({ color: 0x8c93a0, width: 2.5, cap: 'round', alpha: 0.8 });
  return g;
}

function drawBoard(): Graphics {
  const g = new Graphics();
  for (const x of [-30, 30]) g.roundRect(x - 4, -62, 8, 66, 2).fill({ color: 0x6b4a2c }).stroke({ color: INK, width: 3 });
  g.poly([-46, -60, 0, -76, 46, -60, 42, -54, -42, -54]).fill({ color: 0x8a5f39 }).stroke({ color: INK, width: 3, join: 'round' });
  g.roundRect(-38, -54, 76, 40, 4).fill({ color: 0xa87a4a }).stroke({ color: INK, width: 3.5 });
  g.moveTo(-34, -40).lineTo(34, -41).moveTo(-34, -27).lineTo(34, -28).stroke({ color: 0x8a6036, width: 2 });
  for (const [x, y, tilt] of [[-24, -48, -2], [-3, -50, 2], [17, -47, -1]] as const) {
    g.poly([x, y, x + 16, y + tilt, x + 17, y + 25 + tilt, x + 1, y + 26]).fill({ color: 0xf3e6c4 }).stroke({ color: INK, width: 2, join: 'round' });
    g.circle(x + 8, y + 10, 4.5).fill({ color: 0x7a5a48 }).moveTo(x + 4, y + 12).quadraticCurveTo(x + 8, y + 9, x + 12, y + 12).stroke({ color: INK, width: 2 });
    g.moveTo(x + 4, y + 19).lineTo(x + 13, y + 19).stroke({ color: 0xa78a63, width: 2 });
    g.circle(x + 8, y + 1, 2.2).fill({ color: 0xe0503c });
  }
  return g;
}

function drawStallBack(): Graphics {
  const g = new Graphics();
  for (const x of [-54, 54]) g.roundRect(x - 4, -92, 8, 94, 2).fill({ color: 0x6b4a2c }).stroke({ color: INK, width: 3 });
  return g;
}

function drawStallFront(): Graphics {
  const g = new Graphics();
  // Striped awning
  const stripes = 6;
  for (let i = 0; i < stripes; i++) {
    const x = -66 + i * 22;
    const top = -52 + i * 17.4;
    g.poly([top, -102, top + 17.4, -102, x + 22, -78, x, -78]).fill({ color: i % 2 ? 0xf3e6c4 : 0xd9694a });
    g.ellipse(x + 11, -78, 11, 8).fill({ color: i % 2 ? 0xf3e6c4 : 0xd9694a }).stroke({ color: INK, width: 2 });
  }
  g.poly([-52, -102, 52, -102, 66, -78, -66, -78]).stroke({ color: INK, width: 3.5, join: 'round' });
  // Counter with wares
  g.roundRect(-60, -24, 120, 28, 4).fill({ color: 0x8a5f39 }).stroke({ color: INK, width: 3.5 });
  g.roundRect(-64, -30, 128, 10, 3).fill({ color: 0xb98a55 }).stroke({ color: INK, width: 3 });
  for (const x of [-30, 0, 30]) g.moveTo(x, -18).lineTo(x, 1).stroke({ color: 0x6b4a2c, width: 2 });
  g.circle(-44, -37, 7).fill({ color: 0x6fa8c9 }).stroke({ color: INK, width: 2.5 });
  g.poly([-27, -31, -22, -48, -17, -31]).fill({ color: 0xd8dde6 }).stroke({ color: INK, width: 2.5, join: 'round' });
  g.roundRect(20, -42, 15, 12, 2).fill({ color: 0xc9a25a }).stroke({ color: INK, width: 2.5 });
  g.circle(48, -36, 6).fill({ color: 0xff9d4f }).stroke({ color: INK, width: 2.5 });
  return g;
}

function drawStool(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 4, 24, 8).fill({ color: 0x0b120e, alpha: 0.4 });
  for (const x of [-12, 12]) g.moveTo(x * 0.7, -12).lineTo(x, 3).stroke({ color: INK, width: 7, cap: 'round' }).moveTo(x * 0.7, -12).lineTo(x, 3).stroke({ color: 0x8a5f39, width: 3.5, cap: 'round' });
  g.ellipse(0, -14, 17, 6.5).fill({ color: 0xb98a55 }).stroke({ color: INK, width: 3 });
  g.moveTo(25, 2).quadraticCurveTo(18, -30, 30, -46).stroke({ color: INK, width: 6, cap: 'round' }).moveTo(25, 2).quadraticCurveTo(18, -30, 30, -46).stroke({ color: 0xa87442, width: 3, cap: 'round' });
  return g;
}
