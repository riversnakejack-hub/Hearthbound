import { Assets, Container, Graphics, Sprite, type Texture } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { PARCEL_SPOTS } from '../data/daily';
import { PET_MAP, PET_SPOTS, TREATS_NEEDED, type PetDef } from '../data/pets';
import { nameTreat } from '../sim/campActions';
import { getShyPet, stepPetWalk } from '../sim/pets';
import type { ActId, AreaId, CodexState, HeroHudSnapshot, MinimapBlip, PetId, PetState, Vec2 } from '../sim/types';
import { makeLabel } from './labels';

export interface PetHost {
  hero: Vec2 & { facing: number };
  layer: Container;
  getArea: () => AreaId;
  getOutdoorAct: () => ActId | null;
  getPets: () => PetState;
  getCodex: () => CodexState;
  getParcels: () => number;
  onFeed: (id: PetId) => void;
  onOpenParcel: (at: Vec2) => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  status: (text: string) => void;
}

interface Drawn {
  def: PetDef;
  body: Container;
  box: Container;
  at: Vec2 & { facing: number };
  lag: number;
}

const SIZE = 62;
const RANGE = 70;
/** In the cottage's garden, along the south fence and by the door. */
const HOME_SPOTS: readonly Vec2[] = [{ x: 290, y: 640 }, { x: 390, y: 672 }, { x: 800, y: 660 }, { x: 900, y: 640 }, { x: 980, y: 560 }, { x: 290, y: 520 }, { x: 980, y: 300 }, { x: 800, y: 250 }];

/** Small friends: the shy one by the fire, the one that comes along, and those at home. Also the day's parcel. */
export class PetRuntime {
  private walker: Drawn | null = null;
  private shy: Drawn | null = null;
  private atHome: Drawn[] = [];
  private parcel: Container | null = null;
  private clock = 0;
  private sig = '';
  private inGarden = false;

  constructor(private readonly host: PetHost) {}

  enterArea(): void {
    this.walker = null;
    this.shy = null;
    this.atHome = [];
    this.parcel = null;
    this.sig = '';
  }

  /** Called every frame with where the hero is at home, because the garden is a part of the cottage. */
  setInGarden(inGarden: boolean): void {
    this.inGarden = inGarden;
  }

  private draw(def: PetDef, at: Vec2, size = SIZE): Drawn {
    const box = new Container();
    const body = new Container();
    box.addChild(new Graphics().ellipse(0, 1, size * 0.27, size * 0.09).fill({ color: 0x0b120e, alpha: 0.38 }), body);
    box.position.set(at.x, at.y);
    this.host.layer.addChild(box);
    void Assets.load<Texture>({ src: `/assets/pets/${def.id}.svg`, data: { resolution: 2 } })
      .then((tex) => {
        if (box.destroyed) return;
        const s = new Sprite(tex);
        s.anchor.set(0.5, 0.9);
        s.setSize(size);
        body.addChild(s);
      })
      .catch(() => {});
    return { def, body, box, at: { ...at, facing: 1 }, lag: def.id.length };
  }

  /** Draws afresh whenever somebody arrives, leaves or stays. */
  private sync(): void {
    const { host } = this;
    const act = host.getOutdoorAct();
    const pets = host.getPets();
    const shy = act ? getShyPet(pets, host.getCodex(), act) : null;
    const isHome = host.getArea() === 'player_cottage' && this.inGarden;
    const sig = `${act}:${shy?.id}:${pets.with}:${isHome ? pets.friends.join() : ''}:${act && host.getParcels() > 0}`;
    if (sig === this.sig) return;
    this.sig = sig;
    const from = this.walker?.at;
    for (const d of [this.walker, this.shy, ...this.atHome]) if (d && !d.box.destroyed) d.box.destroy({ children: true });
    if (this.parcel && !this.parcel.destroyed) this.parcel.destroy({ children: true });
    this.walker = pets.with ? this.draw(PET_MAP[pets.with], from ?? { x: host.hero.x - 40, y: host.hero.y + 10 }, 54) : null;
    this.shy = act && shy ? this.draw(shy, PET_SPOTS[act]) : null;
    if (this.shy) {
      const mark = makeLabel('?', 0, -60);
      mark.style.fontSize = 20;
      this.shy.box.addChild(mark);
    }
    this.atHome = isHome ? pets.friends.filter((id) => id !== pets.with).map((id, i) => this.draw(PET_MAP[id], HOME_SPOTS[i], 54)) : [];
    this.parcel = act && host.getParcels() > 0 ? this.drawParcel(PARCEL_SPOTS[act]) : null;
  }

  private drawParcel(at: Vec2): Container {
    const c = new Container();
    const INK = 0x22150e;
    c.addChild(new Graphics().ellipse(0, 3, 24, 8).fill({ color: 0x0b120e, alpha: 0.4 }));
    const g = new Graphics();
    g.roundRect(-20, -28, 40, 31, 4).fill({ color: 0xc08a52 }).stroke({ color: INK, width: 3 });
    g.rect(-20, -28, 40, 8).fill({ color: 0xdaa96b }).roundRect(-20, -28, 40, 31, 4).stroke({ color: INK, width: 3 });
    g.rect(-3.5, -27, 7, 29).fill({ color: 0xd4553f });
    g.ellipse(-8, -33, 8, 5).fill({ color: 0xe8705a }).stroke({ color: INK, width: 2.2 });
    g.ellipse(8, -33, 8, 5).fill({ color: 0xe8705a }).stroke({ color: INK, width: 2.2 });
    g.circle(0, -32, 3.5).fill({ color: 0xd4553f }).stroke({ color: INK, width: 2 });
    c.addChild(g);
    c.position.set(at.x, at.y);
    c.zIndex = at.y;
    this.host.layer.addChild(c);
    return c;
  }

  private isNear(at: Vec2, range = RANGE): boolean {
    return Math.hypot(at.x - this.host.hero.x, at.y - this.host.hero.y) < range;
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    const act = this.host.getOutdoorAct();
    if (act && this.parcel && this.isNear(PARCEL_SPOTS[act])) {
      const n = this.host.getParcels();
      return { keyLabel: 'E', title: 'Open the Parcel', subtitle: n > 1 ? `${n} are waiting. They keep` : 'Somebody left this for you', kind: 'parcel' };
    }
    if (this.shy && this.isNear(this.shy.at)) {
      const { def } = this.shy;
      const fed = this.host.getPets().fed[def.id] ?? 0;
      return { keyLabel: 'E', title: def.kind, subtitle: `Offer a ${nameTreat(def.treat)} · ${fed}/${TREATS_NEEDED}`, kind: 'pet' };
    }
    return null;
  }

  press(): void {
    const act = this.host.getOutdoorAct();
    if (act && this.parcel && this.isNear(PARCEL_SPOTS[act])) {
      cozyAudio.playChestOpen();
      this.host.ring(PARCEL_SPOTS[act].x, PARCEL_SPOTS[act].y - 14, 60, 0xffd56b, 0.5);
      this.host.onOpenParcel(PARCEL_SPOTS[act]);
      return;
    }
    if (!this.shy || !this.isNear(this.shy.at)) return;
    const { def, at } = this.shy;
    const before = this.host.getPets();
    this.host.onFeed(def.id);
    if (this.host.getPets() === before) return;
    this.hearts(at);
    cozyAudio.playHint();
  }

  private hearts(at: Vec2): void {
    this.host.text(at.x, at.y - 66, '♥', '#ff8d7c', true);
    this.host.ring(at.x, at.y - 18, 46, 0xff9d8a, 0.5);
  }

  /** The one along has dug something up. */
  cheer(text: string): void {
    const at = this.walker?.at;
    if (!at) return;
    this.host.ring(at.x, at.y - 14, 50, 0xffd56b, 0.5);
    this.host.text(at.x, at.y - 62, text, '#ffe2a6', true);
  }

  getBlips(): MinimapBlip[] {
    const act = this.host.getOutdoorAct();
    return act && (this.parcel || this.shy) ? [...(this.parcel ? [PARCEL_SPOTS[act]] : []), ...(this.shy ? [PET_SPOTS[act]] : [])].map((p) => ({ ...p, kind: 'event' })) : [];
  }

  step(dt: number): void {
    this.clock += dt;
    this.sync();
    const { hero } = this.host;
    if (this.walker && !this.walker.box.destroyed) {
      const { at, moving } = stepPetWalk(this.walker.at, hero, dt);
      this.walker.at = at;
      this.pose(this.walker, moving);
    }
    if (this.shy && !this.shy.box.destroyed) {
      // It keeps an eye on the hero
      this.shy.at.facing = hero.x >= this.shy.at.x ? 1 : -1;
      this.pose(this.shy, false);
    }
    for (const pet of this.atHome) {
      if (pet.box.destroyed) continue;
      const t = this.clock * 0.35 + pet.lag * 2.1;
      const spot = HOME_SPOTS[this.atHome.indexOf(pet)];
      // A few steps one way, a rest, a few steps back
      const x = spot.x + Math.max(-1, Math.min(1, Math.sin(t) * 1.8)) * 26;
      const moving = Math.abs(x - pet.at.x) > 0.05;
      pet.at = { x, y: spot.y, facing: moving ? Math.sign(x - pet.at.x) : pet.at.facing };
      this.pose(pet, moving);
    }
    if (this.parcel && !this.parcel.destroyed) {
      const k = (this.clock * 0.5) % 1;
      this.parcel.getChildAt(1).rotation = k < 0.18 ? Math.sin(k * 90) * 0.07 : 0;
    }
  }

  private pose(pet: Drawn, moving: boolean): void {
    const t = this.clock + pet.lag;
    pet.box.position.set(pet.at.x, pet.at.y);
    pet.box.zIndex = pet.at.y;
    pet.body.y = pet.def.floats ? -14 + Math.sin(t * 2.4) * 5 : moving ? -Math.abs(Math.sin(t * 11)) * 8 : 0;
    const breath = Math.sin(t * 2.6) * 0.025;
    // All of them were drawn looking left
    pet.body.scale.set(-pet.at.facing * (1 - breath), 1 + breath);
    pet.body.rotation = moving && !pet.def.floats ? Math.sin(t * 11) * 0.07 : 0;
  }
}
