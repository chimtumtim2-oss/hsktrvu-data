(() => {
  'use strict';

  const STORY_URL = './rpg/story.json?v=4';
  const SAVE_KEY = 'moyun_rpg_progress_v1';
  const CW = 640;
  const CH = 360;
  const NIGHT_DURATION_SEC = 600; // 10 real minutes: 23:00 -> 05:00 (100s / in-game hour)
  const MIDNIGHT_SEC = 100;
  const BOSS_TIME_SEC = 540;
  const SYS_LOCK_TIME = 11.0;

  let storyCache = null;
  let rootEl = null;
  let canvas = null;
  let ctx = null;
  let lightCanvas = null;
  let lightCtx = null;
  let baked = null;
  let activeWriter = null;
  let rafId = 0;
  let lastFrameTs = 0;
  let heartbeatAcc = 0;
  let stepAcc = 0;
  let slamSfxAcc = 0;
  let tickSfxAcc = 0;
  let shadowTimer = 14;
  let lastHudStamp = '';

  // ============================================================
  // 1. WEB AUDIO API HORROR SYNTHESIZER (0 MP3 + AMBIENT DRONE + VOLUME)
  // ============================================================
  const Sfx = (() => {
    let ac = null;
    let masterGain = null;
    let muted = false;
    let volume = 0.75;
    let ambNode = null;
    let ambGain = null;
    let ambMode = 'off'; // 'off' | 'dusk' | 'blood'

    function ensure() {
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
        masterGain = ac.createGain();
        masterGain.gain.value = muted ? 0 : volume;
        masterGain.connect(ac.destination);
      }
      if (ac.state === 'suspended') {
        try { ac.resume(); } catch (_) {}
      }
      return ac;
    }

    function updateMaster() {
      if (masterGain && ac) {
        masterGain.gain.setTargetAtTime(muted ? 0 : volume, ac.currentTime, 0.02);
      }
    }

    function noiseBuffer(a, dur) {
      const len = Math.max(1, Math.floor(a.sampleRate * dur));
      const buf = a.createBuffer(1, len, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    }

    function tone(freq, dur, type = 'square', vol = 0.09, delay = 0, freqEnd = null) {
      if (muted) return;
      const a = ensure();
      if (!a || !masterGain) return;
      const t0 = a.currentTime + delay;
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(masterGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    function noise(dur, filterFreq, vol = 0.1, delay = 0, q = 1.2) {
      if (muted) return;
      const a = ensure();
      if (!a || !masterGain) return;
      const t0 = a.currentTime + delay;
      const src = a.createBufferSource();
      src.buffer = noiseBuffer(a, dur);
      const flt = a.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(filterFreq, t0);
      flt.Q.setValueAtTime(q, t0);
      const g = a.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(flt);
      flt.connect(g);
      g.connect(masterGain);
      src.start(t0);
      src.stop(t0 + dur + 0.03);
    }

    function setAmbient(mode) {
      if (ambMode === mode) return;
      stopAmbient();
      ambMode = mode;
      if (mode === 'off') return;
      const a = ensure();
      if (!a || !masterGain) return;
      try {
        ambGain = a.createGain();
        ambGain.gain.value = 0.0001;
        ambGain.connect(masterGain);

        if (mode === 'dusk') {
          // Soft night wind (looped filtered noise)
          const src = a.createBufferSource();
          src.buffer = noiseBuffer(a, 2.5);
          src.loop = true;
          const flt = a.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.value = 260;
          src.connect(flt);
          flt.connect(ambGain);
          src.start();
          ambNode = src;
          ambGain.gain.setTargetAtTime(0.045, a.currentTime, 0.6);
        } else if (mode === 'blood') {
          // Eerie low sub-bass horror drone
          const osc = a.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.value = 46;
          const flt = a.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.value = 115;
          osc.connect(flt);
          flt.connect(ambGain);
          osc.start();
          ambNode = osc;
          ambGain.gain.setTargetAtTime(0.065, a.currentTime, 0.8);
        }
      } catch (_) {}
    }

    function stopAmbient() {
      ambMode = 'off';
      if (ambNode) {
        try { ambNode.stop(); ambNode.disconnect(); } catch (_) {}
        ambNode = null;
      }
      if (ambGain) {
        try { ambGain.disconnect(); } catch (_) {}
        ambGain = null;
      }
    }

    let stepAlt = false;
    return {
      isMuted: () => muted,
      getVolume: () => volume,
      setVolume(v) {
        volume = Math.max(0, Math.min(1, Number(v) || 0));
        if (volume > 0 && muted) muted = false;
        updateMaster();
      },
      toggleMute() {
        muted = !muted;
        updateMaster();
        return muted;
      },
      setAmbient,
      stopAmbient,
      shutdown() {
        stopAmbient();
        if (ac) {
          try { ac.close(); } catch (_) {}
          ac = null;
          masterGain = null;
        }
      },
      step() {
        stepAlt = !stepAlt;
        noise(0.045, stepAlt ? 340 : 270, 0.05, 0, 2.2);
        tone(stepAlt ? 94 : 78, 0.04, 'triangle', 0.04);
      },
      knock() {
        for (let i = 0; i < 3; i++) {
          const d = i * 0.22;
          tone(148 - i * 9, 0.085, 'triangle', 0.16, d, 68);
          noise(0.065, 500, 0.1, d, 2.0);
        }
      },
      slam(heavy = false) {
        const m = heavy ? 1.45 : 1.0;
        tone(112, 0.34, 'sawtooth', 0.19 * m, 0, 26);
        tone(56, 0.4, 'triangle', 0.24 * m, 0, 20);
        noise(0.3, 210, 0.22 * m, 0, 0.8);
      },
      lockClick() {
        noise(0.04, 1900, 0.14, 0, 3.2);
        tone(720, 0.045, 'square', 0.08, 0, 320);
        tone(520, 0.05, 'square', 0.07, 0.06, 260);
      },
      curtain() { noise(0.24, 920, 0.09, 0, 1.4); },
      switchClick() {
        noise(0.03, 2500, 0.12, 0, 3.0);
        tone(980, 0.025, 'square', 0.06, 0, 440);
      },
      zap() {
        noise(0.18, 2800, 0.16, 0, 0.7);
        tone(180, 0.18, 'sawtooth', 0.12, 0, 58);
      },
      wechat() {
        tone(880, 0.08, 'sine', 0.075, 0);
        tone(1175, 0.12, 'sine', 0.075, 0.09);
      },
      tick(urgent = false) {
        tone(urgent ? 1320 : 880, 0.03, 'square', urgent ? 0.085 : 0.048, 0, urgent ? 940 : 620);
      },
      heartbeat() {
        tone(56, 0.12, 'sine', 0.2, 0, 34);
        tone(50, 0.15, 'sine', 0.15, 0.17, 28);
      },
      pickup() {
        tone(523, 0.07, 'triangle', 0.08, 0);
        tone(659, 0.07, 'triangle', 0.08, 0.07);
        tone(784, 0.13, 'triangle', 0.08, 0.14);
      },
      ok() {
        tone(587, 0.07, 'triangle', 0.08, 0);
        tone(880, 0.13, 'triangle', 0.08, 0.07);
      },
      wrong() {
        tone(210, 0.14, 'sawtooth', 0.11, 0, 125);
        tone(140, 0.18, 'sawtooth', 0.11, 0.12, 82);
      },
      screech() {
        tone(680, 0.48, 'sawtooth', 0.17, 0, 140);
        tone(440, 0.54, 'square', 0.14, 0.04, 65);
        noise(0.46, 940, 0.19, 0, 0.7);
      },
      bloodMoon() {
        tone(108, 0.95, 'sawtooth', 0.13, 0, 72);
        tone(162, 0.95, 'triangle', 0.09, 0.08, 118);
      },
      dawn() {
        tone(392, 0.14, 'triangle', 0.08, 0);
        tone(494, 0.14, 'triangle', 0.08, 0.14);
        tone(587, 0.16, 'triangle', 0.08, 0.28);
        tone(784, 0.36, 'triangle', 0.09, 0.44);
      },
    };
  })();

  // ============================================================
  // 2. SAVE / LOAD PROGRESS (localStorage)
  // ============================================================
  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return null;
      return {
        maxUnlockedNight: Math.max(0, Math.min(4, Number(d.maxUnlockedNight) || 0)),
        currentNight: Math.max(0, Math.min(4, Number(d.currentNight) || 0)),
        inventory: Array.isArray(d.inventory) ? d.inventory.slice(0, 8) : ['battery'],
        missedWords: Array.isArray(d.missedWords) ? d.missedWords : [],
        volume: typeof d.volume === 'number' ? Math.max(0, Math.min(1, d.volume)) : 0.75,
        showPinyin: d.showPinyin !== false,
      };
    } catch (_) {
      return null;
    }
  }

  function saveProgress(maxUnlocked, curNightIdx) {
    try {
      const prev = loadProgress();
      const nextMax = Math.max(prev ? prev.maxUnlockedNight : 0, maxUnlocked);
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        maxUnlockedNight: Math.max(0, Math.min(4, nextMax)),
        currentNight: Math.max(0, Math.min(4, curNightIdx)),
        inventory: state.inventory.slice(0, 8),
        missedWords: Array.from(state.missedWords),
        volume: Sfx.getVolume(),
        showPinyin: state.showPinyin,
        updatedAt: Date.now(),
      }));
    } catch (_) {}
  }

  // ============================================================
  // 3. OFFSCREEN PROCEDURAL PIXEL-ART BAKER (16-BIT/32-BIT DETAIL)
  // ============================================================
  function mkCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return { c, g };
  }

  function ditherFill(g, x, y, w, h, c1, c2, step = 2) {
    g.fillStyle = c1;
    g.fillRect(x, y, w, h);
    g.fillStyle = c2;
    for (let py = y; py < y + h; py += step) {
      for (let px = x + (((py - y) / step) % 2 === 0 ? 0 : step); px < x + w; px += step * 2) {
        g.fillRect(px, py, 1, 1);
      }
    }
  }

  function bakePixelAssets() {
    if (baked) return baked;

    // ---- A. ROOM 404 FLOOR & WALL BACKDROP (640x360) ----
    const room = mkCanvas(CW, CH);
    const rg = room.g;

    // Outer shadow void
    rg.fillStyle = '#07050a';
    rg.fillRect(0, 0, CW, CH);

    // Top Cement Wall (x: 40..600, y: 12..106) with cracks, damp stains & dithering
    ditherFill(rg, 40, 12, 560, 94, '#2d2633', '#27202c', 2);
    // Upper plaster highlight band
    rg.fillStyle = '#362e3d';
    rg.fillRect(40, 12, 560, 6);
    // Moisture stains near ceiling corners
    ditherFill(rg, 44, 18, 46, 26, 'rgba(18,14,22,0.45)', 'rgba(10,8,14,0.35)', 2);
    ditherFill(rg, 540, 18, 56, 30, 'rgba(18,14,22,0.45)', 'rgba(10,8,14,0.35)', 2);
    // Hairline wall cracks
    rg.fillStyle = '#15101a';
    [[112, 26, 2, 16], [114, 42, 6, 2], [120, 44, 2, 14], [468, 22, 2, 22], [464, 44, 4, 2], [462, 46, 2, 12]].forEach(([x, y, w, h]) => rg.fillRect(x, y, w, h));
    // Exposed water pipe along left-top wall
    rg.fillStyle = '#3b4252';
    rg.fillRect(46, 12, 6, 94);
    rg.fillStyle = '#525c70';
    rg.fillRect(47, 12, 2, 94);
    rg.fillStyle = '#1b1f29';
    rg.fillRect(45, 36, 8, 3);
    rg.fillRect(45, 76, 8, 3);
    // Exposed conduit wire along right-top wall to switch/breaker
    rg.fillStyle = '#16121b';
    rg.fillRect(510, 22, 90, 2);
    rg.fillRect(584, 22, 2, 84);
    // Faded vintage dorm poster / old talisman on top-left wall
    rg.fillStyle = '#141018';
    rg.fillRect(142, 34, 34, 44);
    ditherFill(rg, 144, 36, 30, 40, '#8a7a63', '#756651', 2);
    rg.fillStyle = '#5c2624';
    rg.fillRect(154, 48, 10, 14);
    rg.fillStyle = '#c8322b';
    rg.fillRect(157, 37, 4, 4); // red pin

    // Baseboard molding
    rg.fillStyle = '#1d1722';
    rg.fillRect(40, 98, 560, 8);
    rg.fillStyle = '#42364a';
    rg.fillRect(40, 98, 560, 2);

    // Side & Bottom structural walls
    rg.fillStyle = '#1e1824';
    rg.fillRect(28, 12, 12, 326); // Left
    rg.fillRect(600, 12, 12, 326); // Right
    rg.fillRect(28, 324, 584, 26); // Bottom
    rg.fillStyle = '#382e40';
    rg.fillRect(38, 12, 2, 314);
    rg.fillRect(600, 12, 2, 314);

    // Weathered Dorm Wood-Plank Floor (x: 40..600, y: 106..324)
    const plankH = 14;
    const tones = ['#3d3138', '#362b32', '#42353d', '#33282f'];
    for (let y = 106; y < 324; y += plankH) {
      const rowIdx = Math.floor((y - 106) / plankH);
      let x = 40;
      let seg = 0;
      while (x < 600) {
        const w = Math.min(600 - x, 44 + ((rowIdx * 19 + seg * 37) % 36));
        const col = tones[(rowIdx + seg) % tones.length];
        rg.fillStyle = col;
        rg.fillRect(x, y, w, plankH);
        // Subtle wood grain lines
        rg.fillStyle = 'rgba(255,235,215,0.035)';
        rg.fillRect(x + 2, y + 3, w - 4, 1);
        rg.fillRect(x + 6, y + 9, w - 10, 1);
        // Dark grout / plank seam
        rg.fillStyle = 'rgba(8,5,12,0.45)';
        rg.fillRect(x, y + plankH - 1, w, 1);
        rg.fillRect(x + w - 1, y, 1, plankH);
        x += w;
        seg += 1;
      }
    }
    // Ambient Occlusion along all 4 room edges
    for (let i = 0; i < 10; i++) {
      rg.fillStyle = `rgba(5,3,9,${(0.32 - i * 0.03).toFixed(2)})`;
      rg.fillRect(40, 106 + i, 560, 1);
      rg.fillRect(40 + i, 106, 1, 218);
      rg.fillRect(599 - i, 106, 1, 218);
      rg.fillRect(40, 323 - i, 560, 1);
    }

    // ---- B. BUNK BED SPRITE (88x108) ----
    const bed = mkCanvas(88, 108);
    const bg = bed.g;
    // Contact shadow
    bg.fillStyle = 'rgba(0,0,0,0.42)';
    bg.fillRect(4, 96, 80, 10);
    // Dark outline
    bg.fillStyle = '#110d14';
    bg.fillRect(6, 4, 76, 98);
    // Metal frame
    bg.fillStyle = '#525f73';
    bg.fillRect(8, 6, 72, 94);
    bg.fillStyle = '#75859c';
    bg.fillRect(8, 6, 4, 94);
    bg.fillRect(76, 6, 4, 94);
    // Mattress & Pillow
    ditherFill(bg, 12, 12, 64, 82, '#d8d2c7', '#c7c0b4', 2);
    bg.fillStyle = '#f5f0e6';
    bg.fillRect(16, 16, 56, 18);
    bg.fillStyle = '#b8afa1';
    bg.fillRect(16, 32, 56, 3);
    // Crimson dorm blanket with folds
    ditherFill(bg, 12, 40, 64, 54, '#7a2028', '#661920', 2);
    bg.fillStyle = '#962933';
    bg.fillRect(12, 40, 64, 6);
    bg.fillStyle = '#521218';
    bg.fillRect(12, 46, 64, 2);
    bg.fillRect(18, 62, 50, 2);
    bg.fillRect(14, 78, 56, 2);
    // Metal ladder on right side
    bg.fillStyle = '#110d14';
    bg.fillRect(74, 34, 12, 54);
    bg.fillStyle = '#8b9bb4';
    bg.fillRect(75, 36, 2, 50);
    bg.fillRect(83, 36, 2, 50);
    for (let ly = 42; ly <= 78; ly += 12) bg.fillRect(75, ly, 10, 2);
    // Slippers on floor
    bg.fillStyle = '#2d4a6e';
    bg.fillRect(80, 94, 6, 10);
    bg.fillRect(72, 96, 6, 10);

    // ---- C. IRON LOCKER (closed & ajar, 56x82) ----
    function bakeLocker(ajar) {
      const lk = mkCanvas(56, 82);
      const lg = lk.g;
      lg.fillStyle = 'rgba(0,0,0,0.45)';
      lg.fillRect(4, 72, 48, 8);
      lg.fillStyle = '#0e1117';
      lg.fillRect(6, 4, 44, 72);
      ditherFill(lg, 8, 6, 40, 68, '#465363', '#3b4757', 2);
      // Top bevel highlight
      lg.fillStyle = '#68798f';
      lg.fillRect(8, 6, 40, 3);
      // Two doors split
      lg.fillStyle = '#1b222c';
      lg.fillRect(27, 9, 2, 63);
      // Vent louvers
      for (let vy = 15; vy <= 27; vy += 4) {
        lg.fillStyle = '#182029';
        lg.fillRect(12, vy, 12, 2);
        lg.fillRect(32, vy, 12, 2);
      }
      // Handles + rust spots
      lg.fillStyle = '#d99b26';
      lg.fillRect(23, 40, 2, 8);
      lg.fillRect(31, 40, 2, 8);
      lg.fillStyle = '#6e3a29';
      lg.fillRect(10, 62, 6, 4);
      lg.fillRect(38, 56, 5, 6);
      if (ajar) {
        lg.fillStyle = '#090b10';
        lg.fillRect(29, 10, 16, 62);
        lg.fillStyle = '#536275';
        lg.fillRect(44, 10, 8, 64);
      }
      return lk.c;
    }

    // ---- D. STUDY DESK (128x64) ----
    const desk = mkCanvas(128, 64);
    const dg = desk.g;
    dg.fillStyle = 'rgba(0,0,0,0.42)';
    dg.fillRect(4, 52, 120, 10);
    dg.fillStyle = '#140c0a';
    dg.fillRect(6, 6, 116, 48);
    // Wooden desk surface with grain
    ditherFill(dg, 8, 8, 112, 30, '#6e4934', '#613f2c', 2);
    dg.fillStyle = '#875c42';
    dg.fillRect(8, 8, 112, 3);
    // Desk front drawers
    dg.fillStyle = '#4a3022';
    dg.fillRect(8, 38, 112, 14);
    dg.fillStyle = '#291911';
    dg.fillRect(44, 40, 2, 12);
    dg.fillRect(84, 40, 2, 12);
    dg.fillStyle = '#c9a059';
    dg.fillRect(22, 44, 8, 2);
    dg.fillRect(60, 44, 8, 2);
    dg.fillRect(98, 44, 8, 2);
    // Stack of HSK books on left
    dg.fillStyle = '#1a1419';
    dg.fillRect(14, 12, 30, 20);
    dg.fillStyle = '#efe5d1';
    dg.fillRect(16, 14, 26, 16);
    dg.fillStyle = '#a82722';
    dg.fillRect(28, 14, 2, 16);
    // Small desk lamp
    dg.fillStyle = '#222630';
    dg.fillRect(52, 10, 12, 6);
    dg.fillStyle = '#d9b566';
    dg.fillRect(54, 16, 8, 8);
    // Steaming mug
    dg.fillStyle = '#d6dde6';
    dg.fillRect(72, 18, 9, 10);
    dg.fillStyle = '#6b3b1e';
    dg.fillRect(74, 20, 5, 4);
    // Smartphone silhouette on right (screen painted dynamically)
    dg.fillStyle = '#0d1117';
    dg.fillRect(92, 14, 18, 20);

    // ---- E. TOOLBOX / BACKPACK (42x34) ----
    const tbox = mkCanvas(42, 34);
    const tg = tbox.g;
    tg.fillStyle = 'rgba(0,0,0,0.45)';
    tg.fillRect(4, 26, 34, 6);
    tg.fillStyle = '#120a0d';
    tg.fillRect(5, 8, 32, 20);
    ditherFill(tg, 7, 10, 28, 16, '#962828', '#7d2020', 2);
    tg.fillStyle = '#bd3c3c';
    tg.fillRect(7, 10, 28, 3);
    tg.fillStyle = '#94a3b8';
    tg.fillRect(15, 5, 12, 4);
    tg.fillRect(18, 16, 6, 4);

    // ---- F. 32x48 CHARACTER SPRITE GENERATOR (4 DIRS x WALK/IDLE) ----
    function bakeChar(palette) {
      const dirs = ['down', 'up', 'left', 'right'];
      const out = {};
      dirs.forEach((dir) => {
        out[dir] = [0, 1, 2, 3].map((f) => {
          const sp = mkCanvas(32, 48);
          const g = sp.g;
          const stepL = f === 1 ? -2 : (f === 3 ? 2 : 0);
          const stepR = f === 1 ? 2 : (f === 3 ? -2 : 0);
          const bob = (f === 1 || f === 3) ? -1 : 0;

          // Oval shadow
          g.fillStyle = 'rgba(0,0,0,0.42)';
          g.fillRect(8, 42, 16, 5);
          g.fillRect(10, 41, 12, 7);

          // Shoes & Legs (with outline)
          g.fillStyle = '#0e0c14';
          g.fillRect(10, 34 + Math.min(0, stepL), 5, 10);
          g.fillRect(17, 34 + Math.min(0, stepR), 5, 10);
          g.fillStyle = '#252d3d';
          g.fillRect(11, 34 + Math.min(0, stepL), 3, 7);
          g.fillRect(18, 34 + Math.min(0, stepR), 3, 7);
          g.fillStyle = '#16161d';
          g.fillRect(11, 40 + Math.min(0, stepL), 3, 3);
          g.fillRect(18, 40 + Math.min(0, stepR), 3, 3);

          // Torso / Jacket (with dark pixel outline & shading)
          g.fillStyle = '#0e0c14';
          g.fillRect(8, 20 + bob, 16, 15);
          g.fillStyle = palette.coat;
          g.fillRect(9, 21 + bob, 14, 13);
          g.fillStyle = palette.coatHi;
          g.fillRect(10, 21 + bob, 5, 11);
          g.fillStyle = palette.shirt;
          if (dir === 'down') g.fillRect(14, 22 + bob, 4, 11);

          // Arms
          g.fillStyle = '#0e0c14';
          g.fillRect(6, 22 + bob + stepR * 0.5, 3, 11);
          g.fillRect(23, 22 + bob + stepL * 0.5, 3, 11);
          g.fillStyle = palette.coat;
          g.fillRect(7, 23 + bob + stepR * 0.5, 2, 8);
          g.fillRect(23, 23 + bob + stepL * 0.5, 2, 8);
          g.fillStyle = '#f2c7a5';
          g.fillRect(7, 30 + bob + stepR * 0.5, 2, 2);
          g.fillRect(23, 30 + bob + stepL * 0.5, 2, 2);

          // Head (outline + skin + shaded cheek)
          g.fillStyle = '#0e0c14';
          g.fillRect(8, 5 + bob, 16, 16);
          g.fillStyle = '#f2c7a5';
          g.fillRect(9, 7 + bob, 14, 13);
          g.fillStyle = '#deac87';
          g.fillRect(9, 17 + bob, 14, 3);

          // Hair
          g.fillStyle = palette.hair;
          g.fillRect(8, 4 + bob, 16, 6);
          g.fillStyle = palette.hairHi;
          g.fillRect(10, 5 + bob, 6, 2);

          if (dir === 'up') {
            g.fillStyle = palette.hair;
            g.fillRect(9, 8 + bob, 14, 11);
          } else if (dir === 'left') {
            g.fillStyle = palette.hair;
            g.fillRect(15, 8 + bob, 8, 10);
            g.fillStyle = '#12131c';
            g.fillRect(11, 13 + bob, 2, 3);
          } else if (dir === 'right') {
            g.fillStyle = palette.hair;
            g.fillRect(9, 8 + bob, 8, 10);
            g.fillStyle = '#12131c';
            g.fillRect(19, 13 + bob, 2, 3);
          } else {
            // Down: expressive eyes + optional glasses
            g.fillStyle = '#12131c';
            g.fillRect(12, 13 + bob, 2, 3);
            g.fillRect(18, 13 + bob, 2, 3);
            g.fillStyle = '#ffffff';
            g.fillRect(12, 13 + bob, 1, 1);
            g.fillRect(18, 13 + bob, 1, 1);
            if (palette.glasses) {
              g.fillStyle = '#94a3b8';
              g.fillRect(11, 12 + bob, 4, 1);
              g.fillRect(17, 12 + bob, 4, 1);
              g.fillRect(15, 13 + bob, 2, 1);
            }
          }
          return sp.c;
        });
      });
      return out;
    }

    // ---- G. TALL GROTESQUE ZOMBIE SPRITE (44x64) ----
    const zomb = mkCanvas(44, 64);
    const zg = zomb.g;
    zg.fillStyle = 'rgba(0,0,0,0.55)';
    zg.fillRect(8, 56, 28, 7);
    // Long gaunt legs
    zg.fillStyle = '#14171f';
    zg.fillRect(14, 40, 5, 18);
    zg.fillRect(24, 40, 5, 18);
    // Hunched tattered torso
    zg.fillStyle = '#0d0f14';
    zg.fillRect(10, 18, 24, 24);
    ditherFill(zg, 12, 20, 20, 20, '#36413b', '#27302c', 2);
    zg.fillStyle = '#7f1d1d';
    zg.fillRect(18, 26, 7, 9); // blood stain
    // Long outstretched clawed arms
    zg.fillStyle = '#4e6347';
    zg.fillRect(3, 18, 8, 22);
    zg.fillRect(33, 18, 8, 22);
    zg.fillStyle = '#b91c1c';
    zg.fillRect(4, 38, 2, 4);
    zg.fillRect(38, 38, 2, 4);
    // Tilted rotting head
    zg.fillStyle = '#0d0f14';
    zg.fillRect(13, 3, 18, 17);
    ditherFill(zg, 15, 5, 14, 13, '#728c63', '#5c7350', 2);
    // Glowing crimson eyes & gaping jaw
    zg.fillStyle = '#ef4444';
    zg.fillRect(17, 9, 3, 2);
    zg.fillRect(24, 10, 3, 2);
    zg.fillStyle = '#3b070a';
    zg.fillRect(18, 14, 7, 3);

    baked = {
      room: room.c,
      bed: bed.c,
      lockerClosed: bakeLocker(false),
      lockerAjar: bakeLocker(true),
      desk: desk.c,
      toolbox: tbox.c,
      player: bakeChar({ coat: '#3b4a66', coatHi: '#4e6285', shirt: '#e2e8f0', hair: '#18181f', hairHi: '#343647', glasses: true }),
      npcs: [
        bakeChar({ coat: '#2d6a4f', coatHi: '#40916c', shirt: '#f8fafc', hair: '#271d18', hairHi: '#4a372d', glasses: false }),
        bakeChar({ coat: '#6b4c8a', coatHi: '#8a64b0', shirt: '#fef3c7', hair: '#1c1917', hairHi: '#3d3632', glasses: false }),
        bakeChar({ coat: '#7c5338', coatHi: '#9c6a49', shirt: '#e2e8f0', hair: '#2e2b2b', hairHi: '#595353', glasses: true }),
      ],
      zombie: zomb.c,
    };
    return baked;
  }

  // ============================================================
  // 4. ROOM 404 COLLIDERS & INTERACTABLE HOTSPOTS (640x360)
  // ============================================================
  const ROOM_BOUNDS = { x1: 42, y1: 108, x2: 598, y2: 322 };

  const COLLIDERS = [
    { id: 'bed', x: 48, y: 112, w: 82, h: 98 },
    { id: 'locker', x: 46, y: 218, w: 48, h: 70 },
    { id: 'toolbox', x: 104, y: 282, w: 36, h: 28 },
    { id: 'desk', x: 426, y: 108, w: 118, h: 48 },
  ];

  const INTERACTABLES = [
    { id: 'window', x: 244, y: 104, w: 136, h: 28, anchorX: 312, anchorY: 88 },
    { id: 'desk', x: 420, y: 108, w: 130, h: 60, anchorX: 486, anchorY: 96 },
    { id: 'bed', x: 46, y: 110, w: 94, h: 104, anchorX: 90, anchorY: 114 },
    { id: 'locker', x: 44, y: 214, w: 62, h: 78, anchorX: 74, anchorY: 210 },
    { id: 'toolbox', x: 98, y: 276, w: 48, h: 38, anchorX: 122, anchorY: 272 },
    { id: 'switch', x: 568, y: 146, w: 34, h: 36, anchorX: 578, anchorY: 142 },
    { id: 'breaker', x: 568, y: 192, w: 34, h: 44, anchorX: 578, anchorY: 188 },
    { id: 'rules', x: 568, y: 248, w: 34, h: 52, anchorX: 578, anchorY: 242 },
    { id: 'door', x: 274, y: 292, w: 92, h: 34, anchorX: 320, anchorY: 292 },
  ];

  // ============================================================
  // 5. GAME STATE
  // ============================================================
  const keys = { w: false, a: false, s: false, d: false };
  const mouse = { x: CW / 2, y: CH / 2, active: false };

  const state = {
    open: false,
    story: null,
    phase: 'cutscene', // 'cutscene' | 'title' | 'play' | 'nightDone' | 'victory' | 'gameover'
    paused: false,
    overlay: null,     // null | 'wechat' | 'inventory' | 'rules' | 'peephole' | 'scavenge' | 'defense' | 'repair' | 'npc' | 'boss' | 'pause'
    cutsceneSec: 0,
    cutsceneFired: new Set(),
    nightIdx: 0,
    timeSec: 0,
    timeScale: 1,
    bloodTriggered: false,
    eclipseAnim: 0,    // 0 -> 1 over 2.5s at 00:00
    eyeBlink: 0,       // 0..1 blink closure
    nextBlinkIn: 7.0,
    bloodDrops: [],
    rain: [],
    dust: [],
    sparks: [],
    doorHp: 100,
    battery: 100,
    batteryDeadTimer: 0,
    roomLightOn: true,
    flashlightOn: true,
    blackoutActive: false,
    curtainClosed: false,
    curtainProgress: 0, // 0 open .. 1 closed (smooth slide)
    windowShadow: { active: false, timer: 0 },
    lampFlicker: 0,
    repairCooldown: 0,
    showPinyin: true,
    inventory: ['battery'],
    spotsDone: new Set(),
    missedWords: new Set(),
    tonightWords: [],
    player: { x: 320, y: 215, dir: 'down', walkFrame: 0, moving: false },
    nearTarget: null, // { id, label, anchorX, anchorY, npcIdx? }
    allies: [],       // [{ name, x, y, homeX, homeY, state, spriteIdx, line, hintCd, helpCd, panicMsg, panicUntil }]
    zombieAnim: null, // { x, y, targetY, timer, fatal }
    doorOpenAmt: 0,
    doorShake: 0,
    screenShake: 0,
    screenFlash: 0,
    flashColor: '220,38,38',
    corridorShadow: { active: false, x: 280, dir: 1 },
    wechatFeed: [],
    wechatDelivered: new Set(),
    wechatUnread: 0,
    eventQueue: [],
    activeEvent: null, // { type: 'knock'|'slam'|'boss', knock?, timer }
    bossTriggered: false,
    scavengeCtx: null,
    defenseCtx: null,
    repairCtx: null,
    npcCtx: null,
    toast: null,
    rewardClaimed: false,
    gameOverReason: '',
  };

  // ============================================================
  // 6. HELPERS & VOCAB SYNC (57 REAL HSK 1 BÀI 1–3 WORDS)
  // ============================================================
  function esc(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function speak(text) {
    if (typeof window.__moyunSpeak === 'function') {
      window.__moyunSpeak(text, null, { silentFail: true });
    }
  }

  function renderRichText(raw) {
    return esc(raw).replace(/\{\{([^|}]+)\|([^|}]+)\|([^}]+)\}\}/g, (_, zh, py, vi) => (
      `<button type="button" class="rpg-zh-tok" data-rpg-speak="${zh}" title="${vi} (${py})">` +
      `<span class="tok-hz">${zh}</span><span class="tok-py">${py}</span></button>`
    ));
  }

  function getLessonWords(lv, lessonNums) {
    const out = [];
    const seen = new Set();
    const pushWord = (w) => {
      if (!w) return;
      const word = String(w.word || '').trim();
      const vi = String(w.vi || w.meaning || '').trim();
      const pinyin = String(w.pinyin || w.py || '').trim();
      if (!word || !vi || seen.has(word)) return;
      seen.add(word);
      out.push({ word, pinyin, vi });
    };
    const br = window.__moyunBridge;
    if (br && typeof br.getStagesForLevel === 'function') {
      const stages = br.getStagesForLevel(lv) || [];
      stages.forEach((st) => {
        if (lessonNums.includes(Number(st.topicIndex)) && Array.isArray(st.words)) {
          st.words.forEach(pushWord);
        }
      });
    }
    if (out.length < 6 && storyCache && storyCache.fallbackVocab) {
      lessonNums.forEach((n) => {
        const list = storyCache.fallbackVocab[String(n)] || [];
        list.forEach(pushWord);
      });
    }
    return out;
  }

  function curNight() { return state.story ? state.story.nights[state.nightIdx] : null; }
  function itemInfo(id) { return (storyCache && storyCache.items && storyCache.items[id]) || { id, icon: '🎒', name: id, zh: '', desc: '' }; }

  function formatGameClock(sec) {
    const totalGameMins = Math.floor((Math.max(0, Math.min(NIGHT_DURATION_SEC, sec)) / 100) * 60);
    const hr = (23 + Math.floor(totalGameMins / 60)) % 24;
    const mn = totalGameMins % 60;
    return `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
  }

  function showToast(text, type = '', durMs = 3800) {
    state.toast = { text, type, until: performance.now() + durMs };
    updateHudDom();
  }

  function spawnDoorDust(count = 10) {
    for (let i = 0; i < count; i++) {
      state.dust.push({
        x: 278 + Math.random() * 84,
        y: 318 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 28,
        vy: -14 - Math.random() * 18,
        life: 0.55 + Math.random() * 0.45,
        size: Math.random() < 0.5 ? 2 : 3,
      });
    }
  }

  function triggerNpcPanic(msg) {
    state.allies.forEach((a) => {
      a.panicMsg = msg;
      a.panicUntil = performance.now() + 4500;
    });
  }

  // ============================================================
  // 7. EVENT SCHEDULER & NIGHT LIFECYCLE
  // ============================================================
  function buildNightEvents(night) {
    const events = [];
    const knocks = shuffle(night.knocks || []);
    let kCursor = 0;
    const nextKnock = () => (knocks.length ? knocks[kCursor++ % knocks.length] : null);

    const targetCount = Math.min(9, 6 + night.night); // 7..9 events
    const endWindow = night.bossSeal ? BOSS_TIME_SEC - 20 : NIGHT_DURATION_SEC - 24;
    const startWindow = MIDNIGHT_SEC + 15;
    const span = Math.max(120, endWindow - startWindow);
    const step = span / targetCount;

    for (let i = 0; i < targetCount; i++) {
      const jitter = (Math.random() - 0.35) * Math.min(12, step * 0.25);
      const t = Math.round(startWindow + i * step + jitter);
      const roll = Math.random();
      let type = 'knock';
      if (i === 1) type = 'windowShadow';
      else if (i === 3 && night.night >= 2) type = 'blackout';
      else if (i === 4 || i === targetCount - 1) type = 'slam';
      else if (roll < 0.2) type = 'blackout';
      else if (roll < 0.36) type = 'windowShadow';
      else if (roll < 0.6) type = 'slam';
      else type = 'knock';

      events.push({
        atSec: Math.max(MIDNIGHT_SEC + 12, Math.min(endWindow, t)),
        type,
        knock: type === 'knock' ? nextKnock() : null,
        fired: false,
      });
    }
    events.sort((a, b) => a.atSec - b.atSec);
    return events;
  }

  function startCutscene() {
    state.phase = 'cutscene';
    state.paused = false;
    state.overlay = null;
    state.cutsceneSec = 0;
    state.cutsceneFired = new Set();
    Sfx.setAmbient('dusk');
    renderShell();
    renderOverlayDom();
  }

  function showTitleScreen() {
    state.phase = 'title';
    state.paused = false;
    state.overlay = null;
    state.timeSec = 120;
    state.bloodTriggered = true;
    state.eclipseAnim = 1;
    state.curtainClosed = false;
    state.curtainProgress = 0;
    Sfx.setAmbient('blood');
    renderShell();
    renderOverlayDom();
  }

  function startNewGame() {
    state.inventory = ['battery'];
    state.missedWords = new Set();
    state.doorHp = 100;
    state.battery = 100;
    state.rewardClaimed = false;
    beginNight(0);
  }

  function continueSavedGame(forcedNightIdx = null) {
    const saved = loadProgress();
    if (saved) {
      state.inventory = saved.inventory.length ? saved.inventory.slice() : ['battery'];
      state.missedWords = new Set(saved.missedWords || []);
      beginNight(forcedNightIdx !== null ? forcedNightIdx : saved.currentNight);
    } else {
      startNewGame();
    }
  }

  function beginNight(idx) {
    activeWriter = null;
    state.nightIdx = Math.max(0, Math.min(state.story.nights.length - 1, idx));
    state.phase = 'play';
    state.paused = false;
    state.overlay = null;
    state.timeSec = 0;
    state.bloodTriggered = false;
    state.eclipseAnim = 0;
    state.eyeBlink = 0;
    state.nextBlinkIn = 7.0;
    state.bloodDrops = [];
    state.rain = Array.from({ length: 24 }, () => ({ x: Math.random(), y: Math.random(), spd: 0.45 + Math.random() * 0.6 }));
    state.dust = [];
    state.sparks = [];
    state.batteryDeadTimer = 0;
    state.doorHp = Math.max(70, Math.min(100, idx === 0 ? 100 : state.doorHp + 25));
    state.battery = Math.max(75, Math.min(100, idx === 0 ? 100 : state.battery + 30));
    state.roomLightOn = true;
    state.flashlightOn = true;
    state.blackoutActive = false;
    state.curtainClosed = false;
    state.curtainProgress = 0;
    state.windowShadow = { active: false, timer: 0 };
    state.lampFlicker = 0;
    state.repairCooldown = 0;
    state.spotsDone = new Set();
    state.allies = [];
    state.zombieAnim = null;
    state.doorOpenAmt = 0;
    state.doorShake = 0;
    state.screenShake = 0;
    state.screenFlash = 0;
    state.corridorShadow = { active: false, x: 280, dir: 1 };
    state.wechatFeed = [];
    state.wechatDelivered = new Set();
    state.wechatUnread = 0;
    state.activeEvent = null;
    state.bossTriggered = false;
    state.scavengeCtx = null;
    state.defenseCtx = null;
    state.repairCtx = null;
    state.npcCtx = null;
    state.gameOverReason = '';
    state.player = { x: 320, y: 215, dir: 'down', walkFrame: 0, moving: false };

    const night = curNight();
    const pool = getLessonWords(state.story.hskLevel || 1, night.lessonNums || [1]);
    const missed = pool.filter((w) => state.missedWords.has(w.word));
    const rest = shuffle(pool.filter((w) => !state.missedWords.has(w.word)));
    state.tonightWords = [...missed, ...rest];
    state.eventQueue = buildNightEvents(night);

    Sfx.setAmbient('dusk');
    saveProgress(state.nightIdx, state.nightIdx);
    renderShell();
    showToast(`🌙 ${night.title} — WASD đi · Click/Space tương tác · Q WeChat · E Kho đồ · F Đèn pin · R Quy Tắc`, '', 5000);
  }

  function triggerGameOver(reason) {
    if (state.phase === 'gameover' || state.phase === 'victory') return;
    state.overlay = null;
    state.activeEvent = null;
    state.gameOverReason = reason;
    state.phase = 'gameover';
    state.doorOpenAmt = 1;
    state.screenFlash = 0.88;
    state.flashColor = '220,38,38';
    state.screenShake = 18;
    state.zombieAnim = { x: 320, y: 318, targetY: state.player.y + 12, timer: 1.5, fatal: true };
    Sfx.slam(true);
    Sfx.screech();
    renderOverlayDom();
    updateHudDom();
  }

  function finishNight() {
    activeWriter = null;
    state.overlay = null;
    state.activeEvent = null;
    const isLast = state.nightIdx >= state.story.nights.length - 1;
    Sfx.setAmbient('off');
    Sfx.dawn();
    if (isLast) {
      saveProgress(state.story.nights.length - 1, state.story.nights.length - 1);
      state.phase = 'victory';
      if (!state.rewardClaimed && window.__moyunBridge && window.__moyunBridge.awardCredits) {
        state.rewardClaimed = true;
        window.__moyunBridge.awardCredits(state.story.rewardSc || 50);
      }
    } else {
      saveProgress(state.nightIdx + 1, state.nightIdx + 1);
      state.phase = 'nightDone';
    }
    renderOverlayDom();
    updateHudDom();
  }

  // ============================================================
  // 8. VOCAB QUIZZES, SYSTEM LOCK (11s), REPAIR & NPC SUPPORT
  // ============================================================
  function pickQuizWords(count) {
    const pool = state.tonightWords;
    if (!pool.length) return [];
    const missed = pool.filter((w) => state.missedWords.has(w.word));
    const rest = shuffle(pool.filter((w) => !state.missedWords.has(w.word)));
    const ordered = state.nightIdx >= 3 ? [...shuffle(missed), ...rest] : shuffle([...missed.slice(0, 2), ...rest]);
    return ordered.slice(0, Math.max(1, count));
  }

  function buildVocabQuestion(target) {
    const distractors = shuffle(state.tonightWords.filter((w) => w.word !== target.word)).slice(0, 2);
    return { target, options: shuffle([target, ...distractors]) };
  }

  function openOverlay(name) {
    keys.w = keys.a = keys.s = keys.d = false;
    state.overlay = name;
    renderOverlayDom();
    updateHudDom();
  }

  function closeOverlay() {
    if (state.overlay === 'defense' || state.overlay === 'boss') return;
    if (state.overlay === 'pause') state.paused = false;
    state.overlay = null;
    renderOverlayDom();
    updateHudDom();
  }

  function startScavenge(spotId) {
    const night = curNight();
    const spot = (night.spots || []).find((s) => s.id === spotId);
    if (!spot) return;
    if (state.spotsDone.has(spotId)) {
      showToast(`Bạn đã lục ${spot.label} rồi.`, '', 2200);
      return;
    }
    const picked = pickQuizWords(2);
    if (!picked.length) return;
    state.scavengeCtx = { spot, queue: picked.map((t) => buildVocabQuestion(t)), qIdx: 0, locked: false, feedback: null };
    openOverlay('scavenge');
  }

  function startDoorRepair() {
    if (state.doorHp >= 99) {
      showToast('🚪 Cửa sắt Phòng 404 hiện nguyên vẹn 100%.', '', 2200);
      return;
    }
    if (state.repairCooldown > 0) {
      showToast(`🔧 Chờ ${Math.ceil(state.repairCooldown)}s nữa mới có thể gia cố chốt cửa tiếp.`, '', 2400);
      return;
    }
    const picked = pickQuizWords(2);
    if (!picked.length) return;
    state.repairCtx = { queue: picked.map((t) => buildVocabQuestion(t)), qIdx: 0, locked: false, feedback: null };
    openOverlay('repair');
  }

  function startSystemLockDefense(count) {
    const hasLock = state.inventory.includes('lock');
    let finalCount = count;
    let lockNote = null;
    if (hasLock && finalCount > 1) {
      state.inventory.splice(state.inventory.indexOf('lock'), 1);
      finalCount = Math.max(1, finalCount - 1);
      lockNote = '🔒 Khóa sắt tự kích hoạt — giảm 1 câu hỏi chặn Zombie!';
    }
    const picked = pickQuizWords(finalCount);
    state.defenseCtx = {
      queue: picked.map((t) => buildVocabQuestion(t)),
      qIdx: 0,
      locked: false,
      timeLeft: SYS_LOCK_TIME,
      maxTime: SYS_LOCK_TIME,
      feedback: lockNote ? { type: 'ok', text: lockNote } : null,
    };
    tickSfxAcc = 0;
    openOverlay('defense');
  }

  function startNpcDialog(allyIdx) {
    const ally = state.allies[allyIdx];
    if (!ally) return;
    state.npcCtx = { allyIdx, ally, mode: 'menu', q: null, locked: false, feedback: null };
    openOverlay('npc');
    if (ally.line && ally.line.zh) speak(ally.line.zh);
  }

  function handleOptionPick(wordPicked, btn) {
    const mode = state.overlay;
    let q = null;
    let ctxObj = null;

    if (mode === 'scavenge') { ctxObj = state.scavengeCtx; q = ctxObj && ctxObj.queue[ctxObj.qIdx]; }
    else if (mode === 'defense') { ctxObj = state.defenseCtx; q = ctxObj && ctxObj.queue[ctxObj.qIdx]; }
    else if (mode === 'repair') { ctxObj = state.repairCtx; q = ctxObj && ctxObj.queue[ctxObj.qIdx]; }
    else if (mode === 'npc') { ctxObj = state.npcCtx; q = ctxObj && ctxObj.q; }

    if (!ctxObj || !q || ctxObj.locked) return;
    ctxObj.locked = true;
    const ok = wordPicked === q.target.word;
    speak(q.target.word);

    if (ok) {
      btn.classList.add('is-ok');
      Sfx.ok();
    } else {
      btn.classList.add('is-err');
      Sfx.wrong();
      state.missedWords.add(q.target.word);
      state.battery = Math.max(0, state.battery - 13);
      state.screenFlash = 0.45;
      state.flashColor = '239,68,68';
      state.screenShake = 6;
      if (mode === 'defense') state.doorHp = Math.max(0, state.doorHp - 8);
      // Flash battery meter red
      const batWrap = document.getElementById('rpg-stat-bat');
      if (batWrap) {
        batWrap.classList.remove('bat-shake');
        void batWrap.offsetWidth;
        batWrap.classList.add('bat-shake');
      }
      updateHudDom();
    }

    setTimeout(() => {
      if (!state.open || state.phase !== 'play') return;
      if (state.doorHp <= 0) {
        triggerGameOver('Cửa sắt Phòng 404 đã vỡ toang!');
        return;
      }
      if (!ok) {
        ctxObj.locked = false;
        ctxObj.feedback = { type: 'err', text: `⚡ Sai rồi (-13% Pin)! Đáp án là ${q.target.word} (${q.target.pinyin}).` };
        renderOverlayDom();
        return;
      }

      if (mode === 'npc') {
        const ally = ctxObj.ally;
        ally.helpCd = 55;
        if (state.battery < state.doorHp) {
          state.battery = Math.min(100, state.battery + 20);
          showToast(`🤝 ${ally.name} đã chia sẻ +20% Pin dự phòng cho bạn!`, 'ok', 3600);
        } else {
          state.doorHp = Math.min(100, state.doorHp + 15);
          showToast(`🤝 ${ally.name} đã ra gia cố chốt cửa giúp bạn (+15% HP cửa)!`, 'ok', 3600);
        }
        Sfx.pickup();
        state.npcCtx = null;
        state.overlay = null;
        renderOverlayDom();
        updateHudDom();
        return;
      }

      ctxObj.qIdx += 1;
      ctxObj.locked = false;
      ctxObj.feedback = null;

      if (ctxObj.qIdx < ctxObj.queue.length) {
        if (mode === 'defense') ctxObj.timeLeft = ctxObj.maxTime;
        renderOverlayDom();
      } else if (mode === 'scavenge') {
        state.spotsDone.add(ctxObj.spot.id);
        state.inventory.push(ctxObj.spot.rewardItem);
        const it = itemInfo(ctxObj.spot.rewardItem);
        Sfx.pickup();
        state.scavengeCtx = null;
        state.overlay = null;
        showToast(`✓ Tìm thấy ${it.icon} ${it.name} (${it.zh}) — bấm [E] mở Kho đồ!`, 'ok', 3800);
        renderOverlayDom();
        updateHudDom();
      } else if (mode === 'repair') {
        state.doorHp = Math.min(100, state.doorHp + 18);
        state.repairCooldown = 45;
        state.repairCtx = null;
        state.overlay = null;
        Sfx.lockClick();
        showToast('🔧 Gia cố chốt cửa thành công! (+18% HP cửa)', 'ok', 3400);
        renderOverlayDom();
        updateHudDom();
      } else {
        state.defenseCtx = null;
        state.overlay = null;
        state.activeEvent = null;
        state.doorShake = 0;
        showToast('🛡 Đẩy lùi Zombie thành công! Cánh cửa đã yên tĩnh trở lại.', 'ok', 3600);
        renderOverlayDom();
        updateHudDom();
      }
    }, ok ? 380 : 680);
  }

  // ============================================================
  // 9. DOOR DECISIONS, LIVING NPC ENTRY & BOSS SEAL (门)
  // ============================================================
  function spawnRescuedAlly() {
    const seats = [
      { homeX: 146, homeY: 162 },
      { homeX: 392, homeY: 168 },
      { homeX: 162, homeY: 238 },
    ];
    const idx = state.allies.length;
    if (idx >= seats.length) return;
    const npcLines = (state.story && state.story.npcLines) || [];
    const line = npcLines[idx % Math.max(1, npcLines.length)] || {
      name: `Bạn P.40${idx + 1}`,
      zh: '你好！谢谢你开门！',
      py: 'Nǐ hǎo! Xièxie nǐ kāimén!',
      vi: 'Chào bạn! Cảm ơn bạn đã mở cửa!',
      hint: 'Giữ chặt cửa và chú ý rèm cửa sổ nhé!',
    };
    state.doorOpenAmt = 1;
    state.allies.push({
      name: line.name,
      x: 320,
      y: 318,
      homeX: seats[idx].homeX,
      homeY: seats[idx].homeY,
      state: 'toDesk', // 'toDesk' -> 'drop' -> 'toHome' -> 'idle' | 'braceDoor'
      wait: 0,
      dir: 'up',
      walkFrame: 0,
      spriteIdx: idx % 3,
      line,
      hintCd: 0,
      helpCd: 0,
      panicMsg: '',
      panicUntil: 0,
    });
  }

  function handleDoorDecision(action) {
    if (!state.activeEvent || state.activeEvent.type !== 'knock') return;
    const k = state.activeEvent.knock;
    if (!k) return;

    if (action === 'open') {
      state.overlay = null;
      if (!k.isZombie) {
        state.activeEvent = null;
        state.doorHp = Math.min(100, state.doorHp + 10);
        state.battery = Math.min(100, state.battery + 15);
        Sfx.pickup();
        spawnRescuedAlly();
        showToast(`✓ Người thật vào phòng! ${k.reason} (+15% Pin, +10 HP cửa — Click vào bạn để hỏi manh mối / nhờ hỗ trợ!)`, 'ok', 4800);
        renderOverlayDom();
        updateHudDom();
      } else {
        state.doorHp = Math.max(0, state.doorHp - 28);
        state.doorOpenAmt = 1;
        state.screenFlash = 0.85;
        state.flashColor = '220,38,38';
        state.screenShake = 14;
        state.zombieAnim = { x: 320, y: 318, targetY: 248, timer: 0.72, fatal: false };
        Sfx.slam(true);
        Sfx.screech();
        spawnDoorDust(20);
        triggerNpcPanic('快挡住门！那是僵尸！(Mau chặn cửa!)');
        if (state.doorHp <= 0) {
          triggerGameOver(`Mở nhầm cửa cho Zombie! ${k.reason}`);
          return;
        }
        state.activeEvent = { type: 'slam', timer: 0 };
        showToast(`⚠ MỞ NHẦM ZOMBIE! ${k.reason} (-28% HP cửa) — Giải Hệ Thống ngay!`, 'err', 4200);
        startSystemLockDefense(2);
      }
    } else {
      state.overlay = null;
      if (k.isZombie) {
        state.activeEvent = { type: 'slam', timer: 0 };
        Sfx.slam(false);
        spawnDoorDust(14);
        triggerNpcPanic('挡住门！(Để mình phụ giữ cửa!)');
        showToast(`🛡 Đúng là Zombie! ${k.reason} — Giải khóa Hệ Thống để đẩy lùi!`, 'ok', 3600);
        startSystemLockDefense(2);
      } else {
        state.activeEvent = null;
        state.battery = Math.max(0, state.battery - 8);
        Sfx.wrong();
        showToast(`Chặn nhầm người thật (${k.reason}). Mất 8% Pin & lỡ tiếp tế.`, 'err', 4000);
        renderOverlayDom();
        updateHudDom();
      }
    }
  }

  function mountBossWriter(charStr) {
    const box = document.getElementById('rpg-boss-writer');
    if (!box) return;
    box.innerHTML = '';
    const hasTalisman = state.inventory.includes('talisman');
    if (typeof window.HanziWriter === 'undefined') {
      box.innerHTML = `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="boss-fallback">🧧 Dán bùa ${esc(charStr)}</button>`;
      return;
    }
    try {
      activeWriter = window.HanziWriter.create(box, charStr, {
        width: 192,
        height: 192,
        padding: 12,
        strokeColor: '#dc2626',
        outlineColor: hasTalisman ? '#fca5a5' : '#85654e',
        drawingColor: '#ef4444',
        showOutline: true,
        showCharacter: false,
      });
      activeWriter.quiz({
        onMistake: () => {
          Sfx.wrong();
          const dmg = hasTalisman ? 3 : 6;
          state.doorHp = Math.max(5, state.doorHp - dmg);
          state.battery = Math.max(1, state.battery - 6);
          state.screenShake = 6;
          updateHudDom();
        },
        onComplete: () => {
          speak(charStr);
          Sfx.ok();
          showToast(`🧧 Phong ấn chữ ${charStr} thành công! Bình minh đang lên!`, 'ok', 4200);
          finishNight();
        },
      });
    } catch (_) {
      box.innerHTML = `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="boss-fallback">🧧 Dán bùa ${esc(charStr)}</button>`;
    }
  }

  function useItem(itemId) {
    if (state.phase !== 'play') return;
    const idx = state.inventory.indexOf(itemId);
    if (idx === -1) return;
    if (itemId === 'battery') {
      state.inventory.splice(idx, 1);
      state.battery = Math.min(100, state.battery + 30);
      state.batteryDeadTimer = 0;
      Sfx.pickup();
      showToast('🔋 Đã dùng Pin dự phòng (+30% Pin)!', 'ok', 3000);
      renderOverlayDom();
      updateHudDom();
    } else if (itemId === 'tea') {
      state.inventory.splice(idx, 1);
      state.doorHp = Math.min(100, state.doorHp + 25);
      Sfx.pickup();
      showToast('🍵 Đã uống Trà nóng (+25% HP cửa)!', 'ok', 3000);
      renderOverlayDom();
      updateHudDom();
    } else {
      const it = itemInfo(itemId);
      showToast(`${it.icon} ${it.name}: ${it.desc}`, '', 3200);
    }
  }

  // ============================================================
  // 10. INTERACT WITH ROOM OBJECTS / NPCs
  // ============================================================
  function interactWithTarget(tgt) {
    if (state.phase !== 'play' || state.paused || state.overlay || !tgt) return;

    if (tgt.id === 'window') {
      Sfx.curtain();
      state.curtainClosed = !state.curtainClosed;
      if (state.curtainClosed && state.windowShadow.active) {
        state.windowShadow.active = false;
        state.windowShadow.timer = 0;
        showToast('🪟 Đã kéo rèm đóng kín kịp lúc! Con mắt / bóng đen đã bị chặn lại.', 'ok', 3200);
      } else {
        showToast(state.curtainClosed ? '🪟 Đã KÉO RÈM che cửa sổ song sắt.' : '🪟 Đã MỞ RÈM cửa sổ.', '', 2200);
      }
      return;
    }

    if (tgt.id === 'switch') {
      if (state.battery <= 0) { showToast('⚡ Pin đã cạn 0%!', 'err', 2400); return; }
      if (state.blackoutActive) { showToast('⚡ Cầu dao điện bị ngắt! Hãy bấm vào Hộp cầu dao ngay bên dưới!', 'err', 3000); return; }
      Sfx.switchClick();
      state.roomLightOn = !state.roomLightOn;
      showToast(state.roomLightOn ? '💡 Đã BẬT đèn trần (tốn Pin nhanh hơn).' : '🌙 Đã TẮT đèn trần (tiết kiệm Pin).', '', 2400);
      updateHudDom();
      return;
    }

    if (tgt.id === 'breaker') {
      if (state.battery <= 0) { showToast('⚡ Pin đã cạn 0%!', 'err', 2400); return; }
      Sfx.switchClick();
      if (state.blackoutActive) {
        state.blackoutActive = false;
        state.roomLightOn = true;
        showToast('⚡ Đã đóng lại Cầu dao điện! Đèn phòng sáng trở lại.', 'ok', 3000);
      } else {
        showToast('⚡ Hộp cầu dao đang hoạt động bình thường.', '', 2200);
      }
      updateHudDom();
      return;
    }

    if (tgt.id === 'rules') {
      Sfx.switchClick();
      openOverlay('rules');
      return;
    }

    if (tgt.id === 'desk') {
      Sfx.switchClick();
      state.wechatUnread = 0;
      openOverlay('wechat');
      return;
    }

    if (tgt.id === 'bed' || tgt.id === 'locker' || tgt.id === 'toolbox') {
      startScavenge(tgt.id);
      return;
    }

    if (tgt.id === 'npc' && typeof tgt.npcIdx === 'number') {
      startNpcDialog(tgt.npcIdx);
      return;
    }

    if (tgt.id === 'door') {
      if (state.battery <= 0) { showToast('⚡ Pin 0% — không thể soi mắt thần!', 'err', 2400); return; }
      if (!state.activeEvent) {
        startDoorRepair();
        return;
      }
      if (state.activeEvent.type === 'knock') {
        openOverlay('peephole');
        drawPeepholeCanvas();
        if (state.activeEvent.knock) speak(state.activeEvent.knock.zh);
        return;
      }
      if (state.activeEvent.type === 'slam') {
        const qCount = state.nightIdx >= 3 ? 3 : 2;
        startSystemLockDefense(qCount);
        return;
      }
      if (state.activeEvent.type === 'boss') {
        openOverlay('boss');
        const night = curNight();
        if (night && night.bossSeal) mountBossWriter(night.bossSeal.char);
      }
    }
  }

  // ============================================================
  // 11. REAL-TIME SIMULATION (CORNER SLIDING, CUTSCENE, LIVING NPCs)
  // ============================================================
  function rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function tryMovePlayer(dx, dy) {
    const p = state.player;
    const hw = 9, hh = 6;
    let nx = Math.max(ROOM_BOUNDS.x1 + hw, Math.min(ROOM_BOUNDS.x2 - hw, p.x + dx));
    let ny = Math.max(ROOM_BOUNDS.y1 + hh, Math.min(ROOM_BOUNDS.y2 - hh, p.y + dy));

    // Separate-axis AABB with corner sliding
    for (const c of COLLIDERS) {
      if (rectOverlap(nx - hw, p.y - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) nx = p.x;
    }
    for (const c of COLLIDERS) {
      if (rectOverlap(nx - hw, ny - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) ny = p.y;
    }
    p.x = nx;
    p.y = ny;
  }

  function findNearestTarget() {
    const p = state.player;
    let best = null;
    let bestD = 42;

    // 1. Check Rescued NPCs first
    state.allies.forEach((ally, idx) => {
      const d = Math.hypot(p.x - ally.x, p.y - ally.y);
      if (d < bestD) {
        bestD = d;
        best = {
          id: 'npc',
          npcIdx: idx,
          label: `Nói chuyện với ${ally.name}`,
          anchorX: ally.x,
          anchorY: ally.y - 44,
        };
      }
    });

    // 2. Check Room Interactables
    for (const obj of INTERACTABLES) {
      const cx = Math.max(obj.x, Math.min(p.x, obj.x + obj.w));
      const cy = Math.max(obj.y, Math.min(p.y, obj.y + obj.h));
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bestD) {
        bestD = d;
        let lbl = '';
        if (obj.id === 'window') lbl = state.curtainClosed ? 'Mở rèm cửa sổ' : (state.windowShadow.active ? '⚠ KÉO RÈM NGAY!' : 'Kéo rèm cửa sổ');
        else if (obj.id === 'desk') lbl = state.wechatUnread > 0 ? `Xem WeChat (${state.wechatUnread} mới) [Q]` : 'Bàn học & WeChat [Q]';
        else if (obj.id === 'bed') lbl = state.spotsDone.has('bed') ? 'Giường tầng (Đã lục)' : 'Lục Giường tầng';
        else if (obj.id === 'locker') lbl = state.spotsDone.has('locker') ? 'Tủ sắt (Đã mở)' : 'Lục Tủ sắt';
        else if (obj.id === 'toolbox') lbl = state.spotsDone.has('toolbox') ? 'Hộp dụng cụ (Đã lục)' : 'Lục Hộp dụng cụ';
        else if (obj.id === 'switch') lbl = state.roomLightOn ? 'Tắt đèn trần' : 'Bật đèn trần';
        else if (obj.id === 'breaker') lbl = state.blackoutActive ? '⚡ BẬT LẠI CẦU DAO!' : 'Hộp cầu dao điện';
        else if (obj.id === 'rules') lbl = 'Đọc Quy Tắc Sinh Tồn [R]';
        else if (obj.id === 'door') {
          if (state.activeEvent) {
            if (state.activeEvent.type === 'knock') lbl = '👁 Soi lỗ mắt thần (Có người gõ!)';
            else if (state.activeEvent.type === 'slam') lbl = '⚔ Kích hoạt Hệ Thống chặn Zombie!';
            else lbl = '🧧 Vẽ bùa 门 phong ấn Boss!';
          } else {
            lbl = state.doorHp < 99 ? '🔧 Gia cố chốt cửa (+18% HP)' : 'Cửa sắt Phòng 404';
          }
        }
        best = { id: obj.id, label: lbl, anchorX: obj.anchorX, anchorY: obj.anchorY };
      }
    }
    return best;
  }

  function updateCutscene(dt) {
    state.cutsceneSec += dt;
    const s = state.cutsceneSec;
    if (s >= 0.4 && !state.cutsceneFired.has('step1')) { state.cutsceneFired.add('step1'); Sfx.step(); }
    if (s >= 1.1 && !state.cutsceneFired.has('step2')) { state.cutsceneFired.add('step2'); Sfx.step(); }
    if (s >= 1.8 && !state.cutsceneFired.has('step3')) { state.cutsceneFired.add('step3'); Sfx.step(); Sfx.switchClick(); }
    if (s >= 2.6 && !state.cutsceneFired.has('lock')) { state.cutsceneFired.add('lock'); Sfx.lockClick(); }
    if (s >= 5.1 && !state.cutsceneFired.has('blood')) { state.cutsceneFired.add('blood'); Sfx.bloodMoon(); Sfx.setAmbient('blood'); }
    if (s >= 7.2 && !state.cutsceneFired.has('slam')) { state.cutsceneFired.add('slam'); Sfx.slam(true); state.screenShake = 14; }
    if (s >= 7.8 && !state.cutsceneFired.has('flash')) { state.cutsceneFired.add('flash'); state.screenFlash = 0.8; }

    updateCutsceneSubtitle(s);
    if (s >= 10.0) {
      showTitleScreen();
    }
  }

  function updateSimulation(dt) {
    if (state.paused) return; // TRUE PAUSE: freeze clock, battery, countdown & zombies completely!

    if (state.phase === 'cutscene') {
      updateCutscene(dt);
      if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 26);
      if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 4);
      return;
    }

    // Shared ambient animations (blood rain, eye blink, blood drops, curtains)
    state.rain.forEach((r) => { r.y = (r.y + r.spd * dt) % 1; });
    const targetCurtain = state.curtainClosed ? 1 : 0;
    state.curtainProgress += (targetCurtain - state.curtainProgress) * Math.min(1, dt * 8);

    if (state.bloodTriggered) {
      if (state.eclipseAnim < 1) state.eclipseAnim = Math.min(1, state.eclipseAnim + dt / 2.5);
      // Periodic slow eye blink every 6..9 seconds
      state.nextBlinkIn -= dt;
      if (state.nextBlinkIn <= 0) {
        state.eyeBlink += dt * 4.5;
        if (state.eyeBlink >= Math.PI) {
          state.eyeBlink = 0;
          state.nextBlinkIn = 6 + Math.random() * 3.2;
        }
      }
      // Blood drops sliding down iron window bars
      if (Math.random() < dt * 2.2) {
        const barXs = [260, 286, 312, 338, 364];
        state.bloodDrops.push({
          x: barXs[Math.floor(Math.random() * barXs.length)],
          y: 44 + Math.random() * 14,
          vy: 14 + Math.random() * 12,
        });
      }
      for (let i = state.bloodDrops.length - 1; i >= 0; i--) {
        state.bloodDrops[i].y += state.bloodDrops[i].vy * dt;
        if (state.bloodDrops[i].y > 96) state.bloodDrops.splice(i, 1);
      }
    }

    if (state.phase === 'title') return;

    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);
    if (state.doorShake > 0) state.doorShake = Math.max(0, state.doorShake - dt * 16);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);
    if (state.lampFlicker > 0) state.lampFlicker = Math.max(0, state.lampFlicker - dt);
    if (state.repairCooldown > 0) state.repairCooldown = Math.max(0, state.repairCooldown - dt);

    // Dust & Sparks
    for (let i = state.dust.length - 1; i >= 0; i--) {
      const pt = state.dust[i];
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 45 * dt; pt.life -= dt;
      if (pt.life <= 0) state.dust.splice(i, 1);
    }
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const sp = state.sparks[i];
      sp.x += sp.vx * dt; sp.y += sp.vy * dt; sp.vy += 120 * dt; sp.life -= dt;
      if (sp.life <= 0) state.sparks.splice(i, 1);
    }
    if (state.blackoutActive && Math.random() < dt * 2.5) {
      state.sparks.push({ x: 586, y: 208, vx: -15 - Math.random() * 35, vy: -20 - Math.random() * 25, life: 0.45 });
    }

    // Living NPC movement (enter -> desk -> home; run to door during zombie slam!)
    const isSlamActive = Boolean(state.activeEvent && (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss'));
    state.allies.forEach((ally, idx) => {
      if (ally.hintCd > 0) ally.hintCd = Math.max(0, ally.hintCd - dt);
      if (ally.helpCd > 0) ally.helpCd = Math.max(0, ally.helpCd - dt);

      let tx = ally.x, ty = ally.y;
      if (ally.state === 'toDesk') { tx = 412; ty = 152; }
      else if (ally.state === 'drop') {
        ally.wait -= dt;
        if (ally.wait <= 0) ally.state = 'toHome';
      } else if (isSlamActive) {
        tx = 290 + idx * 28; ty = 296;
      } else {
        tx = ally.homeX; ty = ally.homeY;
      }

      const dx = tx - ally.x, dy = ty - ally.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const spd = isSlamActive ? 92 : 74;
        ally.x += (dx / dist) * spd * dt;
        ally.y += (dy / dist) * spd * dt;
        ally.walkFrame += dt * 8;
        ally.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      } else {
        ally.walkFrame = 0;
        if (ally.state === 'toDesk') { ally.state = 'drop'; ally.wait = 0.6; }
        else if (ally.state === 'toHome') ally.state = 'idle';
        ally.dir = isSlamActive ? 'down' : 'right';
      }
    });

    if (state.phase === 'play' && state.doorOpenAmt > 0 && !state.zombieAnim) {
      state.doorOpenAmt = Math.max(0, state.doorOpenAmt - dt * 2.5);
    }

    if (state.zombieAnim) {
      state.zombieAnim.y += (state.zombieAnim.targetY - state.zombieAnim.y) * Math.min(1, dt * 10);
      state.zombieAnim.timer -= dt;
      if (state.zombieAnim.timer <= 0 && !state.zombieAnim.fatal) {
        state.zombieAnim = null;
        state.doorOpenAmt = 0;
      }
    }

    if (state.phase !== 'play') return;

    // 1. Player Movement (WASD / Arrows + Corner Sliding)
    const p = state.player;
    if (!state.overlay) {
      let mx = 0, my = 0;
      if (keys.w) my -= 1;
      if (keys.s) my += 1;
      if (keys.a) mx -= 1;
      if (keys.d) mx += 1;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        mx /= len; my /= len;
        p.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'right' : 'left') : (my > 0 ? 'down' : 'up');
        tryMovePlayer(mx * 112 * dt, my * 112 * dt);
        p.moving = true;
        p.walkFrame += dt * 9.5;
        stepAcc += dt;
        if (stepAcc >= 0.27) { stepAcc = 0; Sfx.step(); }
      } else {
        p.moving = false;
        p.walkFrame = 0;
      }
      state.nearTarget = findNearestTarget();
    } else {
      p.moving = false;
      state.nearTarget = null;
    }

    // 2. System Lock 11s Countdown
    if (state.overlay === 'defense' && state.defenseCtx && !state.defenseCtx.locked) {
      state.defenseCtx.timeLeft -= dt;
      tickSfxAcc += dt;
      const tickInt = state.defenseCtx.timeLeft <= 4 ? 0.36 : 0.88;
      if (tickSfxAcc >= tickInt) { tickSfxAcc = 0; Sfx.tick(state.defenseCtx.timeLeft <= 4); }
      const bar = document.getElementById('rpg-syslock-bar');
      const num = document.getElementById('rpg-syslock-sec');
      if (bar) {
        bar.style.width = `${Math.max(0, (state.defenseCtx.timeLeft / state.defenseCtx.maxTime) * 100)}%`;
        bar.classList.toggle('urgent', state.defenseCtx.timeLeft <= 4);
      }
      if (num) num.textContent = `${Math.max(0, state.defenseCtx.timeLeft).toFixed(1)}s`;

      if (state.defenseCtx.timeLeft <= 0) {
        state.doorHp = Math.max(0, state.doorHp - 25);
        state.screenFlash = 0.85;
        state.flashColor = '220,38,38';
        state.screenShake = 16;
        state.doorShake = 14;
        Sfx.slam(true);
        spawnDoorDust(18);
        updateHudDom();
        if (state.doorHp <= 0) {
          triggerGameOver('Hết giờ giải khóa Hệ Thống — Zombie đã tông vỡ toang cửa Phòng 404!');
          return;
        }
        const rep = pickQuizWords(1)[0];
        if (rep) state.defenseCtx.queue[state.defenseCtx.qIdx] = buildVocabQuestion(rep);
        state.defenseCtx.timeLeft = state.defenseCtx.maxTime;
        state.defenseCtx.feedback = { type: 'err', text: '💥 HẾT GIỜ! Zombie đập mạnh gấp đôi (-25% HP cửa)! Giải ngay câu mới!' };
        renderOverlayDom();
      }
    }

    // 3. Game Clock (10 real minutes = 600s)
    const simDt = dt * state.timeScale;
    state.timeSec += simDt;

    if (!state.bloodTriggered && state.timeSec >= MIDNIGHT_SEC) {
      state.bloodTriggered = true;
      state.eclipseAnim = 0;
      state.screenFlash = 0.55;
      state.flashColor = '185,28,28';
      state.lampFlicker = 2.8;
      Sfx.bloodMoon();
      Sfx.setAmbient('blood');
      showToast('🩸 00:00 — NGUYỆT THỰC CON MẮT CHẢY MÁU! Đừng tin bất kỳ tiếng gõ cửa nào…', 'err', 5000);
    }

    // 4. Timed WeChat messages
    const night = curNight();
    if (night && Array.isArray(night.wechat)) {
      night.wechat.forEach((msg, idx) => {
        if (!state.wechatDelivered.has(idx) && state.timeSec >= msg.atSec) {
          state.wechatDelivered.add(idx);
          state.wechatFeed.push({ time: formatGameClock(msg.atSec), sender: msg.sender, text: msg.text });
          if (state.overlay !== 'wechat') state.wechatUnread += 1;
          else renderOverlayDom();
          Sfx.wechat();
          showToast(`💬 WeChat mới từ ${msg.sender} — bấm [Q] để xem!`, '', 3600);
        }
      });
    }

    // 5. Corridor Shadow under door during quiet gaps
    if (!state.activeEvent && state.bloodTriggered) {
      shadowTimer -= simDt;
      if (shadowTimer <= 0) {
        shadowTimer = 14 + Math.random() * 18;
        state.corridorShadow = { active: true, x: Math.random() < 0.5 ? 276 : 364, dir: 1 };
        state.corridorShadow.dir = state.corridorShadow.x < 320 ? 1 : -1;
      }
    }
    if (state.corridorShadow.active) {
      state.corridorShadow.x += state.corridorShadow.dir * 26 * dt;
      if (state.corridorShadow.x < 268 || state.corridorShadow.x > 372) state.corridorShadow.active = false;
    }

    // 6. Window Gaze Event (10s to close curtains!)
    if (state.windowShadow.active) {
      if (state.curtainClosed) {
        state.windowShadow.active = false;
        state.windowShadow.timer = 0;
      } else {
        state.windowShadow.timer += simDt;
        if (state.windowShadow.timer >= 10) {
          state.windowShadow.active = false;
          state.windowShadow.timer = 0;
          state.battery = Math.max(0, state.battery - 15);
          state.doorHp = Math.max(0, state.doorHp - 10);
          state.screenFlash = 0.65;
          state.flashColor = '220,38,38';
          state.screenShake = 10;
          Sfx.screech();
          showToast('👁 Quên kéo rèm cửa sổ! Con mắt Trăng Máu đã hút -15% Pin & -10% HP cửa!', 'err', 4500);
          if (state.doorHp <= 0) { triggerGameOver('Cửa phòng đã vỡ do không kéo rèm kịp lúc!'); return; }
        }
      }
    }

    // 7. Scheduled Events (7–9 per night)
    if (!state.activeEvent) {
      for (const ev of state.eventQueue) {
        if (!ev.fired && state.timeSec >= ev.atSec) {
          ev.fired = true;
          if (ev.type === 'blackout') {
            state.blackoutActive = true;
            state.roomLightOn = false;
            state.lampFlicker = 1.4;
            Sfx.zap();
            state.screenShake = 5;
            triggerNpcPanic('停电了！快去开电闸！(Cúp điện rồi!)');
            showToast('⚡ CÚP ĐIỆN ĐỘT NGỘT! Bật đèn pin [F] tìm Hộp cầu dao ở tường phải!', 'err', 5000);
          } else if (ev.type === 'windowShadow') {
            if (!state.curtainClosed) {
              state.windowShadow = { active: true, timer: 0 };
              Sfx.bloodMoon();
              showToast('👁 CON MẮT TRĂNG MÁU ĐANG NHÌN THẲNG VÀO PHÒNG! Kéo rèm cửa sổ trong 10s!', 'err', 4800);
            }
          } else if (ev.type === 'knock' && ev.knock) {
            state.activeEvent = { type: 'knock', knock: ev.knock, timer: 0 };
            state.doorShake = 4;
            Sfx.knock();
            showToast('🚪 Cộc… cộc… cộc! Có người gõ cửa! Chạy ra Cửa sắt soi mắt thần!', '', 4500);
          } else if (ev.type === 'slam') {
            state.activeEvent = { type: 'slam', timer: 0 };
            state.doorShake = 10;
            state.screenShake = 7;
            Sfx.slam(false);
            spawnDoorDust(14);
            triggerNpcPanic('有怪物撞门！(Quái vật đang tông cửa!)');
            showToast('💥 RẦM!! ZOMBIE ĐANG ĐẬP CỬA! Chạy ra Cửa sắt giải Hệ Thống ngay!', 'err', 4500);
          }
          break;
        }
      }
    }

    // Night 5 Boss
    if (night && night.bossSeal && !state.bossTriggered && state.timeSec >= BOSS_TIME_SEC && !state.activeEvent) {
      state.bossTriggered = true;
      state.activeEvent = { type: 'boss', timer: 0 };
      state.doorShake = 14;
      state.screenShake = 10;
      Sfx.slam(true);
      Sfx.screech();
      spawnDoorDust(22);
      triggerNpcPanic('快画“门”字封印！(Mau vẽ chữ 门 phong ấn!)');
      showToast('🩸 BOSS TRĂNG MÁU TÔNG CỬA!! Chạy ra Cửa sắt vẽ bùa phong ấn 门 ngay!', 'err', 6000);
    }

    // 8. Active Event Door Drain (Allies reduce drain by 35%!)
    if (state.activeEvent) {
      state.activeEvent.timer += simDt;
      if (state.activeEvent.type === 'knock') {
        if (state.activeEvent.knock && state.activeEvent.knock.isZombie && state.activeEvent.timer >= 36) {
          state.activeEvent = { type: 'slam', timer: 0 };
          Sfx.slam(false);
          spawnDoorDust(14);
          showToast('💥 Kẻ ngoài cửa mất kiên nhẫn — nó đang TÔNG CỬA!', 'err', 3600);
        }
      } else if (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss') {
        const allyMult = state.allies.length > 0 ? 0.65 : 1.0;
        const baseDps = state.activeEvent.type === 'boss' ? 2.4 : 2.0;
        if (state.overlay !== 'defense') {
          state.doorHp = Math.max(0, state.doorHp - baseDps * allyMult * dt);
        }
        state.doorShake = Math.max(state.doorShake, 4.5);
        slamSfxAcc += dt;
        if (slamSfxAcc >= 1.75) {
          slamSfxAcc = 0;
          Sfx.slam(false);
          spawnDoorDust(7);
          state.screenShake = Math.max(state.screenShake, 3);
        }
        if (state.doorHp <= 0) {
          triggerGameOver('Zombie đã phá tung cánh cửa Phòng 404!');
          return;
        }
      }
    }

    // 9. Life-or-Death Battery Drain
    if (state.battery > 0) {
      let drainPerSec = 0.08;
      if (state.roomLightOn && !state.blackoutActive) drainPerSec += 0.09;
      if (state.flashlightOn && (!state.roomLightOn || state.blackoutActive)) drainPerSec += 0.11;
      state.battery = Math.max(0, state.battery - drainPerSec * simDt);

      if (state.battery <= 0) {
        state.battery = 0;
        state.roomLightOn = false;
        state.flashlightOn = false;
        state.overlay = null;
        state.batteryDeadTimer = 3.0;
        Sfx.zap();
        showToast('🔋 PIN CẠN 0%! Phòng tối đen hoàn toàn… Quái vật đang phá cửa!', 'err', 4000);
        renderOverlayDom();
      }
    } else {
      state.batteryDeadTimer -= dt;
      if (state.batteryDeadTimer <= 0) {
        triggerGameOver('Pin cạn 0% — Phòng tối đen hoàn toàn, quái vật đã phá cửa xông vào!');
        return;
      }
    }

    // 10. Heartbeat when HP < 40% or Battery 0%
    if (state.doorHp < 40 || state.battery <= 0) {
      heartbeatAcc += dt;
      const interval = state.battery <= 0 ? 0.55 : (state.doorHp < 20 ? 0.65 : 1.05);
      if (heartbeatAcc >= interval) { heartbeatAcc = 0; Sfx.heartbeat(); }
    }

    // 11. Dawn Victory at 05:00
    if (state.timeSec >= NIGHT_DURATION_SEC) {
      if (night && night.bossSeal && !state.bossTriggered) {
        state.bossTriggered = true;
        state.activeEvent = { type: 'boss', timer: 0 };
        Sfx.slam(true);
      } else if (!(night && night.bossSeal && state.activeEvent && state.activeEvent.type === 'boss')) {
        finishNight();
        return;
      }
    }

    updateHudDom();
    updateProjectedHtmlLabels();
  }

  // ============================================================
  // 12. 4-PASS RENDER PIPELINE (CUTSCENE + 640x360 ROOM + LIGHTING)
  // ============================================================
  function drawBleedingEyeMoon(c, cx, cy, r, t, lookX, lookY, eclipseProg, blinkPhase) {
    // Sky backdrop
    if (eclipseProg <= 0.02) {
      // Golden moon
      c.fillStyle = '#f5d487';
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(180,130,60,0.28)';
      c.fillRect(cx - r * 0.4, cy - r * 0.25, r * 0.35, r * 0.28);
      c.fillRect(cx + r * 0.15, cy + r * 0.18, r * 0.25, r * 0.22);
      return;
    }

    // Pulsing crimson aura
    const pulse = 1 + Math.sin(t * 3.4) * 0.06;
    const aura = c.createRadialGradient(cx, cy, r * 0.5, cx, cy, r * 2.1 * pulse);
    aura.addColorStop(0, 'rgba(220,38,38,0.65)');
    aura.addColorStop(1, 'rgba(220,38,38,0)');
    c.fillStyle = aura;
    c.beginPath(); c.arc(cx, cy, r * 2.1 * pulse, 0, Math.PI * 2); c.fill();

    // Dark blood sclera
    c.fillStyle = '#3b070c';
    c.beginPath(); c.arc(cx, cy, r * pulse, 0, Math.PI * 2); c.fill();

    // Eye opening (almond shape, affected by eclipseProg & blinkPhase)
    const blinkClose = Math.sin(blinkPhase);
    const openAmt = Math.max(0.04, eclipseProg * (1 - blinkClose * 0.96));
    const eyH = r * 0.78 * openAmt;

    c.save();
    c.beginPath();
    c.moveTo(cx - r * 0.95, cy);
    c.quadraticCurveTo(cx, cy - eyH * 1.45, cx + r * 0.95, cy);
    c.quadraticCurveTo(cx, cy + eyH * 1.45, cx - r * 0.95, cy);
    c.closePath();
    c.clip();

    // Bloodshot sclera
    c.fillStyle = '#d4a3a3';
    c.fillRect(cx - r, cy - r, r * 2, r * 2);
    // Veins
    c.strokeStyle = '#991b1b';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx - r * 0.9, cy); c.lineTo(cx - r * 0.45, cy - 3);
    c.moveTo(cx + r * 0.9, cy + 2); c.lineTo(cx + r * 0.45, cy - 2);
    c.stroke();

    // Tracking Crimson Iris & Slit Pupil!
    const ang = Math.atan2(lookY - cy, lookX - cx);
    const dist = Math.min(r * 0.32, Math.hypot(lookX - cx, lookY - cy) * 0.04);
    const px = cx + Math.cos(ang) * dist;
    const py = cy + Math.sin(ang) * dist * 0.55;

    c.fillStyle = '#dc2626';
    c.beginPath(); c.arc(px, py, r * 0.44, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.arc(px, py, r * 0.30, 0, Math.PI * 2); c.fill();
    // Slit pupil
    c.fillStyle = '#090305';
    c.fillRect(Math.round(px - 2), Math.round(py - r * 0.28), 4, Math.round(r * 0.56));
    // Specular glint
    c.fillStyle = '#fecaca';
    c.fillRect(Math.round(px - 4), Math.round(py - 5), 2, 2);

    c.restore();

    // Dark eyelid rim
    c.strokeStyle = '#140407';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx - r * 0.95, cy);
    c.quadraticCurveTo(cx, cy - eyH * 1.45, cx + r * 0.95, cy);
    c.quadraticCurveTo(cx, cy + eyH * 1.45, cx - r * 0.95, cy);
    c.stroke();
  }

  function renderCutsceneCanvas(nowMs) {
    const s = state.cutsceneSec;
    const t = nowMs * 0.001;
    ctx.save();
    if (state.screenShake > 0.2) {
      ctx.translate(Math.round((Math.random() - 0.5) * state.screenShake), Math.round((Math.random() - 0.5) * state.screenShake));
    }

    ctx.fillStyle = '#050408';
    ctx.fillRect(0, 0, CW, CH);

    if (s < 2.5) {
      // SCENE 1: Perspective 4th-Floor Dorm Corridor + Flickering Fluorescent Tube + Zoom
      const zoom = 1 + (s / 2.5) * 0.16;
      ctx.translate(CW / 2, CH / 2);
      ctx.scale(zoom, zoom);
      ctx.translate(-CW / 2, -CH / 2);
      const flick = (Math.sin(t * 36) > 0.45 && s > 0.6 && s < 2.1) ? 0.35 : 1.0;

      // Perspective walls, ceiling, floor
      ctx.fillStyle = `rgba(38,32,46,${flick})`;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(240, 110); ctx.lineTo(240, 250); ctx.lineTo(0, 360); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(640, 0); ctx.lineTo(400, 110); ctx.lineTo(400, 250); ctx.lineTo(640, 360); ctx.closePath(); ctx.fill();
      ctx.fillStyle = `rgba(26,22,32,${flick})`;
      ctx.beginPath(); ctx.moveTo(0, 360); ctx.lineTo(240, 250); ctx.lineTo(400, 250); ctx.lineTo(640, 360); ctx.closePath(); ctx.fill();
      // Far iron door 404
      ctx.fillStyle = `rgba(48,58,72,${flick})`;
      ctx.fillRect(268, 118, 104, 132);
      ctx.fillStyle = '#0c0a10';
      ctx.strokeStyle = '#1b2029';
      ctx.lineWidth = 4;
      ctx.strokeRect(268, 118, 104, 132);
      // Rusty doorplate rectangle (no canvas text!)
      ctx.fillStyle = '#6b2f24';
      ctx.fillRect(300, 138, 40, 14);
      // Peephole
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(318, 168, 5, 5);
      // Overhead flickering fluorescent lamp
      ctx.fillStyle = flick > 0.5 ? '#e2f1ff' : '#334155';
      ctx.fillRect(260, 44, 120, 8);
    } else if (s < 5.0) {
      // SCENE 2: Close-Up Door Bottom + Yellow Xuan Paper sliding under door crack
      const prog = Math.min(1, (s - 2.5) / 1.8);
      ditherFill(ctx, 0, 0, CW, 210, '#2a3340', '#212936', 3);
      ctx.fillStyle = '#0a080f';
      ctx.fillRect(0, 206, CW, 12); // Door crack
      // Under-door crimson light glow
      ctx.fillStyle = 'rgba(220,38,38,0.45)';
      ctx.fillRect(0, 214, CW, 8);
      // Floor
      ditherFill(ctx, 0, 222, CW, 138, '#362b32', '#2b2228', 3);
      // Sliding yellowed Xuan-paper note
      const noteY = 208 + prog * 44;
      ctx.fillStyle = '#140c0a';
      ctx.fillRect(216, noteY - 2, 208, 92);
      ditherFill(ctx, 218, noteY, 204, 88, '#efe2c6', '#e0cfa9', 2);
      // Abstract red calligraphy strokes on paper (actual readable text is crisp HTML subtitle!)
      ctx.fillStyle = '#b91c1c';
      for (let i = 0; i < 7; i++) {
        ctx.fillRect(238 + i * 24, noteY + 34 + (i % 2) * 4, 14, 16);
      }
    } else if (s < 7.8) {
      // SCENE 3: Giant Bleeding-Eye Blood Moon behind Barred Window
      const prog = Math.min(1, (s - 5.0) / 1.6);
      ctx.fillStyle = '#14050a';
      ctx.fillRect(0, 0, CW, CH);
      drawBleedingEyeMoon(ctx, CW / 2, CH / 2 - 12, 82, t, CW / 2, CH / 2, prog, 0);
      // Blood dripping down bars
      ctx.fillStyle = '#dc2626';
      for (let i = 0; i < 5; i++) {
        const bx = 140 + i * 90;
        const dropH = Math.max(0, (s - 5.8) * 58 + (i % 2) * 18);
        ctx.fillRect(bx - 2, 160, 4, dropH);
      }
      // Heavy iron bars
      ctx.fillStyle = '#09070c';
      for (let bx = 140; bx <= 500; bx += 90) ctx.fillRect(bx - 5, 0, 10, CH);
      ctx.fillRect(0, 175, CW, 10);
    } else {
      // SCENE 4: Blackout + Faint Red Iris Pulse
      const sub = s - 7.8;
      ctx.fillStyle = '#040206';
      ctx.fillRect(0, 0, CW, CH);
      if (sub > 0.45) {
        ctx.globalAlpha = Math.min(0.42, (sub - 0.45) * 0.4);
        drawBleedingEyeMoon(ctx, CW / 2, CH / 2 - 20, 62, t, CW / 2, CH / 2, 1, 0);
        ctx.globalAlpha = 1;
      }
    }

    if (state.screenFlash > 0.01) {
      ctx.fillStyle = `rgba(220,38,38,${state.screenFlash.toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    }
    ctx.restore();
  }

  function renderRoomCanvas(nowMs) {
    if (!ctx || !lightCtx || !baked) return;
    const t = nowMs * 0.001;
    const isBlood = state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC;
    const flickerOff = state.lampFlicker > 0 && Math.sin(t * 44) > 0.4;
    const lightsDead = state.battery <= 0 && state.phase === 'play';
    const roomLit = !lightsDead && !state.blackoutActive && state.roomLightOn && !flickerOff;

    ctx.save();
    if (state.screenShake > 0.2) {
      ctx.translate(Math.round((Math.random() - 0.5) * state.screenShake), Math.round((Math.random() - 0.5) * state.screenShake));
    }

    // ---- PASS 1: BAKED ROOM + DYNAMIC WINDOW (BLEEDING EYE) + WALL FIXTURES + DOOR ----
    ctx.drawImage(baked.room, 0, 0);

    // 1A. Barred Window (x: 244..380, y: 18..94)
    ctx.save();
    ctx.beginPath();
    ctx.rect(246, 20, 132, 72);
    ctx.clip();
    // Night sky
    ctx.fillStyle = isBlood ? '#24070e' : '#0c152e';
    ctx.fillRect(246, 20, 132, 72);
    // Drifting pixel clouds
    const clX = 246 + ((t * 9) % 160) - 30;
    ctx.fillStyle = isBlood ? 'rgba(65,12,20,0.55)' : 'rgba(30,45,82,0.55)';
    ctx.fillRect(clX, 26, 46, 8);
    ctx.fillRect(clX + 58, 42, 54, 7);
    // Moon -> Giant Bleeding Eye tracking player (or mouse on Title screen)!
    const lookX = state.phase === 'title' ? mouse.x : state.player.x;
    const lookY = state.phase === 'title' ? mouse.y : state.player.y;
    drawBleedingEyeMoon(ctx, 312, 54, 24, t, lookX, lookY, isBlood ? state.eclipseAnim : 0, state.eyeBlink);

    // Window Shadow Gaze Silhouette pressing against glass!
    if (state.windowShadow.active && !state.curtainClosed) {
      ctx.fillStyle = '#070308';
      ctx.fillRect(288, 36, 48, 56);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(300, 54, 6, 4);
      ctx.fillRect(318, 54, 6, 4);
    }

    // Blood rain outside window
    if (isBlood) {
      ctx.fillStyle = 'rgba(239,68,68,0.65)';
      state.rain.forEach((r) => {
        ctx.fillRect(246 + r.x * 132, 20 + r.y * 72, 1, 5);
      });
    }
    // 5 Rusty Iron Bars
    ctx.fillStyle = '#120f17';
    for (let bx = 260; bx <= 364; bx += 26) ctx.fillRect(bx, 20, 3, 72);
    ctx.fillRect(246, 55, 132, 3);
    // Dripping Blood along bars
    ctx.fillStyle = '#dc2626';
    state.bloodDrops.forEach((d) => ctx.fillRect(d.x, d.y, 3, 5));

    // Crimson Curtains (smooth open/close slide + wind sway)
    const sway = isBlood ? Math.sin(t * 6) * 3 : Math.sin(t * 2) * 1.2;
    const cW = 16 + state.curtainProgress * 52;
    ditherFill(ctx, 246, 20, Math.round(cW + sway), 72, '#6e1924', '#54111a', 2);
    ditherFill(ctx, Math.round(378 - cW + sway), 20, Math.round(cW - sway + 2), 72, '#6e1924', '#54111a', 2);
    ctx.restore();

    // Window wooden frame
    ctx.strokeStyle = '#1b1318';
    ctx.lineWidth = 4;
    ctx.strokeRect(244, 18, 136, 76);

    // Slanted Moonlight / Bloodlight beam cast on floor
    if (state.curtainProgress < 0.85) {
      const alpha = (1 - state.curtainProgress) * (isBlood ? (0.20 + Math.sin(t * 3.4) * 0.05) : 0.13);
      ctx.fillStyle = isBlood ? `rgba(220,38,38,${alpha.toFixed(2)})` : `rgba(250,224,148,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(248, 106);
      ctx.lineTo(376, 106);
      ctx.lineTo(410, 212);
      ctx.lineTo(220, 212);
      ctx.closePath();
      ctx.fill();
    }

    // 1B. Live Analog Wall Clock (Top-Right Wall: cx=424, cy=48)
    ctx.fillStyle = '#18141c';
    ctx.beginPath(); ctx.arc(424, 48, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dfc8';
    ctx.beginPath(); ctx.arc(424, 48, 10, 0, Math.PI * 2); ctx.fill();
    const minAng = ((state.timeSec % 100) / 100) * Math.PI * 2 - Math.PI / 2;
    const hrAng = ((23 + state.timeSec / 100) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(424, 48); ctx.lineTo(424 + Math.cos(hrAng) * 5, 48 + Math.sin(hrAng) * 5); ctx.stroke();
    ctx.strokeStyle = isBlood ? '#dc2626' : '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(424, 48); ctx.lineTo(424 + Math.cos(minAng) * 8, 48 + Math.sin(minAng) * 8); ctx.stroke();

    // 1C. Right Wall Fixtures: Light Switch, Breaker Box, Rules Xuan-Paper
    // Light Switch (x: 590, y: 156)
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(591, 156, 9, 16);
    ctx.fillStyle = state.blackoutActive ? '#450a0a' : (state.roomLightOn ? '#22c55e' : '#ef4444');
    ctx.fillRect(594, 162, 3, 4);

    // Breaker Box (x: 588, y: 198)
    ctx.fillStyle = '#141923';
    ctx.fillRect(587, 196, 13, 32);
    ctx.fillStyle = '#475569';
    ctx.fillRect(589, 198, 9, 28);
    const brkCol = state.blackoutActive ? (Math.sin(t * 12) > 0 ? '#ef4444' : '#3b070a') : '#22c55e';
    ctx.fillStyle = brkCol;
    ctx.fillRect(592, 206, 4, 4);

    // Rules Paper (x: 588, y: 252)
    ctx.fillStyle = '#f2e3c2';
    ctx.fillRect(588, 252, 12, 36);
    ctx.fillStyle = '#7c4a2d';
    ctx.fillRect(590, 258, 7, 2);
    ctx.fillRect(590, 264, 7, 2);
    ctx.fillRect(590, 270, 7, 2);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(592, 278, 5, 5);

    // 1D. Iron Door 404 (Bottom-Center: x: 274..366, y: 320..348)
    const dShakeX = state.doorShake > 0.2 ? Math.round((Math.random() - 0.5) * state.doorShake) : 0;
    const dxDoor = 276 + dShakeX;
    // Corridor light gap under door + moving shadow
    ctx.fillStyle = isBlood ? 'rgba(220,38,38,0.55)' : 'rgba(250,224,148,0.42)';
    ctx.fillRect(276, 320, 88, 5);
    if (state.activeEvent) {
      ctx.fillStyle = '#060409';
      ctx.fillRect(302, 320, 36, 5);
    } else if (state.corridorShadow.active) {
      ctx.fillStyle = '#060409';
      ctx.fillRect(state.corridorShadow.x, 320, 24, 5);
    }

    ctx.fillStyle = '#0f131a';
    ctx.fillRect(272, 324, 96, 26);
    if (state.doorOpenAmt < 0.25) {
      ditherFill(ctx, dxDoor, 326, 88, 22, '#3d4a5c', '#313c4d', 2);
      // Peephole
      ctx.fillStyle = '#0b0e14';
      ctx.fillRect(dxDoor + 41, 332, 6, 6);
      ctx.fillStyle = state.activeEvent ? (state.activeEvent.type === 'knock' ? '#f59e0b' : '#ef4444') : '#94a3b8';
      ctx.fillRect(dxDoor + 43, 334, 2, 2);
      // Bolt lock
      ctx.fillStyle = state.doorHp < 45 ? '#ef4444' : '#f59e0b';
      ctx.fillRect(dxDoor + 68, 335, 12, 4);
      // Progressive Cracks & Blood Scratches (<75%, <45%, <20%)
      if (state.doorHp < 75) {
        ctx.fillStyle = '#0e0a12';
        ctx.fillRect(dxDoor + 18, 328, 2, 12);
        ctx.fillRect(dxDoor + 20, 335, 6, 2);
      }
      if (state.doorHp < 45) {
        ctx.fillStyle = '#7f1d1d';
        ctx.fillRect(dxDoor + 54, 327, 2, 16);
        ctx.fillRect(dxDoor + 58, 329, 2, 14);
      }
      if (state.doorHp < 20) {
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(dxDoor + 28, 327, 3, 18);
        ctx.fillRect(dxDoor + 34, 330, 2, 14);
      }
    } else {
      ctx.fillStyle = '#1c070c';
      ctx.fillRect(276, 326, 88, 22);
      ctx.fillStyle = '#475569';
      ctx.fillRect(272, 286, 8, 42);
    }

    // ---- PASS 2: Y-SORTED 2.5D FURNITURE, PLAYER, NPCs & ZOMBIE ----
    const renderables = [
      { bottomY: 214, draw: () => ctx.drawImage(baked.bed, 46, 108) },
      { bottomY: 292, draw: () => ctx.drawImage(state.spotsDone.has('locker') ? baked.lockerAjar : baked.lockerClosed, 44, 212) },
      { bottomY: 312, draw: () => ctx.drawImage(baked.toolbox, 100, 278) },
      {
        bottomY: 162,
        draw: () => {
          ctx.drawImage(baked.desk, 422, 100);
          // Dynamic glowing phone screen + WeChat wave rings
          const screenCol = state.wechatUnread > 0 ? (Math.sin(t * 9) > 0 ? '#22c55e' : '#ef4444') : '#38bdf8';
          ctx.fillStyle = screenCol;
          ctx.fillRect(516, 116, 14, 15);
          if (state.wechatUnread > 0) {
            const rad = 6 + ((t * 20) % 14);
            ctx.strokeStyle = `rgba(34,197,94,${Math.max(0, 1 - rad / 20).toFixed(2)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(523, 123, rad, 0, Math.PI * 2); ctx.stroke();
          }
        },
      },
    ];

    // Player (32x48)
    const p = state.player;
    renderables.push({
      bottomY: p.y + 4,
      draw: () => {
        const fIdx = p.moving ? (Math.floor(p.walkFrame) % 4) : 0;
        const breathe = !p.moving && Math.sin(t * 3.2) > 0.4 ? -1 : 0;
        ctx.drawImage(baked.player[p.dir][fIdx], Math.round(p.x - 16), Math.round(p.y - 44 + breathe));
      },
    });

    // Living NPCs (32x48)
    state.allies.forEach((ally, idx) => {
      renderables.push({
        bottomY: ally.y + 4,
        draw: () => {
          const sp = baked.npcs[ally.spriteIdx % baked.npcs.length];
          const fIdx = ally.walkFrame > 0 ? (Math.floor(ally.walkFrame) % 4) : 0;
          const breathe = ally.walkFrame === 0 && Math.sin(t * 2.8 + idx) > 0.35 ? -1 : 0;
          ctx.drawImage(sp[ally.dir][fIdx], Math.round(ally.x - 16), Math.round(ally.y - 44 + breathe));
        },
      });
    });

    // Zombie Lunge Sprite (44x64)
    if (state.zombieAnim) {
      const z = state.zombieAnim;
      renderables.push({
        bottomY: z.y + 8,
        draw: () => {
          const jx = Math.round(Math.sin(t * 32) * 2);
          ctx.drawImage(baked.zombie, Math.round(z.x - 22 + jx), Math.round(z.y - 56));
        },
      });
    }

    renderables.sort((a, b) => a.bottomY - b.bottomY);
    renderables.forEach((r) => r.draw());

    // Highlight outline around nearest interactable
    if (state.nearTarget && !state.overlay && state.phase === 'play' && state.battery > 0) {
      const obj = INTERACTABLES.find((o) => o.id === state.nearTarget.id);
      if (obj) {
        ctx.strokeStyle = 'rgba(251,191,36,0.75)';
        ctx.lineWidth = 2;
        ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
      }
    }

    // Dust & Sparks
    state.dust.forEach((pt) => {
      ctx.fillStyle = 'rgba(220,206,186,0.78)';
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    });
    state.sparks.forEach((sp) => {
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2);
    });

    // ---- PASS 3: OFFSCREEN DYNAMIC LIGHTING + MOUSE-DIRECTED FLASHLIGHT ----
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.clearRect(0, 0, CW, CH);

    if (lightsDead) {
      lightCtx.fillStyle = 'rgba(0,0,0,0.97)';
      lightCtx.fillRect(0, 0, CW, CH);
    } else if (!roomLit) {
      lightCtx.fillStyle = isBlood ? 'rgba(14,3,7,0.91)' : 'rgba(5,7,15,0.90)';
      lightCtx.fillRect(0, 0, CW, CH);
    } else {
      lightCtx.fillStyle = isBlood ? 'rgba(30,6,11,0.34)' : 'rgba(12,10,20,0.22)';
      lightCtx.fillRect(0, 0, CW, CH);
    }

    lightCtx.globalCompositeOperation = 'destination-out';

    if (!lightsDead) {
      // Window moonlight punch-through
      if (state.curtainProgress < 0.9) {
        const wg = lightCtx.createRadialGradient(312, 92, 12, 312, 130, 145);
        wg.addColorStop(0, `rgba(0,0,0,${(0.75 * (1 - state.curtainProgress)).toFixed(2)})`);
        wg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = wg;
        lightCtx.fillRect(150, 12, 324, 240);
      }

      // Switch & Breaker LED + Phone glow in dark
      if (!roomLit) {
        [[594, 164, 26], [593, 208, 32], [523, 123, 34]].forEach(([lx, ly, lr]) => {
          const lg = lightCtx.createRadialGradient(lx, ly, 2, lx, ly, lr);
          lg.addColorStop(0, 'rgba(0,0,0,0.8)');
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          lightCtx.fillStyle = lg;
          lightCtx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
        });
      }

      // Mouse-Directed 360° Flashlight Cone (F)!
      if (!roomLit && state.flashlightOn) {
        const px = p.x;
        const py = p.y - 20;
        let ang = Math.PI / 2;
        if (mouse.active) {
          ang = Math.atan2(mouse.y - py, mouse.x - px);
        } else {
          if (p.dir === 'up') ang = -Math.PI / 2;
          else if (p.dir === 'left') ang = Math.PI;
          else if (p.dir === 'right') ang = 0;
        }
        // Soft aura around player
        const pg = lightCtx.createRadialGradient(px, py, 6, px, py, 44);
        pg.addColorStop(0, 'rgba(0,0,0,0.9)');
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = pg;
        lightCtx.fillRect(px - 46, py - 46, 92, 92);

        // Flashlight beam cone
        const coneLen = 215;
        const spread = 0.42;
        const cg = lightCtx.createRadialGradient(px, py, 10, px, py, coneLen);
        cg.addColorStop(0, 'rgba(0,0,0,0.96)');
        cg.addColorStop(0.7, 'rgba(0,0,0,0.75)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = cg;
        lightCtx.beginPath();
        lightCtx.moveTo(px, py);
        lightCtx.arc(px, py, coneLen, ang - spread, ang + spread);
        lightCtx.closePath();
        lightCtx.fill();
      }
    }

    ctx.drawImage(lightCanvas, 0, 0);

    // Floating dust motes visible in moonlight/flashlight
    if (!lightsDead) {
      ctx.fillStyle = isBlood ? 'rgba(254,202,202,0.28)' : 'rgba(254,243,199,0.24)';
      for (let i = 0; i < 14; i++) {
        const mx = (60 + i * 41 + Math.sin(t * 0.7 + i) * 18) % (CW - 80);
        const my = 115 + ((i * 29 + t * 8) % 200);
        ctx.fillRect(Math.round(mx), Math.round(my), 2, 2);
      }
    }

    // Crimson screen flash
    if (state.screenFlash > 0.01) {
      ctx.fillStyle = `rgba(${state.flashColor},${state.screenFlash.toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    }
    ctx.restore();
  }

  // Fisheye Peephole Canvas inside Peephole Modal
  function drawPeepholeCanvas() {
    const pc = document.getElementById('rpg-peephole-canvas');
    if (!pc || !state.activeEvent || !state.activeEvent.knock) return;
    const g = pc.getContext('2d');
    g.imageSmoothingEnabled = false;
    const k = state.activeEvent.knock;
    const w = pc.width, h = pc.height;

    // Dark corridor fisheye gradient
    const bg = g.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w * 0.52);
    bg.addColorStop(0, k.isZombie ? '#3b151e' : '#2d2633');
    bg.addColorStop(0.75, '#0c0810');
    bg.addColorStop(1, '#020104');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Corridor perspective lines
    g.strokeStyle = 'rgba(255,255,255,0.08)';
    g.beginPath();
    g.moveTo(0, 0); g.lineTo(w * 0.35, h * 0.38);
    g.moveTo(w, 0); g.lineTo(w * 0.65, h * 0.38);
    g.moveTo(0, h); g.lineTo(w * 0.35, h * 0.68);
    g.moveTo(w, h); g.lineTo(w * 0.65, h * 0.68);
    g.stroke();

    if (k.isZombie) {
      // Slightly hunched/tilted grotesque silhouette + subtle red eye glint + wrong shadow
      g.fillStyle = 'rgba(0,0,0,0.65)';
      g.fillRect(w * 0.25, h * 0.72, 60, 14); // off-center shadow
      g.fillStyle = '#09070c';
      g.save();
      g.translate(w / 2, h * 0.65);
      g.rotate(0.11); // eerie head tilt
      g.fillRect(-20, -28, 40, 56);
      g.fillRect(-13, -52, 26, 26);
      // Faint red eye glint
      g.fillStyle = '#ef4444';
      g.fillRect(-7, -42, 4, 3);
      g.fillRect(4, -41, 4, 3);
      g.restore();
    } else {
      // Upright human silhouette holding warm lantern/supply bag
      g.fillStyle = '#0c0a12';
      g.fillRect(w / 2 - 18, h * 0.44, 36, 56);
      g.fillRect(w / 2 - 11, h * 0.24, 22, 22);
      // Warm lantern/supply glow in hand
      const lg = g.createRadialGradient(w / 2 + 22, h * 0.62, 2, w / 2 + 22, h * 0.62, 22);
      lg.addColorStop(0, 'rgba(253,224,71,0.85)');
      lg.addColorStop(1, 'rgba(253,224,71,0)');
      g.fillStyle = lg;
      g.fillRect(w / 2, h * 0.4, 44, 44);
    }
  }

  function gameLoop(nowMs) {
    if (!state.open) return;
    const dt = lastFrameTs ? Math.min(0.05, (nowMs - lastFrameTs) / 1000) : 0.016;
    lastFrameTs = nowMs;
    updateSimulation(dt);
    if (state.phase === 'cutscene') renderCutsceneCanvas(nowMs);
    else renderRoomCanvas(nowMs);
    rafId = requestAnimationFrame(gameLoop);
  }

  // ============================================================
  // 13. PASS 4: CRISP HTML/CSS PROJECTED LABELS, HUD & OVERLAYS
  // ============================================================
  function ensureRoot() {
    if (rootEl) return rootEl;
    rootEl = document.createElement('div');
    rootEl.id = 'moyun-rpg-root';
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-modal', 'true');
    rootEl.setAttribute('aria-label', '血月宿舍 · Ký Túc Xá Trăng Máu');
    rootEl.addEventListener('click', handleClick);
    rootEl.addEventListener('input', handleInput);
    document.body.appendChild(rootEl);
    return rootEl;
  }

  function updateCutsceneSubtitle(s) {
    const el = document.getElementById('rpg-cutscene-hud');
    if (!el) return;
    let html = '';
    if (s < 2.5) {
      html = `
        <div class="rpg-cs-clock">22:55 · TẦNG 4</div>
        <div class="rpg-cs-sub">Hành lang ký túc xá im ắng lạ thường… Bóng đèn tuýp chớp tắt phía trên cánh cửa Phòng 404.</div>`;
    } else if (s < 5.0) {
      html = `
        <div class="rpg-cs-paper"><span class="tok-hz">零点之后，千万别开门</span></div>
        <div class="rpg-cs-sub">Một tờ giấy vàng trượt qua khe cửa: <em>“Sau 00:00, tuyệt đối đừng mở cửa.”</em></div>`;
    } else if (s < 7.8) {
      html = `
        <div class="rpg-cs-sub" style="color:#fecaca;">Ngoài song sắt, vầng trăng nứt đôi mở thành Con Mắt Chảy Máu nhìn chằm chằm vào Phòng 404…</div>`;
    } else {
      html = `<div class="rpg-cs-title-splash">${esc(state.story.titleZh)}</div>`;
    }
    if (el.dataset.lastHtml !== html) {
      el.dataset.lastHtml = html;
      el.innerHTML = html;
    }
  }

  function updateProjectedHtmlLabels() {
    const layer = document.getElementById('rpg-world-labels');
    if (!layer || !canvas) return;
    if (state.phase !== 'play' || state.overlay || state.paused) {
      if (layer.innerHTML) layer.innerHTML = '';
      return;
    }
    const now = performance.now();
    let html = '';

    // Floating interactable tag projected from 640x360 canvas coordinates
    if (state.nearTarget && state.battery > 0) {
      const lx = (state.nearTarget.anchorX / CW) * 100;
      const ly = (state.nearTarget.anchorY / CH) * 100;
      html += `<div class="rpg-world-prompt" style="left:${lx.toFixed(1)}%;top:${ly.toFixed(1)}%">[Space / Click] ${esc(state.nearTarget.label)}</div>`;
    }

    // Floating NPC panic speech bubbles
    state.allies.forEach((ally) => {
      if (!ally.panicMsg || now > ally.panicUntil) return;
      const lx = (ally.x / CW) * 100;
      const ly = ((ally.y - 54) / CH) * 100;
      html += `<div class="rpg-npc-bubble" style="left:${lx.toFixed(1)}%;top:${ly.toFixed(1)}%"><strong>${esc(ally.name)}:</strong> ${esc(ally.panicMsg)}</div>`;
    });

    if (layer.dataset.lastHtml !== html) {
      layer.dataset.lastHtml = html;
      layer.innerHTML = html;
    }
  }

  function renderShell() {
    if (!rootEl || !state.story) return;
    const night = curNight();
    const isPlaying = state.phase === 'play';

    rootEl.innerHTML = `
      <header class="rpg-hud ${isPlaying ? '' : 'rpg-hud-minimal'}">
        <div class="rpg-hud-left">
          <span class="rpg-title-badge"><span class="zh">${esc(state.story.titleZh)}</span><span>${isPlaying ? `Đêm ${night.night}/5` : 'Phòng 404'}</span></span>
          ${isPlaying ? `
            <span class="rpg-clock-pill" id="rpg-hud-clock">🌙 23:00</span>
            <span class="rpg-stat-meter">🚪 Cửa <span class="rpg-meter-track"><span class="rpg-meter-fill hp" id="rpg-bar-hp" style="width:100%"></span></span> <strong id="rpg-val-hp">100%</strong></span>
            <span class="rpg-stat-meter" id="rpg-stat-bat">🔋 Pin <span class="rpg-meter-track"><span class="rpg-meter-fill pwr" id="rpg-bar-bat" style="width:100%"></span></span> <strong id="rpg-val-bat">100%</strong></span>
            <span class="rpg-ally-pill" id="rpg-hud-allies" title="Bạn cùng phòng hỗ trợ giảm 35% sát thương cửa">👥 0</span>
          ` : ''}
        </div>
        <div class="rpg-hud-right">
          ${isPlaying ? `
            <button type="button" class="rpg-hud-btn" id="rpg-btn-speed" data-rpg-action="toggle-speed">⏩ x1</button>
            <button type="button" class="rpg-hud-btn" id="rpg-btn-flash" data-rpg-action="toggle-flash">🔦 Bật [F]</button>
            <button type="button" class="rpg-hud-btn" id="rpg-btn-py" data-rpg-action="toggle-py">Pinyin: Bật</button>
            <button type="button" class="rpg-hud-btn" data-rpg-action="open-pause">⏸ Tạm dừng [Esc]</button>
          ` : ''}
          <button type="button" class="rpg-hud-btn" id="rpg-btn-mute" data-rpg-action="toggle-mute">🔊</button>
          <button type="button" class="rpg-hud-btn" data-rpg-action="close">✕ Thoát</button>
        </div>
      </header>
      <div class="rpg-stage-wrap">
        <div class="rpg-canvas-frame">
          <canvas id="rpg-game-canvas" width="${CW}" height="${CH}"></canvas>
          <div id="rpg-world-labels" class="rpg-world-labels"></div>
          <div id="rpg-cutscene-hud" class="rpg-cutscene-hud"></div>
          ${state.phase === 'cutscene' ? '<button type="button" class="rpg-skip-btn" data-rpg-action="skip-cutscene">Bỏ qua [Space / Click] →</button>' : ''}
          <div id="rpg-bat-dead-banner" class="rpg-bat-dead-banner"></div>
          <div id="rpg-toast-banner" class="rpg-toast-banner"></div>
          <div id="rpg-overlay-layer" class="rpg-overlay-layer"></div>
        </div>
      </div>
      ${isPlaying ? `
        <footer class="rpg-dock">
          <div class="rpg-dock-shortcuts">
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-wechat" id="rpg-dock-wechat">💬 WeChat [Q]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-inv" id="rpg-dock-inv">🎒 Kho đồ [E]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-rules">📜 Quy Tắc [R]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="toggle-flash">🔦 Đèn pin [F]</button>
          </div>
          <span class="rpg-key-hint">WASD: Đi · Chuột: Soi đèn pin · Click / Space: Tương tác · Esc: Tạm dừng</span>
        </footer>
      ` : ''}`;

    canvas = document.getElementById('rpg-game-canvas');
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (!lightCanvas) {
      lightCanvas = document.createElement('canvas');
      lightCanvas.width = CW;
      lightCanvas.height = CH;
      lightCtx = lightCanvas.getContext('2d');
    }
    bindCanvasEvents();
    lastHudStamp = '';
    updateHudDom();
    renderOverlayDom();
  }

  function bindCanvasEvents() {
    if (!canvas) return;
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      if (!r.width || !r.height) return;
      mouse.x = ((e.clientX - r.left) / r.width) * CW;
      mouse.y = ((e.clientY - r.top) / r.height) * CH;
      mouse.active = true;
    });
    canvas.addEventListener('click', (e) => {
      if (state.phase === 'cutscene') { showTitleScreen(); return; }
      if (state.phase !== 'play' || state.paused || state.overlay) return;
      const r = canvas.getBoundingClientRect();
      const cx = ((e.clientX - r.left) / r.width) * CW;
      const cy = ((e.clientY - r.top) / r.height) * CH;

      // Check if user clicked an NPC within interaction range
      for (let i = 0; i < state.allies.length; i++) {
        const a = state.allies[i];
        if (Math.hypot(cx - a.x, cy - (a.y - 20)) < 28 && Math.hypot(state.player.x - a.x, state.player.y - a.y) < 75) {
          interactWithTarget({ id: 'npc', npcIdx: i });
          return;
        }
      }
      // Check if user clicked an interactable hotspot within range
      for (const obj of INTERACTABLES) {
        if (cx >= obj.x - 10 && cx <= obj.x + obj.w + 10 && cy >= obj.y - 16 && cy <= obj.y + obj.h + 12) {
          const nearX = Math.max(obj.x, Math.min(state.player.x, obj.x + obj.w));
          const nearY = Math.max(obj.y, Math.min(state.player.y, obj.y + obj.h));
          if (Math.hypot(state.player.x - nearX, state.player.y - nearY) < 72) {
            interactWithTarget({ id: obj.id });
            return;
          }
          showToast('Hãy bước lại gần vật thể hơn để tương tác!', '', 1800);
          return;
        }
      }
      if (state.nearTarget) interactWithTarget(state.nearTarget);
    });
  }

  function updateHudDom() {
    if (!rootEl) return;
    const isBlood = state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC;
    rootEl.classList.toggle('phase-blood', isBlood);
    rootEl.classList.toggle('hide-py', !state.showPinyin);

    const hp = Math.round(state.doorHp);
    const bat = Math.round(state.battery);
    const clk = formatGameClock(state.timeSec);
    const toastActive = state.toast && performance.now() < state.toast.until ? state.toast : null;
    const batDeadTxt = (state.phase === 'play' && state.battery <= 0)
      ? `⚡ PIN 0% — CỬA SẮP VỠ (${Math.max(0, state.batteryDeadTimer).toFixed(1)}s)` : '';

    const stamp = `${clk}|${hp}|${bat}|${state.allies.length}|${state.timeScale}|${state.flashlightOn}|${state.showPinyin}|${Sfx.isMuted()}|${state.wechatUnread}|${state.inventory.length}|${batDeadTxt}|${toastActive ? toastActive.text : ''}`;
    if (stamp === lastHudStamp) return;
    lastHudStamp = stamp;

    const elClk = document.getElementById('rpg-hud-clock');
    if (elClk) { elClk.textContent = `${isBlood ? '🩸' : '🌙'} ${clk}`; elClk.classList.toggle('is-blood', isBlood); }
    const barHp = document.getElementById('rpg-bar-hp');
    const valHp = document.getElementById('rpg-val-hp');
    if (barHp) barHp.style.width = `${hp}%`;
    if (valHp) { valHp.textContent = `${hp}%`; valHp.style.color = hp < 40 ? '#f87171' : ''; }

    const barBat = document.getElementById('rpg-bar-bat');
    const valBat = document.getElementById('rpg-val-bat');
    if (barBat) barBat.style.width = `${bat}%`;
    if (valBat) { valBat.textContent = `${bat}%`; valBat.style.color = bat < 25 ? '#f87171' : ''; }

    const elAllies = document.getElementById('rpg-hud-allies');
    if (elAllies) elAllies.textContent = `👥 ${state.allies.length}`;

    const btnSpd = document.getElementById('rpg-btn-speed');
    if (btnSpd) { btnSpd.textContent = `⏩ x${state.timeScale}`; btnSpd.classList.toggle('active', state.timeScale > 1); }
    const btnFl = document.getElementById('rpg-btn-flash');
    if (btnFl) { btnFl.textContent = state.flashlightOn ? '🔦 Bật [F]' : '🔦 Tắt [F]'; btnFl.classList.toggle('active', state.flashlightOn); }
    const btnPy = document.getElementById('rpg-btn-py');
    if (btnPy) { btnPy.textContent = state.showPinyin ? 'Pinyin: Bật' : 'Pinyin: Tắt'; btnPy.classList.toggle('active', state.showPinyin); }
    const btnMute = document.getElementById('rpg-btn-mute');
    if (btnMute) btnMute.textContent = Sfx.isMuted() ? '🔇' : '🔊';

    const btnWc = document.getElementById('rpg-dock-wechat');
    if (btnWc) {
      btnWc.innerHTML = state.wechatUnread > 0
        ? `💬 WeChat [Q] <span class="rpg-unread-dot">${state.wechatUnread}</span>`
        : '💬 WeChat [Q]';
    }
    const btnInv = document.getElementById('rpg-dock-inv');
    if (btnInv) btnInv.textContent = `🎒 Kho đồ [E] (${state.inventory.length})`;

    const batDead = document.getElementById('rpg-bat-dead-banner');
    if (batDead) { batDead.textContent = batDeadTxt; batDead.classList.toggle('show', Boolean(batDeadTxt)); }

    const toastEl = document.getElementById('rpg-toast-banner');
    if (toastEl) {
      if (toastActive) {
        toastEl.textContent = toastActive.text;
        toastEl.className = `rpg-toast-banner show ${toastActive.type || ''}`;
      } else {
        toastEl.className = 'rpg-toast-banner';
      }
    }
  }

  function renderOverlayDom() {
    const layer = document.getElementById('rpg-overlay-layer');
    if (!layer) return;
    const night = curNight();

    if (state.phase === 'cutscene') {
      layer.className = 'rpg-overlay-layer';
      layer.innerHTML = '';
      return;
    }

    if (state.phase === 'title') {
      const saved = loadProgress();
      const maxUnlocked = saved ? saved.maxUnlockedNight : 0;
      const nightsHtml = state.story.nights.map((n, i) => {
        const unlocked = i <= maxUnlocked;
        return `
          <button type="button" class="rpg-night-card ${unlocked ? '' : 'locked'}" data-rpg-night="${i}" ${unlocked ? '' : 'disabled'}>
            <div class="rpg-night-num">${unlocked ? `Đêm ${n.night}` : `🔒 Đêm ${n.night}`}</div>
            <div class="rpg-night-sub">${esc(n.subtitle || n.title)}</div>
          </button>`;
      }).join('');

      layer.className = 'rpg-overlay-layer active rpg-title-backdrop';
      layer.innerHTML = `
        <div class="rpg-title-panel">
          <div class="rpg-title-kicker">2D PIXEL ART HORROR · HSK 1 BÀI 1–3</div>
          <h1 class="rpg-title-calli">${esc(state.story.titleZh)}</h1>
          <div class="rpg-title-vi">${esc(state.story.titleVi)}</div>
          <div class="rpg-btn-row" style="justify-content:center;margin:14px 0;">
            ${saved ? `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="continue-game">▶ Tiếp tục (Đêm ${saved.currentNight + 1})</button>` : ''}
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="new-game">↻ Chơi mới</button>
          </div>
          <div class="rpg-night-select-label">🌙 Chọn Đêm (Mở khóa tuần tự theo tiến trình)</div>
          <div class="rpg-night-grid">${nightsHtml}</div>
          <div class="rpg-title-controls">WASD di chuyển · Chuột soi Đèn pin [F] · Click/Space tương tác · Q WeChat · E Kho đồ · R Quy Tắc · Esc Tạm dừng</div>
        </div>`;
      return;
    }

    if (state.phase === 'nightDone') {
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-dawn">
          <div class="rpg-modal-kicker">🌅 05:00 · BÌNH MINH ĐÃ LÊN</div>
          <h3 class="rpg-modal-title">Sống sót qua Đêm ${night.night}/5!</h3>
          <p class="rpg-modal-desc">Tiến trình đã được lưu tự động. Cửa ${Math.round(state.doorHp)}% · Pin ${Math.round(state.battery)}% · Đồng đội ${state.allies.length}.</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="next-night">Sang Đêm ${night.night + 1} →</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="to-title">☰ Màn hình chính</button>
          </div>
        </div>`;
      return;
    }

    if (state.phase === 'victory') {
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-dawn">
          <div class="rpg-modal-kicker">🎉 THÔNG QUAN PHÒNG 404</div>
          <h3 class="rpg-modal-title">Phong Ấn Trăng Máu Thành Công!</h3>
          <p class="rpg-modal-desc">Bạn đã vượt qua trọn vẹn 5 đêm sinh tồn (57 từ HSK 1 Bài 1–3) và phong ấn chữ <strong class="tok-hz">门</strong> thành công!<br>Thưởng: <strong style="color:#fde047;">+${state.story.rewardSc || 50} Social Credits</strong>.</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="to-title">☰ Về màn hình chính</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close">← Quay về học</button>
          </div>
        </div>`;
      return;
    }

    if (state.phase === 'gameover') {
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-danger">
          <div class="rpg-modal-kicker">💀 GAME OVER · PHÒNG 404 THẤT THỦ</div>
          <h3 class="rpg-modal-title">Quái Vật Đã Xông Vào Phòng!</h3>
          <p class="rpg-modal-desc">${esc(state.gameOverReason || 'Cánh cửa đã vỡ toang trong đêm Trăng Máu.')}</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="retry-night">↻ Chơi lại Đêm ${night.night}</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="to-title">☰ Màn hình chính</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close">Thoát</button>
          </div>
        </div>`;
      return;
    }

    if (!state.overlay) {
      layer.className = 'rpg-overlay-layer';
      layer.innerHTML = '';
      return;
    }

    layer.className = 'rpg-overlay-layer active';

    // ---- PAUSE MENU [Esc] ----
    if (state.overlay === 'pause') {
      const volPct = Math.round(Sfx.getVolume() * 100);
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-pause-card">
          <div class="rpg-modal-kicker">⏸ TẠM DỪNG · ĐÃ ĐÓNG BĂNG THỜI GIAN</div>
          <h3 class="rpg-modal-title">Đêm ${night.night}/5 · ${esc(formatGameClock(state.timeSec))}</h3>
          <label class="rpg-vol-row">
            <span>🔊 Âm lượng SFX: <strong id="rpg-vol-val">${volPct}%</strong></span>
            <input type="range" id="rpg-vol-slider" min="0" max="100" value="${volPct}">
          </label>
          <div class="rpg-btn-row" style="flex-direction:column;">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="resume-pause">▶ Tiếp tục chơi [Esc]</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="toggle-py">Pinyin: ${state.showPinyin ? 'Đang Bật' : 'Đang Tắt'}</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="retry-night">↻ Chơi lại Đêm ${night.night}</button>
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="to-title">☰ Về Màn hình chính</button>
          </div>
        </div>`;
      return;
    }

    // ---- RULES XUAN-PAPER [R] ----
    if (state.overlay === 'rules') {
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-rules-paper">
          <div class="rpg-rules-head"><span>📜 QUY TẮC SINH TỒN · ĐÊM ${night.night}</span><span class="rpg-seal-stamp">禁</span></div>
          <div class="rpg-rules-sub">${esc(night.title)} (${esc(night.subtitle || '')})</div>
          <ul class="rpg-rules-list">${(night.rules || []).map((r) => `<li>${renderRichText(r)}</li>`).join('')}</ul>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Hạ tờ giấy [R / Esc]</button></div>
        </div>`;
      return;
    }

    // ---- WECHAT PHONE [Q] — CLEAN CHAT ONLY (NO VOCAB LIST!) ----
    if (state.overlay === 'wechat') {
      const msgsHtml = state.wechatFeed.length
        ? state.wechatFeed.map((m) => `
            <div class="rpg-wc-msg">
              <div class="rpg-wc-meta"><strong>${esc(m.sender)}</strong><span>${esc(m.time)}</span></div>
              <div class="rpg-wc-bubble">${renderRichText(m.text)}</div>
            </div>`).join('')
        : '<div class="rpg-wc-empty">Chưa có tin nhắn mới trong nhóm 404 宿舍群…</div>';

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-phone-card">
          <div class="rpg-phone-head">
            <span>💬 404 宿舍群 · Nhóm WeChat Ký Túc Xá</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Cất máy [Q]</button>
          </div>
          <div class="rpg-wc-feed">${msgsHtml}</div>
          <div class="rpg-wc-tip">Bấm vào từ tiếng Trung in đậm trong tin nhắn để nghe phát âm TTS.</div>
        </div>`;
      return;
    }

    // ---- INVENTORY MODAL [E] ----
    if (state.overlay === 'inventory') {
      const counts = {};
      state.inventory.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
      const entries = Object.keys(counts);
      const listHtml = entries.length
        ? entries.map((id) => {
            const it = itemInfo(id);
            const usable = id === 'battery' || id === 'tea';
            return `
              <div class="rpg-inv-row">
                <div class="rpg-inv-info">
                  <div class="rpg-inv-name">${it.icon} <strong>${esc(it.name)}</strong> <span class="tok-hz">${esc(it.zh)}</span> <span class="rpg-inv-qty">×${counts[id]}</span></div>
                  <div class="rpg-inv-desc">${esc(it.desc)}</div>
                </div>
                ${usable
                  ? `<button type="button" class="rpg-btn rpg-btn-safe" data-rpg-item="${esc(id)}">Dùng ngay</button>`
                  : '<span class="rpg-inv-passive">Tự kích hoạt</span>'}
              </div>`;
          }).join('')
        : '<div class="rpg-wc-empty">Kho đồ đang trống. Hãy lục Giường tầng, Tủ sắt hoặc Hộp dụng cụ!</div>';

      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-phone-head" style="color:#fde68a;border-color:#443752;">
            <span>🎒 Kho Đồ Phòng 404</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Đóng [E]</button>
          </div>
          <div class="rpg-inv-grid">${listHtml}</div>
        </div>`;
      return;
    }

    // ---- FISHEYE PEEPHOLE MODAL ----
    if (state.overlay === 'peephole' && state.activeEvent && state.activeEvent.knock) {
      const k = state.activeEvent.knock;
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-peephole-card">
          <div class="rpg-peephole-wrap">
            <canvas id="rpg-peephole-canvas" width="220" height="130" class="rpg-peephole-canvas"></canvas>
            <span class="rpg-peephole-tag">👁 LỖ MẮT THẦN · ${esc(k.speaker)}</span>
          </div>
          <div class="rpg-knock-box">
            <div class="rpg-knock-speaker">
              <span>Giọng nói ngoài hành lang:</span>
              <button type="button" class="rpg-hud-btn" data-rpg-speak="${esc(k.zh)}">🔊 Nghe lại TTS</button>
            </div>
            <div class="rpg-knock-zh">${esc(k.zh)}</div>
            <div class="rpg-knock-py tok-py">${esc(k.py)}</div>
            <div class="rpg-knock-vi">${esc(k.vi)}</div>
          </div>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="door-open">🚪 Mở cửa (Người thật)</button>
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="door-repel">🛡 Chặn cửa (Zombie)</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="open-rules">📜 Xem Quy Tắc</button>
          </div>
        </div>`;
      requestAnimationFrame(drawPeepholeCanvas);
      return;
    }

    // ---- SYSTEM LOCK OVERLAY (11s COUNTDOWN) ----
    if (state.overlay === 'defense' && state.defenseCtx) {
      const ctxQuiz = state.defenseCtx;
      const q = ctxQuiz.queue[ctxQuiz.qIdx];
      const pct = Math.max(0, (ctxQuiz.timeLeft / ctxQuiz.maxTime) * 100);
      const fbHtml = ctxQuiz.feedback ? `<div class="rpg-feedback ${ctxQuiz.feedback.type || ''}">${esc(ctxQuiz.feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-syslock-card">
          <div class="rpg-syslock-head">
            <span>⚠ SYSTEM LOCK · KHÓA CHẶN CỬA (${ctxQuiz.qIdx + 1}/${ctxQuiz.queue.length})</span>
            <strong id="rpg-syslock-sec" class="rpg-syslock-sec">${ctxQuiz.timeLeft.toFixed(1)}s</strong>
          </div>
          <div class="rpg-syslock-track"><div id="rpg-syslock-bar" class="rpg-syslock-bar ${ctxQuiz.timeLeft <= 4 ? 'urgent' : ''}" style="width:${pct}%"></div></div>
          ${fbHtml}
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin · Hết giờ: -25% HP cửa)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
        </div>`;
      return;
    }

    // ---- SCAVENGE / REPAIR ----
    if ((state.overlay === 'scavenge' && state.scavengeCtx) || (state.overlay === 'repair' && state.repairCtx)) {
      const isScav = state.overlay === 'scavenge';
      const ctxQuiz = isScav ? state.scavengeCtx : state.repairCtx;
      const q = ctxQuiz.queue[ctxQuiz.qIdx];
      const title = isScav
        ? `🔍 Lục ${ctxQuiz.spot.label} (${ctxQuiz.qIdx + 1}/${ctxQuiz.queue.length})`
        : `🔧 Gia cố chốt cửa Phòng 404 (${ctxQuiz.qIdx + 1}/${ctxQuiz.queue.length})`;
      const fbHtml = ctxQuiz.feedback ? `<div class="rpg-feedback ${ctxQuiz.feedback.type || ''}">${esc(ctxQuiz.feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card">
          ${fbHtml}
          <div class="rpg-quiz-prompt">${esc(title)}</div>
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>
        </div>`;
      return;
    }

    // ---- LIVING NPC INTERACTION (2 CHOICES: HINT OR SUPPORT QUIZ) ----
    if (state.overlay === 'npc' && state.npcCtx) {
      const { ally, mode, q, feedback } = state.npcCtx;
      const fbHtml = feedback ? `<div class="rpg-feedback ${feedback.type || ''}">${esc(feedback.text)}</div>` : '';
      let bodyHtml = '';
      if (mode === 'quiz' && q) {
        bodyHtml = `
          <div class="rpg-quiz-target">Trả lời 1 câu để ${esc(ally.name)} hỗ trợ (+20% Pin hoặc +15% HP cửa): <strong>"${esc(q.target.vi)}"</strong></div>
          <div class="rpg-quiz-options">${q.options.map((o) => `
            <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
              <span class="tok-hz">${esc(o.word)}</span>
              <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
            </button>`).join('')}</div>`;
      } else {
        bodyHtml = `
          ${mode === 'hint' ? `<div class="rpg-feedback ok">💡 Manh mối: ${esc(ally.line.hint || 'Đọc kỹ Quy Tắc trước khi mở cửa!')}</div>` : ''}
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="npc-hint">💬 Hỏi manh mối Quy Tắc</button>
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="npc-help" ${ally.helpCd > 0 ? 'disabled' : ''}>
              ${ally.helpCd > 0 ? `🤝 Nhờ hỗ trợ (chờ ${Math.ceil(ally.helpCd)}s)` : '🤝 Nhờ hỗ trợ (+20% Pin / +15% HP)'}
            </button>
          </div>`;
      }

      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-knock-box">
            <div class="rpg-knock-speaker">
              <span>👤 ${esc(ally.name)} (Bạn cùng phòng · Giảm 35% sát thương cửa)</span>
              <button type="button" class="rpg-hud-btn" data-rpg-speak="${esc(ally.line.zh)}">🔊 Nghe lại</button>
            </div>
            <div class="rpg-knock-zh">${esc(ally.line.zh)}</div>
            <div class="rpg-knock-py tok-py">${esc(ally.line.py)}</div>
            <div class="rpg-knock-vi">${esc(ally.line.vi)}</div>
          </div>
          ${fbHtml}
          ${bodyHtml}
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button></div>
        </div>`;
      return;
    }

    // ---- BOSS SEAL (门) ----
    if (state.overlay === 'boss' && night && night.bossSeal) {
      const b = night.bossSeal;
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-danger">
          <div class="rpg-modal-kicker">🧧 PHONG ẤN ĐÊM CUỐI · BOSS TRĂNG MÁU</div>
          <div class="rpg-seal-wrap">
            <div id="rpg-boss-writer" class="rpg-seal-box"></div>
            <div class="rpg-seal-info">
              <div class="rpg-quiz-prompt">Vẽ chữ <span class="rpg-seal-char tok-hz">${esc(b.char)}</span> <span class="tok-py">(${esc(b.pinyin)})</span></div>
              <p class="rpg-modal-desc">${esc(b.prompt)}</p>
              <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-speak="${esc(b.char)}">🔊 Nghe chữ ${esc(b.char)}</button>
            </div>
          </div>
        </div>`;
    }
  }

  // ============================================================
  // 14. INPUT & CLICK HANDLERS
  // ============================================================
  function handleInput(e) {
    if (e.target && e.target.id === 'rpg-vol-slider') {
      const val = Number(e.target.value) / 100;
      Sfx.setVolume(val);
      const lbl = document.getElementById('rpg-vol-val');
      if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
      saveProgress(state.nightIdx, state.nightIdx);
      updateHudDom();
    }
  }

  function handleClick(e) {
    const speakBtn = e.target.closest('[data-rpg-speak]');
    if (speakBtn) { speak(speakBtn.dataset.rpgSpeak); return; }

    const optBtn = e.target.closest('[data-rpg-opt]');
    if (optBtn) { handleOptionPick(optBtn.dataset.rpgOpt, optBtn); return; }

    const invBtn = e.target.closest('[data-rpg-item]');
    if (invBtn) { useItem(invBtn.dataset.rpgItem); return; }

    const nightBtn = e.target.closest('[data-rpg-night]');
    if (nightBtn && !nightBtn.disabled) { continueSavedGame(Number(nightBtn.dataset.rpgNight)); return; }

    const actBtn = e.target.closest('[data-rpg-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.rpgAction;

    if (act === 'close') close();
    else if (act === 'skip-cutscene' || act === 'to-title') showTitleScreen();
    else if (act === 'continue-game') continueSavedGame(null);
    else if (act === 'new-game') {
      const saved = loadProgress();
      if (saved && saved.maxUnlockedNight > 0 && !window.confirm('Bắt đầu chơi mới từ Đêm 1? (Các đêm đã mở khóa vẫn được giữ)')) return;
      startNewGame();
    } else if (act === 'close-overlay') closeOverlay();
    else if (act === 'open-pause') {
      if (state.phase === 'play' && state.overlay !== 'defense' && state.overlay !== 'boss') {
        state.paused = true;
        openOverlay('pause');
      }
    } else if (act === 'resume-pause') {
      state.paused = false;
      closeOverlay();
    } else if (act === 'open-wechat') {
      if (state.phase === 'play' && !state.paused && state.overlay !== 'defense' && state.overlay !== 'boss') {
        state.wechatUnread = 0;
        if (state.overlay === 'wechat') closeOverlay();
        else openOverlay('wechat');
      }
    } else if (act === 'open-inv') {
      if (state.phase === 'play' && !state.paused && state.overlay !== 'defense' && state.overlay !== 'boss') {
        if (state.overlay === 'inventory') closeOverlay();
        else openOverlay('inventory');
      }
    } else if (act === 'open-rules') {
      if (state.phase === 'play' && !state.paused && state.overlay !== 'defense' && state.overlay !== 'boss') {
        if (state.overlay === 'rules') closeOverlay();
        else openOverlay('rules');
      }
    } else if (act === 'npc-hint' && state.npcCtx) {
      state.npcCtx.mode = 'hint';
      if (state.npcCtx.ally.line && state.npcCtx.ally.line.zh) speak(state.npcCtx.ally.line.zh);
      renderOverlayDom();
    } else if (act === 'npc-help' && state.npcCtx && state.npcCtx.ally.helpCd <= 0) {
      const picked = pickQuizWords(1);
      if (picked.length) {
        state.npcCtx.mode = 'quiz';
        state.npcCtx.q = buildVocabQuestion(picked[0]);
        renderOverlayDom();
      }
    } else if (act === 'toggle-speed') {
      state.timeScale = state.timeScale === 1 ? 2 : (state.timeScale === 2 ? 4 : 1);
      updateHudDom();
    } else if (act === 'toggle-flash') {
      if (state.battery > 0 && !state.paused) {
        Sfx.switchClick();
        state.flashlightOn = !state.flashlightOn;
        updateHudDom();
      }
    } else if (act === 'toggle-py') {
      state.showPinyin = !state.showPinyin;
      saveProgress(state.nightIdx, state.nightIdx);
      updateHudDom();
      if (state.overlay === 'pause') renderOverlayDom();
    } else if (act === 'toggle-mute') {
      Sfx.toggleMute();
      updateHudDom();
    } else if (act === 'door-open') handleDoorDecision('open');
    else if (act === 'door-repel') handleDoorDecision('repel');
    else if (act === 'next-night') beginNight(state.nightIdx + 1);
    else if (act === 'retry-night') beginNight(state.nightIdx);
    else if (act === 'boss-fallback') {
      const ch = curNight().bossSeal.char;
      speak(ch);
      finishNight();
    }
  }

  function onKeydown(e) {
    if (!state.open) return;
    const k = e.key.toLowerCase();

    if (state.phase === 'cutscene' && (k === ' ' || k === 'escape' || k === 'enter')) {
      e.preventDefault();
      showTitleScreen();
      return;
    }

    if (k === 'escape') {
      e.preventDefault();
      if (state.phase !== 'play') { close(); return; }
      if (state.overlay === 'defense' || state.overlay === 'boss') return;
      if (state.overlay === 'pause') {
        state.paused = false;
        closeOverlay();
      } else if (state.overlay) {
        closeOverlay();
      } else {
        state.paused = true;
        openOverlay('pause');
      }
      return;
    }

    if (state.paused) return;

    if (k === 'w' || e.key === 'ArrowUp') { keys.w = true; if (!state.overlay) e.preventDefault(); }
    if (k === 's' || e.key === 'ArrowDown') { keys.s = true; if (!state.overlay) e.preventDefault(); }
    if (k === 'a' || e.key === 'ArrowLeft') { keys.a = true; if (!state.overlay) e.preventDefault(); }
    if (k === 'd' || e.key === 'ArrowRight') { keys.d = true; if (!state.overlay) e.preventDefault(); }

    if (state.phase !== 'play') return;

    if (k === ' ' && !state.overlay) {
      e.preventDefault();
      interactWithTarget(state.nearTarget);
    } else if (k === 'q' && state.overlay !== 'defense' && state.overlay !== 'boss') {
      e.preventDefault();
      state.wechatUnread = 0;
      if (state.overlay === 'wechat') closeOverlay();
      else openOverlay('wechat');
    } else if (k === 'e' && state.overlay !== 'defense' && state.overlay !== 'boss') {
      e.preventDefault();
      if (state.overlay === 'inventory') closeOverlay();
      else openOverlay('inventory');
    } else if (k === 'r' && state.overlay !== 'defense' && state.overlay !== 'boss') {
      e.preventDefault();
      if (state.overlay === 'rules') closeOverlay();
      else openOverlay('rules');
    } else if (k === 'f' && !state.overlay && state.battery > 0) {
      e.preventDefault();
      Sfx.switchClick();
      state.flashlightOn = !state.flashlightOn;
      updateHudDom();
    }
  }

  function onKeyup(e) {
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') keys.w = false;
    if (k === 's' || e.key === 'ArrowDown') keys.s = false;
    if (k === 'a' || e.key === 'ArrowLeft') keys.a = false;
    if (k === 'd' || e.key === 'ArrowRight') keys.d = false;
  }

  async function open() {
    ensureRoot();
    bakePixelAssets();
    if (!storyCache) {
      const res = await fetch(STORY_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Không tải được ./rpg/story.json');
      storyCache = await res.json();
    }
    const saved = loadProgress();
    if (saved) {
      Sfx.setVolume(saved.volume);
      state.showPinyin = saved.showPinyin;
    }
    state.story = storyCache.stories[0];
    state.open = true;
    keys.w = keys.a = keys.s = keys.d = false;
    startCutscene();
    requestAnimationFrame(() => rootEl.classList.add('open'));
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('keyup', onKeyup);
    lastFrameTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(gameLoop);
  }

  function close() {
    state.open = false;
    state.paused = false;
    activeWriter = null;
    keys.w = keys.a = keys.s = keys.d = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    Sfx.shutdown();
    if (rootEl) rootEl.classList.remove('open');
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('keyup', onKeyup);
  }

  window.MoyunRPG = { open, close };
})();
