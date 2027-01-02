import type { Container, Texture } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { isOnSandbar, isSandbarDry } from '../sim/act3Shore';
import {
  ACT3_CLEARINGS,
  ACT3_DRIFT_BOTTLES,
  ACT3_LOW_TIDE_CHEST_IDS,
  ACT3_WAYSTONE_POS,
  createAct3FoghornWave,
  createAct3RoadLanterns,
  FOGHORN_SHRINE_POS,
  getTideState,
  isInHighTidePool,
  TIDE_CYCLE_SEC,
  type TideState,
} from '../sim/act3World';
import type { Act3RunProgress, HeroHudSnapshot, MobEntity, PersistentRpgState, Vec2 } from '../sim/types';
import { buildCoast, drawTide, type CoastCallbacks, type CoastVisuals } from './coastBuilder';

export interface CoastHost {
  getHero: () => Vec2;
  getRpg: () => PersistentRpgState;
  getMobs: () => readonly MobEntity[];
  /** Brings a foe of the wave into the world, at the strength the World Tier asks for. */
  addWaveMob: (mob: MobEntity) => void;
  dropShrineLoot: (at: Vec2, index: number) => void;
  grantXp: (amount: number) => void;
  grantRune: (label: string) => void;
  greetZone: (zones: typeof ACT3_CLEARINGS) => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big: boolean) => void;
  status: (text: string) => void;
  save: () => void;
}

type ShrineState = 'idle' | 'wave1' | 'wave2' | 'done';
const BOTTLE_REACH = 88;

/** Everything on the Amber Tidecoast that moves without being a foe: the tide, lanterns, letters and the foghorn shrine. */
export class CoastRuntime {
  readonly lanterns = createAct3RoadLanterns();
  waystoneLit: boolean;
  clearRewarded: boolean;
  shrine: ShrineState;
  private waveIds: string[] = [];
  private visuals: CoastVisuals | null = null;
  private letter: HeroHudSnapshot['openLetter'] = null;
  private letterAt: Vec2 | null = null;
  private now = 0;
  /** Only the dev tools ever move the tide. */
  private tideShift = 0;
  private lastPhase: TideState['phase'] | null = null;

  constructor(
    private readonly host: CoastHost,
    saved: Act3RunProgress | undefined,
  ) {
    this.waystoneLit = host.getRpg().act3Completed === true || (saved?.waystoneLit ?? false);
    this.clearRewarded = saved?.clearRewarded ?? false;
    this.shrine = saved?.shrineCleared ? 'done' : 'idle';
  }

  getTide(): TideState {
    return getTideState(this.now + this.tideShift);
  }

  /** Jumps to the middle of low or high tide. */
  setTide(high: boolean): void {
    this.tideShift = (high ? TIDE_CYCLE_SEC / 2 : 0) - this.now;
  }

  isSandbarDry(): boolean {
    return isSandbarDry(this.getTide().level);
  }

  /** Waist-deep in a flooded cove. */
  isWading(at: Vec2): boolean {
    return isInHighTidePool(at, this.getTide());
  }

  /** Cove chests can only be reached while the cove is dry. */
  isSunk(chestId: string): boolean {
    return ACT3_LOW_TIDE_CHEST_IDS.has(chestId) && !this.getTide().isLowTide;
  }

  getLetter(): HeroHudSnapshot['openLetter'] {
    return this.letter;
  }

  closeLetter(): void {
    this.letter = null;
    this.letterAt = null;
  }

  reset(): void {
    this.clearRewarded = false;
    this.shrine = 'idle';
    this.waveIds = [];
    this.closeLetter();
    for (const lan of this.lanterns) lan.lit = lan.id === 'a3-beacon-1';
  }

  build(ground: Container, entities: Container, elderTex: Texture | null, orinTex: Texture | null, callbacks: Omit<CoastCallbacks, 'onClickBottle'>): void {
    this.visuals = buildCoast(ground, entities, this.lanterns, elderTex, orinTex, {
      ...callbacks,
      onClickBottle: (id) => {
        const b = ACT3_DRIFT_BOTTLES.find((d) => d.id === id)!;
        if (this.distTo(b) < 150) this.readBottle(id);
      },
    });
    this.lastPhase = null;
  }

  leave(): void {
    this.visuals = null;
    this.closeLetter();
  }

  private distTo(at: Vec2): number {
    const hero = this.host.getHero();
    return Math.hypot(hero.x - at.x, hero.y - at.y);
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    if (!this.visuals || !this.getTide().isLowTide) return null;
    const near = ACT3_DRIFT_BOTTLES.find((b) => this.distTo(b) < BOTTLE_REACH);
    if (!near) return null;
    const isRead = this.host.getRpg().driftBottlesOpened?.includes(near.id) ?? false;
    return { keyLabel: 'E', title: 'Message in a Bottle', subtitle: isRead ? `Read it again: ${near.title}` : 'Uncork it before the tide takes it back', kind: 'drift_bottle', targetId: near.id };
  }

  readBottle(id: string): void {
    const bottle = ACT3_DRIFT_BOTTLES.find((b) => b.id === id);
    if (!bottle || !this.getTide().isLowTide) return;
    const { host } = this;
    const rpg = host.getRpg();
    const opened = rpg.driftBottlesOpened ?? [];
    const isNew = !opened.includes(id);
    if (isNew) {
      rpg.driftBottlesOpened = [...opened, id];
      rpg.hearthDust += 30;
      rpg.sunkenBrass += 5;
      host.text(bottle.x, bottle.y - 44, '🍾 +30 Dust · +5 Brass', '#ffe27a', true);
      cozyAudio.playKeyJingle();
    }
    cozyAudio.playGlassTinkle();
    this.letter = { title: bottle.title, text: bottle.loreText, read: opened.length + (isNew ? 1 : 0), total: ACT3_DRIFT_BOTTLES.length };
    this.letterAt = { x: bottle.x, y: bottle.y };
    if (isNew) host.save();
  }

  /** The bar went under with the hero on it, and the sea put them ashore. */
  washAshore(at: Vec2): void {
    this.host.ring(at.x, at.y, 70, 0x9be8ff, 0.5);
    this.host.text(at.x, at.y - 90, '🌊 Washed ashore!', '#9be8ff', true);
    this.host.status('🌊 The sandbar is under water until the tide turns.');
    cozyAudio.playSquelch(0.7);
  }
  isOnBar(at: Vec2): boolean {
    return isOnSandbar(at);
  }

  private startWave(wave: 1 | 2): void {
    this.shrine = wave === 1 ? 'wave1' : 'wave2';
    const foes = createAct3FoghornWave(wave, Math.floor(this.now));
    this.waveIds = foes.map((m) => m.id);
    for (const foe of foes) {
      this.host.addWaveMob(foe);
      this.host.ring(foe.x, foe.y, 48, 0xffc46a, 0.35);
    }
    cozyAudio.playHarborHorn();
    this.host.status(wave === 1 ? '📯 The old foghorn groans, and something answers! Two waves are coming.' : '📯 Second blast! The Sea-Warden is on its way.');
  }

  onDefeated(mob: MobEntity): void {
    if (!this.waveIds.includes(mob.id)) return;
    if (this.host.getMobs().some((m) => m.alive && m.id !== mob.id && this.waveIds.includes(m.id))) return;
    if (this.shrine === 'wave1') {
      this.startWave(2);
      return;
    }
    this.shrine = 'done';
    this.waveIds = [];
    const { host } = this;
    const rpg = host.getRpg();
    rpg.hearthDust += 30;
    rpg.sunkenBrass += 8;
    host.grantRune('Shrine Rune');
    cozyAudio.playChestOpen();
    host.ring(FOGHORN_SHRINE_POS.x, FOGHORN_SHRINE_POS.y, 130, 0xffc46a, 0.65);
    host.text(FOGHORN_SHRINE_POS.x, FOGHORN_SHRINE_POS.y - 110, '📯 FOGHORN ANSWERED! +30 Dust · +8 Brass', '#ffe27a', true);
    for (let i = 0; i < 2; i++) host.dropShrineLoot(FOGHORN_SHRINE_POS, i);
    host.status('📯 The foghorn is quiet again, and it left you something.');
    host.save();
  }

  /** Keeps the tide's clock running wherever the hero is. */
  tick(elapsed: number): void {
    this.now = elapsed;
  }

  /** Once a frame while the hero is on the coast. */
  step(elapsed: number, flicker: number, gateUnsealed: boolean, isPortalShut: (index: number) => boolean): void {
    const v = this.visuals;
    if (!v) return;
    const { host } = this;
    const rpg = host.getRpg();
    const tide = this.getTide();

    v.campfireGlow.scale.set(flicker);
    v.campfireFlame.clear();
    v.campfireFlame.ellipse(0, -8 * flicker, 10, 15 * flicker).fill({ color: 0xff8c2b, alpha: 0.92 });
    v.campfireFlame.ellipse(0, -5 * flicker, 6, 10 * flicker).fill({ color: 0xffe07a, alpha: 0.95 });
    v.beam.rotation = Math.sin(elapsed * 0.25) * 0.22;
    v.gate.visible = !gateUnsealed;
    drawTide(v, tide, elapsed, host.getHero());
    v.portalRings.forEach((ring, i) => {
      ring.scale.set(1 + Math.sin(elapsed * 4.2) * 0.06);
      ring.alpha = isPortalShut(i) ? 0.18 : 1;
    });

    if (tide.phase !== this.lastPhase) {
      if (this.lastPhase && tide.phase === 'high') host.status('🌊 High tide! The coves are flooded and the sandbar is under water.');
      if (this.lastPhase && tide.phase === 'low') host.status('🐚 Low tide! The coves are dry, and so is the sandbar to Gull Rock.');
      this.lastPhase = tide.phase;
    }
    for (const [id, bottle] of v.bottles) {
      bottle.visible = tide.isLowTide;
      bottle.alpha = rpg.driftBottlesOpened?.includes(id) ? 0.6 : 1;
    }
    if (this.letterAt && this.distTo(this.letterAt) > 170) this.closeLetter();

    for (const lan of this.lanterns) {
      if (!lan.lit && this.distTo(lan) < 92) {
        lan.lit = true;
        cozyAudio.playLanternIgnite();
        host.ring(lan.x, lan.y - 20, 44, 0xffc46a, 0.35);
      }
      const glow = v.lanternGlows.get(lan.id);
      if (glow) glow.visible = lan.lit;
    }
    host.greetZone(ACT3_CLEARINGS);

    if (!this.waystoneLit && this.distTo(ACT3_WAYSTONE_POS) < 88) {
      this.waystoneLit = true;
      rpg.hearthDust += 25;
      rpg.sunkenBrass += 6;
      host.grantXp(140);
      cozyAudio.playWaystoneLight();
      host.ring(ACT3_WAYSTONE_POS.x, ACT3_WAYSTONE_POS.y, 130, 0x6ff5dd, 0.6);
      host.text(ACT3_WAYSTONE_POS.x, ACT3_WAYSTONE_POS.y - 88, '✦ Waystone Lit! +25 Dust · +6 Brass', '#7ef5e3', true);
      host.status('✦ Driftwood Piers Waystone lit! Press T anytime to travel. Now watch the tide.');
      host.save();
    }
    v.waystone.glow.visible = this.waystoneLit;
    v.waystone.label.text = this.waystoneLit ? '✦ Driftwood Piers Waystone (E to travel)' : '✦ Driftwood Piers Waystone (Walk near to light)';

    if (this.shrine === 'idle' && this.distTo(FOGHORN_SHRINE_POS) < 88) this.startWave(1);
    v.shrineFlame.clear();
    if (this.shrine !== 'idle') {
      const s = this.shrine === 'done' ? 0.65 : 1.15 * flicker;
      v.shrineFlame.ellipse(0, -6 * s, 11 * s, 15 * s).fill({ color: 0xffb04a, alpha: 0.9 }).ellipse(0, -4 * s, 6 * s, 9 * s).fill({ color: 0xfff0b0, alpha: 0.95 });
    }
    v.shrineLabel.text =
      this.shrine === 'done' ? '📯 Foghorn Shrine (Answered!)' : this.shrine === 'idle' ? '📯 Foghorn Shrine (Walk near for Ambush Loot!)' : `📯 Foghorn Ambush: Wave ${this.shrine === 'wave1' ? 1 : 2} / 2!`;
  }
}
