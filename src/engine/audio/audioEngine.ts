import type { AudioEvent } from '../sim/types';

export type MusicTrackId = 'menu_shop' | 'combat' | 'boss';

const MUSIC_URLS: Record<MusicTrackId, string> = {
  menu_shop: '/assets/audio/bgm_menu_shop.mp3',
  combat: '/assets/audio/bgm_combat.mp3',
  boss: '/assets/audio/bgm_boss.mp3',
};

const MAX_CONCURRENT_VOICES = 20;
const CROSSFADE_SEC = 0.85;
// Trim mastered Lyria 4 BGM down so crisp gunfire/impacts sit cleanly on top.
const BGM_MIX_TRIM = 0.32;
const SFX_MIX_BOOST = 1.2;

export interface AudioDebugStats {
  ctxState: string;
  sfxPlayed: number;
  weaponSfxPlayed: number;
  lastSfxId: string;
  bgmTrack: MusicTrackId | null;
}

// Pentatonic semitone offsets for rising material pickup plinks
const PICKUP_SCALE_SEMITONES = [0, 2, 4, 7, 9, 12, 14, 16, 19];

type ActiveMusicDeck = {
  track: MusicTrackId;
  source: AudioBufferSourceNode;
  gain: GainNode;
};

/**
 * Dual-purpose Web Audio API engine:
 * 1) Seamless decoded-buffer music streamer with smooth crossfade and silent 404 fallback.
 * 2) Zero-latency procedural SFX synthesizer with dynamic compressor and polyphony limiter
 *    so 100+ simultaneous hits stay punchy and never clip.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private masterVol = 0.8;
  private bgmVol = 0.55;
  private sfxVol = 0.8;
  private muted = false;

  private desiredTrack: MusicTrackId | null = null;
  private activeDeck: ActiveMusicDeck | null = null;
  private readonly musicCache = new Map<MusicTrackId, AudioBuffer>();
  private readonly musicUnavailable = new Set<MusicTrackId>();
  private readonly musicLoading = new Map<MusicTrackId, Promise<AudioBuffer | null>>();

  private activeVoices = 0;
  private readonly lastPlayedByKey = new Map<string, number>();

  private pickupStreak = 0;
  private lastPickupTime = -10;
  private disposed = false;

  private sfxPlayed = 0;
  private weaponSfxPlayed = 0;
  private lastSfxId = '';

  public isRunning(): boolean {
    return this.ctx?.state === 'running';
  }

  public getDebugStats(): AudioDebugStats {
    return {
      ctxState: this.ctx?.state ?? 'uninitialized',
      sfxPlayed: this.sfxPlayed,
      weaponSfxPlayed: this.weaponSfxPlayed,
      lastSfxId: this.lastSfxId,
      bgmTrack: this.activeDeck?.track ?? this.desiredTrack,
    };
  }

  private syncWindowDebugStats(): void {
    if (typeof window !== 'undefined') {
      (window as unknown as { __brotatoAudioStats?: AudioDebugStats }).__brotatoAudioStats =
        this.getDebugStats();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed || typeof window === 'undefined') return null;
    if (this.ctx) return this.ctx;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    const ctx = new AudioCtx();
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -10;
    compressor.knee.value = 14;
    compressor.ratio.value = 5;
    compressor.attack.value = 0.002;
    compressor.release.value = 0.12;

    const masterGain = ctx.createGain();
    const bgmGain = ctx.createGain();
    const sfxGain = ctx.createGain();

    bgmGain.connect(masterGain);
    sfxGain.connect(compressor);
    compressor.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.ctx = ctx;
    this.compressor = compressor;
    this.masterGain = masterGain;
    this.bgmGain = bgmGain;
    this.sfxGain = sfxGain;
    this.noiseBuffer = this.createNoiseBuffer(ctx);

    this.applyGainValues(0);
    this.syncWindowDebugStats();
    return ctx;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * 1.2);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      // Blend slight warmth so explosions/slashes sound thick without harsh fizz
      lastOut = (lastOut + 0.18 * white) / 1.18;
      data[i] = white * 0.65 + lastOut * 0.7;
    }
    return buffer;
  }

  private applyGainValues(rampSec = 0.04): void {
    const ctx = this.ctx;
    if (!ctx || !this.masterGain || !this.bgmGain || !this.sfxGain) return;
    const now = ctx.currentTime;
    const targetMaster = this.muted ? 0 : this.masterVol;
    const targetBgm = this.bgmVol * BGM_MIX_TRIM;
    const targetSfx = this.sfxVol * SFX_MIX_BOOST;

    if (rampSec <= 0) {
      this.masterGain.gain.setValueAtTime(targetMaster, now);
      this.bgmGain.gain.setValueAtTime(targetBgm, now);
      this.sfxGain.gain.setValueAtTime(targetSfx, now);
    } else {
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setTargetAtTime(targetMaster, now, rampSec);
      this.bgmGain.gain.cancelScheduledValues(now);
      this.bgmGain.gain.setTargetAtTime(targetBgm, now, rampSec);
      this.sfxGain.gain.cancelScheduledValues(now);
      this.sfxGain.gain.setTargetAtTime(targetSfx, now, rampSec);
    }
  }

  public unlock(): void {
    if (this.disposed) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended') {
      void ctx
        .resume()
        .then(() => {
          this.syncWindowDebugStats();
        })
        .catch(() => {
          // Browser may still block until next gesture; ignore cleanly.
        });
    }

    if (this.desiredTrack && (!this.activeDeck || this.activeDeck.track !== this.desiredTrack)) {
      void this.startMusicTrack(this.desiredTrack);
    }
  }

  public setVolumes(master: number, bgm: number, sfx: number): void {
    this.masterVol = Math.max(0, Math.min(1, master));
    this.bgmVol = Math.max(0, Math.min(1, bgm));
    this.sfxVol = Math.max(0, Math.min(1, sfx));
    this.applyGainValues(0.03);
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGainValues(0.02);
  }

  public playMusic(track: MusicTrackId): void {
    this.desiredTrack = track;
    if (this.disposed) return;
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.activeDeck?.track === track) return;
    void this.startMusicTrack(track);
  }

  private async loadMusicBuffer(track: MusicTrackId): Promise<AudioBuffer | null> {
    if (this.musicUnavailable.has(track)) return null;
    const cached = this.musicCache.get(track);
    if (cached) return cached;
    const inflight = this.musicLoading.get(track);
    if (inflight) return inflight;

    const ctx = this.ensureContext();
    if (!ctx) return null;

    const url = MUSIC_URLS[track];
    const promise = (async (): Promise<AudioBuffer | null> => {
      try {
        const res = await fetch(url);
        if (!res.ok) {
          this.musicUnavailable.add(track);
          return null;
        }
        const contentType = res.headers.get('content-type') ?? '';
        // Vite/SPA fallback returns index.html with 200 OK if asset missing
        if (contentType.includes('text/html')) {
          this.musicUnavailable.add(track);
          return null;
        }
        const arrayBuf = await res.arrayBuffer();
        if (this.disposed || !this.ctx) return null;
        const decoded = await this.ctx.decodeAudioData(arrayBuf);
        this.musicCache.set(track, decoded);
        return decoded;
      } catch {
        this.musicUnavailable.add(track);
        return null;
      } finally {
        this.musicLoading.delete(track);
      }
    })();

    this.musicLoading.set(track, promise);
    return promise;
  }

  private async startMusicTrack(track: MusicTrackId): Promise<void> {
    const buffer = await this.loadMusicBuffer(track);
    if (!buffer || this.disposed || !this.ctx || !this.bgmGain) return;
    if (this.desiredTrack !== track) return;
    if (this.activeDeck?.track === track) return;

    const ctx = this.ctx;
    const now = ctx.currentTime;

    // Fade out old track
    if (this.activeDeck) {
      const prev = this.activeDeck;
      try {
        prev.gain.gain.cancelScheduledValues(now);
        prev.gain.gain.setValueAtTime(prev.gain.gain.value, now);
        prev.gain.gain.linearRampToValueAtTime(0, now + CROSSFADE_SEC);
        prev.source.stop(now + CROSSFADE_SEC + 0.08);
      } catch {
        // Ignore already-stopped source errors
      }
      prev.source.onended = () => {
        prev.source.disconnect();
        prev.gain.disconnect();
      };
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + CROSSFADE_SEC);

    source.connect(gain);
    gain.connect(this.bgmGain);
    source.start(now);

    this.activeDeck = { track, source, gain };
  }

  public processEvents(events: AudioEvent[]): void {
    if (this.disposed || events.length === 0) return;
    const ctx = this.ctx;

    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      if (ev.type === 'music') {
        if (ev.id === 'menu_shop' || ev.id === 'combat' || ev.id === 'boss') {
          this.playMusic(ev.id);
        } else if (ev.id.includes('boss')) {
          this.playMusic('boss');
        } else if (ev.id.includes('shop') || ev.id.includes('menu')) {
          this.playMusic('menu_shop');
        } else {
          this.playMusic('combat');
        }
        continue;
      }

      if (!ctx || ctx.state !== 'running' || !this.sfxGain) continue;
      if (this.muted || this.masterVol <= 0.001 || this.sfxVol <= 0.001) continue;
      this.playSfx(ev.id, ev.volume ?? 1, ev.pitch ?? 1, ev.pan ?? 0);
    }
    this.syncWindowDebugStats();
  }

  private canTrigger(id: string, cooldownSec: number, priority = false): boolean {
    const ctx = this.ctx;
    if (!ctx) return false;
    if (!priority && this.activeVoices >= MAX_CONCURRENT_VOICES) return false;
    if (priority && this.activeVoices >= MAX_CONCURRENT_VOICES + 4) return false;

    const now = ctx.currentTime;
    const last = this.lastPlayedByKey.get(id) ?? -10;
    if (now - last < cooldownSec) return false;
    this.lastPlayedByKey.set(id, now);
    return true;
  }

  private createVoiceOutput(volume: number, pan: number, durationSec: number): GainNode | null {
    const ctx = this.ctx;
    if (!ctx || !this.sfxGain) return null;

    this.activeVoices++;
    const gain = ctx.createGain();
    gain.gain.value = Math.max(0, Math.min(1.5, volume));

    if (typeof ctx.createStereoPanner === 'function' && Math.abs(pan) > 0.02) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = Math.max(-1, Math.min(1, pan));
      gain.connect(panner);
      panner.connect(this.sfxGain);
      window.setTimeout(() => {
        gain.disconnect();
        panner.disconnect();
      }, Math.ceil((durationSec + 0.12) * 1000));
    } else {
      gain.connect(this.sfxGain);
      window.setTimeout(() => {
        gain.disconnect();
      }, Math.ceil((durationSec + 0.12) * 1000));
    }

    window.setTimeout(() => {
      this.activeVoices = Math.max(0, this.activeVoices - 1);
    }, Math.ceil(durationSec * 1000));

    return gain;
  }

  private tone(
    dest: AudioNode,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    startOffset: number,
    duration: number,
    gainPeak: number
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, startFreq), t0);
    if (Math.abs(endFreq - startFreq) > 1) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.008, duration * 0.25));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    osc.connect(env);
    env.connect(dest);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private noise(
    dest: AudioNode,
    filterType: BiquadFilterType,
    startFreq: number,
    endFreq: number,
    q: number,
    startOffset: number,
    duration: number,
    gainPeak: number
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer) return;
    const t0 = ctx.currentTime + startOffset;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(Math.max(40, startFreq), t0);
    if (Math.abs(endFreq - startFreq) > 10) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
    }

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(gainPeak, t0 + Math.min(0.005, duration * 0.2));
    env.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

    src.connect(filter);
    filter.connect(env);
    env.connect(dest);
    const maxOffset = Math.max(0, this.noiseBuffer.duration - duration - 0.05);
    src.start(t0, Math.random() * maxOffset, duration + 0.03);
  }

  private playSfx(rawId: string, volume: number, pitch: number, pan: number): void {
    const id = rawId.toLowerCase();
    const ctx = this.ctx;
    if (!ctx) return;

    this.sfxPlayed += 1;
    this.lastSfxId = id;
    const recordWeapon = () => {
      this.weaponSfxPlayed += 1;
    };

    // Prioritize big feedback sounds over rapid spam
    if (id.includes('level_up') || id.includes('levelup')) {
      if (!this.canTrigger('level_up', 0.12, true)) return;
      const out = this.createVoiceOutput(volume * 0.72, pan, 0.72);
      if (!out) return;
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((f, idx) => {
        this.tone(out, 'triangle', f * pitch, f * pitch * 1.005, idx * 0.055, 0.36, 0.28);
      });
      return;
    }

    if (id.includes('crate')) {
      if (!this.canTrigger('crate', 0.12, true)) return;
      const out = this.createVoiceOutput(volume * 0.68, pan, 0.65);
      if (!out) return;
      [440, 554.37, 659.25, 880].forEach((f, idx) => {
        this.tone(out, 'triangle', f * pitch, f * pitch, idx * 0.065, 0.32, 0.3);
        this.tone(out, 'sine', f * 2 * pitch, f * 2 * pitch, idx * 0.065, 0.22, 0.1);
      });
      return;
    }

    if (id.includes('victory')) {
      if (!this.canTrigger('victory', 0.5, true)) return;
      const out = this.createVoiceOutput(volume * 0.68, 0, 1.1);
      if (!out) return;
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        this.tone(out, 'sawtooth', f, f, idx * 0.09, 0.5, 0.18);
        this.tone(out, 'triangle', f * 0.5, f * 0.5, idx * 0.09, 0.55, 0.24);
      });
      return;
    }

    if (id.includes('defeat') || id.includes('game_over')) {
      if (!this.canTrigger('defeat', 0.5, true)) return;
      const out = this.createVoiceOutput(volume * 0.62, 0, 1.0);
      if (!out) return;
      [329.63, 293.66, 261.63, 196].forEach((f, idx) => {
        this.tone(out, 'sawtooth', f, f * 0.92, idx * 0.16, 0.38, 0.2);
      });
      return;
    }

    if (id.includes('curse')) {
      if (!this.canTrigger('curse', 0.12, true)) return;
      const out = this.createVoiceOutput(volume * 0.58, pan, 0.55);
      if (!out) return;
      this.tone(out, 'sine', 420 * pitch, 620 * pitch, 0, 0.42, 0.24);
      this.tone(out, 'triangle', 445 * pitch, 310 * pitch, 0.03, 0.44, 0.18);
      this.noise(out, 'bandpass', 2600, 900, 3.2, 0, 0.48, 0.24);
      return;
    }

    if (id.includes('rocket_launch')) {
      if (!this.canTrigger('rocket_launch', 0.055)) return;
      const out = this.createVoiceOutput(volume * 0.88, pan, 0.22);
      if (!out) return;
      recordWeapon();
      const p = pitch * (0.93 + Math.random() * 0.14);
      this.tone(out, 'sine', 150 * p, 55 * p, 0, 0.14, 0.72);
      this.noise(out, 'lowpass', 1200 * p, 260, 1.0, 0, 0.165, 0.68);
      return;
    }

    if (id.includes('explod') || id.includes('explosion') || id.includes('rocket') || id.includes('bomb') || id.includes('mine')) {
      if (!this.canTrigger('explosion', 0.055, true)) return;
      const out = this.createVoiceOutput(volume * 0.78, pan, 0.52);
      if (!out) return;
      const p = pitch * (0.9 + Math.random() * 0.2);
      this.tone(out, 'sine', 120 * p, 34 * p, 0, 0.36, 0.7);
      this.noise(out, 'lowpass', 950, 110, 0.9, 0, 0.48, 0.62);
      return;
    }

    if (id.includes('shield')) {
      if (!this.canTrigger('shield', 0.08, true)) return;
      const out = this.createVoiceOutput(volume * 0.62, pan, 0.38);
      if (!out) return;
      [1480, 1175, 880, 587].forEach((f, idx) => {
        this.tone(out, 'sine', f * pitch, f * 0.85 * pitch, idx * 0.035, 0.16, 0.22);
      });
      return;
    }

    if (id.includes('player_hit') || id.includes('hurt')) {
      if (!this.canTrigger('player_hit', 0.09, true)) return;
      const out = this.createVoiceOutput(volume * 0.72, pan, 0.22);
      if (!out) return;
      this.tone(out, 'sawtooth', 165 * pitch, 62 * pitch, 0, 0.18, 0.45);
      this.noise(out, 'lowpass', 1100, 240, 1.1, 0, 0.16, 0.38);
      return;
    }

    if (id.includes('boss')) {
      if (!this.canTrigger('boss', 0.3, true)) return;
      const out = this.createVoiceOutput(volume * 0.72, pan, 0.78);
      if (!out) return;
      this.tone(out, 'sawtooth', 92 * pitch, 46 * pitch, 0, 0.72, 0.42);
      this.tone(out, 'square', 68 * pitch, 41 * pitch, 0.02, 0.66, 0.24);
      this.noise(out, 'lowpass', 420, 130, 1.8, 0, 0.7, 0.38);
      return;
    }

    if (id.includes('shotgun') || id.includes('double_barrel')) {
      if (!this.canTrigger('shotgun', 0.055)) return;
      const out = this.createVoiceOutput(volume * 0.92, pan, 0.26);
      if (!out) return;
      recordWeapon();
      const p = pitch * (0.94 + Math.random() * 0.12);
      this.tone(out, 'triangle', 175 * p, 40 * p, 0, 0.185, 0.86);
      this.noise(out, 'bandpass', 1450 * p, 220, 0.7, 0, 0.23, 0.88);
      return;
    }

    // Check lightning/taser before laser/zap so 'lightning_zap' hits electric snap
    if (id.includes('lightning') || id.includes('taser') || id.includes('chain')) {
      if (!this.canTrigger('lightning', 0.045)) return;
      const out = this.createVoiceOutput(volume * 0.78, pan, 0.16);
      if (!out) return;
      recordWeapon();
      this.noise(out, 'highpass', 2600, 1100, 2.0, 0, 0.12, 0.66);
      this.tone(out, 'square', 760 * pitch, 190 * pitch, 0, 0.095, 0.48);
      return;
    }

    if (id.includes('laser') || id.includes('wand') || id.includes('plasma') || id.includes('zap')) {
      if (!this.canTrigger('laser', 0.04)) return;
      const out = this.createVoiceOutput(volume * 0.76, pan, 0.15);
      if (!out) return;
      recordWeapon();
      const p = pitch * (0.95 + Math.random() * 0.1);
      this.tone(out, 'sawtooth', 1380 * p, 240 * p, 0, 0.13, 0.58);
      this.tone(out, 'sine', 960 * p, 180 * p, 0, 0.12, 0.44);
      return;
    }

    if (id.includes('minigun') || id.includes('smg')) {
      if (!this.canTrigger('minigun', 0.042)) return;
      const out = this.createVoiceOutput(volume * 0.72, pan, 0.08);
      if (!out) return;
      recordWeapon();
      const p = pitch * (0.92 + Math.random() * 0.18);
      this.tone(out, 'square', 260 * p, 95 * p, 0, 0.048, 0.54);
      this.noise(out, 'bandpass', 2400 * p, 850, 1.4, 0, 0.058, 0.66);
      return;
    }

    if (id.includes('revolver')) {
      if (!this.canTrigger('revolver', 0.045)) return;
      const out = this.createVoiceOutput(volume * 0.9, pan, 0.15);
      if (!out) return;
      recordWeapon();
      const p = pitch * (0.93 + Math.random() * 0.14);
      this.tone(out, 'triangle', 220 * p, 52 * p, 0, 0.115, 0.82);
      this.noise(out, 'bandpass', 1500 * p, 340, 0.9, 0, 0.125, 0.78);
      return;
    }

    if (
      id.includes('bow') ||
      id.includes('crossbow') ||
      id.includes('slingshot') ||
      id.includes('shuriken') ||
      id.includes('twang')
    ) {
      if (!this.canTrigger('bow', 0.042)) return;
      const out = this.createVoiceOutput(volume * 0.76, pan, 0.12);
      if (!out) return;
      recordWeapon();
      const p = pitch * (0.93 + Math.random() * 0.14);
      this.tone(out, 'triangle', 420 * p, 170 * p, 0, 0.09, 0.58);
      this.noise(out, 'bandpass', 2200 * p, 700, 1.4, 0, 0.08, 0.55);
      return;
    }

    if (
      id.includes('gun') ||
      id.includes('shoot') ||
      id.includes('pistol') ||
      id.includes('bullet') ||
      id.includes('turret') ||
      id.includes('shred')
    ) {
      if (!this.canTrigger('gun', 0.04)) return;
      const out = this.createVoiceOutput(volume * 0.85, pan, 0.13);
      if (!out) return;
      recordWeapon();
      const p = pitch * (0.93 + Math.random() * 0.15);
      this.noise(out, 'highpass', 3200 * p, 950, 1.1, 0, 0.032, 0.78);
      this.noise(out, 'bandpass', 1800 * p, 460, 0.95, 0, 0.095, 0.68);
      this.tone(out, 'triangle', 310 * p, 68 * p, 0, 0.085, 0.74);
      return;
    }

    if (id.includes('slash') || id.includes('melee') || id.includes('swing') || id.includes('sword') || id.includes('knife')) {
      if (!this.canTrigger('slash', 0.045)) return;
      const out = this.createVoiceOutput(volume * 0.78, pan, 0.15);
      if (!out) return;
      recordWeapon();
      const p = pitch * (0.9 + Math.random() * 0.2);
      this.noise(out, 'bandpass', 650 * p, 2400 * p, 1.8, 0, 0.12, 0.65);
      return;
    }

    if (id.includes('crit')) {
      if (!this.canTrigger('crit', 0.04)) return;
      const out = this.createVoiceOutput(volume * 0.42, pan, 0.19);
      if (!out) return;
      const p = pitch * (0.97 + Math.random() * 0.08);
      this.tone(out, 'sine', 1320 * p, 1760 * p, 0, 0.12, 0.24);
      this.tone(out, 'triangle', 1980 * p, 1580 * p, 0.02, 0.14, 0.18);
      return;
    }

    if (id.includes('dodge')) {
      if (!this.canTrigger('dodge', 0.06)) return;
      const out = this.createVoiceOutput(volume * 0.42, pan, 0.18);
      if (!out) return;
      this.noise(out, 'bandpass', 500, 1900, 2.2, 0, 0.16, 0.32);
      return;
    }

    if (id.includes('pickup') || id.includes('material') || id.includes('xp')) {
      if (!this.canTrigger('pickup', 0.028)) return;
      const now = ctx.currentTime;
      if (now - this.lastPickupTime < 0.45) {
        this.pickupStreak = Math.min(PICKUP_SCALE_SEMITONES.length - 1, this.pickupStreak + 1);
      } else {
        this.pickupStreak = 0;
      }
      this.lastPickupTime = now;
      const semitones = PICKUP_SCALE_SEMITONES[this.pickupStreak];
      const baseFreq = 587.33 * Math.pow(2, semitones / 12) * pitch;

      const out = this.createVoiceOutput(volume * 0.34, pan, 0.13);
      if (!out) return;
      this.tone(out, 'sine', baseFreq, baseFreq * 1.12, 0, 0.1, 0.32);
      this.tone(out, 'triangle', baseFreq * 2, baseFreq * 2.05, 0, 0.06, 0.1);
      return;
    }

    if (id.includes('fruit') || id.includes('heal')) {
      if (!this.canTrigger('heal', 0.06)) return;
      const out = this.createVoiceOutput(volume * 0.48, pan, 0.26);
      if (!out) return;
      this.tone(out, 'sine', 523.25 * pitch, 659.25 * pitch, 0, 0.12, 0.26);
      this.tone(out, 'sine', 659.25 * pitch, 783.99 * pitch, 0.06, 0.15, 0.24);
      return;
    }

    if (id.includes('shop') || id.includes('buy') || id.includes('coin') || id.includes('combine') || id.includes('recycle') || id.includes('reroll')) {
      if (!this.canTrigger('shop', 0.05)) return;
      const out = this.createVoiceOutput(volume * 0.52, pan, 0.24);
      if (!out) return;
      this.tone(out, 'sine', 1396.9 * pitch, 1396.9 * pitch, 0, 0.11, 0.26);
      this.tone(out, 'sine', 1760 * pitch, 1790 * pitch, 0.055, 0.15, 0.28);
      return;
    }

    if (id.includes('wave_tick') || id.includes('tick')) {
      if (!this.canTrigger('tick', 0.2)) return;
      const out = this.createVoiceOutput(volume * 0.44, 0, 0.08);
      if (!out) return;
      this.tone(out, 'triangle', 880 * pitch, 520 * pitch, 0, 0.05, 0.3);
      return;
    }

    if (id.includes('wave_end') || id.includes('wave_clear')) {
      if (!this.canTrigger('wave_end', 0.3, true)) return;
      const out = this.createVoiceOutput(volume * 0.62, 0, 0.65);
      if (!out) return;
      [392, 493.88, 587.33, 783.99].forEach((f, idx) => {
        this.tone(out, 'triangle', f, f, idx * 0.08, 0.35, 0.26);
      });
      return;
    }

    if (id.includes('thud') || id.includes('heavy') || id.includes('slam') || id.includes('hammer')) {
      if (!this.canTrigger('thud', 0.045)) return;
      const out = this.createVoiceOutput(volume * 0.85, pan, 0.2);
      if (!out) return;
      recordWeapon();
      this.tone(out, 'sine', 110 * pitch, 42 * pitch, 0, 0.14, 0.76);
      this.noise(out, 'lowpass', 520, 120, 1.0, 0, 0.12, 0.6);
      return;
    }

    if (id.includes('click') || id.includes('lock') || id.includes('ui')) {
      if (!this.canTrigger('ui', 0.04)) return;
      const out = this.createVoiceOutput(volume * 0.38, 0, 0.06);
      if (!out) return;
      this.tone(out, 'triangle', 740 * pitch, 420 * pitch, 0, 0.04, 0.28);
      return;
    }

    // Default enemy hit thud
    if (!this.canTrigger('hit', 0.032)) return;
    const out = this.createVoiceOutput(volume * 0.34, pan, 0.085);
    if (!out) return;
    const p = pitch * (0.9 + Math.random() * 0.2);
    this.tone(out, 'triangle', 180 * p, 72 * p, 0, 0.06, 0.3);
    this.noise(out, 'lowpass', 950, 260, 0.8, 0, 0.065, 0.22);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    if (this.activeDeck) {
      try {
        this.activeDeck.source.stop();
        this.activeDeck.source.disconnect();
        this.activeDeck.gain.disconnect();
      } catch {
        // Ignore
      }
      this.activeDeck = null;
    }
    this.musicCache.clear();
    this.musicLoading.clear();
    this.lastPlayedByKey.clear();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.bgmGain = null;
    this.sfxGain = null;
    this.compressor = null;
    this.noiseBuffer = null;
  }
}
