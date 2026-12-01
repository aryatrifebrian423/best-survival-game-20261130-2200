// Emberfall Isle — sound. One job: every blip, thud and howl, synthesized live
// with the Web Audio API. No audio files, no network, nothing to download.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.enabled = true;
    this.ambientNodes = null;
  }

  /** Must be called from a user gesture at least once; afterwards it is safe. */
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || !this.enabled) return;
    try {
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch {
      /* audio is cosmetic; never let it break the game */
    }
  }

  noise(dur, vol, lowpass) {
    if (!this.ctx || !this.enabled) return;
    try {
      const t = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = lowpass || 1200;
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol || 0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.master);
      src.start(t);
    } catch {
      /* cosmetic only */
    }
  }

  pickup() { this.tone(660, 0.09, 'triangle', 0.16, 990); }
  chop() { this.noise(0.08, 0.22, 900); this.tone(180, 0.07, 'square', 0.08, 90); }
  hit() { this.noise(0.12, 0.3, 700); this.tone(140, 0.12, 'sawtooth', 0.12, 60); }
  hurt() { this.tone(220, 0.22, 'sawtooth', 0.18, 70); }
  craft() { this.tone(523, 0.1, 'triangle', 0.16); setTimeout(() => this.tone(784, 0.14, 'triangle', 0.16), 90); }
  build() { this.noise(0.2, 0.2, 500); this.tone(392, 0.16, 'triangle', 0.14, 523); }
  eat() { this.tone(440, 0.08, 'sine', 0.14, 660); setTimeout(() => this.tone(554, 0.08, 'sine', 0.12), 80); }
  howl() { this.tone(520, 0.9, 'sine', 0.07, 780); setTimeout(() => this.tone(780, 0.7, 'sine', 0.05, 520), 350); }
  stalker() { this.tone(90, 0.5, 'sawtooth', 0.12, 55); }
  storm() { this.noise(1.4, 0.14, 320); }
  dawn() { this.tone(392, 0.3, 'triangle', 0.12, 523); setTimeout(() => this.tone(659, 0.4, 'triangle', 0.12), 200); }
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.3, 'triangle', 0.15), i * 140)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'sawtooth', 0.1), i * 160)); }
  click() { this.tone(880, 0.05, 'square', 0.07); }
}
