(() => {
  'use strict';

  const STORY_URL = './rpg/story.json?v=11';
  const AUDIO_URL = './rpg/audio.js?v=1';
  const SAVE_KEY = 'moyun_rpg_progress_v1';
  const GUIDE_SEEN_KEY = 'moyun_rpg_guide_seen';
  const DEV_SKIP_INTRO_KEY = 'moyun_rpg_dev_skip_intro';
  let rawMouseX = 0;
  let rawMouseY = 0;
  let rawMouseDirty = false;
  let lastCanvasCursor = '';
  const CW = 640;
  const CH = 360;
  const NIGHT_DURATION_SEC = 600; // 10 real minutes: 23:00 -> 05:00 (100s / in-game hour)
  const MIDNIGHT_SEC = 100;
  const BOSS_TIME_SEC = 540;

  // Curated stroke counts for HSK 1 single characters across Lessons 1-15 (3-10 strokes ideal for blind mouse handwriting)
  const BOSS_STROKE_COUNTS = {
    '你': 7, '好': 6, '我': 7, '们': 5, '呢': 8, '不': 4, '吧': 7, '请': 10,
    '是': 9, '吗': 6, '叫': 5, '国': 8, '很': 9, '也': 3, '都': 10, '哪': 9,
    '他': 5, '她': 6, '那': 6, '和': 8, '谁': 10, '的': 8, '这': 7, '男': 7,
    '女': 3, '见': 4, '谢': 12, '门': 3,
    // Lessons 4-15 single characters
    '有': 6, '家': 10, '口': 3, '几': 2, '岁': 6, '大': 3, '小': 3, '多': 6, '少': 4,
    '今': 4, '天': 4, '明': 8, '年': 6, '月': 4, '日': 4, '号': 5, '点': 9, '分': 4, '半': 5,
    '上': 3, '下': 3, '中': 4, '午': 4, '早': 6, '晚': 11, '时': 7, '候': 10,
    '去': 5, '来': 7, '回': 6, '在': 6, '住': 7, '坐': 7, '走': 7, '开': 4, '关': 6,
    '吃': 6, '喝': 12, '茶': 9, '水': 4, '饭': 7, '菜': 11, '果': 8, '杯': 8,
    '买': 6, '卖': 8, '钱': 10, '块': 7, '元': 4, '百': 6, '千': 3, '万': 3,
    '看': 9, '听': 7, '说': 9, '读': 10, '写': 5, '字': 6, '书': 4, '学': 8, '习': 3,
    '会': 6, '能': 10, '要': 9, '想': 13, '爱': 10, '喜': 12, '欢': 6, '给': 9, '找': 7,
    '冷': 7, '热': 10, '雨': 8, '风': 4, '电': 5, '车': 4, '飞': 3, '机': 6, '站': 10,
    '前': 9, '后': 6, '左': 5, '右': 5, '里': 7, '外': 5, '旁': 10, '边': 5,
    '太': 4, '真': 10, '快': 7, '慢': 14, '新': 13, '旧': 5, '长': 4, '高': 10,
  };
  const BOSS_SAFE_FALLBACK = [
    { char: '好', pinyin: 'hǎo', vi: 'tốt, khỏe, được' },
    { char: '我', pinyin: 'wǒ', vi: 'tôi, mình' },
    { char: '不', pinyin: 'bù', vi: 'không' },
    { char: '叫', pinyin: 'jiào', vi: 'tên là, gọi là' },
    { char: '你', pinyin: 'nǐ', vi: 'bạn, anh, chị' },
    { char: '见', pinyin: 'jiàn', vi: 'gặp, thấy' },
    { char: '家', pinyin: 'jiā', vi: 'nhà, gia đình' },
    { char: '水', pinyin: 'shuǐ', vi: 'nước' },
    { char: '天', pinyin: 'tiān', vi: 'trời, ngày' },
    { char: '门', pinyin: 'mén', vi: 'Cửa — Phong ấn cánh cửa Phòng 404' },
  ];

  const ASSET_URLS = {
    hallway: './rpg/assets/intro-hallway.webp',
    note: './rpg/assets/intro-note.webp',
    eye: './rpg/assets/intro-eye.webp',
    room: './rpg/assets/room-dorm404.webp',
    roomWard502: './rpg/assets/room-ward502.webp',
    roomCanteen108: './rpg/assets/room-canteen108.webp',
    roomServer307: './rpg/assets/room-server307.webp',
    roomGateBus: './rpg/assets/room-gatebus.webp',
    bloodEye: './rpg/assets/blood-eye-window.webp',
    peepShadow: './rpg/assets/peephole-shadow.webp',
    portraitMinh: './rpg/assets/portrait-minh.webp',
    portraitKiet: './rpg/assets/portrait-kiet.webp',
    portraitHao: './rpg/assets/portrait-hao.webp',
    portraitTinh: './rpg/assets/portrait-tinh.webp',
    portraitNhien: './rpg/assets/portrait-nhien.webp',
    portraitVuong: './rpg/assets/portrait-vuong.webp',
    portraitDao: './rpg/assets/portrait-dao.webp',
    portraitChuMinh: './rpg/assets/portrait-chuminh.webp',
    portraitCoVuong: './rpg/assets/portrait-covuong.webp',
    portraitTrieu: './rpg/assets/portrait-trieu.webp',
  };

  // Exact Window Glass Opening measured from room-dorm404.webp (640x360 space)
  const WIN = { x: 256, y: 36, w: 126, h: 62, cx: 319, cy: 67 };

  // Overlays that trigger Smart Full World Freeze (clock, stats, events, lurkers, trance paused!)
  const FULL_FREEZE_OVERLAYS = new Set([
    'scavenge', 'repair', 'npc', 'peephole', 'fridge', 'inventory', 'doorAction', 'pause', 'guide',
    'radio', 'coinCharm', 'generator', 'tranceWake', 'chainRepair', 'inkstone',
    'serumBench', 'calendarFix', 'ghostCounter', 'cctv', 'clockSync', 'phoneCall', 'fuelQuiz', 'guardBoard',
  ]);
  const READING_OVERLAYS = new Set(['wechat', 'rules']);

  let storyCache = null;
  let rootEl = null;
  let canvas = null;
  let cachedCanvasRect = null;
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
  let bossStampTimer = 0;
  let quizPickTimer = 0;
  let banishTimer = 0;
  let overlayCloseTimer = 0;
  let apertureTimer = 0;
  let wechatTypingTimer = 0;
  let npcTypeInterval = 0;
  let dawnModalTimer = 0;
  let dawnCountRaf = 0;
  let dawnStarTimers = [];
  let bossFxRaf = 0;
  let bossFxCleanup = null;
  const modalCloseTimers = new WeakMap();
  const activeModalCloseIds = new Set();
  const floatTextTimers = new Set();
  let rafId = 0;
  let lastFrameTs = 0;
  let fpsSmooth = 60;
  let fpsDisplayAcc = 0;
  let heartbeatAcc = 0;
  let stepAcc = 0;
  let footDustAcc = 0;
  let slamSfxAcc = 0;
  let tickSfxAcc = 0;
  let preClockTickAcc = 0;
  let boilSfxAcc = 0;
  let breathSfxAcc = 0;
  let noodleSteamAcc = 0;
  let shadowTimer = 14;
  let lastHudStamp = '';
  let lastToastStamp = '';
  let savedHtmlOverflow = '';
  let savedBodyOverflow = '';
  let savedScrollY = 0;

  // ============================================================
  // 1. DYNAMIC AUDIO ENGINE LOADER & PROXY (./rpg/audio.js)
  // ============================================================
  let audioModulePromise = null;
  let audioEngineInst = null;

  function loadAudioModule() {
    if (audioEngineInst) return Promise.resolve(audioEngineInst);
    if (typeof window.__moyunRpgAudioFactory === 'function') {
      audioEngineInst = window.__moyunRpgAudioFactory();
      return Promise.resolve(audioEngineInst);
    }
    if (audioModulePromise) return audioModulePromise;
    audioModulePromise = new Promise((resolve) => {
      const existing = document.querySelector('script[data-moyun-rpg-audio="1"]');
      if (existing && typeof window.__moyunRpgAudioFactory === 'function') {
        audioEngineInst = window.__moyunRpgAudioFactory();
        resolve(audioEngineInst);
        return;
      }
      const sc = document.createElement('script');
      sc.src = AUDIO_URL;
      sc.async = true;
      sc.dataset.moyunRpgAudio = '1';
      sc.onload = () => {
        if (typeof window.__moyunRpgAudioFactory === 'function') {
          audioEngineInst = window.__moyunRpgAudioFactory();
        }
        resolve(audioEngineInst);
      };
      sc.onerror = () => resolve(null);
      document.head.appendChild(sc);
    });
    return audioModulePromise;
  }

  function ensureAudioInst() {
    if (!audioEngineInst && typeof window.__moyunRpgAudioFactory === 'function') {
      audioEngineInst = window.__moyunRpgAudioFactory();
    }
    return audioEngineInst;
  }

  const Sfx = new Proxy({}, {
    get(_, prop) {
      return (...args) => {
        const eng = ensureAudioInst();
        if (eng && typeof eng[prop] === 'function') return eng[prop](...args);
        if (prop === 'isMuted') return false;
        if (prop === 'getVolume' || prop === 'getSfxVolume') return 0.90;
        if (prop === 'getBgmVolume') return 0.60;
        if (prop === 'getStatus') return { ctxState: 'loading', bgmTrack: 'off', episode: 1, muted: false, bgmVol: 0.6, sfxVol: 0.9, activeLoops: 0 };
        return undefined;
      };
    },
  });

  // ============================================================
  // 2. SAVE / LOAD (21-NIGHT SAFE MIGRATION) & PRELOAD ASSETS
  // ============================================================
  const BOSS_NIGHT_NUMS = new Set([5, 9, 13, 17, 21]);
  const EPISODE_NIGHT_RANGES = {
    1: [1, 2, 3, 4, 5],
    2: [6, 7, 8, 9],
    3: [10, 11, 12, 13],
    4: [14, 15, 16, 17],
    5: [18, 19, 20, 21],
  };
  let breakUnsubscribe = null;
  let breakPollTimer = 0;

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
      const rawClaimedEp = (d.claimedEpisodeBonuses && typeof d.claimedEpisodeBonuses === 'object') ? d.claimedEpisodeBonuses : {};
      const claimedEpisodeBonuses = {};
      Object.keys(rawClaimedEp).forEach((k) => {
        if (rawClaimedEp[k]) claimedEpisodeBonuses[String(k)] = true;
      });
      const br = (d.brightness === 'bright' || d.brightness === 'brighter') ? d.brightness : 'normal';
      const legacyVol = typeof d.volume === 'number' ? Math.max(0, Math.min(1, d.volume)) : 0.75;
      const bgmVolume = typeof d.bgmVolume === 'number' ? Math.max(0, Math.min(1, d.bgmVolume)) : Math.min(1, legacyVol * 0.8);
      const sfxVolume = typeof d.sfxVolume === 'number' ? Math.max(0, Math.min(1, d.sfxVolume)) : Math.min(1, Math.max(0.15, legacyVol));
      return {
        maxUnlockedNight: Math.max(0, Math.min(20, Number(d.maxUnlockedNight) || 0)),
        currentNight: Math.max(0, Math.min(20, Number(d.currentNight) || 0)),
        starsByNight,
        claimedEpisodeBonuses,
        inventory: Array.isArray(d.inventory) ? d.inventory.slice(0, 12) : ['battery'],
        missedWords: Array.isArray(d.missedWords) ? d.missedWords : [],
        volume: legacyVol,
        bgmVolume,
        sfxVolume,
        showPinyin: d.showPinyin !== false,
        showFps: Boolean(d.showFps),
        brightness: br,
      };
    } catch (_) {
      return null;
    }
  }

  function saveProgress(maxUnlocked, curNightIdx, earnedNightNum = null, earnedStars = 0, extraClaimedEp = null) {
    try {
      const prev = loadProgress();
      const nextMax = Math.max(prev ? prev.maxUnlockedNight : 0, maxUnlocked);
      const starsByNight = Object.assign({}, prev && prev.starsByNight ? prev.starsByNight : {});
      if (earnedNightNum !== null && earnedStars >= 1) {
        const key = String(earnedNightNum);
        starsByNight[key] = Math.max(starsByNight[key] || 0, Math.min(3, Math.round(earnedStars)));
      }
      const claimedEpisodeBonuses = Object.assign({}, prev && prev.claimedEpisodeBonuses ? prev.claimedEpisodeBonuses : {});
      if (extraClaimedEp !== null && extraClaimedEp !== undefined) {
        claimedEpisodeBonuses[String(extraClaimedEp)] = true;
      }
      localStorage.setItem(SAVE_KEY, JSON.stringify({
        maxUnlockedNight: Math.max(0, Math.min(20, nextMax)),
        currentNight: Math.max(0, Math.min(20, curNightIdx)),
        starsByNight,
        claimedEpisodeBonuses,
        inventory: state.inventory.slice(0, 12),
        missedWords: Array.from(state.missedWords),
        volume: Sfx.getVolume(),
        bgmVolume: Sfx.getBgmVolume(),
        sfxVolume: Sfx.getSfxVolume(),
        showPinyin: state.showPinyin,
        showFps: state.showFps,
        brightness: state.brightness || 'normal',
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
      tinh: bakeChar({
        coatOut: '#3a4a52', coatMid: '#cfd8de', coatHi: '#eef3f6', coatDark: '#9fb0ba',
        shirt: '#4d908e', hairOut: '#17151c', hairMid: '#282530', hairHi: '#433e52',
        pantOut: '#24343b', pantMid: '#375059', pantHi: '#4c6d78', glasses: false,
      }),
      nhien: bakeChar({
        coatOut: '#2e161d', coatMid: '#632938', coatHi: '#82394b', coatDark: '#471e28',
        shirt: '#262930', hairOut: '#1c1412', hairMid: '#33241f', hairHi: '#4f3830',
        pantOut: '#1a1d26', pantMid: '#2b303e', pantHi: '#3f4659', glasses: false,
      }),
      vuong: bakeChar({
        coatOut: '#3d3935', coatMid: '#cfc9be', coatHi: '#eae5dc', coatDark: '#9e978b',
        shirt: '#2d2d30', hairOut: '#2b2b2e', hairMid: '#5c5d63', hairHi: '#8a8c94',
        pantOut: '#1f1d1c', pantMid: '#33302e', pantHi: '#474340', glasses: false,
      }),
      dao: bakeChar({
        coatOut: '#1e2030', coatMid: '#3c415e', coatHi: '#555c82', coatDark: '#2c3047',
        shirt: '#c7ccd9', hairOut: '#1a1514', hairMid: '#302623', hairHi: '#4d3d38',
        pantOut: '#191b24', pantMid: '#2b2e3d', pantHi: '#3d4257', glasses: false,
      }),
      chuminh: bakeChar({
        coatOut: '#162133', coatMid: '#2c4166', coatHi: '#3e5c8f', coatDark: '#20304d',
        shirt: '#d1d5db', hairOut: '#151821', hairMid: '#252b3b', hairHi: '#3c455c',
        pantOut: '#171b24', pantMid: '#262d3d', pantHi: '#394359', glasses: true,
      }),
      covuong: bakeChar({
        coatOut: '#2e1e1a', coatMid: '#6b473d', coatHi: '#8c5f52', coatDark: '#4d322b',
        shirt: '#e8dec8', hairOut: '#1c1817', hairMid: '#362e2c', hairHi: '#544845',
        pantOut: '#211c1c', pantMid: '#362f2f', pantHi: '#4d4343', glasses: true,
      }),
      trieu: bakeChar({
        coatOut: '#1c242b', coatMid: '#364754', coatHi: '#4c6375', coatDark: '#28343e',
        shirt: '#b8c4cc', hairOut: '#2a2c30', hairMid: '#5a5f66', hairHi: '#878e99',
        pantOut: '#1b1e24', pantMid: '#2c313b', pantHi: '#404754', glasses: false,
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

  const bgDrawRect = { x: 0, y: 0, w: CW, h: CH };

  function polyToCanvas(poly) {
    if (!poly || !poly.length) return [];
    const out = new Array(poly.length);
    for (let i = 0; i < poly.length; i++) {
      const vx = poly[i][0];
      const vy = poly[i][1];
      const isNorm = vx >= -0.05 && vx <= 1.05 && vy >= -0.05 && vy <= 1.05;
      out[i] = isNorm
        ? [bgDrawRect.x + vx * bgDrawRect.w, bgDrawRect.y + vy * bgDrawRect.h]
        : [vx, vy];
    }
    return out;
  }

  function polyArea(poly) {
    if (!poly || poly.length < 3) return Infinity;
    let sum = 0;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      sum += (poly[j][0] * poly[i][1]) - (poly[i][0] * poly[j][1]);
    }
    return Math.abs(sum) * 0.5;
  }

  const INTERACTABLES = [
    {
      id: 'window', x: 242, y: 28, w: 156, h: 86, anchorX: 319, anchorY: 112, minNight: 1,
      standPoint: { x: 319, y: 148 },
      hoverPoly: [[0.377, 0.078], [0.622, 0.078], [0.622, 0.314], [0.592, 0.314], [0.589, 0.281], [0.409, 0.281], [0.405, 0.314], [0.377, 0.314]],
    },
    {
      id: 'locker', x: 47, y: 130, w: 52, h: 124, anchorX: 74, anchorY: 162, minNight: 1,
      standPoint: { x: 112, y: 204 },
      hoverPoly: [[0.073, 0.467], [0.103, 0.361], [0.147, 0.361], [0.153, 0.578], [0.123, 0.706], [0.077, 0.678]],
    },
    {
      id: 'fridge', x: 40, y: 218, w: 38, h: 66, anchorX: 62, anchorY: 222, minNight: 1,
      standPoint: { x: 96, y: 256 },
      hoverPoly: [[0.062, 0.667], [0.083, 0.606], [0.116, 0.606], [0.119, 0.750], [0.100, 0.786], [0.062, 0.767]],
    },
    {
      id: 'dispenser', x: 29, y: 240, w: 30, h: 84, anchorX: 46, anchorY: 242, minNight: 1,
      standPoint: { x: 76, y: 294 },
      hoverPoly: [[0.047, 0.733], [0.059, 0.667], [0.081, 0.667], [0.089, 0.733], [0.089, 0.878], [0.069, 0.900], [0.048, 0.883]],
    },
    {
      id: 'bins', x: 65, y: 294, w: 50, h: 46, anchorX: 90, anchorY: 296, minNight: 1,
      standPoint: { x: 128, y: 316 },
      hoverPoly: [[0.102, 0.856], [0.116, 0.817], [0.172, 0.817], [0.178, 0.906], [0.163, 0.944], [0.105, 0.939]],
    },
    {
      id: 'kettle', x: 259, y: 160, w: 24, h: 26, anchorX: 270, anchorY: 160, minNight: 1, hitPriority: 2,
      standPoint: { x: 268, y: 162 },
      hoverPoly: [[0.409, 0.450], [0.431, 0.444], [0.439, 0.472], [0.436, 0.514], [0.409, 0.514], [0.405, 0.481]],
    },
    {
      id: 'radio', x: 350, y: 154, w: 32, h: 32, anchorX: 365, anchorY: 154, minNight: 2, hitPriority: 2,
      standPoint: { x: 364, y: 162 },
      hoverPoly: [[0.548, 0.456], [0.556, 0.428], [0.592, 0.439], [0.594, 0.514], [0.550, 0.500]],
    },
    {
      id: 'inkstone', x: 308, y: 176, w: 32, h: 28, anchorX: 324, anchorY: 176, minNight: 5, bossOnly: true, hitPriority: 3,
      standPoint: { x: 324, y: 244 },
      hoverPoly: [[0.481, 0.511], [0.497, 0.489], [0.525, 0.494], [0.531, 0.544], [0.509, 0.567], [0.484, 0.556]],
    },
    {
      id: 'phone', x: 362, y: 187, w: 22, h: 18, anchorX: 372, anchorY: 187, minNight: 1, hitPriority: 2,
      standPoint: { x: 374, y: 244 },
      hoverPoly: [[0.567, 0.544], [0.583, 0.522], [0.595, 0.533], [0.580, 0.567]],
    },
    {
      id: 'switch', x: 572, y: 179, w: 14, h: 18, anchorX: 578, anchorY: 178, minNight: 1, hitPriority: 2,
      standPoint: { x: 544, y: 192 },
      hoverPoly: [[0.895, 0.497], [0.912, 0.508], [0.913, 0.544], [0.896, 0.534]],
    },
    {
      id: 'rules', x: 586, y: 171, w: 18, h: 38, anchorX: 594, anchorY: 172, minNight: 1,
      standPoint: { x: 552, y: 196 },
      hoverPoly: [[0.919, 0.475], [0.941, 0.503], [0.936, 0.578], [0.916, 0.547]],
    },
    {
      id: 'supplyBox', x: 549, y: 211, w: 37, h: 52, anchorX: 568, anchorY: 214, minNight: 1,
      standPoint: { x: 530, y: 246 },
      hoverPoly: [[0.859, 0.622], [0.884, 0.586], [0.914, 0.617], [0.914, 0.717], [0.883, 0.731], [0.858, 0.694]],
    },
    {
      id: 'breaker', x: 592, y: 214, w: 26, h: 54, anchorX: 604, anchorY: 214, minNight: 1,
      standPoint: { x: 572, y: 274 },
      hoverPoly: [[0.927, 0.594], [0.964, 0.633], [0.966, 0.744], [0.928, 0.700]],
    },
    {
      id: 'generator', x: 118, y: 298, w: 38, h: 36, anchorX: 136, anchorY: 296, minNight: 4,
      standPoint: { x: 168, y: 310 },
      hoverPoly: [[0.184, 0.856], [0.197, 0.828], [0.234, 0.828], [0.244, 0.861], [0.241, 0.922], [0.188, 0.922]],
    },
    {
      id: 'coinCharm', x: 355, y: 286, w: 22, h: 40, anchorX: 366, anchorY: 284, minNight: 3, hitPriority: 2,
      standPoint: { x: 374, y: 312 },
      hoverPoly: [[0.555, 0.794], [0.586, 0.794], [0.588, 0.906], [0.555, 0.906]],
    },
    {
      id: 'door', x: 288, y: 275, w: 64, h: 84, anchorX: 320, anchorY: 274, minNight: 1,
      standPoint: { x: 320, y: 316 },
      hoverPoly: [[0.450, 0.764], [0.550, 0.764], [0.550, 0.997], [0.450, 0.997]],
    },
  ];

  // ============================================================
  // 4B. ISOLATED EPISODE_CONFIGS[1..5] (5 ROOMS · 21 NIGHTS · ZERO LEAK)
  // ============================================================
  const EPISODE_CONFIGS = {
    1: {
      id: 1,
      title: 'Phòng 404',
      shortName: 'P.404',
      wechatGroup: '404 宿舍群 · Nhóm Ký Túc Xá 404',
      doorName: 'Cửa 404',
      doorInspectVerb: 'soi mắt thần',
      doorInspectTag: '👁 LỖ MẮT THẦN · Có người ngoài cửa',
      allowVent: true,
      hasWindow: true,
      isOutdoor: false,
      bossSealCount: 3,
      inkstoneName: 'Nghiên Mực Chu Sa',
      inkstoneSpot: 'bàn giữa',
      roomKey: 'room',
      floorSurface: 'wood',
      nightIndices: [0, 1, 2, 3, 4],
      bossNightIdx: 4,
      ambientPalette: { darkRgb: '48,54,74', bloodRgb: '92,42,46' },
      episodeHudGauges: [],
      windowRect: WIN,
      playerSpawn: { x: 320, y: 266 },
      useTableDepthPatch: true,
      colliders: COLLIDERS,
      interactables: INTERACTABLES,
    },
    2: {
      id: 2,
      title: 'Trạm Cách Ly 502',
      shortName: 'Trạm 502',
      wechatGroup: '502 隔离群 · Trạm Cách Ly 502',
      doorName: 'Cửa Sắt 502',
      doorInspectVerb: 'soi ô kính lưới',
      doorInspectTag: '👁 Ô KÍNH LƯỚI 502 · Có người ngoài hành lang',
      allowVent: true,
      hasWindow: true,
      isOutdoor: false,
      bossSealCount: 3,
      inkstoneName: 'Nghiên Mực Chu Sa',
      inkstoneSpot: 'bàn thuốc giữa',
      roomKey: 'roomWard502',
      floorSurface: 'tile',
      nightIndices: [5, 6, 7, 8],
      bossNightIdx: 8,
      ambientPalette: { darkRgb: '40,62,68', bloodRgb: '94,38,44' },
      episodeHudGauges: ['serum'],
      windowRect: { x: 256, y: 36, w: 128, h: 62, cx: 320, cy: 67 },
      playerSpawn: { x: 320, y: 268 },
      useTableDepthPatch: false,
      colliders: [
        { id: 'medBed1', x: 88, y: 122, w: 108, h: 44 },
        { id: 'medBed2', x: 444, y: 122, w: 108, h: 44 },
        { id: 'medCabinet', x: 46, y: 158, w: 48, h: 78 },
        { id: 'fridge', x: 30, y: 244, w: 44, h: 64 },
        { id: 'serumTable', x: 254, y: 170, w: 132, h: 52 },
        { id: 'supplyBox', x: 548, y: 224, w: 38, h: 36 },
      ],
      interactables: [
        {
          id: 'window', x: 242, y: 28, w: 156, h: 84, anchorX: 320, anchorY: 112, minNight: 6,
          standPoint: { x: 320, y: 150 },
          hoverPoly: [[0.378, 0.078], [0.622, 0.078], [0.622, 0.312], [0.594, 0.312], [0.589, 0.276], [0.409, 0.276], [0.405, 0.312], [0.378, 0.312]],
        },
        {
          id: 'serumBench', x: 256, y: 160, w: 68, h: 46, anchorX: 288, anchorY: 158, minNight: 6,
          standPoint: { x: 294, y: 242 },
          hoverPoly: [[0.402, 0.464], [0.422, 0.445], [0.486, 0.445], [0.506, 0.468], [0.504, 0.568], [0.452, 0.572], [0.400, 0.564]],
        },
        {
          id: 'fridge', x: 30, y: 232, w: 46, h: 80, anchorX: 54, anchorY: 232, minNight: 6,
          standPoint: { x: 96, y: 274 },
          hoverPoly: [[0.047, 0.706], [0.068, 0.646], [0.111, 0.646], [0.119, 0.816], [0.097, 0.869], [0.052, 0.866]],
        },
        {
          id: 'locker', x: 46, y: 136, w: 52, h: 120, anchorX: 74, anchorY: 146, minNight: 6,
          standPoint: { x: 112, y: 204 },
          hoverPoly: [[0.072, 0.468], [0.104, 0.376], [0.146, 0.376], [0.153, 0.614], [0.125, 0.728], [0.076, 0.692]],
        },
        {
          id: 'sprayBottle', x: 360, y: 316, w: 18, h: 34, anchorX: 369, anchorY: 314, minNight: 7, hitPriority: 2,
          standPoint: { x: 374, y: 312 },
          hoverPoly: [[0.568, 0.892], [0.585, 0.892], [0.588, 0.919], [0.588, 0.961], [0.570, 0.961], [0.570, 0.919]],
        },
        {
          id: 'phone', x: 360, y: 186, w: 22, h: 18, anchorX: 371, anchorY: 185, minNight: 6, hitPriority: 2,
          standPoint: { x: 372, y: 242 },
          hoverPoly: [[0.568, 0.546], [0.582, 0.524], [0.593, 0.534], [0.580, 0.562]],
        },
        {
          id: 'inkstone', x: 325, y: 163, w: 26, h: 19, anchorX: 338, anchorY: 160, minNight: 9, bossOnly: true, hitPriority: 3,
          standPoint: { x: 338, y: 242 },
          hoverPoly: [[0.508, 0.464], [0.520, 0.454], [0.544, 0.456], [0.548, 0.494], [0.532, 0.504], [0.508, 0.498]],
        },
        {
          id: 'switch', x: 573, y: 179, w: 13, h: 18, anchorX: 579, anchorY: 178, minNight: 6, hitPriority: 2,
          standPoint: { x: 540, y: 196 },
          hoverPoly: [[0.898, 0.497], [0.912, 0.511], [0.912, 0.544], [0.898, 0.531]],
        },
        {
          id: 'rules', x: 587, y: 171, w: 18, h: 36, anchorX: 596, anchorY: 170, minNight: 6,
          standPoint: { x: 546, y: 208 },
          hoverPoly: [[0.920, 0.478], [0.941, 0.506], [0.938, 0.572], [0.918, 0.544]],
        },
        {
          id: 'supplyBox', x: 548, y: 220, w: 38, h: 44, anchorX: 567, anchorY: 220, minNight: 6,
          standPoint: { x: 524, y: 248 },
          hoverPoly: [[0.858, 0.648], [0.888, 0.616], [0.914, 0.644], [0.914, 0.716], [0.880, 0.724], [0.858, 0.692]],
        },
        {
          id: 'breaker', x: 592, y: 214, w: 26, h: 54, anchorX: 604, anchorY: 214, minNight: 6,
          standPoint: { x: 566, y: 274 },
          hoverPoly: [[0.927, 0.600], [0.961, 0.648], [0.961, 0.742], [0.927, 0.692]],
        },
        {
          id: 'door', x: 288, y: 274, w: 64, h: 86, anchorX: 320, anchorY: 274, minNight: 6,
          standPoint: { x: 320, y: 314 },
          hoverPoly: [[0.451, 0.764], [0.548, 0.764], [0.548, 0.998], [0.451, 0.998]],
        },
      ],
    },
    3: {
      id: 3,
      title: 'Căn-tin Đêm 108',
      shortName: 'Căn-tin 108',
      wechatGroup: '108 食堂群 · Căn-tin Đêm 108',
      doorName: 'Cửa Cuốn 108',
      doorInspectVerb: 'kiểm tra khe cửa',
      doorInspectTag: '👁 KHE CỬA CUỐN 108 · Có bóng người bên ngoài',
      allowVent: false,
      hasWindow: true,
      isOutdoor: false,
      bossSealCount: 3,
      inkstoneName: 'Nghiên Mực Chu Sa',
      inkstoneSpot: 'bàn inox giữa',
      roomKey: 'roomCanteen108',
      floorSurface: 'tile',
      nightIndices: [9, 10, 11, 12],
      bossNightIdx: 12,
      ambientPalette: { darkRgb: '52,48,44', bloodRgb: '98,40,36' },
      episodeHudGauges: ['calendar'],
      windowRect: { x: 256, y: 36, w: 128, h: 62, cx: 320, cy: 67 },
      playerSpawn: { x: 320, y: 282 },
      useTableDepthPatch: false,
      colliders: [
        { id: 'stove', x: 70, y: 146, w: 50, h: 64 },
        { id: 'steelTable0', x: 156, y: 178, w: 72, h: 62 },
        { id: 'steelTable1', x: 284, y: 178, w: 72, h: 62 },
        { id: 'steelTable2', x: 412, y: 178, w: 72, h: 62 },
        { id: 'supplyBox', x: 538, y: 204, w: 48, h: 50 },
      ],
      interactables: [
        {
          id: 'window', x: 242, y: 28, w: 156, h: 84, anchorX: 320, anchorY: 112, minNight: 10,
          standPoint: { x: 320, y: 152 },
          hoverPoly: [[0.378, 0.078], [0.622, 0.078], [0.622, 0.312], [0.594, 0.312], [0.589, 0.276], [0.409, 0.276], [0.405, 0.312], [0.378, 0.312]],
        },
        {
          id: 'ghostCounter', x: 126, y: 48, w: 92, h: 60, anchorX: 172, anchorY: 50, minNight: 11,
          standPoint: { x: 172, y: 152 },
          hoverPoly: [[0.198, 0.136], [0.338, 0.136], [0.338, 0.278], [0.344, 0.296], [0.194, 0.296], [0.198, 0.278]],
        },
        {
          id: 'wallCalendar', x: 408, y: 54, w: 30, h: 50, anchorX: 423, anchorY: 54, minNight: 10,
          standPoint: { x: 424, y: 152 },
          hoverPoly: [[0.638, 0.161], [0.660, 0.144], [0.684, 0.161], [0.684, 0.284], [0.638, 0.284]],
        },
        {
          id: 'gasStove', x: 70, y: 124, w: 54, h: 90, anchorX: 98, anchorY: 124, minNight: 10,
          standPoint: { x: 136, y: 196 },
          hoverPoly: [[0.111, 0.460], [0.132, 0.356], [0.178, 0.356], [0.194, 0.422], [0.194, 0.548], [0.169, 0.598], [0.114, 0.596]],
        },
        {
          id: 'fridge', x: 28, y: 132, w: 40, h: 160, anchorX: 52, anchorY: 160, minNight: 10,
          standPoint: { x: 88, y: 248 },
          hoverPoly: [[0.046, 0.464], [0.091, 0.365], [0.103, 0.380], [0.103, 0.712], [0.066, 0.812], [0.052, 0.796]],
        },
        {
          id: 'inkstone', x: 304, y: 184, w: 32, h: 28, anchorX: 320, anchorY: 182, minNight: 13, bossOnly: true, hitPriority: 3,
          standPoint: { x: 320, y: 262 },
          hoverPoly: [[0.478, 0.515], [0.522, 0.515], [0.525, 0.578], [0.475, 0.578]],
        },
        {
          id: 'phone', x: 434, y: 198, w: 20, h: 18, anchorX: 444, anchorY: 198, minNight: 10, hitPriority: 2,
          standPoint: { x: 448, y: 262 },
          hoverPoly: [[0.680, 0.583], [0.694, 0.558], [0.706, 0.569], [0.692, 0.597]],
        },
        {
          id: 'switch', x: 573, y: 179, w: 13, h: 18, anchorX: 579, anchorY: 178, minNight: 10, hitPriority: 2,
          standPoint: { x: 536, y: 192 },
          hoverPoly: [[0.898, 0.497], [0.912, 0.511], [0.912, 0.544], [0.898, 0.531]],
        },
        {
          id: 'rules', x: 587, y: 171, w: 18, h: 36, anchorX: 596, anchorY: 170, minNight: 10,
          standPoint: { x: 534, y: 192 },
          hoverPoly: [[0.920, 0.478], [0.941, 0.506], [0.938, 0.572], [0.918, 0.544]],
        },
        {
          id: 'supplyBox', x: 536, y: 202, w: 50, h: 56, anchorX: 562, anchorY: 202, minNight: 10,
          standPoint: { x: 516, y: 248 },
          hoverPoly: [[0.836, 0.561], [0.875, 0.558], [0.914, 0.614], [0.914, 0.706], [0.880, 0.722], [0.838, 0.656]],
        },
        {
          id: 'breaker', x: 592, y: 214, w: 26, h: 54, anchorX: 604, anchorY: 214, minNight: 10,
          standPoint: { x: 564, y: 278 },
          hoverPoly: [[0.927, 0.600], [0.961, 0.648], [0.961, 0.742], [0.927, 0.692]],
        },
        {
          id: 'door', x: 288, y: 274, w: 64, h: 86, anchorX: 320, anchorY: 274, minNight: 10,
          standPoint: { x: 320, y: 314 },
          hoverPoly: [[0.451, 0.764], [0.548, 0.764], [0.548, 0.998], [0.451, 0.998]],
        },
      ],
    },
    4: {
      id: 4,
      title: 'Phòng Máy Chủ 307',
      shortName: 'Máy Chủ 307',
      wechatGroup: '307 机房群 · Phòng Máy 307',
      doorName: 'Cửa 307',
      doorInspectVerb: 'kiểm tra an ninh / CCTV',
      doorInspectTag: '👁 CẢM BIẾN CỬA 307 · Có người ngoài cửa an ninh',
      allowVent: true,
      hasWindow: true,
      isOutdoor: false,
      bossSealCount: 3,
      inkstoneName: 'Nghiên Mực Chu Sa',
      inkstoneSpot: 'bàn điều khiển 307',
      roomKey: 'roomServer307',
      floorSurface: 'metal',
      nightIndices: [13, 14, 15, 16],
      bossNightIdx: 16,
      ambientPalette: { darkRgb: '34,48,70', bloodRgb: '86,36,56' },
      episodeHudGauges: ['temp'],
      windowRect: { x: 256, y: 36, w: 128, h: 62, cx: 320, cy: 67 },
      playerSpawn: { x: 320, y: 274 },
      useTableDepthPatch: false,
      colliders: [
        { id: 'serverRackL', x: 94, y: 124, w: 112, h: 34 },
        { id: 'serverRackR', x: 434, y: 124, w: 112, h: 34 },
        { id: 'consoleDesk', x: 230, y: 188, w: 180, h: 46 },
        { id: 'fridge', x: 80, y: 164, w: 34, h: 38 },
        { id: 'batteryRack', x: 566, y: 254, w: 42, h: 66 },
      ],
      interactables: [
        {
          id: 'window', x: 242, y: 28, w: 156, h: 84, anchorX: 320, anchorY: 112, minNight: 14,
          standPoint: { x: 320, y: 156 },
          hoverPoly: [[0.378, 0.078], [0.622, 0.078], [0.622, 0.312], [0.594, 0.312], [0.589, 0.276], [0.409, 0.276], [0.405, 0.312], [0.378, 0.312]],
        },
        {
          id: 'cctvDesk', x: 216, y: 154, w: 102, h: 68, anchorX: 266, anchorY: 152, minNight: 14,
          standPoint: { x: 268, y: 254 },
          hoverPoly: [[0.341, 0.470], [0.398, 0.436], [0.490, 0.440], [0.498, 0.540], [0.494, 0.596], [0.338, 0.596]],
        },
        {
          id: 'serverPc', x: 322, y: 154, w: 100, h: 68, anchorX: 372, anchorY: 152, minNight: 14,
          standPoint: { x: 374, y: 254 },
          hoverPoly: [[0.504, 0.488], [0.566, 0.434], [0.638, 0.450], [0.660, 0.544], [0.660, 0.596], [0.504, 0.596]],
        },
        {
          id: 'emDoorLeftBtn', x: 44, y: 120, w: 32, h: 132, anchorX: 60, anchorY: 158, minNight: 14,
          standPoint: { x: 96, y: 226 },
          hoverPoly: [[0.068, 0.412], [0.105, 0.338], [0.116, 0.350], [0.118, 0.618], [0.084, 0.697], [0.072, 0.686]],
        },
        {
          id: 'emDoorRightBtn', x: 564, y: 120, w: 32, h: 132, anchorX: 580, anchorY: 158, minNight: 14,
          standPoint: { x: 540, y: 226 },
          hoverPoly: [[0.883, 0.348], [0.896, 0.336], [0.930, 0.410], [0.928, 0.664], [0.916, 0.674], [0.883, 0.614]],
        },
        {
          id: 'heater', x: 36, y: 260, w: 36, h: 62, anchorX: 54, anchorY: 260, minNight: 16,
          standPoint: { x: 96, y: 294 },
          hoverPoly: [[0.060, 0.783], [0.086, 0.725], [0.105, 0.728], [0.108, 0.842], [0.085, 0.892], [0.060, 0.882]],
        },
        {
          id: 'batteryRack', x: 564, y: 238, w: 48, h: 92, anchorX: 586, anchorY: 238, minNight: 14,
          standPoint: { x: 538, y: 288 },
          hoverPoly: [[0.884, 0.678], [0.922, 0.662], [0.955, 0.716], [0.955, 0.910], [0.912, 0.910], [0.882, 0.844]],
        },
        {
          id: 'fridge', x: 80, y: 152, w: 36, h: 52, anchorX: 98, anchorY: 152, minNight: 14,
          standPoint: { x: 132, y: 192 },
          hoverPoly: [[0.125, 0.447], [0.145, 0.419], [0.178, 0.422], [0.181, 0.544], [0.163, 0.564], [0.127, 0.558]],
        },
        {
          id: 'inkstone', x: 304, y: 184, w: 32, h: 24, anchorX: 320, anchorY: 182, minNight: 17, bossOnly: true, hitPriority: 3,
          standPoint: { x: 320, y: 254 },
          hoverPoly: [[0.480, 0.514], [0.520, 0.514], [0.524, 0.576], [0.476, 0.576]],
        },
        {
          id: 'switch', x: 588, y: 191, w: 12, h: 20, anchorX: 594, anchorY: 189, minNight: 14, hitPriority: 2,
          standPoint: { x: 544, y: 214 },
          hoverPoly: [[0.922, 0.531], [0.936, 0.546], [0.936, 0.583], [0.922, 0.569]],
        },
        {
          id: 'rules', x: 598, y: 178, w: 20, h: 60, anchorX: 608, anchorY: 178, minNight: 14,
          standPoint: { x: 546, y: 224 },
          hoverPoly: [[0.938, 0.497], [0.964, 0.542], [0.960, 0.662], [0.934, 0.612]],
        },
        {
          id: 'breaker', x: 548, y: 112, w: 22, h: 52, anchorX: 558, anchorY: 112, minNight: 14,
          standPoint: { x: 524, y: 184 },
          hoverPoly: [[0.858, 0.320], [0.888, 0.354], [0.888, 0.447], [0.858, 0.414]],
        },
        {
          id: 'door', x: 288, y: 274, w: 64, h: 86, anchorX: 320, anchorY: 274, minNight: 14,
          standPoint: { x: 320, y: 314 },
          hoverPoly: [[0.451, 0.764], [0.548, 0.764], [0.548, 0.998], [0.451, 0.998]],
        },
      ],
    },
    5: {
      id: 5,
      title: 'Cổng Sau & Bến Xe Đêm',
      shortName: 'Bến Xe Đêm',
      wechatGroup: '后门撤离群 · Nhóm Thoát Hiểm Cổng Sau',
      doorName: 'Cổng Rào Sắt',
      doorInspectVerb: 'quan sát ngoài cổng',
      doorInspectTag: '👁 CỔNG RÀO SẮT · Có bóng người ngoài cổng đêm',
      allowVent: false,
      hasWindow: false,
      isOutdoor: true,
      bossSealCount: 4,
      inkstoneName: 'Ấn Phong Ấn Cổng Sau',
      inkstoneSpot: 'bệ cửa sổ Bốt Gác',
      roomKey: 'roomGateBus',
      floorSurface: 'concrete',
      nightIndices: [17, 18, 19, 20],
      bossNightIdx: 20,
      ambientPalette: { darkRgb: '42,46,60', bloodRgb: '104,34,38' },
      episodeHudGauges: ['fuel'],
      windowRect: { x: 260, y: 42, w: 120, h: 82, cx: 320, cy: 82 },
      playerSpawn: { x: 320, y: 256 },
      useTableDepthPatch: false,
      colliders: [
        { id: 'guardBooth', x: 66, y: 124, w: 144, h: 90 },
        { id: 'busBody', x: 428, y: 134, w: 128, h: 132 },
        { id: 'fuelDrum', x: 36, y: 222, w: 60, h: 80 },
      ],
      interactables: [
        {
          id: 'redPhone', x: 98, y: 145, w: 26, h: 22, anchorX: 111, anchorY: 142, minNight: 18, hitPriority: 2,
          standPoint: { x: 132, y: 234 },
          hoverPoly: [[0.155, 0.415], [0.174, 0.404], [0.191, 0.422], [0.191, 0.456], [0.165, 0.462], [0.153, 0.446]],
        },
        {
          id: 'guardBoard', x: 142, y: 108, w: 28, h: 46, anchorX: 156, anchorY: 106, minNight: 18, hitPriority: 2,
          standPoint: { x: 178, y: 234 },
          hoverPoly: [[0.222, 0.300], [0.262, 0.300], [0.264, 0.422], [0.222, 0.422]],
        },
        {
          id: 'switch', x: 201, y: 112, w: 16, h: 24, anchorX: 209, anchorY: 108, minNight: 18, hitPriority: 2,
          standPoint: { x: 222, y: 184 },
          hoverPoly: [[0.314, 0.310], [0.340, 0.310], [0.340, 0.378], [0.314, 0.378]],
        },
        {
          id: 'inkstone', x: 122, y: 168, w: 36, h: 17, anchorX: 140, anchorY: 166, minNight: 21, bossOnly: true, hitPriority: 3,
          standPoint: { x: 146, y: 234 },
          hoverPoly: [[0.194, 0.468], [0.244, 0.468], [0.248, 0.512], [0.190, 0.512]],
        },
        {
          id: 'rules', x: 240, y: 106, w: 20, h: 32, anchorX: 250, anchorY: 104, minNight: 18, hitPriority: 2,
          standPoint: { x: 252, y: 168 },
          hoverPoly: [[0.376, 0.298], [0.404, 0.298], [0.404, 0.378], [0.376, 0.378]],
        },
        {
          id: 'fuelCan', x: 30, y: 218, w: 80, h: 100, anchorX: 68, anchorY: 222, minNight: 19,
          standPoint: { x: 118, y: 282 },
          hoverPoly: [[0.086, 0.600], [0.142, 0.614], [0.148, 0.760], [0.169, 0.818], [0.132, 0.884], [0.052, 0.870], [0.052, 0.762], [0.086, 0.728]],
        },
        {
          id: 'busFront', x: 422, y: 92, w: 146, h: 180, anchorX: 492, anchorY: 144, minNight: 18,
          standPoint: { x: 402, y: 254 },
          hoverPoly: [[0.665, 0.312], [0.684, 0.254], [0.758, 0.252], [0.795, 0.280], [0.870, 0.448], [0.882, 0.682], [0.844, 0.754], [0.734, 0.754], [0.662, 0.556]],
        },
        {
          id: 'breaker', x: 590, y: 214, w: 28, h: 54, anchorX: 604, anchorY: 214, minNight: 18,
          standPoint: { x: 562, y: 292 },
          hoverPoly: [[0.927, 0.600], [0.962, 0.652], [0.962, 0.742], [0.927, 0.690]],
        },
        {
          id: 'door', x: 286, y: 274, w: 68, h: 86, anchorX: 320, anchorY: 274, minNight: 18,
          standPoint: { x: 320, y: 312 },
          hoverPoly: [[0.448, 0.764], [0.552, 0.764], [0.552, 0.998], [0.448, 0.998]],
        },
      ],
    },
  };

  function getEpisodeIdForNightIdx(idx) {
    if (idx <= 4) return 1;
    if (idx <= 8) return 2;
    if (idx <= 12) return 3;
    if (idx <= 16) return 4;
    return 5;
  }
  function curEpisodeId() {
    const n = curNight();
    return (n && n.episode) ? n.episode : getEpisodeIdForNightIdx(state.nightIdx);
  }
  function curEpisodeConfig() {
    return EPISODE_CONFIGS[curEpisodeId()] || EPISODE_CONFIGS[1];
  }
  function curBossSealCount() {
    const n = curNight();
    return (n && n.bossSeal && Number(n.bossSeal.sealCount)) || (curEpisodeConfig().bossSealCount || 3);
  }
  function curColliders() {
    return curEpisodeConfig().colliders || COLLIDERS;
  }
  function curInteractables() {
    return curEpisodeConfig().interactables || INTERACTABLES;
  }
  function curWindowRect() {
    return curEpisodeConfig().windowRect || WIN;
  }
  function curRoomImg() {
    const key = curEpisodeConfig().roomKey || 'room';
    const img = assets[key];
    if (img && img.complete && img.naturalWidth > 0) return img;
    return assets.room;
  }

  // ============================================================
  // 5. MOTION ENGINE, CAMERA RIG, PARTICLE POOL & GAME STATE
  // ============================================================
  const keys = { w: false, a: false, s: false, d: false };
  const mouse = { x: CW / 2, y: CH / 2, active: false };

  // FPS-independent Motion Math (144Hz-240Hz invariant)
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * clamp(t, 0, 1); }
  function damp(cur, tgt, lambda, dt) { return cur + (tgt - cur) * (1 - Math.exp(-lambda * dt)); }
  function dampAngle(cur, tgt, lambda, dt) {
    let diff = (tgt - cur) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return cur + diff * (1 - Math.exp(-lambda * dt));
  }
  function easeOutExpo(t) { const x = clamp(t, 0, 1); return x >= 1 ? 1 : 1 - Math.pow(2, -10 * x); }
  function easeOutCubic(t) { const x = clamp(t, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function easeOutBack(t) { const x = clamp(t, 0, 1); const c1 = 1.70158; const c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); }
  function easeOutQuint(t) { const x = clamp(t, 0, 1); return 1 - Math.pow(1 - x, 5); }
  function easeInOutQuint(t) { const x = clamp(t, 0, 1); return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2; }
  function smoothstep(e0, e1, x) { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); }
  function lerpRGB(r0, g0, b0, r1, g1, b1, t) {
    const k = clamp(t, 0, 1);
    return [
      Math.round(r0 + (r1 - r0) * k),
      Math.round(g0 + (g1 - g0) * k),
      Math.round(b0 + (b1 - b0) * k),
    ];
  }

  // Camera & Impact Rig (micro-parallax, breathing, non-linear trauma shake, hit-stop, zero black-edge clamp)
  const BASE_CAM_ZOOM = 1.03;
  const cam = {
    x: 0, y: 0,
    targetX: 0, targetY: 0,
    zoom: 1, targetZoom: 1,
    rot: 0,
    trauma: 0,
    hitStop: 0,
    breathT: 0,
    shakeX: 0, shakeY: 0, shakeRot: 0,
  };

  function addTrauma(amount) {
    cam.trauma = clamp(cam.trauma + amount, 0, 1);
  }
  function triggerHitStop(sec) {
    cam.hitStop = Math.max(cam.hitStop, sec);
  }
  function resetCam() {
    cam.x = 0; cam.y = 0; cam.targetX = 0; cam.targetY = 0;
    cam.zoom = 1; cam.targetZoom = 1; cam.rot = 0;
    cam.trauma = 0; cam.hitStop = 0;
    cam.shakeX = 0; cam.shakeY = 0; cam.shakeRot = 0;
  }
  function getEffectiveCam() {
    const sh = cam.trauma * cam.trauma;
    const d = (state.phase === 'play' && state.dizzyIntensity > 0.005) ? state.dizzyIntensity : 0;
    let swayAngle = 0, swayX = 0, swayY = 0, swayScale = 1;
    if (d > 0) {
      const dtSec = performance.now() * 0.001;
      swayAngle = (Math.sin(dtSec * 1.45) * 0.65 + Math.sin(dtSec * 2.75) * 0.35) * (0.042 * d);
      swayX = Math.sin(dtSec * 1.9) * (10 * d);
      swayY = Math.cos(dtSec * 1.35) * (7 * d);
      swayScale = 1 + 0.055 * d;
    }
    const effZoom = (BASE_CAM_ZOOM + sh * 0.045) * cam.zoom * swayScale;
    const rot = cam.rot + cam.shakeRot + swayAngle;
    const absSin = Math.abs(Math.sin(rot));
    const availX = Math.max(0, (CW * effZoom - CW) * 0.5 - (CH * 0.5) * absSin - 0.8);
    const availY = Math.max(0, (CH * effZoom - CH) * 0.5 - (CW * 0.5) * absSin - 0.8);
    const tx = clamp(cam.x + cam.shakeX + swayX, -availX, availX);
    const ty = clamp(cam.y + cam.shakeY + swayY, -availY, availY);
    return { zoom: effZoom, tx, ty, rot, swayX, swayY, swayAngle, swayScale };
  }

  // Fixed-Cap Reusable Particle Pool (MAX_PARTICLES = 220, zero GC churn)
  const MAX_PARTICLES = 220;
  const particles = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false, kind: 'dust',
    x: 0, y: 0, vx: 0, vy: 0,
    life: 0, maxLife: 1, size: 2,
    r: 220, g: 206, b: 186, a: 0.7, grav: 0, phase: 0,
  }));

  function clearParticles() {
    for (let i = 0; i < MAX_PARTICLES; i++) particles[i].active = false;
  }

  function spawnParticle(kind, x, y, vx, vy, life, size, r, g, b, a, grav = 0) {
    if (kind === 'foot') {
      let footCount = 0;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        if (particles[i].active && particles[i].kind === 'foot') footCount++;
      }
      if (footCount >= 12) return null;
    }
    let slot = null;
    let fallbackSlot = null;
    let lowestLife = 999;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const pt = particles[i];
      if (!pt.active) { slot = pt; break; }
      if (pt.kind !== 'dust' && pt.life < lowestLife) { lowestLife = pt.life; fallbackSlot = pt; }
    }
    const p = slot || fallbackSlot;
    if (!p) return null;
    p.active = true;
    p.kind = kind;
    p.x = x; p.y = y;
    p.vx = vx; p.vy = vy;
    p.life = life; p.maxLife = Math.max(0.05, life);
    p.size = size;
    p.r = r; p.g = g; p.b = b; p.a = a;
    p.grav = grav;
    p.phase = Math.random() * Math.PI * 2;
    return p;
  }

  function seedAmbientDust() {
    let dustCount = 0;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      if (particles[i].active && particles[i].kind === 'dust') dustCount++;
    }
    for (let i = dustCount; i < 24; i++) {
      spawnParticle(
        'dust',
        84 + Math.random() * 472,
        118 + Math.random() * 212,
        (Math.random() - 0.5) * 6,
        3 + Math.random() * 5,
        9999,
        Math.random() < 0.5 ? 1.5 : 2,
        235, 224, 198, 0.26, 0
      );
    }
  }

  const hoverAlphas = Object.create(null);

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
    lastNightReward: null,
    breakModalOpen: false,
    breakBgmSavedVol: null,
    breakState: { enabled: false, remainingSec: 0, isBreakDue: false, durationMin: 0, lockSec: 30, lockRemainingSec: 0 },
    timeSec: 0,
    timeScale: 1,
    showPinyin: true,
    showFps: false,
    brightness: 'normal',
    guideOpen: false,
    guideTab: 'learn',
    devPanelOpen: false,
    devGodMode: false,
    devShowHoverPolys: false,
    // Event Mutex Breather (night-scaled calm window after ANY major event ends)
    eventBreatherSec: 0,
    // Clean punchy impact feedback (0.35s shake + 4-corner crimson vignette)
    impactTimer: 0,
    impactVignette: 0,
    pendingImpactFn: null,
    // Low-Sanity (<35%) subtle hallucination flash & timer
    hallucinationFlash: 0,
    hallucinationCd: 9,
    // Choreographed "Trăng Máu Nhập" (00:00 Blood Moon Arrival — 3.2s curve)
    preEclipseHush: false,
    bloodTriggered: false,
    bloodMoonBlend: 0,
    eclipseTimer: 0,
    bloodMoonAnimT: 0,
    eyelidOpen: 0,
    bloodMoonSeq: {
      active: false, t: 0,
      hitDone: false, npcStartled: false,
      silenceDipped: false, bgmSwitched: false,
      bannerShown: false, bannerHidden: false,
    },
    shockwaves: [],
    bloodMoonShockwave: {
      active: false,
      progress: 0,
      originX: 320,
      originY: 48,
      triggered: false,
      shakeTimer: 0,
      flashTimer: 0,
    },
    chromaTimer: 0,
    chromaAmp: 0,
    eclipseEyeFired: false,
    eyeBlink: 0,
    eyeBlinkTimer: 0,
    nextBlinkIn: 6.2,
    eyeTrail: [],
    eyeGazeX: 0,
    eyeGazeY: 0,
    eyePupilVx: 0,
    eyePupilVy: 0,
    eyeLidVel: 0,
    eyePrevLid: 0,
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
    flashlightOn: false,
    blackoutActive: false,
    darkDurationSec: 0,
    curtainClosed: false,
    curtainProgress: 0,
    curtainCloseAnim: 0,
    roomDarkness: 0,
    boothLightAnim: 1,
    curtainClosedTime: 0,
    curtainSuffocation: 0,
    curtainScratchAcc: 0,
    curtainHintShown: false,
    starveZeroTimer: 0,
    starveToastShown: false,
    dizzyIntensity: 0,
    dizzyHallucCd: 3.6,
    dizzyHallucTimer: 0,
    dizzyHallucSide: 1,
    bossCinematic: null, // { epId, t, dur, done, onComplete, safeguardId, bannerShown }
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
    inventory: ['battery'],
    spotsDone: new Set(),
    missedWords: new Set(),
    tonightWords: [],
    vocabDeck: null,
    lessonDecks: Object.create(null),
    recentQuizWords: [],
    player: {
      x: 320, y: 266, vx: 0, vy: 0,
      scaleX: 1, scaleY: 1,
      dir: 'up', walkFrame: 0, moving: false,
      beamAngle: -Math.PI / 2,
    },
    nearTarget: null,
    hoverTarget: null,
    autoWalk: null,
    npcs: [],
    zombieAnim: null,
    doorOpenAmt: 0,
    doorShake: 0,
    screenFlash: 0,
    flashColor: '220,38,38',
    corridorShadow: { active: false, x: 294, dir: 1 },
    wechatFeed: [],
    wechatDelivered: new Set(),
    wechatUnread: 0,
    wechatTyping: false,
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
    // Episode 2: Ward 502 (Crawler, Blood Rain / Zombie Rush, Bitten NPC & Serum)
    crawler: null,
    crawlerNextIn: 48,
    sprayCd: 0,
    bloodRainActive: false,
    zombieRush: null, // { phase: 'warn'|'rush', timer, nextIn }
    infectedNpcId: null,
    biteCountdown: 0,
    serumCount: 0,
    serumCtx: null,
    // Episode 3: Canteen 108 (Calendar Anomaly, Ghost Counter, Under-Table Lurker & Black Cat)
    calendarAnomaly: null, // { timer, fakeText, realText }
    calendarNextIn: 42,
    ghostOrder: null, // { timer, order }
    ghostOrderNextIn: 52,
    underTableLurker: null, // { tableIdx, x, y, timer, burn }
    lurkerTableNextIn: 56,
    blackCat: { x: 256, y: 248, targetX: 256, targetY: 248, dir: 'right', hissing: false, tableIdx: -1, walkFrame: 0, wanderTimer: 3 },
    stoveCooldown: 0,
    // Episode 4: Server 307 (3-Cam CCTV, Left/Right EM Doors, Clock Sync, Cold Rain & Heater)
    cctvCam: 0,
    corridorThreat: null, // { side: 'left'|'right', dist: 0..1, speed, repelSec }
    corridorThreatNextIn: 46,
    emDoorLeft: false,
    emDoorRight: false,
    clockSyncPending: null, // { timer, task }
    clockSyncNextIn: 54,
    coldRainActive: false,
    bodyTemp: 100,
    heaterOn: false,
    batteryRackCd: 0,
    // Episode 5: Gate & Night Bus (Red Phone, Bus Refueling, Headlights & Horn)
    phoneCallActive: false,
    phoneCallTimer: 0,
    phoneCallData: null,
    phoneCallNextIn: 42,
    busFuel: 0,
    carryingFuel: false,
    fuelQuizCtx: null,
    headlightsTimer: 0,
    headlightsCd: 0,
    hornCd: 0,
  };

  function resetEpisodeRuntimeState() {
    Sfx.stopAllLoops();
    if (state.bossCinematic && state.bossCinematic.safeguardId) {
      clearTimeout(state.bossCinematic.safeguardId);
    }
    state.bossCinematic = null;
    const bossBn = document.getElementById('rpg-boss-banner');
    if (bossBn) bossBn.classList.remove('is-show', 'is-fade', 'is-whip');
    state.curtainCloseAnim = 0;
    state.roomDarkness = 0;
    state.boothLightAnim = 1;
    state.curtainClosedTime = 0;
    state.curtainSuffocation = 0;
    state.curtainScratchAcc = 0;
    state.curtainHintShown = false;
    state.starveZeroTimer = 0;
    state.starveToastShown = false;
    state.dizzyIntensity = 0;
    state.dizzyHallucCd = 3.6;
    state.dizzyHallucTimer = 0;
    state.eyePupilVx = 0;
    state.eyePupilVy = 0;
    state.eyeLidVel = 0;
    state.eyePrevLid = 0;
    // Ep 2
    state.crawler = null;
    state.crawlerNextIn = 46 + Math.random() * 14;
    state.sprayCd = 0;
    state.bloodRainActive = false;
    state.zombieRush = null;
    state.infectedNpcId = null;
    state.biteCountdown = 0;
    state.serumCount = 0;
    state.serumCtx = null;
    // Ep 3
    state.calendarAnomaly = null;
    state.calendarNextIn = 38 + Math.random() * 14;
    state.ghostOrder = null;
    state.ghostOrderNextIn = 48 + Math.random() * 16;
    state.underTableLurker = null;
    state.lurkerTableNextIn = 52 + Math.random() * 16;
    state.blackCat = { x: 256, y: 248, targetX: 256, targetY: 248, dir: 'right', hissing: false, tableIdx: -1, walkFrame: 0, wanderTimer: 3 };
    state.stoveCooldown = 0;
    // Ep 4
    state.cctvCam = 0;
    state.corridorThreat = null;
    state.corridorThreatNextIn = 44 + Math.random() * 14;
    state.emDoorLeft = false;
    state.emDoorRight = false;
    state.clockSyncPending = null;
    state.clockSyncNextIn = 50 + Math.random() * 14;
    state.coldRainActive = false;
    state.bodyTemp = 100;
    state.heaterOn = false;
    state.batteryRackCd = 0;
    // Ep 5
    state.phoneCallActive = false;
    state.phoneCallTimer = 0;
    state.phoneCallData = null;
    state.phoneCallNextIn = 40 + Math.random() * 14;
    state.busFuel = 0;
    state.carryingFuel = false;
    state.fuelQuizCtx = null;
    state.headlightsTimer = 0;
    state.headlightsCd = 0;
    state.hornCd = 0;
  }

  // ============================================================
  // 6. HELPERS, MUTEX, BLOOD MOON SEQUENCE & OBJECTIVE HINT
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
  function renderRichText(raw) {
    if (raw == null) return '';
    if (typeof raw !== 'string') return formatRuleLine(raw);
    return esc(raw).replace(/\{\{([^|}]+)\|([^|}]+)\|([^}]+)\}\}/g, (_, zh, py, vi) => (
      `<span class="rpg-zh-tok" title="${vi} (${py})">` +
      `<span class="tok-hz">${zh}</span><span class="tok-py">${py}</span></span>`
    ));
  }
  function formatRuleLine(item) {
    if (item == null) return '';
    if (typeof item === 'string') return renderRichText(item.trim());
    if (Array.isArray(item)) {
      return item.map((sub) => formatRuleLine(sub)).filter(Boolean).join(' · ');
    }
    if (typeof item === 'object') {
      const main = String(item.vi || item.text || item.rule || item.desc || item.content || item.title || '').trim();
      const zh = String(item.zh || item.cn || item.hanzi || '').trim();
      if (main && zh && !main.includes(zh)) {
        return `${renderRichText(main)} <span class="zh-brush">${esc(zh)}</span>`;
      }
      if (main) return renderRichText(main);
      if (zh) return `<span class="zh-brush">${esc(zh)}</span>`;
      return '';
    }
    return esc(String(item));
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
  function isBossNight() { const n = curNight(); return Boolean(n && n.bossSeal); }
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

  const activeToasts = [];
  function dismissToastRecord(rec) {
    if (!rec || rec.leaving) return;
    rec.leaving = true;
    if (rec.timerId) { clearTimeout(rec.timerId); rec.timerId = 0; }
    if (rec.el) {
      rec.el.classList.add('is-leaving');
      rec.rmId = setTimeout(() => {
        rec.rmId = 0;
        if (rec.el && rec.el.parentNode) rec.el.parentNode.removeChild(rec.el);
        const i = activeToasts.indexOf(rec);
        if (i !== -1) activeToasts.splice(i, 1);
      }, 240);
    } else {
      const i = activeToasts.indexOf(rec);
      if (i !== -1) activeToasts.splice(i, 1);
    }
  }

  function clearAllToasts() {
    while (activeToasts.length) {
      const rec = activeToasts.pop();
      if (rec.timerId) clearTimeout(rec.timerId);
      if (rec.rmId) clearTimeout(rec.rmId);
      if (rec.el && rec.el.parentNode) rec.el.parentNode.removeChild(rec.el);
    }
  }

  const MAX_TOASTS = 2;
  function showToast(text, type = '', durMs = 3800) {
    const finalMs = Math.max(4600, (Number(durMs) || 3800) + 1000);
    const stack = document.getElementById('rpg-toast-stack');
    if (!stack) return;
    const live = activeToasts.filter((r) => !r.leaving);
    while (live.length >= MAX_TOASTS) {
      const oldest = live.shift();
      dismissToastRecord(oldest);
    }
    const el = document.createElement('div');
    el.className = `rpg-toast-item ${type || ''}`;
    el.setAttribute('title', 'Bấm để đóng thông báo');
    el.style.setProperty('--toast-ms', `${finalMs}ms`);
    el.innerHTML = `<span class="rpg-toast-text">${esc(text)}</span><span class="rpg-toast-x" aria-hidden="true">×</span><span class="rpg-toast-bar"></span>`;
    stack.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    const rec = { el, leaving: false, timerId: 0, rmId: 0 };
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      dismissToastRecord(rec);
    });
    rec.timerId = setTimeout(() => dismissToastRecord(rec), finalMs);
    activeToasts.push(rec);
  }

  function isMajorEventActive() {
    return Boolean(
      state.bloodMoonSeq.active ||
      state.bossCinematic ||
      state.activeEvent ||
      state.eyeSweep.phase !== 'idle' ||
      state.blackoutActive ||
      state.windowShadow.active ||
      state.tranceEvent ||
      state.crawler ||
      state.zombieRush ||
      state.calendarAnomaly ||
      state.ghostOrder ||
      state.underTableLurker ||
      state.corridorThreat ||
      state.clockSyncPending ||
      state.phoneCallActive
    );
  }

  function startEventBreather() {
    const n = state.nightIdx;
    const minS = n === 0 ? 10 : (n === 1 ? 8 : (n === 2 ? 7 : 5.5));
    state.eventBreatherSec = minS + Math.random() * 2.0;
  }

  function hideBloodMoonBanner() {
    const bn = document.getElementById('rpg-bm-banner');
    if (bn) bn.classList.remove('is-show', 'is-fade');
  }

  function resetBloodMoonShockwave(triggered = false) {
    state.bloodMoonShockwave = {
      active: false,
      progress: 0,
      originX: 320,
      originY: 48,
      triggered: Boolean(triggered),
      shakeTimer: 0,
      flashTimer: 0,
    };
  }

  function startBloodMoonSequence() {
    state.preEclipseHush = true;
    state.bloodTriggered = true;
    state.bloodMoonBlend = 0;
    resetBloodMoonShockwave(false);
    state.eclipseTimer = 0;
    state.bloodMoonAnimT = 0;
    state.eyelidOpen = 0;
    state.eyeBlink = 0;
    state.eyeBlinkTimer = 0;
    state.nextBlinkIn = 5.5 + Math.random() * 2.5;
    state.eyeTrail = [];
    state.eyeGazeX = 0;
    state.eyeGazeY = 0;
    state.eyePupilVx = 0;
    state.eyePupilVy = 0;
    state.eyeLidVel = 0;
    state.eyePrevLid = 0;
    state.eclipseEyeFired = false;
    state.bloodMoonSeq = {
      active: true, t: 0,
      wallStartMs: performance.now(),
      hitDone: false, npcStartled: false,
      silenceDipped: false, bgmSwitched: false,
      bannerShown: false, bannerHidden: false,
    };
    state.shockwaves = [];
    state.chromaTimer = 0;
    state.chromaAmp = 0;
    state.autoWalk = null;
    hideBloodMoonBanner();
    Sfx.setAmbient('hush', 0.45);
    Sfx.heartbeat();
  }

  function addBossTalisman(sourceLabel) {
    const need = curBossSealCount();
    if (!isBossNight() || state.talismanCount >= need) return;
    state.talismanCount = Math.min(need, state.talismanCount + 1);
    const epCfg = curEpisodeConfig();
    const fc = (curNight() && curNight().bossSeal && curNight().bossSeal.finalChar) || '门';
    if (state.talismanCount >= need) {
      Sfx.ok();
      showToast(`🖋 Đủ ${need}/${need} bùa (${sourceLabel})! Ra ${epCfg.inkstoneName} (${epCfg.inkstoneSpot}) kích hoạt đại trận ${fc}!`, 'ok', 5200);
    } else {
      showToast(`🖋 ${epCfg.inkstoneName} tích tụ: ${state.talismanCount}/${need} bùa (${sourceLabel})!`, 'ok', 3600);
    }
  }

  const BOSS_CINEMATIC_META = {
    1: { zh: '四〇四门灵', vi: 'Oán Linh Cửa 404 · Phong Ấn 3 Chữ' },
    2: { zh: '五〇二疫尸潮', vi: 'Triều Xác Cách Ly 502 · Phong Ấn 3 Chữ' },
    3: { zh: '一〇八鬼掌柜', vi: 'Chủ Quầy Ma 108 · Phong Ấn 3 Chữ' },
    4: { zh: '三〇七幽影核', vi: 'Thực Thể Nhiễu Sóng 307 · Phong Ấn 3 Chữ' },
    5: { zh: '血月原主', vi: 'ĐẠI BOSS · HUYẾT NGUYỆT NGUYÊN CHỦ · 4 CHỮ' },
  };

  function finishBossCinematic() {
    const bc = state.bossCinematic;
    if (!bc || bc.done) return;
    bc.done = true;
    if (bc.safeguardId) { clearTimeout(bc.safeguardId); bc.safeguardId = 0; }
    state.bossCinematic = null;
    cam.targetZoom = 1.0;
    cam.targetX = 0;
    cam.targetY = 0;
    const bn = document.getElementById('rpg-boss-banner');
    if (bn) {
      bn.classList.remove('is-show', 'is-whip', 'is-fade');
      bn.style.filter = 'none';
    }
    const cb = bc.onComplete;
    if (typeof cb === 'function') cb();
  }

  function playBossEntranceCinematic(epId, onComplete) {
    if (state.bossCinematic && state.bossCinematic.safeguardId) {
      clearTimeout(state.bossCinematic.safeguardId);
    }
    const meta = BOSS_CINEMATIC_META[epId] || BOSS_CINEMATIC_META[1];
    state.autoWalk = null;
    state.bossCinematic = {
      epId: epId || curEpisodeId(),
      t: 0,
      dur: 3.4,
      done: false,
      bangDone: false,
      bannerShown: false,
      bannerBlurCleared: false,
      onComplete,
      safeguardId: setTimeout(() => finishBossCinematic(), 4000),
      meta,
    };
    try {
      if (Sfx && typeof Sfx.playBgm === 'function') Sfx.playBgm('tension', 0.5);
      if (Sfx && typeof Sfx.doorBang === 'function') Sfx.doorBang(1.3);
      else if (Sfx && typeof Sfx.slam === 'function') Sfx.slam(true);
    } catch (_) {}
    addTrauma(0.65);
    state.doorShake = 14;
    spawnDoorDust(20);
  }

  function updateBossCinematic(rawDt) {
    const bc = state.bossCinematic;
    if (!bc || bc.done) return;
    const dt = Math.min(rawDt, 0.025);
    bc.t += dt;
    const t = bc.t;

    // Phase 1 (0.0 -> 0.9s): Alarm flicker & heavy camera pull-in
    if (t < 0.9) {
      cam.targetZoom = lerp(1.0, 1.09, smoothstep(0, 0.9, t));
      cam.targetY = lerp(0, 12, smoothstep(0, 0.9, t));
      if (t >= 0.45 && !bc.bangDone) {
        bc.bangDone = true;
        addTrauma(0.75);
        try { if (Sfx && typeof Sfx.doorBang === 'function') Sfx.doorBang(1.35); } catch (_) {}
      }
    }
    // Phase 2 (0.9 -> 2.3s): Towering entity emerges outside door/gate
    else if (t < 2.3) {
      cam.targetZoom = lerp(1.09, 1.14, smoothstep(0.9, 2.3, t));
      cam.targetY = lerp(12, 20, smoothstep(0.9, 2.3, t));
      if (Math.random() < dt * 4) addTrauma(0.22);
    }
    // Phase 3 (2.3 -> 3.4s): Whip-In Boss Banner + clean filter:none + transition to HanziWriter
    else {
      if (!bc.bannerShown) {
        bc.bannerShown = true;
        const bn = document.getElementById('rpg-boss-banner');
        const zhEl = document.getElementById('rpg-boss-banner-zh');
        const viEl = document.getElementById('rpg-boss-banner-vi');
        if (zhEl) zhEl.textContent = bc.meta.zh;
        if (viEl) viEl.textContent = bc.meta.vi;
        if (bn) {
          bn.style.filter = '';
          bn.classList.remove('is-fade', 'is-whip');
          bn.classList.add('is-show', 'is-whip');
        }
        try { if (Sfx && typeof Sfx.screech === 'function') Sfx.screech(); } catch (_) {}
        addTrauma(0.70);
      }
      if (t >= 2.60 && !bc.bannerBlurCleared) {
        bc.bannerBlurCleared = true;
        const bn = document.getElementById('rpg-boss-banner');
        if (bn) {
          bn.classList.remove('is-whip');
          bn.style.filter = 'none';
        }
      }
      if (t >= 3.15) {
        const bn = document.getElementById('rpg-boss-banner');
        if (bn) bn.classList.add('is-fade');
      }
    }

    if (t >= bc.dur) {
      finishBossCinematic();
    }
  }

  function renderBossEntranceCanvas(nowT) {
    const bc = state.bossCinematic;
    if (!bc || bc.done) return;
    const t = bc.t;
    const epId = bc.epId;

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';

    // Phase 1-3: Pulsing Red Alarm Vignette synced to heartbeat + dim flicker
    const flicker = t < 0.9 ? (0.28 + Math.abs(Math.sin(t * 24)) * 0.24) : 0.34;
    ctx.fillStyle = `rgba(6, 2, 6, ${flicker.toFixed(2)})`;
    ctx.fillRect(0, 0, CW, CH);

    const alarmPulse = 0.35 + Math.pow(Math.max(0, Math.sin(t * 8.2)), 2) * 0.42;
    const vg = ctx.createRadialGradient(CW * 0.5, CH * 0.5, CW * 0.20, CW * 0.5, CH * 0.5, CW * 0.68);
    vg.addColorStop(0, 'rgba(185, 28, 28, 0)');
    vg.addColorStop(0.72, `rgba(185, 28, 28, ${(alarmPulse * 0.36).toFixed(2)})`);
    vg.addColorStop(1, `rgba(220, 38, 38, ${(alarmPulse * 0.72).toFixed(2)})`);
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, CW, CH);

    // Phase 2+ (0.85s -> 3.4s): Episode-specific Boss Entity + 8-Layer Radial Zoom Motion Blur
    if (t >= 0.85) {
      const p = easeOutQuint(smoothstep(0.85, 2.30, t));
      const cx = 320;
      const cy = epId === 5 ? 116 : 168;
      const zoomVel = t < 2.2 ? (1 - Math.abs((t - 1.45) / 0.65)) : 0.2;

      // 8-layer radial zoom motion blur behind Boss entity
      if (zoomVel > 0.04) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let zi = 0; zi < 8; zi++) {
          const f = zi / 7;
          const rr = 34 + f * (150 + p * 85);
          const a = clamp(zoomVel, 0, 1) * lerp(0.24, 0.03, f);
          ctx.strokeStyle = `rgba(239, 68, 68, ${a.toFixed(3)})`;
          ctx.lineWidth = Math.max(1.0, 4.2 - f * 2.8);
          ctx.beginPath(); ctx.arc(cx, cy, rr, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.restore();
      }

      // Crimson mist behind entity
      const mg = ctx.createRadialGradient(cx, cy, 12, cx, cy, 145 * p + 35);
      mg.addColorStop(0, `rgba(185, 28, 28, ${(0.58 * p).toFixed(2)})`);
      mg.addColorStop(0.55, `rgba(90, 10, 18, ${(0.36 * p).toFixed(2)})`);
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.arc(cx, cy, 145 * p + 35, 0, Math.PI * 2); ctx.fill();

      // Draw Episode-Specific Towering Boss Silhouette (ZERO shadowBlur, ZERO cheap zombie jumpscare)
      ctx.save();
      ctx.translate(cx, cy);
      const sc = 0.55 + p * 0.52;
      ctx.scale(sc, sc);
      ctx.globalAlpha = clamp(p * 1.15, 0, 0.96);

      if (epId === 1) {
        // Ep1 (404): Tall gaunt entity looming behind glass + crimson sliding handprint + 3 rotating seal rings
        ctx.fillStyle = '#0c0308';
        ctx.beginPath();
        ctx.ellipse(0, -48, 22, 28, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(-34, -22, 68, 118);
        // Crimson sliding handprint streak
        const handY = lerp(-34, 18, smoothstep(1.1, 2.2, t));
        ctx.fillStyle = 'rgba(220, 38, 38, 0.78)';
        ctx.beginPath(); ctx.ellipse(24, handY, 9, 12, 0.15, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(20, handY - 20, 3, 18); ctx.fillRect(25, handY - 22, 3, 20); ctx.fillRect(30, handY - 18, 3, 16);
        // 3 rotating crimson seal rings
        for (let ri = 0; ri < 3; ri++) {
          ctx.save();
          ctx.rotate(nowT * (ri % 2 === 0 ? 1.1 : -1.4) + ri);
          ctx.strokeStyle = 'rgba(248, 113, 113, 0.72)';
          ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.arc(0, -10, 56 + ri * 18, 0, Math.PI * 1.55); ctx.stroke();
          ctx.restore();
        }
      } else if (epId === 2) {
        // Ep2 (502): Swarm of dark silhouettes slamming iron door + spinning red emergency beacon
        for (let si = -2; si <= 2; si++) {
          const sx = si * 34 + Math.sin(nowT * 12 + si * 2) * 3;
          const sy = Math.abs(si) * 10 - 18 + Math.cos(nowT * 14 + si) * 2;
          ctx.fillStyle = si === 0 ? '#0b0206' : 'rgba(18, 5, 10, 0.88)';
          ctx.beginPath(); ctx.arc(sx, sy - 24, 17, 0, Math.PI * 2); ctx.fill();
          ctx.fillRect(sx - 22, sy - 8, 44, 88);
          ctx.fillStyle = '#fb923c';
          ctx.fillRect(sx - 7, sy - 27, 4, 2); ctx.fillRect(sx + 3, sy - 27, 4, 2);
        }
        // Spinning red emergency beacon beam
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.rotate(nowT * 4.8);
        ctx.fillStyle = 'rgba(239, 68, 68, 0.28)';
        ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(-120, -90); ctx.lineTo(-120, 10); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(0, -40); ctx.lineTo(120, 10); ctx.lineTo(120, -90); ctx.closePath(); ctx.fill();
        ctx.restore();
      } else if (epId === 3) {
        // Ep3 (108): Towering Ghost Canteen Owner with glowing amber vertical-slit cat eyes
        ctx.fillStyle = '#0a0308';
        ctx.beginPath(); ctx.ellipse(0, -46, 30, 32, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-52, -16, 104, 114);
        // Glowing amber cat eyes with vertical slit pupils
        for (let side = -1; side <= 1; side += 2) {
          const ex = side * 14, ey = -48;
          ctx.fillStyle = '#ffb833';
          ctx.beginPath(); ctx.ellipse(ex, ey, 9, 4.5, side * -0.18, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#080204';
          ctx.beginPath(); ctx.ellipse(ex, ey, 1.8, 4.3, 0, 0, Math.PI * 2); ctx.fill();
        }
      } else if (epId === 4) {
        // Ep4 (307): Towering cybernetic shadow entity + Cyan/Red RGB glitch slices
        ctx.fillStyle = '#07030e';
        ctx.beginPath(); ctx.arc(0, -44, 26, 0, Math.PI * 2); ctx.fill();
        ctx.fillRect(-46, -18, 92, 116);
        for (let gi = 0; gi < 6; gi++) {
          const gy = -68 + gi * 26 + Math.sin(nowT * 42 + gi * 3) * 4;
          const gw = 110 + (gi % 3) * 28;
          ctx.fillStyle = 'rgba(56, 242, 255, 0.45)';
          ctx.fillRect(-gw * 0.5 - 6, gy, gw, 3);
          ctx.fillStyle = 'rgba(255, 34, 68, 0.48)';
          ctx.fillRect(-gw * 0.5 + 6, gy + 1, gw, 3);
        }
        ctx.strokeStyle = '#ff2244';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, -44, 12, 0, Math.PI * 2); ctx.stroke();
      } else {
        // Ep5 (Back Gate): Blood Moon Sovereign silhouette towering above bus + 4 counter-rotating crimson seal rings
        ctx.fillStyle = '#0a0207';
        ctx.beginPath(); ctx.ellipse(0, -34, 34, 38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-82, 92); ctx.lineTo(-42, -6); ctx.lineTo(42, -6); ctx.lineTo(82, 92); ctx.closePath(); ctx.fill();
        // 3 glowing eyes on Sovereign brow
        ctx.fillStyle = '#fff0ec';
        ctx.beginPath(); ctx.ellipse(0, -38, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath(); ctx.arc(0, -38, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f87171';
        ctx.beginPath(); ctx.ellipse(-18, -32, 6, 2.5, 0.25, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(18, -32, 6, 2.5, -0.25, 0, Math.PI * 2); ctx.fill();
        // 4 counter-rotating crimson seal rings
        for (let ri = 0; ri < 4; ri++) {
          ctx.save();
          ctx.rotate(nowT * (ri % 2 === 0 ? 0.95 : -1.25) + ri * 0.7);
          ctx.strokeStyle = ri % 2 === 0 ? 'rgba(248, 113, 113, 0.78)' : 'rgba(254, 202, 202, 0.56)';
          ctx.lineWidth = ri === 0 ? 2.2 : 1.4;
          ctx.beginPath(); ctx.arc(0, -14, 52 + ri * 19, 0, Math.PI * 1.65); ctx.stroke();
          ctx.restore();
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function triggerBossRitual(fromInkstone = false) {
    const night = curNight();
    if (!night || !night.bossSeal) return;
    const epCfg = curEpisodeConfig();
    const sc = curBossSealCount();
    state.bossTriggered = true;
    state.activeEvent = { type: 'boss', timer: 0 };
    state.doorShake = 14;
    addTrauma(0.68);
    spawnDoorDust(22);
    if (curEpisodeId() === 1) {
      npcSay('xiaoming', '我来封住窗户！加油！(Mình canh cửa sổ, cố lên!)', 6000);
      npcSay('ajie', '我顶住铁门！快写封印！(Mình giữ cửa sắt, mau viết ấn phong ấn!)', 6000);
      npcSay('linhao', '我锁死插销！大家一定能活下去！(Mình khóa chốt, cả 3 cùng trụ!)', 6000);
    } else if (state.npcs.length) {
      state.npcs.forEach((n, idx) => {
        const lines = [
          '快画封印！我顶住！(Mau vẽ ấn phong ấn! Mình giữ cửa!)',
          '别怕，大家一起撑住！(Đừng sợ, cùng nhau trụ vững!)',
          '马上天亮了，坚持住！(Sắp bình minh rồi, cố lên!)',
        ];
        npcSay(n.id, lines[idx % lines.length], 6000);
      });
    }
    if (fromInkstone) {
      playBossEntranceCinematic(curEpisodeId(), () => {
        showToast(`🖋 ${epCfg.inkstoneName} đã mở! Viết tự do ${sc} ấn phong ấn bằng trí nhớ!`, 'ok', 4800);
        startBossSealBattle();
      });
    } else {
      try { Sfx.slam(true); Sfx.screech(); } catch (_) {}
      showToast(`🩸 BOSS TRĂNG MÁU TÔNG ${epCfg.doorName.toUpperCase()}!! Chạy ra ${epCfg.doorName} hoặc ${epCfg.inkstoneName} viết ${sc} ấn phong ấn!`, 'err', 6000);
    }
  }

  function computeObjectiveHint() {
    if (state.phase !== 'play') return '';
    const ep = curEpisodeId();
    const epCfg = curEpisodeConfig();
    if (state.bloodMoonSeq.active) {
      return epCfg.isOutdoor
        ? '🩸 00:00 — TRĂNG MÁU ĐANG BỪNG SÁNG TRÊN BẦU TRỜI CỔNG SAU…'
        : '🩸 00:00 — TRĂNG MÁU ĐANG THỨC GIẤC NGOÀI CỬA SỔ…';
    }
    const nightNum = state.nightIdx + 1;
    const bossNow = isBossNight();
    const bossNeed = curBossSealCount();
    const bossFc = (curNight() && curNight().bossSeal && curNight().bossSeal.finalChar) || '门';
    if (state.tranceEvent) {
      const tn = state.npcs.find((n) => n.id === state.tranceEvent.npcId);
      return `🌀 KHẨN CẤP (${Math.ceil(state.tranceEvent.timer)}s): ${tn ? tn.name : 'Bạn'} bị MÊ MẨN đòi mở cửa! Đánh thức hoặc dùng Bùa Đồng Tiền!`;
    }
    if (state.infectedNpcId) {
      const bn = state.npcs.find((n) => n.id === state.infectedNpcId);
      return `💉 KHẨN CẤP (${Math.ceil(state.biteCountdown)}s): ${bn ? bn.name : 'Đồng đội'} bị cắn! Pha Huyết Thanh & bấm tiêm ngay!`;
    }
    if (state.eyeSweep.phase !== 'idle') {
      return epCfg.hasWindow
        ? '⚠ CẢNH BÁO: Tắt đèn trần, tắt đèn pin [F] & kéo rèm cửa sổ!'
        : '⚠ CẢNH BÁO: Con Mắt Trăng Máu đang quét sân! Tắt đèn pin [F] hoặc bật Đèn Pha Bốt Gác!';
    }
    if (state.activeEvent && state.activeEvent.type === 'boss') {
      return `🩸 BOSS TÔNG ${epCfg.doorName.toUpperCase()} · Ra ${epCfg.doorName} hoặc ${epCfg.inkstoneName} vẽ ấn ${bossFc}!`;
    }
    if (state.activeEvent && state.activeEvent.type === 'slam') {
      return `⚔ Quái đang đập ${epCfg.doorName} · Chạy ra ${epCfg.doorName} giải Hệ Thống!`;
    }
    if (state.zombieRush && state.zombieRush.phase === 'rush') {
      return `🩸 ZOMBIE RUSH (${Math.ceil(state.zombieRush.timer)}s) · Chạy ra ${epCfg.doorName} chặn 3 câu!`;
    }
    if (state.blackoutActive) return '⚡ Mất điện · Bật đèn pin [F] gạt Cầu dao tường phải!';
    if (epCfg.hasWindow && state.windowShadow.active && !state.curtainClosed) return '👁 Bóng đen ngoài cửa sổ · Chạy lại kéo rèm trong 10s!';
    if (state.calendarAnomaly) return `📅 Lịch Tường sai ngày (${Math.ceil(state.calendarAnomaly.timer)}s) · Chạy lại xé tờ lịch máu ngay!`;
    if (state.ghostOrder) return `🛎 Quầy Ma gọi món (${Math.ceil(state.ghostOrder.timer)}s) · Chạy ra ô quầy chia cơm đáp lễ!`;
    if (state.clockSyncPending) return `💻 Lệch giờ Máy Chủ (${Math.ceil(state.clockSyncPending.timer)}s) · Ra Máy Chủ 307 đồng bộ giờ!`;
    if (state.corridorThreat) return `📹 Cảnh báo CCTV hành lang ${state.corridorThreat.side === 'left' ? 'TRÁI' : 'PHẢI'} · Khóa đúng Cửa Điện Từ!`;
    if (state.phoneCallActive) return `☎ Điện Thoại Đỏ đang reo (${Math.ceil(state.phoneCallTimer)}s) · Ra Bốt Gác nghe máy!`;
    if (state.activeEvent && state.activeEvent.type === 'knock') {
      if (state.activeEvent.knock && state.activeEvent.knock.isHaoArrival) {
        return '🚪 Lâm Hạo (P.403) đang gõ cửa xin trú nhờ · Ra soi mắt thần!';
      }
      return `🚪 Có tiếng gõ ${epCfg.doorName} · Ra ${epCfg.doorInspectVerb} ngay (tránh >12s)!`;
    }
    if (state.crawler) return '🪳 Crawler đang bò sát sàn · Rọi đèn pin [F] hoặc bấm Bình Xịt Cồn!';
    if (state.underTableLurker) return `🐾 Quái dưới gầm bàn #${state.underTableLurker.tableIdx + 1} · Rọi đèn pin [F] vào dấu [!] 2 giây!`;
    if (state.shadowLurker) return '🔦 Bóng Đen trong góc tối · Nhìn dấu đỏ [!] & rọi đèn pin [F] đốt tan ngay!';
    if (bossNow && state.talismanCount >= bossNeed && !state.bossTriggered) {
      return `🖋 Đủ ${bossNeed}/${bossNeed} bùa! Chạy ra ${epCfg.inkstoneName} (${epCfg.inkstoneSpot}) kích hoạt phong ấn ${bossFc}!`;
    }
    if (ep === 1 && state.kettle.ready) return '🍜 Mì ly chín rồi · Ra bàn giữa ăn ngay (+38% Đói · +15% Tỉnh táo)';
    if (ep === 4 && state.bodyTemp < 40) return '❄️ Thân Nhiệt < 40% · Bật Máy Sưởi góc trái dưới ngay!';
    if (ep === 5 && state.carryingFuel) return '⛽ Đang xách Can Xăng · Chạy sang Đầu Xe Buýt nạp nhiên liệu (+25%)!';
    if (state.hunger < 15) {
      return ep === 3
        ? '⚠ ĐÓI LẢ (<15%) · Mở Kho Lạnh hoặc nấu cơm trên Bếp Ga ngay!'
        : (ep === 5 ? '⚠ ĐÓI LẢ (<15%) · Dùng đồ ăn trong Kho đồ [E] ngay!' : '⚠ ĐÓI LẢ (<15%) · Đang tụt Tỉnh táo! Mở Tủ lạnh / dùng đồ ăn ngay!');
    }
    if (state.battery < 30) {
      if (ep === 1 && nightNum >= 4 && state.generatorCooldown <= 0) return '⚠ Pin < 30% → Quay Máy Phát Điện góc trái dưới hoặc dùng Pin [E]!';
      if (ep === 4 && state.batteryRackCd <= 0) return '⚠ Pin < 30% → Nạp khẩn cấp tại Tủ Ắc Quy góc phải dưới!';
      return '⚠ Pin < 30% → Tắt đèn pin [F] hoặc dùng Pin dự phòng [E]!';
    }
    if (state.hunger < 40) {
      return ep === 3 ? '🍳 Đói < 40% → Mở Kho Lạnh hoặc nấu cơm Bếp Ga!' : (ep === 5 ? '⚠ Đói < 40% → Dùng đồ ăn trong Kho đồ [E]!' : '🍜 Đói < 40% (chậm & run tay) → Mở Tủ lạnh hoặc dùng đồ ăn!');
    }
    if (state.air < 35) {
      return epCfg.allowVent
        ? `⚠ Tỉnh táo < 35% (ảo giác!) → Trấn an NPC / ăn nóng / hé ${epCfg.doorName}!`
        : '⚠ Tỉnh táo < 35% (ảo giác!) → Trấn an đồng đội hoặc ăn nóng ngay!';
    }
    if (!state.bloodTriggered) {
      if (nightNum === 2) return '📻 Mở khóa mới: Đài Radio bàn giữa · Chờ tin Lâm Hạo (P.403) trên WeChat [Q]';
      if (nightNum === 3) return '🪙 Mở khóa mới: Bùa Đồng Tiền cạnh cửa 404 · Cảnh giác NPC bị Mê Mẩn!';
      if (nightNum === 4) return '⚡⛓ Mở khóa mới: Máy Phát Điện (góc trái dưới) & Dây Xích An Toàn trên cửa 404';
      if (bossNow) return `🖋 ${epCfg.inkstoneName} (${state.talismanCount}/${bossNeed} bùa · ${epCfg.inkstoneSpot}) · Chuẩn bị phong ấn Boss ${bossFc}!`;
      if (ep === 2) return '🧪 Trạm 502 · Pha dự trữ 1 ống Huyết Thanh tại bàn thuốc & đọc Quy Tắc [R]';
      if (ep === 3) return '📅 Căn-tin 108 · Ghi nhớ ngày thật trong Quy Tắc [R] & canh Lịch Tường';
      if (ep === 4) return '📹 Phòng Máy Chủ 307 · Kiểm tra CCTV, Cửa Điện Từ & Quy Tắc [R]';
      if (ep === 5) return '🚌 Bến Xe Đêm · Kiểm tra Bốt Gác, Quy Tắc [R] & chuẩn bị nhiên liệu Xe Buýt';
      return '🌙 Chuẩn bị trước 00:00 · Đọc Quy Tắc [R] & WeChat [Q]';
    }
    if (bossNow) {
      return ep === 5
        ? `🖋 Tích bùa ${epCfg.inkstoneName} (${state.talismanCount}/${bossNeed}): đổ xăng / đẩy quái / nghe điện thoại / học nhanh`
        : `🖋 Tích bùa ${epCfg.inkstoneName} (${state.talismanCount}/${bossNeed}): đẩy quái / giải sự kiện / học nhanh`;
    }
    if (ep === 1 && nightNum >= 4 && !state.chainIntact) return '⛓ Dây Xích An Toàn đã đứt · Ra Cửa 404 sửa lại khi hành lang yên tĩnh!';
    if (ep === 5 && state.busFuel < 100 && nightNum >= 19) return `⛽ Nhiên liệu Xe Buýt: ${Math.round(state.busFuel)}% · Xách Can Xăng bên trái nạp vào xe!`;
    return `🩸 Sống sót đến 05:00 tại ${epCfg.shortName} · Cảnh giác ${epCfg.doorName} & giữ Pin`;
  }

  function spawnDoorDust(count = 10) {
    for (let i = 0; i < count; i++) {
      spawnParticle(
        'plaster',
        290 + Math.random() * 60,
        324 + Math.random() * 8,
        (Math.random() - 0.5) * 38,
        -18 - Math.random() * 24,
        0.55 + Math.random() * 0.45,
        Math.random() < 0.5 ? 2 : 3,
        220, 206, 186, 0.78, 56
      );
    }
  }

  function spawnFridgeFrost(count = 14) {
    for (let i = 0; i < count; i++) {
      spawnParticle(
        'frost',
        66 + Math.random() * 26,
        262 + Math.random() * 14,
        10 + Math.random() * 24,
        -2 + Math.random() * 8,
        1.6 + Math.random() * 0.65,
        4 + Math.random() * 4,
        165, 226, 255, 0.28, 0
      );
    }
  }

  function getNpcDialogue(npc, forceBlood = null) {
    if (!npc) return { zh: '', py: '', vi: '' };
    if (forceBlood === null && state.tranceEvent && state.tranceEvent.npcId === npc.id && state.tranceEvent.line) {
      return state.tranceEvent.line;
    }
    const isBloodMoon = forceBlood !== null ? Boolean(forceBlood) : Boolean(state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC);
    const nightKey = String((state.nightIdx || 0) + 1);
    const phaseKey = isBloodMoon ? 'after' : 'before';
    const map = state.story && state.story.npcDialogues;
    const nightMap = map && (map[nightKey] || map['1']);
    const phaseMap = nightMap && nightMap[phaseKey];
    const picked = phaseMap && phaseMap[npc.id];
    if (picked && picked.zh) return picked;
    return {
      zh: (npc.def && npc.def.zh) || '',
      py: (npc.def && npc.def.py) || '',
      vi: (npc.def && npc.def.vi) || '',
    };
  }

  function npcSay(npcId, msg, durMs = 4500) {
    const npc = state.npcs.find((n) => n.id === npcId);
    if (npc && !npc.exhausted) { npc.bubble = msg; npc.bubbleUntil = performance.now() + durMs; }
  }

  function refreshCanvasRect() {
    if (!canvas) { cachedCanvasRect = null; return; }
    const r = canvas.getBoundingClientRect();
    if (r && r.width > 0 && r.height > 0) {
      cachedCanvasRect = { left: r.left, top: r.top, width: r.width, height: r.height };
    }
  }

  function getCoverMetrics() {
    if (!canvas) return { scale: 1, offX: 0, offY: 0, w: CW, h: CH };
    if (!cachedCanvasRect) refreshCanvasRect();
    const r = cachedCanvasRect || { left: 0, top: 0, width: window.innerWidth || CW, height: window.innerHeight || CH };
    const scale = Math.max(r.width / CW, r.height / CH);
    return { rect: r, scale, offX: (r.width - CW * scale) / 2, offY: (r.height - CH * scale) / 2, w: r.width, h: r.height };
  }

  function clientToCanvas(clientX, clientY) {
    const m = getCoverMetrics();
    if (!m.rect) return { x: CW / 2, y: CH / 2 };
    const sx = (clientX - m.rect.left - m.offX) / m.scale;
    const sy = (clientY - m.rect.top - m.offY) / m.scale;
    if (state.phase === 'cutscene') return { x: sx, y: sy };
    const ec = getEffectiveCam();
    const dx = sx - CW / 2 - ec.tx;
    const dy = sy - CH / 2 - ec.ty;
    if (ec.rot) {
      const cos = Math.cos(-ec.rot);
      const sin = Math.sin(-ec.rot);
      return {
        x: (dx * cos - dy * sin) / ec.zoom + CW / 2,
        y: (dx * sin + dy * cos) / ec.zoom + CH / 2,
      };
    }
    return {
      x: dx / ec.zoom + CW / 2,
      y: dy / ec.zoom + CH / 2,
    };
  }

  function canvasToViewportPx(cx, cy) {
    const m = getCoverMetrics();
    if (state.phase === 'cutscene') {
      return { x: cx * m.scale + m.offX, y: cy * m.scale + m.offY };
    }
    const ec = getEffectiveCam();
    const dx = (cx - CW / 2) * ec.zoom;
    const dy = (cy - CH / 2) * ec.zoom;
    let sx, sy;
    if (ec.rot) {
      const cos = Math.cos(ec.rot);
      const sin = Math.sin(ec.rot);
      sx = dx * cos - dy * sin + CW / 2 + ec.tx;
      sy = dx * sin + dy * cos + CH / 2 + ec.ty;
    } else {
      sx = dx + CW / 2 + ec.tx;
      sy = dy + CH / 2 + ec.ty;
    }
    return { x: sx * m.scale + m.offX, y: sy * m.scale + m.offY };
  }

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
      voiceProfile: 'hao',
      portraitUrl: ASSET_URLS.portraitHao,
      x: startAtDoor ? 320 : 210, y: startAtDoor ? 316 : 162,
      homeX: 210, homeY: 162, patrolX: 468, patrolY: 256,
      targetX: 210, targetY: 162,
      breathPhase: 2.3, scaleX: 1, scaleY: 1, startleTimer: 0, exclTimer: 0,
      wanderTimer: 5.0, dir: 'down', walkFrame: 0, hunger: 95, exhausted: false, order: 'none', helpCd: 0, comfortCd: 0, bubble: '', bubbleUntil: 0,
    };
  }

  function addLinHaoNpc() {
    if (state.npcs.some((n) => n.id === 'linhao')) return;
    state.npcs.push(makeLinHaoNpc(true));
    npcSay('linhao', '谢谢你们开门！我叫林浩，403室撑不住了！(Cảm ơn đã cho vào!)', 5200);
  }

  function makeEpisodeNpc(opts) {
    return {
      id: opts.id,
      name: opts.name,
      zhName: opts.zhName,
      def: { id: opts.id, name: opts.name, zhName: opts.zhName, zh: opts.zh || '你好！', py: opts.py || 'Nǐ hǎo!', vi: opts.vi || 'Chào cậu!', hint: opts.hint || '', orderLabel: opts.orderLabel || '🛡 Hỗ trợ phòng thủ' },
      spriteKey: opts.spriteKey || 'xiaoming',
      voiceProfile: opts.voiceProfile || 'minh',
      portraitUrl: opts.portraitUrl || ASSET_URLS.portraitMinh,
      x: opts.x, y: opts.y,
      homeX: opts.x, homeY: opts.y,
      patrolX: opts.patrolX || opts.x, patrolY: opts.patrolY || opts.y,
      targetX: opts.x, targetY: opts.y,
      breathPhase: opts.breathPhase || 0.7, scaleX: 1, scaleY: 1, startleTimer: 0, exclTimer: 0,
      wanderTimer: 4.5, dir: opts.dir || 'down', walkFrame: 0, hunger: 100, exhausted: false, order: 'none', helpCd: 0, comfortCd: 0, bubble: '', bubbleUntil: 0,
    };
  }

  function createBuiltInRoommates(nightIdx = 0) {
    const ep = getEpisodeIdForNightIdx(nightIdx);
    const nightNum = nightIdx + 1;
    if (ep === 2) {
      const list = [
        makeEpisodeNpc({
          id: 'tinh', name: 'Trần Tĩnh', zhName: '陈静', spriteKey: 'tinh', voiceProfile: 'tinh',
          portraitUrl: ASSET_URLS.portraitTinh, x: 420, y: 196, patrolX: 416, patrolY: 238, dir: 'left', breathPhase: 0.4,
          hint: 'Có thể pha dự trữ tối đa 1 ống Huyết Thanh tại bàn thuốc giữa để cứu đồng đội bị cắn!',
          orderLabel: '🧪 Canh bàn pha Huyết Thanh & giữ tỉnh táo',
        }),
      ];
      if (nightNum >= 7) {
        list.push(makeEpisodeNpc({
          id: 'nhien', name: 'Tô Nhiên', zhName: '苏然', spriteKey: 'nhien', voiceProfile: 'nhien',
          portraitUrl: ASSET_URLS.portraitNhien, x: 174, y: 254, patrolX: 222, patrolY: 274, dir: 'right', breathPhase: 1.4,
          hint: 'Khi Crawler bò qua khe sát sàn, rọi Đèn pin [F] 2.2s hoặc bấm Bình Xịt Cồn sát cửa!',
          orderLabel: '🛡 Gác Cửa Sắt 502 (-35% sát thương Rush)',
        }));
      }
      return list;
    }
    if (ep === 3) {
      const list = [
        makeEpisodeNpc({
          id: 'vuong', name: 'Lão Vương', zhName: '老王', spriteKey: 'vuong', voiceProfile: 'vuong',
          portraitUrl: ASSET_URLS.portraitVuong, x: 118, y: 274, patrolX: 172, patrolY: 286, dir: 'right', breathPhase: 0.6,
          hint: 'Nhớ ngày thật trong Quy Tắc [R] — khi Lịch Tường nhảy sai lập tức chạy lại xé!',
          orderLabel: '🍳 Canh bếp & giữ Cửa Cuốn 108 (-35% sát thương)',
        }),
      ];
      if (nightNum >= 11) {
        list.push(makeEpisodeNpc({
          id: 'dao', name: 'Lục Dao', zhName: '陆瑶', spriteKey: 'dao', voiceProfile: 'dao',
          portraitUrl: ASSET_URLS.portraitDao, x: 384, y: 162, patrolX: 384, patrolY: 266, dir: 'left', breathPhase: 1.8,
          hint: 'Mèo Đen chạy tới gầm bàn inox nào xù lông rít thì lập tức rọi Đèn pin [F] xuống đó 2 giây!',
          orderLabel: '🐱 Quan sát Mèo Đen & cảnh báo gầm bàn',
        }));
      }
      return list;
    }
    if (ep === 4) {
      return [
        makeEpisodeNpc({
          id: 'chuminh', name: 'Chu Minh', zhName: '周明', spriteKey: 'chuminh', voiceProfile: 'chuminh',
          portraitUrl: ASSET_URLS.portraitChuMinh, x: 184, y: 266, patrolX: 214, patrolY: 280, dir: 'right', breathPhase: 0.5,
          hint: 'Mở CCTV kiểm tra quái hành lang Trái/Phải rồi khóa đúng Cửa Điện Từ 5 giây!',
          orderLabel: '💻 Hỗ trợ máy chủ & tiết kiệm pin CCTV',
        }),
        makeEpisodeNpc({
          id: 'covuong', name: 'Cô Vương', zhName: '王老师', spriteKey: 'covuong', voiceProfile: 'covuong',
          portraitUrl: ASSET_URLS.portraitCoVuong, x: 456, y: 266, patrolX: 428, patrolY: 280, dir: 'left', breathPhase: 1.9,
          hint: 'Khi Mưa Lạnh ập xuống, bật Máy Sưởi giữ Thân Nhiệt > 35% và nhớ tắt để tiết kiệm Pin!',
          orderLabel: '🔥 Canh Máy Sưởi & giữ vững tinh thần',
        }),
      ];
    }
    if (ep === 5) {
      return [
        makeEpisodeNpc({
          id: 'trieu', name: 'Lão Triệu', zhName: '老赵', spriteKey: 'trieu', voiceProfile: 'trieu',
          portraitUrl: ASSET_URLS.portraitTrieu, x: 382, y: 232, patrolX: 372, patrolY: 266, dir: 'left', breathPhase: 0.3,
          hint: 'Xách Can Xăng bên trái chạy sang Đầu Xe Buýt trả lời 1 câu để nạp +25% Nhiên Liệu!',
          orderLabel: '🚌 Kiểm tra động cơ & hộ tống nạp xăng',
        }),
        makeEpisodeNpc({
          id: 'ajie', name: 'A Kiệt', zhName: '阿杰', spriteKey: 'ajie', voiceProfile: 'kiet',
          portraitUrl: ASSET_URLS.portraitKiet, x: 244, y: 292, patrolX: 274, patrolY: 294, dir: 'right', breathPhase: 1.3,
          hint: 'Bấm Bảng Công Tắc ở ô kính Bốt Gác để bật Đèn Pha quét sạch Bóng Đen hoặc bấm Còi Hú giảm áp lực cổng!',
          orderLabel: '🛡 Gác Cổng Rào Sắt (-35% sát thương)',
        }),
        makeEpisodeNpc({
          id: 'nhien', name: 'Tô Nhiên', zhName: '苏然', spriteKey: 'nhien', voiceProfile: 'nhien',
          portraitUrl: ASSET_URLS.portraitNhien, x: 232, y: 206, patrolX: 256, patrolY: 220, dir: 'right', breathPhase: 2.1,
          hint: 'Nghe kỹ Điện Thoại Đỏ: đúng đồng đội thì Xác nhận (+15% Tỉnh táo), giọng giả lập tức Dập máy!',
          orderLabel: '☎ Canh Điện Thoại Đỏ & cảnh báo sương mù',
        }),
      ];
    }

    // Episode 1 (Dorm 404 — preserved 100%)
    const defs = (state.story && state.story.roommates) || [];
    const xmDef = defs[0] || { id: 'xiaoming', name: 'Tiểu Minh', zhName: '小明', zh: '你好！', py: 'Nǐ hǎo!', vi: 'Chào bạn!', hint: 'Tắt đèn khi Con Mắt quét!', orderLabel: '🪟 Canh & kéo rèm cửa sổ' };
    const ajDef = defs[1] || { id: 'ajie', name: 'A Kiệt', zhName: '阿杰', zh: '没关系！', py: 'Méi guānxi!', vi: 'Không sao đâu!', hint: 'Nhớ ăn đồ trong tủ lạnh!', orderLabel: '🛡 Ra giữ cửa (-35% sát thương)' };
    const list = [
      {
        id: 'xiaoming', name: xmDef.name, zhName: xmDef.zhName || '小明', def: xmDef, spriteKey: 'xiaoming',
        voiceProfile: 'minh',
        portraitUrl: ASSET_URLS.portraitMinh,
        x: 426, y: 158, homeX: 426, homeY: 158, patrolX: 396, patrolY: 148, targetX: 426, targetY: 158,
        breathPhase: 0.4, scaleX: 1, scaleY: 1, startleTimer: 0, exclTimer: 0,
        wanderTimer: 4.5, dir: 'left', walkFrame: 0, hunger: 100, exhausted: false, order: 'none', helpCd: 0, comfortCd: 0, bubble: '', bubbleUntil: 0,
      },
      {
        id: 'ajie', name: ajDef.name, zhName: ajDef.zhName || '阿杰', def: ajDef, spriteKey: 'ajie',
        voiceProfile: 'kiet',
        portraitUrl: ASSET_URLS.portraitKiet,
        x: 142, y: 244, homeX: 142, homeY: 244, patrolX: 212, patrolY: 256, targetX: 142, targetY: 244,
        breathPhase: 1.5, scaleX: 1, scaleY: 1, startleTimer: 0, exclTimer: 0,
        wanderTimer: 5.5, dir: 'right', walkFrame: 0, hunger: 100, exhausted: false, order: 'none', helpCd: 0, comfortCd: 0, bubble: '', bubbleUntil: 0,
      },
    ];
    // Night 3, 4, 5 (including direct jump from Title Screen): Lâm Hạo is already in Dorm 404!
    if (nightIdx >= 2) list.push(makeLinHaoNpc(false));
    return list;
  }

  function clearNpcTypewriter() {
    if (npcTypeInterval) { clearInterval(npcTypeInterval); npcTypeInterval = 0; }
  }

  function clearModalTimers() {
    if (overlayCloseTimer) { clearTimeout(overlayCloseTimer); overlayCloseTimer = 0; }
    activeModalCloseIds.forEach((id) => clearTimeout(id));
    activeModalCloseIds.clear();
    const layer = document.getElementById('rpg-overlay-layer');
    if (layer) modalCloseTimers.delete(layer);
    if (banishTimer) { clearTimeout(banishTimer); banishTimer = 0; }
    if (wechatTypingTimer) { clearTimeout(wechatTypingTimer); wechatTypingTimer = 0; }
    state.wechatTyping = false;
    clearNpcTypewriter();
  }

  function openModalAnimated(el) {
    if (!el) return;
    const prevTid = modalCloseTimers.get(el);
    if (prevTid) {
      clearTimeout(prevTid);
      activeModalCloseIds.delete(prevTid);
      modalCloseTimers.delete(el);
    }
    el.classList.remove('is-closing');
    el.classList.add('is-mounted');
    void el.offsetWidth;
    requestAnimationFrame(() => {
      if (el && !state.overlayClosing) el.classList.add('is-open');
    });
  }

  function closeModalAnimated(el, onClosed, ms = 220) {
    if (!el) { if (typeof onClosed === 'function') onClosed(); return; }
    const prevTid = modalCloseTimers.get(el);
    if (prevTid) {
      clearTimeout(prevTid);
      activeModalCloseIds.delete(prevTid);
      modalCloseTimers.delete(el);
    }
    el.classList.remove('is-open');
    el.classList.add('is-closing');
    const tid = setTimeout(() => {
      activeModalCloseIds.delete(tid);
      modalCloseTimers.delete(el);
      if (el) el.classList.remove('is-mounted', 'is-closing');
      if (typeof onClosed === 'function') onClosed();
    }, ms);
    modalCloseTimers.set(el, tid);
    activeModalCloseIds.add(tid);
    overlayCloseTimer = tid;
  }

  function startCutscene() {
    clearModalTimers();
    resetCam();
    state.phase = 'cutscene';
    state.paused = false;
    state.overlay = null;
    state.cutsceneSec = 0;
    state.cutsceneFired = new Set();
    Sfx.setAmbient('dusk', 0.6);
    renderShell();
    renderOverlayDom();
  }

  function clearDawnTimers() {
    if (dawnModalTimer) { clearTimeout(dawnModalTimer); dawnModalTimer = 0; }
    if (dawnCountRaf) { cancelAnimationFrame(dawnCountRaf); dawnCountRaf = 0; }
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
    const tid = setTimeout(() => {
      floatTextTimers.delete(tid);
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 1100);
    floatTextTimers.add(tid);
  }

  function showTitleScreen() {
    teardownBossWriter();
    clearDawnTimers();
    clearModalTimers();
    hideBloodMoonBanner();
    resetEpisodeRuntimeState();
    resetCam();
    clearParticles();
    seedAmbientDust();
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
    state.bloodMoonBlend = 1;
    resetBloodMoonShockwave(true);
    state.bloodMoonSeq.active = false;
    state.eclipseTimer = 5.5;
    state.bloodMoonAnimT = 1;
    state.eyelidOpen = 0.96;
    state.eyeBlinkTimer = 0;
    state.eyeTrail = [];
    state.eclipseEyeFired = true;
    state.shockwaves = [];
    state.curtainClosed = false;
    state.curtainProgress = 0;
    const saved = loadProgress();
    const previewIdx = saved ? saved.maxUnlockedNight : 0;
    state.npcs = createBuiltInRoommates(previewIdx);
    Sfx.setEpisode(1);
    Sfx.playBgm('title', 1.4);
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

  let warpTimerIn = 0;
  let warpTimerHold = 0;
  let warpTimerOut = 0;
  let warpSafeguard = 0;

  function clearWarpVisuals() {
    if (warpTimerIn) { clearTimeout(warpTimerIn); warpTimerIn = 0; }
    if (warpTimerHold) { clearTimeout(warpTimerHold); warpTimerHold = 0; }
    if (warpTimerOut) { clearTimeout(warpTimerOut); warpTimerOut = 0; }
    if (warpSafeguard) { clearTimeout(warpSafeguard); warpSafeguard = 0; }
    const vp = rootEl && rootEl.querySelector('.rpg-viewport-full');
    const warpEl = document.getElementById('rpg-warp-transition');
    if (vp) {
      vp.classList.remove('is-hud-reveal');
      vp.style.filter = 'none';
    }
    if (warpEl) {
      warpEl.classList.remove('is-closing', 'is-hold', 'is-opening');
      warpEl.style.display = 'none';
      warpEl.style.pointerEvents = 'none';
    }
  }

  function runNightWarpTransition(onMidpoint, targetNightIdx = null, fast = false) {
    clearWarpVisuals();
    const warpEl = document.getElementById('rpg-warp-transition');
    if (!warpEl) {
      if (typeof onMidpoint === 'function') onMidpoint();
      return;
    }
    // Resolve crisp title for Phase 2 beat
    const nights = (state.story && state.story.nights) || [];
    const saved = loadProgress();
    const resolvedIdx = targetNightIdx !== null && Number.isFinite(targetNightIdx)
      ? clamp(targetNightIdx, 0, Math.max(0, nights.length - 1))
      : (saved ? clamp(saved.currentNight || 0, 0, Math.max(0, nights.length - 1)) : 0);
    const nObj = nights[resolvedIdx];
    const cleanTitle = nObj
      ? `ĐÊM ${nObj.night} · ${String(nObj.title || '').replace(/^Đêm\s*\d+\s*:\s*/i, '')}`
      : `ĐÊM ${resolvedIdx + 1}`;

    const setTitleText = (el) => {
      const tEl = el && el.querySelector('.rpg-noir-title');
      if (tEl) tEl.textContent = cleanTitle;
    };

    const holdMs = fast ? 110 : 300;
    setTitleText(warpEl);
    warpEl.style.display = 'block';
    warpEl.style.pointerEvents = 'auto';
    void warpEl.offsetWidth;
    warpEl.classList.add('is-closing');

    // Phase 1 (180ms): Shutters close smoothly -> render target room sharp behind closed eyelids
    warpTimerIn = setTimeout(() => {
      warpTimerIn = 0;
      if (typeof onMidpoint === 'function') onMidpoint();
      // Re-query because renderShell() replaces innerHTML!
      const warp2 = document.getElementById('rpg-warp-transition');
      if (!warp2) { clearWarpVisuals(); return; }
      setTitleText(warp2);
      warp2.style.display = 'block';
      warp2.style.pointerEvents = 'auto';
      warp2.classList.add('is-hold');

      // Phase 2 (300ms roadmap / 110ms F9): Sharp crimson hairline + night title beat
      warpTimerHold = setTimeout(() => {
        warpTimerHold = 0;
        const warp3 = document.getElementById('rpg-warp-transition');
        const vp3 = rootEl && rootEl.querySelector('.rpg-viewport-full');
        if (vp3) vp3.classList.add('is-hud-reveal');
        if (warp3) {
          warp3.classList.remove('is-hold');
          warp3.classList.add('is-opening');
        }
        // Phase 3 (320ms): Eyelids part cleanly revealing 100% razor-sharp room
        warpTimerOut = setTimeout(() => {
          clearWarpVisuals();
        }, 330);
      }, holdMs);
    }, 180);

    // Hard safeguard: never leave transition stuck (max 1200ms)
    warpSafeguard = setTimeout(() => clearWarpVisuals(), 1200);
  }

  function spawnRoadmapNodeBurst(btnEl) {
    if (!btnEl) return;
    const host = btnEl.closest('.rpg-smap-node-wrap') || btnEl;
    const burst = document.createElement('div');
    burst.className = 'rpg-node-burst';
    let sparks = '<span class="rpg-node-ring r1"></span><span class="rpg-node-ring r2"></span>';
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const dist = 28 + Math.random() * 28;
      const dx = (Math.cos(ang) * dist).toFixed(1);
      const dy = (Math.sin(ang) * dist).toFixed(1);
      const col = i % 3 === 0 ? '#fde047' : '#f87171';
      sparks += `<span class="rpg-node-spark" style="--dx:${dx}px;--dy:${dy}px;--sc:${col};"></span>`;
    }
    burst.innerHTML = sparks;
    host.appendChild(burst);
    setTimeout(() => { if (burst.isConnected) burst.remove(); }, 580);

    // Pulse S-curve path highlight
    const svgPath = rootEl && rootEl.querySelector('.rpg-smap-svg .rpg-smap-glow-path');
    if (svgPath) {
      svgPath.classList.remove('is-pulse-surge');
      void svgPath.getBoundingClientRect();
      svgPath.classList.add('is-pulse-surge');
      setTimeout(() => svgPath.classList.remove('is-pulse-surge'), 520);
    }
  }

  function triggerRoomApertureReveal() {
    const vp = rootEl && rootEl.querySelector('.rpg-viewport-full');
    if (!vp) return;
    if (apertureTimer) { clearTimeout(apertureTimer); apertureTimer = 0; }
    vp.classList.remove('is-aperture-reveal');
    void vp.offsetWidth;
    vp.classList.add('is-aperture-reveal');
    apertureTimer = setTimeout(() => {
      apertureTimer = 0;
      const v2 = rootEl && rootEl.querySelector('.rpg-viewport-full');
      if (v2) v2.classList.remove('is-aperture-reveal');
    }, 580);
  }

  function enterPlayFromIntro() {
    if (state.phase !== 'nightIntro') return;
    const nightNum = state.nightIdx + 1;
    const night = curNight();
    const ep = curEpisodeId();
    const epCfg = curEpisodeConfig();
    state.phase = 'play';
    state.nightIntroTimer = 0;
    const spotMap = {
      2: ['radio'],
      3: ['coinCharm'],
      4: ['generator', 'door'],
      6: ['serumBench'],
      7: ['sprayBottle'],
      10: ['wallCalendar', 'gasStove'],
      11: ['ghostCounter'],
      14: ['cctvDesk', 'emDoorLeftBtn', 'emDoorRightBtn'],
      15: ['serverPc'],
      16: ['heater'],
      18: ['guardBoard', 'redPhone'],
      19: ['fuelCan', 'busFront'],
    };
    if (isBossNight()) state.unlockSpotlight = { ids: ['inkstone'], timer: 2.5 };
    else state.unlockSpotlight = spotMap[nightNum] ? { ids: spotMap[nightNum], timer: 2.5 } : null;
    renderShell();
    triggerRoomApertureReveal();
    state.npcs.forEach((npc) => {
      const d = getNpcDialogue(npc, false);
      if (d && d.zh) npcSay(npc.id, `${d.zh} (${d.vi})`, 5200);
    });
    const fc = (night && night.bossSeal && night.bossSeal.finalChar) || '门';
    const need = curBossSealCount();
    const customIntro = {
      2: '📻 Đêm 2 mở khóa: Đài Radio Dò Sóng (bàn giữa) & sắp có Lâm Hạo (P.403) tới gõ cửa!',
      3: '🪙 Đêm 3 mở khóa: Bùa Đồng Tiền (cạnh cửa 404) — cảnh giác sự kiện NPC Mê Mẩn!',
      4: '⚡⛓ Đêm 4 mở khóa: Máy Phát Điện Quay Tay (góc trái dưới) & Dây Xích An Toàn trên cửa 404!',
      6: '🧪 Trạm Cách Ly 502 · Pha dự trữ Huyết Thanh 血清 tại bàn thuốc & cảnh giác tiếng gõ Cửa Sắt 502!',
      7: '🪳 Đêm 7 · Cảnh giác Crawler bò sát sàn — dùng Đèn Pin [F] hoặc Bình Xịt Cồn sát Cửa Sắt 502!',
      8: '🩸 Đêm 8 · Nguy cơ Mưa Máu & Zombie Rush 3 câu dồn dập — chuẩn bị sẵn Huyết Thanh!',
      10: '📅 Căn-tin Đêm 108 · Ghi nhớ ngày thật trong Quy Tắc [R], xé Lịch Máu sai & nấu cơm Bếp Ga!',
      11: '🛎 Đêm 11 · Canh Ô Quầy Ma gọi món & theo dõi Mèo Đen cảnh báo Quái Gầm Bàn!',
      12: '🐾 Đêm 12 · Lịch Máu, Quầy Ma & Quái Gầm Bàn tấn công liên hoàn — giữ vững Cửa Cuốn 108!',
      14: '📹 Phòng Máy Chủ 307 · Soi CCTV 3 góc và khóa đúng Cửa Điện Từ Trái / Phải kịp lúc!',
      15: '💻 Đêm 15 · Đồng bộ giờ Máy Chủ 307 khi đồng hồ lệch & tiết kiệm Pin Tủ Ắc Quy!',
      16: '❄️ Đêm 16 · Cảnh báo Mưa Lạnh hạ Thân Nhiệt — bật Máy Sưởi góc trái dưới kịp thời!',
      18: '🚨 Cổng Sau & Bến Xe Đêm · Canh Điện Thoại Đỏ & Bảng Đèn Pha/Còi Hú ở ô kính Bốt Gác!',
      19: '⛽ Đêm 19 · Xách Can Xăng bên trái nạp đầy nhiên liệu Đầu Xe Buýt để chuẩn bị thoát hiểm!',
      20: '🚌 Đêm 20 · Áp sát bình minh — giữ vững Cổng Rào Sắt, nạp xăng & phân biệt Điện Thoại Đỏ!',
    };
    const introMsg = isBossNight()
      ? `🖋 ${night.title} — ${epCfg.inkstoneName} (${epCfg.inkstoneSpot}) đã kích hoạt! Tích ${need}/${need} bùa hoặc trụ tới 04:24 để phong ấn ${fc}!`
      : (customIntro[nightNum] || `🌙 ${night.title} — Trụ vững tới 05:00 tại ${epCfg.title}!`);
    showToast(introMsg, '', 5200);
  }

  function beginNight(idx, skipCurtain = false) {
    teardownBossWriter();
    clearDawnTimers();
    clearModalTimers();
    hideBloodMoonBanner();
    resetCam();
    clearParticles();
    seedAmbientDust();
    activeWriter = null;
    state.nightIdx = Math.max(0, Math.min(state.story.nights.length - 1, idx));
    const nightNum = state.nightIdx + 1;
    state.phase = skipCurtain ? 'play' : 'nightIntro';
    state.nightIntroTimer = skipCurtain ? 0 : 1.55;
    state.unlockSpotlight = null;
    state.dawnActive = false;
    state.dawnBlend = 0;
    state.nightQuizTotal = 0;
    state.nightQuizCorrect = 0;
    state.anyNpcExhausted = false;
    state.lastNightStars = 0;
    state.lastNightAcc = 100;
    state.paused = false;
    state.guideOpen = false;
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
    state.bloodMoonBlend = 0;
    resetBloodMoonShockwave(false);
    state.eclipseTimer = 0;
    state.bloodMoonAnimT = 0;
    state.eyelidOpen = 0;
    state.bloodMoonSeq = {
      active: false, t: 0,
      hitDone: false, npcStartled: false,
      silenceDipped: false, bgmSwitched: false,
      bannerShown: false, bannerHidden: false,
    };
    state.shockwaves = [];
    state.chromaTimer = 0;
    state.chromaAmp = 0;
    state.eclipseEyeFired = false;
    state.eyeBlink = 0;
    state.eyeBlinkTimer = 0;
    state.nextBlinkIn = 5.5 + Math.random() * 2.5;
    state.eyeTrail = [];
    state.eyeGazeX = 0;
    state.eyeGazeY = 0;
    state.doorHp = Math.max(70, Math.min(100, idx === 0 ? 100 : state.doorHp + 25));
    state.battery = Math.max(80, Math.min(100, idx === 0 ? 100 : state.battery + 30));
    state.hunger = 100;
    state.air = 100;
    state.hallucinationFlash = 0;
    state.hallucinationCd = 9;
    state.lockedDoorSec = 0;
    state.ventTimer = 0;
    state.batteryDeadTimer = 0;
    state.roomLightOn = true;
    state.boothLightAnim = 1;
    state.flashlightOn = false;
    state.blackoutActive = false;
    state.darkDurationSec = 0;
    state.curtainClosed = false;
    state.curtainProgress = 0;
    state.repairCooldown = 0;
    state.dispenserCooldown = 0;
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
    state.fridgeStock = { noodle: 2, baozi: 1, water: 1, tea: 1 };
    state.fridgeLightAmt = 0;
    state.eyeSweep = { phase: 'idle', timer: 0, nextIn: nightNum >= 3 ? (54 + Math.random() * 18) : (64 + Math.random() * 20), angle: 0, spotted: false };
    state.shadowLurker = null;
    state.windowShadow = { active: false, timer: 0 };
    state.bloodDrops = [];
    const rainCount = nightNum >= 4 ? 44 : 28;
    state.rain = Array.from({ length: rainCount }, (_, ri) => ({
      x: Math.random(), y: Math.random(),
      spd: ri % 2 === 0 ? (0.42 + Math.random() * 0.35) : (0.78 + Math.random() * 0.55),
      layer: ri % 2,
    }));
    state.spotsDone = new Set();
    state.npcs = createBuiltInRoommates(state.nightIdx);
    state.zombieAnim = null;
    state.doorOpenAmt = 0;
    state.doorShake = 0;
    state.screenFlash = 0;
    state.corridorShadow = { active: false, x: 294, dir: 1 };
    state.wechatFeed = [];
    state.wechatDelivered = new Set();
    state.wechatUnread = 0;
    state.wechatTyping = false;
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
    resetEpisodeRuntimeState();
    const epCfg = curEpisodeConfig();
    const sp = epCfg.playerSpawn || { x: 320, y: 266 };
    state.player = {
      x: sp.x, y: sp.y, vx: 0, vy: 0,
      scaleX: 1, scaleY: 1,
      dir: 'up', walkFrame: 0, moving: false,
      beamAngle: -Math.PI / 2,
    };

    const night = curNight();
    const rawPool = getLessonWords(state.story.hskLevel || 1, night.lessonNums || [1]);
    state.tonightWords = buildCleanVocabPool(rawPool, night.lessonNums || [1]);
    state.recentQuizWords = [];
    state.lessonDecks = Object.create(null);
    state.vocabDeck = createVocabDeck(state.tonightWords, state.recentQuizWords);
    state.eventQueue = buildNightEvents(night);

    Sfx.setEpisode(curEpisodeId());
    Sfx.playBgm('calm', 1.2);
    saveProgress(state.nightIdx, state.nightIdx);
    renderShell();
    if (skipCurtain) {
      triggerRoomApertureReveal();
      const spotMap = { 2: ['radio'], 3: ['coinCharm'], 4: ['generator', 'door'] };
      if (isBossNight()) state.unlockSpotlight = { ids: ['inkstone'], timer: 2.5 };
      else state.unlockSpotlight = spotMap[nightNum] ? { ids: spotMap[nightNum], timer: 2.5 } : null;
      showToast(`🌙 ${night.title} — Quản lý Cửa · Pin · Đói · Tỉnh táo đến 05:00!`, '', 4000);
    }
  }

  function triggerGameOver(reason) {
    if (state.devGodMode && isDevAccount()) return;
    if (state.phase === 'gameover' || state.phase === 'victory') return;
    teardownBossWriter();
    clearDawnTimers();
    clearModalTimers();
    hideBloodMoonBanner();
    state.bloodMoonSeq.active = false;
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
    addTrauma(0.95);
    triggerHitStop(0.06);
    state.zombieAnim = { x: 320, y: 332, targetY: state.player.y + 12, timer: 1.5, fatal: true };
    Sfx.slam(true);
    renderOverlayDom();
    updateHudDom();
  }

  function triggerCleanImpact(traumaAmt, onDone) {
    state.impactTimer = 0.35;
    state.impactVignette = 0.92;
    addTrauma(traumaAmt > 1 ? Math.min(1, traumaAmt / 18) : traumaAmt);
    triggerHitStop(0.05);
    state.pendingImpactFn = onDone || null;
    Sfx.slam(true);
  }

  function animateDawnStats() {
    if (dawnCountRaf) { cancelAnimationFrame(dawnCountRaf); dawnCountRaf = 0; }
    const el = document.getElementById('rpg-dawn-stats');
    if (!el) return;
    const tHp = Math.round(state.doorHp);
    const tAcc = state.lastNightAcc;
    const tBat = Math.round(state.battery);
    const tHun = Math.round(state.hunger);
    const startTs = performance.now();
    const dur = 600;
    const step = (now) => {
      if (!state.open) { dawnCountRaf = 0; return; }
      const p = easeOutCubic((now - startTs) / dur);
      const node = document.getElementById('rpg-dawn-stats');
      if (!node) { dawnCountRaf = 0; return; }
      node.textContent = `Cửa ${Math.round(tHp * p)}% · Chính xác ${Math.round(tAcc * p)}% · Pin ${Math.round(tBat * p)}% · Đói ${Math.round(tHun * p)}%.`;
      if (p < 1) dawnCountRaf = requestAnimationFrame(step);
      else dawnCountRaf = 0;
    };
    dawnCountRaf = requestAnimationFrame(step);
  }

  function getEpisodeIdForNightNum(nightNum) {
    const n = Number(nightNum) || 1;
    if (n <= 5) return 1;
    if (n <= 9) return 2;
    if (n <= 13) return 3;
    if (n <= 17) return 4;
    return 5;
  }

  function computeNightReward(nightNum, prevSaved, isDevSkip = false) {
    const epId = getEpisodeIdForNightNum(nightNum);
    const isBoss = BOSS_NIGHT_NUMS.has(Number(nightNum));
    if (isDevSkip) {
      return {
        sc: 0,
        inkCoins: 0,
        episodeBonusSc: 0,
        totalSc: 0,
        isBoss,
        episodeId: epId,
        skippedByDev: true,
      };
    }
    const baseSc = isBoss ? 200 : 100;
    const inkCoins = 150;
    const prevStars = Object.assign({}, (prevSaved && prevSaved.starsByNight) || {});
    prevStars[String(nightNum)] = Math.max(Number(prevStars[String(nightNum)]) || 0, 1);
    const prevClaimed = (prevSaved && prevSaved.claimedEpisodeBonuses) || {};
    const epNights = EPISODE_NIGHT_RANGES[epId] || [];
    const epCompletedAll = epNights.length > 0 && epNights.every((num) => Number(prevStars[String(num)]) >= 1);
    const episodeBonusSc = (epCompletedAll && !prevClaimed[String(epId)]) ? 50 : 0;
    return {
      sc: baseSc,
      inkCoins,
      episodeBonusSc,
      totalSc: baseSc + episodeBonusSc,
      isBoss,
      episodeId: epId,
      skippedByDev: false,
    };
  }

  function finishNight(opts = {}) {
    if (state.phase === 'nightDone' || state.phase === 'victory' || state.dawnActive) return;
    const isDevSkip = Boolean(opts && opts.isDevSkip);
    teardownBossWriter();
    clearDawnTimers();
    clearModalTimers();
    hideBloodMoonBanner();
    state.bloodMoonSeq.active = false;
    cam.targetZoom = 1; cam.targetX = 0; cam.targetY = 0;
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

    Sfx.stopAllLoops();
    Sfx.playBgm('dawn', 1.4);
    Sfx.dawn();
    state.dawnActive = true;
    state.dawnBlend = 0;

    // Rising golden dawn motes
    for (let i = 0; i < 24; i++) {
      spawnParticle(
        'dawn',
        90 + Math.random() * 460,
        240 + Math.random() * 110,
        (Math.random() - 0.5) * 14,
        -22 - Math.random() * 26,
        2.4 + Math.random() * 1.4,
        Math.random() < 0.5 ? 2 : 3,
        253, 224, 128, 0.78, -4
      );
    }

    const prevSaved = loadProgress();
    const reward = computeNightReward(nightNum, prevSaved, isDevSkip);
    state.lastNightReward = reward;
    const claimedEpToSave = (!isDevSkip && reward.episodeBonusSc > 0) ? reward.episodeId : null;

    if (isLast) {
      saveProgress(state.story.nights.length - 1, state.story.nights.length - 1, nightNum, stars, claimedEpToSave);
    } else {
      saveProgress(state.nightIdx + 1, state.nightIdx + 1, nightNum, stars, claimedEpToSave);
    }

    if (!isDevSkip && (reward.totalSc > 0 || reward.inkCoins > 0)) {
      const epCfgNow = curEpisodeConfig();
      const reasonTxt = reward.isBoss
        ? `血月宿舍 · Đêm Boss ${nightNum} (${epCfgNow.shortName})`
        : `血月宿舍 · Sống sót Đêm ${nightNum}`;
      if (window.__moyunBridge && typeof window.__moyunBridge.grantRpgReward === 'function') {
        window.__moyunBridge.grantRpgReward({
          sc: reward.totalSc,
          inkCoins: reward.inkCoins,
          reason: reasonTxt,
        });
      } else if (window.__moyunBridge && typeof window.__moyunBridge.awardCredits === 'function') {
        window.__moyunBridge.awardCredits(reward.totalSc);
      }
    }

    renderOverlayDom();
    updateHudDom();

    // 0.85s warm dawn wash across Canvas before opening summary modal with stat count-up & sequential star stamps!
    dawnModalTimer = setTimeout(() => {
      dawnModalTimer = 0;
      if (!state.open) return;
      state.phase = isLast ? 'victory' : 'nightDone';
      renderOverlayDom();
      updateHudDom();
      animateDawnStats();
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
  function normalizeVocabEntry(w) {
    if (!w) return null;
    const word = String(w.word || w.hanzi || w.cn || '').trim();
    const vi = String(w.vi || w.meaning || '').trim();
    const pinyin = String(w.pinyin || w.py || '').trim();
    if (!word || !vi) return null;
    return { word, pinyin, vi };
  }

  function buildCleanVocabPool(baseWords, lessonNums) {
    const out = [];
    const seen = new Set();
    const pushUnique = (w) => {
      const norm = normalizeVocabEntry(w);
      if (!norm || seen.has(norm.word)) return;
      seen.add(norm.word);
      out.push(norm);
    };
    (baseWords || []).forEach(pushUnique);
    if (out.length < 10) {
      const lv = (state.story && state.story.hskLevel) || 1;
      const nums = Array.isArray(lessonNums) && lessonNums.length ? lessonNums.map(Number) : [1];
      const maxL = Math.max(1, ...nums);
      const earlier = [];
      for (let i = 1; i <= maxL; i++) earlier.push(i);
      getLessonWords(lv, earlier).forEach(pushUnique);
      if (out.length < 10 && Array.isArray(state.tonightWords)) {
        state.tonightWords.forEach(pushUnique);
      }
      if (out.length < 10) {
        getLessonWords(lv, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]).forEach(pushUnique);
      }
    }
    return out;
  }

  function createVocabDeck(poolWords, sharedRecent) {
    const pool = [];
    const seen = new Set();
    (poolWords || []).forEach((w) => {
      const norm = normalizeVocabEntry(w);
      if (!norm || seen.has(norm.word)) return;
      seen.add(norm.word);
      pool.push(norm);
    });
    const recent = Array.isArray(sharedRecent) ? sharedRecent : [];
    const recentCap = Math.min(5, Math.max(0, pool.length - 1));
    let bag = [];
    let lastWord = null;

    const refillBag = () => {
      bag = shuffle(pool);
      if (bag.length > 1 && lastWord && bag[0].word === lastWord) {
        const swapIdx = 1 + Math.floor(Math.random() * (bag.length - 1));
        [bag[0], bag[swapIdx]] = [bag[swapIdx], bag[0]];
      }
    };

    const recordDrawn = (word) => {
      lastWord = word;
      if (recentCap <= 0) return;
      const idx = recent.indexOf(word);
      if (idx !== -1) recent.splice(idx, 1);
      recent.push(word);
      while (recent.length > recentCap) recent.shift();
    };

    const draw = (missedSet, excludeSet, allowMissedBoost = true) => {
      if (!pool.length) return null;
      if (pool.length === 1) {
        recordDrawn(pool[0].word);
        return pool[0];
      }
      const isBlocked = (w) => {
        if (!w) return true;
        if (excludeSet && excludeSet.has(w.word)) return true;
        if (recentCap > 0 && recent.includes(w.word)) return true;
        return false;
      };

      // ~25% gentle priority for missedWords, strictly respecting recentWords anti-repeat
      if (allowMissedBoost && missedSet && missedSet.size > 0 && Math.random() < 0.25) {
        const missedCands = pool.filter((w) => missedSet.has(w.word) && !isBlocked(w));
        if (missedCands.length) {
          const pickedMissed = shuffle(missedCands)[0];
          const bIdx = bag.findIndex((x) => x.word === pickedMissed.word);
          if (bIdx !== -1) bag.splice(bIdx, 1);
          recordDrawn(pickedMissed.word);
          return pickedMissed;
        }
      }

      if (!bag.length) refillBag();
      let pickIdx = bag.findIndex((w) => !isBlocked(w));
      if (pickIdx === -1) {
        refillBag();
        pickIdx = bag.findIndex((w) => !isBlocked(w));
      }
      let chosen = null;
      if (pickIdx !== -1) {
        chosen = bag.splice(pickIdx, 1)[0];
      } else {
        // Fallback when recent window overlaps all remaining words (still avoids excludeSet)
        const avail = shuffle(pool.filter((w) => !(excludeSet && excludeSet.has(w.word)) && w.word !== lastWord));
        chosen = avail[0] || pool.find((w) => !(excludeSet && excludeSet.has(w.word))) || pool[0];
        const bIdx = bag.findIndex((x) => x.word === chosen.word);
        if (bIdx !== -1) bag.splice(bIdx, 1);
      }
      recordDrawn(chosen.word);
      return chosen;
    };

    const drawMany = (count, missedSet, allowMissedBoost = true) => {
      const want = Math.max(1, count);
      const out = [];
      const batchSeen = new Set();
      for (let i = 0; i < want; i++) {
        const w = draw(missedSet, batchSeen, allowMissedBoost);
        if (!w) break;
        if (batchSeen.has(w.word) && out.length >= pool.length) break;
        batchSeen.add(w.word);
        out.push(w);
      }
      return out;
    };

    return { pool, draw, drawMany, refillBag };
  }

  function pickQuizWords(count) {
    if (!state.vocabDeck) {
      const night = curNight();
      const base = state.tonightWords.length
        ? state.tonightWords
        : getLessonWords((state.story && state.story.hskLevel) || 1, (night && night.lessonNums) || [1]);
      state.tonightWords = buildCleanVocabPool(base, (night && night.lessonNums) || [1]);
      state.vocabDeck = createVocabDeck(state.tonightWords, state.recentQuizWords);
    }
    return state.vocabDeck.drawMany(Math.max(1, count), state.missedWords, true);
  }

  function buildVocabQuestion(target, customPool) {
    const tNorm = normalizeVocabEntry(target) || target;
    const tVi = String(tNorm.vi || '').trim().toLowerCase();
    const sources = [];
    if (Array.isArray(customPool)) sources.push(...customPool);
    if (Array.isArray(state.tonightWords)) sources.push(...state.tonightWords);
    if (sources.length < 6) {
      const night = curNight();
      sources.push(...buildCleanVocabPool(sources, (night && night.lessonNums) || [1]));
    }
    const seenWords = new Set([tNorm.word]);
    const seenMeanings = new Set([tVi]);
    const uniqueCands = [];
    for (let i = 0; i < sources.length; i++) {
      const w = normalizeVocabEntry(sources[i]);
      if (!w) continue;
      const viKey = w.vi.trim().toLowerCase();
      if (seenWords.has(w.word) || seenMeanings.has(viKey)) continue;
      seenWords.add(w.word);
      seenMeanings.add(viKey);
      uniqueCands.push(w);
    }
    const distractors = shuffle(uniqueCands).slice(0, 2);
    return { target: tNorm, options: shuffle([tNorm, ...distractors]) };
  }

  function togglePauseMenu(forceState) {
    if (!state.open || state.phase !== 'play') return false;
    if (state.overlay === 'defense' || state.overlay === 'boss') return false;
    const wantPause = typeof forceState === 'boolean' ? forceState : !(state.paused || state.overlay === 'pause');
    if (wantPause) {
      state.paused = true;
      openOverlay('pause');
    } else {
      state.paused = false;
      if (state.overlay === 'pause') closeOverlay();
      else { renderOverlayDom(); updateHudDom(); }
    }
    return true;
  }

  function openOverlay(name) {
    clearModalTimers();
    keys.w = keys.a = keys.s = keys.d = false;
    state.autoWalk = null;
    state.overlayClosing = false;
    state.overlay = name;
    if (name === 'wechat') Sfx.phoneOpen();
    else if (name === 'rules') Sfx.paperRustle();
    renderOverlayDom();
    updateHudDom();
  }

  function clearTransientQuizContexts(closedName) {
    if (closedName === 'fuelQuiz') state.fuelQuizCtx = null;
    else if (closedName === 'serumBench') state.serumCtx = null;
    else if (closedName === 'radio') state.radioCtx = null;
    else if (closedName === 'tranceWake') state.tranceWakeCtx = null;
    else if (closedName === 'generator') state.generatorCtx = null;
    else if (closedName === 'chainRepair') state.chainRepairCtx = null;
  }

  function closeOverlay(immediate = false) {
    if (state.overlay === 'defense' || state.overlay === 'boss') return;
    const prevName = state.overlay;
    if (prevName === 'pause') state.paused = false;
    clearNpcTypewriter();
    if (immediate || !prevName) {
      clearModalTimers();
      clearTransientQuizContexts(prevName);
      state.overlay = null;
      state.overlayClosing = false;
      renderOverlayDom();
      updateHudDom();
      return;
    }
    if (state.overlayClosing) return;
    if (prevName === 'rules') Sfx.paperRustle();
    state.overlayClosing = true;
    const layer = document.getElementById('rpg-overlay-layer');
    closeModalAnimated(layer, () => {
      clearTransientQuizContexts(prevName);
      state.overlay = null;
      state.overlayClosing = false;
      renderOverlayDom();
      updateHudDom();
    }, 220);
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
    const nums = Array.isArray(lessonNums) && lessonNums.length ? lessonNums.map(Number) : [1];
    const key = nums.slice().sort((a, b) => a - b).join(',');
    if (!state.lessonDecks) state.lessonDecks = Object.create(null);
    if (!state.lessonDecks[key]) {
      const raw = getLessonWords((state.story && state.story.hskLevel) || 1, nums);
      const clean = buildCleanVocabPool(raw, nums);
      state.lessonDecks[key] = createVocabDeck(clean, state.recentQuizWords);
    }
    return state.lessonDecks[key].draw(state.missedWords, null, Boolean(preferMissed));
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
    const baseMax = state.nightIdx >= 3 ? 8.5 : (state.nightIdx >= 1 ? 9.5 : 11.0);
    const maxTime = state.hunger < 25 ? Math.max(7.0, baseMax - 1.2) : baseMax;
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
      showToast('🍜 Đã lấy Mì ly (方便面) — đem ra Ấm đun bàn giữa nấu 8s (+38% Đói · +15% Tỉnh táo)!', 'ok', 3600);
      renderOverlayDom();
      updateHudDom();
      return;
    }
    const hGain = foodId === 'noodle' ? (cookHot ? (f.hungerCooked || 38) : (f.hungerRaw || 14)) : (f.hunger || 0);
    const airGain = foodId === 'noodle' ? (cookHot ? (f.airCooked || 15) : 0) : (f.air || 0);
    state.hunger = Math.min(100, state.hunger + hGain);
    if (airGain) state.air = Math.min(100, state.air + airGain);
    if (f.doorHp) state.doorHp = Math.min(100, state.doorHp + f.doorHp);
    Sfx.pickup();
    const extra = [airGain ? `+${airGain}% Tỉnh táo` : '', f.doorHp ? `+${f.doorHp}% HP cửa` : ''].filter(Boolean).join(', ');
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
    else if (mode === 'serumBench') { ctxObj = state.serumCtx; q = ctxObj && ctxObj.q; }
    else if (mode === 'fuelQuiz') { ctxObj = state.fuelQuizCtx; q = ctxObj && ctxObj.q; }

    if (!ctxObj || !q || ctxObj.locked) return;
    ctxObj.locked = true;
    const ok = wordPicked === q.target.word;
    const wrongBatPen = state.nightIdx >= 2 ? 18 : 15;
    state.nightQuizTotal += 1;
    if (ok) state.nightQuizCorrect += 1;

    if (ok) {
      btn.classList.add('is-ok');
      Sfx.ok();
      if (q.target && q.target.word) state.missedWords.delete(q.target.word);
    }
    else {
      btn.classList.add('is-err');
      Sfx.wrong();
      state.missedWords.add(q.target.word);
      state.battery = Math.max(0, state.battery - wrongBatPen);
      state.screenFlash = 0.4;
      state.flashColor = '239,68,68';
      addTrauma(0.38);
      if (mode === 'defense') {
        const isRush = Boolean(state.zombieRush && state.zombieRush.phase === 'rush');
        state.doorHp = Math.max(0, state.doorHp - (isRush ? 14 : 8));
        if (isRush && !state.infectedNpcId && Math.random() < 0.5 && typeof triggerEp2NpcBite === 'function') {
          triggerEp2NpcBite();
        }
      }
      const batWrap = document.getElementById('rpg-stat-bat');
      if (batWrap) { batWrap.classList.remove('bat-shake'); void batWrap.offsetWidth; batWrap.classList.add('bat-shake'); }
      updateHudDom();
    }

    if (quizPickTimer) clearTimeout(quizPickTimer);
    quizPickTimer = setTimeout(() => {
      quizPickTimer = 0;
      if (!state.open || state.phase !== 'play') return;
      if (state.doorHp <= 0) { triggerGameOver('Cửa phòng đã vỡ toang!'); return; }
      if (!ok) {
        ctxObj.locked = false;
        ctxObj.feedback = { type: 'err', text: `⚡ Sai rồi (-${wrongBatPen}% Pin)! Đáp án là ${q.target.word} (${q.target.pinyin}).` };
        renderOverlayDom();
        return;
      }

      if (mode === 'serumBench') {
        state.serumCount = 1;
        state.serumCtx = null;
        state.overlay = null;
        Sfx.serumBrew();
        spawnFloatText('🧪 +1 Huyết Thanh 血清', '#67e8f9');
        showToast('🧪 Pha thành công 1 ống Huyết Thanh (血清)! Bấm vào đồng đội bị cắn để tiêm ngay.', 'ok', 4200);
        renderOverlayDom();
        updateHudDom();
        return;
      }
      if (mode === 'fuelQuiz') {
        state.carryingFuel = false;
        state.busFuel = Math.min(100, state.busFuel + 25);
        state.fuelQuizCtx = null;
        state.overlay = null;
        Sfx.fuelPour();
        spawnFloatText(`⛽ +25% Xăng (${Math.round(state.busFuel)}%)`, '#fde047');
        showToast(`🚌 Đã nạp +25% nhiên liệu cho Xe Buýt Đêm (${Math.round(state.busFuel)}%/100%)!`, 'ok', 4200);
        if (state.busFuel >= 100 && isBossNight()) addBossTalisman('đổ đầy bình xăng Xe Buýt');
        renderOverlayDom();
        updateHudDom();
        return;
      }

      if (mode === 'radio') {
        state.radioCooldown = 40;
        const upcoming = state.eventQueue.find((ev) => !ev.fired && ev.type === 'knock' && ev.knock);
        if (upcoming && upcoming.knock) {
          const isZ = Boolean(upcoming.knock.isZombie);
          const fc = {
            isZombie: isZ,
            bonusSupply: !isZ,
            label: isZ
              ? '⚠ TÍN HIỆU NHIỄU ĐỎ: Lượt gõ cửa tiếp theo là QUÁI VẬT GIẢ DẠNG!'
              : (upcoming.knock.isHaoArrival ? '✓ TÍN HIỆU TRONG: Lâm Hạo (P.403) sắp tới gõ cửa xin trú nhờ (+thưởng tiếp tế)!' : '✓ TÍN HIỆU TRONG: Lượt gõ cửa tiếp theo là NGƯỜI THẬT — mở đúng sẽ nhận thêm gói tiếp tế thưởng!'),
          };
          state.nextKnockForecast = fc;
          showToast(`📻 ${fc.label}`, isZ ? 'err' : 'ok', 5200);
        } else {
          const night = curNight();
          const hints = (night && night.radioHints) || ['Đọc kỹ câu tiếng Trung qua mắt thần trước khi mở cửa!'];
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
        // Successfully repelled Zombie -> banish card flash + night-scaled breather!
        const card = rootEl && rootEl.querySelector('.rpg-syslock-card');
        if (card) card.classList.add('is-banish');
        addTrauma(0.28);
        if (banishTimer) clearTimeout(banishTimer);
        banishTimer = setTimeout(() => {
          banishTimer = 0;
          if (!state.open) return;
          const wasRush = Boolean(state.zombieRush);
          state.defenseCtx = null;
          state.overlay = null;
          state.activeEvent = null;
          if (wasRush) {
            state.zombieRush = null;
            state.bloodRainActive = false;
            Sfx.bloodRainStop();
          }
          if (state.bloodTriggered) Sfx.playBgm('bloodmoon', 1.2);
          state.doorShake = 0;
          startEventBreather();
          addBossTalisman(wasRush ? 'đẩy lùi Zombie Rush' : 'đẩy lùi Zombie');
          showToast(wasRush ? '🛡 Đẩy lùi toàn bộ đợt Zombie Rush! Mưa máu tạm ngớt.' : '🛡 Đẩy lùi Zombie thành công! Cửa đã yên tĩnh trở lại.', 'ok', 3600);
          renderOverlayDom();
          updateHudDom();
        }, 250);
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
    const radioBonus = Boolean(state.nextKnockForecast && state.nextKnockForecast.bonusSupply && !k.isZombie);
    state.nextKnockForecast = null;

    if (action === 'open') {
      if (!k.isZombie) {
        state.overlay = null;
        state.activeEvent = null;
        state.doorOpenAmt = 1;
        state.lockedDoorSec = 0;
        state.air = Math.min(100, state.air + 30);
        state.doorHp = Math.min(100, state.doorHp + 8);
        startEventBreather();
        Sfx.pickup();
        if (radioBonus) {
          state.fridgeStock.noodle += 1;
          state.inventory.push('battery');
        }
        const bonusTxt = radioBonus ? ' + 📻 Thưởng Radio (+1 Mì ly & +1 Pin dự phòng)!' : '';
        if (k.isHaoArrival) {
          addLinHaoNpc();
          state.battery = Math.min(100, state.battery + 15);
          state.fridgeStock.baozi += 1;
          showToast(`🧑 Lâm Hạo (林浩, P.403) đã vào phòng! Hỗ trợ sửa cửa +20% HP (ăn nhanh hơn +25%)!${bonusTxt}`, 'ok', 5200);
        } else {
          state.battery = Math.min(100, state.battery + 24);
          state.fridgeStock.noodle += 1;
          state.fridgeStock.baozi += 1;
          state.fridgeStock.water += 1;
          npcSay('ajie', '太好了！有补给了！(Có đồ tiếp tế mới vào tủ lạnh rồi!)', 4500);
          showToast(`📦 Người thật (${k.reason})! +24% Pin & tiếp tế vào Tủ lạnh!${bonusTxt}`, 'ok', 5000);
        }
        renderOverlayDom();
        updateHudDom();
      } else {
        // MISTAKENLY OPENED FOR ZOMBIE -> Clean 0.35s impact shake + crimson corner vignette + heavy slam -> System Lock!
        const chainSaved = Boolean(state.chainIntact);
        if (chainSaved) state.chainIntact = false;
        const dmg = chainSaved ? 14 : 28;
        const reqQ = state.nightIdx >= 2 ? 3 : 2;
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
            startSystemLockDefense(Math.max(1, reqQ - 1));
          } else {
            showToast(`⚠ MỞ NHẦM ZOMBIE! ${k.reason} (-28% HP cửa) — Giải Hệ Thống ngay!`, 'err', 4500);
            startSystemLockDefense(reqQ);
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
        startSystemLockDefense(state.nightIdx >= 2 ? 3 : 2);
      } else {
        state.activeEvent = null;
        state.battery = Math.max(0, state.battery - 10);
        startEventBreather();
        Sfx.wrong();
        showToast(`Chặn nhầm người thật (${k.reason}). Mất 10% Pin & lỡ tiếp tế!`, 'err', 4200);
        renderOverlayDom();
        updateHudDom();
      }
    }
  }

  function teardownBossFx() {
    if (bossFxRaf) { cancelAnimationFrame(bossFxRaf); bossFxRaf = 0; }
    if (typeof bossFxCleanup === 'function') {
      try { bossFxCleanup(); } catch (_) {}
      bossFxCleanup = null;
    }
  }

  function mountBossFxCanvas() {
    teardownBossFx();
    const fx = document.getElementById('rpg-boss-fx');
    const stage = document.getElementById('rpg-boss-writer');
    if (!fx || !stage) return;
    const fctx = fx.getContext('2d');
    if (!fctx) return;

    const embers = [];
    let drawing = false;
    let lastX = 0, lastY = 0;

    const spawnEmbers = (x, y, count) => {
      for (let i = 0; i < count; i++) {
        if (embers.length >= 64) embers.shift();
        embers.push({
          x: x + (Math.random() - 0.5) * 6,
          y: y + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 34,
          vy: -14 - Math.random() * 28,
          life: 0.35 + Math.random() * 0.3,
          maxLife: 0.65,
          size: 1.5 + Math.random() * 2.2,
          gold: Math.random() < 0.32,
        });
      }
    };

    const toLocal = (ev) => {
      const r = fx.getBoundingClientRect();
      return {
        x: ((ev.clientX - r.left) / Math.max(1, r.width)) * fx.width,
        y: ((ev.clientY - r.top) / Math.max(1, r.height)) * fx.height,
      };
    };
    const onDown = (ev) => {
      drawing = true;
      const pt = toLocal(ev);
      lastX = pt.x; lastY = pt.y;
      spawnEmbers(pt.x, pt.y, 4);
    };
    const onMove = (ev) => {
      if (!drawing) return;
      const pt = toLocal(ev);
      if (Math.hypot(pt.x - lastX, pt.y - lastY) >= 4) {
        lastX = pt.x; lastY = pt.y;
        spawnEmbers(pt.x, pt.y, 2);
      }
    };
    const onUp = () => { drawing = false; };

    stage.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    bossFxCleanup = () => {
      stage.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };

    let prevTs = 0;
    const tick = (now) => {
      if (!state.open || state.overlay !== 'boss') { teardownBossFx(); return; }
      const dt = prevTs ? Math.min((now - prevTs) / 1000, 0.05) : 0.016;
      prevTs = now;
      fctx.clearRect(0, 0, fx.width, fx.height);
      for (let i = embers.length - 1; i >= 0; i--) {
        const em = embers[i];
        em.x += em.vx * dt;
        em.y += em.vy * dt;
        em.vy += 28 * dt;
        em.life -= dt;
        if (em.life <= 0) { embers.splice(i, 1); continue; }
        const a = clamp(em.life / em.maxLife, 0, 1);
        fctx.fillStyle = em.gold
          ? `rgba(253,224,71,${(a * 0.9).toFixed(2)})`
          : `rgba(239,68,68,${(a * 0.92).toFixed(2)})`;
        fctx.fillRect(Math.round(em.x), Math.round(em.y), em.size, em.size);
      }
      bossFxRaf = requestAnimationFrame(tick);
    };
    bossFxRaf = requestAnimationFrame(tick);
  }

  function teardownBossWriter() {
    if (bossHintTimer) { clearTimeout(bossHintTimer); bossHintTimer = 0; }
    if (bossNextTimer) { clearTimeout(bossNextTimer); bossNextTimer = 0; }
    if (bossStampTimer) { clearTimeout(bossStampTimer); bossStampTimer = 0; }
    teardownBossFx();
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

    const lessons = (Array.isArray(sealCfg.poolLessons) && sealCfg.poolLessons.length)
      ? sealCfg.poolLessons
      : ((night && Array.isArray(night.lessonNums) && night.lessonNums.length)
        ? night.lessonNums
        : ((state.story && state.story.lessons) || [1, 2, 3]));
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
    mountBossWriter();
  }

  function triggerBossDefeat(reason) {
    teardownBossWriter();
    state.bossCtx = null;
    state.overlay = null;
    state.overlayClosing = false;
    state.doorOpenAmt = 1;
    spawnDoorDust(24);
    renderOverlayDom();
    triggerCleanImpact(0.95, () => triggerGameOver(reason));
  }

  function completeCurrentBossSeal() {
    const bctx = state.bossCtx;
    if (!bctx || bctx.advancing) return;
    bctx.advancing = true;
    Sfx.stampThud();
    Sfx.ok();
    triggerHitStop(0.055);
    addTrauma(0.45);

    const box = document.getElementById('rpg-boss-writer');
    if (box) box.classList.add('is-sealed');
    const stampEl = document.getElementById('rpg-boss-stamp');
    if (stampEl) { stampEl.classList.remove('is-stamped'); void stampEl.offsetWidth; stampEl.classList.add('is-stamped'); }
    const noteEl = document.getElementById('rpg-boss-note');
    if (noteEl) {
      noteEl.className = 'rpg-boss-note ok';
      noteEl.textContent = `✓ Ấn phong ấn ${bctx.idx + 1}/${bctx.queue.length} đã đóng triện hoàn tất!`;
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
        mountBossWriter();
      } else {
        const totalSeals = bctx.queue.length;
        teardownBossWriter();
        state.bossCtx = null;
        state.doorHp = 100;
        state.shockwaves.push({ r: 16, maxR: 920, alpha: 0.92, width: 6, col: '251,191,36', spd: 760 });
        state.screenFlash = 0.68;
        state.flashColor = '251,191,36';
        addTrauma(0.62);
        showToast(`🧧 ĐẠI TRẬN CHU SA ${totalSeals}/${totalSeals} HOÀN TẤT! Vết nứt đã khép — Bình minh 05:00 đang lên!`, 'ok', 4800);
        finishNight();
      }
    }, 680);
  }

  function triggerBossHintFlash() {
    const bctx = state.bossCtx;
    if (!bctx || bctx.advancing || bctx.hintCd > 0 || bctx.hintFlashActive || !activeWriter) return;
    const talIdx = state.inventory.indexOf('talisman');
    if (talIdx !== -1) {
      state.inventory.splice(talIdx, 1);
      showToast('🧧 Đã đốt 1 Bùa chu sa — Lóe nét phong ấn trong 1 giây!', 'ok', 2200);
    } else if (state.battery >= 15) {
      state.battery = Math.max(0, state.battery - 12);
      showToast('✨ Đổi -12% Pin — Lóe nét phong ấn trong 1 giây!', '', 2200);
    } else {
      state.doorHp = Math.max(1, state.doorHp - 12);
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

  function mountBossWriter() {
    teardownBossWriter();
    const bctx = state.bossCtx;
    const box = document.getElementById('rpg-boss-writer');
    if (!box || !bctx) return;
    const item = bctx.queue[bctx.idx];
    if (!item) return;

    box.classList.remove('is-mistake', 'is-flash-hint', 'is-sealed');
    const stampEl = document.getElementById('rpg-boss-stamp');
    if (stampEl) stampEl.classList.remove('is-stamped');
    mountBossFxCanvas();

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
            mountBossWriter();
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
          state.doorHp = Math.max(0, state.doorHp - 6);
          addTrauma(0.35);
          triggerHitStop(0.045);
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
            triggerBossDefeat(`Viết sai quá nhiều nét — Boss Trăng Máu đã tông vỡ ${curEpisodeConfig().doorName}!`);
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
    } else if (itemId === 'tea') {
      state.inventory.splice(idx, 1);
      state.hunger = Math.min(100, state.hunger + 14);
      state.air = Math.min(100, state.air + 16);
      state.doorHp = Math.min(100, state.doorHp + 16);
      Sfx.pickup();
      spawnFloatText('🍵 +14% Đói · +16% Tỉnh táo', '#fde68a');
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
    if (state.phase !== 'play' || state.paused || state.overlay || state.bloodMoonSeq.active || !tgt) return;

    if (tgt.id === 'window') {
      Sfx.curtain();
      state.curtainClosed = !state.curtainClosed;
      if (state.curtainClosed && state.windowShadow.active) {
        state.windowShadow.active = false;
        state.windowShadow.timer = 0;
        startEventBreather();
        showToast('🪟 Đã kéo rèm kịp lúc! Bóng đen đã biến mất.', 'ok', 3200);
      }
      return;
    }
    if (tgt.id === 'fridge') {
      if (state.blackoutActive && !state.flashlightOn) { showToast('⚡ Đang mất điện! Bật đèn pin [F] mới soi được tủ lạnh!', 'err', 2600); return; }
      Sfx.fridgeOpen();
      spawnFridgeFrost(16);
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
      spawnFloatText('💧 +10% Tỉnh táo · +6% Đói', '#7dd3fc');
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
      spawnFloatText('🫖 Đang nấu mì (8s)', '#fde68a');
      updateHudDom();
      return;
    }
    // ---- EPISODE 2 (WARD 502) INTERACTIONS ----
    if (tgt.id === 'serumBench') {
      if (state.serumCount >= 1) {
        showToast('🧪 Đã pha sẵn 1/1 ống Huyết Thanh dự phòng!', 'ok', 2600);
        return;
      }
      const w = pickSpecificLessonWord([4, 5, 6], true);
      if (w) {
        state.serumCtx = { q: buildVocabQuestion(w), locked: false, feedback: null };
        Sfx.switchClick();
        openOverlay('serumBench');
      }
      return;
    }
    if (tgt.id === 'sprayBottle') {
      if (state.sprayCd > 0) {
        showToast(`🧴 Bình Xịt Cồn đang hồi (${Math.ceil(state.sprayCd)}s)…`, '', 2000);
        return;
      }
      Sfx.sprayAlcohol();
      state.sprayCd = 18;
      if (state.crawler) {
        state.crawler = null;
        startEventBreather();
        spawnFloatText('🧴 Xua Crawler!', '#86efac');
        showToast('✓ Đã xịt cồn đuổi Zombie Bò Khe Sàn trở lại lỗ thông gió!', 'ok', 3200);
      } else {
        showToast('🧴 Đã xịt khử khuẩn quanh cửa 502!', '', 2400);
      }
      updateHudDom();
      return;
    }
    // ---- EPISODE 3 (CANTEEN 108) INTERACTIONS ----
    if (tgt.id === 'wallCalendar') {
      const night = curNight();
      const cal = (night && night.calendarData) || {
        real: { zh: '九月十二号 · 星期四', py: 'Jiǔyuè shíèr hào · Xīngqīsì', vi: 'Ngày 12 tháng 9 · Thứ Năm' },
        fakes: [{ zh: '九月十三号 · 星期日', py: 'Jiǔyuè shísān hào · Xīngqīrì', vi: 'Ngày 13 tháng 9 · Chủ Nhật' }],
      };
      if (!state.calendarAnomaly) {
        showToast(`📅 Lịch tường đúng ngày thật: ${cal.real.zh} (${cal.real.vi})`, 'ok', 3400);
        return;
      }
      Sfx.paperRustle();
      openOverlay('calendarFix');
      return;
    }
    if (tgt.id === 'ghostCounter') {
      if (!state.ghostOrder) {
        showToast('🛎 Ô quầy chia cơm đang im lặng — để ý khi chuông đồng reo!', '', 2600);
        return;
      }
      Sfx.counterBell();
      openOverlay('ghostCounter');
      return;
    }
    if (tgt.id === 'gasStove') {
      if (state.stoveCooldown > 0) {
        showToast(`🍳 Bếp Ga đang nguội (chờ ${Math.ceil(state.stoveCooldown)}s)…`, '', 2000);
        return;
      }
      state.stoveCooldown = 35;
      state.hunger = Math.min(100, state.hunger + 45);
      state.air = Math.min(100, state.air + 15);
      Sfx.kettleDone();
      spawnFloatText('🍳 +45% Đói · +15% Tỉnh táo', '#fde68a');
      showToast('🍳 Đã hâm nóng cơm nóng trên Bếp Ga Kho Lạnh!', 'ok', 3200);
      updateHudDom();
      return;
    }
    // ---- EPISODE 4 (SERVER 307) INTERACTIONS ----
    if (tgt.id === 'cctvDesk') {
      if (state.battery <= 0 || state.blackoutActive) { showToast('⚡ Không có điện để bật màn hình CCTV!', 'err', 2600); return; }
      Sfx.cctvSwitch();
      openOverlay('cctv');
      return;
    }
    if (tgt.id === 'serverPc') {
      if (!state.clockSyncPending) {
        showToast('💻 Đồng hồ Máy Chủ 307 đang đồng bộ ổn định!', 'ok', 2400);
        return;
      }
      Sfx.switchClick();
      openOverlay('clockSync');
      return;
    }
    if (tgt.id === 'emDoorLeftBtn' || tgt.id === 'emDoorRightBtn') {
      if (state.battery <= 0 || state.blackoutActive) { showToast('⚡ Mất điện — không thể đóng Cửa Điện Từ!', 'err', 2600); return; }
      if (tgt.id === 'emDoorLeftBtn') {
        state.emDoorLeft = !state.emDoorLeft;
        Sfx.emDoorToggle(state.emDoorLeft);
      } else {
        state.emDoorRight = !state.emDoorRight;
        Sfx.emDoorToggle(state.emDoorRight);
      }
      updateHudDom();
      return;
    }
    if (tgt.id === 'heater') {
      if (state.battery <= 0 || state.blackoutActive) { showToast('⚡ Mất điện — không thể bật Máy Sưởi!', 'err', 2600); return; }
      state.heaterOn = !state.heaterOn;
      Sfx.switchClick();
      if (state.heaterOn) Sfx.heaterHumStart(); else Sfx.heaterHumStop();
      updateHudDom();
      return;
    }
    if (tgt.id === 'batteryRack') {
      if (state.batteryRackCd > 0) {
        showToast(`🔋 Tủ Ắc Quy đang nạp lại (${Math.ceil(state.batteryRackCd)}s)…`, '', 2000);
        return;
      }
      state.batteryRackCd = 45;
      state.battery = Math.min(100, state.battery + 28);
      Sfx.pickup();
      spawnFloatText('🔋 +28% Pin UPS', '#fde047');
      showToast('🔋 Đã kéo nguồn dự phòng từ Tủ Ắc Quy (+28% Pin)!', 'ok', 3200);
      updateHudDom();
      return;
    }
    // ---- EPISODE 5 (GATE & NIGHT BUS) INTERACTIONS ----
    if (tgt.id === 'redPhone') {
      if (!state.phoneCallActive || !state.phoneCallData) {
        showToast('☎ Đường dây điện thoại đỏ đang tĩnh lặng — chờ cuộc gọi tới!', '', 2400);
        return;
      }
      Sfx.phoneRingStop();
      Sfx.phonePickup();
      openOverlay('phoneCall');
      return;
    }
    if (tgt.id === 'guardBoard') {
      Sfx.switchClick();
      openOverlay('guardBoard');
      return;
    }
    if (tgt.id === 'fuelCan') {
      if (state.busFuel >= 100) {
        showToast('⛽ Bình xăng Xe Buýt Đêm đã đầy 100%!', 'ok', 2600);
        return;
      }
      if (state.carryingFuel) {
        showToast('⛽ Bạn đang xách can dầu rồi! Chạy qua Đầu Xe Buýt bên phải để đổ!', '', 2600);
        return;
      }
      state.carryingFuel = true;
      Sfx.pickup();
      spawnFloatText('⛽ Đã xách Can Dầu', '#fde047');
      showToast('⛽ Đã xách 1 Can Dầu Diesel! Chạy sang Đầu Xe Buýt bên phải để nạp xăng!', 'ok', 3400);
      updateHudDom();
      return;
    }
    if (tgt.id === 'busFront') {
      if (state.busFuel >= 100) {
        showToast('🚌 Xe Buýt Đêm đã đầy 100% nhiên liệu, động cơ sẵn sàng phá vòng vây!', 'ok', 3200);
        return;
      }
      if (!state.carryingFuel) {
        showToast(`🚌 Nhiên liệu xe: ${Math.round(state.busFuel)}%/100% — chạy sang góc dưới trái xách Can Dầu trước!`, '', 3200);
        return;
      }
      const w = pickSpecificLessonWord([13, 14, 15], true);
      if (w) {
        state.fuelQuizCtx = { q: buildVocabQuestion(w), locked: false, feedback: null };
        Sfx.switchClick();
        openOverlay('fuelQuiz');
      }
      return;
    }
    if (tgt.id === 'phone') { state.wechatUnread = 0; openOverlay('wechat'); return; }
    if (tgt.id === 'radio') { startRadioScan(); return; }
    if (tgt.id === 'coinCharm') { useCoinCharm(); return; }
    if (tgt.id === 'generator') { startGeneratorCrank(); return; }
    if (tgt.id === 'inkstone') {
      if (state.talismanCount >= curBossSealCount()) {
        triggerBossRitual(true);
      } else {
        Sfx.switchClick();
        openOverlay('inkstone');
      }
      return;
    }
    if (tgt.id === 'switch') {
      const isEp5 = curEpisodeId() === 5;
      if (state.battery <= 0) { showToast('⚡ Pin 0%!', 'err', 2400); return; }
      if (state.blackoutActive) {
        showToast(isEp5 ? '⚡ Đèn bốt bảo vệ đã tắt vì cúp điện! Gạt Cầu dao tường phải!' : '⚡ Đang cúp điện tổng! Gạt Cầu dao ngay phía dưới!', 'err', 3000);
        return;
      }
      Sfx.switchClick();
      state.roomLightOn = !state.roomLightOn;
      if (isEp5) {
        showToast(state.roomLightOn ? '💡 Đã bật đèn bốt bảo vệ' : '🌑 Đã tắt đèn bốt bảo vệ', '', 2200);
      }
      updateHudDom();
      return;
    }
    if (tgt.id === 'breaker') {
      const isEp5 = curEpisodeId() === 5;
      if (state.battery <= 0) { showToast('⚡ Pin 0%!', 'err', 2400); return; }
      Sfx.switchClick();
      if (state.blackoutActive) {
        state.blackoutActive = false;
        state.roomLightOn = true;
        startEventBreather();
        showToast(isEp5 ? '⚡ Đã đóng lại Cầu dao! Đèn Bốt Bảo Vệ sáng trở lại.' : '⚡ Đã đóng lại Cầu dao điện! Phòng sáng trở lại.', 'ok', 3000);
      }
      updateHudDom();
      return;
    }
    if (tgt.id === 'rules') { openOverlay('rules'); return; }
    if (tgt.id === 'locker' || tgt.id === 'supplyBox' || tgt.id === 'bins') { startScavenge(tgt.id); return; }
    if (tgt.id === 'npc' && typeof tgt.npcIdx === 'number') {
      const npc = state.npcs[tgt.npcIdx];
      if (!npc) return;
      // Episode 2: Inject prepared Serum directly into Bitten NPC!
      if (state.infectedNpcId === npc.id) {
        if (state.serumCount > 0) {
          state.serumCount -= 1;
          state.infectedNpcId = null;
          state.biteCountdown = 0;
          state.air = Math.min(100, state.air + 14);
          Sfx.serumInject();
          spawnFloatText('💉 Đã tiêm Huyết Thanh!', '#86efac');
          showToast(`💉 Đã tiêm Huyết Thanh cứu ${npc.name} kịp thời! (+14% Tỉnh táo)`, 'ok', 3800);
          if (isBossNight()) addBossTalisman('tiêm Huyết Thanh cứu đồng đội');
          updateHudDom();
        } else {
          Sfx.wrong();
          showToast(`⚠ Chưa có Huyết Thanh! Chạy ra Bàn Pha Huyết Thanh giữa phòng pha ngay (${Math.ceil(state.biteCountdown)}s)!`, 'err', 3600);
        }
        return;
      }
      if (state.tranceEvent && state.tranceEvent.npcId === npc.id) {
        startTranceWake(npc);
        return;
      }
      state.npcCtx = { npcIdx: tgt.npcIdx, npc, mode: 'menu', q: null, locked: false, feedback: null, typedDone: false };
      openOverlay('npc');
      return;
    }
    if (tgt.id === 'door') {
      if (state.battery <= 0) { showToast('⚡ Pin 0% — không thể thao tác cửa!', 'err', 2400); return; }
      if (state.ventTimer > 0) {
        state.ventTimer = 0; state.doorOpenAmt = 0; Sfx.lockClick();
        return;
      }
      if (state.zombieRush && state.zombieRush.phase === 'rush') {
        startSystemLockDefense(3);
        return;
      }
      if (!state.activeEvent) { openOverlay('doorAction'); return; }
      if (state.activeEvent.type === 'knock') {
        openOverlay('peephole');
        return;
      }
      if (state.activeEvent.type === 'slam') { startSystemLockDefense(state.nightIdx >= 2 ? 3 : 2); return; }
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
    const cols = curColliders();
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (rectOverlap(x - hw, y - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) return false;
    }
    return true;
  }

  // Cached 40 x 24 grid A* pathfinder with corner-cut protection + LOS waypoint smoothing
  const GRID_COLS = 40;
  const GRID_ROWS = 24;
  const CELL_W = CW / GRID_COLS; // 16px
  const CELL_H = CH / GRID_ROWS; // 15px
  let navGridEpId = -1;
  let navGridWalkable = new Uint8Array(GRID_COLS * GRID_ROWS);

  function cellCenter(gx, gy) {
    return { x: gx * CELL_W + CELL_W * 0.5, y: gy * CELL_H + CELL_H * 0.5 };
  }

  function ensureNavGrid() {
    const epId = curEpisodeId();
    if (navGridEpId === epId) return navGridWalkable;
    navGridEpId = epId;
    for (let gy = 0; gy < GRID_ROWS; gy++) {
      for (let gx = 0; gx < GRID_COLS; gx++) {
        const pt = cellCenter(gx, gy);
        navGridWalkable[gy * GRID_COLS + gx] = isPointWalkable(pt.x, pt.y) ? 1 : 0;
      }
    }
    return navGridWalkable;
  }

  function hasWalkableLineOfSight(ax, ay, bx, by) {
    const dist = Math.hypot(bx - ax, by - ay);
    const steps = Math.max(2, Math.ceil(dist / 6));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (!isPointWalkable(ax + (bx - ax) * t, ay + (by - ay) * t)) return false;
    }
    return true;
  }

  function smoothWaypoints(sx, sy, pts) {
    if (pts.length <= 1) return pts;
    const out = [];
    let curX = sx, curY = sy;
    let idx = 0;
    while (idx < pts.length) {
      let best = idx;
      for (let j = pts.length - 1; j > idx; j--) {
        if (hasWalkableLineOfSight(curX, curY, pts[j].x, pts[j].y)) {
          best = j;
          break;
        }
      }
      out.push(pts[best]);
      curX = pts[best].x;
      curY = pts[best].y;
      idx = best + 1;
    }
    return out;
  }

  function nearestWalkableCell(x, y) {
    const grid = ensureNavGrid();
    const baseX = Math.max(0, Math.min(GRID_COLS - 1, Math.floor(x / CELL_W)));
    const baseY = Math.max(0, Math.min(GRID_ROWS - 1, Math.floor(y / CELL_H)));
    if (grid[baseY * GRID_COLS + baseX]) return { gx: baseX, gy: baseY };
    let best = null;
    let bestD = Infinity;
    for (let r = 1; r <= 10; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          const gx = baseX + dx, gy = baseY + dy;
          if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) continue;
          if (!grid[gy * GRID_COLS + gx]) continue;
          const pt = cellCenter(gx, gy);
          const d = Math.hypot(pt.x - x, pt.y - y);
          if (d < bestD) { bestD = d; best = { gx, gy }; }
        }
      }
      if (best) return best;
    }
    return { gx: baseX, gy: baseY };
  }

  function findPathAStar(sx, sy, gxRaw, gyRaw) {
    const grid = ensureNavGrid();
    const finalPt = isPointWalkable(gxRaw, gyRaw) ? { x: gxRaw, y: gyRaw } : null;
    if (finalPt && hasWalkableLineOfSight(sx, sy, finalPt.x, finalPt.y)) {
      return [finalPt];
    }
    const start = nearestWalkableCell(sx, sy);
    const goal = nearestWalkableCell(gxRaw, gyRaw);
    const key = (x, y) => y * GRID_COLS + x;
    const total = GRID_COLS * GRID_ROWS;
    const gScore = new Float32Array(total).fill(Infinity);
    const fScore = new Float32Array(total).fill(Infinity);
    const cameFrom = new Int16Array(total).fill(-1);
    const closed = new Uint8Array(total);
    const inOpen = new Uint8Array(total);
    const startK = key(start.gx, start.gy);
    const goalK = key(goal.gx, goal.gy);

    gScore[startK] = 0;
    fScore[startK] = Math.hypot(goal.gx - start.gx, goal.gy - start.gy);
    const open = [startK];
    inOpen[startK] = 1;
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
      inOpen[cur] = 0;
      if (cur === goalK) { found = true; break; }
      if (closed[cur]) continue;
      closed[cur] = 1;
      const cx = cur % GRID_COLS;
      const cy = Math.floor(cur / GRID_COLS);

      for (const [dx, dy, cost] of dirs) {
        const nx = cx + dx, ny = cy + dy;
        if (nx < 0 || nx >= GRID_COLS || ny < 0 || ny >= GRID_ROWS) continue;
        const nk = key(nx, ny);
        if (closed[nk] || !grid[nk]) continue;
        // Strict corner-cut protection around furniture & desk edges
        if (dx !== 0 && dy !== 0) {
          if (!grid[key(cx + dx, cy)] || !grid[key(cx, cy + dy)]) continue;
        }
        const tentG = gScore[cur] + cost;
        if (tentG < gScore[nk]) {
          cameFrom[nk] = cur;
          gScore[nk] = tentG;
          fScore[nk] = tentG + Math.hypot(goal.gx - nx, goal.gy - ny);
          if (!inOpen[nk]) { open.push(nk); inOpen[nk] = 1; }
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
    const endPt = finalPt || cellCenter(goal.gx, goal.gy);
    if (waypoints.length) waypoints[waypoints.length - 1] = endPt;
    else if (found || startK === goalK) waypoints.push(endPt);
    else return [];
    return smoothWaypoints(sx, sy, waypoints);
  }

  function startAutoWalkTo(gx, gy, target = null) {
    const path = findPathAStar(state.player.x, state.player.y, gx, gy);
    if (!path.length) {
      if (target) interactWithTarget(target);
      return;
    }
    const endPt = path[path.length - 1];
    state.autoWalk = {
      path,
      target,
      stuckSec: 0,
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
    const cols = curColliders();
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (rectOverlap(nx - hw, p.y - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) nx = p.x;
    }
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (rectOverlap(nx - hw, ny - hh, hw * 2, hh * 2, c.x, c.y, c.w, c.h)) ny = p.y;
    }
    minX = leftWallX(ny) + hw + 2;
    maxX = rightWallX(ny) - hw - 2;
    p.x = Math.max(minX, Math.min(maxX, nx));
    p.y = ny;
  }

  function getInteractableLabel(obj) {
    const nightNum = state.nightIdx + 1;
    const ep = curEpisodeId();
    const epCfg = curEpisodeConfig();
    if (obj.id === 'window') return state.curtainClosed ? 'Mở rèm cửa sổ' : (state.windowShadow.active || state.eyeSweep.phase !== 'idle' ? '⚠ KÉO RÈM NGAY!' : 'Kéo rèm cửa sổ');
    if (obj.id === 'fridge') return ep === 3 ? '🧊 Kho Lạnh thực phẩm' : 'Mở Tủ lạnh mini';
    if (obj.id === 'dispenser') return state.dispenserCooldown > 0 ? `💧 Bình lọc nước (chờ ${Math.ceil(state.dispenserCooldown)}s)` : '💧 Uống nước lọc (+10% Không khí)';
    if (obj.id === 'bins') return state.spotsDone.has('bins') ? 'Hộp đồ góc trái (Đã lục)' : 'Lục Hộp đồ góc trái';
    if (obj.id === 'kettle') return state.kettle.ready ? '🍜 Ăn Mì ly nóng (+38% Đói · +15% Tỉnh!)' : (state.kettle.active ? `🫖 Đang nấu mì (${Math.ceil(state.kettle.timeLeft)}s)` : '🫖 Ấm siêu tốc (Nấu 方便面)');
    if (obj.id === 'radio') return state.radioCooldown > 0 ? `📻 Đài Radio (chờ ${Math.ceil(state.radioCooldown)}s)` : '📻 Đài Radio Dò Sóng (Dự báo khách)';
    if (obj.id === 'coinCharm') return state.coinCharmCooldown > 0 ? `🪙 Bùa Đồng Tiền (chờ ${Math.ceil(state.coinCharmCooldown)}s)` : (state.tranceEvent ? '🪙 DÙNG BÙA ĐÁNH THỨC NGAY!' : '🪙 Quét Bùa Đồng Tiền');
    if (obj.id === 'generator') return state.generatorCooldown > 0 ? `⚡ Máy Phát Điện (chờ ${Math.ceil(state.generatorCooldown)}s)` : '⚡ Quay Máy Phát Điện (+22% Pin)';
    if (obj.id === 'inkstone') {
      const fc = (curNight() && curNight().bossSeal && curNight().bossSeal.finalChar) || '门';
      const need = curBossSealCount();
      return state.talismanCount >= need
        ? `🖋 KÍCH HOẠT ${epCfg.inkstoneName.toUpperCase()} (${fc})!`
        : `🖋 ${epCfg.inkstoneName} (${state.talismanCount}/${need} bùa)`;
    }
    // Episode 2 interactables
    if (obj.id === 'serumBench') return state.serumCount >= 1 ? '🧪 Bàn Huyết Thanh (Đã có 1/1 ống)' : '🧪 Pha Huyết Thanh 血清 (0/1)';
    if (obj.id === 'sprayBottle') return state.sprayCd > 0 ? `🧴 Bình Xịt Cồn (chờ ${Math.ceil(state.sprayCd)}s)` : (state.crawler ? '🧴 XỊT CỒN ĐUỔI CRAWLER NGAY!' : '🧴 Bình Xịt Cồn sát khuẩn');
    // Episode 3 interactables
    if (obj.id === 'wallCalendar') return state.calendarAnomaly ? `📅 XÉ LỊCH MÁU SAI (${Math.ceil(state.calendarAnomaly.timer)}s)!` : '📅 Tờ Lịch Treo Tường';
    if (obj.id === 'ghostCounter') return state.ghostOrder ? `🛎 QUẦY MA GỌI MÓN (${Math.ceil(state.ghostOrder.timer)}s)!` : '🛎 Ô Quầy Chia Cơm';
    if (obj.id === 'gasStove') return state.stoveCooldown > 0 ? `🍳 Bếp Ga (chờ ${Math.ceil(state.stoveCooldown)}s)` : '🍳 Nấu Cơm Nóng (+45% Đói · +15% Tỉnh táo)';
    // Episode 4 interactables
    if (obj.id === 'cctvDesk') return '📹 Màn Hình CCTV 3 Góc (Trái / Phải / Sảnh)';
    if (obj.id === 'serverPc') return state.clockSyncPending ? `💻 ĐỒNG BỘ GIỜ MÁY CHỦ (${Math.ceil(state.clockSyncPending.timer)}s)!` : '💻 Máy Chủ 307 (Đồng bộ thời gian)';
    if (obj.id === 'emDoorLeftBtn') return state.emDoorLeft ? '🔒 Cửa Điện Từ TRÁI (Đang khóa · -Pin)' : '🔓 Khóa Cửa Điện Từ TRÁI';
    if (obj.id === 'emDoorRightBtn') return state.emDoorRight ? '🔒 Cửa Điện Từ PHẢI (Đang khóa · -Pin)' : '🔓 Khóa Cửa Điện Từ PHẢI';
    if (obj.id === 'heater') return state.heaterOn ? '🔥 Tắt Máy Sưởi (Đang chạy)' : '❄️ Bật Máy Sưởi (+Thân Nhiệt)';
    if (obj.id === 'batteryRack') return state.batteryRackCd > 0 ? `🔋 Tủ Ắc Quy (chờ ${Math.ceil(state.batteryRackCd)}s)` : '🔋 Nạp Khẩn Cấp Tủ Ắc Quy (+28% Pin)';
    // Episode 5 interactables
    if (obj.id === 'redPhone') return state.phoneCallActive ? `☎ NGHE ĐIỆN THOẠI ĐỎ (${Math.ceil(state.phoneCallTimer)}s)!` : '☎ Điện Thoại Bàn (Đường dây cứu hộ)';
    if (obj.id === 'guardBoard') return '💡 Bảng Công Tắc Bốt Gác (Đèn Pha & Còi Hú)';
    if (obj.id === 'fuelCan') return state.carryingFuel ? '⛽ Đang xách Can Xăng (Ra Đầu Xe Buýt!)' : `⛽ Xách Can Dầu Diesel (Xe: ${Math.round(state.busFuel)}%)`;
    if (obj.id === 'busFront') return state.carryingFuel ? `🚌 ĐỔ XĂNG VÀO XE BUÝT (+25% · Hiện ${Math.round(state.busFuel)}%)` : `🚌 Xe Buýt Đêm (Nhiên liệu: ${Math.round(state.busFuel)}%)`;

    if (obj.id === 'phone') return state.wechatUnread > 0 ? `💬 WeChat (${state.wechatUnread} mới) [Q]` : '💬 Điện thoại WeChat [Q]';
    if (obj.id === 'locker') return state.spotsDone.has('locker') ? 'Tủ đồ (Đã mở)' : 'Lục Tủ đồ';
    if (obj.id === 'supplyBox') return state.spotsDone.has('supplyBox') ? 'Thùng tiếp tế (Đã lục)' : 'Lục Thùng tiếp tế';
    if (obj.id === 'switch') return ep === 5 ? (state.roomLightOn ? '💡 Tắt Đèn Bốt Bảo Vệ' : '💡 Bật Đèn Bốt Bảo Vệ') : (state.roomLightOn ? 'Tắt đèn trần' : 'Bật đèn trần');
    if (obj.id === 'breaker') return state.blackoutActive ? '⚡ ĐÓNG LẠI CẦU DAO!' : 'Hộp cầu dao điện';
    if (obj.id === 'rules') return 'Đọc Quy Tắc Sinh Tồn [R]';
    if (obj.id === 'door') {
      if (state.ventTimer > 0) return `🌬 Đang hé cửa (${Math.ceil(state.ventTimer)}s) — Đóng ngay`;
      if (state.zombieRush && state.zombieRush.phase === 'rush') return '⚔ CHẶN ĐỢT ZOMBIE RUSH (3 CÂU)!';
      if (state.activeEvent) {
        if (state.activeEvent.type === 'knock') {
          const v = epCfg.doorInspectVerb || 'soi mắt thần';
          return `👁 ${v.charAt(0).toUpperCase() + v.slice(1)} (Có người gõ!)`;
        }
        if (state.activeEvent.type === 'slam') return '⚔ Kích hoạt Hệ Thống chặn Quái!';
        return '🧧 Vẽ bùa phong ấn Boss!';
      }
      const dName = epCfg.doorName || 'Cửa 404';
      if (ep === 1 && nightNum >= 4 && !state.chainIntact) return `🚪 ${dName} (Thông gió / Gia cố / Sửa Xích)`;
      return epCfg.allowVent ? `🚪 ${dName} (Thông gió / Gia cố)` : `🚪 ${dName} (Kiểm tra / Gia cố)`;
    }
    return obj.id;
  }

  function pickHoverTarget(mx, my) {
    if (state.phase !== 'play' || state.overlay || state.paused || state.guideOpen || state.battery <= 0) return null;
    for (let i = state.npcs.length - 1; i >= 0; i--) {
      const npc = state.npcs[i];
      if (mx >= npc.x - 16 && mx <= npc.x + 16 && my >= npc.y - 44 && my <= npc.y + 4) {
        const isTranced = Boolean(state.tranceEvent && state.tranceEvent.npcId === npc.id);
        const isBitten = state.infectedNpcId === npc.id;
        const tag = isBitten
          ? `💉 TIÊM HUYẾT THANH CHO ${npc.name} (${Math.ceil(state.biteCountdown)}s)!`
          : isTranced
            ? `🌀 ĐÁNH THỨC ${npc.name} (${Math.ceil(state.tranceEvent.timer)}s)!`
            : `${npc.name} (${npc.zhName})${npc.exhausted ? ' · Đói kiệt sức!' : ''}`;
        return { id: 'npc', npcIdx: i, label: tag, anchorX: npc.x, anchorY: npc.y - 48 };
      }
    }
    const nightNum = state.nightIdx + 1;
    const list = curInteractables();
    let bestObj = null;
    let bestPrio = -Infinity;
    let bestArea = Infinity;
    for (let i = 0; i < list.length; i++) {
      const obj = list[i];
      if (obj.bossOnly && !isBossNight()) continue;
      if ((obj.minNight || 1) > nightNum) continue;
      if (!obj.hoverPoly || obj.hoverPoly.length < 3) continue;
      const cPoly = polyToCanvas(obj.hoverPoly);
      const pad = (obj.w <= 34 || obj.h <= 34) ? 4 : 1.5;
      if (hitPolygon(mx, my, cPoly, pad)) {
        const prio = obj.hitPriority || 0;
        const area = polyArea(cPoly);
        if (!bestObj || prio > bestPrio || (prio === bestPrio && area < bestArea)) {
          bestObj = obj;
          bestPrio = prio;
          bestArea = area;
        }
      }
    }
    if (bestObj) {
      return { id: bestObj.id, label: getInteractableLabel(bestObj), anchorX: bestObj.anchorX, anchorY: bestObj.anchorY };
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
        const isBitten = state.infectedNpcId === npc.id;
        const tag = isBitten
          ? `💉 TIÊM HUYẾT THANH CHO ${npc.name} (${Math.ceil(state.biteCountdown)}s)!`
          : isTranced
            ? `🌀 ĐÁNH THỨC ${npc.name} (${Math.ceil(state.tranceEvent.timer)}s)!`
            : `${npc.name} (${npc.zhName})${npc.exhausted ? ' · Đói kiệt sức!' : ''}`;
        best = { id: 'npc', npcIdx: idx, label: tag, anchorX: npc.x, anchorY: npc.y - 46 };
      }
    });

    const list = curInteractables();
    for (let i = 0; i < list.length; i++) {
      const obj = list[i];
      if (obj.bossOnly && !isBossNight()) continue;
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
    if (s >= 5.1 && !state.cutsceneFired.has('bm')) { state.cutsceneFired.add('bm'); Sfx.bloodMoon(); Sfx.setAmbient('blood', 1.2); }
    if (s >= 7.2 && !state.cutsceneFired.has('sl')) { state.cutsceneFired.add('sl'); Sfx.slam(true); addTrauma(0.82); triggerHitStop(0.05); }
    if (s >= 7.8 && !state.cutsceneFired.has('fl')) { state.cutsceneFired.add('fl'); state.screenFlash = 0.85; }
    updateCutsceneSubtitle(s);
    if (s >= 10.0) showTitleScreen();
  }

  function updateCameraRig(dt) {
    cam.breathT += dt;
    cam.trauma = Math.max(0, cam.trauma - 1.85 * dt);
    const sh = cam.trauma * cam.trauma;
    if (sh > 0.0005) {
      const bt = cam.breathT;
      cam.shakeX = 16 * sh * Math.sin(bt * 43.1 + 1.1) * Math.cos(bt * 19.7);
      cam.shakeY = 12 * sh * Math.sin(bt * 37.3 + 2.4) * Math.cos(bt * 23.1);
      cam.shakeRot = (1.6 * Math.PI / 180) * sh * Math.sin(bt * 29.5);
    } else {
      cam.shakeX = 0; cam.shakeY = 0; cam.shakeRot = 0;
    }
    if (state.bloodMoonShockwave && state.bloodMoonShockwave.shakeTimer > 0) {
      const swFrac = clamp(state.bloodMoonShockwave.shakeTimer / 0.35, 0, 1);
      const swAmp = 5 * swFrac;
      const bt = cam.breathT;
      cam.shakeX += swAmp * Math.sin(bt * 57.3 + 0.7);
      cam.shakeY += swAmp * Math.cos(bt * 49.1 + 1.9);
    }

    if (!state.bloodMoonSeq.active && state.phase !== 'cutscene') {
      const pxN = (CW / 2 - state.player.x) / (CW / 2);
      const pyN = (CH / 2 - state.player.y) / (CH / 2);
      cam.targetX = clamp(pxN * 1.8, -2.5, 2.5);
      cam.targetY = clamp(pyN * 1.4 + Math.sin(cam.breathT * 0.9) * 0.75, -2.5, 2.5);
      cam.targetZoom = 1.0;
    }

    cam.x = damp(cam.x, cam.targetX, 3.5, dt);
    cam.y = damp(cam.y, cam.targetY, 3.5, dt);
    cam.zoom = damp(cam.zoom, cam.targetZoom, 3.6, dt);
  }

  function updateParticlePool(dt, isPreMoonLift) {
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const pt = particles[i];
      if (!pt.active) continue;
      if (pt.kind === 'dust') {
        const targetVy = isPreMoonLift ? -26 : (3.5 + Math.sin(cam.breathT * 0.7 + pt.phase) * 2.2);
        pt.vy = damp(pt.vy, targetVy, 3.6, dt);
        pt.vx = damp(pt.vx, Math.sin(cam.breathT * 0.5 + pt.phase) * 5.5, 2.5, dt);
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.x < 72) pt.x = 568;
        if (pt.x > 568) pt.x = 72;
        if (pt.y < 108) pt.y = 334;
        if (pt.y > 336) pt.y = 112;
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.grav) pt.vy += pt.grav * dt;
      if (pt.kind === 'frost') {
        pt.vx = damp(pt.vx, 0, 1.8, dt);
        pt.size += dt * 2.4;
      }
      pt.life -= dt;
      if (pt.life <= 0) pt.active = false;
    }
  }

  function updateBloodMoonSequence(rawDt) {
    const seq = state.bloodMoonSeq;
    if (!seq.active) return;
    // Clamp cinematic step so a single slow frame NEVER makes eyelid opening jump
    const animDt = Math.min(rawDt, 0.025);
    seq.t += animDt;
    const animT = clamp(seq.t / 3.2, 0, 1);
    state.bloodMoonAnimT = animT;
    state.eclipseTimer = animT * 5.5;

    // Continuous smoothstep + easeOutQuint eyelid curve synced to Phase 2 of bloodMoonBlend
    const prevLid = state.eyelidOpen;
    const p2Seq = smoothstep(0.28, 0.78, state.bloodMoonBlend);
    const baseOpen = easeOutQuint(p2Seq);
    const squintDip = Math.sin(smoothstep(0.46, 0.62, state.bloodMoonBlend) * Math.PI) * 0.10;
    state.eyelidOpen = clamp(baseOpen - squintDip, 0, 0.98);
    state.eyeLidVel = (state.eyelidOpen - prevLid) / Math.max(0.004, animDt);
    state.eyePrevLid = state.eyelidOpen;

    // Smooth camera push-in toward moon/window, then ease back seamlessly
    const zoomBlend = smoothstep(0.04, 0.28, animT) * (1 - smoothstep(0.80, 0.98, animT));
    cam.targetZoom = lerp(1.0, 1.11, zoomBlend);
    cam.targetX = 0;
    cam.targetY = lerp(0, 24, zoomBlend);

    if (animT >= 0.84 && !seq.bgmSwitched) {
      seq.bgmSwitched = true;
      Sfx.setAmbient('blood', 1.6);
    }

    // 250ms -24dB silence vacuum right before compress/bounce burst (animT >= 0.30)
    if (animT >= 0.30 && !seq.silenceDipped) {
      seq.silenceDipped = true;
      Sfx.dipBgm(-24, 0.25);
    }

    // Subtle impact cue without giant pink-red shockwaves, harsh red flash, or sudden ash burst
    if (animT >= 0.46 && !seq.hitDone) {
      seq.hitDone = true;
      state.eclipseEyeFired = true;
      addTrauma(0.32);
      Sfx.bloodMoonImpact();
    }

    // Defer HTML banner to animT >= 0.74 (after eyelid split is mostly complete -> zero mid-open stutter!)
    if (animT >= 0.74 && !seq.bannerShown) {
      seq.bannerShown = true;
      const bn = document.getElementById('rpg-bm-banner');
      if (bn) {
        bn.classList.remove('is-fade');
        bn.classList.add('is-show');
      }
    }

    // NPCs startle squash/rebound + face moon
    if (animT >= 0.64 && !seq.npcStartled) {
      seq.npcStartled = true;
      state.npcs.forEach((npc) => {
        npc.startleTimer = 0.42;
        npc.exclTimer = 1.1;
        npc.scaleX = 1.18;
        npc.scaleY = 0.84;
        npc.dir = 'up';
      });
    }

    // Fade HTML banner smoothly near sequence end (animT >= 0.90)
    if (animT >= 0.90 && !seq.bannerHidden) {
      seq.bannerHidden = true;
      const bn = document.getElementById('rpg-bm-banner');
      if (bn) bn.classList.add('is-fade');
    }

    // Complete at 3.20s (or 4.2s wall-clock safeguard) — MANDATORY: release Mutex to FREE
    const wallElapsed = seq.wallStartMs ? (performance.now() - seq.wallStartMs) : 0;
    if (seq.t >= 3.20 || wallElapsed >= 4200) {
      seq.active = false;
      state.bloodMoonAnimT = 1;
      state.eclipseTimer = 5.5;
      state.eyeLidVel = 0;
      if (!seq.bgmSwitched) {
        seq.bgmSwitched = true;
        Sfx.setAmbient('blood', 1.6);
      }
      hideBloodMoonBanner();
      cam.targetZoom = 1.0;
      cam.targetX = 0;
      cam.targetY = 0;
      startEventBreather();
      state.npcs.forEach((npc) => {
        const d = getNpcDialogue(npc, true);
        if (d && d.zh) npcSay(npc.id, `${d.zh} (${d.vi})`, 5600);
      });
      showToast('🩸 00:00 — KHAI NHÃN TRĂNG MÁU! Cảnh giác Con Mắt quét phòng & tiếng gõ cửa!', 'err', 4800);
      updateHudDom();
    }
  }

  // ============================================================
  // 10B. EPISODE 2 (WARD 502) & EPISODE 3 (CANTEEN 108) MECHANICS
  // ============================================================
  const CANTEEN_TABLE_POS = [
    { x: 192, y: 214 },
    { x: 320, y: 214 },
    { x: 448, y: 214 },
  ];

  function triggerEp2Crawler() {
    if (state.crawler) return;
    state.crawler = { x: 244, y: 326, timer: 12.0, burn: 0, scratchAcc: 0 };
    Sfx.crawlerScratch();
    showToast('🪳 ZOMBIE BÒ KHE SÀN! Rọi Đèn pin [F] 2.2s vào nó hoặc bấm Bình Xịt Cồn cạnh cửa!', 'err', 4800);
  }

  function triggerEp2NpcBite() {
    if (state.infectedNpcId) return;
    const victim = state.npcs.find((n) => n.id === 'nhien') || state.npcs[0];
    if (!victim) return;
    state.infectedNpcId = victim.id;
    state.biteCountdown = 45.0;
    Sfx.screech();
    npcSay(victim.id, '我被咬了！快拿血清来！(Chị bị cắn rồi! Pha & tiêm Huyết Thanh mau!)', 5600);
    showToast(`💉 ${victim.name} BỊ CẮN (45s)! Pha Huyết Thanh tại bàn giữa rồi bấm vào ${victim.name} để tiêm!`, 'err', 5400);
  }

  function triggerEp2Rush() {
    if (state.zombieRush) return;
    state.bloodRainActive = true;
    state.zombieRush = { phase: 'warn', timer: 6.0, bangAcc: 0 };
    Sfx.bloodRainStart();
    showToast('🩸 MƯA MÁU ĐẬM CHẢY KÍNH CỬA SỔ! 6 giây nữa đợt ZOMBIE RUSH ập vào Cửa 502!', 'err', 5200);
  }

  function triggerEp3Calendar() {
    if (state.calendarAnomaly) return;
    const night = curNight();
    const cal = (night && night.calendarData) || {
      real: { zh: '九月十二号 · 星期四', py: 'Jiǔyuè shíèr hào · Xīngqīsì', vi: 'Ngày 12 tháng 9 · Thứ Năm' },
      fakes: [{ zh: '九月十三号 · 星期日', py: 'Jiǔyuè shísān hào · Xīngqīrì', vi: 'Ngày 13 tháng 9 · Chủ Nhật' }],
    };
    const fake = cal.fakes[Math.floor(Math.random() * cal.fakes.length)] || cal.fakes[0];
    state.calendarAnomaly = { timer: 18.0, fake, real: cal.real, options: shuffle([cal.real, ...cal.fakes]).slice(0, 4) };
    Sfx.calendarTear();
    showToast(`📅 LỊCH MÁU NHẢY SAI THÀNH "${fake.zh}"! Chạy tới Lịch Tường xé chỉnh đúng trong 18s!`, 'err', 4800);
  }

  function triggerEp3Counter() {
    if (state.ghostOrder) return;
    const night = curNight();
    const orders = (night && night.counterOrders && night.counterOrders.length)
      ? night.counterOrders
      : [{ zh: '我要两杯茶，十块。', py: 'Wǒ yào liǎng bēi chá, shí kuài.', correct: '2 Trà · 10 tệ', options: ['2 Trà · 10 tệ', '1 Trà · 10 tệ', '2 Cơm · 8 tệ', '3 Trà · 12 tệ'] }];
    const picked = orders[Math.floor(Math.random() * orders.length)];
    state.ghostOrder = { timer: 15.0, order: { ...picked, options: shuffle(picked.options || [picked.correct]) } };
    Sfx.counterBell();
    showToast('🛎 CHUÔNG QUẦY MA REO! Chạy tới Ô Quầy Chia Cơm đưa đúng món & tiền trong 15s!', 'err', 4800);
  }

  function triggerEp3TableLurker() {
    if (state.underTableLurker) return;
    const tableIdx = Math.floor(Math.random() * 3);
    const pos = CANTEEN_TABLE_POS[tableIdx];
    state.underTableLurker = { tableIdx, x: pos.x, y: pos.y + 10, timer: 14.0, burn: 0 };
    state.blackCat.targetX = pos.x;
    state.blackCat.targetY = pos.y + 42;
    state.blackCat.tableIdx = tableIdx;
    state.blackCat.hissing = true;
    Sfx.catHiss();
    showToast(`🐱 MÈO ĐEN RÍT DỮ DỘI Ở BÀN INOX SỐ ${tableIdx + 1}! Bật Đèn pin [F] rọi gầm bàn đó 2s!`, 'err', 4800);
  }

  function isPointInFlashlightCone(tx, ty, maxRange = 310) {
    if (!state.flashlightOn || state.battery <= 0 || state.overlay) return false;
    const ox = state.player.x;
    const oy = state.player.y - 18;
    const dx = tx - ox;
    const dy = ty - oy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRange) return false;
    if (dist < 42) return true;
    const angTo = Math.atan2(dy, dx);
    let diff = Math.abs(angTo - state.player.beamAngle) % (Math.PI * 2);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    return diff < 0.54;
  }

  function updateEpisode2And3(dt, simDt, isReading) {
    const ep = curEpisodeId();
    const nightNum = state.nightIdx + 1;
    const isBlood = state.bloodTriggered && !state.bloodMoonSeq.active && state.eclipseTimer >= 5.0;

    // Cooldowns
    if (state.sprayCd > 0) state.sprayCd = Math.max(0, state.sprayCd - dt);
    if (state.stoveCooldown > 0) state.stoveCooldown = Math.max(0, state.stoveCooldown - dt);

    // ---- EPISODE 2: WARD 502 ----
    if (ep === 2) {
      // 1. Bitten NPC 45s countdown
      if (state.infectedNpcId) {
        state.biteCountdown -= dt;
        if (state.biteCountdown <= 0) {
          const victim = state.npcs.find((n) => n.id === state.infectedNpcId);
          state.infectedNpcId = null;
          state.biteCountdown = 0;
          state.doorHp = Math.max(0, state.doorHp - 30);
          state.air = Math.max(0, state.air - 20);
          if (victim) { victim.exhausted = true; state.anyNpcExhausted = true; }
          Sfx.doorBang(1.25); addTrauma(0.75);
          showToast(`💀 Quá 45s không tiêm Huyết Thanh! ${victim ? victim.name : 'Đồng đội'} mất kiểm soát tông cửa (-30% HP, -20% Tỉnh táo)!`, 'err', 5200);
          if (state.doorHp <= 0) { triggerGameOver('Đồng đội phát độc mất kiểm soát và phá tung cửa Trạm 502!'); return; }
        }
      }

      // 2. Floor Crawler — auto-spawn ONLY after 00:00 (Nights 7-9); active update ALWAYS runs!
      if (!state.crawler) {
        if (isBlood && nightNum >= 7 && state.timeSec < NIGHT_DURATION_SEC - 22 && !isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
          state.crawlerNextIn -= simDt;
          if (state.crawlerNextIn <= 0) {
            state.crawlerNextIn = 52 + Math.random() * 18;
            triggerEp2Crawler();
          }
        }
      } else {
        const cr = state.crawler;
        cr.timer = Math.max(0, cr.timer - dt);
        cr.scratchAcc += dt;
        if (cr.scratchAcc >= 1.8) { cr.scratchAcc = 0; Sfx.crawlerScratch(); }
        const targetNpc = state.npcs.find((n) => n.id === 'nhien' && !n.exhausted);
        const tx = targetNpc ? targetNpc.x : state.player.x;
        const ty = targetNpc ? targetNpc.y : state.player.y;
        const dx = tx - cr.x, dy = ty - cr.y;
        const dist = Math.hypot(dx, dy) || 1;
        cr.x += (dx / dist) * 24 * dt;
        cr.y += (dy / dist) * 24 * dt;

        // Unified flashlight hit-test (checks both crawler body and [!] marker!)
        const lit = isPointInFlashlightCone(cr.x, cr.y - 6, 300) || isPointInFlashlightCone(cr.x, cr.y - 24, 300);
        cr.lit = lit;
        if (lit) {
          cr.burn = Math.min(2.2, cr.burn + dt);
          cr.burnProgress = clamp(cr.burn / 2.2, 0, 1);
          if (Math.random() < dt * 10) {
            spawnParticle('steam', cr.x + (Math.random() - 0.5) * 14, cr.y - 8, (Math.random() - 0.5) * 18, -22, 0.45, 2.2, 254, 240, 138, 0.72, 0);
          }
          if (Math.random() < dt * 4.5) Sfx.shadowBurn();
          if (cr.burn >= 2.2) {
            state.crawler = null;
            state.air = Math.min(100, state.air + 5);
            startEventBreather();
            spawnFloatText('✓ Thiêu rụi Crawler! +5% Tỉnh táo', '#fde047');
            showToast('🔦 Đã rọi Đèn pin xua tan Zombie Bò Khe Sàn (+5% Tỉnh táo)!', 'ok', 3400);
          }
        } else {
          cr.burn = Math.max(0, cr.burn - dt * 0.32);
          cr.burnProgress = clamp(cr.burn / 2.2, 0, 1);
        }

        if (state.crawler && (cr.timer <= 0 || dist < 18)) {
          state.crawler = null;
          startEventBreather();
          state.impactVignette = 0.82;
          if (targetNpc && !state.infectedNpcId) {
            triggerEp2NpcBite();
          } else {
            state.air = Math.max(0, state.air - 22);
            state.doorHp = Math.max(0, state.doorHp - 15);
            Sfx.screech(); addTrauma(0.68);
            showToast('🪳 Crawler cào trúng bạn! (-22% Tỉnh táo, -15% Cửa)', 'err', 4200);
          }
        }
      }

      // 3. Blood Rain -> Zombie Rush (Nights 8-9 after 00:00)
      if (isBlood && nightNum >= 8 && state.timeSec < NIGHT_DURATION_SEC - 28) {
        if (!state.zombieRush) {
          if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0 && Math.random() < simDt * 0.016) {
            triggerEp2Rush();
          }
        } else {
          const zr = state.zombieRush;
          zr.timer -= dt;
          if (zr.phase === 'warn' && zr.timer <= 0) {
            zr.phase = 'rush';
            zr.timer = 16.0;
            zr.bangAcc = 0;
            Sfx.playBgm('tension', 0.9);
            Sfx.doorBang(1.25); addTrauma(0.62); spawnDoorDust(18);
            showToast('⚔ ZOMBIE RUSH ĐANG TÔNG CỬA 502! Chạy ra Cửa trả lời 3 câu đẩy lùi ngay!', 'err', 5200);
          } else if (zr.phase === 'rush') {
            const hasGuard = state.npcs.some((n) => n.id === 'nhien' && !n.exhausted);
            const dmgRate = hasGuard ? 1.45 : 2.2;
            state.doorHp = Math.max(0, state.doorHp - dmgRate * dt);
            state.doorShake = Math.max(state.doorShake, 4.5);
            zr.bangAcc += dt;
            if (zr.bangAcc >= 1.55) { zr.bangAcc = 0; Sfx.doorBang(1.05); spawnDoorDust(10); addTrauma(0.28); }
            if (state.doorHp <= 0) { triggerGameOver('Đợt Zombie Rush đã tông sập Cửa 502!'); return; }
            if (zr.timer <= 0) {
              state.zombieRush = null;
              state.bloodRainActive = false;
              Sfx.bloodRainStop();
              if (state.bloodTriggered) Sfx.playBgm('bloodmoon', 1.2);
              startEventBreather();
              showToast('✓ Đợt Zombie Rush đã rút khỏi hành lang tầng 5!', 'ok', 3400);
            }
          }
        }
      }
    }

    // ---- EPISODE 3: CANTEEN 108 ----
    if (ep === 3) {
      // Black Cat smooth patrol AI
      const cat = state.blackCat;
      if (!state.underTableLurker) {
        cat.hissing = false;
        cat.tableIdx = -1;
        cat.wanderTimer -= dt;
        if (cat.wanderTimer <= 0) {
          cat.wanderTimer = 3.2 + Math.random() * 3.5;
          const pt = CANTEEN_TABLE_POS[Math.floor(Math.random() * 3)];
          cat.targetX = pt.x + (Math.random() - 0.5) * 44;
          cat.targetY = pt.y + 42 + (Math.random() - 0.5) * 14;
        }
      }
      const cdx = cat.targetX - cat.x, cdy = cat.targetY - cat.y;
      const cdist = Math.hypot(cdx, cdy);
      if (cdist > 3) {
        const cSpd = state.underTableLurker ? 125 : 44;
        cat.x += (cdx / cdist) * cSpd * dt;
        cat.y += (cdy / cdist) * cSpd * dt;
        cat.dir = cdx >= 0 ? 'right' : 'left';
        cat.walkFrame += dt * (state.underTableLurker ? 14 : 7);
      } else {
        cat.walkFrame = 0;
      }

      // 1. Calendar Anomaly (Nights 10-13 after 00:00)
      if (isBlood && state.timeSec < NIGHT_DURATION_SEC - 20) {
        if (!state.calendarAnomaly) {
          if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
            state.calendarNextIn -= simDt;
            if (state.calendarNextIn <= 0) {
              state.calendarNextIn = 46 + Math.random() * 16;
              triggerEp3Calendar();
            }
          }
        } else {
          state.calendarAnomaly.timer -= dt;
          if (state.calendarAnomaly.timer <= 0) {
            state.calendarAnomaly.timer = 0;
            state.air = Math.max(0, state.air - 2.5 * dt);
          }
        }
      }

      // 2. Ghost Counter Trade (Nights 11-13 after 00:00)
      if (isBlood && nightNum >= 11 && state.timeSec < NIGHT_DURATION_SEC - 20) {
        if (!state.ghostOrder) {
          if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
            state.ghostOrderNextIn -= simDt;
            if (state.ghostOrderNextIn <= 0) {
              state.ghostOrderNextIn = 52 + Math.random() * 16;
              triggerEp3Counter();
            }
          }
        } else {
          state.ghostOrder.timer -= dt;
          if (state.ghostOrder.timer <= 0) {
            state.ghostOrder = null;
            state.doorHp = Math.max(0, state.doorHp - 20);
            state.air = Math.max(0, state.air - 18);
            Sfx.doorBang(1.1); addTrauma(0.6);
            startEventBreather();
            showToast('🛎 Quá 15s không xuất cơm Quầy Ma! (-20% Cửa Cuốn, -18% Tỉnh táo)', 'err', 4600);
            if (state.doorHp <= 0) { triggerGameOver('Khách Ma tại Quầy Cơm nổi giận đập sập Cửa Cuốn 108!'); return; }
          }
        }
      }

      // 3. Under-Table Lurker — auto-spawn ONLY after 00:00 (Nights 12-13); active update ALWAYS runs!
      if (!state.underTableLurker) {
        if (isBlood && nightNum >= 12 && state.timeSec < NIGHT_DURATION_SEC - 20 && !isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
          state.lurkerTableNextIn -= simDt;
          if (state.lurkerTableNextIn <= 0) {
            state.lurkerTableNextIn = 50 + Math.random() * 16;
            triggerEp3TableLurker();
          }
        }
      } else {
        const ul = state.underTableLurker;
        ul.timer = Math.max(0, ul.timer - dt);
        // Unified bgDrawRect-aligned flashlight cone hit-test on BOTH under-table shadow AND [!] marker!
        const lit = isPointInFlashlightCone(ul.x, ul.y + 14, 320) || isPointInFlashlightCone(ul.x, ul.y - 22, 320);
        ul.lit = lit;
        if (lit) {
          ul.burn = Math.min(2.0, ul.burn + dt);
          ul.burnProgress = clamp(ul.burn / 2.0, 0, 1);
          if (Math.random() < dt * 12) {
            spawnParticle('steam', ul.x + (Math.random() - 0.5) * 20, ul.y + 12, (Math.random() - 0.5) * 22, -26, 0.5, 2.5, 254, 240, 138, 0.78, 0);
          }
          if (Math.random() < dt * 4.5) Sfx.shadowBurn();
          if (ul.burn >= 2.0) {
            for (let pi = 0; pi < 12; pi++) {
              spawnParticle('steam', ul.x + (Math.random() - 0.5) * 24, ul.y + 14, (Math.random() - 0.5) * 44, -20 - Math.random() * 28, 0.7, 3.2, 180, 190, 210, 0.65, 0);
            }
            state.underTableLurker = null;
            state.blackCat.hissing = false;
            state.air = Math.min(100, state.air + 5);
            startEventBreather();
            Sfx.shadowBurn();
            spawnFloatText('✓ Xua Quái Gầm Bàn! +5% Tỉnh táo', '#fde047');
            showToast('🔦 Đã rọi Đèn pin đốt tan Quái Gầm Bàn (+5% Tỉnh táo)! Mèo Đen đã dịu lại.', 'ok', 3600);
          }
        } else {
          ul.burn = Math.max(0, ul.burn - dt * 0.30);
          ul.burnProgress = clamp(ul.burn / 2.0, 0, 1);
        }
        if (state.underTableLurker && ul.timer <= 0) {
          state.underTableLurker = null;
          state.blackCat.hissing = false;
          state.air = Math.max(0, state.air - 24);
          state.battery = Math.max(0, state.battery - 15);
          state.impactVignette = 0.88;
          state.screenFlash = 0.36;
          state.flashColor = '220,38,38';
          Sfx.screech(); addTrauma(0.75);
          startEventBreather();
          showToast('🐾 Hết 14s! Quái Gầm Bàn lao ra vồ bạn (-24% Tỉnh táo, -15% Pin)!', 'err', 4800);
        }
      }
    }
  }

  // ============================================================
  // 10C. EPISODE 4 (SERVER 307) & EPISODE 5 (GATE & NIGHT BUS)
  // ============================================================
  function triggerEp4Corridor() {
    if (state.corridorThreat) return;
    const side = Math.random() < 0.5 ? 'left' : 'right';
    state.corridorThreat = { side, dist: 0.1, speed: 0.052, repelSec: 0 };
    Sfx.cctvSwitch();
    showToast(`📹 CCTV CẢNH BÁO: Có bóng đen đang áp sát hành lang ${side === 'left' ? 'TRÁI (左边)' : 'PHẢI (右边)'}! Xem CCTV hoặc khóa Cửa Điện Từ!`, 'err', 4800);
  }

  function triggerEp4ClockSync() {
    if (state.clockSyncPending) return;
    const night = curNight();
    const list = (night && night.clockSyncTasks && night.clockSyncTasks.length)
      ? night.clockSyncTasks
      : [{ time: '02:30', zh: '两点半', py: 'liǎng diǎn bàn', options: ['两点半', '十二点半', '两点十分', '三点半'] }];
    const task = list[Math.floor(Math.random() * list.length)];
    state.clockSyncPending = { timer: 14.0, task: { ...task, options: shuffle(task.options || [task.zh]) } };
    Sfx.zap();
    showToast(`💻 ĐỒNG HỒ MÁY CHỦ 307 LỆCH PHA (${task.time})! Tới Máy tính chọn đúng giờ tiếng Trung trong 14s!`, 'err', 4800);
  }

  function triggerEp4ColdRain() {
    if (state.coldRainActive) return;
    state.coldRainActive = true;
    Sfx.coldWindStart();
    showToast('❄️ BÃO MƯA LẠNH ĐỔ XUỐNG PHÒNG 307! Thân Nhiệt đang tụt — bật Máy Sưởi góc trái dưới khi cần!', 'err', 4800);
  }

  function triggerEp5PhoneCall(forceFake = null) {
    if (state.phoneCallActive) return;
    const night = curNight();
    const list = (night && night.phoneCalls && night.phoneCalls.length)
      ? night.phoneCalls
      : [{ caller: 'Lâm Hạo (Tầng 3)', zh: '我现在正在下楼，两分钟后到后门！', py: 'Wǒ xiànzài zhèngzài xiàlóu, liǎng fēnzhōng hòu dào hòumén!', isFake: false, reason: 'Đồng đội thật báo lộ trình rõ ràng.' }];
    let picked = null;
    if (forceFake !== null) picked = list.find((c) => Boolean(c.isFake) === Boolean(forceFake));
    if (!picked) picked = list[Math.floor(Math.random() * list.length)];
    state.phoneCallActive = true;
    state.phoneCallTimer = 11.0;
    state.phoneCallData = picked;
    Sfx.phoneRingStart();
    showToast('☎ ĐIỆN THOẠI ĐỎ TRONG BỐT GÁC ĐANG REO (11s)! Chạy lại nhấc máy phân biệt đồng đội thật/giả!', 'err', 4800);
  }

  function updateEpisode4And5(dt, simDt, isReading) {
    const ep = curEpisodeId();
    const nightNum = state.nightIdx + 1;
    const isBlood = state.bloodTriggered && !state.bloodMoonSeq.active && state.eclipseTimer >= 5.0;

    if (state.batteryRackCd > 0) state.batteryRackCd = Math.max(0, state.batteryRackCd - dt);
    if (state.headlightsCd > 0) state.headlightsCd = Math.max(0, state.headlightsCd - dt);
    if (state.hornCd > 0) state.hornCd = Math.max(0, state.hornCd - dt);

    // ---- EPISODE 4: SERVER 307 ----
    if (ep === 4) {
      // EM Doors & Heater drain Battery
      if (state.battery > 0 && !state.blackoutActive) {
        if (state.emDoorLeft) state.battery = Math.max(0, state.battery - 3.5 * dt);
        if (state.emDoorRight) state.battery = Math.max(0, state.battery - 3.5 * dt);
        if (state.heaterOn) {
          state.battery = Math.max(0, state.battery - 1.8 * dt);
          state.bodyTemp = Math.min(100, state.bodyTemp + 8.0 * dt);
        }
      } else {
        if (state.emDoorLeft || state.emDoorRight) { state.emDoorLeft = false; state.emDoorRight = false; }
        if (state.heaterOn) { state.heaterOn = false; Sfx.heaterHumStop(); }
      }

      // Cold Rain & Body Temp (Nights 16-17)
      if (isBlood && nightNum >= 16) {
        if (!state.coldRainActive && state.timeSec >= 135) triggerEp4ColdRain();
        if (state.coldRainActive && !state.heaterOn) {
          state.bodyTemp = Math.max(0, state.bodyTemp - 2.3 * dt);
          if (state.bodyTemp < 35) state.air = Math.max(0, state.air - 1.6 * dt);
        }
      }

      // Corridor Threat + EM Doors (Nights 14-17)
      if (isBlood && state.timeSec < NIGHT_DURATION_SEC - 22) {
        if (!state.corridorThreat) {
          if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
            state.corridorThreatNextIn -= simDt;
            if (state.corridorThreatNextIn <= 0) {
              state.corridorThreatNextIn = 44 + Math.random() * 16;
              triggerEp4Corridor();
            }
          }
        } else {
          const ct = state.corridorThreat;
          const locked = ct.side === 'left' ? state.emDoorLeft : state.emDoorRight;
          if (locked) {
            ct.repelSec += dt;
            if (ct.repelSec >= 5.0) {
              state.corridorThreat = null;
              Sfx.doorBang(0.8);
              startEventBreather();
              showToast(`✓ Cửa Điện Từ ${ct.side === 'left' ? 'TRÁI' : 'PHẢI'} đã chặn đứng bóng đen hành lang! Nhớ mở cửa tiết kiệm Pin!`, 'ok', 4200);
            }
          } else {
            ct.dist += ct.speed * dt;
            if (ct.dist >= 1.0) {
              state.corridorThreat = null;
              state.doorHp = Math.max(0, state.doorHp - 26);
              state.air = Math.max(0, state.air - 20);
              Sfx.doorBang(1.25); addTrauma(0.72);
              startEventBreather();
              showToast(`💀 Quái hành lang ${ct.side === 'left' ? 'TRÁI' : 'PHẢI'} đột nhập Phòng 307! (-26% Cửa, -20% Tỉnh táo)`, 'err', 4800);
              if (state.doorHp <= 0) { triggerGameOver('Quái hành lang đột nhập Phòng Máy Chủ 307!'); return; }
            }
          }
        }
      }

      // Server Clock Sync (Nights 15-17)
      if (isBlood && nightNum >= 15 && state.timeSec < NIGHT_DURATION_SEC - 24) {
        if (!state.clockSyncPending) {
          if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
            state.clockSyncNextIn -= simDt;
            if (state.clockSyncNextIn <= 0) {
              state.clockSyncNextIn = 52 + Math.random() * 16;
              triggerEp4ClockSync();
            }
          }
        } else {
          state.clockSyncPending.timer -= dt;
          if (state.clockSyncPending.timer <= 0) {
            state.clockSyncPending = null;
            state.emDoorLeft = false;
            state.emDoorRight = false;
            state.battery = Math.max(0, state.battery - 14);
            Sfx.zap(); addTrauma(0.5);
            startEventBreather();
            showToast('⚡ Quá hạn đồng bộ giờ máy chủ! Cả 2 Cửa Điện Từ bật mở & hao -14% Pin!', 'err', 4500);
          }
        }
      }
    }

    // ---- EPISODE 5: GATE & NIGHT BUS ----
    if (ep === 5) {
      if (state.headlightsTimer > 0) {
        state.headlightsTimer = Math.max(0, state.headlightsTimer - dt);
        if (state.shadowLurker) {
          state.shadowLurker = null;
          Sfx.shadowBurn();
          showToast('💡 Đèn Pha Cao Áp đã thiêu sạch Bóng Đen ngoài sân!', 'ok', 3000);
        }
      }
      if (isBlood && state.timeSec < NIGHT_DURATION_SEC - 22) {
        if (!state.phoneCallActive) {
          if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
            state.phoneCallNextIn -= simDt;
            if (state.phoneCallNextIn <= 0) {
              state.phoneCallNextIn = 42 + Math.random() * 14;
              triggerEp5PhoneCall();
            }
          }
        } else if (state.overlay !== 'phoneCall') {
          state.phoneCallTimer -= dt;
          if (state.phoneCallTimer <= 0) {
            state.phoneCallActive = false;
            state.phoneCallData = null;
            Sfx.phoneRingStop();
            state.doorHp = Math.max(0, state.doorHp - 20);
            Sfx.doorBang(1.1); addTrauma(0.55);
            startEventBreather();
            showToast('☎ Bỏ lỡ cuộc gọi Điện Thoại Đỏ! (-20% Cổng Sắt)', 'err', 4200);
            if (state.doorHp <= 0) { triggerGameOver('Hàng rào Cổng Sau bị bầy quái tông sập!'); return; }
          }
        }
      }
    }
  }

  function updateSimulation(dt) {
    if (state.breakModalOpen) {
      state.player.moving = false;
      state.player.vx = 0; state.player.vy = 0;
      keys.w = keys.a = keys.s = keys.d = false;
      return;
    }
    if (state.paused || state.guideOpen) return;

    // Camera & trauma always advance smoothly even during Hit-Stop
    updateCameraRig(dt);
    if (state.screenFlash > 0) state.screenFlash = Math.max(0, state.screenFlash - dt * 1.8);
    if (state.impactVignette > 0) state.impactVignette = Math.max(0, state.impactVignette - dt * 2.1);
    if (state.chromaTimer > 0) state.chromaTimer = Math.max(0, state.chromaTimer - dt);

    if (state.phase === 'cutscene') {
      if (cam.hitStop > 0) { cam.hitStop = Math.max(0, cam.hitStop - dt); return; }
      updateCutscene(dt);
      return;
    }

    if (state.phase === 'nightIntro') {
      state.nightIntroTimer -= dt;
      if (state.nightIntroTimer <= 0) enterPlayFromIntro();
      return;
    }

    // Hit-Stop freezes entity & particle motion (40-65ms tactile crunch) while camera shake/audio continue!
    if (cam.hitStop > 0) {
      cam.hitStop = Math.max(0, cam.hitStop - dt);
      return;
    }

    // Shockwave rings expand smoothly
    for (let i = state.shockwaves.length - 1; i >= 0; i--) {
      const sw = state.shockwaves[i];
      sw.r += sw.spd * dt;
      sw.alpha = Math.max(0, sw.alpha - dt / 0.78);
      if (sw.alpha <= 0.01 || sw.r >= sw.maxR) state.shockwaves.splice(i, 1);
    }
    if (state.bloodMoonShockwave.active) {
      state.bloodMoonShockwave.progress += dt / 1.05;
      if (state.bloodMoonShockwave.progress >= 1) {
        state.bloodMoonShockwave.progress = 1;
        state.bloodMoonShockwave.active = false;
      }
    }
    if (state.bloodMoonShockwave.shakeTimer > 0) {
      state.bloodMoonShockwave.shakeTimer = Math.max(0, state.bloodMoonShockwave.shakeTimer - dt);
    }
    if (state.bloodMoonShockwave.flashTimer > 0) {
      state.bloodMoonShockwave.flashTimer = Math.max(0, state.bloodMoonShockwave.flashTimer - dt);
    }

    // Visual-only ambient micro-animations (always alive even on Title or overlays)
    const isPreMoonLift = !state.bloodTriggered && state.phase === 'play' && state.timeSec >= 91.6;
    state.fanAngle = (state.fanAngle + dt * (state.blackoutActive || state.battery <= 0 ? 0 : 7.5)) % (Math.PI * 2);
    const rainBoost = (state.bloodMoonSeq.active && state.bloodMoonSeq.t >= 3.2 && state.bloodMoonSeq.t <= 4.7) ? 1.85 : 1.0;
    state.rain.forEach((r) => { r.y = (r.y + r.spd * rainBoost * dt) % 1; });
    state.curtainCloseAnim = damp(state.curtainCloseAnim, state.curtainClosed ? 1 : 0, 10.5, dt);
    if (Math.abs(state.curtainCloseAnim - (state.curtainClosed ? 1 : 0)) < 0.002) {
      state.curtainCloseAnim = state.curtainClosed ? 1 : 0;
    }
    state.curtainProgress = state.curtainCloseAnim;
    const epHasWinNow = curEpisodeConfig().hasWindow;
    const isEp5Outdoor = curEpisodeId() === 5 || Boolean(curEpisodeConfig().isOutdoor);
    const roomLitNow = state.battery > 0 && !state.blackoutActive && state.roomLightOn;
    state.boothLightAnim = damp(state.boothLightAnim, roomLitNow ? 1 : 0, 16, dt);
    if (Math.abs(state.boothLightAnim - (roomLitNow ? 1 : 0)) < 0.002) {
      state.boothLightAnim = roomLitNow ? 1 : 0;
    }
    const suffNorm = epHasWinNow ? clamp(state.curtainSuffocation / 100, 0, 1) : 0;
    const targetRoomDarkness = state.battery <= 0
      ? 1.0
      : (isEp5Outdoor
        ? lerp(0.50, 0.44, state.boothLightAnim)
        : clamp(
            (roomLitNow ? 0.0 : 0.62) +
            (epHasWinNow ? state.curtainCloseAnim * (roomLitNow ? 0.16 : 0.20) : 0) +
            suffNorm * 0.14,
            0,
            0.92
          ));
    state.roomDarkness = damp(state.roomDarkness, targetRoomDarkness, 8, dt);

    // Smooth Dizziness intensity when Sanity (air) < 35% — ALWAYS active visually even in DEV godMode!
    const targetDizzy = (state.phase === 'play' && state.air < 35) ? clamp((35 - state.air) / 35, 0, 1) : 0;
    state.dizzyIntensity = damp(state.dizzyIntensity, targetDizzy, 5.5, dt);
    if (state.phase === 'play' && state.air < 20) {
      if (state.dizzyHallucTimer > 0) {
        state.dizzyHallucTimer = Math.max(0, state.dizzyHallucTimer - dt);
      } else {
        state.dizzyHallucCd -= dt;
        if (state.dizzyHallucCd <= 0) {
          state.dizzyHallucCd = 3.0 + Math.random() * 2.0;
          state.dizzyHallucTimer = 0.12;
          state.dizzyHallucSide = Math.random() < 0.5 ? -1 : 1;
        }
      }
    } else {
      state.dizzyHallucTimer = 0;
    }

    state.fridgeLightAmt = damp(state.fridgeLightAmt, state.overlay === 'fridge' ? 1 : 0, 10.0, dt);

    // Subtle rising steam from the center table's cup noodle
    noodleSteamAcc += dt;
    if (noodleSteamAcc >= 0.44) {
      noodleSteamAcc = 0;
      spawnParticle(
        'steam',
        296 + (Math.random() - 0.5) * 6, 170,
        (Math.random() - 0.5) * 5, -11 - Math.random() * 5,
        0.9, 2.5, 232, 238, 246, 0.34, 0
      );
    }
    updateParticlePool(dt, isPreMoonLift);

    if (state.doorShake > 0) state.doorShake = Math.max(0, state.doorShake - dt * 16);

    // Warm Dawn Light Wash (1.2s crimson -> warm golden-amber morning glow!)
    if (state.dawnActive && state.dawnBlend < 1) {
      state.dawnBlend = Math.min(1, state.dawnBlend + dt / 1.2);
    }

    // Clean 0.35s heavy impact pause before System Lock / Game Over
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
        state.bloodMoonAnimT = 1;
        state.nextBlinkIn -= dt;
        if (state.nextBlinkIn <= 0 && state.eyeBlinkTimer <= 0) {
          state.eyeBlinkTimer = 0.18;
          state.nextBlinkIn = 5.0 + Math.random() * 3.0;
        }
        if (state.eyeBlinkTimer > 0) {
          state.eyeBlinkTimer = Math.max(0, state.eyeBlinkTimer - dt);
          state.eyeBlink = (1 - state.eyeBlinkTimer / 0.18) * Math.PI;
        } else {
          state.eyeBlink = 0;
        }
        state.eyelidOpen = 0.96 + Math.sin(performance.now() * 0.002) * 0.04;
      }
      return;
    }

    if (state.zombieAnim) {
      state.zombieAnim.y = damp(state.zombieAnim.y, state.zombieAnim.targetY, 10, dt);
      state.zombieAnim.timer -= dt;
      if (state.zombieAnim.timer <= 0 && !state.zombieAnim.fatal) { state.zombieAnim = null; state.doorOpenAmt = 0; }
    }

    if (state.phase !== 'play' || state.dawnActive) return;

    // ---- SMART PAUSE #1: Full World Freeze while in Quiz / Peephole / Fridge / Inventory / NPC / Pause ----
    if (state.overlay && FULL_FREEZE_OVERLAYS.has(state.overlay)) {
      state.player.moving = false;
      state.player.vx = 0; state.player.vy = 0;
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
        const isUrg = state.defenseCtx.timeLeft <= 4;
        const tickInt = isUrg ? 0.36 : 0.88;
        if (tickSfxAcc >= tickInt) { tickSfxAcc = 0; Sfx.tick(isUrg); }
        const bar = document.getElementById('rpg-syslock-bar');
        const num = document.getElementById('rpg-syslock-sec');
        const card = rootEl && rootEl.querySelector('.rpg-syslock-card');
        if (card) card.classList.toggle('is-urgent', isUrg);
        if (bar) {
          const ratio = clamp(state.defenseCtx.timeLeft / state.defenseCtx.maxTime, 0, 1);
          bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
          bar.classList.toggle('urgent', isUrg);
        }
        if (num) num.textContent = `${Math.max(0, state.defenseCtx.timeLeft).toFixed(1)}s`;

        if (state.defenseCtx.timeLeft <= 0) {
          state.doorHp = Math.max(0, state.doorHp - 25);
          state.impactVignette = 0.85; addTrauma(0.75); triggerHitStop(0.05); state.doorShake = 14;
          Sfx.slam(true); spawnDoorDust(18); updateHudDom();
          if (state.doorHp <= 0) { triggerGameOver(`Hết giờ giải khóa Hệ Thống — Quái đã tông vỡ ${curEpisodeConfig().doorName}!`); return; }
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
          const ratio = clamp(bctx.timeLeft / bctx.maxTime, 0, 1);
          bBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
          bBar.classList.toggle('urgent', isUrgent);
        }
        if (bSec) {
          bSec.textContent = `${Math.max(0, bctx.timeLeft).toFixed(1)}s`;
          bSec.classList.toggle('urgent', isUrgent);
        }
        if (bctx.timeLeft <= 0) {
          state.doorHp = Math.max(0, state.doorHp - 22);
          state.impactVignette = 0.88;
          addTrauma(0.85);
          triggerHitStop(0.055);
          state.doorShake = 16;
          Sfx.slam(true);
          spawnDoorDust(22);
          updateHudDom();
          if (state.doorHp <= 0) {
            triggerBossDefeat(`Hết 30 giây vẽ ấn phong ấn — Boss Trăng Máu đã tông nát ${curEpisodeConfig().doorName}!`);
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

    // ---- 3.2s Choreographed "Trăng Máu Nhập" Progression ----
    if (state.bloodMoonSeq.active) {
      updateBloodMoonSequence(dt);
    }

    // ---- 3.4s 5-Episode Boss Entrance Cinematic ----
    if (state.bossCinematic) {
      updateBossCinematic(dt);
      return;
    }

    if (state.bloodTriggered) {
      if (state.bloodMoonBlend < 1) {
        const scaleBoost = state.timeScale > 1
          ? Math.min(6.5 / 2.2, 1 + (state.timeScale - 1) * 0.35)
          : 1;
        state.bloodMoonBlend = Math.min(1, state.bloodMoonBlend + (dt * scaleBoost) / 6.5);
      }
      if (!state.bloodMoonShockwave.triggered && state.bloodMoonBlend >= 0.50) {
        const epCfgSw = curEpisodeConfig();
        state.bloodMoonShockwave.triggered = true;
        state.bloodMoonShockwave.active = true;
        state.bloodMoonShockwave.progress = 0;
        state.bloodMoonShockwave.originX = epCfgSw.hasWindow ? WIN.cx : 320;
        state.bloodMoonShockwave.originY = epCfgSw.hasWindow ? (WIN.cy - 2) : 48;
        state.bloodMoonShockwave.shakeTimer = 0.35;
        state.bloodMoonShockwave.flashTimer = 0.32;
      }
      if (!state.bloodMoonSeq.active) {
        state.bloodMoonAnimT = 1;
        if (state.eclipseTimer < 5.5) state.eclipseTimer = Math.min(5.5, state.eclipseTimer + dt);
        const p2Now = smoothstep(0.28, 0.78, state.bloodMoonBlend);
        const targetLid = p2Now < 0.999
          ? easeOutQuint(p2Now) * 0.96
          : (0.96 + Math.sin(performance.now() * 0.0021) * 0.04);
        state.eyelidOpen = damp(state.eyelidOpen, targetLid, 8.5, dt);
      }
      if (!state.bloodMoonSeq.active && state.eyeSweep.phase === 'idle') {
        state.nextBlinkIn -= dt;
        if (state.nextBlinkIn <= 0 && state.eyeBlinkTimer <= 0) {
          state.eyeBlinkTimer = 0.18;
          state.nextBlinkIn = 5.0 + Math.random() * 3.0;
        }
        if (state.eyeBlinkTimer > 0) {
          state.eyeBlinkTimer = Math.max(0, state.eyeBlinkTimer - dt);
          state.eyeBlink = (1 - state.eyeBlinkTimer / 0.18) * Math.PI;
        } else {
          state.eyeBlink = 0;
        }
      } else {
        state.eyeBlinkTimer = 0;
        state.eyeBlink = 0;
      }
      const p3Spawn = smoothstep(0.55, 1.0, state.bloodMoonBlend);
      if (p3Spawn > 0.01 && Math.random() < dt * 2.4 * p3Spawn) {
        const bars = [266, 280, 294, 309, 323, 338, 353, 368];
        state.bloodDrops.push({ x: bars[Math.floor(Math.random() * bars.length)], y: 42 + Math.random() * 14, vy: 14 + Math.random() * 12 });
      }
      for (let i = state.bloodDrops.length - 1; i >= 0; i--) {
        state.bloodDrops[i].y += state.bloodDrops[i].vy * dt;
        if (state.bloodDrops[i].y > WIN.y + WIN.h) state.bloodDrops.splice(i, 1);
      }
      // Subtle Phase 3 crimson ash
      if (!state.bloodMoonSeq.active && p3Spawn > 0.01 && Math.random() < dt * 1.4 * p3Spawn && state.curtainProgress < 0.85) {
        spawnParticle(
          'ash',
          WIN.x + Math.random() * WIN.w, WIN.y + WIN.h + 4,
          (Math.random() - 0.5) * 18, 12 + Math.random() * 16,
          1.4 + Math.random() * 1.0, 1.5, 239, 68, 68, 0.52 * p3Spawn, 0
        );
      }
    }

    if (state.hallucinationFlash > 0) state.hallucinationFlash = Math.max(0, state.hallucinationFlash - dt * 1.4);
    if (state.repairCooldown > 0) state.repairCooldown = Math.max(0, state.repairCooldown - dt);
    if (state.dispenserCooldown > 0) state.dispenserCooldown = Math.max(0, state.dispenserCooldown - dt);
    if (state.radioCooldown > 0) state.radioCooldown = Math.max(0, state.radioCooldown - dt);
    if (state.coinCharmCooldown > 0) state.coinCharmCooldown = Math.max(0, state.coinCharmCooldown - dt);
    if (state.tranceWardSec > 0) state.tranceWardSec = Math.max(0, state.tranceWardSec - dt);
    if (state.generatorCooldown > 0) state.generatorCooldown = Math.max(0, state.generatorCooldown - dt);
    if (state.eventBreatherSec > 0 && !isMajorEventActive()) {
      state.eventBreatherSec = Math.max(0, state.eventBreatherSec - dt);
    }

    if (state.blackoutActive && Math.random() < dt * 2.8) {
      spawnParticle('spark', 604, 244, -15 - Math.random() * 38, -20 - Math.random() * 25, 0.45, 2, 125, 211, 252, 0.92, 125);
    }

    const simDt = state.bloodMoonSeq.active ? 0 : (dt * state.timeScale);

    // 1. Player Damped Movement + Squash & Stretch + Inertial Flashlight + Hover Alpha
    const p = state.player;
    const prevMoving = p.moving;
    if (!state.overlay && !state.bloodMoonSeq.active) {
      let mx = 0, my = 0;
      if (keys.w) my -= 1;
      if (keys.s) my += 1;
      if (keys.a) mx -= 1;
      if (keys.d) mx += 1;
      const hungerSpeedMul = state.hunger <= 0 ? 0.65 : (state.hunger < 30 ? 0.82 : 1.0);
      const coldSpeedMul = (curEpisodeId() === 4 && state.bodyTemp < 35) ? 0.78 : 1.0;
      const speed = 116 * hungerSpeedMul * coldSpeedMul;

      let targetVx = 0, targetVy = 0;
      if (mx !== 0 || my !== 0) {
        state.autoWalk = null;
        const len = Math.hypot(mx, my);
        mx /= len; my /= len;
        targetVx = mx * speed;
        targetVy = my * speed;
        p.dir = Math.abs(mx) > Math.abs(my) ? (mx > 0 ? 'right' : 'left') : (my > 0 ? 'down' : 'up');
      } else if (state.autoWalk && state.autoWalk.path.length) {
        if (state.autoWalk.ripple) state.autoWalk.ripple.t += dt;
        const wp = state.autoWalk.path[0];
        const dx = wp.x - p.x;
        const dy = wp.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist <= 7.5) {
          state.autoWalk.path.shift();
          state.autoWalk.stuckSec = 0;
          if (!state.autoWalk.path.length) {
            const arriveTgt = state.autoWalk.target;
            state.autoWalk = null;
            p.vx = 0; p.vy = 0;
            p.moving = false;
            p.walkFrame = 0;
            if (arriveTgt) interactWithTarget(arriveTgt);
          }
        } else {
          const nx = dx / dist, ny = dy / dist;
          targetVx = nx * speed;
          targetVy = ny * speed;
          p.dir = Math.abs(nx) > Math.abs(ny) ? (nx > 0 ? 'right' : 'left') : (ny > 0 ? 'down' : 'up');
        }
      }

      const accel = (targetVx !== 0 || targetVy !== 0) ? 16 : 21;
      p.vx = damp(p.vx, targetVx, accel, dt);
      p.vy = damp(p.vy, targetVy, accel, dt);
      const spdNow = Math.hypot(p.vx, p.vy);
      if (spdNow > 3.5) {
        const ox = p.x, oy = p.y;
        tryMovePlayer(p.vx * dt, p.vy * dt);
        if (state.autoWalk) {
          const moved = Math.hypot(p.x - ox, p.y - oy);
          if (moved < 0.08) {
            state.autoWalk.stuckSec = (state.autoWalk.stuckSec || 0) + dt;
            if (state.autoWalk.stuckSec >= 0.35) {
              if (state.autoWalk.path.length > 1) {
                state.autoWalk.path.shift();
                state.autoWalk.stuckSec = 0;
              } else {
                const arriveTgt = state.autoWalk.target;
                state.autoWalk = null;
                p.vx = 0; p.vy = 0;
                p.moving = false;
                p.walkFrame = 0;
                if (arriveTgt) interactWithTarget(arriveTgt);
              }
            }
          } else {
            state.autoWalk.stuckSec = 0;
          }
        }
        p.moving = true;
        if (!prevMoving) { p.scaleX = 0.92; p.scaleY = 1.09; }
        p.walkFrame += dt * (state.hunger < 40 ? 7.2 : 9.6);
        stepAcc += dt;
        if (stepAcc >= 0.28) { stepAcc = 0; Sfx.footstep(curEpisodeConfig().floorSurface); }
        footDustAcc += dt;
        if (footDustAcc >= 0.22) {
          footDustAcc = 0;
          spawnParticle(
            'foot',
            p.x + (Math.random() - 0.5) * 6, p.y + 1,
            -p.vx * 0.14 + (Math.random() - 0.5) * 10, -4 - Math.random() * 6,
            0.38, 2, 206, 198, 184, 0.42, 0
          );
        }
      } else {
        if (prevMoving) { p.scaleX = 1.08; p.scaleY = 0.93; }
        p.vx = 0; p.vy = 0;
        p.moving = false;
        p.walkFrame = 0;
      }

      state.nearTarget = findNearestTarget();
      if (mouse.active) state.hoverTarget = pickHoverTarget(mouse.x, mouse.y);
      const nextCur = state.hoverTarget ? 'pointer' : 'default';
      if (canvas && lastCanvasCursor !== nextCur) { lastCanvasCursor = nextCur; canvas.style.cursor = nextCur; }
    } else {
      state.autoWalk = null;
      state.hoverTarget = null;
      p.vx = damp(p.vx, 0, 21, dt);
      p.vy = damp(p.vy, 0, 21, dt);
      p.moving = false;
      state.nearTarget = null;
      if (canvas && lastCanvasCursor !== 'default') { lastCanvasCursor = 'default'; canvas.style.cursor = 'default'; }
    }

    p.scaleX = damp(p.scaleX, 1, 18, dt);
    p.scaleY = damp(p.scaleY, 1, 18, dt);

    // Smooth Inertial Flashlight Beam Angle + Stronger Hunger/Sanity Wrist Tremor
    let aimAng = p.beamAngle;
    if (mouse.active) aimAng = Math.atan2(mouse.y - (p.y - 20), mouse.x - p.x);
    else if (p.dir === 'up') aimAng = -Math.PI / 2;
    else if (p.dir === 'down') aimAng = Math.PI / 2;
    else if (p.dir === 'left') aimAng = Math.PI;
    else aimAng = 0;
    const tremorAmp = state.hunger < 15 ? 0.095 : (state.hunger < 40 ? 0.068 : ((state.air < 35 || Boolean(state.activeEvent && state.activeEvent.type === 'slam')) ? 0.046 : 0));
    const tremor = tremorAmp > 0 ? (Math.sin(cam.breathT * 21) * tremorAmp + Math.cos(cam.breathT * 33) * (tremorAmp * 0.55)) : 0;
    p.beamAngle = dampAngle(p.beamAngle, aimAng + tremor, 14, dt);

    // Smooth Hover Alpha per interactable (damp lambda=14)
    const activeFocusId = (!state.overlay && !state.bloodMoonSeq.active && state.battery > 0)
      ? ((state.hoverTarget && state.hoverTarget.id) || (state.nearTarget && state.nearTarget.id) || '')
      : '';
    const epObjs = curInteractables();
    for (let i = 0; i < epObjs.length; i++) {
      const id = epObjs[i].id;
      hoverAlphas[id] = damp(hoverAlphas[id] || 0, id === activeFocusId ? 1 : 0, 14, dt);
    }

    // 2. Electric Kettle Boiling (8s)
    if (state.kettle.active) {
      state.kettle.timeLeft -= dt;
      boilSfxAcc += dt;
      if (boilSfxAcc >= 0.4) {
        boilSfxAcc = 0;
        Sfx.boilBubble();
        spawnParticle('steam', 272 + (Math.random() - 0.5) * 6, 162, (Math.random() - 0.5) * 8, -20, 0.8, 2.5, 245, 250, 255, 0.72, 0);
      }
      if (state.kettle.timeLeft <= 0) {
        state.kettle.active = false;
        state.kettle.ready = true;
        Sfx.kettleDone();
        showToast('🍜 Mì ly (方便面) đã chín nóng hổi! Ra bàn giữa ăn (+38% Đói · +15% Tỉnh táo)!', 'ok', 4200);
      }
    }

    // 3. Roommates AI (2 -> 3 NPCs + Startle Squash + Trance Wisps)
    const isSlam = Boolean(state.activeEvent && (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss'));
    const npcHungerRate = state.npcs.length >= 3 ? 0.105 : 0.088;
    state.npcs.forEach((npc, nIdx) => {
      npc.scaleX = damp(npc.scaleX || 1, 1, 14, dt);
      npc.scaleY = damp(npc.scaleY || 1, 1, 14, dt);
      if (npc.startleTimer > 0) npc.startleTimer = Math.max(0, npc.startleTimer - dt);
      if (npc.exclTimer > 0) npc.exclTimer = Math.max(0, npc.exclTimer - dt);
      if (npc.helpCd > 0) npc.helpCd = Math.max(0, npc.helpCd - dt);
      if (npc.comfortCd > 0) npc.comfortCd = Math.max(0, npc.comfortCd - dt);
      if (!isReading) npc.hunger = Math.max(0, npc.hunger - npcHungerRate * simDt);
      if (npc.hunger < 20 && !npc.exhausted) {
        npc.exhausted = true;
        state.anyNpcExhausted = true;
        npc.order = 'none';
        npcSay(npc.id, '我好饿…动不了了… (Đói kiệt sức rồi…)', 5000);
        showToast(`⚠ ${npc.name} đã đói kiệt sức (<20%) — chia đồ ăn ngay!`, 'err', 4200);
      }

      if (state.bloodMoonSeq.active) {
        npc.walkFrame = 0;
        if (state.bloodMoonSeq.npcStartled) npc.dir = 'up';
        return;
      }

      const isTranced = Boolean(state.tranceEvent && state.tranceEvent.npcId === npc.id);
      let tx = npc.targetX, ty = npc.targetY;
      if (isTranced) {
        tx = npc.id === 'xiaoming' ? 494 : (npc.id === 'linhao' ? 212 : 124);
        ty = npc.id === 'ajie' ? 200 : 144;
        if (Math.random() < dt * 8) {
          spawnParticle(
            'trance',
            npc.x + (Math.random() - 0.5) * 14, npc.y - 26 + (Math.random() - 0.5) * 10,
            (Math.random() - 0.5) * 9, -14 - Math.random() * 10,
            0.78, 2.5, 220, 38, 38, 0.62, 0
          );
        }
      } else if (npc.exhausted) {
        tx = npc.homeX;
        ty = npc.homeY;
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
        else if (state.hoverTarget && state.hoverTarget.id === 'npc' && state.hoverTarget.npcIdx === nIdx) {
          const pdx = p.x - npc.x, pdy = p.y - npc.y;
          npc.dir = Math.abs(pdx) > Math.abs(pdy) ? (pdx > 0 ? 'right' : 'left') : (pdy > 0 ? 'down' : 'up');
        } else {
          npc.dir = (npc.id === 'ajie' || npc.id === 'linhao') && isSlam ? 'down' : (npc.id === 'xiaoming' ? 'up' : 'right');
        }
      }
    });

    // Night 3+ Trance Countdown
    if (state.tranceEvent && !isReading && !state.bloodMoonSeq.active) {
      state.tranceEvent.timer -= dt;
      if (state.tranceEvent.timer <= 0) {
        const tn = state.npcs.find((n) => n.id === state.tranceEvent.npcId);
        state.tranceEvent = null;
        state.doorHp = Math.max(0, state.doorHp - 25);
        state.doorOpenAmt = 0.85;
        state.screenFlash = 0.78; state.flashColor = '220,38,38';
        addTrauma(0.75); triggerHitStop(0.05);
        Sfx.slam(true); Sfx.screech(); spawnDoorDust(20);
        if (tn) npcSay(tn.id, '对不起！我刚才失去意识打开了门！(Xin lỗi! Mình lỡ mở chốt cửa!)', 5000);
        if (state.doorHp <= 0) { triggerGameOver('Bạn cùng phòng bị Trăng Máu thôi miên tự mở cửa cho quái vật!'); return; }
        state.activeEvent = { type: 'slam', timer: 0 };
        showToast(`🌀 KHÔNG ĐÁNH THỨC KỊP! ${tn ? tn.name : 'Bạn'} đã mở chốt cửa (-25% HP) — Quái đang tông cửa!`, 'err', 5000);
      }
    }

    // 4. Sanity (Tỉnh táo) & Ventilation
    if (state.ventTimer > 0) {
      state.ventTimer -= dt;
      state.doorOpenAmt = 0.55;
      state.lockedDoorSec = 0;
      state.air = Math.min(100, state.air + 18 * dt);
      if (state.ventTimer <= 0) {
        state.ventTimer = 0; state.doorOpenAmt = 0; Sfx.lockClick();
        showToast('🌬 Thông gió xong! Tỉnh táo & Không khí đã hồi phục, đã khóa cửa.', 'ok', 3000);
      }
    } else {
      if (state.doorOpenAmt > 0 && !state.zombieAnim) state.doorOpenAmt = Math.max(0, state.doorOpenAmt - dt * 2.5);
      if (!isReading && !state.bloodMoonSeq.active) {
        state.lockedDoorSec += simDt;
        const darkRoomNow = !state.roomLightOn || state.blackoutActive;
        let sanityDrain = 0;
        if (darkRoomNow && state.bloodTriggered) {
          sanityDrain += state.flashlightOn ? 0.36 : 0.62;
        }
        if (state.tranceEvent || state.npcs.some((n) => n.exhausted)) {
          sanityDrain += 0.72;
        }
        if (state.lockedDoorSec > 150) {
          sanityDrain += 0.38;
        }

        // Curtain Risk-Reward Balance (Episodes 1-4 ONLY; skip Ep5 outdoor)
        const epHasWin = curEpisodeConfig().hasWindow;
        if (epHasWin) {
          if (state.curtainClosed) {
            state.curtainClosedTime += dt;
            if (state.curtainClosedTime > 5) {
              state.curtainSuffocation = clamp(((state.curtainClosedTime - 5) / 23) * 100, 0, 100);
              const suffSanity = state.curtainClosedTime > 20 ? 2.6 : lerp(1.2, 2.2, clamp((state.curtainClosedTime - 5) / 15, 0, 1));
              sanityDrain += suffSanity;
              // +35% extra battery drain while sealed behind closed curtains
              if ((state.flashlightOn || state.roomLightOn) && state.battery > 0) {
                state.battery = Math.max(0, state.battery - (state.flashlightOn ? 0.84 : 0.14) * dt);
              }
              if (state.curtainSuffocation >= 25 && !state.curtainHintShown) {
                state.curtainHintShown = true;
                showToast('🌫 Đóng rèm lâu tích Ngột Khí — tụt Tỉnh táo & hao Pin nhanh hơn! Hãy mở rèm khi mắt không quét.', 'err', 4600);
              }
            }
            if (state.curtainClosedTime >= 28) {
              state.curtainScratchAcc += dt;
              if (state.curtainScratchAcc >= 6.0) {
                state.curtainScratchAcc = 0;
                state.air = Math.max(0, state.air - 8);
                addTrauma(0.38);
                Sfx.crawlerScratch();
                showToast('🪟 Thứ bên ngoài cào kính rèm dữ dội! (-8% Tỉnh táo · Mở rèm giải ngột!)', 'err', 3600);
              }
            }
          } else {
            state.curtainClosedTime = Math.max(0, state.curtainClosedTime - dt * 6);
            state.curtainSuffocation = Math.max(0, state.curtainSuffocation - dt * 28);
            state.curtainScratchAcc = 0;
            // Gentle +0.8%/s Sanity recovery when curtains are OPEN and no active window threat
            if (state.eyeSweep.phase === 'idle' && !state.windowShadow.active && !state.shadowLurker && state.air < 100) {
              state.air = Math.min(100, state.air + 0.8 * dt);
            }
          }
        } else {
          state.curtainClosedTime = 0;
          state.curtainSuffocation = 0;
          state.curtainScratchAcc = 0;
        }

        if (sanityDrain > 0) {
          state.air = Math.max(0, state.air - sanityDrain * simDt);
        }
        if (state.air < 35) {
          breathSfxAcc += dt;
          if (breathSfxAcc >= 2.2) { breathSfxAcc = 0; Sfx.breath(); }
          state.hallucinationCd -= dt;
          if (state.hallucinationCd <= 0) {
            state.hallucinationCd = 9 + Math.random() * 5;
            state.hallucinationFlash = 0.72;
            if (!state.activeEvent && Math.random() < 0.55) {
              Sfx.knock();
            } else {
              Sfx.breath();
            }
          }
        }
      }
    }

    // 5. Hunger Drain & Real Starvation Consequences (<30%: -0.7%/s Sanity; <=0%: -2.5%/s Sanity + 18s Game Over timer)
    const hungerRate = state.npcs.length >= 3 ? 0.194 : 0.155;
    if (!isReading && !state.bloodMoonSeq.active) {
      state.hunger = Math.max(0, state.hunger - hungerRate * simDt);
      if (state.hunger <= 0) {
        state.air = Math.max(0, state.air - 2.5 * dt);
        state.starveZeroTimer += dt;
        if (!state.starveToastShown) {
          state.starveToastShown = true;
          showToast('🍽 KIỆT SỨC VÌ ĐÓI (0%)! Mở Kho [E] ăn đồ hoặc tìm thức ăn ngay kẻo gục ngã!', 'err', 5200);
        }
      } else {
        state.starveZeroTimer = 0;
        state.starveToastShown = false;
        if (state.hunger < 30) {
          state.air = Math.max(0, state.air - 0.7 * dt);
        }
      }
    }

    // 6. Shadow Lurkers in Darkness (35% faster spawn at Sanity < 35%, faster pursuit, heavy hit)
    const isDarkNow = state.battery > 0 && (!state.roomLightOn || state.blackoutActive);
    const lurkerSpawnSec = state.air < 35 ? 13 : 20;
    if (!isReading && isDarkNow && !state.shadowLurker && state.bloodTriggered && !isMajorEventActive() && state.eventBreatherSec <= 0) {
      state.darkDurationSec += simDt;
      if (state.darkDurationSec >= lurkerSpawnSec) {
        state.darkDurationSec = 0;
        const corners = [{ x: 138, y: 196 }, { x: 486, y: 204 }, { x: 146, y: 298 }, { x: 492, y: 292 }];
        const c = corners[Math.floor(Math.random() * corners.length)];
        state.shadowLurker = { x: c.x, y: c.y, burn: 0, alpha: 0.15 };
        Sfx.breath();
        showToast('👁 BÓNG ĐEN XUẤT HIỆN! Bật Đèn pin [F] rọi chuột vào nó trong ~6s để đốt tan!', 'err', 4500);
      }
    } else if (!isDarkNow) {
      state.darkDurationSec = Math.max(0, state.darkDurationSec - simDt * 1.5);
      if (state.shadowLurker && state.roomLightOn && !state.blackoutActive && curEpisodeId() !== 5) { Sfx.shadowBurn(); state.shadowLurker = null; }
    }

    if (state.shadowLurker && !isReading && !state.bloodMoonSeq.active) {
      const sl = state.shadowLurker;
      sl.alpha = Math.min(1, sl.alpha + dt * 1.4);
      let beingLit = false;
      if (state.flashlightOn && state.battery > 0 && !state.overlay) {
        const px = p.x, py = p.y - 20;
        const toSlAng = Math.atan2(sl.y - py, sl.x - px);
        const distSl = Math.hypot(sl.x - px, sl.y - py);
        let diff = Math.abs(p.beamAngle - toSlAng) % (Math.PI * 2);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.44 && distSl < 245) beingLit = true;
      }
      if (beingLit) {
        sl.burn += dt;
        if (Math.random() < dt * 14) {
          spawnParticle('steam', sl.x + (Math.random() - 0.5) * 16, sl.y - 12, (Math.random() - 0.5) * 20, -24, 0.5, 2.5, 255, 235, 160, 0.68, 0);
        }
        if (sl.burn >= 2.4) { Sfx.shadowBurn(); state.shadowLurker = null; showToast('🔦 Đã đốt tan Bóng Đen!', 'ok', 3000); }
      } else {
        const dx = p.x - sl.x, dy = p.y - sl.y;
        const dist = Math.hypot(dx, dy);
        const lurkerSpd = state.nightIdx >= 2 ? 36 : 32;
        if (dist > 16) { sl.x += (dx / dist) * lurkerSpd * dt; sl.y += (dy / dist) * lurkerSpd * dt; }
        else {
          state.air = Math.max(0, state.air - 20);
          state.battery = Math.max(0, state.battery - 12);
          state.hunger = Math.max(0, state.hunger - 8);
          state.screenFlash = 0.62; state.flashColor = '147,51,234'; addTrauma(0.62);
          Sfx.screech(); state.shadowLurker = null;
          showToast('💀 Bóng Đen chạm vào bạn! (-20% Tỉnh táo, -12% Pin)', 'err', 4000);
        }
      }
    }

    // 7. Crimson Eye Sweep (3.5s Nights 1-2 / 2.8s Nights 3+; Ep5 outdoors uses Flashlight/Headlights!)
    const epCfgSim = curEpisodeConfig();
    if (state.bloodTriggered && !state.bloodMoonSeq.active && state.eclipseTimer >= 5.0 && state.timeSec < NIGHT_DURATION_SEC - 20) {
      const sw = state.eyeSweep;
      if (sw.phase === 'idle') {
        if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0) {
          sw.nextIn -= simDt;
          if (sw.nextIn <= 0) {
            const warnDur = state.nightIdx >= 2 ? 2.8 : 3.5;
            sw.phase = 'warn'; sw.timer = warnDur; sw.spotted = false;
            Sfx.eyeWarnStart();
            const xm = state.npcs.find((n) => n.id === 'xiaoming');
            if (xm && !xm.exhausted && epCfgSim.hasWindow) {
              npcSay('xiaoming', '红眼要扫过来了！快关灯拉窗帘！(Tắt đèn kéo rèm!)', 4500);
              if (xm.order === 'guardWindow' && !state.curtainClosed) { state.curtainClosed = true; Sfx.curtain(); }
            }
            const sweepWarnMsg = epCfgSim.hasWindow
              ? `👁 CẢNH BÁO (${warnDur.toFixed(1)}s): CON MẮT SẮP QUÉT PHÒNG! Tắt đèn trần, tắt đèn pin [F] & kéo rèm!`
              : `👁 CẢNH BÁO (${warnDur.toFixed(1)}s): CON MẮT SẮP QUÉT SÂN! Tắt đèn pin [F] hoặc bật Đèn Pha Bốt Gác!`;
            showToast(sweepWarnMsg, 'err', 4200);
          }
        }
      } else if (sw.phase === 'warn') {
        sw.timer -= dt;
        if (sw.timer <= 0) {
          sw.phase = 'sweep'; sw.timer = 6.0; sw.angle = -0.8;
          Sfx.eyeSweepStart();
        }
      } else if (sw.phase === 'sweep') {
        sw.timer -= dt;
        sw.angle = -0.8 + ((6.0 - sw.timer) / 6.0) * 1.6;
        Sfx.eyeSweepPan(clamp(sw.angle / 0.8, -1, 1));
        const exposed = epCfgSim.hasWindow
          ? (!state.curtainClosed && ((state.roomLightOn && !state.blackoutActive) || state.flashlightOn))
          : (state.flashlightOn && state.headlightsTimer <= 0);
        if (!sw.spotted && exposed) {
          sw.spotted = true;
          sw.phase = 'idle';
          Sfx.eyeSpotted();
          sw.nextIn = state.nightIdx >= 2 ? (54 + Math.random() * 20) : (66 + Math.random() * 24);
          state.doorHp = Math.max(0, state.doorHp - 25);
          state.air = Math.max(0, state.air - 22);
          state.screenFlash = 0.8; state.flashColor = '220,38,38';
          addTrauma(0.84); triggerHitStop(0.055);
          Sfx.doorBang(1.25); spawnDoorDust(22);
          if (!state.shadowLurker) {
            const corners = [{ x: 138, y: 196 }, { x: 486, y: 204 }, { x: 146, y: 298 }, { x: 492, y: 292 }];
            const c = corners[Math.floor(Math.random() * corners.length)];
            state.shadowLurker = { x: c.x, y: c.y, burn: 0, alpha: 0.35 };
          }
          if (state.doorHp <= 0) { triggerGameOver(`Con Mắt Trăng Máu phát hiện ánh đèn và gọi Quái phá ${epCfgSim.doorName}!`); return; }
          state.activeEvent = { type: 'slam', timer: 0 };
          Sfx.playBgm('tension', 0.9);
          showToast('👁 BỊ CON MẮT PHÁT HIỆN! (-25% Cửa, -22% Tỉnh táo & Bóng Đen xuất hiện!)', 'err', 4800);
          startSystemLockDefense(state.nightIdx >= 2 ? 3 : 2);
          return;
        }
        if (sw.timer <= 0) {
          sw.phase = 'idle';
          Sfx.eyeSweepStop();
          sw.nextIn = state.nightIdx >= 2 ? (54 + Math.random() * 20) : (66 + Math.random() * 24);
          startEventBreather();
          if (!sw.spotted) showToast('✓ Đã ẩn nấp an toàn qua đợt quét Trăng Máu!', 'ok', 2800);
        }
      }
    }

    // 8. Game Clock + Pre-Buildup (23:55–23:59) + 5.5s "Trăng Máu Nhập" (00:00)
    if (!isReading && !state.bloodMoonSeq.active) state.timeSec += simDt;

    if (!state.bloodTriggered && state.timeSec >= 91.6) {
      const preProg = clamp((state.timeSec - 91.6) / 8.4, 0, 1);
      Sfx.setBgmCutoff(lerp(14000, 650, preProg), 0.25);
      preClockTickAcc += dt;
      if (preClockTickAcc >= lerp(1.05, 0.58, preProg)) {
        preClockTickAcc = 0;
        Sfx.tick(preProg > 0.65);
      }
    }
    if (!state.preEclipseHush && !state.bloodTriggered && state.timeSec >= 95) {
      state.preEclipseHush = true;
      Sfx.setAmbient('hush', 0.6);
      showToast('🌑 23:57 — Không gian đột ngột lặng ngắt… Bụi lơ lửng bay ngược lên trời…', '', 4200);
    }
    if (!state.bloodTriggered && state.timeSec >= MIDNIGHT_SEC) {
      startBloodMoonSequence();
    }

    // 9. Timed WeChat Messages (with 420ms typing indicator when WeChat is currently open!)
    const night = curNight();
    if (night && Array.isArray(night.wechat) && !state.bloodMoonSeq.active) {
      night.wechat.forEach((msg, idx) => {
        if (!state.wechatDelivered.has(idx) && state.timeSec >= msg.atSec) {
          state.wechatDelivered.add(idx);
          const zhVal = msg.zh || msg.cn || msg.hanzi || '';
          const pyVal = msg.py || msg.pinyin || '';
          const viVal = msg.vi || msg.vn || msg.meaning || '';
          const richText = msg.text || (zhVal ? `${zhVal}${pyVal ? ` (${pyVal})` : ''}${viVal ? ` — ${viVal}` : ''}` : viVal);
          const payload = {
            time: formatGameClock(msg.atSec),
            sender: msg.sender || 'Đồng đội',
            text: richText,
            zh: zhVal,
            py: pyVal,
            vi: viVal,
          };
          Sfx.wechat();
          if (state.overlay === 'wechat') {
            state.wechatTyping = true;
            renderOverlayDom();
            if (wechatTypingTimer) clearTimeout(wechatTypingTimer);
            wechatTypingTimer = setTimeout(() => {
              wechatTypingTimer = 0;
              state.wechatTyping = false;
              state.wechatFeed.push(payload);
              if (state.open && state.overlay === 'wechat') renderOverlayDom();
            }, 420);
          } else {
            state.wechatFeed.push(payload);
            state.wechatUnread += 1;
            const epNotifyNpc = (state.npcs && state.npcs[0] && state.npcs[0].id) || 'ajie';
            npcSay(epNotifyNpc, '手机响了！快看微信 [Q]！(Điện thoại có tin mới!)', 3800);
            showToast(`💬 WeChat mới từ ${payload.sender} — bấm [Q] đọc!`, '', 3600);
          }
        }
      });
    }

    // 10. Corridor Shadow & Window Gaze
    if (!state.activeEvent && state.bloodTriggered && !state.bloodMoonSeq.active) {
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

    if (epCfgSim.hasWindow && state.windowShadow.active && !isReading && !state.bloodMoonSeq.active) {
      if (state.curtainClosed) { state.windowShadow.active = false; state.windowShadow.timer = 0; startEventBreather(); }
      else {
        state.windowShadow.timer += simDt;
        if (state.windowShadow.timer >= 10) {
          state.windowShadow.active = false; state.windowShadow.timer = 0;
          state.battery = Math.max(0, state.battery - 15);
          state.doorHp = Math.max(0, state.doorHp - 10);
          state.air = Math.max(0, state.air - 12);
          state.screenFlash = 0.6; state.flashColor = '220,38,38'; addTrauma(0.6);
          startEventBreather();
          Sfx.screech();
          showToast('👁 Quên kéo rèm cửa sổ! (-15% Pin, -10% HP cửa, -12% Tỉnh táo)', 'err', 4200);
          if (state.doorHp <= 0) { triggerGameOver(`${epCfgSim.doorName} vỡ do không kéo rèm kịp lúc!`); return; }
        }
      }
    } else if (!epCfgSim.hasWindow && state.windowShadow.active) {
      state.windowShadow.active = false;
      state.windowShadow.timer = 0;
    }

    // 11. Scheduled Events — STRICT EVENT MUTEX + NIGHT-SCALED BREATHER + PAUSED WHILE READING WECHAT/RULES!
    if (!isReading && !isMajorEventActive() && state.eventBreatherSec <= 0 && (!state.bloodTriggered || state.eclipseTimer >= 5.0)) {
      for (const ev of state.eventQueue) {
        if (!ev.fired && state.timeSec >= ev.atSec) {
          ev.fired = true;
          if (ev.type === 'blackout') {
            state.blackoutActive = true; state.roomLightOn = false;
            Sfx.zap(); addTrauma(0.45); triggerHitStop(0.045);
            npcSay('ajie', '停电了！快开电闸！(Cúp điện! Gạt cầu dao bên phải!)', 4500);
            showToast(curEpisodeId() === 5 ? '⚡ CÚP ĐIỆN! Đèn bốt bảo vệ đã tắt vì cúp điện! Bật đèn pin [F] tìm Cầu dao ở tường phải!' : '⚡ CÚP ĐIỆN ĐỘT NGỘT! Bật đèn pin [F] tìm Cầu dao ở tường phải!', 'err', 5000);
          } else if (ev.type === 'trance') {
            if (state.tranceWardSec > 0) {
              startEventBreather();
              showToast('🪙 Bùa Đồng Tiền đã chặn 1 đợt thôi miên Trăng Máu!', 'ok', 3400);
            } else {
              const candidates = state.npcs.filter((n) => !n.exhausted);
              const victim = candidates.length ? candidates[Math.floor(Math.random() * candidates.length)] : null;
              if (victim) {
                const lines = (state.story && state.story.tranceLines) || [
                  { zh: '门外的人在叫我的名字……我要去把门打开……', py: 'Ménwài de rén zài jiào wǒ de míngzi… wǒ yào qù bǎ mén dǎkāi…', vi: 'Người ngoài cửa đang gọi tên tớ… tớ phải ra mở cửa…' },
                  { zh: '月亮好红，好温柔……把窗帘拉开看看吧……', py: 'Yuèliang hǎo hóng, hǎo wēnróu… bǎ chuānglián lākāi kànkan ba…', vi: 'Trăng đỏ quá, dịu dàng quá… kéo rèm ra ngắm đi…' },
                ];
                const line = lines[Math.floor(Math.random() * lines.length)];
                state.tranceEvent = { npcId: victim.id, timer: 20, maxTime: 20, line };
                Sfx.eyeWarn();
                npcSay(victim.id, `🌀 ${line.zh}`, 19000);
                showToast(`🌀 ${victim.name} BỊ TRĂNG MÁU MÊ MẨN (20s)! Chạy lại đánh thức hoặc bấm Bùa Đồng Tiền cạnh cửa!`, 'err', 5200);
              }
            }
          } else if (ev.type === 'windowShadow') {
            if (!epCfgSim.hasWindow) {
              startEventBreather();
            } else {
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
            }
          } else if (ev.type === 'knock' && ev.knock) {
            if (state.ventTimer > 0 && ev.knock.isZombie) {
              state.ventTimer = 0; state.doorOpenAmt = 0;
              state.doorHp = Math.max(0, state.doorHp - 20);
              state.activeEvent = { type: 'slam', timer: 0 };
              Sfx.slam(true); addTrauma(0.55); triggerHitStop(0.045);
              showToast(`⚠ Đang hé cửa thì Quái áp sát ${epCfgSim.doorName}! (-20% HP) — Đẩy lùi ngay!`, 'err', 4500);
            } else {
              state.activeEvent = { type: 'knock', knock: ev.knock, timer: 0, impatientWaves: 0 };
              state.doorShake = 4; Sfx.knock();
              showToast(
                ev.knock.isHaoArrival
                  ? '🚪 Cộc… cộc! Hình như Lâm Hạo (P.403) đã chạy tới — ra cửa soi mắt thần kiểm tra!'
                  : `🚪 Cộc… cộc… cộc! Có người gõ ${epCfgSim.doorName}! Chạy ra ${epCfgSim.doorInspectVerb} ngay (chậm >12s sẽ bị đập cửa)!`,
                '',
                4600
              );
            }
          } else if (ev.type === 'slam') {
            state.ventTimer = 0; state.activeEvent = { type: 'slam', timer: 0 };
            state.doorShake = 10; addTrauma(0.52); triggerHitStop(0.045); Sfx.slam(false); spawnDoorDust(14);
            npcSay('ajie', '有怪物撞门！(Quái vật đang tông cửa!)', 4200);
            showToast(`💥 RẦM!! QUÁI ĐANG ĐẬP ${epCfgSim.doorName.toUpperCase()}! Chạy ra cửa giải Hệ Thống!`, 'err', 4600);
          }
          break;
        }
      }
    }

    // Night 5 Boss
    if (!isReading && night && night.bossSeal && !state.bossTriggered && state.timeSec >= BOSS_TIME_SEC && !isMajorEventActive()) {
      triggerBossRitual(false);
    }

    // 12. Active Door Event Drain + 12s Knock Impatience (-8% Door HP per wave)
    if (state.activeEvent && !state.bloodMoonSeq.active) {
      state.activeEvent.timer += simDt;
      if (state.activeEvent.type === 'knock') {
        if (!isReading && state.activeEvent.knock && state.bloodTriggered) {
          const wavesDue = Math.floor(state.activeEvent.timer / 12);
          const doneWaves = state.activeEvent.impatientWaves || 0;
          if (wavesDue > doneWaves) {
            state.activeEvent.impatientWaves = wavesDue;
            if (state.activeEvent.knock.isZombie) {
              state.doorHp = Math.max(0, state.doorHp - 8);
              state.doorShake = Math.max(state.doorShake, 9);
              addTrauma(0.36);
              Sfx.slam(false);
              spawnDoorDust(10);
              showToast('💥 Chần chừ quá 12s! Thứ ngoài cửa đập mạnh (-8% HP cửa)!', 'err', 3200);
              if (state.doorHp <= 0) { triggerGameOver('Chần chừ quá lâu — quái vật ngoài cửa đã đập vỡ cửa 404!'); return; }
            }
          }
          if (state.activeEvent.knock.isZombie && state.activeEvent.timer >= 34) {
            state.activeEvent = { type: 'slam', timer: 0 }; Sfx.slam(false); spawnDoorDust(14); addTrauma(0.45);
            showToast('💥 Kẻ ngoài cửa mất kiên nhẫn — đang TÔNG CỬA!', 'err', 3600);
          }
        }
      } else if (state.activeEvent.type === 'slam' || state.activeEvent.type === 'boss') {
        const aj = state.npcs.find((n) => n.id === 'ajie');
        const lh = state.npcs.find((n) => n.id === 'linhao');
        const ajHelping = Boolean(aj && !aj.exhausted && (aj.order === 'braceDoor' || Math.hypot(aj.x - 280, aj.y - 304) < 55));
        const lhHelping = Boolean(lh && !lh.exhausted && (lh.order === 'fixDoor' || Math.hypot(lh.x - 352, lh.y - 302) < 55));
        const allyMult = (ajHelping && lhHelping) ? 0.50 : ((ajHelping || lhHelping) ? 0.65 : 1.0);
        const baseDps = state.activeEvent.type === 'boss' ? 2.5 : 2.15;
        state.doorHp = Math.max(0, state.doorHp - baseDps * allyMult * dt);
        state.doorShake = Math.max(state.doorShake, 4.5);
        slamSfxAcc += dt;
        if (slamSfxAcc >= 1.75) { slamSfxAcc = 0; Sfx.slam(false); spawnDoorDust(7); addTrauma(0.26); }
        if (state.doorHp <= 0) { triggerGameOver(`Quái đã phá tung ${curEpisodeConfig().doorName}!`); return; }
      }
    }

    // 13. Rebalanced Battery Drain (Flashlight [F] drains ~2.4%/s in darkness -> tactical toggling!)
    if (!isReading && !state.bloodMoonSeq.active) {
      if (state.battery > 0) {
        let baseDrain = 0.025;
        if (state.roomLightOn && !state.blackoutActive) baseDrain += (curEpisodeId() === 5 ? 0.034 : 0.052);
        const flashDrainReal = state.flashlightOn
          ? ((!state.roomLightOn || state.blackoutActive) ? 2.4 : 1.2)
          : 0;
        state.battery = Math.max(0, state.battery - (baseDrain * simDt + flashDrainReal * dt));

        if (state.battery <= 0) {
          state.battery = 0; state.roomLightOn = false; state.flashlightOn = false;
          state.overlay = null; state.batteryDeadTimer = 3.0; Sfx.zap(); addTrauma(0.5);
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

    // Episode 2-5 dedicated simulation ticks
    updateEpisode2And3(dt, simDt, isReading);
    if (state.phase !== 'play') return;
    updateEpisode4And5(dt, simDt, isReading);
    if (state.phase !== 'play') return;

    // DEV God Mode: blocks death/Game Over ONLY (keeps hunger/air testable for visual Dizziness & Starvation!)
    const isGodMode = Boolean(state.devGodMode && isDevAccount());
    if (isGodMode) {
      if (state.doorHp < 1) state.doorHp = 1;
      if (state.battery < 1) state.battery = 1;
      state.batteryDeadTimer = 0;
    }

    // Unified Mandatory Game Over Check across ALL 5 Episodes (Ep1-Ep5)
    if (state.phase === 'play' && !isGodMode) {
      if (state.air <= 0) {
        triggerGameOver('Tỉnh táo cạn kiệt — bạn gục ngã trong ảo giác Trăng Máu!');
        return;
      }
      if (state.doorHp <= 0) {
        triggerGameOver(`${curEpisodeConfig().doorName} đã bị phá vỡ!`);
        return;
      }
      if (state.starveZeroTimer >= 18) {
        triggerGameOver('Kiệt sức vì đói giữa đêm Trăng Máu!');
        return;
      }
    }

    // 14. Heartbeat (safe optional call)
    if (state.doorHp < 40 || state.hunger < 30 || state.air < 35 || state.battery <= 0) {
      heartbeatAcc += dt;
      const interval = state.battery <= 0 ? 0.52 : ((state.doorHp < 20 || state.air < 15) ? 0.65 : 1.02);
      if (heartbeatAcc >= interval) {
        heartbeatAcc = 0;
        if (Sfx && typeof Sfx.heartbeat === 'function') Sfx.heartbeat();
      }
    }

    // 15. Dawn Victory at 05:00
    if (state.timeSec >= NIGHT_DURATION_SEC && !state.bloodMoonSeq.active) {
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
  function drawCoverImg(img, zoom = 1, panX = 0, panY = 0, rotRad = 0) {
    if (!img || !img.complete || !img.naturalWidth) return false;
    ctx.save();
    ctx.translate(CW / 2 + panX, CH / 2 + panY);
    if (rotRad) ctx.rotate(rotRad);
    ctx.scale(zoom, zoom);
    ctx.drawImage(img, -CW / 2, -CH / 2, CW, CH);
    ctx.restore();
    return true;
  }

  function renderCutsceneCanvas(nowMs) {
    const s = state.cutsceneSec;
    const t = nowMs * 0.001;
    const sh = cam.trauma * cam.trauma;
    ctx.save();
    if (sh > 0.001) {
      ctx.translate(Math.round(cam.shakeX), Math.round(cam.shakeY));
    }
    ctx.fillStyle = '#040206';
    ctx.fillRect(0, 0, CW, CH);

    const sceneFade = (localT, dur) => {
      const fadeIn = easeOutCubic(clamp(localT / 0.28, 0, 1));
      const fadeOut = easeOutCubic(clamp((dur - localT) / 0.24, 0, 1));
      return Math.max(0, Math.min(fadeIn, fadeOut));
    };

    if (s < 2.5) {
      const p = s / 2.5;
      ctx.globalAlpha = sceneFade(s, 2.5);
      drawCoverImg(assets.hallway, 1.03 + p * 0.12, 0, -p * 6, (p - 0.5) * 0.0105);
      ctx.globalAlpha = 1;
      if (Math.sin(t * 42) > 0.58 && s > 0.5 && s < 2.2) { ctx.fillStyle = 'rgba(0,0,0,0.34)'; ctx.fillRect(0, 0, CW, CH); }
    } else if (s < 5.0) {
      const loc = s - 2.5;
      const p = loc / 2.5;
      ctx.globalAlpha = sceneFade(loc, 2.5);
      drawCoverImg(assets.note, 1.05 + p * 0.1, 0, -8 + p * 10, (0.5 - p) * 0.0105);
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(220,38,38,${(0.10 + Math.sin(t * 5) * 0.04).toFixed(2)})`;
      ctx.fillRect(0, 0, CW, CH);
    } else if (s < 7.8) {
      const loc = s - 5.0;
      const p = loc / 2.8;
      ctx.globalAlpha = sceneFade(loc, 2.8);
      const jitterX = Math.sin(t * 47) * (p > 0.6 ? 2.6 : 0.9);
      drawCoverImg(assets.eye, 1.03 + p * 0.17, jitterX, 0, Math.sin(t * 1.4) * 0.008);
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      for (let y = 0; y < CH; y += 4) ctx.fillRect(0, y, CW, 1);
    } else {
      const sub = s - 7.8;
      ctx.fillStyle = '#030205';
      ctx.fillRect(0, 0, CW, CH);
      if (sub > 0.42 && assets.eye && assets.eye.complete) {
        ctx.globalAlpha = Math.min(0.32, (sub - 0.42) * 0.35);
        drawCoverImg(assets.eye, 1.16, 0, 0, 0);
        ctx.globalAlpha = 1;
      }
      // Subtle floating crimson embers on Title Splash
      for (let i = 0; i < 18; i++) {
        const ex = ((i * 47.3 + Math.sin(t * 1.3 + i) * 18) % CW + CW) % CW;
        const ey = CH - (((i * 31 + sub * (34 + (i % 4) * 12)) % (CH + 20)));
        const ea = clamp(sub * 0.6, 0, 0.72) * (0.4 + 0.6 * Math.sin(t * 5 + i));
        ctx.fillStyle = `rgba(248,113,113,${ea.toFixed(2)})`;
        ctx.fillRect(Math.round(ex), Math.round(ey), i % 3 === 0 ? 2.5 : 1.5, i % 3 === 0 ? 2.5 : 1.5);
      }
    }

    const vg = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.28, CW / 2, CH / 2, CW * 0.65);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.65)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, CW, CH);

    if (state.screenFlash > 0.01) { ctx.fillStyle = `rgba(220,38,38,${state.screenFlash.toFixed(2)})`; ctx.fillRect(0, 0, CW, CH); }
    ctx.restore();
  }

  function drawSingleEye(g, ex, ey, rx, ry, opts) {
    const lidOpen = clamp(opts.lidOpen, 0.02, 1.0);
    const slant = opts.slant || 0;
    const gx = opts.gazeX || 0;
    const gy = opts.gazeY || 0;
    const trail = opts.trail || [];
    const irisR = Math.min(rx, ry) * (opts.irisScale || 0.72);
    const t = opts.t || 0;
    const epId = opts.epId || 1;
    const openH = ry * lidOpen;

    g.save();
    g.globalCompositeOperation = 'source-over';
    g.translate(ex, ey);
    if (slant) g.rotate(slant);

    // 1. Almond eyelid clip path
    g.beginPath();
    g.moveTo(-rx, 0);
    g.quadraticCurveTo(0, -openH * 1.48, rx, 0);
    g.quadraticCurveTo(0, openH * 1.48, -rx, 0);
    g.closePath();

    g.save();
    g.clip();

    // 2. High-contrast Sclera (bright center, shaded outer rim + fine crimson veins)
    const scG = g.createRadialGradient(gx * 0.25, gy * 0.25, irisR * 0.45, 0, 0, rx * 1.04);
    scG.addColorStop(0, opts.scleraCenter || '#f2d8d0');
    scG.addColorStop(0.68, opts.scleraMid || '#e6bfb5');
    scG.addColorStop(1, opts.scleraEdge || '#7f242c');
    g.fillStyle = scG;
    g.fillRect(-rx - 2, -ry - 2, rx * 2 + 4, ry * 2 + 4);

    // Fine branching crimson capillaries creeping inward from corners
    g.strokeStyle = opts.veinColor || 'rgba(185, 28, 28, 0.62)';
    g.lineWidth = Math.max(0.75, rx * 0.032);
    const veinDirs = [-0.26, -0.08, 0.12, 0.28];
    for (let side = -1; side <= 1; side += 2) {
      for (let vi = 0; vi < veinDirs.length; vi++) {
        const va = veinDirs[vi];
        const sx = side * rx * 0.96;
        const sy = va * ry * 0.9;
        const mx = side * rx * 0.58;
        const my = (va + (vi % 2 === 0 ? 0.09 : -0.09)) * ry * 0.72;
        const tx = side * rx * 0.34;
        const ty = va * ry * 0.45;
        g.beginPath();
        g.moveTo(sx, sy);
        g.quadraticCurveTo(mx, my, tx, ty);
        g.stroke();
      }
    }

    // 3. Motion-blur trail (4-5 translucent historical copies of iris + pupil)
    const drawPupilCore = (px, py, alphaMul, isGhost) => {
      g.save();
      if (alphaMul < 0.99) g.globalAlpha = alphaMul;

      // 4. Episode-specific vibrant Iris
      const ig = g.createRadialGradient(px - irisR * 0.18, py - irisR * 0.18, irisR * 0.12, px, py, irisR);
      ig.addColorStop(0, opts.irisInner || '#ff4d4d');
      ig.addColorStop(0.62, opts.irisMid || '#dc2626');
      ig.addColorStop(1, opts.irisOuter || '#450a0a');
      g.fillStyle = ig;
      g.beginPath();
      g.arc(px, py, irisR, 0, Math.PI * 2);
      g.fill();

      if (!isGhost) {
        // Thick limbal ring
        g.strokeStyle = opts.limbalColor || '#1f0408';
        g.lineWidth = Math.max(1.1, irisR * 0.14);
        g.beginPath();
        g.arc(px, py, irisR * 0.96, 0, Math.PI * 2);
        g.stroke();

        // Radial iris striations
        const spokes = epId === 2 ? 10 : (epId === 3 ? 14 : 12);
        g.strokeStyle = opts.striationColor || 'rgba(255, 210, 180, 0.38)';
        g.lineWidth = Math.max(0.65, irisR * 0.055);
        for (let si = 0; si < spokes; si++) {
          const sa = (si * Math.PI * 2) / spokes + (epId === 5 ? t * 0.65 : 0);
          const r0 = irisR * 0.34;
          const r1 = irisR * 0.90;
          g.beginPath();
          g.moveTo(px + Math.cos(sa) * r0, py + Math.sin(sa) * r0);
          if (epId === 2) {
            // Cracked jagged fracture rays for Ep2
            const midA = sa + (si % 2 === 0 ? 0.14 : -0.14);
            g.lineTo(px + Math.cos(midA) * (irisR * 0.62), py + Math.sin(midA) * (irisR * 0.62));
          } else if (epId === 5) {
            // Swirling eldritch arcs for Ep5
            g.quadraticCurveTo(
              px + Math.cos(sa + 0.38) * (irisR * 0.62),
              py + Math.sin(sa + 0.38) * (irisR * 0.62),
              px + Math.cos(sa + 0.22) * r1,
              py + Math.sin(sa + 0.22) * r1
            );
            g.stroke();
            continue;
          }
          g.lineTo(px + Math.cos(sa) * r1, py + Math.sin(sa) * r1);
          g.stroke();
        }

        // Ep4 Cyber Lens: 2 counter-rotating geometric reticle rings
        if (epId === 4) {
          g.save();
          g.translate(px, py);
          g.strokeStyle = 'rgba(255, 196, 206, 0.82)';
          g.lineWidth = 0.95;
          g.rotate(t * 1.05);
          for (let q = 0; q < 4; q++) {
            const a0 = (q * Math.PI) / 2 + 0.18;
            g.beginPath();
            g.arc(0, 0, irisR * 0.82, a0, a0 + Math.PI * 0.28);
            g.stroke();
          }
          g.rotate(-t * 2.45);
          g.strokeStyle = 'rgba(56, 242, 255, 0.72)';
          g.lineWidth = 0.85;
          for (let q = 0; q < 6; q++) {
            const a0 = (q * Math.PI) / 3;
            g.beginPath();
            g.moveTo(Math.cos(a0) * irisR * 0.48, Math.sin(a0) * irisR * 0.48);
            g.lineTo(Math.cos(a0) * irisR * 0.68, Math.sin(a0) * irisR * 0.68);
            g.stroke();
          }
          g.restore();
        }
      }

      // 5. Jet-Black Pupil (#080204)
      g.fillStyle = '#080204';
      const pStyle = opts.pupilStyle || 'round';
      if (pStyle === 'slit') {
        const slitW = Math.max(1.2, irisR * (opts.slitWidth || 0.18));
        const slitH = irisR * 0.90;
        g.beginPath();
        g.moveTo(px, py - slitH);
        g.quadraticCurveTo(px + slitW * 1.45, py, px, py + slitH);
        g.quadraticCurveTo(px - slitW * 1.45, py, px, py - slitH);
        g.closePath();
        g.fill();
      } else if (pStyle === 'hex') {
        const hr = irisR * (opts.pupilScale || 0.44);
        g.beginPath();
        for (let hi = 0; hi < 6; hi++) {
          const ha = (hi * Math.PI) / 3 + t * 0.25;
          const hx = px + Math.cos(ha) * hr;
          const hy = py + Math.sin(ha) * hr;
          if (hi === 0) g.moveTo(hx, hy); else g.lineTo(hx, hy);
        }
        g.closePath();
        g.fill();
        if (!isGhost) {
          // Glowing red surveillance crosshair inside hex pupil
          g.strokeStyle = '#ff2244';
          g.lineWidth = 0.85;
          g.beginPath();
          g.moveTo(px - hr * 0.72, py); g.lineTo(px + hr * 0.72, py);
          g.moveTo(px, py - hr * 0.72); g.lineTo(px, py + hr * 0.72);
          g.stroke();
        }
      } else {
        const pr = irisR * (opts.pupilScale || 0.44);
        g.beginPath();
        g.arc(px, py, pr, 0, Math.PI * 2);
        g.fill();
      }

      // 6. Specular Highlight (#fff2ee) upper-left of pupil
      if (!isGhost) {
        const hlX = px - irisR * 0.30;
        const hlY = py - irisR * 0.30;
        const hlR = Math.max(1.3, irisR * 0.20);
        g.fillStyle = '#fff2ee';
        g.beginPath();
        g.arc(hlX, hlY, hlR, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255, 242, 238, 0.72)';
        g.beginPath();
        g.arc(px + irisR * 0.24, py + irisR * 0.22, Math.max(0.75, hlR * 0.42), 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    };

    // 7-Copy Velocity-Based Directional Pupil Motion Blur (visible at 144Hz-240Hz!)
    const vxPx = (state.eyePupilVx || 0) * (opts.trailScaleX || 8);
    const vyPx = (state.eyePupilVy || 0) * (opts.trailScaleY || 5);
    const speedPx = Math.hypot(vxPx, vyPx);
    if (speedPx > 1.2 || trail.length > 0) {
      const smearLen = clamp(speedPx * 0.24, 6, 22);
      const dirX = speedPx > 0.5 ? (vxPx / speedPx) : (trail.length ? (gx - trail[0].x * opts.trailScaleX) : 0);
      const dirY = speedPx > 0.5 ? (vyPx / speedPx) : (trail.length ? (gy - trail[0].y * opts.trailScaleY) : 0);
      const normD = Math.hypot(dirX, dirY) || 1;
      const ux = dirX / normD, uy = dirY / normD;
      for (let si = 7; si >= 1; si--) {
        const f = si / 7;
        const off = f * smearLen;
        drawPupilCore(gx - ux * off, gy - uy * off, 0.24 * (1 - f * 0.82), true);
      }
    }
    drawPupilCore(gx, gy, 1.0, false);

    // Subtle upper eyelid cast shadow for 3D depth
    const topSh = g.createLinearGradient(0, -openH, 0, -openH * 0.25);
    topSh.addColorStop(0, 'rgba(8, 2, 4, 0.62)');
    topSh.addColorStop(1, 'rgba(8, 2, 4, 0)');
    g.fillStyle = topSh;
    g.fillRect(-rx, -openH * 1.1, rx * 2, openH * 0.9);

    g.restore(); // end eyelid clip

    // Directional Eyelid Motion Blur when opening/blinking rapidly
    const lidSpeed = Math.abs(state.eyeLidVel || 0);
    if (lidSpeed > 0.35) {
      const lidDir = Math.sign(state.eyeLidVel || 1);
      const blurSpan = clamp(lidSpeed * 4.5, 4, 14);
      g.save();
      for (let li = 1; li <= 4; li++) {
        const lf = li / 4;
        const ghostH = clamp(openH - lidDir * lf * blurSpan, 1, ry * 1.15);
        g.strokeStyle = `rgba(220, 38, 38, ${(0.24 * (1 - lf * 0.75)).toFixed(3)})`;
        g.lineWidth = Math.max(1.2, rx * 0.08 * (1 - lf * 0.3));
        g.beginPath();
        g.moveTo(-rx, 0);
        g.quadraticCurveTo(0, -ghostH * 1.48, rx, 0);
        g.quadraticCurveTo(0, ghostH * 1.48, -rx, 0);
        g.closePath();
        g.stroke();
      }
      g.restore();
    }

    // Thick black upper & lower eyelid rims (almond frame)
    g.strokeStyle = '#070204';
    g.lineWidth = Math.max(2.0, rx * 0.11);
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(-rx, 0);
    g.quadraticCurveTo(0, -openH * 1.48, rx, 0);
    g.quadraticCurveTo(0, openH * 1.48, -rx, 0);
    g.closePath();
    g.stroke();

    // Thin crimson rim glow on lid crease
    g.strokeStyle = opts.lidRimColor || 'rgba(239, 68, 68, 0.65)';
    g.lineWidth = 0.95;
    g.beginPath();
    g.moveTo(-rx * 0.92, 0);
    g.quadraticCurveTo(0, -openH * 1.56, rx * 0.92, 0);
    g.stroke();

    g.restore();
  }

  function drawBloodMoonAndEye(g, epId, cx, cy, r, st) {
    const t = st.t;
    const animT = st.bloodMoonAnimT;
    const isSeq = st.seqActive;
    const sweepActive = st.sweepPhase !== 'idle';
    const rushActive = st.rushActive;
    const nightNum = st.nightNum;
    const b = clamp(st.bloodBlend != null ? st.bloodBlend : 1, 0, 1);
    const p1 = st.p1 != null ? st.p1 : smoothstep(0.00, 0.32, b);
    const p2 = st.p2 != null ? st.p2 : smoothstep(0.28, 0.78, b);

    g.save();
    g.globalCompositeOperation = 'source-over';

    // Phase 1 (0.00 -> 0.32): Cold moonlight dims smoothly (100% -> 35%), fades out as Phase 2 enters
    if (p2 < 0.99) {
      const coldDim = lerp(1.0, 0.35, p1);
      const coldVis = (1 - p2) * coldDim;
      const [cmR, cmG, cmB] = lerpRGB(224, 234, 248, 124, 118, 148, p1);
      const mg = g.createRadialGradient(cx, cy, 4, cx, cy, r * 2.1);
      mg.addColorStop(0, `rgba(${cmR},${cmG},${cmB},${(0.38 * coldVis).toFixed(3)})`);
      mg.addColorStop(0.55, `rgba(${cmR},${cmG},${cmB},${(0.14 * coldVis).toFixed(3)})`);
      mg.addColorStop(1, 'rgba(180, 18, 28, 0)');
      g.fillStyle = mg;
      g.beginPath(); g.arc(cx, cy, r * 2.1, 0, Math.PI * 2); g.fill();

      g.fillStyle = `rgba(${cmR},${cmG},${cmB},${(0.90 * (1 - p2) * lerp(1.0, 0.55, p1)).toFixed(3)})`;
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();

      if (p1 > 0.01) {
        const shX = cx + (1 - p1) * (r * 2.1);
        g.fillStyle = `rgba(14, 10, 24, ${(0.76 * p1 * (1 - p2)).toFixed(3)})`;
        g.beginPath(); g.arc(shX, cy, r + 0.8, 0, Math.PI * 2); g.fill();
      }
    }

    if (p2 <= 0.005) {
      g.restore();
      return;
    }

    // Phase 2 (0.28 -> 0.78): Subtle breathing Blood Moon + Episode-exclusive Eye fade in smoothly
    g.save();
    g.globalAlpha *= p2;
    const pulse = 1 + Math.sin(t * (sweepActive ? 6.5 : (rushActive ? 5.2 : 2.2))) * (sweepActive ? 0.032 : 0.018);
    const discR = r * pulse;

    // Smooth continuous eyelid opening during 00:00 transition with 0.18s blink post-awakening
    const blinkClose = (isSeq || sweepActive) ? 0 : Math.sin(st.eyeBlink);
    const baseOpen = clamp(st.eyelidOpen, 0, 1);
    const lidAmt = Math.max(0.02, baseOpen * (1 - blinkClose * 0.92));

    // Compute gaze target (during animT 0.70->1.0 performs a full menacing glance sweep!)
    let targetNx = 0, targetNy = 0;
    if (isSeq && animT >= 0.68 && animT < 1.0) {
      const gp = (animT - 0.68) / 0.32;
      const gAng = gp * Math.PI * 2.2 - Math.PI * 0.5;
      targetNx = Math.cos(gAng) * 0.94;
      targetNy = Math.sin(gAng) * 0.48;
    } else if (epId === 3) {
      const dart = Math.sin(t * (sweepActive ? 7.8 : 3.6)) * 0.88 + Math.sin(t * 9.5) * 0.14;
      targetNx = clamp(dart, -1, 1);
      targetNy = clamp((st.lookY - cy) / 260, -0.35, 0.35);
    } else if (epId === 2) {
      const ang = Math.atan2(st.lookY - cy, st.lookX - cx);
      const d = Math.min(0.75, Math.hypot(st.lookX - cx, st.lookY - cy) / 220);
      targetNx = Math.cos(ang) * d + Math.sin(t * 37) * 0.12;
      targetNy = Math.sin(ang) * d * 0.5 + Math.cos(t * 43) * 0.08;
    } else {
      const ang = Math.atan2(st.lookY - cy, st.lookX - cx);
      const d = Math.min(0.85, Math.hypot(st.lookX - cx, st.lookY - cy) / 190);
      targetNx = Math.cos(ang) * d;
      targetNy = Math.sin(ang) * d * 0.52;
    }

    // Update velocity-tracked gaze & 165ms time-windowed ring-buffer (144Hz-240Hz invariant!)
    const nowMs = performance.now();
    const prevGx = state.eyeGazeX;
    const prevGy = state.eyeGazeY;
    state.eyeGazeX = lerp(state.eyeGazeX, targetNx, 0.28);
    state.eyeGazeY = lerp(state.eyeGazeY, targetNy, 0.28);
    const instVx = (state.eyeGazeX - prevGx) * 60;
    const instVy = (state.eyeGazeY - prevGy) * 60;
    state.eyePupilVx = lerp(state.eyePupilVx || 0, instVx, 0.35);
    state.eyePupilVy = lerp(state.eyePupilVy || 0, instVy, 0.35);
    state.eyeTrail.push({ x: state.eyeGazeX, y: state.eyeGazeY, ts: nowMs });
    while (state.eyeTrail.length > 0 && (nowMs - state.eyeTrail[0].ts > 165 || state.eyeTrail.length > 18)) {
      state.eyeTrail.shift();
    }

    // ========================================================
    // EPISODE 1: CLASSIC HUMAN BLOOD EYE (Phòng 404)
    // ========================================================
    if (epId === 1) {
      const aura = g.createRadialGradient(cx, cy, discR * 0.5, cx, cy, discR * 2.25);
      aura.addColorStop(0, 'rgba(200, 28, 36, 0.58)');
      aura.addColorStop(1, 'rgba(180, 18, 28, 0)');
      g.fillStyle = aura;
      g.beginPath(); g.arc(cx, cy, discR * 2.25, 0, Math.PI * 2); g.fill();

      const discG = g.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, discR);
      discG.addColorStop(0, '#991b1b');
      discG.addColorStop(0.75, '#450a0a');
      discG.addColorStop(1, '#1f0408');
      g.fillStyle = discG;
      g.beginPath(); g.arc(cx, cy, discR, 0, Math.PI * 2); g.fill();

      const pupilDilate = 0.42 + Math.sin(t * 2.1) * 0.06;
      drawSingleEye(g, cx, cy, discR * 0.96, discR * 0.58, {
        epId: 1, t, lidOpen: lidAmt,
        gazeX: state.eyeGazeX * discR * 0.34,
        gazeY: state.eyeGazeY * discR * 0.22,
        trail: state.eyeTrail,
        trailScaleX: discR * 0.34,
        trailScaleY: discR * 0.22,
        scleraCenter: '#f5ded8', scleraMid: '#e8c0b8', scleraEdge: '#8a232c',
        irisInner: '#ff3344', irisMid: '#cc1424', irisOuter: '#4a050b',
        irisScale: 0.76, pupilScale: pupilDilate, pupilStyle: 'round',
      });
    }

    // ========================================================
    // EPISODE 2: INFECTED ECLIPSE EYE + GLOSSY BLOOD TEARS (Trạm Cách Ly 502)
    // ========================================================
    else if (epId === 2) {
      // Blazing fiery corona outside jet-black eclipse core
      const corona = g.createRadialGradient(cx, cy, discR * 0.76, cx, cy, discR * 2.35);
      corona.addColorStop(0, rushActive ? 'rgba(255,130,90,0.88)' : 'rgba(215,48,48,0.72)');
      corona.addColorStop(0.36, 'rgba(180,18,28,0.34)');
      corona.addColorStop(1, 'rgba(180, 18, 28, 0)');
      g.fillStyle = corona;
      g.beginPath(); g.arc(cx, cy, discR * 2.35, 0, Math.PI * 2); g.fill();

      // Jet-black eclipsed moon core + blazing corona ring
      g.fillStyle = '#0c0206';
      g.beginPath(); g.arc(cx, cy, discR * 0.96, 0, Math.PI * 2); g.fill();
      g.strokeStyle = rushActive ? '#fed7aa' : '#f97316';
      g.lineWidth = rushActive ? 3.0 : 2.3;
      g.beginPath(); g.arc(cx, cy, discR * 0.96, 0, Math.PI * 2); g.stroke();

      // Wide staring infected eye inside black core: jaundiced yellow sclera + cracked orange-red iris + tiny jitter pupil
      drawSingleEye(g, cx, cy, discR * 0.86, discR * 0.64, {
        epId: 2, t, lidOpen: lidAmt,
        gazeX: state.eyeGazeX * discR * 0.28,
        gazeY: state.eyeGazeY * discR * 0.20,
        trail: state.eyeTrail,
        trailScaleX: discR * 0.28,
        trailScaleY: discR * 0.20,
        scleraCenter: '#e8e2b0', scleraMid: '#dfd8a8', scleraEdge: '#7d6b28',
        veinColor: 'rgba(185, 28, 28, 0.78)',
        irisInner: '#ff6a2b', irisMid: '#dc2626', irisOuter: '#5c0c0c',
        striationColor: 'rgba(255, 236, 179, 0.58)',
        irisScale: 0.70, pupilScale: rushActive ? 0.24 : 0.28, pupilStyle: 'round',
        lidRimColor: 'rgba(251, 146, 60, 0.78)',
      });

      // 3 glossy blood tears dripping continuously from lower eyelid corners down toward glass bottom
      if (lidAmt > 0.35) {
        const tearOffsets = [-discR * 0.42, 0.08 * discR, discR * 0.44];
        const tearSpeed = rushActive ? 42 : 17;
        for (let di = 0; di < tearOffsets.length; di++) {
          const bx = cx + tearOffsets[di];
          const startY = cy + discR * 0.36;
          const maxLen = Math.max(24, (WIN.y + WIN.h) - startY + 6);
          const prog = ((t * tearSpeed * (0.85 + di * 0.18) + di * 17.3) % maxLen) / maxLen;
          const ty = startY + prog * maxLen;
          const swayX = Math.sin(prog * 7 + di * 2.1) * 1.6;
          const tw = rushActive ? 2.6 : 1.9;
          // Wet crimson tear streak from lower lid
          g.strokeStyle = rushActive ? 'rgba(220, 38, 38, 0.85)' : 'rgba(185, 28, 28, 0.70)';
          g.lineWidth = tw * 0.85;
          g.beginPath();
          g.moveTo(bx, startY);
          g.quadraticCurveTo(bx + swayX * 0.6, (startY + ty) * 0.5, bx + swayX, ty);
          g.stroke();
          // Glossy droplet bead + specular highlight
          g.fillStyle = rushActive ? '#ef4444' : '#dc2626';
          g.beginPath();
          g.ellipse(bx + swayX, ty, tw * 0.9, tw * 1.35, 0, 0, Math.PI * 2);
          g.fill();
          g.fillStyle = '#fff2ee';
          g.fillRect(bx + swayX - 0.7, ty - tw * 0.5, 1.1, 1.1);
        }
      }
    }

    // ========================================================
    // EPISODE 3: SLIT-PUPIL PREDATOR CAT EYE (Căn-tin 108)
    // ========================================================
    else if (epId === 3) {
      const aura = g.createRadialGradient(cx, cy, discR * 0.45, cx, cy, discR * 2.2);
      aura.addColorStop(0, 'rgba(235,105,22,0.62)');
      aura.addColorStop(0.5, 'rgba(180,18,28,0.28)');
      aura.addColorStop(1, 'rgba(180, 18, 28, 0)');
      g.fillStyle = aura;
      g.beginPath(); g.arc(cx, cy, discR * 2.2, 0, Math.PI * 2); g.fill();

      // Amber-orange blood moon disc
      const discG = g.createRadialGradient(cx - 4, cy - 4, 2, cx, cy, discR);
      discG.addColorStop(0, '#f97316');
      discG.addColorStop(0.62, '#b91c1c');
      discG.addColorStop(1, '#3b0908');
      g.fillStyle = discG;
      g.beginPath(); g.arc(cx, cy, discR, 0, Math.PI * 2); g.fill();

      // Slit dilates sharply when detecting/sweeping then snaps thin
      const slitW = sweepActive
        ? (0.34 + Math.sin(t * 14) * 0.14)
        : (0.14 + Math.max(0, Math.sin(t * 1.9)) * 0.06);

      drawSingleEye(g, cx, cy, discR * 0.96, discR * 0.54, {
        epId: 3, t, lidOpen: lidAmt, slant: -0.14,
        gazeX: state.eyeGazeX * discR * 0.42,
        gazeY: state.eyeGazeY * discR * 0.12,
        trail: state.eyeTrail,
        trailScaleX: discR * 0.42,
        trailScaleY: discR * 0.12,
        scleraCenter: '#f2d9a8', scleraMid: '#c47a38', scleraEdge: '#3d1008',
        veinColor: 'rgba(153, 27, 27, 0.55)',
        irisInner: '#ffd166', irisMid: '#ffb833', irisOuter: '#d9381e',
        striationColor: 'rgba(255, 245, 200, 0.50)',
        irisScale: 0.84, pupilStyle: 'slit', slitWidth: slitW,
        lidRimColor: 'rgba(251, 191, 36, 0.72)',
      });
    }

    // ========================================================
    // EPISODE 4: CYBER GLITCH SURVEILLANCE EYE (Phòng Máy 307)
    // ========================================================
    else if (epId === 4) {
      const aura = g.createRadialGradient(cx, cy, discR * 0.45, cx, cy, discR * 2.15);
      aura.addColorStop(0, 'rgba(215,24,62,0.60)');
      aura.addColorStop(1, 'rgba(180, 18, 28, 0)');
      g.fillStyle = aura;
      g.beginPath(); g.arc(cx, cy, discR * 2.15, 0, Math.PI * 2); g.fill();

      const discG = g.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, discR);
      discG.addColorStop(0, '#9f1239');
      discG.addColorStop(0.7, '#3b0716');
      discG.addColorStop(1, '#120309');
      g.fillStyle = discG;
      g.beginPath(); g.arc(cx, cy, discR, 0, Math.PI * 2); g.fill();

      drawSingleEye(g, cx, cy, discR * 0.94, discR * 0.56, {
        epId: 4, t, lidOpen: lidAmt,
        gazeX: state.eyeGazeX * discR * 0.34,
        gazeY: state.eyeGazeY * discR * 0.20,
        trail: state.eyeTrail,
        trailScaleX: discR * 0.34,
        trailScaleY: discR * 0.20,
        scleraCenter: '#ece2ec', scleraMid: '#cbd5e1', scleraEdge: '#475569',
        veinColor: 'rgba(225, 29, 72, 0.52)',
        irisInner: '#ff2244', irisMid: '#e11d48', irisOuter: '#4c0519',
        striationColor: 'rgba(255, 160, 180, 0.44)',
        irisScale: 0.78, pupilScale: 0.44, pupilStyle: 'hex',
        lidRimColor: 'rgba(56, 242, 255, 0.65)',
      });

      // Periodic Cyber Glitch every 1.2-2.2s (lasts ~0.18s): 2-3 horizontal Cyan (#38f2ff) & Red (#ff2244) ±4px bands
      const glitchCycle = (t * 0.58) % 1;
      if (glitchCycle > 0.88 || sweepActive) {
        const bandCount = 3;
        for (let bi = 0; bi < bandCount; bi++) {
          const by = cy - discR * 0.55 + bi * (discR * 0.44) + Math.sin(t * 60 + bi * 5) * 3;
          const bh = 2.6 + (bi % 2) * 1.4;
          const bw = discR * (1.45 - bi * 0.14);
          g.fillStyle = 'rgba(56, 242, 255, 0.58)';
          g.fillRect(cx - bw * 0.5 - 4, by, bw, bh);
          g.fillStyle = 'rgba(255, 34, 68, 0.58)';
          g.fillRect(cx - bw * 0.5 + 4, by + 1, bw, bh);
        }
      }
    }

    // ========================================================
    // EPISODE 5: ELDRITCH TRIPLE-EYE MOON (Trạm Gác Cổng Sau)
    // ========================================================
    else {
      const isHighAwake = nightNum >= 20 || sweepActive || rushActive;
      const aura = g.createRadialGradient(cx, cy, discR * 0.55, cx, cy, discR * 3.8);
      aura.addColorStop(0, isHighAwake ? 'rgba(180, 18, 28, 0.42)' : 'rgba(180, 18, 28, 0.32)');
      aura.addColorStop(0.48, 'rgba(120, 14, 24, 0.14)');
      aura.addColorStop(1, 'rgba(180, 18, 28, 0)');
      g.fillStyle = aura;
      g.beginPath(); g.arc(cx, cy, discR * 3.8, 0, Math.PI * 2); g.fill();

      // Clean 1:1 giant crimson Blood Moon disc (NO bowling-ball craters!)
      const discG = g.createRadialGradient(cx - 5, cy - 6, 4, cx, cy, discR);
      discG.addColorStop(0, '#dc2626');
      discG.addColorStop(0.58, '#88131d');
      discG.addColorStop(0.90, '#450a0a');
      discG.addColorStop(1, '#1c0407');
      g.fillStyle = discG;
      g.beginPath(); g.arc(cx, cy, discR, 0, Math.PI * 2); g.fill();

      // Slowly rotating crimson eclipse seal ring around the Grand Eye
      g.save();
      g.translate(cx, cy);
      g.rotate(t * 0.24);
      g.strokeStyle = 'rgba(254, 202, 202, 0.52)';
      g.lineWidth = 1.1;
      g.beginPath(); g.arc(0, 0, discR * 0.90, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      g.lineWidth = 0.9;
      g.beginPath(); g.arc(0, 0, discR * 0.78, 0, Math.PI * 2); g.stroke();
      for (let ri = 0; ri < 8; ri++) {
        const ra = (ri * Math.PI) / 4;
        g.beginPath();
        g.moveTo(Math.cos(ra) * discR * 0.78, Math.sin(ra) * discR * 0.78);
        g.lineTo(Math.cos(ra) * discR * 0.92, Math.sin(ra) * discR * 0.92);
        g.stroke();
      }
      g.restore();

      // Central Grand White-Red Eyeball
      drawSingleEye(g, cx, cy - discR * 0.06, discR * 0.64, discR * 0.42, {
        epId: 5, t, lidOpen: lidAmt,
        gazeX: state.eyeGazeX * discR * 0.24,
        gazeY: state.eyeGazeY * discR * 0.14,
        trail: state.eyeTrail,
        trailScaleX: discR * 0.24,
        trailScaleY: discR * 0.14,
        scleraCenter: '#fff0ec', scleraMid: '#f2d8d0', scleraEdge: '#881337',
        irisInner: '#ff2e4c', irisMid: '#be123c', irisOuter: '#3b0716',
        striationColor: 'rgba(255, 224, 230, 0.52)',
        irisScale: 0.76, pupilScale: 0.48, pupilStyle: 'round',
        lidRimColor: 'rgba(254, 202, 202, 0.78)',
      });

      // 2 Symmetrical Side Eyes (half-open Nights 18-19; wide open gazing together Nights 20-21 or Rush!)
      const sideLid = lidAmt * (isHighAwake ? 1.0 : 0.48);
      const sideOffX = discR * 0.56;
      const sideOffY = discR * 0.30;
      const sideOpts = (slantDir) => ({
        epId: 5, t, lidOpen: sideLid, slant: slantDir * 0.28,
        gazeX: state.eyeGazeX * discR * 0.13,
        gazeY: state.eyeGazeY * discR * 0.08,
        trail: isHighAwake ? state.eyeTrail : [],
        trailScaleX: discR * 0.13,
        trailScaleY: discR * 0.08,
        scleraCenter: '#f5ded8', scleraMid: '#e6b8b2', scleraEdge: '#7f1d1d',
        irisInner: '#ff4d5e', irisMid: '#dc2626', irisOuter: '#450a0a',
        irisScale: 0.76, pupilScale: 0.44, pupilStyle: 'round',
        lidRimColor: 'rgba(248, 113, 113, 0.72)',
      });
      drawSingleEye(g, cx - sideOffX, cy + sideOffY, discR * 0.32, discR * 0.20, sideOpts(1));
      drawSingleEye(g, cx + sideOffX, cy + sideOffY, discR * 0.32, discR * 0.20, sideOpts(-1));
    }

    g.restore(); // End Phase 2 p2 alpha
    g.restore();
  }

  function drawWindowWeatherBarsCurtains(t, p1, p2, p3, epId, nightNum) {
    if (state.windowShadow.active && !state.curtainClosed) {
      ctx.fillStyle = 'rgba(6,2,8,0.92)'; ctx.fillRect(WIN.cx - 24, WIN.y + 16, 48, 46);
      ctx.fillStyle = '#ef4444'; ctx.fillRect(WIN.cx - 12, WIN.y + 32, 5, 3); ctx.fillRect(WIN.cx + 7, WIN.y + 32, 5, 3);
    }

    // Episode-Exclusive Window Weather fades in strictly during Phase 3 (0.55 -> 1.00)
    if (p3 > 0.01) {
      ctx.save();
      ctx.globalAlpha *= p3;
      if (epId === 1) {
        for (let ri = 0; ri < state.rain.length; ri++) {
          const r = state.rain[ri];
          const fg = r.layer === 1;
          ctx.fillStyle = fg
            ? (nightNum >= 4 ? 'rgba(248,113,113,0.82)' : 'rgba(239,68,68,0.70)')
            : 'rgba(185,28,28,0.44)';
          ctx.fillRect(WIN.x + r.x * WIN.w, WIN.y + r.y * WIN.h, fg ? 1.2 : 1, fg ? (nightNum >= 4 ? 8 : 6) : 4);
        }
      } else if (epId === 2) {
        const rushActive = Boolean((state.zombieRush && state.zombieRush.phase === 'rush') || state.bloodRainActive);
        const dropCount = rushActive ? 14 : 6;
        const speedMul = rushActive ? 34 : 11;
        for (let di = 0; di < dropCount; di++) {
          const seed = di * 19.7 + 3.1;
          const prog = ((t * speedMul * (0.75 + (di % 3) * 0.25) + seed * 9) % (WIN.h + 14)) / (WIN.h + 14);
          const baseX = WIN.x + 12 + ((di * 23 + 7) % (WIN.w - 24));
          const driftX = Math.sin(prog * 9 + seed) * (rushActive ? 3.2 : 2.2);
          const dx = baseX + driftX;
          const dy = WIN.y - 4 + prog * (WIN.h + 10);
          const dr = rushActive ? (2.2 + (di % 2) * 0.8) : 1.7;
          ctx.strokeStyle = rushActive ? 'rgba(185, 28, 28, 0.52)' : 'rgba(153, 27, 27, 0.36)';
          ctx.lineWidth = dr * 0.85;
          ctx.beginPath();
          ctx.moveTo(baseX + Math.sin((prog - 0.16) * 9 + seed) * 2, dy - (rushActive ? 14 : 9));
          ctx.quadraticCurveTo(dx - driftX * 0.4, dy - 4, dx, dy);
          ctx.stroke();
          ctx.fillStyle = rushActive ? '#dc2626' : '#b91c1c';
          ctx.beginPath(); ctx.ellipse(dx, dy, dr * 0.85, dr * 1.2, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(254, 226, 226, 0.72)';
          ctx.fillRect(dx - 0.6, dy - dr * 0.45, 1.1, 1.1);
        }
      } else if (epId === 4) {
        const icy = state.coldRainActive;
        for (let ri = 0; ri < 24; ri++) {
          const rx = WIN.x + 6 + (((ri * 17.3 + t * 54) % (WIN.w + 18)));
          const ry = WIN.y - 6 + (((ri * 29.1 + t * (icy ? 148 : 112)) % (WIN.h + 14)));
          ctx.strokeStyle = (ri % 3 === 0 && icy)
            ? 'rgba(147, 197, 253, 0.78)'
            : (ri % 2 === 0 ? 'rgba(239, 68, 68, 0.76)' : 'rgba(185, 28, 28, 0.50)');
          ctx.lineWidth = ri % 2 === 0 ? 1.5 : 1.0;
          ctx.beginPath(); ctx.moveTo(rx, ry); ctx.lineTo(rx - 5, ry + 11); ctx.stroke();
        }
      }
      ctx.restore();
    }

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

    if (nightNum >= 4 && p3 > 0.01 && state.curtainCloseAnim < 0.99) {
      const openFactor = Math.max(0, 1 - state.curtainCloseAnim);
      const mPulse = (0.24 + Math.sin(t * 2.6) * 0.08) * openFactor * p3;
      const mgMist = ctx.createLinearGradient(WIN.cx, WIN.y + WIN.h - 22, WIN.cx, WIN.y + WIN.h + 4);
      mgMist.addColorStop(0, 'rgba(180, 18, 28, 0)');
      mgMist.addColorStop(1, `rgba(190, 24, 34, ${mPulse.toFixed(3)})`);
      ctx.fillStyle = mgMist;
      ctx.fillRect(WIN.x, WIN.y + WIN.h - 22, WIN.w, 24);
    }

    // Dark iron bars & mullions layered ON TOP of Moon + Eye
    const bars = [266, 279, 294, 309, 323, 338, 353, 368];
    const openFactor = Math.max(0, 1 - state.curtainCloseAnim);
    const [rimR, rimG, rimB] = lerpRGB(172, 200, 240, 224, 48, 56, p2);
    const barRimA = (0.14 * lerp(1.0, 0.35, p1) * (1 - p2) + 0.34 * p2) * openFactor;
    bars.forEach((bx) => {
      ctx.fillStyle = '#1b1419';
      ctx.fillRect(bx, WIN.y, 2, WIN.h);
      if (barRimA > 0.02) {
        ctx.fillStyle = `rgba(${rimR},${rimG},${rimB},${barRimA.toFixed(3)})`;
        ctx.fillRect(bx + 2, WIN.y, 1, WIN.h);
      }
    });
    ctx.fillStyle = '#2b2025';
    ctx.fillRect(WIN.cx - 2, WIN.y, 4, WIN.h);
    ctx.fillRect(WIN.x, WIN.cy - 1, WIN.w, 3);

    if (epId === 1 && p3 > 0.01 && state.bloodDrops.length) {
      ctx.fillStyle = `rgba(220, 38, 38, ${p3.toFixed(2)})`;
      state.bloodDrops.forEach((d) => ctx.fillRect(d.x, d.y, 2, 5));
    }
  }

  function getCurtainMetrics(t) {
    const openFactor = Math.max(0, 1 - state.curtainCloseAnim);
    const bSw = state.bloodTriggered ? clamp(state.bloodMoonBlend, 0, 1) : 0;
    // Sway dampens smoothly as curtains seal shut so no gaps flash in the center
    const sway = (Math.sin(t * 2.2) * lerp(1.1, 0.5, bSw) + Math.sin(t * 4.6) * (1.5 * bSw)) * openFactor;
    const cw = 6 + state.curtainCloseAnim * (WIN.w * 0.5 - 5);
    const leftW = Math.max(2, cw + sway);
    const rightX = Math.min(WIN.x + WIN.w - 2, WIN.x + WIN.w - cw + sway);
    const rightW = Math.max(2, (WIN.x + WIN.w) - rightX + 1);
    const gapLeft = WIN.x + leftW;
    const gapRight = rightX;
    return { openFactor, cw, leftW, rightX, rightW, gapLeft, gapRight, gapW: Math.max(0, gapRight - gapLeft) };
  }

  function drawWindowCurtains(t) {
    const cm = getCurtainMetrics(t);
    const drawDrape = (x0, w) => {
      const g = ctx.createLinearGradient(x0, WIN.y, x0 + w, WIN.y);
      g.addColorStop(0, '#361016');
      g.addColorStop(0.5, '#521822');
      g.addColorStop(1, '#2b0b11');
      ctx.fillStyle = g;
      ctx.fillRect(Math.round(x0), WIN.y, Math.max(2, Math.round(w)), WIN.h);
      // Subtle vertical fabric folds
      ctx.fillStyle = 'rgba(10, 3, 6, 0.24)';
      for (let fx = Math.round(x0) + 6; fx < x0 + w - 3; fx += 9) {
        ctx.fillRect(fx, WIN.y, 2, WIN.h);
      }
    };
    drawDrape(WIN.x, cm.leftW);
    drawDrape(cm.rightX, cm.rightW);
    // Center overlap seam shadow when nearly/fully closed
    if (state.curtainCloseAnim > 0.85) {
      ctx.fillStyle = 'rgba(12, 3, 7, 0.65)';
      ctx.fillRect(Math.round(WIN.cx - 1), WIN.y, 2, WIN.h);
    }
  }

  function drawEp5NightClouds(t, p1, p2) {
    const cloudBands = [
      { y: 20, h: 9, w: 132, speed: 6.2, off: 40, a: 0.32 },
      { y: 66, h: 11, w: 162, speed: -4.8, off: 270, a: 0.36 },
      { y: 84, h: 9, w: 146, speed: 5.0, off: 480, a: 0.30 },
    ];
    const p2v = p2 || 0;
    const [cR, cG, cB] = lerpRGB(12, 16, 28, 24, 5, 11, p2v);
    for (let ci = 0; ci < cloudBands.length; ci++) {
      const cb = cloudBands[ci];
      const span = CW + cb.w * 2;
      const cx = (((cb.off + t * cb.speed) % span) + span) % span - cb.w;
      const cA = cb.a * lerp(0.85, 1.0, p2v);
      ctx.fillStyle = `rgba(${cR}, ${cG}, ${cB}, ${cA.toFixed(3)})`;
      ctx.beginPath();
      ctx.ellipse(cx + cb.w * 0.5, cb.y, cb.w * 0.5, cb.h * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + cb.w * 0.32, cb.y - 2.5, cb.w * 0.28, cb.h * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderWindowDynamic(t, b, p1, p2, p3, lookX, lookY) {
    const epId = curEpisodeId();
    const epCfg = curEpisodeConfig();
    const nightNum = state.nightIdx + 1;

    // Pre-00:00 sky & pure cold night moon (NO hard clip box, NO red/orange pre-tint)
    if (!epCfg.hasWindow) {
      if (!state.bloodTriggered) {
        const mx = 320, my = 48, mr = 35;
        const mg = ctx.createRadialGradient(mx, my, 8, mx, my, 155);
        mg.addColorStop(0, 'rgba(218, 230, 246, 0.38)');
        mg.addColorStop(0.55, 'rgba(148, 174, 214, 0.14)');
        mg.addColorStop(1, 'rgba(180, 18, 28, 0)');
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(mx, my, 155, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(218, 230, 246, 0.88)';
        ctx.beginPath(); ctx.arc(mx, my, mr * 0.92, 0, Math.PI * 2); ctx.fill();
        drawEp5NightClouds(t, 0, 0);
      }
      return;
    }

    const openFactor = Math.max(0, 1 - state.curtainCloseAnim);
    ctx.save();
    ctx.beginPath();
    ctx.rect(WIN.x, WIN.y, WIN.w, WIN.h);
    ctx.clip();

    // Layer 2 (UNDER Curtains): Sky, Clouds, Pre-00:00 Moon & Bars — all scaled by openFactor (skip when closed!)
    if (openFactor >= 0.01) {
      ctx.save();
      ctx.globalAlpha = openFactor;
      const [s1R, s1G, s1B] = lerpRGB(11, 18, 38, 18, 14, 30, p1);
      const [skyR, skyG, skyB] = lerpRGB(s1R, s1G, s1B, epId === 4 ? 36 : 44, epId === 4 ? 9 : 7, epId === 4 ? 26 : 14, p2);
      ctx.fillStyle = `rgb(${skyR},${skyG},${skyB})`;
      ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);

      if (epId === 4 && p3 > 0.05) {
        const boltCycle = (t * 0.34) % 1;
        const ep4L = (boltCycle > 0.91 && boltCycle < 0.945) ? 0.72 : ((boltCycle > 0.955 && boltCycle < 0.975) ? 0.45 : 0);
        if (ep4L > 0) {
          ctx.fillStyle = `rgba(248, 113, 113, ${(ep4L * 0.42 * p3).toFixed(3)})`;
          ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
        }
      }

      const clX = WIN.x + ((t * (epId === 4 ? 18 : 8)) % 160) - 35;
      const [clR, clG, clB] = lerpRGB(34, 48, 82, 82, 16, 24, p2);
      ctx.fillStyle = `rgba(${clR},${clG},${clB},0.55)`;
      ctx.fillRect(clX, WIN.y + 8, 48, 7);
      ctx.fillRect(clX + 62, WIN.y + 24, 52, 6);

      if (!state.bloodTriggered) {
        const mx = WIN.cx, my = WIN.cy - 2, mr = 25;
        const mg = ctx.createRadialGradient(mx, my, 4, mx, my, mr * 1.65);
        mg.addColorStop(0, 'rgba(224, 234, 248, 0.42)');
        mg.addColorStop(1, 'rgba(180, 18, 28, 0)');
        ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, mr * 1.65, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgb(224, 234, 248)';
        ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
      }

      drawWindowWeatherBarsCurtains(t, p1, p2, p3, epId, nightNum);
      ctx.restore();
    } else {
      // Closed backing so zero light bleeds through behind curtains
      ctx.fillStyle = '#14060a';
      ctx.fillRect(WIN.x, WIN.y, WIN.w, WIN.h);
    }

    // Layer 3 (OVER Window Sky/Moon, BEFORE Multiply Room Darkness): Dark-Crimson Curtains!
    drawWindowCurtains(t);
    ctx.restore();
  }

  function renderPostMultiplyBloodMoon(t, b, p1, p2, p3, lookX, lookY) {
    if (!state.bloodTriggered || state.dawnBlend >= 0.98) return;
    const epId = curEpisodeId();
    const epCfg = curEpisodeConfig();
    const nightNum = state.nightIdx + 1;
    const rushActive = Boolean((state.zombieRush && state.zombieRush.phase === 'rush') || state.bloodRainActive);
    const moonSt = {
      t,
      bloodBlend: b,
      p1,
      p2,
      p3,
      nightNum,
      lookX,
      lookY,
      seqActive: state.bloodMoonSeq.active,
      bloodMoonAnimT: state.bloodMoonSeq.active ? state.bloodMoonAnimT : 1,
      eyelidOpen: clamp(state.eyelidOpen || 0, 0, 1),
      eyeBlink: state.eyeBlink,
      sweepPhase: state.eyeSweep.phase,
      rushActive,
    };

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    const dawnAlpha = state.dawnBlend > 0.01 ? clamp(1 - state.dawnBlend, 0, 1) : 1;

    if (!epCfg.hasWindow) {
      // Ep5: NO horizontal clip or hard fillRect! All sky gradients fade cleanly to rgba(180, 18, 28, 0).
      ctx.globalAlpha = dawnAlpha;
      const eclipseWashA = 0.34 * p1 * (1 - p2 * 0.6);
      if (eclipseWashA > 0.005) {
        const skyWash = ctx.createLinearGradient(0, 0, 0, 210);
        skyWash.addColorStop(0, `rgba(14, 10, 24, ${eclipseWashA.toFixed(3)})`);
        skyWash.addColorStop(1, 'rgba(180, 18, 28, 0)');
        ctx.fillStyle = skyWash;
        ctx.fillRect(0, 0, CW, 210);
      }
      if (p2 > 0.01) {
        const skyHaze = ctx.createRadialGradient(320, 48, 20, 320, 48, 250);
        skyHaze.addColorStop(0, `rgba(180, 18, 28, ${(0.30 * p2).toFixed(3)})`);
        skyHaze.addColorStop(0.45, `rgba(125, 16, 28, ${(0.15 * p2).toFixed(3)})`);
        skyHaze.addColorStop(0.78, `rgba(180, 18, 28, ${(0.04 * p2).toFixed(3)})`);
        skyHaze.addColorStop(1, 'rgba(180, 18, 28, 0)');
        ctx.fillStyle = skyHaze;
        ctx.beginPath();
        ctx.arc(320, 48, 250, 0, Math.PI * 2);
        ctx.fill();
      }
      drawBloodMoonAndEye(ctx, 5, 320, 48, 36, moonSt);
      drawEp5NightClouds(t, p1, p2);
    } else {
      const openFactor = Math.max(0, 1 - state.curtainCloseAnim);
      const cm = getCurtainMetrics(t);
      if (openFactor >= 0.01 && cm.gapW > 1) {
        // Ep1-4: Clip STRICTLY to the OPEN gap between the curtains and scale by openFactor -> ZERO bleed over closed curtains!
        ctx.globalAlpha = dawnAlpha * openFactor;
        ctx.beginPath();
        ctx.rect(cm.gapLeft, WIN.y, cm.gapW, WIN.h);
        ctx.clip();
        drawBloodMoonAndEye(ctx, epId, WIN.cx, WIN.cy - 2, 25, moonSt);
        if (epId === 4 && p3 > 0.1) {
          const boltCycle = (t * 0.34) % 1;
          const ep4L = (boltCycle > 0.91 && boltCycle < 0.945) ? 0.72 : ((boltCycle > 0.955 && boltCycle < 0.975) ? 0.45 : 0);
          if (ep4L > 0.3) {
            ctx.strokeStyle = `rgba(254, 202, 202, ${(ep4L * 0.9 * p3).toFixed(3)})`;
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(WIN.x + 28, WIN.y + 2);
            ctx.lineTo(WIN.x + 22, WIN.y + 22);
            ctx.lineTo(WIN.x + 31, WIN.y + 34);
            ctx.lineTo(WIN.x + 19, WIN.y + 56);
            ctx.stroke();
          }
        }
        drawWindowWeatherBarsCurtains(t, p1, p2, p3, epId, nightNum);
      } else if (state.curtainCloseAnim > 0.85 && p2 > 0.01) {
        // When curtains are sealed shut: ONLY a subtle <=2px crimson slit along the far outer left/right window edges
        const edgeA = (0.20 + Math.sin(t * 2.4) * 0.05) * dawnAlpha * p2 * smoothstep(0.85, 1.0, state.curtainCloseAnim);
        ctx.fillStyle = `rgba(195, 28, 36, ${edgeA.toFixed(3)})`;
        ctx.fillRect(WIN.x, WIN.y + 1, 1.5, WIN.h - 2);
        ctx.fillRect(WIN.x + WIN.w - 1.5, WIN.y + 1, 1.5, WIN.h - 2);
      }
    }
    ctx.restore();
  }

  function samplePolyPoint(poly, t01) {
    let total = 0;
    const lens = [];
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      lens.push(l);
      total += l;
    }
    let dist = (t01 % 1) * total;
    for (let i = 0; i < poly.length; i++) {
      if (dist <= lens[i] || i === poly.length - 1) {
        const a = poly[i];
        const b = poly[(i + 1) % poly.length];
        const f = lens[i] > 0.001 ? dist / lens[i] : 0;
        return { x: a[0] + (b[0] - a[0]) * f, y: a[1] + (b[1] - a[1]) * f };
      }
      dist -= lens[i];
    }
    return { x: poly[0][0], y: poly[0][1] };
  }

  function renderRoomCanvas(nowMs) {
    if (!ctx || !lightCtx || !baked) return;
    const t = nowMs * 0.001;
    const nightNum = state.nightIdx + 1;
    const epId = curEpisodeId();
    const epCfg = curEpisodeConfig();
    const lightsDead = state.battery <= 0 && state.phase === 'play';
    const roomLit = !lightsDead && !state.blackoutActive && state.roomLightOn;
    const seq = state.bloodMoonSeq;

    const b = state.bloodTriggered ? clamp(state.bloodMoonBlend, 0, 1) : 0;
    const p1 = smoothstep(0.00, 0.32, b);
    const p2 = smoothstep(0.28, 0.78, b);
    const p3 = smoothstep(0.55, 1.00, b);
    const isPreOsc = !state.bloodTriggered && state.phase === 'play' && state.timeSec >= 91.6;
    const preDim = isPreOsc ? (0.955 + Math.sin(t * 27) * 0.045) : 1.0; // Safe [0.91, 1.0] micro-osc
    let subtleTubeOsc = 1.0;
    if (roomLit && (p2 > 0.01 || state.air < 35)) {
      const flickerAmp = (state.air < 35 ? 0.13 : 0) + (nightNum >= 3 ? 0.09 : 0.055) * p2;
      subtleTubeOsc = 1.0 - (0.13 * p2) + Math.sin(t * 15) * flickerAmp + Math.sin(t * 29) * (flickerAmp * 0.5);
    }
    const tubeStrength = roomLit ? clamp(preDim * subtleTubeOsc, 0.68, 1.0) : 0;

    // ========================================================
    // LAYER 1: CAMERA TRANSFORM (Zoom + Pan + Trauma Shake, Zero Edge Leak!)
    // ========================================================
    const ec = getEffectiveCam();
    ctx.save();
    ctx.translate(CW / 2 + ec.tx, CH / 2 + ec.ty);
    if (ec.rot) ctx.rotate(ec.rot);
    ctx.scale(ec.zoom, ec.zoom);
    ctx.translate(-CW / 2, -CH / 2);

    // ========================================================
    // LAYER 2: PAINTED EPISODE ROOM BASE + EPISODE-ISOLATED PROPS
    // ========================================================
    ctx.imageSmoothingEnabled = false;
    const roomImg = curRoomImg();
    if (roomImg && roomImg.complete && roomImg.naturalWidth) {
      ctx.drawImage(roomImg, 0, 0, CW, CH);
    } else {
      ctx.fillStyle = '#18141f'; ctx.fillRect(0, 0, CW, CH);
    }

    // ========================================================
    // LAYER 3: CLIPPED WINDOW (Indoor Ep1-4) OR OPEN SKY AURA (Ep5)
    // ========================================================
    const lookX = state.phase === 'title' ? mouse.x : state.player.x;
    const lookY = state.phase === 'title' ? mouse.y : state.player.y;
    renderWindowDynamic(t, b, p1, p2, p3, lookX, lookY);

    // Episode 1 Dorm 404 Exclusive Props (STRICTLY GUARDED: NEVER LEAK TO EP 2–5!)
    if (epId === 1) {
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

      if (nightNum >= 3) {
        ctx.save();
        const puddleG = ctx.createRadialGradient(320, 338, 6, 320, 338, 42);
        puddleG.addColorStop(0, 'rgba(6,5,12,0.68)');
        puddleG.addColorStop(1, 'rgba(6,5,12,0)');
        ctx.fillStyle = puddleG;
        ctx.beginPath(); ctx.ellipse(320, 336, 44, 13, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(20,8,14,0.42)';
        ctx.fillRect(298, 316, 6, 6);
        ctx.fillRect(298, 311, 1, 5); ctx.fillRect(300, 310, 1, 6); ctx.fillRect(302, 311, 1, 5); ctx.fillRect(304, 313, 1, 4);
        ctx.restore();
      }

      // Live Analog Wall Clock at (422, 46) — Ep1 Dorm 404 ONLY
      const minAng = ((state.timeSec % 100) / 100) * Math.PI * 2 - Math.PI / 2;
      const hrAng = ((23 + state.timeSec / 100) / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillStyle = '#d4d0c5'; ctx.beginPath(); ctx.arc(422, 46, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#18181b'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(422, 46); ctx.lineTo(422 + Math.cos(hrAng) * 4.5, 46 + Math.sin(hrAng) * 4.5); ctx.stroke();
      const [ckR, ckG, ckB] = lerpRGB(51, 65, 85, 185, 28, 28, p2);
      ctx.strokeStyle = `rgb(${ckR},${ckG},${ckB})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(422, 46); ctx.lineTo(422 + Math.cos(minAng) * 6.5, 46 + Math.sin(minAng) * 6.5); ctx.stroke();

      // Standing Fan Spinning Blades at (542, 174) — Ep1 Dorm 404 ONLY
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

      // Kettle boiling bar — Ep1 Dorm 404 ONLY
      if (state.kettle.active) {
        const pct = Math.max(0, 1 - state.kettle.timeLeft / 8.0);
        ctx.fillStyle = 'rgba(10,12,18,0.85)'; ctx.fillRect(260, 152, 24, 4);
        ctx.fillStyle = '#4ade80'; ctx.fillRect(261, 153, Math.round(22 * pct), 2);
        ctx.fillStyle = Math.sin(t * 14) > 0 ? '#f97316' : '#9a3412';
        ctx.fillRect(271, 174, 3, 3);
      } else if (state.kettle.ready) {
        ctx.fillStyle = '#4ade80'; ctx.fillRect(271, 174, 3, 3);
      }

      // Coin Charm string — Ep1 Night 3+ ONLY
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

      // Hand-Crank Generator — Ep1 Night 4+ ONLY
      if (nightNum >= 4) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(119, 323, 28, 6);
        ctx.fillStyle = '#27313d'; ctx.fillRect(120, 306, 24, 18);
        ctx.fillStyle = '#3b4a5c'; ctx.fillRect(121, 307, 22, 7);
        ctx.fillStyle = '#b45309'; ctx.fillRect(124, 315, 9, 6);
        ctx.fillStyle = '#94a3b8'; ctx.fillRect(144, 311, 4, 2); ctx.fillRect(147, 307, 2, 6);
        ctx.fillStyle = state.generatorCooldown <= 0 ? (Math.sin(t * 6) > 0 ? '#4ade80' : '#16a34a') : '#f59e0b';
        ctx.fillRect(136, 316, 3, 3);
      }
    }

    // Episode 5 Outdoor Notice Sheet, Guard Booth Wall Switch & Localized Booth Lamp OFF Mask
    if (epId === 5) {
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(243, 111, 15, 23);
      ctx.fillStyle = '#e5cf8e'; ctx.fillRect(242, 110, 15, 23);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(244, 114, 11, 2);
      ctx.fillRect(244, 119, 9, 1);
      ctx.fillRect(244, 123, 10, 1);
      ctx.fillRect(244, 127, 8, 1);
      ctx.fillStyle = '#dc2626'; ctx.fillRect(248, 108, 3, 2);

      // Wall-mounted Guard Booth light switch at (204, 118)
      ctx.fillStyle = 'rgba(0,0,0,0.48)'; ctx.fillRect(205, 119, 8, 12);
      ctx.fillStyle = '#334155'; ctx.fillRect(204, 118, 8, 12);
      ctx.fillStyle = '#94a3b8'; ctx.fillRect(205, 119, 6, 10);
      ctx.fillStyle = (state.roomLightOn && !state.blackoutActive && state.battery > 0) ? '#4ade80' : '#ef4444';
      ctx.fillRect(207, 121, 2, 2);

      // Localized OFF darkening over booth windows & wall lantern bulb (smooth via boothLightAnim)
      const offAmt = clamp(1 - state.boothLightAnim, 0, 1);
      if (offAmt > 0.01) {
        ctx.fillStyle = `rgba(10, 14, 24, ${(0.68 * offAmt).toFixed(3)})`;
        ctx.fillRect(86, 102, 92, 70);
        ctx.beginPath();
        ctx.moveTo(181, 102);
        ctx.lineTo(201, 78);
        ctx.lineTo(201, 148);
        ctx.lineTo(181, 169);
        ctx.closePath();
        ctx.fill();

        // Darken wall lantern glass & soft local falloff around (209, 96)
        const dg = ctx.createRadialGradient(209, 96, 2, 209, 96, 24);
        dg.addColorStop(0, `rgba(14, 18, 28, ${(0.48 * offAmt).toFixed(3)})`);
        dg.addColorStop(1, 'rgba(14, 18, 28, 0)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(209, 96, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(12, 14, 22, ${(0.82 * offAmt).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(209, 96, 6, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // WeChat ping ring ONLY when current episode actually has a 'phone' interactable (at its exact coords!)
    const phoneObj = curInteractables().find((o) => o.id === 'phone');
    if (phoneObj && state.wechatUnread > 0) {
      const px0 = phoneObj.x + phoneObj.w * 0.5;
      const py0 = phoneObj.y + phoneObj.h * 0.5;
      const rad = 5 + ((t * 18) % 14);
      ctx.strokeStyle = `rgba(34,197,94,${Math.max(0, 1 - rad / 19).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(px0, py0, rad, 0, Math.PI * 2); ctx.stroke();
    }

    // Door local shake (±3px), cracks, Ep1 safety chain & pulsing red mist under door when doorHp < 40%
    const dShakeX = state.doorShake > 0.2 ? Math.round(Math.sin(t * 58) * Math.min(3, state.doorShake * 0.35)) : 0;
    if (state.doorOpenAmt > 0.25) {
      ctx.fillStyle = 'rgba(24,4,8,0.85)'; ctx.fillRect(292, 282, 56, 74);
    } else {
      if (state.doorHp < 75) { ctx.fillStyle = 'rgba(12,6,10,0.85)'; ctx.fillRect(302 + dShakeX, 294, 2, 18); }
      if (state.doorHp < 45) { ctx.fillStyle = 'rgba(135,24,24,0.85)'; ctx.fillRect(330 + dShakeX, 290, 2, 24); ctx.fillRect(334 + dShakeX, 294, 2, 20); }
      if (state.doorHp < 20) { ctx.fillStyle = 'rgba(220,38,38,0.9)'; ctx.fillRect(314 + dShakeX, 298, 3, 28); }
      if (epId === 1 && nightNum >= 4) {
        if (state.chainIntact) {
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(292 + dShakeX, 316); ctx.quadraticCurveTo(320 + dShakeX, 323, 348 + dShakeX, 316); ctx.stroke();
          ctx.fillStyle = '#e2e8f0';
          for (let lx = 296; lx <= 344; lx += 8) ctx.fillRect(lx + dShakeX, 317 + (lx > 308 && lx < 332 ? 2 : 0), 3, 2);
        } else {
          ctx.strokeStyle = '#64748b'; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(292 + dShakeX, 316); ctx.lineTo(300 + dShakeX, 327); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(348 + dShakeX, 316); ctx.lineTo(341 + dShakeX, 326); ctx.stroke();
        }
      }
    }
    const [dcR, dcG, dcB] = lerpRGB(210, 224, 244, 220, 38, 38, p2);
    ctx.fillStyle = `rgba(${dcR},${dcG},${dcB},${lerp(0.34, 0.48, p2).toFixed(3)})`;
    ctx.fillRect(292, 336, 56, 4);
    if (state.activeEvent) { ctx.fillStyle = '#050308'; ctx.fillRect(306, 336, 28, 4); }
    else if (state.corridorShadow.active) { ctx.fillStyle = '#050308'; ctx.fillRect(state.corridorShadow.x, 336, 18, 4); }
    if (state.doorHp < 40) {
      const dmPulse = 0.25 + Math.sin(t * 5.2) * 0.14;
      const dmgG = ctx.createRadialGradient(320, 338, 4, 320, 336, 46);
      dmgG.addColorStop(0, `rgba(220,38,38,${dmPulse.toFixed(2)})`);
      dmgG.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = dmgG;
      ctx.beginPath(); ctx.ellipse(320, 334, 48, 16, 0, 0, Math.PI * 2); ctx.fill();
    }

    // ========================================================
    // LAYER 4: FLOOR FX (Auto-Walk 2 Ripples + Dotted Path, Floor Frost)
    // ========================================================
    if (state.autoWalk && state.autoWalk.ripple && state.phase === 'play' && !state.overlay) {
      const rp = state.autoWalk.ripple;
      ctx.save();
      // Fading dotted waypoint breadcrumb trail
      if (state.autoWalk.path.length > 0) {
        ctx.strokeStyle = 'rgba(253, 224, 128, 0.36)';
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(state.player.x, state.player.y + 1);
        for (let wi = 0; wi < state.autoWalk.path.length; wi++) {
          ctx.lineTo(state.autoWalk.path[wi].x, state.autoWalk.path[wi].y + 1);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Two concentric floor ripples (0.55s period)
      for (let ri = 0; ri < 2; ri++) {
        const cycle = ((rp.t / 0.55) + ri * 0.5) % 1;
        const rRad = 3 + easeOutCubic(cycle) * 14;
        const rAlp = (1 - cycle) * 0.72;
        ctx.strokeStyle = `rgba(255, 224, 122, ${rAlp.toFixed(2)})`;
        ctx.lineWidth = ri === 0 ? 1.6 : 1.1;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y + 1, rRad, rRad * 0.48, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255, 228, 132, 0.78)';
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y + 1, 2.5, 1.3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Floor-level fridge frost mist puffs
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const pt = particles[i];
      if (!pt.active || pt.kind !== 'frost') continue;
      const a = pt.a * clamp(pt.life / pt.maxLife, 0, 1);
      ctx.fillStyle = `rgba(${pt.r},${pt.g},${pt.b},${a.toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(pt.x, pt.y, pt.size * 1.4, pt.size * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // ========================================================
    // LAYER 5: Y-SORTED ENTITIES, EP1 TABLE DEPTH PATCH & BOSS INKSTONE (ALL 5 EPISODES!)
    // ========================================================
    const drawCharShadow = (cx, cy, sScale = 1) => {
      const leanX = Math.max(-5, Math.min(5, (cx - WIN.cx) * 0.025));
      ctx.save();
      ctx.fillStyle = 'rgba(5,3,10,0.42)';
      ctx.beginPath();
      ctx.ellipse(cx + leanX, cy + 2, 9.5 * sScale, 4.2 * sScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const renderables = [];
    if (tableOverlayCanvas && epCfg.useTableDepthPatch) {
      renderables.push({
        bottomY: 204,
        draw: () => {
          ctx.drawImage(tableOverlayCanvas, 250, 156);
          if (nightNum >= 2 && !state.blackoutActive && state.battery > 0) {
            const radReady = state.radioCooldown <= 0;
            ctx.fillStyle = radReady ? (Math.sin(t * 7) > 0 ? '#4ade80' : '#fbbf24') : '#78716c';
            ctx.fillRect(361, 173, 3, 3);
            if (radReady && Math.sin(t * 3.5) > 0.2) {
              ctx.strokeStyle = 'rgba(74,222,128,0.5)'; ctx.lineWidth = 1;
              ctx.beginPath(); ctx.arc(363, 168, 5, -Math.PI * 0.8, -Math.PI * 0.2); ctx.stroke();
            }
          }
        },
      });
    }

    // Visible Glowing Boss Inkstone / Seal Altar Sprite on ALL 5 Boss Nights (Đ5, Đ9, Đ13, Đ17, Đ21)
    if (isBossNight()) {
      const inkObj = curInteractables().find((o) => o.id === 'inkstone');
      if (inkObj) {
        const ix = Math.round(inkObj.x + inkObj.w * 0.5);
        const iy = Math.round(inkObj.y + inkObj.h * 0.5);
        const sealNeed = curBossSealCount();
        renderables.push({
          bottomY: epId === 1 ? 205 : (inkObj.y + inkObj.h + 2),
          draw: () => {
            const pulse = 0.62 + Math.sin(t * 4.5) * 0.38;
            ctx.save();
            // Subtle crimson altar aura
            const ig = ctx.createRadialGradient(ix, iy, 2, ix, iy, 18);
            ig.addColorStop(0, `rgba(239,68,68,${(0.45 * pulse).toFixed(2)})`);
            ig.addColorStop(1, 'rgba(239,68,68,0)');
            ctx.fillStyle = ig;
            ctx.beginPath(); ctx.arc(ix, iy, 18, 0, Math.PI * 2); ctx.fill();
            // Carved stone inkwell + cinnabar pool + calligraphy brush
            ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.fillRect(ix - 10, iy - 3, 21, 13);
            ctx.fillStyle = '#18141c'; ctx.fillRect(ix - 10, iy - 5, 20, 12);
            ctx.fillStyle = '#312b38'; ctx.fillRect(ix - 9, iy - 4, 18, 2);
            ctx.fillStyle = '#b91c1c'; ctx.fillRect(ix - 7, iy - 2, 11, 7);
            ctx.fillStyle = '#f87171'; ctx.fillRect(ix - 5, iy - 1, 4, 2);
            ctx.strokeStyle = '#d4a36a'; ctx.lineWidth = 1.6;
            ctx.beginPath(); ctx.moveTo(ix + 3, iy + 4); ctx.lineTo(ix + 12, iy - 6); ctx.stroke();
            ctx.fillStyle = '#ef4444'; ctx.fillRect(ix + 1, iy + 3, 3, 2);
            // Floating talisman progress pips (3 pips Ep1–4, 4 pips Ep5)
            const totalW = sealNeed * 6 - 2;
            const pxStart = Math.round(ix - totalW * 0.5);
            for (let pi = 0; pi < sealNeed; pi++) {
              ctx.fillStyle = pi < state.talismanCount ? '#f87171' : 'rgba(255,255,255,0.28)';
              ctx.fillRect(pxStart + pi * 6, iy - 11, 4, 3);
            }
            ctx.restore();
          },
        });
      }
    }

    const p = state.player;
    renderables.push({
      bottomY: p.y + 2,
      draw: () => {
        const bounce = p.moving ? Math.abs(Math.sin(p.walkFrame * 1.57)) * 2.2 : 0;
        drawCharShadow(p.x, p.y, 1 - bounce * 0.04);
        const fIdx = p.moving ? (Math.floor(p.walkFrame) % 4) : 0;
        const breathe = !p.moving && Math.sin(t * 2.8) > 0.35 ? -0.8 : 0;
        ctx.save();
        ctx.translate(Math.round(p.x), Math.round(p.y - bounce + breathe));
        ctx.scale(p.scaleX || 1, p.scaleY || 1);
        ctx.drawImage(baked.player[p.dir][fIdx], -16, -44);
        ctx.restore();
        if (state.flashlightOn && state.battery > 0 && !roomLit) {
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(
            Math.round(p.x + Math.cos(p.beamAngle) * 9) - 1,
            Math.round(p.y - 18 + Math.sin(p.beamAngle) * 7) - 1,
            3, 3
          );
        }
      },
    });

    const focusTarget = (state.phase === 'play' && !state.overlay && !state.bloodMoonSeq.active && state.battery > 0)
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
          const bPhase = npc.breathPhase || (idx * 1.1);
          const breathe = npc.walkFrame === 0 ? Math.sin(t * 2.5 + bPhase) * 0.9 : 0;
          const swayX = isTranced ? Math.sin(t * 2.1 + bPhase) * 1.8 : 0;
          const jumpY = npc.startleTimer > 0 ? Math.sin((npc.startleTimer / 0.42) * Math.PI) * 5.5 : 0;

          ctx.save();
          ctx.translate(Math.round(npc.x + swayX), Math.round(npc.y + breathe - jumpY));
          ctx.scale(npc.scaleX || 1, npc.scaleY || 1);
          if (isNpcFocused) {
            const pulse = 0.8 + Math.sin(t * 5.2) * 0.2;
            drawNpcSilhouette(sp[npc.dir][fIdx], -16, -44, pulse);
          }
          ctx.drawImage(sp[npc.dir][fIdx], -16, -44);
          ctx.restore();

          // Pure pixel-rect exclamation mark above startled NPC
          if (npc.exclTimer > 0) {
            const exBob = Math.sin(t * 20) * 1.8;
            const exX = Math.round(npc.x);
            const exY = Math.round(npc.y - 54 + exBob);
            ctx.fillStyle = '#0f0812';
            ctx.fillRect(exX - 3, exY - 2, 6, 13);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(exX - 1, exY, 2, 6);
            ctx.fillRect(exX - 1, exY + 8, 2, 2);
          }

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

    // Episode 1: Slanted crimson window-bar floor shadow (Phase 2) + rising crimson ash embers (Phase 3)
    if (epId === 1 && !state.dawnActive) {
      if (p2 > 0.01 && state.curtainCloseAnim < 0.99) {
        const vis = (1 - state.curtainCloseAnim) * p2;
        ctx.save();
        ctx.fillStyle = `rgba(185, 28, 28, ${(0.12 * vis).toFixed(3)})`;
        ctx.beginPath();
        ctx.moveTo(256, 114); ctx.lineTo(384, 114);
        ctx.lineTo(418, 244); ctx.lineTo(222, 244);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = `rgba(18, 4, 8, ${(0.34 * vis).toFixed(3)})`;
        ctx.lineWidth = 3;
        for (let bi = 0; bi < 6; bi++) {
          const bxTop = 266 + bi * 21.5;
          const bxBot = 236 + bi * 33.5;
          ctx.beginPath(); ctx.moveTo(bxTop, 116); ctx.lineTo(bxBot, 242); ctx.stroke();
        }
        ctx.restore();
      }
      if (p3 > 0.01) {
        ctx.save();
        for (let ei = 0; ei < 12; ei++) {
          const ex = 228 + ((ei * 37.3 + Math.sin(t * 1.4 + ei) * 14) % 184);
          const ey = 256 - ((t * (14 + (ei % 4) * 5) + ei * 23) % 142);
          const ea = (0.30 + Math.sin(t * 5 + ei) * 0.18) * clamp((ey - 114) / 36, 0, 1) * p3;
          ctx.fillStyle = `rgba(248, 113, 113, ${ea.toFixed(3)})`;
          ctx.fillRect(Math.round(ex), Math.round(ey), ei % 3 === 0 ? 2 : 1.4, ei % 3 === 0 ? 2 : 1.4);
        }
        ctx.restore();
      }
    }

    // Episode 2: Floor Crawler + Bitten NPC ring + Quarantine Strobe + Door 502 Seeping Mist (NO straight rain lines!)
    if (epId === 2) {
      if (!state.dawnActive) {
        // Slow-blinking crimson quarantine strobe (Phase 2) + wet tile floor bounce
        if (p2 > 0.01) {
          const strobe = Math.max(0, Math.sin(t * 2.4));
          const strobePow = strobe * strobe * p2;
          if (strobePow > 0.03) {
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            const sg = ctx.createRadialGradient(526, 56, 2, 526, 56, 42);
            sg.addColorStop(0, `rgba(239, 68, 68, ${(0.72 * strobePow).toFixed(3)})`);
            sg.addColorStop(1, 'rgba(180, 18, 28, 0)');
            ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(526, 56, 42, 0, Math.PI * 2); ctx.fill();
            const fg = ctx.createRadialGradient(502, 162, 6, 502, 162, 74);
            fg.addColorStop(0, `rgba(220, 38, 38, ${(0.22 * strobePow).toFixed(3)})`);
            fg.addColorStop(1, 'rgba(180, 18, 28, 0)');
            ctx.fillStyle = fg; ctx.beginPath(); ctx.ellipse(502, 162, 74, 34, 0, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
            ctx.fillStyle = `rgba(252, 165, 165, ${p2.toFixed(2)})`; ctx.fillRect(524, 54, 4, 4);
          }
        }
        // Drifting gray-red mist creeping under Door 502 (Phase 3)
        if (p3 > 0.01) {
          ctx.save();
          for (let mi = 0; mi < 4; mi++) {
            const mx0 = 290 + ((mi * 21 + Math.sin(t * 0.9 + mi * 1.7) * 14));
            const my0 = 334 + Math.sin(t * 1.3 + mi) * 3;
            const mg = ctx.createRadialGradient(mx0, my0, 2, mx0, my0, 28);
            mg.addColorStop(0, `rgba(156, 68, 76, ${(0.24 * p3).toFixed(3)})`);
            mg.addColorStop(1, 'rgba(156, 68, 76, 0)');
            ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(mx0, my0, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }
      if (state.infectedNpcId) {
        const bn = state.npcs.find((n) => n.id === state.infectedNpcId);
        if (bn) {
          renderables.push({
            bottomY: bn.y + 1,
            draw: () => {
              const p = 0.48 + Math.sin(t * 9) * 0.28;
              ctx.save();
              ctx.strokeStyle = `rgba(34,197,94,${p.toFixed(2)})`;
              ctx.lineWidth = 2;
              ctx.beginPath(); ctx.ellipse(bn.x, bn.y + 1, 15, 7, 0, 0, Math.PI * 2); ctx.stroke();
              ctx.restore();
            },
          });
        }
      }
      if (state.crawler) {
        const cr = state.crawler;
        renderables.push({
          bottomY: cr.y + 4,
          draw: () => {
            ctx.save();
            const wb = Math.sin(t * 16) * 2;
            ctx.fillStyle = 'rgba(0,0,0,0.52)';
            ctx.beginPath(); ctx.ellipse(cr.x, cr.y + 2, 13, 5, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = '#2d3b2c';
            ctx.fillRect(Math.round(cr.x - 10), Math.round(cr.y - 8 + wb * 0.4), 20, 9);
            ctx.fillStyle = '#4e6347';
            ctx.fillRect(Math.round(cr.x - 8), Math.round(cr.y - 12), 12, 8);
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(Math.round(cr.x - 5), Math.round(cr.y - 9), 2, 2);
            ctx.fillRect(Math.round(cr.x), Math.round(cr.y - 9), 2, 2);
            ctx.fillStyle = '#991b1b';
            ctx.fillRect(Math.round(cr.x + 6), Math.round(cr.y - 5 + wb), 5, 3);
            if (cr.burn > 0.05) {
              ctx.fillStyle = '#0f172a'; ctx.fillRect(cr.x - 14, cr.y - 22, 28, 4);
              ctx.fillStyle = '#fbbf24'; ctx.fillRect(cr.x - 13, cr.y - 21, Math.round(26 * Math.min(1, cr.burn / 2.2)), 2);
            }
            ctx.restore();
          },
        });
      }
    }

    // Episode 3: Stainless-Steel Table Crimson Sheen + Under-Table Smoke + Black Cat + Bleeding Calendar
    if (epId === 3) {
      if (!state.dawnActive) {
        const openFactor = Math.max(0, 1 - state.curtainCloseAnim);
        const vis = openFactor * p2;
        const tableCenters = [192, 320, 448];
        // 3 Metallic Crimson Sheen Strips across the 3 stainless-steel dining tables (Phase 2)
        if (vis > 0.02) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          for (let ti = 0; ti < 3; ti++) {
            const tx = tableCenters[ti];
            const shimmer = 0.16 + Math.sin(t * 2.2 + ti * 1.4) * 0.05;
            const sg = ctx.createLinearGradient(tx - 28, 178, tx + 28, 224);
            sg.addColorStop(0, 'rgba(180, 18, 28, 0)');
            sg.addColorStop(0.45, `rgba(248, 113, 113, ${(shimmer * vis).toFixed(3)})`);
            sg.addColorStop(0.55, `rgba(254, 202, 202, ${(shimmer * 1.25 * vis).toFixed(3)})`);
            sg.addColorStop(1, 'rgba(180, 18, 28, 0)');
            ctx.fillStyle = sg;
            ctx.fillRect(tx - 30, 179, 60, 46);
          }
          ctx.restore();
        }
        // Slow-moving dark smoke swirls beneath the 3 tables (Phase 3)
        if (p3 > 0.01) {
          ctx.save();
          for (let ti = 0; ti < 3; ti++) {
            const sx = tableCenters[ti] + Math.sin(t * 0.8 + ti * 2.1) * 14;
            const sy = 230 + Math.cos(t * 0.7 + ti) * 3;
            const dg = ctx.createRadialGradient(sx, sy, 3, sx, sy, 28);
            dg.addColorStop(0, `rgba(10, 4, 14, ${(0.44 * p3).toFixed(3)})`);
            dg.addColorStop(1, 'rgba(10, 4, 14, 0)');
            ctx.fillStyle = dg; ctx.beginPath(); ctx.ellipse(sx, sy, 30, 11, 0, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }
      }
      const cat = state.blackCat;
      renderables.push({
        bottomY: cat.y + 2,
        draw: () => {
          ctx.save();
          const cx = Math.round(cat.x), cy = Math.round(cat.y);
          const hop = cat.walkFrame > 0 ? Math.abs(Math.sin(cat.walkFrame)) * 2 : 0;
          ctx.fillStyle = 'rgba(0,0,0,0.45)';
          ctx.beginPath(); ctx.ellipse(cx, cy + 2, 8, 3, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0b0a12';
          ctx.fillRect(cx - 7, Math.round(cy - (cat.hissing ? 11 : 8) - hop), 14, cat.hissing ? 9 : 7);
          const tw = Math.round(Math.sin(t * (cat.hissing ? 18 : 5)) * 2);
          ctx.fillRect(cat.dir === 'right' ? cx - 9 : cx + 7, Math.round(cy - 13 - hop), 2, 7 + tw * 0.3);
          const hx = cat.dir === 'right' ? cx + 3 : cx - 9;
          ctx.fillRect(hx, Math.round(cy - 13 - hop), 6, 6);
          ctx.fillRect(hx, Math.round(cy - 15 - hop), 2, 2);
          ctx.fillRect(hx + 4, Math.round(cy - 15 - hop), 2, 2);
          ctx.fillStyle = cat.hissing ? '#ef4444' : '#facc15';
          ctx.fillRect(hx + 1, Math.round(cy - 11 - hop), 1, 2);
          ctx.fillRect(hx + 4, Math.round(cy - 11 - hop), 1, 2);
          ctx.restore();
        },
      });
      if (state.underTableLurker) {
        const ul = state.underTableLurker;
        renderables.push({
          bottomY: ul.y + 30,
          draw: () => {
            ctx.save();
            const gx = Math.round(ul.x), gy = Math.round(ul.y + 18);
            ctx.fillStyle = 'rgba(8,4,14,0.92)';
            ctx.beginPath(); ctx.ellipse(gx, gy, 18, 8, 0, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = ul.burn > 0.1 ? '#fbbf24' : '#ef4444';
            ctx.fillRect(gx - 6, gy - 2, 3, 2);
            ctx.fillRect(gx + 3, gy - 2, 3, 2);
            if (ul.burn > 0.05) {
              ctx.fillStyle = '#0f172a'; ctx.fillRect(gx - 14, gy - 16, 28, 4);
              ctx.fillStyle = '#fbbf24'; ctx.fillRect(gx - 13, gy - 15, Math.round(26 * Math.min(1, ul.burn / 2.0)), 2);
            }
            ctx.restore();
          },
        });
      }
      if (state.calendarAnomaly) {
        ctx.save();
        const calPulse = 0.28 + Math.sin(t * 7.5) * 0.14;
        ctx.fillStyle = `rgba(185, 28, 28, ${calPulse.toFixed(2)})`;
        ctx.fillRect(408, 56, 30, 46);
        // Crimson blood seeping down wall calendar edges
        ctx.fillStyle = 'rgba(153, 27, 27, 0.85)';
        for (let di = 0; di < 4; di++) {
          const dx = 411 + di * 8;
          const dLen = 6 + ((t * (10 + di * 3) + di * 7) % 16);
          ctx.fillRect(dx, 100, 2, dLen);
        }
        ctx.restore();
      }
    }

    // Episode 4: EM Door lock glows, Heater glow, Frantic Red Server LEDs & CCTV Red Interference Scanline
    if (epId === 4) {
      if (p2 > 0.01 && !state.dawnActive && !state.blackoutActive && state.battery > 0) {
        // Frantic chaotic red server-rack LEDs on left & right server racks (Phase 2 fade)
        ctx.save();
        ctx.globalAlpha = p2;
        for (let ri = 0; ri < 14; ri++) {
          const blinkL = Math.sin(t * (11 + (ri % 5) * 4.3) + ri * 2.1) > 0.1;
          const blinkR = Math.sin(t * (12 + ((ri + 2) % 5) * 3.9) + ri * 1.7) > 0.15;
          const lx = 102 + (ri % 7) * 16;
          const ly = 114 + Math.floor(ri / 7) * 13;
          if (blinkL) { ctx.fillStyle = ri % 3 === 0 ? '#fca5a5' : '#ef4444'; ctx.fillRect(lx, ly, 2, 2); }
          const rx = 426 + (ri % 7) * 16;
          if (blinkR) { ctx.fillStyle = ri % 4 === 0 ? '#fca5a5' : '#ef4444'; ctx.fillRect(rx, ly, 2, 2); }
        }
        // Thin horizontal red interference scanline gliding smoothly across the 3 CCTV screens
        const scanY = 160 + ((t * 28) % 30);
        ctx.fillStyle = 'rgba(248, 113, 113, 0.58)';
        ctx.fillRect(224, Math.round(scanY), 88, 1.5);
        ctx.fillStyle = 'rgba(220, 38, 38, 0.18)';
        ctx.fillRect(224, Math.round(scanY) - 2, 88, 5);
        ctx.restore();
      }
      if (state.emDoorLeft) {
        ctx.save();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
        ctx.fillRect(42, 124, 34, 126);
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
        ctx.lineWidth = 2;
        ctx.strokeRect(43, 125, 32, 124);
        ctx.restore();
      }
      if (state.emDoorRight) {
        ctx.save();
        ctx.fillStyle = 'rgba(239, 68, 68, 0.34)';
        ctx.fillRect(562, 124, 34, 122);
        ctx.strokeStyle = 'rgba(248, 113, 113, 0.9)';
        ctx.lineWidth = 2;
        ctx.strokeRect(563, 125, 32, 120);
        ctx.restore();
      }
      if (state.heaterOn) {
        ctx.save();
        const hg = ctx.createRadialGradient(54, 290, 4, 54, 290, 56);
        hg.addColorStop(0, 'rgba(251, 146, 60, 0.48)');
        hg.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(54, 290, 56, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    }

    // Episode 5: Rippling Courtyard Puddle Reflection synced to bloodMoonBlend, Night 21 Red Fog/Embers & Twin Crisp Bus Headlights
    if (epId === 5) {
      if (!state.dawnActive) {
        // Phase 1 dims cold moonlight shimmer (100% -> 35%); Phase 2 shifts via lerpRGB to restrained deep crimson
        const coldDim = lerp(1.0, 0.35, p1);
        const [pR, pG, pB] = lerpRGB(190, 210, 240, 185, 28, 28, p2);
        const puddleA = lerp(0.14 * coldDim, 0.28, p2);
        const pBlink = (state.bloodMoonSeq.active || state.eyeSweep.phase !== 'idle') ? 0 : Math.sin(state.eyeBlink);
        const pOpen = Math.max(0, clamp(state.eyelidOpen || 0, 0, 1) * (1 - pBlink * 0.92));

        ctx.save();
        ctx.beginPath();
        ctx.ellipse(326, 184, 54, 15, 0, 0, Math.PI * 2);
        ctx.clip();
        const pg = ctx.createRadialGradient(326, 184, 3, 326, 184, 48);
        pg.addColorStop(0, `rgba(${pR}, ${pG}, ${pB}, ${puddleA.toFixed(3)})`);
        pg.addColorStop(0.55, `rgba(${pR}, ${pG}, ${pB}, ${(puddleA * 0.45).toFixed(3)})`);
        pg.addColorStop(1, 'rgba(180, 18, 28, 0)');
        ctx.fillStyle = pg;
        ctx.fillRect(270, 168, 112, 34);

        const [wR, wG, wB] = lerpRGB(190, 210, 240, 224, 92, 96, p2);
        const [hcR, hcG, hcB] = lerpRGB(224, 236, 252, 248, 178, 178, p2);
        for (let wi = 0; wi < 7; wi++) {
          const wy = 172 + wi * 3.6;
          const waveX = Math.sin(t * 2.8 + wi * 1.1) * 5.5;
          const waveW = 36 - Math.abs(wi - 3) * 7;
          ctx.fillStyle = wi === 3
            ? `rgba(${hcR}, ${hcG}, ${hcB}, ${(lerp(0.11 * coldDim, 0.22, p2)).toFixed(3)})`
            : `rgba(${wR}, ${wG}, ${wB}, ${(lerp(0.08 * coldDim, 0.16, p2)).toFixed(3)})`;
          ctx.fillRect(Math.round(326 - waveW * 0.5 + waveX), Math.round(wy), Math.round(waveW), 1.6);
        }

        // Synced Triple-Eye reflection — restrained alpha (p2 * 0.70), locked in phase with sky moon eyelidOpen & eyeGazeX/Y
        if (p2 > 0.05 && pOpen > 0.04) {
          const rScale = p2 * 0.70;
          const refSway = Math.sin(t * 2.4) * 2.0;
          const rGazeX = (state.eyeGazeX || 0) * 5.2;
          const rGazeY = (state.eyeGazeY || 0) * 1.4;
          const eyeH = Math.max(0.8, 4.6 * pOpen);
          ctx.fillStyle = `rgba(242, 212, 208, ${(0.22 * pOpen * rScale).toFixed(3)})`;
          ctx.beginPath(); ctx.ellipse(326 + refSway, 184, 15, eyeH, 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(185, 28, 34, ${(0.44 * pOpen * rScale).toFixed(3)})`;
          ctx.beginPath(); ctx.ellipse(326 + refSway + rGazeX, 184 + rGazeY, 7.2, Math.min(3.3, eyeH * 0.85), 0, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(12, 2, 5, ${(0.58 * pOpen * rScale).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(326 + refSway + rGazeX, 184 + rGazeY, Math.min(2.4, eyeH * 0.6), 0, Math.PI * 2); ctx.fill();
          const sideVis = (nightNum >= 20 || state.eyeSweep.phase !== 'idle') ? pOpen : pOpen * 0.48;
          if (sideVis > 0.06) {
            ctx.fillStyle = `rgba(210, 62, 66, ${(0.34 * sideVis * rScale).toFixed(3)})`;
            ctx.beginPath(); ctx.ellipse(307 + refSway * 0.8 + rGazeX * 0.5, 186, 6.2, Math.max(0.7, 2.2 * sideVis), 0.18, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.ellipse(345 + refSway * 0.8 + rGazeX * 0.5, 186, 6.2, Math.max(0.7, 2.2 * sideVis), -0.18, 0, Math.PI * 2); ctx.fill();
          }
        }
        ctx.restore();

        // Intensified crimson fog & rising ash embers on Night 21 Grand Boss (Phase 3)
        if (nightNum >= 21 && p3 > 0.01) {
          ctx.save();
          const fPulse = (0.16 + Math.sin(t * 1.8) * 0.05) * p3;
          const bf = ctx.createLinearGradient(0, 120, 0, CH);
          bf.addColorStop(0, 'rgba(180, 18, 28, 0)');
          bf.addColorStop(1, `rgba(180, 22, 30, ${fPulse.toFixed(3)})`);
          ctx.fillStyle = bf; ctx.fillRect(0, 120, CW, CH - 120);
          for (let ei = 0; ei < 16; ei++) {
            const ex = ((ei * 43.7 + Math.sin(t * 1.5 + ei) * 20) % CW + CW) % CW;
            const ey = CH - ((t * (18 + (ei % 4) * 7) + ei * 29) % 240);
            ctx.fillStyle = `rgba(252, 165, 165, ${((0.34 + Math.sin(t * 6 + ei) * 0.22) * p3).toFixed(3)})`;
            ctx.fillRect(Math.round(ex), Math.round(ey), ei % 3 === 0 ? 2 : 1.4, ei % 3 === 0 ? 2 : 1.4);
          }
          ctx.restore();
        }
      }
      if (state.phoneCallActive) {
        ctx.save();
        const pr = 14 + Math.abs(Math.sin(t * 14)) * 12;
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.88)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(114, 152, pr, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
      }
      if (state.carryingFuel) {
        ctx.save();
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(Math.round(state.player.x + 8), Math.round(state.player.y - 18), 8, 10);
        ctx.fillStyle = '#facc15';
        ctx.fillRect(Math.round(state.player.x + 10), Math.round(state.player.y - 20), 4, 2);
        ctx.restore();
      }
      if (state.headlightsTimer > 0) {
        // Crisp twin yellow-white Bus Headlight cones slicing cleanly through red fog!
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const beamAlpha = Math.min(0.76, state.headlightsTimer * 0.28);
        const lamps = [
          { sx: 486, sy: 247, tx1: 118, ty1: 170, tx2: 150, ty2: 306 },
          { sx: 549, sy: 245, tx1: 170, ty1: 192, tx2: 218, ty2: 348 },
        ];
        for (let li = 0; li < lamps.length; li++) {
          const lm = lamps[li];
          const lg = ctx.createLinearGradient(lm.sx, lm.sy, (lm.tx1 + lm.tx2) * 0.5, (lm.ty1 + lm.ty2) * 0.5);
          lg.addColorStop(0, `rgba(255, 253, 224, ${beamAlpha.toFixed(2)})`);
          lg.addColorStop(0.55, `rgba(254, 240, 138, ${(beamAlpha * 0.44).toFixed(2)})`);
          lg.addColorStop(1, 'rgba(254, 240, 138, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.moveTo(lm.sx, lm.sy);
          ctx.lineTo(lm.tx1, lm.ty1);
          ctx.lineTo(lm.tx2, lm.ty2);
          ctx.closePath();
          ctx.fill();
          // Lamp core flare
          ctx.fillStyle = `rgba(255, 255, 240, ${Math.min(0.95, beamAlpha * 1.25).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(lm.sx, lm.sy, 4.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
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

    // ========================================================
    // LAYER 6: CRISP 2-LAYER HOVER POLYGON + PERIMETER GLINT + DEV POLY DEBUG + UNLOCK SPOTLIGHT
    // ========================================================
    const drawHoverPoly = (poly, alpha = 1, isSpotlight = false) => {
      if (!poly || poly.length < 3 || alpha <= 0.02) return;
      const cPoly = polyToCanvas(poly);
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cPoly[0][0], cPoly[0][1]);
      for (let i = 1; i < cPoly.length; i++) ctx.lineTo(cPoly[i][0], cPoly[i][1]);
      ctx.closePath();

      // Crisp 2-layer stroke ONLY (outer 5px halo + inner 2.2px #ffdc73, zero fill, zero shadowBlur)
      const breathe = 0.85 + (0.5 + 0.5 * Math.sin(t * 4.2)) * 0.15;
      ctx.strokeStyle = `rgba(255, 190, 60, ${((isSpotlight ? 0.38 : 0.30) * alpha).toFixed(3)})`;
      ctx.lineWidth = isSpotlight ? 5.6 : 5.0;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255, 220, 115, ${((isSpotlight ? 1.0 : breathe) * alpha).toFixed(3)})`;
      ctx.lineWidth = isSpotlight ? 2.5 : 2.2;
      ctx.stroke();

      // Gliding golden perimeter dot (perimeterT = (t * 0.42) % 1)
      const gp = samplePolyPoint(cPoly, (t * 0.42) % 1);
      ctx.fillStyle = `rgba(255, 250, 215, ${(0.95 * alpha).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(gp.x, gp.y, isSpotlight ? 2.4 : 1.9, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    const epInter = curInteractables();
    for (let i = 0; i < epInter.length; i++) {
      const obj = epInter[i];
      const ha = hoverAlphas[obj.id] || 0;
      if (ha > 0.02 && obj.hoverPoly) {
        drawHoverPoly(obj.hoverPoly, ha, false);
      }
    }

    // DEV-ONLY Debug Overlay: draw all interactable hoverPolys cleanly (HTML labels in #rpg-dev-poly-labels, ZERO ctx.fillText!)
    if (isDevAccount() && state.devShowHoverPolys && state.phase === 'play') {
      const dbgCols = ['#22d3ee', '#4ade80', '#facc15', '#fb7185', '#c084fc', '#fb923c', '#38bdf8', '#a3e635'];
      ctx.save();
      ctx.lineJoin = 'round';
      for (let i = 0; i < epInter.length; i++) {
        const obj = epInter[i];
        if (!obj.hoverPoly || obj.hoverPoly.length < 3) continue;
        const cPoly = polyToCanvas(obj.hoverPoly);
        ctx.strokeStyle = dbgCols[i % dbgCols.length];
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cPoly[0][0], cPoly[0][1]);
        for (let k = 1; k < cPoly.length; k++) ctx.lineTo(cPoly[k][0], cPoly[k][1]);
        ctx.closePath();
        ctx.stroke();
      }
      ctx.restore();
    }

    if (state.unlockSpotlight && state.phase === 'play' && !state.overlay) {
      const spPulse = 0.6 + Math.abs(Math.sin(t * 6.5)) * 0.4;
      state.unlockSpotlight.ids.forEach((uid) => {
        const obj = epInter.find((o) => o.id === uid);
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

    // ========================================================
    // LAYER 7: DYNAMIC LIGHTING (MULTIPLY), VOLUMETRIC SHAFTS, POOLED PARTICLES & SHOCKWAVES
    // ========================================================
    const brightMul = state.brightness === 'brighter' ? 1.46 : (state.brightness === 'bright' ? 1.24 : 1.0);
    const openFactor = epCfg.hasWindow ? Math.max(0, 1 - state.curtainCloseAnim) : 1;
    lightCtx.globalCompositeOperation = 'source-over';
    if (lightsDead) {
      lightCtx.fillStyle = 'rgb(4,3,7)';
    } else {
      const darkT = clamp(state.roomDarkness, 0, 0.94);
      const litMul = Math.min(1.22, brightMul);
      const p1Dim = lerp(1.0, 0.86, p1 * (1 - p2));
      const ep3NeonShift = (epId === 3 && p2 > 0.01) ? (0.5 + 0.5 * Math.sin(t * 7.4)) * p2 : 0;
      const litR = lerp(152, epId === 3 ? lerp(136, 174, ep3NeonShift) : 166, p2) * Math.max(0.75, tubeStrength) * litMul * p1Dim;
      const litG = lerp(158, epId === 3 ? lerp(146, 98, ep3NeonShift) : 108, p2) * Math.max(0.75, tubeStrength) * litMul * p1Dim;
      const litB = lerp(176, epId === 3 ? lerp(164, 108, ep3NeonShift) : 118, p2) * Math.max(0.75, tubeStrength) * litMul * p1Dim;
      const darkR = lerp(52, 66, p2) * brightMul * p1Dim;
      const darkG = lerp(58, 32, p2) * brightMul * p1Dim;
      const darkB = lerp(78, 42, p2) * brightMul * p1Dim;
      const curR = Math.min(238, Math.round(lerp(litR, darkR, darkT)));
      const curG = Math.min(238, Math.round(lerp(litG, darkG, darkT)));
      const curB = Math.min(242, Math.round(lerp(litB, darkB, darkT)));
      lightCtx.fillStyle = `rgb(${curR},${curG},${curB})`;
    }
    lightCtx.fillRect(0, 0, CW, CH);

    if (state.dawnBlend > 0.01) {
      lightCtx.fillStyle = `rgba(255, 214, 148, ${(state.dawnBlend * 0.85).toFixed(2)})`;
      lightCtx.fillRect(0, 0, CW, CH);
    }

    const flashConeActive = !lightsDead && state.flashlightOn && (epId === 5 || !roomLit);
    lightCtx.globalCompositeOperation = 'lighter';
    if (!lightsDead) {
      const addGlow = (gx, gy, r0, r1, col0, col1) => {
        const g = lightCtx.createRadialGradient(gx, gy, r0, gx, gy, r1);
        g.addColorStop(0, col0); g.addColorStop(1, col1);
        lightCtx.fillStyle = g; lightCtx.fillRect(gx - r1, gy - r1, r1 * 2, r1 * 2);
      };

      if (roomLit && epId !== 5) {
        const ts = tubeStrength * lerp(1.0, 0.78, state.curtainCloseAnim * (epCfg.hasWindow ? 1 : 0));
        addGlow(320, 198, 22, 235, `rgba(${Math.round(135 * ts)},${Math.round(124 * ts)},${Math.round(112 * ts)},0.90)`, 'rgba(0,0,0,0)');
      } else {
        const auraBase = lerp(0.22, 0.30, state.flashlightOn ? 1 : openFactor);
        const auraA = Math.min(0.42, auraBase * Math.min(1.28, brightMul));
        addGlow(p.x, p.y - 18, 6, 58, `rgba(84,92,114,${auraA.toFixed(2)})`, 'rgba(0,0,0,0)');
      }

      const findObj = (oid) => epInter.find((o) => o.id === oid);
      const frObj = findObj('fridge');
      if (frObj) {
        const frA = 0.32 + state.fridgeLightAmt * 0.58;
        addGlow(frObj.x + frObj.w * 0.5, frObj.y + frObj.h * 0.5, 4, 62 + state.fridgeLightAmt * 36, `rgba(90,200,255,${frA.toFixed(2)})`, 'rgba(0,0,0,0)');
      }
      if (epId === 1) {
        if (state.kettle.active) addGlow(272, 174, 3, 46, 'rgba(255,152,62,0.75)', 'rgba(0,0,0,0)');
        if (nightNum >= 2 && !state.blackoutActive) {
          const radA = state.radioCooldown <= 0 ? (0.48 + Math.sin(t * 6) * 0.18) : 0.22;
          addGlow(362, 174, 2, 26, `rgba(74,222,128,${radA.toFixed(2)})`, 'rgba(0,0,0,0)');
        }
        if (nightNum >= 3) {
          addGlow(366, 298, 2, 24, state.tranceEvent ? 'rgba(250,204,21,0.78)' : 'rgba(245,158,11,0.34)', 'rgba(0,0,0,0)');
        }
        if (nightNum >= 4) {
          addGlow(136, 316, 2, 28, state.generatorCooldown <= 0 ? 'rgba(74,222,128,0.52)' : 'rgba(245,158,11,0.34)', 'rgba(0,0,0,0)');
        }
      }
      if (epId === 5 && state.boothLightAnim > 0.01) {
        // Localized warm Guard Booth wall lantern & window spill (smooth via boothLightAnim, never lights sky)
        const ba = state.boothLightAnim;
        addGlow(209, 98, 4, 108, `rgba(255,206,120,${(0.86 * ba).toFixed(3)})`, 'rgba(251,191,108,0)');
        addGlow(132, 146, 12, 125, `rgba(251,191,108,${(0.72 * ba).toFixed(3)})`, 'rgba(251,191,108,0)');
        addGlow(162, 206, 8, 102, `rgba(245,182,102,${(0.42 * ba).toFixed(3)})`, 'rgba(245,182,102,0)');
      }
      if (phoneObj) {
        const phCol = state.wechatUnread > 0 ? (Math.sin(t * 9) > 0 ? 'rgba(52,211,153,0.82)' : 'rgba(248,113,113,0.72)') : 'rgba(56,189,248,0.44)';
        addGlow(phoneObj.x + phoneObj.w * 0.5, phoneObj.y + phoneObj.h * 0.5, 2, 34, phCol, 'rgba(0,0,0,0)');
      }
      if (isBossNight()) {
        const inkObj = findObj('inkstone');
        if (inkObj) {
          const inkA = 0.40 + (state.talismanCount * 0.14) + Math.sin(t * 4) * 0.08;
          addGlow(inkObj.x + inkObj.w * 0.5, inkObj.y + inkObj.h * 0.5, 3, 42, `rgba(239,68,68,${inkA.toFixed(2)})`, 'rgba(0,0,0,0)');
        }
      }
      const swObj = findObj('switch');
      if (swObj) {
        addGlow(swObj.x + swObj.w * 0.5, swObj.y + swObj.h * 0.5, 1, 26, state.roomLightOn && !state.blackoutActive ? 'rgba(74,222,128,0.50)' : 'rgba(239,68,68,0.82)', 'rgba(0,0,0,0)');
      }
      const brObj = findObj('breaker');
      if (brObj) {
        addGlow(brObj.x + brObj.w * 0.5, brObj.y + brObj.h * 0.5, 1, 32, state.blackoutActive ? 'rgba(239,68,68,0.90)' : 'rgba(74,222,128,0.44)', 'rgba(0,0,0,0)');
      }

      if (epCfg.hasWindow) {
        if (openFactor >= 0.01) {
          const spillDim = lerp(1.0, 0.35, p1 * (1 - p2 * 0.75));
          const [wr, wg, wb] = lerpRGB(186, 208, 242, 215, 36, 44, p2);
          addGlow(WIN.cx, 128, 16, 178, `rgba(${wr},${wg},${wb},${(0.74 * spillDim * openFactor * openFactor).toFixed(3)})`, 'rgba(180, 18, 28, 0)');
        }
      } else {
        const spillDim = lerp(1.0, 0.35, p1 * (1 - p2 * 0.72));
        const [wr, wg, wb] = lerpRGB(154, 176, 218, 195, 32, 40, p2);
        addGlow(320, 82, 18, 220, `rgba(${wr},${wg},${wb},${(0.42 * spillDim).toFixed(3)})`, 'rgba(180, 18, 28, 0)');
      }

      if (flashConeActive) {
        const px = p.x, py = p.y - 20;
        const ang = p.beamAngle;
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
        // 2-Layer Soft Inertial Beam Cone
        drawBeam(248, 0.44, 0.44, 0.20);
        drawBeam(212, 0.28, 0.86, 0.44);
      }
    }

    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(lightCanvas, 0, 0);
    ctx.restore();

    // Post-Multiply Blood Moon & Episode-Exclusive Eye in source-over (NEVER darkened by multiply!)
    renderPostMultiplyBloodMoon(t, b, p1, p2, p3, lookX, lookY);

    // Post-Multiply Burn Progress Ring & White Shudder Flash for Under-Table Lurker & Floor Crawler
    if (state.underTableLurker && !lightsDead) {
      const ul = state.underTableLurker;
      const bFrac = clamp(ul.burn / 2.0, 0, 1);
      const jitterX = ul.lit ? Math.sin(t * 52) * 2.2 : 0;
      const ux = ul.x + jitterX;
      const uy = ul.y + 14;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      if (ul.lit) {
        ctx.fillStyle = `rgba(255, 250, 220, ${(0.45 + Math.sin(t * 36) * 0.25).toFixed(2)})`;
        ctx.beginPath(); ctx.ellipse(ux, uy, 17, 7, 0, 0, Math.PI * 2); ctx.fill();
      }
      if (bFrac > 0.02) {
        // Golden-white circular burn ring around [!] marker + crisp bar
        const rx = ul.x, ry = ul.y - 22;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.lineWidth = 4.0;
        ctx.beginPath(); ctx.arc(rx, ry, 14, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(rx, ry, 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bFrac); ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(Math.round(ux - 16), Math.round(uy - 15), 32, 5);
        ctx.fillStyle = '#fde047'; ctx.fillRect(Math.round(ux - 15), Math.round(uy - 14), Math.round(30 * bFrac), 3);
      }
      ctx.restore();
    }
    if (state.crawler && !lightsDead) {
      const cr = state.crawler;
      const bFrac = clamp(cr.burn / 2.2, 0, 1);
      const jitterX = cr.lit ? Math.sin(t * 50) * 2.0 : 0;
      ctx.save();
      ctx.globalCompositeOperation = 'source-over';
      if (cr.lit) {
        ctx.fillStyle = `rgba(255, 250, 220, ${(0.42 + Math.sin(t * 34) * 0.22).toFixed(2)})`;
        ctx.fillRect(Math.round(cr.x - 10 + jitterX), Math.round(cr.y - 11), 20, 10);
      }
      if (bFrac > 0.02) {
        const rx = cr.x, ry = cr.y - 22;
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.lineWidth = 4.0;
        ctx.beginPath(); ctx.arc(rx, ry, 13, 0, Math.PI * 2); ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(rx, ry, 13, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bFrac); ctx.stroke();
      }
      ctx.restore();
    }

    // Post-Multiply Boss Entrance Cinematic (5 Episode-Specific Entities + 8-Layer Radial Zoom Motion Blur)
    if (state.bossCinematic) {
      renderBossEntranceCanvas(t);
    }

    // Post-Darkness Shadow Lurker Eerie Rim, Glowing Eyes & Burn Ring (NEVER swallowed by darkness!)
    if (state.shadowLurker && !lightsDead) {
      const sl = state.shadowLurker;
      const wb = Math.sin(t * 9) * 2;
      const sx = sl.x + wb;
      const sy = sl.y - 16;
      const pulse = 0.72 + Math.sin(t * 7.5) * 0.28;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const rim = ctx.createRadialGradient(sx, sy, 8, sx, sy, 26);
      rim.addColorStop(0, 'rgba(124, 58, 237, 0.08)');
      rim.addColorStop(0.55, `rgba(139, 92, 246, ${(0.28 * sl.alpha * pulse).toFixed(2)})`);
      rim.addColorStop(0.82, `rgba(125, 211, 252, ${(0.18 * sl.alpha).toFixed(2)})`);
      rim.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rim;
      ctx.beginPath(); ctx.arc(sx, sy, 26, 0, Math.PI * 2); ctx.fill();

      // Piercing glowing eyes on top of multiply darkness
      const eyeGlow = ctx.createRadialGradient(sx, sl.y - 19, 1, sx, sl.y - 19, 12);
      eyeGlow.addColorStop(0, sl.burn > 0.1 ? 'rgba(251, 191, 36, 0.92)' : 'rgba(248, 113, 113, 0.78)');
      eyeGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = eyeGlow;
      ctx.beginPath(); ctx.arc(sx, sl.y - 19, 12, 0, Math.PI * 2); ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.globalAlpha = clamp(sl.alpha + 0.15, 0, 1);
      ctx.fillStyle = sl.burn > 0.1 ? '#fde047' : '#f8fafc';
      ctx.fillRect(Math.round(sl.x - 5 + wb), Math.round(sl.y - 20), 3, 3);
      ctx.fillRect(Math.round(sl.x + 3 + wb), Math.round(sl.y - 20), 3, 3);

      // Crisp Burn Ring & Progress Bar when flashlight is burning the Shadow Lurker
      if (sl.burn > 0.05) {
        const bFrac = clamp(sl.burn / 2.4, 0, 1);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.92)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(sx, sy, 20, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * bFrac);
        ctx.stroke();
        ctx.fillStyle = '#0f172a'; ctx.fillRect(Math.round(sl.x - 15), Math.round(sl.y - 39), 30, 5);
        ctx.fillStyle = '#fde047'; ctx.fillRect(Math.round(sl.x - 14), Math.round(sl.y - 38), Math.round(28 * bFrac), 3);
      }
      ctx.restore();
    }

    // Volumetric God-Rays through Window Bars (Indoor Episodes 1–4 only, strictly scaled by openFactor!)
    if (epCfg.hasWindow && !lightsDead && openFactor >= 0.01) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const [r0, g0, b0] = lerpRGB(204, 222, 248, 215, 34, 42, p2);
      const [sr, sg, sb] = lerpRGB(r0, g0, b0, 255, 192, 112, state.dawnBlend);
      const rayDim = lerp(1.0, 0.35, p1 * (1 - p2 * 0.75));
      const sAlpha = (0.14 * rayDim + state.dawnBlend * 0.18 + p2 * (1 - state.dawnBlend) * Math.sin(t * 2.6) * 0.025) * openFactor;
      const shaftG = ctx.createLinearGradient(WIN.cx, WIN.y + 10, WIN.cx, 232);
      shaftG.addColorStop(0, `rgba(${sr},${sg},${sb},${sAlpha.toFixed(3)})`);
      shaftG.addColorStop(1, 'rgba(180, 18, 28, 0)');
      ctx.fillStyle = shaftG;
      ctx.beginPath();
      ctx.moveTo(WIN.x + 4, WIN.y + WIN.h); ctx.lineTo(WIN.x + WIN.w - 4, WIN.y + WIN.h);
      ctx.lineTo(WIN.x + WIN.w + 42, 232); ctx.lineTo(WIN.x - 42, 232);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Phase 3 Low Crimson Floor Mist (0.55 -> 1.00)
    if (p3 > 0.01 && !state.dawnActive) {
      const mistA = 0.14 * p3;
      const fmG = ctx.createLinearGradient(0, CH - 64, 0, CH);
      fmG.addColorStop(0, 'rgba(180, 18, 28, 0)');
      fmG.addColorStop(1, `rgba(180, 22, 30, ${mistA.toFixed(3)})`);
      ctx.fillStyle = fmG;
      ctx.fillRect(0, CH - 64, CW, 64);
    }

    // Eye Sweep Crimson Cone (from Window for Ep1–4, from Open Sky above Gate for Ep5)
    if (state.eyeSweep.phase === 'sweep' && (!epCfg.hasWindow || !state.curtainClosed)) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const swOriginX = epCfg.hasWindow ? WIN.cx : 320;
      const swOriginY = epCfg.hasWindow ? (WIN.cy + 14) : 26;
      const sweepAng = Math.PI / 2 + state.eyeSweep.angle;
      const swg = ctx.createRadialGradient(swOriginX, swOriginY, 10, swOriginX, swOriginY, 340);
      swg.addColorStop(0, 'rgba(239,68,68,0.62)'); swg.addColorStop(1, 'rgba(220,38,38,0)');
      ctx.fillStyle = swg;
      ctx.beginPath(); ctx.moveTo(swOriginX, swOriginY);
      ctx.arc(swOriginX, swOriginY, 340, sweepAng - 0.30, sweepAng + 0.30);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Pooled Particles (with 2.6x warm gold flashlight cone illumination for ambient 'dust'!)
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const pt = particles[i];
      if (!pt.active || pt.kind === 'frost') continue;
      if (pt.kind === 'dust') {
        let a = pt.a;
        let r = pt.r, g = pt.g, b = pt.b;
        if (flashConeActive) {
          const dx = pt.x - p.x, dy = pt.y - (p.y - 20);
          const dist = Math.hypot(dx, dy);
          if (dist < 228) {
            let diff = Math.abs(p.beamAngle - Math.atan2(dy, dx)) % (Math.PI * 2);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < 0.36) {
              a = Math.min(0.92, a * 2.6);
              r = 255; g = 236; b = 172;
            }
          }
        } else if (p3 > 0.01 && !state.dawnActive) {
          [r, g, b] = lerpRGB(pt.r, pt.g, pt.b, 248, 132, 132, p3);
        }
        ctx.fillStyle = `rgba(${r},${g},${b},${a.toFixed(2)})`;
        ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
        continue;
      }
      const lifeRatio = clamp(pt.life / pt.maxLife, 0, 1);
      const a = pt.a * lifeRatio;
      ctx.fillStyle = `rgba(${pt.r},${pt.g},${pt.b},${a.toFixed(2)})`;
      ctx.fillRect(Math.round(pt.x), Math.round(pt.y), pt.size, pt.size);
    }

    // High-Impact Luminous Blood Moon Shockwave (fires once at bloodMoonBlend >= 0.50, 0 blur, respects closed curtains at 0.55x)
    if (state.bloodMoonShockwave.active && state.bloodMoonShockwave.progress < 1) {
      const sw = state.bloodMoonShockwave;
      const p = clamp(sw.progress, 0, 1);
      const tEase = 1 - Math.pow(1 - p, 3);
      const rMin = 16;
      const rMax = Math.hypot(CW, CH) * 1.05;
      const r = rMin + (rMax - rMin) * tEase;
      const ox = sw.originX;
      const oy = sw.originY;
      const curtainAtten = (epCfg.hasWindow && state.curtainCloseAnim > 0.85) ? 0.55 : 1.0;
      const fade = Math.pow(1 - p, 1.25) * curtainAtten;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Wide glowing energy band (r - 56 -> r + 14) with 4 smooth stops
      const bandInner = Math.max(0, r - 56);
      const bandOuter = r + 14;
      if (fade > 0.004 && bandOuter > bandInner + 2) {
        const bg = ctx.createRadialGradient(ox, oy, bandInner, ox, oy, bandOuter);
        bg.addColorStop(0, 'rgba(180, 10, 28, 0)');
        bg.addColorStop(0.55, `rgba(220, 22, 42, ${(0.42 * fade).toFixed(3)})`);
        bg.addColorStop(0.82, `rgba(255, 72, 88, ${(0.72 * fade).toFixed(3)})`);
        bg.addColorStop(1, 'rgba(255, 110, 110, 0)');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(ox, oy, bandOuter, 0, Math.PI * 2);
        ctx.fill();
      }

      // Thick luminous main core + ~4px bright inner core
      if (fade > 0.004) {
        ctx.strokeStyle = `rgba(255, 88, 96, ${(0.88 * fade).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.2, 15 * (1 - p * 0.65));
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(255, 185, 185, ${(0.75 * fade).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, 4 * (1 - p * 0.55));
        ctx.beginPath();
        ctx.arc(ox, oy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Secondary aftershock ring trailing behind (p > 0.12)
      if (p > 0.12) {
        const p2s = clamp((p - 0.12) / 0.88, 0, 1);
        const r2 = rMin + (rMax - rMin) * (1 - Math.pow(1 - p2s, 3));
        const fade2 = Math.pow(1 - p2s, 1.3) * curtainAtten;
        if (fade2 > 0.004) {
          ctx.strokeStyle = `rgba(215, 24, 42, ${(0.55 * fade2).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, 8 * (1 - p2s * 0.6));
          ctx.beginPath();
          ctx.arc(ox, oy, r2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    // Multi-Ring Crimson / Golden Shockwaves
    if (state.shockwaves.length) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < state.shockwaves.length; i++) {
        const sw = state.shockwaves[i];
        ctx.strokeStyle = `rgba(${sw.col},${sw.alpha.toFixed(2)})`;
        ctx.lineWidth = sw.width;
        ctx.beginPath(); ctx.arc(WIN.cx, WIN.cy, sw.r, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
    }

    // End Layer 1 Camera Transform -> Enter Screen-Space Layer 8!
    ctx.restore();

    // ========================================================
    // LAYER 8: SCREEN-SPACE POST-PROCESSING (Chromatic Split, Vignette, Grain, Flash)
    // ========================================================
    if (state.chromaTimer > 0) {
      const shift = Math.max(1, Math.round(state.chromaAmp * (state.chromaTimer / 0.45)));
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp((state.chromaTimer / 0.45) * 0.24, 0, 0.24);
      ctx.drawImage(canvas, -shift, 0);
      ctx.drawImage(canvas, shift, 0);
      ctx.restore();
    }

    const isStarveZero = state.phase === 'play' && state.hunger <= 0;
    const isStarving = state.phase === 'play' && state.hunger < 30;
    const isLowSanity = state.phase === 'play' && state.air < 35;
    const stressVig = isStarveZero
      ? (0.78 + Math.sin(t * 4.8) * 0.08)
      : (isStarving ? (0.64 + Math.sin(t * 3.6) * 0.05) : (isLowSanity ? 0.54 : 0.34));
    const vigInner = isStarveZero ? CW * 0.14 : (isStarving ? CW * 0.20 : CW * 0.28);
    const vg = ctx.createRadialGradient(CW / 2, CH / 2, vigInner, CW / 2, CH / 2, CW * 0.68);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, `rgba(6,3,10,${(stressVig * (1 - state.dawnBlend * 0.65)).toFixed(2)})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, CW, CH);

    // Dizziness Tunnel Vision Vignette (100% radialGradient, 0 ctx.filter, synced to accelerating heartbeat)
    if (state.phase === 'play' && state.dizzyIntensity > 0.01) {
      const d = state.dizzyIntensity;
      const pulseFreq = 1.6 + 2.2 * d;
      const hb = 0.80 + 0.20 * Math.pow(Math.max(0, Math.sin(t * pulseFreq * Math.PI)), 2);
      const tunnelInner = lerp(CW * 0.34, CW * 0.11, d) * (0.94 + hb * 0.06);
      const outerA = clamp(0.78 * d * hb, 0, 0.82);
      const midA = clamp(0.32 * d * hb, 0, 0.38);
      const tv = ctx.createRadialGradient(CW / 2, CH / 2, tunnelInner, CW / 2, CH / 2, CW * 0.64);
      tv.addColorStop(0, 'rgba(18, 4, 24, 0)');
      tv.addColorStop(0.62, `rgba(38, 6, 36, ${midA.toFixed(3)})`);
      tv.addColorStop(1, `rgba(14, 3, 22, ${outerA.toFixed(3)})`);
      ctx.fillStyle = tv;
      ctx.fillRect(0, 0, CW, CH);

      // Brief 120ms offset crimson-dark peripheral hallucination flash when Sanity < 20%
      if (state.dizzyHallucTimer > 0 && state.air < 20) {
        const fA = clamp(state.dizzyHallucTimer / 0.12, 0, 1);
        const shiftPx = 6 * state.dizzyHallucSide;
        const edgeX = state.dizzyHallucSide < 0 ? CW * 0.10 : CW * 0.90;
        const dg = ctx.createRadialGradient(edgeX + shiftPx, CH * 0.5, 10, edgeX + shiftPx, CH * 0.5, 150);
        dg.addColorStop(0, `rgba(153, 20, 48, ${(0.52 * fA).toFixed(3)})`);
        dg.addColorStop(0.55, `rgba(18, 4, 26, ${(0.44 * fA).toFixed(3)})`);
        dg.addColorStop(1, 'rgba(18, 4, 26, 0)');
        ctx.fillStyle = dg;
        ctx.fillRect(0, 0, CW, CH);
      }
    }

    if (state.hallucinationFlash > 0.01 && state.phase === 'play') {
      const hf = state.hallucinationFlash;
      const sideX = Math.sin(t * 2.1) >= 0 ? CW * 0.08 : CW * 0.92;
      const hg = ctx.createRadialGradient(sideX, CH * 0.48, 8, sideX, CH * 0.48, 128);
      hg.addColorStop(0, `rgba(12, 4, 20, ${(hf * 0.62).toFixed(2)})`);
      hg.addColorStop(1, 'rgba(12, 4, 20, 0)');
      ctx.fillStyle = hg;
      ctx.fillRect(0, 0, CW, CH);
    }

    if (state.impactVignette > 0.01) {
      const iv = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.22, CW / 2, CH / 2, CW * 0.62);
      iv.addColorStop(0, 'rgba(185, 28, 28, 0)');
      iv.addColorStop(0.65, `rgba(185, 28, 28, ${(state.impactVignette * 0.28).toFixed(2)})`);
      iv.addColorStop(1, `rgba(153, 18, 24, ${(state.impactVignette * 0.78).toFixed(2)})`);
      ctx.fillStyle = iv;
      ctx.fillRect(0, 0, CW, CH);
    }

    if (state.bloodMoonShockwave && state.bloodMoonShockwave.flashTimer > 0.005) {
      const sf = clamp(state.bloodMoonShockwave.flashTimer / 0.32, 0, 1);
      const sv = ctx.createRadialGradient(CW / 2, CH / 2, CW * 0.20, CW / 2, CH / 2, CW * 0.64);
      sv.addColorStop(0, 'rgba(180, 12, 24, 0)');
      sv.addColorStop(0.65, `rgba(185, 18, 30, ${(0.12 * sf).toFixed(3)})`);
      sv.addColorStop(1, `rgba(165, 12, 24, ${(0.28 * sf).toFixed(3)})`);
      ctx.fillStyle = sv;
      ctx.fillRect(0, 0, CW, CH);
    }

    // Episode 4 Exclusive: 4-Corner Blue-Crimson Frost Crystals scaling up when bodyTemp < 70% (melts when heaterOn)
    if (epId === 4 && state.phase === 'play' && state.bodyTemp < 70) {
      const frostAmt = clamp((70 - state.bodyTemp) / 55, 0, 1);
      const corners = [
        [0, 0, 1, 1], [CW, 0, -1, 1], [0, CH, 1, -1], [CW, CH, -1, -1],
      ];
      ctx.save();
      for (let ci = 0; ci < 4; ci++) {
        const [cx0, cy0, sx, sy] = corners[ci];
        const r = 46 + frostAmt * 74;
        const cg = ctx.createRadialGradient(cx0, cy0, 4, cx0, cy0, r);
        cg.addColorStop(0, `rgba(147, 197, 253, ${(0.34 * frostAmt).toFixed(2)})`);
        const [frR, frG, frB] = lerpRGB(56, 189, 248, 190, 64, 118, p2);
        cg.addColorStop(0.52, `rgba(${frR}, ${frG}, ${frB}, ${(lerp(0.18, 0.22, p2) * frostAmt).toFixed(3)})`);
        cg.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(cx0, cy0, r, 0, Math.PI * 2); ctx.fill();
        // Crisp geometric frost crystal branches
        ctx.strokeStyle = `rgba(219, 234, 254, ${(0.48 * frostAmt).toFixed(2)})`;
        ctx.lineWidth = 1.2;
        for (let br = 0; br < 4; br++) {
          const ang = (0.22 + br * 0.36);
          const len = (24 + frostAmt * 44) * (br % 2 === 0 ? 1 : 0.72);
          const ex = cx0 + Math.cos(ang) * len * sx;
          const ey = cy0 + Math.sin(ang) * len * sy;
          ctx.beginPath();
          ctx.moveTo(cx0, cy0);
          ctx.lineTo(ex, ey);
          const mx0 = cx0 + (ex - cx0) * 0.58;
          const my0 = cy0 + (ey - cy0) * 0.58;
          ctx.moveTo(mx0, my0);
          ctx.lineTo(mx0 + Math.cos(ang + 0.55) * (len * 0.28) * sx, my0 + Math.sin(ang + 0.55) * (len * 0.28) * sy);
          ctx.moveTo(mx0, my0);
          ctx.lineTo(mx0 + Math.cos(ang - 0.55) * (len * 0.28) * sx, my0 + Math.sin(ang - 0.55) * (len * 0.28) * sy);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    if (p3 > 0.01 && state.dawnBlend < 0.98) {
      ctx.fillStyle = `rgba(145, 16, 26, ${(0.075 * p3 * (1 - state.dawnBlend)).toFixed(3)})`;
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
  }

  function gameLoop(nowMs) {
    if (!state.open) return;
    const rawDt = lastFrameTs ? (nowMs - lastFrameTs) / 1000 : 0.016;
    lastFrameTs = nowMs;
    const dt = Math.min(rawDt, 0.05);

    if (rawDt > 0.0005) {
      fpsSmooth = damp(fpsSmooth, 1 / rawDt, 6, dt);
      fpsDisplayAcc += dt;
      if (fpsDisplayAcc >= 0.35) {
        fpsDisplayAcc = 0;
        const fpsEl = document.getElementById('rpg-fps-badge');
        if (fpsEl) fpsEl.textContent = `${Math.round(fpsSmooth)} FPS`;
      }
    }

    // Process high-frequency mouse coordinates ONCE per animation frame (500Hz-1000Hz safe!)
    if (rawMouseDirty) {
      rawMouseDirty = false;
      if (state.phase === 'title') {
        const vw = window.innerWidth || 1280;
        const vh = window.innerHeight || 720;
        titleBgState.tx = clamp((rawMouseX / vw - 0.5) * 2, -1, 1);
        titleBgState.ty = clamp((rawMouseY / vh - 0.5) * 2, -1, 1);
      } else if (canvas) {
        const pt = clientToCanvas(rawMouseX, rawMouseY);
        mouse.x = pt.x;
        mouse.y = pt.y;
        mouse.active = true;
      }
    }

    if (state.phase === 'title') {
      renderTitleBgCanvas(nowMs, dt);
    } else {
      updateSimulation(dt);
      if (state.phase === 'cutscene') renderCutsceneCanvas(nowMs);
      else renderRoomCanvas(nowMs);
    }
    rafId = requestAnimationFrame(gameLoop);
  }

  // ============================================================
  // 13. HUD, OBJECTIVE HINT, NEUTRAL PEEPHOLE & PORTRAITS
  // ============================================================
  let titleBgCanvas = null;
  let titleBgCtx = null;
  const titleBgState = {
    tx: 0, ty: 0, mx: 0, my: 0,
    w: 960, h: 540,
    embers: [],
    clouds: [],
  };

  function ensureTitleBgData() {
    if (titleBgState.embers.length) return;
    for (let i = 0; i < 58; i++) {
      const front = i >= 36;
      titleBgState.embers.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * (front ? 0.014 : 0.008),
        vy: -(front ? (0.042 + Math.random() * 0.036) : (0.018 + Math.random() * 0.022)),
        size: front ? (2.2 + Math.random() * 2.0) : (1.2 + Math.random() * 1.4),
        alpha: front ? (0.45 + Math.random() * 0.42) : (0.20 + Math.random() * 0.25),
        phase: Math.random() * Math.PI * 2,
        front,
      });
    }
    for (let i = 0; i < 7; i++) {
      titleBgState.clouds.push({
        x: (i / 7) + Math.random() * 0.14,
        y: 0.10 + (i % 4) * 0.11 + Math.random() * 0.04,
        rx: 0.16 + Math.random() * 0.14,
        ry: 0.055 + Math.random() * 0.04,
        spd: 0.006 + Math.random() * 0.007,
        alpha: 0.24 + Math.random() * 0.22,
      });
    }
  }

  function resizeTitleBgCanvas() {
    const c = document.getElementById('rpg-title-bg-canvas');
    if (!c) { titleBgCanvas = null; titleBgCtx = null; return; }
    titleBgCanvas = c;
    const vw = Math.max(320, Math.round(window.innerWidth || 1280));
    const vh = Math.max(240, Math.round(window.innerHeight || 720));
    // Proportional 1:1 square-pixel buffer capped at 1280px wide (NO DPR bloat, zero oval distortion!)
    const scale = Math.min(1, 1280 / vw);
    const bw = Math.max(320, Math.round(vw * scale));
    const bh = Math.max(240, Math.round(vh * scale));
    if (c.width !== bw || c.height !== bh) {
      c.width = bw;
      c.height = bh;
    }
    titleBgState.w = bw;
    titleBgState.h = bh;
    titleBgCtx = c.getContext('2d');
  }

  function renderTitleBgCanvas(nowMs, dt) {
    if (state.phase !== 'title') return;
    if (!titleBgCanvas || !titleBgCanvas.isConnected) resizeTitleBgCanvas();
    if (!titleBgCtx) return;
    ensureTitleBgData();

    const g = titleBgCtx;
    const w = titleBgState.w;
    const h = titleBgState.h;
    const t = nowMs * 0.001;

    titleBgState.mx = damp(titleBgState.mx, titleBgState.tx, 4.2, dt);
    titleBgState.my = damp(titleBgState.my, titleBgState.ty, 4.2, dt);
    const px = clamp(titleBgState.mx, -1, 1);
    const py = clamp(titleBgState.my, -1, 1);

    // 1. Deep nocturnal crimson-violet sky gradient
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#06020b');
    sky.addColorStop(0.45, '#100512');
    sky.addColorStop(0.80, '#16060c');
    sky.addColorStop(1, '#070209');
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);

    // 2. Subtle 1:1 Round Cinematic Blood Moon (offset upper-right so it never glares behind center nodes!)
    const moonX = w * 0.78 - px * 11;
    const moonY = h * 0.24 - py * 7 + Math.sin(t * 0.65) * 2.5;
    const breathe = 1 + Math.sin(t * 1.05) * 0.022;
    const moonR = Math.round(Math.min(w, h) * 0.115 * breathe);

    const halo = g.createRadialGradient(moonX, moonY, moonR * 0.4, moonX, moonY, moonR * 3.1);
    halo.addColorStop(0, 'rgba(153, 27, 27, 0.24)');
    halo.addColorStop(0.38, 'rgba(127, 29, 29, 0.12)');
    halo.addColorStop(0.72, 'rgba(69, 10, 20, 0.05)');
    halo.addColorStop(1, 'rgba(6, 2, 10, 0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, w, h);

    g.save();
    g.globalAlpha = 0.68;
    const disc = g.createRadialGradient(
      moonX - moonR * 0.24, moonY - moonR * 0.22, moonR * 0.08,
      moonX, moonY, moonR
    );
    disc.addColorStop(0, '#b91c1c');
    disc.addColorStop(0.42, '#7f1d1d');
    disc.addColorStop(0.78, '#450a12');
    disc.addColorStop(1, '#1f050a');
    g.fillStyle = disc;
    g.beginPath();
    g.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    g.fill();

    // Soft dark lunar craters & veiled mist inside the moon disc
    g.beginPath();
    g.arc(moonX, moonY, moonR, 0, Math.PI * 2);
    g.clip();
    g.fillStyle = 'rgba(15, 3, 8, 0.42)';
    g.beginPath(); g.arc(moonX - moonR * 0.26, moonY - moonR * 0.14, moonR * 0.28, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(moonX + moonR * 0.24, moonY + moonR * 0.22, moonR * 0.34, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(220, 38, 38, 0.16)';
    g.beginPath(); g.arc(moonX - moonR * 0.32, moonY - moonR * 0.30, moonR * 0.52, 0, Math.PI * 2); g.fill();
    g.restore();

    // 3. Drifting dark ink clouds partially veiling the Blood Moon
    for (let i = 0; i < titleBgState.clouds.length; i++) {
      const cl = titleBgState.clouds[i];
      cl.x += cl.spd * dt;
      if (cl.x > 1.32) cl.x = -0.32;
      const cx = cl.x * w - px * 20;
      const cy = cl.y * h - py * 10;
      const rx = cl.rx * w;
      const ry = cl.ry * h;
      const cg = g.createRadialGradient(cx, cy, ry * 0.18, cx, cy, rx);
      cg.addColorStop(0, `rgba(8, 3, 12, ${(cl.alpha * 1.45).toFixed(2)})`);
      cg.addColorStop(0.6, `rgba(14, 5, 18, ${(cl.alpha * 0.85).toFixed(2)})`);
      cg.addColorStop(1, 'rgba(8, 3, 12, 0)');
      g.fillStyle = cg;
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }

    // 4. Silhouette Dormitory Iron Window Bars on left & right edges (mid parallax)
    const barShiftX = -px * 10;
    const barPositions = [0.045, 0.115, 0.185, 0.815, 0.885, 0.955];
    g.fillStyle = 'rgba(5, 2, 8, 0.82)';
    for (let i = 0; i < barPositions.length; i++) {
      const bx = Math.round(barPositions[i] * w + barShiftX);
      g.fillRect(bx, 0, 9, h);
      g.fillStyle = 'rgba(220, 38, 38, 0.12)';
      g.fillRect(bx + (i < 3 ? 8 : 0), 0, 1.5, h);
      g.fillStyle = 'rgba(5, 2, 8, 0.82)';
    }
    g.fillStyle = 'rgba(5, 2, 8, 0.72)';
    g.fillRect(0, Math.round(h * 0.18 - py * 6), Math.round(w * 0.21 + barShiftX), 7);
    g.fillRect(Math.round(w * 0.79 + barShiftX), Math.round(h * 0.18 - py * 6), Math.round(w * 0.25), 7);
    g.fillRect(0, Math.round(h * 0.78 - py * 6), Math.round(w * 0.21 + barShiftX), 7);
    g.fillRect(Math.round(w * 0.79 + barShiftX), Math.round(h * 0.78 - py * 6), Math.round(w * 0.25), 7);

    // 4.5. Roadmap Scroll Velocity Physics (inertial skewY on track + episode atmosphere palette)
    const smapScrollEl = rootEl && rootEl.querySelector('.rpg-smap-scroll');
    let scrollRatio = 0;
    if (smapScrollEl) {
      const curTop = smapScrollEl.scrollTop;
      const maxTop = Math.max(1, smapScrollEl.scrollHeight - smapScrollEl.clientHeight);
      scrollRatio = clamp(curTop / maxTop, 0, 1);
      const rawVel = (curTop - (titleBgState.lastScrollTop || 0)) / Math.max(0.008, dt);
      titleBgState.lastScrollTop = curTop;
      titleBgState.scrollVel = damp(titleBgState.scrollVel || 0, clamp(rawVel, -1800, 1800), 11, dt);
      const trackEl = smapScrollEl.querySelector('.rpg-smap-track');
      if (trackEl) {
        const skewDeg = clamp((titleBgState.scrollVel || 0) * 0.0022, -2.8, 2.8);
        const nextTf = Math.abs(skewDeg) < 0.04 ? 'none' : `skewY(${skewDeg.toFixed(2)}deg)`;
        if (trackEl.dataset.skew !== nextTf) {
          trackEl.dataset.skew = nextTf;
          trackEl.style.transform = nextTf;
        }
      }
    } else {
      titleBgState.scrollVel = damp(titleBgState.scrollVel || 0, 0, 12, dt);
    }

    // Smooth 5-Episode fog RGB palette morphing by scroll region (T1 Dorm -> T2 Ward -> T3 Canteen -> T4 Server -> T5 Gate)
    const epFogPal = [
      [185, 28, 28],   // T1 Đỏ Ký Túc
      [162, 34, 62],   // T2 Đỏ Bệnh Viện Lạnh
      [196, 74, 24],   // T3 Đỏ Hổ Phách Căn-tin
      [126, 34, 118],  // T4 Đỏ Tím-Lam Phòng Máy
      [148, 16, 32],   // T5 Huyết Nguyệt Nhật Thực Sâu
    ];
    const palPos = scrollRatio * 4;
    const pIdx0 = Math.min(4, Math.floor(palPos));
    const pIdx1 = Math.min(4, pIdx0 + 1);
    const pFrac = palPos - pIdx0;
    const fR = Math.round(lerp(epFogPal[pIdx0][0], epFogPal[pIdx1][0], pFrac));
    const fG = Math.round(lerp(epFogPal[pIdx0][1], epFogPal[pIdx1][1], pFrac));
    const fB = Math.round(lerp(epFogPal[pIdx0][2], epFogPal[pIdx1][2], pFrac));

    // 5. Seamless Continuous Drifting Crimson Fog & Ink Mist (ZERO horizontal cutoff!)
    for (let band = 0; band < 3; band++) {
      const drift = ((t * (14 + band * 8) * (band % 2 === 0 ? 1 : -1)) % w + w) % w;
      const baseY = h * (0.48 + band * 0.18) - py * (14 + band * 6);
      const rad = w * (0.34 + band * 0.06);
      const mistA = band === 1 ? 0.18 : 0.12;
      for (let k = -1; k <= 2; k++) {
        const mx = drift + k * (w * 0.55) - px * (18 + band * 6);
        const my = baseY + Math.sin(t * 0.45 + k * 1.6 + band) * 14;
        const mg = g.createRadialGradient(mx, my, rad * 0.08, mx, my, rad);
        mg.addColorStop(0, band === 2 ? `rgba(${Math.round(fR * 0.72)}, ${Math.round(fG * 0.85)}, ${Math.round(fB * 1.1)}, ${mistA})` : `rgba(${fR}, ${fG}, ${fB}, ${mistA})`);
        mg.addColorStop(0.55, `rgba(${Math.round(fR * 0.28)}, ${Math.round(fG * 0.32)}, ${Math.round(fB * 0.52)}, ${(mistA * 0.45).toFixed(3)})`);
        mg.addColorStop(1, 'rgba(10, 4, 12, 0)');
        g.fillStyle = mg;
        g.beginPath();
        g.ellipse(mx, my, rad, rad * 0.34, 0, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 6. 2 Parallax Layers of Rising Red Embers (stretch vertically into motion-blur streaks when scrolling fast!)
    const scrollStretch = clamp(Math.abs(titleBgState.scrollVel || 0) * 0.018, 0, 26);
    for (let i = 0; i < titleBgState.embers.length; i++) {
      const em = titleBgState.embers[i];
      em.y += (em.vy - (titleBgState.scrollVel || 0) * 0.00018 * (em.front ? 1.5 : 0.7)) * dt;
      em.x += (em.vx + Math.sin(t * 1.6 + em.phase) * 0.005) * dt;
      if (em.y < -0.06) { em.y = 1.05; em.x = Math.random(); }
      if (em.y > 1.06) { em.y = -0.05; em.x = Math.random(); }
      if (em.x < -0.04) em.x = 1.04;
      if (em.x > 1.04) em.x = -0.04;
      const mul = em.front ? 28 : 12;
      const ex = em.x * w - px * mul;
      const ey = em.y * h - py * (mul * 0.6);
      const flicker = 0.72 + Math.sin(t * 5.2 + em.phase) * 0.28;
      const a = em.alpha * flicker;
      const streakH = em.size + scrollStretch * (em.front ? 1.15 : 0.55);
      g.fillStyle = em.front
        ? `rgba(251, 146, 60, ${a.toFixed(2)})`
        : `rgba(239, 68, 68, ${a.toFixed(2)})`;
      g.fillRect(Math.round(ex), Math.round(ey - streakH * 0.5), em.size, Math.max(em.size, Math.round(streakH)));
    }

    // 7. Subtle Film Grain + Deep 4-Corner Vignette
    const gr = bakeGrainTile();
    g.save();
    g.globalAlpha = 0.032;
    const gx = Math.floor(Math.random() * 64);
    const gy = Math.floor(Math.random() * 64);
    for (let y = -gy; y < h; y += 128) {
      for (let x = -gx; x < w; x += 128) g.drawImage(gr, x, y);
    }
    g.restore();

    const vg = g.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.22, w * 0.5, h * 0.5, Math.max(w, h) * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(0.68, 'rgba(6, 2, 10, 0.34)');
    vg.addColorStop(1, 'rgba(4, 1, 8, 0.84)');
    g.fillStyle = vg;
    g.fillRect(0, 0, w, h);
  }

  function handleRootMouseMove(e) {
    rawMouseX = e.clientX;
    rawMouseY = e.clientY;
    rawMouseDirty = true;
  }

  function ensureRoot() {
    if (rootEl) return rootEl;
    rootEl = document.createElement('div');
    rootEl.id = 'moyun-rpg-root';
    rootEl.setAttribute('role', 'dialog');
    rootEl.setAttribute('aria-modal', 'true');
    rootEl.setAttribute('aria-label', '血月宿舍 · Ký Túc Xá Trăng Máu');
    rootEl.addEventListener('pointerdown', () => { Sfx.unlock(); }, { passive: true });
    rootEl.addEventListener('click', handleClick);
    rootEl.addEventListener('input', handleInput);
    rootEl.addEventListener('mousemove', handleRootMouseMove, { passive: true });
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
    const promptEl = document.getElementById('rpg-hover-prompt');
    const lurkerEl = document.getElementById('rpg-lurker-alert');
    const bubblesEl = document.getElementById('rpg-npc-bubbles');
    if (!canvas || (!promptEl && !lurkerEl && !bubblesEl)) return;

    const hidden = state.phase !== 'play' || state.overlay || state.paused || state.guideOpen || state.bloodMoonSeq.active;
    if (hidden) {
      if (promptEl && promptEl.dataset.vis !== '0') { promptEl.dataset.vis = '0'; promptEl.style.display = 'none'; }
      if (lurkerEl && lurkerEl.dataset.vis !== '0') { lurkerEl.dataset.vis = '0'; lurkerEl.classList.remove('is-show'); }
      if (bubblesEl && bubblesEl.dataset.lastHtml) { bubblesEl.innerHTML = ''; bubblesEl.dataset.lastHtml = ''; }
      return;
    }

    const now = performance.now();
    const vw = window.innerWidth || 1280;
    const vh = window.innerHeight || 720;

    // 1. Persistent GPU-positioned Hover / Near Target Prompt (writes DOM only when changed!)
    if (promptEl) {
      const labelTgt = state.battery > 0 ? (state.hoverTarget || state.nearTarget) : null;
      if (labelTgt) {
        const ax = state.hoverTarget ? labelTgt.anchorX : state.player.x;
        const ay = state.hoverTarget ? (labelTgt.anchorY - 8) : (state.player.y - 50);
        const pt = canvasToViewportPx(ax, ay);
        const px = Math.round(Math.max(120, Math.min(vw - 120, pt.x)));
        const py = Math.round(Math.max(76, Math.min(vh - 64, pt.y)));
        const prefix = state.hoverTarget ? '[Click]' : '[Space / Click]';
        const txt = `${prefix} ${labelTgt.label}`;
        const posKey = `${px},${py}`;
        if (promptEl.dataset.vis !== '1') { promptEl.dataset.vis = '1'; promptEl.style.display = 'block'; }
        if (promptEl.dataset.txt !== txt) { promptEl.dataset.txt = txt; promptEl.textContent = txt; }
        if (promptEl.dataset.pos !== posKey) {
          promptEl.dataset.pos = posKey;
          promptEl.style.transform = `translate3d(${px}px, ${py}px, 0) translate(-50%, -100%)`;
        }
      } else if (promptEl.dataset.vis !== '0') {
        promptEl.dataset.vis = '0';
        promptEl.style.display = 'none';
      }
    }

    // 2. Persistent GPU-positioned Red Alert Marker (!) directly above active spatial threat!
    if (lurkerEl) {
      let alertPt = null;
      if (state.battery > 0) {
        if (state.shadowLurker) alertPt = { x: state.shadowLurker.x, y: state.shadowLurker.y - 44 };
        else if (state.crawler) alertPt = { x: state.crawler.x, y: state.crawler.y - 24 };
        else if (state.underTableLurker) alertPt = { x: state.underTableLurker.x, y: state.underTableLurker.y - 26 };
        else if (state.calendarAnomaly) alertPt = { x: 424, y: 50 };
        else if (state.ghostOrder) alertPt = { x: 172, y: 46 };
        else if (state.clockSyncPending) alertPt = { x: 360, y: 164 };
        else if (state.phoneCallActive) alertPt = { x: 118, y: 142 };
      }
      if (alertPt) {
        const pt = canvasToViewportPx(alertPt.x, alertPt.y);
        const lx = Math.round(Math.max(40, Math.min(vw - 40, pt.x)));
        const ly = Math.round(Math.max(62, Math.min(vh - 60, pt.y)));
        const lPos = `${lx},${ly}`;
        if (lurkerEl.dataset.vis !== '1') { lurkerEl.dataset.vis = '1'; lurkerEl.classList.add('is-show'); }
        if (lurkerEl.dataset.pos !== lPos) {
          lurkerEl.dataset.pos = lPos;
          lurkerEl.style.transform = `translate3d(${lx}px, ${ly}px, 0) translate(-50%, -100%)`;
        }
      } else if (lurkerEl.dataset.vis !== '0') {
        lurkerEl.dataset.vis = '0';
        lurkerEl.classList.remove('is-show');
      }
    }

    // 3. NPC speech bubbles (only rebuild when changed)
    if (bubblesEl) {
      let bHtml = '';
      state.npcs.forEach((npc) => {
        if (!npc.bubble || now > npc.bubbleUntil) return;
        const pt = canvasToViewportPx(npc.x, npc.y - 50);
        const bx = Math.max(110, Math.min(vw - 110, pt.x));
        const by = Math.max(128, Math.min(vh - 70, pt.y));
        bHtml += `<div class="rpg-npc-bubble" style="left:${bx.toFixed(0)}px;top:${by.toFixed(0)}px"><strong>${esc(npc.name)}:</strong> ${esc(npc.bubble)}</div>`;
      });
      if (bubblesEl.dataset.lastHtml !== bHtml) { bubblesEl.dataset.lastHtml = bHtml; bubblesEl.innerHTML = bHtml; }
    }

    // 4. DEV-ONLY HTML polygon ID labels (ZERO ctx.fillText!)
    const devPolyEl = document.getElementById('rpg-dev-poly-labels');
    if (devPolyEl) {
      if (isDevAccount() && state.devShowHoverPolys && state.phase === 'play') {
        const list = curInteractables();
        let pHtml = '';
        for (let i = 0; i < list.length; i++) {
          const obj = list[i];
          if (!obj.hoverPoly || obj.hoverPoly.length < 3) continue;
          const cPoly = polyToCanvas(obj.hoverPoly);
          let cx = 0, cy = 0;
          for (let k = 0; k < cPoly.length; k++) { cx += cPoly[k][0]; cy += cPoly[k][1]; }
          cx /= cPoly.length; cy /= cPoly.length;
          const pt = canvasToViewportPx(cx, cy);
          pHtml += `<span class="rpg-dev-poly-tag" style="transform:translate3d(${Math.round(pt.x)}px,${Math.round(pt.y)}px,0) translate(-50%,-50%)">${esc(obj.id)}</span>`;
        }
        if (devPolyEl.dataset.lastHtml !== pHtml) { devPolyEl.dataset.lastHtml = pHtml; devPolyEl.innerHTML = pHtml; }
      } else if (devPolyEl.dataset.lastHtml) {
        devPolyEl.dataset.lastHtml = '';
        devPolyEl.innerHTML = '';
      }
    }
  }

  function renderShell() {
    if (!rootEl || !state.story) return;
    const night = curNight();
    const totalNights = state.story.nights.length || 21;
    const isPlaying = state.phase === 'play';
    const isDev = isDevAccount();
    const epCfg = curEpisodeConfig();

    rootEl.innerHTML = `
      <div class="rpg-viewport-full">
        <canvas id="rpg-game-canvas" width="${CW}" height="${CH}"></canvas>
        <div id="rpg-frost-vignette" class="rpg-frost-vignette" aria-hidden="true"></div>
        <div id="rpg-world-labels" class="rpg-world-labels">
          <div id="rpg-hover-prompt" class="rpg-world-prompt" style="display:none;" data-vis="0"></div>
          <div id="rpg-lurker-alert" class="rpg-lurker-alert" aria-hidden="true" data-vis="0">
            <span class="rpg-lurker-alert-badge">!</span>
            <span class="rpg-lurker-alert-arrow"></span>
          </div>
          <div id="rpg-npc-bubbles"></div>
          ${isDev ? '<div id="rpg-dev-poly-labels"></div>' : ''}
        </div>
        <div id="rpg-bm-banner" class="rpg-bm-banner" aria-hidden="true">
          <div class="rpg-bm-zh">血月降临</div>
          <div class="rpg-bm-vi">Trăng Máu Đã Thức Giấc</div>
        </div>
        <div id="rpg-boss-banner" class="rpg-boss-banner" aria-hidden="true">
          <div class="rpg-boss-banner-zh" id="rpg-boss-banner-zh">血月封印</div>
          <div class="rpg-boss-banner-vi" id="rpg-boss-banner-vi">BOSS TRĂNG MÁU · PHONG ẤN 3 CHỮ</div>
        </div>
        <div id="rpg-warp-transition" class="rpg-warp-transition" aria-hidden="true" style="display:none;pointer-events:none;">
          <div class="rpg-noir-backdrop"></div>
          <div class="rpg-noir-lid top"></div>
          <div class="rpg-noir-lid bot"></div>
          <div class="rpg-noir-beat">
            <div class="rpg-noir-line"></div>
            <div class="rpg-noir-title"></div>
          </div>
        </div>
        <div id="rpg-cutscene-hud" class="rpg-cutscene-hud"></div>
        ${state.phase === 'cutscene' ? '<button type="button" class="rpg-skip-btn" data-rpg-action="skip-cutscene">Bỏ qua [Space / Click] →</button>' : ''}

        <!-- SPLIT TOP-LEFT CLUSTER + OBJECTIVE HINT -->
        ${state.phase !== 'title' ? `
          <div class="rpg-corner-tl">
            <div class="rpg-tl-row">
              <span class="rpg-title-badge"><span class="zh">${esc(state.story.titleZh)}</span><span>${isPlaying && night ? `Tập ${epCfg.id} · Đêm ${night.night}/${totalNights}` : esc(epCfg.shortName)}</span></span>
              ${isPlaying ? `<span class="rpg-clock-pill" id="rpg-hud-clock">🌙 23:00</span>` : ''}
              <span class="rpg-fps-badge ${state.showFps ? 'show' : ''}" id="rpg-fps-badge">60 FPS</span>
            </div>
            ${isPlaying ? `
              <div class="rpg-tl-stats">
                <span class="rpg-stat-meter" id="rpg-stat-hp" title="Độ bền Cửa">🚪 <span class="rpg-meter-track"><span class="rpg-meter-ghost" id="rpg-ghost-hp" style="transform:scaleX(1)"></span><span class="rpg-meter-fill hp" id="rpg-bar-hp" style="transform:scaleX(1)"></span></span> <strong id="rpg-val-hp">100%</strong></span>
                <span class="rpg-stat-meter" id="rpg-stat-bat" title="Pin điện & đèn pin (<30% nguy hiểm)">🔋 <span class="rpg-meter-track"><span class="rpg-meter-ghost" id="rpg-ghost-bat" style="transform:scaleX(1)"></span><span class="rpg-meter-fill pwr" id="rpg-bar-bat" style="transform:scaleX(1)"></span></span> <strong id="rpg-val-bat">100%</strong></span>
                <span class="rpg-stat-meter" id="rpg-stat-hun" title="Đói bụng (<40% chậm & run tay, <15% tụt Tỉnh táo)">🍜 <span class="rpg-meter-track"><span class="rpg-meter-ghost" id="rpg-ghost-hun" style="transform:scaleX(1)"></span><span class="rpg-meter-fill hun" id="rpg-bar-hun" style="transform:scaleX(1)"></span></span> <strong id="rpg-val-hun">100%</strong></span>
                <span class="rpg-stat-meter" id="rpg-stat-air" title="Tỉnh táo / Không khí (<35% ảo giác & Bóng Đen nhanh hơn)">🧠 <span class="rpg-meter-track"><span class="rpg-meter-ghost" id="rpg-ghost-air" style="transform:scaleX(1)"></span><span class="rpg-meter-fill air" id="rpg-bar-air" style="transform:scaleX(1)"></span></span> <strong id="rpg-val-air">100%</strong></span>
              </div>
              <div id="rpg-ep-gauges" class="rpg-ep-gauges"></div>
              <div id="rpg-obj-hint" class="rpg-obj-hint"></div>
            ` : ''}
          </div>

          <!-- SPLIT TOP-RIGHT CONTROLS -->
          <div class="rpg-corner-tr">
            <div class="rpg-tr-controls">
              <span class="rpg-break-pill" id="rpg-hud-break-pill" title="Hẹn giờ nghỉ (đồng bộ từ trang chủ)" style="display:none;">⏳ 00:00</span>
              ${isPlaying ? `
                <button type="button" class="rpg-hud-btn" id="rpg-btn-speed" data-rpg-action="toggle-speed">⏩ x1</button>
                <button type="button" class="rpg-hud-btn" id="rpg-btn-flash" data-rpg-action="toggle-flash">🔦 Tắt</button>
                <button type="button" class="rpg-hud-btn" id="rpg-btn-py" data-rpg-action="toggle-py">PY: Bật</button>
                <button type="button" class="rpg-hud-btn" data-rpg-action="open-pause">⏸</button>
              ` : ''}
              ${isDev ? `<button type="button" class="rpg-dev-trigger ${state.devPanelOpen ? 'active' : ''}" data-rpg-dev-action="toggle-panel">[DEV]</button>` : ''}
              <button type="button" class="rpg-hud-btn" id="rpg-btn-mute" data-rpg-action="toggle-mute">🔊</button>
              <button type="button" class="rpg-hud-btn" data-rpg-action="close" title="Về trang chủ">✕</button>
            </div>
          </div>
        ` : ''}

        <!-- CENTERED TOP MULTI-TOAST STACK (MAX 2 SIMULTANEOUS, CLICK TO DISMISS) -->
        <div id="rpg-toast-stack" class="rpg-toast-stack" aria-live="polite"></div>

        <div id="rpg-bat-dead-banner" class="rpg-bat-dead-banner"></div>
        <div id="rpg-overlay-layer" class="rpg-overlay-layer"></div>
        <div id="rpg-guide-layer" class="rpg-overlay-layer rpg-guide-layer"></div>
        ${isDev ? '<div id="rpg-dev-panel" class="rpg-dev-panel"></div>' : ''}
        <div id="rpg-break-modal" class="rpg-break-modal" role="dialog" aria-modal="true" aria-hidden="true"></div>

        ${isPlaying ? `
          <footer class="rpg-dock-bl">
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-wechat" id="rpg-dock-wechat">💬 WeChat [Q]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-inv" id="rpg-dock-inv">🎒 Kho [E]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="open-rules">📜 Quy Tắc [R]</button>
            <button type="button" class="rpg-dock-btn" data-rpg-action="toggle-flash">🔦 [F]</button>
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
    refreshCanvasRect();
    bindCanvasEvents();
    lastHudStamp = '';
    lastCanvasCursor = '';
    titleBgCanvas = null;
    titleBgCtx = null;
    updateHudDom();
    renderOverlayDom();
    if (state.guideOpen) renderGuideDom();
    if (isDev && state.devPanelOpen) renderDevPanel();
    syncBreakPillDom();
    if (state.breakModalOpen) renderRpgBreakModal();
  }

  function bindCanvasEvents() {
    if (!canvas) return;
    canvas.addEventListener('mousemove', (e) => {
      rawMouseX = e.clientX;
      rawMouseY = e.clientY;
      rawMouseDirty = true;
      mouse.active = true;
    }, { passive: true });
    canvas.addEventListener('mouseleave', () => {
      mouse.active = false;
      rawMouseDirty = false;
      state.hoverTarget = null;
      if (lastCanvasCursor !== 'default') {
        lastCanvasCursor = 'default';
        canvas.style.cursor = 'default';
      }
    });
    canvas.addEventListener('click', (e) => {
      if (state.phase === 'cutscene') { showTitleScreen(); return; }
      if (state.phase === 'nightIntro') { enterPlayFromIntro(); return; }
      if (state.phase !== 'play' || state.paused || state.guideOpen || state.overlay || state.dawnActive || state.bloodMoonSeq.active) return;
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
        const obj = curInteractables().find((o) => o.id === hit.id);
        if (obj) {
          const sp = obj.standPoint || { x: obj.x + obj.w * 0.5, y: obj.y + obj.h * 0.5 };
          const nearX = Math.max(obj.x, Math.min(state.player.x, obj.x + obj.w));
          const nearY = Math.max(obj.y, Math.min(state.player.y, obj.y + obj.h));
          const dist = Math.min(Math.hypot(state.player.x - nearX, state.player.y - nearY), Math.hypot(state.player.x - sp.x, state.player.y - sp.y));
          if (dist < 68) {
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

  function buildEpisodeGaugesHtml() {
    const ep = curEpisodeId();
    const pills = [];
    if (ep === 2) {
      pills.push(`<span class="rpg-ep-pill">🧪 Huyết Thanh: <strong>${state.serumCount}/1</strong></span>`);
      if (state.infectedNpcId) pills.push(`<span class="rpg-ep-pill is-warn">💉 Bị cắn: <strong>${Math.ceil(state.biteCountdown)}s</strong></span>`);
      if (state.zombieRush) pills.push(`<span class="rpg-ep-pill is-warn">🩸 ${state.zombieRush.phase === 'warn' ? `Mưa Máu (${Math.ceil(state.zombieRush.timer)}s)` : `RUSH (${Math.ceil(state.zombieRush.timer)}s)`}</span>`);
    } else if (ep === 3) {
      const n = curNight();
      const realZh = (n && n.calendarData && n.calendarData.real && n.calendarData.real.zh) || '九月十二号';
      pills.push(`<span class="rpg-ep-pill ${state.calendarAnomaly ? 'is-warn' : ''}">📅 ${state.calendarAnomaly ? `Lịch Sai (${Math.ceil(state.calendarAnomaly.timer)}s)!` : esc(realZh)}</span>`);
      if (state.ghostOrder) pills.push(`<span class="rpg-ep-pill is-warn">🛎 Quầy Ma (${Math.ceil(state.ghostOrder.timer)}s)</span>`);
      if (state.underTableLurker) pills.push(`<span class="rpg-ep-pill is-warn">🐾 Gầm Bàn #${state.underTableLurker.tableIdx + 1} (${Math.ceil(state.underTableLurker.timer)}s)</span>`);
    } else if (ep === 4) {
      const tVal = Math.round(state.bodyTemp);
      pills.push(`<span class="rpg-ep-pill ${tVal < 35 ? 'is-warn' : 'is-cold'}">❄️ Thân Nhiệt: <strong>${tVal}%</strong>${state.heaterOn ? ' 🔥' : ''}</span>`);
      pills.push(`<span class="rpg-ep-pill ${(state.emDoorLeft || state.emDoorRight) ? 'is-warn' : ''}">🔒 Trái:${state.emDoorLeft ? 'ĐÓNG' : 'Mở'} · Phải:${state.emDoorRight ? 'ĐÓNG' : 'Mở'}</span>`);
      if (state.clockSyncPending) pills.push(`<span class="rpg-ep-pill is-warn">💻 Lệch Giờ (${Math.ceil(state.clockSyncPending.timer)}s)</span>`);
    } else if (ep === 5) {
      pills.push(`<span class="rpg-ep-pill">⛽ Xăng Xe Buýt: <strong>${Math.round(state.busFuel)}%</strong>${state.carryingFuel ? ' (Đang xách can!)' : ''}</span>`);
      if (state.phoneCallActive) pills.push(`<span class="rpg-ep-pill is-warn">☎ ĐT Đỏ reo (${Math.ceil(state.phoneCallTimer)}s)</span>`);
      if (state.headlightsTimer > 0) pills.push(`<span class="rpg-ep-pill">💡 Đèn Pha (${Math.ceil(state.headlightsTimer)}s)</span>`);
    }
    if (curEpisodeConfig().hasWindow && state.curtainSuffocation >= 8) {
      const sPct = Math.round(state.curtainSuffocation);
      pills.push(`<span class="rpg-ep-pill ${sPct >= 45 ? 'is-warn' : ''}">🌫 Ngột Khí: <strong>${sPct}%</strong></span>`);
    }
    if (state.hunger < 30) {
      pills.push(`<span class="rpg-ep-pill is-starve">${state.hunger <= 0 ? '🍽 Kiệt sức đói!' : '🍽 Đói lả'}</span>`);
    }
    if (state.air < 35) {
      pills.push(`<span class="rpg-ep-pill is-dizzy">${state.air < 15 ? '🌀 Sắp ngất!' : '🌀 Chóng mặt'}</span>`);
    }
    return pills.join('');
  }

  function updateHudDom() {
    if (!rootEl) return;
    const isBlood = state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC;
    rootEl.classList.toggle('phase-blood', isBlood);
    rootEl.classList.toggle('phase-title', state.phase === 'title');
    rootEl.classList.toggle('hide-py', !state.showPinyin);

    const hp = Math.round(state.doorHp);
    const bat = Math.round(state.battery);
    const hun = Math.round(state.hunger);
    const air = Math.round(state.air);
    const clk = formatGameClock(state.timeSec);
    const objTxt = computeObjectiveHint();
    const epHtml = state.phase === 'play' ? buildEpisodeGaugesHtml() : '';
    const frostOp = (state.phase === 'play' && curEpisodeId() === 4 && state.bodyTemp < 65)
      ? clamp((65 - state.bodyTemp) / 50, 0, 0.92).toFixed(2) : '0';
    const batDeadTxt = (state.phase === 'play' && state.battery <= 0)
      ? `⚡ PIN 0% — CỬA SẮP VỠ (${Math.max(0, state.batteryDeadTimer).toFixed(1)}s)` : '';

    const stamp = `${clk}|${hp}|${bat}|${hun}|${air}|${objTxt}|${epHtml}|${frostOp}|${state.timeScale}|${state.flashlightOn}|${state.showPinyin}|${state.showFps}|${Sfx.isMuted()}|${state.wechatUnread}|${state.inventory.length}|${batDeadTxt}`;
    if (stamp === lastHudStamp) return;
    lastHudStamp = stamp;

    const epWrap = document.getElementById('rpg-ep-gauges');
    if (epWrap) epWrap.innerHTML = epHtml;
    const frostEl = document.getElementById('rpg-frost-vignette');
    if (frostEl) frostEl.style.opacity = frostOp;

    const setBar = (sId, bId, gId, vId, val, warnAt) => {
      const s = document.getElementById(sId);
      const b = document.getElementById(bId);
      const g = document.getElementById(gId);
      const v = document.getElementById(vId);
      const sc = clamp(val / 100, 0, 1).toFixed(4);
      if (b) b.style.transform = `scaleX(${sc})`;
      if (g) g.style.transform = `scaleX(${sc})`;
      if (s) s.classList.toggle('is-low', val < warnAt);
      if (v) { v.textContent = `${val}%`; v.style.color = val < warnAt ? '#f87171' : ''; }
    };
    setBar('rpg-stat-hp', 'rpg-bar-hp', 'rpg-ghost-hp', 'rpg-val-hp', hp, 40);
    setBar('rpg-stat-bat', 'rpg-bar-bat', 'rpg-ghost-bat', 'rpg-val-bat', bat, 30);
    setBar('rpg-stat-hun', 'rpg-bar-hun', 'rpg-ghost-hun', 'rpg-val-hun', hun, 30);
    setBar('rpg-stat-air', 'rpg-bar-air', 'rpg-ghost-air', 'rpg-val-air', air, 35);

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
    syncBreakPillDom();
  }

  function formatBreakMmSs(totalSec) {
    const s = Math.max(0, Math.ceil(Number(totalSec) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function syncBreakPillDom() {
    const bs = state.breakState || { enabled: false, remainingSec: 0, isBreakDue: false };
    const ids = ['rpg-hud-break-pill', 'rpg-title-break-pill'];
    for (let i = 0; i < ids.length; i++) {
      const el = document.getElementById(ids[i]);
      if (!el) continue;
      if (!bs.enabled) {
        if (el.style.display !== 'none') el.style.display = 'none';
        continue;
      }
      if (el.style.display !== '') el.style.display = '';
      const txt = `⏳ ${formatBreakMmSs(bs.isBreakDue ? 0 : bs.remainingSec)}`;
      if (el.textContent !== txt) el.textContent = txt;
      el.classList.toggle('is-soon', !bs.isBreakDue && bs.remainingSec > 0 && bs.remainingSec < 60);
      el.classList.toggle('is-due', Boolean(bs.isBreakDue));
    }
  }

  function renderRpgBreakModal() {
    const modal = document.getElementById('rpg-break-modal');
    if (!modal) return;
    if (!state.breakModalOpen) {
      modal.classList.remove('active', 'is-open');
      modal.setAttribute('aria-hidden', 'true');
      modal.innerHTML = '';
      return;
    }
    const bs = state.breakState || {};
    const durMin = Number(bs.durationMin) || 15;
    const lockRem = Math.max(0, Math.floor(Number(bs.lockRemainingSec) || 0));
    const restNote = lockRem > 0
      ? `Gợi ý thả lỏng mắt: <strong>${lockRem}s</strong> · Chu kỳ ${durMin} phút`
      : `Chu kỳ ${durMin} phút đã hoàn tất · Đã sẵn sàng tiếp tục`;

    const existingNote = modal.querySelector('#rpg-break-rest-note');
    if (modal.classList.contains('active') && existingNote) {
      existingNote.innerHTML = restNote;
      return;
    }

    modal.innerHTML = `
      <div class="rpg-break-card">
        <span class="rpg-break-corner tl" aria-hidden="true"></span>
        <span class="rpg-break-corner tr" aria-hidden="true"></span>
        <span class="rpg-break-corner bl" aria-hidden="true"></span>
        <span class="rpg-break-corner br" aria-hidden="true"></span>
        <div class="rpg-break-eye-wrap" aria-hidden="true">
          <svg class="rpg-break-eye-svg" viewBox="0 0 120 76">
            <defs>
              <radialGradient id="rpgBreakMoonGrad" cx="50%" cy="46%" r="48%">
                <stop offset="0%" stop-color="#dc2626" stop-opacity="0.92"/>
                <stop offset="65%" stop-color="#7f1d1d" stop-opacity="0.88"/>
                <stop offset="100%" stop-color="#2a070b" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <circle class="rpg-break-moon-glow" cx="60" cy="38" r="34" fill="url(#rpgBreakMoonGrad)"/>
            <circle cx="60" cy="38" r="24" fill="#4c0810" stroke="rgba(248,113,113,0.45)" stroke-width="1.2"/>
            <path d="M35,38 Q60,50 85,38" fill="none" stroke="#fecaca" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M40,42 L37,47 M50,45 L49,51 M60,46 L60,52 M70,45 L71,51 M80,42 L83,47" stroke="#fca5a5" stroke-width="1.4" stroke-linecap="round" opacity="0.72"/>
          </svg>
        </div>
        <div class="rpg-break-kicker">HẸN GIỜ NGHỈ · KÝ TÚC XÁ 404 ĐÃ ĐÓNG BĂNG</div>
        <h3 class="rpg-break-title"><span class="zh-brush">暂歇</span> · ĐẾN GIỜ NGHỈ NGƠI</h3>
        <p class="rpg-break-desc">Trăng Máu tạm khép mắt — thời gian trong Ký Túc Xá đã được đóng băng an toàn. Rời mắt khỏi màn hình vài phút, uống ngụm nước và thư giãn mắt trước khi tiếp tục sinh tồn nhé.</p>
        <div id="rpg-break-rest-note" class="rpg-break-note">${restNote}</div>
        <div class="rpg-break-actions">
          <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-break-action="restart">✓ Đã nghỉ xong · Tiếp tục sinh tồn</button>
          <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-break-action="snooze">⏳ Xin thêm 5 phút</button>
          <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-break-action="home">← Về trang chủ nghỉ ngơi</button>
        </div>
      </div>`;
    modal.classList.add('active');
    modal.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      if (state.breakModalOpen) modal.classList.add('is-open');
    });
  }

  function openRpgBreakModal() {
    if (!state.open || state.breakModalOpen) return;
    state.breakModalOpen = true;
    keys.w = keys.a = keys.s = keys.d = false;
    state.player.moving = false;
    state.player.vx = 0; state.player.vy = 0;
    if (state.breakBgmSavedVol === null) {
      state.breakBgmSavedVol = Sfx.getBgmVolume();
      Sfx.setBgmVolume(Math.min(state.breakBgmSavedVol, 0.12));
    }
    renderRpgBreakModal();
    syncBreakPillDom();
  }

  function closeRpgBreakModal() {
    if (!state.breakModalOpen && state.breakBgmSavedVol === null) return;
    state.breakModalOpen = false;
    if (state.breakBgmSavedVol !== null) {
      Sfx.setBgmVolume(state.breakBgmSavedVol);
      state.breakBgmSavedVol = null;
    }
    renderRpgBreakModal();
    syncBreakPillDom();
  }

  function handleBreakTimerUpdate(nextSnap, justTriggered = false) {
    if (!nextSnap || typeof nextSnap !== 'object') return;
    state.breakState = {
      enabled: Boolean(nextSnap.enabled),
      remainingSec: Math.max(0, Math.floor(Number(nextSnap.remainingSec) || 0)),
      isBreakDue: Boolean(nextSnap.isBreakDue),
      durationMin: Number(nextSnap.durationMin) || 0,
      lockSec: Number(nextSnap.lockSec) || 30,
      lockRemainingSec: Math.max(0, Math.floor(Number(nextSnap.lockRemainingSec) || 0)),
    };
    if (!state.open) return;
    syncBreakPillDom();
    if (state.breakState.isBreakDue && (justTriggered || !state.breakModalOpen)) {
      openRpgBreakModal();
    } else if (state.breakModalOpen) {
      if (!state.breakState.isBreakDue) closeRpgBreakModal();
      else renderRpgBreakModal();
    }
  }

  function handleRpgBreakAction(act) {
    const br = window.__moyunBridge;
    if (act === 'restart') {
      Sfx.ok();
      const next = (br && typeof br.confirmBreakAndRestart === 'function') ? br.confirmBreakAndRestart() : null;
      if (next) state.breakState = Object.assign({}, state.breakState, next, { isBreakDue: false });
      else state.breakState.isBreakDue = false;
      closeRpgBreakModal();
      return;
    }
    if (act === 'snooze') {
      Sfx.switchClick();
      const next = (br && typeof br.snoozeBreak === 'function') ? br.snoozeBreak(5) : null;
      if (next) state.breakState = Object.assign({}, state.breakState, next, { isBreakDue: false });
      else { state.breakState.isBreakDue = false; state.breakState.remainingSec = 300; }
      closeRpgBreakModal();
      return;
    }
    if (act === 'home') {
      saveProgress(state.nightIdx, state.nightIdx);
      if (br && typeof br.dismissBreakForHome === 'function') {
        br.dismissBreakForHome();
      }
      state.breakState.isBreakDue = false;
      closeRpgBreakModal();
      requestExitToHome();
    }
  }

  function isGuideSeen() {
    try { return localStorage.getItem(GUIDE_SEEN_KEY) === '1'; } catch (_) { return false; }
  }

  function markGuideSeen() {
    try { localStorage.setItem(GUIDE_SEEN_KEY, '1'); } catch (_) {}
    const dot = document.getElementById('rpg-guide-dot');
    if (dot) dot.remove();
  }

  function openGuideOverlay() {
    markGuideSeen();
    state.guideOpen = true;
    Sfx.paperRustle();
    renderGuideDom();
  }

  function closeGuideOverlay(immediate = false) {
    if (!state.guideOpen) return;
    Sfx.paperRustle();
    const layer = document.getElementById('rpg-guide-layer');
    if (immediate || !layer) {
      state.guideOpen = false;
      if (layer) { layer.className = 'rpg-overlay-layer rpg-guide-layer'; layer.innerHTML = ''; }
      return;
    }
    closeModalAnimated(layer, () => {
      state.guideOpen = false;
      layer.className = 'rpg-overlay-layer rpg-guide-layer';
      layer.innerHTML = '';
    }, 220);
  }

  function renderGuideBodyHtml(tab) {
    if (tab === 'learn') {
      return `
        <div class="rpg-g-card" style="--g-i:0;">
          Toàn bộ <strong>300 từ vựng HSK 1 thật (Bài 1 – Bài 15)</strong> trong <em>血月宿舍 · 404</em> được đồng bộ trực tiếp từ kho bài học chính của <strong>墨韵练字</strong>. Mỗi chữ Hán bạn ôn ngoài trang chủ đều là chìa khóa sống còn trong Phòng 404:
        </div>
        <div class="rpg-g-card rpg-g-hanzi-demo" style="--g-i:1;">
          <div class="rpg-g-vein-char">门</div>
          <div>
            <div style="font-weight:800;color:#fef3c7;margin-bottom:4px;">Từ vựng thật quyết định sinh tử (mén · Cửa)</div>
            <div style="font-size:0.79rem;color:#cbd5e1;line-height:1.5;">
              • <strong>Soi Lỗ Mắt Thần:</strong> Khách ngoài hành lang nói tiếng Trung <em>không có dịch tiếng Việt</em> — phải đọc hiểu & đối chiếu <strong>Quy Tắc [R]</strong>.<br>
              • <strong>Chặn Cửa & Công Cụ:</strong> Đẩy Zombie, dò Đài Radio, quay Máy Phát Điện hay đánh thức bạn bị Mê Mẩn đều giải nhanh HSK 1 theo đúng Bài của Đêm đó.<br>
              • <strong>Boss Phong Ấn Viết Mù (Đêm 5 · 9 · 13 · 17 · 21):</strong> Viết tự do 3–4 chữ Hán bằng trí nhớ <em>không có khuôn mẫu</em>!
            </div>
          </div>
        </div>
        <div class="rpg-g-card" style="--g-i:2;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;">
          <span>💡 Chưa thuộc từ vựng Bài 1–15? Quay lại <strong>墨韵练字</strong> luyện viết nét & ôn bài trước:</span>
          <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="guide-go-home">← Mở 墨韵练字 ôn bài</button>
        </div>`;
    }

    if (tab === 'play') {
      return `
        <div class="rpg-g-card" style="--g-i:0;">
          <div style="font-weight:800;color:#fde68a;margin-bottom:8px;">1. Bốn Chỉ Số Sinh Tồn (23:00 → 05:00 · 10 phút thật)</div>
          <div class="rpg-g-bars">
            <div class="rpg-g-bar-item">
              <div class="rpg-g-bar-lbl"><span>🚪 Độ bền Cửa</span><span style="color:#f87171;">0% → Thất thủ</span></div>
              <div class="rpg-g-bar-track"><span class="rpg-g-bar-fill hp"></span></div>
              <div style="font-size:0.72rem;color:#cbd5e1;margin-top:5px;">Gia cố ở Cửa hoặc dùng Khóa sắt [E] khi hành lang yên tĩnh.</div>
            </div>
            <div class="rpg-g-bar-item">
              <div class="rpg-g-bar-lbl"><span>🔋 Pin & Điện</span><span style="color:#f87171;">&lt;30% nguy · 0% Sập</span></div>
              <div class="rpg-g-bar-track"><span class="rpg-g-bar-fill bat"></span></div>
              <div style="font-size:0.72rem;color:#cbd5e1;margin-top:5px;">Pin 0% tối đen 100%. Sạc bằng Pin [E], Máy Phát Điện hoặc Tủ Ắc Quy UPS.</div>
            </div>
            <div class="rpg-g-bar-item">
              <div class="rpg-g-bar-lbl"><span>🍜 Đói Bụng</span><span style="color:#fbbf24;">&lt;40% chậm · &lt;15% tụt Tỉnh</span></div>
              <div class="rpg-g-bar-track"><span class="rpg-g-bar-fill hun"></span></div>
              <div style="font-size:0.72rem;color:#cbd5e1;margin-top:5px;">Ăn đồ Tủ lạnh / Kho lạnh, nấu Mì ly 方便面 hoặc nấu cơm Bếp Ga (Tập 3).</div>
            </div>
            <div class="rpg-g-bar-item">
              <div class="rpg-g-bar-lbl"><span>🧠 Tỉnh Táo</span><span style="color:#93c5fd;">&lt;35% ảo giác</span></div>
              <div class="rpg-g-bar-track"><span class="rpg-g-bar-fill san"></span></div>
              <div style="font-size:0.72rem;color:#cbd5e1;margin-top:5px;">Trấn an đồng đội, uống nước lọc, giữ ấm Thân Nhiệt (Tập 4) hoặc hé cửa thông gió.</div>
            </div>
          </div>
        </div>
        <div class="rpg-g-card" style="--g-i:1;">
          <div style="font-weight:800;color:#fde68a;margin-bottom:4px;">2. Điều Khiển & Phím Tắt Nhanh</div>
          <div class="rpg-g-keys">
            <span class="rpg-g-key"><kbd>WASD</kbd> Di chuyển</span>
            <span class="rpg-g-key"><kbd>Click</kbd> Đi vòng & tương tác</span>
            <span class="rpg-g-key"><kbd>F</kbd> Đèn pin theo chuột</span>
            <span class="rpg-g-key"><kbd>Q</kbd> WeChat</span>
            <span class="rpg-g-key"><kbd>E</kbd> Kho đồ</span>
            <span class="rpg-g-key"><kbd>R</kbd> Quy Tắc</span>
            <span class="rpg-g-key"><kbd>Esc</kbd> Tạm dừng · Âm thanh</span>
          </div>
        </div>`;
    }

    if (tab === 'chars') {
      return `
        <div class="rpg-g-card" style="--g-i:0;background:transparent;border:none;padding:0;">
          <div style="font-weight:800;color:#fde68a;margin-bottom:6px;font-size:0.76rem;">TẬP 1 · PHÒNG 404 (ĐÊM 1–5 · BÀI 1–3)</div>
          <div class="rpg-g-npcs">
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitMinh}" alt="Tiểu Minh" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Tiểu Minh <span class="tok-hz">小明</span></div>
              <div style="font-size:0.71rem;color:#fde68a;font-weight:700;">🪟 Canh & kéo rèm cửa sổ</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Tinh mắt, phản ứng nhanh trước Bóng Đen & Trăng Máu.</div>
            </div>
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitKiet}" alt="A Kiệt" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">A Kiệt <span class="tok-hz">阿杰</span></div>
              <div style="font-size:0.71rem;color:#fde68a;font-weight:700;">🛡 Giữ cửa (-35% ST · T1 & T5)</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Vững vàng, tái hợp ở Bến Xe Đêm Tập 5 để chắn Cổng Sắt.</div>
            </div>
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitHao}" alt="Lâm Hạo" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Lâm Hạo <span class="tok-hz">林浩</span></div>
              <div style="font-size:0.71rem;color:#fde68a;font-weight:700;">🔧 Sửa cửa & Radio (Đêm 2+)</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Từ P.403 sang trú nhờ Đêm 2, am hiểu Radio & cầu dao.</div>
            </div>
          </div>

          <div style="font-weight:800;color:#67e8f9;margin:10px 0 6px;font-size:0.76rem;">TẬP 2 · TRẠM CÁCH LY 502 (ĐÊM 6–9 · BÀI 4–6)</div>
          <div class="rpg-g-npcs">
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitTinh}" alt="Trần Tĩnh" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Trần Tĩnh <span class="tok-hz">陈静</span></div>
              <div style="font-size:0.71rem;color:#67e8f9;font-weight:700;">🧪 Y tá · Bàn Huyết Thanh</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Hướng dẫn pha ống Huyết Thanh 血清 cứu đồng đội bị cắn.</div>
            </div>
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitNhien}" alt="Tô Nhiên" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Tô Nhiên <span class="tok-hz">苏然</span></div>
              <div style="font-size:0.71rem;color:#67e8f9;font-weight:700;">🛡 Đàn chị gác cửa (T2 & T5)</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Chặn sát thương Zombie Rush Đêm 7–9 & canh Điện Thoại Đỏ Tập 5.</div>
            </div>
          </div>

          <div style="font-weight:800;color:#fbbf24;margin:10px 0 6px;font-size:0.76rem;">TẬP 3 · CĂN-TIN ĐÊM 108 (ĐÊM 10–13 · BÀI 7–9)</div>
          <div class="rpg-g-npcs">
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitVuong}" alt="Lão Vương" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Lão Vương <span class="tok-hz">老王</span></div>
              <div style="font-size:0.71rem;color:#fbbf24;font-weight:700;">🍳 Đầu bếp · Giữ Thẻ 307</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Nắm rõ Bếp Ga & giữ Thẻ Từ Phòng Máy Chủ 307.</div>
            </div>
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitDao}" alt="Lục Dao" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Lục Dao & 🐱 Mèo Đen <span class="tok-hz">陆瑶</span></div>
              <div style="font-size:0.71rem;color:#fbbf24;font-weight:700;">🐾 Báo động Quái Gầm Bàn</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Mèo Đen chạy tới đúng bàn inox có quái núp và xù lông rít!</div>
            </div>
          </div>

          <div style="font-weight:800;color:#93c5fd;margin:10px 0 6px;font-size:0.76rem;">TẬP 4 & 5 · MÁY CHỦ 307 & BẾN XE ĐÊM (ĐÊM 14–21 · BÀI 10–15)</div>
          <div class="rpg-g-npcs">
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitChuMinh}" alt="Chu Minh" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Chu Minh <span class="tok-hz">周明</span></div>
              <div style="font-size:0.71rem;color:#93c5fd;font-weight:700;">💻 Học trưởng IT (Tập 4)</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Vận hành CCTV 3 góc & đồng bộ giờ Máy Chủ 307.</div>
            </div>
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitCoVuong}" alt="Cô Vương" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Cô Vương <span class="tok-hz">王老师</span></div>
              <div style="font-size:0.71rem;color:#93c5fd;font-weight:700;">🔥 Chủ nhiệm KTX (Tập 4)</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Giữ mật mã mở Cổng Sau & hỗ trợ giữ ấm qua Bão Lạnh.</div>
            </div>
            <div class="rpg-g-npc-card">
              <img class="rpg-g-npc-pic" src="${ASSET_URLS.portraitTrieu}" alt="Lão Triệu" draggable="false">
              <div style="font-weight:800;color:#fef3c7;">Lão Triệu <span class="tok-hz">老赵</span></div>
              <div style="font-size:0.71rem;color:#fca5a5;font-weight:700;">🚌 Tài xế Xe Buýt Đêm (Tập 5)</div>
              <div style="font-size:0.72rem;color:#cbd5e1;line-height:1.4;">Cầm lái chuyến xe đêm phá vòng vây bình minh Đêm 21!</div>
            </div>
          </div>
        </div>`;
    }

    return `
      <div class="rpg-g-card rpg-g-threat" style="--g-i:0;">
        <span class="rpg-g-threat-ico">🩸</span>
        <div><strong>Tập 1 · Phòng 404 (Đ1–5):</strong> Tắt đèn + kéo rèm khi <em>Con Mắt Quét Stereo</em>; soi mắt thần không dịch Việt; dùng <strong>Bùa Đồng Tiền</strong> khi NPC Mê Mẩn & rọi <strong>[F]</strong> vào dấu <strong>[ ! ]</strong> đốt Bóng Đen.</div>
        <div><strong>🌫 Ngột Khí Rèm (Tập 1–4):</strong> Đóng rèm quá 5s sẽ tích Ngột Khí làm tụt Tỉnh táo & hao Pin nhanh (quá 28s bị cào kính). Hãy <strong>mở rèm</strong> lúc Mắt không quét để hồi nhẹ Tỉnh táo!</div>
      </div>
      <div class="rpg-g-card rpg-g-threat" style="--g-i:1;">
        <span class="rpg-g-threat-ico">🧪</span>
        <div><strong>Tập 2 · Trạm Cách Ly 502 (Đ6–9):</strong> Rọi <strong>[F] 2.2s</strong> hoặc bấm <strong>Bình Xịt Cồn</strong> đuổi <em>Crawler khe sàn</em>; pha sẵn 1 ống <strong>Huyết Thanh 血清</strong> tiêm cứu đồng đội bị cắn trong 45s; chặn <strong>Mưa Máu → Zombie Rush</strong> 3 câu ở Cửa 502.</div>
      </div>
      <div class="rpg-g-card rpg-g-threat" style="--g-i:2;">
        <span class="rpg-g-threat-ico">🐱</span>
        <div><strong>Tập 3 · Căn-tin Đêm 108 (Đ10–13):</strong> Chạy xé <strong>Lịch Máu</strong> nhảy sai ngày trong 18s; nghe chuông chạy tới <strong>Quầy Ma</strong> chọn đúng món + tiền <em>块</em>; theo chân <strong>Mèo Đen</strong> xù lông rọi <strong>[F] 2s</strong> xuống gầm bàn inox!</div>
      </div>
      <div class="rpg-g-card rpg-g-threat" style="--g-i:3;">
        <span class="rpg-g-threat-ico">📹</span>
        <div><strong>Tập 4 · Phòng Máy Chủ 307 (Đ14–17):</strong> Soi <strong>CCTV 3 góc</strong> rồi khóa <strong>Cửa Điện Từ Trái/Phải</strong> đúng 5s (nhớ mở để tiết kiệm Pin); đồng bộ giờ PC (<em>现在几点</em>); bật <strong>Máy Sưởi</strong> giữ Thân Nhiệt ❄️ &gt;35%.</div>
      </div>
      <div class="rpg-g-card rpg-g-threat" style="--g-i:4;border-left-color:#f59e0b;">
        <span class="rpg-g-threat-ico">🚌</span>
        <div><strong>Tập 5 · Bến Xe Đêm & Đại Boss (Đ18–21):</strong> Nghe <strong>Điện Thoại Đỏ</strong> phân biệt đồng đội/giả (11s); xách <strong>Can Xăng → Đầu Xe Buýt</strong> nạp ⛽ 100%; dùng <strong>Đèn Pha & Còi Hú</strong> và hoàn thành <strong>4 Ấn Viết Mù Đêm 21</strong> để phá vòng vây (+300 SC)!</div>
      </div>`;
  }

  function renderGuideDom() {
    const layer = document.getElementById('rpg-guide-layer');
    if (!layer) return;
    if (!state.guideOpen) {
      layer.className = 'rpg-overlay-layer rpg-guide-layer';
      layer.innerHTML = '';
      return;
    }
    const wasOpen = layer.classList.contains('is-open');
    const tab = state.guideTab || 'learn';
    const tabs = [
      { id: 'learn', icon: '📚', label: 'Học Ở Đâu?' },
      { id: 'play', icon: '🎮', label: 'Cách Chơi' },
      { id: 'chars', icon: '🧑‍🤝‍🧑', label: 'Nhân Vật' },
      { id: 'threats', icon: '🩸', label: 'Mối Đe Dọa' },
    ];
    layer.className = `rpg-overlay-layer rpg-guide-layer active${wasOpen ? ' is-mounted is-open' : ''}`;
    layer.innerHTML = `
      <div class="rpg-modal-card rpg-guide-card">
        <div class="rpg-guide-lamp" aria-hidden="true"></div>
        <div class="rpg-guide-head">
          <div>
            <div class="rpg-modal-kicker" style="margin-bottom:3px;">📖 HỒ SƠ MẬT KÝ TÚC XÁ · FULL HSK 1</div>
            <h3 class="rpg-guide-title">Sổ Tay Sinh Tồn 404</h3>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="rpg-guide-stamp" aria-hidden="true">MẬT · PHÒNG 404</span>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-guide">Đóng [Esc]</button>
          </div>
        </div>
        <div class="rpg-guide-tabs">
          ${tabs.map((t) => `<button type="button" class="rpg-guide-tab ${t.id === tab ? 'active' : ''}" data-rpg-guide-tab="${t.id}">${t.icon} ${t.label}</button>`).join('')}
        </div>
        <div class="rpg-guide-body">
          ${renderGuideBodyHtml(tab)}
        </div>
      </div>`;
    if (!wasOpen) triggerOverlayEnter(layer);
  }

  function getNightPreviewWords(nightObj) {
    if (!nightObj) return [];
    const pool = getLessonWords((state.story && state.story.hskLevel) || 1, nightObj.lessonNums || [1]);
    const want = Array.isArray(nightObj.previewChars) ? nightObj.previewChars : [];
    const byWord = new Map();
    pool.forEach((w) => { if (!byWord.has(w.word)) byWord.set(w.word, w); });
    const out = [];
    const used = new Set();
    want.forEach((ch) => {
      if (byWord.has(ch) && !used.has(ch)) {
        out.push(byWord.get(ch));
        used.add(ch);
      }
    });
    for (let i = 0; i < pool.length && out.length < 6; i++) {
      if (!used.has(pool[i].word)) {
        out.push(pool[i]);
        used.add(pool[i].word);
      }
    }
    return out.slice(0, 6);
  }

  function buildRoadmapParts(saved) {
    const maxUnlocked = saved ? saved.maxUnlockedNight : 0;
    const currentIdx = saved ? Math.min(saved.currentNight || 0, maxUnlocked) : 0;
    const starsMap = (saved && saved.starsByNight) || {};
    const roadmap = (storyCache && storyCache.roadmap && Array.isArray(storyCache.roadmap.tiers))
      ? storyCache.roadmap
      : null;

    if (!roadmap) {
      return { tabsHtml: '', sliderIdx: 0, tabCount: 3, chaptersHtml: '<div class="rpg-modal-desc">Đang tải bản đồ lộ trình…</div>', previewNode: null };
    }

    const activeTierIdx = Math.max(0, roadmap.tiers.findIndex((t) => t.id === state.roadmapTierId));
    const activeTier = roadmap.tiers[activeTierIdx] || roadmap.tiers[0];
    state.roadmapTierId = activeTier.id;

    const tabsHtml = roadmap.tiers.map((t) => `
      <button type="button" class="rpg-tier-tab ${t.id === activeTier.id ? 'active' : ''}" data-rpg-tier="${esc(t.id)}">
        <span class="rpg-tier-tab-lbl">${esc(t.label)}</span>
        <span class="rpg-tier-tab-sub">${esc(t.subtitle || '')}</span>
      </button>
    `).join('');

    const chaptersDesc = (activeTier.chapters || []).slice();
    let previewNode = null;
    let globalNodeIdx = 0;

    const chaptersHtml = chaptersDesc.map((ch, chIdx) => {
      const isPlayableCh = ch.status === 'playable';
      const nodes = Array.isArray(ch.nodes) ? ch.nodes : [];
      const padTop = 64;
      const stepY = 108;
      const padBottom = 60;
      const trackH = padTop + Math.max(0, nodes.length - 1) * stepY + padBottom;

      const pts = nodes.map((node, i) => {
        const xPct = Math.round((50 + Math.sin(i * 1.15) * 24) * 10) / 10;
        const yPx = padTop + i * stepY;
        const xSvg = (xPct / 100) * 600;
        const nightNum = Number(node.night) || (i + 1);
        const nightIdx = Math.max(0, nightNum - 1);
        const unlocked = isPlayableCh && nightIdx <= maxUnlocked;
        const stars = isPlayableCh ? (starsMap[String(nightNum)] || 0) : 0;
        const isDone = isPlayableCh && (stars > 0 || nightIdx < maxUnlocked);
        const isCurrent = isPlayableCh && nightIdx === currentIdx;
        const isSelected = Boolean(state.selectedMapNode && state.selectedMapNode.id === node.id);
        if (isSelected && unlocked) previewNode = { node, chTitle: ch.title, nightIdx, nightNum, stars };
        return { node, i, orderIdx: globalNodeIdx++, xPct, yPx, xSvg, nightIdx, nightNum, unlocked, stars, isDone, isCurrent, isSelected };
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

      const gradId = `rpg-road-grad-${activeTier.id}-${chIdx}`;
      const svgHtml = `
        <svg class="rpg-smap-svg" viewBox="0 0 600 ${trackH}" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="${gradId}" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stop-color="#f59e0b" />
              <stop offset="55%" stop-color="#ef4444" />
              <stop offset="100%" stop-color="#b91c1c" />
            </linearGradient>
          </defs>
          ${baseSegs.map((d) => `<path d="${d}" fill="none" stroke="rgba(12,16,32,0.88)" stroke-width="16" stroke-linecap="round" />`).join('')}
          ${baseSegs.map((d) => `<path d="${d}" fill="none" stroke="rgba(148,163,184,0.26)" stroke-width="4.5" stroke-dasharray="8 8" stroke-linecap="round" />`).join('')}
          ${glowSegs.map((d) => `<path d="${d}" fill="none" stroke="rgba(220,38,38,0.40)" stroke-width="13" stroke-linecap="round" />`).join('')}
          ${glowSegs.map((d) => `<path d="${d}" fill="none" stroke="url(#${gradId})" stroke-width="4.8" stroke-linecap="round" />`).join('')}
          ${glowSegs.map((d) => `<path class="rpg-smap-flow" d="${d}" fill="none" stroke="rgba(254,240,138,0.78)" stroke-width="2.6" stroke-linecap="round" />`).join('')}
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
          <div class="rpg-smap-node-wrap" style="left:${p.xPct}%;top:${p.yPx}px;--node-i:${Math.min(p.i, 8)};">
            <button type="button" class="${medCls}" ${clickAttr} title="${esc(p.node.label + ' · ' + p.node.title)}">
              ${p.node.isBoss ? '<span class="rpg-boss-orbit" aria-hidden="true"></span>' : ''}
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

      const unlockedInCh = isPlayableCh ? pts.filter((p) => p.unlocked).length : 0;
      const earnedTotal = isPlayableCh ? pts.reduce((acc, p) => acc + (p.stars || 0), 0) : 0;
      const maxStars = nodes.length * 3;
      const pillText = isPlayableCh
        ? `🌙 MỞ ${unlockedInCh}/${nodes.length}`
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

    return { tabsHtml, sliderIdx: activeTierIdx, tabCount: roadmap.tiers.length || 3, chaptersHtml, previewNode };
  }

  function renderDossierInnerHtml(previewNode) {
    if (!previewNode) return '';
    const pn = previewNode.node;
    const nightObj = state.story && state.story.nights ? state.story.nights[previewNode.nightIdx] : null;
    const words = getNightPreviewWords(nightObj);
    const starsStr = [1, 2, 3].map((st) => (st <= previewNode.stars ? '★' : '☆')).join(' ');
    const tags = (pn.unlockTags || []).map((tg) => `<span class="rpg-smap-tag">${esc(tg)}</span>`).join('');
    const warnNote = nightObj && nightObj.bossSeal
      ? `Boss Phong Ấn Viết Mù: ${nightObj.bossSeal.sealCount || 3} chữ Hán không khuôn mẫu (chốt ấn cuối: ${nightObj.bossSeal.finalChar || '门'}).`
      : (nightObj && nightObj.unlockTag ? nightObj.unlockTag : 'Đọc kỹ Quy Tắc [R] và cảnh giác tiếng gõ cửa sau 00:00.');

    return `
      <div class="rpg-dossier-head">
        <div>
          <div class="rpg-dossier-kicker">${esc(previewNode.chTitle || 'HỒ SƠ ĐÊM')} · ${esc(pn.label)} · ${esc(pn.lesson || '')}${pn.isBoss ? ' · 🧧 BOSS' : ''}</div>
          <h3 class="rpg-dossier-title">${esc(pn.title)}</h3>
        </div>
        <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-map-preview" title="Đóng [Esc]" style="padding:5px 10px;">✕</button>
      </div>
      <div class="rpg-dossier-stars">
        <span class="lbl">Thành tích cao nhất</span>
        <span>${starsStr}</span>
      </div>
      ${tags ? `<div class="rpg-smap-tags">${tags}</div>` : ''}
      <div>
        <div class="rpg-dossier-sec-lbl">Từ vựng trọng tâm của Đêm</div>
        <div class="rpg-dossier-chars">
          ${words.map((w) => `
            <div class="rpg-dossier-char" title="${esc(w.word + ' (' + (w.pinyin || '') + ') — ' + (w.vi || ''))}">
              <span class="hz">${esc(w.word)}</span>
              <span class="py">${esc(w.pinyin || '')}</span>
              <span class="vi">${esc(w.vi || '')}</span>
            </div>`).join('')}
        </div>
      </div>
      <div class="rpg-dossier-warn">
        <strong>⚠ Lưu ý Đêm này:</strong> ${esc(warnNote)}
      </div>
      <button type="button" class="rpg-dossier-launch" data-rpg-start-night="${previewNode.nightIdx}">
        ▶ BƯỚC VÀO ${esc(pn.label.toUpperCase())}
      </button>`;
  }

  function startNpcTypewriter(fullText) {
    clearNpcTypewriter();
    const el = document.getElementById('rpg-npc-vi-line');
    const hint = document.getElementById('rpg-npc-type-hint');
    if (!el || !state.npcCtx) return;
    if (state.npcCtx.typedDone) {
      el.textContent = fullText;
      if (hint) hint.style.display = 'none';
      return;
    }
    el.textContent = '';
    const npc = state.npcCtx.npc;
    const voiceProfile = (npc && npc.voiceProfile) || 'minh';
    const isDistorted = Boolean(
      npc && (
        npc.exhausted ||
        state.infectedNpcId === npc.id ||
        (state.tranceEvent && state.tranceEvent.npcId === npc.id)
      )
    );
    let pos = 0;
    npcTypeInterval = setInterval(() => {
      if (!state.open || state.overlay !== 'npc' || !state.npcCtx) { clearNpcTypewriter(); return; }
      pos += 1;
      const ch = fullText.charAt(pos - 1);
      if (pos % 2 === 1 && ch && !/\s|[.,!?…·()「」]/.test(ch)) {
        Sfx.playVoiceBlip(voiceProfile, isDistorted);
      }
      const node = document.getElementById('rpg-npc-vi-line');
      if (node) node.textContent = fullText.slice(0, pos);
      if (pos >= fullText.length) {
        state.npcCtx.typedDone = true;
        const h = document.getElementById('rpg-npc-type-hint');
        if (h) h.style.display = 'none';
        clearNpcTypewriter();
      }
    }, 31); // ~32 chars/sec
  }

  function completeNpcTypewriterNow() {
    if (!state.npcCtx || state.npcCtx.typedDone) return false;
    clearNpcTypewriter();
    state.npcCtx.typedDone = true;
    const node = document.getElementById('rpg-npc-vi-line');
    if (node) {
      const fullVi = (state.npcCtx.line && state.npcCtx.line.vi)
        || (state.npcCtx.npc && state.npcCtx.npc.def && state.npcCtx.npc.def.vi)
        || '';
      node.textContent = fullVi;
    }
    const h = document.getElementById('rpg-npc-type-hint');
    if (h) h.style.display = 'none';
    return true;
  }

  function triggerOverlayEnter(layer) {
    openModalAnimated(layer);
  }

  function renderOverlayDom() {
    const layer = document.getElementById('rpg-overlay-layer');
    if (!layer) return;
    const night = curNight();
    const epCfg = curEpisodeConfig();
    const totalNights = (state.story && state.story.nights && state.story.nights.length) || 21;

    if (state.phase === 'cutscene') { layer.className = 'rpg-overlay-layer'; layer.innerHTML = ''; return; }

    if (state.phase === 'nightIntro' && night) {
      const cleanTitle = String(night.title || '').replace(/^Đêm\s+\d+\s*[:·-]\s*/i, '').trim();
      layer.className = 'rpg-overlay-layer active is-mounted is-open rpg-night-curtain';
      layer.innerHTML = `
        <div class="rpg-curtain-inner">
          <div class="rpg-curtain-kicker">血月宿舍 · ${esc(epCfg.title.toUpperCase())} · ${esc(night.subtitle || '')}</div>
          <h2 class="rpg-curtain-title">ĐÊM ${night.night}/${totalNights} · ${esc(cleanTitle || night.title)}</h2>
          <div class="rpg-curtain-sub">${night.unlockTag ? esc(night.unlockTag) : 'Chuẩn bị bước vào màn đêm…'}</div>
          <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="skip-night-intro" style="margin-top:8px;">Bỏ qua [Space / Click] →</button>
        </div>`;
      return;
    }

    if (state.phase === 'title') {
      const saved = loadProgress();
      const parts = buildRoadmapParts(saved);
      const existingFull = layer.querySelector('.rpg-title-full');
      const unseenDot = !isGuideSeen() ? '<span id="rpg-guide-dot" class="rpg-guide-dot" aria-hidden="true"></span>' : '';
      const progKey = `${saved ? saved.maxUnlockedNight : 0}:${saved ? saved.currentNight : 0}:${saved && saved.starsByNight ? Object.values(saved.starsByNight).join(',') : ''}`;

      if (existingFull) {
        const scrollEl = existingFull.querySelector('.rpg-roadmap-scroll');
        const innerEl = existingFull.querySelector('.rpg-roadmap-inner');
        const prevScroll = scrollEl ? scrollEl.scrollTop : 0;
        const prevTier = existingFull.dataset.tier || '';
        const prevProgKey = existingFull.dataset.progKey || '';
        const needFullRebuild = prevTier !== state.roadmapTierId || prevProgKey !== progKey;

        if (needFullRebuild) {
          const tabsBar = existingFull.querySelector('.rpg-tier-tabs-bar');
          if (tabsBar) {
            tabsBar.style.setProperty('--tier-idx', String(parts.sliderIdx));
            tabsBar.innerHTML = `<span class="rpg-tier-slider" aria-hidden="true"></span>${parts.tabsHtml}`;
          }
          if (innerEl) {
            innerEl.innerHTML = parts.chaptersHtml;
            if (scrollEl) scrollEl.scrollTop = prevTier === state.roadmapTierId ? prevScroll : 0;
          }
          existingFull.dataset.tier = state.roadmapTierId;
          existingFull.dataset.progKey = progKey;
        } else if (innerEl) {
          // Same HSK tier & progress: toggle .is-selected IN PLACE — zero DOM rebuild, zero node flicker!
          const selId = state.selectedMapNode ? state.selectedMapNode.id : '';
          innerEl.querySelectorAll('.rpg-smap-medallion.is-selected, .rpg-smap-card.is-selected').forEach((el) => {
            if (el.dataset.rpgMapSelect !== selId) el.classList.remove('is-selected');
          });
          if (selId) {
            const safeSel = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(selId) : selId.replace(/"/g, '\\"');
            innerEl.querySelectorAll(`[data-rpg-map-select="${safeSel}"]`).forEach((el) => {
              el.classList.add('is-selected');
            });
          }
        }
        existingFull.classList.toggle('has-dossier', Boolean(parts.previewNode));

        const drawer = existingFull.querySelector('.rpg-dossier-drawer');
        if (drawer) {
          if (parts.previewNode) {
            drawer.innerHTML = renderDossierInnerHtml(parts.previewNode);
            drawer.classList.add('is-open');
            drawer.classList.remove('is-whip-in');
            drawer.style.filter = '';
            void drawer.offsetWidth;
            drawer.classList.add('is-whip-in');
            if (drawer._whipTimer) clearTimeout(drawer._whipTimer);
            drawer._whipTimer = setTimeout(() => {
              drawer.classList.remove('is-whip-in');
              drawer.style.filter = 'none';
              drawer._whipTimer = null;
            }, 310);
            drawer.querySelectorAll('.rpg-dossier-chip, .rpg-dossier-word').forEach((chip, ci) => {
              chip.style.setProperty('--chip-i', String(Math.min(ci, 10)));
            });
          } else {
            drawer.classList.remove('is-open', 'is-whip-in');
            drawer.style.filter = 'none';
          }
        }
        return;
      }

      layer.className = 'rpg-overlay-layer active rpg-title-backdrop';
      layer.innerHTML = `
        <div class="rpg-title-full ${parts.previewNode ? 'has-dossier' : ''}" data-tier="${esc(state.roadmapTierId)}" data-prog-key="${esc(progKey)}">
          <canvas id="rpg-title-bg-canvas" aria-hidden="true"></canvas>

          <header class="rpg-title-topbar">
            <div class="rpg-topbar-brand">
              <h1 class="rpg-title-calli">${esc(state.story.titleZh)}</h1>
              <span class="rpg-topbar-sub">SINH TỒN KÝ TÚC XÁ · LỘ TRÌNH HSK</span>
            </div>

            <div class="rpg-tier-tabs-bar" style="--tier-idx:${parts.sliderIdx};">
              <span class="rpg-tier-slider" aria-hidden="true"></span>
              ${parts.tabsHtml}
            </div>

            <div class="rpg-topbar-actions">
              <span class="rpg-break-pill" id="rpg-title-break-pill" title="Hẹn giờ nghỉ (đồng bộ từ trang chủ)" style="display:none;">⏳ 00:00</span>
              ${saved ? `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="continue-game">▶ Tiếp tục (Đêm ${saved.currentNight + 1})</button>` : ''}
              <button type="button" class="rpg-guide-btn" data-rpg-action="open-guide">📖 Sổ Tay 404${unseenDot}</button>
              <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="new-game">↺ Chơi mới</button>
              ${isDevAccount() ? `<button type="button" class="rpg-dev-trigger ${state.devPanelOpen ? 'active' : ''}" data-rpg-dev-action="toggle-panel">[DEV]</button>` : ''}
              <button type="button" class="rpg-home-btn" data-rpg-action="exit-home">← Về trang chủ</button>
            </div>
          </header>

          <div class="rpg-roadmap-stage">
            <div class="rpg-roadmap-scroll">
              <div class="rpg-roadmap-inner">
                ${parts.chaptersHtml}
              </div>
            </div>
          </div>

          <aside class="rpg-dossier-drawer ${parts.previewNode ? 'is-open' : ''}" aria-label="Hồ sơ đêm đã chọn">
            ${renderDossierInnerHtml(parts.previewNode)}
          </aside>

          <div class="rpg-title-footer-bar">
            <span>WASD / Click đi vòng né vật cản · Chuột soi Đèn pin [F] · Q WeChat · E Kho · R Quy Tắc · Esc Đóng / Về trang chủ</span>
          </div>
        </div>`;
      resizeTitleBgCanvas();
      syncBreakPillDom();
      triggerOverlayEnter(layer);
      return;
    }

    const renderNightRewardBox = () => {
      const rw = state.lastNightReward;
      if (!rw) return '';
      if (rw.skippedByDev) {
        return `<div class="rpg-reward-box is-dev-skip"><span class="rpg-reward-main">⚙ Đã bỏ qua thưởng SC &amp; Mực xu (dùng nút Qua đêm ngay [DEV])</span></div>`;
      }
      const mainLabel = rw.isBoss
        ? `+${rw.sc} SC · +${rw.inkCoins} Mực xu · Thưởng Phòng Boss`
        : `+${rw.sc} SC · +${rw.inkCoins} Mực xu`;
      const epBadge = rw.episodeBonusSc > 0
        ? `<div class="rpg-reward-ep-badge">🏆 +${rw.episodeBonusSc} SC · Hoàn thành trọn vẹn Tập ${rw.episodeId}!</div>`
        : '';
      return `
        <div class="rpg-reward-box">
          <div class="rpg-reward-kicker">PHẦN THƯỞNG ĐỒNG BỘ VỀ TÀI KHOẢN</div>
          <div class="rpg-reward-main"><span class="rpg-reward-sc">✦ ${esc(mainLabel)}</span></div>
          ${epBadge}
        </div>`;
    };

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
          <h3 class="rpg-modal-title">Sống sót qua Đêm ${night.night}/${totalNights}!</h3>
          <div class="rpg-dawn-stars">
            <span id="rpg-dawn-star-1" class="rpg-dawn-star">★</span>
            <span id="rpg-dawn-star-2" class="rpg-dawn-star">★</span>
            <span id="rpg-dawn-star-3" class="rpg-dawn-star">★</span>
          </div>
          <p id="rpg-dawn-stats" class="rpg-modal-desc">Cửa ${Math.round(state.doorHp)}% · Chính xác ${state.lastNightAcc}% · Pin ${Math.round(state.battery)}% · Đói ${Math.round(state.hunger)}%.</p>
          ${renderNightRewardBox()}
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
          <div class="rpg-modal-kicker">🎉 ĐẠI THÔNG QUAN HSK 1 · ${esc(epCfg.title.toUpperCase())}</div>
          <h3 class="rpg-modal-title">Phong Ấn Trăng Máu Hoàn Toàn Thành Công!</h3>
          <div class="rpg-dawn-stars">
            <span id="rpg-dawn-star-1" class="rpg-dawn-star">★</span>
            <span id="rpg-dawn-star-2" class="rpg-dawn-star">★</span>
            <span id="rpg-dawn-star-3" class="rpg-dawn-star">★</span>
          </div>
          <p class="rpg-modal-desc">Bạn cùng các đồng đội đã sống sót trọn vẹn <strong>${totalNights} Đêm · 5 Tập (300 từ vựng HSK 1 Bài 1–15)</strong> và hoàn thành Đại Trận Phong Ấn 4 Ấn cuối cùng tại Cổng Sau!</p>
          ${renderNightRewardBox()}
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
          <div class="rpg-modal-kicker">💀 GAME OVER · ${esc(epCfg.title.toUpperCase())} THẤT THỦ</div>
          <h3 class="rpg-modal-title">${epCfg.isOutdoor ? 'Vòng Vây Cổng Sau Đã Vỡ!' : 'Quái Vật Đã Xông Vào Phòng!'}</h3>
          <p class="rpg-modal-desc">${esc(state.gameOverReason || `${epCfg.doorName} đã vỡ toang trong đêm Trăng Máu.`)}</p>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="retry-night">↻ Chơi lại Đêm ${night.night}</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="to-title">🗺 Về Bản Đồ</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close">Thoát</button>
          </div>
        </div>`;
      triggerOverlayEnter(layer);
      return;
    }

    if (!state.overlay) { layer.className = 'rpg-overlay-layer'; layer.innerHTML = ''; layer.dataset.ovName = ''; return; }
    const sameOverlayOpen = layer.dataset.ovName === state.overlay && layer.classList.contains('is-open');
    layer.dataset.ovName = state.overlay;
    layer.className = `rpg-overlay-layer active${sameOverlayOpen ? ' is-mounted is-open' : ''}`;

    if (state.overlay === 'serumBench' && state.serumCtx && state.serumCtx.q) {
      const q = state.serumCtx.q;
      const fbHtml = state.serumCtx.feedback ? `<div class="rpg-feedback ${state.serumCtx.feedback.type || ''}">${esc(state.serumCtx.feedback.text)}</div>` : '';
      layer.innerHTML = `
        <div class="rpg-modal-card">
          ${fbHtml}
          <div class="rpg-modal-kicker">🧪 BÀN PHA HUYẾT THANH · TRẠM CÁCH LY 502</div>
          <div class="rpg-quiz-target">Chọn đúng lọ thuốc mang nghĩa: <strong>"${esc(q.target.vi)}"</strong></div>
          <div class="rpg-quiz-options">${q.options.map((o) => `
            <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
              <span class="tok-hz">${esc(o.word)}</span>
              <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
            </button>`).join('')}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'calendarFix' && state.calendarAnomaly) {
      const ca = state.calendarAnomaly;
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">📅 LỊCH MÁU SAI LỆCH · XÉ & CHỌN NGÀY THẬT</div>
          <div class="rpg-feedback err">Tờ lịch trên tường vừa nhảy thành: <strong class="tok-hz">${esc(ca.fake.zh)}</strong> (${esc(ca.fake.vi)})!</div>
          <div class="rpg-quiz-target">Chọn đúng ngày thật hôm nay (đối chiếu Quy Tắc [R]):</div>
          <div class="rpg-quiz-options">${ca.options.map((o) => `
            <button type="button" class="rpg-opt-btn" data-rpg-cal-pick="${esc(o.zh)}">
              <span class="tok-hz">${esc(o.zh)}</span>
              <span class="rpg-opt-sub tok-py">${esc(o.py)}</span>
            </button>`).join('')}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'ghostCounter' && state.ghostOrder) {
      const go = state.ghostOrder;
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">🛎 QUẦY GIAO DỊCH MA · CĂN-TIN 108</div>
          <div class="rpg-knock-box">
            <div class="rpg-knock-speaker"><span>Khách bóng đen ngoài ô chia cơm</span></div>
            <div class="rpg-knock-zh">${esc(go.order.zh)}</div>
            <div class="rpg-knock-py tok-py">${esc(go.order.py)}</div>
          </div>
          <div class="rpg-quiz-target" style="margin-top:10px;">Chọn đúng <strong>Món + Số tiền (块)</strong> để xuất cơm (trúng nhận tiếp tế):</div>
          <div class="rpg-quiz-options">${go.order.options.map((opt) => `
            <button type="button" class="rpg-opt-btn" data-rpg-counter-pick="${esc(opt)}">
              <span>${esc(opt)}</span>
            </button>`).join('')}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'cctv') {
      const camIdx = state.cctvCam || 0;
      const cams = [
        { id: 0, vi: 'CAM 01 · Hành lang TRÁI', tagZh: '左边', zh: '左边走廊' },
        { id: 1, vi: 'CAM 02 · Hành lang PHẢI', tagZh: '右边', zh: '右边走廊' },
        { id: 2, vi: 'CAM 03 · Sảnh Trước', tagZh: '前边', zh: '前边大厅' },
      ];
      const ct = state.corridorThreat;
      const seenLeft = ct && ct.side === 'left';
      const seenRight = ct && ct.side === 'right';
      const hasAlert = (camIdx === 0 && seenLeft) || (camIdx === 1 && seenRight);
      const pct = ct ? Math.min(100, Math.round(ct.dist * 100)) : 0;
      const statusTxt = hasAlert
        ? `⚠ PHÁT HIỆN BÓNG ĐEN TIẾN SÁT CỬA (${pct}%) — KHÓA NGAY CỬA ĐIỆN TỪ ${camIdx === 0 ? 'TRÁI' : 'PHẢI'} 5 GIÂY!`
        : '✓ KHU VỰC YÊN TĨNH · KHÔNG CÓ CHUYỂN ĐỘNG BẤT THƯỜNG';
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">📹 HỆ THỐNG GIÁM SÁT CCTV · PHÒNG MÁY CHỦ 307</div>
          <div class="rpg-cctv-tabs">${cams.map((c) => `
            <button type="button" class="rpg-btn ${camIdx === c.id ? 'rpg-btn-primary' : 'rpg-btn-ghost'}" data-rpg-cctv-cam="${c.id}">${esc(c.vi)} (<span class="tok-hz">${esc(c.tagZh)}</span>)</button>
          `).join('')}</div>
          <div class="rpg-cctv-screen ${hasAlert ? 'is-alert' : ''}">
            <div>[REC ●] ${esc(cams[camIdx].vi)} (<span class="tok-hz">${esc(cams[camIdx].tagZh)}</span>) · <span class="tok-hz">${esc(cams[camIdx].zh)}</span></div>
            <div style="font-size:0.9rem;font-weight:700;">${esc(statusTxt)}</div>
            <div style="font-size:0.74rem;opacity:0.85;">Trạng thái Cửa Điện Từ: TRÁI [${state.emDoorLeft ? 'ĐANG KHÓA -3.5%/s Pin' : 'Mở'}] · PHẢI [${state.emDoorRight ? 'ĐANG KHÓA -3.5%/s Pin' : 'Mở'}]</div>
          </div>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn ${state.emDoorLeft ? 'rpg-btn-primary' : 'rpg-btn-safe'}" data-rpg-action="toggle-em-left">${state.emDoorLeft ? '🔓 Mở Cửa TRÁI' : '🔒 Khóa Cửa TRÁI'}</button>
            <button type="button" class="rpg-btn ${state.emDoorRight ? 'rpg-btn-primary' : 'rpg-btn-safe'}" data-rpg-action="toggle-em-right">${state.emDoorRight ? '🔓 Mở Cửa PHẢI' : '🔒 Khóa Cửa PHẢI'}</button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button>
          </div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'clockSync' && state.clockSyncPending) {
      const task = state.clockSyncPending.task;
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">💻 ĐỒNG BỘ GIỜ MÁY CHỦ 307 · 现在几点?</div>
          <div class="rpg-feedback err">Đồng hồ hệ thống báo: <strong>${esc(task.time)}</strong> — Chọn đúng cách nói giờ tiếng Trung trước khi khóa từ bung!</div>
          <div class="rpg-quiz-options">${task.options.map((opt) => `
            <button type="button" class="rpg-opt-btn" data-rpg-clock-pick="${esc(opt)}">
              <span class="tok-hz">${esc(opt)}</span>
            </button>`).join('')}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'phoneCall' && state.phoneCallData) {
      const pc = state.phoneCallData;
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">☎ ĐƯỜNG DÂY CỨU HỘ ĐỎ · BỐT GÁC CỔNG SAU</div>
          <div class="rpg-knock-box">
            <div class="rpg-knock-speaker"><span>Đầu dây bên kia: <strong>${esc(pc.caller)}</strong></span></div>
            <div class="rpg-knock-zh">${esc(pc.zh)}</div>
            <div class="rpg-knock-py tok-py">${esc(pc.py)}</div>
          </div>
          <div class="rpg-quiz-target" style="margin-top:10px;">Đọc kỹ nội dung tiếng Trung: đây là <strong>đồng đội thật</strong> hay <strong>giọng giả dụ mở cổng</strong>?</div>
          <div class="rpg-btn-row">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-phone-dec="confirm">✓ Xác nhận đồng đội (+15% Tỉnh táo)</button>
            <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-phone-dec="hangup">☎ Dập máy ngay (Giọng giả!)</button>
          </div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'fuelQuiz' && state.fuelQuizCtx && state.fuelQuizCtx.q) {
      const q = state.fuelQuizCtx.q;
      const fbHtml = state.fuelQuizCtx.feedback ? `<div class="rpg-feedback ${state.fuelQuizCtx.feedback.type || ''}">${esc(state.fuelQuizCtx.feedback.text)}</div>` : '';
      layer.innerHTML = `
        <div class="rpg-modal-card">
          ${fbHtml}
          <div class="rpg-modal-kicker">⛽ NẠP NHIÊN LIỆU XE BUÝT ĐÊM (${Math.round(state.busFuel)}% → ${Math.min(100, Math.round(state.busFuel) + 25)}%)</div>
          <div class="rpg-quiz-target">Chọn chữ Hán mang nghĩa: <strong>"${esc(q.target.vi)}"</strong></div>
          <div class="rpg-quiz-options">${q.options.map((o) => `
            <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
              <span class="tok-hz">${esc(o.word)}</span>
              <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
            </button>`).join('')}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'guardBoard') {
      const hlReady = state.headlightsCd <= 0 && state.battery >= 18;
      const hornReady = state.hornCd <= 0;
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">💡 BẢNG CÔNG TẮC BỐT GÁC CỔNG SAU</div>
          <div class="rpg-modal-desc">Điều khiển Đèn Bốt Bảo Vệ, Đèn Pha Cao Áp & Còi Hú của Xe Buýt Đêm để bảo vệ sân và cổng sắt.</div>
          <div class="rpg-btn-row" style="flex-direction:column;">
            <button type="button" class="rpg-btn ${state.roomLightOn && !state.blackoutActive ? 'rpg-btn-ghost' : 'rpg-btn-amber'}" data-rpg-action="ep5-booth-light" ${state.blackoutActive || state.battery <= 0 ? 'disabled' : ''}>
              ${state.blackoutActive ? '⚡ Đèn Bốt Bảo Vệ (Đang cúp điện)' : (state.roomLightOn ? '🌑 Tắt Đèn Bốt Bảo Vệ' : '💡 Bật Đèn Bốt Bảo Vệ')}
            </button>
            <button type="button" class="rpg-btn rpg-btn-amber" data-rpg-action="ep5-headlights" ${hlReady ? '' : 'disabled'}>
              ${state.headlightsCd > 0 ? `💡 Đèn Pha Cao Áp (hồi ${Math.ceil(state.headlightsCd)}s)` : '💡 Bật Đèn Pha Cao Áp 4s (-18% Pin · Thiêu sạch Bóng Đen)'}
            </button>
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="ep5-horn" ${hornReady ? '' : 'disabled'}>
              ${state.hornCd > 0 ? `📯 Còi Hú Xe Buýt (hồi ${Math.ceil(state.hornCd)}s)` : '📯 Bấm Còi Hú Xe Buýt (Giảm áp lực cổng · +12% HP Cổng)'}
            </button>
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button>
          </div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'pause') {
      const bgmPct = Math.round(Sfx.getBgmVolume() * 100);
      const sfxPct = Math.round(Sfx.getSfxVolume() * 100);
      const br = state.brightness || 'normal';
      const epCfg = curEpisodeConfig();
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-pause-card">
          <div class="rpg-modal-kicker">⏸ TẠM DỪNG · TẬP ${epCfg.id} (${esc(epCfg.title)})</div>
          <h3 class="rpg-modal-title">Đêm ${night.night}/${totalNights} · ${esc(formatGameClock(state.timeSec))}</h3>
          <label class="rpg-vol-row">
            <span>🎵 Nhạc nền (BGM): <strong id="rpg-bgm-val">${bgmPct}%</strong></span>
            <input type="range" id="rpg-bgm-slider" min="0" max="100" value="${bgmPct}">
          </label>
          <label class="rpg-vol-row">
            <span>🔊 Hiệu ứng (SFX): <strong id="rpg-sfx-val">${sfxPct}%</strong></span>
            <input type="range" id="rpg-sfx-slider" min="0" max="100" value="${sfxPct}">
          </label>
          <div class="rpg-vol-row">
            <span>💡 Độ sáng phòng</span>
            <div class="rpg-seg-row">
              <button type="button" class="rpg-seg-btn ${br === 'normal' ? 'active' : ''}" data-rpg-brightness="normal">Chuẩn</button>
              <button type="button" class="rpg-seg-btn ${br === 'bright' ? 'active' : ''}" data-rpg-brightness="bright">Sáng hơn</button>
              <button type="button" class="rpg-seg-btn ${br === 'brighter' ? 'active' : ''}" data-rpg-brightness="brighter">Rất sáng</button>
            </div>
          </div>
          <div class="rpg-btn-row" style="flex-direction:column;">
            <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="resume-pause">▶ Tiếp tục chơi [Esc]</button>
            <button type="button" class="rpg-btn rpg-guide-btn" data-rpg-action="open-guide">📖 Sổ Tay 404 (Hướng dẫn)</button>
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
              <div class="rpg-inv-name">${f.icon} <strong>${esc(f.name)}</strong> <span class="rpg-zh-tok"><span class="tok-hz">${esc(f.zh)}</span><span class="tok-py">${esc(f.py)}</span></span> <span class="rpg-inv-qty">×${qty}</span></div>
              <div class="rpg-inv-desc">${esc(f.desc)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${fid === 'noodle'
                ? `<button type="button" class="rpg-btn rpg-btn-safe" data-rpg-fridge-take="noodle" ${qty <= 0 ? 'disabled' : ''}>Lấy nấu (+38% · +15% Tỉnh)</button>
                   <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-fridge-raw="noodle" ${qty <= 0 ? 'disabled' : ''}>Ăn sống (+14%)</button>`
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
      const hasChain = curEpisodeId() === 1 && state.nightIdx >= 3;
      const chainDesc = hasChain
        ? ` Dây Xích An Toàn: <strong style="color:${state.chainIntact ? '#4ade80' : '#f87171'};">${state.chainIntact ? 'Nguyên vẹn (đỡ 1 đòn)' : 'Đã đứt!'}</strong>`
        : '';
      layer.innerHTML = `
        <div class="rpg-modal-card">
          <div class="rpg-modal-kicker">🚪 ${esc(epCfg.doorName.toUpperCase())} (${epCfg.isOutdoor ? 'NGOÀI CỔNG ĐANG IM ẮNG' : 'HÀNH LANG ĐANG IM ẮNG'})</div>
          <p class="rpg-modal-desc">Tỉnh táo / Không khí hiện tại: <strong>${Math.round(state.air)}%</strong> (Dưới 35% sẽ sinh ảo giác & gọi Bóng Đen nhanh hơn). Độ bền ${esc(epCfg.doorName)}: <strong>${Math.round(state.doorHp)}%</strong>.${chainDesc}</p>
          <div class="rpg-btn-row">
            ${epCfg.allowVent ? '<button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="start-vent">🌬 Hé cửa thông gió 6 giây</button>' : ''}
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="start-repair">🔧 Gia cố ${esc(epCfg.doorName)} (+18% HP)</button>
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
            <img src="${npc.portraitUrl}" alt="${esc(npc.name)}" class="rpg-npc-portrait is-tremble" draggable="false" style="border-color:#ef4444;filter:contrast(1.15) saturate(0.75);">
            <div class="rpg-knock-box" style="flex:1;min-width:0;border-color:rgba(239,68,68,0.45);">
              <div class="rpg-knock-speaker">
                <span><strong>${esc(npc.name)}</strong> (${esc(npc.zhName)}) đang bị Trăng Máu thôi miên!</span>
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
      const need = curBossSealCount();
      const pips = Array.from({ length: need }, (_, i) => `<span class="rpg-talisman-pip ${i < state.talismanCount ? 'lit' : ''}">🧧 Bùa ${i + 1}</span>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-modal-danger">
          <div class="rpg-modal-kicker">🖋 ${esc(epCfg.inkstoneName.toUpperCase())} · ${esc(epCfg.title.toUpperCase())}</div>
          <h3 class="rpg-modal-title">Tiến độ đại trận phong ấn: ${state.talismanCount}/${need} lá bùa</h3>
          <div class="rpg-talisman-pips">${pips}</div>
          <p class="rpg-modal-desc">Hoàn thành các sự kiện sinh tồn của ${esc(epCfg.shortName)} (đẩy lùi quái, giải cơ chế phòng, cứu/học nhanh cùng đồng đội) để tích đủ <strong>${need}/${need} lá bùa</strong>.<br>Khi đủ <strong>${need}/${need}</strong> (hoặc tới pha chốt cuối đêm), quay lại <strong>${esc(epCfg.inkstoneSpot)}</strong> kích hoạt đại trận viết phong ấn Boss!</p>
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
          <ul class="rpg-rules-list">${(night.rules || []).map((r) => formatRuleLine(r)).filter(Boolean).map((line) => `<li>${line}</li>`).join('')}</ul>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Hạ tờ giấy [R / Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    if (state.overlay === 'wechat') {
      const grpName = epCfg.wechatGroup || '404 宿舍群 · Nhóm Ký Túc Xá 404';
      const msgsHtml = state.wechatFeed.length
        ? state.wechatFeed.map((m, idx) => {
            const rawText = m.text || '';
            const zhVal = m.zh || m.cn || m.hanzi || '';
            const pyVal = m.py || m.pinyin || '';
            const viVal = m.vi || m.vn || m.meaning || '';
            let bodyHtml = '';
            if (rawText) {
              bodyHtml = renderRichText(rawText);
            } else if (zhVal || viVal) {
              bodyHtml = `${zhVal ? `<span class="tok-hz">${esc(zhVal)}</span>` : ''}${pyVal && state.showPinyin ? ` <span class="tok-py">(${esc(pyVal)})</span>` : ''}${viVal ? `<div style="margin-top:3px;">${esc(viVal)}</div>` : ''}`;
            } else {
              bodyHtml = '<em>(Tín hiệu nhiễu — không có nội dung)</em>';
            }
            return `
            <div class="rpg-wc-msg" style="--stagger:${Math.min(idx, 8)};">
              <div class="rpg-wc-meta"><strong>${esc(m.sender || 'Đồng đội')}</strong><span>${esc(m.time || '')}</span></div>
              <div class="rpg-wc-bubble">${bodyHtml}</div>
            </div>`;
          }).join('')
        : `<div class="rpg-wc-empty">Chưa có tin nhắn mới trong nhóm ${esc(grpName)}…</div>`;
      const typingHtml = state.wechatTyping
        ? '<div class="rpg-wc-typing" aria-label="Đang nhập tin nhắn"><span></span><span></span><span></span></div>'
        : '';

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-phone-card">
          <div class="rpg-phone-head">
            <span>💬 ${esc(grpName)}</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Cất máy [Q / Esc]</button>
          </div>
          <div class="rpg-wc-feed">${msgsHtml}${typingHtml}</div>
          <div class="rpg-wc-tip">Di chuột lên từ tiếng Trung in đậm để xem nhanh nghĩa & Pinyin (HSK 1).</div>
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
        : '<div class="rpg-wc-empty">Kho đồ đang trống. Hãy lục tủ đồ / thùng tiếp tế hoặc đón người thật!</div>';

      layer.innerHTML = `
        <div class="rpg-modal-card rpg-inv-card">
          <div class="rpg-phone-head" style="color:#fde68a;border-color:#443752;">
            <span>🎒 Kho Đồ · ${esc(epCfg.shortName)}</span>
            <button type="button" class="rpg-hud-btn" data-rpg-action="close-overlay">✕ Đóng [E]</button>
          </div>
          <div class="rpg-inv-grid">${listHtml}</div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    // ---- 100% NEUTRAL PEEPHOLE (peephole-shadow.webp + NO VIETNAMESE TRANSLATION + ZERO TTS!) ----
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
              <img src="${ASSET_URLS.peepShadow}" alt="Quan sát ngoài cửa" class="rpg-peephole-img" draggable="false">
            </div>
            <span class="rpg-peephole-tag">${esc(epCfg.doorInspectTag || '👁 LỖ MẮT THẦN · Có người ngoài cửa')}</span>
          </div>
          <div class="rpg-knock-box">
            <div class="rpg-knock-speaker">
              <span>Tiếng nói vọng qua ${esc(epCfg.doorName.toLowerCase())}:</span>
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
      const ratio = clamp(ctxQuiz.timeLeft / ctxQuiz.maxTime, 0, 1);
      const isUrg = ctxQuiz.timeLeft <= 4;
      const fbHtml = ctxQuiz.feedback ? `<div class="rpg-feedback ${ctxQuiz.feedback.type || ''}">${esc(ctxQuiz.feedback.text)}</div>` : '';
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span class="tok-hz">${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      layer.innerHTML = `
        <div class="rpg-modal-card rpg-syslock-card ${isUrg ? 'is-urgent' : ''}">
          <span class="rpg-lock-brk tl" aria-hidden="true"></span>
          <span class="rpg-lock-brk tr" aria-hidden="true"></span>
          <span class="rpg-lock-brk bl" aria-hidden="true"></span>
          <span class="rpg-lock-brk br" aria-hidden="true"></span>
          <div class="rpg-syslock-head">
            <span>⚠ SYSTEM LOCK · KHÓA CHẶN CỬA (${ctxQuiz.qIdx + 1}/${ctxQuiz.queue.length})</span>
            <strong id="rpg-syslock-sec" class="rpg-syslock-sec">${ctxQuiz.timeLeft.toFixed(1)}s</strong>
          </div>
          <div class="rpg-syslock-track"><div id="rpg-syslock-bar" class="rpg-syslock-bar ${isUrg ? 'urgent' : ''}" style="transform:scaleX(${ratio.toFixed(4)})"></div></div>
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
        : `🔧 Gia cố ${epCfg.doorName} (${ctxQuiz.qIdx + 1}/${ctxQuiz.queue.length})`;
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
          <div class="rpg-quiz-target">Chọn chữ Hán có nghĩa: <strong>"${esc(q.target.vi)}"</strong> <span class="rpg-quiz-pen">(Sai: -${state.nightIdx >= 2 ? 18 : 15}% Pin)</span></div>
          <div class="rpg-quiz-options">${opts}</div>
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Để sau [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    // ---- NPC DIALOG WITH PORTRAIT TREMBLE & 32 CHARS/SEC TYPEWRITER (ZERO TTS!) ----
    if (state.overlay === 'npc' && state.npcCtx) {
      const { npc, mode, q, feedback, typedDone } = state.npcCtx;
      const dlg = getNpcDialogue(npc);
      state.npcCtx.line = dlg;
      const isDangerNow = npc.exhausted || Boolean(state.activeEvent && state.activeEvent.type === 'slam') || Boolean(state.tranceEvent) || Boolean(state.bloodTriggered || state.timeSec >= MIDNIGHT_SEC);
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
            <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="npc-comfort" ${(npc.exhausted || (npc.comfortCd || 0) > 0) ? 'disabled' : ''}>
              ${(npc.comfortCd || 0) > 0 ? `🧠 Trấn an (chờ ${Math.ceil(npc.comfortCd)}s)` : '🧠 Trò chuyện trấn an (+16% Tỉnh táo)'}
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
        <div class="rpg-modal-card rpg-npc-card" data-rpg-npc-card="1">
          <div class="rpg-npc-dialog-head">
            <img src="${npc.portraitUrl}" alt="${esc(npc.name)}" class="rpg-npc-portrait ${isDangerNow ? 'is-tremble' : ''}" draggable="false">
            <div class="rpg-knock-box" style="flex:1;min-width:0;">
              <div class="rpg-knock-speaker">
                <span><strong>${esc(npc.name)}</strong> (${esc(npc.zhName)}) · Đói: <strong>${Math.round(npc.hunger)}%</strong>${npc.exhausted ? ' (⚠ Kiệt sức!)' : ''}</span>
              </div>
              <div class="rpg-knock-zh">${esc(dlg.zh)}</div>
              <div class="rpg-knock-py tok-py">${esc(dlg.py)}</div>
              <div id="rpg-npc-vi-line" class="rpg-knock-vi">${typedDone ? esc(dlg.vi) : ''}</div>
              ${!typedDone ? '<div id="rpg-npc-type-hint" class="rpg-type-hint">Click / Space để hiện hết câu</div>' : ''}
            </div>
          </div>
          ${fbHtml}
          ${bodyHtml}
          <div class="rpg-btn-row"><button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close-overlay">Đóng [Esc]</button></div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      startNpcTypewriter(dlg.vi || '');
      return;
    }

    if (state.overlay === 'boss' && state.bossCtx) {
      const bctx = state.bossCtx;
      const item = bctx.queue[bctx.idx] || bctx.queue[0];
      const ratio = clamp(bctx.timeLeft / bctx.maxTime, 0, 1);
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
            <div class="rpg-boss-track"><div id="rpg-boss-bar" class="rpg-boss-bar ${isUrgent ? 'urgent' : ''}" style="transform:scaleX(${ratio.toFixed(4)})"></div></div>
            <span id="rpg-boss-sec" class="rpg-boss-sec ${isUrgent ? 'urgent' : ''}">${Math.max(0, bctx.timeLeft).toFixed(1)}s</span>
          </div>
          <div class="rpg-seal-wrap">
            <div class="rpg-seal-stage">
              <div id="rpg-boss-writer" class="rpg-seal-box"></div>
              <canvas id="rpg-boss-fx" class="rpg-boss-fx-canvas" width="222" height="222"></canvas>
              <div id="rpg-boss-stamp" class="rpg-boss-stamp" aria-hidden="true"><span class="rpg-boss-stamp-mark">封</span></div>
            </div>
            <div class="rpg-seal-info">
              <div class="rpg-boss-meaning-box">
                <div class="rpg-boss-meaning-lbl">Viết chữ Hán tương ứng lên tờ bùa chu sa</div>
                <div class="rpg-boss-meaning-vi">${esc(item.vi)}</div>
                <div class="rpg-boss-meaning-py tok-py">${esc(item.pinyin)}</div>
              </div>
              <div id="rpg-boss-note" class="rpg-boss-note ${bctx.mistakeOk ? 'ok' : ''}">${esc(bctx.mistakeMsg || 'Sai nét: -6% HP cửa · Hết 30s: -22% HP cửa')}</div>
              <div class="rpg-btn-row">
                <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="boss-reset">↺ Xóa nét viết lại</button>
                <button type="button" id="rpg-boss-hint-btn" class="rpg-btn rpg-btn-amber" data-rpg-action="boss-hint" ${hintDisabled ? 'disabled' : ''}>${hintTxt}</button>
              </div>
            </div>
          </div>
        </div>`;
      if (!sameOverlayOpen) triggerOverlayEnter(layer);
      return;
    }

    // Safety guard: if an overlay context expired/became null (e.g. Ep5 phoneCall timed out), clear ghost overlay cleanly so Esc/input never locks!
    if (state.overlay) {
      state.overlay = null;
      state.overlayClosing = false;
      layer.className = 'rpg-overlay-layer';
      layer.innerHTML = '';
      delete layer.dataset.openOverlay;
    }
  }

  // ============================================================
  // 14. PORTAL EXIT HELPER & INPUT / CLICK HANDLERS
  // ============================================================
  function requestExitToHome() {
    if (!state.open) return;
    Sfx.switchClick();
    if (window.MoyunRPGPortal && typeof window.MoyunRPGPortal.exitToHome === 'function') {
      window.MoyunRPGPortal.exitToHome(() => close());
    } else {
      close();
    }
  }

  function handleInput(e) {
    if (e.target && e.target.id === 'rpg-bgm-slider') {
      const val = Number(e.target.value) / 100;
      Sfx.setBgmVolume(val);
      const lbl = document.getElementById('rpg-bgm-val');
      if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
      saveProgress(state.nightIdx, state.nightIdx);
      updateHudDom();
    } else if (e.target && e.target.id === 'rpg-sfx-slider') {
      const val = Number(e.target.value) / 100;
      Sfx.setSfxVolume(val);
      const lbl = document.getElementById('rpg-sfx-val');
      if (lbl) lbl.textContent = `${Math.round(val * 100)}%`;
      saveProgress(state.nightIdx, state.nightIdx);
      updateHudDom();
    } else if (e.target && e.target.id === 'rpg-dev-skip-intro' && isDevAccount()) {
      try { localStorage.setItem(DEV_SKIP_INTRO_KEY, e.target.checked ? '1' : '0'); } catch (_) {}
    } else if (e.target && e.target.id === 'rpg-dev-show-polys' && isDevAccount()) {
      state.devShowHoverPolys = Boolean(e.target.checked);
      updateProjectedHtmlLabels();
    }
  }

  function handleClick(e) {
    const breakBtn = e.target.closest('[data-rpg-break-action]');
    if (breakBtn) {
      handleRpgBreakAction(breakBtn.dataset.rpgBreakAction);
      return;
    }
    if (state.breakModalOpen) return;

    // 1st click inside NPC dialog card while typewriter is still running -> finish full sentence immediately!
    if (state.overlay === 'npc' && state.npcCtx && !state.npcCtx.typedDone && e.target.closest('[data-rpg-npc-card]')) {
      completeNpcTypewriterNow();
      return;
    }

    const optBtn = e.target.closest('[data-rpg-opt]');
    if (optBtn) { handleOptionPick(optBtn.dataset.rpgOpt, optBtn); return; }
    const calBtn = e.target.closest('[data-rpg-cal-pick]');
    if (calBtn && state.calendarAnomaly) {
      const picked = calBtn.dataset.rpgCalPick;
      const isOk = picked === state.calendarAnomaly.real.zh;
      if (isOk) {
        state.calendarAnomaly = null;
        state.air = Math.min(100, state.air + 12);
        Sfx.calendarTear(); Sfx.ok();
        startEventBreather();
        if (isBossNight()) addBossTalisman('xé chỉnh Lịch Máu');
        spawnFloatText('📅 Đã xé lịch giả! +12% Tỉnh táo', '#86efac');
        showToast('✓ Đã xé tờ lịch giả và chỉnh đúng ngày thật!', 'ok', 3400);
        closeOverlay();
      } else {
        Sfx.wrong();
        state.air = Math.max(0, state.air - 14);
        addTrauma(0.4);
        showToast('✕ Sai ngày thật rồi! (-14% Tỉnh táo) Xem lại Quy Tắc [R]!', 'err', 3400);
      }
      updateHudDom();
      return;
    }
    const cntBtn = e.target.closest('[data-rpg-counter-pick]');
    if (cntBtn && state.ghostOrder) {
      const picked = cntBtn.dataset.rpgCounterPick;
      const isOk = picked === state.ghostOrder.order.correct;
      state.ghostOrder = null;
      if (isOk) {
        state.air = Math.min(100, state.air + 10);
        state.fridgeStock.baozi = (state.fridgeStock.baozi || 0) + 1;
        state.inventory.push('battery');
        Sfx.ok(); Sfx.pickup();
        startEventBreather();
        if (isBossNight()) addBossTalisman('giao dịch Quầy Ma thành công');
        spawnFloatText('🛎 +1 Pin · +1 Bánh Bao', '#fde047');
        showToast('✓ Xuất cơm đúng yêu cầu! Khách ma để lại 1 Pin dự phòng & 1 Bánh bao.', 'ok', 3800);
      } else {
        state.doorHp = Math.max(0, state.doorHp - 20);
        state.air = Math.max(0, state.air - 18);
        Sfx.doorBang(1.1); addTrauma(0.6);
        startEventBreather();
        showToast('💀 Đưa nhầm món/tiền tại Quầy Ma! (-20% Cửa Cuốn, -18% Tỉnh táo)', 'err', 4400);
        if (state.doorHp <= 0) { triggerGameOver('Khách Ma tại Quầy Cơm đập sập Cửa Cuốn 108!'); return; }
      }
      closeOverlay();
      updateHudDom();
      return;
    }
    const camBtn = e.target.closest('[data-rpg-cctv-cam]');
    if (camBtn) {
      state.cctvCam = Number(camBtn.dataset.rpgCctvCam) || 0;
      Sfx.cctvSwitch();
      renderOverlayDom();
      return;
    }
    const clkBtn = e.target.closest('[data-rpg-clock-pick]');
    if (clkBtn && state.clockSyncPending) {
      const picked = clkBtn.dataset.rpgClockPick;
      const isOk = picked === state.clockSyncPending.task.zh;
      state.clockSyncPending = null;
      if (isOk) {
        Sfx.ok();
        state.air = Math.min(100, state.air + 10);
        startEventBreather();
        if (isBossNight()) addBossTalisman('đồng bộ đồng hồ Máy Chủ 307');
        spawnFloatText('💻 Đồng bộ chuẩn!', '#86efac');
        showToast('✓ Đồng bộ giờ Máy Chủ 307 thành công! Khóa Điện Từ giữ vững.', 'ok', 3400);
      } else {
        Sfx.wrong(); Sfx.zap();
        state.emDoorLeft = false; state.emDoorRight = false;
        state.battery = Math.max(0, state.battery - 14);
        addTrauma(0.45);
        showToast('⚡ Sai giờ hệ thống! Cả 2 Cửa Điện Từ bật mở & hao -14% Pin!', 'err', 4000);
      }
      closeOverlay();
      updateHudDom();
      return;
    }
    const phBtn = e.target.closest('[data-rpg-phone-dec]');
    if (phBtn && state.phoneCallData) {
      const dec = phBtn.dataset.rpgPhoneDec;
      const isFake = Boolean(state.phoneCallData.isFake);
      const isCorrect = (dec === 'confirm' && !isFake) || (dec === 'hangup' && isFake);
      const reason = state.phoneCallData.reason || '';
      state.phoneCallActive = false;
      state.phoneCallData = null;
      Sfx.phoneRingStop();
      if (isCorrect) {
        state.air = Math.min(100, state.air + 15);
        Sfx.ok();
        startEventBreather();
        if (isBossNight()) addBossTalisman('xử lý chuẩn Điện Thoại Đỏ');
        spawnFloatText('☎ Chuẩn xác! +15% Tỉnh táo', '#86efac');
        showToast(`✓ Xử lý chuẩn xác! ${reason}`, 'ok', 4200);
      } else {
        state.doorHp = Math.max(0, state.doorHp - 25);
        state.air = Math.max(0, state.air - 14);
        Sfx.doorBang(1.2); addTrauma(0.62);
        startEventBreather();
        showToast(`💀 Xử lý sai cuộc gọi! (-25% Cổng Sắt) ${reason}`, 'err', 4800);
        if (state.doorHp <= 0) { triggerGameOver('Mắc bẫy cuộc gọi giả — bầy quái tràn qua Cổng Sau!'); return; }
      }
      closeOverlay();
      updateHudDom();
      return;
    }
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
    const guideTabBtn = e.target.closest('[data-rpg-guide-tab]');
    if (guideTabBtn) {
      const tab = guideTabBtn.dataset.rpgGuideTab;
      if (tab && tab !== state.guideTab) {
        state.guideTab = tab;
        Sfx.paperRustle();
        renderGuideDom();
      }
      return;
    }
    const brightBtn = e.target.closest('[data-rpg-brightness]');
    if (brightBtn) {
      const val = brightBtn.dataset.rpgBrightness;
      if (val === 'normal' || val === 'bright' || val === 'brighter') {
        state.brightness = val;
        Sfx.switchClick();
        saveProgress(state.nightIdx, state.nightIdx);
        renderOverlayDom();
      }
      return;
    }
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
      showToast('🔒 Sắp mở khóa trong bản cập nhật HSK tiếp theo!', '', 2800);
      return;
    }
    const lockedBtn = e.target.closest('[data-rpg-locked-night]');
    if (lockedBtn) {
      Sfx.wrong();
      showToast('🔒 Hãy vượt qua các đêm trước để mở khóa chặng này!', '', 2600);
      return;
    }
    const mapNodeBtn = e.target.closest('[data-rpg-map-select]');
    if (mapNodeBtn) {
      const nodeId = mapNodeBtn.dataset.rpgMapSelect;
      const nightIdx = Number(mapNodeBtn.dataset.rpgNightIdx);
      Sfx.paperRustle();
      spawnRoadmapNodeBurst(mapNodeBtn);
      state.selectedMapNode = { id: nodeId, nightIdx };
      renderOverlayDom();
      return;
    }
    const startNightBtn = e.target.closest('[data-rpg-start-night]');
    if (startNightBtn) {
      const targetIdx = Number(startNightBtn.dataset.rpgStartNight);
      Sfx.switchClick();
      runNightWarpTransition(() => continueSavedGame(targetIdx), targetIdx, false);
      return;
    }

    const devJumpBtn = e.target.closest('[data-rpg-dev-jump]');
    if (devJumpBtn && isDevAccount()) {
      const nIdx = Number(devJumpBtn.dataset.rpgDevJump);
      if (Number.isFinite(nIdx) && nIdx >= 0 && nIdx < state.story.nights.length) {
        runNightWarpTransition(() => {
          beginNight(nIdx, true);
          renderDevPanel();
        }, nIdx, true);
      }
      return;
    }
    const devActBtn = e.target.closest('[data-rpg-dev-action]');
    if (devActBtn && isDevAccount()) {
      handleDevAction(devActBtn.dataset.rpgDevAction);
      return;
    }

    const actBtn = e.target.closest('[data-rpg-action]');
    if (!actBtn) return;
    const act = actBtn.dataset.rpgAction;

    if (act === 'close' || act === 'exit-home') requestExitToHome();
    else if (act === 'open-guide') openGuideOverlay();
    else if (act === 'close-guide') closeGuideOverlay();
    else if (act === 'guide-go-home') { closeGuideOverlay(true); requestExitToHome(); }
    else if (act === 'skip-cutscene' || act === 'to-title') showTitleScreen();
    else if (act === 'skip-night-intro') enterPlayFromIntro();
    else if (act === 'close-map-preview') { state.selectedMapNode = null; Sfx.switchClick(); renderOverlayDom(); }
    else if (act === 'continue-game') runNightWarpTransition(() => continueSavedGame(null), null, false);
    else if (act === 'new-game') {
      const saved = loadProgress();
      if (saved && saved.maxUnlockedNight > 0 && !window.confirm('Bắt đầu chơi mới từ Đêm 1? (Các đêm đã mở khóa vẫn được giữ)')) return;
      startNewGame();
    } else if (act === 'close-overlay') closeOverlay();
    else if (act === 'open-pause') togglePauseMenu(true);
    else if (act === 'resume-pause') togglePauseMenu(false);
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
        renderOverlayDom();
      }
    } else if (act === 'npc-comfort' && state.npcCtx) {
      const npc = state.npcCtx.npc;
      if (!npc.exhausted && (npc.comfortCd || 0) <= 0) {
        npc.comfortCd = 35;
        state.air = Math.min(100, state.air + 16);
        Sfx.ok();
        spawnFloatText('🧠 +16% Tỉnh táo', '#93c5fd');
        npcSay(npc.id, '别怕，我们都在这里，一起撑到天亮！(Đừng sợ, cùng nhau trụ tới sáng!)', 4200);
        renderOverlayDom();
        updateHudDom();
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
        renderOverlayDom();
      }
    } else if (act === 'npc-hint' && state.npcCtx) {
      state.npcCtx.mode = 'hint';
      renderOverlayDom();
    } else if (act === 'npc-help' && state.npcCtx && !state.npcCtx.npc.exhausted && state.npcCtx.npc.helpCd <= 0) {
      const picked = pickQuizWords(1);
      if (picked.length) { state.npcCtx.mode = 'quiz'; state.npcCtx.q = buildVocabQuestion(picked[0]); renderOverlayDom(); }
    } else if (act === 'toggle-speed') {
      state.timeScale = state.timeScale === 1 ? 2 : (state.timeScale === 2 ? 4 : 1);
      updateHudDom();
      if (state.devPanelOpen) renderDevPanel();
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
    else if (act === 'toggle-em-left') {
      if (state.battery > 0 && !state.blackoutActive) {
        state.emDoorLeft = !state.emDoorLeft;
        Sfx.emDoorToggle(state.emDoorLeft);
        renderOverlayDom(); updateHudDom();
      }
    } else if (act === 'toggle-em-right') {
      if (state.battery > 0 && !state.blackoutActive) {
        state.emDoorRight = !state.emDoorRight;
        Sfx.emDoorToggle(state.emDoorRight);
        renderOverlayDom(); updateHudDom();
      }
    } else if (act === 'ep5-booth-light') {
      if (state.battery <= 0) { showToast('⚡ Pin 0%!', 'err', 2400); return; }
      if (state.blackoutActive) { showToast('⚡ Đèn bốt bảo vệ đã tắt vì cúp điện! Gạt Cầu dao tường phải!', 'err', 3000); return; }
      Sfx.switchClick();
      state.roomLightOn = !state.roomLightOn;
      showToast(state.roomLightOn ? '💡 Đã bật đèn bốt bảo vệ' : '🌑 Đã tắt đèn bốt bảo vệ', '', 2200);
      renderOverlayDom(); updateHudDom();
    } else if (act === 'ep5-headlights') {
      if (state.headlightsCd <= 0 && state.battery >= 18) {
        state.battery = Math.max(0, state.battery - 18);
        state.headlightsTimer = 4.0;
        state.headlightsCd = 20.0;
        state.shadowLurker = null;
        Sfx.headlightsFlash();
        spawnFloatText('💡 Đèn Pha Cao Áp (4s)!', '#fef08a');
        showToast('💡 Đã bật Đèn Pha Cao Áp Xe Buýt 4 giây — thiêu sạch mọi Bóng Đen ngoài sân!', 'ok', 3600);
        closeOverlay(); updateHudDom();
      }
    } else if (act === 'ep5-horn') {
      if (state.hornCd <= 0) {
        state.hornCd = 25.0;
        state.doorHp = Math.min(100, state.doorHp + 12);
        Sfx.busHorn();
        addTrauma(0.32);
        spawnFloatText('📯 Còi Hú! +12% Cổng', '#86efac');
        showToast('📯 Tiếng Còi Hú Xe Buýt làm bầy quái dạt ra khỏi Cổng Sắt (+12% HP Cổng)!', 'ok', 3600);
        closeOverlay(); updateHudDom();
      }
    }
    else if (act === 'next-night') runNightWarpTransition(() => beginNight(state.nightIdx + 1), state.nightIdx + 1, false);
    else if (act === 'retry-night') beginNight(state.nightIdx);
    else if (act === 'boss-reset') {
      if (state.overlay === 'boss' && state.bossCtx && !state.bossCtx.advancing) {
        Sfx.switchClick();
        mountBossWriter();
      }
    } else if (act === 'boss-hint') {
      if (state.overlay === 'boss' && state.bossCtx) triggerBossHintFlash();
    } else if (act === 'boss-fallback') {
      if (state.overlay === 'boss' && state.bossCtx) completeCurrentBossSeal();
    }
  }

  // ============================================================
  // 15. DEV TEST MENU (LOCKED STRICTLY TO DEV ACCOUNTS ONLY)
  // ============================================================
  function isDevAccount() {
    return Boolean(window.__moyunBridge && typeof window.__moyunBridge.isDev === 'function' && window.__moyunBridge.isDev());
  }

  function isDevSkipIntro() {
    if (!isDevAccount()) return false;
    try { return localStorage.getItem(DEV_SKIP_INTRO_KEY) === '1'; } catch (_) { return false; }
  }

  function renderDevPanel() {
    if (!isDevAccount()) return;
    const panel = document.getElementById('rpg-dev-panel');
    if (!panel) return;
    panel.classList.toggle('is-open', Boolean(state.devPanelOpen));
    document.querySelectorAll('.rpg-dev-trigger').forEach((b) => b.classList.toggle('active', Boolean(state.devPanelOpen)));
    if (!state.devPanelOpen) { panel.innerHTML = ''; return; }

    const nights = (state.story && state.story.nights) || [];
    const inspectIdx = state.phase === 'title' && state.selectedMapNode
      ? state.selectedMapNode.nightIdx
      : state.nightIdx;
    const nObj = nights[inspectIdx] || nights[0];
    const epId = getEpisodeIdForNightIdx(inspectIdx);
    const epCfg = EPISODE_CONFIGS[epId] || EPISODE_CONFIGS[1];
    const lessonNums = (nObj && nObj.lessonNums) || [1];
    const loadedWords = state.phase === 'play' && state.tonightWords.length
      ? state.tonightWords
      : getLessonWords((state.story && state.story.hskLevel) || 1, lessonNums);
    const sample5 = loadedWords.slice(0, 5).map((w) => w.word).join(' · ') || '—';
    const lessonLbl = lessonNums.length > 1
      ? `Bài ${lessonNums[0]}–${lessonNums[lessonNums.length - 1]}`
      : `Bài ${lessonNums[0]}`;
    const ast = Sfx.getStatus();
    const gaugeTxt = epId === 2
      ? `🧪${state.serumCount}/1`
      : (epId === 3 ? `📅${state.calendarAnomaly ? 'SAI' : 'OK'}` : (epId === 4 ? `❄️${Math.round(state.bodyTemp)}%` : (epId === 5 ? `⛽${Math.round(state.busFuel)}%` : `⛓${state.chainIntact ? 'OK' : '—'}`)));

    // 5-row x 21-night quick-jump grid (1 row per Episode)
    const epRows = [1, 2, 3, 4, 5].map((eid) => {
      const cfg = EPISODE_CONFIGS[eid];
      const btns = cfg.nightIndices.map((idx) => {
        const n = nights[idx];
        if (!n) return '';
        const isB = Boolean(n.bossSeal);
        const isCur = idx === state.nightIdx && state.phase === 'play';
        return `<button type="button" class="rpg-dev-btn ${isB ? 'is-boss' : ''} ${isCur ? 'is-cur' : ''}" data-rpg-dev-jump="${idx}">Đ${n.night}</button>`;
      }).join('');
      return `<div class="rpg-dev-ep-row"><span class="rpg-dev-ep-lbl">T${eid}</span><div class="rpg-dev-ep-btns">${btns}</div></div>`;
    }).join('');

    // Episode-adaptive Hot Events
    let epEventsHtml = '';
    if (epId === 1) {
      epEventsHtml = `
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="ev-linhao">🧑 Lâm Hạo</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-sweep">👁 Trăng quét</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-trance">🌀 Mê Mẩn</button>`;
    } else if (epId === 2) {
      epEventsHtml = `
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-crawler">🪳 Crawler Khe</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-rush">🩸 Mưa/Rush</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-bite">💉 NPC Bị Cắn</button>`;
    } else if (epId === 3) {
      epEventsHtml = `
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-calendar">📅 Lịch Máu</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-counter">🛎 Quầy Ma</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-table-lurker">🐾 Quái Gầm Bàn</button>`;
    } else if (epId === 4) {
      epEventsHtml = `
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-corridor">📹 Quái CCTV</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-clocksync">💻 Lệch Giờ PC</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-coldrain">❄️ Mưa Lạnh</button>`;
    } else {
      epEventsHtml = `
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-phone-real">☎ ĐT Đồng Đội</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-phone-fake">☎ ĐT Giả</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="ev-fuel50">⛽ +50% Xăng</button>`;
    }

    panel.innerHTML = `
      <div class="rpg-dev-head">
        <span class="rpg-dev-title">🛠 DEV MENU [F9] · TẬP ${epId}</span>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="toggle-panel">✕</button>
      </div>
      <div class="rpg-dev-inspector">
        <strong>Tập ${epId} (${esc(epCfg.shortName)}) · Đêm ${nObj ? nObj.night : 1}/${nights.length || 21}</strong> · ${esc(lessonLbl)} · <strong>${loadedWords.length} từ</strong> (<span class="tok-hz">${esc(sample5)}</span>)<br>
        Audio: <strong>${esc(ast.ctxState)}</strong> · BGM: <strong>${esc(ast.bgmTrack)}</strong> · Mutex: <strong>${isMajorEventActive() ? 'BUSY' : 'FREE'}</strong> · ${gaugeTxt}
      </div>
      <div class="rpg-dev-sec">Nhảy nhanh 5 Tập · 21 Đêm (viền đỏ = Boss)</div>
      <div class="rpg-dev-ep-list">${epRows}</div>
      <div class="rpg-dev-grid">
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="unlock-all">🔓 Mở full 21 Đêm</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="win-night">🌅 Qua đêm ngay</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="reset-save">🗑 Reset Save</button>
      </div>
      <label class="rpg-dev-chk">
        <input type="checkbox" id="rpg-dev-skip-intro" ${isDevSkipIntro() ? 'checked' : ''}>
        <span>Bỏ qua Intro 10s khi mở game</span>
      </label>
      <label class="rpg-dev-chk">
        <input type="checkbox" id="rpg-dev-show-polys" ${state.devShowHoverPolys ? 'checked' : ''}>
        <span>Hiện toàn bộ khung hoverPoly</span>
      </label>
      <div class="rpg-dev-sec">Thời gian & Tốc độ</div>
      <div class="rpg-dev-grid">
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="time-2357">23:57</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="time-0200">02:00</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="time-0456">04:56</button>
        <button type="button" class="rpg-dev-btn ${state.timeScale === 10 ? 'is-on' : ''}" data-rpg-dev-action="toggle-x10">⏩ x10 ${state.timeScale === 10 ? 'ON' : 'OFF'}</button>
      </div>
      <div class="rpg-dev-sec">Gọi nóng Sự kiện · Tập ${epId}</div>
      <div class="rpg-dev-grid">
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-bloodmoon">🩸 Trăng Máu</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="ev-knock-real">🚪 Gõ (Thật)</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-knock-fake">👹 Gõ (Quái)</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-lurker">👤 Bóng Đen</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="ev-blackout">⚡ Cúp điện</button>
        ${epEventsHtml}
        <button type="button" class="rpg-dev-btn is-boss" data-rpg-dev-action="ev-boss">🧧 Boss Tập ${epId}</button>
      </div>
      <div class="rpg-dev-sec">Test Âm Thanh 1-Click</div>
      <div class="rpg-dev-grid">
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="aud-title">🎵 Title</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="aud-calm">🎵 Calm</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="aud-blood">🎵 Blood</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="aud-tension">🎵 Rush</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="aud-knock">🚪 Gõ</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="aud-bang">💥 Đập Cửa</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="aud-eye">👁 Stereo</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="aud-voice">🗣 Thoại</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="aud-voice-dist">👻 Méo</button>
      </div>
      <div class="rpg-dev-sec">Chỉ số & Kho đồ</div>
      <div class="rpg-dev-grid">
        <button type="button" class="rpg-dev-btn ${state.devGodMode ? 'is-on' : ''}" data-rpg-dev-action="toggle-god">🛡 Bất tử: ${state.devGodMode ? 'ON' : 'OFF'}</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="stat-full">Full 100%</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="stat-bat2">Pin 2%</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="stat-hun15">Đói 15%</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="stat-hp20">Cửa 20%</button>
        <button type="button" class="rpg-dev-btn is-warn" data-rpg-dev-action="stat-air15">Khí 15%</button>
        <button type="button" class="rpg-dev-btn" data-rpg-dev-action="full-inv">🎒 Full Kho</button>
      </div>`;
  }

  function handleDevAction(act) {
    if (!isDevAccount()) return;
    Sfx.unlock();
    if (act === 'toggle-panel') {
      state.devPanelOpen = !state.devPanelOpen;
      renderDevPanel();
      return;
    }
    if (act === 'unlock-all') {
      const maxIdx = Math.max(0, ((state.story && state.story.nights && state.story.nights.length) || 21) - 1);
      saveProgress(maxIdx, state.nightIdx);
      showToast('🔓 [DEV] Đã mở khóa full 21 Đêm (5 Tập HSK 1)!', 'ok', 2800);
      if (state.phase === 'title') renderOverlayDom();
      renderDevPanel();
      return;
    }
    if (act === 'reset-save') {
      try { localStorage.removeItem(SAVE_KEY); } catch (_) {}
      showToast('🗑 [DEV] Đã xóa tiến trình lưu!', '', 2600);
      showTitleScreen();
      renderDevPanel();
      return;
    }
    if (act === 'toggle-god') {
      state.devGodMode = !state.devGodMode;
      if (state.devGodMode) { state.doorHp = Math.max(10, state.doorHp); state.battery = Math.max(10, state.battery); state.batteryDeadTimer = 0; }
      updateHudDom();
      renderDevPanel();
      return;
    }
    if (act === 'toggle-x10') {
      state.timeScale = state.timeScale === 10 ? 1 : 10;
      updateHudDom();
      renderDevPanel();
      return;
    }
    // 1-Click Audio Test actions (work from ANY screen!)
    if (act === 'aud-title') { Sfx.playBgm('title', 0.8); renderDevPanel(); return; }
    if (act === 'aud-calm') { Sfx.playBgm('calm', 0.8); renderDevPanel(); return; }
    if (act === 'aud-blood') { Sfx.playBgm('bloodmoon', 0.8); renderDevPanel(); return; }
    if (act === 'aud-tension') { Sfx.playBgm('tension', 0.8); renderDevPanel(); return; }
    if (act === 'aud-knock') { Sfx.doorKnock(false); return; }
    if (act === 'aud-bang') { Sfx.doorBang(1.2); return; }
    if (act === 'aud-eye') {
      Sfx.eyeSweepStart();
      let step = 0;
      const tid = setInterval(() => {
        step += 1;
        Sfx.eyeSweepPan(-1 + (step / 20) * 2);
        if (step >= 20) { clearInterval(tid); Sfx.eyeSweepStop(); }
      }, 90);
      return;
    }
    if (act === 'aud-voice' || act === 'aud-voice-dist') {
      const npc = state.npcs[0];
      const prof = (npc && npc.voiceProfile) || 'minh';
      for (let i = 0; i < 6; i++) {
        setTimeout(() => Sfx.playVoiceBlip(prof, act === 'aud-voice-dist'), i * 75);
      }
      return;
    }

    // Gameplay-only DEV actions: auto-enter current night if currently on Title/Cutscene
    if (state.phase !== 'play') beginNight(state.nightIdx, true);
    state.eventBreatherSec = 0;
    const night = curNight();
    const epCfg = curEpisodeConfig();

    if (act === 'win-night') { finishNight({ isDevSkip: true }); }
    else if (act === 'time-2357') { state.timeSec = 95; state.preEclipseHush = false; state.bloodTriggered = false; state.bloodMoonBlend = 0; resetBloodMoonShockwave(false); state.bloodMoonAnimT = 0; state.eyelidOpen = 0; state.bloodMoonSeq.active = false; state.shockwaves = []; }
    else if (act === 'time-0200') { state.timeSec = 300; state.bloodTriggered = true; state.bloodMoonBlend = 1; resetBloodMoonShockwave(true); state.bloodMoonSeq.active = false; state.eclipseTimer = 6; state.bloodMoonAnimT = 1; state.eyelidOpen = 0.96; state.eclipseEyeFired = true; Sfx.playBgm('bloodmoon', 1.0); }
    else if (act === 'time-0456') { state.timeSec = 593; state.bloodTriggered = true; state.bloodMoonBlend = 1; resetBloodMoonShockwave(true); state.bloodMoonSeq.active = false; state.eclipseTimer = 6; state.bloodMoonAnimT = 1; state.eyelidOpen = 0.96; state.eclipseEyeFired = true; }
    else if (act === 'ev-bloodmoon') { state.timeSec = 100; state.activeEvent = null; state.eyeSweep.phase = 'idle'; state.bloodMoonBlend = 0; resetBloodMoonShockwave(false); startBloodMoonSequence(); }
    else if (act === 'ev-knock-real' || act === 'ev-knock-fake') {
      const wantZombie = act === 'ev-knock-fake';
      const list = (night && night.knocks) || [];
      const picked = list.find((k) => Boolean(k.isZombie) === wantZombie) || list[0];
      if (picked) {
        state.activeEvent = { type: 'knock', knock: picked, timer: 0 };
        Sfx.doorKnock(wantZombie);
        showToast(wantZombie ? '🚪 [DEV] Gõ cửa (Quái/Bẫy)!' : '🚪 [DEV] Gõ cửa (Người thật)!', wantZombie ? 'err' : 'ok', 3200);
      }
    } else if (act === 'ev-linhao') {
      state.activeEvent = {
        type: 'knock',
        knock: {
          speaker: 'Lâm Hạo (Phòng 403)',
          zh: '你好！我叫林浩，是403室的中国大学生，请问可以开门吗？',
          py: 'Nǐ hǎo! Wǒ jiào Lín Hào, shì 403 shì de Zhōngguó dàxuéshēng, qǐngwèn kěyǐ kāimén ma?',
          vi: 'Xin chào! Mình tên Lâm Hạo, là sinh viên đại học Trung Quốc phòng 403, xin hỏi mở cửa được không?',
          isZombie: false, isHaoArrival: true,
          reason: 'Xưng rõ tên 叫林浩 và danh tính 中国大学生 — chính là Lâm Hạo phòng 403!',
        },
        timer: 0,
      };
      Sfx.doorKnock(false);
      showToast('🚪 [DEV] Lâm Hạo (P.403) đang gõ cửa!', 'ok', 3200);
    } else if (act === 'ev-sweep') {
      state.bloodTriggered = true; state.bloodMoonBlend = 1; resetBloodMoonShockwave(true); state.bloodMoonAnimT = 1; state.eyelidOpen = 0.96; state.eclipseTimer = 6; state.eclipseEyeFired = true;
      state.eyeSweep = { phase: 'warn', timer: 3.0, nextIn: 60, angle: -0.7, spotted: false };
      Sfx.eyeWarnStart();
      showToast('👁 [DEV] CẢNH BÁO: CON MẮT SẮP QUÉT PHÒNG!', 'err', 3800);
    } else if (act === 'ev-lurker') {
      state.shadowLurker = { x: 180 + Math.random() * 280, y: 155 + Math.random() * 110, alpha: 0.9, burn: 0 };
      Sfx.breath();
      showToast('👁 [DEV] BÓNG ĐEN XUẤT HIỆN! Bật Đèn pin [F] rọi chuột để đốt tan!', 'err', 4000);
    } else if (act === 'ev-blackout') {
      state.blackoutActive = true; state.roomLightOn = false; Sfx.zap(); addTrauma(0.45);
      showToast(curEpisodeId() === 5 ? '⚡ [DEV] CÚP ĐIỆN! Đèn bốt bảo vệ đã tắt vì cúp điện!' : '⚡ [DEV] CÚP ĐIỆN ĐỘT NGỘT! Gạt Cầu dao tường phải!', 'err', 4200);
    } else if (act === 'ev-trance') {
      const victim = state.npcs.find((n) => !n.exhausted) || state.npcs[0];
      if (victim) {
        state.tranceEvent = {
          npcId: victim.id, timer: 20,
          line: { zh: '月亮在叫我……我要去开门……', py: 'Yuèliang zài jiào wǒ… wǒ yào qù kāimén…', vi: 'Mặt trăng đang gọi mình… Mình phải ra mở cửa…' },
        };
        showToast(`🌀 [DEV] ${victim.name} BỊ TRĂNG MÁU MÊ MẨN (20s)!`, 'err', 4500);
      }
    } else if (act === 'ev-crawler' && typeof triggerEp2Crawler === 'function') { triggerEp2Crawler(); }
    else if (act === 'ev-rush' && typeof triggerEp2Rush === 'function') { triggerEp2Rush(); }
    else if (act === 'ev-bite' && typeof triggerEp2NpcBite === 'function') { triggerEp2NpcBite(); }
    else if (act === 'ev-calendar' && typeof triggerEp3Calendar === 'function') { triggerEp3Calendar(); }
    else if (act === 'ev-counter' && typeof triggerEp3Counter === 'function') { triggerEp3Counter(); }
    else if (act === 'ev-table-lurker' && typeof triggerEp3TableLurker === 'function') { triggerEp3TableLurker(); }
    else if (act === 'ev-corridor' && typeof triggerEp4Corridor === 'function') { triggerEp4Corridor(); }
    else if (act === 'ev-clocksync' && typeof triggerEp4ClockSync === 'function') { triggerEp4ClockSync(); }
    else if (act === 'ev-coldrain' && typeof triggerEp4ColdRain === 'function') { triggerEp4ColdRain(); }
    else if (act === 'ev-phone-real' && typeof triggerEp5PhoneCall === 'function') { triggerEp5PhoneCall(false); }
    else if (act === 'ev-phone-fake' && typeof triggerEp5PhoneCall === 'function') { triggerEp5PhoneCall(true); }
    else if (act === 'ev-fuel50') { state.busFuel = Math.min(100, state.busFuel + 50); Sfx.fuelPour(); showToast(`⛽ [DEV] Nhiên liệu xe buýt: ${Math.round(state.busFuel)}%`, 'ok', 2800); }
    else if (act === 'ev-boss') {
      if (night && night.bossSeal) {
        state.talismanCount = curBossSealCount();
        triggerBossRitual(true);
      } else {
        beginNight(epCfg.bossNightIdx, true);
        state.talismanCount = curBossSealCount();
        triggerBossRitual(true);
      }
    } else if (act === 'stat-full') {
      state.doorHp = 100; state.battery = 100; state.hunger = 100; state.air = 100; state.bodyTemp = 100; state.batteryDeadTimer = 0;
    } else if (act === 'stat-bat2') { state.battery = 2; }
    else if (act === 'stat-hun15') { state.hunger = 15; }
    else if (act === 'stat-hp20') { state.doorHp = 20; }
    else if (act === 'stat-air15') { state.air = 15; }
    else if (act === 'full-inv') {
      state.inventory = ['lock', 'battery', 'battery', 'tea', 'talisman', 'talisman'];
      state.fridgeStock = { noodle: 4, baozi: 4, water: 4, tea: 3 };
      state.chainIntact = true;
      state.serumCount = 1;
      state.talismanCount = curBossSealCount();
      showToast(`🎒 [DEV] Đã nạp Full Kho, Tủ lạnh, Huyết Thanh & ${state.talismanCount}/${state.talismanCount} Chu Sa!`, 'ok', 3000);
    }
    updateHudDom();
    renderDevPanel();
  }

  function onKeydown(e) {
    if (!state.open) return;
    Sfx.unlock();

    if (state.breakModalOpen) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }

    if (e.key === 'F9' && isDevAccount()) {
      e.preventDefault();
      e.stopPropagation();
      state.devPanelOpen = !state.devPanelOpen;
      renderDevPanel();
      return;
    }

    const k = (e.key || '').toLowerCase();
    const isEsc = k === 'escape' || k === 'esc' || e.keyCode === 27;

    if (isEsc) {
      e.preventDefault();
      e.stopPropagation();
      // Priority 1: Dev Menu -> Guide -> Cutscene/Intro
      if (state.devPanelOpen) {
        state.devPanelOpen = false;
        renderDevPanel();
        return;
      }
      if (state.guideOpen) {
        closeGuideOverlay();
        return;
      }
      if (state.phase === 'cutscene') { showTitleScreen(); return; }
      if (state.phase === 'nightIntro') { enterPlayFromIntro(); return; }
      // Priority 2: Title Screen -> close dossier first, then exit to Home
      if (state.phase === 'title') {
        if (state.selectedMapNode) {
          state.selectedMapNode = null;
          Sfx.switchClick();
          renderOverlayDom();
        } else {
          requestExitToHome();
        }
        return;
      }
      if (state.phase !== 'play') { requestExitToHome(); return; }
      // Priority 3: Room Play (works identically across Ep1-5, before/during/after 00:00)
      if (state.overlay === 'defense' || state.overlay === 'boss') return;
      if (state.overlay === 'pause' || state.paused) {
        togglePauseMenu(false);
      } else if (state.overlay) {
        closeOverlay();
      } else {
        togglePauseMenu(true);
      }
      return;
    }

    if (state.guideOpen) return;

    if (state.phase === 'cutscene' && (k === ' ' || k === 'enter')) {
      e.preventDefault(); showTitleScreen(); return;
    }
    if (state.phase === 'nightIntro' && (k === ' ' || k === 'enter')) {
      e.preventDefault(); enterPlayFromIntro(); return;
    }
    if (k === ' ' && state.overlay === 'npc' && state.npcCtx && !state.npcCtx.typedDone) {
      e.preventDefault(); completeNpcTypewriterNow(); return;
    }
    if (state.paused) return;

    if (k === 'w' || e.key === 'ArrowUp') { keys.w = true; state.autoWalk = null; if (!state.overlay) e.preventDefault(); }
    if (k === 's' || e.key === 'ArrowDown') { keys.s = true; state.autoWalk = null; if (!state.overlay) e.preventDefault(); }
    if (k === 'a' || e.key === 'ArrowLeft') { keys.a = true; state.autoWalk = null; if (!state.overlay) e.preventDefault(); }
    if (k === 'd' || e.key === 'ArrowRight') { keys.d = true; state.autoWalk = null; if (!state.overlay) e.preventDefault(); }

    if (state.phase !== 'play' || state.dawnActive || state.bloodMoonSeq.active) return;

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

  function onWindowResize() {
    refreshCanvasRect();
    resizeTitleBgCanvas();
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
    const audioTask = loadAudioModule();
    if (!storyCache) {
      const res = await fetch(STORY_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Không tải được ./rpg/story.json');
      storyCache = await res.json();
    }
    await audioTask;
    Sfx.unlock();
    const saved = loadProgress();
    if (saved) {
      Sfx.setBgmVolume(saved.bgmVolume);
      Sfx.setSfxVolume(saved.sfxVolume);
      state.showPinyin = saved.showPinyin;
      state.showFps = saved.showFps;
      state.brightness = saved.brightness || 'normal';
    }
    state.story = storyCache.stories[0];
    state.open = true;
    state.guideOpen = false;
    state.devPanelOpen = false;
    state.devGodMode = false;
    state.devShowHoverPolys = false;
    rawMouseDirty = false;
    lastCanvasCursor = '';
    keys.w = keys.a = keys.s = keys.d = false;
    if (isDevSkipIntro()) showTitleScreen();
    else startCutscene();
    requestAnimationFrame(() => {
      rootEl.classList.add('open');
      refreshCanvasRect();
    });
    window.removeEventListener('keydown', onKeydown, true);
    window.removeEventListener('keyup', onKeyup, true);
    window.removeEventListener('resize', onWindowResize);
    window.addEventListener('keydown', onKeydown, true);
    window.addEventListener('keyup', onKeyup, true);
    window.addEventListener('resize', onWindowResize);
    if (breakUnsubscribe) { try { breakUnsubscribe(); } catch (_) {} breakUnsubscribe = null; }
    if (breakPollTimer) { clearInterval(breakPollTimer); breakPollTimer = 0; }
    if (window.__moyunBridge) {
      if (typeof window.__moyunBridge.subscribeBreakTimer === 'function') {
        breakUnsubscribe = window.__moyunBridge.subscribeBreakTimer(handleBreakTimerUpdate);
      }
      if (typeof window.__moyunBridge.getBreakTimerState === 'function') {
        handleBreakTimerUpdate(window.__moyunBridge.getBreakTimerState(), false);
        breakPollTimer = setInterval(() => {
          if (!state.open || !window.__moyunBridge || typeof window.__moyunBridge.getBreakTimerState !== 'function') return;
          handleBreakTimerUpdate(window.__moyunBridge.getBreakTimerState(), false);
        }, 1000);
      }
    }
    lastFrameTs = 0;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(gameLoop);
  }

  function close() {
    if (breakUnsubscribe) { try { breakUnsubscribe(); } catch (_) {} breakUnsubscribe = null; }
    if (breakPollTimer) { clearInterval(breakPollTimer); breakPollTimer = 0; }
    closeRpgBreakModal();
    state.open = false;
    state.paused = false;
    state.guideOpen = false;
    state.devPanelOpen = false;
    state.devGodMode = false;
    state.devShowHoverPolys = false;
    rawMouseDirty = false;
    lastCanvasCursor = '';
    state.bossCtx = null;
    state.autoWalk = null;
    state.hoverTarget = null;
    state.selectedMapNode = null;
    state.impactTimer = 0;
    state.pendingImpactFn = null;
    state.dawnActive = false;
    state.overlayClosing = false;
    state.bloodMoonSeq.active = false;
    state.bloodMoonBlend = 0;
    resetBloodMoonShockwave(false);
    state.shockwaves = [];
    hideBloodMoonBanner();
    resetEpisodeRuntimeState();
    resetCam();
    clearParticles();
    clearAllToasts();
    teardownBossWriter();
    clearDawnTimers();
    clearModalTimers();
    titleBgCanvas = null;
    titleBgCtx = null;
    cachedCanvasRect = null;
    if (apertureTimer) { clearTimeout(apertureTimer); apertureTimer = 0; }
    if (quizPickTimer) { clearTimeout(quizPickTimer); quizPickTimer = 0; }
    floatTextTimers.forEach((id) => clearTimeout(id));
    floatTextTimers.clear();
    keys.w = keys.a = keys.s = keys.d = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    Sfx.shutdown();
    if (rootEl) rootEl.classList.remove('open');
    window.removeEventListener('keydown', onKeydown, true);
    window.removeEventListener('keyup', onKeyup, true);
    window.removeEventListener('resize', onWindowResize);
    // Restore host page scroll & classes cleanly!
    document.documentElement.classList.remove('moyun-rpg-open');
    document.body.classList.remove('moyun-rpg-open');
    document.documentElement.style.overflow = savedHtmlOverflow;
    document.body.style.overflow = savedBodyOverflow;
    if (savedScrollY > 0) window.scrollTo(0, savedScrollY);
  }

  window.MoyunRPG = { open, close };
})();
