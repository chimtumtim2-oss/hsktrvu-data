(() => {
  'use strict';

  const STORY_URL = './rpg/story.json?v=2';
  const CW = 384;
  const CH = 216;
  const NIGHT_DURATION_SEC = 600; // 10 real minutes: 23:00 -> 05:00 (100s per in-game hour)
  const MIDNIGHT_SEC = 100;       // 00:00 blood moon starts at 100s
  const BOSS_TIME_SEC = 540;      // 04:24 on Night 5

  let storyCache = null;
  let rootEl = null;
  let canvas = null;
  let ctx = null;
  let lightCanvas = null;
  let lightCtx = null;
  let activeWriter = null;
  let rafId = 0;
  let lastFrameTs = 0;
  let heartbeatAcc = 0;
  let stepAcc = 0;
  let slamSfxAcc = 0;
  let shadowTimer = 14;

  // ============================================================
  // 1. WEB AUDIO API 8-BIT HORROR SYNTHESIZER (NO MP3 NEEDED)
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
        noise(0.04, stepAlt ? 320 : 260, 0.045, 0, 2.5);
        tone(stepAlt ? 92 : 78, 0.035, 'triangle', 0.035);
      },
      knock() {
        for (let i = 0; i < 3; i++) {
          const d = i * 0.22;
          tone(145 - i * 8, 0.08, 'triangle', 0.14, d, 68);
          noise(0.06, 480, 0.09, d, 2.0);
        }
      },
      slam() {
        tone(110, 0.28, 'sawtooth', 0.18, 0, 32);
        tone(62, 0.34, 'triangle', 0.22, 0, 26);
        noise(0.24, 240, 0.2, 0, 0.9);
      },
      switchClick() {
        noise(0.03, 2400, 0.12, 0, 3.0);
        tone(980, 0.025, 'square', 0.06, 0, 420);
      },
      wechat() {
        tone(880, 0.08, 'square', 0.06, 0);
        tone(1175, 0.11, 'square', 0.06, 0.09);
      },
      heartbeat() {
        tone(58, 0.12, 'sine', 0.19, 0, 36);
        tone(52, 0.14, 'sine', 0.14, 0.17, 30);
      },
      pickup() {
        tone(523, 0.07, 'square', 0.06, 0);
        tone(659, 0.07, 'square', 0.06, 0.07);
        tone(784, 0.12, 'square', 0.06, 0.14);
      },
      ok() {
        tone(587, 0.07, 'square', 0.06, 0);
        tone(880, 0.12, 'square', 0.07, 0.07);
      },
      wrong() {
        tone(210, 0.14, 'sawtooth', 0.1, 0, 130);
        tone(140, 0.18, 'sawtooth', 0.1, 0.12, 85);
      },
      powerDown() {
        tone(340, 0.45, 'sawtooth', 0.11, 0, 38);
        noise(0.32, 600, 0.1, 0.05, 1.0);
      },
      screech() {
        tone(640, 0.48, 'sawtooth', 0.16, 0, 150);
        tone(420, 0.52, 'square', 0.14, 0.04, 70);
        noise(0.45, 900, 0.18, 0, 0.7);
      },
      bloodMoon() {
        tone(110, 0.85, 'sawtooth', 0.12, 0, 82);
        tone(164, 0.85, 'triangle', 0.09, 0.06, 123);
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
  // 2. ROOM 404 COLLIDERS & INTERACTABLE HOTSPOTS (384x216)
  // ============================================================
  const ROOM = {
    x1: 24, y1: 46, x2: 360, y2: 184,
  };

  const COLLIDERS = [
    { id: 'bed', x: 28, y: 54, w: 50, h: 66 },
    { id: 'locker', x: 28, y: 128, w: 32, h: 48 },
    { id: 'desk', x: 220, y: 46, w: 96, h: 28 },
  ];

  const INTERACTABLES = [
    { id: 'window', label: 'Cửa sổ song sắt', x: 96, y: 46, w: 68, h: 16, promptX: 130, promptY: 38 },
    { id: 'desk', label: 'Bàn học & WeChat', x: 214, y: 46, w: 108, h: 38, promptX: 268, promptY: 36 },
    { id: 'bed', label: 'Giường tầng', x: 26, y: 52, w: 62, h: 72, promptX: 54, promptY: 50 },
    { id: 'locker', label: 'Tủ sắt', x: 26, y: 126, w: 46, h: 52, promptX: 46, promptY: 124 },
    { id: 'switch', label: 'Công tắc đèn', x: 334, y: 70, w: 28, h: 30, promptX: 344, promptY: 66 },
    { id: 'rules', label: 'Tờ Quy Tắc', x: 334, y: 112, w: 28, h: 42, promptX: 344, promptY: 108 },
    { id: 'door', label: 'Cửa sắt 404', x: 160, y: 166, w: 64, h: 24, promptX: 192, promptY: 164 },
  ];

  // ============================================================
  // 3. GAME STATE
  // ============================================================
  const keys = { w: false, a: false, s: false, d: false };

  const state = {
    open: false,
    story: null,
    nightIdx: 0,
    phase: 'play', // 'play' | 'nightDone' | 'victory' | 'gameover'
    overlay: null, // null | 'wechat' | 'rules' | 'peephole' | 'scavenge' | 'defense' | 'boss' | 'window'
    timeSec: 0,    // 0 .. 600 (23:00 .. 05:00)
    timeScale: 1,  // 1 | 2 | 4
    bloodTriggered: false,
    doorHp: 100,
    battery: 100,
    batteryDeadTimer: 0, // counts down 3s -> 0 when battery hits 0
    roomLightOn: true,
    flashlightOn: true,
    blackoutActive: false,
    showPinyin: true,
    inventory: [],
    spotsDone: new Set(),
    missedWords: new Set(),
    tonightWords: [],
    allies: [],        // rescued friends sitting on bed
    enteringNpc: null, // { x, y, stage, shirt, hair, supplyLabel }
    zombieAnim: null,  // { x, y, vy, timer, fatal }
    doorOpenAmt: 0,    // 0..1 visual door swing
    doorShake: 0,
    screenShake: 0,
    screenFlash: 0,
    flashColor: '220,38,38',
    dust: [],          // falling pixel dust particles
    corridorShadow: { active: false, x: 166, dir: 1, alpha: 0 },
    // WeChat
    wechatFeed: [],
    wechatDelivered: new Set(),
    wechatUnread: 0,
    // Active survival events
    eventQueue: [],
    activeEvent: null, // { type: 'knock'|'slam'|'boss', knock?, timer, maxTimer }
    bossTriggered: false,
    // Quiz contexts
    scavengeCtx: null,
    defenseCtx: null,
    // Player
    player: { x: 192, y: 118, dir: 'down', walkFrame: 0, moving: false },
    nearId: null,
    toast: null, // { text, type, until }
    rewardClaimed: false,
    gameOverReason: '',
  };

  // ============================================================
  // 4. HELPERS & VOCAB SYNC (HSK 1 BÀI 1–3)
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
      `<span>${zh}</span><span class="tok-py">${py}</span></button>`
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

    // 1. Live HSK 1 roadmap stages from main app (topicIndex 1, 2, 3)
    const br = window.__moyunBridge;
    if (br && typeof br.getStagesForLevel === 'function') {
      const stages = br.getStagesForLevel(lv) || [];
      stages.forEach((st) => {
        if (lessonNums.includes(Number(st.topicIndex)) && Array.isArray(st.words)) {
          st.words.forEach(pushWord);
        }
      });
    }

    // 2. Fallback / supplement from story.json real hsk1.json Bài 1–3 list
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
    // 0s = 23:00, 100s = 00:00, 600s = 05:00
    const totalGameMins = Math.floor((Math.max(0, Math.min(NIGHT_DURATION_SEC, sec)) / 100) * 60);
    const hr = (23 + Math.floor(totalGameMins / 60)) % 24;
    const mn = totalGameMins % 60;
    return `${String(hr).padStart(2, '0')}:${String(mn).padStart(2, '0')}`;
  }

  function showToast(text, type = '', durMs = 3600) {
    state.toast = { text, type, until: performance.now() + durMs };
    updateHudDom();
  }

  function spawnDoorDust(count = 10) {
    for (let i = 0; i < count; i++) {
      state.dust.push({
        x: 164 + Math.random() * 56,
        y: 182 + Math.random() * 6,
        vx: (Math.random() - 0.5) * 18,
        vy: -8 - Math.random() * 14,
        life: 0.55 + Math.random() * 0.45,
        size: Math.random() < 0.5 ? 2 : 1,
      });
    }
  }

  // ============================================================
  // 5. EVENT SCHEDULER (7–10 EVENTS PER NIGHT, 15–30s QUIET GAPS)
  // ============================================================
  function buildNightEvents(night) {
    const events = [];
    const knocks = shuffle(night.knocks || []);
    let kCursor = 0;
    const nextKnock = () => {
      if (!knocks.length) return null;
      const k = knocks[kCursor % knocks.length];
      kCursor += 1;
      return k;
    };

    // Schedule 7–9 events between 00:12 (120s) and 04:42 (570s) with 15-30s+ breathing room
    const targetCount = Math.min(9, 6 + night.night); // Night 1: 7, Night 2: 8, Night 3-5: 9
    const endWindow = night.bossSeal ? BOSS_TIME_SEC - 22 : NIGHT_DURATION_SEC - 28;
    const startWindow = MIDNIGHT_SEC + 16;
    const span = Math.max(120, endWindow - startWindow);
    const step = span / targetCount;

    for (let i = 0; i < targetCount; i++) {
      const jitter = (Math.random() - 0.35) * Math.min(14, step * 0.28);
      const t = Math.round(startWindow + i * step + jitter);
      const roll = Math.random();
      let type = 'knock';
      if (i > 0 && roll < 0.24) {
        type = 'blackout';
      } else if (i > 0 && roll < 0.54) {
        type = 'slam';
      } else {
        type = 'knock';
      }
      // Guarantee at least 1 blackout on Night 2+ and at least 2 slams per night
      if (i === 2 && night.night >= 2) type = 'blackout';
      if (i === 3 || i === targetCount - 1) type = 'slam';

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
  // 6. RUN & NIGHT LIFECYCLE
  // ============================================================
  function startRun(story) {
    state.story = story;
    state.nightIdx = 0;
    state.doorHp = 100;
    state.battery = 100;
    state.inventory = ['battery']; // Start with 1 backup battery so player learns item usage
    state.missedWords = new Set();
    state.rewardClaimed = false;
    beginNight(0);
  }

  function beginNight(idx) {
    activeWriter = null;
    state.nightIdx = idx;
    state.phase = 'play';
    state.overlay = null;
    state.timeSec = 0;
    state.bloodTriggered = false;
    state.batteryDeadTimer = 0;
    state.doorHp = Math.max(60, Math.min(100, idx === 0 ? 100 : state.doorHp + 25));
    state.battery = Math.max(70, Math.min(100, idx === 0 ? 100 : state.battery + 30));
    state.roomLightOn = true;
    state.flashlightOn = true;
    state.blackoutActive = false;
    state.spotsDone = new Set();
    state.allies = [];
    state.enteringNpc = null;
    state.zombieAnim = null;
    state.doorOpenAmt = 0;
    state.doorShake = 0;
    state.screenShake = 0;
    state.screenFlash = 0;
    state.dust = [];
    state.corridorShadow = { active: false, x: 166, dir: 1, alpha: 0 };
    state.wechatFeed = [];
    state.wechatDelivered = new Set();
    state.wechatUnread = 0;
    state.activeEvent = null;
    state.bossTriggered = false;
    state.scavengeCtx = null;
    state.defenseCtx = null;
    state.gameOverReason = '';
    state.player = { x: 192, y: 118, dir: 'down', walkFrame: 0, moving: false };

    const night = curNight();
    const pool = getLessonWords(state.story.hskLevel || 1, night.lessonNums || [1]);
    // Prioritize missed words on Night 4 & 5 so players reinforce weak vocab
    const missed = pool.filter((w) => state.missedWords.has(w.word));
    const rest = shuffle(pool.filter((w) => !state.missedWords.has(w.word)));
    state.tonightWords = [...missed, ...rest];
    state.eventQueue = buildNightEvents(night);

    showToast(`🌙 ${night.title} — Di chuyển WASD, bấm [E] tương tác đồ vật!`, '', 4500);
    renderShell();
  }

  function triggerGameOver(reason) {
    if (state.phase === 'gameover' || state.phase === 'victory') return;
    state.overlay = null;
    state.activeEvent = null;
    state.gameOverReason = reason;
    state.phase = 'gameover';
    state.doorOpenAmt = 1;
    state.screenFlash = 0.85;
    state.flashColor = '220,38,38';
    state.screenShake = 14;
    state.zombieAnim = { x: 192, y: 196, targetY: state.player.y + 8, timer: 1.2, fatal: true };
    Sfx.slam();
    Sfx.screech();
    renderOverlayDom();
    updateHudDom();
  }

  function finishNight() {
    activeWriter = null;
    state.overlay = null;
    state.activeEvent = null;
    const isLast = state.nightIdx >= state.story.nights.length - 1;
    Sfx.dawn();
    if (isLast) {
      state.phase = 'victory';
      if (!state.rewardClaimed && window.__moyunBridge && window.__moyunBridge.awardCredits) {
        state.rewardClaimed = true;
        window.__moyunBridge.awardCredits(state.story.rewardSc || 60);
      }
    } else {
      state.phase = 'nightDone';
    }
    renderOverlayDom();
    updateHudDom();
  }

  // ============================================================
  // 7. VOCAB QUIZ (SCAVENGE + ZOMBIE DEFENSE) & PENALTY (-13% PIN)
  // ============================================================
  function pickQuizWords(count) {
    const pool = state.tonightWords;
    if (!pool.length) return [];
    const missed = pool.filter((w) => state.missedWords.has(w.word));
    const rest = shuffle(pool.filter((w) => !state.missedWords.has(w.word)));
    // On Night 4-5, bias strongly toward previously missed words
    const ordered = state.nightIdx >= 3 ? [...shuffle(missed), ...rest] : shuffle([...missed.slice(0, 2), ...rest]);
    return ordered.slice(0, Math.max(1, count));
  }

  function buildVocabQuestion(target) {
    const distractors = shuffle(state.tonightWords.filter((w) => w.word !== target.word)).slice(0, 2);
    return {
      target,
      options: shuffle([target, ...distractors]),
    };
  }

  function startScavenge(spotId) {
    const night = curNight();
    const spot = (night.spots || []).find((s) => s.id === spotId);
    if (!spot) return;
    if (state.spotsDone.has(spotId)) {
      showToast(`Bạn đã lục ${spot.label} rồi.`, '', 2400);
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
    state.overlay = 'scavenge';
    renderOverlayDom();
  }

  function startDefenseQuiz(count) {
    const hasLock = state.inventory.includes('lock');
    let finalCount = count;
    let lockNote = null;
    if (hasLock && finalCount > 1) {
      state.inventory.splice(state.inventory.indexOf('lock'), 1);
      finalCount = Math.max(1, finalCount - 1);
      lockNote = '🔒 Khóa sắt tự kích hoạt — giảm 1 câu hỏi chặn Zombie!';
      updateHudDom();
    }
    const picked = pickQuizWords(finalCount);
    state.defenseCtx = {
      queue: picked.map((t) => buildVocabQuestion(t)),
      qIdx: 0,
      locked: false,
      feedback: lockNote ? { type: 'ok', text: lockNote } : null,
    };
    state.overlay = 'defense';
    renderOverlayDom();
  }

  function handleOptionPick(wordPicked, btn) {
    const isScav = state.overlay === 'scavenge';
    const ctxQuiz = isScav ? state.scavengeCtx : state.defenseCtx;
    if (!ctxQuiz || ctxQuiz.locked) return;
    ctxQuiz.locked = true;
    const q = ctxQuiz.queue[ctxQuiz.qIdx];
    const ok = wordPicked === q.target.word;
    speak(q.target.word);

    if (ok) {
      btn.classList.add('is-ok');
      Sfx.ok();
    } else {
      btn.classList.add('is-err');
      Sfx.wrong();
      state.missedWords.add(q.target.word);
      // Life-or-death Battery penalty: -13% Pin per wrong answer!
      state.battery = Math.max(0, state.battery - 13);
      state.screenFlash = 0.45;
      state.flashColor = '239,68,68';
      state.screenShake = 5;
      if (!isScav) {
        state.doorHp = Math.max(0, state.doorHp - 8);
      }
      updateHudDom();
    }

    setTimeout(() => {
      if (!state.open || state.phase !== 'play') return;
      if (state.doorHp <= 0) {
        triggerGameOver('Cửa sắt Phòng 404 đã bị Zombie phá tan!');
        return;
      }
      if (!ok) {
        ctxQuiz.locked = false;
        ctxQuiz.feedback = {
          type: 'err',
          text: `⚡ Sai rồi (-13% Pin)! Đáp án đúng là ${q.target.word} (${q.target.pinyin}) — chọn lại nhé.`,
        };
        renderOverlayDom();
        return;
      }

      ctxQuiz.qIdx += 1;
      ctxQuiz.locked = false;
      ctxQuiz.feedback = null;
      if (ctxQuiz.qIdx < ctxQuiz.queue.length) {
        renderOverlayDom();
      } else if (isScav) {
        state.spotsDone.add(ctxQuiz.spot.id);
        state.inventory.push(ctxQuiz.spot.rewardItem);
        const it = itemInfo(ctxQuiz.spot.rewardItem);
        Sfx.pickup();
        state.scavengeCtx = null;
        state.overlay = null;
        showToast(`✓ Tìm thấy ${it.icon} ${it.name} (${it.zh})!`, 'ok', 3500);
        renderOverlayDom();
        updateHudDom();
      } else {
        // Successfully repelled zombie!
        state.defenseCtx = null;
        state.overlay = null;
        state.activeEvent = null;
        state.doorShake = 0;
        showToast('🛡 Đẩy lùi Zombie thành công! Cánh cửa đã yên tĩnh trở lại.', 'ok', 3500);
        renderOverlayDom();
        updateHudDom();
      }
    }, ok ? 420 : 720);
  }

  // ============================================================
  // 8. DOOR DECISIONS, NPC ENTRY & BOSS SEAL (门)
  // ============================================================
  function spawnRealFriendNpc() {
    const shirts = ['#3b82f6', '#10b981', '#eab308', '#a855f7'];
    const idx = state.allies.length;
    state.enteringNpc = {
      x: 192,
      y: 196,
      stage: 'toDesk', // 'toDesk' -> 'drop' -> 'toBed'
      wait: 0,
      shirt: shirts[idx % shirts.length],
      seatX: 44 + (idx % 3) * 14,
      seatY: 86 + Math.floor(idx / 3) * 16,
    };
    state.doorOpenAmt = 1;
  }

  function handleDoorDecision(action) {
    if (!state.activeEvent || state.activeEvent.type !== 'knock') return;
    const k = state.activeEvent.knock;
    if (!k) return;

    if (action === 'open') {
      state.overlay = null;
      if (!k.isZombie) {
        // Real friend enters!
        state.activeEvent = null;
        state.doorHp = Math.min(100, state.doorHp + 10);
        state.battery = Math.min(100, state.battery + 15);
        Sfx.pickup();
        spawnRealFriendNpc();
        showToast(`✓ Người thật vào phòng! ${k.reason} (+15% Pin, +10 HP cửa, hỗ trợ giữ cửa)`, 'ok', 4800);
        renderOverlayDom();
        updateHudDom();
      } else {
        // Opened for Zombie -> lunge + heavy damage + forced defense!
        state.doorHp = Math.max(0, state.doorHp - 28);
        state.doorOpenAmt = 1;
        state.screenFlash = 0.8;
        state.flashColor = '220,38,38';
        state.screenShake = 12;
        state.zombieAnim = { x: 192, y: 196, targetY: 146, timer: 0.75, fatal: false };
        Sfx.slam();
        Sfx.screech();
        spawnDoorDust(18);
        if (state.doorHp <= 0) {
          triggerGameOver(`Mở nhầm cửa cho Zombie! ${k.reason}`);
          return;
        }
        state.activeEvent = { type: 'slam', timer: 0 };
        showToast(`⚠ MỞ NHẦM ZOMBIE! ${k.reason} (-28 HP cửa) — Đẩy lùi ngay!`, 'err', 4200);
        startDefenseQuiz(2);
      }
    } else {
      // Repel / Block door
      state.overlay = null;
      if (k.isZombie) {
        state.activeEvent = { type: 'slam', timer: 0 };
        Sfx.slam();
        spawnDoorDust(12);
        showToast(`🛡 Đúng là Zombie! ${k.reason} — Giải nhanh từ HSK để đẩy lùi!`, 'ok', 3600);
        startDefenseQuiz(2);
      } else {
        state.activeEvent = null;
        state.battery = Math.max(0, state.battery - 8);
        Sfx.wrong();
        showToast(`Chặn nhầm người thật (${k.reason}). Mất 8% Pin & lỡ đồ tiếp tế.`, 'err', 4000);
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
        width: 184,
        height: 184,
        padding: 12,
        strokeColor: '#dc2626',
        outlineColor: hasTalisman ? '#fca5a5' : '#6b4c3b',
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
          showToast(`🧧 Phong ấn chữ ${charStr} thành công! Boss Trăng Máu đã bị đánh bật!`, 'ok', 4000);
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
      showToast('🔋 Dùng Pin dự phòng — hồi ngay +30% Pin!', 'ok', 3000);
      updateHudDom();
    } else if (itemId === 'tea') {
      state.inventory.splice(idx, 1);
      state.doorHp = Math.min(100, state.doorHp + 25);
      Sfx.pickup();
      showToast('🍵 Uống Trà nóng — hồi +25% HP cửa!', 'ok', 3000);
      updateHudDom();
    } else {
      const it = itemInfo(itemId);
      showToast(`${it.icon} ${it.name}: ${it.desc}`, '', 3200);
    }
  }

  // ============================================================
  // 9. INTERACT WITH ROOM OBJECTS ([E])
  // ============================================================
  function interactWith(id) {
    if (state.phase !== 'play' || state.overlay) return;
    if (!id) return;

    if (id === 'switch') {
      if (state.battery <= 0) {
        showToast('⚡ Pin đã cạn 0%! Công tắc đèn không còn phản hồi…', 'err', 2600);
        return;
      }
      Sfx.switchClick();
      if (state.blackoutActive) {
        state.blackoutActive = false;
        state.roomLightOn = true;
        showToast('💡 Đã bật lại cầu dao! Đèn phòng sáng trở lại.', 'ok', 3000);
      } else {
        state.roomLightOn = !state.roomLightOn;
        showToast(state.roomLightOn ? '💡 Đã BẬT đèn phòng (tốn Pin nhanh hơn).' : '🌙 Đã TẮT đèn phòng (tiết kiệm Pin).', '', 2400);
      }
      updateHudDom();
      return;
    }

    if (id === 'rules') {
      Sfx.switchClick();
      state.overlay = 'rules';
      renderOverlayDom();
      return;
    }

    if (id === 'desk') {
      Sfx.switchClick();
      state.wechatUnread = 0;
      state.overlay = 'wechat';
      renderOverlayDom();
      updateHudDom();
      return;
    }

    if (id === 'window') {
      Sfx.switchClick();
      state.overlay = 'window';
      renderOverlayDom();
      return;
    }

    if (id === 'bed' || id === 'locker') {
      startScavenge(id);
      return;
    }

    if (id === 'door') {
      if (state.battery <= 0) {
        showToast('⚡ Pin đã 0%! Không thể soi mắt thần trong bóng tối…', 'err', 2400);
        return;
      }
      if (!state.activeEvent) {
        showToast('🚪 Ngoài hành lang đang im ắng… Chưa có ai gõ cửa.', '', 2400);
        return;
      }
      if (state.activeEvent.type === 'knock') {
        state.overlay = 'peephole';
        renderOverlayDom();
        if (state.activeEvent.knock) speak(state.activeEvent.knock.zh);
        return;
      }
      if (state.activeEvent.type === 'slam') {
        const qCount = state.nightIdx >= 3 ? 3 : 2;
        startDefenseQuiz(qCount);
        return;
      }
      if (state.activeEvent.type === 'boss') {
        state.overlay = 'boss';
        renderOverlayDom();
        const night = curNight();
        if (night && night.bossSeal) mountBossWriter(night.bossSeal.char);
        return;
      }
    }
  }

  // ============================================================
  // 10. REAL-TIME SIMULATION UPDATE (60FPS)
  // ============================================================
  function rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
    return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
  }

  function tryMovePlayer(dx, dy) {
    const p = state.player;
    const hw = 5, hh = 4; // feet hitbox
    let nx = Math.max(ROOM.x1 + hw, Math.min(ROOM.x2 - hw, p.x + dx));
    let ny = Math.max(ROOM.y1 + hh, Math.min(ROOM.y2 - hh, p.y + dy));

    for (const c of COLLIDERS) {
      if (rectOverlap(nx - hw, p.y - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) {
        nx = p.x;
      }
    }
    for (const c of COLLIDERS) {
      if (rectOverlap(nx - hw, ny - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) {
        ny = p.y;
      }
    }
    p.x = nx;
    p.y = ny;
  }

  function findNearestInteractable() {
    const p = state.player;
    let best = null;
    let bestD = 26;
    for (const obj of INTERACTABLES) {
      const cx = Math.max(obj.x, Math.min(p.x, obj.x + obj.w));
      const cy = Math.max(obj.y, Math.min(p.y, obj.y + obj.h));
      const d = Math.hypot(p.x - cx, p.y - cy);
      if (d < bestD) {
        bestD = d;
        best = obj.id;
      }
    }
    return best;
  }

  function updateSimulation(dt) {
    // Animate particles / shake / flash even during overlays
    if (state.screenShake > 0) state.screenShake = Math.max(0, state.screenShake - dt * 28);
    if (state.doorShake > 0) state.doorShake = Math.max(0, state.doorShake - dt * 16);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);

    // Update dust particles
    for (let i = state.dust.length - 1; i >= 0; i--) {
      const pt = state.dust[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 32 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.dust.splice(i, 1);
    }

    // Update entering real-friend NPC animation
    if (state.enteringNpc) {
      const npc = state.enteringNpc;
      if (npc.stage === 'toDesk') {
        const tx = 248, ty = 86;
        const dx = tx - npc.x, dy = ty - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 2) {
          npc.stage = 'drop';
          npc.wait = 0.65;
          state.doorOpenAmt = Math.max(0, state.doorOpenAmt - 0.5);
        } else {
          npc.x += (dx / dist) * 56 * dt;
          npc.y += (dy / dist) * 56 * dt;
        }
      } else if (npc.stage === 'drop') {
        npc.wait -= dt;
        state.doorOpenAmt = Math.max(0, state.doorOpenAmt - dt * 3);
        if (npc.wait <= 0) npc.stage = 'toBed';
      } else if (npc.stage === 'toBed') {
        const dx = npc.seatX - npc.x, dy = npc.seatY - npc.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 2) {
          state.allies.push({ x: npc.seatX, y: npc.seatY, shirt: npc.shirt });
          state.enteringNpc = null;
          updateHudDom();
        } else {
          npc.x += (dx / dist) * 62 * dt;
          npc.y += (dy / dist) * 62 * dt;
        }
      }
    } else if (state.phase === 'play' && state.doorOpenAmt > 0 && !state.zombieAnim) {
      state.doorOpenAmt = Math.max(0, state.doorOpenAmt - dt * 3.5);
    }

    // Update Zombie lunge animation
    if (state.zombieAnim) {
      const z = state.zombieAnim;
      z.y += (z.targetY - z.y) * Math.min(1, dt * 11);
      z.timer -= dt;
      if (z.timer <= 0 && !z.fatal) {
        state.zombieAnim = null;
        state.doorOpenAmt = 0;
      }
    }

    if (state.phase !== 'play') return;

    // 1. Player movement (paused only while an interactive modal is open)
    const p = state.player;
    if (!state.overlay) {
      let mx = 0, my = 0;
      if (keys.w) my -= 1;
      if (keys.s) my += 1;
      if (keys.a) mx -= 1;
      if (keys.d) mx += 1;
      if (mx !== 0 || my !== 0) {
        const len = Math.hypot(mx, my);
        mx /= len;
        my /= len;
        if (Math.abs(mx) > Math.abs(my)) p.dir = mx > 0 ? 'right' : 'left';
        else p.dir = my > 0 ? 'down' : 'up';
        tryMovePlayer(mx * 68 * dt, my * 68 * dt);
        p.moving = true;
        p.walkFrame += dt * 9;
        stepAcc += dt;
        if (stepAcc >= 0.28) {
          stepAcc = 0;
          Sfx.step();
        }
      } else {
        p.moving = false;
        p.walkFrame = 0;
      }
      state.nearId = findNearestInteractable();
    } else {
      p.moving = false;
    }

    // 2. Game Clock (10 minutes real time = 600s, scaled by timeScale)
    const simDt = dt * state.timeScale;
    state.timeSec += simDt;

    // Midnight blood moon transition at 00:00 (100s)
    if (!state.bloodTriggered && state.timeSec >= MIDNIGHT_SEC) {
      state.bloodTriggered = true;
      state.screenFlash = 0.55;
      state.flashColor = '185,28,28';
      Sfx.bloodMoon();
      showToast('🩸 00:00 — TRĂNG MÁU ĐÃ LÊN! Mọi tiếng gõ cửa từ lúc này đều nguy hiểm…', 'err', 4800);
    }

    // 3. Timed WeChat messages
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
          if (state.overlay !== 'wechat') {
            state.wechatUnread += 1;
          } else {
            renderOverlayDom();
          }
          Sfx.wechat();
          showToast(`💬 WeChat mới từ ${msg.sender} — tới Bàn học [E] hoặc bấm [M] để xem!`, '', 3600);
        }
      });
    }

    // 4. Creepy corridor shadow gliding under the door during quiet gaps
    if (!state.activeEvent && state.bloodTriggered) {
      shadowTimer -= simDt;
      if (shadowTimer <= 0) {
        shadowTimer = 14 + Math.random() * 18;
        state.corridorShadow = {
          active: true,
          x: Math.random() < 0.5 ? 162 : 218,
          dir: Math.random() < 0.5 ? 1 : -1,
          alpha: 0.9,
        };
        state.corridorShadow.dir = state.corridorShadow.x < 190 ? 1 : -1;
      }
    }
    if (state.corridorShadow.active) {
      state.corridorShadow.x += state.corridorShadow.dir * 20 * dt;
      if (state.corridorShadow.x < 156 || state.corridorShadow.x > 224) {
        state.corridorShadow.active = false;
      }
    }

    // 5. Scheduled Survival Events (00:00 -> 05:00)
    if (!state.activeEvent) {
      for (const ev of state.eventQueue) {
        if (!ev.fired && state.timeSec >= ev.atSec) {
          ev.fired = true;
          if (ev.type === 'blackout') {
            state.blackoutActive = true;
            state.roomLightOn = false;
            Sfx.powerDown();
            state.screenShake = 5;
            showToast('⚡ CÚP ĐIỆN ĐỘT NGỘT! Dùng đèn pin tìm Công tắc đèn bên tường phải [E]!', 'err', 4800);
          } else if (ev.type === 'knock' && ev.knock) {
            state.activeEvent = { type: 'knock', knock: ev.knock, timer: 0 };
            state.doorShake = 4;
            Sfx.knock();
            showToast('🚪 Cộc… cộc… cộc! Có người gõ cửa! Chạy ra Cửa sắt [E] soi mắt thần!', '', 4500);
          } else if (ev.type === 'slam') {
            state.activeEvent = { type: 'slam', timer: 0 };
            state.doorShake = 10;
            state.screenShake = 7;
            Sfx.slam();
            spawnDoorDust(14);
            showToast('💥 RẦM!! ZOMBIE ĐANG ĐẬP CỬA! Chạy ra Cửa sắt [E] giải từ đẩy lùi ngay!', 'err', 4500);
          }
          break;
        }
      }
    }

    // Night 5 Boss Trigger at 04:24 (540s)
    if (night && night.bossSeal && !state.bossTriggered && state.timeSec >= BOSS_TIME_SEC && !state.activeEvent) {
      state.bossTriggered = true;
      state.activeEvent = { type: 'boss', timer: 0 };
      state.doorShake = 14;
      state.screenShake = 10;
      Sfx.slam();
      Sfx.screech();
      spawnDoorDust(22);
      showToast('🩸 BOSS TRĂNG MÁU TÔNG CỬA!! Chạy ra Cửa [E] vẽ bùa phong ấn 门 ngay!', 'err', 6000);
    }

    // 6. Active Event Consequences (Continuous door HP drain while Zombie slams!)
    if (state.activeEvent) {
      state.activeEvent.timer += simDt;
      if (state.activeEvent.type === 'knock') {
        // If zombie knock is ignored for 36s -> escalates to slam!
        if (state.activeEvent.knock && state.activeEvent.knock.isZombie && state.activeEvent.timer >= 36) {
          state.activeEvent = { type: 'slam', timer: 0 };
          Sfx.slam();
          spawnDoorDust(12);
          showToast('💥 Kẻ ngoài cửa mất kiên nhẫn — nó đang TÔNG CỬA!', 'err', 3600);
        }
      } else if (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss') {
        const allyMitigation = Math.max(0.4, 1 - state.allies.length * 0.18);
        const baseDps = state.activeEvent.type === 'boss' ? 2.6 : 2.1;
        state.doorHp = Math.max(0, state.doorHp - baseDps * allyMitigation * dt);
        state.doorShake = Math.max(state.doorShake, 4.5);
        slamSfxAcc += dt;
        if (slamSfxAcc >= 1.65) {
          slamSfxAcc = 0;
          Sfx.slam();
          spawnDoorDust(7);
          state.screenShake = Math.max(state.screenShake, 3.5);
        }
        if (state.doorHp <= 0) {
          triggerGameOver('Zombie đã phá tung cánh cửa Phòng 404!');
          return;
        }
      }
    }

    // 7. Continuous Battery Drain (Life-or-Death)
    if (state.battery > 0) {
      let drainPerSec = 0.055; // base phone/standby
      if (state.roomLightOn && !state.blackoutActive) drainPerSec += 0.125;
      if (state.flashlightOn && (!state.roomLightOn || state.blackoutActive)) drainPerSec += 0.105;
      state.battery = Math.max(0, state.battery - drainPerSec * simDt);

      if (state.battery <= 0) {
        // Battery just died!
        state.battery = 0;
        state.roomLightOn = false;
        state.flashlightOn = false;
        state.overlay = null;
        state.batteryDeadTimer = 3.0;
        Sfx.powerDown();
        showToast('🔋 PIN ĐÃ CẠN 0%! Mọi ánh sáng tắt ngóm… Có thứ gì đó đang phá cửa!', 'err', 4000);
        renderOverlayDom();
      }
    } else {
      // 3-second pitch-black countdown -> Game Over!
      state.batteryDeadTimer -= dt;
      if (state.batteryDeadTimer <= 0) {
        triggerGameOver('Pin cạn 0% — Phòng tối đen hoàn toàn, quái vật đã phá cửa xông vào!');
        return;
      }
    }

    // 8. Heartbeat SFX when Door HP < 40% or Battery 0% countdown
    if (state.doorHp < 40 || state.battery <= 0) {
      heartbeatAcc += dt;
      const interval = state.battery <= 0 ? 0.55 : (state.doorHp < 20 ? 0.65 : 1.05);
      if (heartbeatAcc >= interval) {
        heartbeatAcc = 0;
        Sfx.heartbeat();
      }
    }

    // 9. Dawn Victory at 05:00 (600s) — on Night 5 requires Boss Seal completed
    if (state.timeSec >= NIGHT_DURATION_SEC) {
      if (night && night.bossSeal && !state.bossTriggered) {
        state.bossTriggered = true;
        state.activeEvent = { type: 'boss', timer: 0 };
        Sfx.slam();
      } else if (!(night && night.bossSeal && state.activeEvent && state.activeEvent.type === 'boss')) {
        finishNight();
        return;
      }
    }

    updateHudDom();
  }

  // ============================================================
  // 11. 8-BIT PIXEL ART CANVAS RENDERER (384x216)
  // ============================================================
  function pxRect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawPixelHuman(c, x, y, dir, frame, shirt, hair, isPlayer) {
    const bob = Math.sin(frame) > 0.35 ? -1 : 0;
    const stepL = Math.sin(frame) > 0.2 ? 1 : 0;
    const stepR = Math.sin(frame) < -0.2 ? 1 : 0;
    const rx = Math.round(x);
    const ry = Math.round(y);

    // Shadow
    pxRect(c, rx - 5, ry + 1, 10, 4, 'rgba(0,0,0,0.45)');
    // Legs
    pxRect(c, rx - 3, ry - 2 + stepL, 2, 4, '#1e293b');
    pxRect(c, rx + 1, ry - 2 + stepR, 2, 4, '#1e293b');
    // Body / hoodie
    pxRect(c, rx - 4, ry - 8 + bob, 8, 7, shirt);
    pxRect(c, rx - 3, ry - 7 + bob, 6, 4, isPlayer ? '#475569' : shirt);
    // Arms
    pxRect(c, rx - 5, ry - 7 + bob, 1, 5, shirt);
    pxRect(c, rx + 4, ry - 7 + bob, 1, 5, shirt);
    // Head
    pxRect(c, rx - 4, ry - 15 + bob, 8, 7, '#f1c29b');
    // Hair
    pxRect(c, rx - 4, ry - 16 + bob, 8, 3, hair);
    if (dir === 'up') {
      pxRect(c, rx - 4, ry - 14 + bob, 8, 5, hair);
    } else if (dir === 'left') {
      pxRect(c, rx - 4, ry - 15 + bob, 3, 5, hair);
      pxRect(c, rx - 3, ry - 12 + bob, 1, 2, '#0f172a');
    } else if (dir === 'right') {
      pxRect(c, rx + 1, ry - 15 + bob, 3, 5, hair);
      pxRect(c, rx + 2, ry - 12 + bob, 1, 2, '#0f172a');
    } else {
      // Facing down: eyes (+ subtle glasses for player)
      pxRect(c, rx - 2, ry - 12 + bob, 1, 2, '#0f172a');
      pxRect(c, rx + 1, ry - 12 + bob, 1, 2, '#0f172a');
      if (isPlayer) {
        pxRect(c, rx - 3, ry - 12 + bob, 1, 1, '#94a3b8');
        pxRect(c, rx + 2, ry - 12 + bob, 1, 1, '#94a3b8');
      }
    }
  }

  function drawPixelZombie(c, x, y, t) {
    const rx = Math.round(x);
    const ry = Math.round(y);
    const jx = Math.round(Math.sin(t * 28) * 1.5);
    // Shadow
    pxRect(c, rx - 7, ry + 1, 14, 5, 'rgba(0,0,0,0.6)');
    // Torn legs
    pxRect(c, rx - 4 + jx, ry - 3, 3, 5, '#1f2937');
    pxRect(c, rx + 1 - jx, ry - 3, 3, 5, '#1f2937');
    // Hunched torso
    pxRect(c, rx - 6, ry - 11, 12, 9, '#374151');
    pxRect(c, rx - 4, ry - 9, 3, 4, '#7f1d1d'); // blood stain
    // Outstretched claws
    pxRect(c, rx - 8, ry - 13, 3, 6, '#65a30d');
    pxRect(c, rx + 5, ry - 13, 3, 6, '#65a30d');
    // Pale rotting head
    pxRect(c, rx - 5, ry - 19, 10, 8, '#84cc16');
    pxRect(c, rx - 5, ry - 20, 10, 2, '#1c1917');
    // Glowing red eyes
    pxRect(c, rx - 3, ry - 16, 2, 2, '#ef4444');
    pxRect(c, rx + 1, ry - 16, 2, 2, '#ef4444');
    // Open mouth
    pxRect(c, rx - 2, ry - 13, 4, 2, '#450a0a');
  }

  function renderCanvas(nowMs) {
    if (!ctx || !lightCtx) return;
    const t = nowMs * 0.001;
    const isBlood = state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC;
    const moonProgress = Math.max(0, Math.min(1, (state.timeSec - 65) / 40));

    ctx.save();
    if (state.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * state.screenShake;
      const sy = (Math.random() - 0.5) * state.screenShake;
      ctx.translate(Math.round(sx), Math.round(sy));
    }

    // 1. Outer Void
    pxRect(ctx, 0, 0, CW, CH, '#07060a');

    // 2. Room Walls (Top, Left, Right, Bottom)
    pxRect(ctx, 18, 6, 348, 40, '#2a242c');   // Top wall
    pxRect(ctx, 18, 42, 348, 4, '#1b161d');   // Baseboard
    pxRect(ctx, 18, 46, 6, 142, '#221c24');   // Left wall
    pxRect(ctx, 360, 46, 6, 142, '#221c24');  // Right wall
    pxRect(ctx, 18, 184, 348, 24, '#1b161d'); // Bottom wall

    // 3. Weathered Dorm Tile Floor (12x12 pixel grid)
    for (let fy = ROOM.y1; fy < ROOM.y2; fy += 12) {
      for (let fx = ROOM.x1; fx < ROOM.x2; fx += 12) {
        const alt = ((fx / 12 + fy / 12) % 2) === 0;
        pxRect(ctx, fx, fy, 12, 12, alt ? '#363038' : '#302a32');
        pxRect(ctx, fx, fy, 12, 1, 'rgba(0,0,0,0.16)');
        pxRect(ctx, fx, fy, 1, 12, 'rgba(0,0,0,0.12)');
      }
    }

    // 4. Barred Window (Top-Left-Center: x=96..164, y=10..40)
    pxRect(ctx, 94, 8, 72, 34, '#141117');
    pxRect(ctx, 96, 10, 68, 30, isBlood ? '#2b090e' : '#0f172a');
    // Moon color interpolation: warm gold -> crimson blood
    const mr = Math.round(245 + (220 - 245) * moonProgress);
    const mg = Math.round(212 + (32 - 212) * moonProgress);
    const mb = Math.round(130 + (32 - 130) * moonProgress);
    const moonCol = `rgb(${mr},${mg},${mb})`;
    pxRect(ctx, 134, 14, 14, 14, moonCol);
    pxRect(ctx, 136, 12, 10, 18, moonCol);
    pxRect(ctx, 132, 16, 18, 10, moonCol);
    // Moon craters
    pxRect(ctx, 138, 16, 3, 3, 'rgba(0,0,0,0.16)');
    pxRect(ctx, 143, 21, 2, 2, 'rgba(0,0,0,0.16)');
    // Iron bars
    for (let bx = 104; bx <= 156; bx += 13) {
      pxRect(ctx, bx, 10, 2, 30, '#0c0a0f');
    }
    pxRect(ctx, 96, 24, 68, 2, '#0c0a0f');

    // Slanted Moonlight Beam on floor
    ctx.fillStyle = isBlood ? 'rgba(220,38,38,0.16)' : 'rgba(250,218,140,0.11)';
    ctx.beginPath();
    ctx.moveTo(98, 46);
    ctx.lineTo(162, 46);
    ctx.lineTo(182, 114);
    ctx.lineTo(86, 114);
    ctx.closePath();
    ctx.fill();

    // 5. Bunk Bed (Left-Top: x=28..78, y=54..120)
    pxRect(ctx, 28, 54, 50, 66, '#4b3832'); // metal/wood frame
    pxRect(ctx, 31, 57, 44, 60, '#cbd5e1'); // mattress
    pxRect(ctx, 33, 59, 40, 14, '#f8fafc'); // pillow
    pxRect(ctx, 31, 76, 44, 41, '#7f1d1d'); // dorm blanket
    pxRect(ctx, 31, 76, 44, 4, '#991b1b');  // blanket fold
    // Bunk posts
    pxRect(ctx, 28, 52, 4, 6, '#94a3b8');
    pxRect(ctx, 74, 52, 4, 6, '#94a3b8');
    pxRect(ctx, 28, 116, 4, 6, '#94a3b8');
    pxRect(ctx, 74, 116, 4, 6, '#94a3b8');
    if (!state.spotsDone.has('bed')) {
      const pulse = Math.sin(t * 5) > 0;
      pxRect(ctx, 62, 64, 4, 4, pulse ? '#fde047' : '#ca8a04');
    }

    // 6. Iron Locker (Left-Bottom: x=28..60, y=128..176)
    pxRect(ctx, 28, 128, 32, 48, '#334155');
    pxRect(ctx, 30, 130, 28, 44, '#475569');
    pxRect(ctx, 33, 134, 22, 2, '#1e293b'); // vents
    pxRect(ctx, 33, 138, 22, 2, '#1e293b');
    pxRect(ctx, 52, 150, 3, 6, '#f59e0b');  // padlock
    if (!state.spotsDone.has('locker')) {
      const pulse = Math.sin(t * 5 + 1.5) > 0;
      pxRect(ctx, 42, 148, 4, 4, pulse ? '#fde047' : '#ca8a04');
    }

    // 7. Study Desk + Phone + WeChat Notification (Top-Right: x=220..316, y=46..74)
    pxRect(ctx, 220, 46, 96, 28, '#5c3d2e');
    pxRect(ctx, 222, 48, 92, 22, '#78503c');
    // HSK Textbook
    pxRect(ctx, 228, 52, 22, 14, '#f5efe6');
    pxRect(ctx, 238, 52, 2, 14, '#b91c1c');
    // Mug
    pxRect(ctx, 258, 54, 7, 7, '#e2e8f0');
    pxRect(ctx, 260, 56, 3, 3, '#78350f');
    // Smartphone on desk
    pxRect(ctx, 282, 52, 14, 16, '#0f172a');
    pxRect(ctx, 284, 54, 10, 11, state.wechatUnread > 0 ? '#22c55e' : '#38bdf8');
    // Blinking WeChat notification bubble!
    if (state.wechatUnread > 0) {
      const bounce = Math.round(Math.sin(t * 7) * 2);
      pxRect(ctx, 284, 37 + bounce, 12, 10, '#ef4444');
      pxRect(ctx, 289, 39 + bounce, 2, 4, '#ffffff');
      pxRect(ctx, 289, 44 + bounce, 2, 2, '#ffffff');
    }
    // Small supply box if allies arrived
    if (state.allies.length > 0) {
      pxRect(ctx, 300, 54, 10, 10, '#b45309');
      pxRect(ctx, 304, 54, 2, 10, '#fde047');
    }

    // 8. Wall Light Switch (Right Wall: x=356..364, y=76..90)
    pxRect(ctx, 355, 76, 7, 13, '#cbd5e1');
    const ledCol = state.blackoutActive
      ? (Math.sin(t * 10) > 0 ? '#ef4444' : '#450a0a')
      : (state.roomLightOn ? '#22c55e' : '#f59e0b');
    pxRect(ctx, 357, 80, 3, 3, ledCol);

    // 9. Survival Rules Paper on Wall (Right Wall: x=354..364, y=116..146)
    pxRect(ctx, 353, 116, 9, 28, '#f5e6c8');
    pxRect(ctx, 355, 120, 5, 2, '#78350f');
    pxRect(ctx, 355, 125, 5, 2, '#78350f');
    pxRect(ctx, 355, 130, 5, 2, '#78350f');
    pxRect(ctx, 356, 136, 4, 4, '#dc2626'); // red 禁 seal

    // 10. Iron Dorm Door 404 (Bottom-Center: x=164..220, y=182..204)
    const dShakeX = state.doorShake > 0.2 ? Math.round((Math.random() - 0.5) * state.doorShake) : 0;
    const doorX = 164 + dShakeX;
    // Hallway light strip under door
    pxRect(ctx, 164, 182, 56, 4, isBlood ? 'rgba(220,38,38,0.45)' : 'rgba(250,224,140,0.32)');
    // Shadow at door crack when someone is knocking/slamming or gliding past
    if (state.activeEvent) {
      pxRect(ctx, 182, 182, 20, 4, '#050407');
    } else if (state.corridorShadow.active) {
      pxRect(ctx, state.corridorShadow.x, 182, 14, 4, '#050407');
    }
    // Door frame + door leaf (swings inward if doorOpenAmt > 0)
    pxRect(ctx, 160, 184, 64, 22, '#0f172a');
    if (state.doorOpenAmt < 0.25) {
      pxRect(ctx, doorX, 185, 56, 18, '#334155');
      pxRect(ctx, doorX + 3, 187, 50, 14, '#475569');
      // Peephole
      pxRect(ctx, doorX + 26, 191, 4, 4, '#0f172a');
      pxRect(ctx, doorX + 27, 192, 2, 2, state.activeEvent ? '#ef4444' : '#94a3b8');
      // Bolt lock
      pxRect(ctx, doorX + 44, 193, 8, 3, '#f59e0b');
      // Progressive cracks when Door HP drops
      if (state.doorHp < 70) {
        pxRect(ctx, doorX + 12, 188, 2, 8, '#0f172a');
        pxRect(ctx, doorX + 14, 192, 4, 2, '#0f172a');
      }
      if (state.doorHp < 40) {
        pxRect(ctx, doorX + 36, 187, 2, 11, '#0f172a');
        pxRect(ctx, doorX + 32, 194, 5, 2, '#0f172a');
      }
    } else {
      // Open doorway into dark crimson hall + swung door slab
      pxRect(ctx, 164, 185, 56, 19, '#1c090d');
      pxRect(ctx, 162, 160, 6, 26, '#475569');
    }

    // Active door event pulsing warning icon
    if (state.activeEvent && state.phase === 'play') {
      const warnCol = state.activeEvent.type === 'knock' ? '#f59e0b' : '#ef4444';
      const bob = Math.round(Math.sin(t * 10) * 2);
      pxRect(ctx, 186, 164 + bob, 12, 12, warnCol);
      pxRect(ctx, 191, 166 + bob, 2, 5, '#0f172a');
      pxRect(ctx, 191, 172 + bob, 2, 2, '#0f172a');
    }

    // 11. Rescued Allies sitting on Bunk Bed
    state.allies.forEach((ally) => {
      drawPixelHuman(ctx, ally.x, ally.y, 'right', 0, ally.shirt, '#1e1b4b', false);
    });

    // 12. Entering NPC
    if (state.enteringNpc) {
      drawPixelHuman(ctx, state.enteringNpc.x, state.enteringNpc.y, 'up', t * 8, state.enteringNpc.shirt, '#1e1b4b', false);
    }

    // 13. Player Character
    const p = state.player;
    drawPixelHuman(ctx, p.x, p.y, p.dir, p.walkFrame, '#334155', '#18181b', true);

    // 14. Zombie Lunge Sprite
    if (state.zombieAnim) {
      drawPixelZombie(ctx, state.zombieAnim.x, state.zombieAnim.y, t);
    }

    // 15. Falling Pixel Dust
    state.dust.forEach((pt) => {
      pxRect(ctx, pt.x, pt.y, pt.size, pt.size, 'rgba(214,200,180,0.75)');
    });

    // 16. DYNAMIC LIGHTING & DIRECTIONAL FLASHLIGHT CONE
    lightCtx.globalCompositeOperation = 'source-over';
    lightCtx.clearRect(0, 0, CW, CH);

    const lightsDead = state.battery <= 0;
    const isDark = lightsDead || state.blackoutActive || !state.roomLightOn;

    if (lightsDead) {
      lightCtx.fillStyle = 'rgba(0, 0, 0, 0.96)';
      lightCtx.fillRect(0, 0, CW, CH);
    } else if (isDark) {
      lightCtx.fillStyle = isBlood ? 'rgba(12, 3, 6, 0.93)' : 'rgba(5, 7, 14, 0.92)';
      lightCtx.fillRect(0, 0, CW, CH);
    } else {
      // Room light ON: moody horror dimness with crimson tinge after 00:00
      lightCtx.fillStyle = isBlood ? 'rgba(28, 6, 10, 0.34)' : 'rgba(12, 10, 18, 0.24)';
      lightCtx.fillRect(0, 0, CW, CH);
    }

    lightCtx.globalCompositeOperation = 'destination-out';

    if (!lightsDead) {
      // Soft window moonlight punch-through
      const wg = lightCtx.createRadialGradient(130, 56, 8, 130, 74, 72);
      wg.addColorStop(0, isDark ? 'rgba(0,0,0,0.45)' : 'rgba(0,0,0,0.65)');
      wg.addColorStop(1, 'rgba(0,0,0,0)');
      lightCtx.fillStyle = wg;
      lightCtx.fillRect(40, 6, 180, 140);

      // Tiny light switch LED punch-through in darkness so player can find it!
      if (isDark) {
        const sg = lightCtx.createRadialGradient(358, 82, 2, 358, 82, 18);
        sg.addColorStop(0, 'rgba(0,0,0,0.75)');
        sg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = sg;
        lightCtx.fillRect(336, 62, 42, 42);
      }

      // Directional Flashlight Cone when dark & flashlight ON
      if (isDark && state.flashlightOn) {
        let ang = Math.PI / 2; // down
        if (p.dir === 'up') ang = -Math.PI / 2;
        else if (p.dir === 'left') ang = Math.PI;
        else if (p.dir === 'right') ang = 0;

        // Ambient glow around player feet
        const pg = lightCtx.createRadialGradient(p.x, p.y - 6, 4, p.x, p.y - 6, 26);
        pg.addColorStop(0, 'rgba(0,0,0,0.88)');
        pg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = pg;
        lightCtx.fillRect(p.x - 28, p.y - 34, 56, 56);

        // Flashlight beam cone
        const coneLen = 115;
        const spread = 0.44;
        const cg = lightCtx.createRadialGradient(p.x, p.y - 6, 6, p.x, p.y - 6, coneLen);
        cg.addColorStop(0, 'rgba(0,0,0,0.96)');
        cg.addColorStop(0.75, 'rgba(0,0,0,0.72)');
        cg.addColorStop(1, 'rgba(0,0,0,0)');
        lightCtx.fillStyle = cg;
        lightCtx.beginPath();
        lightCtx.moveTo(p.x, p.y - 6);
        lightCtx.arc(p.x, p.y - 6, coneLen, ang - spread, ang + spread);
        lightCtx.closePath();
        lightCtx.fill();
      }
    }

    ctx.drawImage(lightCanvas, 0, 0);

    // 17. Floating [E] Prompt Bubble above nearest interactable
    if (state.nearId && !state.overlay && state.phase === 'play' && state.battery > 0) {
      const obj = INTERACTABLES.find((o) => o.id === state.nearId);
      if (obj) {
        const bx = Math.max(36, Math.min(CW - 36, obj.promptX));
        const by = Math.max(18, obj.promptY + Math.round(Math.sin(t * 6) * 1.5));
        pxRect(ctx, bx - 30, by - 11, 60, 12, 'rgba(10,8,12,0.9)');
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx - 29.5, by - 10.5, 59, 11);
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`[E] ${obj.label.slice(0, 12)}`, bx, by - 3);
      }
    }

    // 18. Screen Crimson Flash (Damage / Blood Moon / Breach)
    if (state.screenFlash > 0.01) {
      ctx.fillStyle = `rgba(${state.flashColor},${state.screenFlash.toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    }

    // 19. Battery 0% 3-second countdown overlay on canvas
    if (state.battery <= 0 && state.phase === 'play') {
      ctx.fillStyle = '#ef4444';
      ctx.font = 'bold 12px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`⚡ PIN 0% — CỬA SẮP VỠ (${Math.max(0, state.batteryDeadTimer).toFixed(1)}s)`, CW / 2, CH / 2);
    }

    ctx.restore();
  }

  function gameLoop(nowMs) {
    if (!state.open) return;
    const dt = lastFrameTs ? Math.min(0.05, (nowMs - lastFrameTs) / 1000) : 0.016;
    lastFrameTs = nowMs;
    updateSimulation(dt);
    renderCanvas(nowMs);
    rafId = requestAnimationFrame(gameLoop);
  }

  // ============================================================
  // 12. DOM SHELL, HUD & INTERACTIVE OVERLAYS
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
    rootEl.innerHTML = `
      <header class="rpg-hud">
        <div class="rpg-hud-left">
          <span class="rpg-title-badge"><span class="zh">${esc(state.story.titleZh)}</span><span>Đêm ${night.night}/5</span></span>
          <span class="rpg-clock-pill" id="rpg-hud-clock">23:00</span>
          <span class="rpg-stat-meter">🚪 Cửa <span class="rpg-meter-track"><span class="rpg-meter-fill hp" id="rpg-bar-hp" style="width:100%"></span></span> <strong id="rpg-val-hp">100%</strong></span>
          <span class="rpg-stat-meter">🔋 Pin <span class="rpg-meter-track"><span class="rpg-meter-fill pwr" id="rpg-bar-bat" style="width:100%"></span></span> <strong id="rpg-val-bat">100%</strong></span>
          <span class="rpg-ally-pill" id="rpg-hud-allies" title="Bạn thật đã vào phòng giúp giảm sát thương cửa">👥 0</span>
        </div>
        <div class="rpg-hud-right">
          <button type="button" class="rpg-hud-btn" id="rpg-btn-speed" data-rpg-action="toggle-speed" title="Tăng tốc thời gian (chế độ test)">⏩ x1</button>
          <button type="button" class="rpg-hud-btn" id="rpg-btn-flash" data-rpg-action="toggle-flash" title="Bật/tắt đèn pin [F]">🔦 Bật</button>
          <button type="button" class="rpg-hud-btn" id="rpg-btn-py" data-rpg-action="toggle-py">PY: Bật</button>
          <button type="button" class="rpg-hud-btn" id="rpg-btn-mute" data-rpg-action="toggle-mute">🔊</button>
          <button type="button" class="rpg-hud-btn" data-rpg-action="close">✕ Thoát</button>
        </div>
      </header>
      <div class="rpg-stage-wrap">
        <canvas id="rpg-game-canvas" width="${CW}" height="${CH}"></canvas>
        <div id="rpg-toast-banner" class="rpg-toast-banner"></div>
        <div id="rpg-overlay-layer" class="rpg-overlay-layer"></div>
      </div>
      <footer class="rpg-dock">
        <div class="rpg-dock-inv" id="rpg-dock-inv"></div>
        <div class="rpg-dock-shortcuts">
          <button type="button" class="rpg-dock-btn" data-rpg-action="open-wechat" id="rpg-dock-wechat">💬 WeChat [M]</button>
          <button type="button" class="rpg-dock-btn" data-rpg-action="open-rules">📜 Quy Tắc [R]</button>
          <span class="rpg-key-hint">WASD: Đi · E: Tương tác · F: Đèn pin</span>
        </div>
      </footer>`;

    canvas = document.getElementById('rpg-game-canvas');
    ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    if (!lightCanvas) {
      lightCanvas = document.createElement('canvas');
      lightCanvas.width = CW;
      lightCanvas.height = CH;
      lightCtx = lightCanvas.getContext('2d');
    }
    updateHudDom();
    renderOverlayDom();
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
    const stamp = `${clk}|${hp}|${bat}|${state.allies.length}|${state.timeScale}|${state.flashlightOn}|${state.showPinyin}|${Sfx.isMuted()}|${state.wechatUnread}|${state.inventory.join(',')}|${toastActive ? toastActive.text : ''}`;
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
    if (valHp) {
      valHp.textContent = `${hp}%`;
      valHp.style.color = hp < 40 ? '#f87171' : '';
    }
    const barBat = document.getElementById('rpg-bar-bat');
    const valBat = document.getElementById('rpg-val-bat');
    if (barBat) barBat.style.width = `${bat}%`;
    if (valBat) {
      valBat.textContent = `${bat}%`;
      valBat.style.color = bat < 25 ? '#f87171' : '';
    }
    const elAllies = document.getElementById('rpg-hud-allies');
    if (elAllies) elAllies.textContent = `👥 ${state.allies.length}`;

    const btnSpd = document.getElementById('rpg-btn-speed');
    if (btnSpd) {
      btnSpd.textContent = `⏩ x${state.timeScale}`;
      btnSpd.classList.toggle('active', state.timeScale > 1);
    }
    const btnFl = document.getElementById('rpg-btn-flash');
    if (btnFl) {
      btnFl.textContent = state.flashlightOn ? '🔦 Bật' : '🔦 Tắt';
      btnFl.classList.toggle('active', state.flashlightOn);
    }
    const btnPy = document.getElementById('rpg-btn-py');
    if (btnPy) {
      btnPy.textContent = state.showPinyin ? 'PY: Bật' : 'PY: Tắt';
      btnPy.classList.toggle('active', state.showPinyin);
    }
    const btnMute = document.getElementById('rpg-btn-mute');
    if (btnMute) btnMute.textContent = Sfx.isMuted() ? '🔇' : '🔊';

    const btnWc = document.getElementById('rpg-dock-wechat');
    if (btnWc) {
      btnWc.innerHTML = state.wechatUnread > 0
        ? `💬 WeChat [M] <span class="rpg-unread-dot">${state.wechatUnread}</span>`
        : '💬 WeChat [M]';
    }

    const invEl = document.getElementById('rpg-dock-inv');
    if (invEl) {
      invEl.innerHTML = state.inventory.length
        ? state.inventory.map((id, idx) => {
            const it = itemInfo(id);
            return `<button type="button" class="rpg-inv-chip" data-rpg-item="${esc(id)}" title="${esc(it.desc)}">[${idx + 1}] ${it.icon} ${esc(it.name)}</button>`;
          }).join('')
        : '<span class="rpg-inv-empty">🎒 Túi trống — lục Giường / Tủ sắt để lấy đồ</span>';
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

    // Terminal screens take priority
    if (state.phase === 'nightDone') {
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-dawn">
          <div class="rpg-modal-kicker">🌅 05:00 · BÌNH MINH ĐÃ LÊN</div>
          <h3 class="rpg-modal-title">Sống sót qua Đêm ${night.night}/5!</h3>
          <p class="rpg-modal-desc">Bạn giữ vững Phòng 404 (Cửa ${Math.round(state.doorHp)}% · Pin ${Math.round(state.battery)}% · Đồng đội ${state.allies.length}). Chuẩn bị sang đêm tiếp theo!</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="next-night">Sang Đêm ${night.night + 1} →</button>
          </div>
        </div>`;
      return;
    }

    if (state.phase === 'victory') {
      layer.className = 'rpg-overlay-layer active';
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-dawn">
          <div class="rpg-modal-kicker">🎉 THÔNG QUAN CỐT TRUYỆN 1 · PHÒNG 404</div>
          <h3 class="rpg-modal-title">Phong Ấn Trăng Máu Thành Công!</h3>
          <p class="rpg-modal-desc">Bạn đã vượt qua trọn vẹn 5 đêm sinh tồn (ôn sạch 57 từ HSK 1 Bài 1–3) và dán bùa chữ <strong>门</strong> đẩy lùi Boss!<br>Phần thưởng: <strong style="color:#fde047;">+${state.story.rewardSc || 60} Social Credits</strong>.</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="retry">↻ Chơi lại từ Đêm 1</button>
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
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="retry">Từ Đêm 1</button>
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

    if (state.overlay === 'rules') {
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-rules-paper">
          <div class="rpg-rules-head"><span>📜 QUY TẮC SINH TỒN · ĐÊM ${night.night}</span><span>禁</span></div>
          <div class="rpg-rules-sub">${esc(night.title)} (${esc(night.subtitle || '')})</div>
          <ul class="rpg-rules-list">${(night.rules || []).map((r) => `<li>${renderRichText(r)}</li>`).join('')}</ul>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button>
          </div>
        </div>`;
      return;
    }

    if (state.overlay === 'wechat') {
      const msgsHtml = state.wechatFeed.length
        ? state.wechatFeed.map((m) => `
            <div class="rpg-wc-msg">
              <div class="rpg-wc-meta"><strong>${esc(m.sender)}</strong><span>${esc(m.time)}</span></div>
              <div class="rpg-wc-bubble">${renderRichText(m.text)}</div>
            </div>`).join('')
        : '<div class="rpg-wc-empty">Chưa có tin nhắn mới trong nhóm Ký Túc Xá Tầng 4…</div>';

      const vocabHtml = state.tonightWords.slice(0, 14).map((w) => `
        <button type="button" class="rpg-vocab-chip" data-rpg-speak="${esc(w.word)}" title="Bấm nghe phát âm">
          <span class="rpg-vocab-hz">${esc(w.word)}</span>
          <span class="rpg-vocab-py tok-py">${esc(w.pinyin)}</span>
          <span class="rpg-vocab-vi">${esc(w.vi)}</span>
        </button>`).join('');

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-phone-card">
          <div class="rpg-phone-head">
            <span>💬 Nhóm WeChat · Ký Túc Xá Tầng 4</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Đóng</button>
          </div>
          <div class="rpg-wc-feed">${msgsHtml}</div>
          <div class="rpg-wc-vocab-head">📖 Từ vựng ${esc(night.subtitle || '')} (bấm nghe TTS)</div>
          <div class="rpg-vocab-list">${vocabHtml}</div>
        </div>`;
      return;
    }

    if (state.overlay === 'window') {
      const isBlood = state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC;
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">🪟 CỬA SỔ SONG SẮT PHÒNG 404</div>
          <h3 class="rpg-modal-title">${isBlood ? '🩸 Trăng Máu Đang Treo Lơ Lửng' : '🌙 Trăng Vàng Sắp Chuyển Đỏ'}</h3>
          <p class="rpg-modal-desc">${isBlood
            ? 'Ánh trăng đỏ rực hắt qua song sắt xuống sàn. Dưới sân ký túc có vài bóng người đứng bất động nhìn thẳng lên Phòng 404…'
            : 'Chưa tới 00:00 — hãy tranh thủ đọc Quy Tắc ở tường phải, xem nhóm WeChat trên bàn và lục Giường / Tủ sắt tìm Pin dự phòng!'}</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Rời cửa sổ [Esc]</button>
          </div>
        </div>`;
      return;
    }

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
              <span>Giọng nói ngoài cửa:</span>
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

    if (state.overlay === 'scavenge' || state.overlay === 'defense') {
      const isScav = state.overlay === 'scavenge';
      const ctxQuiz = isScav ? state.scavengeCtx : state.defenseCtx;
      if (!ctxQuiz) return;
      const q = ctxQuiz.queue[ctxQuiz.qIdx];
      const title = isScav
        ? `🔍 Lục ${ctxQuiz.spot.label} (${ctxQuiz.qIdx + 1}/${ctxQuiz.queue.length})`
        : `⚔ Đẩy lùi Zombie đang đập cửa (${ctxQuiz.qIdx + 1}/${ctxQuiz.queue.length})`;
      const fbHtml = ctxQuiz.feedback
        ? `<div class="rpg-feedback ${ctxQuiz.feedback.type || ''}">${esc(ctxQuiz.feedback.text)}</div>`
        : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span>${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card">
          ${fbHtml}
          <div class="rpg-quiz-prompt">${title}</div>
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -13% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          ${isScav ? '<div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>' : ''}
        </div>`;
      return;
    }

    if (state.overlay === 'boss' && night && night.bossSeal) {
      const b = night.bossSeal;
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-danger">
          <div class="rpg-modal-kicker">🧧 PHONG ẤN ĐÊM CUỐI · BOSS TRĂNG MÁU</div>
          <div class="rpg-seal-wrap">
            <div id="rpg-boss-writer" class="rpg-seal-box"></div>
            <div class="rpg-seal-info">
              <div class="rpg-quiz-prompt">Vẽ chữ <span class="rpg-seal-char">${esc(b.char)}</span> (${esc(b.pinyin)})</div>
              <p class="rpg-modal-desc">${esc(b.prompt)}</p>
              <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-speak="${esc(b.char)}">🔊 Nghe chữ ${esc(b.char)}</button>
            </div>
          </div>
        </div>`;
    }
  }

  // ============================================================
  // 13. INPUT & CLICK HANDLERS
  // ============================================================
  function handleClick(e) {
    const speakBtn = e.target.closest('[data-rpg-speak]');
    if (speakBtn) {
      speak(speakBtn.dataset.rpgSpeak);
      return;
    }
    const optBtn = e.target.closest('[data-rpg-opt]');
    if (optBtn) {
      handleOptionPick(optBtn.dataset.rpgOpt, optBtn);
      return;
    }
    const invBtn = e.target.closest('[data-rpg-item]');
    if (invBtn) {
      useItem(invBtn.dataset.rpgItem);
      return;
    }
    const actBtn = e.target.closest('[data-rpg-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.rpgAction;

    if (act === 'close') close();
    else if (act === 'close-overlay') {
      if (state.overlay === 'defense' || state.overlay === 'boss') return;
      state.overlay = null;
      renderOverlayDom();
    } else if (act === 'open-wechat') {
      if (state.phase === 'play' && state.overlay !== 'defense' && state.overlay !== 'boss') {
        state.wechatUnread = 0;
        state.overlay = state.overlay === 'wechat' ? null : 'wechat';
        renderOverlayDom();
        updateHudDom();
      }
    } else if (act === 'open-rules') {
      if (state.phase === 'play' && state.overlay !== 'defense' && state.overlay !== 'boss') {
        state.overlay = state.overlay === 'rules' ? null : 'rules';
        renderOverlayDom();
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
    else if (act === 'retry') startRun(state.story);
    else if (act === 'boss-fallback') {
      const ch = curNight().bossSeal.char;
      speak(ch);
      finishNight();
    }
  }

  function onKeydown(e) {
    if (!state.open) return;
    const k = e.key.toLowerCase();

    if (k === 'escape') {
      e.preventDefault();
      if (state.overlay && state.overlay !== 'defense' && state.overlay !== 'boss') {
        state.overlay = null;
        renderOverlayDom();
      } else if (!state.overlay) {
        close();
      }
      return;
    }

    if (k === 'w' || e.key === 'ArrowUp') { keys.w = true; if (!state.overlay) e.preventDefault(); }
    if (k === 's' || e.key === 'ArrowDown') { keys.s = true; if (!state.overlay) e.preventDefault(); }
    if (k === 'a' || e.key === 'ArrowLeft') { keys.a = true; if (!state.overlay) e.preventDefault(); }
    if (k === 'd' || e.key === 'ArrowRight') { keys.d = true; if (!state.overlay) e.preventDefault(); }

    if (state.phase !== 'play') return;

    if ((k === 'e' || k === ' ') && !state.overlay) {
      e.preventDefault();
      interactWith(state.nearId);
    } else if (k === 'f' && !state.overlay && state.battery > 0) {
      e.preventDefault();
      Sfx.switchClick();
      state.flashlightOn = !state.flashlightOn;
      updateHudDom();
    } else if (k === 'r' && state.overlay !== 'defense' && state.overlay !== 'boss') {
      e.preventDefault();
      state.overlay = state.overlay === 'rules' ? null : 'rules';
      renderOverlayDom();
    } else if (k === 'm' && state.overlay !== 'defense' && state.overlay !== 'boss') {
      e.preventDefault();
      state.wechatUnread = 0;
      state.overlay = state.overlay === 'wechat' ? null : 'wechat';
      renderOverlayDom();
      updateHudDom();
    } else if (['1', '2', '3', '4'].includes(k) && !state.overlay) {
      const idx = Number(k) - 1;
      if (state.inventory[idx]) useItem(state.inventory[idx]);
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
    if (!storyCache) {
      const res = await fetch(STORY_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Không tải được ./rpg/story.json');
      storyCache = await res.json();
    }
    state.open = true;
    keys.w = keys.a = keys.s = keys.d = false;
    startRun(storyCache.stories[0]);
    requestAnimationFrame(() => rootEl.classList.add('open'));
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('keyup', onKeyup);
    lastFrameTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(gameLoop);
  }

  function close() {
    state.open = false;
    activeWriter = null;
    keys.w = keys.a = keys.s = keys.d = false;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
    if (rootEl) rootEl.classList.remove('open');
    document.removeEventListener('keydown', onKeydown);
    document.removeEventListener('keyup', onKeyup);
  }

  window.MoyunRPG = { open, close };
})();
