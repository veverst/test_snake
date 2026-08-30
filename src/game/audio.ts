/* Tiny WebAudio synth for arcade blips — created lazily on first user gesture. */

class Sfx {
  muted = false;
  private ctx: AudioContext | null = null;

  ensure(): void {
    try {
      if (!this.ctx) {
        const AC =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (AC) this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === "suspended") void this.ctx.resume();
    } catch {
      /* audio unavailable */
    }
  }

  private tone(
    f0: number,
    f1: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    delay = 0
  ): void {
    if (this.muted) return;
    this.ensure();
    if (!this.ctx) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, f0), t0);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    } catch {
      /* ignore */
    }
  }

  turn(): void {
    this.tone(310, 360, 0.035, "triangle", 0.045);
  }

  eat(): void {
    this.tone(430, 680, 0.08, "square", 0.11);
    this.tone(660, 940, 0.09, "square", 0.09, 0.06);
  }

  golden(): void {
    [660, 880, 1100, 1470].forEach((f, i) => this.tone(f, f * 1.06, 0.1, "square", 0.1, i * 0.065));
  }

  die(): void {
    this.tone(320, 48, 0.55, "sawtooth", 0.15);
    this.tone(210, 38, 0.65, "square", 0.09, 0.07);
  }

  win(): void {
    [520, 660, 784, 1046, 1318].forEach((f, i) => this.tone(f, f, 0.14, "triangle", 0.11, i * 0.09));
  }

  start(): void {
    this.tone(240, 720, 0.2, "square", 0.09);
    this.tone(480, 960, 0.14, "square", 0.06, 0.12);
  }

  ui(): void {
    this.tone(520, 580, 0.05, "square", 0.06);
  }
}

export const sfx = new Sfx();
