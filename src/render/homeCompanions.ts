import { Container, Graphics, Sprite, Text, type Texture } from 'pixi.js';
import { createHomeCompanion, getBedToPet, petCompanion, PET_RANGE, stepHomeCompanion, type HomeCompanion } from '../sim/cottageLife';
import type { Rng } from '../sim/rng';
import type { HomeCompanionId, HomeRoomId, PlacedFurniture, Vec2 } from '../sim/types';

const INK = 0x261810;

/** The Lantern Owl, the same one that circles the hero outdoors. */
export function drawLanternOwl(g: Graphics, asleep = false): void {
  g.clear();
  g.circle(0, 0, 14).fill({ color: 0xffd56b, alpha: asleep ? 0.1 : 0.22 });
  g.ellipse(0, 0, 11, 13).fill({ color: 0x8f6b47 }).stroke({ color: INK, width: 2.2 });
  g.ellipse(0, 3, 7, 7).fill({ color: 0xf2dfc0 });
  for (const x of [-4, 4]) {
    if (asleep) g.arc(x, -4, 3, 0.2, Math.PI - 0.2).stroke({ color: INK, width: 1.8, cap: 'round' });
    else g.circle(x, -3, 3.2).fill({ color: 0xffe478 }).stroke({ color: INK, width: 1.5 });
  }
  g.poly([0, -1, -2.5, 2.5, 2.5, 2.5]).fill({ color: 0xe89a38 });
}

interface Look {
  container: Container;
  shadow: Graphics;
  body: Container;
  awake: Container;
  asleep: Container;
  sleepText: Text;
  hearts: Graphics;
}

/** Pip and the owl at the cottage: how they look, and what they are up to. */
export class HomeCompanions {
  private readonly pets = new Map<HomeCompanionId, { state: HomeCompanion; look: Look }>();
  private time = 0;

  constructor(
    private readonly layer: Container,
    private readonly tex: { pip: Texture | null; pipAsleep: Texture | null },
    private readonly rng: Rng,
    private readonly onPet: (id: HomeCompanionId) => void,
    private readonly room: HomeRoomId = 'main',
  ) {}

  private draw(id: HomeCompanionId): Look {
    const container = new Container();
    container.eventMode = 'static';
    container.cursor = 'pointer';
    container.on('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      ev.stopPropagation();
      this.onPet(id);
    });
    const shadow = new Graphics().ellipse(0, 1, id === 'pip' ? 17 : 10, id === 'pip' ? 7 : 4).fill({ color: 0x0b120e, alpha: 0.4 });
    const body = new Container();
    const pose = (texture: Texture | null, scale: number): Container => {
      if (!texture) return new Graphics().circle(0, -16, 15).fill(0xd9803f).stroke({ color: INK, width: 3 });
      const s = new Sprite(texture);
      s.anchor.set(0.5, 0.92);
      s.scale.set(scale);
      return s;
    };
    const owl = (asleep: boolean) => {
      const g = new Graphics();
      drawLanternOwl(g, asleep);
      g.scale.set(1.15);
      g.y = -15;
      return g;
    };
    const awake = id === 'pip' ? pose(this.tex.pip, 0.36) : owl(false);
    const asleep = id === 'pip' ? pose(this.tex.pipAsleep, 0.32) : owl(true);
    const sleepText = new Text({ text: 'z', style: { fontFamily: 'Georgia, serif', fontSize: 14, fontWeight: 'bold', fill: '#cfe3ff', stroke: { color: '#22150e', width: 3 } } });
    sleepText.anchor.set(0.5);
    const hearts = new Graphics();
    body.addChild(awake, asleep);
    container.addChild(shadow, body, sleepText, hearts);
    this.layer.addChild(container);
    return { container, shadow, body, awake, asleep, sleepText, hearts };
  }

  step(ids: readonly HomeCompanionId[], hero: Vec2, placed: readonly PlacedFurniture[], dt: number): void {
    this.time += dt;
    for (const id of ids) {
      const pet = this.pets.get(id) ?? { state: createHomeCompanion(id, placed, this.rng, this.room), look: this.draw(id) };
      pet.state = stepHomeCompanion(pet.state, hero, placed, this.rng, dt);
      this.pets.set(id, pet);
      this.show(pet.state, pet.look);
    }
  }

  private show(c: HomeCompanion, look: Look): void {
    const t = this.time + (c.id === 'owl' ? 1.7 : 0);
    const moving = c.mode === 'travel' || (c.mode === 'greet' && c.modeSec < 0.4);
    const asleep = c.mode === 'sleep';
    const top = c.id === 'pip' ? -44 : -36;
    look.container.position.set(c.x, c.y);
    // On top of whatever they are resting on
    look.container.zIndex = c.y + 14;
    look.shadow.visible = c.lift < 6 || c.id === 'owl';
    look.shadow.alpha = c.lift < 6 ? 1 : 0.35;
    look.awake.visible = !asleep;
    look.asleep.visible = asleep;
    const hop = c.happySec > 0 && !asleep ? Math.abs(Math.sin(t * 9)) * 9 : 0;
    const walk = moving ? Math.abs(Math.sin(t * 11)) * (c.id === 'pip' ? 4 : 6) : 0;
    look.body.y = -c.lift - hop - walk;
    look.body.rotation = moving ? Math.sin(t * 11) * 0.06 : 0;
    const breath = Math.sin(t * (asleep ? 1.6 : 2.6)) * (asleep ? 0.03 : 0.015);
    look.body.scale.set(c.facing * (1 - breath), 1 + breath);

    const k = (t * 0.45) % 1;
    look.sleepText.visible = asleep && c.happySec <= 0;
    look.sleepText.position.set(12 + k * 10, -c.lift + top * 0.75 - k * 20);
    look.sleepText.alpha = Math.sin(k * Math.PI);
    look.sleepText.scale.set(0.7 + k * 0.5);

    look.hearts.clear();
    if (c.happySec <= 0) return;
    for (let i = 0; i < 3; i++) {
      const h = (this.time * 0.9 + i / 3) % 1;
      const x = (i - 1) * 13 + Math.sin(this.time * 4 + i) * 2;
      const y = -c.lift + top - h * 24;
      look.hearts
        .moveTo(x, y + 5)
        .bezierCurveTo(x - 10, y - 2, x - 5, y - 8, x, y - 3)
        .bezierCurveTo(x + 5, y - 8, x + 10, y - 2, x, y + 5)
        .fill({ color: 0xff7f6e, alpha: 1 - h })
        .stroke({ color: INK, width: 1.4, alpha: 1 - h });
    }
  }

  /** The hero sat down: whoever is awake comes over to sit along. */
  comeOver(): void {
    for (const pet of this.pets.values()) if (pet.state.mode !== 'sleep') pet.state = { ...pet.state, mode: 'greet', modeSec: 0 };
  }

  getNearest(hero: Vec2): { id: HomeCompanionId; dist: number; asleep: boolean; isOn: string | null } | null {
    let best: { id: HomeCompanionId; dist: number; asleep: boolean; isOn: string | null } | null = null;
    for (const { state } of this.pets.values()) {
      const dist = Math.hypot(state.x - hero.x, state.y - hero.y);
      if (dist < PET_RANGE && (!best || dist < best.dist)) best = { id: state.id, dist, asleep: state.mode === 'sleep', isOn: getBedToPet(state) };
    }
    return best;
  }

  /** Returns what they have to say about it. */
  pet(id: HomeCompanionId): string | null {
    const pet = this.pets.get(id);
    if (!pet) return null;
    const { companion, line } = petCompanion(pet.state, this.rng);
    pet.state = companion;
    return line;
  }
}
