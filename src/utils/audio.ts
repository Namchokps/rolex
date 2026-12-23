/**
 * Subtle synthesized horology sound effects using Web Audio API.
 * Strictly opt-in (only fires after user enables audio).
 */
class WatchAudio {
  private ctx: AudioContext | null = null;
  private enabled = false;

  public setEnabled(on: boolean) {
    this.enabled = on;
    if (on && !this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && on && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public isEnabled() {
    return this.enabled;
  }

  /** Crisp metallic click played when the watch reassembles */
  public playReassemblyClick() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Sharp transient metallic snap
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1850, now);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.045);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);

    // Subtle deep mechanical lock thud
    const body = this.ctx.createOscillator();
    const bodyGain = this.ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(220, now);
    body.frequency.exponentialRampToValueAtTime(72, now + 0.12);

    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.12, now + 0.006);
    bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    body.connect(bodyGain);
    bodyGain.connect(this.ctx.destination);
    body.start(now);
    body.stop(now + 0.15);
  }
}

export const watchAudio = new WatchAudio();
