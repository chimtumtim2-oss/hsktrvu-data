(() => {
  'use strict';

  const STORY_URL = './rpg/story.json?v=7';
  const SAVE_KEY = 'moyun_rpg_progress_v1';
  const DEV_SKIP_INTRO_KEY = 'moyun_rpg_dev_skip_intro_v1';
  const CW = 640;
  const CH = 360;
  const NIGHT_DURATION_SEC = 600; // 10 real minutes: 23:00 -> 05:00 (100s / in-game hour)
  const MIDNIGHT_SEC = 100;
  const BOSS_TIME_SEC = 540;

  // Curated stroke counts for HSK 1 single characters (3-10 strokes ideal for blind mouse handwriting)
  const BOSS_STROKE_COUNTS = {
    '你': 7, '好': 6, '我': 7, '们': 5, '呢': 8, '不': 4, '吧': 7, '请': 10,
    '是': 9, '吗': 6, '叫': 5, '国': 8, '很': 9, '也': 3, '都': 10, '哪': 9,
    '他': 5, '她': 6, '那': 6, '和': 8, '谁': 10, '的': 8, '这': 7, '男': 7,
    '女': 3, '见': 4, '谢': 12, '门': 3,
  };
  const BOSS_SAFE_FALLBACK = [
    { char: '好', pinyin: 'hǎo', vi: 'tốt, khỏe, được' },
    { char: '我', pinyin: 'wǒ', vi: 'tôi, mình' },
    { char: '不', pinyin: 'bù', vi: 'không' },
    { char: '叫', pinyin: 'jiào', vi: 'tên là, gọi là' },
    { char: '你', pinyin: 'nǐ', vi: 'bạn, anh, chị' },
    { char: '谢', pinyin: 'xiè', vi: 'cảm ơn' },
    { char: '见', pinyin: 'jiàn', vi: 'gặp, thấy' },
    { char: '他', pinyin: 'tā', vi: 'anh ấy, ông ấy' },
    { char: '她', pinyin: 'tā', vi: 'cô ấy, chị ấy' },
    { char: '门', pinyin: 'mén', vi: 'Cửa — Phong ấn cánh cửa Phòng 404' },
  ];

  function isDevUrlFlag() {
    try { return new URLSearchParams(window.location.search).get('dev') === '1'; } catch (_) { return false; }
  }
  function getDevSkipIntro() {
    try { return localStorage.getItem(DEV_SKIP_INTRO_KEY) === '1'; } catch (_) { return false; }
  }
  function setDevSkipIntro(val) {
    try { localStorage.setItem(DEV_SKIP_INTRO_KEY, val ? '1' : '0'); } catch (_) {}
  }

  const ASSET_URLS = {
    hallway: './rpg/assets/intro-hallway.webp',
    note: './rpg/assets/intro-note.webp',
    eye: './rpg/assets/intro-eye.webp',
    room: './rpg/assets/room-dorm404.webp',
    bloodEye: './rpg/assets/blood-eye-window.webp',
    peepShadow: './rpg/assets/peephole-shadow.webp',
    portraitMinh: './rpg/assets/portrait-minh.webp',
    portraitKiet: './rpg/assets/portrait-kiet.webp',
    portraitHao: './rpg/assets/portrait-hao.webp',
  };

  // Exact Window Glass Opening measured from room-dorm404.webp (640x360 space)
  const WIN = { x: 256, y: 36, w: 126, h: 62, cx: 319, cy: 67 };

  // Overlays that trigger Smart Full World Freeze (clock, stats, events, lurkers, trance paused!)
  const FULL_FREEZE_OVERLAYS = new Set([
    'scavenge', 'repair', 'npc', 'peephole', 'fridge', 'inventory', 'doorAction', 'pause',
    'radio', 'coinCharm', 'generator', 'tranceWake', 'chainRepair', 'inkstone',
  ]);
  const READING_OVERLAYS = new Set(['wechat', 'rules']);

  let storyCache = null;
  let rootEl = null;
  let canvas = null;
  let ctx = null;
  let lightCanvas = null;
  let lightCtx = null;
  let npcOutlineCanvas = null;
  let npcOutlineCtx = null;
  let grainCanvas = null;
  let tableOverlayCanvas = null;
  let baked = null;
  let assets = {};
  let activeWriter = null;
  let bossHintTimer = 0;
  let bossNextTimer = 0;
  let quizPickTimer = 0;
  let overlayCloseTimer = 0;
  let dawnModalTimer = 0;
  let dawnStarTimers = [];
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
  let noodleSteamAcc = 0;
  let shadowTimer = 14;
  let lastHudStamp = '';
  let savedHtmlOverflow = '';
  let savedBodyOverflow = '';
  let savedScrollY = 0;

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
          flt.frequency.value = 240;
          src.connect(flt);
          flt.connect(ambGain);
          src.start();
          ambNode = src;
          ambGain.gain.setTargetAtTime(0.038, a.currentTime, 0.6);
        } else if (mode === 'hush') {
          const osc = a.createOscillator();
          osc.type = 'sine';
          osc.frequency.value = 60;
          osc.connect(ambGain);
          osc.start();
          ambNode = osc;
          ambGain.gain.setTargetAtTime(0.028, a.currentTime, 0.5);
        } else if (mode === 'blood') {
          const osc = a.createOscillator();
          osc.type = 'sawtooth';
          osc.frequency.value = 42;
          const flt = a.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.value = 105;
          osc.connect(flt);
          flt.connect(ambGain);
          osc.start();
          ambNode = osc;
          ambGain.gain.setTargetAtTime(0.055, a.currentTime, 0.9);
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
        noise(0.045, stepAlt ? 340 : 270, 0.046, 0, 2.2);
        tone(stepAlt ? 92 : 76, 0.04, 'triangle', 0.036);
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
      breath() { noise(0.36, 480, 0.055, 0, 2.2); },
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
        tone(720, 0.56, 'sawtooth', 0.19, 0, 130);
        tone(460, 0.62, 'square', 0.15, 0.04, 62);
        noise(0.52, 980, 0.21, 0, 0.7);
      },
      bloodMoon() {
        tone(96, 1.35, 'sawtooth', 0.15, 0, 42);
        tone(54, 1.5, 'sine', 0.22, 0.05, 32);
        noise(0.75, 220, 0.14, 0.08, 0.8);
      },
      dawn() {
        tone(392, 0.14, 'triangle', 0.08, 0);
        tone(494, 0.14, 'triangle', 0.08, 0.14);
        tone(587, 0.16, 'triangle', 0.08, 0.28);
        tone(784, 0.36, 'triangle', 0.09, 0.44);
      },
      phoneOpen() {
        tone(110, 0.055, 'sine', 0.09, 0, 82);
        tone(680, 0.05, 'sine', 0.05, 0.04, 960);
      },
      paperRustle() {
        noise(0.18, 1750, 0.085, 0, 1.3);
        noise(0.12, 2600, 0.05, 0.08, 1.8);
      },
      starChime(idx = 1) {
        const freqs = [587, 740, 880];
        const f = freqs[Math.max(0, Math.min(2, idx - 1))];
        tone(f, 0.14, 'triangle', 0.1, 0);
        tone(f * 1.5, 0.2, 'sine', 0.06, 0.06);
      },
    };
  })();

  // ============================================================
  // 2. SAVE / LOAD & PRELOAD WEBP ASSETS
  // ============================================================
  function loadProgress() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object') return null;
      const rawStars = (d.starsByNight && typeof d.starsByNight === 'object') ? d.starsByNight : {};
      const starsByNight = {};
      Object.keys(rawStars).forEach((k) => {
        const v = Number(rawStars[k]);
        if (v >= 1 && v <= 3) starsByNight[k] = Math.round(v);
      });
      return {
        maxUnlockedNight: Math.max(0, Math.min(4, Number(d.maxUnlockedNight) || 0)),
        currentNight: Math.max(0, Math.min(4, Number(d.currentNight) || 0)),
        starsByNight,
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

  function saveProgress(maxUnlocked, curNightIdx, earnedNightNum = null, earnedStars = 0) {
    try {
      const prev = loadProgress();
      const nextMax = Math.max(prev ? prev.maxUnlockedNight : 0, maxUnlocked);
      const starsByNight = Object.assign({}, prev && prev.starsByNight ? prev.starsByNight : {});
      if (earnedNightNum !== null && earnedStars >= 1) {
        const key = String(earnedNightNum);
        starsByNight[key] = Math.max(starsByNight[key] || 0, Math.min(3, Math.round(earnedStars)));
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        maxUnlockedNight: Math.max(0, Math.min(4, nextMax)),
        currentNight: Math.max(0, Math.min(4, curNightIdx)),
        starsByNight,
        inventory: state.inventory.slice(0, 10),
        missedWords: Array.from(state.missedWords),
        volume: Sfx.getVolume(),
        showPinyin: state.showPinyin,
        showFps: state.showFps,
        updatedAt: Date.now(),
      }));
    } catch (_) {}
  }

  function sliceTableDepthPatch(img) {
    if (!img || !img.naturalWidth || tableOverlayCanvas) return;
    const c = document.createElement('canvas');
    c.width = 140;
    c.height = 50;
    const g = c.getContext('2d');
    const sx = (250 / CW) * img.naturalWidth;
    const sy = (156 / CH) * img.naturalHeight;
    const sw = (140 / CW) * img.naturalWidth;
    const sh = (50 / CH) * img.naturalHeight;
    g.drawImage(img, sx, sy, sw, sh, 0, 0, 140, 50);
    tableOverlayCanvas = c;
  }

  function preloadAssets() {
    Object.keys(ASSET_URLS).forEach((k) => {
      if (assets[k]) return;
      const img = new Image();
      img.decoding = 'async';
      if (k === 'room') img.onload = () => sliceTableDepthPatch(img);
      img.src = ASSET_URLS[k];
      assets[k] = img;
    });
  }

  // ============================================================
  // 3. HIGH-SOUL JRPG / INDIE HORROR SPRITES (ANTI-BOXY, COLORED OUTLINE)
  // ============================================================
  function mkCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return { c, g };
  }

  function bakeGrainTile() {
    if (grainCanvas) return grainCanvas;
    const { c, g } = mkCanvas(128, 128);
    const id = g.createImageData(128, 128);
    const d = id.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = Math.random() > 0.5 ? 255 : 0;
      d[i] = v; d[i + 1] = v; d[i + 2] = v; d[i + 3] = 26;
    }
    g.putImageData(id, 0, 0);
    grainCanvas = c;
    return c;
  }

  function bakeSprites() {
    if (baked) return baked;

    // Slender, organic JRPG/Omori/Corpse Party 32x48 sprites — desaturated to harmonize with room-dorm404.webp
    function bakeChar(pal) {
      const dirs = ['down', 'up', 'left', 'right'];
      const out = {};
      dirs.forEach((dir) => {
        out[dir] = [0, 1, 2, 3].map((f) => {
          const { c, g } = mkCanvas(32, 48);
          const stepL = f === 1 ? -2 : (f === 3 ? 2 : 0);
          const stepR = f === 1 ? 2 : (f === 3 ? -2 : 0);
          const bob = (f === 1 || f === 3) ? -1 : 0;

          // Tapered legs & sneakers (no blocky thick borders!)
          const lyL = 33 + Math.min(0, stepL);
          const lyR = 33 + Math.min(0, stepR);
          g.fillStyle = pal.pantOut;
          g.fillRect(11, lyL, 4, 9); g.fillRect(17, lyR, 4, 9);
          g.fillStyle = pal.pantMid;
          g.fillRect(12, lyL, 2, 7); g.fillRect(18, lyR, 2, 7);
          g.fillStyle = pal.pantHi;
          g.fillRect(12, lyL, 1, 5); g.fillRect(18, lyR, 1, 5);
          // Rounded sneakers
          g.fillStyle = '#252630';
          g.fillRect(11, lyL + 7, 4, 2); g.fillRect(17, lyR + 7, 4, 2);
          g.fillStyle = '#8b92a1';
          g.fillRect(11, lyL + 9, 4, 1); g.fillRect(17, lyR + 9, 4, 1);

          // Tapered Dorm Hoodie / Jacket (rounded shoulders, 3-tone shading)
          g.fillStyle = pal.coatOut;
          g.fillRect(10, 20 + bob, 12, 14);
          g.fillRect(9, 22 + bob, 14, 11);
          g.fillStyle = pal.coatMid;
          g.fillRect(10, 21 + bob, 12, 12);
          g.fillStyle = pal.coatHi;
          g.fillRect(11, 21 + bob, 4, 10);
          g.fillStyle = pal.coatDark;
          g.fillRect(18, 22 + bob, 4, 11);
          g.fillRect(10, 31 + bob, 12, 2); // jacket hem shade
          if (dir === 'down') {
            g.fillStyle = pal.shirt;
            g.fillRect(14, 21 + bob, 4, 10);
            g.fillStyle = pal.coatDark;
            g.fillRect(13, 21 + bob, 1, 5); g.fillRect(18, 21 + bob, 1, 5);
          }

          // Slender swinging arms
          const armL = Math.round(stepR * 0.5);
          const armR = Math.round(stepL * 0.5);
          g.fillStyle = pal.coatOut;
          g.fillRect(8, 22 + bob + armL, 2, 9); g.fillRect(22, 22 + bob + armR, 2, 9);
          g.fillStyle = pal.coatHi;
          g.fillRect(8, 22 + bob + armL, 1, 7);
          g.fillStyle = pal.coatDark;
          g.fillRect(23, 22 + bob + armR, 1, 7);
          g.fillStyle = '#d9b091';
          g.fillRect(8, 30 + bob + armL, 2, 2); g.fillRect(22, 30 + bob + armR, 2, 2);

          // Neck
          g.fillStyle = '#bd8d6d';
          g.fillRect(14, 18 + bob, 4, 3);

          // Rounded Head & Tapered Chin (zero harsh square corners!)
          g.fillStyle = pal.hairOut;
          g.fillRect(11, 4 + bob, 10, 1);
          g.fillRect(10, 5 + bob, 12, 12);
          g.fillRect(9, 7 + bob, 14, 9);
          g.fillRect(11, 17 + bob, 10, 2);
          g.fillRect(12, 19 + bob, 8, 1);

          // Warm muted 3-tone skin
          g.fillStyle = '#e5be9e';
          g.fillRect(10, 9 + bob, 12, 8);
          g.fillRect(11, 17 + bob, 10, 2);
          g.fillStyle = '#cf9f7d';
          g.fillRect(11, 17 + bob, 10, 1);
          g.fillRect(20, 11 + bob, 2, 6);

          // Layered organic hair crown + bangs + sheen
          g.fillStyle = pal.hairMid;
          g.fillRect(11, 4 + bob, 10, 2);
          g.fillRect(10, 5 + bob, 12, 5);
          g.fillRect(9, 7 + bob, 14, 4);
          g.fillStyle = pal.hairHi;
          g.fillRect(12, 6 + bob, 4, 2);
          g.fillRect(18, 6 + bob, 2, 1);

          if (dir === 'up') {
            g.fillStyle = pal.hairMid;
            g.fillRect(10, 8 + bob, 12, 10);
            g.fillStyle = pal.hairOut;
            g.fillRect(11, 16 + bob, 10, 2);
            g.fillStyle = pal.hairHi;
            g.fillRect(12, 8 + bob, 5, 2);
          } else if (dir === 'left') {
            g.fillStyle = pal.hairMid;
            g.fillRect(14, 8 + bob, 8, 10);
            g.fillStyle = pal.hairOut;
            g.fillRect(10, 9 + bob, 4, 2);
            g.fillStyle = '#1b1e2b';
            g.fillRect(11, 13 + bob, 2, 3);
            g.fillStyle = '#eef2f6';
            g.fillRect(11, 13 + bob, 1, 1);
          } else if (dir === 'right') {
            g.fillStyle = pal.hairMid;
            g.fillRect(10, 8 + bob, 8, 10);
            g.fillStyle = pal.hairOut;
            g.fillRect(18, 9 + bob, 4, 2);
            g.fillStyle = '#1b1e2b';
            g.fillRect(19, 13 + bob, 2, 3);
            g.fillStyle = '#eef2f6';
            g.fillRect(20, 13 + bob, 1, 1);
          } else {
            // Wispy bangs + deep expressive eyes
            g.fillStyle = pal.hairMid;
            g.fillRect(10, 10 + bob, 2, 3);
            g.fillRect(20, 10 + bob, 2, 3);
            g.fillRect(14, 10 + bob, 2, 2);
            g.fillRect(17, 10 + bob, 1, 2);
            g.fillStyle = '#1b1e2b';
            g.fillRect(12, 13 + bob, 2, 3);
            g.fillRect(18, 13 + bob, 2, 3);
            g.fillStyle = '#eef2f6';
            g.fillRect(12, 13 + bob, 1, 1);
            g.fillRect(18, 13 + bob, 1, 1);
            if (pal.glasses) {
              g.fillStyle = '#b4c0cf';
              g.fillRect(11, 12 + bob, 4, 1);
              g.fillRect(17, 12 + bob, 4, 1);
              g.fillRect(15, 13 + bob, 2, 1);
            }
          }
          return c;
        });
      });
      return out;
    }

    // Tall grotesque zombie sprite (44x64)
    const { c: zc, g: zg } = mkCanvas(44, 64);
    const zsh = zg.createRadialGradient(22, 59, 3, 22, 59, 16);
    zsh.addColorStop(0, 'rgba(0,0,0,0.65)'); zsh.addColorStop(1, 'rgba(0,0,0,0)');
    zg.fillStyle = zsh; zg.fillRect(4, 52, 36, 12);
    zg.fillStyle = '#1a1f29'; zg.fillRect(14, 40, 5, 18); zg.fillRect(24, 40, 5, 18);
    zg.fillStyle = '#181c22'; zg.fillRect(11, 19, 22, 23);
    zg.fillStyle = '#334039'; zg.fillRect(12, 20, 20, 20);
    zg.fillStyle = '#7f1d1d'; zg.fillRect(18, 26, 7, 9);
    zg.fillStyle = '#4e6347'; zg.fillRect(4, 19, 7, 22); zg.fillRect(33, 19, 7, 22);
    zg.fillStyle = '#b91c1c'; zg.fillRect(5, 39, 2, 4); zg.fillRect(37, 39, 2, 4);
    zg.fillStyle = '#1b2419'; zg.fillRect(13, 4, 18, 16);
    zg.fillStyle = '#6c855e'; zg.fillRect(15, 6, 14, 12);
    zg.fillStyle = '#ef4444'; zg.fillRect(17, 10, 3, 2); zg.fillRect(24, 11, 3, 2);
    zg.fillStyle = '#3b070a'; zg.fillRect(18, 15, 7, 3);

    baked = {
      player: bakeChar({
        coatOut: '#212938', coatMid: '#3a4963', coatHi: '#526687', coatDark: '#2c384d',
        shirt: '#d7dce5', hairOut: '#1c1926', hairMid: '#2c293a', hairHi: '#4a455e',
        pantOut: '#1c1f2b', pantMid: '#2d3345', pantHi: '#40485e', glasses: true,
      }),
      xiaoming: bakeChar({
        coatOut: '#2e2238', coatMid: '#554166', coatHi: '#705885', coatDark: '#3f304d',
        shirt: '#e6dcc8', hairOut: '#241b18', hairMid: '#3d2d27', hairHi: '#5c463e',
        pantOut: '#1e1d29', pantMid: '#2e2d3d', pantHi: '#424057', glasses: false,
      }),
      ajie: bakeChar({
        coatOut: '#192b23', coatMid: '#2f5443', coatHi: '#42735d', coatDark: '#233f32',
        shirt: '#d6dbe0', hairOut: '#19181c', hairMid: '#2b292e', hairHi: '#47444c',
        pantOut: '#1d2226', pantMid: '#2f373d', pantHi: '#444f57', glasses: false,
      }),
      linhao: bakeChar({
        coatOut: '#242b1c', coatMid: '#414f31', coatHi: '#5a6e44', coatDark: '#303b24',
        shirt: '#9ca3af', hairOut: '#1c1512', hairMid: '#3b2a22', hairHi: '#573f33',
        pantOut: '#1c2026', pantMid: '#2e3540', pantHi: '#434d5c', glasses: true,
      }),
      zombie: zc,
    };
    return baked;
  }

  // ============================================================
  // 4. EXACT CALIBRATED COLLIDERS & INTERACTABLES FOR room-dorm404.webp
  // ============================================================
  function leftWallX(y) {
    const t = Math.max(0, Math.min(1, (y - 134) / 200));
    return 90 - t * 72;
  }
  function rightWallX(y) {
    const t = Math.max(0, Math.min(1, (y - 134) / 200));
    return 550 + t * 72;
  }

  const COLLIDERS = [
    { id: 'bedLeft', x: 84, y: 126, w: 112, h: 44 },
    { id: 'bedRight', x: 442, y: 126, w: 112, h: 44 },
    { id: 'locker', x: 48, y: 162, w: 52, h: 62 },
    { id: 'fridge', x: 40, y: 222, w: 42, h: 54 },
    { id: 'dispenser', x: 26, y: 270, w: 36, h: 48 },
    { id: 'bins', x: 66, y: 306, w: 52, h: 30 },
    { id: 'table', x: 252, y: 174, w: 136, h: 56 },
    { id: 'fan', x: 534, y: 208, w: 20, h: 16 },
    { id: 'supplyBox', x: 554, y: 228, w: 38, h: 32 },
    { id: 'shoeRack', x: 208, y: 310, w: 64, h: 26 },
  ];

  const INTERACTABLES = [
    {
      id: 'window', x: 242, y: 28, w: 156, h: 86, anchorX: 319, anchorY: 112, minNight: 1,
      standPoint: { x: 319, y: 148 },
      hoverPoly: [[241, 28], [398, 28], [398, 113], [379, 113], [377, 101], [262, 101], [259, 113], [241, 113]],
    },
    {
      id: 'locker', x: 47, y: 130, w: 52, h: 124, anchorX: 74, anchorY: 162, minNight: 1,
      standPoint: { x: 112, y: 204 },
      hoverPoly: [[47, 168], [66, 130], [94, 130], [98, 208], [79, 254], [49, 244]],
    },
    {
      id: 'fridge', x: 40, y: 218, w: 38, h: 66, anchorX: 62, anchorY: 222, minNight: 1,
      standPoint: { x: 96, y: 256 },
      hoverPoly: [[40, 240], [53, 218], [74, 218], [76, 270], [64, 283], [40, 276]],
    },
    {
      id: 'dispenser', x: 29, y: 240, w: 30, h: 84, anchorX: 46, anchorY: 242, minNight: 1,
      standPoint: { x: 76, y: 294 },
      hoverPoly: [[30, 264], [38, 240], [52, 240], [57, 264], [57, 316], [44, 324], [31, 318]],
    },
    {
      id: 'bins', x: 65, y: 294, w: 50, h: 46, anchorX: 90, anchorY: 296, minNight: 1,
      standPoint: { x: 128, y: 316 },
      hoverPoly: [[65, 308], [74, 294], [110, 294], [114, 326], [104, 340], [67, 338]],
    },
    {
      id: 'kettle', x: 259, y: 160, w: 24, h: 26, anchorX: 270, anchorY: 160, minNight: 1,
      standPoint: { x: 268, y: 162 },
      hoverPoly: [[262, 162], [276, 160], [281, 170], [279, 185], [262, 185], [259, 173]],
    },
    {
      id: 'radio', x: 350, y: 154, w: 32, h: 32, anchorX: 365, anchorY: 154, minNight: 2,
      standPoint: { x: 364, y: 162 },
      hoverPoly: [[351, 164], [356, 154], [379, 158], [380, 185], [352, 180]],
    },
    {
      id: 'inkstone', x: 308, y: 176, w: 32, h: 28, anchorX: 324, anchorY: 176, minNight: 5,
      standPoint: { x: 324, y: 244 },
      hoverPoly: [[308, 184], [318, 176], [336, 178], [340, 196], [326, 204], [310, 200]],
    },
    {
      id: 'phone', x: 362, y: 187, w: 22, h: 18, anchorX: 372, anchorY: 187, minNight: 1,
      standPoint: { x: 374, y: 244 },
      hoverPoly: [[363, 196], [373, 188], [381, 192], [371, 204]],
    },
    {
      id: 'switch', x: 572, y: 179, w: 14, h: 18, anchorX: 578, anchorY: 178, minNight: 1,
      standPoint: { x: 544, y: 192 },
      hoverPoly: [[573, 180], [583, 183], [584, 196], [574, 193]],
    },
    {
      id: 'rules', x: 586, y: 171, w: 18, h: 38, anchorX: 594, anchorY: 172, minNight: 1,
      standPoint: { x: 552, y: 204 },
      hoverPoly: [[588, 171], [602, 181], [599, 208], [586, 197]],
    },
    {
      id: 'supplyBox', x: 549, y: 211, w: 37, h: 52, anchorX: 568, anchorY: 214, minNight: 1,
      standPoint: { x: 530, y: 246 },
      hoverPoly: [[550, 224], [566, 211], [585, 222], [585, 258], [565, 263], [549, 250]],
    },
    {
      id: 'breaker', x: 592, y: 214, w: 26, h: 54, anchorX: 604, anchorY: 214, minNight: 1,
      standPoint: { x: 572, y: 274 },
      hoverPoly: [[593, 214], [617, 228], [618, 268], [594, 252]],
    },
    {
      id: 'generator', x: 118, y: 298, w: 38, h: 36, anchorX: 136, anchorY: 296, minNight: 4,
      standPoint: { x: 168, y: 310 },
      hoverPoly: [[118, 308], [126, 298], [150, 298], [156, 310], [154, 332], [120, 332]],
    },
    {
      id: 'coinCharm', x: 355, y: 286, w: 22, h: 40, anchorX: 366, anchorY: 284, minNight: 3,
      standPoint: { x: 374, y: 312 },
      hoverPoly: [[355, 286], [375, 286], [376, 326], [355, 326]],
    },
    {
      id: 'door', x: 288, y: 275, w: 64, h: 84, anchorX: 320, anchorY: 274, minNight: 1,
      standPoint: { x: 320, y: 316 },
      hoverPoly: [[288, 275], [352, 275], [352, 359], [288, 359]],
    },
  ];

  // ============================================================
  // 5. GAME STATE (WITH EVENT MUTEX + BREATHER + 5-NIGHT UNLOCKS)
  // ============================================================
  const keys = { w: false, a: false, s: false, d: false };
  const mouse = { x: CW / 2, y: CH / 2, active: false };

  const state = {
    open: false,
    story: null,
    phase: 'cutscene',
    paused: false,
    overlay: null,
    overlayClosing: false,
    cutsceneSec: 0,
    cutsceneFired: new Set(),
    nightIdx: 0,
    nightIntroTimer: 0,
    unlockSpotlight: null,
    dawnActive: false,
    dawnBlend: 0,
    nightQuizTotal: 0,
    nightQuizCorrect: 0,
    anyNpcExhausted: false,
    lastNightStars: 0,
    lastNightAcc: 100,
    timeSec: 0,
    timeScale: 1,
    showPinyin: true,
    showFps: false,
    // Hidden Dev Test Menu state (F9 / ?dev=1)
    devOpen: false,
    devGodMode: false,
    devSkipIntro: false,
    // Event Mutex Breather (12-15s calm window after ANY major event ends!)
    eventBreatherSec: 0,
    // Clean punchy impact feedback (0.35s shake + 4-corner crimson vignette)
    impactTimer: 0,
    impactVignette: 0,
    pendingImpactFn: null,
    // 4-Beat Cinematic 00:00 Blood Moon Eclipse
    preEclipseHush: false,
    bloodTriggered: false,
    eclipseTimer: 0,
    shockwaveR: 0,
    shockwaveAlpha: 0,
    chromaTimer: 0,
    eclipseEyeFired: false,
    eyeBlink: 0,
    nextBlinkIn: 7.0,
    fanAngle: 0,
    // 4 Core Survival Stats
    doorHp: 100,
    battery: 100,
    hunger: 100,
    air: 100,
    lockedDoorSec: 0,
    ventTimer: 0,
    batteryDeadTimer: 0,
    roomLightOn: true,
    flashlightOn: true,
    blackoutActive: false,
    darkDurationSec: 0,
    curtainClosed: false,
    curtainProgress: 0,
    repairCooldown: 0,
    dispenserCooldown: 0,
    // 5-Night Evolution Mechanics
    radioCooldown: 0,
    radioCtx: null,
    nextKnockForecast: null,
    coinCharmCooldown: 0,
    tranceWardSec: 0,
    tranceEvent: null,
    tranceWakeCtx: null,
    generatorCooldown: 0,
    generatorCtx: null,
    chainIntact: false,
    chainRepairCtx: null,
    talismanCount: 0,
    kettle: { active: false, timeLeft: 0, ready: false },
    fridgeStock: { noodle: 2, baozi: 2, water: 2, tea: 1 },
    fridgeLightAmt: 0,
    eyeSweep: { phase: 'idle', timer: 0, nextIn: 70, angle: 0, spotted: false },
    shadowLurker: null,
    windowShadow: { active: false, timer: 0 },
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
    hoverTarget: null,
    autoWalk: null,
    npcs: [],
    zombieAnim: null,
    doorOpenAmt: 0,
    doorShake: 0,
    screenShake: 0,
    screenFlash: 0,
    flashColor: '220,38,38',
    corridorShadow: { active: false, x: 294, dir: 1 },
    wechatFeed: [],
    wechatDelivered: new Set(),
    wechatUnread: 0,
    eventQueue: [],
    activeEvent: null,
    bossTriggered: false,
    bossCtx: null,
    roadmapTierId: 'hsk1',
    selectedMapNode: null,
    scavengeCtx: null,
    defenseCtx: null,
    repairCtx: null,
    npcCtx: null,
    toast: null,
    rewardClaimed: false,
    gameOverReason: '',
  };

  // ============================================================
  // 6. HELPERS, MUTEX & OBJECTIVE HINT
  // ============================================================
  function esc(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
    if (typeof window.__moyunSpeak === 'function') window.__moyunSpeak(text, null, { silentFail: true });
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
      (br.getStagesForLevel(lv) || []).forEach((st) => {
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

  function isMajorEventActive() {
    return Boolean(
      state.activeEvent ||
      state.eyeSweep.phase !== 'idle' ||
      state.blackoutActive ||
      state.windowShadow.active ||
      state.tranceEvent
    );
  }

  function startEventBreather() {
    state.eventBreatherSec = 12 + Math.random() * 3; // Mandatory 12-15s calm breather!
  }

  function addBossTalisman(sourceLabel) {
    if (state.nightIdx < 4 || state.talismanCount >= 3) return;
    state.talismanCount = Math.min(3, state.talismanCount + 1);
    if (state.talismanCount >= 3) {
      Sfx.ok();
      showToast(`🖋 Đủ 3/3 lá bùa trấn trạch (${sourceLabel})! Ra Nghiên Mực Chu Sa bàn giữa kích hoạt đại trận 门!`, 'ok', 5200);
    } else {
      showToast(`🖋 Nghiên Mực Chu Sa tích tụ: ${state.talismanCount}/3 lá bùa (${sourceLabel})!`, 'ok', 3600);
    }
  }

  function triggerBossRitual(fromInkstone = false) {
    const night = curNight();
    if (!night || !night.bossSeal) return;
    state.bossTriggered = true;
    state.activeEvent = { type: 'boss', timer: 0 };
    state.doorShake = 14;
    state.screenShake = 10;
    Sfx.slam(true);
    Sfx.screech();
    spawnDoorDust(22);
    // All 3 roommates cheer and split final support duties!
    npcSay('xiaoming', '我来封住窗户！加油！(Mình canh cửa sổ, cố lên!)', 6000);
    npcSay('ajie', '我顶住铁门！快写封印！(Mình giữ cửa sắt, mau viết ấn phong ấn!)', 6000);
    npcSay('linhao', '我锁死插销！大家一定能活下去！(Mình khóa chốt, cả 3 cùng trụ!)', 6000);
    if (fromInkstone) {
      showToast('🖋 Đại trận Chu Sa đã mở! Viết tự do 3 ấn phong ấn bằng trí nhớ!', 'ok', 5200);
      startBossSealBattle();
    } else {
      showToast('🩸 BOSS TRĂNG MÁU TÔNG CỬA!! Chạy ra Cửa 404 (hoặc Nghiên Chu Sa) viết 3 ấn phong ấn!', 'err', 6000);
    }
  }

  function computeObjectiveHint() {
    if (state.phase !== 'play') return '';
    const nightNum = state.nightIdx + 1;
    if (state.tranceEvent) {
      const tn = state.npcs.find((n) => n.id === state.tranceEvent.npcId);
      return `🌀 KHẨN CẤP (${Math.ceil(state.tranceEvent.timer)}s): ${tn ? tn.name : 'Bạn'} bị MÊ MẨN đòi mở cửa! Đánh thức hoặc dùng Bùa Đồng Tiền!`;
    }
    if (state.eyeSweep.phase !== 'idle') return '⚠ CẢNH BÁO: Tắt đèn trần, tắt đèn pin [F] & kéo rèm cửa sổ!';
    if (state.activeEvent && state.activeEvent.type === 'boss') return '🩸 BOSS TÔNG CỬA · Chạy ra Cửa 404 vẽ bùa phong ấn 门!';
    if (state.activeEvent && state.activeEvent.type === 'slam') return '⚔ Zombie đang đập cửa · Chạy ra Cửa 404 giải Hệ Thống!';
    if (state.blackoutActive) return '⚡ Mất điện · Bật đèn pin [F] gạt Cầu dao tường phải!';
    if (state.windowShadow.active && !state.curtainClosed) return '👁 Bóng đen ngoài cửa sổ · Chạy lại kéo rèm trong 10s!';
    if (state.activeEvent && state.activeEvent.type === 'knock') {
      if (state.activeEvent.knock && state.activeEvent.knock.isHaoArrival) {
        return '🚪 Lâm Hạo (P.403) đang gõ cửa xin trú nhờ · Ra soi mắt thần!';
      }
      return '🚪 Có tiếng gõ cửa · Ra Cửa 404 soi mắt thần!';
    }
    if (state.shadowLurker) return '🔦 Bóng Đen trong góc tối · Rọi đèn pin [F] 2.5s để đốt tan!';
    if (nightNum >= 5 && state.talismanCount >= 3 && !state.bossTriggered) {
      return '🖋 Đủ 3/3 bùa trấn trạch! Chạy ra Nghiên Mực Chu Sa bàn giữa kích hoạt phong ấn 门!';
    }
    if (state.kettle.ready) return '🍜 Mì ly chín rồi · Ra bàn giữa ăn ngay (+28% Đói)';
    if (state.hunger < 30) return '🍜 Bụng đói · Mở Tủ lạnh bên trái ăn hoặc đun mì ly';
    if (state.air < 40) return '🌬 Phòng ngột ngạt · Canh hành lang êm hé cửa thông gió';
    if (state.battery < 25) {
      return nightNum >= 4 && state.generatorCooldown <= 0
        ? '🔋 Pin yếu · Quay Máy Phát Điện góc trái dưới (+22% Pin) hoặc dùng [E]!'
        : '🔋 Pin yếu · Tắt bớt đèn hoặc dùng Pin dự phòng [E]';
    }
    if (!state.bloodTriggered) {
      if (nightNum === 2) return '📻 Mở khóa mới: Đài Radio bàn giữa · Chờ tin Lâm Hạo (P.403) trên WeChat [Q]';
      if (nightNum === 3) return '🪙 Mở khóa mới: Bùa Đồng Tiền cạnh cửa 404 · Cảnh giác NPC bị Mê Mẩn!';
      if (nightNum === 4) return '⚡⛓ Mở khóa mới: Máy Phát Điện (góc trái dưới) & Dây Xích An Toàn trên cửa 404';
      if (nightNum === 5) return `🖋 Nghiên Mực Chu Sa bàn giữa (${state.talismanCount}/3 bùa) · Chuẩn bị trận cuối!`;
      return '🌙 Chuẩn bị trước 00:00 · Đọc Quy Tắc [R] & WeChat [Q]';
    }
    if (nightNum === 5) return `🖋 Tích bùa Nghiên Chu Sa (${state.talismanCount}/3): đẩy quái / Radio / cứu NPC / học nhanh`;
    if (nightNum === 4 && !state.chainIntact) return '⛓ Dây Xích An Toàn đã đứt · Ra Cửa 404 sửa lại khi hành lang yên tĩnh!';
    return '🩸 Sống sót đến 05:00 · Lắng nghe tiếng gõ cửa & giữ Pin';
  }

  function spawnDoorDust(count = 10) {
    for (let i = 0; i < count; i++) {
      state.dust.push({
        x: 290 + Math.random() * 60, y: 326 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 28, vy: -14 - Math.random() * 18,
        life: 0.55 + Math.random() * 0.45, size: Math.random() < 0.5 ? 2 : 3,
      });
    }
  }

  function npcSay(npcId, msg, durMs = 4500) {
    const npc = state.npcs.find((n) => n.id === npcId);
    if (npc && !npc.exhausted) { npc.bubble = msg; npc.bubbleUntil = performance.now() + durMs; }
  }

  function getCoverMetrics() {
    if (!canvas) return { scale: 1, offX: 0, offY: 0, w: CW, h: CH };
    const r = canvas.getBoundingClientRect();
    const scale = Math.max(r.width / CW, r.height / CH);
    return { rect: r, scale, offX: (r.width - CW * scale) / 2, offY: (r.height - CH * scale) / 2, w: r.width, h: r.height };
  }

  function clientToCanvas(clientX, clientY) {
    const m = getCoverMetrics();
    if (!m.rect) return { x: CW / 2, y: CH / 2 };
    return { x: (clientX - m.rect.left - m.offX) / m.scale, y: (clientY - m.rect.top - m.offY) / m.scale };
  }

  function canvasToViewportPx(cx, cy) {
    const m = getCoverMetrics();
    return { x: cx * m.scale + m.offX, y: cy * m.scale + m.offY };
  }

  function lerp(a, b, t) { return a + (b - a) * Math.max(0, Math.min(1, t)); }

  // ============================================================
  // 7. EVENT SCHEDULER, ROOMMATES (2->3 NPC) & NIGHT LIFECYCLE
  // ============================================================
  function buildNightEvents(night) {
    const events = [];
    const knocks = shuffle(night.knocks || []);
    let kCursor = 0;
    const nextKnock = () => (knocks.length ? knocks[kCursor++ % knocks.length] : null);

    // Night 2 Special Early Event (~23:19 = 32s): Lâm Hạo from room 403 arrives asking for shelter!
    if (night.night === 2) {
      events.push({
        atSec: 32,
        type: 'knock',
        knock: {
          speaker: 'Lâm Hạo (Phòng 403)',
          zh: '你好！我叫林浩，是403室的中国大学生，请问可以开门吗？',
          py: 'Nǐ hǎo! Wǒ jiào Lín Hào, shì 403 shì de Zhōngguó dàxuéshēng, qǐngwèn kěyǐ kāimén ma?',
          vi: 'Xin chào! Mình tên Lâm Hạo, là sinh viên đại học Trung Quốc phòng 403, xin hỏi mở cửa được không?',
          isZombie: false,
          isHaoArrival: true,
          reason: 'Xưng rõ tên 叫林浩 và danh tính 中国大学生 — chính là Lâm Hạo phòng 403!',
        },
        fired: false,
      });
    }

    const targetCount = Math.min(9, 6 + night.night);
    const endWindow = night.bossSeal ? BOSS_TIME_SEC - 20 : NIGHT_DURATION_SEC - 24;
    const startWindow = MIDNIGHT_SEC + 16;
    const span = Math.max(120, endWindow - startWindow);
    const step = span / targetCount;

    for (let i = 0; i < targetCount; i++) {
      const jitter = (Math.random() - 0.35) * Math.min(12, step * 0.25);
      const t = Math.round(startWindow + i * step + jitter);
      const roll = Math.random();
      let type = 'knock';
      if (i === 1) type = 'knock';
      else if (i === 2 && night.night >= 3) type = 'trance';
      else if (i === 2 && night.night === 2) type = 'blackout';
      else if (i === 3) type = 'windowShadow';
      else if (i === 5 && night.night >= 3 && Math.random() < 0.72) type = 'trance';
      else if (i === 4 || i === targetCount - 1) type = 'slam';
      else if (roll < 0.18) type = 'blackout';
      else if (roll < 0.32) type = 'windowShadow';
      else if (roll < 0.54) type = 'slam';
      else type = 'knock';

      events.push({
        atSec: Math.max(MIDNIGHT_SEC + 14, Math.min(endWindow, t)),
        type, knock: type === 'knock' ? nextKnock() : null, fired: false,
      });
    }
    events.sort((a, b) => a.atSec - b.atSec);
    return events;
  }

  function makeLinHaoNpc(startAtDoor = false) {
    const defs = (state.story && state.story.roommates) || [];
    const lhDef = defs.find((d) => d.id === 'linhao') || {
      id: 'linhao', name: 'Lâm Hạo', zhName: '林浩',
      zh: '你好！我叫林浩，谢谢你们收留我！门和电闸交给我修吧！',
      py: 'Nǐ hǎo! Wǒ jiào Lín Hào, xièxie nǐmen shōuliú wǒ! Mén hé diànzhá jiāo gěi wǒ xiū ba!',
      vi: 'Chào bạn! Mình tên Lâm Hạo, cảm ơn các bạn cho trú nhờ! Cửa và cầu dao để mình sửa!',
      hint: 'Đài Radio trên bàn giữa có thể dự báo lượt gõ cửa tiếp theo là người thật hay quái vật!',
      orderLabel: '🔧 Ra lệnh canh sửa cửa & cầu dao (+20% HP)',
    };
    return {
      id: 'linhao', name: lhDef.name, zhName: lhDef.zhName || '林浩', def: lhDef, spriteKey: 'linhao',
      portraitUrl: ASSET_URLS.portraitHao,
      x: startAtDoor ? 320 : 210, y: startAtDoor ? 316 : 162,
      homeX: 210, homeY: 162, patrolX: 468, patrolY: 256,
      targetX: 210, targetY: 162,
      wanderTimer: 5.0, dir: 'down', walkFrame: 0, hunger: 95, exhausted: false, order: 'none', helpCd: 0, bubble: '', bubbleUntil: 0,
    };
  }

  function addLinHaoNpc() {
    if (state.npcs.some((n) => n.id === 'linhao')) return;
    state.npcs.push(makeLinHaoNpc(true));
    npcSay('linhao', '谢谢你们开门！我叫林浩，403室撑不住了！(Cảm ơn đã cho vào!)', 5200);
  }

  function createBuiltInRoommates(nightIdx = 0) {
    const defs = (state.story && state.story.roommates) || [];
    const xmDef = defs[0] || { id: 'xiaoming', name: 'Tiểu Minh', zhName: '小明', zh: '你好！', py: 'Nǐ hǎo!', vi: 'Chào bạn!', hint: 'Tắt đèn khi Con Mắt quét!', orderLabel: '🪟 Canh & kéo rèm cửa sổ' };
    const ajDef = defs[1] || { id: 'ajie', name: 'A Kiệt', zhName: '阿杰', zh: '没关系！', py: 'Méi guānxi!', vi: 'Không sao đâu!', hint: 'Nhớ ăn đồ trong tủ lạnh!', orderLabel: '🛡 Ra giữ cửa (-35% sát thương)' };
    const list = [
      {
        id: 'xiaoming', name: xmDef.name, zhName: xmDef.zhName || '小明', def: xmDef, spriteKey: 'xiaoming',
        portraitUrl: ASSET_URLS.portraitMinh,
        x: 426, y: 158, homeX: 426, homeY: 158, patrolX: 396, patrolY: 148, targetX: 426, targetY: 158,
        wanderTimer: 4.5, dir: 'left', walkFrame: 0, hunger: 100, exhausted: false, order: 'none', helpCd: 0, bubble: '', bubbleUntil: 0,
      },
      {
        id: 'ajie', name: ajDef.name, zhName: ajDef.zhName || '阿杰', def: ajDef, spriteKey: 'ajie',
        portraitUrl: ASSET_URLS.portraitKiet,
        x: 142, y: 244, homeX: 142, homeY: 244, patrolX: 212, patrolY: 256, targetX: 142, targetY: 244,
        wanderTimer: 5.5, dir: 'right', walkFrame: 0, hunger: 100, exhausted: false, order: 'none', helpCd: 0, bubble: '', bubbleUntil: 0,
      },
    ];
    // Night 3, 4, 5 (including direct jump from Title Screen): Lâm Hạo is already in Dorm 404!
    if (nightIdx >= 2) list.push(makeLinHaoNpc(false));
    return list;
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

  function clearDawnTimers() {
    if (dawnModalTimer) { clearTimeout(dawnModalTimer); dawnModalTimer = 0; }
    dawnStarTimers.forEach((id) => clearTimeout(id));
    dawnStarTimers = [];
  }

  function spawnFloatText(text, color = '#bbf7d0') {
    if (!rootEl) return;
    const el = document.createElement('div');
    el.className = 'rpg-float-gain';
    el.textContent = text;
    if (color) el.style.color = color;
    rootEl.appendChild(el);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 1100);
  }

  function showTitleScreen() {
    teardownBossWriter();
    clearDawnTimers();
    if (overlayCloseTimer) { clearTimeout(overlayCloseTimer); overlayCloseTimer = 0; }
    state.bossCtx = null;
    state.impactTimer = 0;
    state.impactVignette = 0;
    state.pendingImpactFn = null;
    state.dawnActive = false;
    state.dawnBlend = 0;
    state.autoWalk = null;
    state.hoverTarget = null;
    state.selectedMapNode = null;
    state.phase = 'title';
    state.paused = false;
    state.overlay = null;
    state.overlayClosing = false;
    state.timeSec = 120;
    state.bloodTriggered = true;
    state.eclipseTimer = 4.0;
    state.curtainClosed = false;
    state.curtainProgress = 0;
    const saved = loadProgress();
    const previewIdx = saved ? saved.maxUnlockedNight : 0;
    state.npcs = createBuiltInRoommates(previewIdx);
    Sfx.setAmbient('blood');
    renderShell();
    renderOverlayDom();
    requestAnimationFrame(() => {
      const curNode = rootEl && rootEl.querySelector('.rpg-smap-medallion.is-current');
      if (curNode && typeof curNode.scrollIntoView === 'function') {
        curNode.scrollIntoView({ block: 'center', behavior: 'smooth' });
      }
    });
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

  function enterPlayFromIntro() {
    if (state.phase !== 'nightIntro') return;
    const nightNum = state.nightIdx + 1;
    const night = curNight();
    state.phase = 'play';
    state.nightIntroTimer = 0;
    const spotMap = { 2: ['radio'], 3: ['coinCharm'], 4: ['generator', 'door'], 5: ['inkstone'] };
    state.unlockSpotlight = spotMap[nightNum] ? { ids: spotMap[nightNum], timer: 2.5 } : null;
    renderShell();
    npcSay('xiaoming', nightNum >= 3 ? '窗玻璃裂得更厉害了…小心红眼催眠！(Cẩn thận Trăng Máu thôi miên!)' : 'Trăng ngoài cửa sổ lạ lắm... nhớ đọc Quy Tắc [R]!', 4800);
    npcSay('ajie', nightNum === 2 ? '中间桌上的收音机能用了！(Đài Radio trên bàn giữa dùng được rồi!)' : 'Tủ lạnh bên trái có đồ ăn, đói thì nấu mì ly 方便面!', 4800);
    if (nightNum >= 3) npcSay('linhao', nightNum >= 4 ? '门上装了铁链，左边角落有手摇发电机！(Có xích cửa & máy sạc quay tay!)' : '门边挂了铜钱符，有人发呆就快用！(Bùa đồng tiền cạnh cửa cứu Mê Mẩn!)', 5200);
    const introMsg = nightNum === 2
      ? `📻 Đêm 2 mở khóa: Đài Radio Dò Sóng (bàn giữa) & sắp có Lâm Hạo (P.403) tới gõ cửa!`
      : nightNum === 3
        ? `🪙 Đêm 3 mở khóa: Bùa Đồng Tiền (cạnh cửa 404) — cảnh giác sự kiện NPC Mê Mẩn!`
        : nightNum === 4
          ? `⚡⛓ Đêm 4 mở khóa: Máy Phát Điện Quay Tay (góc trái dưới) & Dây Xích An Toàn trên cửa 404!`
          : nightNum === 5
            ? `🖋 Đêm Cuối mở khóa: Nghiên Mực Chu Sa (bàn giữa) — tích đủ 3/3 bùa trấn trạch để phong ấn 门!`
            : `🌙 ${night.title} — Quản lý Cửa · Pin · Đói · Không khí đến 05:00!`;
    showToast(introMsg, '', 5200);
  }

  function beginNight(idx, skipCurtain = false) {
    teardownBossWriter();
    clearDawnTimers();
    if (overlayCloseTimer) { clearTimeout(overlayCloseTimer); overlayCloseTimer = 0; }
    activeWriter = null;
    state.nightIdx = Math.max(0, Math.min(state.story.nights.length - 1, idx));
    const nightNum = state.nightIdx + 1;
    state.phase = skipCurtain ? 'play' : 'nightIntro';
    state.nightIntroTimer = skipCurtain ? 0 : 1.5;
    state.unlockSpotlight = null;
    state.dawnActive = false;
    state.dawnBlend = 0;
    state.nightQuizTotal = 0;
    state.nightQuizCorrect = 0;
    state.anyNpcExhausted = false;
    state.lastNightStars = 0;
    state.lastNightAcc = 100;
    state.paused = false;
    state.overlay = null;
    state.overlayClosing = false;
    state.selectedMapNode = null;
    state.timeSec = 0;
    state.eventBreatherSec = 0;
    state.impactTimer = 0;
    state.impactVignette = 0;
    state.pendingImpactFn = null;
    state.preEclipseHush = false;
    state.bloodTriggered = false;
    state.eclipseTimer = 0;
    state.shockwaveR = 0;
    state.shockwaveAlpha = 0;
    state.chromaTimer = 0;
    state.eclipseEyeFired = false;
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
    state.repairCooldown = 0;
    state.dispenserCooldown = 0;
    // Reset 5-Night Progression states (auto-unlocked properly even when jumping straight from Title!)
    state.radioCooldown = 0;
    state.radioCtx = null;
    state.nextKnockForecast = null;
    state.coinCharmCooldown = 0;
    state.tranceWardSec = 0;
    state.tranceEvent = null;
    state.tranceWakeCtx = null;
    state.generatorCooldown = 0;
    state.generatorCtx = null;
    state.chainIntact = nightNum >= 4;
    state.chainRepairCtx = null;
    state.talismanCount = 0;
    state.kettle = { active: false, timeLeft: 0, ready: false };
    state.fridgeStock = { noodle: nightNum >= 3 ? 3 : 2, baozi: 2, water: 2, tea: 1 };
    state.fridgeLightAmt = 0;
    state.eyeSweep = { phase: 'idle', timer: 0, nextIn: 68 + Math.random() * 22, angle: 0, spotted: false };
    state.shadowLurker = null;
    state.windowShadow = { active: false, timer: 0 };
    state.bloodDrops = [];
    const rainCount = nightNum >= 4 ? 44 : 24;
    state.rain = Array.from({ length: rainCount }, () => ({ x: Math.random(), y: Math.random(), spd: 0.45 + Math.random() * 0.65 }));
    state.dust = [];
    state.sparks = [];
    state.smoke = [];
    state.spotsDone = new Set();
    state.npcs = createBuiltInRoommates(state.nightIdx);
    state.zombieAnim = null;
    state.doorOpenAmt = 0;
    state.doorShake = 0;
    state.screenShake = 0;
    state.screenFlash = 0;
    state.corridorShadow = { active: false, x: 294, dir: 1 };
    state.wechatFeed = [];
    state.wechatDelivered = new Set();
    state.wechatUnread = 0;
    state.activeEvent = null;
    state.bossTriggered = false;
    state.bossCtx = null;
    state.scavengeCtx = null;
    state.defenseCtx = null;
    state.repairCtx = null;
    state.npcCtx = null;
    state.gameOverReason = '';
    state.autoWalk = null;
    state.hoverTarget = null;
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
    if (skipCurtain) {
      const spotMap = { 2: ['radio'], 3: ['coinCharm'], 4: ['generator', 'door'], 5: ['inkstone'] };
      state.unlockSpotlight = spotMap[nightNum] ? { ids: spotMap[nightNum], timer: 2.5 } : null;
      showToast(`🌙 ${night.title} — Quản lý Cửa · Pin · Đói · Không khí đến 05:00!`, '', 4000);
    }
  }

  function triggerGameOver(reason) {
    if (state.phase === 'gameover' || state.phase === 'victory') return;
    if (state.devGodMode) {
      state.doorHp = 100; state.battery = 100; state.hunger = 100; state.air = 100; state.batteryDeadTimer = 0;
      showToast('🛡 [DEV] God Mode đã chặn Game Over!', 'ok', 2600);
      updateHudDom();
      return;
    }
    teardownBossWriter();
    clearDawnTimers();
    if (overlayCloseTimer) { clearTimeout(overlayCloseTimer); overlayCloseTimer = 0; }
    state.bossCtx = null;
    state.impactTimer = 0;
    state.pendingImpactFn = null;
    state.autoWalk = null;
    state.overlay = null;
    state.overlayClosing = false;
    state.activeEvent = null;
    state.gameOverReason = reason;
    state.phase = 'gameover';
    state.doorOpenAmt = 1;
    state.impactVignette = 0.95;
    state.screenShake = 16;
    state.zombieAnim = { x: 320, y: 332, targetY: state.player.y + 12, timer: 1.5, fatal: true };
    Sfx.slam(true);
    renderOverlayDom();
    updateHudDom();
  }

  function triggerCleanImpact(shakeAmt, onDone) {
    state.impactTimer = 0.35;
    state.impactVignette = 0.92;
    state.screenShake = Math.max(state.screenShake, shakeAmt);
    state.pendingImpactFn = onDone || null;
    Sfx.slam(true);
  }

  function finishNight() {
    if (state.phase === 'nightDone' || state.phase === 'victory' || state.dawnActive) return;
    teardownBossWriter();
    clearDawnTimers();
    if (overlayCloseTimer) { clearTimeout(overlayCloseTimer); overlayCloseTimer = 0; }
    state.bossCtx = null;
    state.overlay = null;
    state.overlayClosing = false;
    state.activeEvent = null;
    state.autoWalk = null;
    const isLast = state.nightIdx >= state.story.nights.length - 1;
    const nightNum = state.nightIdx + 1;
    const acc = state.nightQuizTotal > 0 ? (state.nightQuizCorrect / state.nightQuizTotal) : 1;
    let stars = 1;
    if (state.doorHp >= 85 && acc >= 0.90 && !state.anyNpcExhausted) stars = 3;
    else if (state.doorHp >= 65 && acc >= 0.75) stars = 2;
    state.lastNightStars = stars;
    state.lastNightAcc = Math.round(acc * 100);

    Sfx.setAmbient('off');
    Sfx.dawn();
    state.dawnActive = true;
    state.dawnBlend = 0;

    if (isLast) {
      saveProgress(state.story.nights.length - 1, state.story.nights.length - 1, nightNum, stars);
      if (!state.rewardClaimed && window.__moyunBridge && window.__moyunBridge.awardCredits) {
        state.rewardClaimed = true;
        window.__moyunBridge.awardCredits(state.story.rewardSc || 50);
      }
    } else {
      saveProgress(state.nightIdx + 1, state.nightIdx + 1, nightNum, stars);
    }
    renderOverlayDom();
    updateHudDom();

    // 0.85s warm dawn wash across Canvas before opening summary modal with sequential star cascade!
    dawnModalTimer = setTimeout(() => {
      dawnModalTimer = 0;
      if (!state.open) return;
      state.phase = isLast ? 'victory' : 'nightDone';
      renderOverlayDom();
      updateHudDom();
      for (let sIdx = 1; sIdx <= stars; sIdx++) {
        const tid = setTimeout(() => {
          const el = document.getElementById(`rpg-dawn-star-${sIdx}`);
          if (el) el.classList.add('lit');
          Sfx.starChime(sIdx);
        }, 280 + (sIdx - 1) * 340);
        dawnStarTimers.push(tid);
      }
    }, 850);
  }

  // ============================================================
  // 8. QUIZZES, SYSTEM LOCK, FRIDGE & KETTLE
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
    if (overlayCloseTimer) { clearTimeout(overlayCloseTimer); overlayCloseTimer = 0; }
    keys.w = keys.a = keys.s = keys.d = false;
    state.autoWalk = null;
    state.overlayClosing = false;
    state.overlay = name;
    if (name === 'wechat') Sfx.phoneOpen();
    else if (name === 'rules') Sfx.paperRustle();
    renderOverlayDom();
    updateHudDom();
  }

  function closeOverlay(immediate = false) {
    if (state.overlay === 'defense' || state.overlay === 'boss') return;
    if (state.overlay === 'pause') state.paused = false;
    if (immediate || !state.overlay) {
      if (overlayCloseTimer) { clearTimeout(overlayCloseTimer); overlayCloseTimer = 0; }
      state.overlay = null;
      state.overlayClosing = false;
      renderOverlayDom();
      updateHudDom();
      return;
    }
    if (state.overlayClosing) return;
    if (state.overlay === 'rules') Sfx.paperRustle();
    state.overlayClosing = true;
    const layer = document.getElementById('rpg-overlay-layer');
    if (layer) {
      layer.classList.remove('is-open');
      layer.classList.add('is-closing');
    }
    if (overlayCloseTimer) clearTimeout(overlayCloseTimer);
    overlayCloseTimer = setTimeout(() => {
      overlayCloseTimer = 0;
      state.overlay = null;
      state.overlayClosing = false;
      renderOverlayDom();
      updateHudDom();
    }, 240);
  }

  function startScavenge(spotId) {
    const rewardMap = { locker: 'lock', supplyBox: 'battery', bins: 'tea' };
    const lblMap = { locker: 'Tủ sắt', supplyBox: 'Thùng mì dự trữ', bins: 'Hộp đồ góc trái' };
    if (state.spotsDone.has(spotId)) { showToast(`Bạn đã lục ${lblMap[spotId] || spotId} rồi.`, '', 2200); return; }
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

  function pickSpecificLessonWord(lessonNums, preferMissed = false) {
    const pool = getLessonWords(state.story.hskLevel || 1, lessonNums);
    const base = pool.length ? pool : state.tonightWords;
    if (!base.length) return null;
    if (preferMissed) {
      const missed = base.filter((w) => state.missedWords.has(w.word));
      if (missed.length) return shuffle(missed)[0];
    }
    return shuffle(base)[0];
  }

  function startDoorRepair() {
    if (state.doorHp >= 99) { showToast('🚪 Cửa sắt 404 hiện nguyên vẹn 100%.', '', 2200); return; }
    if (state.repairCooldown > 0) { showToast(`🔧 Chờ ${Math.ceil(state.repairCooldown)}s nữa mới gia cố chốt cửa tiếp.`, '', 2400); return; }
    const picked = pickQuizWords(2);
    if (!picked.length) return;
    state.repairCtx = { queue: picked.map((t) => buildVocabQuestion(t)), qIdx: 0, locked: false, feedback: null };
    openOverlay('repair');
  }

  function startRadioScan() {
    if (state.blackoutActive) { showToast('⚡ Đang mất điện! Đóng lại Cầu dao trước khi bật Radio!', 'err', 2600); return; }
    if (state.radioCooldown > 0) { showToast(`📻 Đài Radio đang nạp tụ — chờ ${Math.ceil(state.radioCooldown)}s nữa!`, '', 2400); return; }
    const target = pickSpecificLessonWord([2], false);
    if (!target) return;
    state.radioCtx = { q: buildVocabQuestion(target), locked: false, feedback: null, result: null };
    Sfx.switchClick();
    openOverlay('radio');
  }

  function useCoinCharm() {
    if (state.coinCharmCooldown > 0) { showToast(`🪙 Bùa Đồng Tiền đang hồi năng lượng — chờ ${Math.ceil(state.coinCharmCooldown)}s!`, '', 2400); return; }
    state.coinCharmCooldown = 30;
    Sfx.ok();
    if (state.tranceEvent) {
      const tn = state.npcs.find((n) => n.id === state.tranceEvent.npcId);
      state.tranceEvent = null;
      state.tranceWardSec = 25;
      startEventBreather();
      if (tn) npcSay(tn.id, '啊…谢谢你！刚才红眼在催眠我！(Cảm ơn đã đánh thức mình!)', 4500);
      showToast(`🪙 Bùa Đồng Tiền phát sáng! Đã đánh thức ${tn ? tn.name : 'bạn cùng phòng'} khỏi thôi miên!`, 'ok', 4200);
      addBossTalisman('dùng Bùa Đồng Tiền cứu bạn');
    } else {
      state.tranceWardSec = 25;
      showToast('🪙 Quét Bùa Đồng Tiền: Cả phòng đều tỉnh táo! (Chống thôi miên 25s)', 'ok', 3400);
    }
    updateHudDom();
  }

  function startTranceWake(npc) {
    const target = pickSpecificLessonWord([3], false);
    if (!target) return;
    state.tranceWakeCtx = { npc, q: buildVocabQuestion(target), locked: false, feedback: null };
    openOverlay('tranceWake');
    if (state.tranceEvent && state.tranceEvent.line) speak(state.tranceEvent.line.zh);
  }

  function startGeneratorCrank() {
    if (state.generatorCooldown > 0) { showToast(`⚡ Máy Phát Điện đang nóng cuộn dây — chờ ${Math.ceil(state.generatorCooldown)}s!`, '', 2400); return; }
    const target = pickSpecificLessonWord([1, 2, 3], true);
    if (!target) return;
    state.generatorCtx = { q: buildVocabQuestion(target), locked: false, feedback: null };
    Sfx.switchClick();
    openOverlay('generator');
  }

  function startChainRepair() {
    if (state.chainIntact) { showToast('⛓ Dây Xích An Toàn trên cửa 404 vẫn đang nguyên vẹn!', '', 2200); return; }
    const target = pickSpecificLessonWord([1, 2, 3], true);
    if (!target) return;
    state.chainRepairCtx = { q: buildVocabQuestion(target), locked: false, feedback: null };
    openOverlay('chainRepair');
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
    const maxTime = state.hunger < 25 ? 9.0 : 11.0;
    const picked = pickQuizWords(finalCount);
    state.defenseCtx = {
      queue: picked.map((t) => buildVocabQuestion(t)),
      qIdx: 0, locked: false, timeLeft: maxTime, maxTime,
      feedback: lockNote ? { type: 'ok', text: lockNote } : null,
    };
    tickSfxAcc = 0;
    openOverlay('defense');
  }

  function consumeFood(foodId, fromFridge = true, cookHot = false) {
    const f = foodInfo(foodId);
    if (!f) return;
    if (fromFridge) {
      if ((state.fridgeStock[foodId] || 0) <= 0) { showToast('Tủ lạnh đã hết món này — chờ tiếp tế ngoài cửa!', 'err', 2600); return; }
      state.fridgeStock[foodId] -= 1;
    }
    if (foodId === 'noodle' && !cookHot && fromFridge) {
      state.inventory.push('noodle');
      Sfx.pickup();
      showToast('🍜 Đã lấy Mì ly (方便面) — đem ra Ấm đun bàn giữa nấu 8s (+28% Đói)!', 'ok', 3600);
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
    spawnFloatText(`${f.icon} +${hGain}% Đói${extra ? ' · ' + extra : ''}`, '#fde68a');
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
    else if (mode === 'radio') { ctxObj = state.radioCtx; q = ctxObj && ctxObj.q; }
    else if (mode === 'tranceWake') { ctxObj = state.tranceWakeCtx; q = ctxObj && ctxObj.q; }
    else if (mode === 'generator') { ctxObj = state.generatorCtx; q = ctxObj && ctxObj.q; }
    else if (mode === 'chainRepair') { ctxObj = state.chainRepairCtx; q = ctxObj && ctxObj.q; }

    if (!ctxObj || !q || ctxObj.locked) return;
    ctxObj.locked = true;
    const ok = wordPicked === q.target.word;
    state.nightQuizTotal += 1;
    if (ok) state.nightQuizCorrect += 1;
    speak(q.target.word);

    if (ok) { btn.classList.add('is-ok'); Sfx.ok(); }
    else {
      btn.classList.add('is-err');
      Sfx.wrong();
      state.missedWords.add(q.target.word);
      state.battery = Math.max(0, state.battery - 13);
      state.screenFlash = 0.4;
      state.flashColor = '239,68,68';
      state.screenShake = 6;
      if (mode === 'defense') state.doorHp = Math.max(0, state.doorHp - 8);
      const batWrap = document.getElementById('rpg-stat-bat');
      if (batWrap) { batWrap.classList.remove('bat-shake'); void batWrap.offsetWidth; batWrap.classList.add('bat-shake'); }
      updateHudDom();
    }

    if (quizPickTimer) clearTimeout(quizPickTimer);
    quizPickTimer = setTimeout(() => {
      quizPickTimer = 0;
      if (!state.open || state.phase !== 'play') return;
      if (state.doorHp <= 0) { triggerGameOver('Cửa sắt Phòng 404 đã vỡ toang!'); return; }
      if (!ok) {
        ctxObj.locked = false;
        ctxObj.feedback = { type: 'err', text: `⚡ Sai rồi (-13% Pin)! Đáp án là ${q.target.word} (${q.target.pinyin}).` };
        renderOverlayDom();
        return;
      }

      if (mode === 'radio') {
        state.radioCooldown = 40;
        const upcoming = state.eventQueue.find((ev) => !ev.fired && ev.type === 'knock' && ev.knock);
        if (upcoming && upcoming.knock) {
          const isZ = Boolean(upcoming.knock.isZombie);
          const fc = {
            isZombie: isZ,
            label: isZ
              ? '⚠ TÍN HIỆU NHIỄU ĐỎ: Lượt gõ cửa tiếp theo là QUÁI VẬT GIẢ DẠNG!'
              : (upcoming.knock.isHaoArrival ? '✓ TÍN HIỆU TRONG: Lâm Hạo (P.403) sắp tới gõ cửa xin trú nhờ!' : '✓ TÍN HIỆU TRONG: Lượt gõ cửa tiếp theo là NGƯỜI THẬT mang tiếp tế!'),
          };
          state.nextKnockForecast = fc;
          showToast(`📻 ${fc.label}`, isZ ? 'err' : 'ok', 5000);
        } else {
          const night = curNight();
          const hints = (night && night.radioHints) || ['Nghe kỹ câu tiếng Trung qua mắt thần trước khi mở cửa!'];
          const tip = hints[Math.floor(Math.random() * hints.length)];
          showToast(`📻 Bắt được tần số ẩn: ${tip}`, 'ok', 5200);
        }
        addBossTalisman('dò sóng Đài Radio');
        state.radioCtx = null;
        state.overlay = null;
        renderOverlayDom();
        updateHudDom();
        return;
      }

      if (mode === 'tranceWake') {
        const npc = ctxObj.npc;
        state.tranceEvent = null;
        state.tranceWardSec = 20;
        startEventBreather();
        if (npc) npcSay(npc.id, '谢谢你叫醒我！差点把门打开了！(Cảm ơn đã gọi mình tỉnh lại!)', 4500);
        showToast(`✓ Đã đánh thức ${npc ? npc.name : 'bạn cùng phòng'} khỏi Trăng Máu thôi miên!`, 'ok', 4000);
        addBossTalisman('đánh thức bạn khỏi Mê Mẩn');
        state.tranceWakeCtx = null;
        state.overlay = null;
        renderOverlayDom();
        updateHudDom();
        return;
      }

      if (mode === 'generator') {
        state.generatorCooldown = 45;
        state.battery = Math.min(100, state.battery + 22);
        state.batteryDeadTimer = 0;
        Sfx.pickup();
        let noiseMsg = '';
        if (state.bloodTriggered) {
          const nextK = state.eventQueue.find((ev) => !ev.fired && (ev.type === 'knock' || ev.type === 'slam'));
          if (nextK) nextK.atSec = Math.max(state.timeSec + 10, nextK.atSec - 14);
          noiseMsg = ' (⚠ Tiếng máy rè rè làm lượt gõ cửa tiếp theo đến sớm hơn!)';
        }
        showToast(`⚡ Quay Máy Phát Điện thành công: +22% Pin!${noiseMsg}`, 'ok', 4400);
        state.generatorCtx = null;
        state.overlay = null;
        renderOverlayDom();
        updateHudDom();
        return;
      }

      if (mode === 'chainRepair') {
        state.chainIntact = true;
        Sfx.lockClick();
        showToast('⛓ Đã móc lại Dây Xích An Toàn cửa 404 (đỡ đòn mở nhầm kế tiếp)!', 'ok', 3600);
        state.chainRepairCtx = null;
        state.overlay = null;
        renderOverlayDom();
        updateHudDom();
        return;
      }

      if (mode === 'npc') {
        const npc = ctxObj.npc;
        npc.helpCd = 50;
        const isHao = npc.id === 'linhao';
        const hpGain = isHao ? 20 : 15;
        if (!isHao && state.battery <= state.doorHp) {
          state.battery = Math.min(100, state.battery + 18);
          showToast(`🤝 ${npc.name} chia sẻ +18% Pin & gợi ý Quy Tắc!`, 'ok', 3600);
        } else {
          state.doorHp = Math.min(100, state.doorHp + hpGain);
          showToast(`🤝 ${npc.name} gia cố cửa giúp bạn (+${hpGain}% HP cửa)!`, 'ok', 3600);
        }
        addBossTalisman(`học nhanh cùng ${npc.name}`);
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
        showToast(`✓ Tìm thấy ${it.icon} ${it.name} (${it.zh}) — bấm [E] mở Kho!`, 'ok', 3600);
        renderOverlayDom();
        updateHudDom();
      } else if (mode === 'repair') {
        state.doorHp = Math.min(100, state.doorHp + 18);
        state.repairCooldown = 45;
        state.repairCtx = null;
        state.overlay = null;
        Sfx.lockClick();
        showToast('🔧 Gia cố chốt cửa thành công (+18% HP cửa)!', 'ok', 3400);
        renderOverlayDom();
        updateHudDom();
      } else {
        // Successfully repelled Zombie -> trigger mandatory 12-15s breather!
        state.defenseCtx = null;
        state.overlay = null;
        state.activeEvent = null;
        state.doorShake = 0;
        startEventBreather();
        addBossTalisman('đẩy lùi Zombie');
        showToast('🛡 Đẩy lùi Zombie thành công! Cửa đã yên tĩnh trở lại.', 'ok', 3600);
        renderOverlayDom();
        updateHudDom();
      }
    }, ok ? 380 : 680);
  }

  // ============================================================
  // 9. DOOR DECISIONS (NEUTRAL PEEPHOLE -> 0.35s CLEAN IMPACT + SAFETY CHAIN)
  // ============================================================
  function handleDoorDecision(action) {
    if (!state.activeEvent || state.activeEvent.type !== 'knock') return;
    const k = state.activeEvent.knock;
    if (!k) return;
    state.nextKnockForecast = null;

    if (action === 'open') {
      if (!k.isZombie) {
        state.overlay = null;
        state.activeEvent = null;
        state.doorOpenAmt = 1;
        state.lockedDoorSec = 0;
        state.air = Math.min(100, state.air + 35);
        state.doorHp = Math.min(100, state.doorHp + 8);
        startEventBreather();
        Sfx.pickup();
        if (k.isHaoArrival) {
          addLinHaoNpc();
          state.battery = Math.min(100, state.battery + 15);
          state.fridgeStock.baozi += 1;
          showToast('🧑 Lâm Hạo (林浩, P.403) đã vào phòng! Hỗ trợ sửa cửa +20% HP (lưu ý ăn nhanh hơn chút)!', 'ok', 5200);
        } else {
          state.battery = Math.min(100, state.battery + 25);
          state.fridgeStock.noodle += 1;
          state.fridgeStock.baozi += 1;
          state.fridgeStock.water += 1;
          npcSay('ajie', '太好了！有补给了！(Có đồ tiếp tế mới vào tủ lạnh rồi!)', 4500);
          showToast(`📦 Người thật (${k.reason})! +25% Pin & tiếp tế vào Tủ lạnh!`, 'ok', 4800);
        }
        renderOverlayDom();
        updateHudDom();
      } else {
        // MISTAKENLY OPENED FOR ZOMBIE -> Clean 0.35s impact shake + crimson corner vignette + heavy slam -> System Lock!
        const chainSaved = Boolean(state.chainIntact);
        if (chainSaved) state.chainIntact = false;
        const dmg = chainSaved ? 14 : 28;
        state.doorHp = Math.max(0, state.doorHp - dmg);
        state.doorOpenAmt = chainSaved ? 0.45 : 1;
        state.overlay = null;
        state.overlayClosing = false;
        spawnDoorDust(22);
        npcSay('ajie', chainSaved ? '铁链挡住了第一下！(Dây xích đỡ đòn đầu rồi!)' : '快挡住门！那是僵尸！(Mau chặn cửa!)', 4200);
        renderOverlayDom();
        updateHudDom();
        if (state.doorHp <= 0) {
          triggerCleanImpact(18, () => triggerGameOver(`Mở nhầm cửa cho Zombie! ${k.reason}`));
          return;
        }
        state.activeEvent = { type: 'slam', timer: 0, reason: k.reason };
        triggerCleanImpact(chainSaved ? 12 : 16, () => {
          if (!state.open || state.phase !== 'play') return;
          if (chainSaved) {
            showToast(`⛓ DÂY XÍCH ĐỠ ĐÒN ĐẦU! ${k.reason} (-14% HP cửa, giảm 1 câu) — Giải Hệ Thống ngay!`, 'err', 4600);
            startSystemLockDefense(1);
          } else {
            showToast(`⚠ MỞ NHẦM ZOMBIE! ${k.reason} (-28% HP cửa) — Giải Hệ Thống ngay!`, 'err', 4500);
            startSystemLockDefense(2);
          }
        });
      }
    } else {
      state.overlay = null;
      if (k.isZombie) {
        state.activeEvent = { type: 'slam', timer: 0 };
        Sfx.slam(false);
        spawnDoorDust(14);
        npcSay('ajie', '我来帮你顶住门！(Để mình phụ giữ cửa!)', 4200);
        showToast(`🛡 Chuẩn xác! Kẻ giả dạng (${k.reason}) — Giải khóa Hệ Thống để đẩy lùi!`, 'ok', 3600);
        startSystemLockDefense(2);
      } else {
        state.activeEvent = null;
        state.battery = Math.max(0, state.battery - 8);
        startEventBreather();
        Sfx.wrong();
        showToast(`Chặn nhầm người thật (${k.reason}). Mất 8% Pin & lỡ tiếp tế!`, 'err', 4200);
        renderOverlayDom();
        updateHudDom();
      }
    }
  }

  function teardownBossWriter() {
    if (bossHintTimer) { clearTimeout(bossHintTimer); bossHintTimer = 0; }
    if (bossNextTimer) { clearTimeout(bossNextTimer); bossNextTimer = 0; }
    if (activeWriter && typeof activeWriter.cancelQuiz === 'function') {
      try { activeWriter.cancelQuiz(); } catch (_) {}
    }
    activeWriter = null;
    const box = document.getElementById('rpg-boss-writer');
    if (box) box.innerHTML = '';
  }

  function loadBossCharData(charStr, onComplete) {
    const enc = encodeURIComponent(charStr);
    const u1 = `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${enc}.json`;
    const u2 = `https://unpkg.com/hanzi-writer-data@2.0/${enc}.json`;
    return fetch(u1)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('cdn1'))))
      .catch(() => fetch(u2).then((r) => (r.ok ? r.json() : Promise.reject(new Error('cdn2')))))
      .then((data) => {
        if (typeof onComplete === 'function') onComplete(data);
        return data;
      });
  }

  function buildBossSealQueue() {
    const night = curNight();
    const sealCfg = (night && night.bossSeal) || {};
    const finalChar = sealCfg.finalChar || sealCfg.char || '门';
    const finalEntry = {
      char: finalChar,
      pinyin: sealCfg.pinyin || 'mén',
      vi: sealCfg.vi || 'Cửa — Phong ấn cánh cửa Phòng 404',
    };
    const needTotal = Math.max(1, Number(sealCfg.sealCount) || 3);
    const needPrefix = Math.max(0, needTotal - 1);

    // Gather single-char HSK words from episode vocabulary (3-10 strokes)
    const rawPool = [];
    const seen = new Set([finalChar]);
    const pushIfValid = (w, py, vi) => {
      if (!w || w.length !== 1 || seen.has(w)) return;
      const sc = BOSS_STROKE_COUNTS[w];
      if (typeof sc === 'number' && (sc < 3 || sc > 10)) return;
      seen.add(w);
      rawPool.push({ char: w, pinyin: py || '', vi: vi || '' });
    };

    const lessons = (state.story && state.story.lessons) || [1, 2, 3];
    const epWords = getLessonWords((state.story && state.story.hskLevel) || 1, lessons);
    epWords.forEach((item) => pushIfValid(item.word, item.pinyin, item.vi));

    // Prioritize missedWords first, then shuffled remaining valid single-char HSK words
    const missedSingles = shuffle(rawPool.filter((x) => state.missedWords.has(x.char)));
    const otherSingles = shuffle(rawPool.filter((x) => !state.missedWords.has(x.char)));
    const ordered = [...missedSingles, ...otherSingles];

    // Fill from safe fallback if episode pool ever has fewer than needPrefix chars
    BOSS_SAFE_FALLBACK.forEach((fb) => {
      if (!seen.has(fb.char)) {
        seen.add(fb.char);
        ordered.push({ ...fb });
      }
    });

    const queue = [...ordered.slice(0, needPrefix), finalEntry];
    const usedInQueue = new Set(queue.map((q) => q.char));
    const backupQueue = BOSS_SAFE_FALLBACK.filter((fb) => !usedInQueue.has(fb.char)).map((fb) => ({ ...fb }));
    return { queue, backupQueue, secPerChar: Number(sealCfg.secPerChar) || 30 };
  }

  function startBossSealBattle() {
    const built = buildBossSealQueue();
    state.bossCtx = {
      queue: built.queue,
      backupQueue: built.backupQueue,
      idx: 0,
      timeLeft: built.secPerChar,
      maxTime: built.secPerChar,
      hintCd: 0,
      hintFlashActive: false,
      mistakeMsg: '',
      mistakeOk: false,
      advancing: false,
    };
    tickSfxAcc = 0;
    openOverlay('boss');
    mountBossWriter(true);
  }

  function triggerBossDefeat(reason) {
    teardownBossWriter();
    state.bossCtx = null;
    state.overlay = null;
    state.overlayClosing = false;
    state.doorOpenAmt = 1;
    spawnDoorDust(24);
    renderOverlayDom();
    triggerCleanImpact(18, () => triggerGameOver(reason));
  }

  function completeCurrentBossSeal() {
    const bctx = state.bossCtx;
    if (!bctx || bctx.advancing) return;
    bctx.advancing = true;
    const item = bctx.queue[bctx.idx];
    if (item) speak(item.char);
    Sfx.ok();

    const box = document.getElementById('rpg-boss-writer');
    if (box) box.classList.add('is-sealed');
    const noteEl = document.getElementById('rpg-boss-note');
    if (noteEl) {
      noteEl.className = 'rpg-boss-note ok';
      noteEl.textContent = `✓ Ấn phong ấn ${bctx.idx + 1}/${bctx.queue.length} đã khắc xong!`;
    }

    if (bossNextTimer) clearTimeout(bossNextTimer);
    bossNextTimer = setTimeout(() => {
      bossNextTimer = 0;
      if (!state.open || state.phase !== 'play' || !state.bossCtx) return;
      bctx.idx += 1;
      bctx.advancing = false;
      if (bctx.idx < bctx.queue.length) {
        bctx.timeLeft = bctx.maxTime;
        bctx.mistakeMsg = '';
        bctx.mistakeOk = false;
        bctx.hintFlashActive = false;
        renderOverlayDom();
        mountBossWriter(true);
      } else {
        // 3/3 COMPLETE -> Crimson-Gold Shockwave + Dawn Victory (+50 SC)!
        teardownBossWriter();
        state.bossCtx = null;
        state.doorHp = 100;
        state.shockwaveR = 16;
        state.shockwaveAlpha = 0.92;
        state.screenFlash = 0.72;
        state.flashColor = '239,68,68';
        showToast('🧧 ĐẠI TRẬN CHU SA 3/3 HOÀN TẤT! Vết nứt đã khép — Bình minh 05:00 đang lên!', 'ok', 4800);
        finishNight();
      }
    }, 620);
  }

  function triggerBossHintFlash() {
    const bctx = state.bossCtx;
    if (!bctx || bctx.advancing || bctx.hintCd > 0 || bctx.hintFlashActive || !activeWriter) return;
    const talIdx = state.inventory.indexOf('talisman');
    if (talIdx !== -1) {
      state.inventory.splice(talIdx, 1);
      showToast('🧧 Đã đốt 1 Bùa chu sa — Lóe nét phong ấn trong 1 giây!', 'ok', 2200);
    } else if (state.battery >= 15) {
      if (!state.devGodMode) state.battery = Math.max(0, state.battery - 12);
      showToast('✨ Đổi -12% Pin — Lóe nét phong ấn trong 1 giây!', '', 2200);
    } else {
      if (!state.devGodMode) state.doorHp = Math.max(1, state.doorHp - 12);
      showToast('✨ Pin thấp — Đổi -12% HP cửa để Lóe nét 1 giây!', 'err', 2200);
    }
    bctx.hintCd = 5.0;
    bctx.hintFlashActive = true;
    Sfx.pickup();
    updateHudDom();

    const box = document.getElementById('rpg-boss-writer');
    if (box) box.classList.add('is-flash-hint');
    try {
      if (typeof activeWriter.showOutline === 'function') activeWriter.showOutline({ duration: 100 });
    } catch (_) {}

    if (bossHintTimer) clearTimeout(bossHintTimer);
    bossHintTimer = setTimeout(() => {
      bossHintTimer = 0;
      if (activeWriter && typeof activeWriter.hideOutline === 'function') {
        try { activeWriter.hideOutline({ duration: 140 }); } catch (_) {}
      }
      const bEl = document.getElementById('rpg-boss-writer');
      if (bEl) bEl.classList.remove('is-flash-hint');
      if (state.bossCtx) state.bossCtx.hintFlashActive = false;
    }, 1000);
  }

  function mountBossWriter(autoSpeak = false) {
    teardownBossWriter();
    const bctx = state.bossCtx;
    const box = document.getElementById('rpg-boss-writer');
    if (!box || !bctx) return;
    const item = bctx.queue[bctx.idx];
    if (!item) return;

    box.classList.remove('is-mistake', 'is-flash-hint', 'is-sealed');
    if (autoSpeak) speak(item.char);

    if (typeof window.HanziWriter === 'undefined') {
      box.innerHTML = `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="boss-fallback">🧧 Khắc ấn (Offline)</button>`;
      return;
    }

    try {
      const myChar = item.char;
      activeWriter = window.HanziWriter.create(box, myChar, {
        width: 216,
        height: 216,
        padding: 14,
        showOutline: false,
        showCharacter: false,
        showHintAfterMisses: false,
        highlightOnComplete: true,
        drawingColor: '#b91c1c',
        strokeColor: '#991b1b',
        outlineColor: 'rgba(185, 28, 28, 0.32)',
        drawingWidth: 16,
        leniency: 1.2,
        charDataLoader: loadBossCharData,
        onLoadCharDataError: () => {
          if (!state.bossCtx || state.overlay !== 'boss') return;
          const nextSafe = state.bossCtx.backupQueue.shift();
          if (nextSafe) {
            state.bossCtx.queue[state.bossCtx.idx] = nextSafe;
            renderOverlayDom();
            mountBossWriter(true);
          } else {
            const bEl = document.getElementById('rpg-boss-writer');
            if (bEl) bEl.innerHTML = `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="boss-fallback">🧧 Khắc ấn dự phòng</button>`;
          }
        },
      });

      activeWriter.quiz({
        leniency: 1.2,
        showHintAfterMisses: false,
        highlightOnComplete: true,
        onMistake: () => {
          if (!state.bossCtx || state.bossCtx.advancing) return;
          Sfx.wrong();
          if (!state.devGodMode) state.doorHp = Math.max(0, state.doorHp - 6);
          state.screenShake = 8;
          state.impactVignette = Math.max(state.impactVignette, 0.55);
          spawnDoorDust(10);
          state.bossCtx.mistakeMsg = '⚠ Sai nét / thứ tự nét! (-6% HP cửa)';
          state.bossCtx.mistakeOk = false;

          const bEl = document.getElementById('rpg-boss-writer');
          if (bEl) { bEl.classList.remove('is-mistake'); void bEl.offsetWidth; bEl.classList.add('is-mistake'); }
          const noteEl = document.getElementById('rpg-boss-note');
          if (noteEl) { noteEl.className = 'rpg-boss-note'; noteEl.textContent = state.bossCtx.mistakeMsg; }
          updateHudDom();
          if (state.doorHp <= 0) {
            triggerBossDefeat('Viết sai quá nhiều nét — Boss Trăng Máu đã tông vỡ cánh cửa Phòng 404!');
          }
        },
        onComplete: () => {
          completeCurrentBossSeal();
        },
      });
    } catch (_) {
      box.innerHTML = `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="boss-fallback">🧧 Khắc ấn (Dự phòng)</button>`;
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
      spawnFloatText('🔋 +30% Pin', '#86efac');
      showToast('🔋 Đã dùng Pin dự phòng (+30% Pin)!', 'ok', 3000);
    } else if (itemId === 'tea') {
      state.inventory.splice(idx, 1);
      state.hunger = Math.min(100, state.hunger + 12);
      state.doorHp = Math.min(100, state.doorHp + 20);
      Sfx.pickup();
      spawnFloatText('🍵 +12% Đói · +20% HP Cửa', '#fde68a');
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
  // 10. INTERACT WITH ROOM OBJECTS & ROOMMATES
  // ============================================================
  function interactWithTarget(tgt) {
    if (state.phase !== 'play' || state.paused || state.overlay || !tgt) return;

    if (tgt.id === 'window') {
      Sfx.curtain();
      state.curtainClosed = !state.curtainClosed;
      if (state.curtainClosed && state.windowShadow.active) {
        state.windowShadow.active = false;
        state.windowShadow.timer = 0;
        startEventBreather();
        showToast('🪟 Đã kéo rèm kịp lúc! Bóng đen đã biến mất.', 'ok', 3200);
      } else {
        showToast(state.curtainClosed ? '🪟 Đã KÉO RÈM che cửa sổ.' : '🪟 Đã MỞ RÈM cửa sổ.', '', 2200);
      }
      return;
    }
    if (tgt.id === 'fridge') {
      if (state.blackoutActive && !state.flashlightOn) { showToast('⚡ Đang mất điện! Bật đèn pin [F] mới soi được tủ lạnh!', 'err', 2600); return; }
      Sfx.fridgeOpen();
      openOverlay('fridge');
      return;
    }
    if (tgt.id === 'dispenser') {
      if (state.dispenserCooldown > 0) {
        showToast(`💧 Bình lọc nước đang đun/lọc lại (chờ ${Math.ceil(state.dispenserCooldown)}s)…`, '', 2000);
        return;
      }
      state.dispenserCooldown = 25;
      state.air = Math.min(100, state.air + 10);
      state.hunger = Math.min(100, state.hunger + 6);
      Sfx.pickup();
      spawnFloatText('💧 +10% Không khí · +6% Đói', '#7dd3fc');
      showToast('💧 Uống 1 cốc nước lọc từ bình (+10% Không khí, +6% Đói)!', 'ok', 3000);
      updateHudDom();
      return;
    }
    if (tgt.id === 'kettle') {
      if (state.blackoutActive) { showToast('⚡ Đang cúp điện! Đóng lại Cầu dao ở tường phải trước!', 'err', 2800); return; }
      if (state.kettle.ready) { state.kettle.ready = false; consumeFood('noodle', false, true); return; }
      if (state.kettle.active) { showToast(`🫖 Đang nấu mì ly 方便面 (còn ${Math.ceil(state.kettle.timeLeft)}s)…`, '', 2000); return; }
      const invIdx = state.inventory.indexOf('noodle');
      if (invIdx !== -1) state.inventory.splice(invIdx, 1);
      else if ((state.fridgeStock.noodle || 0) > 0) state.fridgeStock.noodle -= 1;
      else { showToast('🍜 Hết Mì ly (方便面) rồi! Chờ tiếp tế ngoài cửa nhé.', 'err', 2600); return; }
      state.kettle = { active: true, timeLeft: 8.0, ready: false };
      Sfx.switchClick(); Sfx.boilBubble();
      showToast('🫖 Đã bật Ấm đun siêu tốc nấu Mì ly (8s) — quay lại ăn khi chín!', 'ok', 3400);
      updateHudDom();
      return;
    }
    if (tgt.id === 'phone') { state.wechatUnread = 0; openOverlay('wechat'); return; }
    if (tgt.id === 'radio') { startRadioScan(); return; }
    if (tgt.id === 'coinCharm') { useCoinCharm(); return; }
    if (tgt.id === 'generator') { startGeneratorCrank(); return; }
    if (tgt.id === 'inkstone') {
      if (state.talismanCount >= 3) {
        triggerBossRitual(true);
      } else {
        Sfx.switchClick();
        openOverlay('inkstone');
      }
      return;
    }
    if (tgt.id === 'switch') {
      if (state.battery <= 0) { showToast('⚡ Pin 0%!', 'err', 2400); return; }
      if (state.blackoutActive) { showToast('⚡ Đang cúp điện tổng! Gạt Cầu dao ngay phía dưới!', 'err', 3000); return; }
      Sfx.switchClick();
      state.roomLightOn = !state.roomLightOn;
      showToast(state.roomLightOn ? '💡 Đã BẬT đèn trần.' : '🌙 Đã TẮT đèn trần (tiết kiệm Pin & né Mắt Đỏ).', '', 2400);
      updateHudDom();
      return;
    }
    if (tgt.id === 'breaker') {
      if (state.battery <= 0) { showToast('⚡ Pin 0%!', 'err', 2400); return; }
      Sfx.switchClick();
      if (state.blackoutActive) {
        state.blackoutActive = false;
        state.roomLightOn = true;
        startEventBreather();
        showToast('⚡ Đã đóng lại Cầu dao điện! Phòng sáng trở lại.', 'ok', 3000);
      } else showToast('⚡ Hộp cầu dao đang hoạt động ổn định.', '', 2200);
      updateHudDom();
      return;
    }
    if (tgt.id === 'rules') { openOverlay('rules'); return; }
    if (tgt.id === 'locker' || tgt.id === 'supplyBox' || tgt.id === 'bins') { startScavenge(tgt.id); return; }
    if (tgt.id === 'npc' && typeof tgt.npcIdx === 'number') {
      const npc = state.npcs[tgt.npcIdx];
      if (!npc) return;
      if (state.tranceEvent && state.tranceEvent.npcId === npc.id) {
        startTranceWake(npc);
        return;
      }
      state.npcCtx = { npcIdx: tgt.npcIdx, npc, mode: 'menu', q: null, locked: false, feedback: null };
      openOverlay('npc');
      if (!npc.exhausted && npc.def && npc.def.zh) speak(npc.def.zh);
      return;
    }
    if (tgt.id === 'door') {
      if (state.battery <= 0) { showToast('⚡ Pin 0% — không thể thao tác cửa!', 'err', 2400); return; }
      if (state.ventTimer > 0) {
        state.ventTimer = 0; state.doorOpenAmt = 0; Sfx.lockClick();
        showToast('🔒 Đã đóng sập cửa sắt an toàn!', 'ok', 2200);
        return;
      }
      if (!state.activeEvent) { openOverlay('doorAction'); return; }
      if (state.activeEvent.type === 'knock') {
        openOverlay('peephole');
        if (state.activeEvent.knock) speak(state.activeEvent.knock.zh);
        return;
      }
      if (state.activeEvent.type === 'slam') { startSystemLockDefense(state.nightIdx >= 3 ? 3 : 2); return; }
      if (state.activeEvent.type === 'boss') {
        startBossSealBattle();
      }
    }
  }

  // ============================================================
  // 11. SMART-PAUSE + EVENT-MUTEX UNLOCKED-FPS SIMULATION
  // ============================================================
  function rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function pointInPolygon(px, py, poly) {
    if (!poly || poly.length < 3) return false;
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0], yi = poly[i][1];
      const xj = poly[j][0], yj = poly[j][1];
      const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / ((yj - yi) || 1e-6) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function distPointToSegment(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return Math.hypot(px - ax, py - ay);
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function hitPolygon(px, py, poly, pad = 4) {
    if (!poly || poly.length < 3) return false;
    if (pointInPolygon(px, py, poly)) return true;
    if (pad <= 0) return false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      if (distPointToSegment(px, py, poly[j][0], poly[j][1], poly[i][0], poly[i][1]) <= pad) return true;
    }
    return false;
  }

  function isPointWalkable(x, y) {
    const hw = 9, hh = 6;
    if (y < 138 + hh || y > 332 - hh) return false;
    const minX = leftWallX(y) + hw + 2;
    const maxX = rightWallX(y) - hw - 2;
    if (x < minX || x > maxX) return false;
    for (const c of COLLIDERS) {
      if (rectOverlap(x - hw, y - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) return false;
    }
    return true;
  }

  // Lightweight 32 x 18 grid A* pathfinder (navigates smoothly around Center Table & beds/lockers)
  const GRID_COLS = 32;
  const GRID_ROWS = 18;
  const CELL_W = CW / GRID_COLS; // 20px
  const CELL_H = CH / GRID_ROWS; // 20px

  function cellCenter(gx, gy) {
    return { x: gx * CELL_W + CELL_W * 0.5, y: gy * CELL_H + CELL_H * 0.5 };
  }

  function nearestWalkableCell(x, y) {
    const baseX = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / CELL_W)));
    const baseY = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / CELL_H)));
    const cc = cellCenter(baseX, baseY);
    if (isPointWalkable(cc.x, cc.y)) return { gx: baseX, gy: baseY };
    let best = null;
    let bestD = Infinity;
    for (let r = 1; r <= 6; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const gx = baseX + dx, gy = baseY + dy;
          if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) continue;
          const pt = cellCenter(gx, gy);
          if (!isPointWalkable(pt.x, pt.y)) continue;
          const d = Math.hypot(pt.x - x, pt.y - y);
          if (d < bestD) { bestD = d; best = { gx, gy }; }
        }
      }
      if (best) return best;
    }
    return { gx: baseX, gy: baseY };
  }

  function findPathAStar(sx, sy, gxRaw, gyRaw) {
    const start = nearestWalkableCell(sx, sy);
    const goal = nearestWalkableCell(gxRaw, gyRaw);
    const key = (x, y) => y * GRID_COLS + x;
    const total = GRID_COLS * GRID_ROWS;
    const gScore = new Float32Array(total).fill(Infinity);
    const fScore = new Float32Array(total).fill(Infinity);
    const cameFrom = new Int16Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const startK = key(start.gx, start.gy);
    const goalK = key(goal.gx, goal.gy);

    gScore[startK] = 0;
    fScore[startK] = Math.hypot(goal.gx - start.gx, goal.gy - start.gy);
    const open = [startK];
    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, 1.414], [-1, 1, 1.414], [1, -1, 1.414], [-1, -1, 1.414],
    ];

    let found = false;
    while (open.length) {
      let bestI = 0;
      for (let i = 1; i < open.length; i++) {
        if (fScore[open[i]] < fScore[open[bestI]]) bestI = i;
      }
      const cur = open.splice(bestI, 1)[0];
      if (cur === goalK) { found = true; break; }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % GRID_COLS;
      const cy = Math.floor(cur / GRID_COLS);

      for (const [dx, dy, cost] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) continue;
        const nk = key(nx, ny);
        if (closed[nk]) continue;
        const pt = cellCenter(nx, ny);
        if (!isPointWalkable(pt.x, pt.y)) continue;
        // Prevent corner clipping diagonally around center table/furniture
        if (dx !== 0 && dy !== 0) {
          const pA = cellCenter(cx + dx, cy);
          const pB = cellCenter(cx, cy + dy);
          if (!isPointWalkable(pA.x, pA.y) || !isPointWalkable(pB.x, pB.y)) continue;
        }
        const tentG = gScore[cur] + cost;
        if (tentG < gScore[nk]) {
          cameFrom[nk] = cur;
          gScore[nk] = tentG;
          fScore[nk] = tentG + Math.hypot(goal.gx - nx, goal.gy - ny);
          if (!open.includes(nk)) open.push(nk);
        }
      }
    }

    const waypoints = [];
    if (found) {
      let cur = goalK;
      while (cur !== -1 && cur !== startK) {
        waypoints.push(cellCenter(cur % GRID_COLS, Math.floor(cur / GRID_COLS)));
        cur = cameFrom[cur];
      }
      waypoints.reverse();
    }
    const finalPt = isPointWalkable(gxRaw, gyRaw) ? { x: gxRaw, y: gyRaw } : cellCenter(goal.gx, goal.gy);
    if (waypoints.length) waypoints[waypoints.length - 1] = finalPt;
    else waypoints.push(finalPt);
    return waypoints;
  }

  function startAutoWalkTo(gx, gy, target = null) {
    const path = findPathAStar(state.player.x, state.player.y, gx, gy);
    if (!path.length) return;
    const endPt = path[path.length - 1];
    state.autoWalk = {
      path,
      target,
      ripple: { x: endPt.x, y: endPt.y, t: 0 },
    };
  }

  function tryMovePlayer(dx, dy) {
    const p = state.player;
    const hw = 9, hh = 6;
    let ny = Math.max(138 + hh, Math.min(332 - hh, p.y + dy));
    let minX = leftWallX(ny) + hw + 2;
    let maxX = rightWallX(ny) - hw - 2;
    let nx = Math.max(minX, Math.min(maxX, p.x + dx));
    for (const c of COLLIDERS) {
      if (rectOverlap(nx - hw, p.y - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) nx = p.x;
    }
    for (const c of COLLIDERS) {
      if (rectOverlap(nx - hw, ny - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) ny = p.y;
    }
    minX = leftWallX(ny) + hw + 2;
    maxX = rightWallX(ny) - hw - 2;
    p.x = Math.max(minX, Math.min(maxX, nx));
    p.y = ny;
  }

  function getInteractableLabel(obj) {
    const nightNum = state.nightIdx + 1;
    if (obj.id === 'window') return state.curtainClosed ? 'Mở rèm cửa sổ' : (state.windowShadow.active || state.eyeSweep.phase !== 'idle' ? '⚠ KÉO RÈM NGAY!' : 'Kéo rèm cửa sổ');
    if (obj.id === 'fridge') return 'Mở Tủ lạnh mini';
    if (obj.id === 'dispenser') return state.dispenserCooldown > 0 ? `💧 Bình lọc nước (chờ ${Math.ceil(state.dispenserCooldown)}s)` : '💧 Uống nước lọc (+10% Không khí)';
    if (obj.id === 'bins') return state.spotsDone.has('bins') ? 'Hộp đồ góc trái (Đã lục)' : 'Lục Hộp đồ góc trái';
    if (obj.id === 'kettle') return state.kettle.ready ? '🍜 Ăn Mì ly nóng (+28% Đói!)' : (state.kettle.active ? `🫖 Đang nấu mì (${Math.ceil(state.kettle.timeLeft)}s)` : '🫖 Ấm siêu tốc (Nấu 方便面)');
    if (obj.id === 'radio') return state.radioCooldown > 0 ? `📻 Đài Radio (chờ ${Math.ceil(state.radioCooldown)}s)` : '📻 Đài Radio Dò Sóng (Dự báo khách)';
    if (obj.id === 'coinCharm') return state.coinCharmCooldown > 0 ? `🪙 Bùa Đồng Tiền (chờ ${Math.ceil(state.coinCharmCooldown)}s)` : (state.tranceEvent ? '🪙 DÙNG BÙA ĐÁNH THỨC NGAY!' : '🪙 Quét Bùa Đồng Tiền');
    if (obj.id === 'generator') return state.generatorCooldown > 0 ? `⚡ Máy Phát Điện (chờ ${Math.ceil(state.generatorCooldown)}s)` : '⚡ Quay Máy Phát Điện (+22% Pin)';
    if (obj.id === 'inkstone') return state.talismanCount >= 3 ? '🖋 KÍCH HOẠT ĐẠI TRẬN PHONG ẤN 门!' : `🖋 Nghiên Mực Chu Sa (${state.talismanCount}/3 bùa)`;
    if (obj.id === 'phone') return state.wechatUnread > 0 ? `💬 WeChat (${state.wechatUnread} mới) [Q]` : '💬 Điện thoại WeChat [Q]';
    if (obj.id === 'locker') return state.spotsDone.has('locker') ? 'Tủ sắt (Đã mở)' : 'Lục Tủ sắt';
    if (obj.id === 'supplyBox') return state.spotsDone.has('supplyBox') ? 'Thùng mì (Đã lục)' : 'Lục Thùng mì dự trữ';
    if (obj.id === 'switch') return state.roomLightOn ? 'Tắt đèn trần' : 'Bật đèn trần';
    if (obj.id === 'breaker') return state.blackoutActive ? '⚡ ĐÓNG LẠI CẦU DAO!' : 'Hộp cầu dao điện';
    if (obj.id === 'rules') return 'Đọc Quy Tắc Sinh Tồn [R]';
    if (obj.id === 'door') {
      if (state.ventTimer > 0) return `🌬 Đang hé cửa (${Math.ceil(state.ventTimer)}s) — Đóng ngay`;
      if (state.activeEvent) {
        if (state.activeEvent.type === 'knock') return '👁 Soi mắt thần (Có người gõ!)';
        if (state.activeEvent.type === 'slam') return '⚔ Kích hoạt Hệ Thống chặn Zombie!';
        return '🧧 Vẽ bùa phong ấn Boss!';
      }
      return nightNum >= 4 && !state.chainIntact ? '🚪 Cửa 404 (Thông gió / Gia cố / Sửa Xích)' : '🚪 Cửa 404 (Thông gió / Gia cố)';
    }
    return obj.id;
  }

  function pickHoverTarget(mx, my) {
    if (state.phase !== 'play' || state.overlay || state.paused || state.battery <= 0) return null;
    for (let i = state.npcs.length - 1; i >= 0; i--) {
      const npc = state.npcs[i];
      if (mx >= npc.x - 16 && mx <= npc.x + 16 && my >= npc.y - 44 && my <= npc.y + 4) {
        const isTranced = Boolean(state.tranceEvent && state.tranceEvent.npcId === npc.id);
        const tag = isTranced
          ? `🌀 ĐÁNH THỨC ${npc.name} (${Math.ceil(state.tranceEvent.timer)}s)!`
          : `${npc.name} (${npc.zhName})${npc.exhausted ? ' · Đói kiệt sức!' : ''}`;
        return { id: 'npc', npcIdx: i, label: tag, anchorX: npc.x, anchorY: npc.y - 48 };
      }
    }
    const nightNum = state.nightIdx + 1;
    // Check smaller items (phone, kettle, radio, inkstone, switch, rules, coinCharm) before larger backdrops
    for (let i = INTERACTABLES.length - 1; i >= 0; i--) {
      const obj = INTERACTABLES[i];
      if ((obj.minNight || 1) > nightNum) continue;
      const pad = (obj.w <= 34 || obj.h <= 34) ? 5 : 2;
      if (hitPolygon(mx, my, obj.hoverPoly, pad)) {
        return { id: obj.id, label: getInteractableLabel(obj), anchorX: obj.anchorX, anchorY: obj.anchorY };
      }
    }
    return null;
  }

  function findNearestTarget() {
    const p = state.player;
    const nightNum = state.nightIdx + 1;
    let best = null;
    let bestD = 48;

    state.npcs.forEach((npc, idx) => {
      const d = Math.hypot(p.x - npc.x, p.y - npc.y);
      if (d < bestD) {
        bestD = d;
        const isTranced = Boolean(state.tranceEvent && state.tranceEvent.npcId === npc.id);
        const tag = isTranced
          ? `🌀 ĐÁNH THỨC ${npc.name} (${Math.ceil(state.tranceEvent.timer)}s)!`
          : `${npc.name} (${npc.zhName})${npc.exhausted ? ' · Đói kiệt sức!' : ''}`;
        best = { id: 'npc', npcIdx: idx, label: tag, anchorX: npc.x, anchorY: npc.y - 46 };
      }
    });

    for (const obj of INTERACTABLES) {
      if ((obj.minNight || 1) > nightNum) continue;
      const sp = obj.standPoint || { x: obj.x + obj.w * 0.5, y: obj.y + obj.h * 0.5 };
      const cx = Math.max(obj.x, Math.min(p.x, obj.x + obj.w));
      const cy = Math.max(obj.y, Math.min(p.y, obj.y + obj.h));
      const d = Math.min(Math.hypot(p.x - cx, p.y - cy), Math.hypot(p.x - sp.x, p.y - sp.y));
      if (d < bestD) {
        bestD = d;
        best = { id: obj.id, label: getInteractableLabel(obj), anchorX: obj.anchorX, anchorY: obj.anchorY };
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

    if (state.phase === 'nightIntro') {
      state.nightIntroTimer -= dt;
      if (state.nightIntroTimer <= 0) enterPlayFromIntro();
      return;
    }

    // Visual-only ambient micro-animations (always alive even on Title or overlays)
    state.fanAngle = (state.fanAngle + dt * (state.blackoutActive || state.battery <= 0 ? 0 : 7.5)) % (Math.PI * 2);
    state.rain.forEach((r) => { r.y = (r.y + r.spd * dt) % 1; });
    state.curtainProgress += ((state.curtainClosed ? 1 : 0) - state.curtainProgress) * Math.min(1, dt * 8);
    state.fridgeLightAmt += ((state.overlay === 'fridge' ? 1 : 0) - state.fridgeLightAmt) * Math.min(1, dt * 10);

    // Subtle rising steam from the center table's cup noodle!
    noodleSteamAcc += dt;
    if (noodleSteamAcc >= 0.42 && state.smoke.length < 30) {
      noodleSteamAcc = 0;
      state.smoke.push({
        x: 296 + (Math.random() - 0.5) * 6, y: 170,
        vx: (Math.random() - 0.5) * 5, vy: -11 - Math.random() * 5,
        life: 0.9, col: 'rgba(232,238,246,0.34)',
      });
    }
    for (let i = state.smoke.length - 1; i >= 0; i--) {
      const sm = state.smoke[i];
      sm.x += sm.vx * dt; sm.y += sm.vy * dt; sm.life -= dt;
      if (sm.life <= 0) state.smoke.splice(i, 1);
    }

    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);
    if (state.doorShake > 0) state.doorShake = Math.max(0, state.doorShake - dt * 16);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);
    if (state.impactVignette > 0) state.impactVignette = Math.max(0, state.impactVignette - dt * 2.1);

    // Warm Dawn Light Wash (1.2s crimson -> warm golden-amber morning glow!)
    if (state.dawnActive && state.dawnBlend < 1) {
      state.dawnBlend = Math.min(1, state.dawnBlend + dt / 1.2);
    }

    // Clean 0.35s heavy impact hit-stop
    if (state.impactTimer > 0) {
      state.impactTimer -= dt;
      if (state.impactTimer <= 0) {
        const fn = state.pendingImpactFn;
        state.pendingImpactFn = null;
        if (typeof fn === 'function') fn();
      }
      return;
    }

    if (state.phase === 'title') {
      if (state.bloodTriggered) {
        state.nextBlinkIn -= dt;
        if (state.nextBlinkIn <= 0) {
          state.eyeBlink += dt * 4.5;
          if (state.eyeBlink >= Math.PI) { state.eyeBlink = 0; state.nextBlinkIn = 6 + Math.random() * 3.2; }
        }
      }
      return;
    }

    if (state.zombieAnim) {
      state.zombieAnim.y += (state.zombieAnim.targetY - state.zombieAnim.y) * Math.min(1, dt * 10);
      state.zombieAnim.timer -= dt;
      if (state.zombieAnim.timer <= 0 && !state.zombieAnim.fatal) { state.zombieAnim = null; state.doorOpenAmt = 0; }
    }

    if (state.phase !== 'play' || state.dawnActive) return;

    // ---- SMART PAUSE #1: Full World Freeze while in Quiz / Peephole / Fridge / Inventory / NPC / Pause ----
    if (state.overlay && FULL_FREEZE_OVERLAYS.has(state.overlay)) {
      state.player.moving = false;
      state.nearTarget = null;
      return;
    }

    // ---- SMART PAUSE #2: System Lock (Defense) — ONLY runs 11s/9s countdown + door shake! ----
    if (state.overlay === 'defense' && state.defenseCtx) {
      state.player.moving = false;
      state.nearTarget = null;
      state.doorShake = Math.max(state.doorShake, 4.0);
      if (!state.defenseCtx.locked) {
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
          state.impactVignette = 0.85; state.screenShake = 15; state.doorShake = 14;
          Sfx.slam(true); spawnDoorDust(18); updateHudDom();
          if (state.doorHp <= 0) { triggerGameOver('Hết giờ giải khóa Hệ Thống — Zombie đã tông vỡ cửa Phòng 404!'); return; }
          const rep = pickQuizWords(1)[0];
          if (rep) state.defenseCtx.queue[state.defenseCtx.qIdx] = buildVocabQuestion(rep);
          state.defenseCtx.timeLeft = state.defenseCtx.maxTime;
          state.defenseCtx.feedback = { type: 'err', text: '💥 HẾT GIỜ! Zombie đập gấp đôi (-25% HP cửa)! Giải ngay câu mới!' };
          renderOverlayDom();
        }
      }
      return;
    }

    // ---- SMART PAUSE #3: Boss Blind Freehand Seal — 30s/char flame countdown + 5s hint cooldown ----
    if (state.overlay === 'boss' && state.bossCtx) {
      const bctx = state.bossCtx;
      state.player.moving = false;
      state.nearTarget = null;
      const isUrgent = bctx.timeLeft <= 8.0;
      state.doorShake = Math.max(state.doorShake, isUrgent ? 7.5 : 3.2);
      if (bctx.hintCd > 0) bctx.hintCd = Math.max(0, bctx.hintCd - dt);

      const hintBtn = document.getElementById('rpg-boss-hint-btn');
      if (hintBtn) {
        const hasTal = state.inventory.includes('talisman');
        const costLbl = hasTal ? '1 Bùa' : (state.battery >= 15 ? '-12% Pin' : '-12% HP');
        hintBtn.disabled = bctx.hintCd > 0 || bctx.hintFlashActive || bctx.advancing;
        hintBtn.textContent = bctx.hintCd > 0 ? `✨ Lóe Bùa (${Math.ceil(bctx.hintCd)}s)` : `✨ Lóe Bùa 1s (${costLbl})`;
      }

      if (!bctx.advancing) {
        bctx.timeLeft -= dt;
        tickSfxAcc += dt;
        const tickInt = isUrgent ? 0.38 : 1.05;
        if (tickSfxAcc >= tickInt) { tickSfxAcc = 0; Sfx.tick(isUrgent); }
        const bBar = document.getElementById('rpg-boss-bar');
        const bSec = document.getElementById('rpg-boss-sec');
        if (bBar) {
          bBar.style.width = `${Math.max(0, (bctx.timeLeft / bctx.maxTime) * 100)}%`;
          bBar.classList.toggle('urgent', isUrgent);
        }
        if (bSec) {
          bSec.textContent = `${Math.max(0, bctx.timeLeft).toFixed(1)}s`;
          bSec.classList.toggle('urgent', isUrgent);
        }
        if (bctx.timeLeft <= 0) {
          if (!state.devGodMode) state.doorHp = Math.max(0, state.doorHp - 22);
          state.impactVignette = 0.88;
          state.screenShake = 16;
          state.doorShake = 16;
          Sfx.slam(true);
          spawnDoorDust(22);
          updateHudDom();
          if (state.doorHp <= 0) {
            triggerBossDefeat('Hết 30 giây vẽ ấn phong ấn — Boss Trăng Máu đã tông nát cánh cửa Phòng 404!');
            return;
          }
          bctx.timeLeft = bctx.maxTime;
          bctx.mistakeMsg = '💥 HẾT 30 GIÂY! Boss đập vỡ cửa (-22% HP) — Đếm lại 30s!';
          bctx.mistakeOk = false;
          const noteEl = document.getElementById('rpg-boss-note');
          if (noteEl) { noteEl.className = 'rpg-boss-note'; noteEl.textContent = bctx.mistakeMsg; }
          showToast('💥 Hết 30s chưa hoàn thành ấn! Boss đập cửa -22% HP!', 'err', 3400);
        }
      }
      return;
    }

    const isReading = Boolean(state.overlay && READING_OVERLAYS.has(state.overlay));

    // Unlock spotlight decay (2.5s golden indicator for newly unlocked item of the night)
    if (state.unlockSpotlight) {
      state.unlockSpotlight.timer -= dt;
      if (state.unlockSpotlight.timer <= 0) state.unlockSpotlight = null;
    }

    // ---- 4-Beat Cinematic Eclipse Progression ----
    if (state.bloodTriggered) {
      if (state.eclipseTimer < 4.5) {
        state.eclipseTimer += dt;
        if (state.eclipseTimer < 2.2) state.screenShake = Math.max(state.screenShake, 1.3);
        if (state.eclipseTimer >= 2.8 && !state.eclipseEyeFired) {
          state.eclipseEyeFired = true;
          state.shockwaveR = 14;
          state.shockwaveAlpha = 0.72;
          state.chromaTimer = 0.25;
          state.screenShake = 6;
          Sfx.bloodMoon();
          Sfx.setAmbient('blood');
          showToast('🩸 00:00 — KHAI NHÃN TRĂNG MÁU! Cảnh giác Con Mắt quét phòng & tiếng gõ cửa!', 'err', 5000);
        }
      }
      if (state.shockwaveAlpha > 0) { state.shockwaveR += dt * 480; state.shockwaveAlpha = Math.max(0, state.shockwaveAlpha - dt * 0.9); }
      if (state.chromaTimer > 0) state.chromaTimer = Math.max(0, state.chromaTimer - dt);

      state.nextBlinkIn -= dt;
      if (state.nextBlinkIn <= 0) {
        state.eyeBlink += dt * 4.5;
        if (state.eyeBlink >= Math.PI) { state.eyeBlink = 0; state.nextBlinkIn = 6 + Math.random() * 3.2; }
      }
      if (state.eclipseTimer > 3.2 && Math.random() < dt * 2.4) {
        const bars = [266, 280, 294, 309, 323, 338, 353, 368];
        state.bloodDrops.push({ x: bars[Math.floor(Math.random() * bars.length)], y: 42 + Math.random() * 14, vy: 14 + Math.random() * 12 });
      }
      for (let i = state.bloodDrops.length - 1; i >= 0; i--) {
        state.bloodDrops[i].y += state.bloodDrops[i].vy * dt;
        if (state.bloodDrops[i].y > WIN.y + WIN.h) state.bloodDrops.splice(i, 1);
      }
    }

    if (state.repairCooldown > 0) state.repairCooldown = Math.max(0, state.repairCooldown - dt);
    if (state.dispenserCooldown > 0) state.dispenserCooldown = Math.max(0, state.dispenserCooldown - dt);
    if (state.radioCooldown > 0) state.radioCooldown = Math.max(0, state.radioCooldown - dt);
    if (state.coinCharmCooldown > 0) state.coinCharmCooldown = Math.max(0, state.coinCharmCooldown - dt);
    if (state.tranceWardSec > 0) state.tranceWardSec = Math.max(0, state.tranceWardSec - dt);
    if (state.generatorCooldown > 0) state.generatorCooldown = Math.max(0, state.generatorCooldown - dt);
    if (state.eventBreatherSec > 0 && !isMajorEventActive()) {
      state.eventBreatherSec = Math.max(0, state.eventBreatherSec - dt);
    }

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
      state.sparks.push({ x: 604, y: 244, vx: -15 - Math.random() * 35, vy: -20 - Math.random() * 25, life: 0.45 });
    }

    const simDt = dt * state.timeScale;

    // 1. Player movement: Manual WASD/Arrows cancel Auto-Walk immediately; else follow A* path!
    const p = state.player;
    if (!state.overlay) {
      let mx = 0, my = 0;
      if (keys.w) my -= 1;
      if (keys.s) my += 1;
      if (keys.a) mx -= 1;
      if (keys.d) mx += 1;
      const speed = state.hunger < 25 ? 86 : 114;

      if (mx !== 0 || my !== 0) {
        state.autoWalk = null;
        const len = Math.hypot(mx, my);
        mx /= len; my /= len;
        p.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'right' : 'left') : (my > 0 ? 'down' : 'up');
        tryMovePlayer(mx * speed * dt, my * speed * dt);
        p.moving = true;
        p.walkFrame += dt * (state.hunger < 25 ? 7.2 : 9.5);
        stepAcc += dt;
        if (stepAcc >= 0.28) { stepAcc = 0; Sfx.step(); }
      } else if (state.autoWalk && state.autoWalk.path.length) {
        if (state.autoWalk.ripple) state.autoWalk.ripple.t += dt;
        const wp = state.autoWalk.path[0];
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 6) {
          state.autoWalk.path.shift();
          if (!state.autoWalk.path.length) {
            const arriveTgt = state.autoWalk.target;
            state.autoWalk = null;
            p.moving = false;
            p.walkFrame = 0;
            if (arriveTgt) interactWithTarget(arriveTgt);
          }
        } else {
          const nx = dx / dist, ny = dy / dist;
          p.dir = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'right' : 'left') : (ny > 0 ? 'down' : 'up');
          const ox = p.x, oy = p.y;
          tryMovePlayer(nx * speed * dt, ny * speed * dt);
          if (Math.hypot(p.x - ox, p.y - oy) < 0.05) {
            // Unstuck safety if an NPC/collider edge blocked sub-pixel step
            state.autoWalk.path.shift();
          }
          p.moving = true;
          p.walkFrame += dt * (state.hunger < 25 ? 7.2 : 9.5);
          stepAcc += dt;
          if (stepAcc >= 0.28) { stepAcc = 0; Sfx.step(); }
        }
      } else {
        p.moving = false;
        p.walkFrame = 0;
      }
      state.nearTarget = findNearestTarget();
      if (mouse.active) state.hoverTarget = pickHoverTarget(mouse.x, mouse.y);
      if (canvas) canvas.style.cursor = state.hoverTarget ? 'pointer' : 'default';
    } else {
      state.autoWalk = null;
      state.hoverTarget = null;
      p.moving = false;
      state.nearTarget = null;
      if (canvas) canvas.style.cursor = 'default';
    }

    // 2. Electric Kettle Boiling (8s)
    if (state.kettle.active) {
      state.kettle.timeLeft -= dt;
      boilSfxAcc += dt;
      if (boilSfxAcc >= 0.4) {
        boilSfxAcc = 0;
        Sfx.boilBubble();
        state.smoke.push({ x: 272 + (Math.random() - 0.5) * 6, y: 162, vx: (Math.random() - 0.5) * 8, vy: -20, life: 0.8, col: 'rgba(245,250,255,0.72)' });
      }
      if (state.kettle.timeLeft <= 0) {
        state.kettle.active = false;
        state.kettle.ready = true;
        Sfx.kettleDone();
        showToast('🍜 Mì ly (方便面) đã chín nóng hổi! Ra bàn giữa ăn (+28% Đói)!', 'ok', 4200);
      }
    }

    // 3. Roommates AI (2 -> 3 NPCs + Night 3+ Trance Event)
    const isSlam = Boolean(state.activeEvent && (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss'));
    const npcHungerRate = state.npcs.length >= 3 ? 0.075 : 0.065;
    state.npcs.forEach((npc) => {
      if (npc.helpCd > 0) npc.helpCd = Math.max(0, npc.helpCd - dt);
      if (!isReading) npc.hunger = Math.max(0, npc.hunger - npcHungerRate * simDt);
      if (npc.hunger < 20 && !npc.exhausted) {
        npc.exhausted = true;
        state.anyNpcExhausted = true;
        npc.order = 'none';
        npcSay(npc.id, '我好饿…动不了了… (Đói kiệt sức rồi…)', 5000);
        showToast(`⚠ ${npc.name} đã đói kiệt sức (<20%) — chia đồ ăn ngay!`, 'err', 4200);
      }

      const isTranced = Boolean(state.tranceEvent && state.tranceEvent.npcId === npc.id);
      let tx = npc.targetX, ty = npc.targetY;
      if (isTranced) {
        tx = npc.id === 'xiaoming' ? 494 : (npc.id === 'linhao' ? 212 : 124);
        ty = npc.id === 'ajie' ? 200 : 144;
        if (Math.random() < dt * 7 && state.smoke.length < 40) {
          state.smoke.push({
            x: npc.x + (Math.random() - 0.5) * 14, y: npc.y - 26 + (Math.random() - 0.5) * 10,
            vx: (Math.random() - 0.5) * 8, vy: -14 - Math.random() * 8,
            life: 0.75, col: 'rgba(220,38,38,0.58)',
          });
        }
      } else if (npc.exhausted) {
        tx = npc.id === 'xiaoming' ? 454 : (npc.id === 'linhao' ? 204 : 152);
        ty = 176;
      } else if (npc.id === 'ajie' && (npc.order === 'braceDoor' || isSlam)) {
        tx = 280; ty = 304;
      } else if (npc.id === 'linhao' && (npc.order === 'fixDoor' || isSlam || state.blackoutActive)) {
        tx = state.blackoutActive ? 548 : 352;
        ty = state.blackoutActive ? 256 : 302;
      } else if (npc.id === 'xiaoming' && (npc.order === 'guardWindow' || state.eyeSweep.phase !== 'idle')) {
        tx = 372; ty = 146;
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
        const spd = (isSlam || state.eyeSweep.phase !== 'idle') ? 92 : (isTranced ? 36 : 52);
        npc.x += (dx / dist) * spd * dt;
        npc.y += (dy / dist) * spd * dt;
        npc.walkFrame += dt * 7.5;
        npc.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      } else {
        npc.walkFrame = 0;
        if (isTranced) npc.dir = 'up';
        else npc.dir = (npc.id === 'ajie' || npc.id === 'linhao') && isSlam ? 'down' : (npc.id === 'xiaoming' ? 'up' : 'right');
      }
    });

    // Night 3+ Trance Countdown (20s -> if ignored, tranced NPC unlatches door -25% HP & summons monster!)
    if (state.tranceEvent && !isReading) {
      state.tranceEvent.timer -= dt;
      if (state.tranceEvent.timer <= 0) {
        const tn = state.npcs.find((n) => n.id === state.tranceEvent.npcId);
        state.tranceEvent = null;
        state.doorHp = Math.max(0, state.doorHp - 25);
        state.doorOpenAmt = 0.85;
        state.screenFlash = 0.78; state.flashColor = '220,38,38'; state.screenShake = 14;
        Sfx.slam(true); Sfx.screech(); spawnDoorDust(20);
        if (tn) npcSay(tn.id, '对不起！我刚才失去意识打开了门！(Xin lỗi! Mình lỡ mở chốt cửa!)', 5000);
        if (state.doorHp <= 0) { triggerGameOver('Bạn cùng phòng bị Trăng Máu thôi miên tự mở cửa cho quái vật!'); return; }
        state.activeEvent = { type: 'slam', timer: 0 };
        showToast(`🌀 KHÔNG ĐÁNH THỨC KỊP! ${tn ? tn.name : 'Bạn'} đã mở chốt cửa (-25% HP) — Quái đang tông cửa!`, 'err', 5000);
      }
    }

    // 4. Ventilation vs Stuffy Air
    if (state.ventTimer > 0) {
      state.ventTimer -= dt;
      state.doorOpenAmt = 0.55;
      state.lockedDoorSec = 0;
      state.air = Math.min(100, state.air + 18 * dt);
      if (state.ventTimer <= 0) {
        state.ventTimer = 0; state.doorOpenAmt = 0; Sfx.lockClick();
        showToast('🌬 Thông gió xong! Không khí đã hồi 100%, đã khóa cửa.', 'ok', 3000);
      }
    } else {
      if (state.doorOpenAmt > 0 && !state.zombieAnim) state.doorOpenAmt = Math.max(0, state.doorOpenAmt - dt * 2.5);
      if (!isReading) {
        state.lockedDoorSec += simDt;
        if (state.lockedDoorSec > 150) {
          state.air = Math.max(0, state.air - 0.38 * simDt);
          if (state.air < 35) {
            breathSfxAcc += dt;
            if (breathSfxAcc >= 2.2) { breathSfxAcc = 0; Sfx.breath(); }
          }
        }
      }
    }

    // 5. Hunger Drain (slightly faster with 3rd roommate Lâm Hạo as trade-off)
    const hungerRate = state.npcs.length >= 3 ? 0.115 : 0.10;
    if (!isReading) state.hunger = Math.max(0, state.hunger - hungerRate * simDt);

    // 6. Shadow Lurkers in Darkness (paused while reading WeChat/Rules)
    const isDarkNow = state.battery > 0 && (!state.roomLightOn || state.blackoutActive);
    if (!isReading && isDarkNow && !state.shadowLurker && state.bloodTriggered && !isMajorEventActive() && state.eventBreatherSec <= 0) {
      state.darkDurationSec += simDt;
      if (state.darkDurationSec >= 20) {
        state.darkDurationSec = 0;
        const corners = [{ x: 138, y: 196 }, { x: 486, y: 204 }, { x: 146, y: 298 }, { x: 492, y: 292 }];
        const c = corners[Math.floor(Math.random() * corners.length)];
        state.shadowLurker = { x: c.x, y: c.y, burn: 0, alpha: 0.1 };
        Sfx.breath();
        showToast('👁 BÓNG ĐEN XUẤT HIỆN! Bật Đèn pin [F] rọi chuột vào nó 2.5s để đốt tan!', 'err', 4500);
      }
    } else if (!isDarkNow) {
      state.darkDurationSec = Math.max(0, state.darkDurationSec - simDt * 1.5);
      if (state.shadowLurker && state.roomLightOn && !state.blackoutActive) { Sfx.shadowBurn(); state.shadowLurker = null; }
    }

    if (state.shadowLurker && !isReading) {
      const sl = state.shadowLurker;
      sl.alpha = Math.min(1, sl.alpha + dt * 1.2);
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
          state.smoke.push({ x: sl.x + (Math.random() - 0.5) * 16, y: sl.y - 12, vx: (Math.random() - 0.5) * 20, vy: -24, life: 0.5, col: 'rgba(255,235,160,0.65)' });
        }
        if (sl.burn >= 2.5) { Sfx.shadowBurn(); state.shadowLurker = null; showToast('🔦 Đã đốt tan Bóng Đen!', 'ok', 3000); }
      } else {
        const dx = p.x - sl.x, dy = p.y - sl.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 16) { sl.x += (dx / dist) * 24 * dt; sl.y += (dy / dist) * 24 * dt; }
        else {
          state.battery = Math.max(0, state.battery - 15);
          state.hunger = Math.max(0, state.hunger - 12);
          state.air = Math.max(0, state.air - 15);
          state.screenFlash = 0.6; state.flashColor = '147,51,234'; state.screenShake = 10;
          Sfx.screech(); state.shadowLurker = null;
          showToast('💀 Bóng Đen chạm vào bạn! (-15% Pin, -15% Không khí)', 'err', 4000);
        }
      }
    }

    // 7. Crimson Eye Sweep (STRICTLY MUTEXED + PAUSED WHILE READING WECHAT/RULES!)
    if (state.bloodTriggered && state.eclipseTimer > 3.7 && state.timeSec < NIGHT_DURATION_SEC - 20) {
      const sw = state.eyeSweep;
      if (sw.phase === 'idle') {
        if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
          sw.nextIn -= simDt;
          if (sw.nextIn <= 0) {
            sw.phase = 'warn'; sw.timer = 3.5; sw.spotted = false;
            Sfx.eyeWarn();
            const xm = state.npcs.find((n) => n.id === 'xiaoming');
            if (xm && !xm.exhausted) {
              npcSay('xiaoming', '红眼要扫过来了！快关灯拉窗帘！(Tắt đèn kéo rèm!)', 4500);
              if (xm.order === 'guardWindow' && !state.curtainClosed) { state.curtainClosed = true; Sfx.curtain(); }
            }
            showToast('👁 CẢNH BÁO (3.5s): CON MẮT SẮP QUÉT PHÒNG! Tắt đèn trần, tắt đèn pin [F] & kéo rèm!', 'err', 4200);
          }
        }
      } else if (sw.phase === 'warn') {
        sw.timer -= dt;
        if (sw.timer <= 0) { sw.phase = 'sweep'; sw.timer = 6.0; sw.angle = -0.8; }
      } else if (sw.phase === 'sweep') {
        sw.timer -= dt;
        sw.angle = -0.8 + ((6.0 - sw.timer) / 6.0) * 1.6;
        const anyLightOn = (state.roomLightOn && !state.blackoutActive) || state.flashlightOn;
        if (!sw.spotted && !state.curtainClosed && anyLightOn) {
          sw.spotted = true;
          sw.phase = 'idle';
          sw.nextIn = 68 + Math.random() * 28;
          state.doorHp = Math.max(0, state.doorHp - 30);
          state.screenFlash = 0.8; state.flashColor = '220,38,38'; state.screenShake = 15;
          Sfx.screech(); Sfx.slam(true); spawnDoorDust(22);
          if (state.doorHp <= 0) { triggerGameOver('Con Mắt Trăng Máu phát hiện ánh đèn và gọi Zombie phá cửa!'); return; }
          state.activeEvent = { type: 'slam', timer: 0 };
          showToast('👁 BỊ CON MẮT PHÁT HIỆN! (-30% HP cửa) — Zombie đang tông cửa!', 'err', 4500);
          startSystemLockDefense(2);
          return;
        }
        if (sw.timer <= 0) {
          sw.phase = 'idle';
          sw.nextIn = 68 + Math.random() * 28;
          startEventBreather();
          if (!sw.spotted) showToast('✓ Đã ẩn nấp an toàn qua đợt quét Trăng Máu!', 'ok', 2800);
        }
      }
    }

    // 8. Game Clock + Beat 1 (23:57–23:59) + Beat 2 (00:00)
    if (!isReading) state.timeSec += simDt;

    if (!state.preEclipseHush && !state.bloodTriggered && state.timeSec >= 95) {
      state.preEclipseHush = true;
      Sfx.setAmbient('hush');
      showToast('🌑 23:57 — Không gian đột ngột lặng ngắt… Bóng tối đang nuốt lấy vầng trăng…', '', 4200);
    }
    if (!state.bloodTriggered && state.timeSec >= MIDNIGHT_SEC) {
      state.bloodTriggered = true;
      state.eclipseTimer = 0;
      Sfx.heartbeat();
    }

    // 9. Timed WeChat Messages
    const night = curNight();
    if (night && Array.isArray(night.wechat)) {
      night.wechat.forEach((msg, idx) => {
        if (!state.wechatDelivered.has(idx) && state.timeSec >= msg.atSec) {
          state.wechatDelivered.add(idx);
          state.wechatFeed.push({ time: formatGameClock(msg.atSec), sender: msg.sender, text: msg.text });
          if (state.overlay !== 'wechat') state.wechatUnread += 1; else renderOverlayDom();
          Sfx.wechat();
          npcSay('ajie', '手机响了！快看微信 [Q]！(Điện thoại có tin mới!)', 3800);
          showToast(`💬 WeChat mới từ ${msg.sender} — bấm [Q] đọc!`, '', 3600);
        }
      });
    }

    // 10. Corridor Shadow & Window Gaze
    if (!state.activeEvent && state.bloodTriggered) {
      shadowTimer -= simDt;
      if (shadowTimer <= 0) {
        shadowTimer = 14 + Math.random() * 18;
        state.corridorShadow = { active: true, x: Math.random() < 0.5 ? 292 : 344, dir: 1 };
        state.corridorShadow.dir = state.corridorShadow.x < 318 ? 1 : -1;
      }
    }
    if (state.corridorShadow.active) {
      state.corridorShadow.x += state.corridorShadow.dir * 22 * dt;
      if (state.corridorShadow.x < 288 || state.corridorShadow.x > 348) state.corridorShadow.active = false;
    }

    if (state.windowShadow.active && !isReading) {
      if (state.curtainClosed) { state.windowShadow.active = false; state.windowShadow.timer = 0; startEventBreather(); }
      else {
        state.windowShadow.timer += simDt;
        if (state.windowShadow.timer >= 10) {
          state.windowShadow.active = false; state.windowShadow.timer = 0;
          state.battery = Math.max(0, state.battery - 15);
          state.doorHp = Math.max(0, state.doorHp - 10);
          state.screenFlash = 0.6; state.flashColor = '220,38,38'; state.screenShake = 10;
          startEventBreather();
          Sfx.screech();
          showToast('👁 Quên kéo rèm cửa sổ! (-15% Pin, -10% HP cửa)', 'err', 4200);
          if (state.doorHp <= 0) { triggerGameOver('Cửa phòng vỡ do không kéo rèm kịp lúc!'); return; }
        }
      }
    }

    // 11. Scheduled Events — STRICT EVENT MUTEX + 12-15s BREATHER + PAUSED WHILE READING WECHAT/RULES!
    if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0 && (!state.bloodTriggered || state.eclipseTimer > 3.7)) {
      for (const ev of state.eventQueue) {
        if (!ev.fired && state.timeSec >= ev.atSec) {
          ev.fired = true;
          if (ev.type === 'blackout') {
            state.blackoutActive = true; state.roomLightOn = false;
            Sfx.zap(); state.screenShake = 5;
            npcSay('ajie', '停电了！快开电闸！(Cúp điện! Gạt cầu dao bên phải!)', 4500);
            showToast('⚡ CÚP ĐIỆN ĐỘT NGỘT! Bật đèn pin [F] tìm Cầu dao ở tường phải!', 'err', 5000);
          } else if (ev.type === 'trance') {
            if (state.tranceWardSec > 0) {
              startEventBreather();
              showToast('🪙 Bùa Đồng Tiền đã chặn 1 đợt thôi miên Trăng Máu!', 'ok', 3400);
            } else {
              const candidates = state.npcs.filter((n) => !n.exhausted);
              const victim = candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : null;
              if (victim) {
                const lines = (state.story && state.story.tranceLines) || [
                  { zh: '外面的朋友在叫我…他是女老师…我要去开门！', py: 'Wàimiàn de péngyou zài jiào wǒ… tā shì nǚ lǎoshī… wǒ yào qù kāimén!', vi: 'Người bạn ngoài kia đang gọi mình… anh ấy là cô giáo nữ… mình phải mở cửa!' },
                ];
                const line = lines[Math.floor(Math.random() * lines.length)];
                state.tranceEvent = { npcId: victim.id, timer: 20, maxTime: 20, line };
                Sfx.eyeWarn();
                npcSay(victim.id, `🌀 ${line.zh}`, 19000);
                showToast(`🌀 ${victim.name} BỊ TRĂNG MÁU MÊ MẨN (20s)! Chạy lại đánh thức hoặc bấm Bùa Đồng Tiền cạnh cửa!`, 'err', 5200);
              }
            }
          } else if (ev.type === 'windowShadow') {
            const xm = state.npcs.find((n) => n.id === 'xiaoming');
            if (xm && !xm.exhausted && xm.order === 'guardWindow') {
              state.curtainClosed = true; Sfx.curtain(); startEventBreather();
              npcSay('xiaoming', '窗外有黑影，我拉上窗帘了！(Mình kéo rèm kịp rồi!)', 4000);
            } else if (!state.curtainClosed) {
              state.windowShadow = { active: true, timer: 0 };
              Sfx.eyeWarn();
              npcSay('xiaoming', '窗外有东西！(Có bóng đen ngoài cửa sổ!)', 4200);
              showToast('👁 CÓ BÓNG ĐEN NGOÀI CỬA SỔ! Kéo rèm trong 10s!', 'err', 4600);
            }
          } else if (ev.type === 'knock' && ev.knock) {
            if (state.ventTimer > 0 && ev.knock.isZombie) {
              state.ventTimer = 0; state.doorOpenAmt = 0;
              state.doorHp = Math.max(0, state.doorHp - 20);
              state.activeEvent = { type: 'slam', timer: 0 };
              Sfx.slam(true);
              showToast('⚠ Đang hé cửa thì Zombie áp sát! (-20% HP cửa) — Đẩy lùi ngay!', 'err', 4500);
            } else {
              state.activeEvent = { type: 'knock', knock: ev.knock, timer: 0 };
              state.doorShake = 4; Sfx.knock();
              showToast(
                ev.knock.isHaoArrival
                  ? '🚪 Cộc… cộc! Hình như Lâm Hạo (P.403) đã chạy tới — ra cửa soi mắt thần kiểm tra!'
                  : '🚪 Cộc… cộc… cộc! Có người gõ cửa! Chạy ra soi mắt thần!',
                '',
                4600
              );
            }
          } else if (ev.type === 'slam') {
            state.ventTimer = 0; state.activeEvent = { type: 'slam', timer: 0 };
            state.doorShake = 10; state.screenShake = 7; Sfx.slam(false); spawnDoorDust(14);
            npcSay('ajie', '有怪物撞门！(Quái vật đang tông cửa!)', 4200);
            showToast('💥 RẦM!! ZOMBIE ĐANG ĐẬP CỬA! Chạy ra cửa giải Hệ Thống!', 'err', 4600);
          }
          break;
        }
      }
    }

    // Night 5 Boss
    if (!isReading && night && night.bossSeal && !state.bossTriggered && state.timeSec >= BOSS_TIME_SEC && !isMajorEventActive()) {
      triggerBossRitual(false);
    }

    // 12. Active Door Event Drain
    if (state.activeEvent) {
      state.activeEvent.timer += simDt;
      if (state.activeEvent.type === 'knock') {
        if (!isReading && state.activeEvent.knock && state.activeEvent.knock.isZombie && state.activeEvent.timer >= 36) {
          state.activeEvent = { type: 'slam', timer: 0 }; Sfx.slam(false); spawnDoorDust(14);
          showToast('💥 Kẻ ngoài cửa mất kiên nhẫn — đang TÔNG CỬA!', 'err', 3600);
        }
      } else if (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss') {
        const aj = state.npcs.find((n) => n.id === 'ajie');
        const lh = state.npcs.find((n) => n.id === 'linhao');
        const ajHelping = Boolean(aj && !aj.exhausted && (aj.order === 'braceDoor' || Math.hypot(aj.x - 280, aj.y - 304) < 55));
        const lhHelping = Boolean(lh && !lh.exhausted && (lh.order === 'fixDoor' || Math.hypot(lh.x - 352, lh.y - 302) < 55));
        const allyMult = (ajHelping && lhHelping) ? 0.50 : ((ajHelping || lhHelping) ? 0.65 : 1.0);
        const baseDps = state.activeEvent.type === 'boss' ? 2.4 : 2.0;
        state.doorHp = Math.max(0, state.doorHp - baseDps * allyMult * dt);
        state.doorShake = Math.max(state.doorShake, 4.5);
        slamSfxAcc += dt;
        if (slamSfxAcc >= 1.75) { slamSfxAcc = 0; Sfx.slam(false); spawnDoorDust(7); state.screenShake = Math.max(state.screenShake, 3); }
        if (state.doorHp <= 0) { triggerGameOver('Zombie đã phá tung cánh cửa Phòng 404!'); return; }
      }
    }

    // 13. Balanced Battery Drain (paused during Smart Pause / Reading)
    if (!isReading) {
      if (state.battery > 0) {
        let drainPerSec = 0.025;
        if (state.roomLightOn && !state.blackoutActive) drainPerSec += 0.045;
        if (state.flashlightOn && (!state.roomLightOn || state.blackoutActive)) drainPerSec += 0.055;
        state.battery = Math.max(0, state.battery - drainPerSec * simDt);

        if (state.battery <= 0) {
          state.battery = 0; state.roomLightOn = false; state.flashlightOn = false;
          state.overlay = null; state.batteryDeadTimer = 3.0; Sfx.zap();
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
    }

    // Dev God Mode stat lock
    if (state.devGodMode) {
      state.doorHp = 100;
      state.battery = 100;
      state.hunger = 100;
      state.air = 100;
      state.lockedDoorSec = 0;
      state.batteryDeadTimer = 0;
    }

    // 14. Heartbeat
    if (state.doorHp < 40 || state.hunger < 25 || state.battery <= 0) {
      heartbeatAcc += dt;
      const interval = state.battery <= 0 ? 0.55 : (state.doorHp < 20 ? 0.68 : 1.08);
      if (heartbeatAcc >= interval) { heartbeatAcc = 0; Sfx.heartbeat(); }
    }

    // 15. Dawn Victory at 05:00
    if (state.timeSec >= NIGHT_DURATION_SEC) {
      if (night && night.bossSeal && !state.bossTriggered) {
        state.bossTriggered = true; state.activeEvent = { type: 'boss', timer: 0 }; Sfx.slam(true);
      } else if (!(night && night.bossSeal && state.activeEvent && state.activeEvent.type === 'boss')) {
        finishNight();
        return;
      }
    }

    updateHudDom();
    updateProjectedHtmlLabels();
  }

  // ============================================================
  // 12. MULTI-PASS ATMOSPHERIC RENDERER (BALANCED DARKNESS + MICRO-ANIMATIONS)
  // ============================================================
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

    const sceneFade = (localT, dur) => {
      const fadeIn = Math.min(1, localT / 0.24);
      const fadeOut = Math.min(1, (dur - localT) / 0.22);
      return Math.max(0, Math.min(fadeIn, fadeOut));
    };

    if (s < 2.5) {
      const p = s / 2.5;
      ctx.globalAlpha = sceneFade(s, 2.5);
      drawCoverImg(assets.hallway, 1.0 + p * 0.14, 0, -p * 6);
      ctx.globalAlpha = 1;
      if (Math.sin(t * 42) > 0.55 && s > 0.5 && s < 2.2) { ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fillRect(0, 0, CW, CH); }
    } else if (s < 5.0) {
      const loc = s - 2.5;
      const p = loc / 2.5;
      ctx.globalAlpha = sceneFade(loc, 2.5);
      drawCoverImg(assets.note, 1.04 + p * 0.1, 0, -10 + p * 12);
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(220,38,38,${(0.11 + Math.sin(t * 5) * 0.05).toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    } else if (s < 7.8) {
      const loc = s - 5.0;
      const p = loc / 2.8;
      ctx.globalAlpha = sceneFade(loc, 2.8);
      drawCoverImg(assets.eye, 1.0 + p * 0.18, (Math.random() - 0.5) * (p > 0.6 ? 3.5 : 1.2), 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.2)';
      for (let y = 0; y < CH; y += 4) ctx.fillRect(0, y, CW, 1);
    } else {
      const sub = s - 7.8;
      ctx.fillStyle = '#030205';
      ctx.fillRect(0, 0, CW, CH);
      if (sub > 0.42 && assets.eye && assets.eye.complete) {
        ctx.globalAlpha = Math.min(0.32, (sub - 0.42) * 0.35);
        drawCoverImg(assets.eye, 1.16, 0, 0);
        ctx.globalAlpha = 1;
      }
    }

    const vg = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.28, CW / 2, CH / 2, CW * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, CW, CH);

    if (state.screenFlash > 0.01) { ctx.fillStyle = `rgba(220,38,38,${state.screenFlash.toFixed(2)})`; ctx.fillRect(0, 0, CW, CH); }
    ctx.restore();
  }

  function renderWindowDynamic(t, bloodGrade, lookX, lookY) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h);
    ctx.clip();

    const skyR = Math.round(lerp(11, 42, bloodGrade));
    const skyG = Math.round(lerp(18, 7, bloodGrade));
    const skyB = Math.round(lerp(38, 14, bloodGrade));
    ctx.fillStyle = `rgb(${skyR},${skyG},${skyB})`;
    ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);

    const clX = WIN.x + ((t * 8) % 160) - 35;
    ctx.fillStyle = `rgba(${Math.round(lerp(34, 78, bloodGrade))},${Math.round(lerp(48, 16, bloodGrade))},${Math.round(lerp(82, 24, bloodGrade))},0.55)`;
    ctx.fillRect(clX, WIN.y + 8, 48, 7);
    ctx.fillRect(clX + 62, WIN.y + 24, 52, 6);

    const mx = WIN.cx, my = WIN.cy - 2, mr = 25;

    if (!state.bloodTriggered || state.eclipseTimer < 2.2) {
      const preT = Math.max(0, Math.min(1, (state.timeSec - 95) / 5));
      const mR = Math.round(lerp(248, 224, preT));
      const mG = Math.round(lerp(222, 138, preT));
      const mB = Math.round(lerp(152, 62, preT));
      const mg = ctx.createRadialGradient(mx, my, 4, mx, my, mr * 1.6);
      mg.addColorStop(0, `rgba(${mR},${mG},${mB},0.45)`); mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr * 1.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = `rgb(${mR},${mG},${mB})`;
      ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();

      if (state.bloodTriggered) {
        const ep = Math.min(1, state.eclipseTimer / 2.2);
        const shX = mx + (1 - ep) * (mr * 2.1);
        ctx.fillStyle = '#120408';
        ctx.beginPath(); ctx.arc(shX, my, mr + 1, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      const openProg = Math.min(1, (state.eclipseTimer - 2.2) / 1.4);
      const blinkClose = state.eyeSweep.phase !== 'idle' ? 0 : Math.sin(state.eyeBlink);
      const lidAmt = Math.max(0.06, openProg * (1 - blinkClose * 0.94));
      const pulse = 1 + Math.sin(t * (state.eyeSweep.phase !== 'idle' ? 9 : 3.2)) * 0.05;

      const aura = ctx.createRadialGradient(mx, my, 8, mx, my, mr * 2.1 * pulse);
      aura.addColorStop(0, 'rgba(220,38,38,0.75)'); aura.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(mx, my, mr * 2.1 * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#29050a'; ctx.beginPath(); ctx.arc(mx, my, mr * pulse, 0, Math.PI * 2); ctx.fill();

      ctx.save();
      ctx.beginPath();
      const eyH = mr * 0.98 * lidAmt;
      ctx.moveTo(mx - mr, my);
      ctx.quadraticCurveTo(mx, my - eyH * 1.5, mx + mr, my);
      ctx.quadraticCurveTo(mx, my + eyH * 1.5, mx - mr, my);
      ctx.closePath();
      ctx.clip();

      const ang = Math.atan2(lookY - my, lookX - mx);
      const trackD = openProg > 0.45 ? Math.min(5.5, Math.hypot(lookX - mx, lookY - my) * 0.025) : 0;
      const offX = Math.cos(ang) * trackD;
      const offY = Math.sin(ang) * trackD * 0.45;
      const drawR = mr * 1.15 * pulse;

      if (assets.bloodEye && assets.bloodEye.complete && assets.bloodEye.naturalWidth) {
        ctx.drawImage(assets.bloodEye, mx - drawR + offX, my - drawR + offY, drawR * 2, drawR * 2);
      } else {
        ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(mx + offX, my + offY, mr * 0.42, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      ctx.strokeStyle = 'rgba(239,68,68,0.7)'; ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(mx - mr, my); ctx.quadraticCurveTo(mx, my - eyH * 1.5, mx + mr, my);
      ctx.quadraticCurveTo(mx, my + eyH * 1.5, mx - mr, my); ctx.stroke();
    }

    if (state.windowShadow.active && !state.curtainClosed) {
      ctx.fillStyle = 'rgba(6,2,8,0.92)'; ctx.fillRect(WIN.cx - 24, WIN.y + 16, 48, 46);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(WIN.cx - 12, WIN.y + 32, 5, 3); ctx.fillRect(WIN.cx + 7, WIN.y + 32, 5, 3);
    }

    const nightNum = state.nightIdx + 1;

    if (state.bloodTriggered && state.eclipseTimer > 2.8) {
      ctx.fillStyle = nightNum >= 4 ? 'rgba(239,68,68,0.74)' : 'rgba(239,68,68,0.62)';
      state.rain.forEach((r) => ctx.fillRect(WIN.x + r.x * WIN.w, WIN.y + r.y * WIN.h, 1, nightNum >= 4 ? 7 : 5));
    }

    // Night 2+ Evolution: Fine hairline glass crack on window pane
    if (nightNum >= 2) {
      ctx.strokeStyle = 'rgba(214,224,238,0.34)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(WIN.x + 18, WIN.y + 8);
      ctx.lineTo(WIN.x + 31, WIN.y + 22);
      ctx.lineTo(WIN.x + 25, WIN.y + 39);
      ctx.lineTo(WIN.x + 38, WIN.y + 54);
      ctx.moveTo(WIN.x + 31, WIN.y + 22);
      ctx.lineTo(WIN.x + 44, WIN.y + 27);
      ctx.stroke();
    }

    // Night 4+ Evolution: Crimson mist seeping through window cracks
    if (nightNum >= 4 && state.curtainProgress < 0.85) {
      const mPulse = 0.24 + Math.sin(t * 2.6) * 0.08;
      const mgMist = ctx.createLinearGradient(WIN.cx, WIN.y + WIN.h - 22, WIN.cx, WIN.y + WIN.h + 4);
      mgMist.addColorStop(0, 'rgba(185,28,28,0)');
      mgMist.addColorStop(1, `rgba(220,38,38,${mPulse.toFixed(2)})`);
      ctx.fillStyle = mgMist;
      ctx.fillRect(WIN.x, WIN.y + WIN.h - 22, WIN.w, 24);
    }

    ctx.fillStyle = '#1b1419';
    [266, 279, 294, 309, 323, 338, 353, 368].forEach((bx) => ctx.fillRect(bx, WIN.y, 2, WIN.h));
    ctx.fillStyle = '#2b2025';
    ctx.fillRect(WIN.cx - 2, WIN.y, 4, WIN.h);
    ctx.fillRect(WIN.x, WIN.cy - 1, WIN.w, 3);

    ctx.fillStyle = '#dc2626';
    state.bloodDrops.forEach((d) => ctx.fillRect(d.x, d.y, 2, 5));

    // Gentle swaying crimson curtains (always subtly fluttering at edges, smoothly closing when pulled!)
    const sway = (state.bloodTriggered ? Math.sin(t * 5.2) * 2.4 : Math.sin(t * 2.1) * 1.2);
    const cw = 6 + state.curtainProgress * (WIN.w * 0.48);
    const drawDrape = (x0, w) => {
      const g = ctx.createLinearGradient(x0, WIN.y, x0 + w, WIN.y);
      g.addColorStop(0, '#4a141c'); g.addColorStop(0.5, '#6b1d28'); g.addColorStop(1, '#3d1016');
      ctx.fillStyle = g;
      ctx.fillRect(Math.round(x0), WIN.y, Math.round(w), WIN.h);
    };
    drawDrape(WIN.x, cw + sway);
    drawDrape(WIN.x + WIN.w - cw + sway, cw - sway + 2);
    ctx.restore();
  }

  function renderRoomCanvas(nowMs) {
    if (!ctx || !lightCtx || !baked) return;
    const t = nowMs * 0.001;
    const nightNum = state.nightIdx + 1;
    const lightsDead = state.battery <= 0 && state.phase === 'play';
    const roomLit = !lightsDead && !state.blackoutActive && state.roomLightOn;

    const bloodGrade = state.bloodTriggered ? Math.min(1, state.eclipseTimer / 2.4) : 0;
    const preDim = (!state.bloodTriggered && state.timeSec >= 95) ? lerp(1.0, 0.85, (state.timeSec - 95) / 5) : 1.0;
    // Night 3+ Evolution: slightly more noticeable subtle ceiling flicker
    const flickerAmp = nightNum >= 3 ? 0.11 : 0.06;
    const subtleTubeOsc = (roomLit && state.bloodTriggered)
      ? (0.87 + Math.sin(t * 17) * flickerAmp + Math.sin(t * 39) * (flickerAmp * 0.6))
      : 1.0;
    const tubeStrength = roomLit ? preDim * subtleTubeOsc : 0;

    ctx.save();
    if (state.screenShake > 0.2) {
      ctx.translate(Math.round((Math.random() - 0.5) * state.screenShake), Math.round((Math.random() - 0.5) * state.screenShake));
    }

    // PASS 1: Real painted Room 404
    if (assets.room && assets.room.complete && assets.room.naturalWidth) {
      ctx.drawImage(assets.room, 0, 0, CW, CH);
    } else {
      ctx.fillStyle = '#18141f'; ctx.fillRect(0, 0, CW, CH);
    }

    // 1A. Dynamic Window
    const lookX = state.phase === 'title' ? mouse.x : state.player.x;
    const lookY = state.phase === 'title' ? mouse.y : state.player.y;
    renderWindowDynamic(t, bloodGrade, lookX, lookY);

    // 1A-Evo. Night 2+ Evolution: Hastily taped yellow sticky note on upper wall left of window
    if (nightNum >= 2) {
      ctx.save();
      ctx.translate(226, 72);
      ctx.rotate(-0.08);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-5, -4, 13, 14);
      ctx.fillStyle = '#e5cf8e'; ctx.fillRect(-6, -5, 13, 14);
      ctx.fillStyle = '#991b1b'; ctx.fillRect(-4, -1, 9, 1); ctx.fillRect(-4, 2, 7, 1); ctx.fillRect(-4, 5, 8, 1);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(-1, -6, 3, 2);
      ctx.restore();
    }

    // 1A-Evo. Night 3+ Evolution: Dark water seepage & faint handprints near bottom of Door 404
    if (nightNum >= 3) {
      ctx.save();
      const puddleG = ctx.createRadialGradient(320, 338, 6, 320, 338, 42);
      puddleG.addColorStop(0, 'rgba(6,5,12,0.68)');
      puddleG.addColorStop(1, 'rgba(6,5,12,0)');
      ctx.fillStyle = puddleG;
      ctx.beginPath(); ctx.ellipse(320, 336, 44, 13, 0, 0, Math.PI * 2); ctx.fill();
      // Faint eerie handprint smudge on lower steel door
      ctx.fillStyle = 'rgba(20,8,14,0.42)';
      ctx.fillRect(298, 316, 6, 6);
      ctx.fillRect(298, 311, 1, 5); ctx.fillRect(300, 310, 1, 6); ctx.fillRect(302, 311, 1, 5); ctx.fillRect(304, 313, 1, 4);
      ctx.restore();
    }

    // 1B. Live Analog Wall Clock at (422, 46)
    const minAng = ((state.timeSec % 100) / 100) * Math.PI * 2 - Math.PI / 2;
    const hrAng = ((23 + state.timeSec / 100) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.fillStyle = '#d4d0c5'; ctx.beginPath(); ctx.arc(422, 46, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(422, 46); ctx.lineTo(422 + Math.cos(hrAng) * 4.5, 46 + Math.sin(hrAng) * 4.5); ctx.stroke();
    ctx.strokeStyle = state.bloodTriggered ? '#b91c1c' : '#334155'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(422, 46); ctx.lineTo(422 + Math.cos(minAng) * 6.5, 46 + Math.sin(minAng) * 6.5); ctx.stroke();

    // 1C. Standing Fan Motion-Blurred Spinning Blades at (542, 174)
    if (!state.blackoutActive && state.battery > 0) {
      ctx.save();
      ctx.translate(542, 174);
      ctx.fillStyle = 'rgba(203,213,225,0.12)';
      ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(226,232,240,0.42)';
      ctx.lineWidth = 2.4;
      for (let b = 0; b < 3; b++) {
        const ba = state.fanAngle + (b * Math.PI * 2) / 3;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(ba) * 9, Math.sin(ba) * 9); ctx.stroke();
      }
      ctx.restore();
    }

    // 1D. Kettle boiling bar + WeChat blinking ring + Night 2-5 Unlocked Room Props
    if (state.kettle.active) {
      const pct = Math.max(0, 1 - state.kettle.timeLeft / 8.0);
      ctx.fillStyle = 'rgba(10,12,18,0.85)'; ctx.fillRect(260, 152, 24, 4);
      ctx.fillStyle = '#4ade80'; ctx.fillRect(261, 153, Math.round(22 * pct), 2);
      ctx.fillStyle = Math.sin(t * 14) > 0 ? '#f97316' : '#9a3412';
      ctx.fillRect(271, 174, 3, 3);
    } else if (state.kettle.ready) {
      ctx.fillStyle = '#4ade80'; ctx.fillRect(271, 174, 3, 3);
    }

    if (state.wechatUnread > 0) {
      const rad = 5 + ((t * 18) % 14);
      ctx.strokeStyle = `rgba(34,197,94,${Math.max(0, 1 - rad / 19).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(372, 194, rad, 0, Math.PI * 2); ctx.stroke();
    }

    // Night 3+ Prop: Bùa Đồng Tiền (Coin Talisman) hanging beside Door 404 at (364, 294)
    if (nightNum >= 3) {
      const charmSway = Math.sin(t * 2.8) * 1.1;
      const charmReady = state.coinCharmCooldown <= 0;
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(365, 286, 2, 6);
      for (let c = 0; c < 3; c++) {
        const cy = 293 + c * 6;
        const cx = Math.round(366 + charmSway * (c * 0.45));
        ctx.fillStyle = charmReady ? '#d97706' : '#785a3a';
        ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#1c120d';
        ctx.fillRect(cx - 1, cy - 1, 2, 2);
      }
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(Math.round(365 + charmSway), 310, 2, 5);
    }

    // Night 4+ Prop: Hand-Crank Generator at lower-left corner (122, 304)
    if (nightNum >= 4) {
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(119, 323, 28, 6);
      ctx.fillStyle = '#27313d'; ctx.fillRect(120, 306, 24, 18);
      ctx.fillStyle = '#3b4a5c'; ctx.fillRect(121, 307, 22, 7);
      ctx.fillStyle = '#b45309'; ctx.fillRect(124, 315, 9, 6); // copper coil
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(144, 311, 4, 2); ctx.fillRect(147, 307, 2, 6); // crank handle
      ctx.fillStyle = state.generatorCooldown <= 0 ? (Math.sin(t * 6) > 0 ? '#4ade80' : '#16a34a') : '#f59e0b';
      ctx.fillRect(136, 316, 3, 3);
    }

    const dShakeX = state.doorShake > 0.2 ? Math.round((Math.random() - 0.5) * state.doorShake) : 0;
    if (state.doorOpenAmt > 0.25) {
      ctx.fillStyle = 'rgba(24,4,8,0.85)'; ctx.fillRect(292, 282, 56, 74);
    } else {
      if (state.doorHp < 75) { ctx.fillStyle = 'rgba(12,6,10,0.85)'; ctx.fillRect(302 + dShakeX, 294, 2, 18); }
      if (state.doorHp < 45) { ctx.fillStyle = 'rgba(135,24,24,0.85)'; ctx.fillRect(330 + dShakeX, 290, 2, 24); ctx.fillRect(334 + dShakeX, 294, 2, 20); }
      if (state.doorHp < 20) { ctx.fillStyle = 'rgba(220,38,38,0.9)'; ctx.fillRect(314 + dShakeX, 298, 3, 28); }
      // Night 4+ Prop: Dây Xích An Toàn (Safety Chain across Door 404)
      if (nightNum >= 4) {
        if (state.chainIntact) {
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(292 + dShakeX, 316); ctx.quadraticCurveTo(320 + dShakeX, 323, 348 + dShakeX, 316); ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          for (let lx = 296; lx <= 344; lx += 8) ctx.fillRect(lx + dShakeX, 317 + (lx > 308 && lx < 332 ? 2 : 0), 3, 2);
        } else {
          // Broken dangling chain ends
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(292 + dShakeX, 316); ctx.lineTo(300 + dShakeX, 327); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(348 + dShakeX, 316); ctx.lineTo(341 + dShakeX, 326); ctx.stroke();
        }
      }
    }
    ctx.fillStyle = state.bloodTriggered ? 'rgba(220,38,38,0.5)' : 'rgba(250,224,148,0.38)';
    ctx.fillRect(292, 336, 56, 4);
    if (state.activeEvent) { ctx.fillStyle = '#050308'; ctx.fillRect(306, 336, 28, 4); }
    else if (state.corridorShadow.active) { ctx.fillStyle = '#050308'; ctx.fillRect(state.corridorShadow.x, 336, 18, 4); }

    // PASS 2: Y-SORTED CHARACTERS WITH DIRECTIONAL WINDOW SHADOWS + TABLE DEPTH PATCH
    const drawCharShadow = (cx, cy) => {
      // Soft ground shadow leaning away from window (WIN.cx, WIN.cy)
      const leanX = Math.max(-5, Math.min(5, (cx - WIN.cx) * 0.025));
      ctx.save();
      ctx.fillStyle = 'rgba(5,3,10,0.42)';
      ctx.beginPath();
      ctx.ellipse(cx + leanX, cy + 2, 9.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const renderables = [];
    if (tableOverlayCanvas) {
      renderables.push({
        bottomY: 204,
        draw: () => {
          ctx.drawImage(tableOverlayCanvas, 250, 156);
          // Night 2+ Radio LED on top of center table radio at (362, 174)
          if (nightNum >= 2 && !state.blackoutActive && state.battery > 0) {
            const radReady = state.radioCooldown <= 0;
            ctx.fillStyle = radReady ? (Math.sin(t * 7) > 0 ? '#4ade80' : '#fbbf24') : '#78716c';
            ctx.fillRect(361, 173, 3, 3);
            if (radReady && Math.sin(t * 3.5) > 0.2) {
              ctx.strokeStyle = 'rgba(74,222,128,0.5)'; ctx.lineWidth = 1;
              ctx.beginPath(); ctx.arc(363, 168, 5, -Math.PI * 0.8, -Math.PI * 0.2); ctx.stroke();
            }
          }
          // Night 5 Prop: Nghiên Mực Chu Sa & Bút Lông on center table at (314, 188)
          if (nightNum >= 5) {
            ctx.fillStyle = '#18141c'; ctx.fillRect(314, 188, 16, 10);
            ctx.fillStyle = '#dc2626'; ctx.fillRect(316, 190, 9, 6);
            ctx.fillStyle = '#fca5a5'; ctx.fillRect(318, 191, 3, 2);
            // Bamboo brush resting diagonally
            ctx.strokeStyle = '#c89b62'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(327, 196); ctx.lineTo(336, 186); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.fillRect(325, 195, 3, 2);
            // 3 glowing cinnabar pips showing 0/3 -> 3/3 talisman progress
            for (let pi = 0; pi < 3; pi++) {
              ctx.fillStyle = pi < state.talismanCount ? '#f87171' : 'rgba(255,255,255,0.22)';
              ctx.fillRect(314 + pi * 6, 183, 4, 3);
            }
          }
        },
      });
    }

    const p = state.player;
    renderables.push({
      bottomY: p.y + 2,
      draw: () => {
        drawCharShadow(p.x, p.y);
        const fIdx = p.moving ? (Math.floor(p.walkFrame) % 4) : 0;
        const breathe = !p.moving && Math.sin(t * 3.0) > 0.4 ? -1 : 0;
        ctx.drawImage(baked.player[p.dir][fIdx], Math.round(p.x - 16), Math.round(p.y - 44 + breathe));
        if (state.flashlightOn && state.battery > 0 && !roomLit) {
          const ang = mouse.active ? Math.atan2(mouse.y - (p.y - 20), mouse.x - p.x) : 0;
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(Math.round(p.x + Math.cos(ang) * 9) - 1, Math.round(p.y - 18 + Math.sin(ang) * 7) - 1, 3, 3);
        }
      },
    });

    // Draw Auto-Walk destination golden ripple on floor
    if (state.autoWalk && state.autoWalk.ripple && state.phase === 'play' && !state.overlay) {
      const rp = state.autoWalk.ripple;
      const cycle = (rp.t * 1.9) % 1;
      const rRad = 4 + cycle * 12;
      const rAlp = (1 - cycle) * 0.72;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 224, 122, ${rAlp.toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y + 1, rRad, rRad * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255, 228, 132, 0.75)';
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y + 1, 2.5, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    const focusTarget = (state.phase === 'play' && !state.overlay && state.battery > 0)
      ? (state.hoverTarget || state.nearTarget)
      : null;

    const drawNpcSilhouette = (frameCanvas, dx, dy, pulse) => {
      if (!npcOutlineCanvas) {
        npcOutlineCanvas = document.createElement('canvas');
        npcOutlineCanvas.width = 32;
        npcOutlineCanvas.height = 48;
        npcOutlineCtx = npcOutlineCanvas.getContext('2d');
      }
      npcOutlineCtx.globalCompositeOperation = 'source-over';
      npcOutlineCtx.clearRect(0, 0, 32, 48);
      npcOutlineCtx.drawImage(frameCanvas, 0, 0);
      npcOutlineCtx.globalCompositeOperation = 'source-in';
      npcOutlineCtx.fillStyle = `rgba(255, 226, 128, ${(0.78 * pulse).toFixed(2)})`;
      npcOutlineCtx.fillRect(0, 0, 32, 48);
      npcOutlineCtx.globalCompositeOperation = 'source-over';

      ctx.save();
      ctx.drawImage(npcOutlineCanvas, dx - 1.5, dy);
      ctx.drawImage(npcOutlineCanvas, dx + 1.5, dy);
      ctx.drawImage(npcOutlineCanvas, dx, dy - 1.5);
      ctx.drawImage(npcOutlineCanvas, dx, dy + 1.5);
      ctx.restore();
    };

    const drawHoverPoly = (poly, pulse = 1, isSpotlight = false) => {
      if (!poly || poly.length < 3) return;
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(poly[0][0], poly[0][1]);
      for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i][0], poly[i][1]);
      ctx.closePath();

      // Layer 1: Soft golden fill
      ctx.fillStyle = `rgba(255, 214, 102, ${(isSpotlight ? 0.16 : 0.11) * pulse})`;
      ctx.fill();
      // Layer 2: Warm outer glow stroke
      ctx.strokeStyle = `rgba(255, 198, 64, ${(isSpotlight ? 0.52 : 0.35) * pulse})`;
      ctx.lineWidth = isSpotlight ? 6.5 : 5;
      ctx.stroke();
      // Layer 3: Crisp thin golden silhouette outline
      ctx.strokeStyle = `rgba(255, 228, 132, ${(isSpotlight ? 0.98 : 0.92) * pulse})`;
      ctx.lineWidth = isSpotlight ? 2.2 : 1.8;
      ctx.stroke();
      ctx.restore();
    };

    state.npcs.forEach((npc, idx) => {
      const isTranced = Boolean(state.tranceEvent && state.tranceEvent.npcId === npc.id);
      const isNpcFocused = Boolean(focusTarget && focusTarget.id === 'npc' && focusTarget.npcIdx === idx);
      renderables.push({
        bottomY: npc.y + 2,
        draw: () => {
          drawCharShadow(npc.x, npc.y);
          if (isTranced) {
            const trPulse = 0.4 + Math.sin(t * 7) * 0.25;
            ctx.strokeStyle = `rgba(239,68,68,${trPulse.toFixed(2)})`;
            ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.ellipse(npc.x, npc.y + 1, 13, 6, 0, 0, Math.PI * 2); ctx.stroke();
          }
          const sp = baked[npc.spriteKey] || baked.ajie;
          const fIdx = npc.walkFrame > 0 ? (Math.floor(npc.walkFrame) % 4) : 0;
          const breathe = npc.walkFrame === 0 && Math.sin(t * 2.6 + idx) > 0.35 ? -1 : 0;
          const dx = Math.round(npc.x - 16);
          const dy = Math.round(npc.y - 44 + breathe);
          if (isNpcFocused) {
            const pulse = 0.8 + Math.sin(t * 5.2) * 0.2;
            drawNpcSilhouette(sp[npc.dir][fIdx], dx, dy, pulse);
          }
          ctx.drawImage(sp[npc.dir][fIdx], dx, dy);
          if (npc.exhausted) { ctx.fillStyle = '#ef4444'; ctx.fillRect(Math.round(npc.x - 4), Math.round(npc.y - 47), 8, 2); }
        },
      });
    });

    if (state.shadowLurker) {
      const sl = state.shadowLurker;
      renderables.push({
        bottomY: sl.y + 4,
        draw: () => {
          ctx.save(); ctx.globalAlpha = sl.alpha;
          const wb = Math.sin(t * 9) * 2;
          const sg = ctx.createRadialGradient(sl.x + wb, sl.y - 16, 4, sl.x + wb, sl.y - 16, 22);
          sg.addColorStop(0, 'rgba(8,4,14,0.96)'); sg.addColorStop(1, 'rgba(8,4,14,0)');
          ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sl.x + wb, sl.y - 16, 22, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = sl.burn > 0.1 ? '#fbbf24' : '#e2e8f0';
          ctx.fillRect(Math.round(sl.x - 5 + wb), Math.round(sl.y - 20), 3, 3);
          ctx.fillRect(Math.round(sl.x + 3 + wb), Math.round(sl.y - 20), 3, 3);
          if (sl.burn > 0.05) {
            ctx.fillStyle = '#0f172a'; ctx.fillRect(sl.x - 14, sl.y - 38, 28, 4);
            ctx.fillStyle = '#fbbf24'; ctx.fillRect(sl.x - 13, sl.y - 37, Math.round(26 * Math.min(1, sl.burn / 2.5)), 2);
          }
          ctx.restore();
        },
      });
    }

    if (state.zombieAnim) {
      const z = state.zombieAnim;
      renderables.push({
        bottomY: z.y + 8,
        draw: () => ctx.drawImage(baked.zombie, Math.round(z.x - 22 + Math.sin(t * 32) * 2), Math.round(z.y - 56)),
      });
    }

    renderables.sort((a, b) => a.bottomY - b.bottomY);
    renderables.forEach((r) => r.draw());

    // Silhouette Golden Polygon Highlight (hover or nearest interactable)
    if (focusTarget && focusTarget.id !== 'npc') {
      const obj = INTERACTABLES.find((o) => o.id === focusTarget.id);
      if (obj && obj.hoverPoly) {
        const pulse = 0.8 + Math.sin(t * 5.2) * 0.2;
        drawHoverPoly(obj.hoverPoly, pulse, false);
      }
    }

    // 2.5s Unlock Spotlight pulsing golden halo on newly unlocked item(s) of the night
    if (state.unlockSpotlight && state.phase === 'play' && !state.overlay) {
      const spPulse = 0.6 + Math.abs(Math.sin(t * 6.5)) * 0.4;
      state.unlockSpotlight.ids.forEach((uid) => {
        const obj = INTERACTABLES.find((o) => o.id === uid);
        if (!obj) return;
        if (obj.hoverPoly) drawHoverPoly(obj.hoverPoly, spPulse, true);
        const rad = 16 + ((t * 28) % 20);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${(0.82 * (1 - ((rad - 16) / 20))).toFixed(2)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(obj.anchorX, obj.anchorY + 12, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    state.dust.forEach((pt) => { ctx.fillStyle = 'rgba(220,206,186,0.72)'; ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size); });
    state.sparks.forEach((sp) => { ctx.fillStyle = '#7dd3fc'; ctx.fillRect(Math.round(sp.x), Math.round(sp.y), 2, 2); });
    state.smoke.forEach((sm) => { ctx.fillStyle = sm.col; ctx.fillRect(Math.round(sm.x), Math.round(sm.y), 2.5, 2.5); });

    // ---- PASS 3: CINEMATIC DEEP DARKNESS LIGHTMAP (55-65% DARK LIGHTS OFF; 70-75% CURTAINS CLOSED!) ----
    lightCtx.globalCompositeOperation = 'source-over';
    if (lightsDead) {
      // ONLY pitch-black (100% dark) when Battery = 0%
      lightCtx.fillStyle = 'rgb(4,3,7)';
    } else if (!roomLit) {
      // Realistic ~55-65% darkness when ceiling light OFF; drops to ~70-75% when curtains closed + flashlight OFF!
      const hideStealth = (!state.flashlightOn && state.curtainProgress > 0.25)
        ? lerp(1.0, 0.64, state.curtainProgress)
        : lerp(1.0, 0.80, state.curtainProgress);
      const dr = Math.round(lerp(52, 66, bloodGrade) * hideStealth);
      const dg = Math.round(lerp(60, 30, bloodGrade) * hideStealth);
      const db = Math.round(lerp(82, 40, bloodGrade) * hideStealth);
      lightCtx.fillStyle = `rgb(${dr},${dg},${db})`;
    } else {
      const lr = Math.round(lerp(144, 158, bloodGrade) * tubeStrength);
      const lg = Math.round(lerp(150, 100, bloodGrade) * tubeStrength);
      const lb = Math.round(lerp(168, 110, bloodGrade) * tubeStrength);
      lightCtx.fillStyle = `rgb(${lr},${lg},${lb})`;
    }
    lightCtx.fillRect(0, 0, CW, CH);

    // Warm golden-amber Dawn Wash (05:00 sunrise melts crimson darkness away over 1.2s)
    if (state.dawnBlend > 0.01) {
      lightCtx.fillStyle = `rgba(255, 214, 148, ${(state.dawnBlend * 0.85).toFixed(2)})`;
      lightCtx.fillRect(0, 0, CW, CH);
    }

    lightCtx.globalCompositeOperation = 'lighter';
    if (!lightsDead) {
      const addGlow = (gx, gy, r0, r1, col0, col1) => {
        const g = lightCtx.createRadialGradient(gx, gy, r0, gx, gy, r1);
        g.addColorStop(0, col0); g.addColorStop(1, col1);
        lightCtx.fillStyle = g; lightCtx.fillRect(gx - r1, gy - r1, r1 * 2, r1 * 2);
      };

      if (roomLit) {
        const ts = tubeStrength;
        addGlow(320, 198, 22, 235, `rgba(${Math.round(135 * ts)},${Math.round(124 * ts)},${Math.round(112 * ts)},0.92)`, 'rgba(0,0,0,0)');
      } else {
        // Compact subtle dark-adapted vision aura around player (~54px radius, never glows like a bulb!)
        const auraA = (!state.flashlightOn && state.curtainProgress > 0.5) ? 0.18 : 0.25;
        addGlow(p.x, p.y - 18, 6, 54, `rgba(74,80,98,${auraA})`, 'rgba(0,0,0,0)');
      }

      // High-contrast environmental light pools in darkness
      const frA = 0.36 + state.fridgeLightAmt * 0.58;
      addGlow(72, 252, 4, 70 + state.fridgeLightAmt * 38, `rgba(90,200,255,${frA.toFixed(2)})`, 'rgba(0,0,0,0)');

      if (state.kettle.active) addGlow(272, 174, 3, 46, 'rgba(255,152,62,0.75)', 'rgba(0,0,0,0)');

      const phCol = state.wechatUnread > 0 ? (Math.sin(t * 9) > 0 ? 'rgba(52,211,153,0.82)' : 'rgba(248,113,113,0.72)') : 'rgba(56,189,248,0.44)';
      addGlow(372, 194, 2, 36, phCol, 'rgba(0,0,0,0)');

      // Night 2+ Radio LED glow
      if (nightNum >= 2 && !state.blackoutActive) {
        const radA = state.radioCooldown <= 0 ? (0.48 + Math.sin(t * 6) * 0.18) : 0.22;
        addGlow(362, 174, 2, 26, `rgba(74,222,128,${radA.toFixed(2)})`, 'rgba(0,0,0,0)');
      }
      // Night 3+ Coin Charm golden glint
      if (nightNum >= 3) {
        addGlow(366, 298, 2, 24, state.tranceEvent ? 'rgba(250,204,21,0.78)' : 'rgba(245,158,11,0.34)', 'rgba(0,0,0,0)');
      }
      // Night 4+ Generator LED glow
      if (nightNum >= 4) {
        addGlow(136, 316, 2, 28, state.generatorCooldown <= 0 ? 'rgba(74,222,128,0.52)' : 'rgba(245,158,11,0.34)', 'rgba(0,0,0,0)');
      }
      // Night 5 Cinnabar Inkstone crimson glow
      if (nightNum >= 5) {
        const inkA = 0.38 + (state.talismanCount * 0.14) + Math.sin(t * 4) * 0.08;
        addGlow(322, 192, 3, 38, `rgba(239,68,68,${inkA.toFixed(2)})`, 'rgba(0,0,0,0)');
      }

      addGlow(579, 188, 1, 28, state.roomLightOn && !state.blackoutActive ? 'rgba(74,222,128,0.50)' : 'rgba(239,68,68,0.82)', 'rgba(0,0,0,0)');
      addGlow(604, 244, 1, 34, state.blackoutActive ? 'rgba(239,68,68,0.90)' : 'rgba(74,222,128,0.44)', 'rgba(0,0,0,0)');

      if (state.curtainProgress < 0.92) {
        const wVis = 1 - state.curtainProgress;
        const wr = Math.round(lerp(215, 232, bloodGrade));
        const wg = Math.round(lerp(190, 44, bloodGrade));
        const wb = Math.round(lerp(128, 52, bloodGrade));
        addGlow(WIN.cx, 128, 16, 172, `rgba(${wr},${wg},${wb},${(0.76 * wVis).toFixed(2)})`, 'rgba(0,0,0,0)');
      }

      if (!roomLit && state.flashlightOn) {
        const px = p.x, py = p.y - 20;
        let ang = Math.PI / 2;
        if (mouse.active) ang = Math.atan2(mouse.y - py, mouse.x - px);
        else if (p.dir === 'up') ang = -Math.PI / 2;
        else if (p.dir === 'left') ang = Math.PI;
        else if (p.dir === 'right') ang = 0;

        const drawBeam = (len, spread, innerA, midA) => {
          const cg = lightCtx.createRadialGradient(px, py, 8, px, py, len);
          cg.addColorStop(0, `rgba(255,246,218,${innerA})`);
          cg.addColorStop(0.55, `rgba(244,220,174,${midA})`);
          cg.addColorStop(1, 'rgba(0,0,0,0)');
          lightCtx.fillStyle = cg;
          lightCtx.beginPath(); lightCtx.moveTo(px, py);
          lightCtx.arc(px, py, len, ang - spread, ang + spread);
          lightCtx.closePath(); lightCtx.fill();
        };
        drawBeam(248, 0.48, 0.42, 0.18);
        drawBeam(220, 0.34, 0.82, 0.44);
        drawBeam(180, 0.20, 0.62, 0.28);
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(lightCanvas, 0, 0);
    ctx.restore();

    // PASS 4: VOLUMETRIC SHAFTS, EYE SWEEP, SHOCKWAVE, DAWN WARMTH, IMPACT VIGNETTE & FILM GRAIN
    if (!lightsDead && state.curtainProgress < 0.88) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const wVis = 1 - state.curtainProgress;
      const preT = !state.bloodTriggered && state.timeSec >= 95 ? (state.timeSec - 95) / 5 : 0;
      const sr = Math.round(lerp(lerp(245, 220, Math.max(bloodGrade, preT * 0.5)), 255, state.dawnBlend));
      const sg = Math.round(lerp(lerp(214, 34, bloodGrade), 192, state.dawnBlend));
      const sb = Math.round(lerp(lerp(136, 40, bloodGrade), 112, state.dawnBlend));
      const sAlpha = (0.14 + state.dawnBlend * 0.18 + (state.bloodTriggered && !state.dawnActive ? Math.sin(t * 3.2) * 0.035 : 0)) * wVis;
      const shaftG = ctx.createLinearGradient(WIN.cx, WIN.y + 10, WIN.cx, 224);
      shaftG.addColorStop(0, `rgba(${sr},${sg},${sb},${sAlpha.toFixed(3)})`);
      shaftG.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = shaftG;
      ctx.beginPath();
      ctx.moveTo(WIN.x + 4, WIN.y + WIN.h); ctx.lineTo(WIN.x + WIN.w - 4, WIN.y + WIN.h);
      ctx.lineTo(WIN.x + WIN.w + 38, 224); ctx.lineTo(WIN.x - 38, 224);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = `rgba(${sr},${Math.min(255, sg + 60)},${Math.min(255, sb + 60)},${(0.38 * wVis).toFixed(2)})`;
      for (let i = 0; i < 16; i++) {
        const dx = WIN.x - 16 + ((i * 29 + Math.sin(t * 0.8 + i) * 14) % (WIN.w + 32));
        const dy = 102 + ((i * 19 + t * 9) % 116);
        ctx.fillRect(Math.round(dx), Math.round(dy), 1.5, 1.5);
      }
      ctx.restore();
    }

    if (state.eyeSweep.phase === 'sweep' && !state.curtainClosed) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const sweepAng = Math.PI / 2 + state.eyeSweep.angle;
      const swg = ctx.createRadialGradient(WIN.cx, WIN.cy + 14, 10, WIN.cx, WIN.cy + 14, 340);
      swg.addColorStop(0, 'rgba(239,68,68,0.62)'); swg.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = swg;
      ctx.beginPath(); ctx.moveTo(WIN.cx, WIN.cy + 14);
      ctx.arc(WIN.cx, WIN.cy + 14, 340, sweepAng - 0.30, sweepAng + 0.30);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    if (state.shockwaveAlpha > 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = `rgba(239,68,68,${state.shockwaveAlpha.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(WIN.cx, WIN.cy, state.shockwaveR, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }
    if (state.chromaTimer > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.22;
      ctx.drawImage(canvas, -3, 0); ctx.drawImage(canvas, 3, 0);
      ctx.restore();
    }

    const stressVig = state.phase === 'play' && (state.hunger < 25 || state.air < 35) ? 0.58 : 0.38;
    const vg = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.28, CW / 2, CH / 2, CW * 0.68);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, `rgba(6,3,10,${(stressVig * (1 - state.dawnBlend * 0.65)).toFixed(2)})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, CW, CH);

    // Soft 4-corner Crimson Impact Vignette
    if (state.impactVignette > 0.01) {
      const iv = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.22, CW / 2, CH / 2, CW * 0.62);
      iv.addColorStop(0, 'rgba(185, 28, 28, 0)');
      iv.addColorStop(0.65, `rgba(185, 28, 28, ${(state.impactVignette * 0.28).toFixed(2)})`);
      iv.addColorStop(1, `rgba(153, 18, 24, ${(state.impactVignette * 0.78).toFixed(2)})`);
      ctx.fillStyle = iv;
      ctx.fillRect(0, 0, CW, CH);
    }

    const gr = bakeGrainTile();
    ctx.save(); ctx.globalAlpha = 0.04;
    const gx = Math.floor(Math.random() * 64);
    const gy = Math.floor(Math.random() * 64);
    for (let y = -gy; y < CH; y += 128) {
      for (let x = -gx; x < CW; x += 128) ctx.drawImage(gr, x, y);
    }
    ctx.restore();

    if (state.screenFlash > 0.01) {
      ctx.fillStyle = `rgba(${state.flashColor},${state.screenFlash.toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    }
    ctx.restore();
  }

  function gameLoop(nowMs) {
    if (!state.open) return;
    const rawDt = lastFrameTs ? (nowMs - lastFrameTs) / 1000 : 0.016;
    lastFrameTs = nowMs;
    const dt = Math.min(rawDt, 0.05);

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
  // 13. HUD, OBJECTIVE HINT, NEUTRAL PEEPHOLE & PORTRAITS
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
    if (s < 2.5) html = `<div class="rpg-cs-clock">22:55 · TẦNG 4</div><div class="rpg-cs-sub">Hành lang Ký túc xá Tầng 4 chìm trong bóng tối… Đèn tuýp chớp tắt phía trên cửa Phòng 404.</div>`;
    else if (s < 5.0) html = `<div class="rpg-cs-paper"><span class="tok-hz">零点之后，千万别开门</span></div><div class="rpg-cs-sub">Một tờ giấy vàng trượt qua khe cửa: <em>“Sau 00:00, tuyệt đối đừng mở cửa.”</em></div>`;
    else if (s < 7.8) html = `<div class="rpg-cs-sub" style="color:#fecaca;">Ngoài song sắt, vầng trăng nứt đôi mở thành Con Mắt Chảy Máu nhìn thẳng vào Phòng 404…</div>`;
    else html = `<div class="rpg-cs-title-splash">${esc(state.story.titleZh)}</div>`;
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
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;
    let html = '';

    if (state.battery > 0) {
      const labelTgt = state.hoverTarget || state.nearTarget;
      if (labelTgt) {
        const ax = state.hoverTarget ? labelTgt.anchorX : state.player.x;
        const ay = state.hoverTarget ? (labelTgt.anchorY - 8) : (state.player.y - 50);
        const pt = canvasToViewportPx(ax, ay);
        const px = Math.max(120, Math.min(vw - 120, pt.x));
        const py = Math.max(76, Math.min(vh - 64, pt.y));
        const prefix = state.hoverTarget ? '[Click]' : '[Space / Click]';
        html += `<div class="rpg-world-prompt" style="left:${px.toFixed(0)}px;top:${py.toFixed(0)}px">${prefix} ${esc(labelTgt.label)}</div>`;
      }
    }

    state.npcs.forEach((npc) => {
      if (!npc.bubble || now > npc.bubbleUntil) return;
      const pt = canvasToViewportPx(npc.x, npc.y - 50);
      const bx = Math.max(110, Math.min(vw - 110, pt.x));
      const by = Math.max(128, Math.min(vh - 70, pt.y));
      html += `<div class="rpg-npc-bubble" style="left:${bx.toFixed(0)}px;top:${by.toFixed(0)}px"><strong>${esc(npc.name)}:</strong> ${esc(npc.bubble)}</div>`;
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

        <!-- SPLIT TOP-LEFT CLUSTER + OBJECTIVE HINT -->
        <div class="rpg-corner-tl">
          <div class="rpg-tl-row">
            <span class="rpg-title-badge"><span class="zh">${esc(state.story.titleZh)}</span><span>${isPlaying ? `Đêm ${night.night}/5` : '404'}</span></span>
            ${isPlaying ? `<span class="rpg-clock-pill" id="rpg-hud-clock">🌙 23:00</span>` : ''}
            <span class="rpg-fps-badge ${state.showFps ? 'show' : ''}" id="rpg-fps-badge">60 FPS</span>
          </div>
          ${isPlaying ? `
            <div class="rpg-tl-stats">
              <span class="rpg-stat-meter" title="Độ bền Cửa 404">🚪 <span class="rpg-meter-track"><span class="rpg-meter-fill hp" id="rpg-bar-hp" style="width:100%"></span></span> <strong id="rpg-val-hp">100%</strong></span>
              <span class="rpg-stat-meter" id="rpg-stat-bat" title="Pin điện & đèn pin">🔋 <span class="rpg-meter-track"><span class="rpg-meter-fill pwr" id="rpg-bar-bat" style="width:100%"></span></span> <strong id="rpg-val-bat">100%</strong></span>
              <span class="rpg-stat-meter" id="rpg-stat-hun" title="Đói bụng (<25% chậm & giảm giờ cửa)">🍜 <span class="rpg-meter-track"><span class="rpg-meter-fill hun" id="rpg-bar-hun" style="width:100%"></span></span> <strong id="rpg-val-hun">100%</strong></span>
              <span class="rpg-stat-meter" id="rpg-stat-air" title="Không khí / Tỉnh táo">🌬 <span class="rpg-meter-track"><span class="rpg-meter-fill air" id="rpg-bar-air" style="width:100%"></span></span> <strong id="rpg-val-air">100%</strong></span>
            </div>
            <div id="rpg-obj-hint" class="rpg-obj-hint"></div>
          ` : ''}
        </div>

        <!-- SPLIT TOP-RIGHT CLUSTER + SLIM TOAST -->
        <div class="rpg-corner-tr">
          <div class="rpg-tr-controls">
            ${isPlaying ? `
              <button type="button" class="rpg-hud-btn" id="rpg-btn-speed" data-rpg-action="toggle-speed">⏩ x1</button>
              <button type="button" class="rpg-hud-btn" id="rpg-btn-flash" data-rpg-action="toggle-flash">🔦 Bật</button>
              <button type="button" class="rpg-hud-btn" id="rpg-btn-py" data-rpg-action="toggle-py">PY: Bật</button>
              <button type="button" class="rpg-hud-btn" data-rpg-action="open-pause">⏸</button>
            ` : ''}
            <button type="button" class="rpg-hud-btn" id="rpg-btn-mute" data-rpg-action="toggle-mute">🔊</button>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close">✕</button>
          </div>
          <div id="rpg-toast-banner" class="rpg-toast-banner"></div>
        </div>

        <div id="rpg-bat-dead-banner" class="rpg-bat-dead-banner"></div>
        <div id="rpg-overlay-layer" class="rpg-overlay-layer"></div>

        ${isPlaying ? `
          <footer class="rpg-dock-bl">
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-wechat" id="rpg-dock-wechat">💬 WeChat [Q]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-inv" id="rpg-dock-inv">🎒 Kho [E]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-rules">📜 Quy Tắc [R]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="toggle-flash">🔦 [F]</button>
          </footer>
        ` : ''}

        ${isDevUrlFlag() ? '<button type="button" class="rpg-dev-fab" data-rpg-dev="toggle">[DEV]</button>' : ''}
        <aside id="rpg-dev-panel" class="rpg-dev-panel"></aside>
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
    renderDevPanel();
  }

  function bindCanvasEvents() {
    if (!canvas) return;
    canvas.addEventListener('mousemove', (e) => {
      const pt = clientToCanvas(e.clientX, e.clientY);
      mouse.x = pt.x; mouse.y = pt.y; mouse.active = true;
      state.hoverTarget = pickHoverTarget(pt.x, pt.y);
      canvas.style.cursor = state.hoverTarget ? 'pointer' : 'default';
    });
    canvas.addEventListener('mouseleave', () => {
      state.hoverTarget = null;
      canvas.style.cursor = 'default';
    });
    canvas.addEventListener('click', (e) => {
      if (state.phase === 'cutscene') { showTitleScreen(); return; }
      if (state.phase === 'nightIntro') { enterPlayFromIntro(); return; }
      if (state.phase !== 'play' || state.paused || state.overlay || state.dawnActive) return;
      const pt = clientToCanvas(e.clientX, e.clientY);

      const hit = pickHoverTarget(pt.x, pt.y);
      if (hit) {
        if (hit.id === 'npc' && typeof hit.npcIdx === 'number') {
          const n = state.npcs[hit.npcIdx];
          if (!n) return;
          if (Math.hypot(state.player.x - n.x, state.player.y - n.y) < 62) {
            interactWithTarget({ id: 'npc', npcIdx: hit.npcIdx });
          } else {
            const dx = state.player.x - n.x;
            const dy = state.player.y - n.y;
            const d = Math.hypot(dx, dy) || 1;
            startAutoWalkTo(n.x + (dx / d) * 28, n.y + (dy / d) * 20, { id: 'npc', npcIdx: hit.npcIdx });
          }
          return;
        }
        const obj = INTERACTABLES.find((o) => o.id === hit.id);
        if (obj) {
          const sp = obj.standPoint || { x: obj.x + obj.w * 0.5, y: obj.y + obj.h * 0.5 };
          const nearX = Math.max(obj.x, Math.min(state.player.x, obj.x + obj.w));
          const nearY = Math.max(obj.y, Math.min(state.player.y, obj.y + obj.h));
          const dist = Math.min(Math.hypot(state.player.x - nearX, state.player.y - nearY), Math.hypot(state.player.x - sp.x, state.player.y - sp.y));
          if (dist < 62) {
            interactWithTarget({ id: obj.id });
          } else {
            startAutoWalkTo(sp.x, sp.y, { id: obj.id });
          }
          return;
        }
      }

      // Click anywhere on open floor -> smooth A* Auto-Walk avoiding center table & furniture!
      startAutoWalkTo(pt.x, pt.y, null);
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
    const objTxt = computeObjectiveHint();
    const toastActive = state.toast && performance.now() < state.toast.until ? state.toast : null;
    const batDeadTxt = (state.phase === 'play' && state.battery <= 0)
      ? `⚡ PIN 0% — CỬA SẮP VỠ (${Math.max(0, state.batteryDeadTimer).toFixed(1)}s)` : '';

    const stamp = `${clk}|${hp}|${bat}|${hun}|${air}|${objTxt}|${state.timeScale}|${state.flashlightOn}|${state.showPinyin}|${state.showFps}|${Sfx.isMuted()}|${state.wechatUnread}|${state.inventory.length}|${batDeadTxt}|${toastActive ? toastActive.text : ''}`;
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

    const elObj = document.getElementById('rpg-obj-hint');
    if (elObj) {
      elObj.textContent = objTxt;
      elObj.classList.toggle('urgent', objTxt.startsWith('⚠') || objTxt.startsWith('⚔') || objTxt.startsWith('🩸') || objTxt.startsWith('🌀'));
    }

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

  function renderRoadmapHtml(saved) {
    const maxUnlocked = saved ? saved.maxUnlockedNight : 0;
    const currentIdx = saved ? Math.min(saved.currentNight || 0, maxUnlocked) : 0;
    const starsMap = (saved && saved.starsByNight) || {};
    const roadmap = (storyCache && storyCache.roadmap && Array.isArray(storyCache.roadmap.tiers))
      ? storyCache.roadmap
      : null;

    if (!roadmap) {
      return `<div class="rpg-modal-desc">Đang tải bản đồ lộ trình…</div>`;
    }

    const activeTier = roadmap.tiers.find((t) => t.id === state.roadmapTierId) || roadmap.tiers[0];
    state.roadmapTierId = activeTier.id;

    const tabsHtml = roadmap.tiers.map((t) => `
      <button type="button" class="rpg-tier-tab ${t.id === activeTier.id ? 'active' : ''}" data-rpg-tier="${esc(t.id)}">
        <span class="rpg-tier-tab-lbl">${esc(t.label)}</span>
        <span class="rpg-tier-tab-sub">${esc(t.subtitle || '')}</span>
      </button>
    `).join('');

    // Render chapters in bottom-to-top order (Coming-soon higher chapters in mist on top, Episode 1 climbing upward from bottom!)
    const chaptersAsc = (activeTier.chapters || []).slice().reverse();
    let previewNode = null;

    const chaptersHtml = chaptersAsc.map((ch, chIdx) => {
      const isPlayableCh = ch.status === 'playable';
      const nodes = Array.isArray(ch.nodes) ? ch.nodes : [];
      const padTop = 64;
      const stepY = 108;
      const padBottom = 60;
      const trackH = padTop + Math.max(0, nodes.length - 1) * stepY + padBottom;

      // Bottom-to-top climb: index 0 (Night 1) at bottom, index N-1 (Boss) at top!
      const pts = nodes.map((node, i) => {
        const xPct = Math.round((50 + Math.sin(i * 1.15) * 26) * 10) / 10;
        const yPx = padTop + (nodes.length - 1 - i) * stepY;
        const xSvg = (xPct / 100) * 600;
        const nightNum = Number(node.night) || (i + 1);
        const nightIdx = Math.max(0, nightNum - 1);
        const unlocked = isPlayableCh && nightIdx <= maxUnlocked;
        const stars = isPlayableCh ? (starsMap[String(nightNum)] || 0) : 0;
        const isDone = isPlayableCh && (stars > 0 || nightIdx < maxUnlocked);
        const isCurrent = isPlayableCh && nightIdx === currentIdx;
        const isSelected = Boolean(state.selectedMapNode && state.selectedMapNode.id === node.id);
        if (isSelected && unlocked) previewNode = { node, nightIdx, nightNum, stars };
        return { node, i, xPct, yPx, xSvg, nightIdx, nightNum, unlocked, stars, isDone, isCurrent, isSelected };
      });

      const baseSegs = [];
      const glowSegs = [];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i];
        const b = pts[i + 1];
        const midY = ((a.yPx + b.yPx) / 2).toFixed(1);
        const d = `M ${a.xSvg.toFixed(1)} ${a.yPx.toFixed(1)} C ${a.xSvg.toFixed(1)} ${midY}, ${b.xSvg.toFixed(1)} ${midY}, ${b.xSvg.toFixed(1)} ${b.yPx.toFixed(1)}`;
        baseSegs.push(d);
        if (isPlayableCh && b.unlocked) glowSegs.push(d);
      }

      const gradId = `rpg-road-grad-${chIdx}`;
      const svgHtml = `
        <svg class="rpg-smap-svg" viewBox="0 0 600 ${trackH}" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="${gradId}" x1="0%" y1="100%" x2="0%" y2="0%">
              <stop offset="0%" stop-color="#f59e0b" />
              <stop offset="55%" stop-color="#ef4444" />
              <stop offset="100%" stop-color="#b91c1c" />
            </linearGradient>
          </defs>
          ${baseSegs.map((d) => `<path d="${d}" fill="none" stroke="rgba(15,23,42,0.9)" stroke-width="16" stroke-linecap="round" />`).join('')}
          ${baseSegs.map((d) => `<path d="${d}" fill="none" stroke="rgba(148,163,184,0.28)" stroke-width="4.5" stroke-dasharray="8 8" stroke-linecap="round" />`).join('')}
          ${glowSegs.map((d) => `<path d="${d}" fill="none" stroke="rgba(220,38,38,0.36)" stroke-width="12" stroke-linecap="round" />`).join('')}
          ${glowSegs.map((d) => `<path d="${d}" fill="none" stroke="url(#${gradId})" stroke-width="4.5" stroke-linecap="round" />`).join('')}
        </svg>`;

      const nodesHtml = pts.map((p) => {
        const sideCls = p.xPct <= 50 ? 'side-right' : 'side-left';
        const medCls = [
          'rpg-smap-medallion',
          p.node.isBoss ? 'is-boss' : '',
          !p.unlocked ? 'is-locked' : (p.isCurrent ? 'is-current' : (p.isDone ? 'is-done' : '')),
          p.isSelected ? 'is-selected' : '',
        ].filter(Boolean).join(' ');
        const cardCls = [
          'rpg-smap-card',
          sideCls,
          p.node.isBoss ? 'is-boss-card' : '',
          !p.unlocked ? 'is-locked' : '',
          p.isSelected ? 'is-selected' : '',
        ].filter(Boolean).join(' ');
        const iconTxt = !p.unlocked
          ? '🔒'
          : (p.node.isBoss ? '👹' : (p.isDone ? `✓${p.nightNum}` : `${p.nightNum}`));
        const tagsHtml = (p.node.unlockTags || []).map((tg) => `<span class="rpg-smap-tag">${esc(tg)}</span>`).join('');
        const starsHtml = p.isDone
          ? `<span class="rpg-smap-stars">${[1, 2, 3].map((st) => `<span class="${st <= (p.stars || 1) ? 'rpg-smap-star-on' : 'rpg-smap-star-off'}">★</span>`).join('')}</span>`
          : '';
        const clickAttr = p.unlocked
          ? `data-rpg-map-select="${esc(p.node.id)}" data-rpg-night-idx="${p.nightIdx}"`
          : (!isPlayableCh ? 'data-rpg-coming-soon="1"' : 'data-rpg-locked-night="1"');

        return `
          <div class="rpg-smap-node-wrap" style="left:${p.xPct}%;top:${p.yPx}px;">
            <button type="button" class="${medCls}" ${clickAttr} title="${esc(p.node.label + ' · ' + p.node.title)}">
              ${p.isCurrent ? '<span class="rpg-smap-avatar-pin">🧑 Đang ở đây</span>' : (p.node.isBoss ? '<span class="rpg-smap-boss-crest">🧧 BOSS</span>' : '')}
              <span>${iconTxt}</span>
              ${starsHtml}
            </button>
            <div class="${cardCls}" ${clickAttr} role="button">
              <div class="rpg-smap-card-top">
                <span>${esc(p.node.label)}</span>
                <span class="rpg-smap-lesson">${esc(p.node.lesson || '')}</span>
              </div>
              <div class="rpg-smap-card-title">${esc(p.node.title)}</div>
              ${tagsHtml ? `<div class="rpg-smap-tags">${tagsHtml}</div>` : ''}
            </div>
          </div>`;
      }).join('');

      const earnedTotal = isPlayableCh ? pts.reduce((acc, p) => acc + (p.stars || 0), 0) : 0;
      const maxStars = nodes.length * 3;
      const pillText = isPlayableCh
        ? `🌙 MỞ ${Math.min(maxUnlocked + 1, nodes.length)}/${nodes.length}`
        : '🔒 SẮP RA MẮT';

      return `
        <div class="rpg-chapter-block ${isPlayableCh ? '' : 'is-soon'}">
          <div class="rpg-chapter-head">
            <span class="rpg-chapter-title">${esc(ch.title)}</span>
            <span class="rpg-chapter-meta">
              ${isPlayableCh ? `<span class="rpg-chapter-stars">★ ${earnedTotal}/${maxStars}</span>` : ''}
              <span class="rpg-chapter-pill ${isPlayableCh ? '' : 'soon'}">${pillText}</span>
            </span>
          </div>
          <div class="rpg-smap-track" style="height:${trackH}px;">
            ${svgHtml}
            ${nodesHtml}
          </div>
        </div>`;
    }).join('');

    let previewHtml = '';
    if (previewNode) {
      const pn = previewNode.node;
      const starStr = [1, 2, 3].map((st) => (st <= previewNode.stars ? '★' : '☆')).join(' ');
      const tags = (pn.unlockTags || []).map((tg) => `<span class="rpg-smap-tag">${esc(tg)}</span>`).join('');
      previewHtml = `
        <div class="rpg-map-preview">
          <div class="rpg-map-preview-info">
            <div class="rpg-map-preview-kicker">${esc(pn.label)} · ${esc(pn.lesson || '')} ${pn.isBoss ? '· 🧧 BOSS' : ''}</div>
            <div class="rpg-map-preview-title">${esc(pn.title)}</div>
            <div class="rpg-map-preview-stars">Thành tích cao nhất: ${starStr}</div>
            ${tags ? `<div class="rpg-smap-tags">${tags}</div>` : ''}
          </div>
          <div class="rpg-btn-row" style="margin:0;">
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-start-night="${previewNode.nightIdx}">▶ Bắt đầu ${esc(pn.label)}</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-map-preview">✕</button>
          </div>
        </div>`;
    }

    return `
      <div class="rpg-tier-tabs">${tabsHtml}</div>
      <div class="rpg-roadmap-scroll">${chaptersHtml}</div>
      ${previewHtml}`;
  }

  function triggerOverlayEnter(layer) {
    if (!layer) return;
    layer.classList.remove('is-closing', 'is-open');
    void layer.offsetWidth;
    requestAnimationFrame(() => {
      if (layer && !state.overlayClosing) layer.classList.add('is-open');
    });
  }

  function renderOverlayDom() {
    const layer = document.getElementById('rpg-overlay-layer');
    if (!layer) return;
    const night = curNight();

    if (state.phase === 'cutscene') { layer.className = 'rpg-overlay-layer'; layer.innerHTML = ''; return; }

    if (state.phase === 'nightIntro' && night) {
      layer.className = 'rpg-overlay-layer active is-open rpg-night-curtain';
      layer.innerHTML = `
        <div class="rpg-curtain-inner">
          <div class="rpg-curtain-kicker">血月宿舍 · PHÒNG 404 · ${esc(night.subtitle || '')}</div>
          <h2 class="rpg-curtain-title">ĐÊM ${night.night} · ${esc(night.title)}</h2>
          <div class="rpg-curtain-sub">${night.unlockTag ? esc(night.unlockTag) : 'Chuẩn bị bước vào màn đêm…'}</div>
          <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="skip-night-intro" style="margin-top:8px;">Bỏ qua [Space / Click] →</button>
        </div>`;
      return;
    }

    if (state.phase === 'title') {
      const saved = loadProgress();
      const wasOpen = layer.classList.contains('rpg-title-backdrop') && layer.classList.contains('is-open');
      layer.className = `rpg-overlay-layer active rpg-title-backdrop${wasOpen ? ' is-open' : ''}`;
      layer.innerHTML = `
        <div class="rpg-title-panel">
          <div class="rpg-title-head">
            <div>
              <div class="rpg-title-kicker">SINH TỒN KÝ TÚC XÁ 2D PIXEL ART · LỘ TRÌNH HSK</div>
              <h1 class="rpg-title-calli">${esc(state.story.titleZh)}</h1>
              <div class="rpg-title-vi">${esc(state.story.titleVi)}</div>
            </div>
            <div class="rpg-btn-row" style="margin:0;">
              ${saved ? `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="continue-game">▶ Tiếp tục (Đêm ${saved.currentNight + 1})</button>` : ''}
              <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="new-game">↻ Chơi mới</button>
            </div>
          </div>
          ${renderRoadmapHtml(saved)}
          <div class="rpg-title-controls">WASD / Click đi vòng né bàn · Chuột soi Đèn pin [F] · Q WeChat · E Kho · R Quy Tắc · Esc Tạm dừng</div>
        </div>`;
      if (!wasOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.phase === 'nightDone') {
      const unlocks = (night && Array.isArray(night.nextUnlocks) && night.nextUnlocks.length)
        ? `<div class="rpg-unlock-box">
             <div class="rpg-unlock-head">✨ Đêm ${night.night + 1} Mở Khóa Mới</div>
             <ul class="rpg-unlock-list">${night.nextUnlocks.map((u, idx) => `<li style="--stagger:${idx};">${esc(u)}</li>`).join('')}</ul>
           </div>`
        : '';
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-dawn">
          <div class="rpg-modal-kicker">🌅 05:00 · BÌNH MINH ĐÃ LÊN</div>
          <h3 class="rpg-modal-title">Sống sót qua Đêm ${night.night}/5!</h3>
          <div class="rpg-dawn-stars">
            <span id="rpg-dawn-star-1" class="rpg-dawn-star">★</span>
            <span id="rpg-dawn-star-2" class="rpg-dawn-star">★</span>
            <span id="rpg-dawn-star-3" class="rpg-dawn-star">★</span>
          </div>
          <p class="rpg-modal-desc">Cửa ${Math.round(state.doorHp)}% · Chính xác ${state.lastNightAcc}% · Pin ${Math.round(state.battery)}% · Đói ${Math.round(state.hunger)}%.</p>
          ${unlocks}
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="next-night">Sang Đêm ${night.night + 1} →</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="to-title">🗺 Về Bản Đồ</button>
          </div>
        </div>`;
      triggerOverlayEnter(layer);
      return;
    }

    if (state.phase === 'victory') {
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-dawn">
          <div class="rpg-modal-kicker">🎉 THÔNG QUAN PHÒNG 404</div>
          <h3 class="rpg-modal-title">Phong Ấn Trăng Máu Thành Công!</h3>
          <div class="rpg-dawn-stars">
            <span id="rpg-dawn-star-1" class="rpg-dawn-star">★</span>
            <span id="rpg-dawn-star-2" class="rpg-dawn-star">★</span>
            <span id="rpg-dawn-star-3" class="rpg-dawn-star">★</span>
          </div>
          <p class="rpg-modal-desc">Bạn cùng Tiểu Minh, A Kiệt và Lâm Hạo đã sống sót trọn vẹn 5 đêm (57 từ HSK 1 Bài 1–3) và hoàn thành Đại Trận Phong Ấn!<br>Thưởng: <strong style="color:#fde047;">+${state.story.rewardSc || 50} Social Credits</strong>.</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="to-title">🗺 Về Bản Đồ</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close">← Quay về học</button>
          </div>
        </div>`;
      triggerOverlayEnter(layer);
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
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="to-title">🗺 Về Bản Đồ</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close">Thoát</button>
          </div>
        </div>`;
      triggerOverlayEnter(layer);
      return;
    }

    if (!state.overlay) { layer.className = 'rpg-overlay-layer'; layer.innerHTML = ''; return; }
    const sameOverlayOpen = layer.dataset.ovName === state.overlay && layer.classList.contains('is-open');
    layer.dataset.ovName = state.overlay;
    layer.className = `rpg-overlay-layer active${sameOverlayOpen ? ' is-open' : ''}`;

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
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="to-title">🗺 Về Bản Đồ</button>
          </div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'fridge') {
      const rows = ['noodle', 'baozi', 'water', 'tea'].map((fid, rIdx) => {
        const f = foodInfo(fid);
        const qty = state.fridgeStock[fid] || 0;
        if (!f) return '';
        return `
          <div class="rpg-inv-row" style="--stagger:${rIdx};">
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
            <span>🧊 Tủ Lạnh Mini (Thế giới đang tạm dừng)</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Đóng [Esc]</button>
          </div>
          <div class="rpg-inv-grid">${rows}</div>
          <div class="rpg-wc-tip">Hết đồ trong tủ hãy canh mở cửa cho người thật để nhận gói tiếp tế!</div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'doorAction') {
      const hasChain = state.nightIdx >= 3;
      const chainDesc = hasChain
        ? ` Dây Xích An Toàn: <strong style="color:${state.chainIntact ? '#4ade80' : '#f87171'};">${state.chainIntact ? 'Nguyên vẹn (đỡ 1 đòn)' : 'Đã đứt!'}</strong>`
        : '';
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">🚪 CỬA SẮT PHÒNG 404 (HÀNH LANG ĐANG IM ẮNG)</div>
          <p class="rpg-modal-desc">Không khí hiện tại: <strong>${Math.round(state.air)}%</strong> (Khóa kín >150s sẽ ngột ngạt). Độ bền cửa: <strong>${Math.round(state.doorHp)}%</strong>.${chainDesc}</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="start-vent">🌬 Hé cửa thông gió 6 giây</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="start-repair">🔧 Gia cố chốt cửa (+18% HP)</button>
            ${hasChain && !state.chainIntact ? '<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="start-chain-repair">⛓ Sửa Dây Xích An Toàn (1 câu)</button>' : ''}
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button>
          </div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'radio' && state.radioCtx) {
      const { q, feedback } = state.radioCtx;
      const fbHtml = feedback ? `<div class="rpg-feedback ${feedback.type || ''}">${esc(feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker" style="color:#4ade80;">📻 ĐÀI RADIO DÒ SÓNG TẦNG 4 · HSK BÀI 2</div>
          ${fbHtml}
          <div class="rpg-quiz-prompt">Giải 1 câu từ vựng để bắt tần số dự báo lượt gõ cửa tiếp theo (hoặc hé lộ Quy Tắc ẩn):</div>
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Tắt đài [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'tranceWake' && state.tranceWakeCtx) {
      const { npc, q, feedback } = state.tranceWakeCtx;
      const tLine = state.tranceEvent && state.tranceEvent.line;
      const fbHtml = feedback ? `<div class="rpg-feedback ${feedback.type || ''}">${esc(feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-trance-card rpg-npc-card">
          <div class="rpg-modal-kicker">🌀 ĐÁNH THỨC NPC BỊ MÊ MẨN · HSK BÀI 3</div>
          <div class="rpg-npc-dialog-head">
            <img src="${npc.portraitUrl}" alt="${esc(npc.name)}" class="rpg-npc-portrait" draggable="false" style="border-color:#ef4444;filter:contrast(1.15) saturate(0.75);">
            <div class="rpg-knock-box" style="flex:1;min-width:0;border-color:rgba(239,68,68,0.45);">
              <div class="rpg-knock-speaker">
                <span><strong>${esc(npc.name)}</strong> (${esc(npc.zhName)}) đang bị Trăng Máu thôi miên!</span>
                ${tLine ? `<button type="button" class="rpg-hud-btn" data-rpg-speak="${esc(tLine.zh)}">🔊 Nghe</button>` : ''}
              </div>
              ${tLine ? `<div class="rpg-knock-zh">${esc(tLine.zh)}</div><div class="rpg-knock-py tok-py">${esc(tLine.py)}</div>` : ''}
            </div>
          </div>
          ${fbHtml}
          <div class="rpg-quiz-target">Giải 1 câu Bài 3 để gọi ${esc(npc.name)} tỉnh lại ngay: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Lùi lại (dùng Bùa Đồng Tiền) [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'generator' && state.generatorCtx) {
      const { q, feedback } = state.generatorCtx;
      const fbHtml = feedback ? `<div class="rpg-feedback ${feedback.type || ''}">${esc(feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker" style="color:#fbbf24;">⚡ MÁY PHÁT ĐIỆN QUAY TAY · NẠP +22% PIN</div>
          ${fbHtml}
          <div class="rpg-quiz-prompt">Trả lời 1 câu (ưu tiên từ hay sai) để quay nạp +22% Pin${state.bloodTriggered ? ' (⚠ Sau 00:00 tiếng máy sẽ gọi khách tới sớm hơn!)' : ''}:</div>
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'chainRepair' && state.chainRepairCtx) {
      const { q, feedback } = state.chainRepairCtx;
      const fbHtml = feedback ? `<div class="rpg-feedback ${feedback.type || ''}">${esc(feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker" style="color:#93c5fd;">⛓ SỬA DÂY XÍCH AN TOÀN CỬA 404</div>
          ${fbHtml}
          <div class="rpg-quiz-prompt">Giải 1 câu để móc lại Dây Xích An Toàn (đỡ đòn đầu & giảm 1 câu nếu lỡ mở nhầm Zombie):</div>
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'inkstone') {
      const pips = [0, 1, 2].map((i) => `<span class="rpg-talisman-pip ${i < state.talismanCount ? 'lit' : ''}">🧧 Bùa ${i + 1}</span>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-danger">
          <div class="rpg-modal-kicker">🖋 NGHIÊN MỰC CHU SA & BÚT LÔNG · ĐÊM CUỐI</div>
          <h3 class="rpg-modal-title">Tiến độ đại trận trấn trạch: ${state.talismanCount}/3 lá bùa</h3>
          <div class="rpg-talisman-pips">${pips}</div>
          <p class="rpg-modal-desc">Hoàn thành các hành động sau để tích tụ đủ <strong>3/3 lá bùa chu sa</strong>: đẩy lùi Zombie, dò sóng Đài Radio, đánh thức NPC Mê Mẩn, hoặc học nhanh cùng 3 bạn cùng phòng.<br>Khi đủ <strong>3/3</strong> (hoặc tới pha chốt cuối đêm), quay lại đây kích hoạt đại trận viết phong ấn Trăng Máu!</p>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đã hiểu [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'rules') {
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-rules-paper">
          <div class="rpg-rules-head"><span>📜 QUY TẮC SINH TỒN · ĐÊM ${night.night}</span><span class="rpg-seal-stamp">禁</span></div>
          <div class="rpg-rules-sub">${esc(night.title)} (${esc(night.subtitle || '')})</div>
          <ul class="rpg-rules-list">${(night.rules || []).map((r) => `<li>${renderRichText(r)}</li>`).join('')}</ul>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Hạ tờ giấy [R / Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'wechat') {
      const msgsHtml = state.wechatFeed.length
        ? state.wechatFeed.map((m, idx) => `
            <div class="rpg-wc-msg" style="--stagger:${Math.min(idx, 8)};">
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
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'inventory') {
      const counts = {};
      state.inventory.forEach((id) => { counts[id] = (counts[id] || 0) + 1; });
      const entries = Object.keys(counts);
      const listHtml = entries.length
        ? entries.map((id, rIdx) => {
            const it = itemInfo(id);
            const usable = id === 'battery' || id === 'tea' || id === 'noodle';
            return `
              <div class="rpg-inv-row" style="--stagger:${rIdx};">
                <div class="rpg-inv-info">
                  <div class="rpg-inv-name">${it.icon} <strong>${esc(it.name)}</strong> <span class="tok-hz">${esc(it.zh)}</span> <span class="rpg-inv-qty">×${counts[id]}</span></div>
                  <div class="rpg-inv-desc">${esc(it.desc)}</div>
                </div>
                ${usable
                  ? `<button type="button" class="rpg-btn rpg-btn-safe" data-rpg-item="${esc(id)}">${id === 'noodle' ? 'Ăn sống (+10%)' : 'Dùng ngay'}</button>`
                  : '<span class="rpg-inv-passive">Tự kích hoạt</span>'}
              </div>`;
          }).join('')
        : '<div class="rpg-wc-empty">Kho đồ đang trống. Hãy lục Tủ sắt, Thùng mì hoặc Hộp đồ góc trái!</div>';

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-inv-card">
          <div class="rpg-phone-head" style="color:#fde68a;border-color:#443752;">
            <span>🎒 Kho Đồ Phòng 404</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Đóng [E]</button>
          </div>
          <div class="rpg-inv-grid">${listHtml}</div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    // ---- 100% NEUTRAL PEEPHOLE (peephole-shadow.webp + NO VIETNAMESE TRANSLATION + APERTURE ANIMATION!) ----
    if (state.overlay === 'peephole' && state.activeEvent && state.activeEvent.knock) {
      const k = state.activeEvent.knock;
      const forecastHtml = state.nextKnockForecast
        ? `<div class="rpg-radio-forecast ${state.nextKnockForecast.isZombie ? 'is-danger' : ''}">📻 Dự báo Radio: ${esc(state.nextKnockForecast.label)}</div>`
        : '';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-peephole-card">
          ${forecastHtml}
          <div class="rpg-peephole-wrap">
            <div class="rpg-peephole-ring">
              <img src="${ASSET_URLS.peepShadow}" alt="Lỗ mắt thần" class="rpg-peephole-img" draggable="false">
            </div>
            <span class="rpg-peephole-tag">👁 LỖ MẮT THẦN · Có người ngoài cửa</span>
          </div>
          <div class="rpg-knock-box">
            <div class="rpg-knock-speaker">
              <span>Tiếng nói vọng qua cánh cửa sắt:</span>
              <button type="button" class="rpg-hud-btn" data-rpg-speak="${esc(k.zh)}">🔊 Nghe lại TTS</button>
            </div>
            <div class="rpg-knock-zh">${esc(k.zh)}</div>
            <div class="rpg-knock-py tok-py">${esc(k.py)}</div>
          </div>
          <div class="rpg-wc-tip" style="color:#cbd5e1;">Đọc hiểu câu tiếng Trung trên và đối chiếu với Quy Tắc Sinh Tồn để tự phán đoán!</div>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="door-open">🚪 Mở cửa</button>
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="door-repel">🛡 Chặn cửa</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="open-rules">📜 Xem Quy Tắc</button>
          </div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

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
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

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
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    // ---- NPC DIALOG WITH PIXEL-ART PORTRAIT SLIDE-IN ----
    if (state.overlay === 'npc' && state.npcCtx) {
      const { npc, mode, q, feedback } = state.npcCtx;
      const fbHtml = feedback ? `<div class="rpg-feedback ${feedback.type || ''}">${esc(feedback.text)}</div>` : '';
      const hasAnyFood = (state.fridgeStock.baozi > 0 || state.fridgeStock.water > 0 || state.fridgeStock.noodle > 0 || state.fridgeStock.tea > 0);
      const orderActive = npc.order !== 'none';
      const helpRewardLbl = npc.id === 'linhao' ? '+20% HP cửa' : '+18% Pin / +15% HP';
      let bodyHtml = '';
      if (mode === 'quiz' && q) {
        bodyHtml = `
          <div class="rpg-quiz-target">Trả lời 1 câu để ${esc(npc.name)} hỗ trợ (${helpRewardLbl}): <strong>"${esc(q.target.vi)}"</strong></div>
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
              ${orderActive ? '✓ Đang thực hiện lệnh (Bấm hủy)' : esc(npc.def.orderLabel || 'Ra lệnh hỗ trợ')}
            </button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="npc-feed" ${!hasAnyFood ? 'disabled' : ''}>
              🥟 Chia đồ ăn (+35% Đói)
            </button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="npc-help" ${(npc.exhausted || npc.helpCd > 0) ? 'disabled' : ''}>
              ${npc.helpCd > 0 ? `📖 Học nhanh (chờ ${Math.ceil(npc.helpCd)}s)` : `📖 Học nhanh (${helpRewardLbl})`}
            </button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="npc-hint">💡 Gợi ý Quy Tắc</button>
          </div>`;
      }

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-npc-card">
          <div class="rpg-npc-dialog-head">
            <img src="${npc.portraitUrl}" alt="${esc(npc.name)}" class="rpg-npc-portrait" draggable="false">
            <div class="rpg-knock-box" style="flex:1;min-width:0;">
              <div class="rpg-knock-speaker">
                <span><strong>${esc(npc.name)}</strong> (${esc(npc.zhName)}) · Đói: <strong>${Math.round(npc.hunger)}%</strong>${npc.exhausted ? ' (⚠ Kiệt sức!)' : ''}</span>
                <button type="button" class="rpg-hud-btn" data-rpg-speak="${esc(npc.def.zh)}">🔊 Nghe</button>
              </div>
              <div class="rpg-knock-zh">${esc(npc.def.zh)}</div>
              <div class="rpg-knock-py tok-py">${esc(npc.def.py)}</div>
              <div class="rpg-knock-vi">${esc(npc.def.vi)}</div>
            </div>
          </div>
          ${fbHtml}
          ${bodyHtml}
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'boss' && state.bossCtx) {
      const bctx = state.bossCtx;
      const item = bctx.queue[bctx.idx] || bctx.queue[0];
      const pct = Math.max(0, (bctx.timeLeft / bctx.maxTime) * 100);
      const isUrgent = bctx.timeLeft <= 8.0;
      const orbsHtml = bctx.queue.map((_, idx) => {
        const cls = idx < bctx.idx ? 'done' : (idx === bctx.idx ? 'active' : '');
        return `<span class="rpg-boss-orb ${cls}">${idx < bctx.idx ? '✓' : idx + 1}</span>`;
      }).join('');
      const hasTal = state.inventory.includes('talisman');
      const costLbl = hasTal ? '1 Bùa' : (state.battery >= 15 ? '-12% Pin' : '-12% HP');
      const hintDisabled = bctx.hintCd > 0 || bctx.hintFlashActive || bctx.advancing;
      const hintTxt = bctx.hintCd > 0 ? `✨ Lóe Bùa (${Math.ceil(bctx.hintCd)}s)` : `✨ Lóe Bùa 1s (${costLbl})`;

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-boss-card">
          <div class="rpg-boss-head">
            <div class="rpg-modal-kicker" style="margin:0;">🧧 ẤN PHONG ẤN ${bctx.idx + 1} / ${bctx.queue.length} · VIẾT MÙ KHÔNG KHUÔN</div>
            <div class="rpg-boss-orbs">${orbsHtml}</div>
          </div>
          <div class="rpg-boss-timer-row">
            <div class="rpg-boss-track"><div id="rpg-boss-bar" class="rpg-boss-bar ${isUrgent ? 'urgent' : ''}" style="width:${pct}%"></div></div>
            <span id="rpg-boss-sec" class="rpg-boss-sec ${isUrgent ? 'urgent' : ''}">${Math.max(0, bctx.timeLeft).toFixed(1)}s</span>
          </div>
          <div class="rpg-seal-wrap">
            <div id="rpg-boss-writer" class="rpg-seal-box"></div>
            <div class="rpg-seal-info">
              <div class="rpg-boss-meaning-box">
                <div class="rpg-boss-meaning-lbl">Viết chữ Hán tương ứng lên tờ bùa chu sa</div>
                <div class="rpg-boss-meaning-vi">${esc(item.vi)}</div>
                <div class="rpg-boss-meaning-py tok-py">${esc(item.pinyin)}</div>
              </div>
              <div id="rpg-boss-note" class="rpg-boss-note ${bctx.mistakeOk ? 'ok' : ''}">${esc(bctx.mistakeMsg || 'Sai nét: -6% HP cửa · Hết 30s: -22% HP cửa')}</div>
              <div class="rpg-btn-row">
                <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-speak="${esc(item.char)}">🔊 Nghe phát âm</button>
                <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="boss-reset">↺ Xóa nét viết lại</button>
                <button type="button" id="rpg-boss-hint-btn" class="rpg-btn rpg-btn-amber" data-rpg-action="boss-hint" ${hintDisabled ? 'disabled' : ''}>${hintTxt}</button>
              </div>
            </div>
          </div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
    }
  }

  // ============================================================
  // 14. HIDDEN DEV TEST MENU (F9 / ?dev=1 ONLY)
  // ============================================================
  function renderDevPanel() {
    const panel = document.getElementById('rpg-dev-panel');
    if (!panel) return;
    panel.classList.toggle('open', Boolean(state.devOpen));
    if (!state.devOpen) { panel.innerHTML = ''; return; }

    const nightBtns = [0, 1, 2, 3, 4].map((i) => `
      <button type="button" class="rpg-dev-btn ${state.phase === 'play' && state.nightIdx === i ? 'active' : ''}" data-rpg-dev-night="${i}">Đ${i + 1}</button>
    `).join('');

    panel.innerHTML = `
      <div class="rpg-dev-head">
        <span>🛠 DEV TEST MENU [F9]</span>
        <button type="button" class="rpg-hud-btn" data-rpg-dev="toggle" style="padding:2px 6px;">✕</button>
      </div>

      <div class="rpg-dev-sec">
        <div class="rpg-dev-sec-title">⏱ Thời gian & Tốc độ</div>
        <div class="rpg-dev-row">
          <button type="button" class="rpg-dev-btn" data-rpg-dev="time-2357">23:57</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="time-0200">02:00</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="time-0456">04:56</button>
          <button type="button" class="rpg-dev-btn ${state.timeScale === 10 ? 'active' : ''}" data-rpg-dev="speed-10">⏩ x10</button>
        </div>
      </div>

      <div class="rpg-dev-sec">
        <div class="rpg-dev-sec-title">🌙 Tiến trình & Chọn Đêm</div>
        <div class="rpg-dev-row">${nightBtns}</div>
        <div class="rpg-dev-row">
          <button type="button" class="rpg-dev-btn" data-rpg-dev="unlock-all">🔓 Mở khóa 5 Đêm</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="finish-night">🌅 Qua đêm ngay</button>
          <button type="button" class="rpg-dev-btn danger" data-rpg-dev="reset-save">🗑 Reset Save</button>
        </div>
        <label class="rpg-dev-check">
          <input type="checkbox" data-rpg-dev-check="skip-intro" ${state.devSkipIntro ? 'checked' : ''}>
          <span>Bỏ qua Intro 10s (vào thẳng Title)</span>
        </label>
      </div>

      <div class="rpg-dev-sec">
        <div class="rpg-dev-sec-title">⚡ Gọi nóng Sự kiện (bỏ qua breather)</div>
        <div class="rpg-dev-row">
          <button type="button" class="rpg-dev-btn" data-rpg-dev="ev-knock-real">🚪 Gõ (Thật)</button>
          <button type="button" class="rpg-dev-btn danger" data-rpg-dev="ev-knock-zombie">🧟 Gõ (Zombie)</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="ev-knock-hao">🧑 Lâm Hạo</button>
        </div>
        <div class="rpg-dev-row">
          <button type="button" class="rpg-dev-btn danger" data-rpg-dev="ev-eye-sweep">👁 Trăng quét</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="ev-shadow">🔦 Bóng Đen</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="ev-blackout">⚡ Cúp điện</button>
        </div>
        <div class="rpg-dev-row">
          <button type="button" class="rpg-dev-btn danger" data-rpg-dev="ev-trance">🌀 NPC Mê Mẩn</button>
          <button type="button" class="rpg-dev-btn danger" data-rpg-dev="ev-boss">🩸 Boss Đêm 5 (门)</button>
        </div>
      </div>

      <div class="rpg-dev-sec">
        <div class="rpg-dev-sec-title">🧪 Chỉ số & Kho đồ</div>
        <div class="rpg-dev-row">
          <button type="button" class="rpg-dev-btn ${state.devGodMode ? 'active' : ''}" data-rpg-dev="toggle-god">🛡 Bất tử: ${state.devGodMode ? 'BẬT' : 'TẮT'}</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="stat-full">💯 Full 100%</button>
        </div>
        <div class="rpg-dev-row">
          <button type="button" class="rpg-dev-btn danger" data-rpg-dev="stat-bat2">🔋 Pin 2%</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="stat-hun15">🍜 Đói 15%</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="stat-hp20">🚪 Cửa 20%</button>
          <button type="button" class="rpg-dev-btn" data-rpg-dev="stat-air15">🌬 Khí 15%</button>
        </div>
        <div class="rpg-dev-row">
          <button type="button" class="rpg-dev-btn" data-rpg-dev="full-inv">🎒 Full Kho, Tủ lạnh & Bùa (3/3)</button>
        </div>
      </div>`;
  }

  function ensureDevPlay(nightOverride = null) {
    if (nightOverride !== null) {
      beginNight(nightOverride, true);
      return;
    }
    if (state.phase !== 'play') beginNight(state.nightIdx, true);
  }

  function handleDevAction(cmd) {
    if (cmd === 'toggle') {
      state.devOpen = !state.devOpen;
      renderDevPanel();
      return;
    }

    if (cmd === 'unlock-all') {
      saveProgress(4, state.nightIdx);
      if (state.phase === 'title') renderOverlayDom();
      showToast('🔓 [DEV] Đã mở khóa cả 5 Đêm trong save!', 'ok', 2800);
      renderDevPanel();
      return;
    }

    if (cmd === 'reset-save') {
      try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
      state.inventory = ['battery'];
      state.missedWords = new Set();
      if (state.phase === 'title') renderOverlayDom();
      showToast('🗑 [DEV] Đã xóa sạch Save (moyun_rpg_progress_v1)!', '', 2800);
      renderDevPanel();
      return;
    }

    if (cmd === 'finish-night') {
      ensureDevPlay();
      finishNight();
      renderDevPanel();
      return;
    }

    if (cmd === 'speed-10') {
      state.timeScale = state.timeScale === 10 ? 1 : 10;
      updateHudDom();
      renderDevPanel();
      showToast(state.timeScale === 10 ? '⏩ [DEV] Bật tua nhanh x10!' : '⏩ [DEV] Về tốc độ x1.', '', 2200);
      return;
    }

    if (cmd === 'time-2357' || cmd === 'time-0200' || cmd === 'time-0456') {
      ensureDevPlay();
      state.paused = false;
      state.overlay = null;
      if (cmd === 'time-2357') {
        state.timeSec = 94.6;
        state.preEclipseHush = false;
        state.bloodTriggered = false;
        state.eclipseTimer = 0;
        state.eclipseEyeFired = false;
        Sfx.setAmbient('dusk');
        showToast('⏱ [DEV] Nhảy tới 23:57 — chuẩn bị xem chuyển cảnh Trăng Máu!', '', 3000);
      } else if (cmd === 'time-0200') {
        state.timeSec = 300;
        state.preEclipseHush = true;
        state.bloodTriggered = true;
        state.eclipseTimer = 4.5;
        state.eclipseEyeFired = true;
        Sfx.setAmbient('blood');
        showToast('⏱ [DEV] Nhảy tới 02:00 (Trăng Máu)!', '', 2600);
      } else {
        state.timeSec = 593.5;
        state.preEclipseHush = true;
        state.bloodTriggered = true;
        state.eclipseTimer = 4.5;
        state.eclipseEyeFired = true;
        Sfx.setAmbient('blood');
        showToast('⏱ [DEV] Nhảy tới 04:56 — sắp lên Bình Minh 05:00!', '', 2800);
      }
      renderOverlayDom();
      updateHudDom();
      renderDevPanel();
      return;
    }

    if (cmd === 'toggle-god') {
      state.devGodMode = !state.devGodMode;
      if (state.devGodMode) {
        state.doorHp = 100; state.battery = 100; state.hunger = 100; state.air = 100;
        state.lockedDoorSec = 0; state.batteryDeadTimer = 0;
      }
      updateHudDom();
      renderDevPanel();
      showToast(state.devGodMode ? '🛡 [DEV] Bật Bất tử (God Mode)!' : '🛡 [DEV] Tắt Bất tử.', 'ok', 2200);
      return;
    }

    if (cmd === 'stat-full') {
      ensureDevPlay();
      state.doorHp = 100; state.battery = 100; state.hunger = 100; state.air = 100;
      state.lockedDoorSec = 0; state.batteryDeadTimer = 0;
      state.npcs.forEach((n) => { n.hunger = 100; n.exhausted = false; });
      updateHudDom();
      showToast('💯 [DEV] Full 100% toàn bộ chỉ số & NPC!', 'ok', 2400);
      return;
    }

    if (cmd === 'stat-bat2' || cmd === 'stat-hun15' || cmd === 'stat-hp20' || cmd === 'stat-air15') {
      ensureDevPlay();
      state.devGodMode = false;
      if (cmd === 'stat-bat2') { state.battery = 2; state.batteryDeadTimer = 0; showToast('🔋 [DEV] Ép Pin = 2% (test sập nguồn)!', 'err', 2600); }
      else if (cmd === 'stat-hun15') { state.hunger = 15; showToast('🍜 [DEV] Ép Đói = 15%!', 'err', 2400); }
      else if (cmd === 'stat-hp20') { state.doorHp = 20; showToast('🚪 [DEV] Ép HP Cửa = 20%!', 'err', 2400); }
      else { state.air = 15; state.lockedDoorSec = 160; showToast('🌬 [DEV] Ép Tỉnh táo / Không khí = 15%!', 'err', 2400); }
      updateHudDom();
      renderDevPanel();
      return;
    }

    if (cmd === 'full-inv') {
      ensureDevPlay();
      state.inventory = ['lock', 'lock', 'battery', 'battery', 'tea', 'talisman'];
      state.fridgeStock = { noodle: 5, baozi: 5, water: 5, tea: 5 };
      state.chainIntact = true;
      state.talismanCount = 3;
      state.radioCooldown = 0;
      state.coinCharmCooldown = 0;
      state.generatorCooldown = 0;
      state.repairCooldown = 0;
      updateHudDom();
      if (state.overlay) renderOverlayDom();
      showToast('🎒 [DEV] Đã nạp Full Kho, Tủ lạnh, Xích cửa & 3/3 Bùa Chu Sa!', 'ok', 3000);
      return;
    }

    // ---- HOT-SPAWN EVENTS (bypass breather & clear blocking major event!) ----
    const prepEvent = (forcedNight = null) => {
      ensureDevPlay(forcedNight);
      state.paused = false;
      state.overlay = null;
      state.eventBreatherSec = 0;
      state.activeEvent = null;
      state.tranceEvent = null;
      state.eyeSweep.phase = 'idle';
      state.windowShadow.active = false;
    };

    if (cmd === 'ev-knock-real' || cmd === 'ev-knock-zombie') {
      prepEvent();
      const wantZ = cmd === 'ev-knock-zombie';
      const night = curNight();
      const list = (night && night.knocks) || [];
      const found = list.find((k) => Boolean(k.isZombie) === wantZ) || {
        speaker: wantZ ? 'Kẻ giả dạng (Test)' : 'Bạn phòng 403 (Test)',
        zh: wantZ ? '喂！我没有名字，再见！快开门！' : '你好！请问你们在吗？我带了充电宝。',
        py: wantZ ? 'Wèi! Wǒ méiyǒu míngzi, zàijiàn! Kuài kāimén!' : 'Nǐ hǎo! Qǐngwèn nǐmen zài ma? Wǒ dài le chōngdiànbǎo.',
        vi: wantZ ? 'Này! Ta không có tên, tạm biệt!' : 'Xin chào! Xin hỏi các bạn có ở đó không?',
        isZombie: wantZ,
        reason: wantZ ? 'Test Zombie vi phạm Quy Tắc' : 'Test Người thật đúng Quy Tắc',
      };
      state.activeEvent = { type: 'knock', knock: found, timer: 0 };
      state.doorShake = 4;
      Sfx.knock();
      renderOverlayDom();
      updateHudDom();
      showToast(wantZ ? '🧟 [DEV] Đã gọi Gõ cửa (Zombie)!' : '🚪 [DEV] Đã gọi Gõ cửa (Người thật)!', '', 3000);
      return;
    }

    if (cmd === 'ev-knock-hao') {
      prepEvent();
      state.activeEvent = {
        type: 'knock',
        knock: {
          speaker: 'Lâm Hạo (Phòng 403)',
          zh: '你好！我叫林浩，是403室的中国大学生，请问可以开门吗？',
          py: 'Nǐ hǎo! Wǒ jiào Lín Hào, shì 403 shì de Zhōngguó dàxuéshēng, qǐngwèn kěyǐ kāimén ma?',
          vi: 'Xin chào! Mình tên Lâm Hạo, là sinh viên phòng 403, mở cửa giúp mình nhé?',
          isZombie: false,
          isHaoArrival: true,
          reason: 'Xưng rõ tên 叫林浩 và danh tính 中国大学生 — chính là Lâm Hạo phòng 403!',
        },
        timer: 0,
      };
      state.doorShake = 4;
      Sfx.knock();
      renderOverlayDom();
      updateHudDom();
      showToast('🧑 [DEV] Lâm Hạo (P.403) đang gõ cửa xin vào!', 'ok', 3200);
      return;
    }

    if (cmd === 'ev-eye-sweep') {
      prepEvent();
      state.bloodTriggered = true;
      state.preEclipseHush = true;
      state.eclipseTimer = 4.5;
      state.eclipseEyeFired = true;
      state.eyeSweep = { phase: 'warn', timer: 3.5, nextIn: 70, angle: 0, spotted: false };
      Sfx.eyeWarn();
      Sfx.setAmbient('blood');
      renderOverlayDom();
      updateHudDom();
      showToast('👁 [DEV] Kích hoạt Trăng Máu quét phòng (3.5s cảnh báo)!', 'err', 3400);
      return;
    }

    if (cmd === 'ev-shadow') {
      prepEvent();
      state.roomLightOn = false;
      state.shadowLurker = { x: 146, y: 298, burn: 0, alpha: 0.45 };
      Sfx.breath();
      renderOverlayDom();
      updateHudDom();
      showToast('🔦 [DEV] Đã gọi Bóng Đen ở góc trái dưới — rọi đèn pin [F]!', 'err', 3400);
      return;
    }

    if (cmd === 'ev-blackout') {
      prepEvent();
      state.blackoutActive = true;
      state.roomLightOn = false;
      state.screenShake = 5;
      Sfx.zap();
      renderOverlayDom();
      updateHudDom();
      showToast('⚡ [DEV] Đã kích hoạt Cúp điện — gạt Cầu dao tường phải!', 'err', 3400);
      return;
    }

    if (cmd === 'ev-trance') {
      prepEvent();
      state.tranceWardSec = 0;
      const victim = state.npcs[0];
      if (victim) {
        const lines = (state.story && state.story.tranceLines) || [
          { zh: '外面的朋友在叫我…他是女老师…我要去开门！', py: 'Wàimiàn de péngyou zài jiào wǒ… tā shì nǚ lǎoshī… wǒ yào qù kāimén!', vi: 'Người bạn ngoài kia đang gọi mình…' },
        ];
        const line = lines[Math.floor(Math.random() * lines.length)];
        state.tranceEvent = { npcId: victim.id, timer: 20, maxTime: 20, line };
        Sfx.eyeWarn();
        npcSay(victim.id, `🌀 ${line.zh}`, 19000);
        showToast(`🌀 [DEV] ${victim.name} bị Mê Mẩn (20s) — đánh thức hoặc bấm Bùa Đồng Tiền!`, 'err', 3600);
      }
      renderOverlayDom();
      updateHudDom();
      return;
    }

    if (cmd === 'ev-boss') {
      prepEvent(state.nightIdx === 4 ? null : 4);
      state.talismanCount = 3;
      triggerBossRitual(true);
      renderDevPanel();
    }
  }

  // ============================================================
  // 15. INPUT & CLICK HANDLERS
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
    const devCheck = e.target.closest('[data-rpg-dev-check]');
    if (devCheck && devCheck.dataset.rpgDevCheck === 'skip-intro') {
      state.devSkipIntro = Boolean(devCheck.checked);
      setDevSkipIntro(state.devSkipIntro);
      showToast(state.devSkipIntro ? '✓ [DEV] Lần sau mở game sẽ bỏ qua Intro 10s.' : '✓ [DEV] Đã bật lại Intro 10s.', '', 2400);
      return;
    }
    const devNightBtn = e.target.closest('[data-rpg-dev-night]');
    if (devNightBtn) {
      beginNight(Number(devNightBtn.dataset.rpgDevNight), true);
      renderDevPanel();
      return;
    }
    const devBtn = e.target.closest('[data-rpg-dev]');
    if (devBtn) { handleDevAction(devBtn.dataset.rpgDev); return; }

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
    const tierBtn = e.target.closest('[data-rpg-tier]');
    if (tierBtn) {
      state.roadmapTierId = tierBtn.dataset.rpgTier;
      state.selectedMapNode = null;
      Sfx.switchClick();
      renderOverlayDom();
      return;
    }
    const comingBtn = e.target.closest('[data-rpg-coming-soon]');
    if (comingBtn) {
      Sfx.switchClick();
      showToast('🔒 Sắp mở khóa trong bản cập nhật HSK tiếp theo!', '', 2600);
      return;
    }
    const lockedBtn = e.target.closest('[data-rpg-locked-night]');
    if (lockedBtn) {
      Sfx.wrong();
      showToast('🔒 Hãy vượt qua các đêm trước để mở khóa chặng này!', '', 2400);
      return;
    }
    const mapNodeBtn = e.target.closest('[data-rpg-map-select]');
    if (mapNodeBtn) {
      const nodeId = mapNodeBtn.dataset.rpgMapSelect;
      const nightIdx = Number(mapNodeBtn.dataset.rpgNightIdx);
      Sfx.switchClick();
      state.selectedMapNode = { id: nodeId, nightIdx };
      renderOverlayDom();
      return;
    }
    const startNightBtn = e.target.closest('[data-rpg-start-night]');
    if (startNightBtn) {
      continueSavedGame(Number(startNightBtn.dataset.rpgStartNight));
      return;
    }

    const actBtn = e.target.closest('[data-rpg-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.rpgAction;

    if (act === 'close') close();
    else if (act === 'skip-cutscene' || act === 'to-title') showTitleScreen();
    else if (act === 'skip-night-intro') enterPlayFromIntro();
    else if (act === 'close-map-preview') { state.selectedMapNode = null; renderOverlayDom(); }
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
      closeOverlay(true); state.ventTimer = 6.0; Sfx.lockClick();
      showToast('🌬 Đang hé cửa thông gió (6s)… Có động tĩnh hãy đóng sập ngay!', '', 3400);
    } else if (act === 'start-repair') { closeOverlay(true); startDoorRepair(); }
    else if (act === 'start-chain-repair') { closeOverlay(true); startChainRepair(); }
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
        const wantOrder = npc.id === 'xiaoming' ? 'guardWindow' : (npc.id === 'linhao' ? 'fixDoor' : 'braceDoor');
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
        spawnFloatText(`🥟 ${npc.name} +35% Đói`, '#fde68a');
        npcSay(npc.id, '谢谢你！我有力气了！(Cảm ơn bạn! Có sức lại rồi!)', 4000);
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
      if (state.devOpen) renderDevPanel();
    } else if (act === 'toggle-flash') {
      if (state.battery > 0 && !state.paused) { Sfx.switchClick(); state.flashlightOn = !state.flashlightOn; updateHudDom(); }
    } else if (act === 'toggle-py') {
      state.showPinyin = !state.showPinyin; saveProgress(state.nightIdx, state.nightIdx); updateHudDom();
      if (state.overlay === 'pause') renderOverlayDom();
    } else if (act === 'toggle-fps') {
      state.showFps = !state.showFps; saveProgress(state.nightIdx, state.nightIdx); updateHudDom();
      if (state.overlay === 'pause') renderOverlayDom();
    } else if (act === 'toggle-mute') { Sfx.toggleMute(); updateHudDom(); }
    else if (act === 'door-open') handleDoorDecision('open');
    else if (act === 'door-repel') handleDoorDecision('repel');
    else if (act === 'next-night') beginNight(state.nightIdx + 1);
    else if (act === 'retry-night') beginNight(state.nightIdx);
    else if (act === 'boss-reset') {
      if (state.overlay === 'boss' && state.bossCtx && !state.bossCtx.advancing) {
        Sfx.switchClick();
        mountBossWriter(false);
      }
    } else if (act === 'boss-hint') {
      if (state.overlay === 'boss' && state.bossCtx) triggerBossHintFlash();
    } else if (act === 'boss-fallback') {
      if (state.overlay === 'boss' && state.bossCtx) completeCurrentBossSeal();
    }
  }

  function onKeydown(e) {
    if (!state.open) return;
    if (e.key === 'F9') {
      e.preventDefault();
      state.devOpen = !state.devOpen;
      renderDevPanel();
      return;
    }
    const k = e.key.toLowerCase();

    if (state.phase === 'cutscene' && (k === ' ' || k === 'escape' || k === 'enter')) {
      e.preventDefault(); showTitleScreen(); return;
    }
    if (state.phase === 'nightIntro' && (k === ' ' || k === 'escape' || k === 'enter')) {
      e.preventDefault(); enterPlayFromIntro(); return;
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

    if (k === 'w' || e.key === 'ArrowUp') { keys.w = true; state.autoWalk = null; if (!state.overlay) e.preventDefault(); }
    if (k === 's' || e.key === 'ArrowDown') { keys.s = true; state.autoWalk = null; if (!state.overlay) e.preventDefault(); }
    if (k === 'a' || e.key === 'ArrowLeft') { keys.a = true; state.autoWalk = null; if (!state.overlay) e.preventDefault(); }
    if (k === 'd' || e.key === 'ArrowRight') { keys.d = true; state.autoWalk = null; if (!state.overlay) e.preventDefault(); }

    if (state.phase !== 'play' || state.dawnActive) return;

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
    // Kill root scrollbar & scrollbar-gutter cleanly (even in F11 fullscreen!)
    if (!state.open) {
      savedHtmlOverflow = document.documentElement.style.overflow;
      savedBodyOverflow = document.body.style.overflow;
      savedScrollY = window.scrollY || document.documentElement.scrollTop || 0;
    }
    document.documentElement.classList.add('moyun-rpg-open');
    document.body.classList.add('moyun-rpg-open');
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    window.scrollTo(0, 0);

    bakeSprites();
    bakeGrainTile();
    preloadAssets();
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
    state.devOpen = false;
    state.devSkipIntro = getDevSkipIntro();
    keys.w = keys.a = keys.s = keys.d = false;
    // Always play full 10s cinematic intro by default; skip ONLY when ?dev=1 or Dev Menu Skip Intro checkbox is enabled!
    if (isDevUrlFlag() || state.devSkipIntro) showTitleScreen();
    else startCutscene();
    requestAnimationFrame(() => rootEl.classList.add('open'));
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('keyup', onKeyup);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('keyup', onKeyup);
    lastFrameTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(gameLoop);
  }

  function close() {
    state.open = false;
    state.paused = false;
    state.devOpen = false;
    state.bossCtx = null;
    state.autoWalk = null;
    state.hoverTarget = null;
    state.selectedMapNode = null;
    state.impactTimer = 0;
    state.pendingImpactFn = null;
    state.dawnActive = false;
    state.overlayClosing = false;
    teardownBossWriter();
    clearDawnTimers();
    if (overlayCloseTimer) { clearTimeout(overlayCloseTimer); overlayCloseTimer = 0; }
    if (quizPickTimer) { clearTimeout(quizPickTimer); quizPickTimer = 0; }
    keys.w = keys.a = keys.s = keys.d = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    Sfx.shutdown();
    if (rootEl) rootEl.classList.remove('open');
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('keyup', onKeyup);
    // Restore host page scroll & classes cleanly!
    document.documentElement.classList.remove('moyun-rpg-open');
    document.body.classList.remove('moyun-rpg-open');
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.overflow = savedBodyOverflow;
    if (savedScrollY > 0) window.scrollTo(0, savedScrollY);
  }

  window.MoyunRPG = { open, close };
})();
