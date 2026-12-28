(() => {
  'use strict';

  const STORY_URL = './rpg/story.json?v=5';
  const SAVE_KEY = 'moyun_rpg_progress_v1';
  const CW = 640;
  const CH = 360;
  const NIGHT_DURATION_SEC = 600; // 10 real minutes: 23:00 -> 05:00 (100s / in-game hour)
  const MIDNIGHT_SEC = 100;
  const BOSS_TIME_SEC = 540;
  const INTRO_IMG_URLS = {
    hallway: './rpg/assets/intro-hallway.webp',
    note: './rpg/assets/intro-note.webp',
    eye: './rpg/assets/intro-eye.webp',
  };

  let storyCache = null;
  let rootEl = null;
  let canvas = null;
  let ctx = null;
  let lightCanvas = null;
  let lightCtx = null;
  let baked = null;
  let introImgs = {};
  let activeWriter = null;
  let rafId = 0;
  let lastFrameTs = 0;
  let fpsSmooth = 60;
  let fpsDisplayAcc = 0;
  let heartbeatAcc = 0;
  let stepAcc = 0;
  let slamSfxAcc = 0;
  let tickSfxAcc = 0;
  let boilSfxAcc = 0;
  let breathSfxAcc = 0;
  let shadowTimer = 14;
  let lastHudStamp = '';

  // ============================================================
  // 1. WEB AUDIO API HORROR SYNTHESIZER (0 MP3, AMBIENT + VOLUME)
  // ============================================================
  const Sfx = (() => {
    let ac = null;
    let masterGain = null;
    let muted = false;
    let volume = 0.75;
    let ambNode = null;
    let ambGain = null;
    let ambMode = 'off';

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
          const src = a.createBufferSource();
          src.buffer = noiseBuffer(a, 2.5);
          src.loop = true;
          const flt = a.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.value = 250;
          src.connect(flt);
          flt.connect(ambGain);
          src.start();
          ambNode = src;
          ambGain.gain.setTargetAtTime(0.04, a.currentTime, 0.6);
        } else if (mode === 'blood') {
          const osc = a.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.value = 44;
          const flt = a.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.value = 110;
          osc.connect(flt);
          flt.connect(ambGain);
          osc.start();
          ambNode = osc;
          ambGain.gain.setTargetAtTime(0.06, a.currentTime, 0.8);
        }
      } catch (_) {}
    }

    function stopAmbient() {
      ambMode = 'off';
      if (ambNode) { try { ambNode.stop(); ambNode.disconnect(); } catch (_) {} ambNode = null; }
      if (ambGain) { try { ambGain.disconnect(); } catch (_) {} ambGain = null; }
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
      toggleMute() { muted = !muted; updateMaster(); return muted; },
      setAmbient,
      stopAmbient,
      shutdown() {
        stopAmbient();
        if (ac) { try { ac.close(); } catch (_) {} ac = null; masterGain = null; }
      },
      step() {
        stepAlt = !stepAlt;
        noise(0.045, stepAlt ? 340 : 270, 0.048, 0, 2.2);
        tone(stepAlt ? 94 : 78, 0.04, 'triangle', 0.038);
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
      fridgeOpen() {
        noise(0.14, 700, 0.09, 0, 1.8);
        tone(180, 0.12, 'sine', 0.06, 0, 120);
      },
      boilBubble() {
        tone(280 + Math.random() * 190, 0.06, 'sine', 0.045, 0, 480);
        noise(0.08, 1200, 0.03, 0, 3.0);
      },
      kettleDone() {
        tone(1046, 0.1, 'sine', 0.08, 0);
        tone(1318, 0.16, 'sine', 0.08, 0.11);
      },
      eyeWarn() {
        tone(820, 0.55, 'sawtooth', 0.11, 0, 1280);
        tone(410, 0.65, 'triangle', 0.09, 0.05, 620);
      },
      shadowBurn() {
        noise(0.28, 2200, 0.13, 0, 1.4);
        tone(520, 0.26, 'sawtooth', 0.08, 0, 140);
      },
      breath() {
        noise(0.36, 480, 0.055, 0, 2.2);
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
  // 2. SAVE / LOAD PROGRESS & PRELOAD INTRO WEBP ASSETS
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
        inventory: Array.isArray(d.inventory) ? d.inventory.slice(0, 10) : ['battery'],
        missedWords: Array.isArray(d.missedWords) ? d.missedWords : [],
        volume: typeof d.volume === 'number' ? Math.max(0, Math.min(1, d.volume)) : 0.75,
        showPinyin: d.showPinyin !== false,
        showFps: Boolean(d.showFps),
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
        inventory: state.inventory.slice(0, 10),
        missedWords: Array.from(state.missedWords),
        volume: Sfx.getVolume(),
        showPinyin: state.showPinyin,
        showFps: state.showFps,
        updatedAt: Date.now(),
      }));
    } catch (_) {}
  }

  function preloadIntroImages() {
    Object.keys(INTRO_IMG_URLS).forEach((k) => {
      if (introImgs[k]) return;
      const img = new Image();
      img.decoding = 'async';
      img.src = INTRO_IMG_URLS[k];
      introImgs[k] = img;
    });
  }

  // ============================================================
  // 3. OFFSCREEN PROCEDURAL PIXEL-ART BAKER (RICH DORM 404)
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

    // ---- A. ROOM 404 FULL-VIEWPORT FLOOR & WALLS (640x360) ----
    const room = mkCanvas(CW, CH);
    const rg = room.g;

    rg.fillStyle = '#07050a';
    rg.fillRect(0, 0, CW, CH);

    // Top Cement Wall (x: 16..624, y: 0..98)
    ditherFill(rg, 16, 0, 608, 98, '#2d2634', '#26202c', 2);
    rg.fillStyle = '#382f40';
    rg.fillRect(16, 0, 608, 6);
    // Damp corner stains & cracks
    ditherFill(rg, 20, 8, 52, 28, 'rgba(15,11,20,0.48)', 'rgba(8,6,12,0.32)', 2);
    ditherFill(rg, 562, 8, 58, 32, 'rgba(15,11,20,0.48)', 'rgba(8,6,12,0.32)', 2);
    rg.fillStyle = '#15101a';
    [[148, 20, 2, 18], [150, 38, 7, 2], [157, 40, 2, 12], [462, 16, 2, 20], [458, 36, 4, 2]].forEach(([x, y, w, h]) => rg.fillRect(x, y, w, h));
    // Water pipe (left-top) & conduit wire (right-top)
    rg.fillStyle = '#3c4454'; rg.fillRect(24, 0, 6, 98);
    rg.fillStyle = '#566075'; rg.fillRect(25, 0, 2, 98);
    rg.fillStyle = '#16121c'; rg.fillRect(496, 18, 124, 2); rg.fillRect(610, 18, 2, 80);

    // Clotheslines strung above Left & Right beds
    rg.fillStyle = '#1a1520';
    rg.fillRect(36, 36, 98, 1);
    rg.fillRect(504, 36, 98, 1);
    // Hanging laundry shirts/towels
    rg.fillStyle = '#5a708c'; rg.fillRect(46, 37, 16, 20);
    rg.fillStyle = '#8f474e'; rg.fillRect(72, 37, 18, 24);
    rg.fillStyle = '#c4bba8'; rg.fillRect(100, 37, 14, 18);
    rg.fillStyle = '#4e6e5d'; rg.fillRect(516, 37, 18, 22);
    rg.fillStyle = '#755b8a'; rg.fillRect(546, 37, 16, 20);
    // Wall Calendar / Poster on Right Wall top
    rg.fillStyle = '#141018'; rg.fillRect(458, 26, 32, 42);
    ditherFill(rg, 460, 28, 28, 38, '#e8dbc2', '#d6c6a7', 2);
    rg.fillStyle = '#a82722'; rg.fillRect(460, 28, 28, 9);
    rg.fillStyle = '#473628'; rg.fillRect(464, 42, 20, 2); rg.fillRect(464, 48, 20, 2); rg.fillRect(464, 54, 14, 2);

    // Baseboard molding
    rg.fillStyle = '#1c1622'; rg.fillRect(16, 90, 608, 8);
    rg.fillStyle = '#43374c'; rg.fillRect(16, 90, 608, 2);

    // Side & Bottom structural walls (tight margins for Full-Screen feel!)
    rg.fillStyle = '#1d1723';
    rg.fillRect(0, 0, 16, CH);
    rg.fillRect(624, 0, 16, CH);
    rg.fillRect(0, 336, CW, 24);
    rg.fillStyle = '#382e40';
    rg.fillRect(14, 0, 2, 336);
    rg.fillRect(624, 0, 2, 336);

    // Rich Weathered Dorm Wood-Plank Floor (x: 16..624, y: 98..336)
    const plankH = 14;
    const tones = ['#3d3138', '#362b32', '#43363e', '#32272e'];
    for (let y = 98; y < 336; y += plankH) {
      const rowIdx = Math.floor((y - 98) / plankH);
      let x = 16;
      let seg = 0;
      while (x < 624) {
        const w = Math.min(624 - x, 46 + ((rowIdx * 19 + seg * 37) % 38));
        rg.fillStyle = tones[(rowIdx + seg) % tones.length];
        rg.fillRect(x, y, w, plankH);
        rg.fillStyle = 'rgba(255,235,215,0.035)';
        rg.fillRect(x + 2, y + 3, w - 4, 1);
        rg.fillRect(x + 6, y + 9, w - 10, 1);
        rg.fillStyle = 'rgba(8,5,12,0.45)';
        rg.fillRect(x, y + plankH - 1, w, 1);
        rg.fillRect(x + w - 1, y, 1, plankH);
        x += w;
        seg += 1;
      }
    }
    // Worn Dorm Rug under Central Communal Table
    ditherFill(rg, 224, 160, 192, 92, '#4a262c', '#3d1e24', 2);
    rg.strokeStyle = '#78413a';
    rg.lineWidth = 2;
    rg.strokeRect(228, 164, 184, 84);

    // Ambient Occlusion along room edges
    for (let i = 0; i < 10; i++) {
      rg.fillStyle = `rgba(5,3,9,${(0.32 - i * 0.03).toFixed(2)})`;
      rg.fillRect(16, 98 + i, 608, 1);
      rg.fillRect(16 + i, 98, 1, 238);
      rg.fillRect(623 - i, 98, 1, 238);
      rg.fillRect(16, 335 - i, 608, 1);
    }

    // Shoe rack next to bottom door (x: 196, y: 312)
    rg.fillStyle = '#140e12'; rg.fillRect(194, 312, 46, 22);
    rg.fillStyle = '#5c4033'; rg.fillRect(196, 314, 42, 18);
    rg.fillStyle = '#253b54'; rg.fillRect(200, 318, 9, 10); rg.fillRect(211, 318, 9, 10);
    rg.fillStyle = '#7a2b2b'; rg.fillRect(224, 318, 9, 10);

    // Trash bin on left wall (x: 24, y: 294)
    rg.fillStyle = '#12151c'; rg.fillRect(24, 294, 20, 24);
    rg.fillStyle = '#334155'; rg.fillRect(26, 296, 16, 20);
    rg.fillStyle = '#94a3b8'; rg.fillRect(28, 298, 12, 5);

    // Yellow talisman pasted beside bottom door (x: 376, y: 314)
    rg.fillStyle = '#eab308'; rg.fillRect(374, 318, 10, 16);
    rg.fillStyle = '#b91c1c'; rg.fillRect(377, 321, 4, 10);

    // ---- B. BUNK BED 1 & 2 (84x102) ----
    function bakeBed(blanket1, blanket2, ladderRight) {
      const b = mkCanvas(84, 102);
      const g = b.g;
      g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(4, 90, 76, 10);
      g.fillStyle = '#110d14'; g.fillRect(6, 4, 72, 92);
      g.fillStyle = '#525f73'; g.fillRect(8, 6, 68, 88);
      g.fillStyle = '#75859c'; g.fillRect(8, 6, 4, 88); g.fillRect(72, 6, 4, 88);
      ditherFill(g, 12, 10, 60, 78, '#d8d2c7', '#c7c0b4', 2);
      g.fillStyle = '#f5f0e6'; g.fillRect(16, 14, 52, 16);
      ditherFill(g, 12, 36, 60, 52, blanket1, blanket2, 2);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(12, 36, 60, 5);
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(14, 56, 56, 2); g.fillRect(14, 72, 56, 2);
      const lx = ladderRight ? 70 : 2;
      g.fillStyle = '#110d14'; g.fillRect(lx, 32, 12, 50);
      g.fillStyle = '#8b9bb4'; g.fillRect(lx + 1, 34, 2, 46); g.fillRect(lx + 9, 34, 2, 46);
      for (let ly = 40; ly <= 74; ly += 11) g.fillRect(lx + 1, ly, 10, 2);
      return b.c;
    }

    // ---- C. MINI FRIDGE (44x58) + WATER DISPENSER (32x52) ----
    const fridge = mkCanvas(44, 58);
    {
      const g = fridge.g;
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(3, 50, 38, 7);
      g.fillStyle = '#0e131a'; g.fillRect(4, 4, 36, 48);
      ditherFill(g, 6, 6, 32, 44, '#cbd5e1', '#b4c2d1', 2);
      g.fillStyle = '#f1f5f9'; g.fillRect(6, 6, 32, 4);
      g.fillStyle = '#64748b'; g.fillRect(6, 21, 32, 2); // freezer split
      g.fillStyle = '#334155'; g.fillRect(31, 11, 3, 7); g.fillRect(31, 27, 3, 12); // handles
      g.fillStyle = '#38bdf8'; g.fillRect(10, 10, 4, 2); // cold LED
    }

    const dispenser = mkCanvas(32, 52);
    {
      const g = dispenser.g;
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(4, 45, 24, 6);
      // Blue 19L water jug on top
      g.fillStyle = '#0f172a'; g.fillRect(7, 2, 18, 18);
      ditherFill(g, 9, 4, 14, 14, '#38bdf8', '#0284c7', 2);
      // Dispenser body
      g.fillStyle = '#0f172a'; g.fillRect(5, 18, 22, 29);
      g.fillStyle = '#e2e8f0'; g.fillRect(7, 20, 18, 25);
      g.fillStyle = '#ef4444'; g.fillRect(10, 27, 4, 4); // hot tap
      g.fillStyle = '#3b82f6'; g.fillRect(18, 27, 4, 4); // cold tap
      g.fillStyle = '#334155'; g.fillRect(9, 34, 14, 7);
    }

    // ---- D. IRON LOCKER (closed & ajar, 48x74) ----
    function bakeLocker(ajar) {
      const lk = mkCanvas(48, 74);
      const lg = lk.g;
      lg.fillStyle = 'rgba(0,0,0,0.45)'; lg.fillRect(3, 66, 42, 7);
      lg.fillStyle = '#0e1117'; lg.fillRect(5, 4, 38, 64);
      ditherFill(lg, 7, 6, 34, 60, '#465363', '#3b4757', 2);
      lg.fillStyle = '#68798f'; lg.fillRect(7, 6, 34, 3);
      lg.fillStyle = '#1b222c'; lg.fillRect(23, 9, 2, 55);
      for (let vy = 14; vy <= 24; vy += 4) {
        lg.fillStyle = '#182029'; lg.fillRect(10, vy, 10, 2); lg.fillRect(28, vy, 10, 2);
      }
      lg.fillStyle = '#d99b26'; lg.fillRect(19, 36, 2, 7); lg.fillRect(27, 36, 2, 7);
      if (ajar) {
        lg.fillStyle = '#090b10'; lg.fillRect(25, 10, 14, 54);
        lg.fillStyle = '#536275'; lg.fillRect(38, 10, 6, 56);
      }
      return lk.c;
    }

    // ---- E. CENTRAL COMMUNAL TABLE WITH KETTLE, RADIO, NOODLES, BOOKS, PHONE (148x70) ----
    const table = mkCanvas(148, 70);
    {
      const g = table.g;
      // 4 Stools around table
      const stools = [[18, 4], [108, 4], [22, 54], [106, 54]];
      stools.forEach(([sx, sy]) => {
        g.fillStyle = '#120a0a'; g.fillRect(sx, sy, 20, 12);
        g.fillStyle = '#6b4735'; g.fillRect(sx + 2, sy + 2, 16, 8);
      });
      // Shadow & Table body
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(6, 52, 136, 12);
      g.fillStyle = '#140c0a'; g.fillRect(8, 12, 132, 46);
      ditherFill(g, 10, 14, 128, 34, '#734d36', '#63412d', 2);
      g.fillStyle = '#8c6044'; g.fillRect(10, 14, 128, 3);
      g.fillStyle = '#4a2f20'; g.fillRect(10, 48, 128, 8);
      // Electric Kettle (left side of table: x=18, y=16)
      g.fillStyle = '#0f172a'; g.fillRect(18, 17, 18, 22);
      g.fillStyle = '#cbd5e1'; g.fillRect(20, 19, 12, 17);
      g.fillStyle = '#475569'; g.fillRect(32, 22, 4, 10); // handle
      // Cup Noodle next to kettle
      g.fillStyle = '#f8fafc'; g.fillRect(42, 24, 12, 14);
      g.fillStyle = '#dc2626'; g.fillRect(42, 28, 12, 4);
      // Open HSK Textbook (center)
      g.fillStyle = '#18121a'; g.fillRect(60, 18, 28, 20);
      g.fillStyle = '#f3ead8'; g.fillRect(62, 20, 24, 16);
      g.fillStyle = '#a82722'; g.fillRect(73, 20, 2, 16);
      // Retro Radio (top-right)
      g.fillStyle = '#18181b'; g.fillRect(94, 16, 22, 13);
      g.fillStyle = '#52525b'; g.fillRect(96, 18, 10, 9);
      g.fillStyle = '#fbbf24'; g.fillRect(108, 19, 6, 4);
      // Water bottle
      g.fillStyle = '#38bdf8'; g.fillRect(96, 32, 8, 12);
      // Smartphone (right side: x=118, y=22) — screen painted dynamically!
      g.fillStyle = '#0b0f17'; g.fillRect(118, 20, 16, 20);
    }

    // ---- F. SUPPLY BOX (right side, 40x32) ----
    const sbox = mkCanvas(40, 32);
    {
      const g = sbox.g;
      g.fillStyle = 'rgba(0,0,0,0.42)'; g.fillRect(3, 24, 34, 6);
      g.fillStyle = '#140c0a'; g.fillRect(4, 6, 32, 20);
      ditherFill(g, 6, 8, 28, 16, '#9c6e3b', '#825a2e', 2);
      g.fillStyle = '#d4a359'; g.fillRect(6, 14, 28, 3);
    }

    // ---- G. 32x48 CHARACTER SPRITE GENERATOR ----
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

          g.fillStyle = 'rgba(0,0,0,0.42)';
          g.fillRect(8, 42, 16, 5); g.fillRect(10, 41, 12, 7);

          g.fillStyle = '#0e0c14';
          g.fillRect(10, 34 + Math.min(0, stepL), 5, 10);
          g.fillRect(17, 34 + Math.min(0, stepR), 5, 10);
          g.fillStyle = '#252d3d';
          g.fillRect(11, 34 + Math.min(0, stepL), 3, 7);
          g.fillRect(18, 34 + Math.min(0, stepR), 3, 7);
          g.fillStyle = '#16161d';
          g.fillRect(11, 40 + Math.min(0, stepL), 3, 3);
          g.fillRect(18, 40 + Math.min(0, stepR), 3, 3);

          g.fillStyle = '#0e0c14'; g.fillRect(8, 20 + bob, 16, 15);
          g.fillStyle = palette.coat; g.fillRect(9, 21 + bob, 14, 13);
          g.fillStyle = palette.coatHi; g.fillRect(10, 21 + bob, 5, 11);
          g.fillStyle = palette.shirt;
          if (dir === 'down') g.fillRect(14, 22 + bob, 4, 11);

          g.fillStyle = '#0e0c14';
          g.fillRect(6, 22 + bob + stepR * 0.5, 3, 11);
          g.fillRect(23, 22 + bob + stepL * 0.5, 3, 11);
          g.fillStyle = palette.coat;
          g.fillRect(7, 23 + bob + stepR * 0.5, 2, 8);
          g.fillRect(23, 23 + bob + stepL * 0.5, 2, 8);
          g.fillStyle = '#f2c7a5';
          g.fillRect(7, 30 + bob + stepR * 0.5, 2, 2);
          g.fillRect(23, 30 + bob + stepL * 0.5, 2, 2);

          g.fillStyle = '#0e0c14'; g.fillRect(8, 5 + bob, 16, 16);
          g.fillStyle = '#f2c7a5'; g.fillRect(9, 7 + bob, 14, 13);
          g.fillStyle = '#deac87'; g.fillRect(9, 17 + bob, 14, 3);

          g.fillStyle = palette.hair; g.fillRect(8, 4 + bob, 16, 6);
          g.fillStyle = palette.hairHi; g.fillRect(10, 5 + bob, 6, 2);

          if (dir === 'up') {
            g.fillStyle = palette.hair; g.fillRect(9, 8 + bob, 14, 11);
          } else if (dir === 'left') {
            g.fillStyle = palette.hair; g.fillRect(15, 8 + bob, 8, 10);
            g.fillStyle = '#12131c'; g.fillRect(11, 13 + bob, 2, 3);
          } else if (dir === 'right') {
            g.fillStyle = palette.hair; g.fillRect(9, 8 + bob, 8, 10);
            g.fillStyle = '#12131c'; g.fillRect(19, 13 + bob, 2, 3);
          } else {
            g.fillStyle = '#12131c'; g.fillRect(12, 13 + bob, 2, 3); g.fillRect(18, 13 + bob, 2, 3);
            g.fillStyle = '#ffffff'; g.fillRect(12, 13 + bob, 1, 1); g.fillRect(18, 13 + bob, 1, 1);
            if (palette.glasses) {
              g.fillStyle = '#94a3b8';
              g.fillRect(11, 12 + bob, 4, 1); g.fillRect(17, 12 + bob, 4, 1); g.fillRect(15, 13 + bob, 2, 1);
            }
          }
          return sp.c;
        });
      });
      return out;
    }

    // ---- H. ZOMBIE SPRITE (44x64) ----
    const zomb = mkCanvas(44, 64);
    {
      const zg = zomb.g;
      zg.fillStyle = 'rgba(0,0,0,0.55)'; zg.fillRect(8, 56, 28, 7);
      zg.fillStyle = '#14171f'; zg.fillRect(14, 40, 5, 18); zg.fillRect(24, 40, 5, 18);
      zg.fillStyle = '#0d0f14'; zg.fillRect(10, 18, 24, 24);
      ditherFill(zg, 12, 20, 20, 20, '#36413b', '#27302c', 2);
      zg.fillStyle = '#7f1d1d'; zg.fillRect(18, 26, 7, 9);
      zg.fillStyle = '#4e6347'; zg.fillRect(3, 18, 8, 22); zg.fillRect(33, 18, 8, 22);
      zg.fillStyle = '#b91c1c'; zg.fillRect(4, 38, 2, 4); zg.fillRect(38, 38, 2, 4);
      zg.fillStyle = '#0d0f14'; zg.fillRect(13, 3, 18, 17);
      ditherFill(zg, 15, 5, 14, 13, '#728c63', '#5c7350', 2);
      zg.fillStyle = '#ef4444'; zg.fillRect(17, 9, 3, 2); zg.fillRect(24, 10, 3, 2);
      zg.fillStyle = '#3b070a'; zg.fillRect(18, 14, 7, 3);
    }

    baked = {
      room: room.c,
      bedLeft: bakeBed('#7a2028', '#63181f', true),
      bedRight: bakeBed('#284b63', '#1e3a4d', false),
      fridge: fridge.c,
      dispenser: dispenser.c,
      lockerClosed: bakeLocker(false),
      lockerAjar: bakeLocker(true),
      table: table.c,
      supplyBox: sbox.c,
      player: bakeChar({ coat: '#3b4a66', coatHi: '#4e6285', shirt: '#e2e8f0', hair: '#18181f', hairHi: '#343647', glasses: true }),
      xiaoming: bakeChar({ coat: '#6b4c8a', coatHi: '#8a64b0', shirt: '#fef3c7', hair: '#271d18', hairHi: '#4a372d', glasses: false }),
      ajie: bakeChar({ coat: '#2d6a4f', coatHi: '#40916c', shirt: '#f8fafc', hair: '#1c1917', hairHi: '#3d3632', glasses: false }),
      zombie: zomb.c,
    };
    return baked;
  }

  // ============================================================
  // 4. DENSE ROOM 404 COLLIDERS & INTERACTABLES (640x360)
  // ============================================================
  const ROOM_BOUNDS = { x1: 20, y1: 102, x2: 620, y2: 332 };

  const COLLIDERS = [
    { id: 'bedLeft', x: 24, y: 104, w: 76, h: 90 },
    { id: 'fridge', x: 22, y: 200, w: 40, h: 48 },
    { id: 'dispenser', x: 66, y: 202, w: 28, h: 42 },
    { id: 'locker', x: 106, y: 104, w: 44, h: 64 },
    { id: 'table', x: 254, y: 184, w: 132, h: 44 },
    { id: 'bedRight', x: 536, y: 104, w: 76, h: 90 },
    { id: 'supplyBox', x: 574, y: 202, w: 36, h: 28 },
  ];

  const INTERACTABLES = [
    { id: 'window', x: 244, y: 98, w: 152, h: 24, anchorX: 320, anchorY: 88 },
    { id: 'fridge', x: 20, y: 196, w: 48, h: 58, anchorX: 44, anchorY: 194 },
    { id: 'locker', x: 102, y: 100, w: 54, h: 74, anchorX: 128, anchorY: 98 },
    { id: 'kettle', x: 248, y: 174, w: 68, h: 62, anchorX: 280, anchorY: 170 },
    { id: 'phone', x: 324, y: 174, w: 70, h: 62, anchorX: 364, anchorY: 170 },
    { id: 'supplyBox', x: 568, y: 198, w: 46, h: 38, anchorX: 590, anchorY: 196 },
    { id: 'switch', x: 590, y: 240, w: 34, h: 34, anchorX: 604, anchorY: 238 },
    { id: 'rules', x: 590, y: 278, w: 34, h: 48, anchorX: 604, anchorY: 274 },
    { id: 'breaker', x: 392, y: 304, w: 34, h: 32, anchorX: 408, anchorY: 302 },
    { id: 'door', x: 272, y: 302, w: 96, h: 34, anchorX: 320, anchorY: 300 },
  ];

  // ============================================================
  // 5. GAME STATE (4 SURVIVAL STATS + 2 BUILT-IN NPCs + SHADOWS + EYE SWEEP)
  // ============================================================
  const keys = { w: false, a: false, s: false, d: false };
  const mouse = { x: CW / 2, y: CH / 2, active: false };

  const state = {
    open: false,
    story: null,
    phase: 'cutscene', // 'cutscene' | 'title' | 'play' | 'nightDone' | 'victory' | 'gameover'
    paused: false,
    overlay: null,     // null | 'wechat' | 'inventory' | 'fridge' | 'rules' | 'peephole' | 'scavenge' | 'defense' | 'repair' | 'npc' | 'boss' | 'pause'
    cutsceneSec: 0,
    cutsceneFired: new Set(),
    nightIdx: 0,
    timeSec: 0,
    timeScale: 1,
    showPinyin: true,
    showFps: false,
    bloodTriggered: false,
    eclipseAnim: 0,
    eyeBlink: 0,
    nextBlinkIn: 7.0,
    fanAngle: 0,
    // 4 Core Survival Stats
    doorHp: 100,
    battery: 100,
    hunger: 100,
    air: 100,
    lockedDoorSec: 0,      // >150s -> Air/Sanity drops
    ventTimer: 0,          // >0 when door cracked open for 6s ventilation
    batteryDeadTimer: 0,
    roomLightOn: true,
    flashlightOn: true,
    blackoutActive: false,
    darkDurationSec: 0,    // spawns Shadow Lurker after 18-25s in dark!
    curtainClosed: false,
    curtainProgress: 0,
    lampFlicker: 0,
    repairCooldown: 0,
    // Kettle boiling state (8s to cook 方便面 -> +28% Hunger)
    kettle: { active: false, timeLeft: 0, ready: false },
    // Fridge stock & fridge open light spill
    fridgeStock: { noodle: 2, baozi: 2, water: 2, tea: 1 },
    fridgeLightAmt: 0,
    // Crimson Eye Sweep (must turn OFF all lights + close curtains!)
    eyeSweep: { phase: 'idle', timer: 0, nextIn: 70, angle: 0, spotted: false }, // 'idle' | 'warn' (3.5s) | 'sweep' (6s)
    // Shadow Lurker (must shine Flashlight [F] for 2.5s to burn!)
    shadowLurker: null, // { x, y, burn: 0, alpha: 0 }
    // Window gaze event
    windowShadow: { active: false, timer: 0 },
    // Visual effects
    bloodDrops: [],
    rain: [],
    dust: [],
    sparks: [],
    smoke: [],
    inventory: ['battery'],
    spotsDone: new Set(),
    missedWords: new Set(),
    tonightWords: [],
    player: { x: 320, y: 266, dir: 'up', walkFrame: 0, moving: false },
    nearTarget: null,
    // 2 Built-in Roommates (Tiểu Minh & A Kiệt)
    npcs: [],
    zombieAnim: null,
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
    activeEvent: null,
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
        if (lessonNums.includes(Number(st.topicIndex)) && Array.isArray(st.words)) st.words.forEach(pushWord);
      });
    }
    if (out.length < 6 && storyCache && storyCache.fallbackVocab) {
      lessonNums.forEach((n) => (storyCache.fallbackVocab[String(n)] || []).forEach(pushWord));
    }
    return out;
  }

  function curNight() { return state.story ? state.story.nights[state.nightIdx] : null; }
  function itemInfo(id) {
    return (storyCache && ((storyCache.items && storyCache.items[id]) || (storyCache.foods && storyCache.foods[id])))
      || { id, icon: '🎒', name: id, zh: '', desc: '' };
  }
  function foodInfo(id) { return (storyCache && storyCache.foods && storyCache.foods[id]) || null; }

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
        x: 276 + Math.random() * 88, y: 328 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 28, vy: -14 - Math.random() * 18,
        life: 0.55 + Math.random() * 0.45, size: Math.random() < 0.5 ? 2 : 3,
      });
    }
  }

  function npcSay(npcId, msg, durMs = 4500) {
    const npc = state.npcs.find((n) => n.id === npcId);
    if (npc && !npc.exhausted) {
      npc.bubble = msg;
      npc.bubbleUntil = performance.now() + durMs;
    }
  }

  // Exact mapping between 640x360 canvas coordinates and full-viewport object-fit:cover screen coordinates!
  function getCoverMetrics() {
    if (!canvas) return { scale: 1, offX: 0, offY: 0, w: CW, h: CH };
    const r = canvas.getBoundingClientRect();
    const scale = Math.max(r.width / CW, r.height / CH);
    const drawnW = CW * scale;
    const drawnH = CH * scale;
    return {
      rect: r,
      scale,
      offX: (r.width - drawnW) / 2,
      offY: (r.height - drawnH) / 2,
      w: r.width,
      h: r.height,
    };
  }

  function clientToCanvas(clientX, clientY) {
    const m = getCoverMetrics();
    if (!m.rect) return { x: CW / 2, y: CH / 2 };
    return {
      x: (clientX - m.rect.left - m.offX) / m.scale,
      y: (clientY - m.rect.top - m.offY) / m.scale,
    };
  }

  function canvasToViewportPx(cx, cy) {
    const m = getCoverMetrics();
    return {
      x: cx * m.scale + m.offX,
      y: cy * m.scale + m.offY,
    };
  }

  // ============================================================
  // 7. EVENT SCHEDULER, BUILT-IN ROOMMATES & NIGHT LIFECYCLE
  // ============================================================
  function buildNightEvents(night) {
    const events = [];
    const knocks = shuffle(night.knocks || []);
    let kCursor = 0;
    const nextKnock = () => (knocks.length ? knocks[kCursor++ % knocks.length] : null);

    const targetCount = Math.min(9, 6 + night.night);
    const endWindow = night.bossSeal ? BOSS_TIME_SEC - 20 : NIGHT_DURATION_SEC - 24;
    const startWindow = MIDNIGHT_SEC + 14;
    const span = Math.max(120, endWindow - startWindow);
    const step = span / targetCount;

    for (let i = 0; i < targetCount; i++) {
      const jitter = (Math.random() - 0.35) * Math.min(12, step * 0.25);
      const t = Math.round(startWindow + i * step + jitter);
      const roll = Math.random();
      let type = 'knock';
      if (i === 1) type = 'knock'; // guaranteed early supply/check knock
      else if (i === 2 && night.night >= 2) type = 'blackout';
      else if (i === 3) type = 'windowShadow';
      else if (i === 4 || i === targetCount - 1) type = 'slam';
      else if (roll < 0.2) type = 'blackout';
      else if (roll < 0.34) type = 'windowShadow';
      else if (roll < 0.56) type = 'slam';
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

  function createBuiltInRoommates() {
    const defs = (state.story && state.story.roommates) || [];
    const xmDef = defs[0] || { id: 'xiaoming', name: 'Tiểu Minh', zhName: '小明', zh: '你好！', py: 'Nǐ hǎo!', vi: 'Chào bạn!', hint: 'Tắt sạch đèn khi Con Mắt quét phòng!', orderLabel: '🪟 Canh & kéo rèm cửa sổ' };
    const ajDef = defs[1] || { id: 'ajie', name: 'A Kiệt', zhName: '阿杰', zh: '没关系！', py: 'Méi guānxi!', vi: 'Không sao đâu!', hint: 'Nhớ ăn đồ trong tủ lạnh kẻo đói!', orderLabel: '🛡 Ra giữ cửa (-35% sát thương)' };
    return [
      {
        id: 'xiaoming',
        name: xmDef.name,
        zhName: xmDef.zhName || '小明',
        def: xmDef,
        spriteKey: 'xiaoming',
        x: 500, y: 158,
        homeX: 500, homeY: 158,
        patrolX: 394, patrolY: 132,
        targetX: 500, targetY: 158,
        wanderTimer: 4.5,
        dir: 'left',
        walkFrame: 0,
        hunger: 100,
        exhausted: false,
        order: 'none', // 'none' | 'guardWindow'
        helpCd: 0,
        bubble: '',
        bubbleUntil: 0,
      },
      {
        id: 'ajie',
        name: ajDef.name,
        zhName: ajDef.zhName || '阿杰',
        def: ajDef,
        spriteKey: 'ajie',
        x: 152, y: 224,
        homeX: 152, homeY: 224,
        patrolX: 218, patrolY: 248,
        targetX: 152, targetY: 224,
        wanderTimer: 5.5,
        dir: 'right',
        walkFrame: 0,
        hunger: 100,
        exhausted: false,
        order: 'none', // 'none' | 'braceDoor'
        helpCd: 0,
        bubble: '',
        bubbleUntil: 0,
      },
    ];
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
    state.npcs = createBuiltInRoommates();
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
    state.doorHp = Math.max(70, Math.min(100, idx === 0 ? 100 : state.doorHp + 25));
    state.battery = Math.max(80, Math.min(100, idx === 0 ? 100 : state.battery + 30));
    state.hunger = 100;
    state.air = 100;
    state.lockedDoorSec = 0;
    state.ventTimer = 0;
    state.batteryDeadTimer = 0;
    state.roomLightOn = true;
    state.flashlightOn = true;
    state.blackoutActive = false;
    state.darkDurationSec = 0;
    state.curtainClosed = false;
    state.curtainProgress = 0;
    state.lampFlicker = 0;
    state.repairCooldown = 0;
    state.kettle = { active: false, timeLeft: 0, ready: false };
    state.fridgeStock = { noodle: 2, baozi: 2, water: 2, tea: 1 };
    state.fridgeLightAmt = 0;
    state.eyeSweep = { phase: 'idle', timer: 0, nextIn: 68 + Math.random() * 22, angle: 0, spotted: false };
    state.shadowLurker = null;
    state.windowShadow = { active: false, timer: 0 };
    state.bloodDrops = [];
    state.rain = Array.from({ length: 24 }, () => ({ x: Math.random(), y: Math.random(), spd: 0.45 + Math.random() * 0.6 }));
    state.dust = [];
    state.sparks = [];
    state.smoke = [];
    state.spotsDone = new Set();
    state.npcs = createBuiltInRoommates();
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
    state.player = { x: 320, y: 266, dir: 'up', walkFrame: 0, moving: false };

    const night = curNight();
    const pool = getLessonWords(state.story.hskLevel || 1, night.lessonNums || [1]);
    const missed = pool.filter((w) => state.missedWords.has(w.word));
    const rest = shuffle(pool.filter((w) => !state.missedWords.has(w.word)));
    state.tonightWords = [...missed, ...rest];
    state.eventQueue = buildNightEvents(night);

    Sfx.setAmbient('dusk');
    saveProgress(state.nightIdx, state.nightIdx);
    renderShell();
    npcSay('xiaoming', 'Trăng ngoài cửa sổ đỏ lắm... nhớ đọc Quy Tắc [R] nhé!', 5000);
    npcSay('ajie', 'Tủ lạnh bên trái có đồ ăn, đói thì ra nấu mì ly 方便面!', 5000);
    showToast(`🌙 ${night.title} — Sinh tồn đến 05:00! Quản lý Cửa · Pin · Đói · Không khí cùng Tiểu Minh & A Kiệt.`, '', 5200);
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
    state.zombieAnim = { x: 320, y: 330, targetY: state.player.y + 12, timer: 1.5, fatal: true };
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
  // 8. QUIZZES, SYSTEM LOCK (11s / 9s STARVING), FRIDGE & KETTLE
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
    const rewardMap = { locker: 'lock', supplyBox: 'battery' };
    const lblMap = { locker: 'Tủ sắt', supplyBox: 'Hộp đồ dự trữ' };
    if (state.spotsDone.has(spotId)) {
      showToast(`Bạn đã lục ${lblMap[spotId] || spotId} rồi.`, '', 2200);
      return;
    }
    const picked = pickQuizWords(2);
    if (!picked.length) return;
    const rewardItem = state.nightIdx >= 3 && spotId === 'locker' ? 'talisman' : (rewardMap[spotId] || 'battery');
    state.scavengeCtx = {
      spot: { id: spotId, label: lblMap[spotId] || spotId, rewardItem },
      queue: picked.map((t) => buildVocabQuestion(t)),
      qIdx: 0, locked: false, feedback: null,
    };
    openOverlay('scavenge');
  }

  function startDoorRepair() {
    if (state.doorHp >= 99) {
      showToast('🚪 Cửa sắt Phòng 404 hiện nguyên vẹn 100%.', '', 2200);
      return;
    }
    if (state.repairCooldown > 0) {
      showToast(`🔧 Chờ ${Math.ceil(state.repairCooldown)}s nữa mới gia cố chốt cửa tiếp được.`, '', 2400);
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
    const maxTime = state.hunger < 25 ? 9.0 : 11.0; // Starving (<25%) reduces countdown by 2s!
    const picked = pickQuizWords(finalCount);
    state.defenseCtx = {
      queue: picked.map((t) => buildVocabQuestion(t)),
      qIdx: 0,
      locked: false,
      timeLeft: maxTime,
      maxTime,
      feedback: lockNote ? { type: 'ok', text: lockNote } : null,
    };
    tickSfxAcc = 0;
    openOverlay('defense');
  }

  function consumeFood(foodId, fromFridge = true, cookHot = false) {
    const f = foodInfo(foodId);
    if (!f) return;
    if (fromFridge) {
      if ((state.fridgeStock[foodId] || 0) <= 0) {
        showToast('Tủ lạnh đã hết món này — hãy chờ tiếp tế ngoài cửa!', 'err', 2600);
        return;
      }
      state.fridgeStock[foodId] -= 1;
    }
    if (foodId === 'noodle' && !cookHot && fromFridge) {
      // Taking noodle to inventory OR eating raw
      state.inventory.push('noodle');
      Sfx.pickup();
      showToast('🍜 Đã lấy Mì ly (方便面) — mang ra Ấm đun siêu tốc ở bàn giữa nấu 8s để hồi +28% Đói!', 'ok', 3800);
      renderOverlayDom();
      updateHudDom();
      return;
    }
    const hGain = foodId === 'noodle' ? (cookHot ? f.hungerCooked : f.hungerRaw) : (f.hunger || 0);
    state.hunger = Math.min(100, state.hunger + hGain);
    if (f.air) state.air = Math.min(100, state.air + f.air);
    if (f.doorHp) state.doorHp = Math.min(100, state.doorHp + f.doorHp);
    Sfx.pickup();
    const extra = [f.air ? `+${f.air}% Không khí` : '', f.doorHp ? `+${f.doorHp}% HP cửa` : ''].filter(Boolean).join(', ');
    showToast(`${f.icon} Đã dùng ${f.name} (${f.zh}): +${hGain}% Đói${extra ? ', ' + extra : ''}!`, 'ok', 3400);
    renderOverlayDom();
    updateHudDom();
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
      const batWrap = document.getElementById('rpg-stat-bat');
      if (batWrap) { batWrap.classList.remove('bat-shake'); void batWrap.offsetWidth; batWrap.classList.add('bat-shake'); }
      updateHudDom();
    }

    setTimeout(() => {
      if (!state.open || state.phase !== 'play') return;
      if (state.doorHp <= 0) { triggerGameOver('Cửa sắt Phòng 404 đã vỡ toang!'); return; }
      if (!ok) {
        ctxObj.locked = false;
        ctxObj.feedback = { type: 'err', text: `⚡ Sai rồi (-13% Pin)! Đáp án đúng là ${q.target.word} (${q.target.pinyin}).` };
        renderOverlayDom();
        return;
      }

      if (mode === 'npc') {
        const npc = ctxObj.npc;
        npc.helpCd = 50;
        if (state.battery <= state.doorHp) {
          state.battery = Math.min(100, state.battery + 18);
          showToast(`🤝 ${npc.name} chia sẻ +18% Pin & gợi ý Quy Tắc cho bạn!`, 'ok', 3600);
        } else {
          state.doorHp = Math.min(100, state.doorHp + 15);
          showToast(`🤝 ${npc.name} ra gia cố cửa giúp bạn (+15% HP cửa)!`, 'ok', 3600);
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
        showToast(`✓ Tìm thấy ${it.icon} ${it.name} (${it.zh}) — bấm [E] mở Kho đồ!`, 'ok', 3600);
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
  // 9. DOOR DECISIONS (SUPPLY RESTOCK, VENTILATION & BOSS SEAL)
  // ============================================================
  function handleDoorDecision(action) {
    if (!state.activeEvent || state.activeEvent.type !== 'knock') return;
    const k = state.activeEvent.knock;
    if (!k) return;

    if (action === 'open') {
      state.overlay = null;
      if (!k.isZombie) {
        state.activeEvent = null;
        state.doorOpenAmt = 1;
        state.lockedDoorSec = 0;
        state.air = Math.min(100, state.air + 35);
        state.battery = Math.min(100, state.battery + 25);
        state.doorHp = Math.min(100, state.doorHp + 8);
        // Restock Mini Fridge with real survival supplies!
        state.fridgeStock.noodle += 1;
        state.fridgeStock.baozi += 1;
        state.fridgeStock.water += 1;
        Sfx.pickup();
        npcSay('ajie', '太好了！有补给了！(Tuyệt quá! Có đồ tiếp tế vào tủ lạnh rồi!)', 4500);
        showToast(`📦 Mở cửa nhận tiếp tế thành công! (+25% Pin, +1 Mì ly, +1 Bánh bao, +1 Nước vào Tủ lạnh!)`, 'ok', 5000);
        renderOverlayDom();
        updateHudDom();
      } else {
        state.doorHp = Math.max(0, state.doorHp - 28);
        state.doorOpenAmt = 1;
        state.screenFlash = 0.85;
        state.flashColor = '220,38,38';
        state.screenShake = 15;
        state.zombieAnim = { x: 320, y: 330, targetY: 256, timer: 0.72, fatal: false };
        Sfx.slam(true);
        Sfx.screech();
        spawnDoorDust(20);
        npcSay('ajie', '快挡住门！那是僵尸！(Mau chặn cửa!)', 4200);
        if (state.doorHp <= 0) { triggerGameOver(`Mở nhầm cửa cho Zombie! ${k.reason}`); return; }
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
        npcSay('ajie', '我来帮你顶住门！(Để mình phụ giữ cửa!)', 4200);
        showToast(`🛡 Đúng là Zombie! ${k.reason} — Giải khóa Hệ Thống để đẩy lùi!`, 'ok', 3600);
        startSystemLockDefense(2);
      } else {
        state.activeEvent = null;
        state.battery = Math.max(0, state.battery - 8);
        Sfx.wrong();
        showToast(`Chặn nhầm người mang tiếp tế (${k.reason}). Mất 8% Pin & lỡ đồ ăn!`, 'err', 4200);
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
        width: 192, height: 192, padding: 12,
        strokeColor: '#dc2626',
        outlineColor: hasTalisman ? '#fca5a5' : '#85654e',
        drawingColor: '#ef4444',
        showOutline: true, showCharacter: false,
      });
      activeWriter.quiz({
        onMistake: () => {
          Sfx.wrong();
          state.doorHp = Math.max(5, state.doorHp - (hasTalisman ? 3 : 6));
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

  function useInventoryItem(itemId) {
    if (state.phase !== 'play') return;
    const idx = state.inventory.indexOf(itemId);
    if (idx === -1) return;
    if (itemId === 'battery') {
      state.inventory.splice(idx, 1);
      state.battery = Math.min(100, state.battery + 30);
      state.batteryDeadTimer = 0;
      Sfx.pickup();
      showToast('🔋 Đã dùng Pin dự phòng (+30% Pin)!', 'ok', 3000);
    } else if (itemId === 'tea') {
      state.inventory.splice(idx, 1);
      state.hunger = Math.min(100, state.hunger + 12);
      state.doorHp = Math.min(100, state.doorHp + 20);
      Sfx.pickup();
      showToast('🍵 Đã uống Trà nóng (+12% Đói, +20% HP cửa)!', 'ok', 3000);
    } else if (itemId === 'noodle') {
      state.inventory.splice(idx, 1);
      consumeFood('noodle', false, false);
      return;
    } else {
      const it = itemInfo(itemId);
      showToast(`${it.icon} ${it.name}: ${it.desc}`, '', 3200);
      return;
    }
    renderOverlayDom();
    updateHudDom();
  }

  // ============================================================
  // 10. INTERACT WITH ROOM OBJECTS & 2 BUILT-IN ROOMMATES
  // ============================================================
  function interactWithTarget(tgt) {
    if (state.phase !== 'play' || state.paused || state.overlay || !tgt) return;

    if (tgt.id === 'window') {
      Sfx.curtain();
      state.curtainClosed = !state.curtainClosed;
      if (state.curtainClosed && state.windowShadow.active) {
        state.windowShadow.active = false;
        state.windowShadow.timer = 0;
        showToast('🪟 Đã kéo rèm kịp lúc! Bóng đen ngoài cửa sổ đã biến mất.', 'ok', 3200);
      } else {
        showToast(state.curtainClosed ? '🪟 Đã KÉO RÈM che cửa sổ song sắt.' : '🪟 Đã MỞ RÈM cửa sổ.', '', 2200);
      }
      return;
    }

    if (tgt.id === 'fridge') {
      if (state.blackoutActive && !state.flashlightOn) {
        showToast('⚡ Đang mất điện! Hãy bật đèn pin [F] mới thấy đồ trong tủ lạnh!', 'err', 2600);
        return;
      }
      Sfx.fridgeOpen();
      openOverlay('fridge');
      return;
    }

    if (tgt.id === 'kettle') {
      if (state.blackoutActive) {
        showToast('⚡ Đang cúp điện! Không thể đun ấm siêu tốc — hãy đóng lại Cầu dao!', 'err', 2800);
        return;
      }
      if (state.kettle.ready) {
        state.kettle.ready = false;
        consumeFood('noodle', false, true);
        return;
      }
      if (state.kettle.active) {
        showToast(`🫖 Đang nấu mì ly 方便面 (còn ${Math.ceil(state.kettle.timeLeft)}s)…`, '', 2000);
        return;
      }
      // Pull noodle from inventory or straight from fridge!
      const invIdx = state.inventory.indexOf('noodle');
      if (invIdx !== -1) {
        state.inventory.splice(invIdx, 1);
      } else if ((state.fridgeStock.noodle || 0) > 0) {
        state.fridgeStock.noodle -= 1;
      } else {
        showToast('🍜 Hết Mì ly (方便面) rồi! Hãy kiểm tra Tủ lạnh hoặc chờ tiếp tế.', 'err', 2600);
        return;
      }
      state.kettle = { active: true, timeLeft: 8.0, ready: false };
      Sfx.switchClick();
      Sfx.boilBubble();
      showToast('🫖 Đã bật Ấm đun siêu tốc nấu Mì ly (8 giây) — nhớ quay lại ăn khi chín!', 'ok', 3600);
      updateHudDom();
      return;
    }

    if (tgt.id === 'phone') {
      Sfx.switchClick();
      state.wechatUnread = 0;
      openOverlay('wechat');
      return;
    }

    if (tgt.id === 'switch') {
      if (state.battery <= 0) { showToast('⚡ Pin đã cạn 0%!', 'err', 2400); return; }
      if (state.blackoutActive) { showToast('⚡ Đang cúp điện tổng! Hãy chạy tới Hộp cầu dao cạnh cửa sắt!', 'err', 3000); return; }
      Sfx.switchClick();
      state.roomLightOn = !state.roomLightOn;
      showToast(state.roomLightOn ? '💡 Đã BẬT đèn trần.' : '🌙 Đã TẮT đèn trần (tiết kiệm Pin & tránh Con Mắt quét).', '', 2400);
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
        showToast('⚡ Hộp cầu dao điện đang ổn định.', '', 2200);
      }
      updateHudDom();
      return;
    }

    if (tgt.id === 'rules') { Sfx.switchClick(); openOverlay('rules'); return; }
    if (tgt.id === 'locker' || tgt.id === 'supplyBox') { startScavenge(tgt.id); return; }

    if (tgt.id === 'npc' && typeof tgt.npcIdx === 'number') {
      const npc = state.npcs[tgt.npcIdx];
      if (!npc) return;
      state.npcCtx = { npcIdx: tgt.npcIdx, npc, mode: 'menu', q: null, locked: false, feedback: null };
      openOverlay('npc');
      if (!npc.exhausted && npc.def && npc.def.zh) speak(npc.def.zh);
      return;
    }

    if (tgt.id === 'door') {
      if (state.battery <= 0) { showToast('⚡ Pin 0% — không thể thao tác cửa trong bóng tối!', 'err', 2400); return; }
      if (state.ventTimer > 0) {
        state.ventTimer = 0;
        state.doorOpenAmt = 0;
        Sfx.lockClick();
        showToast('🔒 Đã đóng sập cửa sắt an toàn!', 'ok', 2200);
        return;
      }
      if (!state.activeEvent) {
        openOverlay('doorAction');
        return;
      }
      if (state.activeEvent.type === 'knock') {
        openOverlay('peephole');
        drawPeepholeCanvas();
        if (state.activeEvent.knock) speak(state.activeEvent.knock.zh);
        return;
      }
      if (state.activeEvent.type === 'slam') {
        startSystemLockDefense(state.nightIdx >= 3 ? 3 : 2);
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
  // 11. REAL-TIME UNLOCKED-FPS SIMULATION (100% dt-BASED)
  // ============================================================
  function rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function tryMovePlayer(dx, dy) {
    const p = state.player;
    const hw = 9, hh = 6;
    let nx = Math.max(ROOM_BOUNDS.x1 + hw, Math.min(ROOM_BOUNDS.x2 - hw, p.x + dx));
    let ny = Math.max(ROOM_BOUNDS.y1 + hh, Math.min(ROOM_BOUNDS.y2 - hh, p.y + dy));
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

    state.npcs.forEach((npc, idx) => {
      const d = Math.hypot(p.x - npc.x, p.y - npc.y);
      if (d < bestD) {
        bestD = d;
        best = {
          id: 'npc', npcIdx: idx,
          label: `${npc.name} (${npc.zhName})${npc.exhausted ? ' · Đói kiệt sức!' : ''}`,
          anchorX: npc.x, anchorY: npc.y - 46,
        };
      }
    });

    for (const obj of INTERACTABLES) {
      const cx = Math.max(obj.x, Math.min(p.x, obj.x + obj.w));
      const cy = Math.max(obj.y, Math.min(p.y, obj.y + obj.h));
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bestD) {
        bestD = d;
        let lbl = '';
        if (obj.id === 'window') lbl = state.curtainClosed ? 'Mở rèm cửa sổ' : (state.windowShadow.active || state.eyeSweep.phase !== 'idle' ? '⚠ KÉO RÈM NGAY!' : 'Kéo rèm cửa sổ');
        else if (obj.id === 'fridge') lbl = 'Mở Tủ lạnh mini (Đồ ăn HSK)';
        else if (obj.id === 'kettle') lbl = state.kettle.ready ? '🍜 Ăn Mì ly nóng (+28% Đói!)' : (state.kettle.active ? `🫖 Đang nấu mì (${Math.ceil(state.kettle.timeLeft)}s)` : '🫖 Ấm đun siêu tốc (Nấu 方便面)');
        else if (obj.id === 'phone') lbl = state.wechatUnread > 0 ? `💬 WeChat (${state.wechatUnread} mới) [Q]` : '💬 Điện thoại WeChat [Q]';
        else if (obj.id === 'locker') lbl = state.spotsDone.has('locker') ? 'Tủ sắt (Đã mở)' : 'Lục Tủ sắt';
        else if (obj.id === 'supplyBox') lbl = state.spotsDone.has('supplyBox') ? 'Hộp dự trữ (Đã lục)' : 'Lục Hộp dự trữ';
        else if (obj.id === 'switch') lbl = state.roomLightOn ? 'Tắt đèn trần' : 'Bật đèn trần';
        else if (obj.id === 'breaker') lbl = state.blackoutActive ? '⚡ ĐÓNG LẠI CẦU DAO!' : 'Hộp cầu dao điện';
        else if (obj.id === 'rules') lbl = 'Đọc Quy Tắc Sinh Tồn [R]';
        else if (obj.id === 'door') {
          if (state.ventTimer > 0) lbl = `🌬 Đang hé cửa thông gió (${Math.ceil(state.ventTimer)}s) — Đóng ngay`;
          else if (state.activeEvent) {
            if (state.activeEvent.type === 'knock') lbl = '👁 Soi mắt thần (Có người gõ cửa!)';
            else if (state.activeEvent.type === 'slam') lbl = '⚔ Kích hoạt Hệ Thống chặn Zombie!';
            else lbl = '🧧 Vẽ bùa 门 phong ấn Boss!';
          } else {
            lbl = '🚪 Cửa 404 (Thông gió / Gia cố)';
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
    if (s >= 0.4 && !state.cutsceneFired.has('s1')) { state.cutsceneFired.add('s1'); Sfx.step(); }
    if (s >= 1.1 && !state.cutsceneFired.has('s2')) { state.cutsceneFired.add('s2'); Sfx.step(); }
    if (s >= 1.8 && !state.cutsceneFired.has('s3')) { state.cutsceneFired.add('s3'); Sfx.step(); Sfx.switchClick(); }
    if (s >= 2.6 && !state.cutsceneFired.has('lk')) { state.cutsceneFired.add('lk'); Sfx.lockClick(); }
    if (s >= 5.1 && !state.cutsceneFired.has('bm')) { state.cutsceneFired.add('bm'); Sfx.bloodMoon(); Sfx.setAmbient('blood'); }
    if (s >= 7.2 && !state.cutsceneFired.has('sl')) { state.cutsceneFired.add('sl'); Sfx.slam(true); state.screenShake = 15; }
    if (s >= 7.8 && !state.cutsceneFired.has('fl')) { state.cutsceneFired.add('fl'); state.screenFlash = 0.85; }
    updateCutsceneSubtitle(s);
    if (s >= 10.0) showTitleScreen();
  }

  function updateSimulation(dt) {
    if (state.paused) return;

    if (state.phase === 'cutscene') {
      updateCutscene(dt);
      if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 26);
      if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 4);
      return;
    }

    // Continuous visual animations (100% dt-based for 60/120/144/240Hz!)
    state.fanAngle = (state.fanAngle + dt * (state.blackoutActive || state.battery <= 0 ? 0.2 : 5.5)) % (Math.PI * 2);
    state.rain.forEach((r) => { r.y = (r.y + r.spd * dt) % 1; });
    state.curtainProgress += ((state.curtainClosed ? 1 : 0) - state.curtainProgress) * Math.min(1, dt * 8);
    state.fridgeLightAmt += ((state.overlay === 'fridge' ? 1 : 0) - state.fridgeLightAmt) * Math.min(1, dt * 10);

    if (state.bloodTriggered) {
      if (state.eclipseAnim < 1) state.eclipseAnim = Math.min(1, state.eclipseAnim + dt / 2.5);
      state.nextBlinkIn -= dt;
      if (state.nextBlinkIn <= 0) {
        state.eyeBlink += dt * 4.5;
        if (state.eyeBlink >= Math.PI) { state.eyeBlink = 0; state.nextBlinkIn = 6 + Math.random() * 3.2; }
      }
      if (Math.random() < dt * 2.2) {
        const bars = [260, 286, 312, 338, 364];
        state.bloodDrops.push({ x: bars[Math.floor(Math.random() * bars.length)], y: 42 + Math.random() * 14, vy: 15 + Math.random() * 12 });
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

    // Particles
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
    for (let i = state.smoke.length - 1; i >= 0; i--) {
      const sm = state.smoke[i];
      sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.life -= dt;
      if (sm.life <= 0) state.smoke.splice(i, 1);
    }
    if (state.blackoutActive && Math.random() < dt * 2.5) {
      state.sparks.push({ x: 408, y: 318, vx: (Math.random() - 0.5) * 45, vy: -22 - Math.random() * 25, life: 0.45 });
    }

    if (state.zombieAnim) {
      state.zombieAnim.y += (state.zombieAnim.targetY - state.zombieAnim.y) * Math.min(1, dt * 10);
      state.zombieAnim.timer -= dt;
      if (state.zombieAnim.timer <= 0 && !state.zombieAnim.fatal) { state.zombieAnim = null; state.doorOpenAmt = 0; }
    }

    if (state.phase !== 'play') return;

    const simDt = dt * state.timeScale;

    // 1. Player Movement (Starving <25% slows speed by 25%!)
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
        const speed = state.hunger < 25 ? 86 : 114;
        tryMovePlayer(mx * speed * dt, my * speed * dt);
        p.moving = true;
        p.walkFrame += dt * (state.hunger < 25 ? 7.2 : 9.5);
        stepAcc += dt;
        if (stepAcc >= 0.28) { stepAcc = 0; Sfx.step(); }
      } else {
        p.moving = false;
        p.walkFrame = 0;
      }
      state.nearTarget = findNearestTarget();
    } else {
      p.moving = false;
      state.nearTarget = null;
    }

    // 2. Electric Kettle Boiling (8 real seconds)
    if (state.kettle.active) {
      state.kettle.timeLeft -= dt;
      boilSfxAcc += dt;
      if (boilSfxAcc >= 0.45) {
        boilSfxAcc = 0;
        Sfx.boilBubble();
        state.smoke.push({ x: 274 + (Math.random() - 0.5) * 6, y: 186, vx: (Math.random() - 0.5) * 8, vy: -18, life: 0.75, col: 'rgba(240,248,255,0.65)' });
      }
      if (state.kettle.timeLeft <= 0) {
        state.kettle.active = false;
        state.kettle.ready = true;
        Sfx.kettleDone();
        showToast('🍜 Mì ly (方便面) đã chín nóng hổi! Ra bàn giữa ăn ngay (+28% Đói)!', 'ok', 4200);
      }
    }

    // 3. 2 Built-in Roommates AI (Hunger, Exhaustion, Orders & Living Movement)
    const isSlam = Boolean(state.activeEvent && (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss'));
    state.npcs.forEach((npc) => {
      if (npc.helpCd > 0) npc.helpCd = Math.max(0, npc.helpCd - dt);
      npc.hunger = Math.max(0, npc.hunger - 0.065 * simDt);
      if (npc.hunger < 20 && !npc.exhausted) {
        npc.exhausted = true;
        npc.order = 'none';
        npcSay(npc.id, '我好饿…动不了了… (Đói quá, kiệt sức rồi…)', 5000);
        showToast(`⚠ ${npc.name} đã đói kiệt sức (<20%) và gục lên giường — hãy chia đồ ăn cho bạn ấy!`, 'err', 4200);
      }

      let tx = npc.targetX, ty = npc.targetY;
      if (npc.exhausted) {
        tx = npc.id === 'xiaoming' ? 520 : 108;
        ty = 152;
      } else if (npc.id === 'ajie' && (npc.order === 'braceDoor' || isSlam)) {
        tx = 296; ty = 304;
      } else if (npc.id === 'xiaoming' && (npc.order === 'guardWindow' || state.eyeSweep.phase !== 'idle')) {
        tx = 376; ty = 126;
      } else {
        npc.wanderTimer -= dt;
        if (npc.wanderTimer <= 0) {
          npc.wanderTimer = 4 + Math.random() * 5;
          const goPatrol = Math.hypot(npc.x - npc.homeX, npc.y - npc.homeY) < 12;
          npc.targetX = goPatrol ? npc.patrolX : npc.homeX;
          npc.targetY = goPatrol ? npc.patrolY : npc.homeY;
        }
        tx = npc.targetX; ty = npc.targetY;
      }

      const dx = tx - npc.x, dy = ty - npc.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 3) {
        const spd = (isSlam || state.eyeSweep.phase !== 'idle') ? 92 : 52;
        npc.x += (dx / dist) * spd * dt;
        npc.y += (dy / dist) * spd * dt;
        npc.walkFrame += dt * 7.5;
        npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      } else {
        npc.walkFrame = 0;
        npc.dir = npc.id === 'ajie' && isSlam ? 'down' : (npc.id === 'xiaoming' ? 'up' : 'right');
      }
    });

    // 4. Door Ventilation (6s) vs Stuffy Air (>150s locked)
    if (state.ventTimer > 0) {
      state.ventTimer -= dt;
      state.doorOpenAmt = 0.55;
      state.lockedDoorSec = 0;
      state.air = Math.min(100, state.air + 18 * dt);
      if (state.ventTimer <= 0) {
        state.ventTimer = 0;
        state.doorOpenAmt = 0;
        Sfx.lockClick();
        showToast('🌬 Thông gió xong! Không khí đã hồi 100%, đã khóa chốt cửa.', 'ok', 3000);
      }
    } else {
      if (state.doorOpenAmt > 0 && !state.zombieAnim) state.doorOpenAmt = Math.max(0, state.doorOpenAmt - dt * 2.5);
      state.lockedDoorSec += simDt;
      if (state.lockedDoorSec > 150) {
        state.air = Math.max(0, state.air - 0.38 * simDt);
        if (state.air < 35) {
          breathSfxAcc += dt;
          if (breathSfxAcc >= 2.2) { breathSfxAcc = 0; Sfx.breath(); }
        }
      }
    }

    // 5. Hunger Drain (0.10%/s -> ~60% over 10 min)
    state.hunger = Math.max(0, state.hunger - 0.10 * simDt);

    // 6. Dual Flashlight Loop #1: SHADOW LURKER in Darkness (must burn 2.5s with Flashlight [F]!)
    const isDarkNow = state.battery > 0 && (!state.roomLightOn || state.blackoutActive);
    if (isDarkNow && !state.shadowLurker && state.bloodTriggered && state.eyeSweep.phase === 'idle') {
      state.darkDurationSec += simDt;
      if (state.darkDurationSec >= 20) {
        state.darkDurationSec = 0;
        const corners = [{ x: 118, y: 184 }, { x: 510, y: 210 }, { x: 140, y: 300 }, { x: 495, y: 295 }];
        const c = corners[Math.floor(Math.random() * corners.length)];
        state.shadowLurker = { x: c.x, y: c.y, burn: 0, alpha: 0.1 };
        Sfx.breath();
        showToast('👁 BÓNG ĐEN XUẤT HIỆN TRONG GÓC TỐI! Bật Đèn pin [F] rọi chuột vào nó 2.5s để đốt tan!', 'err', 4500);
      }
    } else if (!isDarkNow) {
      state.darkDurationSec = Math.max(0, state.darkDurationSec - simDt * 1.5);
      if (state.shadowLurker && state.roomLightOn && !state.blackoutActive) {
        // Turning room light on dissolves shadow lurker too
        Sfx.shadowBurn();
        state.shadowLurker = null;
      }
    }

    if (state.shadowLurker) {
      const sl = state.shadowLurker;
      sl.alpha = Math.min(1, sl.alpha + dt * 1.2);
      // Check if player's mouse flashlight cone hits the shadow lurker!
      let beingLit = false;
      if (state.flashlightOn && state.battery > 0 && !state.overlay) {
        const px = p.x, py = p.y - 20;
        const beamAng = mouse.active ? Math.atan2(mouse.y - py, mouse.x - px) : 0;
        const toSlAng = Math.atan2(sl.y - py, sl.x - px);
        const distSl = Math.hypot(sl.x - px, sl.y - py);
        let diff = Math.abs(beamAng - toSlAng);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.44 && distSl < 245) beingLit = true;
      }

      if (beingLit) {
        sl.burn += dt;
        if (Math.random() < dt * 14) {
          state.smoke.push({ x: sl.x + (Math.random() - 0.5) * 16, y: sl.y - 12, vx: (Math.random() - 0.5) * 20, vy: -24, life: 0.5, col: 'rgba(255,235,160,0.6)' });
        }
        if (sl.burn >= 2.5) {
          Sfx.shadowBurn();
          state.shadowLurker = null;
          showToast('🔦 Đã đốt tan Bóng Đen bằng đèn pin!', 'ok', 3000);
        }
      } else {
        // Creeps steadily toward player
        const dx = p.x - sl.x, dy = p.y - sl.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 16) {
          sl.x += (dx / dist) * 24 * dt;
          sl.y += (dy / dist) * 24 * dt;
        } else {
          // Touched player!
          state.battery = Math.max(0, state.battery - 15);
          state.hunger = Math.max(0, state.hunger - 12);
          state.air = Math.max(0, state.air - 15);
          state.screenFlash = 0.65;
          state.flashColor = '147,51,234';
          state.screenShake = 10;
          Sfx.screech();
          state.shadowLurker = null;
          showToast('💀 Bóng Đen chạm vào bạn! (-15% Pin, -15% Không khí)', 'err', 4000);
        }
      }
    }

    // 7. Dual Flashlight Loop #2: CRIMSON EYE SWEEP (must turn OFF all lights + pull curtains!)
    if (state.bloodTriggered && state.timeSec < NIGHT_DURATION_SEC - 20) {
      const sw = state.eyeSweep;
      if (sw.phase === 'idle') {
        sw.nextIn -= simDt;
        if (sw.nextIn <= 0 && !state.activeEvent) {
          sw.phase = 'warn';
          sw.timer = 3.5;
          sw.spotted = false;
          Sfx.eyeWarn();
          const xm = state.npcs.find((n) => n.id === 'xiaoming');
          if (xm && !xm.exhausted) {
            npcSay('xiaoming', '红眼要扫过来了！快关灯拉窗帘！(Mắt Đỏ sắp quét! Tắt đèn kéo rèm!)', 4500);
            if (xm.order === 'guardWindow' && !state.curtainClosed) {
              state.curtainClosed = true;
              Sfx.curtain();
            }
          }
          showToast('👁 CẢNH BÁO (3.5s): CON MẮT TRĂNG MÁU SẮP QUÉT PHÒNG! Tắt đèn trần, tắt đèn pin [F] & kéo rèm!', 'err', 4200);
        }
      } else if (sw.phase === 'warn') {
        sw.timer -= dt;
        if (sw.timer <= 0) {
          sw.phase = 'sweep';
          sw.timer = 6.0;
          sw.angle = -0.8;
        }
      } else if (sw.phase === 'sweep') {
        sw.timer -= dt;
        sw.angle = -0.8 + ((6.0 - sw.timer) / 6.0) * 1.6;
        // Detection check: any light ON while curtains open!
        const anyLightOn = (state.roomLightOn && !state.blackoutActive) || state.flashlightOn;
        if (!sw.spotted && !state.curtainClosed && anyLightOn) {
          sw.spotted = true;
          state.doorHp = Math.max(0, state.doorHp - 30);
          state.screenFlash = 0.85;
          state.flashColor = '220,38,38';
          state.screenShake = 16;
          Sfx.screech();
          Sfx.slam(true);
          spawnDoorDust(22);
          if (state.doorHp <= 0) { triggerGameOver('Con Mắt Trăng Máu phát hiện ánh đèn và gọi Zombie phá tan cửa!'); return; }
          state.activeEvent = { type: 'slam', timer: 0 };
          showToast('👁 BỊ CON MẮT TRĂNG MÁU PHÁT HIỆN! (-30% HP cửa) — Zombie đang tông cửa!', 'err', 4500);
          startSystemLockDefense(2);
        }
        if (sw.timer <= 0) {
          sw.phase = 'idle';
          sw.nextIn = 65 + Math.random() * 30;
          if (!sw.spotted) showToast('✓ Đã ẩn nấp an toàn qua đợt quét của Con Mắt Trăng Máu!', 'ok', 2800);
        }
      }
    }

    // 8. System Lock Countdown (11s, or 9s if starving!)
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
        if (state.doorHp <= 0) { triggerGameOver('Hết giờ giải khóa Hệ Thống — Zombie đã tông vỡ toang cửa Phòng 404!'); return; }
        const rep = pickQuizWords(1)[0];
        if (rep) state.defenseCtx.queue[state.defenseCtx.qIdx] = buildVocabQuestion(rep);
        state.defenseCtx.timeLeft = state.defenseCtx.maxTime;
        state.defenseCtx.feedback = { type: 'err', text: '💥 HẾT GIỜ! Zombie đập mạnh gấp đôi (-25% HP cửa)! Giải ngay câu mới!' };
        renderOverlayDom();
      }
    }

    // 9. Game Clock & Midnight Transition
    state.timeSec += simDt;
    if (!state.bloodTriggered && state.timeSec >= MIDNIGHT_SEC) {
      state.bloodTriggered = true;
      state.eclipseAnim = 0;
      state.screenFlash = 0.55;
      state.flashColor = '185,28,28';
      state.lampFlicker = 2.8;
      Sfx.bloodMoon();
      Sfx.setAmbient('blood');
      showToast('🩸 00:00 — NGUYỆT THỰC CON MẮT CHẢY MÁU! Coi chừng các đợt quét phòng & tiếng gõ cửa!', 'err', 5200);
    }

    // 10. Timed WeChat Messages
    const night = curNight();
    if (night && Array.isArray(night.wechat)) {
      night.wechat.forEach((msg, idx) => {
        if (!state.wechatDelivered.has(idx) && state.timeSec >= msg.atSec) {
          state.wechatDelivered.add(idx);
          state.wechatFeed.push({ time: formatGameClock(msg.atSec), sender: msg.sender, text: msg.text });
          if (state.overlay !== 'wechat') state.wechatUnread += 1;
          else renderOverlayDom();
          Sfx.wechat();
          npcSay('ajie', '手机响了！快看微信 [Q]！(Điện thoại kêu kìa!)', 3800);
          showToast(`💬 WeChat mới từ ${msg.sender} — bấm [Q] để đọc!`, '', 3600);
        }
      });
    }

    // 11. Corridor Shadow & Window Gaze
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
          showToast('👁 Quên kéo rèm cửa sổ! (-15% Pin, -10% HP cửa)', 'err', 4200);
          if (state.doorHp <= 0) { triggerGameOver('Cửa phòng đã vỡ do không kéo rèm kịp lúc!'); return; }
        }
      }
    }

    // 12. Scheduled Survival Events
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
            npcSay('ajie', '停电了！快开电闸！(Cúp điện rồi! Gạt cầu dao cạnh cửa!)', 4500);
            showToast('⚡ CÚP ĐIỆN ĐỘT NGỘT! Bật đèn pin [F] tìm Hộp cầu dao cạnh cửa sắt!', 'err', 5000);
          } else if (ev.type === 'windowShadow') {
            const xm = state.npcs.find((n) => n.id === 'xiaoming');
            if (xm && !xm.exhausted && xm.order === 'guardWindow') {
              state.curtainClosed = true;
              Sfx.curtain();
              npcSay('xiaoming', '窗外有黑影，我拉上窗帘了！(Có bóng đen ngoài cửa, mình kéo rèm rồi!)', 4000);
            } else if (!state.curtainClosed) {
              state.windowShadow = { active: true, timer: 0 };
              Sfx.bloodMoon();
              npcSay('xiaoming', '窗外有东西在看我们！(Ngoài cửa sổ có thứ gì đang nhìn!)', 4200);
              showToast('👁 CÓ BÓNG ĐEN NGOÀI CỬA SỔ! Chạy lại kéo rèm trong 10s!', 'err', 4600);
            }
          } else if (ev.type === 'knock' && ev.knock) {
            if (state.ventTimer > 0 && ev.knock.isZombie) {
              // Caught with door cracked open for ventilation!
              state.ventTimer = 0;
              state.doorOpenAmt = 0;
              state.doorHp = Math.max(0, state.doorHp - 20);
              state.activeEvent = { type: 'slam', timer: 0 };
              Sfx.slam(true);
              showToast('⚠ Đang hé cửa thông gió thì Zombie áp sát! (-20% HP cửa) — Đẩy lùi ngay!', 'err', 4500);
            } else {
              state.activeEvent = { type: 'knock', knock: ev.knock, timer: 0 };
              state.doorShake = 4;
              Sfx.knock();
              showToast('🚪 Cộc… cộc… cộc! Có người gõ cửa (có thể là tiếp tế hoặc Zombie)! Chạy ra soi mắt thần!', '', 4600);
            }
          } else if (ev.type === 'slam') {
            state.ventTimer = 0;
            state.activeEvent = { type: 'slam', timer: 0 };
            state.doorShake = 10;
            state.screenShake = 7;
            Sfx.slam(false);
            spawnDoorDust(14);
            npcSay('ajie', '有怪物撞门！(Quái vật đang tông cửa!)', 4200);
            showToast('💥 RẦM!! ZOMBIE ĐANG ĐẬP CỬA! Chạy ra cửa giải Hệ Thống ngay!', 'err', 4600);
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
      npcSay('ajie', '快画“门”字封印！(Mau vẽ chữ 门 phong ấn!)', 5000);
      showToast('🩸 BOSS TRĂNG MÁU TÔNG CỬA!! Chạy ra cửa vẽ bùa phong ấn 门 ngay!', 'err', 6000);
    }

    // 13. Active Event Door Drain (A Kiệt bracing reduces by 35%!)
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
        const aj = state.npcs.find((n) => n.id === 'ajie');
        const ajHelping = Boolean(aj && !aj.exhausted && (aj.order === 'braceDoor' || Math.hypot(aj.x - 300, aj.y - 304) < 55));
        const allyMult = ajHelping ? 0.65 : 1.0;
        const baseDps = state.activeEvent.type === 'boss' ? 2.4 : 2.0;
        if (state.overlay !== 'defense') {
          state.doorHp = Math.max(0, state.doorHp - baseDps * allyMult * dt);
        }
        state.doorShake = Math.max(state.doorShake, 4.5);
        slamSfxAcc += dt;
        if (slamSfxAcc >= 1.75) { slamSfxAcc = 0; Sfx.slam(false); spawnDoorDust(7); state.screenShake = Math.max(state.screenShake, 3); }
        if (state.doorHp <= 0) { triggerGameOver('Zombie đã phá tung cánh cửa Phòng 404!'); return; }
      }
    }

    // 14. Rebalanced Battery Drain (0.025 base + 0.045 room light + 0.055 flashlight + extra if fridge open)
    if (state.battery > 0) {
      let drainPerSec = 0.025;
      if (state.roomLightOn && !state.blackoutActive) drainPerSec += 0.045;
      if (state.flashlightOn && (!state.roomLightOn || state.blackoutActive)) drainPerSec += 0.055;
      if (state.overlay === 'fridge') drainPerSec += 0.35;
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

    // 15. Heartbeat when HP < 40%, Hunger < 25%, or Battery 0%
    if (state.doorHp < 40 || state.hunger < 25 || state.battery <= 0) {
      heartbeatAcc += dt;
      const interval = state.battery <= 0 ? 0.55 : (state.doorHp < 20 ? 0.68 : 1.08);
      if (heartbeatAcc >= interval) { heartbeatAcc = 0; Sfx.heartbeat(); }
    }

    // 16. Dawn Victory at 05:00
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
  // 12. RENDER PIPELINE (REAL WEBP INTRO + 640x360 ROOM + LIGHTING)
  // ============================================================
  function drawBleedingEyeMoon(c, cx, cy, r, t, lookX, lookY, eclipseProg, blinkPhase, sweepFlares) {
    if (eclipseProg <= 0.02) {
      c.fillStyle = '#f5d487';
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(180,130,60,0.28)';
      c.fillRect(cx - r * 0.4, cy - r * 0.25, r * 0.35, r * 0.28);
      return;
    }

    const pulse = 1 + Math.sin(t * (sweepFlares ? 9 : 3.4)) * (sweepFlares ? 0.12 : 0.06);
    const aura = c.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 2.2 * pulse);
    aura.addColorStop(0, sweepFlares ? 'rgba(239,68,68,0.9)' : 'rgba(220,38,38,0.65)');
    aura.addColorStop(1, 'rgba(220,38,38,0)');
    c.fillStyle = aura;
    c.beginPath(); c.arc(cx, cy, r * 2.2 * pulse, 0, Math.PI * 2); c.fill();

    c.fillStyle = '#3b070c';
    c.beginPath(); c.arc(cx, cy, r * pulse, 0, Math.PI * 2); c.fill();

    const blinkClose = sweepFlares ? 0 : Math.sin(blinkPhase);
    const openAmt = Math.max(0.05, eclipseProg * (1 - blinkClose * 0.96));
    const eyH = r * (sweepFlares ? 0.92 : 0.78) * openAmt;

    c.save();
    c.beginPath();
    c.moveTo(cx - r * 0.95, cy);
    c.quadraticCurveTo(cx, cy - eyH * 1.45, cx + r * 0.95, cy);
    c.quadraticCurveTo(cx, cy + eyH * 1.45, cx - r * 0.95, cy);
    c.closePath();
    c.clip();

    c.fillStyle = '#d4a3a3';
    c.fillRect(cx - r, cy - r, r * 2, r * 2);
    c.strokeStyle = '#991b1b';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(cx - r * 0.9, cy); c.lineTo(cx - r * 0.45, cy - 3);
    c.moveTo(cx + r * 0.9, cy + 2); c.lineTo(cx + r * 0.45, cy - 2);
    c.stroke();

    const ang = Math.atan2(lookY - cy, lookX - cx);
    const dist = Math.min(r * 0.34, Math.hypot(lookX - cx, lookY - cy) * 0.04);
    const px = cx + Math.cos(ang) * dist;
    const py = cy + Math.sin(ang) * dist * 0.55;

    c.fillStyle = '#dc2626';
    c.beginPath(); c.arc(px, py, r * 0.44, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#ef4444';
    c.beginPath(); c.arc(px, py, r * 0.30, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#090305';
    c.fillRect(Math.round(px - 2), Math.round(py - r * 0.28), 4, Math.round(r * 0.56));
    c.fillStyle = '#fecaca';
    c.fillRect(Math.round(px - 4), Math.round(py - 5), 2, 2);
    c.restore();

    c.strokeStyle = '#140407';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(cx - r * 0.95, cy);
    c.quadraticCurveTo(cx, cy - eyH * 1.45, cx + r * 0.95, cy);
    c.quadraticCurveTo(cx, cy + eyH * 1.45, cx - r * 0.95, cy);
    c.stroke();
  }

  function drawCoverImg(img, zoom = 1, panX = 0, panY = 0) {
    if (!img || !img.complete || !img.naturalWidth) return false;
    ctx.save();
    ctx.translate(CW / 2 + panX, CH / 2 + panY);
    ctx.scale(zoom, zoom);
    ctx.drawImage(img, -CW / 2, -CH / 2, CW, CH);
    ctx.restore();
    return true;
  }

  function renderCutsceneCanvas(nowMs) {
    const s = state.cutsceneSec;
    const t = nowMs * 0.001;
    ctx.save();
    if (state.screenShake > 0.2) {
      ctx.translate(Math.round((Math.random() - 0.5) * state.screenShake), Math.round((Math.random() - 0.5) * state.screenShake));
    }
    ctx.fillStyle = '#040206';
    ctx.fillRect(0, 0, CW, CH);

    if (s < 2.5) {
      const p = s / 2.5;
      const drawn = drawCoverImg(introImgs.hallway, 1.0 + p * 0.14, 0, -p * 6);
      if (!drawn) {
        ditherFill(ctx, 0, 0, CW, CH, '#1a1522', '#100c17', 3);
      }
      // Fluorescent ceiling strobe flicker
      if (Math.sin(t * 42) > 0.55 && s > 0.5 && s < 2.2) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(0, 0, CW, CH);
      }
    } else if (s < 5.0) {
      const p = (s - 2.5) / 2.5;
      const drawn = drawCoverImg(introImgs.note, 1.04 + p * 0.1, 0, -10 + p * 12);
      if (!drawn) {
        ditherFill(ctx, 0, 0, CW, CH, '#21181e', '#140e12', 3);
      }
      // Pulsing crimson light from under door
      ctx.fillStyle = `rgba(220,38,38,${(0.12 + Math.sin(t * 5) * 0.06).toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    } else if (s < 7.8) {
      const p = (s - 5.0) / 2.8;
      const jitterX = (Math.random() - 0.5) * (p > 0.6 ? 4 : 1.5);
      const drawn = drawCoverImg(introImgs.eye, 1.0 + p * 0.18, jitterX, 0);
      if (!drawn) {
        ctx.fillStyle = '#14050a'; ctx.fillRect(0, 0, CW, CH);
        drawBleedingEyeMoon(ctx, CW / 2, CH / 2, 86, t, CW / 2, CH / 2, Math.min(1, p * 1.4), 0, true);
      }
      // Subtle VHS horizontal scanlines
      ctx.fillStyle = 'rgba(0,0,0,0.22)';
      for (let y = 0; y < CH; y += 4) ctx.fillRect(0, y, CW, 1);
    } else {
      const sub = s - 7.8;
      ctx.fillStyle = '#030205';
      ctx.fillRect(0, 0, CW, CH);
      if (sub > 0.42 && introImgs.eye && introImgs.eye.complete) {
        ctx.globalAlpha = Math.min(0.32, (sub - 0.42) * 0.35);
        drawCoverImg(introImgs.eye, 1.16, 0, 0);
        ctx.globalAlpha = 1;
      }
    }

    // Subtle film vignette + flash
    const vg = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.28, CW / 2, CH / 2, CW * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, CW, CH);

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
    const isSweep = state.eyeSweep.phase === 'sweep';

    ctx.save();
    if (state.screenShake > 0.2) {
      ctx.translate(Math.round((Math.random() - 0.5) * state.screenShake), Math.round((Math.random() - 0.5) * state.screenShake));
    }

    // PASS 1: Baked Room + Barred Window + Wall Fixtures + Door
    ctx.drawImage(baked.room, 0, 0);

    // 1A. Barred Window (x: 244..396, y: 12..88)
    ctx.save();
    ctx.beginPath(); ctx.rect(246, 14, 148, 72); ctx.clip();
    ctx.fillStyle = isBlood ? '#24070e' : '#0c152e';
    ctx.fillRect(246, 14, 148, 72);
    const clX = 246 + ((t * 9) % 180) - 35;
    ctx.fillStyle = isBlood ? 'rgba(65,12,20,0.55)' : 'rgba(30,45,82,0.55)';
    ctx.fillRect(clX, 20, 52, 8); ctx.fillRect(clX + 64, 38, 56, 7);

    const lookX = state.phase === 'title' ? mouse.x : state.player.x;
    const lookY = state.phase === 'title' ? mouse.y : state.player.y;
    drawBleedingEyeMoon(ctx, 320, 48, 25, t, lookX, lookY, isBlood ? state.eclipseAnim : 0, state.eyeBlink, state.eyeSweep.phase !== 'idle');

    if (state.windowShadow.active && !state.curtainClosed) {
      ctx.fillStyle = '#070308'; ctx.fillRect(294, 30, 52, 56);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(306, 48, 6, 4); ctx.fillRect(326, 48, 6, 4);
    }
    if (isBlood) {
      ctx.fillStyle = 'rgba(239,68,68,0.65)';
      state.rain.forEach((r) => ctx.fillRect(246 + r.x * 148, 14 + r.y * 72, 1, 5));
    }
    ctx.fillStyle = '#120f17';
    for (let bx = 260; bx <= 380; bx += 24) ctx.fillRect(bx, 14, 3, 72);
    ctx.fillRect(246, 49, 148, 3);
    ctx.fillStyle = '#dc2626';
    state.bloodDrops.forEach((d) => ctx.fillRect(d.x, d.y, 3, 5));

    // Smooth Curtains
    const sway = isBlood ? Math.sin(t * 6) * 3 : Math.sin(t * 2) * 1.2;
    const cW = 16 + state.curtainProgress * 60;
    ditherFill(ctx, 246, 14, Math.round(cW + sway), 72, '#6e1924', '#54111a', 2);
    ditherFill(ctx, Math.round(394 - cW + sway), 14, Math.round(cW - sway + 2), 72, '#6e1924', '#54111a', 2);
    ctx.restore();
    ctx.strokeStyle = '#1b1318'; ctx.lineWidth = 4; ctx.strokeRect(244, 12, 152, 76);

    // Moonlight beam on floor
    if (state.curtainProgress < 0.85) {
      const alpha = (1 - state.curtainProgress) * (isBlood ? (0.20 + Math.sin(t * 3.4) * 0.05) : 0.13);
      ctx.fillStyle = isBlood ? `rgba(220,38,38,${alpha.toFixed(2)})` : `rgba(250,224,148,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(248, 98); ctx.lineTo(392, 98); ctx.lineTo(426, 200); ctx.lineTo(214, 200);
      ctx.closePath(); ctx.fill();
    }

    // 1B. Analog Wall Clock (cx=430, cy=46)
    ctx.fillStyle = '#18141c'; ctx.beginPath(); ctx.arc(430, 46, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e8dfc8'; ctx.beginPath(); ctx.arc(430, 46, 10, 0, Math.PI * 2); ctx.fill();
    const minAng = ((state.timeSec % 100) / 100) * Math.PI * 2 - Math.PI / 2;
    const hrAng = ((23 + state.timeSec / 100) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#111827'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(430, 46); ctx.lineTo(430 + Math.cos(hrAng) * 5, 46 + Math.sin(hrAng) * 5); ctx.stroke();
    ctx.strokeStyle = isBlood ? '#dc2626' : '#334155'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(430, 46); ctx.lineTo(430 + Math.cos(minAng) * 8, 46 + Math.sin(minAng) * 8); ctx.stroke();

    // 1C. Standing Fan on Right Side (x=548, y=224) with animated rotating blades!
    ctx.fillStyle = '#14171f'; ctx.fillRect(542, 248, 14, 5); ctx.fillRect(547, 226, 4, 24);
    ctx.fillStyle = '#475569'; ctx.beginPath(); ctx.arc(549, 218, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1e293b'; ctx.beginPath(); ctx.arc(549, 218, 10, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2.5;
    for (let b = 0; b < 3; b++) {
      const ba = state.fanAngle + (b * Math.PI * 2) / 3;
      ctx.beginPath(); ctx.moveTo(549, 218); ctx.lineTo(549 + Math.cos(ba) * 8, 218 + Math.sin(ba) * 8); ctx.stroke();
    }

    // 1D. Right Wall: Light Switch (612, 246) & Rules Paper (610, 282)
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(613, 246, 9, 16);
    ctx.fillStyle = state.blackoutActive ? '#450a0a' : (state.roomLightOn ? '#22c55e' : '#ef4444');
    ctx.fillRect(616, 252, 3, 4);

    ctx.fillStyle = '#f2e3c2'; ctx.fillRect(610, 282, 12, 36);
    ctx.fillStyle = '#7c4a2d'; ctx.fillRect(612, 288, 7, 2); ctx.fillRect(612, 294, 7, 2); ctx.fillRect(612, 300, 7, 2);
    ctx.fillStyle = '#dc2626'; ctx.fillRect(614, 308, 5, 5);

    // 1E. Bottom Wall: Breaker Box (next to door: 396, 314) & Iron Door 404 (274..366)
    ctx.fillStyle = '#141923'; ctx.fillRect(396, 314, 24, 20);
    ctx.fillStyle = '#475569'; ctx.fillRect(398, 316, 20, 16);
    ctx.fillStyle = state.blackoutActive ? (Math.sin(t * 12) > 0 ? '#ef4444' : '#3b070a') : '#22c55e';
    ctx.fillRect(406, 321, 5, 5);

    const dShakeX = state.doorShake > 0.2 ? Math.round((Math.random() - 0.5) * state.doorShake) : 0;
    const dxDoor = 276 + dShakeX;
    ctx.fillStyle = isBlood ? 'rgba(220,38,38,0.58)' : 'rgba(250,224,148,0.42)';
    ctx.fillRect(276, 332, 88, 5);
    if (state.activeEvent) { ctx.fillStyle = '#060409'; ctx.fillRect(302, 332, 36, 5); }
    else if (state.corridorShadow.active) { ctx.fillStyle = '#060409'; ctx.fillRect(state.corridorShadow.x, 332, 24, 5); }

    ctx.fillStyle = '#0f131a'; ctx.fillRect(272, 336, 96, 24);
    if (state.doorOpenAmt < 0.25) {
      ditherFill(ctx, dxDoor, 338, 88, 20, '#3d4a5c', '#313c4d', 2);
      ctx.fillStyle = '#0b0e14'; ctx.fillRect(dxDoor + 41, 344, 6, 6);
      ctx.fillStyle = state.activeEvent ? (state.activeEvent.type === 'knock' ? '#f59e0b' : '#ef4444') : '#94a3b8';
      ctx.fillRect(dxDoor + 43, 346, 2, 2);
      ctx.fillStyle = state.doorHp < 45 ? '#ef4444' : '#f59e0b';
      ctx.fillRect(dxDoor + 68, 346, 12, 4);
      if (state.doorHp < 75) { ctx.fillStyle = '#0e0a12'; ctx.fillRect(dxDoor + 18, 340, 2, 12); }
      if (state.doorHp < 45) { ctx.fillStyle = '#7f1d1d'; ctx.fillRect(dxDoor + 54, 339, 2, 15); ctx.fillRect(dxDoor + 58, 341, 2, 13); }
      if (state.doorHp < 20) { ctx.fillStyle = '#dc2626'; ctx.fillRect(dxDoor + 28, 339, 3, 17); }
    } else {
      ctx.fillStyle = '#1c070c'; ctx.fillRect(276, 338, 88, 20);
      ctx.fillStyle = '#475569'; ctx.fillRect(272, 300, 8, 40);
    }

    // Mini Fridge Cold Light Spill when opened!
    if (state.fridgeLightAmt > 0.05) {
      const fg = ctx.createRadialGradient(54, 224, 6, 76, 224, 72);
      fg.addColorStop(0, `rgba(125,211,252,${(0.45 * state.fridgeLightAmt).toFixed(2)})`);
      fg.addColorStop(1, 'rgba(125,211,252,0)');
      ctx.fillStyle = fg;
      ctx.fillRect(20, 160, 140, 130);
    }

    // PASS 2: Y-SORTED 2.5D FURNITURE, PLAYER, 2 ROOMMATES, SHADOW LURKER & ZOMBIE
    const renderables = [
      { bottomY: 196, draw: () => ctx.drawImage(baked.bedLeft, 20, 96) },
      { bottomY: 196, draw: () => ctx.drawImage(baked.bedRight, 534, 96) },
      { bottomY: 252, draw: () => ctx.drawImage(baked.fridge, 20, 196) },
      { bottomY: 248, draw: () => ctx.drawImage(baked.dispenser, 64, 198) },
      { bottomY: 170, draw: () => ctx.drawImage(state.spotsDone.has('locker') ? baked.lockerAjar : baked.lockerClosed, 104, 98) },
      { bottomY: 232, draw: () => ctx.drawImage(baked.supplyBox, 572, 200) },
      {
        bottomY: 234,
        draw: () => {
          ctx.drawImage(baked.table, 246, 172);
          // Electric Kettle red boiling LED & progress bar
          if (state.kettle.active) {
            ctx.fillStyle = Math.sin(t * 14) > 0 ? '#ef4444' : '#7f1d1d';
            ctx.fillRect(268, 201, 4, 4);
            const pct = Math.max(0, 1 - state.kettle.timeLeft / 8.0);
            ctx.fillStyle = '#0f172a'; ctx.fillRect(262, 182, 24, 4);
            ctx.fillStyle = '#4ade80'; ctx.fillRect(263, 183, Math.round(22 * pct), 2);
          } else if (state.kettle.ready) {
            ctx.fillStyle = '#4ade80'; ctx.fillRect(268, 201, 4, 4);
          }
          // WeChat smartphone blinking screen + wave ring
          const sc = state.wechatUnread > 0 ? (Math.sin(t * 9) > 0 ? '#22c55e' : '#ef4444') : '#38bdf8';
          ctx.fillStyle = sc; ctx.fillRect(366, 194, 12, 15);
          if (state.wechatUnread > 0) {
            const rad = 6 + ((t * 20) % 14);
            ctx.strokeStyle = `rgba(34,197,94,${Math.max(0, 1 - rad / 20).toFixed(2)})`;
            ctx.lineWidth = 1.5;
            ctx.beginPath(); ctx.arc(372, 201, rad, 0, Math.PI * 2); ctx.stroke();
          }
        },
      },
    ];

    // Player
    const p = state.player;
    renderables.push({
      bottomY: p.y + 4,
      draw: () => {
        const fIdx = p.moving ? (Math.floor(p.walkFrame) % 4) : 0;
        const breathe = !p.moving && Math.sin(t * 3.2) > 0.4 ? -1 : 0;
        ctx.drawImage(baked.player[p.dir][fIdx], Math.round(p.x - 16), Math.round(p.y - 44 + breathe));
      },
    });

    // 2 Built-in Roommates (Tiểu Minh & A Kiệt)
    state.npcs.forEach((npc, idx) => {
      renderables.push({
        bottomY: npc.y + 4,
        draw: () => {
          const sp = baked[npc.spriteKey] || baked.ajie;
          const fIdx = npc.walkFrame > 0 ? (Math.floor(npc.walkFrame) % 4) : 0;
          const breathe = npc.walkFrame === 0 && Math.sin(t * 2.8 + idx) > 0.35 ? -1 : 0;
          ctx.drawImage(sp[npc.dir][fIdx], Math.round(npc.x - 16), Math.round(npc.y - 44 + breathe));
          if (npc.exhausted) {
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(Math.round(npc.x - 4), Math.round(npc.y - 48), 8, 3);
          }
        },
      });
    });

    // Shadow Lurker (Smoky entity with glowing pale eyes + burn progress bar!)
    if (state.shadowLurker) {
      const sl = state.shadowLurker;
      renderables.push({
        bottomY: sl.y + 6,
        draw: () => {
          ctx.save();
          ctx.globalAlpha = sl.alpha;
          const wobble = Math.sin(t * 9) * 2;
          ctx.fillStyle = '#09060f';
          ctx.beginPath(); ctx.arc(sl.x + wobble, sl.y - 18, 16, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(sl.x - 6, sl.y - 8, 11, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(sl.x + 7, sl.y - 8, 11, 0, Math.PI * 2); ctx.fill();
          // Pale glowing eyes (turn orange when burning!)
          ctx.fillStyle = sl.burn > 0.1 ? '#fbbf24' : '#e2e8f0';
          ctx.fillRect(Math.round(sl.x - 6 + wobble), Math.round(sl.y - 22), 3, 3);
          ctx.fillRect(Math.round(sl.x + 3 + wobble), Math.round(sl.y - 22), 3, 3);
          if (sl.burn > 0.05) {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(sl.x - 14, sl.y - 40, 28, 4);
            ctx.fillStyle = '#fbbf24'; ctx.fillRect(sl.x - 13, sl.y - 39, Math.round(26 * Math.min(1, sl.burn / 2.5)), 2);
          }
          ctx.restore();
        },
      });
    }

    // Zombie Lunge Sprite
    if (state.zombieAnim) {
      const z = state.zombieAnim;
      renderables.push({
        bottomY: z.y + 8,
        draw: () => ctx.drawImage(baked.zombie, Math.round(z.x - 22 + Math.sin(t * 32) * 2), Math.round(z.y - 56)),
      });
    }

    renderables.sort((a, b) => a.bottomY - b.bottomY);
    renderables.forEach((r) => r.draw());

    // Highlight nearest interactable
    if (state.nearTarget && !state.overlay && state.phase === 'play' && state.battery > 0) {
      const obj = INTERACTABLES.find((o) => o.id === state.nearTarget.id);
      if (obj) { ctx.strokeStyle = 'rgba(251,191,36,0.75)'; ctx.lineWidth = 2; ctx.strokeRect(obj.x, obj.y, obj.w, obj.h); }
    }

    // Particles
    state.dust.forEach((pt) => { ctx.fillStyle = 'rgba(220,206,186,0.78)'; ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size); });
    state.sparks.forEach((sp) => { ctx.fillStyle = '#38bdf8'; ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2); });
    state.smoke.forEach((sm) => { ctx.fillStyle = sm.col; ctx.fillRect(Math.round(sm.x), Math.round(sm.y), 3, 3); });

    // PASS 3: DYNAMIC LIGHTING + MOUSE FLASHLIGHT + CRIMSON EYE SWEEP BEAM
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.clearRect(0, 0, CW, CH);

    if (lightsDead) {
      lightCtx.fillStyle = 'rgba(0,0,0,0.97)';
      lightCtx.fillRect(0, 0, CW, CH);
    } else if (!roomLit) {
      lightCtx.fillStyle = isBlood ? 'rgba(14,3,7,0.91)' : 'rgba(5,7,15,0.90)';
      lightCtx.fillRect(0, 0, CW, CH);
    } else {
      lightCtx.fillStyle = isBlood ? 'rgba(30,6,11,0.32)' : 'rgba(12,10,20,0.20)';
      lightCtx.fillRect(0, 0, CW, CH);
    }

    lightCtx.globalCompositeOperation = 'destination-out';
    if (!lightsDead) {
      if (state.curtainProgress < 0.9) {
        const wg = lightCtx.createRadialGradient(320, 86, 12, 320, 128, 150);
        wg.addColorStop(0, `rgba(0,0,0,${(0.75 * (1 - state.curtainProgress)).toFixed(2)})`);
        wg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = wg;
        lightCtx.fillRect(150, 10, 340, 240);
      }
      if (!roomLit) {
        [[616, 254, 24], [408, 322, 30], [372, 201, 32]].forEach(([lx, ly, lr]) => {
          const lg = lightCtx.createRadialGradient(lx, ly, 2, lx, ly, lr);
          lg.addColorStop(0, 'rgba(0,0,0,0.8)');
          lg.addColorStop(1, 'rgba(0,0,0,0)');
          lightCtx.fillStyle = lg;
          lightCtx.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
        });
      }
      if (!roomLit && state.flashlightOn) {
        const px = p.x, py = p.y - 20;
        let ang = Math.PI / 2;
        if (mouse.active) ang = Math.atan2(mouse.y - py, mouse.x - px);
        else if (p.dir === 'up') ang = -Math.PI / 2;
        else if (p.dir === 'left') ang = Math.PI;
        else if (p.dir === 'right') ang = 0;

        const pg = lightCtx.createRadialGradient(px, py, 6, px, py, 44);
        pg.addColorStop(0, 'rgba(0,0,0,0.9)'); pg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = pg; lightCtx.fillRect(px - 46, py - 46, 92, 92);

        const coneLen = 225, spread = 0.42;
        const cg = lightCtx.createRadialGradient(px, py, 10, px, py, coneLen);
        cg.addColorStop(0, 'rgba(0,0,0,0.97)'); cg.addColorStop(0.72, 'rgba(0,0,0,0.75)'); cg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = cg;
        lightCtx.beginPath(); lightCtx.moveTo(px, py);
        lightCtx.arc(px, py, coneLen, ang - spread, ang + spread);
        lightCtx.closePath(); lightCtx.fill();
      }
    }
    ctx.drawImage(lightCanvas, 0, 0);

    // Crimson Eye Sweep Searchlight Beam across Room!
    if (isSweep && !state.curtainClosed) {
      const sweepAng = Math.PI / 2 + state.eyeSweep.angle;
      const sg = ctx.createRadialGradient(320, 62, 10, 320, 62, 340);
      sg.addColorStop(0, 'rgba(239,68,68,0.68)');
      sg.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.moveTo(320, 62);
      ctx.arc(320, 62, 340, sweepAng - 0.32, sweepAng + 0.32);
      ctx.closePath();
      ctx.fill();
    }

    // Starving / Suffocating dark edge vignette
    if (state.phase === 'play' && (state.hunger < 25 || state.air < 35)) {
      const intensity = Math.max(state.hunger < 25 ? 0.55 : 0, state.air < 35 ? 0.55 : 0);
      const sv = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.2, CW / 2, CH / 2, CW * 0.62);
      sv.addColorStop(0, 'rgba(0,0,0,0)');
      sv.addColorStop(1, `rgba(18,4,8,${intensity})`);
      ctx.fillStyle = sv;
      ctx.fillRect(0, 0, CW, CH);
    }

    if (state.screenFlash > 0.01) {
      ctx.fillStyle = `rgba(${state.flashColor},${state.screenFlash.toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    }
    ctx.restore();
  }

  function drawPeepholeCanvas() {
    const pc = document.getElementById('rpg-peephole-canvas');
    if (!pc || !state.activeEvent || !state.activeEvent.knock) return;
    const g = pc.getContext('2d');
    g.imageSmoothingEnabled = false;
    const k = state.activeEvent.knock;
    const w = pc.width, h = pc.height;
    const bg = g.createRadialGradient(w / 2, h / 2, 12, w / 2, h / 2, w * 0.52);
    bg.addColorStop(0, k.isZombie ? '#3b151e' : '#2d2633');
    bg.addColorStop(0.75, '#0c0810'); bg.addColorStop(1, '#020104');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);

    if (k.isZombie) {
      g.fillStyle = 'rgba(0,0,0,0.65)'; g.fillRect(w * 0.25, h * 0.72, 60, 14);
      g.fillStyle = '#09070c';
      g.save(); g.translate(w / 2, h * 0.65); g.rotate(0.11);
      g.fillRect(-20, -28, 40, 56); g.fillRect(-13, -52, 26, 26);
      g.fillStyle = '#ef4444'; g.fillRect(-7, -42, 4, 3); g.fillRect(4, -41, 4, 3);
      g.restore();
    } else {
      g.fillStyle = '#0c0a12'; g.fillRect(w / 2 - 18, h * 0.44, 36, 56); g.fillRect(w / 2 - 11, h * 0.24, 22, 22);
      const lg = g.createRadialGradient(w / 2 + 22, h * 0.62, 2, w / 2 + 22, h * 0.62, 22);
      lg.addColorStop(0, 'rgba(253,224,71,0.85)'); lg.addColorStop(1, 'rgba(253,224,71,0)');
      g.fillStyle = lg; g.fillRect(w / 2, h * 0.4, 44, 44);
    }
  }

  // Unlocked FPS game loop (runs naturally at 60/120/144/165/240Hz!)
  function gameLoop(nowMs) {
    if (!state.open) return;
    const rawDt = lastFrameTs ? (nowMs - lastFrameTs) / 1000 : 0.016;
    lastFrameTs = nowMs;
    const dt = Math.min(rawDt, 0.05); // clamp ceiling 0.05s

    if (rawDt > 0.0005) {
      fpsSmooth = fpsSmooth * 0.9 + (1 / rawDt) * 0.1;
      fpsDisplayAcc += dt;
      if (fpsDisplayAcc >= 0.35) {
        fpsDisplayAcc = 0;
        const fpsEl = document.getElementById('rpg-fps-badge');
        if (fpsEl) fpsEl.textContent = `${Math.round(fpsSmooth)} FPS`;
      }
    }

    updateSimulation(dt);
    if (state.phase === 'cutscene') renderCutsceneCanvas(nowMs);
    else renderRoomCanvas(nowMs);
    rafId = requestAnimationFrame(gameLoop);
  }

  // ============================================================
  // 13. FULL-SCREEN FLOATING HUD, PROJECTED LABELS & OVERLAYS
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
      html = `<div class="rpg-cs-clock">22:55 · TẦNG 4</div><div class="rpg-cs-sub">Hành lang Ký túc xá Tầng 4 chìm trong bóng tối… Bóng đèn tuýp chớp tắt phía trên cánh cửa Phòng 404.</div>`;
    } else if (s < 5.0) {
      html = `<div class="rpg-cs-paper"><span class="tok-hz">零点之后，千万别开门</span></div><div class="rpg-cs-sub">Một tờ giấy vàng trượt qua khe cửa: <em>“Sau 00:00, tuyệt đối đừng mở cửa.”</em></div>`;
    } else if (s < 7.8) {
      html = `<div class="rpg-cs-sub" style="color:#fecaca;">Ngoài song sắt, vầng trăng nứt đôi mở thành Con Mắt Chảy Máu nhìn chằm chằm vào Phòng 404…</div>`;
    } else {
      html = `<div class="rpg-cs-title-splash">${esc(state.story.titleZh)}</div>`;
    }
    if (el.dataset.lastHtml !== html) { el.dataset.lastHtml = html; el.innerHTML = html; }
  }

  function updateProjectedHtmlLabels() {
    const layer = document.getElementById('rpg-world-labels');
    if (!layer || !canvas) return;
    if (state.phase !== 'play' || state.overlay || state.paused) {
      if (layer.innerHTML) { layer.innerHTML = ''; layer.dataset.lastHtml = ''; }
      return;
    }
    const now = performance.now();
    let html = '';

    if (state.nearTarget && state.battery > 0) {
      const pt = canvasToViewportPx(state.nearTarget.anchorX, state.nearTarget.anchorY);
      html += `<div class="rpg-world-prompt" style="left:${pt.x.toFixed(0)}px;top:${pt.y.toFixed(0)}px">[Space / Click] ${esc(state.nearTarget.label)}</div>`;
    }

    state.npcs.forEach((npc) => {
      if (!npc.bubble || now > npc.bubbleUntil) return;
      const pt = canvasToViewportPx(npc.x, npc.y - 54);
      html += `<div class="rpg-npc-bubble" style="left:${pt.x.toFixed(0)}px;top:${pt.y.toFixed(0)}px"><strong>${esc(npc.name)}:</strong> ${esc(npc.bubble)}</div>`;
    });

    if (layer.dataset.lastHtml !== html) { layer.dataset.lastHtml = html; layer.innerHTML = html; }
  }

  function renderShell() {
    if (!rootEl || !state.story) return;
    const night = curNight();
    const isPlaying = state.phase === 'play';

    rootEl.innerHTML = `
      <div class="rpg-viewport-full">
        <canvas id="rpg-game-canvas" width="${CW}" height="${CH}"></canvas>
        <div id="rpg-world-labels" class="rpg-world-labels"></div>
        <div id="rpg-cutscene-hud" class="rpg-cutscene-hud"></div>
        ${state.phase === 'cutscene' ? '<button type="button" class="rpg-skip-btn" data-rpg-action="skip-cutscene">Bỏ qua [Space / Click] →</button>' : ''}

        <header class="rpg-hud-float ${isPlaying ? '' : 'rpg-hud-minimal'}">
          <div class="rpg-hud-left">
            <span class="rpg-title-badge"><span class="zh">${esc(state.story.titleZh)}</span><span>${isPlaying ? `Đêm ${night.night}/5` : '404'}</span></span>
            ${isPlaying ? `
              <span class="rpg-clock-pill" id="rpg-hud-clock">🌙 23:00</span>
              <span class="rpg-stat-meter">🚪 <span class="rpg-meter-track"><span class="rpg-meter-fill hp" id="rpg-bar-hp" style="width:100%"></span></span> <strong id="rpg-val-hp">100%</strong></span>
              <span class="rpg-stat-meter" id="rpg-stat-bat">🔋 <span class="rpg-meter-track"><span class="rpg-meter-fill pwr" id="rpg-bar-bat" style="width:100%"></span></span> <strong id="rpg-val-bat">100%</strong></span>
              <span class="rpg-stat-meter" id="rpg-stat-hun">🍜 <span class="rpg-meter-track"><span class="rpg-meter-fill hun" id="rpg-bar-hun" style="width:100%"></span></span> <strong id="rpg-val-hun">100%</strong></span>
              <span class="rpg-stat-meter" id="rpg-stat-air">🌬 <span class="rpg-meter-track"><span class="rpg-meter-fill air" id="rpg-bar-air" style="width:100%"></span></span> <strong id="rpg-val-air">100%</strong></span>
            ` : ''}
            <span class="rpg-fps-badge ${state.showFps ? 'show' : ''}" id="rpg-fps-badge">60 FPS</span>
          </div>
          <div class="rpg-hud-right">
            ${isPlaying ? `
              <button type="button" class="rpg-hud-btn" id="rpg-btn-speed" data-rpg-action="toggle-speed">⏩ x1</button>
              <button type="button" class="rpg-hud-btn" id="rpg-btn-flash" data-rpg-action="toggle-flash">🔦 Bật</button>
              <button type="button" class="rpg-hud-btn" id="rpg-btn-py" data-rpg-action="toggle-py">PY: Bật</button>
              <button type="button" class="rpg-hud-btn" data-rpg-action="open-pause">⏸ [Esc]</button>
            ` : ''}
            <button type="button" class="rpg-hud-btn" id="rpg-btn-mute" data-rpg-action="toggle-mute">🔊</button>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close">✕</button>
          </div>
        </header>

        <div id="rpg-bat-dead-banner" class="rpg-bat-dead-banner"></div>
        <div id="rpg-toast-banner" class="rpg-toast-banner"></div>
        <div id="rpg-overlay-layer" class="rpg-overlay-layer"></div>

        ${isPlaying ? `
          <footer class="rpg-dock-float">
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-wechat" id="rpg-dock-wechat">💬 WeChat [Q]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-inv" id="rpg-dock-inv">🎒 Kho [E]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-rules">📜 Quy Tắc [R]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="toggle-flash">🔦 Đèn pin [F]</button>
          </footer>
        ` : ''}
      </div>`;

    canvas = document.getElementById('rpg-game-canvas');
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (!lightCanvas) {
      lightCanvas = document.createElement('canvas');
      lightCanvas.width = CW; lightCanvas.height = CH;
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
      const pt = clientToCanvas(e.clientX, e.clientY);
      mouse.x = pt.x; mouse.y = pt.y; mouse.active = true;
    });
    canvas.addEventListener('click', (e) => {
      if (state.phase === 'cutscene') { showTitleScreen(); return; }
      if (state.phase !== 'play' || state.paused || state.overlay) return;
      const pt = clientToCanvas(e.clientX, e.clientY);

      for (let i = 0; i < state.npcs.length; i++) {
        const n = state.npcs[i];
        if (Math.hypot(pt.x - n.x, pt.y - (n.y - 20)) < 28 && Math.hypot(state.player.x - n.x, state.player.y - n.y) < 82) {
          interactWithTarget({ id: 'npc', npcIdx: i });
          return;
        }
      }
      for (const obj of INTERACTABLES) {
        if (pt.x >= obj.x - 10 && pt.x <= obj.x + obj.w + 10 && pt.y >= obj.y - 16 && pt.y <= obj.y + obj.h + 12) {
          const nearX = Math.max(obj.x, Math.min(state.player.x, obj.x + obj.w));
          const nearY = Math.max(obj.y, Math.min(state.player.y, obj.y + obj.h));
          if (Math.hypot(state.player.x - nearX, state.player.y - nearY) < 76) {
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
    const hun = Math.round(state.hunger);
    const air = Math.round(state.air);
    const clk = formatGameClock(state.timeSec);
    const toastActive = state.toast && performance.now() < state.toast.until ? state.toast : null;
    const batDeadTxt = (state.phase === 'play' && state.battery <= 0)
      ? `⚡ PIN 0% — CỬA SẮP VỠ (${Math.max(0, state.batteryDeadTimer).toFixed(1)}s)` : '';

    const stamp = `${clk}|${hp}|${bat}|${hun}|${air}|${state.timeScale}|${state.flashlightOn}|${state.showPinyin}|${state.showFps}|${Sfx.isMuted()}|${state.wechatUnread}|${state.inventory.length}|${batDeadTxt}|${toastActive ? toastActive.text : ''}`;
    if (stamp === lastHudStamp) return;
    lastHudStamp = stamp;

    const setBar = (bId, vId, val, warnAt) => {
      const b = document.getElementById(bId);
      const v = document.getElementById(vId);
      if (b) b.style.width = `${val}%`;
      if (v) { v.textContent = `${val}%`; v.style.color = val < warnAt ? '#f87171' : ''; }
    };
    setBar('rpg-bar-hp', 'rpg-val-hp', hp, 40);
    setBar('rpg-bar-bat', 'rpg-val-bat', bat, 25);
    setBar('rpg-bar-hun', 'rpg-val-hun', hun, 25);
    setBar('rpg-bar-air', 'rpg-val-air', air, 35);

    const elClk = document.getElementById('rpg-hud-clock');
    if (elClk) { elClk.textContent = `${isBlood ? '🩸' : '🌙'} ${clk}`; elClk.classList.toggle('is-blood', isBlood); }

    const fpsBadge = document.getElementById('rpg-fps-badge');
    if (fpsBadge) fpsBadge.classList.toggle('show', state.showFps);

    const btnSpd = document.getElementById('rpg-btn-speed');
    if (btnSpd) { btnSpd.textContent = `⏩ x${state.timeScale}`; btnSpd.classList.toggle('active', state.timeScale > 1); }
    const btnFl = document.getElementById('rpg-btn-flash');
    if (btnFl) { btnFl.textContent = state.flashlightOn ? '🔦 Bật' : '🔦 Tắt'; btnFl.classList.toggle('active', state.flashlightOn); }
    const btnPy = document.getElementById('rpg-btn-py');
    if (btnPy) { btnPy.textContent = state.showPinyin ? 'PY: Bật' : 'PY: Tắt'; btnPy.classList.toggle('active', state.showPinyin); }
    const btnMute = document.getElementById('rpg-btn-mute');
    if (btnMute) btnMute.textContent = Sfx.isMuted() ? '🔇' : '🔊';

    const btnWc = document.getElementById('rpg-dock-wechat');
    if (btnWc) btnWc.innerHTML = state.wechatUnread > 0 ? `💬 WeChat [Q] <span class="rpg-unread-dot">${state.wechatUnread}</span>` : '💬 WeChat [Q]';
    const btnInv = document.getElementById('rpg-dock-inv');
    if (btnInv) btnInv.textContent = `🎒 Kho [E] (${state.inventory.length})`;

    const batDead = document.getElementById('rpg-bat-dead-banner');
    if (batDead) { batDead.textContent = batDeadTxt; batDead.classList.toggle('show', Boolean(batDeadTxt)); }

    const toastEl = document.getElementById('rpg-toast-banner');
    if (toastEl) {
      if (toastActive) { toastEl.textContent = toastActive.text; toastEl.className = `rpg-toast-banner show ${toastActive.type || ''}`; }
      else { toastEl.className = 'rpg-toast-banner'; }
    }
  }

  function renderOverlayDom() {
    const layer = document.getElementById('rpg-overlay-layer');
    if (!layer) return;
    const night = curNight();

    if (state.phase === 'cutscene') { layer.className = 'rpg-overlay-layer'; layer.innerHTML = ''; return; }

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
          <div class="rpg-title-kicker">SINH TỒN KÝ TÚC XÁ 2D PIXEL ART · HSK 1 BÀI 1–3</div>
          <h1 class="rpg-title-calli">${esc(state.story.titleZh)}</h1>
          <div class="rpg-title-vi">${esc(state.story.titleVi)}</div>
          <div class="rpg-btn-row" style="justify-content:center;margin:14px 0;">
            ${saved ? `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="continue-game">▶ Tiếp tục (Đêm ${saved.currentNight + 1})</button>` : ''}
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="new-game">↻ Chơi mới</button>
          </div>
          <div class="rpg-night-select-label">🌙 Chọn Đêm (Mở khóa tuần tự theo tiến trình)</div>
          <div class="rpg-night-grid">${nightsHtml}</div>
          <div class="rpg-title-controls">WASD đi · Chuột soi Đèn pin [F] · Click/Space tương tác · Q WeChat · E Kho đồ · R Quy Tắc · Esc Tạm dừng</div>
        </div>`;
      return;
    }

    if (state.phase === 'nightDone') {
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-dawn">
          <div class="rpg-modal-kicker">🌅 05:00 · BÌNH MINH ĐÃ LÊN</div>
          <h3 class="rpg-modal-title">Sống sót qua Đêm ${night.night}/5!</h3>
          <p class="rpg-modal-desc">Tiến trình đã lưu tự động. Cửa ${Math.round(state.doorHp)}% · Pin ${Math.round(state.battery)}% · Đói ${Math.round(state.hunger)}% · Không khí ${Math.round(state.air)}%.</p>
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
          <p class="rpg-modal-desc">Bạn cùng Tiểu Minh và A Kiệt đã sống sót trọn vẹn 5 đêm (57 từ HSK 1 Bài 1–3) và phong ấn chữ <strong class="tok-hz">门</strong>!<br>Thưởng: <strong style="color:#fde047;">+${state.story.rewardSc || 50} Social Credits</strong>.</p>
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

    if (!state.overlay) { layer.className = 'rpg-overlay-layer'; layer.innerHTML = ''; return; }
    layer.className = 'rpg-overlay-layer active';

    // ---- PAUSE MENU [Esc] (WITH VOLUME, PINYIN & FPS TOGGLE) ----
    if (state.overlay === 'pause') {
      const volPct = Math.round(Sfx.getVolume() * 100);
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-pause-card">
          <div class="rpg-modal-kicker">⏸ TẠM DỪNG · ĐÓNG BĂNG THỜI GIAN</div>
          <h3 class="rpg-modal-title">Đêm ${night.night}/5 · ${esc(formatGameClock(state.timeSec))}</h3>
          <label class="rpg-vol-row">
            <span>🔊 Âm lượng SFX: <strong id="rpg-vol-val">${volPct}%</strong></span>
            <input type="range" id="rpg-vol-slider" min="0" max="100" value="${volPct}">
          </label>
          <div class="rpg-btn-row" style="flex-direction:column;">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="resume-pause">▶ Tiếp tục chơi [Esc]</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="toggle-py">Pinyin: ${state.showPinyin ? 'Đang Bật' : 'Đang Tắt'}</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="toggle-fps">Bộ đếm FPS: ${state.showFps ? 'Đang Bật' : 'Đang Tắt'}</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="retry-night">↻ Chơi lại Đêm ${night.night}</button>
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="to-title">☰ Về Màn hình chính</button>
          </div>
        </div>`;
      return;
    }

    // ---- MINI FRIDGE OVERLAY ----
    if (state.overlay === 'fridge') {
      const foodKeys = ['noodle', 'baozi', 'water', 'tea'];
      const rows = foodKeys.map((fid) => {
        const f = foodInfo(fid);
        const qty = state.fridgeStock[fid] || 0;
        if (!f) return '';
        return `
          <div class="rpg-inv-row">
            <div class="rpg-inv-info">
              <div class="rpg-inv-name">${f.icon} <strong>${esc(f.name)}</strong> <button type="button" class="rpg-zh-tok" data-rpg-speak="${esc(f.zh)}"><span class="tok-hz">${esc(f.zh)}</span><span class="tok-py">${esc(f.py)}</span></button> <span class="rpg-inv-qty">×${qty}</span></div>
              <div class="rpg-inv-desc">${esc(f.desc)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${fid === 'noodle'
                ? `<button type="button" class="rpg-btn rpg-btn-safe" data-rpg-fridge-take="noodle" ${qty <= 0 ? 'disabled' : ''}>Lấy nấu (+28%)</button>
                   <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-fridge-raw="noodle" ${qty <= 0 ? 'disabled' : ''}>Ăn sống (+10%)</button>`
                : `<button type="button" class="rpg-btn rpg-btn-safe" data-rpg-fridge-eat="${esc(fid)}" ${qty <= 0 ? 'disabled' : ''}>Dùng ngay</button>`}
            </div>
          </div>`;
      }).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-fridge-card">
          <div class="rpg-phone-head" style="color:#7dd3fc;border-color:rgba(56,189,248,0.35);">
            <span>🧊 Tủ Lạnh Mini (Mở lâu tốn thêm Pin!)</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Đóng tủ [Esc]</button>
          </div>
          <div class="rpg-inv-grid">${rows}</div>
          <div class="rpg-wc-tip">Hết đồ trong tủ hãy canh mở cửa cho người thật để nhận gói tiếp tế!</div>
        </div>`;
      return;
    }

    // ---- DOOR QUIET ACTION MODAL (VENTILATION OR REPAIR) ----
    if (state.overlay === 'doorAction') {
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">🚪 CỬA SẮT PHÒNG 404 (HÀNH LANG ĐANG IM ẮNG)</div>
          <p class="rpg-modal-desc">Không khí hiện tại: <strong>${Math.round(state.air)}%</strong> (Khóa kín >150s sẽ ngột ngạt). Độ bền cửa: <strong>${Math.round(state.doorHp)}%</strong>.</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="start-vent">🌬 Hé cửa thông gió 6 giây (Hồi Không khí)</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="start-repair">🔧 Gia cố chốt cửa (+18% HP)</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button>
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
            const usable = id === 'battery' || id === 'tea' || id === 'noodle';
            return `
              <div class="rpg-inv-row">
                <div class="rpg-inv-info">
                  <div class="rpg-inv-name">${it.icon} <strong>${esc(it.name)}</strong> <span class="tok-hz">${esc(it.zh)}</span> <span class="rpg-inv-qty">×${counts[id]}</span></div>
                  <div class="rpg-inv-desc">${esc(it.desc)}</div>
                </div>
                ${usable
                  ? `<button type="button" class="rpg-btn rpg-btn-safe" data-rpg-item="${esc(id)}">${id === 'noodle' ? 'Ăn sống (+10%)' : 'Dùng ngay'}</button>`
                  : '<span class="rpg-inv-passive">Tự kích hoạt</span>'}
              </div>`;
          }).join('')
        : '<div class="rpg-wc-empty">Kho đồ đang trống. Hãy lục Tủ sắt, Hộp dự trữ hoặc Tủ lạnh!</div>';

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

    // ---- FISHEYE PEEPHOLE ----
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
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="door-open">🚪 Mở cửa (Nhận tiếp tế)</button>
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="door-repel">🛡 Chặn cửa (Zombie)</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="open-rules">📜 Xem Quy Tắc</button>
          </div>
        </div>`;
      requestAnimationFrame(drawPeepholeCanvas);
      return;
    }

    // ---- SYSTEM LOCK OVERLAY (11s / 9s STARVING) ----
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

    // ---- 2 BUILT-IN ROOMMATES INTERACTION MENU ----
    if (state.overlay === 'npc' && state.npcCtx) {
      const { npc, mode, q, feedback } = state.npcCtx;
      const fbHtml = feedback ? `<div class="rpg-feedback ${feedback.type || ''}">${esc(feedback.text)}</div>` : '';
      const hasAnyFood = (state.fridgeStock.baozi > 0 || state.fridgeStock.water > 0 || state.fridgeStock.noodle > 0 || state.fridgeStock.tea > 0);
      const orderActive = npc.order !== 'none';
      let bodyHtml = '';
      if (mode === 'quiz' && q) {
        bodyHtml = `
          <div class="rpg-quiz-target">Trả lời 1 câu để ${esc(npc.name)} hỗ trợ (+18% Pin hoặc +15% HP cửa): <strong>"${esc(q.target.vi)}"</strong></div>
          <div class="rpg-quiz-options">${q.options.map((o) => `
            <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
              <span class="tok-hz">${esc(o.word)}</span>
              <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
            </button>`).join('')}</div>`;
      } else {
        bodyHtml = `
          ${mode === 'hint' ? `<div class="rpg-feedback ok">💡 Manh mối: ${esc(npc.def.hint || '')}</div>` : ''}
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn ${orderActive ? 'rpg-btn-primary' : 'rpg-btn-safe'}" data-rpg-action="npc-order" ${npc.exhausted ? 'disabled' : ''}>
              ${orderActive ? '✓ Đang thực hiện lệnh (Bấm để hủy)' : esc(npc.def.orderLabel || 'Ra lệnh hỗ trợ')}
            </button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="npc-feed" ${!hasAnyFood ? 'disabled' : ''}>
              🥟 Chia đồ ăn (+35% Đói cho ${esc(npc.name)})
            </button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="npc-help" ${(npc.exhausted || npc.helpCd > 0) ? 'disabled' : ''}>
              ${npc.helpCd > 0 ? `📖 Học nhanh (chờ ${Math.ceil(npc.helpCd)}s)` : '📖 Học nhanh (+18% Pin / +15% HP)'}
            </button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="npc-hint">💡 Nghe gợi ý Quy Tắc</button>
          </div>`;
      }

      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-knock-box">
            <div class="rpg-knock-speaker">
              <span>👤 ${esc(npc.name)} (${esc(npc.zhName)}) · Đói: <strong>${Math.round(npc.hunger)}%</strong>${npc.exhausted ? ' (⚠ Kiệt sức!)' : ''}</span>
              <button type="button" class="rpg-hud-btn" data-rpg-speak="${esc(npc.def.zh)}">🔊 Nghe lại</button>
            </div>
            <div class="rpg-knock-zh">${esc(npc.def.zh)}</div>
            <div class="rpg-knock-py tok-py">${esc(npc.def.py)}</div>
            <div class="rpg-knock-vi">${esc(npc.def.vi)}</div>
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
    if (invBtn) { useInventoryItem(invBtn.dataset.rpgItem); return; }

    const fTake = e.target.closest('[data-rpg-fridge-take]');
    if (fTake) { consumeFood(fTake.dataset.rpgFridgeTake, true, false); return; }

    const fRaw = e.target.closest('[data-rpg-fridge-raw]');
    if (fRaw) {
      const id = fRaw.dataset.rpgFridgeRaw;
      if ((state.fridgeStock[id] || 0) > 0) { state.fridgeStock[id] -= 1; consumeFood(id, false, false); }
      return;
    }

    const fEat = e.target.closest('[data-rpg-fridge-eat]');
    if (fEat) { consumeFood(fEat.dataset.rpgFridgeEat, true, false); return; }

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
        state.paused = true; openOverlay('pause');
      }
    } else if (act === 'resume-pause') { state.paused = false; closeOverlay(); }
    else if (act === 'start-vent') {
      closeOverlay();
      state.ventTimer = 6.0;
      Sfx.lockClick();
      showToast('🌬 Đang hé cửa thông gió (6 giây)… Nếu có động tĩnh hãy đóng sập ngay!', '', 3400);
    } else if (act === 'start-repair') { closeOverlay(); startDoorRepair(); }
    else if (act === 'open-wechat') {
      if (state.phase === 'play' && !state.paused && state.overlay !== 'defense' && state.overlay !== 'boss') {
        state.wechatUnread = 0;
        if (state.overlay === 'wechat') closeOverlay(); else openOverlay('wechat');
      }
    } else if (act === 'open-inv') {
      if (state.phase === 'play' && !state.paused && state.overlay !== 'defense' && state.overlay !== 'boss') {
        if (state.overlay === 'inventory') closeOverlay(); else openOverlay('inventory');
      }
    } else if (act === 'open-rules') {
      if (state.phase === 'play' && !state.paused && state.overlay !== 'defense' && state.overlay !== 'boss') {
        if (state.overlay === 'rules') closeOverlay(); else openOverlay('rules');
      }
    } else if (act === 'npc-order' && state.npcCtx) {
      const npc = state.npcCtx.npc;
      if (!npc.exhausted) {
        const wantOrder = npc.id === 'xiaoming' ? 'guardWindow' : 'braceDoor';
        npc.order = npc.order === wantOrder ? 'none' : wantOrder;
        Sfx.ok();
        showToast(npc.order === 'none' ? `${npc.name} quay lại sinh hoạt tự do.` : `✓ Đã ra lệnh cho ${npc.name}: ${npc.def.orderLabel}`, 'ok', 3200);
        renderOverlayDom();
      }
    } else if (act === 'npc-feed' && state.npcCtx) {
      const npc = state.npcCtx.npc;
      const pick = ['baozi', 'water', 'noodle', 'tea'].find((k) => (state.fridgeStock[k] || 0) > 0);
      if (pick) {
        state.fridgeStock[pick] -= 1;
        npc.hunger = Math.min(100, npc.hunger + 35);
        npc.exhausted = false;
        Sfx.pickup();
        npcSay(npc.id, '谢谢你！我有力气了！(Cảm ơn bạn! Mình có sức lại rồi!)', 4000);
        showToast(`🥟 Đã chia đồ ăn cho ${npc.name} (+35% Đói)!`, 'ok', 3200);
        renderOverlayDom();
      }
    } else if (act === 'npc-hint' && state.npcCtx) {
      state.npcCtx.mode = 'hint';
      if (state.npcCtx.npc.def && state.npcCtx.npc.def.zh) speak(state.npcCtx.npc.def.zh);
      renderOverlayDom();
    } else if (act === 'npc-help' && state.npcCtx && !state.npcCtx.npc.exhausted && state.npcCtx.npc.helpCd <= 0) {
      const picked = pickQuizWords(1);
      if (picked.length) { state.npcCtx.mode = 'quiz'; state.npcCtx.q = buildVocabQuestion(picked[0]); renderOverlayDom(); }
    } else if (act === 'toggle-speed') {
      state.timeScale = state.timeScale === 1 ? 2 : (state.timeScale === 2 ? 4 : 1);
      updateHudDom();
    } else if (act === 'toggle-flash') {
      if (state.battery > 0 && !state.paused) { Sfx.switchClick(); state.flashlightOn = !state.flashlightOn; updateHudDom(); }
    } else if (act === 'toggle-py') {
      state.showPinyin = !state.showPinyin;
      saveProgress(state.nightIdx, state.nightIdx);
      updateHudDom();
      if (state.overlay === 'pause') renderOverlayDom();
    } else if (act === 'toggle-fps') {
      state.showFps = !state.showFps;
      saveProgress(state.nightIdx, state.nightIdx);
      updateHudDom();
      if (state.overlay === 'pause') renderOverlayDom();
    } else if (act === 'toggle-mute') { Sfx.toggleMute(); updateHudDom(); }
    else if (act === 'door-open') handleDoorDecision('open');
    else if (act === 'door-repel') handleDoorDecision('repel');
    else if (act === 'next-night') beginNight(state.nightIdx + 1);
    else if (act === 'retry-night') beginNight(state.nightIdx);
    else if (act === 'boss-fallback') { const ch = curNight().bossSeal.char; speak(ch); finishNight(); }
  }

  function onKeydown(e) {
    if (!state.open) return;
    const k = e.key.toLowerCase();

    if (state.phase === 'cutscene' && (k === ' ' || k === 'escape' || k === 'enter')) {
      e.preventDefault(); showTitleScreen(); return;
    }

    if (k === 'escape') {
      e.preventDefault();
      if (state.phase !== 'play') { close(); return; }
      if (state.overlay === 'defense' || state.overlay === 'boss') return;
      if (state.overlay === 'pause') { state.paused = false; closeOverlay(); }
      else if (state.overlay) closeOverlay();
      else { state.paused = true; openOverlay('pause'); }
      return;
    }

    if (state.paused) return;

    if (k === 'w' || e.key === 'ArrowUp') { keys.w = true; if (!state.overlay) e.preventDefault(); }
    if (k === 's' || e.key === 'ArrowDown') { keys.s = true; if (!state.overlay) e.preventDefault(); }
    if (k === 'a' || e.key === 'ArrowLeft') { keys.a = true; if (!state.overlay) e.preventDefault(); }
    if (k === 'd' || e.key === 'ArrowRight') { keys.d = true; if (!state.overlay) e.preventDefault(); }

    if (state.phase !== 'play') return;

    if (k === ' ' && !state.overlay) { e.preventDefault(); interactWithTarget(state.nearTarget); }
    else if (k === 'q' && state.overlay !== 'defense' && state.overlay !== 'boss') {
      e.preventDefault(); state.wechatUnread = 0;
      if (state.overlay === 'wechat') closeOverlay(); else openOverlay('wechat');
    } else if (k === 'e' && state.overlay !== 'defense' && state.overlay !== 'boss') {
      e.preventDefault();
      if (state.overlay === 'inventory') closeOverlay(); else openOverlay('inventory');
    } else if (k === 'r' && state.overlay !== 'defense' && state.overlay !== 'boss') {
      e.preventDefault();
      if (state.overlay === 'rules') closeOverlay(); else openOverlay('rules');
    } else if (k === 'f' && !state.overlay && state.battery > 0) {
      e.preventDefault(); Sfx.switchClick(); state.flashlightOn = !state.flashlightOn; updateHudDom();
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
    preloadIntroImages();
    if (!storyCache) {
      const res = await fetch(STORY_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Không tải được ./rpg/story.json');
      storyCache = await res.json();
    }
    const saved = loadProgress();
    if (saved) {
      Sfx.setVolume(saved.volume);
      state.showPinyin = saved.showPinyin;
      state.showFps = saved.showFps;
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
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    Sfx.shutdown();
    if (rootEl) rootEl.classList.remove('open');
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('keyup', onKeyup);
  }

  window.MoyunRPG = { open, close };
})();
