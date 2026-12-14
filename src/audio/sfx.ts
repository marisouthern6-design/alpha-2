/**
 * Complete Yu-Gi-Oh! Franchise Multi-Channel Audio Engine for Duelist Unbound.
 * - Lookahead Web Audio clock scheduler for rock-solid seamless looping
 * - Multi-series original synth compositions + user-attached licensed audio file playback (IndexedDB)
 * - Playlist, Preset, Series toggle, and Shuffle routing without overlapping or duplicate playback
 * - Smooth volume ramps and independent BGM / SFX controls
 * - Full backward compatibility with Stage 1 aliases ('title' | 'overworld' | 'interior')
 */

import {
  createNoiseBuffer,
  type LeadVoice,
  makeOverdriveCurve,
  midiToFreq,
  SOUNDTRACK_CATALOG,
  TRACK_MAP,
  type TrackId,
  type TrackSpec,
} from './soundtrack';
import {
  loadAudioPreferences,
  loadCustomTrackBlob,
  resolveSceneTrackWithPrefs,
} from '../systems/audioPreferences';

export type LegacyTrackAlias = 'title' | 'overworld' | 'interior';
export type AnyTrackId = TrackId | LegacyTrackAlias;

const LEGACY_MAP: Record<LegacyTrackAlias, TrackId> = {
  title: 'main_title',
  overworld: 'campus_plaza',
  interior: 'academy_interior',
};

export function resolveTrackId(id: AnyTrackId): TrackId {
  if (id in LEGACY_MAP) return LEGACY_MAP[id as LegacyTrackAlias];
  return id as TrackId;
}

class RetroAudioEngine {
  private ctx: AudioContext | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private bgmBus: GainNode | null = null;
  private sfxBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private overdriveCurve: Float32Array<ArrayBuffer> = makeOverdriveCurve(16);

  private sfxEnabled: boolean;
  private bgmEnabled: boolean;
  private sfxVolume: number;
  private bgmVolume: number;

  private schedulerTimer: number | null = null;
  private activeStreamBus: GainNode | null = null;
  private currentTrackId: TrackId | null = null;
  private currentSpec: TrackSpec | null = null;
  private nextStepTime = 0;
  private step16 = 0; // 0..63 (64 sixteenth notes = 4 bars)
  private listeners = new Set<(track: TrackId | null) => void>();

  // HTML5 Audio playback state for static & user-provided authorized audio files
  private customAudioEl: HTMLAudioElement | null = null;
  private customAudioObjectUrl: string | null = null;
  private customAudioActive = false;
  private customFadeTimer: number | null = null;
  private playbackToken = 0;
  private playbackSource: 'idle' | 'custom_upload' | 'audio_file' | 'synth_arrangement' = 'idle';
  private playbackAssetPath: string | null = null;
  private assetProbeCache = new Map<string, string | null>();

  constructor() {
    const prefs = loadAudioPreferences();
    this.bgmEnabled = prefs.bgmEnabled;
    this.sfxEnabled = prefs.sfxEnabled;
    this.bgmVolume = prefs.bgmVolume;
    this.sfxVolume = prefs.sfxVolume;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      const ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.14;
      comp.connect(ctx.destination);

      const bgmBus = ctx.createGain();
      bgmBus.gain.value = this.bgmEnabled ? this.bgmVolume : 0.0001;
      bgmBus.connect(comp);

      const sfxBus = ctx.createGain();
      sfxBus.gain.value = this.sfxEnabled ? this.sfxVolume : 0.0001;
      sfxBus.connect(comp);

      this.ctx = ctx;
      this.compressor = comp;
      this.bgmBus = bgmBus;
      this.sfxBus = sfxBus;
      this.noiseBuf = createNoiseBuffer(ctx);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (
      ctx &&
      this.bgmEnabled &&
      this.currentTrackId &&
      this.schedulerTimer === null &&
      !this.customAudioActive
    ) {
      this.beginPlayback(this.currentTrackId);
    }
    if (this.customAudioEl && this.bgmEnabled && this.customAudioActive && this.customAudioEl.paused) {
      this.customAudioEl.play().catch(() => {});
    }
  }

  public subscribe(fn: (track: TrackId | null) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emitTrack(): void {
    for (const fn of this.listeners) fn(this.currentTrackId);
  }

  public getCurrentTrack(): TrackId | null {
    return this.currentTrackId;
  }

  public isPlayingCustomFile(): boolean {
    return this.customAudioActive;
  }

  public getPlaybackSource(): {
    mode: 'idle' | 'custom_upload' | 'audio_file' | 'synth_arrangement';
    assetPath: string | null;
  } {
    return {
      mode: this.playbackSource,
      assetPath: this.playbackAssetPath,
    };
  }

  public getTrackMeta(id: TrackId): TrackSpec {
    return TRACK_MAP[id] ?? SOUNDTRACK_CATALOG[0];
  }

  public getState(): {
    bgmEnabled: boolean;
    sfxEnabled: boolean;
    bgmVolume: number;
    sfxVolume: number;
    currentTrackId: TrackId | null;
    playbackSource: 'idle' | 'custom_upload' | 'audio_file' | 'synth_arrangement';
    playbackAssetPath: string | null;
  } {
    return {
      bgmEnabled: this.bgmEnabled,
      sfxEnabled: this.sfxEnabled,
      bgmVolume: this.bgmVolume,
      sfxVolume: this.sfxVolume,
      currentTrackId: this.currentTrackId,
      playbackSource: this.playbackSource,
      playbackAssetPath: this.playbackAssetPath,
    };
  }

  public configure(opts: {
    sfxEnabled?: boolean;
    bgmEnabled?: boolean;
    sfxVolume?: number;
    bgmVolume?: number;
  }): void {
    if (opts.sfxEnabled !== undefined) this.sfxEnabled = opts.sfxEnabled;
    if (opts.sfxVolume !== undefined) this.sfxVolume = Math.max(0, Math.min(1, opts.sfxVolume));
    if (opts.bgmVolume !== undefined) this.bgmVolume = Math.max(0, Math.min(1, opts.bgmVolume));
    if (opts.bgmEnabled !== undefined) {
      this.bgmEnabled = opts.bgmEnabled;
      if (!this.bgmEnabled) {
        this.stopScheduler();
        this.stopCustomAudio();
      } else if (this.currentTrackId) {
        this.beginPlayback(this.currentTrackId);
      }
    }
    if (this.ctx && this.bgmBus && this.sfxBus) {
      const now = this.ctx.currentTime;
      this.bgmBus.gain.cancelScheduledValues(now);
      this.bgmBus.gain.setTargetAtTime(this.bgmEnabled ? this.bgmVolume : 0.0001, now, 0.04);
      this.sfxBus.gain.cancelScheduledValues(now);
      this.sfxBus.gain.setTargetAtTime(this.sfxEnabled ? this.sfxVolume : 0.0001, now, 0.02);
    }
    if (this.customAudioEl) {
      this.customAudioEl.volume = this.bgmEnabled ? Math.min(1, this.bgmVolume * 1.65) : 0;
    }
  }

  /* ===================== SFX SYNTHESIS ===================== */
  private playSfxTone(
    freq: number,
    duration: number,
    type: OscillatorType,
    vol: number,
    delay = 0,
    slideTo?: number
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxBus || vol <= 0.001) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxBus);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public cursor(): void {
    this.playSfxTone(720, 0.042, 'square', 0.16);
  }

  public confirm(): void {
    this.playSfxTone(587.33, 0.055, 'square', 0.18, 0);
    this.playSfxTone(880, 0.09, 'square', 0.18, 0.05);
  }

  public cancel(): void {
    this.playSfxTone(460, 0.065, 'triangle', 0.24, 0, 270);
  }

  public bump(): void {
    this.playSfxTone(135, 0.07, 'triangle', 0.24, 0, 72);
  }

  public step(surface: 'grass' | 'sand' | 'stone' | 'wood'): void {
    const freqs = { grass: 185, sand: 145, stone: 310, wood: 220 };
    const f = freqs[surface] + (Math.random() * 24 - 12);
    this.playSfxTone(f, 0.032, surface === 'stone' ? 'triangle' : 'sine', 0.09);
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (ctx && this.sfxBus && this.noiseBuf) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = surface === 'sand' ? 2600 : surface === 'grass' ? 1900 : surface === 'wood' ? 950 : 1450;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(surface === 'sand' ? 0.055 : 0.035, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus);
      src.start(now);
      src.stop(now + 0.04);
    }
  }

  public cardSnap(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(980, 0.03, 'triangle', 0.16, 0, 420);
    const ctx = this.ensureContext();
    if (ctx && this.sfxBus && this.noiseBuf) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 3200;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
      src.connect(hp);
      hp.connect(g);
      g.connect(this.sfxBus);
      src.start(now);
      src.stop(now + 0.032);
    }
  }

  public pageFlip(): void {
    if (!this.sfxEnabled) return;
    this.playSfxTone(540, 0.045, 'sine', 0.1, 0, 740);
    const ctx = this.ensureContext();
    if (ctx && this.sfxBus && this.noiseBuf) {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 2400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxBus);
      src.start(now);
      src.stop(now + 0.06);
    }
  }

  public blip(pitch = 420): void {
    const jitter = (Math.random() - 0.5) * 28;
    this.playSfxTone(pitch + jitter, 0.026, 'square', 0.08);
  }

  public warp(): void {
    this.playSfxTone(392, 0.08, 'triangle', 0.22, 0);
    this.playSfxTone(523.25, 0.08, 'triangle', 0.22, 0.055);
    this.playSfxTone(659.25, 0.14, 'triangle', 0.2, 0.11);
  }

  public saveChime(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
      this.playSfxTone(n, 0.16, 'triangle', 0.28, i * 0.075);
    });
  }

  public reward(): void {
    [440, 554.37, 659.25, 880].forEach((n, i) => {
      this.playSfxTone(n, 0.12, 'square', 0.15, i * 0.06);
    });
  }

  public duelStart(): void {
    this.playSfxTone(220, 0.12, 'sawtooth', 0.22, 0, 440);
    this.playSfxTone(440, 0.16, 'sawtooth', 0.24, 0.11, 880);
    this.playSfxTone(880, 0.26, 'square', 0.18, 0.24);
  }

  public cardFlip(): void {
    this.cardSnap();
    this.playSfxTone(520, 0.04, 'triangle', 0.22, 0, 960);
    this.playSfxTone(1120, 0.05, 'sine', 0.14, 0.035);
  }

  public summon(): void {
    [329.63, 440, 554.37, 659.25, 880].forEach((n, i) => {
      this.playSfxTone(n, 0.22, 'sawtooth', 0.14, i * 0.045);
    });
  }

  public attackSlash(): void {
    this.playSfxTone(920, 0.12, 'sawtooth', 0.24, 0, 140);
    this.playSfxTone(180, 0.18, 'triangle', 0.3, 0.04, 52);
  }

  public victoryFanfare(): void {
    const notes = [587.33, 587.33, 739.99, 880, 1174.66];
    const times = [0, 0.1, 0.2, 0.32, 0.46];
    notes.forEach((n, i) => {
      this.playSfxTone(n, i === 4 ? 0.45 : 0.11, 'square', 0.18, times[i]);
    });
  }

  public defeatTone(): void {
    [392, 349.23, 311.13, 261.63].forEach((n, i) => {
      this.playSfxTone(n, 0.22, 'triangle', 0.24, i * 0.14);
    });
  }

  public coinSelect(): void {
    this.playSfxTone(840, 0.045, 'triangle', 0.18, 0, 980);
  }

  public coinConfirm(): void {
    this.playSfxTone(660, 0.055, 'triangle', 0.22, 0, 880);
    this.playSfxTone(1320, 0.08, 'sine', 0.18, 0.045);
  }

  public coinSpin(): void {
    const shimmer = [980, 1240, 1080, 1420, 1180, 1520, 1260];
    shimmer.forEach((f, idx) => {
      this.playSfxTone(f, 0.065, 'sine', 0.14, idx * 0.11, f * 1.12);
    });
  }

  public coinLand(): void {
    this.playSfxTone(240, 0.085, 'triangle', 0.24, 0, 125);
    this.playSfxTone(1760, 0.2, 'sine', 0.22, 0.012, 1680);
    this.playSfxTone(2637, 0.16, 'triangle', 0.13, 0.022);
    this.playSfxTone(3520, 0.12, 'sine', 0.08, 0.036);
  }

  public coinReveal(playerWon: boolean): void {
    if (playerWon) {
      [523.25, 659.25, 783.99, 1046.5].forEach((n, i) => {
        this.playSfxTone(n, i === 3 ? 0.28 : 0.1, 'triangle', 0.22, i * 0.065);
      });
    } else {
      [440, 392, 329.63].forEach((n, i) => {
        this.playSfxTone(n, 0.14, 'triangle', 0.2, i * 0.09);
      });
    }
  }

  public turnAnnounce(): void {
    this.playSfxTone(440, 0.08, 'sawtooth', 0.16, 0, 660);
    this.playSfxTone(880, 0.18, 'triangle', 0.22, 0.075);
  }

  private getStreamOutput(): GainNode | null {
    return this.activeStreamBus ?? this.bgmBus;
  }

  /* ===================== MULTI-CHANNEL BGM INSTRUMENTS ===================== */
  private triggerLead(voice: LeadVoice, freq: number, time: number, dur: number, vol: number): void {
    const out = this.getStreamOutput();
    if (!this.ctx || !out) return;
    const ctx = this.ctx;
    const g = ctx.createGain();
    g.connect(out);

    if (voice === 'guitar') {
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, time);
      osc2.frequency.setValueAtTime(freq * 1.004, time);

      const shaper = ctx.createWaveShaper();
      shaper.curve = this.overdriveCurve;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(Math.min(4800, freq * 5.2), time);
      filter.frequency.exponentialRampToValueAtTime(Math.max(700, freq * 2.1), time + dur);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * 0.24, time + 0.012);
      g.gain.setValueAtTime(vol * 0.2, time + dur * 0.65);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc1.connect(shaper);
      osc2.connect(shaper);
      shaper.connect(filter);
      filter.connect(g);
      osc1.start(time);
      osc2.start(time);
      osc1.stop(time + dur + 0.02);
      osc2.stop(time + dur + 0.02);
    } else if (voice === 'brass') {
      const osc = ctx.createOscillator();
      const sub = ctx.createOscillator();
      osc.type = 'sawtooth';
      sub.type = 'square';
      osc.frequency.setValueAtTime(freq, time);
      sub.frequency.setValueAtTime(freq * 0.5, time);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = 1.6;
      filter.frequency.setValueAtTime(freq * 1.4, time);
      filter.frequency.linearRampToValueAtTime(Math.min(4200, freq * 4.5), time + 0.04);
      filter.frequency.exponentialRampToValueAtTime(freq * 2.2, time + dur);

      const subGain = ctx.createGain();
      subGain.gain.value = 0.35;

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * 0.28, time + 0.032);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(filter);
      sub.connect(subGain);
      subGain.connect(filter);
      filter.connect(g);
      osc.start(time);
      sub.start(time);
      osc.stop(time + dur + 0.02);
      sub.stop(time + dur + 0.02);
    } else if (voice === 'bell') {
      const osc = ctx.createOscillator();
      const harm = ctx.createOscillator();
      osc.type = 'triangle';
      harm.type = 'sine';
      osc.frequency.setValueAtTime(freq, time);
      harm.frequency.setValueAtTime(freq * 2, time);

      const hGain = ctx.createGain();
      hGain.gain.setValueAtTime(0.32, time);
      hGain.gain.exponentialRampToValueAtTime(0.001, time + dur * 0.65);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * 0.36, time + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur * 1.25);

      osc.connect(g);
      harm.connect(hGain);
      hGain.connect(g);
      osc.start(time);
      harm.start(time);
      osc.stop(time + dur * 1.3);
      harm.stop(time + dur * 1.3);
    } else if (voice === 'organ') {
      const o1 = ctx.createOscillator();
      const o2 = ctx.createOscillator();
      o1.type = 'square';
      o2.type = 'triangle';
      o1.frequency.setValueAtTime(freq, time);
      o2.frequency.setValueAtTime(freq * 1.5, time);

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = Math.min(2600, freq * 3.2);

      const g2 = ctx.createGain();
      g2.gain.value = 0.22;

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * 0.22, time + 0.025);
      g.gain.setValueAtTime(vol * 0.2, time + dur * 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      o1.connect(filter);
      o2.connect(g2);
      g2.connect(filter);
      filter.connect(g);
      o1.start(time);
      o2.start(time);
      o1.stop(time + dur + 0.02);
      o2.stop(time + dur + 0.02);
    } else {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, time);
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(Math.min(3800, freq * 4.2), time);
      filter.frequency.exponentialRampToValueAtTime(freq * 1.8, time + dur);

      g.gain.setValueAtTime(0.0001, time);
      g.gain.linearRampToValueAtTime(vol * 0.22, time + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      osc.connect(filter);
      filter.connect(g);
      osc.start(time);
      osc.stop(time + dur + 0.02);
    }
  }

  private triggerBass(freq: number, time: number, dur: number, vol: number): void {
    const out = this.getStreamOutput();
    if (!this.ctx || !out) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.max(240, freq * 4.5), time);
    filter.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 1.6), time + dur);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol * 0.34, time + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter);
    filter.connect(g);
    g.connect(out);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private triggerPad(chord: [number, number, number], time: number, dur: number, vol: number): void {
    const out = this.getStreamOutput();
    if (!this.ctx || !out) return;
    const ctx = this.ctx;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1100;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol * 0.1, time + 0.08);
    g.gain.setValueAtTime(vol * 0.09, time + dur * 0.78);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    filter.connect(g);
    g.connect(out);

    for (const m of chord) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(m), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + dur + 0.03);
    }
  }

  private triggerArp(freq: number, time: number, dur: number, vol: number): void {
    const out = this.getStreamOutput();
    if (!this.ctx || !out) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol * 0.13, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.85);
    osc.connect(g);
    g.connect(out);
    osc.start(time);
    osc.stop(time + dur);
  }

  private triggerKick(time: number, vol: number): void {
    const out = this.getStreamOutput();
    if (!this.ctx || !out) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.09);
    g.gain.setValueAtTime(vol * 0.52, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);
    osc.connect(g);
    g.connect(out);
    osc.start(time);
    osc.stop(time + 0.15);
  }

  private triggerSnare(time: number, vol: number): void {
    const out = this.getStreamOutput();
    if (!this.ctx || !out || !this.noiseBuf) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol * 0.28, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
    src.connect(bp);
    bp.connect(g);
    g.connect(out);
    src.start(time);
    src.stop(time + 0.12);
  }

  private triggerHat(time: number, vol: number, open = false): void {
    const out = this.getStreamOutput();
    if (!this.ctx || !out || !this.noiseBuf) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 6800;
    const g = ctx.createGain();
    const dur = open ? 0.1 : 0.032;
    g.gain.setValueAtTime(vol * 0.11, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(hp);
    hp.connect(g);
    g.connect(out);
    src.start(time);
    src.stop(time + dur + 0.01);
  }

  /* ===================== LOOKAHEAD SCHEDULER ===================== */
  private scheduleStep(spec: TrackSpec, step16: number, time: number, stepDur: number): void {
    const intensity = spec.intensity ?? 0.85;
    const barIdx = Math.floor(step16 / 16) % spec.chords.length;
    const inBar = step16 % 16;

    if (inBar === 0) {
      this.triggerPad(spec.chords[barIdx], time, stepDur * 15.5, intensity);
    }

    if (spec.useArp && step16 % 2 === 0) {
      const chord = spec.chords[barIdx];
      const arpSeq = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 12];
      const note = arpSeq[(step16 / 2) % arpSeq.length];
      this.triggerArp(midiToFreq(note), time, stepDur * 1.9, intensity * 0.72);
    }

    if (step16 % 2 === 0) {
      const idx8 = Math.floor(step16 / 2) % spec.melody.length;
      const m = spec.melody[idx8];
      if (m > 0) {
        const nextRest = spec.melody[(idx8 + 1) % spec.melody.length] === 0;
        const dur = stepDur * (nextRest ? 3.5 : 1.85);
        this.triggerLead(spec.leadVoice, midiToFreq(m), time, dur, intensity);
      }
      if (spec.harmony && spec.counterVoice) {
        const h = spec.harmony[idx8];
        if (h > 0) {
          this.triggerLead(spec.counterVoice, midiToFreq(h), time, stepDur * 1.85, intensity * 0.5);
        }
      }
    }

    if (spec.drumStyle === 'double' || spec.drumStyle === 'rock' || spec.drumStyle === 'electro') {
      if (step16 % 2 === 0) {
        const bIdx = Math.floor(step16 / 4) % spec.bass.length;
        const b = spec.bass[bIdx];
        if (b > 0) {
          const octaveJump = spec.drumStyle === 'electro' && step16 % 4 === 2 ? 12 : 0;
          this.triggerBass(midiToFreq(b + octaveJump), time, stepDur * 1.75, intensity * 0.9);
        }
      }
    } else if (step16 % 4 === 0) {
      const bIdx = Math.floor(step16 / 4) % spec.bass.length;
      const b = spec.bass[bIdx];
      if (b > 0) {
        this.triggerBass(midiToFreq(b), time, stepDur * 3.6, intensity * 0.78);
      }
    }

    const ds = spec.drumStyle;
    if (ds === 'rock') {
      if (inBar === 0 || inBar === 6 || inBar === 8 || inBar === 14) this.triggerKick(time, intensity);
      if (inBar === 4 || inBar === 12) this.triggerSnare(time, intensity);
      if (inBar % 2 === 0) this.triggerHat(time, intensity * 0.85, inBar === 14);
    } else if (ds === 'double') {
      if (inBar % 4 === 0 || inBar === 6 || inBar === 10 || inBar === 14) this.triggerKick(time, intensity);
      if (inBar === 4 || inBar === 12 || (barIdx === 3 && inBar === 15)) this.triggerSnare(time, intensity);
      this.triggerHat(time, intensity * (inBar % 2 === 0 ? 0.9 : 0.45), inBar === 14);
    } else if (ds === 'electro') {
      if (inBar % 4 === 0) this.triggerKick(time, intensity);
      if (inBar === 4 || inBar === 12) this.triggerSnare(time, intensity * 0.85);
      if (inBar % 2 === 1) this.triggerHat(time, intensity * 0.95, inBar === 15);
    } else if (ds === 'march') {
      if (inBar === 0 || inBar === 8 || inBar === 10) this.triggerKick(time, intensity);
      if (inBar === 4 || inBar === 12 || inBar === 14) this.triggerSnare(time, intensity * 0.78);
      if (inBar % 4 === 2) this.triggerHat(time, intensity * 0.6);
    } else if (ds === 'breeze') {
      if (inBar === 0 || inBar === 10) this.triggerKick(time, intensity * 0.65);
      if (inBar === 4 || inBar === 12) this.triggerSnare(time, intensity * 0.42);
      if (inBar % 2 === 0) this.triggerHat(time, intensity * 0.45);
    } else if (ds === 'chill') {
      if (inBar === 0 || inBar === 8) this.triggerKick(time, intensity * 0.5);
      if (inBar === 12) this.triggerSnare(time, intensity * 0.32);
      if (inBar % 4 === 2) this.triggerHat(time, intensity * 0.35);
    } else if (ds === 'suspense') {
      if (inBar === 0 || inBar === 14) this.triggerKick(time, intensity * 0.55);
      if (inBar === 6) this.triggerHat(time, intensity * 0.35);
    }
  }

  private fadeOutSynthStream(): void {
    const oldBus = this.activeStreamBus;
    this.activeStreamBus = null;
    if (!oldBus || !this.ctx) return;
    const now = this.ctx.currentTime;
    try {
      oldBus.gain.cancelScheduledValues(now);
      oldBus.gain.setValueAtTime(oldBus.gain.value || 1, now);
      oldBus.gain.linearRampToValueAtTime(0.0001, now + 0.32);
    } catch {
      // ignore
    }
    window.setTimeout(() => {
      try {
        oldBus.disconnect();
      } catch {
        // ignore
      }
    }, 380);
  }

  private stopCustomAudio(immediate = false): void {
    this.customAudioActive = false;
    if (this.customFadeTimer !== null) {
      window.clearInterval(this.customFadeTimer);
      this.customFadeTimer = null;
    }
    const el = this.customAudioEl;
    const url = this.customAudioObjectUrl;
    this.customAudioEl = null;
    this.customAudioObjectUrl = null;
    if (!el) {
      if (url) URL.revokeObjectURL(url);
      return;
    }
    if (immediate || el.volume <= 0.02) {
      try {
        el.pause();
        el.src = '';
      } catch {
        // ignore
      }
      if (url) URL.revokeObjectURL(url);
      return;
    }
    const startVol = el.volume;
    const steps = 8;
    let i = 0;
    const timer = window.setInterval(() => {
      i++;
      try {
        el.volume = Math.max(0, startVol * (1 - i / steps));
      } catch {
        // ignore
      }
      if (i >= steps) {
        window.clearInterval(timer);
        try {
          el.pause();
          el.src = '';
        } catch {
          // ignore
        }
        if (url) URL.revokeObjectURL(url);
      }
    }, 36);
  }

  private beginSynthScheduler(trackId: TrackId): void {
    this.stopScheduler();
    this.fadeOutSynthStream();
    this.stopCustomAudio();
    const spec = TRACK_MAP[trackId] ?? SOUNDTRACK_CATALOG[0];
    this.currentSpec = spec;
    const ctx = this.ensureContext();
    if (!ctx || !this.bgmBus) return;

    const streamBus = ctx.createGain();
    const now = ctx.currentTime;
    streamBus.gain.setValueAtTime(0.001, now);
    streamBus.gain.linearRampToValueAtTime(1.0, now + 0.34);
    streamBus.connect(this.bgmBus);
    this.activeStreamBus = streamBus;

    this.step16 = 0;
    this.nextStepTime = ctx.currentTime + 0.06;

    this.bgmBus.gain.cancelScheduledValues(now);
    this.bgmBus.gain.setTargetAtTime(this.bgmEnabled ? this.bgmVolume : 0.0001, now, 0.04);

    this.schedulerTimer = window.setInterval(() => {
      if (!this.bgmEnabled || !this.ctx || !this.currentSpec || this.ctx.state !== 'running') {
        return;
      }
      const stepDur = 60 / this.currentSpec.bpm / 4;
      const lookahead = 0.14;
      while (this.nextStepTime < this.ctx.currentTime + lookahead) {
        this.scheduleStep(this.currentSpec, this.step16, this.nextStepTime, stepDur);
        this.nextStepTime += stepDur;
        this.step16 = (this.step16 + 1) % 64;
      }
    }, 38);
  }

  private async resolveStaticAudioUrl(spec: TrackSpec): Promise<string | null> {
    if (typeof window === 'undefined' || !spec.assetRef) return null;
    if (this.assetProbeCache.has(spec.id)) {
      return this.assetProbeCache.get(spec.id) ?? null;
    }
    const baseRef = spec.assetRef.replace(/^\/+/, '');
    const stem = baseRef.replace(/\.(ogg|mp3|wav)$/i, '');
    const candidates = Array.from(
      new Set([`/${baseRef}`, `/${stem}.ogg`, `/${stem}.mp3`, `/${stem}.wav`])
    );

    for (const url of candidates) {
      try {
        const res = await fetch(url, { method: 'HEAD' });
        if (!res.ok) continue;
        const ct = (res.headers.get('content-type') || '').toLowerCase();
        // Reject Vite SPA fallback HTML responses!
        if (ct.includes('text/html') || ct.includes('application/json')) continue;
        if (
          ct.startsWith('audio/') ||
          ct.includes('ogg') ||
          ct.includes('wav') ||
          ct.includes('mpeg') ||
          ct === ''
        ) {
          this.assetProbeCache.set(spec.id, url);
          return url;
        }
      } catch {
        // try next candidate
      }
    }
    this.assetProbeCache.set(spec.id, null);
    return null;
  }

  private startAudioElementStream(
    url: string,
    revokeOnStop: boolean,
    trackId: TrackId,
    token: number,
    sourceMode: 'custom_upload' | 'audio_file',
    assetPath: string
  ): void {
    this.stopScheduler();
    this.fadeOutSynthStream();
    this.stopCustomAudio(true);

    const el = new Audio(url);
    el.loop = true;
    const targetVol = Math.min(1, this.bgmVolume * 1.65);
    el.volume = 0;
    this.customAudioObjectUrl = revokeOnStop ? url : null;
    this.customAudioEl = el;
    this.customAudioActive = true;
    this.playbackSource = sourceMode;
    this.playbackAssetPath = assetPath;
    this.currentSpec = TRACK_MAP[trackId] ?? SOUNDTRACK_CATALOG[0];
    this.emitTrack();

    el.play()
      .then(() => {
        if (token !== this.playbackToken) {
          el.pause();
          el.src = '';
          if (revokeOnStop) URL.revokeObjectURL(url);
          return;
        }
        let step = 0;
        const total = 10;
        this.customFadeTimer = window.setInterval(() => {
          step++;
          if (!this.customAudioEl || this.customAudioEl !== el) {
            if (this.customFadeTimer !== null) window.clearInterval(this.customFadeTimer);
            this.customFadeTimer = null;
            return;
          }
          el.volume = Math.min(targetVol, (step / total) * targetVol);
          if (step >= total && this.customFadeTimer !== null) {
            window.clearInterval(this.customFadeTimer);
            this.customFadeTimer = null;
          }
        }, 32);
      })
      .catch(() => {
        // If browser blocked autoplay prior to first click, keep ready to resume on unlock()
      });
  }

  private async beginPlayback(trackId: TrackId): Promise<void> {
    const token = ++this.playbackToken;
    const prefs = loadAudioPreferences();
    if (prefs.customAudioTrackIds.includes(trackId)) {
      const blob = await loadCustomTrackBlob(trackId);
      if (token !== this.playbackToken || !this.bgmEnabled) return;
      if (blob) {
        const url = URL.createObjectURL(blob);
        this.startAudioElementStream(
          url,
          true,
          trackId,
          token,
          'custom_upload',
          prefs.customAudioLabels[trackId] ?? trackId
        );
        return;
      }
    }

    const spec = TRACK_MAP[trackId] ?? SOUNDTRACK_CATALOG[0];
    const staticAudioUrl = await this.resolveStaticAudioUrl(spec);
    if (token !== this.playbackToken || !this.bgmEnabled) return;
    if (staticAudioUrl) {
      this.startAudioElementStream(staticAudioUrl, false, trackId, token, 'audio_file', staticAudioUrl);
      return;
    }

    if (token !== this.playbackToken) return;
    if (spec.audioSource === 'external_placeholder') {
      const fallback = spec.fallbackSynthId ?? 'anime_rockman_kaze';
      this.playbackSource = 'synth_arrangement';
      this.playbackAssetPath = null;
      this.beginSynthScheduler(fallback);
      this.emitTrack();
      return;
    }
    this.playbackSource = 'synth_arrangement';
    this.playbackAssetPath = null;
    this.beginSynthScheduler(trackId);
    this.emitTrack();
  }

  public startBgm(track: AnyTrackId, forceRestart = false, bypassPrefs = false): void {
    const baseResolved = resolveTrackId(track);
    const prefs = loadAudioPreferences();
    const resolved = bypassPrefs ? baseResolved : resolveSceneTrackWithPrefs(baseResolved, prefs);

    if (
      !forceRestart &&
      this.currentTrackId === resolved &&
      (this.schedulerTimer !== null || this.customAudioActive)
    ) {
      return;
    }

    this.currentTrackId = resolved;
    this.emitTrack();
    if (!this.bgmEnabled) {
      this.stopScheduler();
      this.fadeOutSynthStream();
      this.stopCustomAudio(true);
      this.playbackSource = 'idle';
      this.playbackAssetPath = null;
      return;
    }
    void this.beginPlayback(resolved);
  }

  /** Direct preview for Soundtrack Studio: returns playback mode honestly */
  public async previewTrack(
    trackId: TrackId
  ): Promise<'synth' | 'custom_file' | 'audio_file' | 'placeholder_unavailable'> {
    this.unlock();
    const prefs = loadAudioPreferences();
    const spec = TRACK_MAP[trackId] ?? SOUNDTRACK_CATALOG[0];
    const hasCustom = prefs.customAudioTrackIds.includes(trackId);
    const staticUrl = hasCustom ? null : await this.resolveStaticAudioUrl(spec);

    if (spec.audioSource === 'external_placeholder' && !hasCustom && !staticUrl) {
      this.stopBgm();
      return 'placeholder_unavailable';
    }

    if (!this.bgmEnabled) {
      this.configure({ bgmEnabled: true });
    }
    this.startBgm(trackId, true, true);
    if (hasCustom) return 'custom_file';
    if (staticUrl) return 'audio_file';
    return 'synth';
  }

  public stopBgm(): void {
    this.playbackToken++;
    this.currentTrackId = null;
    this.currentSpec = null;
    this.playbackSource = 'idle';
    this.playbackAssetPath = null;
    this.stopScheduler();
    this.fadeOutSynthStream();
    this.stopCustomAudio();
    this.emitTrack();
  }

  private stopScheduler(): void {
    if (this.schedulerTimer !== null) {
      window.clearInterval(this.schedulerTimer);
      this.schedulerTimer = null;
    }
  }
}

export const audio = new RetroAudioEngine();
export type { TrackId, TrackSpec };
