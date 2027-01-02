import { Container, Graphics, type Text } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { FAVOR_MAP } from '../data/favors';
import { ACT_HOMES } from '../sim/actHomes';
import {
  CALM_RADIUS,
  CONES,
  describeFavor,
  EGG,
  getCampGuest,
  GUEST_OFFSET,
  getFavorDust,
  getPicks,
  isFriend,
  KITE,
  noteHelped,
  pickThing,
  startFavor,
  stepFavor,
  type Favor,
  type FavorGame,
  type FavorTurn,
} from '../sim/favors';
import { distance } from '../sim/combat';
import type { Rng } from '../sim/rng';
import type { ActId, FavorId, FavorState, HeroHudSnapshot, MinimapBlip, Vec2 } from '../sim/types';
import { drawEgg, drawKite, drawNest, drawPinecone, drawPot, drawTraveler } from './favorArt';
import { makeLabel } from './labels';
import { addTalkBubble } from './talkBubble';

/** Everything the favors need from the game around them. */
export interface FavorHost {
  hero: Vec2;
  rng: Rng;
  entityLayer: Container;
  groundLayer: Container;
  isOutside: () => boolean;
  getAct: () => ActId;
  getSeed: () => number;
  /** This run's travelers in the act the hero is in. */
  getFavors: () => readonly Favor[];
  isDone: (key: string) => boolean;
  setDone: (key: string) => void;
  getState: () => FavorState;
  setState: (next: FavorState) => void;
  resolve: (to: Vec2, from: Vec2) => Vec2;
  callEggSniffers: (favor: Favor, at: Vec2) => void;
  sendAway: (favor: Favor) => void;
  /** Somebody is after the hero right now. */
  isChased: () => boolean;
  reward: (favor: Favor, dust: number, stars: 1 | 2 | 3) => void;
  giveGuestGift: (at: Vec2) => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  banner: (title: string, subtitle: string) => void;
  status: (text: string) => void;
  persist: () => void;
}

const TALK_AT = 92;
const PICK_AT = 62;
const BLIP_AT = 1150;

interface Person {
  body: Container;
  bubble: Container | null;
}

/** People on the road with a small problem, and the one who visits by the fire. */
export class FavorRuntime {
  private people = new Map<string, Person>();
  private ground = new Graphics();
  private air = new Graphics();
  private things: Container[] = [];
  private lines: Text[] = [];
  private favor: Favor | null = null;
  private game: FavorGame | null = null;
  private hits = 0;
  private hopped = false;
  private clock = 0;

  constructor(private readonly host: FavorHost) {}

  /** The old drawings went with the old scene. A game left halfway simply starts over. */
  enterArea(): void {
    this.people.clear();
    this.things = [];
    this.lines = [];
    this.stop();
    if (!this.host.isOutside()) return;
    this.ground = new Graphics();
    this.air = new Graphics();
    this.air.zIndex = 99_000;
    this.host.groundLayer.addChild(this.ground);
    this.host.entityLayer.addChild(this.air);
    for (const favor of this.host.getFavors()) this.place(favor.key, favor.id, favor, this.host.isDone(favor.key));
    const guest = this.getGuest();
    if (guest) this.place(guest.key, guest.id, guest.at, this.host.isDone(guest.key));
  }

  private getGuest() {
    const act = this.host.getAct();
    const guest = getCampGuest(this.host.getState(), act, this.host.getSeed());
    if (!guest) return null;
    const home = ACT_HOMES[act].pos;
    return { ...guest, at: { x: home.x + GUEST_OFFSET[act].x, y: home.y + GUEST_OFFSET[act].y } };
  }

  private place(key: string, id: FavorId, at: Vec2, isDone: boolean): void {
    const body = new Container();
    body.position.set(at.x, at.y);
    body.zIndex = at.y;
    body.eventMode = 'static';
    body.cursor = 'pointer';
    body.on('pointerdown', (ev) => {
      if (ev.button === 0 && distance(this.host.hero, at) < 150) this.press();
    });
    const friend = isFriend(this.host.getState(), id) ? ' 💛' : '';
    body.addChild(drawTraveler(id), makeLabel(`${FAVOR_MAP[id].who}${friend}`, 0, id === 'bird' ? -42 : -78, '#ffe49e'));
    let bubble: Container | null = null;
    if (!isDone) {
      if (key.startsWith('favor')) this.host.groundLayer.addChild(drawLight(at));
      addTalkBubble(body, id === 'quarrel' ? 0 : 36, id === 'bird' ? -52 : -66);
      bubble = body.children[body.children.length - 1] as Container;
    }
    this.host.entityLayer.addChild(body);
    this.people.set(key, { body, bubble });
  }

  /** In a traveler's light, as long as they still need something. The egg has to leave it. */
  isCalmAt(at: Vec2): boolean {
    const { host } = this;
    return host.isOutside() && host.getFavors().some((f) => !host.isDone(f.key) && distance(f, at) < CALM_RADIUS + (this.game && this.favor === f ? 130 : 0));
  }

  onHurt(): void {
    this.hits += 1;
  }

  onHop(): void {
    this.hopped = true;
  }

  private stop(): void {
    if (this.favor) {
      this.host.sendAway(this.favor);
      const person = this.people.get(this.favor.key);
      if (person?.bubble) person.bubble.visible = true;
      if (person) person.body.visible = true;
    }
    this.favor = null;
    this.game = null;
    for (const c of [...this.things, ...this.lines]) if (!c.destroyed) c.destroy({ children: true });
    this.things = [];
    this.lines = [];
    if (!this.ground.destroyed) this.ground.clear();
    if (!this.air.destroyed) this.air.clear();
  }

  /** The hero fell. */
  restart(): void {
    this.stop();
  }

  private get world() {
    return { hero: this.host.hero, hits: this.hits, hopped: this.hopped, resolve: this.host.resolve };
  }

  // ===== E =====

  private near(): { favor: Favor } | { guest: NonNullable<ReturnType<FavorRuntime['getGuest']>> } | { pick: number } | null {
    const { host } = this;
    if (!host.isOutside()) return null;
    if (this.game) {
      const picks = getPicks(this.game);
      const pick = picks?.findIndex((p) => distance(host.hero, p) < PICK_AT) ?? -1;
      return pick >= 0 ? { pick } : null;
    }
    const favor = host.getFavors().find((f) => !host.isDone(f.key) && distance(host.hero, f) < TALK_AT);
    if (favor) return { favor };
    const guest = this.getGuest();
    return guest && !host.isDone(guest.key) && distance(host.hero, guest.at) < 70 ? { guest } : null;
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    const near = this.near();
    if (!near) return null;
    if ('pick' in near) {
      const title = this.game?.kind === 'riddle' ? 'Lift this pot' : 'It belongs to this one';
      return { keyLabel: 'E', title, subtitle: this.game ? describeFavor(this.game) : '', kind: 'favor' };
    }
    if ('guest' in near) return { keyLabel: 'E', title: FAVOR_MAP[near.guest.id].who, subtitle: 'Came by to see you, and brought something', kind: 'favor' };
    const def = FAVOR_MAP[near.favor.id];
    return { keyLabel: 'E', title: def.who, subtitle: `${def.icon} ${def.title}`, kind: 'favor' };
  }

  press(): void {
    const near = this.near();
    const { host } = this;
    if (!near) return;
    if ('guest' in near) {
      const { guest } = near;
      host.setDone(guest.key);
      host.status(FAVOR_MAP[guest.id].visit);
      host.giveGuestGift(guest.at);
      cozyAudio.playHerbPick();
      const bubble = this.people.get(guest.key)?.bubble;
      if (bubble) bubble.visible = false;
      host.persist();
    } else if ('pick' in near) {
      if (this.game) this.take(pickThing(this.game, near.pick, host.rng));
    } else this.begin(near.favor);
  }

  private begin(favor: Favor): void {
    const { host } = this;
    const def = FAVOR_MAP[favor.id];
    if (host.isChased()) {
      host.status(`${def.who} looks past you. “Would you mind dealing with your friends first?”`);
      cozyAudio.playSqueak();
      return;
    }
    this.favor = favor;
    this.hits = 0;
    this.hopped = false;
    this.game = startFavor(favor.id, favor, this.world, host.rng);
    const person = this.people.get(favor.key);
    if (person?.bubble) person.bubble.visible = false;
    host.banner(`${def.icon} ${def.title}`, def.how);
    host.status((host.getState().helped[favor.id] ?? 0) > 0 ? def.again : def.ask);
    cozyAudio.playHint();
    this.setUpThings();
  }

  private setUpThings(): void {
    const { game, host } = this;
    for (const c of [...this.things, ...this.lines]) c.destroy({ children: true });
    this.things = [];
    this.lines = [];
    const picks = game && getPicks(game);
    if (!game || !picks) return;
    picks.forEach((at, i) => {
      if (game.kind === 'riddle') {
        const pot = new Container();
        pot.position.set(at.x, at.y);
        pot.zIndex = at.y;
        pot.addChild(drawPot());
        host.entityLayer.addChild(pot);
        this.things.push(pot);
      }
      const says = game.kind === 'riddle' ? game.pots[i].says : game.kind === 'quarrel' ? (i === game.ownerAt ? game.quarrel.owner : game.quarrel.other) : '';
      const line = makeLabel(says, at.x, at.y - (game.kind === 'riddle' ? 46 : i === 0 ? 96 : 74), '#fff6e0');
      line.zIndex = 99_001;
      line.style.fontSize = 13;
      line.style.wordWrap = true;
      line.style.wordWrapWidth = game.kind === 'riddle' ? 150 : 190;
      line.style.align = 'center';
      if (game.kind === 'quarrel') line.x += i === 0 ? -48 : 48;
      host.entityLayer.addChild(line);
      this.lines.push(line);
    });
    if (game.kind === 'quarrel') {
      const line = makeLabel(`${game.quarrel.thing[0].toUpperCase()}${game.quarrel.thing.slice(1)}. ${game.quarrel.clue}`, game.home.x, game.home.y + 44, '#9be8ff');
      line.style.fontSize = 13;
      line.zIndex = 99_001;
      host.entityLayer.addChild(line);
      this.lines.push(line);
    }
  }

  private take(turn: FavorTurn): void {
    const { host, favor, game } = this;
    if (!favor || !game) return;
    const { hero } = host;
    const def = FAVOR_MAP[favor.id];
    if (turn.news) {
      host.text(hero.x, hero.y - 112, turn.news, turn.isGood === false ? '#ffb3a0' : '#ffe49e', turn.isGood !== false);
      if (turn.isGood === false) cozyAudio.playSqueak();
      else if (game.kind === 'bird') cozyAudio.playGlassTinkle();
      else cozyAudio.playHerbPick();
      if (game.kind === 'riddle') this.setUpThings();
    }
    if (turn.result === 'going') return;
    if (turn.result === 'missed') {
      host.banner(def.title, 'Not this time. Press E to try again');
      host.status(def.missed);
      cozyAudio.playSqueak();
      this.stop();
      return;
    }
    const { state, isNewFriend } = noteHelped(host.getState(), favor.id);
    host.setState(state);
    host.setDone(favor.key);
    const wrongToad = game.kind === 'quarrel' && turn.stars === 1;
    host.banner(isNewFriend ? `💛 ${def.who} is your friend now` : `${def.title} ${'★'.repeat(turn.stars)}${'☆'.repeat(3 - turn.stars)}`, isNewFriend ? 'They will come by the camp now and then' : `You helped ${def.who}. It counts toward the gate`);
    host.status(wrongToad ? def.missed : def.thanks);
    host.ring(hero.x, hero.y - 20, 130, 0xffe27a, 0.6);
    cozyAudio.playLevelUp();
    const person = this.people.get(favor.key);
    this.stop();
    if (person?.bubble) person.bubble.visible = false;
    host.reward(favor, getFavorDust(favor.act, turn.stars), turn.stars);
    host.persist();
  }

  // ===== Every frame =====

  update(dt: number): void {
    this.clock += dt;
    const { host, game, favor } = this;
    if (game && favor) {
      // Somebody who walks far away has changed their mind
      const left = distance(host.hero, favor);
      if (game.kind !== 'bird' && left > (game.kind === 'egg' ? EGG.nestAt + 420 : 720)) {
        host.status(`${FAVOR_MAP[favor.id].who} waves after you. Come back whenever you like.`);
        this.stop();
      } else {
        this.take(stepFavor(game, this.world, dt, host.rng));
        if (game.kind === 'egg' && game.wantsFoes) {
          game.wantsFoes = false;
          host.callEggSniffers(favor, { x: (host.hero.x + game.nest.x) / 2, y: (host.hero.y + game.nest.y) / 2 });
        }
        if (this.game) this.draw(this.game);
      }
    }
    this.hits = 0;
    this.hopped = false;
  }

  private draw(game: FavorGame): void {
    const { ground, air, clock } = this;
    const { hero } = this.host;
    const pulse = 0.5 + Math.sin(clock * 6) * 0.3;
    ground.clear();
    air.clear();
    if (game.kind === 'kite') {
      const share = 1 - Math.max(0, game.sec) / KITE.dipSec;
      ground.ellipse(game.to.x, game.to.y, KITE.reach, KITE.reach * 0.6).fill({ color: 0xffc857, alpha: 0.12 + share * 0.14 }).stroke({ color: 0xffe27a, width: 3, alpha: 0.9 });
      ground.ellipse(game.to.x, game.to.y, KITE.reach * share, KITE.reach * 0.6 * share).stroke({ color: 0xfff6d8, width: 3, alpha: 0.9 });
      const bob = Math.sin(clock * 3) * 8;
      const low = Math.max(0, share - 0.6) * 130;
      drawKite(air, game.at.x + Math.sin(clock * 1.7) * 14, game.at.y - 150 + bob + low * 0.4, { x: game.at.x + Math.sin(clock * 2.3) * 10, y: game.at.y - 62 + low });
    } else if (game.kind === 'egg') {
      drawNest(ground, game.nest.x, game.nest.y);
      ground.ellipse(game.nest.x, game.nest.y, EGG.reach, EGG.reach * 0.55).stroke({ color: 0xffe27a, width: 3, alpha: pulse });
      // Which way it is, for as long as the nest is off the screen
      const d = distance(hero, game.nest);
      if (d > 260) {
        const a = Math.atan2(game.nest.y - hero.y, game.nest.x - hero.x);
        const p = { x: hero.x + Math.cos(a) * 92, y: hero.y - 24 + Math.sin(a) * 74 };
        const tip = (turn: number, r: number) => [p.x + Math.cos(a + turn) * r, p.y + Math.sin(a + turn) * r];
        air.poly([...tip(0, 15), ...tip(2.4, 12), ...tip(Math.PI, 4), ...tip(-2.4, 12)]).fill({ color: 0xffe27a, alpha: 0.9 }).stroke({ color: 0x2a1a10, width: 2, join: 'round' });
      }
      drawEgg(air, hero.x, hero.y - 92 + Math.sin(clock * 5) * 2, game.cracks, Math.sin(clock * 9) * game.wobble);
    } else if (game.kind === 'fireflies') {
      if (game.stillSec > 0.45) ground.ellipse(hero.x, hero.y + 2, 46 + Math.sin(clock * 2) * 4, 20).stroke({ color: 0xc8ff8a, width: 2.5, alpha: 0.6 });
      game.flies.forEach((f, i) => {
        const y = f.y - 34 + Math.sin(clock * 2.6 + i * 1.7) * 9;
        air.circle(f.x, y, 17 + Math.sin(clock * 5 + i) * 3).fill({ color: 0xd8ff7a, alpha: 0.2 }).circle(f.x, y, 5).fill({ color: 0xf6ffb0 });
      });
    } else if (game.kind === 'bird') {
      const body = this.favor && this.people.get(this.favor.key)?.body;
      if (body) {
        const t = game.flySec > 0 ? 1 - game.flySec / 0.7 : 1;
        body.x = game.from.x + (game.at.x - game.from.x) * t;
        const flat = game.from.y + (game.at.y - game.from.y) * t;
        body.y = flat - Math.sin(t * Math.PI) * 90 - (t >= 1 ? Math.abs(Math.sin(clock * 5)) * 7 : 0);
        body.zIndex = flat;
      }
      if (game.flySec <= 0) ground.ellipse(game.at.x, game.at.y, 40, 17).stroke({ color: 0xffe27a, width: 3, alpha: pulse });
    } else if (game.kind === 'pinecones') {
      for (const c of game.cones) {
        const share = 1 - c.sec / CONES.fallSec;
        ground.ellipse(c.x, c.y, CONES.radius, CONES.radius * 0.72).fill({ color: 0xff9a5c, alpha: 0.12 + share * 0.2 }).stroke({ color: 0xffb37a, width: 3, alpha: 0.9 });
        drawPinecone(air, c.x + (game.home.x - c.x) * (1 - share), c.y + (game.home.y - 50 - c.y) * (1 - share) - Math.sin(share * Math.PI) * 120);
      }
    } else {
      for (const p of getPicks(game) ?? []) if (distance(hero, p) < PICK_AT) ground.ellipse(p.x, p.y + 2, 34, 14).stroke({ color: 0xffe27a, width: 3.5, alpha: 0.9 });
    }
  }

  // ===== What the screen shows =====

  getNote(): { title: string; line: string } | null {
    if (!this.favor || !this.game) return null;
    const def = FAVOR_MAP[this.favor.id];
    return { title: `${def.icon} ${def.title}`, line: describeFavor(this.game) };
  }

  getBlips(): MinimapBlip[] {
    const { host, game } = this;
    if (!host.isOutside()) return [];
    if (game?.kind === 'egg') return [{ ...game.nest, kind: 'quest' }];
    return host
      .getFavors()
      .filter((f) => !host.isDone(f.key) && distance(f, host.hero) < BLIP_AT)
      .map(({ x, y }) => ({ x, y, kind: 'event' }));
  }
}

/** Warm light around a traveler. Foes keep out of it. */
function drawLight(at: Vec2): Graphics {
  const g = new Graphics();
  g.position.set(at.x, at.y);
  for (const [r, alpha] of [[CALM_RADIUS, 0.03], [CALM_RADIUS * 0.72, 0.035], [CALM_RADIUS * 0.42, 0.045]] as const) g.ellipse(0, 0, r, r * 0.8).fill({ color: 0xffc46b, alpha });
  return g;
}
