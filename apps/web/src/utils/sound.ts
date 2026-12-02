class ChiptuneAudioEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    volume: number = 0.08,
    delay: number = 0,
    slideTo?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playBoard() {
    this.playTone(392, 0.07, 'square', 0.06, 0, 523.25);
  }

  public playTrioMatch(combo: number = 1) {
    // Crisp 8-bit 3-note arpeggio + door chime
    this.playTone(523.25, 0.08, 'square', 0.07, 0);
    this.playTone(659.25, 0.08, 'square', 0.07, 0.07);
    this.playTone(783.99, 0.14, 'square', 0.08, 0.14);
    this.playTone(1046.5, 0.18, 'triangle', 0.09, 0.21);

    if (combo >= 2) {
      this.playCombo(combo, 0.18);
    }
  }

  public playCombo(combo: number = 2, startDelay: number = 0) {
    // Escalating 8-bit combo streak fanfare (pitch rises with combo count)
    const semitoneShift = Math.min(9, Math.max(0, combo - 2) * 2);
    const ratio = Math.pow(2, semitoneShift / 12);
    const f1 = 659.25 * ratio;
    const f2 = 880.0 * ratio;
    const f3 = 1174.66 * ratio;

    this.playTone(f1, 0.07, 'square', 0.065, startDelay);
    this.playTone(f2, 0.08, 'square', 0.075, startDelay + 0.06);
    this.playTone(f3, 0.16, 'triangle', 0.095, startDelay + 0.12, f3 * 1.06);
    if (combo >= 4) {
      this.playTone(f3 * 1.25, 0.14, 'sine', 0.07, startDelay + 0.18);
    }
  }

  public playCourierBonus(streak: number = 2) {
    const step = Math.min(6, Math.max(0, streak - 2));
    const ratio = Math.pow(2, step / 12);
    this.playTone(880 * ratio, 0.06, 'square', 0.06, 0);
    this.playTone(1174.66 * ratio, 0.11, 'square', 0.07, 0.06);
  }

  public playNurseBuffer() {
    this.playTone(440, 0.12, 'triangle', 0.09, 0);
    this.playTone(554.37, 0.12, 'triangle', 0.09, 0.08);
    this.playTone(659.25, 0.22, 'triangle', 0.09, 0.16);
  }

  public playPropUse() {
    this.playTone(620, 0.06, 'triangle', 0.08, 0, 460);
  }

  public playShout() {
    this.playTone(720, 0.08, 'sawtooth', 0.07, 0, 960);
    this.playTone(960, 0.12, 'sawtooth', 0.07, 0.09, 720);
  }

  public playTroublemakerAlert() {
    this.playTone(220, 0.1, 'sawtooth', 0.06, 0);
    this.playTone(196, 0.14, 'sawtooth', 0.06, 0.11);
  }

  public playIceBreak() {
    this.playTone(1046.5, 0.05, 'triangle', 0.07, 0);
    this.playTone(1318.5, 0.09, 'sine', 0.07, 0.04);
  }

  public playSurgeArrive() {
    this.playTone(330, 0.07, 'triangle', 0.06, 0, 440);
    this.playTone(440, 0.11, 'triangle', 0.07, 0.07, 587.33);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, idx === 3 ? 0.28 : 0.1, 'square', 0.07, idx * 0.09);
    });
  }

  public playFail() {
    this.playTone(349.23, 0.14, 'sawtooth', 0.06, 0, 311.13);
    this.playTone(293.66, 0.16, 'sawtooth', 0.06, 0.15, 246.94);
    this.playTone(220.0, 0.3, 'sawtooth', 0.07, 0.32, 164.81);
  }

  public playAutoClear() {
    this.playTone(587.33, 0.07, 'triangle', 0.08, 0);
    this.playTone(783.99, 0.09, 'triangle', 0.08, 0.07);
    this.playTone(987.77, 0.14, 'triangle', 0.09, 0.15);
  }

  public playVipBoard() {
    this.playTone(659.25, 0.08, 'square', 0.07, 0);
    this.playTone(987.77, 0.14, 'square', 0.08, 0.08);
  }

  public playVipNotBoardedVoice() {
    if (this.muted || typeof window === 'undefined') return;
    // 8-bit dramatic alert chime
    this.playTone(440, 0.1, 'sawtooth', 0.08, 0);
    this.playTone(330, 0.12, 'sawtooth', 0.08, 0.1);
    this.playTone(523.25, 0.18, 'square', 0.08, 0.22);

    // Web Speech API Chinese voice synthesis: "我还没有上车！"
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('我还没有上车！');
        utter.lang = 'zh-CN';
        utter.rate = 1.08;
        utter.pitch = 1.25;
        utter.volume = 1.0;
        window.speechSynthesis.speak(utter);
      }
    } catch {
      // Fallback safely to 8-bit alert chime above
    }
  }

  public playTrainArrive() {
    // Metro regenerative brake deceleration + crisp 2-tone platform chime
    this.playTone(240, 0.34, 'triangle', 0.06, 0, 96);
    this.playTone(659.25, 0.1, 'sine', 0.06, 0.28);
    this.playTone(880.0, 0.16, 'sine', 0.07, 0.38);
  }

  public playTrainDepart() {
    // Metro door-closing warning beep-beep + accelerating traction hum
    this.playTone(987.77, 0.06, 'square', 0.05, 0);
    this.playTone(987.77, 0.06, 'square', 0.05, 0.1);
    this.playTone(110, 0.42, 'triangle', 0.07, 0.18, 340);
  }
}

export const soundEngine = new ChiptuneAudioEngine();
