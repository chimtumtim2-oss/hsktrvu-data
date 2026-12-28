(() => {
  'use strict';

  const STORY_URL = './rpg/story.json?v=3';
  const SAVE_KEY = 'moyun_rpg_progress_v1';
  const CW = 480;
  const CH = 270;
  const FOV = Math.PI / 2.75; // ~65 deg horizontal FOV
  const ROOM_W = 8.0;
  const ROOM_H = 7.0;
  const NIGHT_DURATION_SEC = 600; // 10 real minutes: 23:00 -> 05:00 (100s / in-game hour)
  const MIDNIGHT_SEC = 100;
  const BOSS_TIME_SEC = 540;
  const SYS_LOCK_TIME = 11.0; // 11 seconds per System Lock question

  let storyCache = null;
  let rootEl = null;
  let canvas = null;
  let ctx = null;
  let activeWriter = null;
  let rafId = 0;
  let lastFrameTs = 0;
  let heartbeatAcc = 0;
  let stepAcc = 0;
  let slamSfxAcc = 0;
  let tickSfxAcc = 0;
  let shadowTimer = 14;
  let introTimer = null;
  let pointerLocked = false;
  let dragLook = { active: false, lastX: 0, lastY: 0, moved: false };
  const zBuffer = new Float32Array(CW);

  // ============================================================
  // 1. WEB AUDIO API HORROR SYNTHESIZER (NO MP3 NEEDED)
  // ============================================================
  const Sfx = (() => {
    let ac = null;
    let muted = false;

    function ctxAudio() {
      if (muted) return null;
      if (!ac) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ac = new AC();
      }
      if (ac.state === 'suspended') {
        try { ac.resume(); } catch (_) {}
      }
      return ac;
    }

    function noiseBuffer(a, dur) {
      const len = Math.max(1, Math.floor(a.sampleRate * dur));
      const buf = a.createBuffer(1, len, a.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    }

    function tone(freq, dur, type = 'square', vol = 0.08, delay = 0, freqEnd = null) {
      const a = ctxAudio();
      if (!a) return;
      const t0 = a.currentTime + delay;
      const osc = a.createOscillator();
      const g = a.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== null) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(a.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    }

    function noise(dur, filterFreq, vol = 0.09, delay = 0, q = 1.2) {
      const a = ctxAudio();
      if (!a) return;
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
      g.connect(a.destination);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    let stepAlt = false;
    return {
      isMuted: () => muted,
      toggleMute: () => { muted = !muted; return muted; },
      step() {
        stepAlt = !stepAlt;
        noise(0.045, stepAlt ? 310 : 250, 0.045, 0, 2.4);
        tone(stepAlt ? 88 : 74, 0.04, 'triangle', 0.035);
      },
      knock() {
        for (let i = 0; i < 3; i++) {
          const d = i * 0.22;
          tone(142 - i * 8, 0.085, 'triangle', 0.15, d, 65);
          noise(0.06, 480, 0.09, d, 2.0);
        }
      },
      slam(heavy = false) {
        const m = heavy ? 1.45 : 1.0;
        tone(110, 0.32, 'sawtooth', 0.18 * m, 0, 28);
        tone(58, 0.38, 'triangle', 0.22 * m, 0, 22);
        noise(0.28, 220, 0.2 * m, 0, 0.85);
      },
      switchClick() {
        noise(0.03, 2400, 0.12, 0, 3.0);
        tone(960, 0.025, 'square', 0.06, 0, 420);
      },
      curtain() {
        noise(0.22, 950, 0.08, 0, 1.5);
      },
      wechat() {
        tone(880, 0.08, 'sine', 0.07, 0);
        tone(1175, 0.12, 'sine', 0.07, 0.09);
      },
      tick(urgent = false) {
        tone(urgent ? 1280 : 880, 0.03, 'square', urgent ? 0.08 : 0.045, 0, urgent ? 920 : 620);
      },
      wind() {
        noise(1.1, 280, 0.06, 0, 2.5);
      },
      heartbeat() {
        tone(56, 0.12, 'sine', 0.19, 0, 34);
        tone(50, 0.15, 'sine', 0.14, 0.17, 28);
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
      powerDown() {
        tone(340, 0.45, 'sawtooth', 0.12, 0, 36);
        noise(0.32, 600, 0.1, 0.05, 1.0);
      },
      screech() {
        tone(660, 0.48, 'sawtooth', 0.16, 0, 145);
        tone(420, 0.54, 'square', 0.14, 0.04, 68);
        noise(0.45, 920, 0.18, 0, 0.7);
      },
      bloodMoon() {
        tone(110, 0.9, 'sawtooth', 0.12, 0, 78);
        tone(164, 0.9, 'triangle', 0.09, 0.08, 120);
      },
      dawn() {
        tone(392, 0.14, 'triangle', 0.08, 0);
        tone(494, 0.14, 'triangle', 0.08, 0.14);
        tone(587, 0.16, 'triangle', 0.08, 0.28);
        tone(784, 0.34, 'triangle', 0.09, 0.44);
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
        updatedAt: Date.now(),
      }));
    } catch (_) {}
  }

  // ============================================================
  // 3. 3D WORLD FURNITURE & COLLIDERS (8.0m x 7.0m ROOM 404)
  // ============================================================
  const FURNITURE_COLLIDERS = [
    { id: 'bed', x1: 0.25, y1: 1.0, x2: 2.05, y2: 3.15 },
    { id: 'locker', x1: 0.25, y1: 3.85, x2: 1.55, y2: 5.2 },
    { id: 'toolbox', x1: 1.85, y1: 5.55, x2: 2.65, y2: 6.3 },
    { id: 'desk', x1: 5.35, y1: 0.35, x2: 7.45, y2: 1.85 },
  ];

  const PROPS_3D = [
    { id: 'bed', x: 1.2, y: 2.1, radius: 0.9, label: 'Giường tầng · Lục tìm vật phẩm' },
    { id: 'locker', x: 0.95, y: 4.5, radius: 0.72, label: 'Tủ sắt · Lục tìm vật phẩm' },
    { id: 'toolbox', x: 2.25, y: 5.9, radius: 0.55, label: 'Hộp dụng cụ · Lục tìm vật phẩm' },
    { id: 'desk', x: 6.4, y: 1.15, radius: 0.95, label: 'Bàn học & Điện thoại WeChat [Q]' },
  ];

  // ============================================================
  // 4. GAME STATE
  // ============================================================
  const keys = { w: false, a: false, s: false, d: false, left: false, right: false };

  const state = {
    open: false,
    story: null,
    phase: 'intro', // 'intro' | 'title' | 'play' | 'nightDone' | 'victory' | 'gameover'
    overlay: null,  // null | 'wechat' | 'inventory' | 'rules' | 'peephole' | 'scavenge' | 'defense' | 'repair' | 'npc' | 'boss'
    nightIdx: 0,
    timeSec: 0,
    timeScale: 1,
    bloodTriggered: false,
    doorHp: 100,
    battery: 100,
    batteryDeadTimer: 0,
    roomLightOn: true,
    flashlightOn: true,
    blackoutActive: false,
    curtainClosed: false,
    windowShadow: { active: false, timer: 0 },
    lampFlicker: 0,
    showPinyin: true,
    inventory: ['battery'],
    spotsDone: new Set(),
    missedWords: new Set(),
    tonightWords: [],
    // FPS Camera
    cam: { x: 4.0, y: 3.8, yaw: -Math.PI / 2, pitch: 0, bob: 0, moving: false },
    aimTarget: null, // { id, label, dist, npcIdx? }
    // Room entities
    allies: [], // [{ name, x, y, shirt, line, helped, panicMsg, panicUntil }]
    zombieLunge: null, // { dist, timer, fatal }
    doorShake: 0,
    screenShake: 0,
    screenFlash: 0,
    flashColor: '220,38,38',
    dust: [],
    sparks: [],
    rain: [],
    corridorShadow: { active: false, u: 0.2, dir: 1 },
    // WeChat
    wechatFeed: [],
    wechatDelivered: new Set(),
    wechatUnread: 0,
    // Events
    eventQueue: [],
    activeEvent: null, // { type: 'knock'|'slam'|'boss', knock?, timer }
    bossTriggered: false,
    // Quiz / NPC contexts
    scavengeCtx: null,
    defenseCtx: null, // { queue, qIdx, locked, timeLeft, maxTime, feedback }
    repairCtx: null,
    npcCtx: null,
    toast: null,
    rewardClaimed: false,
    gameOverReason: '',
    introLineIdx: 0,
  };

  // ============================================================
  // 5. HELPERS & VOCAB SYNC (57 REAL WORDS FROM HSK1 BÀI 1–3)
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
      `<button type="button" class="rpg-zh-tok" data-rpg-speak="${zh}" title="${vi}">` +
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

  function curNight() {
    return state.story ? state.story.nights[state.nightIdx] : null;
  }

  function itemInfo(id) {
    return (storyCache && storyCache.items && storyCache.items[id]) || { id, icon: '🎒', name: id, zh: '', desc: '' };
  }

  function formatGameClock(sec) {
    const totalGameMins = Math.floor((Math.max(0, Math.min(NIGHT_DURATION_SEC, sec)) / 100) * 60);
    const hr = (23 + Math.floor(totalGameMins / 60)) % 24;
    const mn = totalGameMins % 60;
    return `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
  }

  function releasePointer() {
    if (document.pointerLockElement) {
      try { document.exitPointerLock(); } catch (_) {}
    }
  }

  function requestPointer() {
    if (canvas && state.phase === 'play' && !state.overlay && canvas.requestPointerLock) {
      try { canvas.requestPointerLock(); } catch (_) {}
    }
  }

  function openOverlay(name) {
    releasePointer();
    keys.w = keys.a = keys.s = keys.d = keys.left = keys.right = false;
    state.overlay = name;
    renderOverlayDom();
    updateHudDom();
  }

  function closeOverlay() {
    if (state.overlay === 'defense' || state.overlay === 'boss') return;
    state.overlay = null;
    renderOverlayDom();
    updateHudDom();
  }

  function showToast(text, type = '', durMs = 3800) {
    state.toast = { text, type, until: performance.now() + durMs };
    updateHudDom();
  }

  function triggerNpcPanic(msg) {
    state.allies.forEach((a) => {
      a.panicMsg = msg;
      a.panicUntil = performance.now() + 4500;
    });
  }

  // ============================================================
  // 6. EVENT SCHEDULER (7–10 EVENTS: KNOCK, SLAM, BLACKOUT, WINDOW)
  // ============================================================
  function buildNightEvents(night) {
    const events = [];
    const knocks = shuffle(night.knocks || []);
    let kCursor = 0;
    const nextKnock = () => (knocks.length ? knocks[kCursor++ % knocks.length] : null);

    const targetCount = Math.min(10, 7 + night.night); // 8..10 events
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

  // ============================================================
  // 7. INTRO, TITLE SCREEN & NIGHT LIFECYCLE
  // ============================================================
  function startIntro() {
    state.phase = 'intro';
    state.overlay = null;
    state.introLineIdx = 0;
    state.timeSec = 85;
    state.bloodTriggered = true;
    Sfx.wind();
    renderShell();
    renderOverlayDom();

    if (introTimer) clearInterval(introTimer);
    const lines = (state.story && state.story.introLines) || [];
    introTimer = setInterval(() => {
      if (!state.open || state.phase !== 'intro') {
        clearInterval(introTimer);
        introTimer = null;
        return;
      }
      state.introLineIdx += 1;
      Sfx.tick(false);
      renderOverlayDom();
      if (state.introLineIdx >= lines.length) {
        clearInterval(introTimer);
        introTimer = null;
      }
    }, 2400);
  }

  function showTitleScreen() {
    if (introTimer) { clearInterval(introTimer); introTimer = null; }
    releasePointer();
    state.phase = 'title';
    state.overlay = null;
    state.timeSec = 110;
    state.bloodTriggered = true;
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
      const idx = forcedNightIdx !== null ? forcedNightIdx : saved.currentNight;
      beginNight(idx);
    } else {
      startNewGame();
    }
  }

  function beginNight(idx) {
    if (introTimer) { clearInterval(introTimer); introTimer = null; }
    activeWriter = null;
    state.nightIdx = Math.max(0, Math.min(state.story.nights.length - 1, idx));
    state.phase = 'play';
    state.overlay = null;
    state.timeSec = 0;
    state.bloodTriggered = false;
    state.batteryDeadTimer = 0;
    state.doorHp = Math.max(70, Math.min(100, idx === 0 ? 100 : state.doorHp + 25));
    state.battery = Math.max(75, Math.min(100, idx === 0 ? 100 : state.battery + 30));
    state.roomLightOn = true;
    state.flashlightOn = true;
    state.blackoutActive = false;
    state.curtainClosed = false;
    state.windowShadow = { active: false, timer: 0 };
    state.spotsDone = new Set();
    state.allies = [];
    state.zombieLunge = null;
    state.doorShake = 0;
    state.screenShake = 0;
    state.screenFlash = 0;
    state.dust = [];
    state.sparks = [];
    state.rain = Array.from({ length: 28 }, () => ({
      x: Math.random(), y: Math.random(), speed: 0.4 + Math.random() * 0.7,
    }));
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
    state.cam = { x: 4.0, y: 3.9, yaw: -Math.PI / 2, pitch: 0, bob: 0, moving: false };

    const night = curNight();
    const pool = getLessonWords(state.story.hskLevel || 1, night.lessonNums || [1]);
    const missed = pool.filter((w) => state.missedWords.has(w.word));
    const rest = shuffle(pool.filter((w) => !state.missedWords.has(w.word)));
    state.tonightWords = [...missed, ...rest];
    state.eventQueue = buildNightEvents(night);

    saveProgress(state.nightIdx, state.nightIdx);
    renderShell();
    showToast(`🌙 ${night.title} — Click màn hình để xoay góc nhìn 360°, WASD di chuyển, Q mở WeChat, E mở Kho đồ!`, '', 5200);
  }

  function triggerGameOver(reason) {
    if (state.phase === 'gameover' || state.phase === 'victory') return;
    releasePointer();
    state.overlay = null;
    state.activeEvent = null;
    state.gameOverReason = reason;
    state.phase = 'gameover';
    state.screenFlash = 0.85;
    state.flashColor = '220,38,38';
    state.screenShake = 16;
    state.zombieLunge = { dist: 3.4, timer: 1.5, fatal: true };
    Sfx.slam(true);
    Sfx.screech();
    renderOverlayDom();
    updateHudDom();
  }

  function finishNight() {
    releasePointer();
    activeWriter = null;
    state.overlay = null;
    state.activeEvent = null;
    const isLast = state.nightIdx >= state.story.nights.length - 1;
    Sfx.dawn();
    if (isLast) {
      saveProgress(state.story.nights.length - 1, state.story.nights.length - 1);
      state.phase = 'victory';
      if (!state.rewardClaimed && window.__moyunBridge && window.__moyunBridge.awardCredits) {
        state.rewardClaimed = true;
        window.__moyunBridge.awardCredits(state.story.rewardSc || 60);
      }
    } else {
      saveProgress(state.nightIdx + 1, state.nightIdx + 1);
      state.phase = 'nightDone';
    }
    renderOverlayDom();
    updateHudDom();
  }

  // ============================================================
  // 8. VOCAB QUIZ (SCAVENGE, REPAIR, NPC BOOST & SYSTEM LOCK)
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
    state.scavengeCtx = {
      spot,
      queue: picked.map((t) => buildVocabQuestion(t)),
      qIdx: 0,
      locked: false,
      feedback: null,
    };
    openOverlay('scavenge');
  }

  function startDoorRepair() {
    if (state.doorHp >= 96) {
      showToast('🚪 Chốt cửa sắt hiện vẫn chắc chắn (không cần gia cố).', '', 2400);
      return;
    }
    const picked = pickQuizWords(1);
    if (!picked.length) return;
    state.repairCtx = {
      q: buildVocabQuestion(picked[0]),
      locked: false,
      feedback: null,
    };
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
    const picked = pickQuizWords(1);
    state.npcCtx = {
      allyIdx,
      ally,
      q: !ally.helped && picked.length ? buildVocabQuestion(picked[0]) : null,
      locked: false,
      feedback: null,
    };
    openOverlay('npc');
    if (ally.line && ally.line.zh) speak(ally.line.zh);
  }

  function handleOptionPick(wordPicked, btn) {
    const mode = state.overlay;
    let q = null;
    let ctxObj = null;

    if (mode === 'scavenge') { ctxObj = state.scavengeCtx; q = ctxObj && ctxObj.queue[ctxObj.qIdx]; }
    else if (mode === 'defense') { ctxObj = state.defenseCtx; q = ctxObj && ctxObj.queue[ctxObj.qIdx]; }
    else if (mode === 'repair') { ctxObj = state.repairCtx; q = ctxObj && ctxObj.q; }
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
      if (mode === 'defense') {
        state.doorHp = Math.max(0, state.doorHp - 8);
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
        ctxObj.feedback = {
          type: 'err',
          text: `⚡ Sai rồi (-13% Pin)! Đáp án đúng là ${q.target.word} (${q.target.pinyin}).`,
        };
        renderOverlayDom();
        return;
      }

      if (mode === 'repair') {
        state.doorHp = Math.min(100, state.doorHp + 18);
        state.repairCtx = null;
        state.overlay = null;
        Sfx.pickup();
        showToast('🔧 Gia cố chốt cửa thành công! (+18% HP cửa)', 'ok', 3200);
        renderOverlayDom();
        updateHudDom();
        return;
      }

      if (mode === 'npc') {
        const ally = ctxObj.ally;
        ally.helped = true;
        state.battery = Math.min(100, state.battery + 15);
        state.doorHp = Math.min(100, state.doorHp + 15);
        state.npcCtx = null;
        state.overlay = null;
        Sfx.pickup();
        showToast(`🤝 ${ally.name} đã chia sẻ Pin & gia cố cửa giúp bạn! (+15% Pin, +15% HP cửa)`, 'ok', 3600);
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
        showToast(`✓ Tìm thấy ${it.icon} ${it.name} (${it.zh}) — bấm [E] mở Kho đồ để dùng!`, 'ok', 3800);
        renderOverlayDom();
        updateHudDom();
      } else {
        // Defense complete!
        state.defenseCtx = null;
        state.overlay = null;
        state.activeEvent = null;
        state.doorShake = 0;
        showToast('🛡 Đẩy lùi Zombie thành công! Cánh cửa đã yên tĩnh trở lại.', 'ok', 3500);
        renderOverlayDom();
        updateHudDom();
      }
    }, ok ? 400 : 700);
  }

  // ============================================================
  // 9. DOOR DECISIONS, NPC SPAWN & BOSS SEAL (门)
  // ============================================================
  function spawnRescuedAlly() {
    const seats = [
      { x: 2.35, y: 2.15, shirt: '#3b82f6' },
      { x: 5.05, y: 1.55, shirt: '#10b981' },
      { x: 2.35, y: 3.15, shirt: '#a855f7' },
    ];
    const idx = state.allies.length;
    if (idx >= seats.length) return;
    const npcLines = (state.story && state.story.npcLines) || [];
    const line = npcLines[idx % Math.max(1, npcLines.length)] || {
      name: `Bạn P.40${idx + 1}`,
      zh: '你好！谢谢你开门！',
      py: 'Nǐ hǎo! Xièxie nǐ kāimén!',
      vi: 'Chào bạn! Cảm ơn bạn đã mở cửa!',
      hint: 'Giữ chặt cửa và đừng để Pin chạm 0% nhé!',
    };
    state.allies.push({
      name: line.name,
      x: seats[idx].x,
      y: seats[idx].y,
      shirt: seats[idx].shirt,
      line,
      helped: false,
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
        showToast(`✓ Người thật vào phòng! ${k.reason} (+15% Pin, +10 HP cửa — Click vào bạn để nhận hỗ trợ!)`, 'ok', 4800);
        renderOverlayDom();
        updateHudDom();
      } else {
        state.doorHp = Math.max(0, state.doorHp - 28);
        state.screenFlash = 0.85;
        state.flashColor = '220,38,38';
        state.screenShake = 14;
        state.zombieLunge = { dist: 2.2, timer: 0.7, fatal: false };
        Sfx.slam(true);
        Sfx.screech();
        triggerNpcPanic('快关门！那是僵尸！(Mau đóng cửa!)');
        if (state.doorHp <= 0) {
          triggerGameOver(`Mở nhầm cửa cho Zombie! ${k.reason}`);
          return;
        }
        state.activeEvent = { type: 'slam', timer: 0 };
        showToast(`⚠ MỞ NHẦM ZOMBIE! ${k.reason} (-28% HP cửa) — Giải khóa Hệ Thống ngay!`, 'err', 4200);
        startSystemLockDefense(2);
      }
    } else {
      state.overlay = null;
      if (k.isZombie) {
        state.activeEvent = { type: 'slam', timer: 0 };
        Sfx.slam(false);
        triggerNpcPanic('挡住门！(Giữ chặt cửa!)');
        showToast(`🛡 Đúng là Zombie! ${k.reason} — Kích hoạt khóa Hệ Thống đẩy lùi!`, 'ok', 3600);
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
          showToast(`🧧 Phong ấn chữ ${charStr} thành công! Boss Trăng Máu đã bị đánh bật!`, 'ok', 4200);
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
  // 10. INTERACT WITH AIMED TARGET (LEFT CLICK)
  // ============================================================
  function interactWithAimTarget() {
    if (state.phase !== 'play' || state.overlay || !state.aimTarget) return;
    const tgt = state.aimTarget;

    if (tgt.id === 'window') {
      Sfx.curtain();
      state.curtainClosed = !state.curtainClosed;
      if (state.curtainClosed && state.windowShadow.active) {
        state.windowShadow.active = false;
        state.windowShadow.timer = 0;
        showToast('🪟 Đã kéo rèm cửa sổ kịp lúc! Bóng đen ngoài song sắt đã biến mất.', 'ok', 3200);
      } else {
        showToast(state.curtainClosed ? '🪟 Đã KÉO RÈM che cửa sổ song sắt.' : '🪟 Đã MỞ RÈM cửa sổ.', '', 2200);
      }
      return;
    }

    if (tgt.id === 'switch') {
      if (state.battery <= 0) {
        showToast('⚡ Pin đã cạn 0%! Công tắc đèn không còn tác dụng…', 'err', 2400);
        return;
      }
      if (state.blackoutActive) {
        showToast('⚡ Đang cúp điện tổng! Hãy click vào Cầu dao điện ngay bên cạnh để bật lại!', 'err', 3000);
        return;
      }
      Sfx.switchClick();
      state.roomLightOn = !state.roomLightOn;
      showToast(state.roomLightOn ? '💡 Đã BẬT đèn tuýp trần (tốn Pin nhanh hơn).' : '🌙 Đã TẮT đèn trần (tiết kiệm Pin).', '', 2400);
      updateHudDom();
      return;
    }

    if (tgt.id === 'breaker') {
      if (state.battery <= 0) {
        showToast('⚡ Pin đã cạn 0%! Không thể khôi phục điện…', 'err', 2400);
        return;
      }
      Sfx.switchClick();
      if (state.blackoutActive) {
        state.blackoutActive = false;
        state.roomLightOn = true;
        showToast('⚡ Đã gạt lại Cầu dao điện! Đèn phòng sáng trở lại.', 'ok', 3000);
      } else {
        showToast('⚡ Cầu dao điện đang hoạt động bình thường.', '', 2200);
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
      if (state.battery <= 0) {
        showToast('⚡ Pin đã 0%! Không thể soi mắt thần trong bóng tối…', 'err', 2400);
        return;
      }
      if (!state.activeEvent) {
        if (state.doorHp < 96) {
          startDoorRepair();
        } else {
          showToast('🚪 Ngoài hành lang đang im ắng… Chốt cửa vẫn nguyên vẹn.', '', 2400);
        }
        return;
      }
      if (state.activeEvent.type === 'knock') {
        openOverlay('peephole');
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
  // 11. REAL-TIME SIMULATION & RAYCAST AIM DETECTION
  // ============================================================
  function tryMoveCam(dx, dy) {
    const r = 0.34;
    let nx = Math.max(r, Math.min(ROOM_W - r, state.cam.x + dx));
    let ny = Math.max(r, Math.min(ROOM_H - r, state.cam.y + dy));

    for (const c of FURNITURE_COLLIDERS) {
      if (nx + r > c.x1 && nx - r < c.x2 && state.cam.y + r > c.y1 && state.cam.y - r < c.y2) nx = state.cam.x;
    }
    for (const c of FURNITURE_COLLIDERS) {
      if (nx + r > c.x1 && nx - r < c.x2 && ny + r > c.y1 && ny - r < c.y2) ny = state.cam.y;
    }
    state.cam.x = nx;
    state.cam.y = ny;
  }

  function raycastWall(ox, oy, dx, dy) {
    let bestT = 1e9;
    let wall = 'N';
    let hitU = 0;

    if (dy < -1e-6) {
      const t = (0 - oy) / dy;
      if (t > 0 && t < bestT) { bestT = t; wall = 'N'; hitU = ox + dx * t; }
    }
    if (dy > 1e-6) {
      const t = (ROOM_H - oy) / dy;
      if (t > 0 && t < bestT) { bestT = t; wall = 'S'; hitU = ox + dx * t; }
    }
    if (dx < -1e-6) {
      const t = (0 - ox) / dx;
      if (t > 0 && t < bestT) { bestT = t; wall = 'W'; hitU = oy + dy * t; }
    }
    if (dx > 1e-6) {
      const t = (ROOM_W - ox) / dx;
      if (t > 0 && t < bestT) { bestT = t; wall = 'E'; hitU = oy + dy * t; }
    }
    return { t: bestT, wall, u: hitU };
  }

  function computeAimTarget() {
    const cx = state.cam.x;
    const cy = state.cam.y;
    const dx = Math.cos(state.cam.yaw);
    const dy = Math.sin(state.cam.yaw);
    const maxDist = 3.2;

    let best = null;
    let bestD = maxDist;

    // 1. Check 3D Props
    for (const pr of PROPS_3D) {
      const vx = pr.x - cx;
      const vy = pr.y - cy;
      const dist = Math.hypot(vx, vy);
      if (dist > bestD) continue;
      const proj = vx * dx + vy * dy;
      if (proj <= 0.2) continue;
      const perp = Math.abs(vx * (-dy) + vy * dx);
      if (perp < pr.radius * 0.72) {
        bestD = dist;
        let lbl = pr.label;
        if (state.spotsDone.has(pr.id)) lbl = `${pr.label.split(' · ')[0]} (Đã lục)`;
        best = { id: pr.id, label: lbl, dist };
      }
    }

    // 2. Check Rescued NPCs
    state.allies.forEach((ally, idx) => {
      const vx = ally.x - cx;
      const vy = ally.y - cy;
      const dist = Math.hypot(vx, vy);
      if (dist > bestD) return;
      const proj = vx * dx + vy * dy;
      if (proj <= 0.2) return;
      const perp = Math.abs(vx * (-dy) + vy * dx);
      if (perp < 0.48) {
        bestD = dist;
        best = {
          id: 'npc',
          npcIdx: idx,
          label: `Nói chuyện với ${ally.name}${ally.helped ? ' (Gợi ý)' : ' (+Tiếp tế)'}`,
          dist,
        };
      }
    });

    // 3. Check Wall Fixtures
    const hit = raycastWall(cx, cy, dx, dy);
    if (hit.t < bestD) {
      if (hit.wall === 'N' && hit.u >= 2.1 && hit.u <= 4.5) {
        best = {
          id: 'window',
          label: state.curtainClosed ? 'Mở rèm cửa sổ' : (state.windowShadow.active ? '⚠ KÉO RÈM NGAY! (Có bóng đen)' : 'Kéo rèm cửa sổ'),
          dist: hit.t,
        };
      } else if (hit.wall === 'S' && hit.u >= 3.0 && hit.u <= 5.0) {
        let lbl = state.doorHp < 96 ? 'Gia cố chốt cửa sắt (+18% HP)' : 'Cửa sắt Phòng 404';
        if (state.activeEvent) {
          if (state.activeEvent.type === 'knock') lbl = '👁 Soi lỗ mắt thần (Có người gõ cửa!)';
          else if (state.activeEvent.type === 'slam') lbl = '⚔ Kích hoạt Hệ Thống chặn Zombie!';
          else if (state.activeEvent.type === 'boss') lbl = '🧧 Vẽ bùa 门 phong ấn Boss Trăng Máu!';
        }
        best = { id: 'door', label: lbl, dist: hit.t };
      } else if (hit.wall === 'E' && hit.u >= 1.8 && hit.u <= 2.65) {
        best = { id: 'switch', label: state.roomLightOn ? 'Tắt đèn phòng (Tiết kiệm Pin)' : 'Bật đèn phòng', dist: hit.t };
      } else if (hit.wall === 'E' && hit.u >= 3.0 && hit.u <= 4.0) {
        best = { id: 'breaker', label: state.blackoutActive ? '⚡ BẬT LẠI CẦU DAO ĐIỆN!' : 'Cầu dao điện', dist: hit.t };
      } else if (hit.wall === 'E' && hit.u >= 4.45 && hit.u <= 5.65) {
        best = { id: 'rules', label: 'Đọc Tờ Quy Tắc Sinh Tồn [R]', dist: hit.t };
      }
    }

    return best;
  }

  function updateSimulation(dt) {
    // Animate title/intro ambient camera gently
    if (state.phase === 'title' || state.phase === 'intro') {
      state.cam.x = 4.0;
      state.cam.y = 3.8;
      state.cam.yaw = -Math.PI / 2 + Math.sin(performance.now() * 0.00035) * 0.45;
      state.cam.pitch = Math.sin(performance.now() * 0.0005) * 6;
      state.rain.forEach((r) => { r.y = (r.y + r.speed * dt) % 1; });
      return;
    }

    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);
    if (state.doorShake > 0) state.doorShake = Math.max(0, state.doorShake - dt * 16);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);
    if (state.lampFlicker > 0) state.lampFlicker = Math.max(0, state.lampFlicker - dt);

    // Rain & Sparks
    state.rain.forEach((r) => { r.y = (r.y + r.speed * dt) % 1; });
    for (let i = state.sparks.length - 1; i >= 0; i--) {
      const sp = state.sparks[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 120 * dt;
      sp.life -= dt;
      if (sp.life <= 0) state.sparks.splice(i, 1);
    }

    // Zombie lunge animation
    if (state.zombieLunge) {
      state.zombieLunge.dist = Math.max(0.65, state.zombieLunge.dist - dt * 4.5);
      state.zombieLunge.timer -= dt;
      if (state.zombieLunge.timer <= 0 && !state.zombieLunge.fatal) {
        state.zombieLunge = null;
      }
    }

    if (state.phase !== 'play') return;

    // 1. FPS Movement & Keyboard Turning (when no overlay)
    if (!state.overlay) {
      if (keys.left) state.cam.yaw -= 2.1 * dt;
      if (keys.right) state.cam.yaw += 2.1 * dt;

      let fwd = 0, strafe = 0;
      if (keys.w) fwd += 1;
      if (keys.s) fwd -= 1;
      if (keys.d) strafe += 1;
      if (keys.a) strafe -= 1;

      if (fwd !== 0 || strafe !== 0) {
        const len = Math.hypot(fwd, strafe);
        fwd /= len;
        strafe /= len;
        const cos = Math.cos(state.cam.yaw);
        const sin = Math.sin(state.cam.yaw);
        const spd = 2.65 * dt;
        tryMoveCam((cos * fwd - sin * strafe) * spd, (sin * fwd + cos * strafe) * spd);
        state.cam.moving = true;
        state.cam.bob += dt * 10;
        stepAcc += dt;
        if (stepAcc >= 0.34) {
          stepAcc = 0;
          Sfx.step();
        }
      } else {
        state.cam.moving = false;
      }
      state.aimTarget = computeAimTarget();
    } else {
      state.cam.moving = false;
      state.aimTarget = null;
    }

    // 2. System Lock Countdown Timer (11s per question!)
    if (state.overlay === 'defense' && state.defenseCtx && !state.defenseCtx.locked) {
      state.defenseCtx.timeLeft -= dt;
      tickSfxAcc += dt;
      const tickInt = state.defenseCtx.timeLeft <= 4 ? 0.38 : 0.9;
      if (tickSfxAcc >= tickInt) {
        tickSfxAcc = 0;
        Sfx.tick(state.defenseCtx.timeLeft <= 4);
      }
      // Update timer bar DOM smoothly
      const bar = document.getElementById('rpg-syslock-bar');
      const num = document.getElementById('rpg-syslock-sec');
      if (bar) bar.style.width = `${Math.max(0, (state.defenseCtx.timeLeft / state.defenseCtx.maxTime) * 100)}%`;
      if (num) num.textContent = `${Math.max(0, state.defenseCtx.timeLeft).toFixed(1)}s`;

      if (state.defenseCtx.timeLeft <= 0) {
        // TIMEOUT! Zombie slams DOUBLE HARD (-25% HP cửa) + new question!
        state.doorHp = Math.max(0, state.doorHp - 25);
        state.screenFlash = 0.85;
        state.flashColor = '220,38,38';
        state.screenShake = 15;
        state.doorShake = 14;
        Sfx.slam(true);
        updateHudDom();
        if (state.doorHp <= 0) {
          triggerGameOver('Hết giờ giải khóa Hệ Thống — Zombie đã tông vỡ toang cửa Phòng 404!');
          return;
        }
        const replacement = pickQuizWords(1)[0];
        if (replacement) {
          state.defenseCtx.queue[state.defenseCtx.qIdx] = buildVocabQuestion(replacement);
        }
        state.defenseCtx.timeLeft = state.defenseCtx.maxTime;
        state.defenseCtx.feedback = {
          type: 'err',
          text: '💥 HẾT GIỜ! Hở chốt cửa — Zombie đập mạnh gấp đôi (-25% HP cửa)! Giải ngay câu mới!',
        };
        renderOverlayDom();
      }
    }

    // 3. Game Clock (10 real minutes = 600s)
    const simDt = dt * state.timeScale;
    state.timeSec += simDt;

    if (!state.bloodTriggered && state.timeSec >= MIDNIGHT_SEC) {
      state.bloodTriggered = true;
      state.screenFlash = 0.6;
      state.flashColor = '185,28,28';
      state.lampFlicker = 3.2;
      Sfx.bloodMoon();
      for (let i = 0; i < 16; i++) {
        state.sparks.push({ x: CW / 2 + (Math.random() - 0.5) * 80, y: 26, vx: (Math.random() - 0.5) * 90, vy: 20 + Math.random() * 40, life: 0.7 });
      }
      showToast('🩸 00:00 — NGUYỆT THỰC TRĂNG MÁU! Mọi tiếng gõ cửa từ lúc này đều nguy hiểm…', 'err', 5000);
    }

    // 4. Timed WeChat messages
    const night = curNight();
    if (night && Array.isArray(night.wechat)) {
      night.wechat.forEach((msg, idx) => {
        if (!state.wechatDelivered.has(idx) && state.timeSec >= msg.atSec) {
          state.wechatDelivered.add(idx);
          state.wechatFeed.push({
            time: formatGameClock(msg.atSec),
            sender: msg.sender,
            text: msg.text,
          });
          if (state.overlay !== 'wechat') state.wechatUnread += 1;
          else renderOverlayDom();
          Sfx.wechat();
          showToast(`💬 WeChat mới từ ${msg.sender} — bấm [Q] để đọc!`, '', 3600);
        }
      });
    }

    // 5. Corridor shadow under door during quiet gaps
    if (!state.activeEvent && state.bloodTriggered) {
      shadowTimer -= simDt;
      if (shadowTimer <= 0) {
        shadowTimer = 14 + Math.random() * 18;
        state.corridorShadow = { active: true, u: Math.random() < 0.5 ? 0.05 : 0.95, dir: 1 };
        state.corridorShadow.dir = state.corridorShadow.u < 0.5 ? 1 : -1;
      }
    }
    if (state.corridorShadow.active) {
      state.corridorShadow.u += state.corridorShadow.dir * 0.25 * dt;
      if (state.corridorShadow.u < 0 || state.corridorShadow.u > 1) state.corridorShadow.active = false;
    }

    // 6. Window Shadow Gaze Event
    if (state.windowShadow.active) {
      if (state.curtainClosed) {
        state.windowShadow.active = false;
        state.windowShadow.timer = 0;
      } else {
        state.windowShadow.timer += simDt;
        if (state.windowShadow.timer > 10) {
          state.battery = Math.max(0, state.battery - 1.2 * dt);
          state.doorHp = Math.max(0, state.doorHp - 0.8 * dt);
          state.screenFlash = Math.max(state.screenFlash, 0.14);
          state.flashColor = '185,28,28';
        }
        if (state.windowShadow.timer > 24) {
          state.windowShadow.active = false;
        }
      }
    }

    // 7. Scheduled Survival Events
    if (!state.activeEvent) {
      for (const ev of state.eventQueue) {
        if (!ev.fired && state.timeSec >= ev.atSec) {
          ev.fired = true;
          if (ev.type === 'blackout') {
            state.blackoutActive = true;
            state.roomLightOn = false;
            state.lampFlicker = 1.5;
            Sfx.powerDown();
            state.screenShake = 5;
            triggerNpcPanic('停电了！快去开电闸！(Cúp điện rồi!)');
            showToast('⚡ CÚP ĐIỆN ĐỘT NGỘT! Bật đèn pin [F] đi tìm Cầu dao điện ở tường phải!', 'err', 5000);
          } else if (ev.type === 'windowShadow') {
            if (!state.curtainClosed) {
              state.windowShadow = { active: true, timer: 0 };
              Sfx.wind();
              showToast('👁 CÓ BÓNG ĐEN NHÌN QUA CỬA SỔ! Chạy lại Kéo rèm cửa sổ ngay!', 'err', 4800);
            }
          } else if (ev.type === 'knock' && ev.knock) {
            state.activeEvent = { type: 'knock', knock: ev.knock, timer: 0 };
            state.doorShake = 4;
            Sfx.knock();
            showToast('🚪 Cộc… cộc… cộc! Có người gõ cửa! Lại gần Cửa sắt click soi mắt thần!', '', 4600);
          } else if (ev.type === 'slam') {
            state.activeEvent = { type: 'slam', timer: 0 };
            state.doorShake = 10;
            state.screenShake = 7;
            Sfx.slam(false);
            triggerNpcPanic('有怪物撞门！(Quái vật đang tông cửa!)');
            showToast('💥 RẦM!! ZOMBIE ĐANG ĐẬP CỬA! Chạy ra Cửa sắt click giải Hệ Thống ngay!', 'err', 4600);
          }
          break;
        }
      }
    }

    // Night 5 Boss Trigger
    if (night && night.bossSeal && !state.bossTriggered && state.timeSec >= BOSS_TIME_SEC && !state.activeEvent) {
      state.bossTriggered = true;
      state.activeEvent = { type: 'boss', timer: 0 };
      state.doorShake = 14;
      state.screenShake = 10;
      Sfx.slam(true);
      Sfx.screech();
      triggerNpcPanic('快画“门”字封印！(Mau vẽ chữ 门 phong ấn!)');
      showToast('🩸 BOSS TRĂNG MÁU TÔNG CỬA!! Click vào Cửa sắt vẽ bùa phong ấn 门 ngay!', 'err', 6000);
    }

    // 8. Active Door Event Consequences
    if (state.activeEvent) {
      state.activeEvent.timer += simDt;
      if (state.activeEvent.type === 'knock') {
        if (state.activeEvent.knock && state.activeEvent.knock.isZombie && state.activeEvent.timer >= 36) {
          state.activeEvent = { type: 'slam', timer: 0 };
          Sfx.slam(false);
          showToast('💥 Kẻ ngoài cửa mất kiên nhẫn — nó đang TÔNG CỬA!', 'err', 3600);
        }
      } else if (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss') {
        const allyMitigation = Math.max(0.4, 1 - state.allies.length * 0.18);
        const baseDps = state.activeEvent.type === 'boss' ? 2.4 : 1.9;
        // Pause passive DPS while actively solving System Lock (timeout handles burst damage!)
        if (state.overlay !== 'defense') {
          state.doorHp = Math.max(0, state.doorHp - baseDps * allyMitigation * dt);
        }
        state.doorShake = Math.max(state.doorShake, 4.5);
        slamSfxAcc += dt;
        if (slamSfxAcc >= 1.8) {
          slamSfxAcc = 0;
          Sfx.slam(false);
          state.screenShake = Math.max(state.screenShake, 3);
        }
        if (state.doorHp <= 0) {
          triggerGameOver('Zombie đã phá tung cánh cửa Phòng 404!');
          return;
        }
      }
    }

    // 9. Continuous Battery Drain (Life-or-Death)
    if (state.battery > 0) {
      let drainPerSec = 0.05;
      if (state.roomLightOn && !state.blackoutActive) drainPerSec += 0.12;
      if (state.flashlightOn && (!state.roomLightOn || state.blackoutActive)) drainPerSec += 0.10;
      state.battery = Math.max(0, state.battery - drainPerSec * simDt);

      if (state.battery <= 0) {
        state.battery = 0;
        state.roomLightOn = false;
        state.flashlightOn = false;
        state.overlay = null;
        state.batteryDeadTimer = 3.0;
        Sfx.powerDown();
        showToast('🔋 PIN CẠN 0%! Phòng tối đen hoàn toàn… Có thứ gì đó đang phá cửa!', 'err', 4000);
        renderOverlayDom();
      }
    } else {
      state.batteryDeadTimer -= dt;
      if (state.batteryDeadTimer <= 0) {
        triggerGameOver('Pin cạn 0% — Phòng tối đen hoàn toàn, quái vật đã phá cửa xông vào!');
        return;
      }
    }

    // 10. Heartbeat when Door HP < 40% or Battery 0%
    if (state.doorHp < 40 || state.battery <= 0) {
      heartbeatAcc += dt;
      const interval = state.battery <= 0 ? 0.55 : (state.doorHp < 20 ? 0.65 : 1.05);
      if (heartbeatAcc >= interval) {
        heartbeatAcc = 0;
        Sfx.heartbeat();
      }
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
    updateNpcBubblePositions();
  }

  // ============================================================
  // 12. FIRST-PERSON 2.5D RAYCASTER + 3D SPRITE RENDERER (ZERO CANVAS TEXT!)
  // ============================================================
  function renderFirstPerson(nowMs) {
    if (!ctx) return;
    const t = nowMs * 0.001;
    const isBlood = state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC;
    const moonProg = Math.max(0, Math.min(1, (state.timeSec - 65) / 40));
    const flickerOff = state.lampFlicker > 0 && Math.sin(t * 42) > 0.35;
    const lightsDead = state.battery <= 0 && state.phase === 'play';
    const roomLit = !lightsDead && !state.blackoutActive && state.roomLightOn && !flickerOff;

    const bobY = state.cam.moving ? Math.sin(state.cam.bob) * 4.5 : Math.sin(t * 1.8) * 0.8;
    const shakeX = state.screenShake > 0.2 ? (Math.random() - 0.5) * state.screenShake : 0;
    const shakeY = state.screenShake > 0.2 ? (Math.random() - 0.5) * state.screenShake : 0;
    const horizon = CH * 0.5 + state.cam.pitch + bobY + shakeY;

    ctx.save();
    ctx.translate(shakeX, 0);

    // 1. Ceiling & Floor Gradients
    const ceilGrad = ctx.createLinearGradient(0, 0, 0, Math.max(10, horizon));
    ceilGrad.addColorStop(0, roomLit ? (isBlood ? '#241418' : '#25212a') : '#06050a');
    ceilGrad.addColorStop(1, roomLit ? (isBlood ? '#140a0d' : '#141118') : '#030205');
    ctx.fillStyle = ceilGrad;
    ctx.fillRect(0, 0, CW, Math.max(0, horizon));

    const floorGrad = ctx.createLinearGradient(0, Math.max(0, horizon), 0, CH);
    floorGrad.addColorStop(0, roomLit ? (isBlood ? '#1a0e12' : '#1a1720') : '#040307');
    floorGrad.addColorStop(1, roomLit ? (isBlood ? '#331c20' : '#352e38') : '#0b0910');
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, Math.max(0, horizon), CW, CH - Math.max(0, horizon));

    // Ceiling fluorescent tube glow
    if (roomLit && horizon > 35) {
      ctx.fillStyle = isBlood ? 'rgba(255,210,195,0.22)' : 'rgba(255,245,220,0.28)';
      ctx.fillRect(CW * 0.36, 8, CW * 0.28, 5);
    }

    // 2. Raycast 480 Vertical Columns
    const camX = state.cam.x;
    const camY = state.cam.y;
    const yaw = state.cam.yaw;
    const projScale = (CW / 2) / Math.tan(FOV / 2);

    for (let col = 0; col < CW; col++) {
      const camPlaneX = (2 * col / CW) - 1;
      const rayAngle = yaw + Math.atan(camPlaneX * Math.tan(FOV / 2));
      const rdx = Math.cos(rayAngle);
      const rdy = Math.sin(rayAngle);

      const hit = raycastWall(camX, camY, rdx, rdy);
      const perpDist = Math.max(0.15, hit.t * Math.cos(rayAngle - yaw));
      zBuffer[col] = perpDist;

      const wallH = (2.75 / perpDist) * projScale;
      const top = horizon - wallH * 0.52;
      const bot = top + wallH;

      // Distance + directional shading
      const baseShade = Math.max(0.16, Math.min(1, 1.35 - perpDist * 0.13));
      const sideDim = (hit.wall === 'E' || hit.wall === 'W') ? 0.84 : 1.0;
      const lightMult = roomLit ? (baseShade * sideDim) : (baseShade * sideDim * 0.18);

      // Base dorm wall concrete color
      const uFrac = hit.u - Math.floor(hit.u);
      const seam = uFrac < 0.025 ? 0.85 : 1.0;
      const wr = Math.round((isBlood ? 78 : 66) * lightMult * seam);
      const wg = Math.round((isBlood ? 52 : 58) * lightMult * seam);
      const wb = Math.round((isBlood ? 56 : 68) * lightMult * seam);
      ctx.fillStyle = `rgb(${wr},${wg},${wb})`;
      ctx.fillRect(col, top, 1, wallH);

      // Baseboard & crown molding
      ctx.fillStyle = `rgba(12,8,14,${roomLit ? 0.65 : 0.9})`;
      ctx.fillRect(col, bot - wallH * 0.08, 1, wallH * 0.08);
      ctx.fillRect(col, top, 1, wallH * 0.05);

      // ---- NORTH WALL: BARRED WINDOW + BLOOD MOON + CURTAINS + WALL CLOCK ----
      if (hit.wall === 'N') {
        if (hit.u >= 2.2 && hit.u <= 4.4) {
          const wu = (hit.u - 2.2) / 2.2; // 0..1 across window
          const winTop = top + wallH * 0.14;
          const winH = wallH * 0.52;
          const winBot = winTop + winH;

          // Sky behind window
          ctx.fillStyle = isBlood ? '#28070d' : '#0b1329';
          ctx.fillRect(col, winTop, 1, winH);

          // Moon disk inside window (centered around wu=0.62)
          const moonDx = (wu - 0.62) * 2.2;
          const moonR = isBlood ? 0.30 + Math.sin(t * 2.8) * 0.02 : 0.22;
          if (Math.abs(moonDx) < moonR) {
            const halfH = Math.sqrt(Math.max(0, moonR * moonR - moonDx * moonDx)) * winH * 0.9;
            const cyMoon = winTop + winH * 0.36;
            const mr = Math.round(248 + (220 - 248) * moonProg);
            const mg = Math.round(215 + (28 - 215) * moonProg);
            const mb = Math.round(135 + (32 - 135) * moonProg);
            ctx.fillStyle = `rgb(${mr},${mg},${mb})`;
            ctx.fillRect(col, cyMoon - halfH, 1, halfH * 2);
          }

          // Window Shadow Gaze silhouette (creepy head + glowing red eyes!)
          if (state.windowShadow.active && !state.curtainClosed && wu > 0.28 && wu < 0.58) {
            ctx.fillStyle = '#050206';
            ctx.fillRect(col, winTop + winH * 0.38, 1, winH * 0.62);
            if ((wu > 0.36 && wu < 0.40) || (wu > 0.46 && wu < 0.50)) {
              ctx.fillStyle = '#ef4444';
              ctx.fillRect(col, winTop + winH * 0.54, 1, Math.max(2, winH * 0.06));
            }
          }

          // Iron vertical bars
          const barDist = Math.abs(((wu * 6) % 1) - 0.5);
          if (barDist < 0.08) {
            ctx.fillStyle = '#0b090e';
            ctx.fillRect(col, winTop, 1, winH);
          }
          // Window frame
          ctx.fillStyle = '#17131c';
          ctx.fillRect(col, winTop - 3, 1, 4);
          ctx.fillRect(col, winBot - 1, 1, 4);

          // Fabric Curtains (closed covers 0..1; open covers edges 0..0.14 & 0.86..1 + wind flutter)
          const flutter = isBlood ? Math.sin(t * 7 + wu * 9) * 0.03 : Math.sin(t * 2 + wu * 4) * 0.01;
          const isCurtain = state.curtainClosed || wu < (0.14 + flutter) || wu > (0.86 + flutter);
          if (isCurtain) {
            const fold = 0.78 + Math.sin(wu * 28) * 0.22;
            const cr = Math.round((isBlood ? 95 : 82) * lightMult * fold);
            const cg = Math.round((isBlood ? 32 : 42) * lightMult * fold);
            const cb = Math.round((isBlood ? 40 : 58) * lightMult * fold);
            ctx.fillStyle = `rgb(${cr},${cg},${cb})`;
            ctx.fillRect(col, winTop - 2, 1, winH + 10);
          }
        }

        // Wall Clock (x: 5.55..6.25)
        if (hit.u >= 5.55 && hit.u <= 6.25) {
          const cu = (hit.u - 5.55) / 0.7;
          const dxC = (cu - 0.5) * 2;
          if (Math.abs(dxC) <= 1) {
            const cRad = wallH * 0.11;
            const cCy = top + wallH * 0.27;
            const hh = Math.sqrt(Math.max(0, 1 - dxC * dxC)) * cRad;
            ctx.fillStyle = roomLit ? '#e5dec9' : '#3a342c';
            ctx.fillRect(col, cCy - hh, 1, hh * 2);
            // Clock rim
            ctx.fillStyle = '#1f171c';
            ctx.fillRect(col, cCy - hh, 1, 2);
            ctx.fillRect(col, cCy + hh - 2, 1, 2);
            // Live moving hour/minute hand indicator
            const minAngle = ((state.timeSec % 100) / 100) * Math.PI * 2;
            if (Math.abs(dxC - Math.sin(minAngle) * 0.55) < 0.12) {
              ctx.fillStyle = isBlood ? '#dc2626' : '#111827';
              ctx.fillRect(col, cCy - cRad * 0.5, 1, cRad * 0.55);
            }
          }
        }
      }

      // ---- SOUTH WALL: IRON DOOR 404 (x: 3.1..4.9) ----
      if (hit.wall === 'S' && hit.u >= 3.1 && hit.u <= 4.9) {
        const du = (hit.u - 3.1) / 1.8;
        const dTop = top + wallH * 0.12;
        const dH = wallH * 0.88;
        const shakeShift = state.doorShake > 0.2 ? Math.sin(t * 55) * 0.015 * state.doorShake : 0;
        const ddu = du + shakeShift;

        // Steel door body
        const steel = (ddu < 0.04 || ddu > 0.96) ? 0.5 : 1.0;
        const dr = Math.round(52 * lightMult * steel);
        const dg = Math.round(62 * lightMult * steel);
        const db = Math.round(74 * lightMult * steel);
        ctx.fillStyle = `rgb(${dr},${dg},${db})`;
        ctx.fillRect(col, dTop, 1, dH);

        // Peephole lens (center upper door)
        if (Math.abs(ddu - 0.5) < 0.045) {
          ctx.fillStyle = '#09090b';
          ctx.fillRect(col, dTop + dH * 0.28, 1, Math.max(4, dH * 0.05));
          if (state.activeEvent) {
            ctx.fillStyle = state.activeEvent.type === 'knock' ? '#f59e0b' : '#ef4444';
            ctx.fillRect(col, dTop + dH * 0.29, 1, Math.max(2, dH * 0.025));
          }
        }

        // Brass bolt lock (right side of door)
        if (ddu > 0.78 && ddu < 0.90) {
          ctx.fillStyle = state.doorHp < 50 ? '#ef4444' : '#f59e0b';
          ctx.fillRect(col, dTop + dH * 0.52, 1, Math.max(3, dH * 0.04));
        }

        // Progressive cracks/scratches when Door HP drops
        if (state.doorHp < 75 && Math.abs(ddu - 0.34) < 0.02) {
          ctx.fillStyle = '#090508';
          ctx.fillRect(col, dTop + dH * 0.35, 1, dH * 0.28);
        }
        if (state.doorHp < 40 && Math.abs(ddu - 0.66) < 0.025) {
          ctx.fillStyle = '#180507';
          ctx.fillRect(col, dTop + dH * 0.24, 1, dH * 0.42);
        }

        // Under-door corridor light strip + shadow!
        const stripH = Math.max(2, wallH * 0.025);
        const shadowHere = state.activeEvent
          ? (ddu > 0.35 && ddu < 0.65)
          : (state.corridorShadow.active && Math.abs(ddu - state.corridorShadow.u) < 0.14);
        ctx.fillStyle = shadowHere ? '#040306' : (isBlood ? 'rgba(220,38,38,0.75)' : 'rgba(250,224,140,0.65)');
        ctx.fillRect(col, bot - stripH, 1, stripH);

        // Aim highlight outline on door
        if (state.aimTarget && state.aimTarget.id === 'door' && (du < 0.025 || du > 0.975)) {
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(col, dTop, 1, dH);
        }
      }

      // ---- EAST WALL: LIGHT SWITCH, BREAKER BOX & RULES PAPER ----
      if (hit.wall === 'E') {
        // Light switch (y: 2.0..2.45)
        if (hit.u >= 2.0 && hit.u <= 2.45) {
          ctx.fillStyle = roomLit ? '#cbd5e1' : '#334155';
          ctx.fillRect(col, top + wallH * 0.46, 1, wallH * 0.11);
          if (hit.u >= 2.18 && hit.u <= 2.28) {
            ctx.fillStyle = state.roomLightOn && !state.blackoutActive ? '#22c55e' : '#f59e0b';
            ctx.fillRect(col, top + wallH * 0.50, 1, Math.max(2, wallH * 0.025));
          }
        }
        // Circuit Breaker Box (y: 3.15..3.85)
        if (hit.u >= 3.15 && hit.u <= 3.85) {
          ctx.fillStyle = roomLit ? '#475569' : '#1e293b';
          ctx.fillRect(col, top + wallH * 0.36, 1, wallH * 0.26);
          if (hit.u >= 3.44 && hit.u <= 3.56) {
            const blink = state.blackoutActive ? (Math.sin(t * 10) > 0 ? '#ef4444' : '#450a0a') : '#22c55e';
            ctx.fillStyle = blink;
            ctx.fillRect(col, top + wallH * 0.42, 1, Math.max(3, wallH * 0.035));
          }
        }
        // Survival Rules Xuan-Paper (y: 4.6..5.5)
        if (hit.u >= 4.6 && hit.u <= 5.5) {
          const pu = (hit.u - 4.6) / 0.9;
          ctx.fillStyle = roomLit ? '#efe1c4' : '#3e3529';
          ctx.fillRect(col, top + wallH * 0.30, 1, wallH * 0.34);
          if (pu > 0.35 && pu < 0.65) {
            ctx.fillStyle = '#b91c1c'; // crimson 禁 seal
            ctx.fillRect(col, top + wallH * 0.52, 1, Math.max(3, wallH * 0.05));
          }
          if (state.aimTarget && state.aimTarget.id === 'rules' && (pu < 0.06 || pu > 0.94)) {
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(col, top + wallH * 0.30, 1, wallH * 0.34);
          }
        }
      }
    }

    // 3. Depth-Sorted 3D Props & NPCs
    const drawList = [];
    PROPS_3D.forEach((pr) => {
      drawList.push({ kind: pr.id, x: pr.x, y: pr.y, dist: Math.hypot(pr.x - camX, pr.y - camY) });
    });
    state.allies.forEach((ally, idx) => {
      drawList.push({ kind: 'npc', ally, idx, x: ally.x, y: ally.y, dist: Math.hypot(ally.x - camX, ally.y - camY) });
    });
    drawList.sort((a, b) => b.dist - a.dist);

    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);

    for (const item of drawList) {
      const vx = item.x - camX;
      const vy = item.y - camY;
      const forward = vx * cosY + vy * sinY;
      if (forward <= 0.25) continue;
      const right = vx * (-sinY) + vy * cosY;
      const screenX = CW * 0.5 + (right / forward) * projScale;
      const sprH = (2.1 / forward) * projScale;
      const sprW = sprH * (item.kind === 'bed' || item.kind === 'desk' ? 0.95 : 0.62);
      const sx = Math.round(screenX - sprW / 2);
      const sy = Math.round(horizon - sprH * 0.36);

      // Occlusion test against wall zBuffer at sprite center
      const midCol = Math.max(0, Math.min(CW - 1, Math.round(screenX)));
      if (forward > zBuffer[midCol] + 0.15) continue;

      const lit = roomLit ? Math.max(0.25, Math.min(1, 1.3 - forward * 0.14)) : 0.22;
      const isAimed = state.aimTarget && (
        state.aimTarget.id === item.kind ||
        (item.kind === 'npc' && state.aimTarget.id === 'npc' && state.aimTarget.npcIdx === item.idx)
      );

      if (item.kind === 'bed') {
        ctx.fillStyle = `rgba(${Math.round(92 * lit)},${Math.round(62 * lit)},${Math.round(52 * lit)},1)`;
        ctx.fillRect(sx, sy + sprH * 0.15, sprW, sprH * 0.72);
        ctx.fillStyle = `rgba(${Math.round(145 * lit)},${Math.round(35 * lit)},${Math.round(38 * lit)},1)`;
        ctx.fillRect(sx + sprW * 0.08, sy + sprH * 0.48, sprW * 0.84, sprH * 0.24);
        ctx.fillStyle = `rgba(${Math.round(230 * lit)},${Math.round(230 * lit)},${Math.round(238 * lit)},1)`;
        ctx.fillRect(sx + sprW * 0.1, sy + sprH * 0.42, sprW * 0.28, sprH * 0.1);
      } else if (item.kind === 'locker') {
        ctx.fillStyle = `rgba(${Math.round(62 * lit)},${Math.round(78 * lit)},${Math.round(96 * lit)},1)`;
        ctx.fillRect(sx, sy + sprH * 0.05, sprW, sprH * 0.85);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx + sprW * 0.18, sy + sprH * 0.16, sprW * 0.64, sprH * 0.05);
        ctx.fillRect(sx + sprW * 0.18, sy + sprH * 0.25, sprW * 0.64, sprH * 0.05);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(sx + sprW * 0.72, sy + sprH * 0.48, sprW * 0.12, sprH * 0.1);
      } else if (item.kind === 'toolbox') {
        ctx.fillStyle = `rgba(${Math.round(158 * lit)},${Math.round(42 * lit)},${Math.round(42 * lit)},1)`;
        ctx.fillRect(sx + sprW * 0.12, sy + sprH * 0.62, sprW * 0.76, sprH * 0.26);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(sx + sprW * 0.35, sy + sprH * 0.56, sprW * 0.3, sprH * 0.07);
      } else if (item.kind === 'desk') {
        // Desk top & legs
        ctx.fillStyle = `rgba(${Math.round(112 * lit)},${Math.round(76 * lit)},${Math.round(54 * lit)},1)`;
        ctx.fillRect(sx, sy + sprH * 0.48, sprW, sprH * 0.14);
        ctx.fillRect(sx + sprW * 0.06, sy + sprH * 0.62, sprW * 0.1, sprH * 0.28);
        ctx.fillRect(sx + sprW * 0.84, sy + sprH * 0.62, sprW * 0.1, sprH * 0.28);
        // Open HSK book
        ctx.fillStyle = `rgba(${Math.round(235 * lit)},${Math.round(225 * lit)},${Math.round(205 * lit)},1)`;
        ctx.fillRect(sx + sprW * 0.14, sy + sprH * 0.42, sprW * 0.24, sprH * 0.08);
        // Glowing Smartphone on desk
        ctx.fillStyle = state.wechatUnread > 0 ? (Math.sin(t * 8) > 0 ? '#22c55e' : '#ef4444') : '#38bdf8';
        ctx.fillRect(sx + sprW * 0.64, sy + sprH * 0.39, sprW * 0.14, sprH * 0.11);
      } else if (item.kind === 'npc') {
        const breathe = Math.sin(t * 3 + item.idx) * 2.5;
        const lookTurn = Math.sin(t * 1.1 + item.idx * 2) * sprW * 0.05;
        // Body
        ctx.fillStyle = item.ally.shirt;
        ctx.fillRect(sx + sprW * 0.2, sy + sprH * 0.36 + breathe, sprW * 0.6, sprH * 0.52);
        // Head
        ctx.fillStyle = '#f1c29b';
        ctx.fillRect(sx + sprW * 0.28 + lookTurn, sy + sprH * 0.12 + breathe, sprW * 0.44, sprH * 0.24);
        // Hair
        ctx.fillStyle = '#18181b';
        ctx.fillRect(sx + sprW * 0.26 + lookTurn, sy + sprH * 0.08 + breathe, sprW * 0.48, sprH * 0.1);
        // Eyes
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(sx + sprW * 0.37 + lookTurn, sy + sprH * 0.21 + breathe, Math.max(2, sprW * 0.07), Math.max(2, sprH * 0.04));
        ctx.fillRect(sx + sprW * 0.54 + lookTurn, sy + sprH * 0.21 + breathe, Math.max(2, sprW * 0.07), Math.max(2, sprH * 0.04));
      }

      if (isAimed) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.strokeRect(sx - 2, sy + sprH * 0.06, sprW + 4, sprH * 0.84);
      }
    }

    // 4. Zombie Lunge Close-Up (on Breach / Game Over)
    if (state.zombieLunge) {
      const s = Math.min(2.6, 2.2 / Math.max(0.55, state.zombieLunge.dist));
      const zw = 90 * s;
      const zh = 140 * s;
      const zx = CW / 2 - zw / 2 + Math.sin(t * 35) * 6;
      const zy = CH / 2 - zh * 0.42;
      ctx.fillStyle = '#365314';
      ctx.fillRect(zx + zw * 0.18, zy + zh * 0.12, zw * 0.64, zh * 0.42);
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(zx + zw * 0.05, zy + zh * 0.52, zw * 0.9, zh * 0.48);
      // Glowing crimson eyes
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(zx + zw * 0.3, zy + zh * 0.26, zw * 0.12, zh * 0.06);
      ctx.fillRect(zx + zw * 0.58, zy + zh * 0.26, zw * 0.12, zh * 0.06);
      // Open jaw
      ctx.fillStyle = '#450a0a';
      ctx.fillRect(zx + zw * 0.34, zy + zh * 0.38, zw * 0.32, zh * 0.11);
    }

    // 5. Blood Rain / Ash Particles & Sparks
    if (isBlood && !state.curtainClosed) {
      ctx.fillStyle = 'rgba(239,68,68,0.35)';
      state.rain.forEach((r) => {
        ctx.fillRect(r.x * CW, r.y * CH, 1.5, 5);
      });
    }
    state.sparks.forEach((sp) => {
      ctx.fillStyle = '#fde047';
      ctx.fillRect(sp.x, sp.y, 2, 2);
    });

    // 6. Dynamic Darkness & Directional Flashlight Cone (Centered on Reticle!)
    if (lightsDead) {
      ctx.fillStyle = 'rgba(0,0,0,0.97)';
      ctx.fillRect(0, 0, CW, CH);
    } else if (!roomLit) {
      const fx = CW * 0.5;
      const fy = CH * 0.5 + bobY * 0.5;
      if (state.flashlightOn) {
        const g = ctx.createRadialGradient(fx, fy, 18, fx, fy, 170);
        g.addColorStop(0, 'rgba(0,0,0,0.02)');
        g.addColorStop(0.55, 'rgba(6,4,10,0.58)');
        g.addColorStop(1, 'rgba(2,1,5,0.96)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, CW, CH);
      } else {
        ctx.fillStyle = isBlood ? 'rgba(14,3,6,0.91)' : 'rgba(4,5,12,0.92)';
        ctx.fillRect(0, 0, CW, CH);
      }
    } else {
      // Subtle atmospheric horror vignette
      const vg = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.28, CW / 2, CH / 2, CW * 0.65);
      vg.addColorStop(0, 'rgba(0,0,0,0)');
      vg.addColorStop(1, isBlood ? 'rgba(24,4,8,0.52)' : 'rgba(6,5,12,0.42)');
      ctx.fillStyle = vg;
      ctx.fillRect(0, 0, CW, CH);
    }

    // 7. Crimson Screen Flash
    if (state.screenFlash > 0.01) {
      ctx.fillStyle = `rgba(${state.flashColor},${state.screenFlash.toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    }

    ctx.restore();
  }

  function updateNpcBubblePositions() {
    const layer = document.getElementById('rpg-npc-bubbles');
    if (!layer) return;
    if (state.phase !== 'play' || !state.allies.length) {
      if (layer.innerHTML) layer.innerHTML = '';
      return;
    }
    const now = performance.now();
    const cosY = Math.cos(state.cam.yaw);
    const sinY = Math.sin(state.cam.yaw);
    const projScale = 50 / Math.tan(FOV / 2); // percentage space

    let html = '';
    state.allies.forEach((ally) => {
      if (!ally.panicMsg || now > ally.panicUntil) return;
      const vx = ally.x - state.cam.x;
      const vy = ally.y - state.cam.y;
      const fwd = vx * cosY + vy * sinY;
      if (fwd <= 0.4) return;
      const right = vx * (-sinY) + vy * cosY;
      const leftPct = 50 + (right / fwd) * projScale;
      if (leftPct < 8 || leftPct > 92) return;
      html += `<div class="rpg-npc-bubble" style="left:${leftPct.toFixed(1)}%"><strong>${esc(ally.name)}:</strong> ${esc(ally.panicMsg)}</div>`;
    });
    layer.innerHTML = html;
  }

  function gameLoop(nowMs) {
    if (!state.open) return;
    const dt = lastFrameTs ? Math.min(0.05, (nowMs - lastFrameTs) / 1000) : 0.016;
    lastFrameTs = nowMs;
    updateSimulation(dt);
    renderFirstPerson(nowMs);
    rafId = requestAnimationFrame(gameLoop);
  }

  // ============================================================
  // 13. DOM SHELL, CRISP HTML HUD & OVERLAYS (MAIN APP FONTS!)
  // ============================================================
  function ensureRoot() {
    if (rootEl) return rootEl;
    rootEl = document.createElement('div');
    rootEl.id = 'moyun-rpg-root';
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-modal', 'true');
    rootEl.setAttribute('aria-label', '血月宿舍 · Ký Túc Xá Trăng Máu');
    rootEl.addEventListener('click', handleClick);
    document.body.appendChild(rootEl);
    return rootEl;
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
            <span class="rpg-stat-meter">🔋 Pin <span class="rpg-meter-track"><span class="rpg-meter-fill pwr" id="rpg-bar-bat" style="width:100%"></span></span> <strong id="rpg-val-bat">100%</strong></span>
            <span class="rpg-ally-pill" id="rpg-hud-allies" title="Bạn cùng phòng đã vào hỗ trợ">👥 0</span>
          ` : ''}
        </div>
        <div class="rpg-hud-right">
          ${isPlaying ? `
            <button type="button" class="rpg-hud-btn" id="rpg-btn-speed" data-rpg-action="toggle-speed">⏩ x1</button>
            <button type="button" class="rpg-hud-btn" id="rpg-btn-flash" data-rpg-action="toggle-flash">🔦 Bật [F]</button>
            <button type="button" class="rpg-hud-btn" id="rpg-btn-py" data-rpg-action="toggle-py">Pinyin: Bật</button>
            <button type="button" class="rpg-hud-btn" data-rpg-action="to-title">☰ Menu</button>
          ` : ''}
          <button type="button" class="rpg-hud-btn" id="rpg-btn-mute" data-rpg-action="toggle-mute">🔊</button>
          <button type="button" class="rpg-hud-btn" data-rpg-action="close">✕ Thoát</button>
        </div>
      </header>
      <div class="rpg-stage-wrap">
        <canvas id="rpg-game-canvas" width="${CW}" height="${CH}"></canvas>
        <div id="rpg-npc-bubbles" class="rpg-npc-bubbles"></div>
        <div id="rpg-reticle-wrap" class="rpg-reticle-wrap ${isPlaying ? '' : 'hidden'}">
          <div id="rpg-reticle" class="rpg-reticle"></div>
          <div id="rpg-aim-label" class="rpg-aim-label"></div>
        </div>
        <div id="rpg-lock-hint" class="rpg-lock-hint ${isPlaying ? '' : 'hidden'}">Click màn hình để xoay chuột 360° · WASD di chuyển · Esc nhả chuột</div>
        <div id="rpg-bat-dead-banner" class="rpg-bat-dead-banner"></div>
        <div id="rpg-toast-banner" class="rpg-toast-banner"></div>
        <div id="rpg-overlay-layer" class="rpg-overlay-layer"></div>
      </div>
      ${isPlaying ? `
        <footer class="rpg-dock">
          <div class="rpg-dock-shortcuts">
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-wechat" id="rpg-dock-wechat">💬 WeChat [Q]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-inv" id="rpg-dock-inv">🎒 Kho đồ [E]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-rules">📜 Quy Tắc [R]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="toggle-flash">🔦 Đèn pin [F]</button>
          </div>
          <span class="rpg-key-hint">WASD: Đi · Chuột: Nhìn 360° · Click trái: Tương tác</span>
        </footer>
      ` : ''}`;

    canvas = document.getElementById('rpg-game-canvas');
    ctx = canvas.getContext('2d');
    bindCanvasMouse();
    lastHudStamp = '';
    updateHudDom();
    renderOverlayDom();
  }

  function bindCanvasMouse() {
    if (!canvas) return;
    canvas.addEventListener('mousedown', (e) => {
      if (state.phase !== 'play' || state.overlay) return;
      if (e.button !== 0) return;
      if (pointerLocked) {
        interactWithAimTarget();
      } else {
        // If already aiming at an interactable without pointer lock, interact; also lock pointer!
        dragLook.active = true;
        dragLook.lastX = e.clientX;
        dragLook.lastY = e.clientY;
        dragLook.moved = false;
        requestPointer();
      }
    });
  }

  let lastHudStamp = '';
  function updateHudDom() {
    if (!rootEl) return;
    const isBlood = state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC;
    rootEl.classList.toggle('phase-blood', isBlood);
    rootEl.classList.toggle('hide-py', !state.showPinyin);

    const hp = Math.round(state.doorHp);
    const bat = Math.round(state.battery);
    const clk = formatGameClock(state.timeSec);
    const toastActive = state.toast && performance.now() < state.toast.until ? state.toast : null;
    const aimTxt = state.aimTarget ? state.aimTarget.label : '';
    const batDeadTxt = (state.phase === 'play' && state.battery <= 0)
      ? `⚡ PIN 0% — CỬA SẮP VỠ (${Math.max(0, state.batteryDeadTimer).toFixed(1)}s)` : '';

    const stamp = `${clk}|${hp}|${bat}|${state.allies.length}|${state.timeScale}|${state.flashlightOn}|${state.showPinyin}|${Sfx.isMuted()}|${state.wechatUnread}|${state.inventory.length}|${pointerLocked}|${aimTxt}|${batDeadTxt}|${toastActive ? toastActive.text : ''}`;
    if (stamp === lastHudStamp) return;
    lastHudStamp = stamp;

    const elClk = document.getElementById('rpg-hud-clock');
    if (elClk) {
      elClk.textContent = `${isBlood ? '🩸' : '🌙'} ${clk}`;
      elClk.classList.toggle('is-blood', isBlood);
    }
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

    const ret = document.getElementById('rpg-reticle');
    const aimLbl = document.getElementById('rpg-aim-label');
    if (ret) ret.classList.toggle('is-hit', Boolean(aimTxt));
    if (aimLbl) {
      aimLbl.textContent = aimTxt ? `Click chuột trái · ${aimTxt}` : '';
      aimLbl.classList.toggle('show', Boolean(aimTxt) && !state.overlay);
    }

    const lockHint = document.getElementById('rpg-lock-hint');
    if (lockHint) lockHint.classList.toggle('hidden', pointerLocked || state.phase !== 'play' || Boolean(state.overlay));

    const batDead = document.getElementById('rpg-bat-dead-banner');
    if (batDead) {
      batDead.textContent = batDeadTxt;
      batDead.classList.toggle('show', Boolean(batDeadTxt));
    }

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

    // ---- INTRO SEQUENCE ----
    if (state.phase === 'intro') {
      const lines = (state.story && state.story.introLines) || [];
      const shown = lines.slice(0, Math.max(1, state.introLineIdx + 1));
      layer.className = 'rpg-overlay-layer active rpg-intro-backdrop';
      layer.innerHTML = `
        <div class="rpg-intro-box">
          <div class="rpg-intro-moon" aria-hidden="true"></div>
          <h1 class="rpg-intro-title">${esc(state.story.titleZh)}</h1>
          <div class="rpg-intro-sub">${esc(state.story.titleVi)}</div>
          <div class="rpg-intro-lines">
            ${shown.map((ln) => `<p class="rpg-intro-line">${esc(ln)}</p>`).join('')}
          </div>
          <div class="rpg-btn-row" style="justify-content:center;">
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="to-title">${state.introLineIdx >= lines.length ? 'Vào Ký Túc Xá →' : 'Bỏ qua Intro →'}</button>
          </div>
        </div>`;
      return;
    }

    // ---- TITLE SCREEN & NIGHT SELECT ----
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
          <div class="rpg-title-kicker">FIRST-PERSON HORROR · HSK 1 BÀI 1–3</div>
          <h1 class="rpg-title-calli">${esc(state.story.titleZh)}</h1>
          <div class="rpg-title-vi">${esc(state.story.titleVi)}</div>
          <div class="rpg-btn-row" style="justify-content:center;margin:12px 0;">
            ${saved ? `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="continue-game">▶ Tiếp tục (Đêm ${saved.currentNight + 1})</button>` : ''}
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="new-game">↻ Chơi mới (Đêm 1)</button>
          </div>
          <div class="rpg-night-select-label">🌙 Chọn Đêm (Mở khóa tuần tự theo tiến trình)</div>
          <div class="rpg-night-grid">${nightsHtml}</div>
          <div class="rpg-title-controls">WASD di chuyển · Chuột xoay 360° · Click tương tác · Q WeChat · E Kho đồ · F Đèn pin · R Quy Tắc</div>
        </div>`;
      return;
    }

    // ---- TERMINAL SCREENS ----
    if (state.phase === 'nightDone') {
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-dawn">
          <div class="rpg-modal-kicker">🌅 05:00 · BÌNH MINH ĐÃ LÊN</div>
          <h3 class="rpg-modal-title">Sống sót qua Đêm ${night.night}/5!</h3>
          <p class="rpg-modal-desc">Tiến trình đã được lưu tự động. Bạn giữ vững Phòng 404 (Cửa ${Math.round(state.doorHp)}% · Pin ${Math.round(state.battery)}% · Bạn cùng phòng ${state.allies.length}).</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="next-night">Sang Đêm ${night.night + 1} →</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="to-title">Về Menu chọn đêm</button>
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
          <p class="rpg-modal-desc">Bạn đã vượt qua trọn vẹn 5 đêm sinh tồn (57 từ HSK 1 Bài 1–3) và phong ấn chữ <strong class="tok-hz">门</strong> thành công!<br>Thưởng: <strong style="color:#fde047;">+${state.story.rewardSc || 60} Social Credits</strong>.</p>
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

    // ---- RULES XUAN-PAPER [R] ----
    if (state.overlay === 'rules') {
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-rules-paper">
          <div class="rpg-rules-head"><span>📜 QUY TẮC SINH TỒN · ĐÊM ${night.night}</span><span class="rpg-seal-stamp">禁</span></div>
          <div class="rpg-rules-sub">${esc(night.title)} (${esc(night.subtitle || '')})</div>
          <ul class="rpg-rules-list">${(night.rules || []).map((r) => `<li>${renderRichText(r)}</li>`).join('')}</ul>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Hạ tờ giấy [R / Esc]</button>
          </div>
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
        : '<div class="rpg-wc-empty">Chưa có tin nhắn mới trong nhóm Ký Túc Xá Tầng 4…</div>';

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-phone-card">
          <div class="rpg-phone-head">
            <span>💬 Nhóm WeChat · Ký Túc Xá Tầng 4</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Cất máy [Q]</button>
          </div>
          <div class="rpg-wc-feed">${msgsHtml}</div>
          <div class="rpg-wc-tip">Mẹo: Bấm vào từ tiếng Trung in đậm trong tin nhắn để nghe phát âm TTS.</div>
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
        : '<div class="rpg-wc-empty">Kho đồ đang trống. Hãy lục Giường tầng, Tủ sắt hoặc Hộp dụng cụ trong phòng!</div>';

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

    // ---- PEEPHOLE VIEW ----
    if (state.overlay === 'peephole' && state.activeEvent && state.activeEvent.knock) {
      const k = state.activeEvent.knock;
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-peephole-card">
          <div class="rpg-peephole-lens">
            <div class="rpg-peephole-sil ${k.isZombie ? 'eerie' : ''}"></div>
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
      return;
    }

    // ---- SYSTEM LOCK OVERLAY (ZOMBIE DEFENSE WITH 11s COUNTDOWN) ----
    if (state.overlay === 'defense' && state.defenseCtx) {
      const ctxQuiz = state.defenseCtx;
      const q = ctxQuiz.queue[ctxQuiz.qIdx];
      const pct = Math.max(0, (ctxQuiz.timeLeft / ctxQuiz.maxTime) * 100);
      const fbHtml = ctxQuiz.feedback
        ? `<div class="rpg-feedback ${ctxQuiz.feedback.type || ''}">${esc(ctxQuiz.feedback.text)}</div>`
        : '';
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
          <div class="rpg-syslock-track"><div id="rpg-syslock-bar" class="rpg-syslock-bar" style="width:${pct}%"></div></div>
          ${fbHtml}
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin · Hết giờ: -25% HP cửa)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
        </div>`;
      return;
    }

    // ---- SCAVENGE / REPAIR / NPC INTERACTION ----
    if (state.overlay === 'scavenge' && state.scavengeCtx) {
      const ctxQuiz = state.scavengeCtx;
      const q = ctxQuiz.queue[ctxQuiz.qIdx];
      const fbHtml = ctxQuiz.feedback ? `<div class="rpg-feedback ${ctxQuiz.feedback.type || ''}">${esc(ctxQuiz.feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card">
          ${fbHtml}
          <div class="rpg-quiz-prompt">🔍 Lục ${esc(ctxQuiz.spot.label)} (${ctxQuiz.qIdx + 1}/${ctxQuiz.queue.length})</div>
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>
        </div>`;
      return;
    }

    if (state.overlay === 'repair' && state.repairCtx) {
      const q = state.repairCtx.q;
      const fbHtml = state.repairCtx.feedback ? `<div class="rpg-feedback ${state.repairCtx.feedback.type || ''}">${esc(state.repairCtx.feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card">
          ${fbHtml}
          <div class="rpg-quiz-prompt">🔧 Gia cố chốt cửa sắt Phòng 404 (+18% HP cửa)</div>
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Hủy [Esc]</button></div>
        </div>`;
      return;
    }

    if (state.overlay === 'npc' && state.npcCtx) {
      const { ally, q, feedback } = state.npcCtx;
      const fbHtml = feedback ? `<div class="rpg-feedback ${feedback.type || ''}">${esc(feedback.text)}</div>` : '';
      const quizHtml = q ? `
        <div class="rpg-quiz-target">Trả lời nhanh để ${esc(ally.name)} chia sẻ Pin & gia cố cửa (+15% Pin, +15% HP): <strong>"${esc(q.target.vi)}"</strong></div>
        <div class="rpg-quiz-options">${q.options.map((o) => `
          <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
            <span class="tok-hz">${esc(o.word)}</span>
            <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
          </button>`).join('')}</div>` : '<div class="rpg-feedback ok">✓ Bạn cùng phòng đang phụ giữ cửa giúp bạn giảm sát thương Zombie!</div>';

      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-knock-box">
            <div class="rpg-knock-speaker">
              <span>👤 ${esc(ally.name)} (Bạn cùng phòng)</span>
              <button type="button" class="rpg-hud-btn" data-rpg-speak="${esc(ally.line.zh)}">🔊 Nghe lại</button>
            </div>
            <div class="rpg-knock-zh">${esc(ally.line.zh)}</div>
            <div class="rpg-knock-py tok-py">${esc(ally.line.py)}</div>
            <div class="rpg-knock-vi">${esc(ally.line.vi)}</div>
          </div>
          <div class="rpg-wc-tip">💡 ${esc(ally.line.hint || '')}</div>
          ${fbHtml}
          ${quizHtml}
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
  // 14. GLOBAL EVENT LISTENERS
  // ============================================================
  function handleClick(e) {
    const speakBtn = e.target.closest('[data-rpg-speak]');
    if (speakBtn) { speak(speakBtn.dataset.rpgSpeak); return; }

    const optBtn = e.target.closest('[data-rpg-opt]');
    if (optBtn) { handleOptionPick(optBtn.dataset.rpgOpt, optBtn); return; }

    const invBtn = e.target.closest('[data-rpg-item]');
    if (invBtn) { useItem(invBtn.dataset.rpgItem); return; }

    const nightBtn = e.target.closest('[data-rpg-night]');
    if (nightBtn && !nightBtn.disabled) {
      continueSavedGame(Number(nightBtn.dataset.rpgNight));
      return;
    }

    const actBtn = e.target.closest('[data-rpg-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.rpgAction;

    if (act === 'close') close();
    else if (act === 'to-title') showTitleScreen();
    else if (act === 'continue-game') continueSavedGame(null);
    else if (act === 'new-game') startNewGame();
    else if (act === 'close-overlay') closeOverlay();
    else if (act === 'open-wechat') {
      if (state.phase === 'play' && state.overlay !== 'defense' && state.overlay !== 'boss') {
        state.wechatUnread = 0;
        if (state.overlay === 'wechat') closeOverlay();
        else openOverlay('wechat');
      }
    } else if (act === 'open-inv') {
      if (state.phase === 'play' && state.overlay !== 'defense' && state.overlay !== 'boss') {
        if (state.overlay === 'inventory') closeOverlay();
        else openOverlay('inventory');
      }
    } else if (act === 'open-rules') {
      if (state.phase === 'play' && state.overlay !== 'defense' && state.overlay !== 'boss') {
        if (state.overlay === 'rules') closeOverlay();
        else openOverlay('rules');
      }
    } else if (act === 'toggle-speed') {
      state.timeScale = state.timeScale === 1 ? 2 : (state.timeScale === 2 ? 4 : 1);
      updateHudDom();
    } else if (act === 'toggle-flash') {
      if (state.battery > 0) {
        Sfx.switchClick();
        state.flashlightOn = !state.flashlightOn;
        updateHudDom();
      }
    } else if (act === 'toggle-py') {
      state.showPinyin = !state.showPinyin;
      updateHudDom();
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

  function onMouseMove(e) {
    if (!state.open || state.phase !== 'play' || state.overlay) return;
    if (pointerLocked) {
      state.cam.yaw += e.movementX * 0.0026;
      state.cam.pitch = Math.max(-36, Math.min(36, state.cam.pitch - e.movementY * 0.14));
    } else if (dragLook.active) {
      const dx = e.clientX - dragLook.lastX;
      const dy = e.clientY - dragLook.lastY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragLook.moved = true;
      dragLook.lastX = e.clientX;
      dragLook.lastY = e.clientY;
      state.cam.yaw += dx * 0.0045;
      state.cam.pitch = Math.max(-36, Math.min(36, state.cam.pitch - dy * 0.18));
    }
  }

  function onMouseUp() {
    if (dragLook.active) {
      if (!dragLook.moved && state.phase === 'play' && !state.overlay && state.aimTarget) {
        interactWithAimTarget();
      }
      dragLook.active = false;
    }
  }

  function onPointerLockChange() {
    pointerLocked = Boolean(canvas && document.pointerLockElement === canvas);
    updateHudDom();
  }

  function onKeydown(e) {
    if (!state.open) return;
    const k = e.key.toLowerCase();

    if (k === 'escape') {
      if (pointerLocked) return; // browser exits pointer lock natively
      e.preventDefault();
      if (state.overlay && state.overlay !== 'defense' && state.overlay !== 'boss') {
        closeOverlay();
      } else if (state.phase === 'intro') {
        showTitleScreen();
      } else if (!state.overlay) {
        close();
      }
      return;
    }

    if (k === 'w' || e.key === 'ArrowUp') { keys.w = true; if (!state.overlay) e.preventDefault(); }
    if (k === 's' || e.key === 'ArrowDown') { keys.s = true; if (!state.overlay) e.preventDefault(); }
    if (k === 'a') keys.a = true;
    if (k === 'd') keys.d = true;
    if (e.key === 'ArrowLeft') { keys.left = true; if (!state.overlay) e.preventDefault(); }
    if (e.key === 'ArrowRight') { keys.right = true; if (!state.overlay) e.preventDefault(); }

    if (state.phase !== 'play') return;

    if (k === 'q' && state.overlay !== 'defense' && state.overlay !== 'boss') {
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
    } else if (k === ' ' && !state.overlay) {
      e.preventDefault();
      interactWithAimTarget();
    }
  }

  function onKeyup(e) {
    const k = e.key.toLowerCase();
    if (k === 'w' || e.key === 'ArrowUp') keys.w = false;
    if (k === 's' || e.key === 'ArrowDown') keys.s = false;
    if (k === 'a') keys.a = false;
    if (k === 'd') keys.d = false;
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowRight') keys.right = false;
  }

  async function open() {
    ensureRoot();
    if (!storyCache) {
      const res = await fetch(STORY_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Không tải được ./rpg/story.json');
      storyCache = await res.json();
    }
    state.story = storyCache.stories[0];
    state.open = true;
    keys.w = keys.a = keys.s = keys.d = keys.left = keys.right = false;
    startIntro();
    requestAnimationFrame(() => rootEl.classList.add('open'));
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('keyup', onKeyup);
    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
    document.addEventListener('pointerlockchange', onPointerLockChange);
    lastFrameTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(gameLoop);
  }

  function close() {
    if (introTimer) { clearInterval(introTimer); introTimer = null; }
    releasePointer();
    state.open = false;
    activeWriter = null;
    keys.w = keys.a = keys.s = keys.d = keys.left = keys.right = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (rootEl) rootEl.classList.remove('open');
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('keyup', onKeyup);
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
    document.removeEventListener('pointerlockchange', onPointerLockChange);
  }

  window.MoyunRPG = { open, close };
})();
