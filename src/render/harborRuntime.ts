import { spoilsSight } from '../sim/sights';
import { Assets, Container, Graphics, Sprite, type Text, type Texture } from 'pixi.js';
import { cozyAudio } from '../audio/sfx';
import { HARBOR, HARBOR_MAP, MATERIALS } from '../data/harbor';
import { canRepair, dealPiles, isTaken, takePile, type Pile } from '../sim/harbor';
import type { ActId, HarborId, HarborState, HeroHudSnapshot, MinimapBlip, Vec2 } from '../sim/types';
import { ACT_HOMES } from '../sim/actHomes';
import { makeLabel } from './labels';

export interface HarborHost {
  hero: Vec2;
  layer: Container;
  getOutdoorAct: () => ActId | null;
  getSeed: () => number;
  getMapSize: () => Vec2;
  isGround: (p: Vec2) => boolean;
  getHarbor: () => HarborState;
  setHarbor: (next: HarborState) => void;
  getAmber: () => number;
  getDust: () => number;
  onGathered: () => void;
  /** Act 3 is open, so the harbor is no secret. */
  knowsHarbor: () => boolean;
  giveAmber: (count: number) => void;
  onRepair: (id: HarborId) => void;
  onSellFish: () => void;
  isHunted: () => boolean;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  dust: (x: number, y: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  status: (text: string) => void;
}

const ART = (id: string) => `/assets/harbor/${id}.svg`;
const PILE_RANGE = 74;
const PILE_SIZE = { pine_log: 86, driftwood_pile: 92, amber_ore_vein: 84 } as const;
/** How much of a building's width nobody can walk through. */
const SOLID = 0.27;

/** The harbor and what the storm did to it, and the wood and amber lying about in all three acts. */
export class HarborRuntime {
  private piles: Array<{ pile: Pile; art: Container }> = [];
  private sites = new Map<HarborId, Container>();
  private act: ActId | null = null;
  private clock = 0;
  private dealt: { key: string; piles: Pile[] } | null = null;

  constructor(private readonly host: HarborHost) {}

  /** The old drawings went with the old scene. */
  enterArea(): void {
    this.act = this.host.getOutdoorAct();
    this.piles = [];
    this.sites.clear();
    const { act } = this;
    if (!act) return;
    const key = `${act}-${this.host.getSeed()}`;
    if (this.dealt?.key !== key) this.dealt = { key, piles: dealPiles(act, this.host.getSeed(), this.host.getMapSize(), ACT_HOMES[act].pos, (p) => this.host.isGround(p) && !spoilsSight(act, p, 50)) };
    for (const pile of this.dealt.piles) if (!isTaken(this.host.getHarbor(), act, this.host.getSeed(), pile.id)) this.piles.push({ pile, art: this.place(pile, pile.art, PILE_SIZE[pile.art]) });
    if (act === 3) for (const { id } of HARBOR) this.build(id);
  }

  private place(at: Vec2, art: string, size: number): Container {
    const c = new Container();
    c.position.set(at.x, at.y);
    c.zIndex = at.y;
    c.addChild(new Graphics().ellipse(0, 2, size * 0.34, size * 0.1).fill({ color: 0x0b120e, alpha: 0.36 }));
    this.host.layer.addChild(c);
    void Assets.load<Texture>({ src: ART(art), data: { resolution: 2 } })
      .then((tex) => {
        if (c.destroyed) return;
        const s = new Sprite(tex);
        // Every one of these drawings stands on the line at 180 of 200
        s.anchor.set(0.5, 0.9);
        s.setSize(size);
        c.addChildAt(s, 1);
      })
      .catch(() => {});
    return c;
  }

  private build(id: HarborId): void {
    const old = this.sites.get(id);
    if (old && !old.destroyed) old.destroy({ children: true });
    const def = HARBOR_MAP[id];
    const fixed = this.host.getHarbor().fixed.includes(id);
    const c = this.place(def.at, `${id}_${fixed ? 'fixed' : 'broken'}`, def.size);
    const name = makeLabel(`${def.icon} ${def.name}`, 0, -def.size * 0.88, fixed ? '#ffe49e' : '#d8c6a8');
    c.addChild(name);
    this.sites.set(id, c);
  }

  private nearestPile(): { pile: Pile; art: Container } | null {
    let best: { pile: Pile; art: Container } | null = null;
    let near = PILE_RANGE;
    for (const entry of this.piles) {
      const d = Math.hypot(entry.pile.x - this.host.hero.x, entry.pile.y - this.host.hero.y);
      if (d < near) [best, near] = [entry, d];
    }
    return best;
  }

  private nearestSite(): HarborId | null {
    if (this.act !== 3) return null;
    const { hero } = this.host;
    return HARBOR.find(({ at, size }) => Math.hypot(at.x - hero.x, at.y - hero.y) < size * SOLID + 52)?.id ?? null;
  }

  getPrompt(): HeroHudSnapshot['interactPrompt'] {
    const near = this.nearestPile();
    if (near) {
      const { name, icon } = MATERIALS[near.pile.gives];
      return { keyLabel: 'E', title: `Gather ${name}`, subtitle: `${icon} ${near.pile.count} · ${this.host.knowsHarbor() ? 'for mending Lanternkeep Harbor in Act 3' : 'somebody far away will need this one day'}`, kind: 'pile' };
    }
    const id = this.nearestSite();
    if (!id) return null;
    const def = HARBOR_MAP[id];
    const harbor = this.host.getHarbor();
    if (harbor.fixed.includes(id)) return { keyLabel: 'E', title: def.name, subtitle: id === 'fish_stall' ? 'Sell the fish you have too many of' : def.perk, kind: 'harbor' };
    const { timber, amber, dust } = def.cost;
    const have = `🪵 ${harbor.timber}/${timber} · 🔶 ${this.host.getAmber()}/${amber} · ✨ ${this.host.getDust()}/${dust}`;
    return { keyLabel: 'E', title: this.canMend(id) ? `Mend ${def.name}` : def.name, subtitle: `${have} → ${def.perk}`, kind: 'harbor' };
  }

  private canMend(id: HarborId): boolean {
    const { host } = this;
    return canRepair(host.getHarbor(), id, { timber: host.getHarbor().timber, amber: host.getAmber(), dust: host.getDust() });
  }

  getBlips(): MinimapBlip[] {
    if (this.act !== 3) return [];
    return HARBOR.filter((h) => this.canMend(h.id)).map(({ at }) => ({ ...at, kind: 'quest' }));
  }

  press(): void {
    const { host, act } = this;
    const near = this.nearestPile();
    if (near && act) {
      const { pile, art } = near;
      if (host.isHunted()) {
        host.status('🪵 Not with somebody chasing you.');
        return;
      }
      host.setHarbor(takePile(host.getHarbor(), act, host.getSeed(), pile));
      if (pile.gives === 'amber') host.giveAmber(pile.count);
      host.onGathered();
      this.piles = this.piles.filter((p) => p !== near);
      art.destroy({ children: true });
      const { name, icon } = MATERIALS[pile.gives];
      host.ring(pile.x, pile.y - 12, 54, pile.gives === 'amber' ? 0xffc14d : 0xc99a62, 0.45);
      for (const dx of [-20, 0, 20]) host.dust(pile.x + dx, pile.y);
      host.text(pile.x, pile.y - 74, `${icon} +${pile.count} ${name}`, '#ffe2a6', true);
      if (pile.gives === 'amber') cozyAudio.playHerbPick();
      else cozyAudio.playChestOpen();
      return;
    }
    const id = this.nearestSite();
    if (!id) return;
    if (!host.getHarbor().fixed.includes(id)) {
      const before = host.getHarbor();
      host.onRepair(id);
      if (host.getHarbor() === before) return;
      const { at, size } = HARBOR_MAP[id];
      this.build(id);
      host.ring(at.x, at.y - 40, size * 0.8, 0xffd56b, 0.9);
      for (let i = 0; i < 9; i++) host.dust(at.x + (i - 4) * size * 0.1, at.y + 6);
      cozyAudio.playWaystoneLight();
    } else if (id === 'fish_stall') host.onSellFish();
    else host.status(`${HARBOR_MAP[id].icon} ${HARBOR_MAP[id].after}`);
  }

  step(dt: number): void {
    this.clock += dt;
    if (this.act !== 3) return;
    const { hero } = this.host;
    for (const { id, at, size } of HARBOR) {
      const c = this.sites.get(id);
      if (!c || c.destroyed) continue;
      // A site that can be mended right now asks for it
      const name = c.getChildAt(c.children.length - 1) as Text;
      name.scale.set(this.canMend(id) ? 1 + Math.sin(this.clock * 4) * 0.06 : 1);
      const r = size * SOLID;
      const dx = hero.x - at.x;
      const dy = (hero.y - at.y + size * 0.06) * 1.7;
      const d = Math.hypot(dx, dy);
      if (d < r && d > 0.01) {
        hero.x = at.x + (dx / d) * r;
        hero.y = at.y - size * 0.06 + ((dy / d) * r) / 1.7;
      }
    }
  }
}
