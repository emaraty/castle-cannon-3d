// Procedural Arabian Battle & 3D Physics Sound Synthesizer (Web Audio API)

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = false;
    this.musicTimer = null;
    this.currentBiome = 0;
    this.stepIndex = 0;
    this.lastImpactTime = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(muted) {
    this.muted = muted;
    if (muted) this.stopMusic();
    else if (!this.musicMuted) this.startMusic(this.currentBiome);
  }

  setMusicMuted(musicMuted) {
    this.musicMuted = musicMuted;
    if (musicMuted) this.stopMusic();
    else if (!this.muted) this.startMusic(this.currentBiome);
  }

  startMusic(biomeIndex = 0) {
    this.currentBiome = biomeIndex;
    this.stopMusic();
    if (this.muted || this.musicMuted) return;

    // Hijaz & Arabian adventure scales per biome (Hz)
    const scales = [
      [293.66, 311.13, 369.99, 392.0, 440.0, 466.16, 554.37, 587.33], // Desert Hijaz
      [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25], // Autumn Citadel
      [246.94, 293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25], // Coastal Fortress
      [220.0, 233.08, 277.18, 293.66, 329.63, 349.23, 415.3, 440.0], // Sunset Fire Keep
      [261.63, 277.18, 329.63, 349.23, 392.0, 415.3, 493.88, 523.25], // Arabian Nights
    ];
    const melodies = [
      [0, 2, 3, 4, 3, 2, 1, 0, 4, 5, 4, 3, 2, 3, 1, 0],
      [0, 3, 4, 5, 4, 3, 2, 0, 2, 4, 6, 5, 4, 2, 1, 0],
      [0, 2, 4, 5, 4, 2, 3, 1, 0, 4, 5, 7, 5, 4, 2, 0],
      [0, 1, 3, 4, 6, 4, 3, 1, 0, 3, 4, 5, 4, 3, 1, 0],
      [4, 3, 2, 0, 1, 2, 4, 5, 4, 2, 1, 0, 2, 3, 1, 0],
    ];

    const scale = scales[biomeIndex % scales.length];
    const pattern = melodies[biomeIndex % melodies.length];
    const tempoMs = [275, 290, 265, 245, 310][biomeIndex % 5];

    this.musicTimer = setInterval(() => {
      if (this.muted || this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex % pattern.length;
      const note = scale[pattern[step]];

      // Oud / Qanun plucked note
      if (step % 2 === 0 || step % 4 === 3) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note, now);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(1400, now);
        filter.frequency.exponentialRampToValueAtTime(380, now + 0.24);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.042, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);
        osc.connect(filter).connect(gain).connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.28);
      }

      // Darbuka / War Drum pulse (Dum / Tak)
      if (step % 4 === 0) {
        // Dum
        const dOsc = this.ctx.createOscillator();
        const dGain = this.ctx.createGain();
        dOsc.type = 'sine';
        dOsc.frequency.setValueAtTime(118, now);
        dOsc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
        dGain.gain.setValueAtTime(0.075, now);
        dGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        dOsc.connect(dGain).connect(this.ctx.destination);
        dOsc.start(now);
        dOsc.stop(now + 0.17);
      } else if (step % 4 === 2 || step % 8 === 7) {
        // Tak
        this.playNoiseBurst(0.035, 1800, 0.025);
      }

      this.stepIndex++;
    }, tempoMs);
  }

  stopMusic() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playNoiseBurst(duration, freq, volume, bandpass = false) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const bufSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.38));
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = bandpass ? 'bandpass' : 'lowpass';
    filter.frequency.setValueAtTime(freq, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter).connect(gain).connect(this.ctx.destination);
    src.start(now);
  }

  playCannonFire(type = 'standard') {
    this.unlock();
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;

    // Deep sub-bass punch
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(type === 'bomb' ? 140 : 175, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.34);
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.4);

    // Cannon crackle blast
    this.playNoiseBurst(0.32, 950, 0.34);
  }

  playImpact(material = 'stone', strength = 1) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastImpactTime < 55) return;
    this.lastImpactTime = nowMs;

    const vol = Math.min(0.28, 0.05 + strength * 0.025);
    const now = this.ctx.currentTime;

    if (material === 'wood') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220 + Math.random() * 110, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.09);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.11);
    } else {
      // Heavy stone thud
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110 + Math.random() * 40, now);
      osc.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      g.gain.setValueAtTime(vol * 1.15, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.16);
      this.playNoiseBurst(0.11, 520, vol * 0.7);
    }
  }

  playJarSplash() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    // Glass clink harmonics
    [1650, 2380, 3120].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f + Math.random() * 250, now + idx * 0.015);
      g.gain.setValueAtTime(0.11, now + idx * 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.18 + idx * 0.02);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + idx * 0.015);
      osc.stop(now + 0.22 + idx * 0.02);
    });

    // Wet juicy liquid splash sweep
    const spl = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    spl.type = 'sine';
    spl.frequency.setValueAtTime(280, now + 0.02);
    spl.frequency.exponentialRampToValueAtTime(860, now + 0.14);
    spl.frequency.exponentialRampToValueAtTime(210, now + 0.28);
    sg.gain.setValueAtTime(0.16, now + 0.02);
    sg.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    spl.connect(sg).connect(this.ctx.destination);
    spl.start(now + 0.02);
    spl.stop(now + 0.31);

    this.playNoiseBurst(0.24, 2400, 0.2, true);
  }

  playExplosion() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + 0.65);
    g.gain.setValueAtTime(0.42, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.72);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(340, now);
    osc.connect(lp).connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.75);

    this.playNoiseBurst(0.68, 720, 0.44);
  }

  playVictory() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.11;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.48);
    });
  }

  playDefeat() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [311.13, 293.66, 261.63, 220.0].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 600;
      const t = now + i * 0.16;
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      osc.connect(lp).connect(g).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }
}
