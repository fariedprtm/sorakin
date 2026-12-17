/* SorakIN. — Upgraded Offline Web Audio Tactile & VFX Sound Engine (Zero External Assets) */
const SorakSound = (() => {
  let ctx = null;
  let muted = false;

  function getCtx() {
    if (muted) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch { return null; }
  }

  function play(freq, dur = 0.09, type = 'triangle', vol = 0.14, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  }

  function playNoise(dur, filterType, startFreq, endFreq, vol = 0.25, delay = 0) {
    const c = getCtx();
    if (!c) return;
    const t0 = c.currentTime + delay;
    const bufLen = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, bufLen, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    const src = c.createBufferSource();
    src.buffer = buf;
    const flt = c.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(startFreq, t0);
    flt.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);

    const g = c.createGain();
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(c.destination);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  return {
    toggle() { muted = !muted; return muted; },
    isMuted() { return muted; },
    tap() { play(600, 0.05, 'sine', 0.11); },
    tick() { play(860, 0.028, 'triangle', 0.09); },
    rouletteTick(progress = 0) {
      // Crisp escalating mechanical slot-roulette detent click + soft snare tap
      const freq = 520 + Math.round(Math.min(1, Math.max(0, progress)) * 540);
      play(freq, 0.032, 'triangle', 0.13);
      playNoise(0.026, 'bandpass', 1100 + progress * 700, 480, 0.09, 0);
    },
    rouletteReveal() {
      // Dramatic spotlight lock-in chord + bright cymbal shimmer
      playNoise(0.32, 'highpass', 3000, 1400, 0.2, 0);
      [[523.25, 0.12, 0], [659.25, 0.14, 0.06], [783.99, 0.18, 0.12], [1046.5, 0.34, 0.18]].forEach(([f, d, dl]) => play(f, d, 'triangle', 0.2, dl));
    },
    buzzerLock() {
      // Punchy TV game-show AirConsole buzzer lock signal!
      play(440, 0.08, 'sawtooth', 0.14, 0);
      play(660, 0.12, 'triangle', 0.19, 0.055);
      play(880, 0.26, 'sine', 0.22, 0.11);
    },
    pop() {
      playNoise(0.08, 'highpass', 1800, 420, 0.24, 0);
      play(380, 0.05, 'sine', 0.18, 0);
      play(820, 0.08, 'triangle', 0.16, 0.025);
    },
    hop() { play(480, 0.06, 'sine', 0.13); },
    pull() {
      play(220, 0.08, 'triangle', 0.15, 0);
      play(340, 0.1, 'triangle', 0.15, 0.06);
    },
    ladder() {
      [440, 554, 659, 880].forEach((f, i) => play(f, 0.09, 'sine', 0.15, i * 0.06));
    },
    slide() {
      [520, 420, 330, 240].forEach((f, i) => play(f, 0.08, 'triangle', 0.12, i * 0.06));
    },
    boom() {
      const c = getCtx();
      if (!c) return;
      const t0 = c.currentTime;
      // Sub-bass explosion thump
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(145, t0);
      o.frequency.exponentialRampToValueAtTime(28, t0 + 0.65);
      g.gain.setValueAtTime(0.36, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.7);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + 0.72);
      // Filtered acoustic rumble + crackle
      playNoise(0.82, 'lowpass', 1500, 75, 0.34, 0);
      playNoise(0.28, 'bandpass', 900, 220, 0.22, 0.04);
    },
    splat() {
      const c = getCtx();
      if (!c) return;
      const t0 = c.currentTime;
      playNoise(0.26, 'bandpass', 1100, 240, 0.26, 0);
      [0, 0.07, 0.14].forEach((d, i) => {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(340 - i * 45, t0 + d);
        o.frequency.exponentialRampToValueAtTime(95, t0 + d + 0.11);
        g.gain.setValueAtTime(0.18, t0 + d);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + d + 0.12);
        o.connect(g); g.connect(c.destination);
        o.start(t0 + d); o.stop(t0 + d + 0.13);
      });
    },
    splash() {
      playNoise(0.34, 'highpass', 2400, 620, 0.26, 0);
      [520, 680, 440, 760].forEach((f, i) => play(f, 0.07, 'sine', 0.11, i * 0.045));
    },
    deflate() {
      const c = getCtx();
      if (!c) return;
      const t0 = c.currentTime;
      const o = c.createOscillator();
      const lfo = c.createOscillator();
      const lfoGain = c.createGain();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(580, t0);
      o.frequency.exponentialRampToValueAtTime(140, t0 + 0.62);
      lfo.frequency.setValueAtTime(34, t0);
      lfoGain.gain.setValueAtTime(48, t0);
      lfo.connect(lfoGain); lfoGain.connect(o.frequency);
      g.gain.setValueAtTime(0.14, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.66);
      o.connect(g); g.connect(c.destination);
      o.start(t0); lfo.start(t0);
      o.stop(t0 + 0.68); lfo.stop(t0 + 0.68);
    },
    bell() {
      play(587.33, 0.12, 'triangle', 0.18, 0);
      play(880.0, 0.24, 'sine', 0.2, 0.09);
    },
    schoolBell() {
      // Crisp Indonesian classroom bell ("Teng-teng-teng!")
      [0, 0.22, 0.44].forEach(d => {
        play(1046.5, 0.28, 'sine', 0.2, d);
        play(2093, 0.22, 'triangle', 0.09, d);
      });
    },
    applause() {
      // Multi-hand synthesized crowd applause cascade!
      for (let i = 0; i < 14; i++) {
        const delay = i * 0.065 + (Math.random() * 0.03);
        const freq = 950 + Math.random() * 1100;
        playNoise(0.065, 'bandpass', freq, freq * 0.65, 0.15 + Math.random() * 0.08, delay);
      }
    },
    drumroll() {
      // Thrilling escalating classroom snare drumroll + cymbal hit!
      for (let i = 0; i < 16; i++) {
        const d = i * 0.062;
        const v = 0.08 + (i / 16) * 0.18;
        playNoise(0.045, 'bandpass', 580 + i * 25, 220, v, d);
        play(155 + i * 3, 0.04, 'triangle', v * 0.55, d);
      }
      playNoise(0.45, 'highpass', 3200, 1400, 0.26, 1.02);
      play(523.25, 0.28, 'triangle', 0.2, 1.02);
    },
    rocketBoost() {
      const c = getCtx();
      if (!c) return;
      const t0 = c.currentTime;
      playNoise(0.38, 'bandpass', 420, 1850, 0.24, 0);
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(180, t0);
      o.frequency.exponentialRampToValueAtTime(640, t0 + 0.34);
      g.gain.setValueAtTime(0.12, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.38);
      o.connect(g); g.connect(c.destination);
      o.start(t0); o.stop(t0 + 0.4);
    },
    hyperWarp() {
      playNoise(0.48, 'bandpass', 600, 3200, 0.26, 0);
      [440, 554, 659, 880, 1175].forEach((f, i) => play(f, 0.14, 'sine', 0.17, i * 0.055));
    },
    asteroidBonk() {
      play(210, 0.14, 'square', 0.12, 0);
      play(135, 0.22, 'triangle', 0.15, 0.08);
    },
    fanfare() {
      [[523, 0.1, 0], [523, 0.1, 0.1], [659, 0.12, 0.2], [784, 0.16, 0.32], [1046, 0.42, 0.48]].forEach(([f, d, t]) => play(f, d, 'triangle', 0.21, t));
    },
    wrong() {
      play(260, 0.13, 'sawtooth', 0.08, 0);
      play(195, 0.2, 'sawtooth', 0.08, 0.11);
    },
    win() {
      [[523, 0.11, 0], [659, 0.11, 0.09], [784, 0.13, 0.18], [1046, 0.34, 0.30]].forEach(([f, d, t]) => play(f, d, 'triangle', 0.19, t));
    }
  };
})();
