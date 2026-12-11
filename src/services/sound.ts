/**
 * Soft, short Web Audio sound cues (DESIGN.md Section 8: correct, wrong, combo, level-up).
 * Works 100% offline with zero network requests and respects mute toggle.
 */

export type SoundCue = 'correct' | 'wrong' | 'combo' | 'level-up';

const MUTE_STORAGE_KEY = 'learnplay_muted';

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_STORAGE_KEY) === 'true';
    } catch {
      this.muted = false;
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(next: boolean): void {
    this.muted = next;
    try {
      localStorage.setItem(MUTE_STORAGE_KEY, String(next));
    } catch {
      // ignore storage errors
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'sine',
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(cue: SoundCue): void {
    if (this.muted) return;

    switch (cue) {
      case 'correct':
        this.playTone(523.25, 0, 0.11, 0.12, 'triangle'); // C5
        this.playTone(659.25, 0.08, 0.16, 0.12, 'triangle'); // E5
        break;
      case 'wrong':
        this.playTone(240, 0, 0.14, 0.11, 'sine');
        this.playTone(196, 0.09, 0.18, 0.1, 'sine');
        break;
      case 'combo':
        this.playTone(587.33, 0, 0.09, 0.11, 'triangle'); // D5
        this.playTone(739.99, 0.07, 0.09, 0.11, 'triangle'); // F#5
        this.playTone(880.0, 0.14, 0.18, 0.12, 'triangle'); // A5
        break;
      case 'level-up':
        this.playTone(523.25, 0, 0.12, 0.11, 'triangle');
        this.playTone(659.25, 0.1, 0.12, 0.11, 'triangle');
        this.playTone(783.99, 0.2, 0.14, 0.11, 'triangle');
        this.playTone(1046.5, 0.32, 0.28, 0.13, 'triangle');
        break;
    }
  }
}

export const soundEngine = new SoundEngine();
