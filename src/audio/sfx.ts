/// <reference types="vite/client" />
import type { HitLevel } from '../sim/combatFeel';
import type { ItemRarity, SpellId, TeaId } from '../sim/types';
import { loadAudioSettings, toGain, type AudioSettings } from './audioSettings';
import { MusicPlayer } from './music';
import { CALL_GAP_SEC, pickCall, STEPS, type Ground, type Place } from './placeSounds';
import { pickMusic, type MusicScene } from './score';

// Warm D-major pentatonic scale frequencies
const PENTATONIC = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];

/** Closer together than this, two identical tones are heard as one. */
const SAME_TONE_GAP_SEC = 0.045;

class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings = loadAudioSettings();
  private mixer: Record<'overall' | 'effects' | 'music' | 'duck', GainNode> | null = null;
  private music: MusicPlayer | null = null;
  private musicTimer: ReturnType<typeof setInterval> | undefined;
  private activeRattleStop: (() => void) | null = null;
  private ambientReady = false;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;
  private fireGain: GainNode | null = null;

  private ensureContext(): AudioContext | null {
    if (this.settings.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      const ctx = new AudioCtx();
      const overall = ctx.createGain();
      const effects = ctx.createGain();
      const music = ctx.createGain();
      const duck = ctx.createGain();
      overall.connect(ctx.destination);
      effects.connect(overall);
      music.connect(duck);
      duck.connect(overall);
      this.ctx = ctx;
      this.mixer = { overall, effects, music, duck };
      this.applyVolumes(0);
      this.music = new MusicPlayer(ctx, music);
      this.musicTimer = setInterval(() => ctx.state === 'running' && this.music?.schedule(), 100);
    }
    if (this.ctx.state === 'suspended' && !document.hidden) {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private get effectsOut(): AudioNode {
    return this.mixer!.effects;
  }

  private applyVolumes(glideSec = 0.03): void {
    if (!this.ctx || !this.mixer) return;
    const { overall, music, effects, muted } = this.settings;
    for (const [node, gain] of [
      [this.mixer.overall, muted ? 0 : toGain(overall)],
      [this.mixer.music, toGain(music)],
      [this.mixer.effects, toGain(effects)],
    ] as const) {
      if (glideSec > 0) node.gain.setTargetAtTime(gain, this.ctx.currentTime, glideSec);
      else node.gain.value = gain;
    }
  }

  public setVolumes(settings: AudioSettings): void {
    this.settings = settings;
    if (settings.muted) this.stopMarcusRattle();
    this.applyVolumes();
  }

  /** Browsers keep a page silent until the player clicks or presses a key: call this when they do. */
  public unlock(): void {
    this.ensureContext();
  }

  /** The game stops while its tab is hidden, so the sound does too. */
  public setPaused(paused: boolean): void {
    if (paused) void this.ctx?.suspend();
    else if (this.ctx) this.ensureContext();
  }

  public updateMusic(scene: Omit<MusicScene, 'playing'>): void {
    this.music?.setCue(pickMusic({ ...scene, playing: this.music.playing }));
  }

  /** Dips the music for a moment so a warning can be heard over it. */
  private duckMusic(sec: number): void {
    if (!this.ctx || !this.mixer) return;
    const { gain } = this.mixer.duck;
    const now = this.ctx.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0.4, now, 0.03);
    gain.setTargetAtTime(1, now + sec, 0.25);
  }

  public dispose(): void {
    clearInterval(this.musicTimer);
    void this.ctx?.close();
    this.ctx = null;
    this.music = null;
  }

  /** Lazily initializes subtle procedural campfire crackle + soft forest wind/rain ambient beds. */
  public updateAmbient(distToCampfire: number, activeTea: TeaId, inDungeon = false, place?: Place): void {
    if (this.settings.muted || !this.ctx || this.ctx.state !== 'running') return;
    if (!this.ambientReady) {
      this.ambientReady = true;
      const ctx = this.ctx;
      const sr = ctx.sampleRate;

      // 4-second looping pink-ish noise buffer for wind/rain
      const len = sr * 4;
      const windBuf = ctx.createBuffer(1, len, sr);
      const wData = windBuf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.95 * b2 + white * 0.048;
        wData[i] = (b0 + b1 + b2) * 0.4;
      }

      const windSrc = ctx.createBufferSource();
      windSrc.buffer = windBuf;
      windSrc.loop = true;

      const windFilter = ctx.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 520;

      const windGain = ctx.createGain();
      windGain.gain.value = 0.0001;

      windSrc.connect(windFilter);
      windFilter.connect(windGain);
      windGain.connect(this.effectsOut);
      windSrc.start();

      // 3-second looping soft campfire crackle buffer
      const fireLen = sr * 3;
      const fireBuf = ctx.createBuffer(1, fireLen, sr);
      const fData = fireBuf.getChannelData(0);
      let rumble = 0;
      for (let i = 0; i < fireLen; i++) {
        const w = Math.random() * 2 - 1;
        rumble = rumble * 0.97 + w * 0.03;
        const crackle = Math.random() < 0.0014 ? (Math.random() * 2 - 1) * 0.85 : 0;
        fData[i] = rumble * 0.8 + crackle;
      }

      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = fireBuf;
      fireSrc.loop = true;

      const fireFilter = ctx.createBiquadFilter();
      fireFilter.type = 'bandpass';
      fireFilter.frequency.value = 950;
      fireFilter.Q.value = 0.7;

      const fireGain = ctx.createGain();
      fireGain.gain.value = 0.0001;

      fireSrc.connect(fireFilter);
      fireFilter.connect(fireGain);
      fireGain.connect(this.effectsOut);
      fireSrc.start();

      this.windGain = windGain;
      this.windFilter = windFilter;
      this.fireGain = fireGain;
    }

    if (!this.windGain || !this.windFilter || !this.fireGain) return;
    const now = this.ctx.currentTime;
    const isRain = !inDungeon && activeTea === 'misty_mint';
    // On the coast the wind comes and goes as waves do
    const swell = place?.act === 3 && !place.isInside && !place.isHome && !isRain ? 0.5 + 0.5 * Math.sin((now * Math.PI * 2) / 8.5) : null;
    const targetWindGain = inDungeon ? 0.024 : isRain ? 0.052 : swell !== null ? 0.016 + swell * 0.04 : 0.018;
    const targetWindFreq = inDungeon ? 240 : isRain ? 1450 : swell !== null ? 420 + swell * 760 : 480;
    const campFactor = inDungeon ? 0 : Math.max(0, 1 - distToCampfire / 520);
    const targetFireGain = inDungeon ? 0.001 : 0.002 + campFactor * 0.055;

    this.windGain.gain.setTargetAtTime(targetWindGain, now, 0.35);
    this.windFilter.frequency.setTargetAtTime(targetWindFreq, now, 0.35);
    this.fireGain.gain.setTargetAtTime(targetFireGain, now, 0.25);

    if (!place || now < this.nextCallAt) return;
    if (this.nextCallAt > 0) {
      for (const n of pickCall(place, Math.random)) this.playNote(n.freq, n.sec, n.wave, n.volume, n.endFreq, now + n.at);
    }
    this.nextCallAt = now + CALL_GAP_SEC[0] + Math.random() * (CALL_GAP_SEC[1] - CALL_GAP_SEC[0]);
  }

  private nextCallAt = 0;

  public playStep(ground: Ground): void {
    const { freq, endFreq, sec, volume } = STEPS[ground];
    this.playNoise(freq * (0.85 + Math.random() * 0.3), sec, volume, { endFreq, q: 0.8 });
  }

  /** A spell landing on somebody: a tap, a hit, a whack or a thump. A critical also cracks. */
  public playHit(isCrit: boolean, level: HitLevel): void {
    const [freq, sec, volume] = [[1150, 0.045, 0.035], [820, 0.07, 0.065], [640, 0.11, 0.1], [480, 0.18, 0.15]][level];
    this.playNoise(freq, sec, volume, { endFreq: 190 - level * 25, q: 0.6 });
    if (level >= 2) this.playTone(level === 3 ? 120 : 165, level === 3 ? 0.2 : 0.1, 'triangle', level === 3 ? 0.13 : 0.065, level === 3 ? 46 : 80);
    if (isCrit) this.playNoise(2300, 0.04, 0.04, { endFreq: 1300, q: 0.9 });
  }

  /** A puff, and something small is gone. Bigger foes go with a thump. */
  public playFoeFall(isBig: boolean): void {
    this.playNoise(isBig ? 620 : 980, isBig ? 0.5 : 0.24, isBig ? 0.16 : 0.07, { endFreq: 130, q: 0.5 });
    this.playTone(isBig ? 130 : 260, isBig ? 0.4 : 0.14, 'triangle', isBig ? 0.13 : 0.05, isBig ? 48 : 105);
  }

  public playWatering(): void {
    for (let i = 0; i < 5; i += 1) this.playNoise(2100 + Math.random() * 1400, 0.1, 0.022, { q: 1.6, delay: i * 0.07 });
    this.playTone(700, 0.09, 'sine', 0.025, 1150);
  }

  public playPlanting(): void {
    this.playNoise(520, 0.12, 0.08, { endFreq: 200, q: 0.7 });
    this.playNoise(700, 0.1, 0.05, { endFreq: 260, q: 0.7, delay: 0.13 });
  }

  /** A page turning, for books, maps and windows. */
  public playPage(): void {
    this.playNoise(2600, 0.13, 0.02, { endFreq: 4300, q: 0.7 });
    this.playNoise(3600, 0.08, 0.014, { endFreq: 1900, q: 0.7, delay: 0.1 });
  }

  public playLanternIgnite(): void {
    this.playTone(587.33, 0.14, 'sine', 0.055, 880);
  }

  /** A cushion giving way. */
  public playSit(): void {
    this.playTone(150, 0.18, 'triangle', 0.13, 78);
    this.playTone(310, 0.12, 'sine', 0.03, 190);
  }

  public playLampOut(): void {
    this.playTone(740, 0.16, 'sine', 0.05, 392);
  }

  /** Whatever is in there, there are several of it. */
  public playShake(): void {
    [0, 90, 190, 300].forEach((ms, i) => setTimeout(() => this.playTone(210 + (i % 2) * 90 + i * 7, 0.07, 'triangle', 0.13 - i * 0.02, 120), ms));
  }

  public playWaystoneLight(): void {
    this.playChimeArpeggio([0, 2, 4, 6, 8], 0.075, 0.08);
  }

  public playGateUnseal(): void {
    this.playTone(110, 0.5, 'triangle', 0.12, 74);
    this.playChimeArpeggio([0, 3, 5, 7, 8], 0.09, 0.085);
  }

  /** One toll of a big, far-off bell: slow-decaying inharmonic partials behind a muffling filter. */
  public playDistantBell(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const muffle = ctx.createBiquadFilter();
    muffle.type = 'lowpass';
    muffle.frequency.value = 900;
    muffle.connect(this.effectsOut);
    // [frequency ratio, loudness, decay seconds]; the 1.2 minor-third partial is what reads as "bell"
    for (const [ratio, loudness, decay] of [[0.5, 0.1, 4.2], [1, 0.13, 3.4], [1.2, 0.07, 2.6], [1.5, 0.05, 2], [2, 0.05, 1.5], [2.67, 0.03, 0.9]]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 146.83 * ratio;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(loudness, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);
      osc.connect(gain);
      gain.connect(muffle);
      osc.start(now);
      osc.stop(now + decay + 0.05);
    }
  }

  public playFlaskSip(): void {
    this.playTone(340, 0.12, 'sine', 0.075, 580);
    this.playChimeArpeggio([2, 5, 7], 0.05, 0.065);
  }

  public playPortalEnter(): void {
    this.playTone(220, 0.28, 'sine', 0.085, 520);
    this.playChimeArpeggio([0, 4, 7], 0.065, 0.07);
  }

  public playGambleRoll(): void {
    this.playChimeArpeggio([1, 3, 5, 7], 0.05, 0.075);
  }

  /** Crisp golden chime for Perfect Hop (Space dodge inside a boss telegraph's final 0.48s). */
  public playPerfectHop(): void {
    this.playTone(620, 0.12, 'triangle', 0.095, 1180);
    this.playChimeArpeggio([5, 7, 9], 0.04, 0.075);
  }

  /** Reactive class proc ignite cue (Lantern Resonance / Pyre Surge / Briar Retaliate). */
  public playProcIgnite(): void {
    this.playTone(440, 0.14, 'sine', 0.085, 740);
    this.playChimeArpeggio([4, 7, 11], 0.045, 0.07);
  }

  /** Escalating warm chord on 3+ rapid multi-kill Momentum streak. */
  public playMomentumChord(streak: number): void {
    const shift = Math.min(4, Math.max(0, streak - 3));
    this.playChimeArpeggio([0 + shift, 2 + shift, 4 + shift, 7 + shift], 0.04, 0.065);
  }

  /** Deep resonant forge-gong when a Chase Epic drops on the ground! */
  public playEpicDropGong(): void {
    this.playTone(138, 0.65, 'triangle', 0.16, 118);
    this.playTone(276, 0.48, 'sine', 0.11, 268);
    this.playChimeArpeggio([4, 7, 11, 14], 0.055, 0.09);
  }

  public stopMarcusRattle(): void {
    if (this.activeRattleStop) {
      this.activeRattleStop();
      this.activeRattleStop = null;
    }
  }

  /**
   * OBNOXIOUSLY LOUD ENRAGE RATTLE for Marcus De Rattlesnake!
   * Multi-layered dry percussive rattle clicks (26Hz -> 46Hz accelerating) + metallic buzz + compressor.
   */
  public playMarcusEnrageRattle(durationSec = 3.0): void {
    this.stopMarcusRattle();
    const ctx = this.ensureContext();
    if (!ctx) return;
    this.duckMusic(durationSec);

    const now = ctx.currentTime;
    const sampleRate = ctx.sampleRate;
    const totalSamples = Math.floor(sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
    const data = buffer.getChannelData(0);

    // Synthesize crisp accelerating dry keratin rattle pulses (26Hz -> 46Hz)
    let phase = 0;
    for (let i = 0; i < totalSamples; i++) {
      const t = i / sampleRate;
      const progress = t / durationSec;
      const clickHz = 26 + progress * 22;
      phase += (clickHz / sampleRate) * Math.PI * 2;

      // Sharp percussive envelope per rattle shake + harsh click transient
      const pulse = Math.pow(Math.max(0, Math.sin(phase)), 3.2);
      const secondaryClack = Math.pow(Math.max(0, Math.sin(phase * 2.0 + 0.7)), 5.0) * 0.65;
      const white = Math.random() * 2 - 1;
      const ramp = 0.72 + progress * 0.55;
      data[i] = white * (pulse + secondaryClack) * ramp;
    }

    const noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = buffer;

    // Resonant dry rattle EQ: bright hollow rattle shell + biting presence
    const bandpass = ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.setValueAtTime(3400, now);
    bandpass.frequency.linearRampToValueAtTime(4800, now + durationSec);
    bandpass.Q.setValueAtTime(1.4, now);

    const highBoost = ctx.createBiquadFilter();
    highBoost.type = 'highshelf';
    highBoost.frequency.setValueAtTime(4500, now);
    highBoost.gain.setValueAtTime(10, now);

    // Harsh angry buzz undertone that escalates like an enrage warning
    const buzzOsc = ctx.createOscillator();
    buzzOsc.type = 'sawtooth';
    buzzOsc.frequency.setValueAtTime(112, now);
    buzzOsc.frequency.exponentialRampToValueAtTime(195, now + durationSec);

    const buzzGain = ctx.createGain();
    buzzGain.gain.setValueAtTime(0.08, now);
    buzzGain.gain.linearRampToValueAtTime(0.2, now + durationSec * 0.92);
    buzzGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    // Obnoxiously loud master gain (intentionally 6x louder than chill chimes!)
    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.42, now);
    masterGain.gain.linearRampToValueAtTime(0.72, now + durationSec * 0.93);
    masterGain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.setValueAtTime(-10, now);
    compressor.ratio.setValueAtTime(6, now);

    noiseSrc.connect(bandpass);
    bandpass.connect(highBoost);
    highBoost.connect(masterGain);

    buzzOsc.connect(buzzGain);
    buzzGain.connect(compressor);
    masterGain.connect(compressor);
    compressor.connect(this.effectsOut);

    noiseSrc.start(now);
    buzzOsc.start(now);
    noiseSrc.stop(now + durationSec + 0.04);
    buzzOsc.stop(now + durationSec + 0.04);

    this.activeRattleStop = () => {
      try {
        noiseSrc.stop();
        buzzOsc.stop();
        masterGain.disconnect();
        buzzGain.disconnect();
      } catch {
        // Already ended
      }
    };
  }

  public playRattleSlamImpact(): void {
    this.playNoise(480, 0.34, 0.15, { endFreq: 80, q: 0.5 });
    this.playTone(130, 0.34, 'sawtooth', 0.24, 42);
    this.playTone(88, 0.4, 'triangle', 0.22, 34);
  }

  /** Deep chesty roar that rolls off into a growl. */
  public playBearRoar(): void {
    this.playTone(118, 1.1, 'sawtooth', 0.2, 62);
    this.playTone(83, 1.3, 'triangle', 0.26, 44);
    this.playTone(171, 0.6, 'sawtooth', 0.08, 88);
  }

  /** Wobbly splat for bounces, splits and popped slimelings; higher pitch for smaller blobs. */
  public playSquelch(pitch = 1): void {
    this.playTone(190 * pitch, 0.16, 'sine', 0.2, 62 * pitch);
    this.playTone(74 * pitch, 0.24, 'triangle', 0.16, 132 * pitch);
  }

  /** Short warning huff before he runs. */
  public playBearHuff(): void {
    this.playTone(96, 0.34, 'sawtooth', 0.15, 70);
  }

  /** Low rumble of digging, then a throaty snarl. */
  public playBadgerSnarl(): void {
    this.playTone(58, 0.9, 'triangle', 0.24, 40);
    this.playTone(165, 0.5, 'sawtooth', 0.12, 92);
    this.playTone(212, 0.34, 'sawtooth', 0.08, 120);
  }

  /** A pelican with rank: one long, wobbling honk. */
  public playHonk(): void {
    this.playTone(196, 0.16, 'sawtooth', 0.13, 262);
    setTimeout(() => this.playTone(247, 0.42, 'sawtooth', 0.14, 131), 140);
    this.playTone(98, 0.5, 'triangle', 0.14, 66);
  }

  /** A great deal of air going the wrong way. */
  public playInhale(): void {
    this.playTone(82, 1.5, 'sawtooth', 0.09, 330);
    this.playTone(123, 1.5, 'triangle', 0.1, 494);
  }

  public playHiccup(): void {
    this.playTone(330, 0.09, 'triangle', 0.17, 880);
  }

  /** Two low notes over the water. */
  public playFoghorn(): void {
    this.playTone(110, 1.5, 'triangle', 0.15, 108);
    this.playTone(82.41, 1.9, 'sawtooth', 0.045, 81);
  }

  /** Three quick rising squeaks: a thief pleased with itself. */
  public playGiggle(): void {
    this.playTone(620, 0.1, 'triangle', 0.13, 820);
    setTimeout(() => this.playTone(700, 0.1, 'triangle', 0.12, 930), 110);
    setTimeout(() => this.playTone(780, 0.14, 'triangle', 0.11, 1080), 220);
  }

  /** A furious little squeak, twice. */
  public playSqueak(): void {
    this.playTone(1320, 0.12, 'triangle', 0.13, 1760);
    setTimeout(() => this.playTone(1480, 0.2, 'triangle', 0.14, 980), 130);
  }

  /** A pane of glass coming apart. */
  public playGlassTinkle(): void {
    this.playTone(2100, 0.1, 'triangle', 0.07, 2600);
    setTimeout(() => this.playTone(2780, 0.14, 'triangle', 0.06, 2300), 60);
  }

  /** A puzzle plate going down: each has its own note, so an order can be learned by ear. */
  public playPlateNote(plate: number): void {
    this.playChimeArpeggio([plate * 2], 0.01, 0.1);
  }

  /** The wrong plate. Nobody minds. */
  public playPlateFlop(): void {
    this.playTone(300, 0.16, 'triangle', 0.09, 210);
    setTimeout(() => this.playTone(220, 0.24, 'triangle', 0.09, 140), 130);
  }

  /** A ring of keys changing hands. */
  public playKeyJingle(): void {
    for (const [i, hz] of [1760, 2350, 1980, 2640].entries()) setTimeout(() => this.playTone(hz, 0.09, 'triangle', 0.06, hz * 1.06), i * 65);
  }

  /** A heavy anchor meeting stone. */
  public playAnchorClang(): void {
    this.playTone(196, 0.3, 'square', 0.07, 150);
    this.playTone(620, 0.22, 'triangle', 0.1, 480);
  }

  public playPoisonHiss(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * 0.18);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(2800, now);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.effectsOut);
    src.start(now);
  }

  public playTeaBrew(): void {
    this.playChimeArpeggio([0, 2, 5, 7], 0.07, 0.07);
  }

  public playChestOpen(): void {
    this.playChimeArpeggio([1, 3, 5, 6, 8], 0.055, 0.075);
  }

  /** Something inside wants out. */
  public playChestKnock(strength: number): void {
    this.playTone(150 + strength * 50, 0.07, 'triangle', 0.07 * strength, 90);
    setTimeout(() => this.playTone(240, 0.04, 'triangle', 0.04 * strength, 170), 34);
  }

  public playLidPop(royal: boolean): void {
    this.playTone(210, 0.16, 'triangle', 0.1, 520);
    setTimeout(() => this.playChimeArpeggio(royal ? [0, 2, 4, 6, 8, 10] : [1, 3, 5], 0.06, 0.08), 90);
  }

  public playMimicSnap(): void {
    this.playTone(520, 0.05, 'square', 0.06, 120);
    setTimeout(() => this.playTone(170, 0.2, 'sawtooth', 0.07, 70), 60);
  }

  public playDig(): void {
    this.playTone(130 + Math.random() * 50, 0.09, 'triangle', 0.08, 70);
  }

  /** A short chord, as sung by people who drowned quite some time ago. */
  public playChoir(): void {
    for (const hz of [392, 493.88, 587.33]) this.playTone(hz, 0.7, 'sine', 0.045, hz * 1.005);
  }

  /** A float landing on the water. */
  public playWaterPlop(): void {
    this.playTone(520, 0.1, 'sine', 0.07, 240);
    setTimeout(() => this.playTone(310, 0.14, 'sine', 0.05, 430), 70);
  }

  /** The float goes under: two quick tugs, easy to hear with eyes elsewhere. */
  public playFishBite(): void {
    this.playTone(660, 0.09, 'triangle', 0.13, 880);
    setTimeout(() => this.playTone(780, 0.12, 'triangle', 0.13, 1040), 110);
  }

  public playFishCaught(): void {
    this.playTone(240, 0.16, 'sine', 0.09, 620);
    this.playChimeArpeggio([2, 4, 6], 0.07, 0.065);
  }

  /** A ladle against the pot, and a bowl set down. */
  public playMealServed(): void {
    this.playTone(1180, 0.1, 'triangle', 0.06, 1120);
    setTimeout(() => this.playTone(980, 0.12, 'triangle', 0.06, 930), 130);
    setTimeout(() => this.playChimeArpeggio([0, 2, 4], 0.09, 0.06), 280);
  }

  /** Two soft notes: something to read, nothing to worry about. */
  public playHint(): void {
    this.playChimeArpeggio([3, 5], 0.09, 0.035);
  }

  public playHerbPick(): void {
    this.playTone(440, 0.11, 'sine', 0.06, 659.25);
  }

  public playHearthstone(): void {
    this.playChimeArpeggio([0, 4, 6, 8], 0.08, 0.075);
  }

  public playTargetSelect(): void {
    this.playTone(493.88, 0.08, 'triangle', 0.055, 587.33);
  }

  public playHop(): void {
    this.playNoise(600, 0.16, 0.05, { endFreq: 1700, q: 0.9 });
    this.playTone(220, 0.1, 'sine', 0.06, 350);
  }

  public playEquip(): void {
    this.playChimeArpeggio([1, 4], 0.045, 0.06);
  }

  public playSalvage(): void {
    this.playChimeArpeggio([5, 3, 1], 0.04, 0.05);
  }

  public playEnchant(): void {
    this.playChimeArpeggio([0, 3, 5, 8], 0.06, 0.07);
  }

  public playTelegraphWarn(): void {
    this.playTone(185, 0.24, 'sine', 0.055, 145);
    this.duckMusic(0.3);
  }

  /** From a nibble to a blow that takes a good part of the health. */
  public playHeroHurt(level: HitLevel): void {
    const [freq, sec, volume] = [[620, 0.07, 0.05], [420, 0.13, 0.1], [340, 0.18, 0.14], [260, 0.3, 0.19]][level];
    this.playNoise(freq, sec, volume, { endFreq: 150 - level * 20, q: 0.6 });
    if (level > 0) this.playTone(160 - level * 20, 0.1 + level * 0.07, 'triangle', 0.045 + level * 0.035, 92 - level * 16);
  }

  public playLootDrop(rarity: ItemRarity): void {
    switch (rarity) {
      case 'common':
        this.playTone(369.99, 0.09, 'triangle', 0.045, 440);
        break;
      case 'uncommon':
        this.playChimeArpeggio([2, 4], 0.055, 0.06);
        break;
      case 'rare':
        this.playChimeArpeggio([2, 4, 6], 0.065, 0.075);
        break;
      case 'epic':
        this.playChimeArpeggio([0, 2, 4, 6, 8], 0.075, 0.095);
        break;
    }
  }

  public playLootPickup(): void {
    this.playTone(587.33, 0.09, 'triangle', 0.06, 739.99);
  }

  public playSpell(spellId: SpellId, isCrit: boolean): void {
    switch (spellId) {
      case 'ember_strike':
      case 'oak_cleave':
        this.playNoise(2100, 0.13, 0.055, { endFreq: 620, q: 1.1 });
        this.playTone(isCrit ? 440 : 329.63, 0.12, 'sawtooth', 0.035, 196);
        if (isCrit) this.playTone(659.25, 0.16, 'triangle', 0.06, 880);
        break;
      case 'shield_bash':
        this.playNoise(2500, 0.12, 0.07, { endFreq: 1700, q: 7 });
        this.playTone(180, 0.16, 'square', 0.05, 92);
        this.playTone(392, 0.12, 'triangle', 0.055, 293);
        break;
      case 'cinder_dart':
        this.playNoise(900, 0.12, 0.045, { endFreq: 2300, q: 0.9 });
        this.playTone(isCrit ? 620 : 510, 0.09, 'triangle', 0.05, 740);
        break;
      case 'hearthbolt':
        this.playNoise(520, 0.26, 0.065, { endFreq: 1500, q: 0.7 });
        this.playTone(369.99, 0.16, 'triangle', 0.06, isCrit ? 739.99 : 587.33);
        break;
      case 'briar_nova':
      case 'kindle_ring':
      case 'thorn_whirlwind':
        this.playNoise(spellId === 'kindle_ring' ? 620 : 1500, 0.3, 0.055, { endFreq: spellId === 'kindle_ring' ? 1700 : 700, q: 0.7 });
        this.playTone(293.66, 0.22, 'sine', 0.075, 440);
        this.playTone(440, 0.22, 'triangle', 0.05, 587.33);
        break;
      case 'starlight_lance':
        this.playNoise(3800, 0.26, 0.035, { endFreq: 6200, q: 1.4 });
        this.playTone(587.33, 0.22, 'triangle', 0.08, 1174.66);
        this.playTone(440, 0.25, 'sine', 0.06, 880);
        break;
      case 'phoenix_mortar':
      case 'bastion_slam':
        this.playNoise(380, 0.42, 0.12, { endFreq: 110, q: 0.5 });
        this.playTone(240, 0.26, 'sawtooth', 0.045, 520);
        this.playChimeArpeggio([2, 5, 7], 0.06, 0.065);
        break;
      case 'warmth_mend':
      case 'soothe_flame':
      case 'hearth_rally':
        this.playChimeArpeggio([0, 2, 4, 5], 0.07, 0.06);
        break;
      case 'astral_hearthstorm':
      case 'supernova_cataclysm':
      case 'worldtree_titan':
        this.playUltimate(spellId);
        break;
    }
  }

  public playUltimate(spellId: 'astral_hearthstorm' | 'supernova_cataclysm' | 'worldtree_titan'): void {
    this.duckMusic(2.2);
    if (spellId === 'astral_hearthstorm') {
      this.playTone(146.83, 0.65, 'triangle', 0.14, 73.42);
      this.playChimeArpeggio([0, 2, 4, 6, 7, 8], 0.065, 0.11);
      this.playDistantBell();
    } else if (spellId === 'supernova_cataclysm') {
      this.playTone(120, 0.72, 'sawtooth', 0.14, 55);
      this.playTone(329.63, 0.45, 'sawtooth', 0.09, 659.25);
      this.playChimeArpeggio([1, 3, 5, 7, 8], 0.06, 0.1);
    } else {
      this.playTone(98, 0.75, 'triangle', 0.16, 65.41);
      this.playTone(196, 0.55, 'sawtooth', 0.08, 293.66);
      this.playChimeArpeggio([0, 2, 4, 5, 7], 0.07, 0.1);
    }
  }

  public playDefeatChime(): void {
    this.playChimeArpeggio([2, 4, 6], 0.055, 0.06);
  }

  public playLevelUp(): void {
    this.playChimeArpeggio([0, 2, 3, 5, 7, 8], 0.08, 0.08);
  }

  private playChimeArpeggio(indices: number[], stepSec: number, gainPeak: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    indices.forEach((idx, i) => {
      const freq = PENTATONIC[idx % PENTATONIC.length];
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * stepSec);
      gain.gain.setValueAtTime(0.0001, now + i * stepSec);
      gain.gain.exponentialRampToValueAtTime(gainPeak, now + i * stepSec + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * stepSec + 0.36);
      osc.connect(gain);
      gain.connect(this.effectsOut);
      osc.start(now + i * stepSec);
      osc.stop(now + i * stepSec + 0.4);
    });
  }

  private readonly lastToneAt = new Map<string, number>();

  /** Cozy rising chime + gentle shell-tap when mounting Mossback. */
  public playSnailMount(): void {
    this.playTone(392, 0.14, 'triangle', 0.13, 523.25);
    setTimeout(() => this.playTone(587.33, 0.18, 'sine', 0.11, 784), 85);
  }

  /** Comic wobble squeak when an enemy hit knocks the hero off Mossback. */
  public playSnailDismount(): void {
    this.playTone(640, 0.16, 'triangle', 0.14, 240);
    setTimeout(() => this.playTone(310, 0.18, 'sine', 0.1, 180), 90);
  }

  /** Playful rising kettle whistle for the Strange Portal & Sovereign of Steeped Tea. */
  public playTeapotWhistle(): void {
    this.playTone(980, 0.34, 'sine', 0.11, 1480);
    setTimeout(() => this.playTone(1480, 0.22, 'triangle', 0.08, 1760), 210);
  }

  /** Shorter and brighter than the Admiral's: a brass horn on the harbor wall. */
  public playHarborHorn(): void {
    this.playTone(110, 0.78, 'sawtooth', 0.11, 98);
    this.playTone(164.81, 0.72, 'triangle', 0.09, 146.83);
  }

  /** Crisp cork-pop & sea-glass sparkle when opening a low-tide Message in a Bottle. */
  public playBottlePop(): void {
    this.playTone(260, 0.09, 'sine', 0.15, 760);
    setTimeout(() => this.playTone(880, 0.22, 'triangle', 0.1, 1174.66), 75);
  }

  private playTone(
    startFreq: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    endFreq?: number,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // One swing through a whole pack asks for the same sound many times over, which is only louder, not richer
    const sound = `${type}${startFreq}`;
    if (now - (this.lastToneAt.get(sound) ?? -1) < SAME_TONE_GAP_SEC) return;
    this.lastToneAt.set(sound, now);
    this.playNote(startFreq, durationSec, type, volume, endFreq, now);
  }

  private noise: AudioBuffer | null = null;

  /** A breath of noise through a filter: wind, cloth, earth or a blow, by where the filter sits. */
  private playNoise(freq: number, sec: number, volume: number, { endFreq, q = 1, delay = 0 }: { endFreq?: number; q?: number; delay?: number } = {}): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const sound = `noise${Math.round(sec * 1000)}-${volume}-${delay}`;
    if (now - (this.lastToneAt.get(sound) ?? -1) < SAME_TONE_GAP_SEC) return;
    this.lastToneAt.set(sound, now);
    if (!this.noise || this.noise.sampleRate !== ctx.sampleRate) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = q;
    filter.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) filter.frequency.exponentialRampToValueAtTime(endFreq, now + sec);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    // A narrow band lets less through
    gain.gain.exponentialRampToValueAtTime(volume * (1.6 + q * 0.5), now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + sec);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.effectsOut);
    src.start(now, Math.random() * 0.4);
    src.stop(now + sec + 0.02);
  }

  private playNote(startFreq: number, durationSec: number, type: OscillatorType, volume: number, endFreq: number | undefined, now: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    // Thuds and snarls come out a little different each time. Sine tones carry tunes and stay true.
    const drift = type === 'sine' ? 1 : 0.95 + Math.random() * 0.1;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq * drift, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq * drift, now + durationSec);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
    osc.connect(gain);
    gain.connect(this.effectsOut);
    osc.start(now);
    osc.stop(now + durationSec + 0.03);
  }
}

export const cozyAudio = new CozyAudioEngine();

// Live edits reload this file: without this, the old copy would keep playing under the new one
import.meta.hot?.dispose(() => cozyAudio.dispose());
