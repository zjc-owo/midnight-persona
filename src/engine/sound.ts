const PENTATONIC_HZ = [523.25, 587.33, 659.25, 783.99, 880.0];

class MidnightSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private enabled = true;
  private tapStep = 0;
  private unlockBound = false;

  constructor() {
    this.bindFirstGestureUnlock();
  }

  private bindFirstGestureUnlock(): void {
    if (this.unlockBound || typeof window === "undefined") return;
    this.unlockBound = true;
    const unlock = () => {
      if (!this.enabled) return;
      const ctx = this.ensureContext();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock, { passive: true });
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(next ? 0.85 : 0, this.ctx.currentTime, 0.02);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      const compressor = this.ctx.createDynamicsCompressor();
      compressor.threshold.value = -12;
      compressor.knee.value = 18;
      compressor.ratio.value = 4;

      const master = this.ctx.createGain();
      master.gain.value = this.enabled ? 0.85 : 0;

      master.connect(compressor);
      compressor.connect(this.ctx.destination);
      this.masterGain = master;
    }
    return this.ctx;
  }

  private runWithContext(fn: (ctx: AudioContext, dest: AudioNode) => void): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    const dest = this.masterGain;
    if (!ctx || !dest) return;

    if (ctx.state === "suspended") {
      ctx
        .resume()
        .then(() => {
          if (this.enabled) fn(ctx, dest);
        })
        .catch(() => {});
    } else {
      fn(ctx, dest);
    }
  }

  /** Warm midnight kalimba/glass chime that steps softly through a pentatonic motif */
  public playTap(): void {
    this.runWithContext((ctx, dest) => {
      const now = ctx.currentTime + 0.005;
      const baseFreq = PENTATONIC_HZ[this.tapStep % PENTATONIC_HZ.length];
      this.tapStep += 1;

      // Fundamental warm body
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(baseFreq, now);
      gain1.gain.setValueAtTime(0.001, now);
      gain1.gain.linearRampToValueAtTime(0.24, now + 0.012);
      gain1.gain.exponentialRampToValueAtTime(0.0008, now + 0.28);

      // Gentle octave glass shimmer
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(baseFreq * 2, now);
      gain2.gain.setValueAtTime(0.001, now);
      gain2.gain.linearRampToValueAtTime(0.08, now + 0.01);
      gain2.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);

      osc1.connect(gain1);
      gain1.connect(dest);
      osc2.connect(gain2);
      gain2.connect(dest);

      osc1.start(now);
      osc1.stop(now + 0.3);
      osc2.start(now);
      osc2.stop(now + 0.18);
    });
  }

  /** Crisp subtle tactile tick for steppers, back nav, and filter switches */
  public playTick(): void {
    this.runWithContext((ctx, dest) => {
      const now = ctx.currentTime + 0.004;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.055);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now);
      osc.stop(now + 0.06);
    });
  }

  /** Warm electric-piano chord for entering observatory, calibration, or enabling sound */
  public playPulse(): void {
    this.runWithContext((ctx, dest) => {
      const now = ctx.currentTime + 0.008;
      const chord = [329.63, 392.0, 493.88, 587.33]; // Em7 / dreamy midnight voicing
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + idx * 0.055;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.16, start + 0.025);
        gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.52);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(start);
        osc.stop(start + 0.56);
      });
    });
  }

  /** Celestial ascending arpeggio for final Tarot Archetype reveal */
  public playReveal(): void {
    this.runWithContext((ctx, dest) => {
      const now = ctx.currentTime + 0.01;
      const notes = [261.63, 329.63, 392.0, 493.88, 587.33, 783.99];
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = now + i * 0.075;
        osc.type = i % 2 === 0 ? "triangle" : "sine";
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.18, start + 0.035);
        gain.gain.exponentialRampToValueAtTime(0.0006, start + 1.25);

        osc.connect(gain);
        gain.connect(dest);
        osc.start(start);
        osc.stop(start + 1.3);
      });
    });
  }
}

export const soundEngine = new MidnightSoundEngine();
