import { isGiant, stepGiant } from '../sim/giants';
import { GIANTS } from '../data/giants';
import { Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { BLESSINGS, DEEP_ELITES, ELITE_TRAITS, NAMED_ELITES, WANDERERS } from '../data/wilds';
import { AMBUSH_DIG } from '../sim/badger';
import { distance } from '../sim/combat';
import type { Rng } from '../sim/rng';
import type { BlessingId, HeroHudSnapshot, MobEntity, Vec2, WildEvent, WorldTier } from '../sim/types';
import {
  createEventFoes,
  isThiefGiggling,
  MERCHANT_WARES,
  stepPatrol,
  stepTraitStrike,
  steerThief,
  THIEF_ESCAPE_SEC,
  THIEF_SPEED,
  THIEF_SPOTS_HERO_AT,
  type WildLootSource,
} from '../sim/wilds';
import { getHuntedQuip } from '../data/storyQuests';

/** Everything the wilds need from the game around them. */
export interface WildsHost {
  hero: Vec2;
  rng: Rng;
  entityLayer: Container;
  merchantTex: Texture | null;
  getRelicPrice: () => number;
  getMobs: () => MobEntity[];
  /** False while a wall or a shut door is in between. */
  canSee: (mob: MobEntity) => boolean;
  /** Surprises of the current area: empty inside dungeons. */
  getEvents: () => WildEvent[];
  getScaling: () => { heroLevel: number; tier: WorldTier };
  addMob: (mob: MobEntity) => void;
  /** Takes a foe out of the world without it counting as beaten. */
  removeMob: (mob: MobEntity) => void;
  resolve: (to: Vec2, from: Vec2) => Vec2;
  warnGround: (mob: MobEntity, at: Vec2, radius: number, sec: number, damage: number, label: string, color: number) => void;
  dropLoot: (source: WildLootSource, at: Vec2, level: number, label: string) => void;
  giveDust: (amount: number, at: Vec2) => void;
  onGiantDown: (mob: MobEntity) => void;
  bless: (id: BlessingId) => void;
  /** Sells one mystery relic; false when the hero cannot pay. */
  sellRelic: (price: number) => boolean;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  dust: (x: number, y: number) => void;
  banner: (title: string, subtitle: string, slam?: boolean) => void;
  status: (text: string) => void;
  persist: () => void;
}

const GIANT_COLOR = 0xd9a066;
const MERCHANT_CALLS_AT = 540;
const BURROW_SPRINGS_AT = 120;
const SHRINE_TOUCH = 74;
const TALK_RANGE = 130;
const label = (text: string, color: string, y: number) => {
  const t = new Text({
    text,
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: 11,
      fontWeight: 'bold',
      fill: color,
      align: 'center',
      dropShadow: { alpha: 0.9, blur: 2, distance: 1, color: '#000' },
    }),
  });
  t.anchor.set(0.5, 1);
  t.y = y;
  return t;
};

interface EventVisual {
  container: Container;
  glow?: Graphics;
  label: Text;
}

export class WildsRuntime {
  private visuals = new Map<string, EventVisual>();
  private announced = new Set<string>();
  private thief = { heading: null as number | null, thinkSec: 0, fleeSec: 0, crumbs: 0 };
  private clock = 0;

  constructor(private readonly host: WildsHost) {}

  /** 1 when it runs right, which is the way it is drawn. */
  get thiefFacing(): 1 | -1 {
    return Math.cos(this.thief.heading ?? 0) >= 0 ? 1 : -1;
  }

  /** Redraws the surprises after the scene was rebuilt. The old drawings went with the old scene. */
  enterArea(): void {
    this.visuals.clear();
    for (const event of this.host.getEvents()) {
      // A fight that was left behind starts over; the thief is simply gone
      if (event.kind === 'thief' && event.stage === 'active') this.thiefEscaped(event, true);
      this.draw(event);
    }
  }

  /** A new run: every elite introduces itself again. */
  reset(): void {
    this.announced.clear();
    this.thief = { heading: null, thinkSec: 0, fleeSec: 0, crumbs: 0 };
  }

  private draw(event: WildEvent): void {
    const gone = event.stage === 'done' && !event.wares;
    if (gone || (event.kind !== 'merchant' && event.kind !== 'shrine')) return;
    const container = new Container();
    container.x = event.x;
    container.y = event.y;
    container.zIndex = event.y;
    let visual: EventVisual;
    if (event.kind === 'merchant') {
      const body = this.host.merchantTex ? new Sprite(this.host.merchantTex) : new Graphics().circle(0, -30, 24).fill({ color: 0xd9694a });
      if (body instanceof Sprite) {
        body.anchor.set(0.5, 0.92);
        body.scale.set(0.5);
      }
      visual = { container, label: label('', '#ffd980', -112) };
      container.addChild(body, visual.label);
    } else {
      const look = BLESSINGS[event.blessing!];
      const glow = new Graphics().circle(0, -44, 40).fill({ color: look.color, alpha: 0.26 });
      visual = { container, glow, label: label(`${look.icon} Wayside Shrine`, '#ffe9b8', -84) };
      container.addChild(glow, drawWaysideShrine(look.color), visual.label);
    }
    this.host.entityLayer.addChild(container);
    this.visuals.set(event.id, visual);
  }

  private erase(event: WildEvent): void {
    this.visuals.get(event.id)?.container.destroy({ children: true });
    this.visuals.delete(event.id);
  }

  /** Starts, animates and ends surprises. Called once a frame. */
  step(dt: number): void {
    this.clock += dt;
    for (const event of this.host.getEvents()) {
      const visual = this.visuals.get(event.id);
      if (visual?.glow) visual.glow.scale.set(1 + Math.sin(this.clock * 2.6) * 0.1);
      if (event.kind === 'merchant' && visual) {
        visual.label.text =
          event.stage === 'done' ? '🧺 Pemberton the Peddler [E]' : this.clock % 2.4 < 1.5 ? 'Help! My cart!' : 'Somebody! Anybody!';
      }
      if (event.stage === 'waiting') this.tryStart(event, distance(this.host.hero, event));
      else if (event.stage === 'active' && event.kind !== 'thief') this.tryFinish(event);
    }
    for (const mob of this.host.getMobs()) {
      if (mob.alive && mob.wildRank === 'named' && mob.aggroTimer > 0 && this.host.canSee(mob)) this.introduce(mob);
    }
  }

  private tryStart(event: WildEvent, d: number): void {
    const { host } = this;
    if (event.kind === 'shrine' && d < SHRINE_TOUCH) {
      event.stage = 'done';
      const look = BLESSINGS[event.blessing!];
      this.erase(event);
      host.ring(event.x, event.y - 20, 120, look.color, 0.7);
      cozyAudio.playWaystoneLight();
      host.bless(event.blessing!);
      host.persist();
    } else if (event.kind === 'merchant' && d < MERCHANT_CALLS_AT) {
      this.spawnFoes(event, event);
      host.banner('A peddler is in trouble!', 'Chase the robbers off his cart');
      host.status('🧺 “Help! They’re eating the stock!” Beat the robbers to save Pemberton.');
      cozyAudio.playTelegraphWarn();
    } else if (event.kind === 'thief' && d < THIEF_SPOTS_HERO_AT + 180) {
      this.spawnFoes(event, event);
      this.thief = { heading: null, thinkSec: 0, fleeSec: 0, crumbs: 0 };
    } else if (event.kind === 'burrow' && d < BURROW_SPRINGS_AT) {
      const spot = { x: host.hero.x, y: host.hero.y };
      for (const mob of this.spawnFoes(event, spot)) {
        const to = host.resolve({ x: mob.homeX, y: mob.homeY }, spot);
        const a = Math.atan2(to.y - spot.y, to.x - spot.x);
        const from = { x: to.x + Math.cos(a) * 190, y: to.y + Math.sin(a) * 190 };
        mob.x = from.x;
        mob.y = from.y;
        mob.homeX = to.x;
        mob.homeY = to.y;
        mob.aggroTimer = 14;
        mob.charge = { from, to, elapsedSec: 0, ...AMBUSH_DIG, burrow: true };
      }
      host.banner('The ground is moving!', 'Something was waiting under the leaves', true);
      host.status('🕳️ Ambush! Watch the mounds.');
      cozyAudio.playBadgerSnarl();
    } else if (event.kind === 'wanderer') {
      event.stage = 'active';
    }
  }

  private spawnFoes(event: WildEvent, around: Vec2): MobEntity[] {
    const { heroLevel, tier } = this.host.getScaling();
    const foes = createEventFoes(event, around, heroLevel, tier);
    event.stage = 'active';
    event.mobIds = foes.map((m) => m.id);
    for (const mob of foes) this.host.addMob(mob);
    return foes;
  }

  private tryFinish(event: WildEvent): void {
    const { host } = this;
    if (host.getMobs().some((m) => event.mobIds.includes(m.id) && m.alive)) return;
    event.stage = 'done';
    if (event.kind === 'merchant') {
      event.wares = MERCHANT_WARES;
      host.banner('Pemberton is safe!', 'He has something for you, and wares to sell');
      host.status('🧺 “Bless you! Take this, and have a look at what’s left.” Press E to trade.');
      host.giveDust(12, event);
      host.dropLoot('merchant', { x: event.x - 40, y: event.y + 34 }, event.level + 1, 'Pemberton’s Thanks');
      host.ring(event.x, event.y - 20, 130, 0xffe27a, 0.6);
      cozyAudio.playLevelUp();
    } else if (event.kind === 'burrow') {
      host.giveDust(8, host.hero);
      host.dropLoot('burrow', host.hero, event.level + 1, 'Buried Stash');
      host.status('🕳️ Ambush beaten! They had been sitting on a little stash.');
      cozyAudio.playChestOpen();
    }
    host.persist();
  }

  private introduce(mob: MobEntity): void {
    if (this.announced.has(mob.id)) return;
    this.announced.add(mob.id);
    const quip =
      NAMED_ELITES.find((e) => `wild-${e.act}-${e.id}` === mob.id)?.quip ??
      Object.values(DEEP_ELITES).find((e) => `wild-deep-${e.id}` === mob.id)?.quip ??
      WANDERERS.find((w) => w.name === mob.name)?.quip ?? GIANTS.find((g) => g.name === mob.name)?.quip ?? getHuntedQuip(mob.name) ?? '';
    this.host.banner(`★ ${mob.name}`, quip);
    if (isGiant(mob)) this.host.status('🌋 The ground shakes. It stamps up close, and comes walking when you stay far away.');
    else this.host.status(`★ ${(mob.traits ?? []).map((t) => `${ELITE_TRAITS[t].label}: ${ELITE_TRAITS[t].hint}`).join(' · ')}`);
    this.host.ring(mob.x, mob.y - 18, 96, ELITE_TRAITS[mob.traits?.[0] ?? 'swift'].color, 0.5);
    cozyAudio.playBearHuff();
  }

  /** Strolling, keeping up with a leader, and trait moves. */
  stepMob(mob: MobEntity, dt: number): void {
    if (mob.aggroTimer <= 0) {
      stepPatrol(mob, dt);
      if (mob.leaderId && mob.homeOffset) {
        const leader = this.host.getMobs().find((m) => m.id === mob.leaderId);
        if (leader?.alive) {
          mob.homeX = leader.homeX + mob.homeOffset.x;
          mob.homeY = leader.homeY + mob.homeOffset.y;
        }
      }
      return;
    }
    if (isGiant(mob) && (mob.staggerTimer ?? 0) <= 0) {
      const move = stepGiant(mob, this.host.hero, dt, this.host.rng);
      if (!move) return;
      cozyAudio.playBearHuff();
      for (const s of move.spots) this.host.warnGround(mob, s, move.radius, s.warnSec, move.damage, move.name, GIANT_COLOR);
      return;
    }
    if (!mob.traits || mob.charge || (mob.staggerTimer ?? 0) > 0) return;
    const strike = stepTraitStrike(mob, this.host.hero, dt, this.host.rng);
    if (!strike) return;
    const look = ELITE_TRAITS[strike.trait];
    if (strike.trait === 'moonstep') {
      this.host.ring(mob.x, mob.y - 16, 60, look.color, 0.35);
      const to = this.host.resolve(strike.spots[0], this.host.hero);
      mob.x = to.x;
      mob.y = to.y;
      mob.attackCooldown = Math.max(mob.attackCooldown, strike.warnSec);
      this.host.warnGround(mob, to, strike.radius, strike.warnSec, strike.damage, 'Moonstep', look.color);
      this.host.ring(to.x, to.y - 16, 60, look.color, 0.35);
      return;
    }
    const name = strike.trait === 'stormkissed' ? 'Lightning' : 'Ember Ring';
    for (const spot of strike.spots) this.host.warnGround(mob, spot, strike.radius, strike.warnSec, strike.damage, name, look.color);
  }

  /** Runs, giggles, drops crumbs of dust when hurt, and is gone for good if nobody catches it. */
  stepThief(mob: MobEntity, dt: number): void {
    const { host, thief } = this;
    const d = distance(mob, host.hero);
    if (thief.fleeSec === 0) {
      if (d > THIEF_SPOTS_HERO_AT && mob.hp >= mob.maxHp) return;
      host.banner('A Lantern Thief!', 'Catch it before it slips away');
      host.status('🏮 It stops to giggle. That’s your chance!');
      cozyAudio.playGiggle();
    }
    const before = isThiefGiggling(thief.fleeSec);
    thief.fleeSec += dt;
    const event = host.getEvents().find((e) => e.id === mob.eventId);
    if (thief.fleeSec >= THIEF_ESCAPE_SEC) {
      if (event) this.thiefEscaped(event, false);
      return;
    }
    const lost = Math.floor((1 - mob.hp / mob.maxHp) * 5);
    if (lost > thief.crumbs) {
      host.giveDust((lost - thief.crumbs) * 2, mob);
      thief.crumbs = lost;
    }
    const giggling = isThiefGiggling(thief.fleeSec);
    if (giggling && !before) {
      host.text(mob.x, mob.y - 96, 'Tee-hee!', '#ffe27a');
      cozyAudio.playGiggle();
    }
    if (giggling || (mob.staggerTimer ?? 0) > 0) return;
    thief.thinkSec -= dt;
    if (thief.thinkSec <= 0 || thief.heading === null) {
      thief.thinkSec = 0.4;
      thief.heading = steerThief(mob, host.hero, thief.heading, host.resolve);
    }
    const next = host.resolve(
      { x: mob.x + Math.cos(thief.heading) * THIEF_SPEED * dt, y: mob.y + Math.sin(thief.heading) * THIEF_SPEED * dt },
      mob,
    );
    if (distance(next, mob) < THIEF_SPEED * dt * 0.3) thief.thinkSec = 0;
    mob.x = next.x;
    mob.y = next.y;
    mob.homeX = next.x;
    mob.homeY = next.y;
    if (host.rng() < dt * 5) host.dust(mob.x, mob.y + 4);
  }

  private thiefEscaped(event: WildEvent, quietly: boolean): void {
    event.stage = 'done';
    const mob = this.host.getMobs().find((m) => event.mobIds.includes(m.id));
    if (mob) {
      if (!quietly) {
        this.host.ring(mob.x, mob.y - 20, 90, 0xc9a4ff, 0.6);
        this.host.text(mob.x, mob.y - 96, 'Bye-bye!', '#c9a4ff', true);
        this.host.status('🏮 The thief slipped away with its lanterns. Better luck next run!');
        cozyAudio.playGiggle();
      }
      this.host.removeMob(mob);
    }
    this.host.persist();
  }

  /** True when the foe's loot was handled here instead of by the regular drop roll. */
  onDefeated(mob: MobEntity): boolean {
    const { host } = this;
    if (mob.kind === 'lantern_thief') {
      const event = host.getEvents().find((e) => e.id === mob.eventId);
      if (event) event.stage = 'done';
      host.giveDust(25, mob);
      host.dropLoot('thief', mob, mob.level + 1, '🏮 Lantern Thief’s Sack');
      host.status('🏮 Caught! Its sack bursts open.');
      host.ring(mob.x, mob.y - 20, 130, 0xffe27a, 0.6);
      cozyAudio.playChestOpen();
      return true;
    }
    if (!mob.wildRank) return false;
    if (mob.wildRank === 'helper') return mob.eventId !== undefined;
    if (isGiant(mob)) {
      host.onGiantDown(mob);
      return true;
    }
    const source: WildLootSource = mob.wildRank === 'champion' ? 'champion' : mob.eventId ? 'wanderer' : 'named';
    host.dropLoot(source, mob, mob.level, `${source === 'champion' ? '✦ Champion' : '★'} ${mob.name}`);
    if (source === 'named' || source === 'wanderer') {
      host.giveDust(source === 'named' ? 8 : 20, mob);
      host.ring(mob.x, mob.y - 20, 120, 0xffe27a, 0.6);
    }
    return true;
  }

  private nearMerchant(): WildEvent | undefined {
    return this.host
      .getEvents()
      .find((e) => e.kind === 'merchant' && e.stage === 'done' && (e.wares ?? 0) > 0 && distance(this.host.hero, e) < TALK_RANGE);
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    const event = this.nearMerchant();
    if (!event) return null;
    return {
      keyLabel: 'E',
      title: 'Pemberton the Peddler',
      subtitle: `Mystery Relic for ✨ ${this.host.getRelicPrice()} Dust (${event.wares} left)`,
      kind: 'merchant',
    };
  }

  trade(): void {
    const event = this.nearMerchant();
    if (!event || !this.host.sellRelic(this.host.getRelicPrice())) return;
    event.wares = (event.wares ?? 1) - 1;
    if (event.wares > 0) return;
    this.host.ring(event.x, event.y - 20, 90, 0xffe27a, 0.5);
    this.host.status('🧺 “Sold out! Safe travels, friend.”');
    this.erase(event);
  }
}

function drawWaysideShrine(color: number): Graphics {
  const ink = 0x22150e;
  const g = new Graphics();
  g.ellipse(0, 6, 34, 12).fill({ color: 0x0b120e, alpha: 0.45 });
  g.roundRect(-26, -8, 52, 15, 5).fill({ color: 0x7d7768 }).stroke({ color: ink, width: 3 });
  g.roundRect(-18, -50, 36, 44, 6).fill({ color: 0x968f7e }).stroke({ color: ink, width: 3 });
  g.roundRect(-11, -43, 22, 30, 10).fill({ color: 0x2b2520 }).stroke({ color: ink, width: 2.5 });
  g.ellipse(0, -24, 6, 10).fill({ color, alpha: 0.95 });
  g.ellipse(0, -21, 3, 6).fill({ color: 0xfff6d8, alpha: 0.95 });
  g.poly([-29, -48, 0, -72, 29, -48]).fill({ color: 0x6c5137 }).stroke({ color: ink, width: 3, join: 'round' });
  g.moveTo(-20, -52).lineTo(-2, -66).stroke({ color: 0xa98556, width: 3, cap: 'round' });
  g.circle(-20, -2, 5).fill({ color: 0x5f8f4e }).circle(21, 1, 6).fill({ color: 0x4f7d45 });
  return g;
}
