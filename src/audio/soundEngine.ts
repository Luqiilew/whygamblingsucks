import type { AudioSettings } from '../core/state.ts';

/**
 * 100% procedural Web Audio API sound engine.
 * Zero external audio files; all tones, clicks, chimes, and melodies are synthesized live.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted: boolean;
  private volume: number; // 0..100

  constructor(initialSettings: AudioSettings) {
    this.muted = initialSettings.muted;
    this.volume = initialSettings.volume;
  }

  private getTargetGain(): number {
    return this.muted ? 0 : Math.max(0, Math.min(1, this.volume / 100)) * 0.45;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (this.muted || this.volume <= 0) return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.getTargetGain(), this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    return this.ctx;
  }

  private applyMasterGain(): void {
    if (!this.masterGain || !this.ctx) return;
    const target = this.getTargetGain();
    this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
    if (target === 0) {
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
    } else {
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.015);
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyMasterGain();
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(100, Math.round(volume)));
    this.applyMasterGain();
  }

  public getSettings(): AudioSettings {
    return {
      muted: this.muted,
      volume: this.volume,
    };
  }

  private scheduleTone(
    ctx: AudioContext,
    freq: number,
    startTime: number,
    duration: number,
    type: OscillatorType,
    peakGain: number,
    endFreq?: number,
  ): void {
    if (!this.masterGain || this.muted || this.volume <= 0) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), startTime + duration);
    }

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + Math.min(0.02, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.masterGain);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  public playSpinStart(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 210, now, 0.06, 'triangle', 0.22, 340);
    this.scheduleTone(ctx, 420, now + 0.04, 0.05, 'sine', 0.12, 260);
  }

  public playReelStop(reelIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const baseFreq = 130 + reelIndex * 18;
    this.scheduleTone(ctx, baseFreq, now, 0.055, 'square', 0.14, baseFreq * 0.65);
    this.scheduleTone(ctx, baseFreq * 2.1, now, 0.03, 'triangle', 0.1);
  }

  public playDeposit(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 523.25, now, 0.09, 'sine', 0.2);
    this.scheduleTone(ctx, 659.25, now + 0.07, 0.12, 'sine', 0.22);
  }

  public playCashOut(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 659.25, now, 0.09, 'triangle', 0.2);
    this.scheduleTone(ctx, 523.25, now + 0.08, 0.14, 'triangle', 0.18);
  }

  public playSmallWin(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      this.scheduleTone(ctx, freq, now + idx * 0.085, 0.18, 'triangle', 0.22);
    });
  }

  /**
   * Original ~3.6-second celebratory melody for any 5-of-a-kind OR 4 Watermelons / 4 Grapes.
   * Returns exact duration in milliseconds so the UI can lock controls until it finishes.
   */
  public playBigWinMelody(): number {
    const durationMs = 3600;
    const ctx = this.ensureContext();
    if (!ctx) return durationMs;

    const now = ctx.currentTime;
    // Original upbeat arpeggiated phrase in D major
    const melody: Array<[number, number, number]> = [
      // [freqHz, offsetSec, lengthSec]
      [587.33, 0.0, 0.18],   // D5
      [739.99, 0.18, 0.18],  // F#5
      [880.0, 0.36, 0.22],   // A5
      [1174.66, 0.58, 0.32], // D6
      [987.77, 0.92, 0.18],  // B5
      [880.0, 1.12, 0.18],   // A5
      [739.99, 1.32, 0.22],  // F#5
      [880.0, 1.56, 0.22],   // A5
      [987.77, 1.8, 0.18],   // B5
      [1108.73, 2.0, 0.2],   // C#6
      [1174.66, 2.22, 0.28], // D6
      [880.0, 2.52, 0.2],    // A5
      [1174.66, 2.74, 0.8],  // D6 hold
    ];

    const bass: Array<[number, number, number]> = [
      [146.83, 0.0, 0.85],   // D3
      [196.0, 0.9, 0.85],    // G3
      [220.0, 1.8, 0.85],    // A3
      [146.83, 2.7, 0.85],   // D3
    ];

    for (const [freq, offset, len] of melody) {
      this.scheduleTone(ctx, freq, now + offset, len, 'triangle', 0.26);
      this.scheduleTone(ctx, freq * 2, now + offset, len * 0.7, 'sine', 0.08);
    }

    for (const [freq, offset, len] of bass) {
      this.scheduleTone(ctx, freq, now + offset, len, 'sawtooth', 0.1);
    }

    return durationMs;
  }

  /**
   * Original ~20-second progressive jackpot fanfare.
   * Returns exact duration in milliseconds so the UI locks controls until completion.
   */
  public playJackpotFanfare(): number {
    const durationMs = 20000;
    const ctx = this.ensureContext();
    if (!ctx) return durationMs;

    const now = ctx.currentTime;
    // Original 4-section brass/chime progression spanning ~20.0 seconds (in C major / G major / C major)
    const chords: Array<{ start: number; duration: number; root: number; triad: number[] }> = [
      // Section 1: Grand opening (0 - 5s)
      { start: 0.0, duration: 1.25, root: 130.81, triad: [523.25, 659.25, 783.99] },
      { start: 1.25, duration: 1.25, root: 174.61, triad: [523.25, 698.46, 880.0] },
      { start: 2.5, duration: 1.25, root: 196.0, triad: [587.33, 783.99, 987.77] },
      { start: 3.75, duration: 1.25, root: 130.81, triad: [523.25, 659.25, 1046.5] },
      // Section 2: Rising celebration (5 - 10s)
      { start: 5.0, duration: 1.25, root: 164.81, triad: [659.25, 783.99, 987.77] },
      { start: 6.25, duration: 1.25, root: 174.61, triad: [698.46, 880.0, 1046.5] },
      { start: 7.5, duration: 1.25, root: 146.83, triad: [587.33, 880.0, 1174.66] },
      { start: 8.75, duration: 1.25, root: 196.0, triad: [783.99, 987.77, 1174.66] },
      // Section 3: Shimmering climax (10 - 15s)
      { start: 10.0, duration: 1.25, root: 130.81, triad: [523.25, 783.99, 1046.5] },
      { start: 11.25, duration: 1.25, root: 220.0, triad: [659.25, 880.0, 1318.51] },
      { start: 12.5, duration: 1.25, root: 174.61, triad: [698.46, 1046.5, 1396.91] },
      { start: 13.75, duration: 1.25, root: 196.0, triad: [783.99, 1174.66, 1567.98] },
      // Section 4: Triumphant finale (15 - 20s)
      { start: 15.0, duration: 1.2, root: 130.81, triad: [523.25, 659.25, 1046.5] },
      { start: 16.2, duration: 1.2, root: 174.61, triad: [698.46, 880.0, 1396.91] },
      { start: 17.4, duration: 1.1, root: 196.0, triad: [783.99, 987.77, 1567.98] },
      { start: 18.5, duration: 1.45, root: 130.81, triad: [523.25, 659.25, 783.99, 1046.5] },
    ];

    for (const chord of chords) {
      // Warm bass pulse
      this.scheduleTone(ctx, chord.root, now + chord.start, chord.duration * 0.92, 'sawtooth', 0.12);

      // Rhythmic arpeggio over the chord
      const stepCount = 5;
      const stepLen = chord.duration / stepCount;
      for (let i = 0; i < stepCount; i++) {
        const noteFreq = chord.triad[i % chord.triad.length];
        const t = now + chord.start + i * stepLen;
        this.scheduleTone(ctx, noteFreq, t, stepLen * 0.95, 'triangle', 0.22);
        this.scheduleTone(ctx, noteFreq * 2, t, stepLen * 0.5, 'sine', 0.07);
      }
    }

    // Final sustained chord shimmer at 18.5s - 19.95s
    const finaleNotes = [523.25, 659.25, 783.99, 1046.5, 1318.51];
    for (const freq of finaleNotes) {
      this.scheduleTone(ctx, freq, now + 18.5, 1.45, 'triangle', 0.14);
    }

    return durationMs;
  }

  public playCardDeal(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 520, now, 0.045, 'triangle', 0.16, 260);
    this.scheduleTone(ctx, 290, now + 0.02, 0.04, 'sine', 0.1, 180);
  }

  public playLose(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 280, now, 0.14, 'sawtooth', 0.14, 190);
    this.scheduleTone(ctx, 190, now + 0.12, 0.22, 'triangle', 0.16, 120);
  }

  public playWheelTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 780, now, 0.025, 'triangle', 0.09, 420);
  }

  public playCrashBoom(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 160, now, 0.35, 'sawtooth', 0.28, 38);
    this.scheduleTone(ctx, 95, now, 0.45, 'square', 0.2, 28);
  }

  public playPlinkoPeg(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const pitch = 620 + Math.random() * 240;
    this.scheduleTone(ctx, pitch, now, 0.03, 'sine', 0.08, pitch * 0.85);
  }

  public playPlinkoSlot(isWin: boolean): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    if (isWin) {
      this.scheduleTone(ctx, 587.33, now, 0.1, 'triangle', 0.2);
      this.scheduleTone(ctx, 880, now + 0.07, 0.16, 'triangle', 0.22);
    } else {
      this.scheduleTone(ctx, 220, now, 0.12, 'triangle', 0.13, 150);
    }
  }

  public playMineGem(step: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = Math.min(1320, 440 * Math.pow(1.09, step));
    this.scheduleTone(ctx, freq, now, 0.14, 'triangle', 0.22);
    this.scheduleTone(ctx, freq * 1.5, now + 0.04, 0.12, 'sine', 0.1);
  }

  public playCaseTick(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 640, now, 0.022, 'square', 0.06, 480);
  }

  public playCaseReveal(isProfit: boolean): void {
    if (isProfit) {
      this.playSmallWin();
    } else {
      this.playLose();
    }
  }

  /**
   * 100% original procedural melody in D Phrygian Dominant (Hijaz) scale
   * for the Slots Books 10 Free Spins bonus trigger.
   */
  public playBooksBonusMelody(): number {
    const durationMs = 2800;
    const ctx = this.ensureContext();
    if (!ctx) return durationMs;

    const now = ctx.currentTime;
    // Original Hijaz scale phrase: D5, Eb5, F#5, G5, A5, Bb5, A5, G5, F#5, Eb5, D5 -> A5 -> D6
    const notes: Array<[number, number, number]> = [
      [587.33, 0.0, 0.22],   // D5
      [622.25, 0.22, 0.16],  // Eb5
      [739.99, 0.38, 0.28],  // F#5
      [783.99, 0.66, 0.18],  // G5
      [880.0, 0.84, 0.28],   // A5
      [932.33, 1.12, 0.18],  // Bb5
      [880.0, 1.3, 0.2],     // A5
      [739.99, 1.5, 0.24],   // F#5
      [622.25, 1.74, 0.18],  // Eb5
      [587.33, 1.92, 0.22],  // D5
      [880.0, 2.14, 0.2],    // A5
      [1174.66, 2.34, 0.44], // D6
    ];

    // Warm drone bass on D3 + A3
    this.scheduleTone(ctx, 146.83, now, 2.75, 'sawtooth', 0.08);
    this.scheduleTone(ctx, 220.0, now, 2.75, 'triangle', 0.06);

    for (const [freq, offset, len] of notes) {
      this.scheduleTone(ctx, freq, now + offset, len, 'triangle', 0.24);
      this.scheduleTone(ctx, freq * 1.5, now + offset, len * 0.65, 'sine', 0.05);
    }

    return durationMs;
  }

  /**
   * 100% original procedural crystalline shimmer swell + sparkling harmonic arpeggio
   * for the Slots Jewels expanding Star Wild animation.
   */
  public playJewelsWildExpand(): number {
    const durationMs = 1350;
    const ctx = this.ensureContext();
    if (!ctx) return durationMs;

    const now = ctx.currentTime;
    // Rising crystalline whoosh sweep
    this.scheduleTone(ctx, 260, now, 0.55, 'sine', 0.16, 1046.5);
    this.scheduleTone(ctx, 390, now + 0.05, 0.55, 'triangle', 0.12, 1567.98);

    // Sparkling major-9th crystal chimes as the giant star locks into place
    const sparkles: Array<[number, number, number]> = [
      [523.25, 0.12, 0.35],  // C5
      [659.25, 0.22, 0.35],  // E5
      [783.99, 0.32, 0.38],  // G5
      [987.77, 0.42, 0.4],   // B5
      [1174.66, 0.52, 0.45], // D6
      [1567.98, 0.64, 0.55], // G6
      [2093.0, 0.76, 0.55],  // C7
    ];

    for (const [freq, offset, len] of sparkles) {
      this.scheduleTone(ctx, freq, now + offset, len, 'sine', 0.18);
      this.scheduleTone(ctx, freq * 2, now + offset, len * 0.5, 'triangle', 0.06);
    }

    return durationMs;
  }

  /**
   * Short procedural page-flip tick while the Book cycles through candidate expanding symbols.
   */
  public playBookPageFlip(step = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freq = 340 + (step % 7) * 45;
    this.scheduleTone(ctx, freq, now, 0.045, 'triangle', 0.15, freq * 1.25);
  }

  /**
   * Procedural lock-in chime when the Special Expanding Symbol is selected.
   */
  public playBookSymbolLocked(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    this.scheduleTone(ctx, 587.33, now, 0.22, 'triangle', 0.24);       // D5
    this.scheduleTone(ctx, 739.99, now + 0.08, 0.24, 'triangle', 0.24); // F#5
    this.scheduleTone(ctx, 880.0, now + 0.16, 0.28, 'triangle', 0.25);  // A5
    this.scheduleTone(ctx, 1174.66, now + 0.24, 0.55, 'sine', 0.26);    // D6
  }

  /**
   * Original rising procedural shimmer/boom played as each reel expands into the Special Symbol.
   */
  public playBooksReelExpand(reelOrderIndex: number): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Rising D Hijaz / fifth intervals per expanding reel (0..4)
    const roots = [293.66, 369.99, 440.0, 587.33, 739.99];
    const base = roots[Math.min(roots.length - 1, Math.max(0, reelOrderIndex))];
    this.scheduleTone(ctx, base, now, 0.28, 'sawtooth', 0.12, base * 1.5);
    this.scheduleTone(ctx, base * 2, now + 0.03, 0.3, 'triangle', 0.22, base * 2.5);
    this.scheduleTone(ctx, base * 3, now + 0.07, 0.24, 'sine', 0.1);
  }
}
