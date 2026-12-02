// 8-bit Chiptune Web Audio Synthesizer for 臺師大拉屎大賽
(function (global) {
  class RetroAudio {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.bgmEnabled = true;
      this.bgmTimer = null;
      this.bgmStep = 0;
      this.bgmPlaying = false;
      this.bgmFast = false;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    playTone({
      type = 'square',
      freqStart = 440,
      freqEnd = null,
      duration = 0.08,
      gain = 0.12,
      delay = 0,
    }) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const vol = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
      }
      vol.gain.setValueAtTime(gain, now);
      vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(vol);
      vol.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    playNoise({ duration = 0.09, gain = 0.08, filterFreq = 900, delay = 0 }) {
      if (!this.sfxEnabled) return;
      const ctx = this.ensureContext();
      if (!ctx) return;

      const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration));
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(filterFreq, now);

      const vol = ctx.createGain();
      vol.gain.setValueAtTime(gain, now);
      vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

      src.connect(filter);
      filter.connect(vol);
      vol.connect(ctx.destination);
      src.start(now);
    }

    playPush(playerIdx, combo = 0) {
      const base = playerIdx === 0 ? 185 : 225;
      const boost = Math.min(180, combo * 8);
      this.playTone({
        type: 'square',
        freqStart: base + boost,
        freqEnd: base + boost + 55,
        duration: 0.045,
        gain: 0.06,
      });
    }

    playPlop(isGolden = false) {
      // Classic comedic bubble-plop
      this.playTone({
        type: 'triangle',
        freqStart: 290,
        freqEnd: 95,
        duration: 0.09,
        gain: 0.18,
      });
      this.playTone({
        type: 'sine',
        freqStart: 130,
        freqEnd: 420,
        duration: 0.08,
        gain: 0.14,
        delay: 0.055,
      });
      this.playNoise({ duration: 0.06, gain: 0.05, filterFreq: 420, delay: 0.01 });

      if (isGolden) {
        const notes = [523.25, 659.25, 783.99, 1046.5];
        notes.forEach((f, i) => {
          this.playTone({
            type: 'square',
            freqStart: f,
            duration: 0.08,
            gain: 0.1,
            delay: 0.04 + i * 0.05,
          });
        });
      }
    }

    playFever() {
      // Turbo fart + power-up chord
      this.playTone({
        type: 'sawtooth',
        freqStart: 120,
        freqEnd: 65,
        duration: 0.22,
        gain: 0.15,
      });
      this.playNoise({ duration: 0.24, gain: 0.11, filterFreq: 320 });
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        this.playTone({
          type: 'square',
          freqStart: f,
          duration: 0.09,
          gain: 0.09,
          delay: i * 0.045,
        });
      });
    }

    playCountdown(isGo = false) {
      this.playTone({
        type: 'square',
        freqStart: isGo ? 880 : 440,
        freqEnd: isGo ? 1174 : 440,
        duration: isGo ? 0.22 : 0.11,
        gain: 0.13,
      });
    }

    playUrgentTick() {
      this.playTone({
        type: 'square',
        freqStart: 960,
        freqEnd: 740,
        duration: 0.05,
        gain: 0.08,
      });
    }

    playVictory() {
      // Royal coronation 8-bit fanfare
      const melody = [
        { f: 523.25, d: 0.11, t: 0.0 },
        { f: 523.25, d: 0.11, t: 0.12 },
        { f: 523.25, d: 0.11, t: 0.24 },
        { f: 659.25, d: 0.22, t: 0.36 },
        { f: 587.33, d: 0.14, t: 0.6 },
        { f: 659.25, d: 0.14, t: 0.76 },
        { f: 783.99, d: 0.36, t: 0.92 },
        { f: 1046.5, d: 0.45, t: 1.3 },
      ];
      melody.forEach((n) => {
        this.playTone({
          type: 'square',
          freqStart: n.f,
          duration: n.d,
          gain: 0.12,
          delay: n.t,
        });
        this.playTone({
          type: 'triangle',
          freqStart: n.f * 0.5,
          duration: n.d,
          gain: 0.1,
          delay: n.t,
        });
      });
    }

    startBGM(fast = false) {
      this.bgmFast = fast;
      if (!this.bgmEnabled) return;
      this.stopBGM();
      this.bgmPlaying = true;
      this.bgmStep = 0;

      // Cheeky upbeat arcade melody (16 steps)
      const lead = [
        523, 0, 659, 587, 523, 0, 392, 440,
        523, 659, 784, 659, 587, 0, 494, 0,
        523, 0, 659, 784, 880, 784, 659, 523,
        587, 659, 523, 440, 392, 0, 523, 0,
      ];
      const bass = [
        130, 196, 130, 196, 146, 220, 146, 220,
        164, 246, 164, 246, 196, 146, 196, 146,
        130, 196, 130, 196, 174, 261, 174, 261,
        196, 293, 196, 146, 130, 196, 130, 0,
      ];

      const tick = () => {
        if (!this.bgmPlaying || !this.bgmEnabled) return;
        const ctx = this.ensureContext();
        if (ctx) {
          const i = this.bgmStep % lead.length;
          const stepDur = this.bgmFast ? 0.11 : 0.145;
          if (lead[i] > 0) {
            this.playBgmNote(lead[i], 'square', stepDur * 0.78, 0.038);
          }
          if (bass[i] > 0) {
            this.playBgmNote(bass[i], 'triangle', stepDur * 0.85, 0.055);
          }
          this.bgmStep++;
        }
        const intervalMs = this.bgmFast ? 115 : 155;
        this.bgmTimer = setTimeout(tick, intervalMs);
      };

      tick();
    }

    setBGMFast(fast) {
      this.bgmFast = fast;
    }

    playBgmNote(freq, type, duration, gainVal) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const vol = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      vol.gain.setValueAtTime(gainVal, now);
      vol.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(vol);
      vol.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    }

    stopBGM() {
      this.bgmPlaying = false;
      if (this.bgmTimer) {
        clearTimeout(this.bgmTimer);
        this.bgmTimer = null;
      }
    }
  }

  global.RetroAudio = RetroAudio;
})(window);
