// Procedural 50-Level Dynamic Arabian War Music & 3D Physics Sound Synthesizer
// Every level 1..50 generates a distinct musical theme; Levels 25..50 shift into high-energy epic war battle music!

export class SoundManager {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.musicMuted = false;
    this.musicTimer = null;
    this.currentLevel = 1;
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
    else if (!this.musicMuted) this.startMusic(this.currentLevel);
  }

  setMusicMuted(musicMuted) {
    this.musicMuted = musicMuted;
    if (musicMuted) this.stopMusic();
    else if (!this.muted) this.startMusic(this.currentLevel);
  }

  // Generate a unique scale, tempo, melody, and intensity for each level 1..50
  getLevelTrack(levelNum) {
    const lvl = Math.max(1, levelNum || 1);
    const intense = lvl >= 25;

    // 8 distinct Arabian / Epic Maqam interval sets (semitones from root)
    const maqams = [
      [0, 1, 4, 5, 7, 8, 11, 12], // Hijaz
      [0, 2, 3, 5, 7, 8, 10, 12], // Nahawand
      [0, 1, 3, 5, 7, 8, 10, 12], // Kurd
      [0, 1, 4, 5, 7, 8, 10, 12], // Phrygian Dominant
      [0, 2, 3, 6, 7, 8, 11, 12], // Nawa Athar
      [0, 2, 4, 5, 7, 9, 11, 12], // Ajam Heroic
      [0, 2, 3, 5, 6, 8, 10, 12], // Saba Dramatic
      [0, 1, 4, 6, 7, 8, 11, 12], // Double Harmonic War
    ];

    // Shift root key across levels so every level feels musically distinct
    const roots = [220.0, 233.08, 246.94, 261.63, 277.18, 293.66, 311.13, 329.63, 196.0, 207.65];
    const rootHz = roots[(lvl * 3) % roots.length];
    const intervals = maqams[(lvl - 1) % maqams.length];
    const scale = intervals.map((semi) => rootHz * Math.pow(2, semi / 12));

    // Deterministic unique 16-step melody per level
    let seed = lvl * 7919 + 104729;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const melody = [];
    let cur = intense ? 4 : 0;
    for (let i = 0; i < 16; i++) {
      if (i === 0 || i === 15) {
        cur = 0;
      } else if (i === 8) {
        cur = intense ? 4 : 3;
      } else {
        const delta = Math.floor(nextRand() * 5) - 2;
        cur = Math.max(0, Math.min(7, cur + delta));
      }
      melody.push(cur);
    }

    // Tempo speeds up dramatically starting at Level 25 (intense epic war drums!)
    const baseTempoMs = intense
      ? Math.max(150, 205 - (lvl - 25) * 2) // 150–205ms (fast epic battle pace!)
      : 285 - (lvl % 6) * 10;              // 235–285ms (adventurous melodic pace)

    const leadWave = intense
      ? (lvl % 2 === 0 ? 'sawtooth' : 'square')
      : (lvl % 3 === 0 ? 'sine' : 'triangle');

    return { scale, melody, tempoMs: baseTempoMs, intense, leadWave, rootHz };
  }

  startMusic(levelNum = 1) {
    this.currentLevel = levelNum;
    this.stopMusic();
    if (this.muted || this.musicMuted) return;

    const track = this.getLevelTrack(levelNum);
    this.stepIndex = 0;

    this.musicTimer = setInterval(() => {
      if (this.muted || this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step = this.stepIndex % 16;
      const note = track.scale[track.melody[step]];

      if (track.intense) {
        // ========== EPIC BATTLE MODE (LEVELS 25 - 50) ==========
        // 1. Driving War Brass / Epic Lead Synth
        if (step % 2 === 0 || step === 7 || step === 13 || step === 15) {
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const gain = this.ctx.createGain();
          osc.type = track.leadWave;
          osc.frequency.setValueAtTime(note * (step >= 8 ? 1.0 : 1.0), now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(2100, now);
          filter.frequency.exponentialRampToValueAtTime(520, now + 0.17);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.044, now + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
          osc.connect(filter).connect(gain).connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.2);
        }

        // 2. Pulsing Low Battle Bass Ostinato (on every 2nd step)
        if (step % 2 === 0) {
          const bOsc = this.ctx.createOscillator();
          const bFilt = this.ctx.createBiquadFilter();
          const bGain = this.ctx.createGain();
          bOsc.type = 'sawtooth';
          const bassFreq = (step >= 8 && step < 12 ? track.scale[3] : track.rootHz) * 0.5;
          bOsc.frequency.setValueAtTime(bassFreq, now);
          bFilt.type = 'lowpass';
          bFilt.frequency.setValueAtTime(340, now);
          bGain.gain.setValueAtTime(0.068, now);
          bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          bOsc.connect(bFilt).connect(bGain).connect(this.ctx.destination);
          bOsc.start(now);
          bOsc.stop(now + 0.17);
        }

        // 3. Heavy Booming War Drums (double-kick heroic pattern)
        if (step === 0 || step === 3 || step === 6 || step === 8 || step === 10 || step === 14) {
          const kOsc = this.ctx.createOscillator();
          const kGain = this.ctx.createGain();
          kOsc.type = 'sine';
          kOsc.frequency.setValueAtTime(145, now);
          kOsc.frequency.exponentialRampToValueAtTime(42, now + 0.13);
          kGain.gain.setValueAtTime(0.115, now);
          kGain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
          kOsc.connect(kGain).connect(this.ctx.destination);
          kOsc.start(now);
          kOsc.stop(now + 0.16);
        }

        // 4. March Snare / War Cymbal Accent
        if (step % 4 === 2 || step === 15) {
          this.playNoiseBurst(0.065, 2400, 0.048, true);
        }
      } else {
        // ========== ADVENTURE ARABIAN MODE (LEVELS 1 - 24) ==========
        if (step % 2 === 0 || step % 4 === 3) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          const filter = this.ctx.createBiquadFilter();
          osc.type = track.leadWave;
          osc.frequency.setValueAtTime(note, now);
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(1450, now);
          filter.frequency.exponentialRampToValueAtTime(380, now + 0.24);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.042, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);
          osc.connect(filter).connect(gain).connect(this.ctx.destination);
          osc.start(now);
          osc.stop(now + 0.27);
        }

        // Darbuka Dum & Tak
        if (step % 4 === 0) {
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
          this.playNoiseBurst(0.035, 1800, 0.026);
        }
      }

      this.stepIndex++;
    }, track.tempoMs);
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

  playCannonFire(type = 'standard', level = 1) {
    this.unlock();
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime;
    const p = Math.max(0, Math.min(1, ((level || 1) - 1) / 49));

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type === 'mega' || level >= 35 ? 'sawtooth' : 'sine';
    const baseHz = type === 'mega' ? 115 : type === 'bomb' ? 135 : 178;
    const startHz = baseHz * (1 - p * 0.28); // Deeper heavier cannon boom on higher levels
    const endHz = Math.max(20, 32 - p * 10);
    const dur = 0.36 + p * 0.16;

    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(endHz, now + dur);

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(900 - p * 260, now);

    gain.gain.setValueAtTime((type === 'mega' ? 0.5 : 0.42) + p * 0.1, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur + 0.05);
    osc.connect(lp).connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.07);

    // Gunpowder crack + heavy siege rumble
    this.playNoiseBurst(0.28 + p * 0.18, (type === 'mega' ? 700 : 1020) - p * 260, 0.3 + p * 0.14);

    // Metallic breech / recoil clank on forged steel & imperial cannons (Levels 21+)
    if (level >= 21) {
      const clank = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      clank.type = 'triangle';
      clank.frequency.setValueAtTime(520 - p * 140, now + 0.03);
      clank.frequency.exponentialRampToValueAtTime(140, now + 0.16);
      cg.gain.setValueAtTime(0.11, now + 0.03);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      clank.connect(cg).connect(this.ctx.destination);
      clank.start(now + 0.03);
      clank.stop(now + 0.18);
    }
  }

  playClusterSplit() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    [520, 740, 980].forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.03);
      osc.frequency.exponentialRampToValueAtTime(180, now + idx * 0.03 + 0.14);
      g.gain.setValueAtTime(0.18, now + idx * 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.03 + 0.16);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now + idx * 0.03);
      osc.stop(now + idx * 0.03 + 0.17);
    });
    this.playNoiseBurst(0.18, 1600, 0.25, true);
  }

  playSeismicBlast() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(18, now + 0.95);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(260, now);
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
    osc.connect(lp).connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 1.05);
    this.playNoiseBurst(0.88, 520, 0.48);
  }

  vibrate(durationMs = 35, amplitude = 150) {
    const nowMs = performance.now();
    if (nowMs - (this.lastVibeTime || 0) < 55) return;
    this.lastVibeTime = nowMs;
    try {
      if (window.AndroidHaptics && typeof window.AndroidHaptics.vibrate === 'function') {
        window.AndroidHaptics.vibrate(Math.round(durationMs), Math.round(amplitude));
      } else if (navigator.vibrate) {
        navigator.vibrate(Math.round(durationMs));
      }
    } catch (_) {}
  }

  // Synthesize realistic dry stone/granite body + earth thud + tumbling gravel pebbles!
  _playStoneAcoustic(intensity = 1.0, withGravel = true, deepCrash = false) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const vol = Math.min(0.46, 0.12 + intensity * 0.042);

    // 1. Heavy Earth / Stone Slab Sub-Bass Thud (organic weight)
    const thud = this.ctx.createOscillator();
    const thudG = this.ctx.createGain();
    const thudLp = this.ctx.createBiquadFilter();
    thud.type = 'triangle';
    const baseHz = (deepCrash ? 66 : 84) + Math.random() * 18;
    thud.frequency.setValueAtTime(baseHz, now);
    thud.frequency.exponentialRampToValueAtTime(24, now + (deepCrash ? 0.24 : 0.15));
    thudLp.type = 'lowpass';
    thudLp.frequency.setValueAtTime(160, now);
    thudG.gain.setValueAtTime(vol * (deepCrash ? 1.35 : 1.0), now);
    thudG.gain.exponentialRampToValueAtTime(0.001, now + (deepCrash ? 0.26 : 0.16));
    thud.connect(thudLp).connect(thudG).connect(this.ctx.destination);
    thud.start(now);
    thud.stop(now + (deepCrash ? 0.28 : 0.18));

    // 2. Dry Granite / Sandstone Clack Resonance (two coupled rock modal bandpass bursts)
    const modes = [
      { freq: 245 + Math.random() * 90, q: 2.8, dur: 0.12, gain: vol * 0.95 },
      { freq: 620 + Math.random() * 240, q: 3.4, dur: 0.075, gain: vol * 0.55 },
    ];
    for (const m of modes) {
      const bufSize = Math.max(1, Math.floor(this.ctx.sampleRate * m.dur));
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        // Sharp rock transient attack followed by rapid natural stone damping
        const env = Math.pow(1 - i / bufSize, 2.2);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(m.freq, now);
      bp.Q.setValueAtTime(m.q, now);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(m.gain, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + m.dur);
      src.connect(bp).connect(g).connect(this.ctx.destination);
      src.start(now);
    }

    // 3. Cascading Pebbles, Crushed Mortar & Rolling Stone Grit (4-6 tiny staggered rock clicks!)
    if (withGravel) {
      const pebbleCount = deepCrash ? 6 : 3;
      for (let p = 0; p < pebbleCount; p++) {
        const delay = 0.045 + p * (0.032 + Math.random() * 0.028);
        const dur = 0.03 + Math.random() * 0.025;
        const bufSize = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
        const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufSize * 0.25));
        }
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.setValueAtTime(1100 + Math.random() * 1450, now + delay);
        hp.Q.setValueAtTime(2.2, now + delay);
        const g = this.ctx.createGain();
        const pVol = vol * (0.34 - p * 0.04) * (0.7 + Math.random() * 0.5);
        g.gain.setValueAtTime(Math.max(0.015, pVol), now + delay);
        g.gain.exponentialRampToValueAtTime(0.0005, now + delay + dur);
        src.connect(hp).connect(g).connect(this.ctx.destination);
        src.start(now + delay);
      }
    }
  }

  playStoneFall(strength = 4, mass = 2) {
    const nowMs = performance.now();
    if (nowMs - this.lastImpactTime < 65) return;
    this.lastImpactTime = nowMs;
    const weight = Math.min(10, strength * (0.65 + Math.min(2.5, mass * 0.22)));
    this._playStoneAcoustic(weight, true, weight >= 4.2);
    if (weight >= 2.8) {
      this.vibrate(Math.min(115, 28 + weight * 10), Math.min(245, 110 + weight * 18));
    }
  }

  playStoneShatter(heavy = false) {
    this._playStoneAcoustic(heavy ? 9.5 : 6.8, true, true);
    this.vibrate(heavy ? 120 : 75, heavy ? 250 : 195);
  }

  playImpact(material = 'stone', strength = 1) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastImpactTime < 58) return;
    this.lastImpactTime = nowMs;

    const vol = Math.min(0.32, 0.06 + strength * 0.028);
    const now = this.ctx.currentTime;

    if (material === 'wood') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210 + Math.random() * 95, now);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.095);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.12);
      this.playNoiseBurst(0.06, 820, vol * 0.45, true);
    } else {
      this._playStoneAcoustic(strength, strength >= 3.8, strength >= 6.5);
    }
  }

  playJarSplash() {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;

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
