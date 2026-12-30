class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;

  constructor() {
    try {
      this.muted = localStorage.getItem('kotahidup_muted') === '1';
    } catch {
      this.muted = false;
    }
  }

  public setMuted(val: boolean) {
    this.muted = val;
    try {
      localStorage.setItem('kotahidup_muted', val ? '1' : '0');
    } catch {
      // ignore storage errors
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0
  ) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public click() {
    this.tone(520, 420, 0.055, 'triangle', 0.05);
  }

  public select() {
    this.tone(440, 620, 0.08, 'sine', 0.045);
  }

  public build() {
    this.tone(180, 95, 0.11, 'triangle', 0.11);
    this.tone(360, 540, 0.12, 'sine', 0.06, 0.05);
  }

  public demolish() {
    this.tone(150, 55, 0.16, 'sawtooth', 0.06);
    this.tone(95, 42, 0.18, 'square', 0.035, 0.04);
  }

  public coin() {
    this.tone(880, 880, 0.08, 'sine', 0.05);
    this.tone(1174, 1174, 0.14, 'sine', 0.05, 0.06);
  }

  public popCitizen() {
    this.tone(520, 780, 0.1, 'sine', 0.05);
  }

  public alert() {
    this.tone(320, 260, 0.18, 'triangle', 0.08);
    this.tone(260, 210, 0.22, 'triangle', 0.07, 0.16);
  }

  public mission() {
    this.tone(523, 523, 0.1, 'triangle', 0.07);
    this.tone(659, 659, 0.12, 'triangle', 0.07, 0.1);
    this.tone(392, 392, 0.22, 'triangle', 0.07, 0.22);
  }

  public error() {
    this.tone(190, 140, 0.12, 'sawtooth', 0.045);
  }
}

export const sound = new SoundEngine();
