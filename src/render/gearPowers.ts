import type { Graphics } from 'pixi.js';
import { pointToSegmentDistance } from '../sim/combat';
import { EPIC_POWER, PAIR_POWER, RUNE_POWER, SET_POWER, SONG_POWER, SPELL_POWER } from '../sim/relics';
import type { HeroComputedStats, MobEntity, SpellDefinition, Vec2 } from '../sim/types';

/** What a spell did, as far as gear cares. */
export interface CastReport {
  target: Vec2 | null;
  targetId: string | null;
  /** Damage of the main hit. */
  amount: number;
  radius: number;
  /** Foes hit by the spell itself. */
  struck?: number;
  line?: { from: Vec2; to: Vec2; reach: number };
}

export interface GearPowersHost {
  hero: Vec2 & { hopCooldown: number; cooldowns: Partial<Record<string, number>> };
  getHp: () => number;
  getStats: () => HeroComputedStats;
  /** Living foes the hero could hit right now. */
  getFoes: () => MobEntity[];
  hit: (mob: MobEntity, amount: number) => void;
  heal: (amount: number, label?: string) => void;
  burn: (at: Vec2, radius: number, sec: number, tickDamage: number, look: 'fire' | 'thorns') => void;
  isUltimate: (spellId: string) => boolean;
  /** Ironbark Ward on the hero. */
  ward: (sec: number) => void;
  isFifthSpell: (spellId: string) => boolean;
  beam: (from: Vec2, to: Vec2) => void;
  ring: (x: number, y: number, radius: number, color: number, sec?: number) => void;
  text: (x: number, y: number, text: string, color: string, big?: boolean) => void;
  sound: (name: 'spark' | 'choir' | 'honey' | 'bell') => void;
}

interface Spark {
  from: Vec2;
  mob: MobEntity;
  amount: number;
  age: number;
  color: number;
}

const SPARK_SEC = 0.24;
const gap = (a: Vec2, b: Vec2) => Math.hypot(a.x - b.x, a.y - b.y);

/** Everything set bonuses, named rares and rune pairs do in a fight. Their hits never set off other powers. */
export class GearPowers {
  private queue: Array<{ inSec: number; run: () => void }> = [];
  private sparks: Spark[] = [];
  private casts = 0;
  private crits = 0;
  private tideCasts = 0;
  private wardSec = 0;
  private woundUpSec = 0;
  private burnBackSec = 0;
  private glassCrits = 0;
  private glideSec = 0;
  private sailsSec = 0;
  private chimes = 0;
  private prismRestSec = 0;
  private inkRestSec = 0;
  private chargeSec = 0;
  private stoneRestSec = 0;
  private anchorSec = 0;
  private coalsSec = 0;
  private cleaves = 0;
  /** High Water: how long the hero has kept moving, and where they were. */
  private movingSec = 0;
  private stillSec = 0;
  private last: Vec2 | null = null;
  private lastPrint: Vec2 | null = null;
  /** Lanterns about to burst: left on the ground, or hanging on a foe. */
  private lamps: Array<Vec2 & { leftSec: number; radius: number; on?: MobEntity }> = [];
  /** Foes being cracked open, and how long they stay so. */
  private cracks = new Map<string, { hits: number; openSec: number }>();
  private beacon: (Vec2 & { leftSec: number }) | null = null;
  private soothing: { secLeft: number; pctPerSec: number; tickIn: number } | null = null;

  constructor(private readonly host: GearPowersHost) {}

  /** Anything still on its way belongs to the place the hero just left. */
  clear(): void {
    this.queue = [];
    this.sparks = [];
    this.cracks.clear();
    this.beacon = null;
    this.lamps = [];
    this.coalsSec = 0;
    this.last = null;
  }

  private later(inSec: number, run: () => void): void {
    this.queue.push({ inSec, run });
  }

  private nearest(at: Vec2, range: number, count: number, skipId?: string | null): MobEntity[] {
    return this.host
      .getFoes()
      .filter((m) => m.id !== skipId && gap(m, at) <= range)
      .sort((a, b) => gap(a, at) - gap(b, at))
      .slice(0, count);
  }

  private pulse(at: Vec2, radius: number, amount: number, color: number): void {
    this.host.ring(at.x, at.y - 12, radius, color, 0.42);
    for (const mob of this.host.getFoes()) if (gap(mob, at) <= radius) this.host.hit(mob, amount);
  }

  throwSparks(from: Vec2, mobs: readonly MobEntity[], amount: number, color: number): void {
    for (const mob of mobs) this.sparks.push({ from: { x: from.x, y: from.y }, mob, amount, age: 0, color });
    if (mobs.length > 0) this.host.sound('spark');
  }

  private soothe(sec: number, pctPerSec: number): void {
    this.soothing = { secLeft: sec, pctPerSec, tickIn: 1 };
  }

  onCast(spell: SpellDefinition, cast: CastReport): void {
    const { host } = this;
    const stats = host.getStats();
    const here = { x: host.hero.x, y: host.hero.y };
    const has = (id: keyof typeof SPELL_POWER) => stats.spellPowers.has(id);
    const at = cast.target ? { x: cast.target.x, y: cast.target.y } : here;

    if (spell.hotkey === '1' && cast.targetId && cast.amount > 0 && stats.passives.has('clackclaw_snare')) this.crack(cast.targetId, at);
    if (spell.isUltimate && stats.passives.has('barnacle_king_crown')) {
      this.beacon = { ...here, leftSec: EPIC_POWER.kingsBeacon.sec };
      host.ring(here.x, here.y, EPIC_POWER.kingsBeacon.radius, 0xffe27a, 0.6);
      host.text(here.x, here.y - 160, '🗼 Stand in the light!', '#ffe9a8', true);
    }

    const foe = cast.targetId ? host.getFoes().find((m) => m.id === cast.targetId) : undefined;
    if ((spell.hotkey === '1' || spell.hotkey === '2') && foe && cast.amount > 0 && this.chargeSec > 0 && stats.passives.has('boarhide_ward')) {
      this.chargeSec = 0;
      const p = EPIC_POWER.boarCharge;
      if (!foe.isElite && !foe.isDummy) foe.staggerTimer = Math.max(foe.staggerTimer ?? 0, p.staggerSec);
      host.text(foe.x, foe.y - 112, '🐗 Charge!', '#ffcf9a', true);
      host.hit(foe, Math.round(cast.amount * p.share));
    }
    if (stats.runeSongs.has('high_water') && this.movingSec >= SONG_POWER.highWater.moveSec && cast.amount > 0) {
      const p = SONG_POWER.highWater;
      this.movingSec = 0;
      host.text(here.x, here.y - 124, '🌊 High Water!', '#9be8ff', true);
      this.later(0.12, () => {
        if (foe?.alive) host.hit(foe, Math.round(cast.amount * p.share));
        else this.pulse(at, Math.max(p.radius, cast.radius), Math.round(cast.amount * p.share), 0x6fc8ff);
      });
    }
    if (spell.id === 'hearthbolt' && foe && has('warden_last_lamp')) {
      const p = SPELL_POWER.warden_last_lamp;
      this.lamps.push({ x: foe.x, y: foe.y, leftSec: p.delaySec, radius: p.radius, on: foe });
      this.later(p.delaySec, () => this.pulse({ x: foe.x, y: foe.y }, p.radius, Math.round(cast.amount * p.share), 0xffc857));
    }
    if (spell.id === 'starlight_lance' && cast.line && has('warden_star_chart')) {
      const p = SPELL_POWER.warden_star_chart;
      const { from, to, reach } = cast.line;
      const n = host.getFoes().filter((m) => !m.isDummy && pointToSegmentDistance(m.x, m.y - 26, from.x, from.y, to.x, to.y) <= reach).length;
      this.shave(Math.min(p.maxSec, n * p.secPerFoe), true);
      if (n > 1) host.text(here.x, here.y - 124, `✨ ${n} stars`, '#ffe9a8');
    }
    if (spell.id === 'hearthbolt' && foe && has('pyro_far_harbor')) {
      const p = SPELL_POWER.pyro_far_harbor;
      const far = Math.max(0, Math.min(1, (gap(here, foe) - p.near) / (p.far - p.near)));
      if (far > 0.1) host.hit(foe, Math.round(cast.amount * p.share * far));
    }
    if (spell.id === 'kindle_ring' && has('pyro_hot_coals')) this.coalsSec = SPELL_POWER.pyro_hot_coals.sec;
    if (spell.id === 'oak_cleave' && has('knight_ebb_cleaver') && ++this.cleaves % SPELL_POWER.knight_ebb_cleaver.everyCasts === 0) {
      const p = SPELL_POWER.knight_ebb_cleaver;
      this.pulse(here, p.radius, Math.round(Math.max(cast.amount, stats.power * 0.6) * p.share), 0x6fc8ff);
      host.heal(Math.round(stats.maxHp * p.healPct), '🌊 ');
    }
    if (spell.id === 'shield_bash' && has('knight_dropped_anchor')) {
      this.anchorSec = SPELL_POWER.knight_dropped_anchor.sec;
      host.ring(here.x, here.y - 20, 56, 0xb9c8d8, 0.4);
    }

    if (spell.id === 'ember_strike' && has('warden_twice_told')) {
      const p = SPELL_POWER.warden_twice_told;
      this.throwSparks(at, this.nearest(at, p.range, p.targets, cast.targetId), Math.round(cast.amount * p.share), 0xff9b3d);
    }
    if (spell.id === 'briar_nova' && has('warden_thorn_garden')) {
      const p = SPELL_POWER.warden_thorn_garden;
      host.burn(here, p.radius, p.sec, Math.round(stats.power * p.mult), 'thorns');
    }
    if (spell.id === 'warmth_mend' && has('warden_slow_kettle')) this.soothe(SPELL_POWER.warden_slow_kettle.sec, SPELL_POWER.warden_slow_kettle.healPctPerSec);
    if (spell.id === 'starlight_lance' && cast.line && has('warden_long_goodbye')) {
      const { from, to, reach } = cast.line;
      const p = SPELL_POWER.warden_long_goodbye;
      this.later(p.delaySec, () => {
        host.beam(to, from);
        for (const mob of host.getFoes()) {
          if (pointToSegmentDistance(mob.x, mob.y - 26, from.x, from.y, to.x, to.y) <= reach) host.hit(mob, Math.round(cast.amount * p.share));
        }
      });
    }
    if (spell.id === 'cinder_dart' && has('pyro_matches')) {
      const p = SPELL_POWER.pyro_matches;
      this.throwSparks(here, this.nearest(at, p.range, p.targets, cast.targetId), Math.round(cast.amount * p.share), 0xffe07a);
    }
    if (spell.id === 'kindle_ring' && has('pyro_singed_nightcap')) {
      const p = SPELL_POWER.pyro_singed_nightcap;
      host.burn(at, p.radius, p.sec, Math.round(stats.power * p.mult), 'fire');
    }
    if (spell.id === 'phoenix_mortar' && has('pyro_egg_cosy')) {
      const p = SPELL_POWER.pyro_egg_cosy;
      for (let i = 0; i < p.bursts; i++) {
        const a = (i / p.bursts) * Math.PI * 2 - Math.PI / 2;
        const spot = { x: at.x + Math.cos(a) * p.spread, y: at.y + Math.sin(a) * p.spread * 0.8 };
        this.later(0.66 + i * 0.13, () => this.pulse(spot, p.radius, Math.round(cast.amount * p.share), 0xffa53d));
      }
    }
    if (spell.id === 'soothe_flame' && has('pyro_sensible_retreat')) {
      host.hero.hopCooldown = 0;
      this.pulse(here, SPELL_POWER.pyro_sensible_retreat.radius, Math.round(stats.power * SPELL_POWER.pyro_sensible_retreat.mult), 0xff9a3d);
    }
    if (spell.id === 'shield_bash' && has('knight_skillet')) {
      const p = SPELL_POWER.knight_skillet;
      this.throwSparks(at, this.nearest(at, p.range, p.targets, cast.targetId), Math.round(cast.amount * p.share), 0xd8dde6);
    }
    if (spell.id === 'thorn_whirlwind' && has('knight_spinning_top')) {
      const p = SPELL_POWER.knight_spinning_top;
      for (let i = 1; i <= p.spins; i++) this.later(i * p.everySec, () => this.pulse(host.hero, cast.radius, Math.round(cast.amount * p.share), 0x85f2a6));
    }
    if (spell.id === 'bastion_slam' && has('knight_welcome_mat')) {
      const p = SPELL_POWER.knight_welcome_mat;
      this.later(p.delaySec, () => this.pulse(here, cast.radius + p.extraRadius, Math.round(cast.amount * p.share), 0xffc857));
    }
    if (spell.id === 'hearth_rally' && has('knight_breadbasket')) {
      const p = SPELL_POWER.knight_breadbasket;
      const near = this.nearest(here, p.range, p.maxFoes).length;
      if (near > 0) host.heal(Math.round(stats.maxHp * p.perFoePct * near), '🥖 ');
    }

    if (spell.hotkey === '1' && stats.setPowers.has('night_watch')) {
      const p = SET_POWER.nightWatch;
      this.casts += 1;
      if (this.casts % p.everyCasts === 0) this.throwSparks(here, this.nearest(here, p.range, p.sparks), Math.round(stats.power * p.mult), 0xffd966);
    }
    if (stats.setPowers.has('amber_tidecaller')) {
      const p = SET_POWER.amberTidecaller;
      this.tideCasts += 1;
      if (this.tideCasts % p.everyCasts === 0) {
        host.beam({ x: here.x, y: here.y - 320 }, here);
        host.text(here.x, here.y - 118, '🌅 Tide-Beam!', '#ffd27a', true);
        host.heal(Math.round(stats.maxHp * p.healPct));
        this.pulse(here, p.radius, Math.round(stats.power * p.mult), 0xf4b542);
      }
    }
    if (spell.hotkey === '3' && stats.setPowers.has('sunday_best')) {
      this.woundUpSec = SET_POWER.sundayBest.sec;
      host.text(here.x, here.y - 112, '⚙️ Wound up!', '#ffd980');
    }
  }

  /** Takes seconds off the Ultimate, or off everything else. */
  private shave(sec: number, ultimate: boolean): void {
    const { cooldowns } = this.host.hero;
    for (const id of Object.keys(cooldowns)) if (this.host.isUltimate(id) === ultimate) cooldowns[id] = Math.max(0, (cooldowns[id] ?? 0) - sec);
  }

  /** A foe the hero has just beaten. */
  onKill(): void {
    const stats = this.host.getStats();
    if (!stats.runeSongs.has('long_night')) return;
    this.shave(SONG_POWER.longNight.shaveSec, false);
    this.host.heal(Math.max(1, Math.round(stats.maxHp * SONG_POWER.longNight.healPct)), '🌙 ');
  }

  /** Critical hit with spell 1 or 2, for the Lantern-Heart Shortblade. */
  onSiphon(mob: MobEntity, amount: number): void {
    const { host } = this;
    const stats = host.getStats();
    if (!stats.passives.has('lantern_siphon')) return;
    const p = EPIC_POWER.lanternSiphon;
    if (host.getHp() < stats.maxHp) host.heal(Math.max(1, Math.round(stats.maxHp * p.healPct)));
    else this.throwSparks(mob, this.nearest(mob, p.range, 1, mob.id), Math.round(amount * p.share), 0xffd27a);
  }

  private crack(mobId: string, at: Vec2): void {
    const p = EPIC_POWER.clackclawSnare;
    const now = this.cracks.get(mobId) ?? { hits: 0, openSec: 0 };
    if (now.openSec > 0) return;
    now.hits += 1;
    if (now.hits >= p.hits) {
      now.hits = 0;
      now.openSec = p.sec;
      this.host.ring(at.x, at.y - 24, 70, 0xffb37a, 0.4);
      this.host.text(at.x, at.y - 120, '🦀 CRACKED!', '#ffcf9a', true);
      this.host.sound('bell');
    }
    this.cracks.set(mobId, now);
  }

  /** A hop that went through an attack. */
  onDodged(): void {
    const { host } = this;
    const stats = host.getStats();
    if (stats.runeSongs.has('hold_the_door')) {
      host.ward(SONG_POWER.holdTheDoor.sec);
      host.text(host.hero.x, host.hero.y - 148, '🚪 Hold the door!', '#b8ffcf');
    }
    if (this.inkRestSec > 0 || !stats.passives.has('kraken_undertow')) return;
    const p = EPIC_POWER.krakenUndertow;
    this.inkRestSec = p.everySec;
    host.text(host.hero.x, host.hero.y - 136, '🐙 Ink tide!', '#b9c8ff', true);
    this.pulse(host.hero, p.radius, Math.round(stats.power * p.mult), 0x8a7cff);
    this.shave(p.ultimateSec, true);
  }

  getMoveSpeed(): number {
    return this.glideSec > 0 ? EPIC_POWER.harborlightGlide.speed : 0;
  }

  get isSureFooted(): boolean {
    return this.host.getStats().passives.has('harborlight_glide');
  }

  private get isInBeacon(): boolean {
    return this.beacon !== null && gap(this.beacon, this.host.hero) <= EPIC_POWER.kingsBeacon.radius;
  }

  /** A critical hit of the hero's own, not one of ours. */
  onCrit(mob: MobEntity, amount: number): void {
    const { host } = this;
    const stats = host.getStats();
    if (stats.passives.has('tideglass_surge')) {
      const surge = EPIC_POWER.tideglassSurge;
      this.glassCrits += 1;
      if (this.glassCrits % surge.everyCrits === 0) {
        const at = { x: mob.x, y: mob.y };
        this.later(0.08, () => {
          this.pulse(at, surge.radius, Math.round(amount * surge.share), 0x7ef5e3);
          host.sound('bell');
        });
      }
    }
    if (stats.runePairs.has('solar_prism')) this.throwSparks(mob, this.nearest(mob, PAIR_POWER.solarPrism.range, 1, mob.id), Math.round(amount * PAIR_POWER.solarPrism.share), 0xffe27a);
    if (stats.runePairs.has('lucky_chime') && ++this.chimes % PAIR_POWER.luckyChime.everyCrits === 0) {
      this.shave(PAIR_POWER.luckyChime.shaveSec, false);
      host.text(host.hero.x, host.hero.y - 130, '🍀 Ding!', '#ffe9a8');
      host.sound('bell');
    }
    if (!stats.setPowers.has('drowned_choir')) return;
    const p = SET_POWER.drownedChoir;
    this.crits += 1;
    if (this.crits % p.everyCrits !== 0) return;
    this.later(0.05, () => {
      host.sound('choir');
      host.text(host.hero.x, host.hero.y - 118, '🎶 Laaaa!', '#9be8ff', true);
      host.heal(Math.round(stats.maxHp * p.healPct));
      this.pulse(host.hero, p.radius, Math.round(stats.power * p.mult), 0x6fc8ff);
    });
  }

  onHop(): void {
    const stats = this.host.getStats();
    if (stats.passives.has('boarhide_ward')) this.chargeSec = EPIC_POWER.boarCharge.windowSec;
    if (stats.runeSongs.has('lamplighters_round')) {
      const p = SONG_POWER.lamplightersRound;
      const lamp = { x: this.host.hero.x, y: this.host.hero.y, leftSec: p.delaySec, radius: p.radius };
      this.lamps.push(lamp);
      this.later(p.delaySec, () => this.pulse(lamp, p.radius, Math.round(this.host.getStats().power * p.mult), 0xffc857));
    }
    if (stats.passives.has('harborlight_glide')) {
      this.glideSec = EPIC_POWER.harborlightGlide.sec;
      this.host.ring(this.host.hero.x, this.host.hero.y - 6, 60, 0xffd27a, 0.35);
    }
    if (stats.passives.has('mirehopper_leap')) this.pulse(this.host.hero, 125, Math.round(20 + stats.power * 1.15), 0x8fd14f);
    if (stats.setPowers.has('harbor_watch')) {
      this.wardSec = SET_POWER.harborWatch.sec;
      this.host.ring(this.host.hero.x, this.host.hero.y - 20, 52, 0x6bf0dd, 0.4);
    }
    if (stats.runePairs.has('trade_winds')) this.sailsSec = PAIR_POWER.tradeWinds.sec;
    if (!stats.runePairs.has('tidal_chime')) return;
    this.pulse(this.host.hero, PAIR_POWER.tidalChime.radius, Math.round(stats.power * PAIR_POWER.tidalChime.mult), 0x6ff5dd);
    this.host.sound('bell');
  }

  /** Share of a hit that gets through. Spends whatever ward is up. */
  takeWardedHit(rawAmount: number): number {
    const { host } = this;
    const stats = host.getStats();
    let prism = (stats.passives.has('lighthouse_prism') ? EPIC_POWER.lighthousePrism.takenMult : 1) * (stats.passives.has('boarhide_ward') ? EPIC_POWER.boarCharge.takenMult : 1);
    if (stats.runes.has('saltglass') && rawAmount < stats.maxHp * RUNE_POWER.saltglass.smallHit) prism *= RUNE_POWER.saltglass.takenMult;
    const stone = EPIC_POWER.stoneSkin;
    if (stats.passives.has('sunken_ward') && this.stoneRestSec <= 0 && rawAmount >= stats.maxHp * stone.smallHit) {
      this.stoneRestSec = stone.everySec;
      prism *= stone.takenMult;
      host.text(host.hero.x, host.hero.y - 130, '🪨 Shattered!', '#d8e2e0', true);
      host.sound('bell');
      this.pulse(host.hero, stone.radius, Math.round(stats.power * stone.mult), 0xb9c8c4);
    }
    if (this.anchorSec > 0) {
      const p = SPELL_POWER.knight_dropped_anchor;
      this.anchorSec = 0;
      prism *= p.takenMult;
      host.text(host.hero.x, host.hero.y - 112, '⚓ Held fast!', '#d3e2f2');
      this.throwSparks(host.hero, this.nearest(host.hero, 320, 20).filter((m) => m.aggroTimer > 0).slice(0, 1), Math.round(stats.power * p.mult), 0xb9c8d8);
    }
    if (this.wardSec <= 0) return prism;
    const p = SET_POWER.harborWatch;
    this.wardSec = 0;
    this.host.text(this.host.hero.x, this.host.hero.y - 112, '⚓ Warded!', '#6bf0dd');
    this.host.sound('bell');
    this.pulse(this.host.hero, p.radius, Math.round(this.host.getStats().power * p.mult), 0x6bf0dd);
    return p.takenMult * prism;
  }

  onHurt(): void {
    const stats = this.host.getStats();
    if (this.prismRestSec <= 0 && stats.passives.has('lighthouse_prism')) {
      const by = this.nearest(this.host.hero, 420, 20).find((m) => m.aggroTimer > 0);
      if (by) {
        this.prismRestSec = EPIC_POWER.lighthousePrism.everySec;
        this.host.beam({ x: this.host.hero.x, y: this.host.hero.y - 34 }, { x: by.x, y: by.y - 30 });
        this.host.hit(by, Math.round(stats.power * EPIC_POWER.lighthousePrism.mult));
      }
    }
    if (this.burnBackSec > 0 || !stats.runePairs.has('hot_stones')) return;
    this.burnBackSec = PAIR_POWER.hotStones.everySec;
    const attacker = this.nearest(this.host.hero, 320, 20).find((m) => m.aggroTimer > 0);
    if (attacker) this.throwSparks(this.host.hero, [attacker], Math.round(stats.power * PAIR_POWER.hotStones.mult), 0xff7847);
  }

  getFlaskMult(): number {
    return this.host.getStats().runePairs.has('still_water') ? PAIR_POWER.stillWaterHealMult : 1;
  }

  onFlask(): void {
    const { host } = this;
    if (!host.getStats().setPowers.has('honey_thief')) return;
    const p = SET_POWER.honeyThief;
    this.soothe(p.healSec, p.healPctPerSec);
    host.ring(host.hero.x, host.hero.y - 8, p.radius, 0xffc23d, 0.6);
    host.text(host.hero.x, host.hero.y - 118, '🍯 Sticky!', '#ffd25c', true);
    host.sound('honey');
    for (const mob of host.getFoes()) {
      if (!mob.isElite && !mob.isDummy && gap(mob, host.hero) <= p.radius) mob.staggerTimer = Math.max(mob.staggerTimer ?? 0, p.stuckSec);
    }
  }

  /** Share on top of every hit, before armor. */
  getDamageMult(mob: MobEntity): number {
    const { runes } = this.host.getStats();
    const big = mob.isElite || mob.wildRank === 'champion' || mob.wildRank === 'named';
    return (
      (runes.has('sun_amber') && mob.hp >= mob.maxHp ? RUNE_POWER.sunAmberFirstHit : 1) *
      (big && this.host.getStats().runePairs.has('hunters_eye') ? PAIR_POWER.huntersEyeMult : 1) *
      ((this.cracks.get(mob.id)?.openSec ?? 0) > 0 ? EPIC_POWER.clackclawSnare.mult : 1) *
      (this.isInBeacon ? EPIC_POWER.kingsBeacon.mult : 1)
    );
  }

  private stepCracks(dt: number, g: Graphics): void {
    if (this.cracks.size === 0) return;
    const foes = new Map(this.host.getFoes().map((m) => [m.id, m]));
    for (const [id, c] of this.cracks) {
      const mob = foes.get(id);
      if (!mob) {
        this.cracks.delete(id);
        continue;
      }
      c.openSec = Math.max(0, c.openSec - dt);
      // One mark for each hit, and a broken ring while it is open
      for (let i = 0; i < c.hits; i++) g.circle(mob.x - 12 + i * 24, mob.y + 20, 5).fill({ color: 0xffb37a }).stroke({ color: 0x2a1a10, width: 2 });
      if (c.openSec > 0) for (let i = 0; i < 4; i++) g.moveTo(mob.x + Math.cos(i * 1.57) * 40, mob.y + 4 + Math.sin(i * 1.57) * 17).arc(mob.x, mob.y + 4, 40, i * 1.57, i * 1.57 + 0.9).stroke({ color: 0xffb37a, width: 4, alpha: Math.min(0.9, c.openSec) });
    }
  }

  /** Everything that depends on how the hero moves, and what shows on them. */
  private stepFeet(dt: number, g: Graphics): void {
    const { host } = this;
    const { hero } = host;
    const stats = host.getStats();
    const moved = this.last ? gap(this.last, hero) : 0;
    this.last = { x: hero.x, y: hero.y };
    this.stillSec = moved > 0.3 ? 0 : this.stillSec + dt;
    if (stats.runeSongs.has('high_water')) {
      // A step to cast is fine, standing about is not
      this.movingSec = this.stillSec > 0.5 ? 0 : Math.min(SONG_POWER.highWater.moveSec, this.movingSec + (moved > 0.3 ? dt : 0));
      const share = this.movingSec / SONG_POWER.highWater.moveSec;
      if (share > 0.05) g.arc(hero.x, hero.y + 4, 30, -Math.PI / 2, -Math.PI / 2 + share * Math.PI * 2).stroke({ color: 0x6fc8ff, width: share >= 1 ? 5 : 3, alpha: share >= 1 ? 0.9 : 0.5 });
    } else this.movingSec = 0;

    if (this.coalsSec > 0) {
      const p = SPELL_POWER.pyro_hot_coals;
      this.coalsSec -= dt;
      if (!this.lastPrint || gap(this.lastPrint, hero) >= p.everyPx) {
        this.lastPrint = { x: hero.x, y: hero.y };
        host.burn(this.lastPrint, p.radius, p.burnSec, Math.round(stats.power * p.mult), 'fire');
      }
    }
    if (this.sailsSec > 0) {
      this.sailsSec -= dt;
      for (const id of Object.keys(hero.cooldowns)) if (!host.isUltimate(id)) hero.cooldowns[id] = Math.max(0, (hero.cooldowns[id] ?? 0) - dt * PAIR_POWER.tradeWinds.extraRecharge);
      for (const side of [-1, 1]) g.moveTo(hero.x + side * 24, hero.y - 4).quadraticCurveTo(hero.x + side * 40, hero.y - 22, hero.x + side * 24, hero.y - 42).stroke({ color: 0xbfe9f5, width: 3, alpha: Math.min(0.8, this.sailsSec) });
    }
    if (this.chargeSec > 0) g.ellipse(hero.x, hero.y + 2, 30, 12).stroke({ color: 0xffb37a, width: 3, alpha: 0.8 });
    if (this.anchorSec > 0) g.ellipse(hero.x, hero.y - 30, 32, 44).stroke({ color: 0xb9c8d8, width: 3.5, alpha: 0.85 });
    if (this.stoneRestSec <= 0 && stats.passives.has('sunken_ward')) g.ellipse(hero.x, hero.y - 30, 30, 43).stroke({ color: 0xa9b8b2, width: 2.5, alpha: 0.55 });

    for (const lamp of this.lamps) {
      lamp.leftSec -= dt;
      const swell = 1 + Math.max(0, 0.4 - lamp.leftSec);
      if (lamp.on) {
        lamp.x = lamp.on.x;
        lamp.y = lamp.on.y;
      }
      const top = lamp.y - (lamp.on ? 66 : 10);
      g.circle(lamp.x, lamp.y, lamp.radius).stroke({ color: 0xffd57a, width: 2, alpha: 0.3 });
      g.circle(lamp.x, top, 15 * swell).fill({ color: 0xffc857, alpha: 0.35 });
      g.roundRect(lamp.x - 6, top - 8, 12, 16, 3).fill({ color: 0xffe9a8 }).stroke({ color: 0x2a1a10, width: 2 });
    }
    this.lamps = this.lamps.filter((l) => l.leftSec > 0);
  }

  private stepBeacon(dt: number, g: Graphics): void {
    const { beacon } = this;
    if (!beacon) return;
    beacon.leftSec -= dt;
    if (beacon.leftSec <= 0) {
      this.beacon = null;
      return;
    }
    const fade = Math.min(1, beacon.leftSec);
    const r = EPIC_POWER.kingsBeacon.radius;
    const isIn = this.isInBeacon;
    g.circle(beacon.x, beacon.y, r).fill({ color: 0xffe27a, alpha: (isIn ? 0.15 : 0.08) * fade }).stroke({ color: 0xffe9a8, width: 3, alpha: (isIn ? 0.9 : 0.45) * fade });
    g.poly([beacon.x - 11, beacon.y + 4, beacon.x - 7, beacon.y - 54, beacon.x + 7, beacon.y - 54, beacon.x + 11, beacon.y + 4]).fill({ color: 0xf3e3bf, alpha: fade }).stroke({ color: 0x2a1a10, width: 2.5, alpha: fade });
    g.circle(beacon.x, beacon.y - 62, 20).fill({ color: 0xffe27a, alpha: 0.35 * fade }).circle(beacon.x, beacon.y - 62, 9).fill({ color: 0xfff6d8, alpha: fade }).stroke({ color: 0xb5722a, width: 2, alpha: fade });
    if (!isIn) return;
    const { cooldowns } = this.host.hero;
    for (const id of Object.keys(cooldowns)) if (!this.host.isUltimate(id)) cooldowns[id] = Math.max(0, (cooldowns[id] ?? 0) - dt * EPIC_POWER.kingsBeacon.extraRecharge);
  }

  /** Call once a frame, after the hazard layer is cleared. */
  step(dt: number, g: Graphics): void {
    const { host } = this;
    this.burnBackSec = Math.max(0, this.burnBackSec - dt);
    this.wardSec = Math.max(0, this.wardSec - dt);
    this.glideSec = Math.max(0, this.glideSec - dt);
    this.prismRestSec = Math.max(0, this.prismRestSec - dt);
    this.inkRestSec = Math.max(0, this.inkRestSec - dt);
    this.chargeSec = Math.max(0, this.chargeSec - dt);
    this.stoneRestSec = Math.max(0, this.stoneRestSec - dt);
    this.anchorSec = Math.max(0, this.anchorSec - dt);
    this.stepFeet(dt, g);
    this.stepCracks(dt, g);
    this.stepBeacon(dt, g);
    if (this.wardSec > 0) g.ellipse(host.hero.x, host.hero.y - 30, 34, 46).stroke({ color: 0x6bf0dd, width: 3, alpha: Math.min(0.8, this.wardSec) });

    if (host.getStats().passives.has('tideglass_haste')) {
      const cooldowns = host.hero.cooldowns;
      for (const id of Object.keys(cooldowns)) if (host.isFifthSpell(id)) cooldowns[id] = Math.max(0, (cooldowns[id] ?? 0) - dt * 0.15);
    }
    if (this.woundUpSec > 0) {
      this.woundUpSec -= dt;
      const cooldowns = host.hero.cooldowns;
      for (const id of Object.keys(cooldowns)) {
        if (!host.isUltimate(id)) cooldowns[id] = Math.max(0, (cooldowns[id] ?? 0) - dt * SET_POWER.sundayBest.extraRecharge);
      }
    }

    if (this.soothing) {
      this.soothing.secLeft -= dt;
      this.soothing.tickIn -= dt;
      if (this.soothing.tickIn <= 0) {
        this.soothing.tickIn += 1;
        host.heal(Math.round(host.getStats().maxHp * this.soothing.pctPerSec));
      }
      if (this.soothing.secLeft <= 0) this.soothing = null;
    }

    for (const wait of this.queue) wait.inSec -= dt;
    const due = this.queue.filter((w) => w.inSec <= 0);
    this.queue = this.queue.filter((w) => w.inSec > 0);
    for (const w of due) w.run();

    const landed: Spark[] = [];
    for (const s of this.sparks) {
      s.age += dt;
      if (s.age >= SPARK_SEC) landed.push(s);
      const t = Math.min(1, s.age / SPARK_SEC);
      const x = s.from.x + (s.mob.x - s.from.x) * t;
      const y = s.from.y - 40 + (s.mob.y - 30 - (s.from.y - 40)) * t - Math.sin(t * Math.PI) * 26;
      g.circle(x, y, 13).fill({ color: s.color, alpha: 0.35 });
      g.circle(x, y, 6.5).fill({ color: 0xfff3c9 }).stroke({ color: s.color, width: 2 });
    }
    this.sparks = this.sparks.filter((s) => s.age < SPARK_SEC);
    for (const s of landed) if (s.mob.alive) host.hit(s.mob, s.amount);
  }
}
