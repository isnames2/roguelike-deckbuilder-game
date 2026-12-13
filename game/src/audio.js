// audio.js — all sound is synthesized with WebAudio; there are no audio files.
// A tiny synth: short tones for clicks and card plays, a noise burst for hits,
// a little arpeggio for victories. M toggles mute; sounds start only after
// the player's first interaction (browsers block audio before a gesture).
'use strict';

function makeAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          this.ctx = new AC();
        } catch (e) { this.ctx = null; }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, vol, when) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const t0 = ctx.currentTime + (when || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(vol || 0.12, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    noise(dur, vol) {
      const ctx = this.ensure();
      if (!ctx || this.muted) return;
      const len = Math.floor(ctx.sampleRate * dur);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = vol || 0.15;
      src.buffer = buf;
      src.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    },
    click() { this.tone(660, 0.06, 'triangle', 0.08); },
    playCard() { this.tone(520, 0.08, 'triangle', 0.10); this.tone(780, 0.10, 'triangle', 0.08, 0.05); },
    hit() { this.noise(0.12, 0.18); this.tone(140, 0.14, 'sawtooth', 0.10); },
    block() { this.tone(220, 0.10, 'square', 0.06); },
    coin() { this.tone(880, 0.07, 'sine', 0.10); this.tone(1320, 0.12, 'sine', 0.10, 0.07); },
    heal() { this.tone(440, 0.12, 'sine', 0.10); this.tone(660, 0.16, 'sine', 0.10, 0.09); },
    enemyDie() { this.noise(0.25, 0.15); this.tone(90, 0.3, 'sawtooth', 0.10); },
    victory() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.11, i * 0.11));
    },
    defeat() {
      const notes = [392, 330, 262, 196];
      notes.forEach((f, i) => this.tone(f, 0.3, 'sine', 0.10, i * 0.16));
    },
  };
  return audio;
}
