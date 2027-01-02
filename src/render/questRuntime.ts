import { Container, Graphics, Sprite, Text, TextStyle, type Texture } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { COMPANIONS, QUEST_GIVERS, STORY_QUEST_MAP, STORY_QUESTS, type CompanionId, type QuestProp, type QuestStep, type StoryQuest } from '../data/storyQuests';
import { getOutdoorHome } from '../sim/actHomes';
import { distance } from '../sim/combat';
import { INTERIOR_AREAS } from '../sim/dungeons';
import {
  createHuntedFoes,
  createQuestFoes,
  createWalker,
  ESCORT_KEEPS_UP,
  FOUND_WITHIN,
  finishStep,
  getActiveStep,
  getCurrentQuest,
  getQuestStatus,
  getWarmth,
  isCellarOpen,
  isQuestFoe,
  isSnuffer,
  markSpot,
  ringPlaces,
  SNUFF_RANGE,
  SNUFFER_WALK_SPEED,
  stepLight,
  stepWalker,
  WAVE_RELIGHT,
  type Walker,
  type Warmth,
} from '../sim/storyQuests';
import type { ActId, AreaId, HeroHudSnapshot, MinimapBlip, MobEntity, StoryQuestState, Vec2, WorldTier } from '../sim/types';

/** Everything the quests need from the game around them. */
export interface QuestHost {
  hero: Vec2;
  entityLayer: Container;
  /** Maren is drawn by hand below. */
  companionTex: Record<'pip' | 'wren', Texture | null>;
  /** Seconds until the coves fall dry, or 0 while they are. */
  getSecToLowTide: () => number;
  getAct: () => ActId;
  getAreaId: () => AreaId;
  getMobs: () => MobEntity[];
  getState: () => StoryQuestState;
  setState: (next: StoryQuestState) => void;
  getScaling: () => { heroLevel: number; tier: WorldTier };
  addMob: (mob: MobEntity) => void;
  removeMob: (mob: MobEntity) => void;
  alert: (mob: MobEntity, seconds: number) => void;
  resolve: (to: Vec2, from: Vec2) => Vec2;
  climbDown: (spawn: Vec2) => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  banner: (title: string, subtitle: string, slam?: boolean) => void;
  status: (text: string) => void;
  persist: () => void;
}

const INK = 0x22150e;
const LIT: Record<ActId, number> = { 1: 0xffc46b, 2: 0x6ff5dd, 3: 0xffd166 };
const TOUCH = 78;
const LIGHT_REACH = 150;
const SPRINGS_AT = 128;
const HUNT_WAKES_AT = 460;
const GUARD_STARTS_AT = 150;
const HELLO_AT = 120;
const WAVE_PAUSE_SEC = 2.6;
const RETRY_SEC = 4;
const WARMTH_TEXT: Record<Exclude<Warmth, 'cold'>, [string, string]> = {
  cool: ['A faint hum…', '#a9c9d8'],
  warm: ['Warmer. It’s humming!', '#ffd980'],
  hot: ['Right about here!', '#ff9d5c'],
};
const HATCH_SPOT = (STORY_QUEST_MAP.a1_cellar.steps[0] as Extract<QuestStep, { kind: 'search' }>).spots[0];

const label = (text: string, color: string, y: number, size = 11) => {
  const t = new Text({
    text,
    style: new TextStyle({
      fontFamily: 'Georgia, serif',
      fontSize: size,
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

interface SpotVisual {
  container: Container;
  flame?: Graphics;
}

/** The fight or walk going on right now. Nothing here is saved: leaving simply starts the scene over. */
interface Scene {
  foeIds: string[];
  spot: number | null;
  walker: Walker | null;
  walking: boolean;
  wave: number;
  light: number;
  pause: number;
  warmth: Warmth;
  naggedAt: number;
}

const createScene = (): Scene => ({
  foeIds: [],
  spot: null,
  walker: null,
  walking: false,
  wave: 0,
  light: 100,
  pause: 0,
  warmth: 'cold',
  naggedAt: -10,
});

/** Rowan tells Act 1's stories, and Orin the others. */
function getGiverPos(area: AreaId): Vec2 | null {
  const home = getOutdoorHome(area);
  return home ? (home.orin ?? home.rowan) : null;
}

export class QuestRuntime {
  private spots = new Map<number, SpotVisual>();
  private extras: Container[] = [];
  private walkerVisual: Container | null = null;
  private giverMark: Text | null = null;
  private scene = createScene();
  private clock = 0;

  constructor(private readonly host: QuestHost) {}

  // ===== Scene changes =====

  /** Takes the quest's own foes out before the hero leaves or the area is rebuilt. */
  clearScene(): void {
    for (const mob of this.host.getMobs().filter(isQuestFoe)) this.host.removeMob(mob);
    this.scene = createScene();
  }

  /** The hero fell without leaving the area. */
  restart(): void {
    this.clearScene();
    this.redraw();
  }

  /** Draws everything afresh after the scene was rebuilt. The old drawings went with the old scene. */
  enterArea(): void {
    this.spots.clear();
    this.extras = [];
    this.walkerVisual = null;
    this.giverMark = null;
    this.draw();
  }

  redraw(): void {
    for (const c of [...[...this.spots.values()].map((s) => s.container), ...this.extras, this.walkerVisual, this.giverMark]) {
      if (c && !c.destroyed) c.destroy({ children: true });
    }
    this.enterArea();
  }

  private get step() {
    const at = getActiveStep(this.host.getState(), this.host.getAct());
    return at && at.step.area === this.host.getAreaId() ? at : null;
  }

  private add(at: Vec2, zOffset = 0): Container {
    const container = new Container();
    container.x = at.x;
    container.y = at.y;
    container.zIndex = at.y + zOffset;
    this.host.entityLayer.addChild(container);
    return container;
  }

  private draw(): void {
    const { host } = this;
    const act = host.getAct();
    const area = host.getAreaId();
    const state = host.getState();

    for (const who of ['pip', 'wren', 'maren'] as const) {
      const { home, name, from } = COMPANIONS[who];
      if (home.area !== area || !state.done.includes(from)) continue;
      const c = this.add(home);
      c.addChild(this.drawCompanion(who), label(name, '#ffe49e', who === 'pip' ? -62 : -96));
      this.extras.push(c);
    }
    for (const quest of STORY_QUESTS) {
      const gift = quest.gifts?.find((g) => g.id === state.gifts[quest.id]);
      if (gift?.lantern?.area !== area) continue;
      const c = this.add(gift.lantern);
      c.addChild(drawProp('post', true, LIT[quest.act]));
      this.extras.push(c);
    }
    // Lights that a finished story put there stay lit for good
    for (const quest of STORY_QUESTS) {
      if (!state.done.includes(quest.id)) continue;
      for (const step of quest.steps) {
        if (step.area !== area || (step.kind !== 'light' && step.kind !== 'defend')) continue;
        for (const spot of step.kind === 'light' ? step.spots : [step.at]) {
          const c = this.add(spot);
          c.addChild(drawProp(step.kind === 'light' ? step.prop : 'post', true, LIT[quest.act]));
          this.extras.push(c);
        }
      }
    }
    if (area === 'overworld' && isCellarOpen(state)) {
      const c = this.add(HATCH_SPOT, -40);
      c.addChild(drawProp('hatch', true, LIT[1]), label('The Keeper’s Cellar [E]', '#ffe49e', -46));
      this.extras.push(c);
    }

    const giverAt = getGiverPos(area);
    if (giverAt) {
      this.giverMark = label('!', '#ffd94a', 0, 34);
      this.giverMark.x = giverAt.x;
      this.giverMark.zIndex = giverAt.y + 2;
      host.entityLayer.addChild(this.giverMark);
    }

    const at = this.step;
    if (!at) return;
    const { step, marks } = at;
    if ('spots' in step) {
      step.spots.forEach((spot, i) => {
        const gone = marks.includes(i) && step.kind !== 'light';
        if (gone) return;
        const c = this.add(spot, step.prop === 'hatch' ? -40 : 0);
        if (step.kind === 'race') {
          c.addChild(drawProp(step.prop, true, LIT[act]), label(i === 0 ? 'Start here' : String(i + 1), '#ffe49e', -74, i === 0 ? 12 : 15));
          this.spots.set(i, { container: c });
          return;
        }
        const flame = step.kind === 'recover' ? new Graphics().circle(0, -18, 46).fill({ color: LIT[act], alpha: 0.2 }) : undefined;
        if (flame) c.addChild(flame);
        // There are other posts along the road. The ones that wait for a light have a ring around their foot
        if (step.kind === 'light' && !marks.includes(i)) {
          const ring = new Graphics().ellipse(0, 3, 36, 15).stroke({ color: 0xffd94a, width: 3.5 }).ellipse(0, 3, 46, 20).stroke({ color: 0xffd94a, width: 1.5, alpha: 0.6 });
          ring.onRender = () => (ring.alpha = 0.55 + Math.sin(performance.now() / 260) * 0.4);
          c.addChild(ring, label('Needs a light', '#ffe49e', -112));
        }
        c.addChild(drawProp(step.prop, step.kind !== 'light' || marks.includes(i), LIT[act]));
        if (step.kind === 'recover') c.addChild(label(step.item, '#ffe49e', -62));
        // A hidden thing only shows itself to somebody standing nearly on top of it
        if (step.kind === 'search') c.alpha = 0;
        this.spots.set(i, { container: c, flame });
      });
    } else if (step.kind === 'defend') {
      const c = this.add(step.at);
      const flame = new Graphics().circle(0, -44, 60).fill({ color: LIT[act], alpha: 0.24 });
      c.addChild(flame, drawProp('post', true, LIT[act]));
      this.spots.set(0, { container: c, flame });
    } else if (step.kind === 'escort') {
      const walker = (this.scene.walker ??= createWalker(step, marks));
      const c = this.add(walker);
      c.addChild(this.drawCompanion(step.who), label(COMPANIONS[step.who].name, '#ffe49e', step.who === 'pip' ? -62 : -96));
      this.walkerVisual = c;
    }
  }

  private drawCompanion(who: CompanionId): Container {
    const c = new Container();
    c.label = 'body';
    c.addChild(new Graphics().ellipse(0, 3, who === 'pip' ? 17 : 21, 8).fill({ color: 0x0b120e, alpha: 0.45 }));
    if (who === 'maren') {
      c.addChild(drawMaren());
      return c;
    }
    const tex = this.host.companionTex[who];
    if (tex) {
      const s = new Sprite(tex);
      s.anchor.set(0.5, 0.93);
      s.scale.set(who === 'pip' ? 0.34 : 0.42);
      c.addChild(s);
    } else {
      c.addChild(new Graphics().circle(0, -22, 18).fill({ color: who === 'pip' ? 0xd9803f : 0x4f8fa0 }).stroke({ color: INK, width: 3 }));
    }
    return c;
  }

  // ===== Every frame =====

  update(dt: number): void {
    this.clock += dt;
    this.updateGiver();
    for (const { flame } of this.spots.values()) flame?.scale.set(1 + Math.sin(this.clock * 2.8) * 0.09);
    const at = this.step;
    if (!at) return;
    const { quest, step, marks } = at;
    if (step.kind === 'light') this.stepLighting(step, marks);
    else if (step.kind === 'recover') this.stepRecover(quest, step, marks);
    else if (step.kind === 'search') this.stepSearch(step, marks, dt);
    else if (step.kind === 'race') this.stepRace(step, dt);
    else if (step.kind === 'hunt') this.stepHunt(quest, step);
    else if (step.kind === 'escort') this.stepEscort(quest, step, marks, dt);
    else this.stepDefend(quest, step, dt);
  }

  private updateGiver(): void {
    if (!this.giverMark) return;
    const { host } = this;
    const act = host.getAct();
    const state = host.getState();
    const quest = getCurrentQuest(state, act);
    const status = quest && getQuestStatus(state, quest, host.getScaling().heroLevel);
    this.giverMark.visible = status === 'offered' || status === 'ready';
    this.giverMark.text = status === 'ready' ? '?' : '!';
    this.giverMark.y = (getGiverPos(host.getAreaId())?.y ?? 0) - 112 + Math.sin(this.clock * 3.2) * 4;
  }

  private livingFoes(): MobEntity[] {
    return this.host.getMobs().filter((m) => m.alive && this.scene.foeIds.includes(m.id));
  }

  private bring(foes: MobEntity[], aggroSec: number): void {
    for (const mob of foes) {
      this.host.addMob(mob);
      this.host.ring(mob.x, mob.y - 14, 58, 0xc9a4ff, 0.4);
      if (aggroSec > 0) this.host.alert(mob, aggroSec);
    }
    this.scene.foeIds = foes.map((m) => m.id);
  }

  private placesAround(at: Vec2, count: number, radius: number): Vec2[] {
    return ringPlaces(at, count, radius).map((p) => this.host.resolve(p, at));
  }

  private mark(index: number, done: string): void {
    const { host } = this;
    const act = host.getAct();
    const before = host.getState().active[act]!.step;
    host.setState(markSpot(host.getState(), act, index));
    if (host.getState().active[act]!.step !== before) this.stepEnded(done);
    else this.refresh();
  }

  private endStep(done: string): void {
    const { host } = this;
    host.setState(finishStep(host.getState(), host.getAct()));
    this.stepEnded(done);
  }

  private stepEnded(done: string): void {
    const { host } = this;
    const act = host.getAct();
    const quest = STORY_QUEST_MAP[host.getState().active[act]!.id];
    const ready = host.getState().active[act]!.step >= quest.steps.length;
    host.status(`📖 ${done}`);
    if (ready) {
      host.banner(quest.title, `Go back to ${QUEST_GIVERS[act].name}`);
      cozyAudio.playLevelUp();
    } else {
      cozyAudio.playWaystoneLight();
    }
    this.scene = createScene();
    this.refresh();
  }

  private refresh(): void {
    this.redraw();
    this.host.persist();
  }

  private findUnlit(step: Extract<QuestStep, { kind: 'light' }>, marks: readonly number[], reach: number): number {
    return step.spots.findIndex((s, n) => !marks.includes(n) && distance(this.host.hero, s) < reach);
  }

  /** E, from a little further off than walking up to it takes. */
  lightNearest(): void {
    const at = this.step;
    if (at?.step.kind === 'light') this.stepLighting(at.step, at.marks, LIGHT_REACH);
  }

  private stepLighting(step: Extract<QuestStep, { kind: 'light' }>, marks: readonly number[], reach = TOUCH): void {
    const i = this.findUnlit(step, marks, reach);
    if (i < 0) return;
    const spot = step.spots[i];
    cozyAudio.playLanternIgnite();
    this.host.ring(spot.x, spot.y - 34, 96, LIT[this.host.getAct()], 0.55);
    this.host.text(spot.x, spot.y - 92, `Lit! ${marks.length + 1}/${step.spots.length}`, '#ffe49e', true);
    const words = step.words[marks.length];
    this.host.status(words);
    this.mark(i, `${words} ${step.done}`);
  }

  private stepRecover(quest: StoryQuest, step: Extract<QuestStep, { kind: 'recover' }>, marks: readonly number[]): void {
    const { host, scene } = this;
    if (scene.spot === null) {
      const i = step.spots.findIndex((s, n) => !marks.includes(n) && distance(host.hero, s) < SPRINGS_AT);
      if (i < 0) return;
      scene.spot = i;
      const { heroLevel, tier } = host.getScaling();
      const cast = step.guards[i];
      this.bring(createQuestFoes(quest, `guard-${i + 1}`, cast, this.placesAround(step.spots[i], cast.length, 175), heroLevel, tier), 14);
      host.status(`📖 Something is guarding it! Beat them to claim: ${step.item}.`);
      cozyAudio.playTelegraphWarn();
      return;
    }
    if (this.livingFoes().length > 0) return;
    const i = scene.spot;
    const spot = step.spots[i];
    scene.spot = null;
    scene.foeIds = [];
    host.ring(spot.x, spot.y - 20, 100, LIT[host.getAct()], 0.55);
    host.text(spot.x, spot.y - 70, step.item, '#ffe49e', true);
    cozyAudio.playChestOpen();
    this.mark(i, step.done);
  }

  /** `scene.spot` is the last one reached, and `scene.pause` the time left. Running out starts it over. */
  private stepRace(step: Extract<QuestStep, { kind: 'race' }>, dt: number): void {
    const { host, scene } = this;
    const last = scene.spot ?? -1;
    for (const [i, { container }] of this.spots) {
      container.alpha = i <= last ? 0.25 : i === last + 1 ? 1 : 0.5;
      container.scale.set(i === last + 1 ? 1.08 + Math.sin(this.clock * 5) * 0.06 : 1);
    }
    if (last >= 0) {
      const before = scene.pause;
      scene.pause -= dt;
      if (scene.pause <= 0) {
        this.scene = createScene();
        host.banner('Stone cold', 'The baker hands you a fresh batch. Start again at the first basket');
        cozyAudio.playTelegraphWarn();
        return;
      }
      if (scene.pause < 5 && Math.ceil(before) !== Math.ceil(scene.pause)) host.text(host.hero.x, host.hero.y - 104, `${Math.ceil(scene.pause)}…`, '#ffb3a0', true);
    }
    const next = step.spots[last + 1];
    if (distance(host.hero, next) > TOUCH) return;
    if (last < 0) {
      scene.pause = step.sec[host.getScaling().tier];
      host.banner(step.item, `${scene.pause} seconds. Go!`);
    }
    scene.spot = last + 1;
    host.ring(next.x, next.y - 20, 90, LIT[host.getAct()], 0.45);
    host.text(next.x, next.y - 84, `${last + 2}/${step.spots.length}`, '#ffe49e', true);
    cozyAudio.playLanternIgnite();
    if (last + 2 >= step.spots.length) this.endStep(step.done);
  }

  private stepSearch(step: Extract<QuestStep, { kind: 'search' }>, marks: readonly number[], dt: number): void {
    const { host, scene } = this;
    if (step.lowTide && host.getSecToLowTide() > 0) {
      for (const { container } of this.spots.values()) container.alpha = 0;
      return;
    }
    let nearest = -1;
    let gap = Infinity;
    step.spots.forEach((s, i) => {
      if (marks.includes(i)) return;
      const d = distance(host.hero, s);
      const visual = this.spots.get(i);
      if (visual) visual.container.alpha = Math.max(0, Math.min(1, (150 - d) / 90));
      if (d < gap) [nearest, gap] = [i, d];
    });
    if (nearest < 0) return;
    if (gap < FOUND_WITHIN) {
      const spot = step.spots[nearest];
      host.ring(spot.x, spot.y - 10, 100, LIT[host.getAct()], 0.55);
      host.text(spot.x, spot.y - 60, `Found: ${step.item}!`, '#ffe49e', true);
      cozyAudio.playChestOpen();
      scene.warmth = 'cold';
      this.mark(nearest, step.done);
      return;
    }
    scene.pause = Math.max(0, scene.pause - dt);
    const warmth = getWarmth(gap, step.radius);
    if (warmth === scene.warmth || scene.pause > 0) return;
    scene.warmth = warmth;
    scene.pause = 0.9;
    if (warmth !== 'cold') host.text(host.hero.x, host.hero.y - 104, WARMTH_TEXT[warmth][0], WARMTH_TEXT[warmth][1]);
  }

  private stepHunt(quest: StoryQuest, step: Extract<QuestStep, { kind: 'hunt' }>): void {
    const { host, scene } = this;
    if (scene.foeIds.length === 0) {
      if (distance(host.hero, step.at) > HUNT_WAKES_AT) return;
      const { heroLevel, tier } = host.getScaling();
      this.bring(createHuntedFoes(quest, step, heroLevel, tier), 0);
      return;
    }
    if (host.getMobs().some((m) => m.alive && m.id === scene.foeIds[0])) return;
    this.endStep(step.done);
  }

  private stepEscort(quest: StoryQuest, step: Extract<QuestStep, { kind: 'escort' }>, marks: readonly number[], dt: number): void {
    const { host, scene } = this;
    const walker = scene.walker;
    const visual = this.walkerVisual;
    if (!walker || !visual) return;
    const { name } = COMPANIONS[step.who];
    const gap = distance(host.hero, walker);
    const voiceY = step.who === 'pip' ? -78 : -112;
    const fighting = this.livingFoes().length > 0;

    if (!scene.walking) {
      if (gap > HELLO_AT) return;
      scene.walking = true;
      host.status(`${name}: ${marks.length > 0 ? '“All clear? Right behind you!”' : step.hello}`);
      cozyAudio.playGiggle();
      return;
    }
    if (scene.spot !== null && !fighting) {
      const beaten = scene.spot;
      scene.spot = null;
      scene.foeIds = [];
      host.setState(markSpot(host.getState(), host.getAct(), beaten));
      host.text(walker.x, walker.y + voiceY, 'You got them!', '#ffe49e', true);
      host.persist();
      return;
    }
    const moving = !fighting && gap < ESCORT_KEEPS_UP;
    const body = visual.getChildByLabel('body');
    if (body) {
      body.y = moving ? -Math.abs(Math.sin(this.clock * 9)) * 6 : 0;
      // Hides behind its own paws while there is trouble about
      body.rotation = fighting ? Math.sin(this.clock * 30) * 0.05 : 0;
    }
    if (!moving) {
      if (!fighting && this.clock - scene.naggedAt > 4) {
        scene.naggedAt = this.clock;
        host.text(walker.x, walker.y + voiceY, 'Wait for me!', '#ffe49e');
      }
      return;
    }
    const before = walker.x;
    const reached = stepWalker(walker, step.path, dt);
    if (body && Math.abs(walker.x - before) > 0.2) body.scale.x = walker.x < before ? -1 : 1;
    visual.x = walker.x;
    visual.y = walker.y;
    visual.zIndex = walker.y;
    if (reached === null) return;
    if (reached >= step.path.length - 1) {
      host.ring(walker.x, walker.y - 20, 120, LIT[host.getAct()], 0.6);
      this.endStep(step.done);
      return;
    }
    const ambush = step.ambushes.findIndex((a, i) => a.at === reached && !marks.includes(i));
    if (ambush < 0) return;
    const { heroLevel, tier } = host.getScaling();
    const { cast } = step.ambushes[ambush];
    scene.spot = ambush;
    this.bring(createQuestFoes(quest, `ambush-${ambush + 1}`, cast, this.placesAround(walker, cast.length, 210), heroLevel, tier), 14);
    host.banner('Ambush!', `Keep ${name} safe`);
    host.text(walker.x, walker.y + voiceY, 'Eep!', '#ffb3a0', true);
    cozyAudio.playTelegraphWarn();
  }

  private stepDefend(quest: StoryQuest, step: Extract<QuestStep, { kind: 'defend' }>, dt: number): void {
    const { host, scene } = this;
    const act = host.getAct();
    const { heroLevel, tier } = host.getScaling();
    const visual = this.spots.get(0);
    if (visual) visual.container.alpha = 0.45 + scene.light * 0.0055;
    scene.pause = Math.max(0, scene.pause - dt);

    const foes = this.livingFoes();
    if (foes.length === 0) {
      if (scene.wave > 0 && scene.foeIds.length > 0) {
        scene.foeIds = [];
        scene.pause = WAVE_PAUSE_SEC;
        scene.light = Math.min(100, scene.light + WAVE_RELIGHT);
        if (scene.wave >= step.waves.length) {
          host.ring(step.at.x, step.at.y - 40, 190, LIT[act], 0.8);
          this.endStep(step.done);
          return;
        }
        host.status(`📖 Wave ${scene.wave} seen off! More on the way…`);
      }
      if (scene.pause > 0 || (scene.wave === 0 && distance(host.hero, step.at) > GUARD_STARTS_AT)) return;
      const cast = step.waves[scene.wave];
      scene.wave += 1;
      const places = cast.map((_, i) => {
        const from = step.from[(i + scene.wave) % step.from.length];
        return host.resolve({ x: from.x + (i % 2 ? 42 : -42), y: from.y + (i > 2 ? 46 : 0) }, from);
      });
      this.bring(createQuestFoes(quest, `wave-${scene.wave}`, cast, places, heroLevel, tier), 0);
      host.banner(`Wave ${scene.wave} of ${step.waves.length}`, 'Stop the snuffers before they reach the light');
      cozyAudio.playTelegraphWarn();
      return;
    }

    let snuffing = 0;
    for (const mob of foes) {
      const snuffer = isSnuffer(mob);
      // A snuffer only has eyes for the flame, until somebody hits it
      if (snuffer && mob.hp >= mob.maxHp) mob.aggroTimer = 0;
      const gap = distance({ x: mob.homeX, y: mob.homeY }, step.at);
      if (mob.aggroTimer <= 0 && gap > 46) {
        const stride = Math.min(gap - 46, SNUFFER_WALK_SPEED * dt);
        mob.homeX += ((step.at.x - mob.homeX) / gap) * stride;
        mob.homeY += ((step.at.y - mob.homeY) / gap) * stride;
      }
      if (snuffer && mob.aggroTimer <= 0 && distance(mob, step.at) < SNUFF_RANGE) snuffing += 1;
    }
    if (snuffing === 0) return;
    const before = scene.light;
    scene.light = stepLight(scene.light, snuffing, tier, dt);
    if (this.clock - scene.naggedAt > 1.6) {
      scene.naggedAt = this.clock;
      host.text(step.at.x, step.at.y - 100, 'They’re snuffing it out!', '#ffb3a0', true);
    }
    if (before > 0 && scene.light <= 0) {
      this.clearScene();
      this.scene.pause = RETRY_SEC;
      host.banner('The light went out', 'Catch your breath, then stand by it to try again');
      host.status('📖 The light went out. Go for the snuffers first: they walk right past you.');
      host.ring(step.at.x, step.at.y - 40, 130, 0x8fa4c9, 0.6);
    }
  }

  // ===== What the screen shows =====

  getNote(): string | null {
    const at = this.step;
    if (!at) return null;
    const { scene } = this;
    if (at.step.kind === 'defend' && scene.wave > 0) return `Wave ${scene.wave}/${at.step.waves.length} · Light ${Math.ceil(scene.light)}%`;
    if (at.step.kind === 'race') return scene.spot === null ? null : `Basket ${scene.spot + 1}/${at.step.spots.length} · ${Math.ceil(scene.pause)}s left`;
    if (at.step.kind === 'search' && at.step.lowTide) {
      const sec = this.host.getSecToLowTide();
      if (sec > 0) return `The coves are under water for ${Math.ceil(sec)}s more`;
    }
    if (at.step.kind === 'escort' && scene.walking) {
      if (scene.spot !== null) return 'Beat the ambush!';
      return scene.walker && distance(this.host.hero, scene.walker) >= ESCORT_KEEPS_UP ? `${COMPANIONS[at.step.who].name} is waiting for you` : null;
    }
    return null;
  }

  isNearGiver(): boolean {
    const area = this.host.getAreaId();
    const at = getGiverPos(area);
    return at !== null && distance(this.host.hero, at) < 330;
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    const at = this.step;
    if (at?.step.kind === 'light' && this.findUnlit(at.step, at.marks, LIGHT_REACH) >= 0) {
      return { keyLabel: 'E', title: 'Light It', subtitle: 'Or simply walk up to it', kind: 'quest_light' };
    }
    if (this.host.getAreaId() !== 'overworld' || !isCellarOpen(this.host.getState()) || distance(this.host.hero, HATCH_SPOT) > 90) return null;
    return { keyLabel: 'E', title: 'The Keeper’s Cellar', subtitle: 'Climb down the hidden hatch', kind: 'hatch' };
  }

  climbDown(): void {
    this.host.climbDown(INTERIOR_AREAS.keepers_cellar.spawnPos);
  }

  getBlips(): MinimapBlip[] {
    const { host } = this;
    const area = host.getAreaId();
    const act = host.getAct();
    const state = host.getState();
    const blips: MinimapBlip[] = [];
    if (area === 'overworld' && isCellarOpen(state)) blips.push({ ...HATCH_SPOT, kind: 'portal' });
    const quest = getCurrentQuest(state, act);
    const status = quest && getQuestStatus(state, quest, host.getScaling().heroLevel);
    if ((status === 'offered' || status === 'ready') && getGiverPos(area)) {
      const at = getGiverPos(area)!;
      blips.push({ x: at.x, y: at.y, kind: 'quest' });
    }
    const active = getActiveStep(state, act);
    if (!active) return blips;
    const { step, marks } = active;
    if (step.area !== area) {
      if (step.area === 'keepers_cellar' && area === 'overworld') blips.push({ ...HATCH_SPOT, kind: 'quest' });
      return blips;
    }
    if (step.kind === 'search') {
      step.areas.forEach((a, i) => !marks.includes(i) && blips.push({ ...a, kind: 'quest', radius: step.radius }));
    } else if (step.kind === 'race') {
      blips.push({ ...step.spots[(this.scene.spot ?? -1) + 1], kind: 'quest' });
    } else if ('spots' in step) {
      step.spots.forEach((s, i) => !marks.includes(i) && blips.push({ ...s, kind: 'quest' }));
    } else if (step.kind === 'escort') {
      const walker = this.scene.walker ?? step.path[0];
      blips.push({ x: walker.x, y: walker.y, kind: 'quest' });
      const end = step.path[step.path.length - 1];
      if (this.scene.walking) blips.push({ x: end.x, y: end.y, kind: 'quest' });
    } else {
      const leader = host.getMobs().find((m) => m.alive && m.id === this.scene.foeIds[0]);
      const at = step.kind === 'hunt' && leader ? leader : step.at;
      blips.push({ x: at.x, y: at.y, kind: 'quest' });
    }
    return blips;
  }
}

/** The keeper: a yellow oilskin, a grey braid, and a lamp she never puts down. */
function drawMaren(): Graphics {
  const g = new Graphics();
  for (const x of [-7, 7]) g.roundRect(x - 5, -14, 10, 16, 3).fill({ color: 0x3f4a54 }).stroke({ color: INK, width: 2.5 });
  g.poly([-19, -12, -12, -54, 12, -54, 19, -12]).fill({ color: 0xe7b13c }).stroke({ color: INK, width: 3, join: 'round' });
  g.moveTo(0, -52).lineTo(0, -14).stroke({ color: 0xa87a20, width: 2 });
  for (const y of [-44, -33, -22]) g.circle(4, y, 1.8).fill({ color: INK });
  g.moveTo(-13, -48).lineTo(-21, -28).moveTo(13, -48).lineTo(24, -36).stroke({ color: INK, width: 11, cap: 'round' }).moveTo(-13, -48).lineTo(-21, -28).moveTo(13, -48).lineTo(24, -36).stroke({ color: 0xe7b13c, width: 6, cap: 'round' });
  g.moveTo(-9, -62).quadraticCurveTo(-19, -50, -14, -36).stroke({ color: INK, width: 9, cap: 'round' }).moveTo(-9, -62).quadraticCurveTo(-19, -50, -14, -36).stroke({ color: 0xc9c6bd, width: 5, cap: 'round' });
  g.circle(0, -66, 13).fill({ color: 0xc98f67 }).stroke({ color: INK, width: 3 });
  g.ellipse(0, -74, 21, 6).fill({ color: 0xe7b13c }).stroke({ color: INK, width: 2.5 });
  g.moveTo(-12, -75).bezierCurveTo(-11, -93, 11, -93, 12, -75).closePath().fill({ color: 0xe7b13c }).stroke({ color: INK, width: 2.5, join: 'round' });
  g.circle(-4, -66, 1.8).circle(5, -66, 1.8).fill({ color: INK }).moveTo(-3, -60).quadraticCurveTo(1, -57, 5, -60).stroke({ color: INK, width: 1.8, cap: 'round' });
  g.circle(26, -24, 22).fill({ color: 0xffd166, alpha: 0.25 });
  g.roundRect(20, -34, 13, 18, 4).fill({ color: 0xffe9b0 }).stroke({ color: INK, width: 2.5 }).ellipse(26.5, -24, 3, 6).fill({ color: 0xffa53d });
  return g;
}

function drawProp(prop: QuestProp, lit: boolean, color: number): Graphics {
  const g = new Graphics();
  if (prop === 'post' || prop === 'lamp') {
    const top = prop === 'post' ? -74 : -46;
    g.ellipse(0, 3, 17, 7).fill({ color: 0x0b120e, alpha: 0.45 });
    if (lit) g.circle(0, top, 52).fill({ color, alpha: 0.13 }).circle(0, top, 28).fill({ color, alpha: 0.24 });
    if (prop === 'post') {
      g.roundRect(-5, -60, 10, 62, 3).fill({ color: 0x6c4a2e }).stroke({ color: INK, width: 3 });
      g.moveTo(-2, -54).lineTo(-2, -6).stroke({ color: 0x9a7146, width: 2 });
      g.poly([-14, 3, -7, -10, 7, -10, 14, 3]).fill({ color: 0x7d7768 }).stroke({ color: INK, width: 3, join: 'round' });
    } else {
      g.roundRect(-17, -32, 34, 32, 5).fill({ color: 0x7a5233 }).stroke({ color: INK, width: 3 });
      g.moveTo(-13, -18).lineTo(13, -18).stroke({ color: 0x4f331e, width: 3 });
    }
    g.roundRect(-13, top - 13, 26, 27, 6).fill({ color: lit ? 0xffe9b0 : 0x3a4046 }).stroke({ color: INK, width: 3 });
    g.moveTo(0, top - 12).lineTo(0, top + 13).stroke({ color: INK, width: 2 });
    g.poly([-17, top - 12, 0, top - 27, 17, top - 12]).fill({ color: 0x8a5d36 }).stroke({ color: INK, width: 3, join: 'round' });
    g.circle(0, top - 30, 4).stroke({ color: INK, width: 3 });
    if (lit) g.ellipse(0, top + 2, 5, 9).fill({ color });
    return g;
  }
  if (prop === 'flame') {
    g.ellipse(0, 3, 14, 6).fill({ color: 0x0b120e, alpha: 0.4 });
    g.moveTo(0, -46).bezierCurveTo(6, -34, 18, -26, 15, -12).bezierCurveTo(13, 1, -13, 1, -15, -12).bezierCurveTo(-17, -24, -3, -28, 0, -46);
    g.fill({ color: 0xff9440 }).stroke({ color: INK, width: 3, join: 'round' });
    g.ellipse(0, -11, 8, 10).fill({ color: 0xffe27a });
    g.circle(-4, -13, 1.9).circle(4, -13, 1.9).fill({ color: INK });
    g.moveTo(-3, -8).quadraticCurveTo(0, -5, 3, -8).stroke({ color: INK, width: 1.8, cap: 'round' });
    return g;
  }
  if (prop === 'tool') {
    g.ellipse(0, 3, 28, 9).fill({ color: 0x0b120e, alpha: 0.42 });
    g.roundRect(-25, -22, 50, 24, 4).fill({ color: 0xb5523c }).stroke({ color: INK, width: 3 });
    g.moveTo(-25, -12).lineTo(25, -12).stroke({ color: 0x7c3226, width: 3 });
    g.roundRect(-6, -16, 12, 8, 2).fill({ color: 0xe0b35a }).stroke({ color: INK, width: 2 });
    g.moveTo(-13, -22).lineTo(-13, -31).lineTo(13, -31).lineTo(13, -22).stroke({ color: INK, width: 4, join: 'round' });
    g.moveTo(17, -24).lineTo(28, -44).stroke({ color: INK, width: 8, cap: 'round' }).moveTo(17, -24).lineTo(28, -44).stroke({ color: 0x9fb2b8, width: 4, cap: 'round' });
    return g;
  }
  if (prop === 'page') {
    g.ellipse(0, 3, 22, 7).fill({ color: 0x0b120e, alpha: 0.4 });
    g.poly([-17, -2, -11, -32, 17, -27, 12, 2]).fill({ color: 0xf0e2bd }).stroke({ color: INK, width: 3, join: 'round' });
    for (let i = 0; i < 3; i++) g.moveTo(-7 - i, -24 + i * 7).lineTo(9 - i, -21 + i * 7).stroke({ color: 0x6b5b45, width: 2, cap: 'round' });
    g.circle(5, -7, 4).stroke({ color: 0x3f7a86, width: 2 });
    return g;
  }
  if (prop === 'basket') {
    g.ellipse(0, 3, 28, 9).fill({ color: 0x0b120e, alpha: 0.42 });
    for (const [x, y] of [[-12, -24], [2, -30], [14, -23]] as const) {
      g.circle(x, y, 9).fill({ color: 0xd98a45 }).stroke({ color: INK, width: 2.5 });
      g.moveTo(x - 4, y).quadraticCurveTo(x, y - 6, x + 4, y).stroke({ color: 0x8a4d22, width: 2, cap: 'round' });
      g.moveTo(x, y - 14).quadraticCurveTo(x + 5, y - 20, x, y - 26).stroke({ color: 0xffffff, width: 2.5, alpha: 0.5, cap: 'round' });
    }
    g.poly([-26, -20, 26, -20, 20, 2, -20, 2]).fill({ color: 0xb98a55 }).stroke({ color: INK, width: 3, join: 'round' });
    for (const x of [-14, -5, 5, 14]) g.moveTo(x, -18).lineTo(x * 0.84, 0);
    g.moveTo(-24, -11).lineTo(24, -11).stroke({ color: 0x7d5730, width: 2 });
    return g;
  }
  if (prop === 'bell') {
    g.ellipse(0, 3, 26, 9).fill({ color: 0x0b120e, alpha: 0.42 });
    g.moveTo(-24, 0).bezierCurveTo(-14, -8, -18, -38, 0, -40).bezierCurveTo(14, -38, 12, -20, 16, -12).lineTo(8, -14).lineTo(10, -4).lineTo(0, 0).closePath().fill({ color: 0xc08a3a }).stroke({ color: INK, width: 3, join: 'round' });
    g.moveTo(-10, -10).quadraticCurveTo(-9, -28, -1, -33).stroke({ color: 0xf0cf7c, width: 3, cap: 'round' });
    g.circle(0, -44, 5).stroke({ color: INK, width: 6 }).circle(0, -44, 5).stroke({ color: 0xe0b35a, width: 3 });
    for (const [x, y] of [[-15, -6], [6, -24]] as const) g.ellipse(x, y, 6, 4).fill({ color: 0x5f9a86 });
    return g;
  }
  if (prop === 'hatch') {
    g.ellipse(0, 0, 50, 27).fill({ color: 0x0b120e, alpha: 0.4 });
    g.poly([-36, -19, 36, -19, 43, 17, -43, 17]).fill({ color: 0x7a5233 }).stroke({ color: INK, width: 4, join: 'round' });
    for (const x of [-19, 0, 19]) g.moveTo(x, -18).lineTo(x * 1.16, 16).stroke({ color: 0x4f331e, width: 3 });
    g.moveTo(-38, -8).lineTo(38, -8).moveTo(-41, 8).lineTo(41, 8).stroke({ color: 0x8b8f8a, width: 5 });
    g.circle(0, 0, 8).stroke({ color: INK, width: 6 }).circle(0, 0, 8).stroke({ color: 0xe0b35a, width: 3 });
    for (const [x, y] of [[-46, 12], [-40, 20], [44, 14], [36, 22], [-30, 24]] as const) {
      g.moveTo(x, y).lineTo(x + 13, y - 8).stroke({ color: 0xe3c05f, width: 3, cap: 'round' });
    }
    return g;
  }
  if (prop === 'clock') {
    g.ellipse(0, 4, 42, 13).fill({ color: 0x0b120e, alpha: 0.45 });
    g.roundRect(-27, -104, 54, 106, 8).fill({ color: 0x6a4a33 }).stroke({ color: INK, width: 4 });
    g.poly([-34, -103, 0, -134, 34, -103]).fill({ color: 0x86603d }).stroke({ color: INK, width: 4, join: 'round' });
    g.circle(0, -80, 19).fill({ color: 0xf3e7c6 }).stroke({ color: 0xd6a548, width: 4 }).circle(0, -80, 22).stroke({ color: INK, width: 2.5 });
    g.moveTo(0, -80).lineTo(0, -93).moveTo(0, -80).lineTo(8, -76).stroke({ color: INK, width: 3, cap: 'round' });
    g.roundRect(-16, -52, 32, 44, 6).fill({ color: 0x9fe0d8, alpha: 0.8 }).stroke({ color: INK, width: 3 });
    g.moveTo(-9, -14).lineTo(7, -46).stroke({ color: 0xffffff, width: 3, alpha: 0.6, cap: 'round' });
    for (const [x, y] of [[-27, -18], [26, -40], [-24, -62], [27, -4]] as const) g.ellipse(x, y, 9, 6).fill({ color: 0x4f9a5c }).stroke({ color: INK, width: 2 });
    return g;
  }
  g.ellipse(0, 4, 30, 10).fill({ color: 0x0b120e, alpha: 0.45 });
  g.roundRect(-25, -26, 50, 28, 5).fill({ color: 0x8a5d36 }).stroke({ color: INK, width: 3.5 });
  g.moveTo(-25, -24).bezierCurveTo(-25, -46, 25, -46, 25, -24).closePath().fill({ color: 0xa06c3e }).stroke({ color: INK, width: 3.5 });
  g.moveTo(-14, -38).lineTo(-14, 0).moveTo(14, -38).lineTo(14, 0).stroke({ color: 0xd6a548, width: 4 });
  g.roundRect(-5, -25, 10, 12, 2).fill({ color: 0xffe27a }).stroke({ color: INK, width: 2.5 });
  return g;
}
