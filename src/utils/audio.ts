// Procedural Web Audio API sound effects + warm ambient instrumental soundtrack
// Zero external recordings, local preference persistence, and reduced-motion option support

export interface AudioSettings {
  muted: boolean;
  masterVolume: number; // 0..1
  musicEnabled: boolean;
  musicVolume: number; // 0..1
  sfxEnabled: boolean;
  sfxVolume: number; // 0..1
  reducedMotion: boolean;
}

const STORAGE_KEY = 'monopoly_online_audio_v2';

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 0.78,
  musicEnabled: false,
  musicVolume: 0.35,
  sfxEnabled: true,
  sfxVolume: 0.85,
  reducedMotion: false,
};

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_AUDIO_SETTINGS;
    return { ...DEFAULT_AUDIO_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_AUDIO_SETTINGS;
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export type SoundEffectType =
  | 'click'
  | 'dice_roll'
  | 'dice_land'
  | 'step'
  | 'buy'
  | 'build'
  | 'rent'
  | 'cash_in'
  | 'tax'
  | 'card'
  | 'jail'
  | 'go'
  | 'join'
  | 'leave'
  | 'trade'
  | 'auction_win'
  | 'bankrupt'
  | 'victory'
  | 'defeat';

class SoundManager {
  private ctx: AudioContext | null = null;
  private settings: AudioSettings = loadAudioSettings();
  private lastPlayedAt: Record<string, number> = {};
  private musicTimer: number | null = null;
  private musicStep = 0;
  private unlocked = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public unlock(): void {
    this.unlocked = true;
    this.ensureContext();
    this.syncMusicLoop();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(next: Partial<AudioSettings>): AudioSettings {
    this.settings = { ...this.settings, ...next };
    saveAudioSettings(this.settings);
    this.syncMusicLoop();
    return { ...this.settings };
  }

  private effectiveSfxGain(): number {
    if (this.settings.muted || !this.settings.sfxEnabled) return 0;
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.sfxVolume));
  }

  private effectiveMusicGain(): number {
    if (this.settings.muted || !this.settings.musicEnabled) return 0;
    return Math.max(0, Math.min(1, this.settings.masterVolume * this.settings.musicVolume * 0.28));
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainScale = 0.2,
    delaySec = 0,
    endFreq?: number
  ): void {
    const ctx = this.ensureContext();
    const vol = this.effectiveSfxGain() * gainScale;
    if (!ctx || vol <= 0.001) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public play(effect: SoundEffectType): void {
    if (!this.unlocked) return;
    if (this.settings.muted || !this.settings.sfxEnabled) return;

    const now = performance.now();
    const minCooldown = effect === 'step' ? 60 : 85;
    if (now - (this.lastPlayedAt[effect] ?? 0) < minCooldown) return;
    this.lastPlayedAt[effect] = now;

    switch (effect) {
      case 'click':
        this.playTone(580, 0.045, 'triangle', 0.13, 0, 440);
        break;
      case 'dice_roll':
        // Subtle multi-tap wooden rattle simulating two tumbling dice
        [0, 0.065, 0.125, 0.195, 0.27, 0.355].forEach((offset, idx) => {
          const base = 310 + ((idx * 73) % 150);
          this.playTone(base, 0.032, 'triangle', 0.11 - idx * 0.008, offset, base * 0.72);
          this.playTone(base * 2.1, 0.018, 'sine', 0.05, offset + 0.004, base * 1.4);
        });
        break;
      case 'dice_land':
        this.playTone(155, 0.085, 'sine', 0.2, 0, 92);
        this.playTone(390, 0.05, 'triangle', 0.11, 0.025, 260);
        this.playTone(310, 0.04, 'triangle', 0.08, 0.075, 210);
        break;
      case 'step':
        this.playTone(490, 0.04, 'sine', 0.1, 0, 560);
        break;
      case 'buy':
        // Satisfying cash register ding + celebratory major chord
        this.playTone(523.25, 0.11, 'triangle', 0.2, 0);
        this.playTone(659.25, 0.12, 'triangle', 0.21, 0.07);
        this.playTone(783.99, 0.15, 'sine', 0.21, 0.14);
        this.playTone(1046.5, 0.28, 'sine', 0.23, 0.2);
        break;
      case 'build':
        this.playTone(320, 0.06, 'square', 0.08, 0, 420);
        this.playTone(640, 0.14, 'triangle', 0.18, 0.07, 880);
        break;
      case 'cash_in':
      case 'go':
        this.playTone(587.33, 0.1, 'sine', 0.19, 0);
        this.playTone(880, 0.18, 'triangle', 0.21, 0.07);
        this.playTone(1174.66, 0.24, 'sine', 0.18, 0.14);
        break;
      case 'rent':
      case 'tax':
        this.playTone(330, 0.12, 'sawtooth', 0.09, 0, 220);
        this.playTone(246.94, 0.2, 'triangle', 0.14, 0.09, 174.61);
        break;
      case 'card':
        // Crisp 3D flip whoosh + mystery reveal chime
        this.playTone(392, 0.08, 'sine', 0.14, 0, 587.33);
        this.playTone(587.33, 0.12, 'triangle', 0.16, 0.06, 783.99);
        this.playTone(987.77, 0.22, 'sine', 0.15, 0.13);
        break;
      case 'jail':
        this.playTone(196, 0.18, 'sawtooth', 0.12, 0, 146.83);
        this.playTone(130.81, 0.34, 'triangle', 0.19, 0.14, 92.5);
        break;
      case 'join':
        this.playTone(440, 0.09, 'sine', 0.15, 0);
        this.playTone(554.37, 0.14, 'sine', 0.16, 0.07);
        break;
      case 'leave':
        this.playTone(440, 0.1, 'sine', 0.13, 0, 329.63);
        break;
      case 'trade':
      case 'auction_win':
        this.playTone(523.25, 0.1, 'sine', 0.18, 0);
        this.playTone(659.25, 0.1, 'sine', 0.18, 0.08);
        this.playTone(1046.5, 0.24, 'triangle', 0.21, 0.16);
        break;
      case 'bankrupt':
        // Playful descending wah-wah trombone slide
        [349.23, 329.63, 311.13, 277.18].forEach((f, idx) => {
          this.playTone(f, idx === 3 ? 0.42 : 0.18, 'sawtooth', 0.1, idx * 0.16, idx === 3 ? 196 : f * 0.94);
        });
        break;
      case 'victory':
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          this.playTone(f, 0.32, 'triangle', 0.22, idx * 0.1);
        });
        break;
      case 'defeat':
        [349.23, 311.13, 277.18, 220].forEach((f, idx) => {
          this.playTone(f, 0.24, 'sine', 0.16, idx * 0.13);
        });
        break;
    }
  }

  private syncMusicLoop(): void {
    const shouldPlay =
      this.unlocked &&
      !this.settings.muted &&
      this.settings.musicEnabled &&
      this.effectiveMusicGain() > 0.002;

    if (!shouldPlay) {
      if (this.musicTimer !== null) {
        window.clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      return;
    }

    if (this.musicTimer !== null) return;

    // Gentle lounge jazz progression (Fmaj7 -> Em7 -> Dm9 -> Cmaj7)
    const chords = [
      [174.61, 261.63, 329.63, 440.0],
      [164.81, 246.94, 293.66, 392.0],
      [146.83, 220.0, 261.63, 349.23],
      [130.81, 246.94, 329.63, 392.0],
    ];

    const tick = () => {
      const vol = this.effectiveMusicGain();
      if (vol <= 0.001 || !this.ctx || this.ctx.state !== 'running') return;
      const chord = chords[Math.floor(this.musicStep / 4) % chords.length];
      const note = chord[this.musicStep % 4];
      const isBass = this.musicStep % 4 === 0;
      this.musicStep += 1;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = isBass ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(note, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol * (isBass ? 0.36 : 0.28), now + 0.1);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 1.3);
    };

    tick();
    this.musicTimer = window.setInterval(tick, 850);
  }
}

export const soundManager = new SoundManager();
