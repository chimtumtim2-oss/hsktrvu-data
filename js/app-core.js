    (() => {
      'use strict';

      // ============================================================
      // 1. CONSTANTS & EXTENSIBLE HSK 3.0 CONFIG (GITHUB STATIC CDN + SUPABASE)
      // ============================================================
      const SUPABASE_URL = 'https://dreszaxbinrxmswmbaow.supabase.co';
      const SUPABASE_ANON_KEY = 'sb_publishable_LYbv5UyHeF3UqS14_TBuLw_n6S6sX4S';

      const HSK_CONFIG = {
        activeDatasetLevels: [1, 2, 3],
        cacheBust: '20261223-exs5-v81',
        cdnPrimary: (lv) =>
          `https://cdn.jsdelivr.net/gh/drkameleon/complete-hsk-vocabulary@main/wordlists/exclusive/new/${lv}.min.json`,
        cdnFallback: (lv) =>
          `https://raw.githubusercontent.com/drkameleon/complete-hsk-vocabulary/main/wordlists/exclusive/new/${lv}.min.json`,
        staticDataLocal: (lv) => `./data/hsk${lv}.json`,
        staticDataPrimary: (lv) =>
          `https://raw.githubusercontent.com/chimtumtim2-oss/hsktrvu-data/main/data/hsk${lv}.json`,
        staticDataFallback: (lv) =>
          `https://cdn.jsdelivr.net/gh/chimtumtim2-oss/hsktrvu-data@main/data/hsk${lv}.json?v=20261223-exs5-v81`,
      };

      const STORAGE_KEYS = {
        dictCache: 'moyun_hsk30_dict_v3',
        staticDataCache: 'hsk_dict_v3_topics',
        mastered: 'moyun_mastered_v1',
        viCache: 'moyun_vi_cache_v1',
        articlePrefs: 'moyun_article_prefs_v1',
        accessUnlocked: 'ink_access_unlocked_v1',
        musicLibrary: 'moyun_music_library_v1',
        rmPracticeMode: 'moyun_rm_practice_mode_v1',
        lessonTheoryDone: 'moyun_lesson_theory_done_v1',
        roadmapMilestones: 'moyun_rm_milestones_v1',
        starredTheory: 'moyun_starred_theory_v1',
        favSongs: 'moyun_fav_songs_v1',
        userProfile: 'moyun_user_profile_v2',
        valRanksCache: 'moyun_val_ranks_v1',
        radicals: 'moyun_radicals_v1',
        starredWords: 'moyun_starred_words_v1',
        autoStar: 'moyun_autostar_v1',
        inputMode: 'moyun_input_mode_v1',
        accountSession: 'moyun_account_session_v1',
        hskExam: 'moyun_hsk_exam_v1',
      };

      const LEGACY_PROFILE_KEY = 'moyun_user_profile_v1';

      function cnFlagSvg(width = 18, height = 12) {
        return (
          `<svg class="cn-flag-svg" width="${width}" height="${height}" viewBox="0 0 30 20" aria-hidden="true">` +
          `<rect width="30" height="20" rx="2" fill="#DE2910"/>` +
          `<polygon points="5,2.2 5.9,4.9 8.7,4.9 6.4,6.6 7.3,9.3 5,7.6 2.7,9.3 3.6,6.6 1.3,4.9 4.1,4.9" fill="#FFDE00"/>` +
          `<circle cx="10.2" cy="2.6" r="0.95" fill="#FFDE00"/>` +
          `<circle cx="11.9" cy="4.6" r="0.95" fill="#FFDE00"/>` +
          `<circle cx="11.9" cy="7.3" r="0.95" fill="#FFDE00"/>` +
          `<circle cx="10.2" cy="9.3" r="0.95" fill="#FFDE00"/>` +
          `</svg>`
        );
      }

      function escapeHtml(str) {
        return String(str || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;')
          .replace(/'/g, '&#39;');
      }
      window.escHtml = escapeHtml;

      function getSharedSupabaseClient() {
        if (window.__moyunSbClient) return window.__moyunSbClient;
        if (!window.supabase || typeof window.supabase.createClient !== 'function') return null;
        try {
          window.__moyunSbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
          return window.__moyunSbClient;
        } catch (_) {
          return null;
        }
      }
      window.__moyunGetSupabaseClient = getSharedSupabaseClient;

      const LEGACY_STATIC_CACHE_KEYS = [
        'moyun_hsk30_static_vi_v1',
        'moyun_hsk30_static_vi_v2_topics',
      ];

      const ACCESS_CODE_SHA256 = '4b28f7c78ddc2c61100594f2f79559e540ae31ed82d874c9c2b32ace8164aabe';

      const LRCLIB_SEARCH_URL = 'https://lrclib.net/api/search';
      const GOOGLE_GTX_URL = 'https://translate.googleapis.com/translate_a/single';
      const HANZI_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf]/;
      const HANZI_GLOBAL_REGEX = /[\u4e00-\u9fff\u3400-\u4dbf]/g;
      const HANZI_ONLY_REGEX = /^[\u4e00-\u9fff\u3400-\u4dbf]+$/;

      const FALLBACK_HSK_SEED = [
        ['我', 1, 'wǒ', 'I; me'], ['你', 1, 'nǐ', 'you'], ['他', 1, 'tā', 'he; him'],
        ['爱', 1, 'ài', 'to love; affection'], ['喜欢', 1, 'xǐ huan', 'to like; to be fond of'],
        ['朋友', 1, 'péng you', 'friend'], ['时候', 1, 'shí hou', 'time; moment'],
        ['知道', 1, 'zhī dào', 'to know'], ['现在', 1, 'xiàn zài', 'now; at present'],
        ['一起', 1, 'yī qǐ', 'together'], ['开心', 1, 'kāi xīn', 'happy; joyful'],
        ['时间', 1, 'shí jiān', 'time; period'], ['地方', 1, 'dì fang', 'place; location'],
        ['因为', 2, 'yīn wèi', 'because; owing to'], ['所以', 2, 'suǒ yǐ', 'therefore; so'],
        ['开始', 2, 'kāi shǐ', 'to begin; start'], ['已经', 2, 'yǐ jīng', 'already'],
        ['希望', 2, 'xī wàng', 'to hope; wish'], ['生活', 2, 'shēng huó', 'life; to live'],
        ['世界', 2, 'shì jiè', 'world'], ['以后', 2, 'yǐ hòu', 'after; later'],
        ['快乐', 2, 'kuài lè', 'happy; merry'], ['声音', 2, 'shēng yīn', 'voice; sound'],
        ['眼睛', 2, 'yǎn jing', 'eye'], ['准备', 2, 'zhǔn bèi', 'to prepare'],
        ['忘记', 3, 'wàng jì', 'to forget'], ['明白', 3, 'míng bai', 'to understand; clear'],
        ['离开', 3, 'lí kāi', 'to leave; depart'], ['故事', 3, 'gù shi', 'story; tale'],
        ['突然', 3, 'tū rán', 'suddenly; abrupt'], ['结束', 3, 'jié shù', 'to finish; end'],
        ['难过', 3, 'nán guò', 'sad; feel sorry'], ['后来', 3, 'hòu lái', 'afterwards; later'],
        ['终于', 3, 'zhōng yú', 'at last; finally'], ['决定', 3, 'jué dìng', 'to decide; decision'],
        ['记得', 3, 'jì de', 'to remember'], ['变化', 3, 'biàn huà', 'change; variation'],
      ];

      // ============================================================
      // UTILITIES (INCLUDING PURE-JS SHA-256 FOR file:// & https://)
      // ============================================================
      function sha256Hex(str) {
        const bytes = [];
        for (let i = 0; i < str.length; i++) {
          let code = str.charCodeAt(i);
          if (code >= 0xd800 && code <= 0xdbff && i + 1 < str.length) {
            const lo = str.charCodeAt(++i);
            code = ((code - 0xd800) << 10) + (lo - 0xdc00) + 0x10000;
          }
          if (code < 0x80) {
            bytes.push(code);
          } else if (code < 0x800) {
            bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
          } else if (code < 0x10000) {
            bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
          } else {
            bytes.push(
              0xf0 | (code >> 18),
              0x80 | ((code >> 12) & 0x3f),
              0x80 | ((code >> 6) & 0x3f),
              0x80 | (code & 0x3f)
            );
          }
        }

        const bitLen = bytes.length * 8;
        bytes.push(0x80);
        while ((bytes.length % 64) !== 56) bytes.push(0);
        const hiBits = Math.floor(bitLen / 0x100000000);
        const loBits = bitLen >>> 0;
        bytes.push(
          (hiBits >>> 24) & 0xff, (hiBits >>> 16) & 0xff, (hiBits >>> 8) & 0xff, hiBits & 0xff,
          (loBits >>> 24) & 0xff, (loBits >>> 16) & 0xff, (loBits >>> 8) & 0xff, loBits & 0xff
        );

        const K = [
          0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
          0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
          0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
          0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
          0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
          0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
          0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
          0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
        ];

        let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
        let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
        const w = new Uint32Array(64);

        for (let off = 0; off < bytes.length; off += 64) {
          for (let i = 0; i < 16; i++) {
            const j = off + i * 4;
            w[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
          }
          for (let i = 16; i < 64; i++) {
            const x0 = w[i - 15];
            const s0 = ((x0 >>> 7) | (x0 << 25)) ^ ((x0 >>> 18) | (x0 << 14)) ^ (x0 >>> 3);
            const x1 = w[i - 2];
            const s1 = ((x1 >>> 17) | (x1 << 15)) ^ ((x1 >>> 19) | (x1 << 13)) ^ (x1 >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
          }

          let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
          for (let i = 0; i < 64; i++) {
            const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
            const ch = (e & f) ^ (~e & g);
            const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
            const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const t2 = (S0 + maj) >>> 0;
            h = g; g = f; f = e; e = (d + t1) >>> 0;
            d = c; c = b; b = a; a = (t1 + t2) >>> 0;
          }
          h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
          h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
        }

        return [h0, h1, h2, h3, h4, h5, h6, h7]
          .map((v) => v.toString(16).padStart(8, '0'))
          .join('');
      }

      function safeGetJson(key, fallback) {
        try {
          const raw = localStorage.getItem(key);
          return raw ? JSON.parse(raw) : fallback;
        } catch (_) {
          return fallback;
        }
      }

      function safeSetJson(key, value) {
        try {
          localStorage.setItem(key, JSON.stringify(value));
          return true;
        } catch (_) {
          return false;
        }
      }

      function safeRemoveKey(key) {
        try {
          localStorage.removeItem(key);
        } catch (_) {}
      }

      let openccConverter = null;
      function convertT2S(text) {
        if (!text) return '';
        try {
          if (!openccConverter && window.OpenCC && typeof window.OpenCC.Converter === 'function') {
            openccConverter = window.OpenCC.Converter({ from: 't', to: 'cn' });
          }
          if (typeof openccConverter === 'function') return openccConverter(text);
        } catch (_) {}
        return text;
      }

      function stripAllLrcTimestamps(text) {
        if (!text) return '';
        return text
          .replace(/\[\d{1,2}:\d{2}(?:\.\d{1,3})?\]/g, '')
          .replace(/<\d{1,2}:\d{2}(?:\.\d{1,3})?>/g, '')
          .replace(/^[ \t]+|[ \t]+$/gm, '');
      }

      function formatTime(sec) {
        if (!Number.isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${s < 10 ? '0' : ''}${s}`;
      }

      function hasPinyinPro() {
        return Boolean(window.pinyinPro && typeof window.pinyinPro.pinyin === 'function');
      }

      function getFallbackPinyin(word) {
        if (hasPinyinPro()) {
          try {
            return window.pinyinPro.pinyin(word, { toneType: 'symbol' }).normalize('NFC');
          } catch (_) {}
        }
        return '';
      }

      // Computes contextual per-character Pinyin over an entire paragraph/sentence (handles polyphones accurately)
      function computeContextualPinyinMap(text) {
        const map = new Map();
        if (!text || !hasPinyinPro()) return map;
        try {
          const arr = window.pinyinPro.pinyin(text, { type: 'array', nonZh: 'consecutive' });
          if (!Array.isArray(arr)) return map;
          let pos = 0;
          for (let i = 0; i < arr.length && pos < text.length; i++) {
            const item = String(arr[i] ?? '');
            if (!item) continue;
            if (!HANZI_REGEX.test(text[pos]) && text.startsWith(item, pos)) {
              pos += item.length;
            } else if (HANZI_REGEX.test(text[pos])) {
              map.set(pos, item.normalize('NFC'));
              pos += 1;
            } else {
              // Defensive alignment if a non-Hanzi segment differed slightly
              const nextMatch = text.indexOf(item, pos);
              if (nextMatch >= pos && !HANZI_REGEX.test(item)) {
                pos = nextMatch + item.length;
              } else {
                while (pos < text.length && !HANZI_REGEX.test(text[pos])) pos += 1;
                if (pos < text.length && HANZI_REGEX.test(text[pos])) {
                  map.set(pos, item.normalize('NFC'));
                  pos += 1;
                }
              }
            }
          }
        } catch (_) {}
        return map;
      }

      function createRubyCharNode(ch, pyText) {
        const wrap = document.createElement('span');
        wrap.className = 'ruby-char';
        const hz = document.createElement('span');
        hz.className = 'ruby-hz';
        hz.textContent = ch;
        wrap.appendChild(hz);
        if (pyText) {
          const py = document.createElement('span');
          py.className = 'ruby-py';
          py.textContent = pyText;
          wrap.appendChild(py);
        }
        return wrap;
      }

      function appendRubySegment(parent, segText, absStartOffset, pyMap) {
        const canPy = hasPinyinPro();
        let nonZhBuf = '';
        const flushNonZh = () => {
          if (!nonZhBuf) return;
          const sp = document.createElement('span');
          sp.className = 'ruby-punct';
          sp.textContent = nonZhBuf;
          parent.appendChild(sp);
          nonZhBuf = '';
        };
        for (let i = 0; i < segText.length; i++) {
          const ch = segText[i];
          if (HANZI_REGEX.test(ch)) {
            flushNonZh();
            const py = canPy ? pyMap.get(absStartOffset + i) || getFallbackPinyin(ch) : '';
            parent.appendChild(createRubyCharNode(ch, py));
          } else {
            nonZhBuf += ch;
          }
        }
        flushNonZh();
      }

      function makeBilingualFragment(zhText, viText) {
        const frag = document.createDocumentFragment();
        const zh = document.createElement('span');
        zh.className = 'zh-main';
        zh.textContent = zhText;
        const vi = document.createElement('span');
        vi.className = 'vi-sub';
        vi.textContent = viText;
        frag.appendChild(zh);
        frag.appendChild(vi);
        return frag;
      }

      function extractYouTubeId(input) {
        if (!input) return '';
        const raw = input.trim();
        if (/^[a-zA-Z0-9_-]{11}$/.test(raw)) return raw;
        try {
          const url = new URL(raw.startsWith('http') ? raw : 'https://' + raw);
          const host = url.hostname.replace(/^www\./, '').toLowerCase();
          if (host === 'youtu.be') {
            const seg = url.pathname.split('/').filter(Boolean)[0];
            return seg && /^[a-zA-Z0-9_-]{11}$/.test(seg) ? seg : '';
          }
          if (host.endsWith('youtube.com')) {
            const v = url.searchParams.get('v');
            if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
            const parts = url.pathname.split('/').filter(Boolean);
            const markerIdx = parts.findIndex((p) => p === 'shorts' || p === 'embed' || p === 'live');
            if (markerIdx >= 0 && parts[markerIdx + 1] && /^[a-zA-Z0-9_-]{11}$/.test(parts[markerIdx + 1])) {
              return parts[markerIdx + 1];
            }
          }
        } catch (_) {}
        return '';
      }

      function escapeRegExp(str) {
        return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }

      // ============================================================
      // APPLICATION STATE
      // ============================================================
      const state = {
        mode: 'song', // 'song' | 'article' | 'roadmap'
        selectedLevels: new Set([1, 2, 3]),

        dictMap: new Map(),
        staticDataMap: new Map(), // Map<word, { level, vi, ex, exVi, topic }> from GitHub hsk1-3.json
        dictCountsByLevel: { 1: 506, 2: 750, 3: 953 },
        dictMaxWordLen: 4,
        dictReady: false,

        // Persisted in localStorage: word -> { count: N (>0), level, updatedAt }
        practiceMap: {},
        viCache: {}, // Fallback Google GTX cache for any rare word absent from GitHub JSON
        articlePrefs: { showPinyin: true, showTrans: true },
        favSongs: [], // Array<{ key, id, trackName, artistName, duration, plainLyrics, savedAt }>
        userProfile: { name: '', socialCredits: 0, duelWins: 0, frame: 'iron', recent: null, favSong: null },

        // Multi-file MP3 Playlist
        playlist: [], // Array<{ id, name, url }>
        currentTrackIdx: -1,
        loopMode: 'list', // 'list' (列表循环) | 'single' (单曲循环)

        // Shared Persistent SoundCloud & YouTube Media State
        activeMediaPlatform: null, // null | 'soundcloud' | 'youtube'
        activeMediaUrl: '',
        activeMediaTitle: '',
        activeMediaIsPlaylist: false,
        musicLibrary: [], // Array<{ url, title, platform, fav, lastPlayed }>
        musicLibTab: 'fav', // 'fav' | 'recent'
        musicLibOpen: false,

        // YouTube Player State
        ytPlayer: null,
        ytApiLoaded: false,
        ytApiLoading: false,
        ytVideoId: '',
        ytLoop: true,
        ytRate: 1,
        ytReady: false,

        // Screen 2 state
        currentTitle: '',
        analyzedLines: [], // Array<{ rawLine, tokens }>
        extractedWords: new Map(),
        selectedWords: new Set(),
        activePopoverWord: null,
        mapInteractMode: 'lookup', // 'lookup' (查词) | 'quick' (快选)
        articleTransCache: new Map(), // Map<rawParaText, viText> (in-memory session cache)
        articleTransRunId: 0,
        lrcSearchReqId: 0,
        viPrefetchRunId: 0,

        // Screen 3 state (Writing)
        practiceQueue: [],
        practiceSource: {
          sourceMode: 'lyrics', // 'lyrics' | 'article' | 'roadmap'
          roadmapLevel: 1,
          roadmapStageIdx: null,
          wasStageClearedBefore: false,
        },
        stage: 1, // 1 = 描红, 2 = 默写, 3 = 考核
        wordIdx: 0,
        charIdx: 0,
        stage3HintShown: false,
        stage3CurrentEx: null,
        charMistakesOnCurrentWord: 0,
        charMistakesOnCurrentChar: 0,
        stage3CompletedWords: [],
        peekTimer: null,
        stampToggle: 0,
        activeWriters: [],
        activeBoxEls: [],
        activeHandLayers: [], // Real handwriting canvas controllers for Stage 2 & 3
        totalStrokesCorrect: 0,
        totalStrokesMistakes: 0,
        charDataMemoryCache: new Map(),
        isPointerWriting: false,

        // Screen 4 state (HSK Typing Practice Mode)
        typingQueue: [],
        typingIdx: 0,
        typingCorrect: 0,
        typingAttempts: 0,
        typingCompletedWords: [],
        typingIsComposing: false,
        typingLocked: false,
        typingAwaitingNext: false,
        typingPeekTimer: null,
        typingAutoNextTimer: null,

        // Roadmap Mode (修习模式) state
        roadmapLevel: 1, // 1 | 2 | 3
        roadmapStageIdx: null, // null = Overview Topic/Stage Grid, number = Stage Detail
        roadmapFilter: 'all', // 'all' | 'unlearned' | 'learned'
        roadmapSearchQuery: '',
        roadmapSelectedWords: new Set(),
        roadmapWordsByLevel: { 1: [], 2: [], 3: [] },
        rmPracticeMode: 'write', // 'write' (手写) | 'typing' (打字)
        popoverOrigin: 'map', // 'map' | 'roadmap-stage' | 'roadmap-search'
      };

      // ============================================================
      // DOM REFERENCES
      // ============================================================
      const dom = {
        metaThemeColor: document.getElementById('meta-theme-color'),
        appleTouchIconLink: document.getElementById('apple-touch-icon-link'),
        pngIconLink: document.getElementById('png-icon-link'),
        pwaManifestLink: document.getElementById('pwa-manifest-link'),
        xuanGrainLayer: document.getElementById('xuan-grain-layer'),
        readingProgressBar: document.getElementById('reading-progress-bar'),
        bgScrollParallaxWrap: document.getElementById('bg-scroll-parallax-wrap'),
        inkBgCanvas: document.getElementById('ink-bg-canvas'),
        ttsAudio: document.getElementById('tts-audio'),
        ttsToast: document.getElementById('tts-toast'),
        scToastLayer: document.getElementById('sc-toast-layer'),
        introOverlay: document.getElementById('intro-overlay'),
        songAudio: document.getElementById('song-audio'),
        miniPlayer: document.getElementById('mini-player'),
        miniPlayerSlotSetup: document.getElementById('mini-player-slot-setup'),
        miniPlayerSlotMap: document.getElementById('mini-player-slot-map'),
        miniPlayerSlotPractice: document.getElementById('mini-player-slot-practice'),
        miniPlayerSlotTyping: document.getElementById('mini-player-slot-typing'),

        screenSetup: document.getElementById('screen-setup'),
        screenMap: document.getElementById('screen-map'),
        screenPractice: document.getElementById('screen-practice'),
        screenTyping: document.getElementById('screen-typing'),

        dictDot: document.getElementById('dict-dot'),
        dictStatusText: document.getElementById('dict-status-text'),
        btnOpenDuel: document.getElementById('btn-open-duel'),
        btnOpenProfile: document.getElementById('btn-open-profile'),
        profileBtnLabel: document.getElementById('profile-btn-label'),
        btnOpenLeaderboard: document.getElementById('btn-open-leaderboard'),
        btnOpenSpoken: document.getElementById('btn-open-spoken'),
        btnOpenProgress: document.getElementById('btn-open-progress'),
        progressBtnLabel: document.getElementById('progress-btn-label'),

        profileModal: document.getElementById('profile-modal'),
        btnProfileClose: document.getElementById('btn-profile-close'),
        profileRankIconWrap: document.getElementById('profile-rank-icon-wrap'),
        profileScoreVal: document.getElementById('profile-score-val'),
        profileRankBadge: document.getElementById('profile-rank-badge'),
        profileRrLabel: document.getElementById('profile-rr-label'),
        profileRrNextLabel: document.getElementById('profile-rr-next-label'),
        profileRrFill: document.getElementById('profile-rr-fill'),
        profileRankNext: document.getElementById('profile-rank-next'),
        profileNameForm: document.getElementById('profile-name-form'),
        profileNameInput: document.getElementById('profile-name-input'),
        btnProfileSave: document.getElementById('btn-profile-save'),
        profileFeedback: document.getElementById('profile-feedback'),

        // Valorant Rank Up Overlay DOM
        rankupOverlay: document.getElementById('rankup-overlay'),
        rankupOldIcon: document.getElementById('rankup-old-icon'),
        rankupNewIcon: document.getElementById('rankup-new-icon'),
        rankupTierTitle: document.getElementById('rankup-tier-title'),

        // Global Live Leaderboard (Supabase) DOM
        leaderboardModal: document.getElementById('leaderboard-modal'),
        btnLbClose: document.getElementById('btn-lb-close'),
        btnLbRefresh: document.getElementById('btn-lb-refresh'),
        lbLivePill: document.getElementById('lb-live-pill'),
        lbLiveText: document.getElementById('lb-live-text'),
        lbUnnamedBanner: document.getElementById('lb-unnamed-banner'),
        btnLbSetName: document.getElementById('btn-lb-set-name'),
        lbList: document.getElementById('lb-list'),

        // Spoken Chinese Reference Dictionary Modal DOM
        spokenModal: document.getElementById('spoken-modal'),
        btnSpokenClose: document.getElementById('btn-spoken-close'),
        spokenSearchInput: document.getElementById('spoken-search-input'),
        btnSpokenSearchClear: document.getElementById('btn-spoken-search-clear'),
        spokenTopicPills: document.getElementById('spoken-topic-pills'),
        spokenCountMeta: document.getElementById('spoken-count-meta'),
        spokenList: document.getElementById('spoken-list'),

        // Duel Mode DOM
        practiceStageStepper: document.getElementById('practice-stage-stepper'),
        duelLiveSlotPractice: document.getElementById('duel-live-slot-practice'),
        duelLiveSlotTyping: document.getElementById('duel-live-slot-typing'),
        duelLiveBar: document.getElementById('duel-live-bar'),
        duelLiveMeta: document.getElementById('duel-live-meta'),
        duelLiveRows: document.getElementById('duel-live-rows'),
        duelCountdownOverlay: document.getElementById('duel-countdown-overlay'),
        duelCountdownNum: document.getElementById('duel-countdown-num'),
        duelCountdownSub: document.getElementById('duel-countdown-sub'),
        duelModal: document.getElementById('duel-modal'),
        btnDuelClose: document.getElementById('btn-duel-close'),
        duelSetupView: document.getElementById('duel-setup-view'),
        duelRoomView: document.getElementById('duel-room-view'),
        btnDuelTabHost: document.getElementById('btn-duel-tab-host'),
        btnDuelTabGuest: document.getElementById('btn-duel-tab-guest'),
        duelHostPane: document.getElementById('duel-host-pane'),
        duelGuestPane: document.getElementById('duel-guest-pane'),
        duelModeBtns: Array.from(document.querySelectorAll('[data-duel-mode]')),
        duelSrcBtns: Array.from(document.querySelectorAll('[data-duel-src]')),
        btnDuelSrcMap: document.getElementById('btn-duel-src-map'),
        duelStagePickerWrap: document.getElementById('duel-stage-picker-wrap'),
        duelStageSelect: document.getElementById('duel-stage-select'),
        duelCountBtns: Array.from(document.querySelectorAll('[data-duel-count]')),
        duelHostName: document.getElementById('duel-host-name'),
        btnDuelCreate: document.getElementById('btn-duel-create'),
        duelJoinCode: document.getElementById('duel-join-code'),
        duelGuestName: document.getElementById('duel-guest-name'),
        btnDuelJoin: document.getElementById('btn-duel-join'),
        duelSetupFeedback: document.getElementById('duel-setup-feedback'),
        duelRoomCodeText: document.getElementById('duel-room-code-text'),
        btnDuelCopyCode: document.getElementById('btn-duel-copy-code'),
        duelConfigSummary: document.getElementById('duel-config-summary'),
        duelPlayersGrid: document.getElementById('duel-players-grid'),
        duelRoomStatus: document.getElementById('duel-room-status'),
        btnDuelReady: document.getElementById('btn-duel-ready'),
        btnDuelLeave: document.getElementById('btn-duel-leave'),
        duelSummaryModal: document.getElementById('duel-summary-modal'),
        duelWinnerTitle: document.getElementById('duel-winner-title'),
        duelWinnerSub: document.getElementById('duel-winner-sub'),
        duelSummaryList: document.getElementById('duel-summary-list'),
        btnDuelRematch: document.getElementById('btn-duel-rematch'),
        btnDuelExit: document.getElementById('btn-duel-exit'),

        modePillIndicator: document.getElementById('mode-pill-indicator'),
        btnModeSong: document.getElementById('btn-mode-song'),
        btnModeArticle: document.getElementById('btn-mode-article'),
        btnModeRoadmap: document.getElementById('btn-mode-roadmap'),
        btnModeRadicals: document.getElementById('btn-mode-radicals'),
        btnModeStarred: document.getElementById('btn-mode-starred'),
        btnModeDev: document.getElementById('btn-mode-dev'),
        devPanel: document.getElementById('dev-panel'),
        profileNameLockNote: document.getElementById('profile-name-lock-note'),
        shuiMoArtRadicals: document.getElementById('shui-mo-art-radicals'),
        shuiMoArtStarred: document.getElementById('shui-mo-art-starred'),
        starToast: document.getElementById('star-toast'),
        starredPanel: document.getElementById('starred-panel'),
        starredTotalCount: document.getElementById('starred-total-count'),
        starredTotalMistakes: document.getElementById('starred-total-mistakes'),
        btnStarredStart: document.getElementById('btn-starred-start'),
        starredFilterGroup: document.getElementById('starred-filter-group'),
        chkAutostarToggle: document.getElementById('chk-autostar-toggle'),
        musicSlotStarred: document.getElementById('music-slot-starred'),
        starredGrid: document.getElementById('starred-grid'),
        btnPracticeStar: document.getElementById('btn-practice-star'),
        practiceInputModeBar: document.getElementById('practice-input-mode-bar'),
        btnInputWrite: document.getElementById('btn-input-write'),
        btnInputType: document.getElementById('btn-input-type'),
        practiceTypingPane: document.getElementById('practice-typing-pane'),
        ptypeHintStrip: document.getElementById('ptype-hint-strip'),
        ptypeHintZh: document.getElementById('ptype-hint-zh'),
        ptypeHintPy: document.getElementById('ptype-hint-py'),
        practiceTypeInput: document.getElementById('practice-type-input'),
        btnPtypeHint: document.getElementById('btn-ptype-hint'),
        btnPtypeCheck: document.getElementById('btn-ptype-check'),
        btnPtypeSkip: document.getElementById('btn-ptype-skip'),
        practiceTypeFeedback: document.getElementById('practice-type-feedback'),
        radicalsPanel: document.getElementById('radicals-panel'),
        radicalsProgText: document.getElementById('radicals-prog-text'),
        radicalsProgPct: document.getElementById('radicals-prog-pct'),
        radicalsProgBar: document.getElementById('radicals-prog-bar'),
        radicalsProgFill: document.getElementById('radicals-prog-fill'),
        radicalsGroupPills: document.getElementById('radicals-group-pills'),
        radicalsStatusBtns: Array.from(document.querySelectorAll('.rad-status-btn')),
        btnRadPracticeGroup: document.getElementById('btn-rad-practice-group'),
        radicalsGrid: document.getElementById('radicals-grid'),
        radicalPracticeInfo: document.getElementById('radical-practice-info'),
        radicalPracticeTop: document.getElementById('radical-practice-top'),
        radicalPracticeExamples: document.getElementById('radical-practice-examples'),
        lrcCollapsible: document.getElementById('lrc-collapsible'),
        lrcSearchCard: document.getElementById('lrc-search-card'),
        lrcSearchInput: document.getElementById('lrc-search-input'),
        btnLrcSearch: document.getElementById('btn-lrc-search'),
        lrcFavBar: document.getElementById('lrc-fav-bar'),
        lrcFavChips: document.getElementById('lrc-fav-chips'),
        lrcDropdown: document.getElementById('lrc-dropdown'),

        titleInputLabel: document.getElementById('title-input-label'),
        contentTitleInput: document.getElementById('content-title-input'),
        contentTextareaLabel: document.getElementById('content-textarea-label'),
        contentCounter: document.getElementById('content-counter'),
        contentInput: document.getElementById('content-input'),
        optT2s: document.getElementById('opt-t2s'),
        hskToggleBtns: Array.from(document.querySelectorAll('.hsk-toggle-btn')),

        musicSlotSetup: document.getElementById('music-slot-setup'),
        musicSlotRoadmap: document.getElementById('music-slot-roadmap'),
        musicSlotRadicals: document.getElementById('music-slot-radicals'),
        sharedMusicCard: document.getElementById('shared-music-card'),
        audioFileInput: document.getElementById('audio-file-input'),
        btnPickAudio: document.getElementById('btn-pick-audio'),
        btnClearPlaylist: document.getElementById('btn-clear-playlist'),
        playlistList: document.getElementById('playlist-list'),
        ytUrlInput: document.getElementById('yt-url-input'),
        btnLoadYt: document.getElementById('btn-load-yt'),
        ytNotice: document.getElementById('yt-notice'),
        btnMusicLibToggle: document.getElementById('btn-music-lib-toggle'),
        musicLibCountBadge: document.getElementById('music-lib-count-badge'),
        musicLibDrawer: document.getElementById('music-lib-drawer'),
        musicLibTabs: Array.from(document.querySelectorAll('.music-lib-tab')),
        musicLibList: document.getElementById('music-lib-list'),

        ytDock: document.getElementById('yt-dock'),
        btnDockExpand: document.getElementById('btn-dock-expand'),
        btnDockFav: document.getElementById('btn-dock-fav'),
        mediaDockLabel: document.getElementById('media-dock-label'),
        ytPlayerHost: document.getElementById('yt-player-host'),
        scPlayerHost: document.getElementById('sc-player-host'),
        btnYtCollapse: document.getElementById('btn-yt-collapse'),
        btnYtClose: document.getElementById('btn-yt-close'),

        setupForm: document.getElementById('setup-form'),
        setupError: document.getElementById('setup-error'),

        // Roadmap Mode DOM
        roadmapPanel: document.getElementById('roadmap-panel'),
        roadmapOverviewView: document.getElementById('roadmap-overview-view'),
        roadmapDetailView: document.getElementById('roadmap-detail-view'),
        roadmapHskPill: document.getElementById('roadmap-hsk-pill'),
        roadmapHskTabs: Array.from(document.querySelectorAll('.roadmap-hsk-tab')),
        practiceModeBtns: Array.from(document.querySelectorAll('.practice-mode-btn')),
        btnRoadmapContinue: document.getElementById('btn-roadmap-continue'),
        btnRoadmapReview: document.getElementById('btn-roadmap-review'),
        roadmapProgText: document.getElementById('roadmap-prog-text'),
        roadmapClearedPill: document.getElementById('roadmap-cleared-pill'),
        roadmapProgBar: document.getElementById('roadmap-prog-bar'),
        roadmapProgFill: document.getElementById('roadmap-prog-fill'),
        roadmapSearchInput: document.getElementById('roadmap-search-input'),
        btnRoadmapSearchClear: document.getElementById('btn-roadmap-search-clear'),
        roadmapToast: document.getElementById('roadmap-toast'),
        roadmapSearchResults: document.getElementById('roadmap-search-results'),
        roadmapSearchMeta: document.getElementById('roadmap-search-meta'),
        roadmapSearchGrid: document.getElementById('roadmap-search-grid'),
        roadmapTopicsList: document.getElementById('roadmap-topics-list'),
        btnRoadmapBackStages: document.getElementById('btn-roadmap-back-stages'),
        roadmapDetailTitle: document.getElementById('roadmap-detail-title'),
        roadmapDetailProgress: document.getElementById('roadmap-detail-progress'),
        roadmapDetailSeal: document.getElementById('roadmap-detail-seal'),
        roadmapFilterBtns: Array.from(document.querySelectorAll('.rm-filter-btn')),
        btnRmPracticeUnlearned: document.getElementById('btn-rm-practice-unlearned'),
        btnRmPracticeUnlearnedLabel: document.getElementById('btn-rm-practice-unlearned-label'),
        btnRmPracticeSelected: document.getElementById('btn-rm-practice-selected'),
        btnRmPracticeSelectedLabel: document.getElementById('btn-rm-practice-selected-label'),
        roadmapWordGrid: document.getElementById('roadmap-word-grid'),

        // Mini Playlist Controls
        btnAudioPrev: document.getElementById('btn-audio-prev'),
        btnAudioToggle: document.getElementById('btn-audio-toggle'),
        btnAudioNext: document.getElementById('btn-audio-next'),
        iconPlay: document.getElementById('icon-play'),
        iconPause: document.getElementById('icon-pause'),
        mpTrackTitle: document.getElementById('mp-track-title'),
        audioTime: document.getElementById('audio-time'),
        btnAudioSpeed: document.getElementById('btn-audio-speed'),
        btnAudioLoop: document.getElementById('btn-audio-loop'),
        mpLoopLabel: document.getElementById('mp-loop-label'),

        // Screen 2
        mapSeal: document.getElementById('map-seal'),
        mapTitleDisplay: document.getElementById('map-title-display'),
        btnBackSetup: document.getElementById('btn-back-setup'),
        statLv1: document.getElementById('stat-lv1'),
        statLv2: document.getElementById('stat-lv2'),
        statLv3: document.getElementById('stat-lv3'),
        statSelected: document.getElementById('stat-selected'),
        mobileStatSelected: document.getElementById('mobile-stat-selected'),
        mapModePillIndicator: document.getElementById('map-mode-pill-indicator'),
        btnMapModeLookup: document.getElementById('btn-map-mode-lookup'),
        btnMapModeQuick: document.getElementById('btn-map-mode-quick'),
        articleToolsGroup: document.getElementById('article-tools-group'),
        btnToggleArticlePinyin: document.getElementById('btn-toggle-article-pinyin'),
        btnToggleArticleTrans: document.getElementById('btn-toggle-article-trans'),
        btnSelectAll: document.getElementById('btn-select-all'),
        btnSelectUnmastered: document.getElementById('btn-select-unmastered'),
        btnDeselectAll: document.getElementById('btn-deselect-all'),
        btnStartWriting: document.getElementById('btn-start-writing'),
        btnStartWritingMobile: document.getElementById('btn-start-writing-mobile'),
        btnStartWritingLabel: document.getElementById('btn-start-writing-label'),
        mapHintText: document.getElementById('map-hint-text'),
        viPrefetchStatus: document.getElementById('vi-prefetch-status'),
        mapReadingLayout: document.getElementById('map-reading-layout'),
        textMapContainer: document.getElementById('text-map-container'),
        articleTransCard: document.getElementById('article-trans-card'),
        transProgressPill: document.getElementById('trans-progress-pill'),
        articleTransBody: document.getElementById('article-trans-body'),

        // Word Popover (Read-Only Practice Count)
        popoverBackdrop: document.getElementById('popover-backdrop'),
        wordPopover: document.getElementById('word-popover'),
        popWord: document.getElementById('pop-word'),
        popHskBadge: document.getElementById('pop-hsk-badge'),
        popPinyin: document.getElementById('pop-pinyin'),
        popMeaningVi: document.getElementById('pop-meaning-vi'),
        popMeaningEn: document.getElementById('pop-meaning-en'),
        btnPopTts: document.getElementById('btn-pop-tts'),
        btnPopClose: document.getElementById('btn-pop-close'),
        popCountStatus: document.getElementById('pop-count-status'),
        popCountLabel: document.getElementById('pop-count-label'),
        btnPopToggle: document.getElementById('btn-pop-toggle'),

        // Screen 3 (Writing)
        practiceSeal: document.getElementById('practice-seal'),
        practiceTitleDisplay: document.getElementById('practice-title-display'),
        practiceStagePill: document.getElementById('practice-stage-pill'),
        btnBackMap: document.getElementById('btn-back-map'),
        stagePillIndicator: document.getElementById('stage-pill-indicator'),
        stepInd1: document.getElementById('step-ind-1'),
        stepInd2: document.getElementById('step-ind-2'),
        stepInd3: document.getElementById('step-ind-3'),
        practiceStageShell: document.getElementById('practice-stage-shell'),

        promptHskBadge: document.getElementById('prompt-hsk-badge'),
        promptCharCount: document.getElementById('prompt-char-count'),
        mistakeCounterBadge: document.getElementById('mistake-counter-badge'),
        promptPinyinRow: document.getElementById('prompt-pinyin-row'),
        promptPinyin: document.getElementById('prompt-pinyin'),
        promptRevealedHanzi: document.getElementById('prompt-revealed-hanzi'),
        btnPracticeTts: document.getElementById('btn-practice-tts'),
        promptMeaning: document.getElementById('prompt-meaning'),
        promptMeaningEn: document.getElementById('prompt-meaning-en'),
        promptContextWrap: document.getElementById('prompt-context-wrap'),
        promptContextZh: document.getElementById('prompt-context-zh'),
        promptContextPy: document.getElementById('prompt-context-py'),
        promptContextVi: document.getElementById('prompt-context-vi'),
        btnDemoStroke: document.getElementById('btn-demo-stroke'),
        btnStage3Hint: document.getElementById('btn-stage3-hint'),
        btnResetChar: document.getElementById('btn-reset-char'),
        btnStage3Peek: document.getElementById('btn-stage3-peek'),
        btnStage3Skip: document.getElementById('btn-stage3-skip'),
        writerStage: document.getElementById('writer-stage'),
        stampOverlay: document.getElementById('stamp-overlay'),
        stageBanner: document.getElementById('stage-banner'),

        summaryCard: document.getElementById('summary-card'),
        summaryMasteredCount: document.getElementById('summary-mastered-count'),
        summaryAccuracy: document.getElementById('summary-accuracy'),
        summaryWordList: document.getElementById('summary-word-list'),
        btnSummaryBackMap: document.getElementById('btn-summary-back-map'),
        btnSummaryNew: document.getElementById('btn-summary-new'),

        // Screen 4 (HSK Typing Practice Mode)
        typingSeal: document.getElementById('typing-seal'),
        typingTitleDisplay: document.getElementById('typing-title-display'),
        typingProgressPill: document.getElementById('typing-progress-pill'),
        btnTypingBack: document.getElementById('btn-typing-back'),
        typingStageShell: document.getElementById('typing-stage-shell'),
        typingHskBadge: document.getElementById('typing-hsk-badge'),
        typingSlotsBadge: document.getElementById('typing-slots-badge'),
        typingMeaningVi: document.getElementById('typing-meaning-vi'),
        typingRevealedHanzi: document.getElementById('typing-revealed-hanzi'),
        typingRevealedPy: document.getElementById('typing-revealed-py'),
        btnTypingTts: document.getElementById('btn-typing-tts'),
        typingContextBox: document.getElementById('typing-context-box'),
        typingContextZh: document.getElementById('typing-context-zh'),
        typingContextVi: document.getElementById('typing-context-vi'),
        typingHanziInput: document.getElementById('typing-hanzi-input'),
        btnTypingCheck: document.getElementById('btn-typing-check'),
        typingFeedback: document.getElementById('typing-feedback'),
        btnTypingHintPy: document.getElementById('btn-typing-hint-py'),
        btnTypingPeek: document.getElementById('btn-typing-peek'),
        btnTypingSkip: document.getElementById('btn-typing-skip'),
        typingSummaryCard: document.getElementById('typing-summary-card'),
        typingSummarySeal: document.getElementById('typing-summary-seal'),
        typingSummaryCount: document.getElementById('typing-summary-count'),
        typingSummaryAcc: document.getElementById('typing-summary-acc'),
        typingSummaryWordList: document.getElementById('typing-summary-word-list'),
        btnTypingSummaryBack: document.getElementById('btn-typing-summary-back'),
        btnTypingSummaryOverview: document.getElementById('btn-typing-summary-overview'),

        // Progress & Dictionary Refresh Modal
        progressModal: document.getElementById('progress-modal'),
        btnProgressClose: document.getElementById('btn-progress-close'),
        btnProgressDone: document.getElementById('btn-progress-done'),
        progSummaryBanner: document.getElementById('prog-summary-banner'),
        progText1: document.getElementById('prog-text-1'),
        progText2: document.getElementById('prog-text-2'),
        progText3: document.getElementById('prog-text-3'),
        progBar1: document.getElementById('prog-bar-1'),
        progBar2: document.getElementById('prog-bar-2'),
        progBar3: document.getElementById('prog-bar-3'),
        btnRefreshDict: document.getElementById('btn-refresh-dict'),
        dictCacheNote: document.getElementById('dict-cache-note'),
        modalFeedback: document.getElementById('modal-feedback'),
        btnResetPrompt: document.getElementById('btn-reset-prompt'),
        resetConfirmBox: document.getElementById('reset-confirm-box'),
        btnConfirmReset: document.getElementById('btn-confirm-reset'),
        btnCancelReset: document.getElementById('btn-cancel-reset'),
      };

      // ============================================================
      // XUAN PAPER GRAIN (1-TIME 128x128 CANVAS), PWA 512x512 墨 ICON
      // & DẠ MẶC (夜墨) 6-STATE THEME MANAGER
      // ============================================================
      function initXuanPaperGrain() {
        if (!dom.xuanGrainLayer) return;
        try {
          const tile = document.createElement('canvas');
          tile.width = 128;
          tile.height = 128;
          const gctx = tile.getContext('2d');
          const img = gctx.createImageData(128, 128);
          const data = img.data;
          // Deterministic lightweight neutral paper grain (zero yellow/sepia tint)
          let seed = 13379;
          const rand = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
          };
          for (let i = 0; i < data.length; i += 4) {
            const v = Math.floor(110 + rand() * 120);
            data[i] = v;
            data[i + 1] = v;
            data[i + 2] = v;
            data[i + 3] = Math.floor(55 + rand() * 85);
          }
          gctx.putImageData(img, 0, 0);
          gctx.strokeStyle = 'rgba(84, 84, 84, 0.16)';
          gctx.lineWidth = 0.65;
          for (let f = 0; f < 22; f++) {
            const x = rand() * 128;
            const y = rand() * 128;
            const len = 5 + rand() * 13;
            const ang = rand() * Math.PI * 2;
            gctx.beginPath();
            gctx.moveTo(x, y);
            gctx.quadraticCurveTo(
              x + Math.cos(ang + 0.35) * len * 0.5,
              y + Math.sin(ang + 0.35) * len * 0.5,
              x + Math.cos(ang) * len,
              y + Math.sin(ang) * len
            );
            gctx.stroke();
          }
          const url = tile.toDataURL('image/png');
          dom.xuanGrainLayer.style.backgroundImage = `url("${url}")`;
        } catch (_) {}
      }

      function getThemeColorForState() {
        if (state.mode === 'dev') return '#F4F4F5';
        if (state.mode === 'starred') return '#EEF0FB';
        if (state.mode === 'radicals') return '#F2F2EF';
        if (state.mode === 'roadmap') return '#e8eef3';
        if (state.mode === 'article') return '#e8f0ea';
        return '#f6f0de';
      }

      function syncMetaThemeColor() {
        const hex = getThemeColorForState();
        if (dom.metaThemeColor) {
          dom.metaThemeColor.setAttribute('content', hex);
        }
      }

      function generateCalligraphyAppIcons() {
        try {
          const size = 512;
          const c = document.createElement('canvas');
          c.width = size;
          c.height = size;
          const ctx = c.getContext('2d');

          // Warm antique Xuan paper gradient background
          const bgGrad = ctx.createLinearGradient(0, 0, size, size);
          bgGrad.addColorStop(0, '#f8f3e7');
          bgGrad.addColorStop(0.55, '#f4efe2');
          bgGrad.addColorStop(1, '#e8dec9');
          ctx.fillStyle = bgGrad;
          ctx.fillRect(0, 0, size, size);

          // Soft warm center highlight
          const rad = ctx.createRadialGradient(256, 236, 20, 256, 256, 270);
          rad.addColorStop(0, 'rgba(255, 252, 245, 0.65)');
          rad.addColorStop(1, 'rgba(130, 102, 66, 0.12)');
          ctx.fillStyle = rad;
          ctx.fillRect(0, 0, size, size);

          // Thin double antique ink border
          ctx.strokeStyle = 'rgba(44, 38, 32, 0.22)';
          ctx.lineWidth = 4;
          ctx.strokeRect(26, 26, size - 52, size - 52);
          ctx.strokeStyle = 'rgba(44, 38, 32, 0.13)';
          ctx.lineWidth = 2;
          ctx.strokeRect(40, 40, size - 80, size - 80);

          // 4 delicate classical corner brackets inside frame
          ctx.strokeStyle = 'rgba(168, 50, 40, 0.56)';
          ctx.lineWidth = 4.5;
          ctx.lineCap = 'round';
          const pad = 52;
          const arm = 26;
          ctx.beginPath(); ctx.moveTo(pad, pad + arm); ctx.lineTo(pad, pad); ctx.lineTo(pad + arm, pad); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(size - pad - arm, pad); ctx.lineTo(size - pad, pad); ctx.lineTo(size - pad, pad + arm); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(pad, size - pad - arm); ctx.lineTo(pad, size - pad); ctx.lineTo(pad + arm, size - pad); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(size - pad - arm, size - pad); ctx.lineTo(size - pad, size - pad); ctx.lineTo(size - pad, size - pad - arm); ctx.stroke();

          // Large centered calligraphy 墨
          ctx.save();
          ctx.fillStyle = '#24201c';
          ctx.shadowColor = 'rgba(36, 32, 28, 0.16)';
          ctx.shadowBlur = 10;
          ctx.shadowOffsetY = 4;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '400 310px "Ma Shan Zheng", "Kaiti SC", "STKaiti", "KaiTi", serif';
          ctx.fillText('墨', 244, 256);
          ctx.restore();

          // Small vermilion square seal 韵 at bottom-right of 墨
          const sx = 354;
          const sy = 342;
          const sw = 82;
          const sr = 12;
          ctx.fillStyle = '#a83228';
          ctx.beginPath();
          ctx.moveTo(sx + sr, sy);
          ctx.lineTo(sx + sw - sr, sy);
          ctx.quadraticCurveTo(sx + sw, sy, sx + sw, sy + sr);
          ctx.lineTo(sx + sw, sy + sw - sr);
          ctx.quadraticCurveTo(sx + sw, sy + sw, sx + sw - sr, sy + sw);
          ctx.lineTo(sx + sr, sy + sw);
          ctx.quadraticCurveTo(sx, sy + sw, sx, sy + sw - sr);
          ctx.lineTo(sx, sy + sr);
          ctx.quadraticCurveTo(sx, sy, sx + sr, sy);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(251, 246, 236, 0.45)';
          ctx.lineWidth = 2.5;
          ctx.strokeRect(sx + 6, sy + 6, sw - 12, sw - 12);

          ctx.fillStyle = '#fbf6ec';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.font = '600 46px "Ma Shan Zheng", "Noto Serif SC", "Kaiti SC", serif';
          ctx.fillText('韵', sx + sw / 2, sy + sw / 2 + 2);

          const pngDataUrl = c.toDataURL('image/png');
          const isHttpOrigin = location.protocol === 'http:' || location.protocol === 'https:';
          if (!isHttpOrigin) {
            if (dom.appleTouchIconLink) dom.appleTouchIconLink.href = pngDataUrl;
            if (dom.pngIconLink) dom.pngIconLink.href = pngDataUrl;
          }

          // Keep static ./manifest.json on http(s) so iOS Safari shows "Open as Web App"; remove on file://
          if (dom.pwaManifestLink && window.location && window.location.protocol === 'file:') {
            dom.pwaManifestLink.remove();
          }
        } catch (_) {}
      }

      const WRITER_PALETTE = {
        strokeColor: '#191613',
        radicalColor: '#9f3327',
        drawingColor: '#191613',
        outlineColor: '#dcd2be',
        highlightColor: '#c9973b',
        highlightCompleteColor: '#236e56',
        handCore: '#171411',
        handBleed: null,
        handErr: 'rgba(202, 54, 42, 0.85)',
      };

      function getWriterPalette() {
        return WRITER_PALETTE;
      }

      // ============================================================
      // 4 & 5. MOTION SYSTEM — GSAP CORE + FLIP, EXPO EASE-OUT MICRO-INTERACTIONS,
      //        SVG CORNER BRACKETS, ASYMMETRIC TIMELINES & SCROLL-DRIVEN MOTION
      // ============================================================
      const MotionSystem = (() => {
        const isMobileUa = () => /Android.*Mobile|iPhone|iPod/i.test(navigator.userAgent || '');
        let stampFadeTimer = null;
        let stampClearTimer = null;
        let gsapRegistered = false;
        let flipRegistered = false;
        let screenTransitionTl = null;
        let scrollRevealObserver = null;
        let scrollRafId = null;

        function ensureGsap() {
          if (typeof window.gsap === 'undefined') return null;
          if (!gsapRegistered) {
            gsapRegistered = true;
            document.documentElement.classList.add('gsap-ready');
          }
          if (!flipRegistered && typeof window.Flip !== 'undefined') {
            try {
              window.gsap.registerPlugin(window.Flip);
              flipRegistered = true;
            } catch (_) {}
          }
          return {
            gsap: window.gsap,
            Flip: flipRegistered ? window.Flip : null,
          };
        }

        function isUltraLdm() {
          return Boolean(document.body && document.body.classList.contains('ultra-ldm-mode'));
        }

        function isReducedMotion() {
          return isUltraLdm();
        }

        function hasDesktopPointer() {
          return !isMobileUa();
        }

        function isDesktopRichMotion() {
          return hasDesktopPointer() && !isUltraLdm() && window.innerWidth > 767;
        }

        function isPcLivingBg() {
          return hasDesktopPointer() && !isUltraLdm() && window.innerWidth > 767;
        }

        // Inject 4 classical SVG vector corner brackets (⌜ ⌝ ⌞ ⌟) into every .ink-box
        const CORNER_PATHS = {
          tl: 'M 1 13 V 3.5 Q 1 1 3.5 1 H 13',
          tr: 'M 3 1 H 12.5 Q 15 1 15 3.5 V 13',
          bl: 'M 1 3 V 12.5 Q 1 15 3.5 15 H 13',
          br: 'M 3 15 H 12.5 Q 15 15 15 12.5 V 3',
        };

        function initBoxCornersAndSpotlight() {
          const boxes = document.querySelectorAll('.ink-box');
          boxes.forEach((box) => {
            if (!box.querySelector('.box-corner-tl')) {
              ['tl', 'tr', 'bl', 'br'].forEach((pos) => {
                const c = document.createElement('span');
                c.className = `box-corner box-corner-${pos}`;
                c.setAttribute('aria-hidden', 'true');
                c.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path pathLength="100" d="${CORNER_PATHS[pos]}"/></svg>`;
                box.appendChild(c);
              });
            }

            box.addEventListener(
              'pointermove',
              (e) => {
                if (!isDesktopRichMotion() || e.pointerType !== 'mouse') return;
                const rect = box.getBoundingClientRect();
                box.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
                box.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
              },
              { passive: true }
            );
          });
        }

        function pulseBoxCorners(boxes) {
          if (isReducedMotion()) return;
          const list = Array.from(boxes || []).filter((b) => b && b.classList && b.classList.contains('ink-box'));
          list.forEach((box, idx) => {
            if (box._cornerTimer) clearTimeout(box._cornerTimer);
            box.classList.remove('corners-drawn');
            box._cornerTimer = setTimeout(() => {
              box.classList.add('corners-drawn');
              box._cornerTimer = setTimeout(() => {
                box.classList.remove('corners-drawn');
                box._cornerTimer = null;
              }, 780);
            }, 90 + idx * 50);
          });
        }

        // Gentle magnetic pull (3px - 5px) on primary action buttons
        function initMagneticButtons() {
          const buttons = document.querySelectorAll('.magnetic-btn');
          buttons.forEach((btn) => {
            const maxShift = btn.classList.contains('mode-btn') ? 3.2 : 4.6;
            btn.addEventListener(
              'pointermove',
              (e) => {
                if (!isDesktopRichMotion() || e.pointerType !== 'mouse' || btn.disabled) return;
                const rect = btn.getBoundingClientRect();
                if (!rect.width || !rect.height) return;
                const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
                const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);
                const tx = Math.max(-1, Math.min(1, relX)) * maxShift;
                const ty = Math.max(-1, Math.min(1, relY)) * maxShift;
                btn.style.transition =
                  'transform 110ms ease-out, background-color var(--t-fast), border-color var(--t-fast), color var(--t-fast), box-shadow var(--t-fast)';
                btn.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
              },
              { passive: true }
            );

            const resetPull = () => {
              btn.style.transition =
                'transform 360ms var(--ease-ink), background-color var(--t-fast), border-color var(--t-fast), color var(--t-fast), box-shadow var(--t-fast)';
              btn.style.transform = '';
            };

            btn.addEventListener('pointerleave', resetPull, { passive: true });
            btn.addEventListener('pointerup', resetPull, { passive: true });
          });
        }

        // Native OS cursor preserved; global click feedback handled by spawnClickInkRipple on pointerdown

        // Unified GSAP Silk Ease-Out Sliding Ink Pill helper (0.64s expo.out with pure CSS fallback)
        let modeHBlurTl = null;
        let modeHBlurRaf = null;

        function clearHorizontalModeBlur(pill) {
          if (modeHBlurTl) {
            modeHBlurTl.kill();
            modeHBlurTl = null;
          }
          if (modeHBlurRaf) {
            cancelAnimationFrame(modeHBlurRaf);
            modeHBlurRaf = null;
          }
          const pillBlurNode = document.getElementById('moyun-hblur-pill-node');
          if (pillBlurNode) pillBlurNode.setAttribute('stdDeviation', '0 0');
          if (pill) pill.style.filter = '';
        }

        function slideInkPill(pill, targetEl, instant = false) {
          if (!pill || !targetEl) return;
          const left = targetEl.offsetLeft;
          const w = targetEl.offsetWidth;
          if (w <= 0) return;

          const firstSnap = !pill.dataset.pillReady;
          pill.dataset.pillReady = '1';
          const prevLeft = Number.isFinite(parseFloat(pill.dataset.pillLeft)) ? parseFloat(pill.dataset.pillLeft) : left;
          pill.dataset.pillLeft = String(left);

          const noAnim = instant || firstSnap || isReducedMotion();
          const lib = ensureGsap();
          const isModePill = pill.id === 'mode-pill-indicator';
          const dist = Math.abs(left - prevLeft);
          const pillBlurNode = document.getElementById('moyun-hblur-pill-node');

          if (isModePill) {
            clearHorizontalModeBlur(pill);
          }

          if (lib && lib.gsap) {
            const gsap = lib.gsap;
            if (noAnim || dist < 1) {
              gsap.killTweensOf(pill);
              gsap.set(pill, { x: left, width: w, scaleX: 1, scaleY: 1, opacity: 1, clearProps: 'filter' });
            } else if (isModePill && pillBlurNode && !document.body.classList.contains('ldm-mode')) {
              gsap.killTweensOf(pill);

              const peakPillX = Math.min(30, 16 + dist / 24);
              const stretchX = Math.min(1.24, 1.09 + dist / 880);
              const travelDur = 0.52;
              const peakAt = 0.075;
              const blurProxy = { px: 0 };

              pill.style.filter = 'url(#moyun-hblur-pill)';

              const tl = gsap.timeline({
                onComplete: () => {
                  modeHBlurTl = null;
                  pillBlurNode.setAttribute('stdDeviation', '0 0');
                  gsap.set(pill, { scaleX: 1, scaleY: 1, opacity: 1, clearProps: 'filter' });
                },
              });
              modeHBlurTl = tl;

              // Pill horizontal travel + horizontal-only stretch (scaleY locked at 1, text untouched)
              tl.to(pill, { x: left, width: w, duration: travelDur, ease: 'expo.out' }, 0);
              tl.to(pill, { scaleX: stretchX, scaleY: 1, opacity: 0.86, duration: peakAt, ease: 'power2.out' }, 0);
              tl.to(pill, { scaleX: 1, scaleY: 1, opacity: 1, duration: travelDur - peakAt, ease: 'expo.out' }, peakAt);

              // Pure horizontal SVG feGaussianBlur on pill only (stdDeviation="X 0" -> strictly 0 vertical blur!)
              tl.to(
                blurProxy,
                {
                  px: peakPillX,
                  duration: peakAt,
                  ease: 'power2.out',
                  onUpdate: () => {
                    pillBlurNode.setAttribute('stdDeviation', `${blurProxy.px.toFixed(2)} 0`);
                  },
                },
                0
              );
              tl.to(
                blurProxy,
                {
                  px: 0,
                  duration: travelDur - peakAt,
                  ease: 'expo.out',
                  onUpdate: () => {
                    pillBlurNode.setAttribute('stdDeviation', `${blurProxy.px.toFixed(2)} 0`);
                  },
                },
                peakAt
              );
            } else {
              gsap.killTweensOf(pill);
              gsap.to(pill, {
                x: left,
                width: w,
                duration: 0.48,
                ease: 'expo.out',
                overwrite: 'auto',
              });
            }
          } else {
            pill.style.width = `${w}px`;
            pill.style.transform = `translate3d(${left}px, 0, 0)`;
            if (isModePill && !noAnim && dist >= 1 && pillBlurNode) {
              const peakPillX = Math.min(28, 15 + dist / 24);
              const startTime = performance.now();
              const dur = 420;
              pill.style.filter = 'url(#moyun-hblur-pill)';
              const step = (now) => {
                const t = Math.min(1, (now - startTime) / dur);
                const env = t < 0.2 ? t / 0.2 : Math.pow(1 - (t - 0.2) / 0.8, 2.2);
                pillBlurNode.setAttribute('stdDeviation', `${(peakPillX * env).toFixed(2)} 0`);
                if (t < 1) {
                  modeHBlurRaf = requestAnimationFrame(step);
                } else {
                  clearHorizontalModeBlur(pill);
                }
              };
              modeHBlurRaf = requestAnimationFrame(step);
            }
          }
        }

        // Sliding Ink Pill for 5-Mode Switcher (歌曲 ⇄ 文章 ⇄ 修习 ⇄ 部 ⇄ ★)
        function updateModePill(instant = false) {
          const activeBtn =
            state.mode === 'dev'
              ? dom.btnModeDev
              : state.mode === 'starred'
              ? dom.btnModeStarred
              : state.mode === 'radicals'
              ? dom.btnModeRadicals
              : state.mode === 'roadmap'
              ? dom.btnModeRoadmap
              : state.mode === 'article'
              ? dom.btnModeArticle
              : dom.btnModeSong;
          slideInkPill(dom.modePillIndicator, activeBtn, instant);
        }

        // Sliding Ink Pill for Roadmap HSK Level Tabs (HSK 1 / HSK 2 / HSK 3)
        function updateRoadmapHskPill(instant = false) {
          const activeTab = dom.roadmapHskTabs.find((b) => Number(b.dataset.rmLevel) === state.roadmapLevel);
          slideInkPill(dom.roadmapHskPill, activeTab, instant);
        }

        // Sliding Ink Pill for Screen 2 Interaction Mode (查词 ⇄ 快选)
        function updateMapModePill(instant = false) {
          const activeBtn = state.mapInteractMode === 'quick' ? dom.btnMapModeQuick : dom.btnMapModeLookup;
          slideInkPill(dom.mapModePillIndicator, activeBtn, instant);
        }

        // Sliding Ink Pill for Screen 3 Stage Stepper (一阶 / 二阶 / 三阶)
        function updateStagePill(stageNum, hidePill = false, instant = false) {
          const pill = dom.stagePillIndicator;
          if (!pill) return;
          if (hidePill) {
            pill.classList.add('hidden');
            return;
          }
          const activeEl = dom[`stepInd${stageNum}`];
          if (!activeEl) return;
          pill.classList.remove('hidden');
          slideInkPill(pill, activeEl, instant);
        }

        // Global Click Ink Ripple at exact click/tap coordinate (Fixed GPU ring, 360ms self-removing)
        function spawnClickInkRipple(clientX, clientY) {
          if (isReducedMotion() || !Number.isFinite(clientX) || !Number.isFinite(clientY)) return;
          const r = document.createElement('span');
          r.className = 'click-ink-ripple';
          r.style.left = `${clientX}px`;
          r.style.top = `${clientY}px`;
          document.body.appendChild(r);
          setTimeout(() => r.remove(), 380);
        }

        // Red Stamp Slam ("Cộp!" — GSAP power4.out 2.2 -> 1) + Gold Dust & Ink Burst on Screen 3
        function triggerWordCompletionStampAndBurst(showPlusOne = false) {
          if (isReducedMotion()) return;
          const overlay = dom.stampOverlay;
          const stageEl = dom.writerStage;
          if (!overlay || !stageEl) return;

          clearTimeout(stampFadeTimer);
          clearTimeout(stampClearTimer);
          overlay.innerHTML = '';

          const stId = window.__moyunStampId || 'stamp_default';
          let sealChar = state.stampToggle++ % 2 === 0 ? '过' : '善';
          let extraStampCls = '';
          if (stId === 'stamp_jue') {
            sealChar = '绝';
          } else if (stId === 'stamp_ding') {
            sealChar = '顶';
            extraStampCls = ' stamp-style-oval';
          } else if (stId === 'stamp_wen') {
            sealChar = '稳';
            extraStampCls = ' stamp-style-wen stamp-anim-t1';
          } else if (stId === 'stamp_cai') {
            sealChar = '才';
            extraStampCls = ' stamp-style-round-solid stamp-anim-t1';
          } else if (stId === 'stamp_ba') {
            sealChar = '霸';
            extraStampCls = ' stamp-style-ba stamp-anim-t2';
          } else if (stId === 'stamp_zhuangyuan') {
            sealChar = '状元';
            extraStampCls = ' stamp-style-tall stamp-anim-t2';
          } else if (stId === 'stamp_yulan') {
            sealChar = '御览';
            extraStampCls = ' stamp-style-yulan stamp-anim-t3';
          } else if (stId === 'stamp_ziwei') {
            sealChar = '紫微';
            extraStampCls = ' stamp-style-ziwei stamp-anim-t3';
          } else if (stId === 'stamp_shen') {
            sealChar = '神';
            extraStampCls = ' stamp-style-imperial stamp-anim-t2';
          } else if (stId === 'stamp_custom') {
            const rawNm = (state.userProfile && state.userProfile.name) ? String(state.userProfile.name).trim() : '墨';
            const parts = rawNm.split(/\s+/).filter(Boolean);
            sealChar = parts.length >= 2
              ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
              : Array.from(rawNm).slice(0, 2).join('').toUpperCase() || '印';
            extraStampCls = ' stamp-style-custom';
          }
          const seal = document.createElement('div');
          seal.className = 'stamp-seal-pop' + extraStampCls;
          seal.textContent = sealChar;
          if (showPlusOne) {
            const plus = document.createElement('span');
            plus.className = 'stamp-plus-badge';
            plus.textContent = '+1';
            seal.appendChild(plus);
          }
          overlay.appendChild(seal);
          if (stId === 'stamp_ziwei' && typeof window.__moyunSpawnBurst === 'function') {
            setTimeout(() => {
              const sr = seal.getBoundingClientRect();
              if (sr.width > 0) {
                window.__moyunSpawnBurst('stamp_ziwei_slam', sr.left + sr.width * 0.5, sr.top + sr.height * 0.5);
              }
            }, 145);
          }

          // 2px crisp impact shake on writing stage
          stageEl.classList.remove('stamp-impact');
          void stageEl.offsetWidth;
          stageEl.classList.add('stamp-impact');

          const lib = ensureGsap();
          if (lib && lib.gsap) {
            seal.classList.add('gsap-driven');
            lib.gsap.fromTo(
              seal,
              { scale: 2.2, rotation: -16, opacity: 0 },
              { scale: 1, rotation: -8, opacity: 0.96, duration: 0.34, ease: 'power4.out' }
            );
            stampFadeTimer = setTimeout(() => {
              lib.gsap.to(seal, {
                scale: 0.94,
                opacity: 0,
                duration: 0.24,
                ease: 'power2.in',
                onComplete: () => {
                  overlay.innerHTML = '';
                  stageEl.classList.remove('stamp-impact');
                },
              });
            }, 560);
          } else {
            stampFadeTimer = setTimeout(() => {
              seal.classList.add('fade-out');
            }, 560);
            stampClearTimer = setTimeout(() => {
              overlay.innerHTML = '';
              stageEl.classList.remove('stamp-impact');
            }, 820);
          }

          // Burst particles (18 on PC, 8 on Mobile) radiating from writing stage center
          const rect = stageEl.getBoundingClientRect();
          const cx = rect.left + rect.width * 0.5;
          const cy = rect.top + rect.height * 0.5;
          const count = isDesktopRichMotion() ? 18 : 8;
          const frag = document.createDocumentFragment();
          const particles = [];

          for (let i = 0; i < count; i++) {
            const p = document.createElement('span');
            const kind = i % 3 === 0 ? 'gold' : i % 3 === 1 ? 'ink' : 'cinnabar';
            p.className = `burst-particle ${kind}`;
            const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.38;
            const dist = (isDesktopRichMotion() ? 64 : 44) + Math.random() * (isDesktopRichMotion() ? 78 : 42);
            const size = (kind === 'gold' ? 5.5 : 4.5) + Math.random() * 4;
            const dur = 500 + Math.floor(Math.random() * 200);
            p.style.left = `${cx}px`;
            p.style.top = `${cy}px`;
            p.style.width = `${size.toFixed(1)}px`;
            p.style.height = `${size.toFixed(1)}px`;
            p.style.setProperty('--bx', `${(Math.cos(angle) * dist).toFixed(1)}px`);
            p.style.setProperty('--by', `${(Math.sin(angle) * dist).toFixed(1)}px`);
            p.style.setProperty('--bs', `${(0.2 + Math.random() * 0.35).toFixed(2)}`);
            p.style.setProperty('--bd', `${dur}ms`);
            frag.appendChild(p);
            particles.push(p);
          }
          document.body.appendChild(frag);
          setTimeout(() => {
            particles.forEach((p) => p.remove());
          }, 740);

          // 1 subtle ink shockwave ring on background canvas
          if (typeof ShuiMoBackground !== 'undefined' && ShuiMoBackground.triggerBurstRing) {
            ShuiMoBackground.triggerBurstRing(cx, cy);
          }
        }

        // Staggered Entrance with Boosted Interaction Motion Blur (10px -> 0, scale 0.97 -> 1, 340ms, mandatory clearProps)
        function triggerStaggeredEntrance(screenEl) {
          if (!screenEl) return;
          const items = Array.from(screenEl.querySelectorAll('.stagger-item')).filter((el) => {
            if (el.classList.contains('hidden')) return false;
            if (el.classList.contains('collapsed')) return false;
            return true;
          });
          if (items.length === 0 || isReducedMotion()) return;

          const lib = ensureGsap();
          if (lib && lib.gsap) {
            lib.gsap.killTweensOf(items);
            lib.gsap.fromTo(
              items,
              { y: 10, scale: 0.97, opacity: 0, filter: 'blur(10px)' },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                filter: 'blur(0px)',
                duration: 0.34,
                stagger: 0.03,
                ease: 'power3.out',
                overwrite: 'auto',
                onComplete: () => {
                  lib.gsap.set(items, { clearProps: 'transform,opacity,filter' });
                },
              }
            );
            pulseBoxCorners(items);
            return;
          }

          // Pure CSS offline fallback (340ms Motion Blur staged via rAF)
          items.forEach((el, idx) => {
            if (el._staggerCleanupTimer) {
              clearTimeout(el._staggerCleanupTimer);
              el._staggerCleanupTimer = null;
            }
            el.classList.remove('motion-blur-in');
            el.style.animationDelay = `${idx * 26}ms`;
          });
          requestAnimationFrame(() => {
            items.forEach((el, idx) => {
              el.classList.add('motion-blur-in');
              const finishCleanup = () => {
                el.classList.remove('motion-blur-in');
                el.style.animationDelay = '';
                el.style.filter = '';
                if (el._staggerCleanupTimer) {
                  clearTimeout(el._staggerCleanupTimer);
                  el._staggerCleanupTimer = null;
                }
              };
              el._staggerCleanupTimer = setTimeout(finishCleanup, idx * 26 + 380);
            });
          });
          pulseBoxCorners(items);
        }

        // Asymmetric Screen Transition Timeline (Quick fade-out -> 240ms Motion Blur entrance + clearProps)
        function transitionScreens(fromEl, toEl, onMidSwap) {
          const lib = ensureGsap();
          if (screenTransitionTl) {
            screenTransitionTl.kill();
            screenTransitionTl = null;
          }

          const finishMidSwap = () => {
            if (typeof onMidSwap === 'function') onMidSwap();
            syncReadingProgressVisibility();
            if (toEl === dom.screenSetup) {
              requestAnimationFrame(() => updateModePill(true));
            } else if (toEl === dom.screenMap) {
              requestAnimationFrame(() => updateMapModePill(true));
            }
          };

          if (!lib || !lib.gsap || isReducedMotion() || !fromEl || fromEl === toEl || fromEl.classList.contains('hidden')) {
            finishMidSwap();
            triggerStaggeredEntrance(toEl);
            return;
          }

          const gsap = lib.gsap;
          screenTransitionTl = gsap.timeline({
            onComplete: () => {
              screenTransitionTl = null;
            },
          });

          screenTransitionTl.to(fromEl, {
            opacity: 0,
            filter: 'blur(2px)',
            duration: 0.16,
            ease: 'power2.inOut',
            onComplete: () => {
              gsap.set(fromEl, { clearProps: 'opacity,transform,filter' });
              finishMidSwap();
              triggerStaggeredEntrance(toEl);
            },
          });
        }

        // Unified 3-Mode Panel Swap (240ms Motion Blur: translateY(8px) + opacity 0 + blur(3px) -> crisp)
        let modeSwapTl = null;
        function animateModePanelSwap(fromEl, toEl, onMidSwap, onAfterShow) {
          const lib = ensureGsap();
          if (modeSwapTl) {
            modeSwapTl.kill();
            modeSwapTl = null;
          }
          if (lib && lib.gsap) {
            if (fromEl) lib.gsap.killTweensOf(fromEl);
            if (toEl) lib.gsap.killTweensOf(toEl);
          }

          const runIn = () => {
            if (typeof onMidSwap === 'function') onMidSwap();
            if (!toEl || isReducedMotion()) {
              if (toEl && lib && lib.gsap) lib.gsap.set(toEl, { clearProps: 'opacity,transform,filter' });
              if (typeof onAfterShow === 'function') onAfterShow();
              return;
            }
            if (lib && lib.gsap) {
              lib.gsap.fromTo(
                toEl,
                { opacity: 0, y: 8, filter: 'blur(3px)' },
                {
                  opacity: 1,
                  y: 0,
                  filter: 'blur(0px)',
                  duration: 0.24,
                  ease: 'power3.out',
                  overwrite: 'auto',
                  onComplete: () => {
                    lib.gsap.set(toEl, { clearProps: 'opacity,transform,filter' });
                    if (typeof onAfterShow === 'function') onAfterShow();
                  },
                }
              );
              const staggerCards = Array.from(toEl.querySelectorAll('.stagger-item')).filter(
                (el) => !el.classList.contains('hidden') && !el.classList.contains('collapsed')
              );
              if (staggerCards.length > 0) {
                pulseBoxCorners(staggerCards);
              }
              return;
            }
            // Pure CSS fallback when offline (240ms Motion Blur)
            toEl.style.transition = 'none';
            toEl.style.opacity = '0';
            toEl.style.transform = 'translate3d(0, 8px, 0)';
            toEl.style.filter = 'blur(3px)';
            void toEl.offsetWidth;
            toEl.style.transition =
              'opacity 240ms cubic-bezier(0.22, 1, 0.36, 1), transform 240ms cubic-bezier(0.22, 1, 0.36, 1), filter 240ms cubic-bezier(0.22, 1, 0.36, 1)';
            toEl.style.opacity = '1';
            toEl.style.transform = 'translate3d(0, 0, 0)';
            toEl.style.filter = 'blur(0px)';
            setTimeout(() => {
              toEl.style.transition = '';
              toEl.style.opacity = '';
              toEl.style.transform = '';
              toEl.style.filter = '';
              if (typeof onAfterShow === 'function') onAfterShow();
            }, 260);
          };

          if (!fromEl || fromEl === toEl || fromEl.classList.contains('hidden') || isReducedMotion() || !lib || !lib.gsap) {
            if (fromEl && lib && lib.gsap) lib.gsap.set(fromEl, { clearProps: 'opacity,transform,filter' });
            runIn();
            return;
          }

          const gsap = lib.gsap;
          modeSwapTl = gsap.timeline({
            onComplete: () => {
              modeSwapTl = null;
            },
          });
          modeSwapTl.to(fromEl, {
            opacity: 0,
            y: 6,
            filter: 'blur(2px)',
            duration: 0.14,
            ease: 'power2.inOut',
            onComplete: () => {
              gsap.set(fromEl, { clearProps: 'opacity,transform,filter' });
              runIn();
            },
          });
        }

        // PC-Only GSAP Flip Layout Slide when toggling Article Translation Card (Mobile: lightweight opacity + y)
        function animateTransCardToggle(showTrans, applyDomToggle) {
          const mapCard = dom.textMapContainer;
          const transCard = dom.articleTransCard;
          if (!mapCard || !transCard) {
            if (typeof applyDomToggle === 'function') applyDomToggle();
            return;
          }

          const lib = ensureGsap();
          const usePcFlip = Boolean(
            lib && lib.gsap && lib.Flip && !isReducedMotion() && window.innerWidth >= 1024 && finePointerMq.matches
          );

          if (usePcFlip) {
            const flipState = lib.Flip.getState(mapCard);
            if (typeof applyDomToggle === 'function') applyDomToggle();
            lib.Flip.from(flipState, {
              duration: 0.56,
              ease: 'expo.out',
              simple: true,
              onComplete: () => {
                lib.gsap.set(mapCard, { clearProps: 'transform' });
              },
            });

            if (showTrans) {
              lib.gsap.killTweensOf(transCard);
              lib.gsap.fromTo(
                transCard,
                { x: 16, opacity: 0 },
                {
                  x: 0,
                  opacity: 1,
                  duration: 0.56,
                  ease: 'expo.out',
                  onComplete: () => {
                    lib.gsap.set(transCard, { clearProps: 'transform,opacity' });
                  },
                }
              );
              pulseBoxCorners([transCard]);
            }
            return;
          }

          // Mobile (<= 768px) or offline fallback: zero Flip layout thrash, lightweight opacity + translateY
          if (typeof applyDomToggle === 'function') applyDomToggle();
          if (showTrans && !isReducedMotion()) {
            if (lib && lib.gsap) {
              lib.gsap.killTweensOf(transCard);
              lib.gsap.fromTo(
                transCard,
                { y: 10, opacity: 0 },
                {
                  y: 0,
                  opacity: 1,
                  duration: 0.52,
                  ease: 'expo.out',
                  onComplete: () => {
                    lib.gsap.set(transCard, { clearProps: 'transform,opacity' });
                  },
                }
              );
            } else {
              if (transCard._transSpringTimer) clearTimeout(transCard._transSpringTimer);
              transCard.classList.remove('trans-mobile-open');
              void transCard.offsetWidth;
              transCard.classList.add('trans-mobile-open');
              transCard._transSpringTimer = setTimeout(() => {
                transCard.classList.remove('trans-mobile-open');
                transCard._transSpringTimer = null;
              }, 540);
            }
          }
        }

        // Calm Silk Popover (PC) / Bottom Sheet (Mobile) Open & Close
        function animatePopoverOpen() {
          const pop = dom.wordPopover;
          const backdrop = dom.popoverBackdrop;
          if (!pop || !backdrop) return;

          backdrop.classList.add('open');
          pop.classList.add('open');

          const lib = ensureGsap();
          if (!lib || !lib.gsap || isReducedMotion()) {
            if (lib && lib.gsap) lib.gsap.set(pop, { clearProps: 'transform,opacity,filter,pointerEvents' });
            else {
              pop.style.transform = '';
              pop.style.opacity = '';
              pop.style.filter = '';
              pop.style.pointerEvents = '';
            }
            return;
          }
          const gsap = lib.gsap;
          gsap.killTweensOf(pop);

          const isMobileSheet = window.innerWidth <= 768;
          if (isMobileSheet) {
            gsap.fromTo(
              pop,
              { yPercent: 100, y: 0, scale: 1, opacity: 0.78 },
              { yPercent: 0, opacity: 1, duration: 0.52, ease: 'expo.out', overwrite: 'auto' }
            );
          } else {
            gsap.fromTo(
              pop,
              { yPercent: 0, y: 14, scale: 0.945, opacity: 0, filter: 'blur(18px)' },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                filter: 'blur(0px)',
                duration: 0.38,
                ease: 'expo.out',
                overwrite: 'auto',
                onComplete: () => {
                  gsap.set(pop, { clearProps: 'filter' });
                },
              }
            );
          }
        }

        function animatePopoverClose() {
          const pop = dom.wordPopover;
          const backdrop = dom.popoverBackdrop;
          if (!pop || !backdrop) return;

          const lib = ensureGsap();
          if (!lib || !lib.gsap || isReducedMotion() || !pop.classList.contains('open')) {
            backdrop.classList.remove('open');
            pop.classList.remove('open');
            if (lib && lib.gsap) lib.gsap.set(pop, { clearProps: 'transform,opacity,filter' });
            return;
          }

          const gsap = lib.gsap;
          gsap.killTweensOf(pop);
          pop.style.pointerEvents = 'none';
          const isMobileSheet = window.innerWidth <= 768;

          gsap.to(pop, {
            yPercent: isMobileSheet ? 100 : 0,
            y: isMobileSheet ? 0 : 6,
            scale: isMobileSheet ? 1 : 0.98,
            opacity: 0,
            duration: 0.24,
            ease: 'power2.inOut',
            overwrite: 'auto',
            onComplete: () => {
              backdrop.classList.remove('open');
              pop.classList.remove('open');
              pop.style.pointerEvents = '';
              gsap.set(pop, { clearProps: 'transform,opacity,filter' });
            },
          });
        }

        // ============================================================
        // 2-WAY SCROLL REVEAL PER BOX (IntersectionObserver: Fade + Rise, 60fps, Zero Scroll Blur)
        // ============================================================
        let windowBoxRevealObserver = null;
        const scopedRevealObservers = new WeakMap();

        function ensureBoxRevealObserver(scrollRoot = null) {
          if (typeof IntersectionObserver === 'undefined') return null;
          if (!scrollRoot) {
            if (!windowBoxRevealObserver) {
              windowBoxRevealObserver = new IntersectionObserver(
                (entries) => {
                  entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                      entry.target.classList.add('is-revealed');
                    } else {
                      entry.target.classList.remove('is-revealed');
                    }
                  });
                },
                { threshold: 0.01, rootMargin: '40px 0px -10px 0px' }
              );
            }
            return windowBoxRevealObserver;
          }
          if (!scopedRevealObservers.has(scrollRoot)) {
            const obs = new IntersectionObserver(
              (entries) => {
                entries.forEach((entry) => {
                  if (entry.isIntersecting) {
                    entry.target.classList.add('is-revealed');
                  } else {
                    entry.target.classList.remove('is-revealed');
                  }
                });
              },
              { root: scrollRoot, threshold: 0.01, rootMargin: '40px 0px -10px 0px' }
            );
            scopedRevealObservers.set(scrollRoot, obs);
          }
          return scopedRevealObservers.get(scrollRoot);
        }

        function forceRevealInViewport(boxes, scrollRoot = null) {
          const vpTop = scrollRoot ? scrollRoot.getBoundingClientRect().top : 0;
          const vpBottom = scrollRoot ? scrollRoot.getBoundingClientRect().bottom : (window.innerHeight || 800);
          boxes.forEach((box) => {
            const rect = box.getBoundingClientRect();
            if (rect.height > 0 && rect.bottom > vpTop - 40 && rect.top < vpBottom + 40) {
              box.classList.add('is-revealed');
            }
          });
        }

        function observeRevealBoxes(container = document, scrollRoot = null) {
          const scope = container || document;
          const boxes = Array.from(scope.querySelectorAll('.reveal-box'));
          if (boxes.length === 0) return;

          if (isReducedMotion() || typeof IntersectionObserver === 'undefined') {
            boxes.forEach((box) => box.classList.add('is-revealed'));
            return;
          }

          const obs = ensureBoxRevealObserver(scrollRoot);
          boxes.forEach((box) => {
            if (obs) obs.observe(box);
          });

          // Immediately reveal boxes already inside viewport (+ rAF safety pass to prevent stuck invisible on PC/iOS)
          forceRevealInViewport(boxes, scrollRoot);
          requestAnimationFrame(() => forceRevealInViewport(boxes, scrollRoot));
        }

        // Scroll-Driven Reading Progress Bar & PC Bg Parallax (ZERO scroll blur!)
        function updateScrollMotionFrame() {
          scrollRafId = null;
          const docEl = document.documentElement;
          const scrollY = Math.max(0, window.scrollY || docEl.scrollTop || 0);

          const isMapVisible = dom.screenMap && !dom.screenMap.classList.contains('hidden');
          if (!isMapVisible) {
            if (dom.readingProgressBar) {
              dom.readingProgressBar.classList.remove('active');
              dom.readingProgressBar.style.transform = 'scaleX(0)';
            }
            if (dom.bgScrollParallaxWrap) {
              dom.bgScrollParallaxWrap.style.transform = 'translate3d(0, 0, 0)';
            }
            return;
          }

          const maxScroll = Math.max(0, docEl.scrollHeight - window.innerHeight);
          const progress = maxScroll > 24 ? Math.min(1, scrollY / maxScroll) : 0;

          if (dom.readingProgressBar) {
            dom.readingProgressBar.classList.toggle('active', maxScroll > 24);
            dom.readingProgressBar.style.transform = `scaleX(${progress.toFixed(4)})`;
          }

          // Subtle Background Scroll Parallax strictly on PC (>= 1024px & fine pointer) on isolated wrapper
          if (dom.bgScrollParallaxWrap) {
            if (isPcLivingBg() && maxScroll > 24) {
              const offset = -(progress * 34);
              dom.bgScrollParallaxWrap.style.transform = `translate3d(0, ${offset.toFixed(2)}px, 0)`;
            } else {
              dom.bgScrollParallaxWrap.style.transform = 'translate3d(0, 0, 0)';
            }
          }
        }

        function scheduleScrollMotion() {
          if (!scrollRafId) {
            scrollRafId = requestAnimationFrame(updateScrollMotionFrame);
          }
        }

        function syncReadingProgressVisibility() {
          scheduleScrollMotion();
        }

        function setupMapScrollReveal(containerEl) {
          if (scrollRevealObserver) {
            scrollRevealObserver.disconnect();
            scrollRevealObserver = null;
          }
          if (!containerEl || isReducedMotion() || typeof IntersectionObserver === 'undefined') {
            scheduleScrollMotion();
            return;
          }

          const lines = Array.from(containerEl.querySelectorAll('.text-map-line'));
          if (lines.length === 0) {
            scheduleScrollMotion();
            return;
          }

          const foldY = window.innerHeight * 1.03;
          const belowFold = [];
          lines.forEach((line) => {
            const rect = line.getBoundingClientRect();
            if (rect.top >= foldY) {
              line.classList.add('scroll-reveal-pending');
              belowFold.push(line);
            }
          });

          if (belowFold.length === 0) {
            scheduleScrollMotion();
            return;
          }

          scrollRevealObserver = new IntersectionObserver(
            (entries, obs) => {
              const lib = ensureGsap();
              entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                const el = entry.target;
                obs.unobserve(el);
                if (lib && lib.gsap && !isReducedMotion()) {
                  el.classList.remove('scroll-reveal-pending');
                  lib.gsap.fromTo(
                    el,
                    { y: 10, opacity: 0 },
                    {
                      y: 0,
                      opacity: 1,
                      duration: 0.56,
                      ease: 'expo.out',
                      overwrite: 'auto',
                      onComplete: () => {
                        lib.gsap.set(el, { clearProps: 'transform,opacity' });
                      },
                    }
                  );
                } else {
                  el.classList.add('scroll-reveal-in');
                  el.classList.remove('scroll-reveal-pending');
                  setTimeout(() => el.classList.remove('scroll-reveal-in'), 580);
                }
              });
            },
            { threshold: 0.08 }
          );

          belowFold.forEach((el) => scrollRevealObserver.observe(el));
          scheduleScrollMotion();
        }

        // Boosted Interaction Motion Blur for prompt/word updates & interactive panes (10px -> 0, 340ms, clears filter cleanly)
        function playInteractionBlur(el) {
          if (!el || isReducedMotion()) return;
          if (el._interBlurRaf) {
            cancelAnimationFrame(el._interBlurRaf);
            el._interBlurRaf = null;
          }
          if (el._interBlurTimer) {
            clearTimeout(el._interBlurTimer);
            el._interBlurTimer = null;
          }
          el.classList.remove('motion-blur-in', 'tab-animating');
          el.classList.add('tab-animating');
          el._interBlurRaf = requestAnimationFrame(() => {
            el._interBlurRaf = null;
            el.classList.add('motion-blur-in');
            const done = () => {
              if (el._interBlurTimer) {
                clearTimeout(el._interBlurTimer);
                el._interBlurTimer = null;
              }
              el.classList.remove('motion-blur-in', 'tab-animating');
              el.style.filter = '';
            };
            const onEnd = (ev) => {
              if (ev.target !== el) return;
              el.removeEventListener('animationend', onEnd);
              done();
            };
            el.addEventListener('animationend', onEnd);
            el._interBlurTimer = setTimeout(() => {
              el.removeEventListener('animationend', onEnd);
              done();
            }, 390);
          });
        }

        function triggerMaskedReveal(elements) {
          if (isReducedMotion()) return;
          const list = (Array.isArray(elements) ? elements : [elements]).filter(Boolean);
          if (list.length === 0) return;

          const lib = ensureGsap();
          if (lib && lib.gsap) {
            lib.gsap.fromTo(
              list,
              { y: 10, scale: 0.97, opacity: 0, filter: 'blur(10px)' },
              {
                y: 0,
                scale: 1,
                opacity: 1,
                filter: 'blur(0px)',
                duration: 0.34,
                stagger: 0.03,
                ease: 'power3.out',
                overwrite: 'auto',
                onComplete: () => {
                  lib.gsap.set(list, { clearProps: 'transform,opacity,filter' });
                },
              }
            );
            return;
          }

          list.forEach((el) => playInteractionBlur(el));
        }

        // GPU-only 260ms compositor reveal for Roadmap topic blocks & stage detail cards (no tall-container blur)
        function animateRoadmapReveal(containerEl, selector = null) {
          if (!containerEl || isReducedMotion()) return;
          const targets = selector
            ? Array.from(containerEl.querySelectorAll(selector)).slice(0, 12)
            : [containerEl];
          if (targets.length === 0) return;
          const lib = ensureGsap();
          if (lib && lib.gsap) {
            lib.gsap.killTweensOf(targets);
            lib.gsap.fromTo(
              targets,
              { y: 12, opacity: 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.26,
                stagger: targets.length > 1 ? 0.018 : 0,
                ease: 'power3.out',
                overwrite: 'auto',
                onComplete: () => {
                  lib.gsap.set(targets, { clearProps: 'transform,opacity' });
                },
              }
            );
            return;
          }
          targets.forEach((el) => {
            el.classList.remove('mode-fade-in', 'tab-animating');
            el.classList.add('mode-pre-enter', 'tab-animating');
          });
          requestAnimationFrame(() => {
            targets.forEach((el, idx) => {
              el.classList.remove('mode-pre-enter');
              el.style.animationDelay = `${idx * 18}ms`;
              el.classList.add('mode-fade-in');
              setTimeout(() => {
                el.classList.remove('mode-fade-in', 'tab-animating');
                el.style.animationDelay = '';
              }, idx * 18 + 290);
            });
          });
        }

        function init() {
          ensureGsap();
          if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => {
              ensureGsap();
              updateModePill(true);
            }, { once: true });
          }

          initBoxCornersAndSpotlight();
          initMagneticButtons();

          // Tag main Song & Article modular cards with Scroll Reveal (.reveal-box)
          if (dom.setupForm) {
            dom.setupForm.querySelectorAll('.mod-card').forEach((card) => card.classList.add('reveal-box'));
            observeRevealBoxes(dom.setupForm);
          }

          const syncPills = () => {
            ensureGsap();
            updateModePill(true);
            if (state.mode === 'roadmap' && dom.roadmapOverviewView && !dom.roadmapOverviewView.classList.contains('hidden')) {
              updateRoadmapHskPill(true);
            }
            if (!dom.screenMap.classList.contains('hidden')) {
              updateMapModePill(true);
            }
            if (!dom.screenPractice.classList.contains('hidden') && dom.summaryCard.classList.contains('hidden')) {
              updateStagePill(state.stage, false, true);
            }
            scheduleScrollMotion();
          };

          window.addEventListener('resize', syncPills, { passive: true });
          window.addEventListener('scroll', scheduleScrollMotion, { passive: true });
          if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(syncPills);
          }
        }

        return {
          init,
          ensureGsap,
          isDesktopRichMotion,
          isPcLivingBg,
          isReducedMotion,
          updateModePill,
          updateRoadmapHskPill,
          updateMapModePill,
          updateStagePill,
          spawnClickInkRipple,
          triggerWordCompletionStampAndBurst,
          triggerStaggeredEntrance,
          transitionScreens,
          animateModePanelSwap,
          animateTransCardToggle,
          animatePopoverOpen,
          animatePopoverClose,
          setupMapScrollReveal,
          observeRevealBoxes,
          playInteractionBlur,
          syncReadingProgressVisibility,
          triggerMaskedReveal,
          pulseBoxCorners,
          animateRoadmapReveal,
        };
      })();

      // ============================================================
      // INTRO ANIMATION CONTROLLER (ONCE PER SESSION VIA sessionStorage, ~1.3s, CLICK TO SKIP)
      // ============================================================
      const IntroController = (() => {
        const SESSION_KEY = 'moyun_intro_seen_v2';
        let dismissed = false;
        let uiRevealed = false;
        let fadingLeavesForMode = false;
        let dissolveTimer = null;
        let finishTimer = null;
        let rafId = null;

        function markSeen() {
          try { sessionStorage.setItem(SESSION_KEY, '1'); } catch (_) {}
        }

        function alreadySeen() {
          try { return sessionStorage.getItem(SESSION_KEY) === '1'; } catch (_) { return false; }
        }

        function revealMainUiOnce() {
          if (uiRevealed) return;
          uiRevealed = true;
          MotionSystem.triggerStaggeredEntrance(dom.screenSetup);
          requestAnimationFrame(() => MotionSystem.updateModePill());
        }

        function stopGinkgoAnim() {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        }

        function finishHide() {
          stopGinkgoAnim();
          clearTimeout(finishTimer);
          const devO = document.getElementById('dev-login-intro');
          const admO = document.getElementById('admin-login-intro');
          const otherIntroActive =
            (devO && devO.getAttribute('aria-hidden') === 'false') ||
            (admO && admO.getAttribute('aria-hidden') === 'false');
          if (!otherIntroActive) {
            document.documentElement.classList.remove('intro-fullscreen-lock');
            document.body.classList.remove('intro-fullscreen-lock');
          }
          if (dom.introOverlay) {
            dom.introOverlay.style.display = 'none';
            dom.introOverlay.style.pointerEvents = 'none';
          }
          revealMainUiOnce();
        }

        function dismiss(instantSkip = false) {
          if (dismissed) return;
          dismissed = true;
          clearTimeout(dissolveTimer);
          clearTimeout(finishTimer);
          markSeen();
          if (!dom.introOverlay) {
            finishHide();
            return;
          }
          if (instantSkip) {
            dom.introOverlay.classList.add('fade-out');
            finishTimer = setTimeout(finishHide, 320);
          } else {
            // Fade paper/landscape/title smoothly; leaves keep full opacity until every leaf naturally exits screen
            const devO = document.getElementById('dev-login-intro');
            const admO = document.getElementById('admin-login-intro');
            const otherIntroActive =
              (devO && devO.getAttribute('aria-hidden') === 'false') ||
              (admO && admO.getAttribute('aria-hidden') === 'false');
            if (!otherIntroActive) {
              document.documentElement.classList.remove('intro-fullscreen-lock');
              document.body.classList.remove('intro-fullscreen-lock');
            }
            dom.introOverlay.classList.add('mist-dissolve');
            revealMainUiOnce();
            finishTimer = setTimeout(finishHide, 12000);
          }
        }

        function fadeLeavesNow() {
          if (!dom.introOverlay || dom.introOverlay.style.display === 'none') return;
          if (fadingLeavesForMode) return;
          fadingLeavesForMode = true;
          dismissed = true;
          clearTimeout(dissolveTimer);
          clearTimeout(finishTimer);
          markSeen();
          revealMainUiOnce();
          dom.introOverlay.classList.add('mist-dissolve');
          const fgCanvas = document.getElementById('intro-ginkgo-canvas');
          if (fgCanvas) fgCanvas.classList.add('leaves-fade-out');
          finishTimer = setTimeout(finishHide, 400);
        }

        function drawGinkgoLeaf(ctx, x, y, size, rot, tilt, alpha, tone) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(rot);
          ctx.scale(1, Math.max(0.28, Math.abs(Math.cos(tilt))));
          ctx.globalAlpha = alpha;

          // Stem (cuống lá)
          ctx.strokeStyle = '#9e7117';
          ctx.lineWidth = Math.max(1, size * 0.06);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, size * 0.62);
          ctx.quadraticCurveTo(size * 0.06, size * 0.34, 0, size * 0.14);
          ctx.stroke();

          // Fan-shaped bilobed ginkgo blade (lá ngân hạnh hình quạt xẻ thùy nhẹ)
          const grad = ctx.createRadialGradient(0, size * 0.12, size * 0.05, 0, -size * 0.25, size * 0.95);
          grad.addColorStop(0, tone[0]);
          grad.addColorStop(0.65, tone[1]);
          grad.addColorStop(1, tone[2]);
          ctx.fillStyle = grad;

          ctx.beginPath();
          ctx.moveTo(0, size * 0.16);
          ctx.bezierCurveTo(-size * 0.52, size * 0.02, -size * 0.88, -size * 0.36, -size * 0.54, -size * 0.66);
          ctx.quadraticCurveTo(-size * 0.24, -size * 0.84, -size * 0.05, -size * 0.56);
          ctx.quadraticCurveTo(0, -size * 0.44, size * 0.05, -size * 0.56);
          ctx.quadraticCurveTo(size * 0.24, -size * 0.84, size * 0.54, -size * 0.66);
          ctx.bezierCurveTo(size * 0.88, -size * 0.36, size * 0.52, size * 0.02, 0, size * 0.16);
          ctx.closePath();
          ctx.fill();

          // Subtle radiating veins
          ctx.strokeStyle = 'rgba(138, 92, 14, 0.24)';
          ctx.lineWidth = Math.max(0.6, size * 0.025);
          ctx.beginPath();
          ctx.moveTo(0, size * 0.1);
          ctx.lineTo(-size * 0.36, -size * 0.48);
          ctx.moveTo(0, size * 0.1);
          ctx.lineTo(-size * 0.14, -size * 0.56);
          ctx.moveTo(0, size * 0.1);
          ctx.lineTo(size * 0.14, -size * 0.56);
          ctx.moveTo(0, size * 0.1);
          ctx.lineTo(size * 0.36, -size * 0.48);
          ctx.stroke();

          ctx.restore();
        }

        function startGinkgoCanvas() {
          const bgCanvas = document.getElementById('intro-bg-canvas');
          const fgCanvas = document.getElementById('intro-ginkgo-canvas');
          if (!bgCanvas || !fgCanvas) return;
          const bgCtx = bgCanvas.getContext('2d');
          const fgCtx = fgCanvas.getContext('2d');
          if (!bgCtx || !fgCtx) return;

          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          let w = window.innerWidth;
          let h = window.innerHeight;
          bgCanvas.width = Math.round(w * dpr);
          bgCanvas.height = Math.round(h * dpr);
          bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
          fgCanvas.width = Math.round(w * dpr);
          fgCanvas.height = Math.round(h * dpr);
          fgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

          const isMobile = w < 768;
          const easeOutCubic = (x) => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
          const easeInOut = (x) => {
            const c = Math.max(0, Math.min(1, x));
            return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
          };

          const palettes = [
            ['#f8e28c', '#e5b232', '#c48614'],
            ['#fae89e', '#dea92a', '#b47612'],
            ['#f3cf68', '#d4941c', '#a3660f'],
          ];

          // Procedural gnarled branch strictly framing top-left corner (NEVER overlaps center calligraphy)
          const branches = [];
          function buildBranch(x, y, ang, len, thick, depth, startT) {
            const segs = 7;
            const pts = [{ x, y }];
            let cx = x;
            let cy = y;
            let a = ang;
            for (let i = 1; i <= segs; i++) {
              a += Math.sin(i * 1.4 + depth * 2.1) * 0.08 + (depth === 0 ? 0.015 : -0.025);
              cx += Math.cos(a) * (len / segs);
              cy += Math.sin(a) * (len / segs);
              pts.push({ x: cx, y: cy });
            }
            const dur = 0.52 + depth * 0.12;
            const leavesOnBranch = [];
            for (let i = 2; i < pts.length; i++) {
              if (depth > 0 || i >= 4) {
                leavesOnBranch.push({
                  x: pts[i].x + (Math.random() - 0.5) * 12,
                  y: pts[i].y + (Math.random() - 0.5) * 12,
                  size: (isMobile ? 11 : 15) + Math.random() * 9,
                  rot: a + (Math.random() - 0.5) * 1.5,
                  appearAt: startT + (i / pts.length) * dur + 0.14,
                  tone: palettes[(i + depth) % palettes.length],
                });
              }
            }
            branches.push({ pts, thick, startT, dur, leaves: leavesOnBranch });
            if (depth < 2) {
              const pMid = pts[Math.floor(segs * 0.5)];
              const pEnd = pts[segs];
              buildBranch(pMid.x, pMid.y, ang - 0.36, len * 0.52, thick * 0.54, depth + 1, startT + dur * 0.45);
              buildBranch(pEnd.x, pEnd.y, ang + 0.24, len * 0.48, thick * 0.48, depth + 1, startT + dur * 0.74);
            }
          }
          const branchLen = isMobile ? Math.min(w * 0.34, 175) : Math.min(w * 0.28, 330);
          buildBranch(-14, h * 0.075, 0.16, branchLen, isMobile ? 6.5 : 9.5, 0, 0.55);

          // Ambient falling ginkgo leaves — start briskly from the very first frame (t = 0)
          const leaves = [];
          const ambientCount = isMobile ? 16 : 28;
          for (let i = 0; i < ambientCount; i++) {
            leaves.push({
              hero: false,
              x: Math.random() * (w + 180) - 90,
              y: Math.random() * (h * 0.92) - h * 0.22,
              vx: 46 + Math.random() * 68,
              vy: 82 + Math.random() * 94,
              size: (isMobile ? 14 : 17) + Math.random() * 12,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 2.4,
              tilt: Math.random() * Math.PI,
              vtilt: 1.9 + Math.random() * 2.1,
              swayAmp: 22 + Math.random() * 26,
              swaySpd: 2.1 + Math.random() * 1.5,
              phase: Math.random() * Math.PI * 2,
              alpha: 0.52 + Math.random() * 0.36,
              tone: palettes[i % palettes.length],
            });
          }

          // Immediate Autumn Wind Gust (0.04s -> 3.1s): brisk staggered leaves sweeping right from entry through dissolve
          const heroCount = isMobile ? 16 : 26;
          for (let i = 0; i < heroCount; i++) {
            const lane = i / heroCount;
            const fromTop = i % 3 === 1;
            const sizeBase = (i % 3 === 0 ? (isMobile ? 34 : 48) : i % 3 === 1 ? (isMobile ? 24 : 36) : (isMobile ? 18 : 26));
            leaves.push({
              hero: true,
              delay: 0.04 + i * 0.105,
              x: fromTop ? w * (0.04 + lane * 0.56) : -55 - (i % 3) * 22,
              y: fromTop ? -45 : h * (0.06 + ((i * 0.23) % 0.82)),
              vx: w * (0.64 + (i % 4) * 0.11),
              vy: fromTop ? h * (0.48 + (i % 3) * 0.10) : h * (-0.08 + ((i * 0.17) % 0.38)),
              size: sizeBase,
              rot: -0.6 + (i % 5) * 0.35,
              vrot: (i % 2 === 0 ? 1 : -1) * (2.1 + (i % 3) * 0.55),
              tilt: i * 0.65,
              vtilt: 2.6 + (i % 3) * 0.55,
              swayAmp: 24 + (i % 3) * 12,
              swaySpd: 2.6 + (i % 3) * 0.5,
              phase: i * 1.15,
              alpha: i % 3 === 0 ? 0.92 : 0.78,
              tone: palettes[i % palettes.length],
            });
          }

          const dust = [];
          const dustCount = isMobile ? 18 : 36;
          for (let i = 0; i < dustCount; i++) {
            dust.push({
              x: Math.random() * w,
              y: Math.random() * h,
              r: 1.1 + Math.random() * 2.2,
              vy: -(10 + Math.random() * 18),
              vx: 5 + Math.random() * 12,
              phase: Math.random() * Math.PI * 2,
              alpha: 0.22 + Math.random() * 0.45,
            });
          }

          function drawMountain(ctx, yBase, amp, freq, phase, fill, liftPx) {
            ctx.beginPath();
            ctx.moveTo(0, h + 40);
            for (let x = 0; x <= w + 36; x += 36) {
              const y =
                yBase +
                liftPx +
                Math.sin(x * freq + phase) * amp +
                Math.cos(x * freq * 0.54 - phase * 0.8) * (amp * 0.48);
              ctx.lineTo(x, y);
            }
            ctx.lineTo(w, h + 40);
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
          }

          const startTs = performance.now();
          let lastTs = startTs;

          function tick(now) {
            const dt = Math.min(0.05, (now - lastTs) / 1000);
            const t = (now - startTs) / 1000;
            lastTs = now;

            bgCtx.clearRect(0, 0, w, h);
            fgCtx.clearRect(0, 0, w, h);

            // Beat 1 (0.0s -> 1.3s): Rising Autumn Sun + Diagonal God Rays (on bgCanvas behind text)
            const sunProg = easeOutCubic(t / 1.35);
            const sunX = w * 0.8;
            const sunY = h * (0.36 - sunProg * 0.14);
            const sunR = Math.min(w, h) * 0.26;
            const sunG = bgCtx.createRadialGradient(sunX, sunY, sunR * 0.08, sunX, sunY, sunR);
            sunG.addColorStop(0, `rgba(232,182,58,${0.4 * sunProg})`);
            sunG.addColorStop(0.55, `rgba(210,156,38,${0.16 * sunProg})`);
            sunG.addColorStop(1, 'rgba(210,156,38,0)');
            bgCtx.fillStyle = sunG;
            bgCtx.beginPath();
            bgCtx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
            bgCtx.fill();

            bgCtx.fillStyle = `rgba(222,168,46,${0.22 * sunProg})`;
            bgCtx.beginPath();
            bgCtx.arc(sunX, sunY, sunR * 0.32, 0, Math.PI * 2);
            bgCtx.fill();

            // Soft diagonal golden god-rays
            bgCtx.save();
            const rayAlpha = easeOutCubic((t - 0.3) / 1.1) * 0.13;
            if (rayAlpha > 0.005) {
              for (let r = 0; r < 3; r++) {
                const rx = sunX - r * (w * 0.14) + Math.sin(t * 0.6 + r) * 18;
                const grad = bgCtx.createLinearGradient(rx, 0, rx - h * 0.45, h);
                grad.addColorStop(0, `rgba(255,238,176,${rayAlpha})`);
                grad.addColorStop(0.7, `rgba(244,206,108,${rayAlpha * 0.35})`);
                grad.addColorStop(1, 'rgba(244,206,108,0)');
                bgCtx.fillStyle = grad;
                bgCtx.beginPath();
                bgCtx.moveTo(rx - 32, 0);
                bgCtx.lineTo(rx + 68, 0);
                bgCtx.lineTo(rx - h * 0.38 + 90, h);
                bgCtx.lineTo(rx - h * 0.38 - 55, h);
                bgCtx.closePath();
                bgCtx.fill();
              }
            }
            bgCtx.restore();

            // 3-Layer Shui-Mo Mountains rising smoothly from bottom
            const m1 = (1 - easeOutCubic(t / 1.1)) * 70;
            const m2 = (1 - easeOutCubic((t - 0.16) / 1.15)) * 85;
            const m3 = (1 - easeOutCubic((t - 0.32) / 1.2)) * 95;
            drawMountain(bgCtx, h * 0.72, 42, 0.0036, 0.6 + t * 0.05, `rgba(116,104,84,${0.14 * sunProg})`, m1);
            drawMountain(bgCtx, h * 0.79, 34, 0.005, 2.0 - t * 0.06, `rgba(82,72,56,${0.18 * sunProg})`, m2);
            drawMountain(bgCtx, h * 0.87, 26, 0.0068, 3.6 + t * 0.07, `rgba(52,44,34,${0.22 * sunProg})`, m3);

            // Beat 2 (0.55s -> 2.1s): Corner Ink Branch Growing & Blooming (strictly on bgCanvas behind text)
            bgCtx.save();
            bgCtx.lineCap = 'round';
            bgCtx.lineJoin = 'round';
            for (let b = 0; b < branches.length; b++) {
              const br = branches[b];
              const p = easeOutCubic((t - br.startT) / br.dur);
              if (p <= 0) continue;
              const maxSeg = p * (br.pts.length - 1);
              const fullSegs = Math.floor(maxSeg);
              const frac = maxSeg - fullSegs;
              for (let s = 0; s < fullSegs; s++) {
                const segRatio = 1 - (s / br.pts.length) * 0.62;
                bgCtx.strokeStyle = 'rgba(46,38,28,0.58)';
                bgCtx.lineWidth = Math.max(1.2, br.thick * segRatio);
                bgCtx.beginPath();
                bgCtx.moveTo(br.pts[s].x, br.pts[s].y);
                bgCtx.lineTo(br.pts[s + 1].x, br.pts[s + 1].y);
                bgCtx.stroke();
              }
              if (fullSegs < br.pts.length - 1 && frac > 0) {
                const p0 = br.pts[fullSegs];
                const p1 = br.pts[fullSegs + 1];
                const segRatio = 1 - (fullSegs / br.pts.length) * 0.62;
                bgCtx.strokeStyle = 'rgba(46,38,28,0.58)';
                bgCtx.lineWidth = Math.max(1.2, br.thick * segRatio);
                bgCtx.beginPath();
                bgCtx.moveTo(p0.x, p0.y);
                bgCtx.lineTo(p0.x + (p1.x - p0.x) * frac, p0.y + (p1.y - p0.y) * frac);
                bgCtx.stroke();
              }
              for (let k = 0; k < br.leaves.length; k++) {
                const bl = br.leaves[k];
                const lp = easeOutCubic((t - bl.appearAt) / 0.52);
                if (lp <= 0) continue;
                const sway = Math.sin(t * 2.1 + k) * 0.08;
                drawGinkgoLeaf(bgCtx, bl.x, bl.y, bl.size * lp, bl.rot + sway, 0.3, 0.76 * lp, bl.tone);
              }
            }
            bgCtx.restore();

            // Subtle golden shimmer behind calligraphy right as fast brush completes (1.85s -> 3.05s)
            if (t > 1.85 && t < 3.05) {
              const sp = easeInOut((t - 1.85) / 1.2);
              const sx = w * (0.16 + sp * 0.68);
              const sg = bgCtx.createRadialGradient(sx, h * 0.48, 8, sx, h * 0.48, 130);
              sg.addColorStop(0, `rgba(255,244,196,${Math.sin(sp * Math.PI) * 0.36})`);
              sg.addColorStop(1, 'rgba(255,244,196,0)');
              bgCtx.fillStyle = sg;
              bgCtx.beginPath();
              bgCtx.arc(sx, h * 0.48, 130, 0, Math.PI * 2);
              bgCtx.fill();
            }

            // Sustained autumn wind gust from 2.65s onward
            const windBoost = t > 2.65 ? 1 + easeOutCubic((t - 2.65) / 1.35) * 2.35 : 1;

            // Rising golden ink dust (swirls faster during wind)
            const dustFade = easeOutCubic((t - 0.45) / 0.9);
            for (let i = 0; i < dust.length; i++) {
              const d = dust[i];
              d.x = (d.x + d.vx * dt * windBoost + w) % w;
              d.y = (d.y + d.vy * dt + h) % h;
              const tw = 0.55 + 0.45 * Math.sin(t * 3.1 + d.phase);
              bgCtx.fillStyle = `rgba(218,164,34,${d.alpha * tw * dustFade})`;
              bgCtx.beginPath();
              bgCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
              bgCtx.fill();
            }

            // Foreground Falling & Long Sweeping Autumn-Wind Ginkgo Leaves (NO fade-out — let every leaf finish falling off-screen)
            let activeLeaves = 0;
            for (let i = 0; i < leaves.length; i++) {
              const lf = leaves[i];
              if (lf.hero && t < lf.delay) {
                activeLeaves++;
                continue;
              }

              lf.x += lf.vx * dt * (lf.hero ? 1 : windBoost);
              lf.y += lf.vy * dt;
              lf.rot += lf.vrot * dt * (lf.hero ? 1 : windBoost * 0.85);
              lf.tilt += lf.vtilt * dt;

              const drawX = lf.x + Math.sin(t * lf.swaySpd + lf.phase) * lf.swayAmp;
              const drawY = lf.y + (lf.hero ? Math.cos(t * 2.1 + lf.phase) * 22 : 0);

              if (!lf.hero && !dismissed) {
                if (lf.y > h + 50) {
                  lf.y = -40;
                  lf.x = Math.random() * w - 40;
                }
                if (lf.x > w + 70) lf.x = -50;
              }

              const pad = lf.size * 2.4 + 40;
              const exited = drawX > w + pad || drawY > h + pad || (lf.vy < 0 && drawY < -pad);
              if (!exited) {
                activeLeaves++;
                drawGinkgoLeaf(fgCtx, drawX, drawY, lf.size, lf.rot, lf.tilt, lf.alpha, lf.tone);
              }
            }

            if (dismissed && !fadingLeavesForMode && activeLeaves === 0) {
              finishHide();
              return;
            }

            if (!dismissed || (dom.introOverlay && dom.introOverlay.style.display !== 'none')) {
              rafId = requestAnimationFrame(tick);
            }
          }

          rafId = requestAnimationFrame(tick);
        }

        function init() {
          if (alreadySeen() || MotionSystem.isReducedMotion()) {
            dismissed = true;
            if (dom.introOverlay) {
              dom.introOverlay.style.display = 'none';
              dom.introOverlay.style.pointerEvents = 'none';
            }
            MotionSystem.triggerStaggeredEntrance(dom.screenSetup);
            requestAnimationFrame(() => MotionSystem.updateModePill());
            return;
          }

          document.documentElement.classList.add('intro-fullscreen-lock');
          document.body.classList.add('intro-fullscreen-lock');
          startGinkgoCanvas();

          const skipNow = () => dismiss(true);
          dom.introOverlay.addEventListener('click', skipNow);
          dom.introOverlay.addEventListener('touchstart', skipNow, { passive: true });
          dom.introOverlay.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') skipNow();
          });

          // Start smooth paper/title fade-out at 3.25s while the autumn leaf wave sweeps across; leaves fly completely off-screen naturally
          dissolveTimer = setTimeout(() => dismiss(false), 3250);
        }

        return { init, dismiss, fadeLeavesNow };
      })();

      // ============================================================
      // 6. SHUI-MO BACKGROUND (SONG PLUM & ARTICLE BAMBOO CANVAS,
      //    PURE STATIC MOON GATE & CLOUDS IN ROADMAP MODE,
      //    NO CURSOR INK TRAIL, MOBILE <=6 FLOATERS)
      // ============================================================
      const ShuiMoBackground = (() => {
        const canvas = dom.inkBgCanvas;
        const ctx = canvas.getContext('2d', { alpha: true });
        const QUALITY_STORAGE_KEY = 'moyun_bg_quality_v1';

        const clamp = (v, min, max) => (v < min ? min : v > max ? max : v);
        const lerp = (a, b, t) => a + (b - a) * t;
        const rand = (min, max) => min + Math.random() * (max - min);
        const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
        const easeOutBack = (t) => {
          const c1 = 2.02;
          const c3 = c1 + 1;
          return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
        };
        function cubicBezier(p0, p1, p2, p3, t) {
          const u = 1 - t;
          const tt = t * t;
          const uu = u * u;
          const uuu = uu * u;
          const ttt = tt * t;
          return {
            x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
            y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
          };
        }

        // 5 Shui-Mo Palettes faithfully harmonized with 墨韵练字's Xuan paper modes
        const MODE_THEMES = {
          song: {
            ink: '#241e17',
            inkLight: '#6b563a',
            inkRgb: [36, 30, 22],
            inkWashRgb: [194, 148, 52],
            waveWash: 'rgba(208, 166, 78, 0.34)',
            godRay: 'rgba(244, 214, 140, 0.18)',
            ripple: 'rgba(184, 134, 30, 0.24)',
          },
          article: {
            ink: '#214536',
            inkLight: '#4e7e68',
            inkRgb: [33, 69, 54],
            inkWashRgb: [86, 152, 122],
            waveWash: 'rgba(164, 206, 184, 0.38)',
            godRay: 'rgba(248, 255, 250, 0.32)',
            ripple: 'rgba(35, 110, 86, 0.24)',
          },
          roadmap: {
            ink: '#355876',
            inkLight: '#678cae',
            inkRgb: [53, 88, 118],
            inkWashRgb: [110, 154, 192],
            waveWash: 'rgba(154, 186, 214, 0.38)',
            godRay: 'rgba(255, 255, 255, 0.34)',
            ripple: 'rgba(53, 88, 118, 0.24)',
          },
          radicals: {
            ink: '#31312d',
            inkLight: '#686860',
            inkRgb: [52, 52, 48],
            inkWashRgb: [166, 52, 52],
            waveWash: 'rgba(166, 52, 52, 0.20)',
            godRay: 'rgba(255, 252, 245, 0.30)',
            ripple: 'rgba(166, 52, 52, 0.22)',
          },
          starred: {
            ink: '#4d51b0',
            inkLight: '#8a8ee0',
            inkRgb: [72, 76, 174],
            inkWashRgb: [134, 138, 226],
            waveWash: 'rgba(146, 150, 232, 0.32)',
            godRay: 'rgba(255, 255, 255, 0.32)',
            ripple: 'rgba(91, 95, 199, 0.24)',
          },
          dev: {
            ink: '#18181b',
            inkLight: '#71717a',
            inkRgb: [24, 24, 27],
            inkWashRgb: [63, 63, 70],
            waveWash: 'rgba(63, 63, 70, 0.22)',
            godRay: 'rgba(255, 255, 255, 0.26)',
            ripple: 'rgba(24, 24, 27, 0.22)',
          },
        };

        const QUALITY_PROFILES = {
          ultra: {
            id: 'ultra',
            maxDpr: 1,
            branchDepth: 0,
            desktopParticles: 0,
            mobileParticles: 0,
            godRays: false,
            waterMirror: false,
            bokehForeground: false,
            doubleStroke: false,
            ldm: true,
            ultra: true,
          },
          ldm: {
            id: 'ldm',
            maxDpr: 1,
            branchDepth: 2,
            desktopParticles: 0,
            mobileParticles: 0,
            godRays: false,
            waterMirror: false,
            bokehForeground: false,
            doubleStroke: false,
            ldm: true,
          },
          standard: {
            id: 'standard',
            maxDpr: 1.25,
            branchDepth: 2,
            desktopParticles: 30,
            mobileParticles: 18,
            godRays: false,
            waterMirror: false,
            bokehForeground: false,
            doubleStroke: false,
          },
          high: {
            id: 'high',
            maxDpr: 1.75,
            branchDepth: 4,
            desktopParticles: 74,
            mobileParticles: 36,
            godRays: true,
            waterMirror: true,
            bokehForeground: true,
            doubleStroke: true,
          },
        };

        function detectDefaultQuality() {
          try {
            const saved = localStorage.getItem(QUALITY_STORAGE_KEY);
            if (saved && QUALITY_PROFILES[saved]) return saved;
          } catch (_) {}
          return 'standard';
        }

        let quality = QUALITY_PROFILES[detectDefaultQuality()];
        if (document.body) {
          document.body.classList.toggle('ldm-mode', Boolean(quality.ldm));
          document.body.classList.toggle('ultra-ldm-mode', Boolean(quality.ultra));
        }
        let currentMode = 'song';
        let width = window.innerWidth;
        let height = window.innerHeight;
        let dpr = 1;
        let rafId = null;
        let lastTime = performance.now();
        let elapsed = 0;
        let sceneTime = 0;

        // Mode Transition: Organic Multi-Lobe Sumi Ink Blot (Style 1)
        const transition = {
          active: false,
          progress: 1,
          originX: width * 0.5,
          originY: 120,
          maxRadius: Math.hypot(width, height),
          layers: [],
          speckles: [],
        };

        function buildInkBlotLayers(ox, oy, maxR) {
          const ptsCount = quality.id === 'high' ? 18 : 14;
          const p1 = rand(0, Math.PI * 2);
          const p2 = rand(0, Math.PI * 2);
          const f1 = Math.floor(rand(3, 6));
          const f2 = Math.floor(rand(6, 9));
          const radii = [];
          for (let i = 0; i < ptsCount; i++) {
            const ang = (i / ptsCount) * Math.PI * 2;
            const wave =
              1 +
              Math.sin(ang * f1 + p1) * 0.13 +
              Math.cos(ang * f2 + p2) * 0.07 +
              rand(-0.04, 0.04);
            radii.push({ cos: Math.cos(ang), sin: Math.sin(ang), mult: clamp(wave, 0.76, 1.28) });
          }
          transition.layers = [
            {
              ox,
              oy,
              maxR: maxR * 0.98,
              lead: 1.04,
              peakAlpha: 0.13,
              useWash: true,
              radii,
            },
          ];
          transition.speckles = [];
        }

        function traceOrganicBlob(ox, oy, baseR, radii) {
          const n = radii.length;
          if (n < 3) return;
          const pts = new Array(n);
          for (let i = 0; i < n; i++) {
            const r = baseR * radii[i].mult;
            pts[i] = { x: ox + radii[i].cos * r, y: oy + radii[i].sin * r };
          }
          const last = pts[n - 1];
          const first = pts[0];
          ctx.beginPath();
          ctx.moveTo((last.x + first.x) * 0.5, (last.y + first.y) * 0.5);
          for (let i = 0; i < n; i++) {
            const cur = pts[i];
            const nxt = pts[(i + 1) % n];
            ctx.quadraticCurveTo(cur.x, cur.y, (cur.x + nxt.x) * 0.5, (cur.y + nxt.y) * 0.5);
          }
          ctx.closePath();
        }

        // Autonomous Multi-Harmonic Wind + Gusts
        const wind = {
          gustStrength: 0,
          gustTimer: rand(3.2, 6.0),
          gustPhase: 0,
          update(dt, t) {
            this.gustTimer -= dt;
            if (this.gustTimer <= 0) {
              this.gustPhase = 1.0;
              this.gustTimer = rand(4.6, 8.6);
            }
            if (this.gustPhase > 0) this.gustPhase = Math.max(0, this.gustPhase - dt * 0.65);
            const gust = Math.sin(this.gustPhase * Math.PI) * 1.1;
            this.gustStrength = Math.sin(t * 0.7) * 0.52 + Math.sin(t * 1.35 + 1.1) * 0.28 + gust;
          },
        };

        // 2.5D Mouse Parallax State (SVG [data-depth] slots + Canvas layers)
        const DEPTH_AMP = { far: 5, mid: 12, near: 20 };
        let parallaxSlots = [];
        let normTargetX = 0;
        let normTargetY = 0;
        let normCurX = 0;
        let normCurY = 0;

        // Offscreen Sprite Cache (zero shadowBlur in main loop -> locked 60fps)
        const sprites = {};
        function buildSprites() {
          const mk = (s) => {
            const c = document.createElement('canvas');
            c.width = s;
            c.height = s;
            return c;
          };
          const drawPetal = (c1, c2) => {
            const s = 32, c = mk(s), g2 = c.getContext('2d');
            g2.translate(s / 2, s / 2);
            const g = g2.createRadialGradient(0, -3, 1, 0, 0, 12);
            g.addColorStop(0, c2);
            g.addColorStop(1, c1);
            g2.fillStyle = g;
            g2.beginPath();
            g2.moveTo(0, -11);
            g2.bezierCurveTo(8.5, -7, 9.5, 6, 0, 11);
            g2.bezierCurveTo(-9.5, 6, -8.5, -7, 0, -11);
            g2.fill();
            return c;
          };
          const drawBlossom = (cOuter, cInner, cCenter) => {
            const s = 44, c = mk(s), g2 = c.getContext('2d');
            g2.translate(s / 2, s / 2);
            for (let i = 0; i < 5; i++) {
              g2.save();
              g2.rotate((i * Math.PI * 2) / 5);
              const g = g2.createRadialGradient(0, -6, 1, 0, -9, 10);
              g.addColorStop(0, cInner);
              g.addColorStop(1, cOuter);
              g2.fillStyle = g;
              g2.beginPath();
              g2.moveTo(0, -1);
              g2.bezierCurveTo(6.2, -5, 6.8, -14.5, 0, -16.5);
              g2.bezierCurveTo(-6.8, -14.5, -6.2, -5, 0, -1);
              g2.fill();
              g2.restore();
            }
            g2.fillStyle = cCenter;
            g2.beginPath();
            g2.arc(0, 0, 2.5, 0, Math.PI * 2);
            g2.fill();
            return c;
          };
          const drawLeaf = (c1, c2) => {
            const s = 44, c = mk(s), g2 = c.getContext('2d');
            g2.translate(s / 2, s / 2);
            const g = g2.createLinearGradient(-19, 0, 19, 0);
            g.addColorStop(0, c1);
            g.addColorStop(1, c2);
            g2.fillStyle = g;
            g2.beginPath();
            g2.moveTo(-19, 0);
            g2.quadraticCurveTo(0, -6.2, 19, 0);
            g2.quadraticCurveTo(0, 6.2, -19, 0);
            g2.fill();
            return c;
          };
          const drawMaple = (c1, c2) => {
            const s = 38, c = mk(s), g2 = c.getContext('2d');
            g2.translate(s / 2, s / 2);
            const g = g2.createRadialGradient(0, 0, 2, 0, 0, 15);
            g.addColorStop(0, c2);
            g.addColorStop(1, c1);
            g2.fillStyle = g;
            g2.beginPath();
            g2.moveTo(0, -14);
            g2.lineTo(4, -5);
            g2.lineTo(13, -7);
            g2.lineTo(6, 1);
            g2.lineTo(10, 9);
            g2.lineTo(2, 6);
            g2.lineTo(0, 14);
            g2.lineTo(-2, 6);
            g2.lineTo(-10, 9);
            g2.lineTo(-6, 1);
            g2.lineTo(-13, -7);
            g2.lineTo(-4, -5);
            g2.closePath();
            g2.fill();
            return c;
          };
          const drawMote = (inner, mid) => {
            const s = 34, c = mk(s), g2 = c.getContext('2d');
            const g = g2.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
            g.addColorStop(0, '#ffffff');
            g.addColorStop(0.35, inner);
            g.addColorStop(0.7, mid);
            g.addColorStop(1, 'rgba(255,255,255,0)');
            g2.fillStyle = g;
            g2.fillRect(0, 0, s, s);
            return c;
          };
          const drawBokeh = (color) => {
            const s = 72, c = mk(s), g2 = c.getContext('2d');
            const g = g2.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
            g.addColorStop(0, color);
            g.addColorStop(0.64, color);
            g.addColorStop(1, 'rgba(255,255,255,0)');
            g2.fillStyle = g;
            g2.beginPath();
            g2.arc(s / 2, s / 2, s / 2, 0, Math.PI * 2);
            g2.fill();
            return c;
          };

          // Song (Gilded Golden Winter Plum · 腊梅)
          sprites.songPetal = drawPetal('#c99320', '#fbf0cf');
          sprites.songBlossom = drawBlossom('#cfa032', '#fff8e2', '#7a5210');
          sprites.songBokeh = drawBokeh('rgba(208, 162, 58, 0.22)');

          // Article (Celadon Jade Bamboo · 墨竹)
          sprites.articleLeaf = drawLeaf('#214536', '#4c806a');
          sprites.articleBokeh = drawBokeh('rgba(76, 134, 108, 0.20)');

          // Roadmap (Sơn Lam Indigo Mist · 山岚)
          sprites.roadmapPetal = drawPetal('#5a82a6', '#e6f0f8');
          sprites.roadmapBlossom = drawBlossom('#6890b4', '#f2f7fc', '#355876');
          sprites.roadmapBokeh = drawBokeh('rgba(92, 134, 170, 0.22)');

          // Radicals (Smoke-Grey Temple & Muted Cinnabar · 素宣朱砂)
          sprites.radLeaf1 = drawMaple('#a63434', '#d16b5e');
          sprites.radLeaf2 = drawMaple('#8c302c', '#b85449');
          sprites.radLeaf3 = drawMaple('#6e4842', '#9e6f66');
          sprites.radBokeh = drawBokeh('rgba(166, 52, 52, 0.16)');

          // Starred (Blue-Violet Silk & Motes · 星集)
          sprites.starredMote = drawMote('rgba(91, 95, 199, 0.78)', 'rgba(138, 142, 224, 0.28)');
          sprites.starredBokeh = drawBokeh('rgba(91, 95, 199, 0.19)');
        }

        // Scene Data
        let branches = [];
        let blossoms = [];
        let bambooStalks = [];
        let mountains = [];
        let silkCurves = [];
        let silkPulses = [];
        let devNodes = [];
        let ripples = [];
        let burstRings = [];
        let shedTimer = 2.6;

        // Particles & Creatures
        let particles = [];
        let morphTimer = 0;
        let visitor = null;
        let visitorTimer = 2.4;
        let kois = [];
        let butterflies = [];

        function isMobileViewport() {
          return width <= 768;
        }

        function getTargetParticleCount() {
          return isMobileViewport() ? quality.mobileParticles : quality.desktopParticles;
        }

        function growBranchTree(x, y, angle, length, thickness, depth, maxDepth, startDelay, style, dir) {
          const endX = x + Math.cos(angle) * length;
          const endY = y + Math.sin(angle) * length;
          const perp = angle + Math.PI / 2;
          const curve = length * rand(0.16, 0.30) * (Math.random() > 0.5 ? 1 : -1);
          const cp1 = {
            x: lerp(x, endX, 0.35) + Math.cos(perp) * curve * 0.58,
            y: lerp(y, endY, 0.35) + Math.sin(perp) * curve * 0.58,
          };
          const cp2 = {
            x: lerp(x, endX, 0.72) - Math.cos(perp) * curve * 0.38,
            y: lerp(y, endY, 0.72) - Math.sin(perp) * curve * 0.38,
          };
          const duration = rand(0.34, 0.52);
          const br = {
            p0: { x, y },
            p1: cp1,
            p2: cp2,
            p3: { x: endX, y: endY },
            thickStart: thickness,
            thickEnd: Math.max(1.0, thickness * 0.58),
            depth,
            startDelay,
            duration,
            phase: rand(0, Math.PI * 2),
            swayAmp: (depth + 1) * 3.2,
            deflect: 0,
            deflectVel: 0,
            style,
          };
          branches.push(br);

          if (depth >= 1) {
            const count = depth === maxDepth ? Math.floor(rand(3, 6)) : Math.floor(rand(2, 4));
            const radKeys = ['radLeaf1', 'radLeaf2', 'radLeaf3'];
            for (let i = 0; i < count; i++) {
              const t = rand(0.30, 1.0);
              let spriteKey = 'songBlossom';
              if (style === 'roadmap') spriteKey = 'roadmapBlossom';
              else if (style === 'radicals') spriteKey = radKeys[Math.floor(Math.random() * radKeys.length)];
              blossoms.push({
                branch: br,
                t,
                size: rand(14, 23) * (isMobileViewport() ? 0.84 : 1) * (depth === maxDepth ? 1 : 0.88),
                rot: rand(0, Math.PI * 2),
                popDelay: startDelay + duration * t + rand(0.04, 0.20),
                spriteKey,
              });
            }
          }

          if (depth < maxDepth) {
            const kids = depth === 0 ? 2 : Math.random() > 0.38 ? 2 : 1;
            for (let i = 0; i < kids; i++) {
              const tSplit = i === 0 ? rand(0.54, 0.76) : rand(0.88, 1.0);
              const pt = cubicBezier(br.p0, br.p1, br.p2, br.p3, tSplit);
              let nextAngle = angle + rand(0.26, 0.52) * (i % 2 === 0 ? 1 : -1);
              if (dir > 0 && nextAngle > 0.25) nextAngle -= 0.34;
              if (dir < 0 && nextAngle < Math.PI - 0.25) nextAngle += 0.34;
              growBranchTree(
                pt.x,
                pt.y,
                nextAngle,
                length * rand(0.65, 0.77),
                br.thickEnd,
                depth + 1,
                maxDepth,
                startDelay + duration * tSplit * 0.82,
                style,
                dir
              );
            }
          }
        }

        function generateScene(modeId) {
          sceneTime = 0;
          branches = [];
          blossoms = [];
          bambooStalks = [];
          mountains = [];
          silkCurves = [];
          silkPulses = [];
          devNodes = [];
          ripples = [];

          const mob = isMobileViewport();
          const scaleLen = mob ? 0.68 : 1;
          const minDim = Math.min(width, height);
          const maxDepth = mob ? Math.min(quality.branchDepth, 2) : quality.branchDepth;

          if (modeId === 'song') {
            // Ancient gnarled winter plum positioned cleanly below "Phòng đấu" (0.31-0.37) + sprig on lower-right
            growBranchTree(
              -14,
              height * rand(0.31, 0.37),
              rand(0.16, 0.30),
              minDim * rand(0.21, 0.26) * scaleLen,
              minDim * 0.0155 * scaleLen,
              0,
              maxDepth,
              0.04,
              'song',
              1
            );
            if (!mob) {
              growBranchTree(
                width + 14,
                height * rand(0.64, 0.80),
                Math.PI + rand(0.26, 0.48),
                minDim * rand(0.18, 0.24),
                minDim * 0.012,
                1,
                maxDepth,
                0.28,
                'song',
                -1
              );
            }
          } else if (modeId === 'article') {
            // Soft celadon mountain mist ridges
            const mLayers = quality.id === 'high' ? 3 : 2;
            for (let l = 0; l < mLayers; l++) {
              const pts = [];
              const segs = 10;
              const baseH = height * (0.80 + l * 0.05);
              for (let i = 0; i <= segs; i++) {
                pts.push({
                  x: (width / segs) * i,
                  y: baseH - Math.sin(i * 0.85 + l * 1.9) * (height * (0.075 - l * 0.018)) - rand(0, height * 0.025),
                });
              }
              mountains.push({ pts, alpha: 0.05 + l * 0.028 });
            }

            // Bamboo stalks hugging left & right margins (center stays clean)
            const stalkCount = mob ? 4 : quality.id === 'high' ? 8 : 5;
            for (let s = 0; s < stalkCount; s++) {
              const onLeft = s < Math.ceil(stalkCount * 0.5);
              const marginMax = mob ? 0.12 : 0.20;
              const baseX = onLeft ? rand(width * 0.02, width * marginMax) : rand(width * (1 - marginMax), width * 0.98);
              const baseY = height + 16;
              const segments = Math.floor(rand(6, 9));
              const segLen = (height * rand(0.64, 0.88)) / segments;
              const thickness = rand(5.5, 10.0) * (mob ? 0.78 : 1);
              let curAngle = -Math.PI / 2 + (onLeft ? rand(0.01, 0.07) : rand(-0.07, -0.01));

              const nodes = [{ x: baseX, y: baseY }];
              let cx = baseX, cy = baseY;
              for (let i = 0; i < segments; i++) {
                curAngle += rand(-0.035, 0.035);
                cx += Math.cos(curAngle) * segLen;
                cy += Math.sin(curAngle) * segLen;
                nodes.push({ x: cx, y: cy });
              }

              const leaves = [];
              for (let i = 2; i < nodes.length; i++) {
                const cluster = Math.floor(rand(2, quality.id === 'high' ? 5 : 4));
                for (let k = 0; k < cluster; k++) {
                  const side = k % 2 === 0 ? 1 : -1;
                  leaves.push({
                    nodeIndex: i,
                    angle: side * rand(0.32, 1.05) + rand(-0.16, 0.16),
                    len: rand(24, 42) * (mob ? 0.8 : 1),
                    popDelay: s * 0.11 + (i / segments) * 1.05 + rand(0.04, 0.18),
                  });
                }
              }

              bambooStalks.push({
                nodes,
                thickness,
                startDelay: s * 0.11,
                duration: 1.15,
                phase: rand(0, Math.PI * 2),
                alpha: rand(0.38, 0.74) * (mob ? 0.8 : 1),
                leaves,
              });
            }
          } else if (modeId === 'roadmap') {
            // Subtle indigo sprigs drooping at top-left & top-right corners (leaving Moon Gate center pristine)
            const roots = mob ? 2 : quality.id === 'high' ? 3 : 2;
            for (let r = 0; r < roots; r++) {
              const onLeft = r % 2 === 0;
              const rx = onLeft ? rand(width * 0.03, width * 0.18) : rand(width * 0.82, width * 0.97);
              const ry = -12;
              const dMax = Math.min(maxDepth, 3);
              const spawnDroop = (x, y, angle, len, thick, depth, delay) => {
                const endX = x + Math.cos(angle) * len;
                const endY = y + Math.sin(angle) * len;
                const cp1 = { x: lerp(x, endX, 0.4) + rand(-14, 14), y: lerp(y, endY, 0.25) };
                const cp2 = { x: lerp(x, endX, 0.75) + rand(-12, 12), y: lerp(y, endY, 0.82) };
                const dur = rand(0.34, 0.50);
                const br = {
                  p0: { x, y },
                  p1: cp1,
                  p2: cp2,
                  p3: { x: endX, y: endY },
                  thickStart: thick,
                  thickEnd: Math.max(1.0, thick * 0.56),
                  depth,
                  startDelay: delay,
                  duration: dur,
                  phase: rand(0, Math.PI * 2),
                  swayAmp: (depth + 1) * 4.0,
                  deflect: 0,
                  deflectVel: 0,
                  style: 'roadmap',
                };
                branches.push(br);
                if (depth >= 1) {
                  const count = Math.floor(rand(2, 5));
                  for (let i = 0; i < count; i++) {
                    const t = rand(0.28, 1.0);
                    blossoms.push({
                      branch: br,
                      t,
                      size: rand(12, 19) * (mob ? 0.82 : 1),
                      rot: rand(0, Math.PI * 2),
                      popDelay: delay + dur * t + rand(0.05, 0.22),
                      spriteKey: 'roadmapBlossom',
                    });
                  }
                }
                if (depth < dMax) {
                  for (let k = 0; k < 2; k++) {
                    const tSplit = k === 0 ? rand(0.52, 0.76) : 0.95;
                    const pt = cubicBezier(br.p0, br.p1, br.p2, br.p3, tSplit);
                    spawnDroop(
                      pt.x,
                      pt.y,
                      Math.PI / 2 + rand(-0.38, 0.38),
                      len * rand(0.66, 0.78),
                      br.thickEnd,
                      depth + 1,
                      delay + dur * tSplit * 0.82
                    );
                  }
                }
              };
              spawnDroop(rx, ry, Math.PI / 2 + (onLeft ? 0.14 : -0.14), height * rand(0.12, 0.16) * scaleLen, 5.2, 0, r * 0.14);
            }
          } else if (modeId === 'radicals') {
            // Smoke-grey dry ink bough with muted cinnabar leaves framing left edge (Ancient Temple stays clear on bottom-right)
            growBranchTree(
              -14,
              height * rand(0.14, 0.30),
              rand(0.16, 0.36),
              minDim * rand(0.24, 0.30) * scaleLen,
              minDim * 0.016 * scaleLen,
              0,
              maxDepth,
              0.05,
              'radicals',
              1
            );
            if (!mob) {
              growBranchTree(
                -10,
                height * rand(0.68, 0.82),
                rand(-0.52, -0.28),
                minDim * rand(0.17, 0.22),
                minDim * 0.012,
                1,
                maxDepth,
                0.26,
                'radicals',
                1
              );
            }
          } else if (modeId === 'starred') {
            // Calm blue-violet silk contour ribbons + luminous pulses (harmonized with open book & clouds SVG)
            const count = mob ? 5 : quality.id === 'high' ? 8 : 5;
            const colors = [
              'rgba(91, 95, 199, 0.22)',
              'rgba(127, 131, 224, 0.20)',
              'rgba(74, 78, 181, 0.18)',
            ];
            for (let i = 0; i < count; i++) {
              silkCurves.push({
                baseY: lerp(height * 0.18, height * 0.82, i / Math.max(1, count - 1)),
                amp: rand(20, 48),
                freq: rand(0.0022, 0.0042),
                speed: rand(0.42, 0.86) * (i % 2 === 0 ? 1 : -1),
                phase: rand(0, Math.PI * 2),
                startDelay: i * 0.1,
                duration: 1.1,
                color: colors[i % colors.length],
                width: rand(1.0, 1.8),
              });
            }
            const pulseCount = mob ? 6 : quality.id === 'high' ? 13 : 8;
            for (let i = 0; i < pulseCount; i++) {
              silkPulses.push({
                curveIdx: i % silkCurves.length,
                t: rand(0.06, 0.94),
                speed: rand(0.045, 0.095) * (Math.random() > 0.5 ? 1 : -1),
                phase: rand(0, Math.PI * 2),
              });
            }
          } else if (modeId === 'dev') {
            const nodeCount = mob ? 14 : quality.id === 'high' ? 28 : 18;
            for (let i = 0; i < nodeCount; i++) {
              devNodes.push({
                x: rand(0, width),
                y: rand(0, height),
                vx: rand(-14, 14),
                vy: rand(-12, 12),
                r: rand(1.6, 3.0),
              });
            }
          }
        }

        function resetCreatures(modeId) {
          visitor = null;
          visitorTimer = 2.2;
          kois = [];
          butterflies = [];

          if (modeId === 'article' || modeId === 'roadmap') {
            const koiCount = isMobileViewport() ? 1 : 2;
            for (let i = 0; i < koiCount; i++) {
              kois.push({
                x: rand(width * 0.18, width * 0.82),
                y: rand(height * 0.80, height * 0.94),
                angle: rand(0, Math.PI * 2),
                speed: rand(20, 32),
                turnPhase: rand(0, Math.PI * 2),
                color:
                  modeId === 'article'
                    ? i === 0
                      ? 'rgba(176, 132, 54, 0.28)'
                      : 'rgba(33, 69, 54, 0.22)'
                    : i === 0
                      ? 'rgba(53, 88, 118, 0.24)'
                      : 'rgba(104, 146, 182, 0.22)',
                rippleCd: rand(0.8, 1.8),
              });
            }
          } else if (modeId === 'starred') {
            const bCount = isMobileViewport() ? 1 : 2;
            for (let i = 0; i < bCount; i++) {
              butterflies.push({
                x: i === 0 ? rand(width * 0.06, width * 0.22) : rand(width * 0.78, width * 0.94),
                y: rand(height * 0.22, height * 0.74),
                vx: rand(-22, 22),
                vy: rand(-14, 14),
                wingPhase: rand(0, Math.PI * 2),
                driftPhase: rand(0, Math.PI * 2),
                facing: i === 0 ? 1 : -1,
              });
            }
          }
        }

        function makeParticle(randomPos = false) {
          const roll = Math.random();
          let layer = 1;
          if (roll < 0.28) layer = 0;
          else if (roll > 0.85 && quality.bokehForeground) layer = 2;

          return {
            x: randomPos ? rand(0, width) : rand(-24, width + 24),
            y: randomPos ? rand(0, height) : rand(-46, -8),
            vx: rand(-16, 16),
            vy: rand(16, 46),
            size: layer === 2 ? rand(30, 50) : layer === 0 ? rand(9, 13.5) : rand(13, 21),
            rot: rand(0, Math.PI * 2),
            vRot: rand(-1.6, 1.6),
            phase: rand(0, Math.PI * 2),
            variant: Math.floor(Math.random() * 3),
            layer,
            alpha: layer === 0 ? 0.50 : layer === 2 ? 0.42 : 0.84,
          };
        }

        function syncParticleCount() {
          const target = getTargetParticleCount();
          while (particles.length < target) particles.push(makeParticle(true));
          if (particles.length > target) particles.length = target;
          if (!quality.bokehForeground) {
            for (const p of particles) {
              if (p.layer === 2) {
                p.layer = 1;
                p.size = rand(13, 20);
                p.alpha = 0.82;
              }
            }
          }
        }

        function spawnParticleBurst(x, y, count = 5) {
          for (let i = 0; i < count; i++) {
            const p = particles[Math.floor(Math.random() * particles.length)];
            if (!p) continue;
            p.x = x + rand(-8, 8);
            p.y = y + rand(-8, 8);
            const ang = rand(0, Math.PI * 2);
            const spd = rand(32, 84);
            p.vx = Math.cos(ang) * spd;
            p.vy = Math.sin(ang) * spd;
          }
        }

        function spawnRipple(x, y, maxR = 42, color = MODE_THEMES[currentMode].ripple) {
          if (ripples.length > 18) ripples.shift();
          ripples.push({ x, y, r: 3, maxR, alpha: 0.58, color });
        }

        function getBranchTip(br, t, windForce) {
          const sway = (Math.sin(t * 1.32 + br.phase) + windForce * 0.62) * br.swayAmp + br.deflect;
          return {
            x: br.p3.x + sway,
            y: br.p3.y + Math.abs(sway) * 0.12,
          };
        }

        function spawnVisitor() {
          const candidates = branches.filter((b) => b.depth >= 1);
          if (!candidates.length) return;
          const branch = candidates[Math.floor(Math.random() * candidates.length)];
          const fromLeft = Math.random() > 0.5;
          visitor = {
            type: currentMode === 'roadmap' ? 'butterfly' : 'bird',
            x: fromLeft ? -34 : width + 34,
            y: rand(height * 0.10, height * 0.40),
            state: 'approach',
            branch,
            restTimer: rand(2.8, 4.2),
            wingPhase: 0,
            facing: fromLeft ? 1 : -1,
            exitX: fromLeft ? width + 48 : -48,
            exitY: rand(height * 0.06, height * 0.28),
          };
        }

        function updateParallaxLayers() {
          if (!MotionSystem.isPcLivingBg()) return;
          const dx = normTargetX - normCurX;
          const dy = normTargetY - normCurY;
          if (Math.abs(dx) > 0.0005 || Math.abs(dy) > 0.0005) {
            normCurX += dx * 0.08;
            normCurY += dy * 0.08;
            for (let i = 0; i < parallaxSlots.length; i++) {
              const { el, amp } = parallaxSlots[i];
              const tx = (-normCurX * amp).toFixed(2);
              const ty = (-normCurY * amp * 0.75).toFixed(2);
              el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
            }
          }
        }

        function drawGodRays(t, color) {
          ctx.save();
          for (let i = 0; i < 3; i++) {
            const x = width * (0.16 + i * 0.31) + Math.sin(t * 0.26 + i) * 28 - normCurX * 14;
            const g = ctx.createLinearGradient(x, 0, x + height * 0.34, height);
            g.addColorStop(0, color);
            g.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.moveTo(x - 42, 0);
            ctx.lineTo(x + 92, 0);
            ctx.lineTo(x + height * 0.42 + 115, height);
            ctx.lineTo(x + height * 0.42 - 58, height);
            ctx.closePath();
            ctx.fill();
          }
          ctx.restore();
        }

        function drawBranchesAndBlossoms(t, windForce) {
          const pal = MODE_THEMES[currentMode];
          const mobFade = isMobileViewport() ? 0.78 : 1;
          const pxShiftX = -normCurX * 14;
          const pxShiftY = -normCurY * 10;

          ctx.save();
          ctx.translate(pxShiftX, pxShiftY);

          for (const br of branches) {
            const localT = clamp((sceneTime - br.startDelay) / br.duration, 0, 1);
            if (localT <= 0) continue;

            const prog = easeOutCubic(localT);
            const sway = (Math.sin(t * 1.32 + br.phase) + windForce * 0.62) * br.swayAmp + br.deflect;
            const steps = 14;
            const maxStep = Math.max(1, Math.floor(steps * prog));

            ctx.lineCap = 'round';
            let prev = { x: br.p0.x, y: br.p0.y };
            for (let i = 1; i <= maxStep; i++) {
              const tt = i / steps;
              if (tt > prog) break;
              const pt = cubicBezier(br.p0, br.p1, br.p2, br.p3, tt);
              const bend = tt * tt;
              const cur = {
                x: pt.x + sway * bend,
                y: pt.y + Math.abs(sway) * 0.12 * bend,
              };
              const lw = lerp(br.thickStart, br.thickEnd, tt);

              if (quality.doubleStroke) {
                ctx.strokeStyle = pal.inkLight;
                ctx.globalAlpha = 0.28 * mobFade;
                ctx.lineWidth = lw * 1.3;
                ctx.beginPath();
                ctx.moveTo(prev.x + 0.8, prev.y + 0.8);
                ctx.lineTo(cur.x + 0.8, cur.y + 0.8);
                ctx.stroke();
              }

              ctx.globalAlpha = 0.78 * mobFade;
              ctx.strokeStyle = pal.ink;
              ctx.lineWidth = lw;
              ctx.beginPath();
              ctx.moveTo(prev.x, prev.y);
              ctx.lineTo(cur.x, cur.y);
              ctx.stroke();
              prev = cur;
            }
          }

          ctx.globalAlpha = 0.92 * mobFade;
          for (const bl of blossoms) {
            const localT = clamp((sceneTime - bl.popDelay) / 0.42, 0, 1);
            if (localT <= 0) continue;
            const sc = easeOutBack(localT);
            const br = bl.branch;
            const sway = (Math.sin(t * 1.32 + br.phase) + windForce * 0.62) * br.swayAmp + br.deflect;
            const pt = cubicBezier(br.p0, br.p1, br.p2, br.p3, bl.t);
            const bend = bl.t * bl.t;
            const x = pt.x + sway * bend;
            const y = pt.y + Math.abs(sway) * 0.12 * bend;
            const img = sprites[bl.spriteKey];
            if (!img) continue;
            const sz = bl.size * sc;

            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(bl.rot + Math.sin(t * 1.65 + br.phase) * 0.08);
            ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
            ctx.restore();
          }
          ctx.restore();
        }

        function drawMountainsAndBamboo(t, windForce) {
          for (const m of mountains) {
            ctx.fillStyle = `rgba(33, 69, 54, ${m.alpha})`;
            ctx.beginPath();
            ctx.moveTo(-10, height + 10);
            for (const pt of m.pts) ctx.lineTo(pt.x - normCurX * 6, pt.y - normCurY * 3);
            ctx.lineTo(width + 10, height + 10);
            ctx.closePath();
            ctx.fill();
          }

          const leafImg = sprites.articleLeaf;
          ctx.save();
          ctx.translate(-normCurX * 14, -normCurY * 8);
          for (const st of bambooStalks) {
            const prog = clamp((sceneTime - st.startDelay) / st.duration, 0, 1);
            if (prog <= 0) continue;

            const sway = (Math.sin(t * 1.05 + st.phase) + windForce * 0.52) * 13;
            const totalSegs = st.nodes.length - 1;
            const exactSeg = prog * totalSegs;

            const getPos = (idx) => {
              const tt = idx / totalSegs;
              const n = st.nodes[idx];
              return { x: n.x + sway * tt * tt, y: n.y };
            };

            for (let i = 0; i < totalSegs; i++) {
              const segProg = clamp(exactSeg - i, 0, 1);
              if (segProg <= 0) break;
              const pA = getPos(i);
              const pB = getPos(i + 1);
              const curB = { x: lerp(pA.x, pB.x, segProg), y: lerp(pA.y, pB.y, segProg) };

              ctx.strokeStyle = `rgba(33, 69, 54, ${st.alpha.toFixed(3)})`;
              ctx.lineWidth = lerp(st.thickness, st.thickness * 0.55, i / totalSegs);
              ctx.beginPath();
              ctx.moveTo(pA.x, pA.y);
              ctx.lineTo(curB.x, curB.y);
              ctx.stroke();

              if (segProg >= 0.99) {
                ctx.strokeStyle = `rgba(22, 50, 38, ${Math.min(1, st.alpha + 0.14).toFixed(3)})`;
                ctx.lineWidth = 2.0;
                const ang = Math.atan2(pB.y - pA.y, pB.x - pA.x) + Math.PI / 2;
                const hw = lerp(st.thickness, st.thickness * 0.55, i / totalSegs) * 0.72;
                ctx.beginPath();
                ctx.moveTo(pB.x - Math.cos(ang) * hw, pB.y - Math.sin(ang) * hw);
                ctx.lineTo(pB.x + Math.cos(ang) * hw, pB.y + Math.sin(ang) * hw);
                ctx.stroke();
              }
            }

            for (const lf of st.leaves) {
              const lp = clamp((sceneTime - lf.popDelay) / 0.38, 0, 1);
              if (lp <= 0) continue;
              const sc = easeOutBack(lp);
              const pos = getPos(lf.nodeIndex);
              ctx.save();
              ctx.globalAlpha = st.alpha;
              ctx.translate(pos.x, pos.y);
              ctx.rotate(lf.angle + Math.sin(t * 1.7 + st.phase) * 0.08);
              const sz = lf.len * sc;
              ctx.drawImage(leafImg, 0, -sz * 0.27, sz, sz * 0.54);
              ctx.restore();
            }
          }
          ctx.restore();
        }

        function drawSilkCurves(t) {
          ctx.save();
          ctx.translate(-normCurX * 10, -normCurY * 6);
          for (const cv of silkCurves) {
            const prog = clamp((sceneTime - cv.startDelay) / cv.duration, 0, 1);
            if (prog <= 0) continue;
            const maxX = width * easeOutCubic(prog);
            ctx.strokeStyle = cv.color;
            ctx.lineWidth = cv.width;
            ctx.beginPath();
            for (let x = 0; x <= maxX; x += 20) {
              const y = cv.baseY + Math.sin(x * cv.freq + t * cv.speed + cv.phase) * cv.amp;
              if (x === 0) ctx.moveTo(x, y);
              else ctx.lineTo(x, y);
            }
            ctx.stroke();
          }

          for (const pl of silkPulses) {
            const cv = silkCurves[pl.curveIdx];
            if (!cv) continue;
            const prog = clamp((sceneTime - cv.startDelay) / cv.duration, 0, 1);
            if (prog < pl.t) continue;
            const x = pl.t * width;
            const y = cv.baseY + Math.sin(x * cv.freq + t * cv.speed + cv.phase) * cv.amp;
            const r = 2.6 + Math.sin(t * 3.0 + pl.phase) * 0.9;
            ctx.fillStyle = 'rgba(91, 95, 199, 0.58)';
            ctx.beginPath();
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(138, 142, 224, 0.20)';
            ctx.beginPath();
            ctx.arc(x, y, r * 2.8, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();
        }

        function drawWaterAndRipples() {
          const waterY = height * 0.86;
          if (quality.waterMirror && (currentMode === 'article' || currentMode === 'roadmap')) {
            const g = ctx.createLinearGradient(0, waterY, 0, height);
            g.addColorStop(0, 'rgba(255, 255, 255, 0)');
            g.addColorStop(
              1,
              currentMode === 'article' ? 'rgba(182, 218, 198, 0.34)' : 'rgba(176, 204, 226, 0.34)'
            );
            ctx.fillStyle = g;
            ctx.fillRect(0, waterY, width, height - waterY);

            ctx.strokeStyle =
              currentMode === 'article' ? 'rgba(33, 69, 54, 0.09)' : 'rgba(53, 88, 118, 0.10)';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, waterY);
            ctx.lineTo(width, waterY);
            ctx.stroke();
          }

          for (const rp of ripples) {
            ctx.save();
            ctx.globalAlpha = clamp(rp.alpha, 0, 1);
            ctx.strokeStyle = rp.color;
            ctx.lineWidth = 1.15;
            ctx.beginPath();
            ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.30, 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }

        function drawCreatures(t) {
          const pxShiftX = -normCurX * 14;
          const pxShiftY = -normCurY * 10;

          if (visitor) {
            const v = visitor;
            ctx.save();
            ctx.translate(v.x + pxShiftX, v.y + pxShiftY);
            ctx.scale(v.facing, 1);
            if (v.type === 'bird') {
              const flap = v.state === 'rest' ? 0 : Math.sin(v.wingPhase) * 8.2;
              const tilt = v.state === 'rest' ? Math.sin(t * 2.4) * 0.13 : 0;
              ctx.rotate(tilt);
              ctx.fillStyle = currentMode === 'radicals' ? 'rgba(42, 40, 38, 0.84)' : 'rgba(54, 42, 30, 0.84)';
              ctx.beginPath();
              ctx.ellipse(0, 0, 9.2, 5.0, -0.15, 0, Math.PI * 2);
              ctx.fill();
              ctx.beginPath();
              ctx.arc(8.2, -3.6, 3.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(11.6, -4.0);
              ctx.lineTo(16.0, -2.6);
              ctx.lineTo(11.6, -1.6);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(-7.2, 1);
              ctx.lineTo(-15.5, 4.6);
              ctx.lineTo(-13.0, -1.8);
              ctx.fill();
              ctx.beginPath();
              ctx.moveTo(-2, -1);
              ctx.quadraticCurveTo(2, -11.0 - flap, -8.2, -5.2 - flap * 0.5);
              ctx.fill();
            } else {
              const flap = Math.abs(Math.sin(v.wingPhase));
              ctx.fillStyle = 'rgba(72, 114, 152, 0.62)';
              ctx.beginPath();
              ctx.ellipse(-3, -4.4 * flap, 7.2, 5.0 * Math.max(0.28, flap), -0.35, 0, Math.PI * 2);
              ctx.ellipse(-4.4, 3.1 * flap, 5.0, 3.4 * Math.max(0.28, flap), 0.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(53, 88, 118, 0.86)';
              ctx.beginPath();
              ctx.arc(0, 0, 1.9, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          if (kois.length) {
            for (const k of kois) {
              ctx.save();
              ctx.translate(k.x, k.y);
              ctx.rotate(k.angle);
              ctx.fillStyle = k.color;
              const wag = Math.sin(t * 5.6 + k.turnPhase) * 3.6;
              ctx.beginPath();
              ctx.moveTo(14.5, 0);
              ctx.quadraticCurveTo(4, -6.2, -12.5, wag * 0.4);
              ctx.lineTo(-20, wag - 4.2);
              ctx.lineTo(-16.5, wag);
              ctx.lineTo(-20, wag + 4.2);
              ctx.lineTo(-12.5, wag * 0.4);
              ctx.quadraticCurveTo(4, 6.2, 14.5, 0);
              ctx.fill();
              ctx.restore();
            }
          }

          if (butterflies.length) {
            for (const b of butterflies) {
              const flap = Math.abs(Math.sin(b.wingPhase));
              ctx.save();
              ctx.translate(b.x + pxShiftX * 0.7, b.y + pxShiftY * 0.7);
              ctx.scale(b.facing, 1);
              ctx.fillStyle = 'rgba(91, 95, 199, 0.56)';
              ctx.beginPath();
              ctx.ellipse(-3, -4.4 * flap, 7.2, 5.0 * Math.max(0.26, flap), -0.35, 0, Math.PI * 2);
              ctx.ellipse(-4.4, 3.0 * flap, 5.0, 3.4 * Math.max(0.26, flap), 0.35, 0, Math.PI * 2);
              ctx.fill();
              ctx.fillStyle = 'rgba(62, 66, 148, 0.82)';
              ctx.beginPath();
              ctx.arc(0, 0, 1.8, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          }
        }

        function drawParticles(t) {
          const radKeys = ['radLeaf1', 'radLeaf2', 'radLeaf3'];
          const driftX = Math.sin(t * 0.22) * 8 - normCurX * 14;
          const driftY = Math.cos(t * 0.18) * 5 - normCurY * 9;

          for (const p of particles) {
            const mult = p.layer === 0 ? 0.32 : p.layer === 2 ? 1.75 : 0.92;
            const x = p.x + driftX * mult;
            const y = p.y + driftY * mult;

            // Fine silver-indigo rain threads in Roadmap mode (layer 0)
            if (currentMode === 'roadmap' && p.layer === 0 && morphTimer <= 0) {
              ctx.strokeStyle = 'rgba(72, 108, 142, 0.28)';
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.moveTo(x, y);
              ctx.lineTo(x + p.vx * 0.038, y + p.vy * 0.038);
              ctx.stroke();
              continue;
            }

            let img = sprites.songPetal;
            if (currentMode === 'song') img = p.layer === 2 ? sprites.songBokeh : sprites.songPetal;
            else if (currentMode === 'article') img = p.layer === 2 ? sprites.articleBokeh : sprites.articleLeaf;
            else if (currentMode === 'roadmap') img = p.layer === 2 ? sprites.roadmapBokeh : sprites.roadmapPetal;
            else if (currentMode === 'radicals') img = p.layer === 2 ? sprites.radBokeh : sprites[radKeys[p.variant]];
            else if (currentMode === 'starred') img = p.layer === 2 ? sprites.starredBokeh : sprites.starredMote;

            if (!img) continue;
            ctx.save();
            ctx.globalAlpha = p.alpha;
            ctx.translate(x, y);
            if (p.layer !== 2) ctx.rotate(p.rot);
            ctx.drawImage(img, -p.size / 2, -p.size / 2, p.size, p.size);
            ctx.restore();
          }
        }

        function drawTransitionAndBursts(now) {
          // Single Thin Organic Ink Wash Veil soaking gently into Xuan paper while paper crossfades
          if (transition.active && transition.layers.length) {
            const p = clamp(transition.progress, 0, 1);
            const pal = MODE_THEMES[currentMode];
            const fadeEnv = p < 0.14 ? p / 0.14 : Math.pow(1 - (p - 0.14) / 0.86, 1.65);
            const lay = transition.layers[0];
            const r = Math.max(14, lay.maxR * (0.05 + 0.95 * easeOutCubic(clamp(p * lay.lead, 0, 1))));
            const a = lay.peakAlpha * fadeEnv;

            if (a > 0.002) {
              const [cr, cg, cb] = pal.inkWashRgb;
              ctx.save();
              const grad = ctx.createRadialGradient(lay.ox, lay.oy, r * 0.08, lay.ox, lay.oy, r * 1.18);
              grad.addColorStop(0, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.42).toFixed(4)})`);
              grad.addColorStop(0.62, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.85).toFixed(4)})`);
              grad.addColorStop(0.88, `rgba(${cr}, ${cg}, ${cb}, ${(a * 0.95).toFixed(4)})`);
              grad.addColorStop(1, `rgba(${cr}, ${cg}, ${cb}, 0)`);
              traceOrganicBlob(lay.ox, lay.oy, r, lay.radii);
              ctx.fillStyle = grad;
              ctx.fill();
              ctx.restore();
            }
          }

          if (burstRings.length) {
            const alive = [];
            for (const rp of burstRings) {
              const p = (now - rp.bornAt) / rp.duration;
              if (p >= 1) continue;
              const ease = 1 - Math.pow(1 - p, 2.5);
              ctx.strokeStyle = `rgba(181, 56, 42, ${(0.24 * Math.pow(1 - p, 1.65)).toFixed(4)})`;
              ctx.lineWidth = Math.max(0.6, 1.8 * (1 - p * 0.55));
              ctx.beginPath();
              ctx.arc(rp.x, rp.y, rp.maxR * ease, 0, Math.PI * 2);
              ctx.stroke();
              alive.push(rp);
            }
            burstRings = alive;
          }
        }

        function updateAll(dt, t, windForce) {
          sceneTime += dt;

          if (transition.active) {
            transition.progress += dt * 1.28;
            if (transition.progress >= 1) {
              transition.progress = 1;
              transition.active = false;
            }
          }

          // Branch spring-damper physics
          for (const br of branches) {
            const acc = -26 * br.deflect - 4.2 * br.deflectVel;
            br.deflectVel += acc * dt;
            br.deflect += br.deflectVel * dt;
          }

          // Gentle petal/leaf shedding during wind gusts
          shedTimer -= dt;
          if (shedTimer <= 0 && branches.length && Math.abs(windForce) > 0.62) {
            shedTimer = rand(2.6, 5.2);
            const br = branches[Math.floor(Math.random() * branches.length)];
            const tip = getBranchTip(br, t, windForce);
            spawnParticleBurst(tip.x, tip.y, 2);
          }

          // DEV monochrome IT nodes
          if (currentMode === 'dev' && devNodes.length) {
            for (const nd of devNodes) {
              nd.x += nd.vx * dt;
              nd.y += nd.vy * dt;
              if (nd.x < -20) nd.x = width + 20;
              if (nd.x > width + 20) nd.x = -20;
              if (nd.y < -20) nd.y = height + 20;
              if (nd.y > height + 20) nd.y = -20;
            }
          }

          // Starred silk pulses
          for (const pl of silkPulses) {
            pl.t += pl.speed * dt;
            if (pl.t > 0.97) { pl.t = 0.97; pl.speed *= -1; }
            if (pl.t < 0.03) { pl.t = 0.03; pl.speed *= -1; }
          }

          // Water ripples
          for (let i = ripples.length - 1; i >= 0; i--) {
            const rp = ripples[i];
            rp.r += (rp.maxR - rp.r) * Math.min(1, dt * 3.4) + 11 * dt;
            rp.alpha -= dt * 0.56;
            if (rp.alpha <= 0.01) ripples.splice(i, 1);
          }

          // Bird / Butterfly visitor landing on branches (Song, Radicals, Roadmap)
          if (currentMode === 'song' || currentMode === 'radicals' || currentMode === 'roadmap') {
            if (!visitor) {
              visitorTimer -= dt;
              if (visitorTimer <= 0 && sceneTime > 1.7) spawnVisitor();
            } else {
              const v = visitor;
              v.wingPhase += dt * (v.state === 'rest' ? 2.8 : 15.5);
              const tip = getBranchTip(v.branch, t, windForce);
              if (v.state === 'approach') {
                const dx = tip.x - v.x;
                const dy = tip.y - 8 - v.y;
                const d = Math.hypot(dx, dy);
                v.facing = dx >= 0 ? 1 : -1;
                if (d < 10) {
                  v.state = 'rest';
                  v.branch.deflectVel += v.type === 'bird' ? 24 : 11;
                } else {
                  v.x += (dx / d) * 180 * dt;
                  v.y += (dy / d) * 180 * dt + Math.sin(t * 7) * 0.42;
                }
              } else if (v.state === 'rest') {
                v.x = tip.x;
                v.y = tip.y - 8;
                v.restTimer -= dt;
                if (v.restTimer <= 0) {
                  v.state = 'depart';
                  v.branch.deflectVel += v.type === 'bird' ? 20 : 9;
                  spawnParticleBurst(tip.x, tip.y, 4);
                }
              } else {
                const dx = v.exitX - v.x;
                const dy = v.exitY - v.y;
                const d = Math.hypot(dx, dy) + 1;
                v.facing = dx >= 0 ? 1 : -1;
                v.x += (dx / d) * 225 * dt;
                v.y += (dy / d) * 225 * dt;
                if (d < 24) {
                  visitor = null;
                  visitorTimer = rand(5.5, 9.5);
                }
              }
            }
          }

          // Koi fish gliding along bottom margin (Article, Roadmap)
          for (const k of kois) {
            k.angle += Math.sin(t * 0.62 + k.turnPhase) * 0.48 * dt;
            k.x += Math.cos(k.angle) * k.speed * dt;
            k.y += Math.sin(k.angle) * k.speed * dt;
            if (k.y < height * 0.78) k.angle += 0.85 * dt;
            if (k.y > height * 0.95) k.angle -= 0.85 * dt;
            if (k.x < -45) k.x = width + 35;
            if (k.x > width + 45) k.x = -35;
            k.rippleCd -= dt;
            if (k.rippleCd <= 0) {
              k.rippleCd = rand(1.3, 2.4);
              spawnRipple(k.x, k.y, rand(22, 38), MODE_THEMES[currentMode].ripple);
            }
          }

          // Butterflies gliding along margins in Starred mode
          for (const b of butterflies) {
            b.wingPhase += dt * 11;
            b.vx += (Math.sin(t * 0.7 + b.driftPhase) * 28 + windForce * 6 - b.vx) * dt * 1.4;
            b.vy += (Math.cos(t * 0.9 + b.driftPhase) * 20 - b.vy) * dt * 1.4;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            if (Math.abs(b.vx) > 2) b.facing = b.vx >= 0 ? 1 : -1;
            if (b.x < -30) b.x = width + 24;
            if (b.x > width + 30) b.x = -24;
            if (b.y < height * 0.12) b.vy += 18 * dt;
            if (b.y > height * 0.86) b.vy -= 18 * dt;
          }

          // Particles + Vortex Mode Morphing
          const cx = width * 0.5;
          const cy = height * 0.5;
          if (morphTimer > 0) morphTimer = Math.max(0, morphTimer - dt);

          for (const p of particles) {
            if (morphTimer > 0) {
              const dx = cx - p.x;
              const dy = cy - p.y;
              const d = Math.hypot(dx, dy) + 1;
              const swirl = 230 * (morphTimer / 0.72);
              p.vx += ((dx / d) * 120 - (dy / d) * swirl) * dt * 2.1;
              p.vy += ((dy / d) * 120 + (dx / d) * swirl) * dt * 2.1;
              p.vx *= 0.94;
              p.vy *= 0.94;
            } else {
              const windPush = windForce * (15 + p.layer * 7);
              if (currentMode === 'song') {
                p.vx += (Math.sin(t * 1.25 + p.phase) * 20 + 13 + windPush - p.vx) * dt * 1.5;
                p.vy += (28 + p.layer * 11 - p.vy) * dt * 1.5;
              } else if (currentMode === 'article') {
                p.vx += (Math.sin(t * 1.0 + p.phase) * 16 - 8 + windPush - p.vx) * dt * 1.4;
                p.vy += (22 + p.layer * 8 - p.vy) * dt * 1.4;
              } else if (currentMode === 'roadmap') {
                if (p.layer === 0) {
                  p.vx = -38 + windForce * 12;
                  p.vy = 340;
                } else {
                  p.vx += (Math.sin(t * 1.3 + p.phase) * 22 - 10 + windPush - p.vx) * dt * 1.4;
                  p.vy += (34 + p.layer * 10 - p.vy) * dt * 1.4;
                }
              } else if (currentMode === 'radicals') {
                p.vx += (Math.sin(t * 1.35 + p.phase) * 24 + 8 + windPush - p.vx) * dt * 1.4;
                p.vy += (32 + p.layer * 10 - p.vy) * dt * 1.4;
              } else if (currentMode === 'starred') {
                p.vx += (Math.sin(t * 0.9 + p.phase) * 16 + 10 + windPush * 0.4 - p.vx) * dt * 1.2;
                p.vy += (-10 + Math.cos(t * 0.8 + p.phase) * 12 - p.vy) * dt * 1.2;
              }
            }

            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.rot += p.vRot * dt;

            if (currentMode === 'roadmap' && p.layer === 0 && p.y > height * 0.87 && Math.random() < 0.08) {
              spawnRipple(p.x, rand(height * 0.87, height * 0.97), rand(18, 34), MODE_THEMES.roadmap.ripple);
            }

            if (p.y > height + 48) { p.y = -36; p.x = rand(0, width); }
            if (p.y < -56) { p.y = height + 36; p.x = rand(0, width); }
            if (p.x > width + 56) p.x = -46;
            if (p.x < -56) p.x = width + 46;
          }
        }

        function renderFrame(now) {
          ctx.clearRect(0, 0, width, height);
          const wf = wind.gustStrength;
          if (quality.godRays) {
            drawGodRays(elapsed, MODE_THEMES[currentMode].godRay);
          }

          if (currentMode === 'dev') {
            const maxDist = isMobileViewport() ? 110 : 148;
            ctx.save();
            ctx.lineWidth = 0.85;
            for (let i = 0; i < devNodes.length; i++) {
              const a = devNodes[i];
              for (let j = i + 1; j < devNodes.length; j++) {
                const b = devNodes[j];
                const d = Math.hypot(a.x - b.x, a.y - b.y);
                if (d < maxDist) {
                  ctx.strokeStyle = `rgba(24, 24, 27, ${((1 - d / maxDist) * 0.14).toFixed(3)})`;
                  ctx.beginPath();
                  ctx.moveTo(a.x, a.y);
                  ctx.lineTo(b.x, b.y);
                  ctx.stroke();
                }
              }
              ctx.fillStyle = 'rgba(24, 24, 27, 0.28)';
              ctx.beginPath();
              ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
            drawTransitionAndBursts(now);
            return;
          }

          if (currentMode === 'song' || currentMode === 'roadmap' || currentMode === 'radicals') {
            drawBranchesAndBlossoms(elapsed, wf);
          } else if (currentMode === 'article') {
            drawMountainsAndBamboo(elapsed, wf);
          } else if (currentMode === 'starred') {
            drawSilkCurves(elapsed);
          }

          drawWaterAndRipples();
          if (!quality.ldm) {
            drawCreatures(elapsed);
            drawParticles(elapsed);
          }
          drawTransitionAndBursts(now);
        }

        function tick(now) {
          if (document.hidden || quality.ultra || quality.ldm) {
            rafId = null;
            return;
          }
          rafId = requestAnimationFrame(tick);
          // Cap decorative background canvas (~60-72fps) so 144Hz stays dedicated to UI & brush strokes
          if (now - lastTime < 13.5) return;

          const dt = Math.min((now - lastTime) / 1000, 0.05);
          lastTime = now;
          elapsed += dt;

          updateParallaxLayers();
          wind.update(dt, elapsed);
          updateAll(dt, elapsed, wind.gustStrength);
          renderFrame(now);
        }

        function isBgAnimActive() {
          return !quality.ultra && !quality.ldm;
        }

        function startLoop() {
          if (!rafId && !document.hidden && isBgAnimActive()) {
            lastTime = performance.now();
            rafId = requestAnimationFrame(tick);
          }
        }

        function stopLoop() {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
        }

        function resize() {
          width = Math.max(1, window.innerWidth);
          height = Math.max(1, window.innerHeight);
          dpr = Math.min(window.devicePixelRatio || 1, quality.maxDpr);
          canvas.width = Math.floor(width * dpr);
          canvas.height = Math.floor(height * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          generateScene(currentMode);
          resetCreatures(currentMode);
          syncParticleCount();
          if (!MotionSystem.isDesktopRichMotion()) {
            parallaxSlots.forEach(({ el }) => {
              el.style.transform = '';
            });
          }
          if (quality.ldm || MotionSystem.isReducedMotion()) {
            sceneTime = 4;
            renderFrame(performance.now());
          }
        }

        function syncQualityButtons() {
          document.querySelectorAll('[data-bg-quality]').forEach((btn) => {
            const act = btn.getAttribute('data-bg-quality') === quality.id;
            btn.classList.toggle('active', act);
            btn.setAttribute('aria-pressed', String(act));
          });
        }

        function syncLdmClass() {
          if (document.body) {
            document.body.classList.toggle('ldm-mode', Boolean(quality.ldm));
            document.body.classList.toggle('ultra-ldm-mode', Boolean(quality.ultra));
          }
        }

        function setQuality(qId) {
          if (!QUALITY_PROFILES[qId] || quality.id === qId) return;
          quality = QUALITY_PROFILES[qId];
          try {
            localStorage.setItem(QUALITY_STORAGE_KEY, qId);
          } catch (_) {}
          syncLdmClass();
          syncQualityButtons();
          resize();
          if (quality.ultra) {
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = null;
            }
            if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
            return;
          }
          if (quality.ldm) {
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = null;
            }
            sceneTime = 4;
            renderFrame(performance.now());
          } else if (isBgAnimActive()) {
            startLoop();
          }
        }

        function redraw() {
          generateScene(currentMode);
          resetCreatures(currentMode);
          if (!isBgAnimActive()) {
            sceneTime = 4;
            renderFrame(performance.now());
          }
        }

        function setMode(mode, ox, oy, animateWave = true) {
          const next = MODE_THEMES[mode] ? mode : 'song';
          if (canvas) canvas.style.opacity = '1';
          const changed = next !== currentMode;
          currentMode = next;
          if (!changed && sceneTime > 0) return;

          // Pure clean fade on mode switch (ink-blot wave disabled)
          transition.active = false;
          transition.progress = 0;
          morphTimer = 0;
          if (canvas && animateWave && isBgAnimActive()) {
            canvas.style.opacity = '0.18';
            requestAnimationFrame(() => {
              if (canvas) canvas.style.opacity = '1';
            });
          }

          generateScene(next);
          resetCreatures(next);
          syncParticleCount();

          if (!isBgAnimActive()) {
            sceneTime = 4;
            renderFrame(performance.now());
          }
        }

        function triggerBurstRing(clientX, clientY) {
          if (!isBgAnimActive()) return;
          burstRings.push({
            x: clientX,
            y: clientY,
            maxR: 92 + Math.random() * 24,
            bornAt: performance.now(),
            duration: 660,
          });
          if (burstRings.length > 6) burstRings.shift();
          spawnParticleBurst(clientX, clientY, 4);
        }

        function bindControls() {
          document.querySelectorAll('[data-bg-quality]').forEach((btn) => {
            btn.addEventListener('click', () => setQuality(btn.getAttribute('data-bg-quality')));
          });

          syncQualityButtons();

          window.addEventListener(
            'pointermove',
            (e) => {
              if (!MotionSystem.isPcLivingBg() || e.pointerType !== 'mouse') return;
              const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
              const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
              normTargetX = clamp(nx, -1, 1);
              normTargetY = clamp(ny, -1, 1);
            },
            { passive: true }
          );

          document.addEventListener('pointerleave', () => {
            normTargetX = 0;
            normTargetY = 0;
          });

          document.addEventListener('visibilitychange', () => {
            if (document.hidden) stopLoop();
            else startLoop();
          });
        }

        function init() {
          buildSprites();
          parallaxSlots = Array.from(document.querySelectorAll('[data-depth]')).map((el) => ({
            el,
            amp: DEPTH_AMP[el.dataset.depth] || 8,
          }));
          bindControls();
          resize();

          let resizeTimer = null;
          window.addEventListener(
            'resize',
            () => {
              clearTimeout(resizeTimer);
              resizeTimer = setTimeout(resize, 130);
            },
            { passive: true }
          );
          window.addEventListener('orientationchange', () => {
            setTimeout(resize, 240);
          });

          syncLdmClass();
          if (!isBgAnimActive()) {
            sceneTime = 4;
            renderFrame(performance.now());
          } else {
            startLoop();
          }
        }

        return { init, setMode, triggerBurstRing, setQuality, redraw, getQuality: () => quality.id };
      })();

      // ============================================================
      // WEB AUDIO API SFX
      // ============================================================
      const SoundFX = (() => {
        let audioCtx = null;

        function getCtx() {
          const Ctx = window.AudioContext || window.webkitAudioContext;
          if (!Ctx) return null;
          if (!audioCtx) audioCtx = new Ctx();
          if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
          return audioCtx;
        }

        let strokeNoteIdx = 0;

        function playStrokeHit(packOverride) {
          const pack = packOverride || window.__moyunSoundPack || 'sound_default';
          if (pack === 'sound_default') return;
          const ctx = getCtx();
          if (!ctx) return;
          const now = ctx.currentTime;
          try {
            if (pack === 'sound_guzheng') {
              // Pentatonic Guzheng pluck cycling C5, D5, E5, G5, A5, C6
              const pent = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
              const freq = pent[strokeNoteIdx++ % pent.length];
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(freq, now);
              g.gain.setValueAtTime(0.0001, now);
              g.gain.linearRampToValueAtTime(0.18, now + 0.005);
              g.gain.exponentialRampToValueAtTime(0.0008, now + 0.45);
              osc.connect(g); g.connect(ctx.destination);
              osc.start(now); osc.stop(now + 0.48);
            } else if (pack === 'sound_chime') {
              const chimes = [1318.5, 1567.98, 1760.0, 2093.0];
              const freq = chimes[strokeNoteIdx++ % chimes.length];
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(freq, now);
              g.gain.setValueAtTime(0.0001, now);
              g.gain.linearRampToValueAtTime(0.11, now + 0.006);
              g.gain.exponentialRampToValueAtTime(0.0006, now + 0.52);
              osc.connect(g); g.connect(ctx.destination);
              osc.start(now); osc.stop(now + 0.55);
            } else if (pack === 'sound_muyu') {
              // Crisp hollow wooden-fish "cốc!" knock
              const osc = ctx.createOscillator();
              const bp = ctx.createBiquadFilter();
              const g = ctx.createGain();
              osc.type = 'triangle';
              const pitch = 680 + (strokeNoteIdx++ % 3) * 45;
              osc.frequency.setValueAtTime(pitch, now);
              osc.frequency.exponentialRampToValueAtTime(pitch * 0.62, now + 0.08);
              bp.type = 'bandpass';
              bp.frequency.setValueAtTime(860, now);
              bp.Q.setValueAtTime(3.2, now);
              g.gain.setValueAtTime(0.0001, now);
              g.gain.linearRampToValueAtTime(0.32, now + 0.004);
              g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
              osc.connect(bp); bp.connect(g); g.connect(ctx.destination);
              osc.start(now); osc.stop(now + 0.13);
            }
          } catch (_) {}
        }

        function playWordSuccess(packOverride) {
          const ctx = getCtx();
          if (!ctx) return;
          const now = ctx.currentTime;
          const pack = packOverride || window.__moyunSoundPack || 'sound_default';
          if (pack === 'sound_guzheng') {
            // Sweeping pentatonic Guzheng glissando chord
            const notes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
            notes.forEach((f, idx) => {
              const st = now + idx * 0.045;
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(f, st);
              g.gain.setValueAtTime(0.0001, st);
              g.gain.linearRampToValueAtTime(0.14, st + 0.006);
              g.gain.exponentialRampToValueAtTime(0.0007, st + 0.85);
              osc.connect(g); g.connect(ctx.destination);
              osc.start(st); osc.stop(st + 0.9);
            });
            return;
          }
          if (pack === 'sound_chime') {
            // Resonant temple bronze bell + harmonic shimmer
            const freqs = [1046.5, 1567.98, 2093.0, 2637.0];
            freqs.forEach((f, idx) => {
              const st = now + idx * 0.05;
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(f, st);
              g.gain.setValueAtTime(0.0001, st);
              g.gain.linearRampToValueAtTime(0.11 / (1 + idx * 0.25), st + 0.008);
              g.gain.exponentialRampToValueAtTime(0.0006, st + 1.15);
              osc.connect(g); g.connect(ctx.destination);
              osc.start(st); osc.stop(st + 1.2);
            });
            return;
          }
          if (pack === 'sound_muyu') {
            // Double wooden-fish knock + warm ceremonial mini-drum hit
            [0, 0.09].forEach((off, k) => {
              const st = now + off;
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = 'triangle';
              osc.frequency.setValueAtTime(740 + k * 90, st);
              osc.frequency.exponentialRampToValueAtTime(480, st + 0.08);
              g.gain.setValueAtTime(0.0001, st);
              g.gain.linearRampToValueAtTime(0.24, st + 0.004);
              g.gain.exponentialRampToValueAtTime(0.001, st + 0.11);
              osc.connect(g); g.connect(ctx.destination);
              osc.start(st); osc.stop(st + 0.12);
            });
            const dSt = now + 0.19;
            const dOsc = ctx.createOscillator();
            const dG = ctx.createGain();
            dOsc.type = 'sine';
            dOsc.frequency.setValueAtTime(190, dSt);
            dOsc.frequency.exponentialRampToValueAtTime(72, dSt + 0.26);
            dG.gain.setValueAtTime(0.0001, dSt);
            dG.gain.linearRampToValueAtTime(0.32, dSt + 0.006);
            dG.gain.exponentialRampToValueAtTime(0.001, dSt + 0.34);
            dOsc.connect(dG); dG.connect(ctx.destination);
            dOsc.start(dSt); dOsc.stop(dSt + 0.36);
            return;
          }
          const notes = [587.33, 659.25, 880.0, 987.77, 1174.66];
          const master = ctx.createGain();
          master.gain.setValueAtTime(0.22, now);
          master.connect(ctx.destination);

          notes.forEach((freq, idx) => {
            const start = now + idx * 0.068;
            const dur = 1.05;
            const osc1 = ctx.createOscillator();
            const g1 = ctx.createGain();
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(freq, start);
            g1.gain.setValueAtTime(0.0001, start);
            g1.gain.linearRampToValueAtTime(0.24, start + 0.008);
            g1.gain.exponentialRampToValueAtTime(0.0008, start + dur);
            osc1.connect(g1);
            g1.connect(master);
            osc1.start(start);
            osc1.stop(start + dur + 0.02);

            const osc2 = ctx.createOscillator();
            const g2 = ctx.createGain();
            osc2.type = 'sine';
            osc2.frequency.setValueAtTime(freq * 2, start);
            g2.gain.setValueAtTime(0.0001, start);
            g2.gain.linearRampToValueAtTime(0.085, start + 0.006);
            g2.gain.exponentialRampToValueAtTime(0.0006, start + dur * 0.7);
            osc2.connect(g2);
            g2.connect(master);
            osc2.start(start);
            osc2.stop(start + dur * 0.75);
          });
        }

        function playCharComplete() {
          const ctx = getCtx();
          if (!ctx) return;
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(784, now);
          osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.09);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(0.14, now + 0.008);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.32);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 0.35);
        }

        function playMistake() {
          const ctx = getCtx();
          if (!ctx) return;
          const now = ctx.currentTime;

          const drumOsc = ctx.createOscillator();
          const drumGain = ctx.createGain();
          drumOsc.type = 'sine';
          drumOsc.frequency.setValueAtTime(144, now);
          drumOsc.frequency.exponentialRampToValueAtTime(58, now + 0.16);
          drumGain.gain.setValueAtTime(0.0001, now);
          drumGain.gain.linearRampToValueAtTime(0.28, now + 0.005);
          drumGain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
          drumOsc.connect(drumGain);
          drumGain.connect(ctx.destination);
          drumOsc.start(now);
          drumOsc.stop(now + 0.21);

          const woodOsc = ctx.createOscillator();
          const woodFilter = ctx.createBiquadFilter();
          const woodGain = ctx.createGain();
          woodOsc.type = 'triangle';
          woodOsc.frequency.setValueAtTime(460, now);
          woodOsc.frequency.exponentialRampToValueAtTime(310, now + 0.06);
          woodFilter.type = 'bandpass';
          woodFilter.frequency.setValueAtTime(540, now);
          woodFilter.Q.setValueAtTime(3.2, now);
          woodGain.gain.setValueAtTime(0.0001, now);
          woodGain.gain.linearRampToValueAtTime(0.22, now + 0.004);
          woodGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
          woodOsc.connect(woodFilter);
          woodFilter.connect(woodGain);
          woodGain.connect(ctx.destination);
          woodOsc.start(now);
          woodOsc.stop(now + 0.09);
        }

        function playRankUp() {
          try {
            const ctx = getCtx();
            if (!ctx) return;
            const now = ctx.currentTime;
            const master = ctx.createGain();
            master.gain.setValueAtTime(0.22, now);
            master.connect(ctx.destination);

            // Subtle bass impact thud
            const sub = ctx.createOscillator();
            const subGain = ctx.createGain();
            sub.type = 'sine';
            sub.frequency.setValueAtTime(165, now + 0.34);
            sub.frequency.exponentialRampToValueAtTime(52, now + 0.62);
            subGain.gain.setValueAtTime(0.0001, now + 0.34);
            subGain.gain.linearRampToValueAtTime(0.32, now + 0.355);
            subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
            sub.connect(subGain);
            subGain.connect(master);
            sub.start(now + 0.34);
            sub.stop(now + 0.72);

            // Ascending heroic crystalline chord (E5 - G#5 - B5 - E6)
            const chord = [659.25, 830.61, 987.77, 1318.51];
            chord.forEach((freq, idx) => {
              const t0 = now + 0.36 + idx * 0.055;
              const dur = 0.95;
              const osc = ctx.createOscillator();
              const g = ctx.createGain();
              osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
              osc.frequency.setValueAtTime(freq, t0);
              g.gain.setValueAtTime(0.0001, t0);
              g.gain.linearRampToValueAtTime(0.22, t0 + 0.02);
              g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
              osc.connect(g);
              g.connect(master);
              osc.start(t0);
              osc.stop(t0 + dur + 0.03);
            });
          } catch (_) {}
        }

        return { playWordSuccess, playCharComplete, playMistake, playRankUp, playStrokeHit };
      })();
      window.SoundFX = SoundFX;

      // ============================================================
      // 1. HSK 3.0 DICTIONARY + GITHUB STATIC DATA LOADER (hsk1-3.json)
      // ============================================================
      function setDictStatus(kind, zhText, viText) {
        dom.dictDot.className = `dict-dot ${kind}`;
        dom.dictStatusText.innerHTML = '';
        dom.dictStatusText.appendChild(makeBilingualFragment(zhText, viText));
      }

      // Official HSK 3.0 primary pinyin overrides for polyphonic characters (多音字)
      const HSK_PINYIN_OVERRIDES = window.__MOYUN_CATALOG__.HSK_PINYIN_OVERRIDES;

      function normalizePinyinCompare(py) {
        return String(py || '').normalize('NFC').toLowerCase().replace(/\s+/g, '');
      }

      function scoreDrKameleonForm(form, expectedPyNorm) {
        if (!form) return -100;
        const meanings = form.m || form.meanings;
        if (!Array.isArray(meanings) || meanings.length === 0) return -60;
        const first = String(meanings[0] || '').trim();
        const joined = meanings.join('; ');
        const trans = form.i || form.transcriptions;
        const py = trans ? String(trans.y || trans.pinyin || '').trim() : '';

        let score = 100;
        if (/^(surname\b|used in\b|variant of\b|old variant\b|archaic\b|see also\b|see\s|abbr\.|abbreviation\b|erhua variant|\(bound form\)|taiwan pr\.|one-tenth\b|unit of\b)/i.test(first)) {
          score -= 75;
        }
        if (/\b(surname|used in|variant of|old variant|archaic|literary|classical|unit of dry measure|county in|river in|dynasty)\b/i.test(joined)) {
          score -= 35;
        }
        if (py && /^[A-Z]/.test(py)) {
          score -= 40;
        }
        if (meanings.length >= 2) score += 8;
        if (expectedPyNorm && py && normalizePinyinCompare(py) === expectedPyNorm) {
          score += 90;
        }
        return score;
      }

      function pickBestDrKameleonForm(forms, rawSimp) {
        if (!Array.isArray(forms) || forms.length === 0) return null;
        const overridePy = rawSimp && HSK_PINYIN_OVERRIDES[rawSimp] ? HSK_PINYIN_OVERRIDES[rawSimp] : '';
        const refPy = overridePy || (rawSimp ? getFallbackPinyin(rawSimp) : '');
        const expectedPyNorm = normalizePinyinCompare(refPy);

        let best = forms[0];
        let bestScore = scoreDrKameleonForm(forms[0], expectedPyNorm);
        for (let i = 1; i < forms.length; i++) {
          const sc = scoreDrKameleonForm(forms[i], expectedPyNorm);
          if (sc > bestScore) {
            bestScore = sc;
            best = forms[i];
          }
        }
        return { form: best, score: bestScore };
      }

      function parseDrKameleonList(rawArray, level) {
        const out = [];
        if (!Array.isArray(rawArray)) return out;

        for (let i = 0; i < rawArray.length; i++) {
          const item = rawArray[i];
          if (!item) continue;
          const rawSimp = item.s || item.simplified || '';
          if (!rawSimp) continue;

          let entryLevel = level;
          const lvArr = item.l || item.level;
          if (Array.isArray(lvArr)) {
            if (lvArr.includes('n1') || lvArr.includes('new-1')) entryLevel = 1;
            else if (lvArr.includes('n2') || lvArr.includes('new-2')) entryLevel = 2;
            else if (lvArr.includes('n3') || lvArr.includes('new-3')) entryLevel = 3;
          }

          const picked = pickBestDrKameleonForm(item.f || item.forms, rawSimp);
          const bestForm = picked ? picked.form : null;
          const formScore = picked ? picked.score : 0;
          const freqRank = typeof item.q === 'number' && item.q > 0 ? item.q : 999999;

          const trans = bestForm ? (bestForm.i || bestForm.transcriptions) : null;
          const pinyin = trans ? String(trans.y || trans.pinyin || '').trim() : '';
          const meaningsArr = bestForm ? (bestForm.m || bestForm.meanings) : null;
          const cleanMeanings = Array.isArray(meaningsArr)
            ? meaningsArr.filter((m) => !/^(surname\b|used in\b|variant of\b|old variant\b)/i.test(String(m).trim()))
            : [];
          const enSource = cleanMeanings.length > 0 ? cleanMeanings : (Array.isArray(meaningsArr) ? meaningsArr : []);
          const en = enSource.slice(0, 2).join('; ').slice(0, 140);

          const cleanedVariants = String(rawSimp)
            .replace(/[（(][^）)]*[）)]/g, '')
            .split(/[｜|/]/)
            .map((v) => v.trim())
            .filter((v) => HANZI_ONLY_REGEX.test(v));

          for (let v = 0; v < cleanedVariants.length; v++) {
            out.push([cleanedVariants[v], entryLevel, pinyin, en, freqRank, formScore]);
          }
        }
        return out;
      }

      // IndexedDB Cache for large 5-example HSK 1-3 JSONs (keeps localStorage lean for user progress)
      const MoyunStaticIdb = (() => {
        const DB_NAME = 'moyun_static_cache_v1';
        const STORE = 'kv';
        const KEY = 'hsk_static_v4';
        function openDb() {
          return new Promise((resolve, reject) => {
            if (typeof indexedDB === 'undefined') return reject(new Error('no-idb'));
            const req = indexedDB.open(DB_NAME, 1);
            req.onupgradeneeded = () => {
              const db = req.result;
              if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error || new Error('idb-open-fail'));
          });
        }
        return {
          async get() {
            try {
              const db = await openDb();
              return await new Promise((resolve) => {
                const tx = db.transaction(STORE, 'readonly');
                const req = tx.objectStore(STORE).get(KEY);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => resolve(null);
              });
            } catch (_) {
              return null;
            }
          },
          async set(val) {
            try {
              const db = await openDb();
              await new Promise((resolve) => {
                const tx = db.transaction(STORE, 'readwrite');
                tx.objectStore(STORE).put(val, KEY);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
              });
              safeRemoveKey(STORAGE_KEYS.staticDataCache);
            } catch (_) {
              safeSetJson(STORAGE_KEYS.staticDataCache, val);
            }
          },
          async clear() {
            safeRemoveKey(STORAGE_KEYS.staticDataCache);
            try {
              const db = await openDb();
              await new Promise((resolve) => {
                const tx = db.transaction(STORE, 'readwrite');
                tx.objectStore(STORE).delete(KEY);
                tx.oncomplete = () => resolve(true);
                tx.onerror = () => resolve(false);
              });
            } catch (_) {}
          },
        };
      })();

      // Random 1-of-5 Example Picker (never repeats the exact previous example for the same word)
      const lastPickedExIdxMap = new Map();
      function pickRandomWordExample(word, fallbackSent = '', fallbackVi = '') {
        const rec = state.staticDataMap.get(word) || state.dictMap.get(word);
        const list = rec && Array.isArray(rec.exs) && rec.exs.length > 0 ? rec.exs : null;
        if (list) {
          let idx = 0;
          if (list.length > 1) {
            const prevIdx = lastPickedExIdxMap.has(word) ? lastPickedExIdxMap.get(word) : -1;
            idx = Math.floor(Math.random() * list.length);
            if (idx === prevIdx) idx = (idx + 1 + Math.floor(Math.random() * (list.length - 1))) % list.length;
          }
          lastPickedExIdxMap.set(word, idx);
          const pair = list[idx];
          if (Array.isArray(pair) && pair[0]) {
            return { sentence: String(pair[0]), vi: String(pair[1] || (rec && rec.vi) || fallbackVi || '') };
          }
        }
        const ex = (rec && rec.ex) || fallbackSent || '';
        const exVi = (rec && rec.exVi) || fallbackVi || (rec && rec.vi) || '';
        return { sentence: ex, vi: exVi };
      }

      // Anti-farming rule: New words keep full SC; reviewed words in sessions with < 5 words award 0 SC
      let reviewBlockedToastShownGen = -1;
      let practiceSessionGen = 0;
      function getActiveSessionWordCount() {
        if (dom.screenTyping && !dom.screenTyping.classList.contains('hidden')) {
          return Array.isArray(state.typingQueue) ? state.typingQueue.length : 0;
        }
        return Array.isArray(state.practiceQueue) ? state.practiceQueue.length : 0;
      }
      function isReviewScBlocked() {
        if (typeof DuelEngine !== 'undefined' && DuelEngine.isPlaying && DuelEngine.isPlaying()) return false;
        const count = getActiveSessionWordCount();
        return count > 0 && count < 5;
      }
      function notifyReviewScBlockedOnce() {
        if (reviewBlockedToastShownGen === practiceSessionGen) return;
        reviewBlockedToastShownGen = practiceSessionGen;
        if (typeof showStarToast === 'function') {
          showStarToast('Ôn lại dưới 5 từ không cộng SC (từ mới vẫn cộng đủ)');
        } else if (typeof showTtsToast === 'function') {
          showTtsToast('Ôn lại dưới 5 từ không cộng SC (từ mới vẫn cộng đủ)');
        }
      }

      function registerDictEntries(entries, staticLevelsObj = null) {
        state.dictMap.clear();
        state.staticDataMap.clear();
        let maxLen = 2;

        // 1. Index base drkameleon entries as fallback metadata (en/pinyin)
        const baseMetaMap = new Map();
        for (let i = 0; i < entries.length; i++) {
          const [rawWord, level, rawPinyin, rawEn, freqRank = 999999, formScore = 50] = entries[i];
          if (!rawWord) continue;
          const cleanWord = String(rawWord).trim();
          if (!HANZI_ONLY_REGEX.test(cleanWord)) continue;

          const lv = Number(level);
          const existing = baseMetaMap.get(cleanWord);
          const shouldReplace =
            !existing ||
            lv < existing.level ||
            (lv === existing.level &&
              (formScore > existing._score ||
                (formScore === existing._score && freqRank < existing._freq)));

          if (shouldReplace) {
            baseMetaMap.set(cleanWord, {
              word: cleanWord,
              level: lv,
              pinyin: (HSK_PINYIN_OVERRIDES[cleanWord] || rawPinyin || getFallbackPinyin(cleanWord)).normalize('NFC'),
              en: rawEn || '',
              vi: '',
              parts: '',
              ex: '',
              exVi: '',
              exs: [],
              topic: '',
              _freq: freqRank,
              _score: formScore,
            });
          }
        }

        // Track exact JSON key order & per-level topic metadata from static hsk1/2/3.json
        const staticOrderByLevel = { 1: [], 2: [], 3: [] };
        const hasStaticSyllabus =
          staticLevelsObj &&
          typeof staticLevelsObj === 'object' &&
          Object.keys(staticLevelsObj['1'] || staticLevelsObj[1] || {}).length > 100;

        // If official static syllabus JSON failed to load, fall back to drkameleon base
        if (!hasStaticSyllabus) {
          baseMetaMap.forEach((val, key) => {
            state.dictMap.set(key, val);
            if (key.length > maxLen) maxLen = key.length;
          });
        }

        // 2. Register official 2026 HSK 3.0 syllabus from GitHub static hsk1/2/3.json (py, vi, parts, ex, exVi, topic)
        if (staticLevelsObj && typeof staticLevelsObj === 'object') {
          HSK_CONFIG.activeDatasetLevels.forEach((lv) => {
            const levelMap = staticLevelsObj[String(lv)] || staticLevelsObj[lv];
            if (!levelMap || typeof levelMap !== 'object') return;
            Object.entries(levelMap).forEach(([rawWord, val]) => {
              const cleanWord = String(rawWord).trim();
              if (!HANZI_ONLY_REGEX.test(cleanWord) || !val || typeof val !== 'object') return;
              const pyRaw = String(val.py || '').trim();
              const vi = String(val.vi || '').trim();
              const parts = String(val.parts || '').trim();
              const ex = String(val.ex || '').trim();
              const exVi = String(val.exVi || '').trim();
              const topic = String(val.topic || '').trim();
              const rawExs = Array.isArray(val.exs) ? val.exs : [];
              const exs = rawExs
                .filter((p) => Array.isArray(p) && p[0])
                .map((p) => [String(p[0]).trim(), String(p[1] || '').trim()]);
              if (exs.length === 0 && ex) exs.push([ex, exVi]);

              staticOrderByLevel[lv].push({ word: cleanWord, py: pyRaw, vi, parts, ex, exVi, exs, topic });

              if (!state.staticDataMap.has(cleanWord) || lv < state.staticDataMap.get(cleanWord).level) {
                state.staticDataMap.set(cleanWord, { level: lv, py: pyRaw, vi, parts, ex, exVi, exs, topic });
              }

              const base = baseMetaMap.get(cleanWord);
              const resolvedPy = (pyRaw || HSK_PINYIN_OVERRIDES[cleanWord] || (base && base.pinyin) || getFallbackPinyin(cleanWord)).normalize('NFC');
              const existing = state.dictMap.get(cleanWord);
              if (existing) {
                if (lv < existing.level) {
                  existing.level = lv;
                  if (pyRaw) existing.pinyin = resolvedPy;
                  if (vi) existing.vi = vi;
                  if (parts) existing.parts = parts;
                  if (ex) existing.ex = ex;
                  if (exVi) existing.exVi = exVi;
                  if (exs.length > 0) existing.exs = exs;
                  if (topic) existing.topic = topic;
                }
              } else {
                state.dictMap.set(cleanWord, {
                  word: cleanWord,
                  level: lv,
                  pinyin: resolvedPy,
                  en: (base && base.en) || '',
                  vi,
                  parts,
                  ex,
                  exVi,
                  exs,
                  topic,
                  _freq: (base && base._freq) || 999999,
                  _score: 100,
                });
              }
              if (cleanWord.length > maxLen) maxLen = cleanWord.length;
            });
          });
        }

        const stripDiacritics = (s) =>
          String(s || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'd')
            .toLowerCase();

        const makeRoadmapItem = (entry, fallbackLv, levelMeta = null) => {
          const st = state.staticDataMap.get(entry.word);
          const py = ((levelMeta && levelMeta.py) || entry.pinyin || getFallbackPinyin(entry.word)).normalize('NFC');
          const vi = (levelMeta && levelMeta.vi) || entry.vi || (st ? st.vi : '') || '';
          const parts = (levelMeta && levelMeta.parts) || entry.parts || (st ? st.parts : '') || '';
          const ex = (levelMeta && levelMeta.ex) || entry.ex || (st ? st.ex : '') || '';
          const exVi = (levelMeta && levelMeta.exVi) || entry.exVi || (st ? st.exVi : '') || '';
          const topic = (levelMeta && levelMeta.topic) || entry.topic || (st ? st.topic : '') || '';
          return {
            word: entry.word,
            level: fallbackLv || entry.level,
            pinyin: py,
            pyPlain: stripDiacritics(py).replace(/\s+/g, ''),
            pySpaced: stripDiacritics(py),
            vi,
            viPlain: stripDiacritics(vi),
            parts,
            en: entry.en || '',
            ex,
            exVi,
            topic,
          };
        };

        const counts = { 1: 0, 2: 0, 3: 0 };
        const byLevel = { 1: [], 2: [], 3: [] };
        const addedWordsByLevel = { 1: new Set(), 2: new Set(), 3: new Set() };

        // Strictly preserve exact JSON key order from hsk1/2/3.json (ZERO .sort())
        [1, 2, 3].forEach((lv) => {
          const orderedItems = staticOrderByLevel[lv];
          for (let i = 0; i < orderedItems.length; i++) {
            const meta = orderedItems[i];
            const w = meta.word;
            if (addedWordsByLevel[lv].has(w)) continue;
            const entry = state.dictMap.get(w);
            if (!entry) continue;
            addedWordsByLevel[lv].add(w);
            byLevel[lv].push(makeRoadmapItem(entry, lv, meta));
          }
        });

        // Count dictionary entries per level; only populate Roadmap from dictMap if static JSON failed to load
        state.dictMap.forEach((entry) => {
          if (counts[entry.level] !== undefined) {
            counts[entry.level] += 1;
            if (staticOrderByLevel[entry.level].length === 0 && !addedWordsByLevel[entry.level].has(entry.word)) {
              addedWordsByLevel[entry.level].add(entry.word);
              byLevel[entry.level].push(makeRoadmapItem(entry, entry.level));
            }
          }
        });

        state.roadmapWordsByLevel = byLevel;
        state.dictCountsByLevel = {
          1: byLevel[1].length || counts[1] || 300,
          2: byLevel[2].length || counts[2] || 198,
          3: byLevel[3].length || counts[3] || 499,
        };
        state.dictMaxWordLen = Math.min(maxLen, 6);
        state.dictReady = true;
        if (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.refresh) {
          RoadmapEngine.refresh();
        }
      }

      async function fetchJsonWithFallback(primaryUrl, fallbackUrl, bustCache = false, noStore = false) {
        const withBust = (url) => (bustCache ? `${url}${url.includes('?') ? '&' : '?'}t=${Date.now()}` : url);
        const opts = noStore ? { cache: 'no-store' } : bustCache ? { cache: 'reload' } : undefined;
        try {
          const r1 = await fetch(withBust(primaryUrl), opts);
          if (r1.ok) return await r1.json();
        } catch (_) {}
        const r2 = await fetch(withBust(fallbackUrl), opts);
        if (!r2.ok) throw new Error('HTTP ' + r2.status);
        return await r2.json();
      }

      async function loadHSKDictionary(forceRefresh = false) {
        // Purge legacy pre-topic static cache keys so users always get the fresh topic-grouped JSON
        LEGACY_STATIC_CACHE_KEYS.forEach((legacyKey) => safeRemoveKey(legacyKey));

        if (forceRefresh) {
          safeRemoveKey(STORAGE_KEYS.dictCache);
          await MoyunStaticIdb.clear();
        }

        const cachedDict = !forceRefresh ? safeGetJson(STORAGE_KEYS.dictCache, null) : null;
        const cachedStatic = !forceRefresh
          ? (await MoyunStaticIdb.get()) || safeGetJson(STORAGE_KEYS.staticDataCache, null)
          : null;

        const hasDictCache =
          cachedDict && cachedDict.v === 2 && Array.isArray(cachedDict.entries) && cachedDict.entries.length > 400;
        const cachedLv1Values =
          cachedStatic && cachedStatic.levels && cachedStatic.levels['1']
            ? Object.values(cachedStatic.levels['1'])
            : [];
        const hasStaticCache =
          cachedStatic &&
          cachedStatic.v === 6 &&
          cachedLv1Values.length > 100 &&
          cachedLv1Values.some((v) => v && Array.isArray(v.exs) && v.exs.length >= 2);

        if (hasDictCache && hasStaticCache) {
          registerDictEntries(cachedDict.entries, cachedStatic.levels);
          setDictStatus('ready', `HSK 3.0 词库已就绪 (${state.dictMap.size} 词)`, 'Sẵn sàng');
          updateProgressUI();
          return { ok: true, staticCount: state.staticDataMap.size, dictCount: state.dictMap.size };
        }

        setDictStatus('loading', '正在加载 HSK 3.0 词库…', 'Đang tải kho từ & chủ đề…');

        // Fetch missing datasets in parallel (drkameleon base + raw GitHub hsk1/2/3.json with cache: 'no-store')
        const dictPromise = hasDictCache
          ? Promise.resolve(cachedDict.entries)
          : Promise.all(
              HSK_CONFIG.activeDatasetLevels.map(async (lv) => {
                const data = await fetchJsonWithFallback(
                  HSK_CONFIG.cdnPrimary(lv),
                  HSK_CONFIG.cdnFallback(lv),
                  forceRefresh,
                  false
                );
                return parseDrKameleonList(data, lv);
              })
            ).then((arrays) => arrays.flat());

        const isHttpOrigin = window.location && (window.location.protocol === 'http:' || window.location.protocol === 'https:');
        const staticPromise = hasStaticCache
          ? Promise.resolve(cachedStatic.levels)
          : Promise.all(
              HSK_CONFIG.activeDatasetLevels.map(async (lv) => {
                if (isHttpOrigin) {
                  try {
                    const localUrl = HSK_CONFIG.staticDataLocal(lv);
                    const rLocal = await fetch(forceRefresh ? `${localUrl}?t=${Date.now()}` : localUrl, { cache: 'no-store' });
                    if (rLocal.ok) {
                      const localData = await rLocal.json();
                      if (localData && typeof localData === 'object') return [String(lv), localData];
                    }
                  } catch (_) {}
                }
                const data = await fetchJsonWithFallback(
                  HSK_CONFIG.staticDataPrimary(lv),
                  HSK_CONFIG.staticDataFallback(lv),
                  forceRefresh,
                  true
                );
                return [String(lv), data];
              })
            ).then((pairs) => Object.fromEntries(pairs));

        const [dictRes, staticRes] = await Promise.allSettled([dictPromise, staticPromise]);

        const dictEntries =
          dictRes.status === 'fulfilled' && Array.isArray(dictRes.value) && dictRes.value.length > 400
            ? dictRes.value
            : null;
        const staticLevels =
          staticRes.status === 'fulfilled' &&
          staticRes.value &&
          Object.keys(staticRes.value['1'] || {}).length > 100
            ? staticRes.value
            : null;

        if (dictEntries) {
          safeSetJson(STORAGE_KEYS.dictCache, {
            v: 2,
            levels: HSK_CONFIG.activeDatasetLevels,
            entries: dictEntries,
          });
        }
        if (staticLevels) {
          await MoyunStaticIdb.set({
            v: 6,
            updatedAt: new Date().toISOString(),
            levels: staticLevels,
          });
        }

        if (dictEntries || staticLevels) {
          registerDictEntries(dictEntries || [], staticLevels);
          setDictStatus(
            'ready',
            `HSK 3.0 词库已就绪 (${state.dictMap.size} 词)`,
            staticLevels ? 'Sẵn sàng' : 'Thiếu dữ liệu ví dụ'
          );
          updateProgressUI();
          return {
            ok: Boolean(staticLevels),
            staticCount: state.staticDataMap.size,
            dictCount: state.dictMap.size,
          };
        }

        registerDictEntries(FALLBACK_HSK_SEED, null);
        setDictStatus('warn', `离线词库 (${state.dictMap.size} 词)`, 'Bộ từ dự phòng');
        updateProgressUI();
        return { ok: false, staticCount: 0, dictCount: state.dictMap.size };
      }

      // ============================================================
      // SMART SEGMENTATION (Intl.Segmenter + LONGEST-MATCH)
      // ============================================================
      function extractContextForSpan(lineText, spanStart, spanEnd) {
        if (state.mode === 'song') return lineText.trim();
        const leftPart = lineText.slice(0, spanStart);
        const rightPart = lineText.slice(spanEnd);
        const leftBound = Math.max(
          leftPart.lastIndexOf('。'),
          leftPart.lastIndexOf('！'),
          leftPart.lastIndexOf('？'),
          leftPart.lastIndexOf('；'),
          leftPart.lastIndexOf('!'),
          leftPart.lastIndexOf('?')
        );
        const rightMatch = rightPart.search(/[。！？；!?]/);
        const sStart = leftBound >= 0 ? leftBound + 1 : 0;
        const sEnd = rightMatch >= 0 ? spanEnd + rightMatch + 1 : lineText.length;
        const sent = lineText.slice(sStart, sEnd).trim();
        return sent.length > 44
          ? lineText.slice(Math.max(sStart, spanStart - 16), Math.min(sEnd, spanEnd + 16)).trim()
          : sent;
      }

      function segmentHanziRunWithHSK(run, activeLevels) {
        const segWords = new Map();
        if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
          const segmenter = new Intl.Segmenter('zh-CN', { granularity: 'word' });
          for (const seg of segmenter.segment(run)) {
            segWords.set(seg.index, seg.segment);
          }
        }

        const isAllowed = (w) => {
          const entry = state.dictMap.get(w);
          return entry && activeLevels.has(entry.level) ? entry : null;
        };

        const tokens = [];
        let i = 0;
        const n = run.length;
        const maxLen = state.dictMaxWordLen;

        while (i < n) {
          const segStr = segWords.get(i);
          const segEntry = segStr && segStr.length >= 2 ? isAllowed(segStr) : null;

          let longestEntry = null;
          let longestLen = 0;
          const upper = Math.min(maxLen, n - i);
          for (let len = upper; len >= 2; len--) {
            const cand = run.slice(i, i + len);
            const hit = isAllowed(cand);
            if (hit) {
              longestEntry = hit;
              longestLen = len;
              break;
            }
          }

          if (longestEntry && (!segEntry || longestLen >= segStr.length)) {
            tokens.push({ type: 'word', text: longestEntry.word, entry: longestEntry });
            i += longestLen;
            continue;
          }

          if (segEntry) {
            tokens.push({ type: 'word', text: segEntry.word, entry: segEntry });
            i += segStr.length;
            continue;
          }

          const ch = run[i];
          const singleEntry = isAllowed(ch);
          if (singleEntry) tokens.push({ type: 'word', text: ch, entry: singleEntry });
          else tokens.push({ type: 'text', text: ch });
          i += 1;
        }

        const merged = [];
        for (let k = 0; k < tokens.length; k++) {
          const tk = tokens[k];
          if (tk.type === 'text' && merged.length > 0 && merged[merged.length - 1].type === 'text') {
            merged[merged.length - 1].text += tk.text;
          } else {
            merged.push(tk);
          }
        }
        return merged;
      }

      function analyzeDocument(rawText, activeLevels) {
        const cleaned = stripAllLrcTimestamps(rawText);
        const lines = cleaned.split(/\r?\n/);

        const analyzedLines = [];
        const extractedWords = new Map();

        for (let li = 0; li < lines.length; li++) {
          const line = lines[li];
          if (!line.trim()) {
            if (state.mode === 'song' && analyzedLines.length > 0) {
              analyzedLines.push({ rawLine: '', tokens: [] });
            }
            continue;
          }

          const lineTokens = [];
          const parts = line.match(/[\u4e00-\u9fff\u3400-\u4dbf]+|[^\u4e00-\u9fff\u3400-\u4dbf]+/g) || [];
          let offset = 0;

          for (let pi = 0; pi < parts.length; pi++) {
            const part = parts[pi];
            if (HANZI_ONLY_REGEX.test(part)) {
              const segs = segmentHanziRunWithHSK(part, activeLevels);
              let innerOffset = 0;
              for (let si = 0; si < segs.length; si++) {
                const seg = segs[si];
                const absStart = offset + innerOffset;
                const absEnd = absStart + seg.text.length;
                if (seg.type === 'word') {
                  const ctxSent = extractContextForSpan(line, absStart, absEnd);
                  lineTokens.push({ type: 'word', text: seg.text, start: absStart, entry: seg.entry, context: ctxSent });
                  const existing = extractedWords.get(seg.text);
                  if (!existing) {
                    extractedWords.set(seg.text, { entry: seg.entry, context: ctxSent, count: 1 });
                  } else {
                    existing.count += 1;
                    if (existing.context.length < 6 && ctxSent.length >= 6) existing.context = ctxSent;
                  }
                } else {
                  lineTokens.push({ type: 'text', text: seg.text, start: absStart });
                }
                innerOffset += seg.text.length;
              }
            } else {
              lineTokens.push({ type: 'text', text: part, start: offset });
            }
            offset += part.length;
          }
          analyzedLines.push({ rawLine: line, tokens: lineTokens });
        }

        return { analyzedLines, extractedWords };
      }

      // ============================================================
      // STATIC GITHUB MEANING LOOKUP & GOOGLE GTX TRANSLATION (GET / POST)
      // ============================================================
      function getWordViMeaning(word) {
        const staticRec = state.staticDataMap.get(word);
        if (staticRec && staticRec.vi) return staticRec.vi;
        const dictEntry = state.dictMap.get(word);
        if (dictEntry && dictEntry.vi) return dictEntry.vi;
        if (state.viCache[word]) return state.viCache[word];
        return '';
      }

      // Whole-paragraph free Google GTX translator: GET if encoded <= 1800 chars, POST otherwise
      async function translateParagraphViaGtx(paraText) {
        const trimmed = (paraText || '').trim();
        if (!trimmed) return '';
        const baseParams = 'client=gtx&dt=t&sl=zh-CN&tl=vi';
        const encodedQ = encodeURIComponent(trimmed);
        let res;
        if (encodedQ.length <= 1800) {
          res = await fetch(`${GOOGLE_GTX_URL}?${baseParams}&q=${encodedQ}`);
        } else {
          res = await fetch(`${GOOGLE_GTX_URL}?${baseParams}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
            body: `q=${encodedQ}`,
          });
        }
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const data = await res.json();
        const vi = Array.isArray(data?.[0])
          ? data[0]
              .map((part) => (Array.isArray(part) ? part[0] || '' : ''))
              .join('')
              .trim()
          : '';
        if (!vi) throw new Error('Empty translation');
        return vi;
      }

      // Fallback ONLY when a rare word is not present in hsk1-3.json
      async function translateFallbackViaGtx(text, cacheAsWord = true) {
        if (!text) return '';
        if (cacheAsWord) {
          const existing = getWordViMeaning(text);
          if (existing) return existing;
        }
        try {
          const vi = await translateParagraphViaGtx(text);
          if (vi) {
            if (cacheAsWord) {
              state.viCache[text] = vi;
              safeSetJson(STORAGE_KEYS.viCache, state.viCache);
            }
            return vi;
          }
        } catch (_) {}
        return '';
      }

      async function prefetchMissingViMeanings(wordsList) {
        const runId = ++state.viPrefetchRunId;
        const missing = wordsList.filter((w) => !getWordViMeaning(w));
        if (missing.length === 0) {
          dom.viPrefetchStatus.textContent = '';
          return;
        }
        const queue = missing.slice(0, 30);
        let done = 0;

        for (let i = 0; i < queue.length; i += 3) {
          if (runId !== state.viPrefetchRunId) return;
          dom.viPrefetchStatus.textContent = `Đang dịch bổ sung (${done}/${queue.length})…`;
          const slice = queue.slice(i, i + 3);
          await Promise.all(slice.map((w) => translateFallbackViaGtx(w, true)));
          done += slice.length;
          if (state.activePopoverWord && slice.includes(state.activePopoverWord)) {
            refreshPopoverMeaning(state.activePopoverWord);
          }
        }

        if (runId === state.viPrefetchRunId) dom.viPrefetchStatus.textContent = '';
      }

      async function resolveExampleForStage3(item) {
        // Priority 1: Official static GitHub JSON random 1-of-5 example (exs -> ex fallback)
        const picked = pickRandomWordExample(item.word, item.ex || '', item.exVi || '');
        if (picked && picked.sentence && picked.sentence.includes(item.word)) {
          return {
            sentence: picked.sentence,
            vi: picked.vi || '',
            source: 'github',
          };
        }

        // Fallback for rare words absent from GitHub JSON
        const sent = item.context && item.context.includes(item.word) ? item.context : item.word;
        const vi = (await translateFallbackViaGtx(sent, false)) || getWordViMeaning(item.word) || item.en || '';
        return { sentence: sent, vi, source: 'fallback' };
      }

      // ============================================================
      // DUAL-ENGINE MOBILE TTS (LAYER 1: YOUDAO <audio playsinline>,
      // LAYER 2: SPEECH SYNTHESIS zh-CN FALLBACK + GENTLE TOAST)
      // ============================================================
      let cachedVoices = [];
      let activeTtsBtn = null;
      let activeTtsRunId = 0;
      let ttsToastTimer = null;

      function loadVoices() {
        if (!('speechSynthesis' in window)) return;
        try {
          cachedVoices = window.speechSynthesis.getVoices() || [];
        } catch (_) {
          cachedVoices = [];
        }
      }
      if ('speechSynthesis' in window) {
        loadVoices();
        try {
          window.speechSynthesis.onvoiceschanged = loadVoices;
        } catch (_) {}
      }

      function showTtsToast(msg) {
        if (!dom.ttsToast) return;
        clearTimeout(ttsToastTimer);
        dom.ttsToast.textContent = msg;
        dom.ttsToast.classList.add('show');
        ttsToastTimer = setTimeout(() => {
          dom.ttsToast.classList.remove('show');
        }, 3200);
      }

      function clearTtsSpeakingUI() {
        if (activeTtsBtn) {
          activeTtsBtn.classList.remove('speaking');
          activeTtsBtn = null;
        }
        if (dom.btnPopTts) dom.btnPopTts.classList.remove('speaking');
        if (dom.btnPracticeTts) dom.btnPracticeTts.classList.remove('speaking');
        if (dom.btnTypingTts) dom.btnTypingTts.classList.remove('speaking');
      }

      function stopTts() {
        activeTtsRunId += 1;
        if (dom.ttsAudio) {
          try {
            dom.ttsAudio.onended = null;
            dom.ttsAudio.onerror = null;
            dom.ttsAudio.pause();
            dom.ttsAudio.currentTime = 0;
          } catch (_) {}
        }
        if ('speechSynthesis' in window) {
          try {
            const synth = window.speechSynthesis;
            if (synth.speaking || synth.pending) synth.cancel();
          } catch (_) {}
        }
        clearTtsSpeakingUI();
      }

      function speakWithSpeechSynthesisFallback(cleanText, btnEl, runId, silentFail = false) {
        if (runId !== activeTtsRunId) return;
        if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
          clearTtsSpeakingUI();
          if (!silentFail) {
            showTtsToast('Trình duyệt hiện tại không hỗ trợ phát âm — hãy thử mở bằng Chrome/Safari.');
          }
          return;
        }
        try {
          loadVoices();
          const synth = window.speechSynthesis;
          if (synth.speaking || synth.pending) synth.cancel();

          const u = new SpeechSynthesisUtterance(cleanText);
          u.lang = 'zh-CN';
          u.rate = 0.86;
          const zhVoice =
            cachedVoices.find((v) => v.lang && v.lang.toLowerCase() === 'zh-cn') ||
            cachedVoices.find((v) => v.lang && v.lang.toLowerCase().startsWith('zh-')) ||
            cachedVoices.find((v) => v.lang && v.lang.toLowerCase().startsWith('zh'));
          if (zhVoice) u.voice = zhVoice;

          u.onstart = () => {
            if (runId === activeTtsRunId && btnEl) btnEl.classList.add('speaking');
          };
          u.onend = () => {
            if (runId === activeTtsRunId) clearTtsSpeakingUI();
          };
          u.onerror = () => {
            if (runId === activeTtsRunId) {
              clearTtsSpeakingUI();
              if (!silentFail) {
                showTtsToast('Không phát được âm thanh — hãy kiểm tra âm lượng hoặc mở bằng Safari/Chrome.');
              }
            }
          };
          synth.speak(u);
        } catch (_) {
          clearTtsSpeakingUI();
          if (!silentFail) {
            showTtsToast('Không phát được âm thanh trên trình duyệt này.');
          }
        }
      }

      function speakChinese(text, btnEl, opts = {}) {
        if (window.__moyunSpeak && window.__moyunSpeak !== speakChinese) {
          return window.__moyunSpeak(text, btnEl, opts);
        }
        const clean = String(text || '').trim();
        if (!clean) return;
        const silentFail = Boolean(opts && opts.silentFail);

        stopTts();
        const runId = ++activeTtsRunId;
        activeTtsBtn = btnEl || null;
        if (btnEl) btnEl.classList.add('speaking');

        const audio = dom.ttsAudio;
        if (audio) {
          let fellBack = false;
          const triggerFallback = () => {
            if (fellBack || runId !== activeTtsRunId) return;
            fellBack = true;
            audio.onended = null;
            audio.onerror = null;
            speakWithSpeechSynthesisFallback(clean, btnEl, runId, silentFail);
          };

          audio.onended = () => {
            if (runId === activeTtsRunId) clearTtsSpeakingUI();
          };
          audio.onerror = triggerFallback;
          audio.src = `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(clean)}&le=zh`;

          // Synchronous .play() directly inside user click stack (required by iOS Safari / Android Chrome)
          try {
            const p = audio.play();
            if (p && typeof p.then === 'function') {
              p.catch(() => triggerFallback());
            }
            return;
          } catch (_) {
            triggerFallback();
            return;
          }
        }

        speakWithSpeechSynthesisFallback(clean, btnEl, runId, silentFail);
      }

      // ============================================================
      // 8A. MULTI-FILE MP3 PLAYLIST & PERSISTENT MINI PLAYER
      // ============================================================
      function mountMiniPlayerToActiveScreen() {
        let slot = dom.miniPlayerSlotSetup;
        if (dom.screenTyping && !dom.screenTyping.classList.contains('hidden')) slot = dom.miniPlayerSlotTyping;
        else if (!dom.screenMap.classList.contains('hidden')) slot = dom.miniPlayerSlotMap;
        else if (!dom.screenPractice.classList.contains('hidden')) slot = dom.miniPlayerSlotPractice;
        if (slot) slot.appendChild(dom.miniPlayer);
        dom.miniPlayer.classList.toggle('hidden', state.playlist.length === 0);
      }

      function updatePlayButtonIcon() {
        const playing = !dom.songAudio.paused && !dom.songAudio.ended;
        dom.iconPlay.style.display = playing ? 'none' : 'block';
        dom.iconPause.style.display = playing ? 'block' : 'none';
      }

      function updateAudioTimeDisplay() {
        dom.audioTime.textContent = `${formatTime(dom.songAudio.currentTime)} / ${formatTime(dom.songAudio.duration)}`;
      }

      function updateLoopModeUI() {
        const isSingle = state.loopMode === 'single';
        dom.songAudio.loop = isSingle;
        dom.mpLoopLabel.textContent = isSingle ? '单曲循环' : '列表循环';
        dom.btnAudioLoop.title = isSingle ? 'Lặp 1 bài (bấm để đổi sang Lặp danh sách)' : 'Lặp cả danh sách (bấm để đổi sang Lặp 1 bài)';
      }

      function renderPlaylistUI() {
        dom.playlistList.innerHTML = '';
        const hasTracks = state.playlist.length > 0;
        dom.playlistList.classList.toggle('hidden', !hasTracks);
        dom.btnClearPlaylist.classList.toggle('hidden', !hasTracks);
        dom.btnAudioPrev.disabled = state.playlist.length <= 1;
        dom.btnAudioNext.disabled = state.playlist.length <= 1;

        state.playlist.forEach((tr, idx) => {
          const row = document.createElement('div');
          row.className = `playlist-row ${idx === state.currentTrackIdx ? 'active' : ''}`;

          const titleWrap = document.createElement('div');
          titleWrap.className = 'playlist-row-title';
          titleWrap.innerHTML =
            idx === state.currentTrackIdx
              ? '<svg class="svg-icon" width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg>'
              : `<span style="opacity:0.55;font-size:0.75rem;min-width:14px;">${idx + 1}.</span>`;

          const nameSpan = document.createElement('span');
          nameSpan.className = 'playlist-row-name';
          nameSpan.textContent = tr.name;
          nameSpan.title = tr.name;
          titleWrap.appendChild(nameSpan);

          const delBtn = document.createElement('button');
          delBtn.type = 'button';
          delBtn.className = 'playlist-del-btn';
          delBtn.title = 'Xóa bài này';
          delBtn.setAttribute('aria-label', `Xóa ${tr.name}`);
          delBtn.innerHTML =
            '<svg class="svg-icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>';

          delBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            removeTrackAt(idx);
          });

          row.addEventListener('click', () => loadTrackAt(idx, true));
          row.appendChild(titleWrap);
          row.appendChild(delBtn);
          dom.playlistList.appendChild(row);
        });

        const cur = state.playlist[state.currentTrackIdx];
        dom.mpTrackTitle.textContent = cur ? cur.name : '';
        dom.mpTrackTitle.title = cur ? cur.name : '';
        mountMiniPlayerToActiveScreen();
      }

      function pauseYouTubeIfPlaying() {
        try {
          if (state.ytPlayer && typeof state.ytPlayer.pauseVideo === 'function') {
            state.ytPlayer.pauseVideo();
          }
        } catch (_) {}
      }

      function pauseLocalAudioIfPlaying() {
        if (!dom.songAudio.paused) dom.songAudio.pause();
      }

      function loadTrackAt(idx, autoPlay = false) {
        if (idx < 0 || idx >= state.playlist.length) return;
        state.currentTrackIdx = idx;
        const tr = state.playlist[idx];
        const prevRate = dom.songAudio.playbackRate || 1;
        dom.songAudio.src = tr.url;
        dom.songAudio.playbackRate = prevRate;
        updateLoopModeUI();
        dom.audioTime.textContent = '0:00 / 0:00';
        renderPlaylistUI();
        if (autoPlay) {
          pauseYouTubeIfPlaying();
          dom.songAudio.play().catch(() => {});
        }
        updatePlayButtonIcon();
      }

      function addAudioFiles(fileList) {
        const files = Array.from(fileList || []);
        if (files.length === 0) return;
        const wasEmpty = state.playlist.length === 0;
        files.forEach((f) => {
          state.playlist.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: f.name.replace(/\.[^.]+$/, ''),
            url: URL.createObjectURL(f),
          });
        });
        if (wasEmpty) {
          loadTrackAt(0, false);
        } else {
          renderPlaylistUI();
        }
        dom.audioFileInput.value = '';
      }

      function removeTrackAt(idx) {
        if (idx < 0 || idx >= state.playlist.length) return;
        const [removed] = state.playlist.splice(idx, 1);
        if (removed && removed.url && String(removed.url).startsWith('blob:')) URL.revokeObjectURL(removed.url);

        if (state.playlist.length === 0) {
          state.currentTrackIdx = -1;
          dom.songAudio.pause();
          dom.songAudio.removeAttribute('src');
          dom.songAudio.load();
          renderPlaylistUI();
          updatePlayButtonIcon();
          return;
        }

        if (idx === state.currentTrackIdx) {
          const nextIdx = Math.min(idx, state.playlist.length - 1);
          const wasPlaying = !dom.songAudio.paused;
          loadTrackAt(nextIdx, wasPlaying);
        } else if (idx < state.currentTrackIdx) {
          state.currentTrackIdx -= 1;
          renderPlaylistUI();
        } else {
          renderPlaylistUI();
        }
      }

      function clearEntirePlaylist() {
        dom.songAudio.pause();
        dom.songAudio.removeAttribute('src');
        dom.songAudio.load();
        state.playlist.forEach((tr) => {
          if (tr.url) URL.revokeObjectURL(tr.url);
        });
        state.playlist = [];
        state.currentTrackIdx = -1;
        renderPlaylistUI();
        updatePlayButtonIcon();
      }

      function playAdjacentTrack(delta) {
        if (state.playlist.length === 0) return;
        const nextIdx = (state.currentTrackIdx + delta + state.playlist.length) % state.playlist.length;
        loadTrackAt(nextIdx, true);
      }

      // ============================================================
      // 8B. SHARED PERSISTENT SOUNDCLOUD & YOUTUBE MEDIA DOCK
      //     + FAVORITES (★) & RECENT (🕒) MUSIC LIBRARY
      // ============================================================
      function setYtNotice(msg, kind = '') {
        if (!msg) {
          dom.ytNotice.classList.add('hidden');
          dom.ytNotice.textContent = '';
          return;
        }
        dom.ytNotice.textContent = msg;
        dom.ytNotice.className = `yt-notice ${kind}`;
      }

      function getModeSoundCloudHex() {
        if (state.mode === 'roadmap') return '#355876';
        if (state.mode === 'article') return '#236e56';
        return '#8f3a2c';
      }

      function mountSharedMusicCard(mode) {
        if (!dom.sharedMusicCard) return;
        const targetSlot = dom.musicSlotSetup;
        if (targetSlot && dom.sharedMusicCard.parentElement !== targetSlot) {
          targetSlot.appendChild(dom.sharedMusicCard);
        }
        if (typeof window.__moyunFoldMusicCard === 'function') {
          window.__moyunFoldMusicCard(true, false);
        }
      }

      function deriveMediaTitle(url, platform, videoId = '') {
        try {
          if (platform === 'soundcloud') {
            const u = new URL(url);
            const parts = u.pathname.split('/').filter(Boolean);
            const slug = parts[parts.length - 1] || parts[0] || 'SoundCloud Track';
            const artist = parts.length >= 2 && parts[parts.length - 2] !== 'sets' ? parts[0] : '';
            const cleanSlug = decodeURIComponent(slug).replace(/[-_]+/g, ' ').trim();
            const cleanArtist = artist ? decodeURIComponent(artist).replace(/[-_]+/g, ' ').trim() : '';
            const combined = cleanArtist && cleanArtist.toLowerCase() !== cleanSlug.toLowerCase()
              ? `${cleanSlug} · ${cleanArtist}`
              : cleanSlug;
            return combined.slice(0, 64) || 'SoundCloud Track';
          }
          return videoId ? `YouTube · ${videoId}` : 'YouTube Audio';
        } catch (_) {
          return platform === 'soundcloud' ? 'SoundCloud Track' : `YouTube · ${videoId || 'Audio'}`;
        }
      }

      function parseMediaInputUrl(rawInput) {
        const raw = String(rawInput || '').trim();
        if (!raw) return { ok: false, error: 'Vui lòng dán link SoundCloud hoặc YouTube vào ô trước.' };

        let normalizedUrl = raw;
        if (!/^https?:\/\//i.test(normalizedUrl)) {
          normalizedUrl = `https://${normalizedUrl}`;
        }

        // Detect SoundCloud shortlink (cannot embed directly via widget)
        if (/(^https?:\/\/)?on\.soundcloud\.com\//i.test(raw)) {
          return {
            ok: false,
            error: 'Link rút gọn on.soundcloud.com không nhúng trực tiếp được — hãy mở bài trên trình duyệt rồi copy link đầy đủ soundcloud.com/... nhé.',
          };
        }

        // Detect full SoundCloud URL (track or /sets/ playlist)
        try {
          const parsed = new URL(normalizedUrl);
          const host = parsed.hostname.toLowerCase();
          if (host === 'soundcloud.com' || host === 'www.soundcloud.com' || host === 'm.soundcloud.com') {
            const pathParts = parsed.pathname.split('/').filter(Boolean);
            if (pathParts.length < 2) {
              return {
                ok: false,
                error: 'Hãy dán link cụ thể tới 1 bài hát hoặc playlist SoundCloud (vd: soundcloud.com/artist/ten-bai).',
              };
            }
            const cleanUrl = `https://soundcloud.com/${pathParts.join('/')}`;
            const isPlaylist = pathParts.includes('sets');
            return {
              ok: true,
              platform: 'soundcloud',
              url: cleanUrl,
              isPlaylist,
              title: deriveMediaTitle(cleanUrl, 'soundcloud'),
            };
          }
        } catch (_) {}

        // Detect YouTube URL
        const videoId = extractYouTubeId(raw);
        if (videoId) {
          const cleanUrl = `https://www.youtube.com/watch?v=${videoId}`;
          return {
            ok: true,
            platform: 'youtube',
            url: cleanUrl,
            videoId,
            isPlaylist: false,
            title: deriveMediaTitle(cleanUrl, 'youtube', videoId),
          };
        }

        return {
          ok: false,
          error: 'Link chưa được hỗ trợ. Hãy dán link SoundCloud (soundcloud.com/...) hoặc YouTube (youtube.com / youtu.be).',
        };
      }

      const MusicLibrary = (() => {
        function load() {
          const saved = safeGetJson(STORAGE_KEYS.musicLibrary, []);
          if (!Array.isArray(saved)) {
            state.musicLibrary = [];
            return;
          }
          state.musicLibrary = saved
            .filter((it) => it && typeof it.url === 'string' && it.url.trim())
            .map((it) => ({
              url: it.url.trim(),
              title: String(it.title || '').trim() || deriveMediaTitle(it.url, it.platform || 'soundcloud'),
              platform: it.platform === 'youtube' ? 'youtube' : 'soundcloud',
              fav: Boolean(it.fav),
              lastPlayed: Number(it.lastPlayed) || Date.now(),
            }));
        }

        function save() {
          safeSetJson(STORAGE_KEYS.musicLibrary, state.musicLibrary);
          if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
            window.MoyunAccount.scheduleCloudSync();
          }
        }

        function pruneUnpinnedCap() {
          const favs = state.musicLibrary.filter((it) => it.fav);
          const unpinned = state.musicLibrary
            .filter((it) => !it.fav)
            .sort((a, b) => (b.lastPlayed || 0) - (a.lastPlayed || 0))
            .slice(0, 10);
          state.musicLibrary = [...favs, ...unpinned];
        }

        function addOrTouch(url, platform, defaultTitle) {
          const now = Date.now();
          const existing = state.musicLibrary.find((it) => it.url === url);
          if (existing) {
            existing.lastPlayed = now;
            if (!existing.title && defaultTitle) existing.title = defaultTitle;
          } else {
            state.musicLibrary.unshift({
              url,
              title: defaultTitle || deriveMediaTitle(url, platform),
              platform,
              fav: false,
              lastPlayed: now,
            });
          }
          pruneUnpinnedCap();
          save();
          render();
          if (typeof syncDockFavButton === 'function') syncDockFavButton();
          const savedItem = state.musicLibrary.find((it) => it.url === url);
          return savedItem ? savedItem.title : defaultTitle || '';
        }

        function toggleFav(url) {
          const item = state.musicLibrary.find((it) => it.url === url);
          if (!item) return;
          item.fav = !item.fav;
          pruneUnpinnedCap();
          save();
          render();
          if (typeof syncDockFavButton === 'function') syncDockFavButton();
        }

        function rename(url, nextTitle) {
          const clean = String(nextTitle || '').trim();
          const item = state.musicLibrary.find((it) => it.url === url);
          if (!item || !clean) return;
          item.title = clean.slice(0, 80);
          if (state.activeMediaUrl === url) {
            state.activeMediaTitle = item.title;
            if (typeof syncDockHeaderLabel === 'function') syncDockHeaderLabel();
          }
          save();
          render();
        }

        function remove(url) {
          state.musicLibrary = state.musicLibrary.filter((it) => it.url !== url);
          save();
          render();
          if (typeof syncDockFavButton === 'function') syncDockFavButton();
        }

        function setTab(tab) {
          state.musicLibTab = tab === 'recent' ? 'recent' : 'fav';
          dom.musicLibTabs.forEach((btn) => {
            const active = btn.dataset.musicTab === state.musicLibTab;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-selected', String(active));
          });
          render();
        }

        function toggleDrawer(forceState = null) {
          state.musicLibOpen = typeof forceState === 'boolean' ? forceState : !state.musicLibOpen;
          if (dom.musicLibDrawer) {
            dom.musicLibDrawer.classList.toggle('hidden', !state.musicLibOpen);
          }
          if (dom.btnMusicLibToggle) {
            dom.btnMusicLibToggle.setAttribute('aria-expanded', String(state.musicLibOpen));
          }
          if (state.musicLibOpen) render();
        }

        function render() {
          if (dom.musicLibCountBadge) {
            dom.musicLibCountBadge.textContent = `(${state.musicLibrary.length})`;
          }
          if (!dom.musicLibList) return;
          dom.musicLibList.innerHTML = '';

          const items = (state.musicLibTab === 'fav'
            ? state.musicLibrary.filter((it) => it.fav)
            : state.musicLibrary.slice()
          ).sort((a, b) => {
            if (a.fav !== b.fav) return a.fav ? -1 : 1;
            return (b.lastPlayed || 0) - (a.lastPlayed || 0);
          });

          if (items.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'music-lib-empty';
            empty.textContent =
              state.musicLibTab === 'fav'
                ? 'Chưa có bài Yêu thích — bấm ☆ ở tab Gần đây để ghim nhạc bạn thích.'
                : 'Chưa có lịch sử nhạc. Dán link SoundCloud hoặc YouTube rồi bấm Phát để tự lưu.';
            dom.musicLibList.appendChild(empty);
            return;
          }

          items.forEach((item) => {
            const row = document.createElement('div');
            row.className = 'music-lib-row';

            const playBtn = document.createElement('button');
            playBtn.type = 'button';
            playBtn.className = 'music-lib-play-btn';
            playBtn.title = `Phát: ${item.title}`;

            const plat = document.createElement('span');
            plat.className = `music-lib-platform ${item.platform === 'soundcloud' ? 'sc' : 'yt'}`;
            plat.textContent = item.platform === 'soundcloud' ? 'SC' : 'YT';

            const titleSpan = document.createElement('span');
            titleSpan.className = 'music-lib-title';
            titleSpan.textContent = item.title;

            playBtn.appendChild(plat);
            playBtn.appendChild(titleSpan);
            playBtn.addEventListener('click', () => {
              dom.ytUrlInput.value = item.url;
              loadMediaFromInput(item.url, item.title);
            });

            // Inline rename button
            const editBtn = document.createElement('button');
            editBtn.type = 'button';
            editBtn.className = 'music-lib-act-btn';
            editBtn.title = 'Đổi tên hiển thị';
            editBtn.setAttribute('aria-label', 'Đổi tên bài nhạc');
            editBtn.textContent = '✎';
            editBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const inp = document.createElement('input');
              inp.type = 'text';
              inp.className = 'text-input';
              inp.value = item.title;
              inp.style.cssText = 'flex:1;min-width:0;padding:4px 8px;font-size:0.82rem;';
              const commit = () => {
                const v = inp.value.trim();
                if (v) rename(item.url, v);
                else render();
              };
              inp.addEventListener('keydown', (ke) => {
                if (ke.key === 'Enter') {
                  ke.preventDefault();
                  commit();
                } else if (ke.key === 'Escape') {
                  render();
                }
              });
              inp.addEventListener('blur', commit);
              row.replaceChild(inp, playBtn);
              inp.focus();
              inp.select();
            });

            // Favorite pin button
            const favBtn = document.createElement('button');
            favBtn.type = 'button';
            favBtn.className = `music-lib-act-btn ${item.fav ? 'fav-on' : ''}`;
            favBtn.title = item.fav ? 'Bỏ Yêu thích' : 'Lưu Yêu thích (không bị tự xóa)';
            favBtn.setAttribute('aria-label', item.fav ? 'Bỏ yêu thích' : 'Lưu yêu thích');
            favBtn.textContent = item.fav ? '★' : '☆';
            favBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              toggleFav(item.url);
            });

            // Delete button
            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'music-lib-act-btn';
            delBtn.title = 'Xóa khỏi danh sách';
            delBtn.setAttribute('aria-label', 'Xóa bài nhạc');
            delBtn.textContent = '×';
            delBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              remove(item.url);
            });

            row.appendChild(playBtn);
            row.appendChild(editBtn);
            row.appendChild(favBtn);
            row.appendChild(delBtn);
            dom.musicLibList.appendChild(row);
          });
        }

        return { load, addOrTouch, toggleFav, rename, remove, setTab, toggleDrawer, render };
      })();

      function ensureYouTubeApiLoaded(onReadyCb) {
        if (window.YT && typeof window.YT.Player === 'function') {
          state.ytApiLoaded = true;
          onReadyCb();
          return;
        }
        const prevCb = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          state.ytApiLoaded = true;
          state.ytApiLoading = false;
          if (typeof prevCb === 'function') prevCb();
          onReadyCb();
        };
        if (!state.ytApiLoading) {
          state.ytApiLoading = true;
          const tag = document.createElement('script');
          tag.src = 'https://www.youtube.com/iframe_api';
          tag.onerror = () => {
            state.ytApiLoading = false;
            setYtNotice('Không thể tải YouTube Player API. Hãy thử link SoundCloud hoặc Playlist .mp3.', 'error');
          };
          document.head.appendChild(tag);
        }
      }

      function syncDockHeaderLabel() {
        if (!dom.mediaDockLabel) return;
        const isCollapsed = dom.ytDock && dom.ytDock.classList.contains('collapsed');
        if (isCollapsed) {
          dom.mediaDockLabel.textContent = 'Đang phát nhạc · Mở';
          return;
        }
        const fallbackPlatform = state.activeMediaPlatform === 'soundcloud' ? 'SoundCloud' : 'YouTube';
        dom.mediaDockLabel.textContent = state.activeMediaTitle || fallbackPlatform;
      }

      function syncDockFavButton() {
        if (!dom.btnDockFav) return;
        const item = state.activeMediaUrl
          ? state.musicLibrary.find((it) => it.url === state.activeMediaUrl)
          : null;
        const isFav = Boolean(item && item.fav);
        dom.btnDockFav.classList.toggle('fav-on', isFav);
        dom.btnDockFav.title = isFav ? 'Bỏ Yêu thích' : 'Ghim Yêu thích';
        dom.btnDockFav.setAttribute('aria-label', isFav ? 'Bỏ Yêu thích' : 'Ghim Yêu thích');
        dom.btnDockFav.setAttribute('aria-pressed', String(isFav));
        const poly = dom.btnDockFav.querySelector('polygon');
        if (poly) poly.setAttribute('fill', isFav ? 'currentColor' : 'none');
      }

      function setDockCollapsed(collapsed) {
        if (!dom.ytDock) return;
        dom.ytDock.classList.toggle('collapsed', Boolean(collapsed));
        if (dom.btnYtCollapse) {
          dom.btnYtCollapse.textContent = collapsed ? '+' : '−';
          dom.btnYtCollapse.title = collapsed ? 'Mở rộng trình phát' : 'Thu gọn thành thanh nhỏ';
          dom.btnYtCollapse.setAttribute('aria-label', collapsed ? 'Mở rộng trình phát' : 'Thu gọn trình phát');
        }
        if (dom.btnDockExpand) {
          dom.btnDockExpand.title = collapsed ? 'Mở rộng khung nhạc' : state.activeMediaTitle || 'Trình phát nhạc';
        }
        syncDockHeaderLabel();
      }

      function setDockPlatformUI(platform, isPlaylist = false) {
        const isSc = platform === 'soundcloud';
        dom.ytDock.classList.toggle('sc-mode', isSc);
        dom.ytDock.classList.toggle('sc-single', isSc && !isPlaylist);
        dom.ytDock.classList.toggle('sc-playlist', isSc && isPlaylist);
        if (dom.scPlayerHost) dom.scPlayerHost.classList.toggle('hidden', !isSc);
        if (dom.ytPlayerHost) dom.ytPlayerHost.classList.toggle('hidden', isSc);
        syncDockHeaderLabel();
      }

      function loadSoundCloudEmbed(info) {
        pauseLocalAudioIfPlaying();
        pauseYouTubeIfPlaying();
        state.activeMediaPlatform = 'soundcloud';
        state.activeMediaUrl = info.url;
        state.activeMediaIsPlaylist = Boolean(info.isPlaylist);

        const savedTitle = MusicLibrary.addOrTouch(info.url, 'soundcloud', info.title);
        state.activeMediaTitle = savedTitle || info.title || 'SoundCloud';

        setDockPlatformUI('soundcloud', state.activeMediaIsPlaylist);
        dom.ytDock.classList.remove('hidden');
        setDockCollapsed(false);
        syncDockFavButton();

        const colorHex = getModeSoundCloudHex();
        const widgetUrl =
          `https://w.soundcloud.com/player/?url=${encodeURIComponent(info.url)}` +
          `&color=${encodeURIComponent(colorHex)}` +
          `&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`;
        const iframeHeight = state.activeMediaIsPlaylist ? 166 : 126;

        if (dom.scPlayerHost) {
          dom.scPlayerHost.innerHTML = '';
          const iframe = document.createElement('iframe');
          iframe.className = 'sc-embed-iframe';
          iframe.height = String(iframeHeight);
          iframe.scrolling = 'no';
          iframe.frameBorder = 'no';
          iframe.allow = 'autoplay; encrypted-media';
          iframe.src = widgetUrl;
          iframe.title = state.activeMediaTitle || 'SoundCloud Player';
          dom.scPlayerHost.appendChild(iframe);
        }

        setYtNotice('Đã nạp SoundCloud vào khung phát góc dưới bên phải (nhạc chạy liên tục khi đổi chế độ).', 'ok');
      }

      function loadYouTubeEmbed(info) {
        const videoId = info.videoId;
        state.activeMediaPlatform = 'youtube';
        state.activeMediaUrl = info.url;
        state.activeMediaIsPlaylist = false;
        state.ytVideoId = videoId;

        const savedTitle = MusicLibrary.addOrTouch(info.url, 'youtube', info.title);
        state.activeMediaTitle = savedTitle || info.title || 'YouTube';

        if (dom.scPlayerHost) dom.scPlayerHost.innerHTML = '';
        setDockPlatformUI('youtube', false);
        setYtNotice('Đang tải trình phát YouTube…');
        dom.ytDock.classList.remove('hidden');
        setDockCollapsed(false);
        syncDockFavButton();

        ensureYouTubeApiLoaded(() => {
          if (state.ytPlayer && state.ytReady && typeof state.ytPlayer.loadVideoById === 'function') {
            pauseLocalAudioIfPlaying();
            state.ytPlayer.loadVideoById(videoId);
            try { state.ytPlayer.setPlaybackRate(state.ytRate); } catch (_) {}
            setYtNotice('Đã nạp video YouTube vào khung phát góc dưới bên phải.', 'ok');
            return;
          }

          if (state.ytPlayer && typeof state.ytPlayer.destroy === 'function') {
            try { state.ytPlayer.destroy(); } catch (_) {}
            state.ytPlayer = null;
          }
          dom.ytPlayerHost.innerHTML = '';

          const playerVars = {
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
          };
          if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
            playerVars.origin = window.location.origin;
          }

          state.ytPlayer = new window.YT.Player(dom.ytPlayerHost, {
            width: '360',
            height: '202',
            videoId,
            playerVars,
            events: {
              onReady(ev) {
                state.ytReady = true;
                try {
                  const iframeEl = ev.target.getIframe && ev.target.getIframe();
                  if (iframeEl) {
                    iframeEl.setAttribute('allow', 'autoplay; encrypted-media');
                    iframeEl.style.pointerEvents = 'auto';
                  }
                } catch (_) {}
                try { ev.target.setPlaybackRate(state.ytRate); } catch (_) {}
                pauseLocalAudioIfPlaying();
                try { ev.target.playVideo(); } catch (_) {}
                setYtNotice('Đã nạp YouTube! Bạn có thể thu gọn khung phát ở góc dưới phải.', 'ok');
              },
              onStateChange(ev) {
                if (ev.data === window.YT.PlayerState.PLAYING) {
                  pauseLocalAudioIfPlaying();
                } else if (ev.data === window.YT.PlayerState.ENDED) {
                  if (state.ytLoop && state.ytPlayer) {
                    try {
                      state.ytPlayer.seekTo(0);
                      state.ytPlayer.playVideo();
                    } catch (_) {}
                  }
                }
              },
              onError(ev) {
                const code = ev.data;
                if (code === 101 || code === 150 || code === 153) {
                  setYtNotice(
                    `YouTube báo chặn nhúng (mã ${code}). Mẹo: dùng link SoundCloud hoặc Playlist .mp3 để ổn định hơn.`,
                    'error'
                  );
                } else {
                  setYtNotice(`Không thể phát video YouTube này (mã lỗi ${code}). Hãy thử SoundCloud hoặc Playlist .mp3.`, 'error');
                }
              },
            },
          });
        });
      }

      function loadMediaFromInput(overrideUrl = null, overrideTitle = null) {
        const raw = overrideUrl !== null ? overrideUrl : dom.ytUrlInput.value;
        const parsed = parseMediaInputUrl(raw);
        if (!parsed.ok) {
          setYtNotice(parsed.error, 'error');
          return;
        }
        if (overrideTitle) parsed.title = overrideTitle;
        if (parsed.platform === 'soundcloud') {
          loadSoundCloudEmbed(parsed);
        } else {
          loadYouTubeEmbed(parsed);
        }
      }

      function loadYouTubeFromInput() {
        loadMediaFromInput();
      }

      function closeYouTubeDock() {
        try {
          if (state.ytPlayer && typeof state.ytPlayer.stopVideo === 'function') {
            state.ytPlayer.stopVideo();
          }
        } catch (_) {}
        if (dom.scPlayerHost) dom.scPlayerHost.innerHTML = '';
        state.activeMediaPlatform = null;
        state.activeMediaUrl = '';
        state.activeMediaTitle = '';
        state.activeMediaIsPlaylist = false;
        dom.ytDock.classList.add('hidden');
        dom.ytDock.classList.remove('sc-mode', 'sc-single', 'sc-playlist', 'collapsed');
      }

      // ============================================================
      // LRCLIB ONLINE LYRICS SEARCH & FAVORITE SONGS (SONG MODE)
      // ============================================================
      const FavSongs = (() => {
        const MAX_FAV_SONGS = 60;

        function getSongKey(item) {
          if (!item) return '';
          if (item.key) return String(item.key);
          if (item.id !== undefined && item.id !== null && String(item.id).trim() !== '') {
            return `id:${String(item.id).trim()}`;
          }
          const t = String(item.trackName || item.name || '').trim().toLowerCase();
          const a = String(item.artistName || '').trim().toLowerCase();
          return `ta:${t}||${a}`;
        }

        function extractPlainLyrics(item) {
          if (!item) return '';
          if (item.plainLyrics && String(item.plainLyrics).trim()) return String(item.plainLyrics).trim();
          if (item.syncedLyrics && String(item.syncedLyrics).trim()) return stripAllLrcTimestamps(item.syncedLyrics).trim();
          return '';
        }

        function createStarSvg(isFav) {
          return (
            `<svg class="svg-icon" width="15" height="15" viewBox="0 0 24 24" ` +
            `fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.9" ` +
            `stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
            `<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>` +
            `</svg>`
          );
        }

        function load() {
          const saved = safeGetJson(STORAGE_KEYS.favSongs, []);
          if (Array.isArray(saved)) {
            state.favSongs = saved
              .filter((it) => it && typeof it === 'object' && it.trackName && it.plainLyrics)
              .map((it) => ({
                key: getSongKey(it),
                id: it.id !== undefined ? it.id : null,
                trackName: String(it.trackName || '').trim(),
                artistName: String(it.artistName || '').trim(),
                duration: Number(it.duration) || 0,
                plainLyrics: String(it.plainLyrics || ''),
                savedAt: Number(it.savedAt) || Date.now(),
              }))
              .slice(0, MAX_FAV_SONGS);
          } else {
            state.favSongs = [];
          }
        }

        function save() {
          safeSetJson(STORAGE_KEYS.favSongs, state.favSongs);
          if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
            window.MoyunAccount.scheduleCloudSync();
          }
        }

        function isFavorited(itemOrKey) {
          const key = typeof itemOrKey === 'string' ? itemOrKey : getSongKey(itemOrKey);
          if (!key) return false;
          return state.favSongs.some((it) => it.key === key);
        }

        function syncDropdownStars() {
          if (!dom.lrcDropdown) return;
          dom.lrcDropdown.querySelectorAll('.lrc-star-btn[data-song-key]').forEach((btn) => {
            const fav = isFavorited(btn.dataset.songKey);
            btn.classList.toggle('is-fav', fav);
            btn.setAttribute('aria-pressed', String(fav));
            btn.title = fav ? 'Bỏ bài hát yêu thích' : 'Lưu vào Bài hát yêu thích';
            btn.setAttribute('aria-label', fav ? 'Bỏ bài hát yêu thích' : 'Lưu vào Bài hát yêu thích');
            btn.innerHTML = createStarSvg(fav);
          });
        }

        function renderChips() {
          if (!dom.lrcFavBar || !dom.lrcFavChips) return;
          dom.lrcFavChips.innerHTML = '';
          if (!state.favSongs.length) {
            dom.lrcFavBar.classList.add('hidden');
            return;
          }
          dom.lrcFavBar.classList.remove('hidden');

          const frag = document.createDocumentFragment();
          state.favSongs.forEach((song) => {
            const chip = document.createElement('div');
            chip.className = 'lrc-fav-chip';
            chip.setAttribute('role', 'button');
            chip.setAttribute('tabindex', '0');
            const dispTrack = dom.optT2s && dom.optT2s.checked ? convertT2S(song.trackName) : song.trackName;
            const dispArtist = dom.optT2s && dom.optT2s.checked ? convertT2S(song.artistName) : song.artistName;
            chip.title = `${dispTrack}${dispArtist ? ' — ' + dispArtist : ''} (Bấm để nạp lời ngay)`;

            const main = document.createElement('span');
            main.className = 'lrc-fav-chip-main';
            const titleEl = document.createElement('span');
            titleEl.className = 'lrc-fav-chip-title';
            titleEl.textContent = dispTrack;
            main.appendChild(titleEl);
            if (dispArtist && dispArtist !== '—') {
              const artistEl = document.createElement('span');
              artistEl.className = 'lrc-fav-chip-artist';
              artistEl.textContent = dispArtist;
              main.appendChild(artistEl);
            }

            const delBtn = document.createElement('button');
            delBtn.type = 'button';
            delBtn.className = 'lrc-fav-chip-del';
            delBtn.title = 'Bỏ khỏi Bài hát yêu thích';
            delBtn.setAttribute('aria-label', `Bỏ yêu thích ${dispTrack}`);
            delBtn.textContent = '×';
            delBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              removeByKey(song.key);
            });

            chip.appendChild(main);
            chip.appendChild(delBtn);

            const selectSong = () => applyLrcSelection(song);
            chip.addEventListener('click', selectSong);
            chip.addEventListener('keydown', (ev) => {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                selectSong();
              }
            });

            frag.appendChild(chip);
          });
          dom.lrcFavChips.appendChild(frag);
        }

        function removeByKey(key) {
          state.favSongs = state.favSongs.filter((it) => it.key !== key);
          save();
          renderChips();
          syncDropdownStars();
        }

        function toggle(item) {
          const key = getSongKey(item);
          if (!key) return false;
          const idx = state.favSongs.findIndex((it) => it.key === key);
          if (idx >= 0) {
            state.favSongs.splice(idx, 1);
            save();
            renderChips();
            syncDropdownStars();
            return false;
          }
          const plainLyrics = extractPlainLyrics(item);
          if (!plainLyrics) return false;
          const entry = {
            key,
            id: item.id !== undefined ? item.id : null,
            trackName: String(item.trackName || item.name || '').trim(),
            artistName: String(item.artistName || '').trim(),
            duration: Number(item.duration) || 0,
            plainLyrics,
            savedAt: Date.now(),
          };
          state.favSongs.unshift(entry);
          if (state.favSongs.length > MAX_FAV_SONGS) {
            state.favSongs = state.favSongs.slice(0, MAX_FAV_SONGS);
          }
          save();
          renderChips();
          syncDropdownStars();
          return true;
        }

        return { load, getSongKey, isFavorited, toggle, removeByKey, renderChips, syncDropdownStars, createStarSvg };
      })();

      function hideLrcDropdown() {
        dom.lrcDropdown.classList.add('hidden');
      }

      function applyLrcSelection(item) {
        let title = (item.trackName || item.name || '').trim();
        let lyrics = '';
        if (item.plainLyrics && item.plainLyrics.trim()) lyrics = item.plainLyrics.trim();
        else if (item.syncedLyrics && item.syncedLyrics.trim()) lyrics = stripAllLrcTimestamps(item.syncedLyrics).trim();

        if (dom.optT2s.checked) {
          title = convertT2S(title);
          lyrics = convertT2S(lyrics);
        }
        dom.contentTitleInput.value = title;
        dom.contentInput.value = lyrics;
        dom.setupError.classList.add('hidden');
        updateContentCounter();
        hideLrcDropdown();
      }

      async function searchLrclib() {
        const query = dom.lrcSearchInput.value.trim();
        if (!query) {
          dom.lrcDropdown.innerHTML = '';
          const st = document.createElement('div');
          st.className = 'lrc-status';
          st.appendChild(makeBilingualFragment('请输入歌名或歌手', 'Vui lòng nhập tên bài hát hoặc ca sĩ'));
          dom.lrcDropdown.appendChild(st);
          dom.lrcDropdown.classList.remove('hidden');
          dom.lrcSearchInput.focus();
          return;
        }

        const reqId = ++state.lrcSearchReqId;
        dom.btnLrcSearch.disabled = true;
        dom.lrcDropdown.innerHTML = '';
        const loading = document.createElement('div');
        loading.className = 'lrc-status';
        loading.innerHTML = '<span class="spinner spinner-dark" aria-hidden="true"></span>';
        loading.appendChild(makeBilingualFragment('搜索中…', 'Đang tìm lời bài hát…'));
        dom.lrcDropdown.appendChild(loading);
        dom.lrcDropdown.classList.remove('hidden');

        try {
          const res = await fetch(`${LRCLIB_SEARCH_URL}?q=${encodeURIComponent(query)}`);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          const list = await res.json();
          if (reqId !== state.lrcSearchReqId) return;

          const usable = Array.isArray(list)
            ? list.filter((it) => (it.plainLyrics && it.plainLyrics.trim()) || (it.syncedLyrics && it.syncedLyrics.trim()))
            : [];

          dom.lrcDropdown.innerHTML = '';
          if (usable.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'lrc-status';
            empty.appendChild(makeBilingualFragment('未找到相关歌词', 'Không tìm thấy bài hát có lời phù hợp'));
            dom.lrcDropdown.appendChild(empty);
            return;
          }

          usable.sort((a, b) => {
            const aZh = HANZI_REGEX.test((a.plainLyrics || a.syncedLyrics || '') + (a.trackName || '')) ? 1 : 0;
            const bZh = HANZI_REGEX.test((b.plainLyrics || b.syncedLyrics || '') + (b.trackName || '')) ? 1 : 0;
            return bZh - aZh;
          });

          usable.slice(0, 12).forEach((item) => {
            const row = document.createElement('div');
            row.className = 'lrc-item';
            row.setAttribute('role', 'option');
            row.setAttribute('tabindex', '0');

            const main = document.createElement('div');
            main.className = 'lrc-item-main';
            const t = document.createElement('div');
            t.className = 'lrc-track';
            const rawT = item.trackName || item.name || '';
            t.textContent = dom.optT2s.checked ? convertT2S(rawT) : rawT;
            const a = document.createElement('div');
            a.className = 'lrc-artist';
            const rawA = item.artistName || '—';
            a.textContent = dom.optT2s.checked ? convertT2S(rawA) : rawA;
            main.appendChild(t);
            main.appendChild(a);

            const right = document.createElement('div');
            right.className = 'lrc-item-right';

            const meta = document.createElement('div');
            meta.className = 'lrc-meta';
            meta.textContent = formatTime(item.duration);

            const songKey = FavSongs.getSongKey(item);
            const isFav = FavSongs.isFavorited(songKey);
            const starBtn = document.createElement('button');
            starBtn.type = 'button';
            starBtn.className = `lrc-star-btn${isFav ? ' is-fav' : ''}`;
            starBtn.dataset.songKey = songKey;
            starBtn.setAttribute('aria-pressed', String(isFav));
            starBtn.title = isFav ? 'Bỏ bài hát yêu thích' : 'Lưu vào Bài hát yêu thích';
            starBtn.setAttribute('aria-label', isFav ? 'Bỏ bài hát yêu thích' : 'Lưu vào Bài hát yêu thích');
            starBtn.innerHTML = FavSongs.createStarSvg(isFav);
            starBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              FavSongs.toggle(item);
            });

            right.appendChild(meta);
            right.appendChild(starBtn);

            row.appendChild(main);
            row.appendChild(right);
            row.addEventListener('click', () => applyLrcSelection(item));
            row.addEventListener('keydown', (ev) => {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                applyLrcSelection(item);
              }
            });
            dom.lrcDropdown.appendChild(row);
          });
        } catch (_) {
          if (reqId !== state.lrcSearchReqId) return;
          dom.lrcDropdown.innerHTML = '';
          const err = document.createElement('div');
          err.className = 'lrc-status error';
          err.appendChild(makeBilingualFragment('搜索失败', 'Không thể kết nối LRCLIB, kiểm tra Wi-Fi'));
          dom.lrcDropdown.appendChild(err);
        } finally {
          if (reqId === state.lrcSearchReqId) dom.btnLrcSearch.disabled = false;
        }
      }

      // ============================================================
      // 7. MODE SWITCHING (3 LIGHT PALETTES, PERSISTENT SHARED MUSIC)
      // ============================================================
      function updateContentCounter() {
        const val = dom.contentInput.value;
        const hanziCount = (val.match(HANZI_GLOBAL_REGEX) || []).length;
        const lineCount = val
          .split(/\r?\n/)
          .filter((l) => l.trim().length > 0).length;
        dom.contentCounter.innerHTML = '';
        dom.contentCounter.appendChild(
          makeBilingualFragment(`${hanziCount} 字 · ${lineCount} 行`, `${hanziCount} chữ · ${lineCount} dòng`)
        );
      }

      let modeCollapseRaf = null;
      let modeInitialized = false;

      function clearModeFadeClasses(els) {
        els.forEach((el) => {
          if (!el) return;
          if (el._modeFadeRaf) {
            cancelAnimationFrame(el._modeFadeRaf);
            el._modeFadeRaf = null;
          }
          if (el._modeFadeTimer) {
            clearTimeout(el._modeFadeTimer);
            el._modeFadeTimer = null;
          }
          el.classList.remove('mode-pre-enter', 'mode-fade-in', 'mode-hub-blur-in', 'motion-blur-in', 'tab-animating');
        });
      }

      function collectVisibleBlurTargets(container, hubEl, itemSelector, maxItems = 6) {
        const list = [];
        if (hubEl) list.push(hubEl);
        if (container && itemSelector) {
          const items = Array.from(container.querySelectorAll(itemSelector));
          let added = 0;
          for (let i = 0; i < items.length && added < maxItems; i++) {
            const el = items[i];
            if (el.offsetParent === null) continue;
            list.push(el);
            added++;
          }
        }
        return list;
      }

      function playModeFade(targetEl, opts = {}) {
        if (!targetEl || MotionSystem.isReducedMotion()) return;
        const animClass = opts.animClass || 'mode-fade-in';
        const blurEls = Array.isArray(opts.blurEls)
          ? opts.blurEls.filter(Boolean)
          : opts.hubEl
          ? [opts.hubEl]
          : [];

        clearModeFadeClasses([targetEl, ...blurEls]);
        blurEls.forEach((el) => { el.style.animationDelay = ''; });

        targetEl.classList.add('mode-pre-enter', 'tab-animating');
        blurEls.forEach((el) => el.classList.add('tab-animating'));

        targetEl._modeFadeRaf = requestAnimationFrame(() => {
          targetEl._modeFadeRaf = null;
          targetEl.classList.remove('mode-pre-enter');
          targetEl.classList.add(animClass);
          blurEls.forEach((el, idx) => {
            el.style.animationDelay = `${Math.min(idx, 5) * 38}ms`;
            el.classList.add('mode-hub-blur-in');
          });

          const cleanup = () => {
            if (targetEl._modeFadeTimer) {
              clearTimeout(targetEl._modeFadeTimer);
              targetEl._modeFadeTimer = null;
            }
            targetEl.classList.remove('mode-pre-enter', 'mode-fade-in', 'motion-blur-in', 'tab-animating');
            blurEls.forEach((el) => {
              el.classList.remove('mode-hub-blur-in', 'tab-animating');
              el.style.animationDelay = '';
            });
          };

          const totalWait = 520 + Math.min(blurEls.length, 6) * 42;
          targetEl._modeFadeTimer = setTimeout(cleanup, totalWait);
        });
      }

      function setMode(mode, clearOldInputs = false) {
        const canDev = !!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev());
        const nextMode =
          mode === 'dev' && canDev
            ? 'dev'
            : mode === 'starred'
            ? 'starred'
            : mode === 'radicals'
            ? 'radicals'
            : mode === 'roadmap'
            ? 'roadmap'
            : mode === 'article'
            ? 'article'
            : 'song';

        const prevMode = state.mode;
        const changed = nextMode !== prevMode;

        if (!changed && modeInitialized) return;
        const shouldAnimate = modeInitialized && changed;
        modeInitialized = true;
        state.mode = nextMode;
        if (shouldAnimate && typeof IntroController !== 'undefined' && IntroController.fadeLeavesNow) {
          IntroController.fadeLeavesNow();
        }

        const isSong = state.mode === 'song';
        const isArticle = state.mode === 'article';
        const isRoadmap = state.mode === 'roadmap';
        const isRadicals = state.mode === 'radicals';
        const isStarred = state.mode === 'starred';
        const isDev = state.mode === 'dev';
        const wasSetupTextMode = prevMode === 'song' || prevMode === 'article';

        document.body.setAttribute('data-mode', state.mode);
        document.body.classList.toggle('mode-radicals', isRadicals);
        document.body.classList.toggle('mode-starred', isStarred);
        document.body.classList.toggle('mode-dev', isDev);
        syncMetaThemeColor();
        const activeModeBtnMap = {
          song: dom.btnModeSong,
          article: dom.btnModeArticle,
          roadmap: dom.btnModeRoadmap,
          radicals: dom.btnModeRadicals,
          starred: dom.btnModeStarred,
          dev: dom.btnModeDev,
        };
        const activeBtnEl = activeModeBtnMap[state.mode];
        let waveOx = window.innerWidth * 0.5;
        let waveOy = 120;
        if (activeBtnEl) {
          const r = activeBtnEl.getBoundingClientRect();
          if (r.width > 0) {
            waveOx = r.left + r.width * 0.5;
            waveOy = r.top + r.height * 0.5;
          }
        }
        ShuiMoBackground.setMode(state.mode, waveOx, waveOy, shouldAnimate);
        dom.btnModeSong.classList.toggle('active', isSong);
        dom.btnModeSong.setAttribute('aria-selected', String(isSong));
        dom.btnModeArticle.classList.toggle('active', isArticle);
        dom.btnModeArticle.setAttribute('aria-selected', String(isArticle));
        if (dom.btnModeRoadmap) {
          dom.btnModeRoadmap.classList.toggle('active', isRoadmap);
          dom.btnModeRoadmap.setAttribute('aria-selected', String(isRoadmap));
        }
        if (dom.btnModeRadicals) {
          dom.btnModeRadicals.classList.toggle('active', isRadicals);
          dom.btnModeRadicals.setAttribute('aria-selected', String(isRadicals));
        }
        if (dom.btnModeStarred) {
          dom.btnModeStarred.classList.toggle('active', isStarred);
          dom.btnModeStarred.setAttribute('aria-selected', String(isStarred));
        }
        if (dom.btnModeDev) {
          dom.btnModeDev.classList.toggle('active', isDev);
          dom.btnModeDev.setAttribute('aria-selected', String(isDev));
        }
        MotionSystem.updateModePill();

        if (modeCollapseRaf) {
          cancelAnimationFrame(modeCollapseRaf);
          modeCollapseRaf = null;
        }

        const rmHub = dom.roadmapPanel ? dom.roadmapPanel.querySelector('.roadmap-hub-card') : null;
        const radHub = dom.radicalsPanel ? dom.radicalsPanel.querySelector('.radicals-hub-card') : null;
        const starHub = dom.starredPanel ? dom.starredPanel.querySelector('.starred-hub-card') : null;
        const devHub = dom.devPanel ? dom.devPanel.querySelector('.dev-hub-card') : null;
        clearModeFadeClasses([dom.setupForm, dom.roadmapPanel, dom.radicalsPanel, dom.starredPanel, dom.devPanel, rmHub, radHub, starHub, devHub]);
        closeWordPopover();

        // Mode 6 (Hidden ADMIN): DEV Mode
        if (isDev) {
          if (window.MoyunListenMode) window.MoyunListenMode.syncHostMode('dev');
          if (dom.setupForm) dom.setupForm.classList.add('hidden');
          if (dom.roadmapPanel) dom.roadmapPanel.classList.add('hidden');
          if (dom.radicalsPanel) dom.radicalsPanel.classList.add('hidden');
          if (dom.starredPanel) dom.starredPanel.classList.add('hidden');
          if (dom.devPanel) dom.devPanel.classList.remove('hidden');
          if (window.MoyunDevConsole && window.MoyunDevConsole.onEnter) {
            window.MoyunDevConsole.onEnter();
          }
          if (shouldAnimate && dom.devPanel) {
            const devTargets = collectVisibleBlurTargets(dom.devPanel, null, '.dev-card', 4);
            playModeFade(dom.devPanel, { animClass: 'mode-fade-in', blurEls: devTargets });
          }
          return;
        }

        if (dom.devPanel) dom.devPanel.classList.add('hidden');

        // 2. Mode 5: Starred Review (motion blur on hub + first visible cards)
        if (isStarred) {
          mountSharedMusicCard('starred');
          if (window.MoyunListenMode) window.MoyunListenMode.syncHostMode('starred');
          if (dom.setupForm) dom.setupForm.classList.add('hidden');
          if (dom.roadmapPanel) dom.roadmapPanel.classList.add('hidden');
          if (dom.radicalsPanel) dom.radicalsPanel.classList.add('hidden');
          if (dom.starredPanel) dom.starredPanel.classList.remove('hidden');
          StarredEngine.onEnterMode();
          if (shouldAnimate) {
            const starTargets = collectVisibleBlurTargets(dom.starredPanel, starHub, '#starred-fg-pickbar, .starred-card, .starred-empty-box', 7);
            playModeFade(dom.starredPanel, { animClass: 'mode-fade-in', blurEls: starTargets });
          }
          MotionSystem.observeRevealBoxes(dom.starredPanel);
          return;
        }

        // 3. Mode 4: Radicals (motion blur on hub + first visible radical cards)
        if (isRadicals) {
          mountSharedMusicCard('radicals');
          if (window.MoyunListenMode) window.MoyunListenMode.syncHostMode('radicals');
          if (dom.setupForm) dom.setupForm.classList.add('hidden');
          if (dom.roadmapPanel) dom.roadmapPanel.classList.add('hidden');
          if (dom.starredPanel) dom.starredPanel.classList.add('hidden');
          if (dom.radicalsPanel) dom.radicalsPanel.classList.remove('hidden');
          RadicalsEngine.onEnterMode();
          if (shouldAnimate) {
            const radTargets = collectVisibleBlurTargets(dom.radicalsPanel, radHub, '.radical-card', 6);
            playModeFade(dom.radicalsPanel, { animClass: 'mode-fade-in', blurEls: radTargets });
          }
          MotionSystem.observeRevealBoxes(dom.radicalsPanel);
          return;
        }

        // 4. Mode 3: Roadmap (motion blur on hub + first visible topic groups / detail card)
        if (isRoadmap) {
          mountSharedMusicCard('roadmap');
          if (window.MoyunListenMode) window.MoyunListenMode.syncHostMode('roadmap');
          if (dom.setupForm) dom.setupForm.classList.add('hidden');
          if (dom.radicalsPanel) dom.radicalsPanel.classList.add('hidden');
          if (dom.starredPanel) dom.starredPanel.classList.add('hidden');
          if (dom.roadmapPanel) dom.roadmapPanel.classList.remove('hidden');
          RoadmapEngine.onEnterMode(false);
          if (shouldAnimate) {
            const rmTargets = collectVisibleBlurTargets(dom.roadmapPanel, rmHub, '.roadmap-topic-group, .roadmap-detail-card', 3);
            playModeFade(dom.roadmapPanel, { animClass: 'mode-fade-in', blurEls: rmTargets });
          }
          MotionSystem.observeRevealBoxes(dom.roadmapPanel);
          requestAnimationFrame(() => MotionSystem.updateRoadmapHskPill(true));
          return;
        }

        // 5. Modes 1 & 2: Song & Article — boosted Motion Blur on compact form via rAF + Scroll Reveal
        if (clearOldInputs && changed && wasSetupTextMode) {
          dom.lrcSearchInput.value = '';
          dom.lrcDropdown.innerHTML = '';
          hideLrcDropdown();
          dom.contentTitleInput.value = '';
          dom.contentInput.value = '';
          dom.setupError.classList.add('hidden');
          updateContentCounter();
        }

        dom.titleInputLabel.innerHTML = '';
        dom.contentTextareaLabel.innerHTML = '';
        if (isSong) {
          dom.titleInputLabel.appendChild(makeBilingualFragment('歌曲名称', 'Tên bài hát'));
          dom.contentTitleInput.placeholder = 'Ví dụ: 后来';
          dom.contentTextareaLabel.appendChild(makeBilingualFragment('歌词内容', 'Lời bài hát'));
          dom.contentInput.placeholder = 'Dán lời bài hát tiếng Trung vào đây (hoặc tìm ở ô trên)...';
        } else {
          dom.titleInputLabel.appendChild(makeBilingualFragment('文章标题', 'Tiêu đề văn bản'));
          dom.contentTitleInput.placeholder = 'Ví dụ: 春天的故事 / Bài báo HSK...';
          dom.contentTextareaLabel.appendChild(makeBilingualFragment('文章内容', 'Nội dung văn bản / bài báo'));
          dom.contentInput.placeholder = 'Dán đoạn văn, bài báo hoặc truyện ngắn tiếng Trung vào đây để lọc từ HSK 3.0...';
        }

        dom.lrcCollapsible.classList.toggle('collapsed', !isSong);
        mountSharedMusicCard(state.mode);
        if (dom.roadmapPanel) dom.roadmapPanel.classList.add('hidden');
        if (dom.radicalsPanel) dom.radicalsPanel.classList.add('hidden');
        if (dom.starredPanel) dom.starredPanel.classList.add('hidden');
        if (window.MoyunListenMode) {
          window.MoyunListenMode.syncHostMode(state.mode);
        } else if (dom.setupForm) {
          dom.setupForm.classList.remove('hidden');
        }

        const activeSetupEl =
          isSong && window.MoyunListenMode && window.MoyunListenMode.isListening()
            ? document.getElementById('song-listen-panel')
            : dom.setupForm;
        if (shouldAnimate && activeSetupEl) playModeFade(activeSetupEl, { animClass: 'motion-blur-in' });
        if (activeSetupEl) MotionSystem.observeRevealBoxes(activeSetupEl);
      }

      // ============================================================
      // 3B. HSK 3.0 ROADMAP ENGINE (修习模式 · TOPIC GROUPS + 10 WORDS / STAGE + WRITE/TYPE)
      // ============================================================
      const LessonTheory = (() => {
        const DATA = window.__MOYUN_CATALOG__.LESSON_THEORY_DATA;
        const modal = document.getElementById('lesson-theory-modal');
        const titleEl = document.getElementById('lt-modal-title');
        const bodyEl = document.getElementById('lt-modal-body');
        const noteEl = document.getElementById('lt-footer-note');
        const markBtn = document.getElementById('btn-lt-mark-done');
        const closeBtn = document.getElementById('btn-lt-close');

        let curKey = '';
        let curTitle = '';
        let seqRunId = 0;

        function getDoneMap() {
          const m = safeGetJson(STORAGE_KEYS.lessonTheoryDone, {});
          return m && typeof m === 'object' ? m : {};
        }
        function keyOf(lv, num) { return `${Number(lv)}:${Number(num)}`; }
        function has(lv, num) { return Boolean(DATA[keyOf(lv, num)]); }
        function isDone(lv, num) { return Boolean(getDoneMap()[keyOf(lv, num)]); }

        function stopSeq() {
          stopSeqAll();
        }

        // Silent 1-sample WAV unlocks shared #tts-audio inside the user click gesture for iOS Safari & Zalo WebView
        const SILENT_WAV = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

        function unlockSharedTtsAudio() {
          // Synchronously unlock iOS WebKit speechSynthesis inside the user tap gesture
          if ('speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined') {
            try {
              const s = window.speechSynthesis;
              const u = new SpeechSynthesisUtterance(' ');
              u.lang = 'zh-CN';
              u.volume = 0;
              u.rate = 10;
              s.speak(u);
            } catch (_) {}
          }
          const a = document.getElementById('tts-audio');
          if (!a) return Promise.resolve();
          return new Promise((resolve) => {
            const done = () => {
              try {
                if (a.src === SILENT_WAV) a.pause();
                a.muted = false;
              } catch (_) {}
              resolve();
            };
            try {
              a.muted = true;
              a.src = SILENT_WAV;
              const p = a.play();
              if (p && typeof p.then === 'function') {
                Promise.race([p, new Promise((r) => setTimeout(r, 150))]).then(done, done);
              } else {
                done();
              }
            } catch (_) {
              done();
            }
          });
        }

        let activeSeqBtn = null;
        let activeSeqContainer = null;

        function stopSeqAll() {
          seqRunId += 1;
          if (activeSeqContainer) {
            activeSeqContainer.querySelectorAll('.lt-dlg-row.is-playing').forEach((r) => r.classList.remove('is-playing'));
          }
          if (activeSeqBtn) {
            activeSeqBtn.dataset.playing = '0';
            activeSeqBtn.textContent = '▶ Nghe cả đoạn';
          }
          activeSeqBtn = null;
          activeSeqContainer = null;
        }

        async function playDialogueSeq(btnEl, containerEl) {
          const scope = containerEl || bodyEl;
          if (!scope) return;
          const rows = Array.from(scope.querySelectorAll('.lt-dlg-row'));
          if (!rows.length) return;
          if (btnEl.dataset.playing === '1') {
            stopSeqAll();
            if (typeof stopTts === 'function') stopTts();
            return;
          }
          await unlockSharedTtsAudio();
          stopSeqAll();
          const mySeq = seqRunId;
          activeSeqBtn = btnEl;
          activeSeqContainer = scope;
          btnEl.dataset.playing = '1';
          btnEl.textContent = '⏹ Dừng nghe';

          for (let i = 0; i < rows.length; i++) {
            if (mySeq !== seqRunId) break;
            const row = rows[i];
            const spkBtn = row.querySelector('.lt-spk-btn');
            const zh = row.dataset.zh || '';
            rows.forEach((r) => r.classList.toggle('is-playing', r === row));
            if (spkBtn && zh) {
              const spkPromise = Promise.resolve(speakChinese(zh, spkBtn));
              // shortcut: 15s safety ceiling in case offline speechSynthesis hangs on some Android WebViews
              await Promise.race([spkPromise, new Promise((r) => setTimeout(r, 15000))]);
              if (mySeq !== seqRunId) break;
              await new Promise((r) => setTimeout(r, 280));
            }
          }
          if (mySeq === seqRunId) {
            stopSeqAll();
          }
        }

        const STAR_SVG = '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
        let activeStarredTab = 'vocab'; // 'vocab' | 'theory'
        let activeTheoryFilter = 'all'; // 'all' | 'grammar' | 'dialogue'

        function getStarredMap() {
          const raw = safeGetJson(STORAGE_KEYS.starredTheory, {});
          return raw && typeof raw === 'object' ? raw : {};
        }

        function showTheoryStarToast(msg) {
          const el = dom.starToast || document.getElementById('star-toast');
          if (!el || !msg) return;
          clearTimeout(el.__ltStarTimer);
          el.textContent = msg;
          el.classList.add('show');
          el.__ltStarTimer = setTimeout(() => el.classList.remove('show'), 2200);
        }

        function toggleStar(itemId, lessonTitle) {
          const map = getStarredMap();
          const wasStarred = Boolean(map[itemId]);
          if (wasStarred) {
            delete map[itemId];
          } else {
            map[itemId] = { ts: Date.now(), title: String(lessonTitle || '') };
          }
          safeSetJson(STORAGE_KEYS.starredTheory, map);
          if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
            window.MoyunAccount.scheduleCloudSync();
          }
          showTheoryStarToast(wasStarred ? 'Đã bỏ gắn sao ngữ pháp này' : '★ Đã lưu vào Ôn tập › Ngữ pháp');
          renderStarredTheory();
          return !wasStarred;
        }

        function makeStarBtn(itemId, lessonTitle, label) {
          const map = getStarredMap();
          const starred = Boolean(map[itemId]);
          const b = document.createElement('button');
          b.type = 'button';
          b.className = `btn-star-toggle${starred ? ' is-starred' : ''}`;
          b.setAttribute('aria-pressed', String(starred));
          b.setAttribute('aria-label', label || 'Đánh dấu sao');
          b.title = starred ? 'Bỏ gắn sao' : 'Gắn sao để ôn tập';
          b.innerHTML = STAR_SVG;
          b.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const nowStarred = toggleStar(itemId, lessonTitle);
            b.classList.toggle('is-starred', nowStarred);
            b.setAttribute('aria-pressed', String(nowStarred));
            b.title = nowStarred ? 'Bỏ gắn sao' : 'Gắn sao để ôn tập';
          });
          return b;
        }

        function makeSpkBtn(text) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'icon-circle-btn lt-spk-btn';
          b.setAttribute('aria-label', 'Nghe phát âm');
          b.innerHTML = '<svg class="svg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>';
          b.addEventListener('click', (ev) => {
            ev.stopPropagation();
            stopSeq();
            const pBtn = document.getElementById('btn-lt-play-all');
            if (pBtn) pBtn.dataset.playing = '0';
            speakChinese(text, b);
          });
          return b;
        }

        function syncMarkBtn() {
          if (!markBtn) return;
          const done = Boolean(getDoneMap()[curKey]);
          markBtn.disabled = done;
          markBtn.innerHTML = done
            ? '<span class="bi-nowrap"><span class="zh-main">已掌握</span><span class="vi-sub">Đã hoàn thành (+10 SC)</span></span>'
            : '<span class="bi-nowrap"><span class="zh-main">已理解</span><span class="vi-sub">Đánh dấu đã hiểu (+10 SC)</span></span>';
          if (noteEl) {
            noteEl.textContent = done
              ? 'Bạn đã nhận thưởng +10 SC bài này. Có thể mở xem lại bất cứ lúc nào.'
              : 'Xem ngữ pháp & nghe hội thoại mẫu xong bấm xác nhận để nhận +10 SC.';
          }
        }

        const WBW_KEY = 'moyun_grammar_wbw_v1';
        const TOKENS_URL = './data/lesson-theory-tokens.json?v=20261230-3';
        let wbwEnabled = true;
        try {
          const savedWbw = localStorage.getItem(WBW_KEY);
          if (savedWbw === '0' || savedWbw === 'false') wbwEnabled = false;
        } catch (_) {}

        let lessonTokensData = null;
        let lessonTokensPromise = null;
        let curLv = 1;
        let curNum = 1;

        function loadLessonTokens() {
          if (lessonTokensData) return Promise.resolve(lessonTokensData);
          if (lessonTokensPromise) return lessonTokensPromise;
          lessonTokensPromise = fetch(TOKENS_URL, { cache: 'no-cache' })
            .then((res) => (res.ok ? res.json() : null))
            .then((json) => {
              if (json && typeof json === 'object') lessonTokensData = json;
              return lessonTokensData;
            })
            .catch(() => {
              lessonTokensPromise = null;
              return null;
            });
          return lessonTokensPromise;
        }

        function syncLtWbwBtn() {
          const btn = document.getElementById('btn-lt-wbw-toggle');
          if (!btn) return;
          btn.classList.toggle('is-on', wbwEnabled);
          btn.setAttribute('aria-pressed', wbwEnabled ? 'true' : 'false');
          btn.textContent = wbwEnabled ? 'Phân tích từng từ: Bật' : 'Phân tích từng từ: Tắt';
        }
        syncLtWbwBtn();

        function renderLtTokenBlocksHtml(zhFull, tokens) {
          const src = String(zhFull || '');
          const allowedTypes = { subj: 1, verb: 1, noun: 1, adj: 1, mod: 1, key: 1, time: 1, aux: 1 };
          const punctRe = /[，。？！、；：“”（）—'’",.?!:\s]/;
          let cursor = 0;
          const parts = [];
          for (let i = 0; i < tokens.length; i++) {
            const t = tokens[i];
            if (!t || !t.zh) continue;
            const pos = src.indexOf(t.zh, cursor);
            if (pos > cursor) {
              const gap = src.slice(cursor, pos).trim();
              if (gap) parts.push(`<span class="grammar-tok-punct" aria-hidden="true">${escapeHtml(gap)}</span>`);
            }
            const tType = allowedTypes[t.type] ? t.type : 'aux';
            parts.push(
              `<button type="button" class="grammar-tok is-${tType}" data-tts="${escapeHtml(t.zh)}" title="Bấm để nghe: ${escapeHtml(t.zh)} (${escapeHtml(t.py || '')})">` +
                `<span class="grammar-tok-zh">${escapeHtml(t.zh)}</span>` +
                `<span class="grammar-tok-py">${escapeHtml(t.py || '')}</span>` +
                `<span class="grammar-tok-vi">${escapeHtml(t.vi || '')}</span>` +
                `<span class="grammar-tok-role">${escapeHtml(t.role || '')}</span>` +
              `</button>`
            );
            if (pos !== -1) cursor = pos + t.zh.length;
          }
          if (cursor < src.length) {
            const tail = src.slice(cursor).trim();
            if (tail && punctRe.test(tail)) {
              parts.push(`<span class="grammar-tok-punct" aria-hidden="true">${escapeHtml(tail)}</span>`);
            }
          }
          return parts.join('');
        }

        function renderCurrentLesson(preserveScroll) {
          const rec = DATA[curKey];
          if (!rec || !bodyEl) return;
          const prevScroll = preserveScroll ? bodyEl.scrollTop : 0;
          const tokRec = lessonTokensData && lessonTokensData[curKey] ? lessonTokensData[curKey] : null;
          stopSeq();
          bodyEl.innerHTML = '';

          // Section 1: Grammar Points
          const gSec = document.createElement('div');
          const gHead = document.createElement('div');
          gHead.className = 'lt-sec-head';
          gHead.innerHTML = '<h3 class="modal-sec-title" style="margin:0;"><span class="zh-main">语法要点</span><span class="vi-sub">Lý thuyết Ngữ pháp</span></h3>';
          gSec.appendChild(gHead);

          const gWrap = document.createElement('div');
          gWrap.style.display = 'flex';
          gWrap.style.flexDirection = 'column';
          gWrap.style.gap = '10px';

          rec.g.forEach((gp, idx) => {
            const card = document.createElement('div');
            card.className = 'lt-grammar-card';

            const gh = document.createElement('div');
            gh.className = 'lt-g-head';
            const h = document.createElement('h4');
            h.className = 'lt-g-title';
            h.textContent = `${idx + 1}. ${gp.t}`;
            gh.appendChild(h);
            gh.appendChild(makeStarBtn(`g:${curLv}:${curNum}:${idx}`, curTitle, `Gắn sao ngữ pháp ${gp.t}`));
            card.appendChild(gh);

            const pat = document.createElement('div');
            pat.className = 'lt-g-pattern';
            pat.textContent = gp.p;
            card.appendChild(pat);

            const note = document.createElement('p');
            note.className = 'lt-g-note';
            note.textContent = gp.n;
            card.appendChild(note);

            const exList = document.createElement('div');
            exList.className = 'lt-ex-list';
            gp.e.forEach(([zh, py, vi], exIdx) => {
              const toks = tokRec && tokRec.g && tokRec.g[idx] && Array.isArray(tokRec.g[idx][exIdx]) ? tokRec.g[idx][exIdx] : null;
              const row = document.createElement('div');
              if (wbwEnabled && toks && toks.length) {
                row.className = 'lt-ex-row is-wbw';
                const top = document.createElement('div');
                top.className = 'grammar-ex-top-row';
                const tokRow = document.createElement('div');
                tokRow.className = 'grammar-tok-row';
                tokRow.innerHTML = renderLtTokenBlocksHtml(zh, toks);
                top.appendChild(tokRow);
                top.appendChild(makeSpkBtn(zh));
                row.appendChild(top);
                const nat = document.createElement('div');
                nat.className = 'grammar-ex-natural';
                nat.innerHTML = `<span class="grammar-natural-lbl">→ Dịch tự nhiên:</span> ${escapeHtml(vi)}`;
                row.appendChild(nat);
              } else {
                row.className = 'lt-ex-row';
                const main = document.createElement('div');
                main.className = 'lt-line-main';
                main.innerHTML = `<span class="lt-zh">${escapeHtml(zh)}</span><span class="lt-py">${escapeHtml(py)}</span><span class="lt-vi">${escapeHtml(vi)}</span>`;
                row.appendChild(main);
                row.appendChild(makeSpkBtn(zh));
              }
              exList.appendChild(row);
            });
            card.appendChild(exList);
            gWrap.appendChild(card);
          });
          gSec.appendChild(gWrap);
          bodyEl.appendChild(gSec);

          // Section 2: Sample Dialogue
          const dSec = document.createElement('div');
          const dHead = document.createElement('div');
          dHead.className = 'lt-sec-head';
          dHead.innerHTML = '<h3 class="modal-sec-title" style="margin:0;"><span class="zh-main">情景对话</span><span class="vi-sub">Hội thoại mẫu</span></h3>';
          const dAct = document.createElement('div');
          dAct.className = 'lt-sec-actions';
          const playAllBtn = document.createElement('button');
          playAllBtn.type = 'button';
          playAllBtn.id = 'btn-lt-play-all';
          playAllBtn.className = 'rm-theory-btn';
          playAllBtn.textContent = '▶ Nghe cả đoạn';
          playAllBtn.addEventListener('click', () => playDialogueSeq(playAllBtn, dList));
          dAct.appendChild(playAllBtn);
          dHead.appendChild(dAct);
          dSec.appendChild(dHead);

          const dList = document.createElement('div');
          dList.className = 'lt-dlg-list';
          rec.d.forEach(([spk, zh, py, vi], dlIdx) => {
            const toks = tokRec && tokRec.d && Array.isArray(tokRec.d[dlIdx]) ? tokRec.d[dlIdx] : null;
            const row = document.createElement('div');
            row.dataset.zh = zh;

            const spkEl = document.createElement('span');
            spkEl.className = `lt-spk${spk === 'B' ? ' spk-b' : ''}`;
            spkEl.textContent = spk;

            if (wbwEnabled && toks && toks.length) {
              row.className = 'lt-dlg-row is-wbw';
              const wbwMain = document.createElement('div');
              wbwMain.className = 'lt-dlg-wbw-main';
              const top = document.createElement('div');
              top.className = 'grammar-ex-top-row';
              const tokRow = document.createElement('div');
              tokRow.className = 'grammar-tok-row';
              tokRow.innerHTML = renderLtTokenBlocksHtml(zh, toks);
              top.appendChild(tokRow);
              top.appendChild(makeSpkBtn(zh));
              wbwMain.appendChild(top);
              const nat = document.createElement('div');
              nat.className = 'grammar-ex-natural';
              nat.innerHTML = `<span class="grammar-natural-lbl">→ Dịch tự nhiên:</span> ${escapeHtml(vi)}`;
              wbwMain.appendChild(nat);
              row.appendChild(spkEl);
              row.appendChild(wbwMain);
            } else {
              row.className = 'lt-dlg-row';
              const main = document.createElement('div');
              main.className = 'lt-line-main';
              main.innerHTML = `<span class="lt-zh">${escapeHtml(zh)}</span><span class="lt-py">${escapeHtml(py)}</span><span class="lt-vi">${escapeHtml(vi)}</span>`;
              row.appendChild(spkEl);
              row.appendChild(main);
              row.appendChild(makeSpkBtn(zh));
            }
            dList.appendChild(row);
          });
          dSec.appendChild(dList);
          bodyEl.appendChild(dSec);

          syncMarkBtn();
          bodyEl.scrollTop = prevScroll;
        }

        function open(lv, num, topicTitle) {
          const k = keyOf(lv, num);
          const rec = DATA[k];
          if (!rec || !modal || !bodyEl) return;
          curKey = k;
          curLv = lv;
          curNum = num;
          curTitle = topicTitle || `Bài ${num}`;

          if (titleEl) {
            titleEl.innerHTML = `<span class="zh-main">HSK ${lv}</span><span class="vi-sub">${escapeHtml(curTitle)}</span>`;
          }

          syncLtWbwBtn();
          renderCurrentLesson(false);
          modal.classList.add('open');
          modal.setAttribute('aria-hidden', 'false');

          if (!lessonTokensData) {
            loadLessonTokens().then(() => {
              if (modal && modal.classList.contains('open') && curKey === k) {
                renderCurrentLesson(true);
              }
            });
          }
        }

        function close() {
          stopSeq();
          if (modal) {
            modal.classList.remove('open');
            modal.setAttribute('aria-hidden', 'true');
          }
        }

        // Prefetch immediately so modal opens instantaneously with 4-layer word-by-word cards
        loadLessonTokens();

        window.addEventListener('moyun:wbw-changed', (ev) => {
          const nextVal = ev && ev.detail && typeof ev.detail.enabled === 'boolean'
            ? ev.detail.enabled
            : (localStorage.getItem(WBW_KEY) !== '0');
          if (nextVal === wbwEnabled) return;
          wbwEnabled = nextVal;
          syncLtWbwBtn();
          if (modal && modal.classList.contains('open') && curKey) {
            renderCurrentLesson(true);
          }
        });

        if (closeBtn) closeBtn.addEventListener('click', close);
        if (modal) {
          modal.addEventListener('click', (ev) => {
            if (ev.target === modal) {
              close();
              return;
            }
            const toggleBtn = ev.target && ev.target.closest ? ev.target.closest('#btn-lt-wbw-toggle') : null;
            if (toggleBtn) {
              wbwEnabled = !wbwEnabled;
              try { localStorage.setItem(WBW_KEY, wbwEnabled ? '1' : '0'); } catch (_) {}
              syncLtWbwBtn();
              if (curKey) renderCurrentLesson(true);
              try {
                window.dispatchEvent(new CustomEvent('moyun:wbw-changed', { detail: { enabled: wbwEnabled } }));
              } catch (_) {}
              return;
            }
            const tokBtn = ev.target && ev.target.closest ? ev.target.closest('.grammar-tok') : null;
            if (tokBtn) {
              tokBtn.classList.remove('is-tok-pop');
              void tokBtn.offsetWidth;
              tokBtn.classList.add('is-tok-pop');
              if (tokBtn.__tokTimer) clearTimeout(tokBtn.__tokTimer);
              tokBtn.__tokTimer = setTimeout(() => tokBtn.classList.remove('is-tok-pop'), 240);
              stopSeq();
              const pBtn = document.getElementById('btn-lt-play-all');
              if (pBtn) pBtn.dataset.playing = '0';
              if (tokBtn.dataset.tts) speakChinese(tokBtn.dataset.tts, tokBtn);
            }
          });
        }
        if (markBtn) {
          markBtn.addEventListener('click', () => {
            if (!curKey) return;
            const doneMap = getDoneMap();
            if (doneMap[curKey]) return;
            doneMap[curKey] = Date.now();
            safeSetJson(STORAGE_KEYS.lessonTheoryDone, doneMap);
            if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) window.MoyunAccount.scheduleCloudSync();
            if (typeof UserProfile !== 'undefined' && UserProfile.awardCredits) {
              UserProfile.awardCredits(10);
            }
            syncMarkBtn();
            if (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.refresh) {
              RoadmapEngine.refresh();
            }
          });
        }
        document.addEventListener('keydown', (ev) => {
          if (ev.key === 'Escape' && modal && modal.classList.contains('open')) close();
        });

        function getStarredEntries() {
          const map = getStarredMap();
          const list = [];
          Object.entries(map).forEach(([id, meta]) => {
            const parts = String(id).split(':');
            const kind = parts[0];
            const lv = Number(parts[1]);
            const num = Number(parts[2]);
            const rec = DATA[`${lv}:${num}`];
            if (!rec) return;
            const ts = Number(meta && meta.ts) || 0;
            const lessonTitle = (meta && meta.title) || `Bài ${num}`;
            if (kind === 'g') {
              const gIdx = Number(parts[3]);
              const gp = rec.g && rec.g[gIdx];
              if (gp) list.push({ id, kind: 'grammar', lv, num, gIdx, lessonTitle, gp, ts });
            }
          });
          list.sort((a, b) => (b.ts - a.ts) || (a.lv - b.lv) || (a.num - b.num));
          return list;
        }

        function setStarredSubtab(tab) {
          activeStarredTab = tab === 'theory' ? 'theory' : 'vocab';
          const isTheory = activeStarredTab === 'theory';
          const subtabs = document.getElementById('starred-subtabs');
          if (subtabs) {
            subtabs.querySelectorAll('.starred-subtab-btn').forEach((btn) => {
              const act = btn.dataset.starTab === activeStarredTab;
              btn.classList.toggle('active', act);
              btn.setAttribute('aria-selected', String(act));
            });
          }
          const vActions = document.getElementById('starred-vocab-actions');
          const vControls = document.getElementById('starred-vocab-controls');
          const vPickbar = document.getElementById('starred-fg-pickbar');
          const vGrid = document.getElementById('starred-grid');
          const tControls = document.getElementById('starred-theory-controls');
          const tGrid = document.getElementById('starred-theory-grid');
          if (vActions) vActions.classList.toggle('hidden', isTheory);
          if (vControls) vControls.classList.toggle('hidden', isTheory);
          if (vPickbar) vPickbar.classList.toggle('hidden', isTheory);
          if (vGrid) vGrid.classList.toggle('hidden', isTheory);
          if (tControls) tControls.classList.toggle('hidden', !isTheory);
          if (tGrid) tGrid.classList.toggle('hidden', !isTheory);
          if (isTheory) renderStarredTheory();
        }

        function renderStarredTheory() {
          const allEntries = getStarredEntries();
          const cntEl = document.getElementById('starred-tab-theory-cnt');
          if (cntEl) cntEl.textContent = String(allEntries.length);

          const filterGroup = document.getElementById('starred-theory-filter-group');
          if (filterGroup) {
            filterGroup.querySelectorAll('[data-st-filter]').forEach((btn) => {
              const act = btn.dataset.stFilter === activeTheoryFilter;
              btn.classList.toggle('active', act);
              btn.setAttribute('aria-selected', String(act));
            });
          }

          const grid = document.getElementById('starred-theory-grid');
          if (!grid) return;

          const items = allEntries.filter((it) => activeTheoryFilter === 'all' || it.kind === activeTheoryFilter);
          grid.innerHTML = '';

          if (items.length === 0) {
            const box = document.createElement('div');
            box.className = 'starred-empty-box';
            box.innerHTML =
              '<div class="starred-empty-ico" aria-hidden="true">★</div>' +
              '<div class="starred-empty-title">Chưa có Ngữ pháp nào được gắn sao</div>' +
              '<div class="starred-empty-desc">Mở nút <strong>📖 Ngữ pháp &amp; Hội thoại</strong> trong từng bài ở <strong>Lộ trình</strong>, bấm biểu tượng <strong>★</strong> ở điểm ngữ pháp bạn muốn lưu để ôn lại tại đây.</div>';
            grid.appendChild(box);
            return;
          }

          const frag = document.createDocumentFragment();
          items.forEach((it) => {
            const card = document.createElement('article');
            card.className = 'starred-theory-card';

            const head = document.createElement('div');
            head.className = 'starred-theory-card-head';

            const meta = document.createElement('div');
            meta.className = 'starred-theory-meta';
            const hskBadge = document.createElement('span');
            hskBadge.className = `hsk-badge lv-${Math.min(3, Math.max(1, it.lv))}`;
            hskBadge.textContent = `HSK ${it.lv} · Bài ${String(it.num).padStart(2, '0')}`;
            const kindBadge = document.createElement('span');
            kindBadge.className = 'starred-pass-badge';
            kindBadge.textContent = it.kind === 'grammar' ? 'Ngữ pháp' : 'Hội thoại';
            meta.appendChild(hskBadge);
            meta.appendChild(kindBadge);

            head.appendChild(meta);
            head.appendChild(makeStarBtn(it.id, it.lessonTitle, 'Bỏ gắn sao'));
            card.appendChild(head);

            let dlgListEl = null;
            if (it.kind === 'grammar') {
              const title = document.createElement('h4');
              title.className = 'lt-g-title';
              title.textContent = it.gp.t;
              card.appendChild(title);

              const pat = document.createElement('div');
              pat.className = 'lt-g-pattern';
              pat.textContent = it.gp.p;
              card.appendChild(pat);

              const note = document.createElement('p');
              note.className = 'lt-g-note';
              note.textContent = it.gp.n;
              card.appendChild(note);

              const exList = document.createElement('div');
              exList.className = 'lt-ex-list';
              it.gp.e.forEach(([zh, py, vi]) => {
                const row = document.createElement('div');
                row.className = 'lt-ex-row';
                const main = document.createElement('div');
                main.className = 'lt-line-main';
                main.innerHTML = `<span class="lt-zh">${zh}</span><span class="lt-py">${py}</span><span class="lt-vi">${vi}</span>`;
                row.appendChild(main);
                row.appendChild(makeSpkBtn(zh));
                exList.appendChild(row);
              });
              card.appendChild(exList);
            } else {
              const title = document.createElement('h4');
              title.className = 'lt-g-title';
              title.textContent = it.lessonTitle;
              card.appendChild(title);

              dlgListEl = document.createElement('div');
              dlgListEl.className = 'lt-dlg-list';
              it.lines.forEach(([spk, zh, py, vi]) => {
                const row = document.createElement('div');
                row.className = 'lt-dlg-row';
                row.dataset.zh = zh;
                const spkEl = document.createElement('span');
                spkEl.className = `lt-spk${spk === 'B' ? ' spk-b' : ''}`;
                spkEl.textContent = spk;
                const main = document.createElement('div');
                main.className = 'lt-line-main';
                main.innerHTML = `<span class="lt-zh">${zh}</span><span class="lt-py">${py}</span><span class="lt-vi">${vi}</span>`;
                row.appendChild(spkEl);
                row.appendChild(main);
                row.appendChild(makeSpkBtn(zh));
                dlgListEl.appendChild(row);
              });
              card.appendChild(dlgListEl);
            }

            const foot = document.createElement('div');
            foot.className = 'starred-theory-foot';

            if (it.kind === 'dialogue' && dlgListEl) {
              const playBtn = document.createElement('button');
              playBtn.type = 'button';
              playBtn.className = 'rm-theory-btn';
              playBtn.textContent = '▶ Nghe cả đoạn';
              playBtn.addEventListener('click', () => playDialogueSeq(playBtn, dlgListEl));
              foot.appendChild(playBtn);
            } else {
              const lbl = document.createElement('span');
              lbl.style.fontSize = '0.76rem';
              lbl.style.color = '#5a5d84';
              lbl.textContent = it.lessonTitle;
              foot.appendChild(lbl);
            }

            const openBtn = document.createElement('button');
            openBtn.type = 'button';
            openBtn.className = 'btn btn-secondary starred-practice-one-btn';
            openBtn.textContent = 'Mở cả bài';
            openBtn.addEventListener('click', () => open(it.lv, it.num, it.lessonTitle));
            foot.appendChild(openBtn);

            card.appendChild(foot);
            frag.appendChild(card);
          });
          grid.appendChild(frag);
        }

        // Wire 2-tab switcher & theory filter inside #starred-panel
        const subtabsEl = document.getElementById('starred-subtabs');
        if (subtabsEl) {
          subtabsEl.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('.starred-subtab-btn') : null;
            if (!btn) return;
            setStarredSubtab(btn.dataset.starTab);
          });
        }
        const stFilterEl = document.getElementById('starred-theory-filter-group');
        if (stFilterEl) {
          stFilterEl.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('[data-st-filter]') : null;
            if (!btn) return;
            activeTheoryFilter = btn.dataset.stFilter || 'all';
            renderStarredTheory();
          });
        }
        renderStarredTheory();

        return { has, isDone, open, close, renderStarredTheory, setStarredSubtab };
      })();

      const RoadmapEngine = (() => {
        const STAGE_SIZE = 8; // max words per balanced stage (5-8 words)
        let toastTimer = null;
        let hasRenderedOverview = false;
        let overviewDirty = true;
        let lastOverviewKey = '';
        let hasRenderedDetail = false;
        let detailDirty = true;
        let lastDetailKey = '';

        function stripSearchText(str) {
          return String(str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'd')
            .toLowerCase()
            .trim();
        }

        function getLevelWords(lv = state.roadmapLevel) {
          return state.roadmapWordsByLevel[lv] || [];
        }

        // Build topic-grouped structure (preserving JSON key order; fallback to sequential 10-word stages if no topic)
        function getTopicStructureForLevel(lv = state.roadmapLevel) {
          const words = getLevelWords(lv);
          if (words.length === 0) return { hasTopics: false, groups: [], stages: [], wordToStageIdx: new Map() };

          const hasTopics = words.some((w) => w.topic && w.topic.length > 0);
          const groupMap = new Map();
          const groupOrder = [];

          if (hasTopics) {
            for (let i = 0; i < words.length; i++) {
              const item = words[i];
              const tName = item.topic || 'Từ vựng tổng hợp';
              if (!groupMap.has(tName)) {
                groupMap.set(tName, []);
                groupOrder.push(tName);
              }
              groupMap.get(tName).push(item);
            }
          } else {
            const fallbackName = `Lộ trình HSK ${lv}`;
            groupMap.set(fallbackName, words.slice());
            groupOrder.push(fallbackName);
          }

          const groups = [];
          const stages = [];
          const wordToStageIdx = new Map();

          groupOrder.forEach((topicName, gIdx) => {
            const tWords = groupMap.get(topicName);
            const topicStages = [];
            const localTotal = Math.max(1, Math.ceil(tWords.length / STAGE_SIZE));
            const baseSize = Math.floor(tWords.length / localTotal);
            const extraCount = tWords.length % localTotal;
            let cursor = 0;
            for (let sIdx = 0; sIdx < localTotal; sIdx++) {
              const sz = baseSize + (sIdx < extraCount ? 1 : 0);
              const slice = tWords.slice(cursor, cursor + sz);
              cursor += sz;
              const globalIdx = stages.length;
              const stageObj = {
                globalIdx,
                localNum: topicStages.length + 1,
                localTotal,
                topicIndex: gIdx + 1,
                topicName,
                words: slice,
              };
              stages.push(stageObj);
              topicStages.push(stageObj);
              slice.forEach((w) => {
                if (!wordToStageIdx.has(w.word)) wordToStageIdx.set(w.word, globalIdx);
              });
            }
            groups.push({
              topicIndex: gIdx + 1,
              topicName,
              words: tWords,
              stages: topicStages,
            });
          });

          return { hasTopics, groups, stages, wordToStageIdx };
        }

        function getStagesForLevel(lv = state.roadmapLevel) {
          return getTopicStructureForLevel(lv).stages;
        }

        function isStageCleared(lv, stageIdx) {
          const stages = getStagesForLevel(lv);
          const stageObj = stages[stageIdx];
          if (!stageObj || !stageObj.words || stageObj.words.length === 0) return false;
          return stageObj.words.every((w) => getWordPracticeCount(w.word) >= 1);
        }

        const HSK_LEVEL_REWARDS = { 1: 9999, 2: 6666, 3: 13579 };

        function getLessonReward(stageCount) {
          if (stageCount === 4) return 120;
          if (stageCount === 2) return 60;
          return 90;
        }

        function canAwardMilestonesNow() {
          // Test accounts force getWordPracticeCount >= 1; active duels block awardCredits
          if (state.userProfile && state.userProfile.isTestAccount) return false;
          if (typeof DuelEngine !== 'undefined' && ((DuelEngine.isPlaying && DuelEngine.isPlaying()) || (DuelEngine.isActive && DuelEngine.isActive()))) return false;
          return true;
        }

        function getMilestones() {
          const raw = safeGetJson(STORAGE_KEYS.roadmapMilestones, null);
          return {
            stages: raw && raw.stages && typeof raw.stages === 'object' ? raw.stages : {},
            lessons: raw && raw.lessons && typeof raw.lessons === 'object' ? raw.lessons : {},
            levels: raw && raw.levels && typeof raw.levels === 'object' ? raw.levels : {},
          };
        }

        function checkFullLevelMilestone(lv, ms) {
          // Full-level SC rewards (9999 / 6666 / 13579) now require passing the HSK Final Exam (>= 80%).
          // Legacy claimed rewards stored in ms.levels are preserved untouched.
          return false;
        }

        function claimLevelReward(lv) {
          const lvNum = Number(lv);
          const lvReward = HSK_LEVEL_REWARDS[lvNum];
          if (!lvReward) return { ok: false, reason: 'invalid_level' };
          if (!canAwardMilestonesNow()) {
            showToast('Không thể nhận thưởng khi đang dùng tài khoản test hoặc đang đấu 1v1.');
            return { ok: false, reason: 'blocked' };
          }
          const ms = getMilestones();
          const levelKey = String(lvNum);
          if (ms.levels[levelKey]) return { ok: false, reason: 'already_claimed' };
          const passed = Boolean(window.MoyunHskExam && typeof window.MoyunHskExam.isPassed === 'function' && window.MoyunHskExam.isPassed(lvNum));
          if (!passed) {
            showToast(`Cần vượt qua Kỳ Thi Tổng Kết HSK ${lvNum} (≥ 80%) để mở khóa thưởng.`);
            return { ok: false, reason: 'exam_not_passed' };
          }
          ms.levels[levelKey] = Date.now();
          safeSetJson(STORAGE_KEYS.roadmapMilestones, ms);
          if (typeof UserProfile !== 'undefined' && UserProfile.awardCredits) {
            UserProfile.awardCredits(lvReward, { skipGolden: true });
          }
          if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
            window.MoyunAccount.scheduleCloudSync();
          }
          if (typeof LiveLeaderboard !== 'undefined' && LiveLeaderboard.syncProfile) {
            LiveLeaderboard.syncProfile();
          }
          showToast(`Hoàn thành Kỳ Thi HSK ${lvNum} · Nhận thưởng +${lvReward.toLocaleString('vi-VN')} SC!`);
          overviewDirty = true;
          refresh(false);
          return { ok: true, reward: lvReward };
        }

        function resetLevelMilestonesForDev() {
          if (!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev())) return false;
          const ms = getMilestones();
          ms.levels = {};
          safeSetJson(STORAGE_KEYS.roadmapMilestones, ms);
          if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
            window.MoyunAccount.scheduleCloudSync();
          }
          overviewDirty = true;
          refresh(false);
          return true;
        }

        function checkAndAwardMilestones(word, levelHint) {
          if (!canAwardMilestonesNow()) return;
          const lv = Number(levelHint || state.roadmapLevel || 1);
          if (lv < 1 || lv > 3) return;
          const { hasTopics, groups, stages, wordToStageIdx } = getTopicStructureForLevel(lv);
          const sIdx = wordToStageIdx.get(word);
          const st = sIdx !== undefined ? stages[sIdx] : null;

          const ms = getMilestones();
          let changed = false;

          if (st && st.words.length) {
            const stageKey = `${lv}:${st.topicIndex}:${st.localNum}`;
            if (!ms.stages[stageKey] && st.words.every((w) => getWordPracticeCount(w.word) >= 1)) {
              ms.stages[stageKey] = Date.now();
              changed = true;
              if (typeof UserProfile !== 'undefined' && UserProfile.awardCredits) {
                UserProfile.awardCredits(20);
              }
              showToast(`Thông quan Ải ${st.localNum}/${st.localTotal} · Thưởng +20 SC!`);
            }

            if (hasTopics) {
              const grp = groups[st.topicIndex - 1];
              const lessonKey = `${lv}:${st.topicIndex}`;
              if (grp && grp.words.length && !ms.lessons[lessonKey] && grp.words.every((w) => getWordPracticeCount(w.word) >= 1)) {
                ms.lessons[lessonKey] = Date.now();
                changed = true;
                const lessonReward = getLessonReward(grp.stages.length);
                if (typeof UserProfile !== 'undefined' && UserProfile.awardCredits) {
                  UserProfile.awardCredits(lessonReward, { skipGolden: true });
                }
                const lm = String(grp.topicName || '').match(/^Bài\s*(\d+)/i);
                const lTag = lm ? `Bài ${String(lm[1]).padStart(2, '0')}` : `Chủ đề ${st.topicIndex}`;
                showToast(`Hoàn thành ${lTag} (HSK ${lv}) · Thưởng +${lessonReward} SC!`);
              }
            }
          }

          if (checkFullLevelMilestone(lv, ms)) changed = true;

          if (changed) {
            safeSetJson(STORAGE_KEYS.roadmapMilestones, ms);
            if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) window.MoyunAccount.scheduleCloudSync();
          }
        }

        function showToast(msg) {
          if (!dom.roadmapToast) return;
          clearTimeout(toastTimer);
          dom.roadmapToast.textContent = msg;
          dom.roadmapToast.classList.remove('hidden');
          toastTimer = setTimeout(() => {
            dom.roadmapToast.classList.add('hidden');
          }, 3400);
        }

        function findWordStageIdx(word, lv = state.roadmapLevel) {
          const { wordToStageIdx } = getTopicStructureForLevel(lv);
          return wordToStageIdx.has(word) ? wordToStageIdx.get(word) : null;
        }

        function isCurrentDetailStageCleared() {
          return state.roadmapStageIdx !== null && isStageCleared(state.roadmapLevel, state.roadmapStageIdx);
        }

        function syncPracticeModeUI() {
          const unlocked = isCurrentDetailStageCleared();
          const mode = unlocked && state.rmPracticeMode === 'typing' ? 'typing' : 'write';
          dom.practiceModeBtns.forEach((btn) => {
            const isTypeBtn = btn.dataset.pmBtn === 'typing';
            const locked = isTypeBtn && !unlocked;
            const active = btn.dataset.pmBtn === mode;
            btn.classList.toggle('active', active);
            btn.classList.toggle('is-locked', locked);
            btn.setAttribute('aria-pressed', String(active));
            btn.setAttribute('aria-disabled', String(locked));
            btn.title = locked ? 'Hoàn thành viết hết ải này để mở khóa Gõ phím' : '';
          });
        }

        function setPracticeMode(nextMode, persist = true) {
          if (nextMode === 'typing' && !isCurrentDetailStageCleared()) {
            if (typeof showStarToast === 'function') {
              showStarToast('Hoàn thành viết hết ải này để mở khóa Gõ phím!');
            }
            syncPracticeModeUI();
            return;
          }
          state.rmPracticeMode = nextMode === 'typing' ? 'typing' : 'write';
          if (persist) {
            try {
              localStorage.setItem(STORAGE_KEYS.rmPracticeMode, state.rmPracticeMode);
            } catch (_) {}
          }
          syncPracticeModeUI();
          if (state.mode === 'roadmap') {
            if (state.roadmapStageIdx !== null) renderStageDetail(false, false);
            else renderSearchResults();
          }
        }

        function loadSavedPracticeMode() {
          try {
            const saved = localStorage.getItem(STORAGE_KEYS.rmPracticeMode);
            if (saved === 'typing' || saved === 'write') {
              state.rmPracticeMode = saved;
            }
          } catch (_) {}
          syncPracticeModeUI();
        }

        function createWordCardEl(item, options = {}) {
          const { showSelect = true, stageBadgeText = '', onPracticeSingle = null, canType = false } = options;
          const count = getWordPracticeCount(item.word);
          const selected = showSelect && state.roadmapSelectedWords.has(item.word);

          const card = document.createElement('div');
          card.className = `rm-word-card reveal-box${count >= 1 ? ' practiced' : ''}${selected ? ' selected' : ''}`;
          card.dataset.word = item.word;
          card.setAttribute('role', 'button');
          card.setAttribute('tabindex', '0');

          const top = document.createElement('div');
          top.className = 'rm-word-top';

          const hanzi = document.createElement('span');
          hanzi.className = 'rm-word-hanzi';
          hanzi.textContent = item.word;
          top.appendChild(hanzi);

          const topRight = document.createElement('div');
          topRight.className = 'rm-word-top-right';

          if (count >= 1) {
            const badge = document.createElement('span');
            badge.className = 'rm-count-badge';
            badge.textContent = `×${count}`;
            badge.title = `Đã luyện ${count} lượt`;
            topRight.appendChild(badge);
          }

          const starredNow = typeof isStarred === 'function' && isStarred(item.word);
          const starBtn = document.createElement('button');
          starBtn.type = 'button';
          starBtn.className = `btn-star-toggle${starredNow ? ' is-starred' : ''}`;
          starBtn.dataset.starWord = item.word;
          starBtn.dataset.starPinyin = item.pinyin || '';
          starBtn.dataset.starMeaning = item.vi || item.en || '';
          starBtn.dataset.starLevel = String(item.level || state.roadmapLevel || 1);
          starBtn.title = starredNow ? 'Bỏ gắn sao từ này' : 'Gắn sao từ này để ôn lại';
          starBtn.setAttribute('aria-label', `Gắn sao ${item.word}`);
          starBtn.setAttribute('aria-pressed', String(starredNow));
          starBtn.innerHTML =
            '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>';
          topRight.appendChild(starBtn);

          const ttsBtn = document.createElement('button');
          ttsBtn.type = 'button';
          ttsBtn.className = 'rm-mini-icon-btn tts-btn';
          ttsBtn.title = 'Nghe phát âm';
          ttsBtn.setAttribute('aria-label', `Nghe phát âm ${item.word}`);
          ttsBtn.innerHTML =
            '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>';
          ttsBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            speakChinese(item.word, ttsBtn);
          });
          topRight.appendChild(ttsBtn);

          if (showSelect) {
            const selBtn = document.createElement('button');
            selBtn.type = 'button';
            selBtn.className = 'rm-select-btn';
            selBtn.title = selected ? 'Bỏ chọn từ này' : 'Chọn từ này để luyện';
            selBtn.setAttribute('aria-label', `Chọn từ ${item.word}`);
            selBtn.setAttribute('aria-pressed', String(selected));
            selBtn.innerHTML =
              '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>';
            selBtn.addEventListener('click', (ev) => {
              ev.stopPropagation();
              if (state.roadmapSelectedWords.has(item.word)) state.roadmapSelectedWords.delete(item.word);
              else state.roadmapSelectedWords.add(item.word);
              renderStageDetail(false);
            });
            topRight.appendChild(selBtn);
          }

          top.appendChild(topRight);
          card.appendChild(top);

          const py = document.createElement('div');
          py.className = 'rm-word-pinyin';
          py.textContent = item.pinyin;
          card.appendChild(py);

          const vi = document.createElement('div');
          vi.className = 'rm-word-vi';
          vi.textContent = item.vi || item.en || 'Đang tải nghĩa…';
          card.appendChild(vi);

          if (item.parts) {
            const partsEl = document.createElement('div');
            partsEl.className = 'rm-word-parts';
            partsEl.textContent = item.parts;
            card.appendChild(partsEl);
          }

          if (stageBadgeText || onPracticeSingle) {
            const foot = document.createElement('div');
            foot.className = 'rm-word-search-foot';
            const tag = document.createElement('span');
            tag.className = 'rm-stage-tag';
            tag.textContent = stageBadgeText;
            foot.appendChild(tag);

            if (onPracticeSingle) {
              const pBtn = document.createElement('button');
              pBtn.type = 'button';
              pBtn.className = 'btn btn-secondary';
              pBtn.style.padding = '4px 10px';
              pBtn.style.fontSize = '0.78rem';
              const isTyping = canType && state.rmPracticeMode === 'typing';
              pBtn.appendChild(makeBilingualFragment(isTyping ? '打字' : '练写', isTyping ? 'Gõ phím' : 'Viết'));
              pBtn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                onPracticeSingle(item);
              });
              foot.appendChild(pBtn);
            }
            card.appendChild(foot);
          }

          const openPop = () => {
            openWordPopover(item.word, card, showSelect ? 'roadmap-stage' : 'roadmap-search', item);
          };
          card.addEventListener('click', openPop);
          card.addEventListener('keydown', (ev) => {
            if (ev.key === 'Enter' || ev.key === ' ') {
              ev.preventDefault();
              openPop();
            }
          });

          return card;
        }

        function renderSearchResults() {
          const rawQ = (state.roadmapSearchQuery || '').trim();
          const normQ = stripSearchText(rawQ);
          if (dom.btnRoadmapSearchClear) {
            dom.btnRoadmapSearchClear.classList.toggle('hidden', rawQ.length === 0);
          }
          if (!normQ) {
            dom.roadmapSearchResults.classList.add('hidden');
            dom.roadmapSearchGrid.innerHTML = '';
            return;
          }

          const words = getLevelWords(state.roadmapLevel);
          const { stages, wordToStageIdx } = getTopicStructureForLevel(state.roadmapLevel);
          const normCompact = normQ.replace(/\s+/g, '');
          const matches = [];
          for (let i = 0; i < words.length; i++) {
            const item = words[i];
            if (
              item.word.includes(rawQ) ||
              item.pyPlain.includes(normCompact) ||
              item.pySpaced.includes(normQ) ||
              item.viPlain.includes(normQ)
            ) {
              const stIdx = wordToStageIdx.has(item.word) ? wordToStageIdx.get(item.word) : Math.floor(i / STAGE_SIZE);
              matches.push({ item, stageIdx: stIdx, stageObj: stages[stIdx] });
              if (matches.length >= 30) break;
            }
          }

          dom.roadmapSearchResults.classList.remove('hidden');
          dom.roadmapSearchGrid.innerHTML = '';

          if (matches.length === 0) {
            dom.roadmapSearchMeta.textContent = `Không tìm thấy từ nào khớp "${rawQ}" trong HSK ${state.roadmapLevel}.`;
            return;
          }

          dom.roadmapSearchMeta.textContent = `Tìm thấy ${matches.length}${matches.length >= 30 ? '+' : ''} từ khớp trong HSK ${state.roadmapLevel}:`;
          const frag = document.createDocumentFragment();
          matches.forEach(({ item, stageIdx, stageObj }) => {
            const stLabel = stageObj
              ? `Ải ${stageObj.localNum}/${stageObj.localTotal} · ${stageObj.topicName}`
              : `第 ${String(stageIdx + 1).padStart(2, '0')} 关`;
            const stageCleared = stageIdx !== null && isStageCleared(state.roadmapLevel, stageIdx);
            frag.appendChild(
              createWordCardEl(item, {
                showSelect: false,
                stageBadgeText: stLabel,
                canType: stageCleared,
                onPracticeSingle: (wItem) => {
                  launchPracticeFromRoadmap([wItem], `HSK ${state.roadmapLevel} · ${wItem.word}`, null, {
                    typingStageIdx: stageIdx,
                  });
                },
              })
            );
          });
          dom.roadmapSearchGrid.appendChild(frag);
          MotionSystem.observeRevealBoxes(dom.roadmapSearchGrid);
        }

        function renderOverview(animate = false) {
          state.roadmapStageIdx = null;
          dom.roadmapOverviewView.classList.remove('hidden');
          dom.roadmapDetailView.classList.add('hidden');
          syncPracticeModeUI();

          // Sync HSK 1/2/3 tabs + Silk sliding pill
          dom.roadmapHskTabs.forEach((tab) => {
            const active = Number(tab.dataset.rmLevel) === state.roadmapLevel;
            tab.classList.toggle('active', active);
            tab.setAttribute('aria-selected', String(active));
          });
          requestAnimationFrame(() => MotionSystem.updateRoadmapHskPill(!animate));

          const words = getLevelWords(state.roadmapLevel);
          const { hasTopics, groups, stages } = getTopicStructureForLevel(state.roadmapLevel);

          if (!state.dictReady || words.length === 0) {
            dom.roadmapProgText.innerHTML = `<strong>HSK ${state.roadmapLevel}</strong> · Đang nạp dữ liệu từ điển từ GitHub…`;
            dom.roadmapClearedPill.textContent = 'Đang tải…';
            dom.roadmapProgFill.style.width = '0%';
            dom.roadmapTopicsList.innerHTML =
              '<div class="roadmap-empty-state"><span class="spinner spinner-dark" style="margin-right:8px;"></span>Đang tải kho từ vựng HSK 3.0…</div>';
            return;
          }

          let practicedTotal = 0;
          for (let i = 0; i < words.length; i++) {
            if (getWordPracticeCount(words[i].word) >= 1) practicedTotal += 1;
          }

          let clearedStagesTotal = 0;
          const pct = words.length > 0 ? Math.round((practicedTotal / words.length) * 100) : 0;

          const frag = document.createDocumentFragment();

          groups.forEach((group) => {
            let groupPracticed = 0;
            group.words.forEach((w) => {
              if (getWordPracticeCount(w.word) >= 1) groupPracticed += 1;
            });

            let groupClearedStages = 0;
            const grid = document.createElement('div');
            grid.className = 'roadmap-stage-grid';

            group.stages.forEach((st) => {
              let doneCount = 0;
              for (let j = 0; j < st.words.length; j++) {
                if (getWordPracticeCount(st.words[j].word) >= 1) doneCount += 1;
              }
              const total = st.words.length;
              const cleared = total > 0 && doneCount >= total;
              if (cleared) {
                groupClearedStages += 1;
                clearedStagesTotal += 1;
              }

              const globalStr = String(st.globalIdx + 1).padStart(2, '0');
              const preview = st.words
                .slice(0, 4)
                .map((w) => w.word)
                .join(' · ');
              const ratioPct = total > 0 ? Math.round((doneCount / total) * 100) : 0;

              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = `stage-card reveal-box${cleared ? ' cleared' : ''}`;
              btn.dataset.stageIdx = String(st.globalIdx);
              btn.innerHTML = `
                ${cleared ? '<span class="stage-cleared-seal" aria-label="Thông quan">通关</span>' : ''}
                <div class="stage-card-head">
                  <div>
                    <div class="stage-card-num">${hasTopics ? `Ải ${st.localNum}/${st.localTotal}` : `第 ${globalStr} 关`}</div>
                    <div class="stage-card-sub">${hasTopics ? `第 ${globalStr} 关` : `Ải ${globalStr}`}</div>
                  </div>
                  <span class="stage-card-ratio">${doneCount}/${total}</span>
                </div>
                <div class="stage-mini-track" aria-hidden="true">
                  <div class="stage-mini-fill" style="width:${ratioPct}%"></div>
                </div>
                <div class="stage-preview-words">${preview}${total > 4 ? '…' : ''}</div>
              `;
              btn.addEventListener('click', () => openStageDetail(st.globalIdx, true));
              grid.appendChild(btn);
            });

            if (hasTopics) {
              const section = document.createElement('section');
              section.className = 'roadmap-topic-group ink-box';

              const head = document.createElement('div');
              head.className = 'roadmap-topic-head';

              const titleWrap = document.createElement('div');
              titleWrap.className = 'roadmap-topic-title-wrap';

              const lessonMatch = String(group.topicName || '').match(/^Bài\s*(\d+)\s*[:：]\s*(.+)$/i);
              const badge = document.createElement('span');
              badge.className = 'roadmap-topic-badge';
              badge.textContent = lessonMatch
                ? `Bài ${String(lessonMatch[1]).padStart(2, '0')}`
                : `Chủ đề ${String(group.topicIndex).padStart(2, '0')}`;

              const title = document.createElement('h3');
              title.className = 'roadmap-topic-name';
              title.textContent = lessonMatch ? lessonMatch[2].trim() : group.topicName;

              titleWrap.appendChild(badge);
              titleWrap.appendChild(title);

              const stats = document.createElement('span');
              stats.className = 'roadmap-topic-stats';
              const lessonCleared = group.stages.length > 0 && groupClearedStages === group.stages.length;
              const lessonRew = getLessonReward(group.stages.length);
              stats.textContent = `${groupPracticed}/${group.words.length} từ · ${groupClearedStages}/${group.stages.length} ải${lessonCleared ? ' · ✓ Hoàn thành' : ` · +${lessonRew} SC`}`;

              const rightWrap = document.createElement('div');
              rightWrap.className = 'roadmap-topic-right';

              const lessonNum = lessonMatch ? Number(lessonMatch[1]) : group.topicIndex;
              if (typeof LessonTheory !== 'undefined' && LessonTheory.has(state.roadmapLevel, lessonNum)) {
                const tBtn = document.createElement('button');
                tBtn.type = 'button';
                const done = LessonTheory.isDone(state.roadmapLevel, lessonNum);
                tBtn.className = `rm-theory-btn${done ? ' is-done' : ''}`;
                tBtn.textContent = done ? '✓ Ngữ pháp & Hội thoại' : '📖 Ngữ pháp & Hội thoại';
                tBtn.addEventListener('click', (ev) => {
                  ev.stopPropagation();
                  LessonTheory.open(state.roadmapLevel, lessonNum, group.topicName);
                });
                rightWrap.appendChild(tBtn);
              }

              rightWrap.appendChild(stats);
              head.appendChild(titleWrap);
              head.appendChild(rightWrap);
              section.appendChild(head);
              section.appendChild(grid);
              frag.appendChild(section);
            } else {
              frag.appendChild(grid);
            }
          });

          dom.roadmapProgText.innerHTML = `<strong>HSK ${state.roadmapLevel}</strong> · Đã luyện <strong>${practicedTotal} / ${words.length}</strong> từ (${pct}%)`;
          dom.roadmapClearedPill.textContent = `${clearedStagesTotal} / ${stages.length} ải thông quan`;
          dom.roadmapProgFill.style.width = `${pct}%`;
          if (dom.roadmapProgBar) dom.roadmapProgBar.setAttribute('aria-valuenow', String(pct));

          dom.roadmapTopicsList.innerHTML = '';
          dom.roadmapTopicsList.appendChild(frag);
          hasRenderedOverview = true;
          overviewDirty = false;
          lastOverviewKey = `${state.roadmapLevel}|${state.dictReady ? 1 : 0}|${words.length}`;
          renderSearchResults();
          if (window.MoyunHskExam && typeof window.MoyunHskExam.renderRoadmapPortal === 'function') {
            window.MoyunHskExam.renderRoadmapPortal(state.roadmapLevel);
          }
          MotionSystem.observeRevealBoxes(dom.roadmapTopicsList);

          if (animate) {
            MotionSystem.animateRoadmapReveal(dom.roadmapTopicsList, hasTopics ? '.roadmap-topic-group' : '.stage-card');
          }
        }

        function triggerDetailSealCelebration() {
          const seal = dom.roadmapDetailSeal;
          if (!seal || MotionSystem.isReducedMotion()) return;
          seal.classList.remove('hidden');
          const lib = MotionSystem.ensureGsap();
          if (lib && lib.gsap) {
            lib.gsap.fromTo(
              seal,
              { scale: 2.3, rotation: -18, opacity: 0 },
              {
                scale: 1,
                rotation: -6,
                opacity: 1,
                duration: 0.42,
                ease: 'power4.out',
                onComplete: () => lib.gsap.set(seal, { clearProps: 'opacity' }),
              }
            );
          }
          if (typeof SoundFX !== 'undefined' && SoundFX.playWordSuccess) {
            SoundFX.playWordSuccess();
          }
        }

        function renderStageDetail(animate = false, celebrateNewlyCleared = false) {
          const { hasTopics, stages } = getTopicStructureForLevel(state.roadmapLevel);
          const idx = state.roadmapStageIdx;
          if (idx === null || !stages[idx]) {
            renderOverview(animate);
            return;
          }

          const stageObj = stages[idx];
          const stageWords = stageObj.words;
          const stageNumStr = String(idx + 1).padStart(2, '0');
          dom.roadmapOverviewView.classList.add('hidden');
          dom.roadmapDetailView.classList.remove('hidden');
          syncPracticeModeUI();

          let learnedCount = 0;
          const unlearnedList = [];
          stageWords.forEach((w) => {
            if (getWordPracticeCount(w.word) >= 1) learnedCount += 1;
            else unlearnedList.push(w);
          });
          const total = stageWords.length;
          const cleared = total > 0 && learnedCount >= total;

          dom.roadmapDetailTitle.textContent = hasTopics
            ? `HSK ${state.roadmapLevel} · Ải ${stageObj.localNum}/${stageObj.localTotal} · ${stageObj.topicName}`
            : `HSK ${state.roadmapLevel} · 第 ${stageNumStr} 关`;
          dom.roadmapDetailProgress.textContent = `${learnedCount}/${total} từ đã luyện`;
          dom.roadmapDetailSeal.classList.toggle('hidden', !cleared);
          if (window.MoyunBatch1 && window.MoyunBatch1.refreshStageActivityBadges) {
            window.MoyunBatch1.refreshStageActivityBadges(state.roadmapLevel, idx);
          }
          const detailTheoryBtn = document.getElementById('btn-rm-detail-theory');
          if (detailTheoryBtn) {
            const lm = String(stageObj.topicName || '').match(/^Bài\s*(\d+)/i);
            const lNum = lm ? Number(lm[1]) : stageObj.topicIndex;
            const hasLt = hasTopics && typeof LessonTheory !== 'undefined' && LessonTheory.has(state.roadmapLevel, lNum);
            detailTheoryBtn.classList.toggle('hidden', !hasLt);
            if (hasLt) {
              const done = LessonTheory.isDone(state.roadmapLevel, lNum);
              detailTheoryBtn.classList.toggle('is-done', done);
              detailTheoryBtn.textContent = done ? '✓ Ngữ pháp & Hội thoại' : '📖 Ngữ pháp & Hội thoại';
              detailTheoryBtn.onclick = () => LessonTheory.open(state.roadmapLevel, lNum, stageObj.topicName);
            }
          }

          // Sync filter buttons
          dom.roadmapFilterBtns.forEach((b) => {
            const active = b.dataset.rmFilter === state.roadmapFilter;
            b.classList.toggle('active', active);
            b.setAttribute('aria-pressed', String(active));
          });

          // Primary CTA: unlearned words or full review if cleared (Typing unlocks only after stage is cleared)
          const isTyping = cleared && state.rmPracticeMode === 'typing';
          dom.btnRmPracticeUnlearnedLabel.innerHTML = '';
          if (unlearnedList.length > 0) {
            dom.btnRmPracticeUnlearnedLabel.appendChild(
              makeBilingualFragment(
                isTyping ? '开始打字' : '开始修习',
                isTyping ? `Gõ ${unlearnedList.length} từ chưa học` : `Viết ${unlearnedList.length} từ chưa học`
              )
            );
          } else {
            dom.btnRmPracticeUnlearnedLabel.appendChild(
              makeBilingualFragment(
                isTyping ? '打字重温' : '重温本关',
                isTyping ? `Ôn gõ cả ải (${total} từ)` : `Ôn viết cả ải (${total} từ)`
              )
            );
          }

          // Clean selection to words belonging to this stage
          const stageWordSet = new Set(stageWords.map((w) => w.word));
          Array.from(state.roadmapSelectedWords).forEach((w) => {
            if (!stageWordSet.has(w)) state.roadmapSelectedWords.delete(w);
          });
          const selCount = state.roadmapSelectedWords.size;
          dom.btnRmPracticeSelected.classList.toggle('hidden', selCount === 0);
          if (selCount > 0) {
            dom.btnRmPracticeSelectedLabel.innerHTML = '';
            dom.btnRmPracticeSelectedLabel.appendChild(
              makeBilingualFragment(
                isTyping ? '打字已选' : '练习已选',
                isTyping ? `Gõ ${selCount} từ đã chọn` : `Viết ${selCount} từ đã chọn`
              )
            );
          }

          // Filter visible words
          const filtered = stageWords.filter((w) => {
            const c = getWordPracticeCount(w.word);
            if (state.roadmapFilter === 'unlearned') return c === 0;
            if (state.roadmapFilter === 'learned') return c >= 1;
            return true;
          });

          dom.roadmapWordGrid.innerHTML = '';
          if (filtered.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'roadmap-empty-state';
            empty.style.gridColumn = '1 / -1';
            empty.textContent =
              state.roadmapFilter === 'unlearned'
                ? `Tuyệt vời! Bạn đã luyện qua toàn bộ ${total} từ trong ải này.`
                : 'Chưa có từ nào đã luyện trong ải này.';
            dom.roadmapWordGrid.appendChild(empty);
          } else {
            const frag = document.createDocumentFragment();
            filtered.forEach((item) => {
              frag.appendChild(createWordCardEl(item, { showSelect: true }));
            });
            dom.roadmapWordGrid.appendChild(frag);
          }

          hasRenderedDetail = true;
          detailDirty = false;
          lastDetailKey = `${state.roadmapLevel}|${idx}|${state.roadmapFilter}|${state.rmPracticeMode}`;
          MotionSystem.observeRevealBoxes(dom.roadmapWordGrid);

          if (animate) {
            const detailHead = dom.roadmapDetailView ? dom.roadmapDetailView.querySelector('.roadmap-detail-head') : null;
            if (detailHead) MotionSystem.playInteractionBlur(detailHead);
            MotionSystem.animateRoadmapReveal(dom.roadmapWordGrid, '.rm-word-card');
          }
          if (celebrateNewlyCleared && cleared) {
            setTimeout(() => triggerDetailSealCelebration(), 220);
          }
        }

        function openStageDetail(stageIdx, animate = true) {
          if (state.roadmapLevel >= 2 && window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
            window.MoyunAccount.openUpgradeModal(`Luyện các ải HSK ${state.roadmapLevel}`);
            return;
          }
          state.roadmapStageIdx = stageIdx;
          state.roadmapFilter = 'all';
          state.roadmapSelectedWords.clear();
          detailDirty = true;
          renderStageDetail(animate, false);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function setLevel(lv) {
          const next = lv === 2 ? 2 : lv === 3 ? 3 : 1;
          state.roadmapLevel = next;
          state.roadmapStageIdx = null;
          state.roadmapSelectedWords.clear();
          overviewDirty = true;
          renderOverview(true);
        }

        function continueNextStage() {
          const stages = getStagesForLevel(state.roadmapLevel);
          if (stages.length === 0) {
            showToast('Kho từ HSK đang tải, vui lòng đợi trong giây lát…');
            return;
          }
          let targetIdx = stages.findIndex((st) => st.words.some((w) => getWordPracticeCount(w.word) === 0));
          if (targetIdx === -1) targetIdx = 0;
          openStageDetail(targetIdx, true);
        }

        function launchReview10() {
          if (state.roadmapLevel >= 2 && window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
            window.MoyunAccount.openUpgradeModal(`Ôn tập từ vựng HSK ${state.roadmapLevel}`);
            return;
          }
          const words = getLevelWords(state.roadmapLevel);
          const learned = words.filter((w) => getWordPracticeCount(w.word) >= 1);
          if (learned.length === 0) {
            showToast(`Bạn chưa luyện từ nào trong HSK ${state.roadmapLevel}. Hãy chọn 1 ải để bắt đầu nhé!`);
            return;
          }
          const ranked = learned
            .map((item) => ({ item, c: getWordPracticeCount(item.word), r: Math.random() }))
            .sort((a, b) => a.c - b.c || a.r - b.r)
            .slice(0, 10)
            .map((x) => x.item);

          launchPracticeFromRoadmap(ranked, `HSK ${state.roadmapLevel} · 温故 Ôn tập (${ranked.length} từ)`, null, {
            isRoadmapReview: true,
          });
        }

        function launchPracticeFromRoadmap(wordItems, titleLabel, stageIdx, extraOpts = {}) {
          if (!wordItems || wordItems.length === 0) return;
          const lv = extraOpts.roadmapLevel || state.roadmapLevel;
          if (lv >= 2 && window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
            window.MoyunAccount.openUpgradeModal(`Luyện tập từ vựng HSK ${lv}`);
            return;
          }
          const queue = wordItems.map((item) => ({
            word: item.word,
            level: item.level,
            pinyin: item.pinyin || getFallbackPinyin(item.word),
            vi: item.vi || '',
            en: item.en || '',
            ex: item.ex || '',
            exVi: item.exVi || '',
            context: item.ex || '',
          }));

          const isReview = Boolean(extraOpts.isRoadmapReview);
          const checkStageIdx = extraOpts.typingStageIdx !== undefined ? extraOpts.typingStageIdx : stageIdx;
          const stageCleared = !isReview && checkStageIdx !== null && checkStageIdx !== undefined
            ? isStageCleared(lv, checkStageIdx)
            : false;
          const canLaunchTyping = isReview ? queue.length > 20 : stageCleared;
          const useTyping = canLaunchTyping && state.rmPracticeMode === 'typing' && typeof TypingEngine !== 'undefined';

          const opts = {
            fromEl: dom.screenSetup,
            title: titleLabel,
            sealChar: useTyping ? '键' : '修',
            sourceMode: 'roadmap',
            roadmapLevel: lv,
            roadmapStageIdx: stageIdx,
            typingStageIdx: checkStageIdx,
            isRoadmapReview: isReview,
            wasStageClearedBefore: stageIdx !== null && stageIdx !== undefined ? isStageCleared(lv, stageIdx) : false,
          };

          if (useTyping) {
            TypingEngine.start(queue, opts);
          } else {
            startWritingWithQueue(queue, opts);
          }
        }

        function markDirty() {
          overviewDirty = true;
          detailDirty = true;
        }

        function onEnterMode(animate = false) {
          if (!state.dictReady) {
            loadHSKDictionary(false);
          }
          if (state.roadmapStageIdx !== null) {
            const curDetailKey = `${state.roadmapLevel}|${state.roadmapStageIdx}|${state.roadmapFilter}|${state.rmPracticeMode}`;
            if (!hasRenderedDetail || detailDirty || lastDetailKey !== curDetailKey) {
              renderStageDetail(animate, false);
            } else {
              dom.roadmapOverviewView.classList.add('hidden');
              dom.roadmapDetailView.classList.remove('hidden');
              syncPracticeModeUI();
            }
          } else {
            const words = getLevelWords(state.roadmapLevel);
            const curOverviewKey = `${state.roadmapLevel}|${state.dictReady ? 1 : 0}|${words.length}`;
            if (!hasRenderedOverview || overviewDirty || lastOverviewKey !== curOverviewKey) {
              renderOverview(animate);
            } else {
              dom.roadmapOverviewView.classList.remove('hidden');
              dom.roadmapDetailView.classList.add('hidden');
              syncPracticeModeUI();
            }
          }
          requestAnimationFrame(() => MotionSystem.updateRoadmapHskPill(true));
        }

        function refresh(celebrateNewlyCleared = false) {
          markDirty();
          if (state.mode !== 'roadmap') return;
          if (state.roadmapStageIdx !== null) {
            renderStageDetail(false, celebrateNewlyCleared);
          } else {
            renderOverview(false);
          }
        }

        function initEvents() {
          loadSavedPracticeMode();

          dom.roadmapHskTabs.forEach((tab) => {
            tab.addEventListener('click', () => setLevel(Number(tab.dataset.rmLevel)));
          });

          dom.practiceModeBtns.forEach((btn) => {
            btn.addEventListener('click', () => setPracticeMode(btn.dataset.pmBtn, true));
          });

          if (dom.btnRoadmapContinue) {
            dom.btnRoadmapContinue.addEventListener('click', continueNextStage);
          }
          if (dom.btnRoadmapReview) {
            dom.btnRoadmapReview.addEventListener('click', launchReview10);
          }
          if (dom.roadmapSearchInput) {
            dom.roadmapSearchInput.addEventListener('input', () => {
              state.roadmapSearchQuery = dom.roadmapSearchInput.value;
              renderSearchResults();
            });
          }
          if (dom.btnRoadmapSearchClear) {
            dom.btnRoadmapSearchClear.addEventListener('click', () => {
              state.roadmapSearchQuery = '';
              dom.roadmapSearchInput.value = '';
              renderSearchResults();
              dom.roadmapSearchInput.focus();
            });
          }
          if (dom.btnRoadmapBackStages) {
            dom.btnRoadmapBackStages.addEventListener('click', () => {
              state.roadmapStageIdx = null;
              const words = getLevelWords(state.roadmapLevel);
              const curOverviewKey = `${state.roadmapLevel}|${state.dictReady ? 1 : 0}|${words.length}`;
              if (!hasRenderedOverview || overviewDirty || lastOverviewKey !== curOverviewKey) {
                renderOverview(true);
              } else {
                dom.roadmapDetailView.classList.add('hidden');
                dom.roadmapOverviewView.classList.remove('hidden');
                syncPracticeModeUI();
                MotionSystem.observeRevealBoxes(dom.roadmapTopicsList);
              }
              window.scrollTo({ top: 0, behavior: 'smooth' });
            });
          }

          // Event delegation for compact Star button (.btn-star-toggle) on Roadmap cards
          const handleDelegatedStarClick = (e) => {
            const btn = e.target && e.target.closest ? e.target.closest('.btn-star-toggle') : null;
            if (!btn) return;
            e.stopPropagation();
            e.preventDefault();
            const wordStr = btn.dataset.starWord || '';
            if (!wordStr) return;
            toggleStarWord({
              key: wordStr,
              char: wordStr,
              pinyin: btn.dataset.starPinyin || getFallbackPinyin(wordStr),
              meaning: btn.dataset.starMeaning || getWordViMeaning(wordStr) || '',
              hskLevel: Number(btn.dataset.starLevel || state.roadmapLevel || 1),
            });
          };
          if (dom.roadmapWordGrid) {
            dom.roadmapWordGrid.addEventListener('click', handleDelegatedStarClick, true);
          }
          if (dom.roadmapSearchGrid) {
            dom.roadmapSearchGrid.addEventListener('click', handleDelegatedStarClick, true);
          }

          dom.roadmapFilterBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
              state.roadmapFilter = btn.dataset.rmFilter || 'all';
              detailDirty = true;
              renderStageDetail(false, false);
            });
          });

          if (dom.btnRmPracticeUnlearned) {
            dom.btnRmPracticeUnlearned.addEventListener('click', () => {
              const stages = getStagesForLevel(state.roadmapLevel);
              const st = stages[state.roadmapStageIdx];
              if (!st) return;
              const unlearned = st.words.filter((w) => getWordPracticeCount(w.word) === 0);
              const target = unlearned.length > 0 ? unlearned : st.words;
              const numStr = String(state.roadmapStageIdx + 1).padStart(2, '0');
              launchPracticeFromRoadmap(target, `HSK ${state.roadmapLevel} · 第 ${numStr} 关`, state.roadmapStageIdx);
            });
          }

          const btnRmFallingGame = document.getElementById('btn-rm-falling-game');
          if (btnRmFallingGame) {
            btnRmFallingGame.addEventListener('click', () => {
              if (state.roadmapLevel >= 2 && window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
                window.MoyunAccount.openUpgradeModal(`Game rơi chữ Lộ trình HSK ${state.roadmapLevel}`);
                return;
              }
              const stages = getStagesForLevel(state.roadmapLevel);
              const st = stages[state.roadmapStageIdx];
              if (!st || !Array.isArray(st.words) || st.words.length === 0) return;
              const numStr = String(state.roadmapStageIdx + 1).padStart(2, '0');
              // Always play the FULL stage (no partial word selection in Roadmap Falling Game)
              const fullWords = st.words.map((w) => ({
                word: w.word,
                pinyin: w.pinyin || getFallbackPinyin(w.word),
                vi: w.vi || '',
              }));
              if (window.MoyunV51 && window.MoyunV51.openFallingGame) {
                window.MoyunV51.openFallingGame(fullWords, {
                  source: 'roadmap',
                  sourceLabel: `Lộ trình · HSK ${state.roadmapLevel} · Ải ${numStr} (Full ${fullWords.length} từ)`,
                  minWords: 1,
                });
              }
            });
          }

          if (dom.btnRmPracticeSelected) {
            dom.btnRmPracticeSelected.addEventListener('click', () => {
              const stages = getStagesForLevel(state.roadmapLevel);
              const st = stages[state.roadmapStageIdx];
              if (!st) return;
              const picked = st.words.filter((w) => state.roadmapSelectedWords.has(w.word));
              if (picked.length === 0) return;
              const numStr = String(state.roadmapStageIdx + 1).padStart(2, '0');
              launchPracticeFromRoadmap(picked, `HSK ${state.roadmapLevel} · 第 ${numStr} 关`, state.roadmapStageIdx);
            });
          }
        }

        return {
          initEvents,
          onEnterMode,
          markDirty,
          refresh,
          renderOverview,
          renderStageDetail,
          openStageDetail,
          isStageCleared,
          findWordStageIdx,
          setPracticeMode,
          launchPracticeFromRoadmap,
          getStagesForLevel,
          getLevelWords,
          getLevelRewardAmount: (lv) => HSK_LEVEL_REWARDS[Number(lv)] || 0,
          claimLevelReward,
          resetLevelMilestonesForDev,
          checkAndAwardMilestones,
        };
      })();

      // ============================================================
      // 3B-2. VALORANT 25-TIER BILINGUAL RANK SYSTEM (100 SC / TIER + OFFICIAL ICONS + RANK UP)
      // ============================================================
      const ValorantRanks = (() => {
        const API_URL = ''; // V65: 100% original inline SVG rank emblems (no external Valorant logos)
        const TIERS = window.__MOYUN_CATALOG__.VALORANT_TIERS;

        let iconMap = {}; // tier -> { small, large }
        let autoCloseTimer = null;
        let finishHideTimer = null;
        let fetchInFlight = false;

        function getRankForCredits(score) {
          const sc = Math.max(0, Math.floor(Number(score) || 0));
          let idx = 0;
          if (sc < 2400) {
            idx = Math.min(23, Math.floor(sc / 100));
          } else {
            idx = 24;
            for (let i = 24; i < TIERS.length; i++) {
              if (sc >= (TIERS[i].minSc || 2400)) idx = i;
              else break;
            }
          }
          const info = TIERS[idx];
          const isRadiant = info.tier >= 27;
          const nextInfo = idx < TIERS.length - 1 ? TIERS[idx + 1] : null;
          const isMaxRank = !nextInfo;
          let rr = 0;
          let rrMax = 100;
          let pct = 100;
          if (sc < 2400) {
            rr = sc % 100;
            rrMax = 100;
            pct = rr;
          } else if (nextInfo) {
            const curMin = info.minSc || 2400;
            const nxtMin = nextInfo.minSc || (curMin + 1000);
            rr = Math.max(0, sc - curMin);
            rrMax = Math.max(1, nxtMin - curMin);
            pct = Math.min(100, Math.round((rr / rrMax) * 100));
          } else {
            rr = sc;
            rrMax = 80000;
            pct = 100;
          }
          const icons = iconMap[String(info.tier)] || {};
          return {
            tier: info.tier,
            zh: info.zh,
            en: info.en,
            name: `${info.zh}/${info.en}`,
            short: info.short,
            color: info.color,
            bgCenter: info.bgCenter,
            bgEdge: info.bgEdge,
            ruColor: info.ruColor,
            isRadiant,
            isMaxRank,
            rr,
            rrMax,
            pct,
            nextZh: nextInfo ? nextInfo.zh : null,
            nextName: nextInfo ? `${nextInfo.zh}/${nextInfo.en}` : null,
            smallIcon: icons.small || '',
            largeIcon: icons.large || '',
          };
        }

        function renderNameHtml(rankInfo) {
          return (
            `<span class="rank-zh">${escapeHtml(rankInfo.zh)}</span>` +
            `<span class="rank-sep">/</span>` +
            `<span class="rank-en">${escapeHtml(rankInfo.en)}</span>`
          );
        }

        function renderEliteRankSvg(rankInfo, size) {
          const t = Number(rankInfo.tier) || 28;
          const sub = ((t - 28) % 3) + 1;
          const uid = `rk${t}_${size}`;
          let body = '';
          const pips = t >= 40
            ? ''
            : sub === 1
              ? `<polygon points="32,51 35,55 32,59 29,55" fill="#fff7d6"/>`
              : sub === 2
                ? `<polygon points="27,51 30,55 27,59 24,55" fill="#fff7d6"/><polygon points="37,51 40,55 37,59 34,55" fill="#fff7d6"/>`
                : `<polygon points="23,51 26,55 23,59 20,55" fill="#fff7d6"/><polygon points="32,50 35.5,55 32,60 28.5,55" fill="#ffffff"/><polygon points="41,51 44,55 41,59 38,55" fill="#fff7d6"/>`;

          if (t <= 30) {
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff4b8"/><stop offset="45%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#c22e14"/></linearGradient>
              <linearGradient id="${uid}b" x1="0" y1="1" x2="0" y2="0"><stop offset="0%" stop-color="#4a1408"/><stop offset="100%" stop-color="#9a2b10"/></linearGradient>
            </defs>
            <polygon points="32,2 44,12 61,16 52,32 58,48 32,62 6,48 12,32 3,16 20,12" fill="url(#${uid}b)" stroke="url(#${uid}a)" stroke-width="2.2"/>
            <polygon points="32,8 48,26 32,50 16,26" fill="url(#${uid}a)"/>
            <polygon points="32,14 41,26 32,42 23,26" fill="#2c0d06"/>
            <polygon points="32,18 37,26 32,36 27,26" fill="#fff9d6"/>`;
          } else if (t <= 33) {
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ff9a62"/><stop offset="42%" stop-color="#e02424"/><stop offset="100%" stop-color="#6b070e"/></linearGradient>
              <linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff0b3"/><stop offset="100%" stop-color="#d4951a"/></linearGradient>
            </defs>
            <polygon points="4,10 18,16 24,5 32,15 40,5 46,16 60,10 54,34 46,52 32,62 18,52 10,34" fill="#1f0507" stroke="url(#${uid}g)" stroke-width="2.2"/>
            <polygon points="9,16 22,22 20,44 13,34" fill="url(#${uid}a)"/>
            <polygon points="55,16 42,22 44,44 51,34" fill="url(#${uid}a)"/>
            <polygon points="32,10 45,28 32,52 19,28" fill="url(#${uid}a)" stroke="#ffe08a" stroke-width="1.5"/>
            <polygon points="32,19 38,28 32,42 26,28" fill="#fff5d6"/>`;
          } else if (t <= 36) {
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3c6ff"/><stop offset="48%" stop-color="#9b34d6"/><stop offset="100%" stop-color="#3f0866"/></linearGradient>
              <linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fff3b8"/><stop offset="100%" stop-color="#c98c16"/></linearGradient>
            </defs>
            <polygon points="32,2 56,14 60,34 48,54 32,62 16,54 4,34 8,14" fill="#180626" stroke="url(#${uid}g)" stroke-width="2.3"/>
            <polygon points="32,7 53,30 32,55 11,30" fill="none" stroke="url(#${uid}g)" stroke-width="2"/>
            <polygon points="32,11 47,23 43,43 32,50 21,43 17,23" fill="url(#${uid}a)"/>
            <polygon points="32,17 40,29 32,42 24,29" fill="#ffffff" fill-opacity="0.92"/>
            <polygon points="32,21 36,29 32,37 28,29" fill="#7d26ad"/>`;
          } else if (t <= 39) {
            // APEX 1-3 (巅峰一–三): Restored original 8-point celestial obsidian-gold starburst
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="45%" stop-color="#f7d774"/><stop offset="100%" stop-color="#8a6210"/></linearGradient>
            </defs>
            <polygon points="32,1 39,16 56,8 48,25 63,32 48,39 56,56 39,48 32,63 25,48 8,56 16,39 1,32 16,25 8,8 25,16" fill="#0d0c12" stroke="url(#${uid}a)" stroke-width="2.1"/>
            <polygon points="32,9 46,24 46,40 32,55 18,40 18,24" fill="url(#${uid}a)"/>
            <polygon points="32,15 41,26 41,38 32,48 23,38 23,26" fill="#12111a"/>
            <polygon points="32,20 38,32 32,44 26,32" fill="#ffffff"/>`;
          } else {
            // LEGEND (传奇 · SERVER HIGHEST): Cosmic Imperial Crown & Winged Prismatic Crest
            body = `<defs>
              <linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffef2"/><stop offset="38%" stop-color="#fde047"/><stop offset="76%" stop-color="#d97706"/><stop offset="100%" stop-color="#92400e"/></linearGradient>
              <linearGradient id="${uid}v" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e9d5ff"/><stop offset="48%" stop-color="#9333ea"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient>
              <linearGradient id="${uid}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient>
            </defs>
            <polygon points="32,1 40,12 52,5 49,19 62,16 55,34 61,47 45,54 32,63 19,54 3,47 9,34 2,16 15,19 12,5 24,12" fill="#120724" stroke="url(#${uid}g)" stroke-width="2.2"/>
            <polygon points="6,20 19,25 17,44 7,41" fill="url(#${uid}g)" fill-opacity="0.92"/>
            <polygon points="58,20 45,25 47,44 57,41" fill="url(#${uid}g)" fill-opacity="0.92"/>
            <polygon points="18,14 25,21 32,7 39,21 46,14 43,25 21,25" fill="url(#${uid}g)"/>
            <polygon points="32,18 47,33 32,55 17,33" fill="url(#${uid}v)" stroke="url(#${uid}g)" stroke-width="2"/>
            <polygon points="32,24 40,34 32,47 24,34" fill="url(#${uid}c)"/>
            <polygon points="32,29 36,34 32,40 28,34" fill="#ffffff"/>`;
          }
          return `<svg class="val-rank-ico val-rank-ico-${size}" viewBox="0 0 64 64" aria-label="${escapeHtml(rankInfo.name)}">${body}${pips}</svg>`;
        }

        function renderBaseRankSvg(rankInfo, size) {
          const t = Math.max(3, Math.min(27, Number(rankInfo && rankInfo.tier) || 3));
          const uid = `crk${t}_${size}`;
          const isRad = t === 27;
          const sub = isRad ? 0 : ((t - 3) % 3) + 1;
          const pipCol = t <= 5 ? '#d6dae0' : t <= 8 ? '#f5cba7' : t <= 11 ? '#f1f5f9' : t <= 14 ? '#fef08a' : t <= 17 ? '#a5f3fc' : t <= 20 ? '#e9d5ff' : t <= 23 ? '#a7f3d0' : '#fecdd3';
          const pips = isRad ? '' : (
            sub === 1
              ? `<polygon points="32,51 35,55 32,59 29,55" fill="${pipCol}"/>`
              : sub === 2
                ? `<polygon points="27,51 30,55 27,59 24,55" fill="${pipCol}"/><polygon points="37,51 40,55 37,59 34,55" fill="${pipCol}"/>`
                : `<polygon points="23,51 26,55 23,59 20,55" fill="${pipCol}"/><polygon points="32,50 35.5,55 32,60 28.5,55" fill="#ffffff"/><polygon points="41,51 44,55 41,59 38,55" fill="${pipCol}"/>`
          );

          let body = '';
          if (t <= 5) {
            // IRON (黑铁): Forged hexagonal iron shield
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#c4c9d0"/><stop offset="50%" stop-color="#6b7280"/><stop offset="100%" stop-color="#374151"/></linearGradient>
            </defs>
            <polygon points="32,4 54,16 54,42 32,58 10,42 10,16" fill="#23272e" stroke="url(#${uid}a)" stroke-width="2.4"/>
            <polygon points="32,10 47,19 47,39 32,49 17,39 17,19" fill="url(#${uid}a)"/>
            <polygon points="32,16 41,22 41,36 32,42 23,36 23,22" fill="#2b3038"/>
            <polygon points="32,21 37,29 32,37 27,29" fill="#d1d5db"/>`;
          } else if (t <= 8) {
            // BRONZE (青铜): Antique bronze wing-crest
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f3c699"/><stop offset="50%" stop-color="#b46e3c"/><stop offset="100%" stop-color="#5c3418"/></linearGradient>
            </defs>
            <polygon points="32,4 56,14 50,42 32,58 14,42 8,14" fill="#2b190d" stroke="url(#${uid}a)" stroke-width="2.4"/>
            <polygon points="15,19 26,23 24,39 17,33" fill="url(#${uid}a)" opacity="0.85"/>
            <polygon points="49,19 38,23 40,39 47,33" fill="url(#${uid}a)" opacity="0.85"/>
            <polygon points="32,10 43,28 32,47 21,28" fill="url(#${uid}a)"/>
            <polygon points="32,18 37,28 32,38 27,28" fill="#fbe0c4"/>`;
          } else if (t <= 11) {
            // SILVER (白银): Octagonal silver twin-blade medallion
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="48%" stop-color="#94a3b8"/><stop offset="100%" stop-color="#475569"/></linearGradient>
            </defs>
            <polygon points="20,5 44,5 58,19 58,39 44,55 20,55 6,39 6,19" fill="#1e293b" stroke="url(#${uid}a)" stroke-width="2.3"/>
            <polygon points="32,10 49,28 32,48 15,28" fill="url(#${uid}a)"/>
            <polygon points="32,16 42,28 32,41 22,28" fill="#334155"/>
            <polygon points="32,20 37,28 32,36 27,28" fill="#f8fafc"/>`;
          } else if (t <= 14) {
            // GOLD (黄金): Gilded imperial diamond-crown emblem
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fff7c2"/><stop offset="48%" stop-color="#e5a920"/><stop offset="100%" stop-color="#8c5a08"/></linearGradient>
            </defs>
            <polygon points="32,3 45,13 59,17 52,36 44,50 32,59 20,50 12,36 5,17 19,13" fill="#2c1d06" stroke="url(#${uid}a)" stroke-width="2.3"/>
            <polygon points="32,9 48,26 32,48 16,26" fill="url(#${uid}a)"/>
            <polygon points="32,16 41,26 32,40 23,26" fill="#422a08"/>
            <polygon points="32,20 37,26 32,35 27,26" fill="#fffbeb"/>`;
          } else if (t <= 17) {
            // PLATINUM (铂金): Faceted teal-jade crystal prism
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#cffafe"/><stop offset="48%" stop-color="#22b8cf"/><stop offset="100%" stop-color="#0e5a68"/></linearGradient>
            </defs>
            <polygon points="32,3 57,18 53,42 32,59 11,42 7,18" fill="#0b2830" stroke="url(#${uid}a)" stroke-width="2.3"/>
            <polygon points="12,21 24,25 22,41 14,35" fill="url(#${uid}a)" opacity="0.8"/>
            <polygon points="52,21 40,25 42,41 50,35" fill="url(#${uid}a)" opacity="0.8"/>
            <polygon points="32,9 45,27 32,48 19,27" fill="url(#${uid}a)"/>
            <polygon points="32,17 38,27 32,39 26,27" fill="#ecfeff"/>`;
          } else if (t <= 20) {
            // DIAMOND (钻石): Brilliant-cut amethyst faceted gem
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f5d0fe"/><stop offset="48%" stop-color="#a855f7"/><stop offset="100%" stop-color="#581c87"/></linearGradient>
            </defs>
            <polygon points="32,2 55,15 59,34 46,52 32,59 18,52 5,34 9,15" fill="#1e0b36" stroke="url(#${uid}a)" stroke-width="2.3"/>
            <polygon points="32,8 50,28 32,49 14,28" fill="url(#${uid}a)"/>
            <polygon points="32,14 43,28 32,42 21,28" fill="#3b0764"/>
            <polygon points="32,18 39,28 32,38 25,28" fill="#faf5ff"/>`;
          } else if (t <= 23) {
            // ASCENDANT (超凡): Emerald lotus-wing crest
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#d1fae5"/><stop offset="46%" stop-color="#10b981"/><stop offset="100%" stop-color="#065f46"/></linearGradient>
            </defs>
            <polygon points="32,2 44,12 60,14 53,34 45,51 32,59 19,51 11,34 4,14 20,12" fill="#06281e" stroke="url(#${uid}a)" stroke-width="2.3"/>
            <polygon points="32,9 47,26 32,49 17,26" fill="url(#${uid}a)"/>
            <polygon points="32,15 40,26 32,41 24,26" fill="#064e3b"/>
            <polygon points="32,19 37,26 32,35 27,26" fill="#ecfdf5"/>`;
          } else if (t <= 26) {
            // IMMORTAL (神话): Crimson-rose imperial flame crest
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fecdd3"/><stop offset="45%" stop-color="#e11d48"/><stop offset="100%" stop-color="#7f1d1d"/></linearGradient>
              <linearGradient id="${uid}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
            </defs>
            <polygon points="32,2 43,13 59,10 53,32 57,46 32,60 7,46 11,32 5,10 21,13" fill="#2c0812" stroke="url(#${uid}g)" stroke-width="2.2"/>
            <polygon points="32,8 48,27 32,50 16,27" fill="url(#${uid}a)"/>
            <polygon points="32,16 40,27 32,41 24,27" fill="#3b0714"/>
            <polygon points="32,20 36.5,27 32,36 27.5,27" fill="#fff1f2"/>`;
          } else {
            // CITRINE (黄晶战魂): Distinct Faceted Amber-Gold Citrine Lotus-Prism
            body = `<defs>
              <linearGradient id="${uid}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffbeb"/><stop offset="45%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#b45309"/></linearGradient>
              <linearGradient id="${uid}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#78350f"/><stop offset="100%" stop-color="#3b1806"/></linearGradient>
            </defs>
            <polygon points="32,3 54,18 50,46 32,61 14,46 10,18" fill="url(#${uid}b)" stroke="url(#${uid}a)" stroke-width="2.3"/>
            <polygon points="32,8 49,24 41,47 23,47 15,24" fill="url(#${uid}a)" fill-opacity="0.95"/>
            <polygon points="32,14 43,27 32,49 21,27" fill="#451a03"/>
            <polygon points="32,18 39,28 32,42 25,28" fill="#fef3c7"/>
            <polygon points="32,23 35.5,28 32,35 28.5,28" fill="#ffffff"/>`;
          }
          return `<svg class="val-rank-ico val-rank-ico-${size}" viewBox="0 0 64 64" aria-label="${escapeHtml(rankInfo.name)}">${body}${pips}</svg>`;
        }

        function renderLegendAssemblySvg(rankInfo) {
          const uid = 'rk40_asm';
          return `<svg class="val-rank-ico val-rank-ico-xl" viewBox="0 0 64 64" aria-label="${escapeHtml(rankInfo.name)}">
            <defs>
              <linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fffef2"/><stop offset="38%" stop-color="#fde047"/><stop offset="76%" stop-color="#d97706"/><stop offset="100%" stop-color="#92400e"/></linearGradient>
              <linearGradient id="${uid}v" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e9d5ff"/><stop offset="48%" stop-color="#9333ea"/><stop offset="100%" stop-color="#1e1b4b"/></linearGradient>
              <linearGradient id="${uid}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#ffffff"/><stop offset="50%" stop-color="#bae6fd"/><stop offset="100%" stop-color="#f59e0b"/></linearGradient>
              <radialGradient id="${uid}fl" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffffff" stop-opacity="1"/><stop offset="45%" stop-color="#fde047" stop-opacity="0.7"/><stop offset="100%" stop-color="#a855f7" stop-opacity="0"/></radialGradient>
            </defs>
            <g class="lg-part lg-part-shield">
              <polygon points="32,1 40,12 52,5 49,19 62,16 55,34 61,47 45,54 32,63 19,54 3,47 9,34 2,16 15,19 12,5 24,12" fill="#120724" stroke="url(#${uid}g)" stroke-width="2.2"/>
            </g>
            <g class="lg-part lg-part-wing-l">
              <polygon points="6,20 19,25 17,44 7,41" fill="url(#${uid}g)" fill-opacity="0.94"/>
            </g>
            <g class="lg-part lg-part-wing-r">
              <polygon points="58,20 45,25 47,44 57,41" fill="url(#${uid}g)" fill-opacity="0.94"/>
            </g>
            <g class="lg-part lg-part-crown">
              <polygon points="18,14 25,21 32,7 39,21 46,14 43,25 21,25" fill="url(#${uid}g)"/>
            </g>
            <g class="lg-part lg-part-gemframe">
              <polygon points="32,18 47,33 32,55 17,33" fill="url(#${uid}v)" stroke="url(#${uid}g)" stroke-width="2"/>
            </g>
            <g class="lg-part lg-part-core">
              <polygon points="32,24 40,34 32,47 24,34" fill="url(#${uid}c)"/>
              <polygon points="32,29 36,34 32,40 28,34" fill="#ffffff"/>
            </g>
            <circle class="lg-part lg-part-flash" cx="32" cy="32" r="28" fill="url(#${uid}fl)"/>
          </svg>`;
        }

        function renderIconHtml(rankInfo, size = 'sm') {
          if (rankInfo && Number(rankInfo.tier) >= 28) {
            return renderEliteRankSvg(rankInfo, size);
          }
          return renderBaseRankSvg(rankInfo, size);
        }

        function isValidIconMap(obj) {
          if (!obj || typeof obj !== 'object') return false;
          let validCount = 0;
          for (let t = 3; t <= 27; t++) {
            const entry = obj[String(t)];
            if (entry && typeof entry === 'object') {
              const s = typeof entry.small === 'string' ? entry.small : typeof entry.smallIcon === 'string' ? entry.smallIcon : '';
              const l = typeof entry.large === 'string' ? entry.large : typeof entry.largeIcon === 'string' ? entry.largeIcon : '';
              if (s.startsWith('http') || l.startsWith('http')) validCount += 1;
            }
          }
          return validCount >= 20;
        }

        function normalizeIconMap(obj) {
          const out = {};
          for (let t = 3; t <= 27; t++) {
            const entry = obj && obj[String(t)];
            if (!entry || typeof entry !== 'object') continue;
            const s = typeof entry.small === 'string' ? entry.small : typeof entry.smallIcon === 'string' ? entry.smallIcon : '';
            const l = typeof entry.large === 'string' ? entry.large : typeof entry.largeIcon === 'string' ? entry.largeIcon : '';
            if (s.startsWith('http') || l.startsWith('http')) {
              out[String(t)] = { small: s || l, large: l || s };
            }
          }
          return out;
        }

        function notifyIconsReady() {
          if (typeof UserProfile !== 'undefined' && UserProfile.render) UserProfile.render();
          if (typeof LiveLeaderboard !== 'undefined' && LiveLeaderboard.renderIfOpen) LiveLeaderboard.renderIfOpen();
        }

        function loadCachedSync() {
          const cached = safeGetJson(STORAGE_KEYS.valRanksCache, null);
          if (cached && cached.v === 1 && isValidIconMap(cached.icons)) {
            iconMap = normalizeIconMap(cached.icons);
            return true;
          }
          if (cached) {
            safeRemoveKey(STORAGE_KEYS.valRanksCache);
          }
          return false;
        }

        async function loadIcons(forceFetch = false) {
          if (!forceFetch && loadCachedSync()) {
            notifyIconsReady();
            return;
          }
          if (!API_URL || fetchInFlight) return;
          fetchInFlight = true;

          try {
            const res = await fetch(API_URL);
            if (!res.ok) return;
            const json = await res.json();
            const list = Array.isArray(json?.data) ? json.data : [];
            const latest = list.length > 0 ? list[list.length - 1] : null;
            const tiersArr = Array.isArray(latest?.tiers) ? latest.tiers : [];
            const mapped = {};
            tiersArr.forEach((t) => {
              const num = Number(t?.tier);
              const smallUrl = typeof t?.smallIcon === 'string' ? t.smallIcon : '';
              const largeUrl = typeof t?.largeIcon === 'string' ? t.largeIcon : '';
              if (num >= 3 && num <= 27 && (smallUrl.startsWith('http') || largeUrl.startsWith('http'))) {
                mapped[String(num)] = {
                  small: smallUrl || largeUrl,
                  large: largeUrl || smallUrl,
                };
              }
            });
            if (Object.keys(mapped).length >= 20) {
              iconMap = mapped;
              safeSetJson(STORAGE_KEYS.valRanksCache, { v: 1, icons: mapped });
              notifyIconsReady();
            }
          } catch (_) {
            // Offline fallback badges remain active gracefully
          } finally {
            fetchInFlight = false;
          }
        }

        // Artistic 9-Rank Living Shui-Mo Background Engine (Iron -> Radiant)
        const RankUpArt = (() => {
          let rafId = null;
          let canvas = null;
          let ctx = null;
          let w = 0;
          let h = 0;
          let startAt = 0;
          let family = 'gold';
          let particles = [];
          let ribbons = [];
          let isMob = false;

          function getFamily(tier) {
            if (tier <= 5) return 'iron';
            if (tier <= 8) return 'bronze';
            if (tier <= 11) return 'silver';
            if (tier <= 14) return 'gold';
            if (tier <= 17) return 'platinum';
            if (tier <= 20) return 'diamond';
            if (tier <= 23) return 'ascendant';
            if (tier <= 26) return 'immortal';
            if (tier === 27) return 'radiant';
            if (tier <= 30) return 'radiant_ember';
            if (tier <= 33) return 'vanguard';
            if (tier <= 36) return 'sovereign';
            if (tier <= 39) return 'zenith';
            return 'legend';
          }

          function resize() {
            if (!canvas) return;
            w = window.innerWidth || 800;
            h = window.innerHeight || 600;
            isMob = w < 768;
            const dpr = Math.min(window.devicePixelRatio || 1, isMob ? 1.5 : 2);
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          }

          function seed() {
            particles = [];
            ribbons = [];
            const highTier = ['radiant', 'radiant_ember', 'vanguard', 'sovereign', 'zenith', 'legend'].includes(family);
            const count = family === 'legend'
              ? (isMob ? 42 : 84)
              : (isMob ? (highTier ? 28 : 18) : (highTier ? 52 : 34));
            for (let i = 0; i < count; i++) {
              particles.push({
                x: Math.random() * w,
                y: Math.random() * h,
                r: 1.8 + Math.random() * 4.8,
                ang: (i / count) * Math.PI * 2,
                speed: 70 + Math.random() * 160,
                phase: Math.random() * Math.PI * 2,
                rot: Math.random() * Math.PI * 2,
                vrot: (Math.random() - 0.5) * 0.04,
                alpha: 0.24 + Math.random() * 0.55,
              });
            }
            for (let i = 0; i < 4; i++) {
              ribbons.push({
                yRatio: 0.22 + i * 0.18,
                amp: 16 + i * 10,
                speed: 0.55 + i * 0.22,
                phase: i * 1.4,
                width: 1.4 + (i % 2) * 1.1,
              });
            }
          }

          function drawMountain(yBase, amp, freq, phase, fill) {
            ctx.beginPath();
            ctx.moveTo(0, h);
            const step = isMob ? 56 : 36;
            for (let x = 0; x <= w + step; x += step) {
              const y = yBase + Math.sin(x * freq + phase) * amp + Math.cos(x * freq * 0.52 - phase) * (amp * 0.45);
              ctx.lineTo(x, y);
            }
            ctx.lineTo(w, h);
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
          }

          function drawStar4(x, y, size, color) {
            ctx.fillStyle = color;
            ctx.beginPath();
            ctx.moveTo(x, y - size);
            ctx.lineTo(x + size * 0.24, y - size * 0.24);
            ctx.lineTo(x + size, y);
            ctx.lineTo(x + size * 0.24, y + size * 0.24);
            ctx.lineTo(x, y + size);
            ctx.lineTo(x - size * 0.24, y + size * 0.24);
            ctx.lineTo(x - size, y);
            ctx.lineTo(x - size * 0.24, y - size * 0.24);
            ctx.closePath();
            ctx.fill();
          }

          function drawFrame(now) {
            if (!ctx) return;
            const t = (now - startAt) * 0.001;
            const isLdm = document.body.classList.contains('ldm-mode');
            ctx.clearRect(0, 0, w, h);

            const iconStackEl = dom.rankupOverlay && dom.rankupOverlay.querySelector('.rankup-icon-stack');
            const iconRect = iconStackEl ? iconStackEl.getBoundingClientRect() : null;
            const cx = iconRect && iconRect.width > 0 ? iconRect.left + iconRect.width * 0.5 : w * 0.5;
            const cy = iconRect && iconRect.height > 0 ? iconRect.top + iconRect.height * 0.5 : h * 0.44;
            const minDim = Math.min(w, h);



            if (family === 'iron') {
              // 1. IRON: Quiet forged ink peaks & slow drifting ash motes
              drawMountain(h * 0.72, 30, 0.0045, 0.6 + t * 0.07, 'rgba(61,68,78,0.12)');
              drawMountain(h * 0.81, 22, 0.0065, 2.2 - t * 0.09, 'rgba(42,48,56,0.15)');
              particles.forEach((p) => {
                p.x = (p.x + 0.32 + Math.sin(t + p.phase) * 0.18 + w) % w;
                p.y = (p.y - 0.2 + h) % h;
                ctx.fillStyle = `rgba(61,68,78,${(p.alpha * 0.52).toFixed(3)})`;
                ctx.fillRect(p.x, p.y, p.r * 1.1, p.r * 1.1);
              });

            } else if (family === 'bronze') {
              // 2. BRONZE: Warm autumn peaks & diagonal bronze ginkgo leaves
              drawMountain(h * 0.78, 26, 0.004, 1.1 + t * 0.07, 'rgba(138,88,46,0.13)');
              particles.forEach((p) => {
                p.x = (p.x + 0.85 + Math.sin(t * 1.3 + p.phase) * 0.45 + w) % w;
                p.y = (p.y + 0.6 + h) % h;
                p.rot += p.vrot;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = `rgba(156,107,67,${(p.alpha * 0.74).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(-p.r * 1.4, -p.r * 1.6, 0, -p.r * 2.1);
                ctx.quadraticCurveTo(p.r * 1.4, -p.r * 1.6, 0, 0);
                ctx.fill();
                ctx.restore();
              });

            } else if (family === 'silver') {
              // 3. SILVER: Crisp lunar mirror halo, silver crescent arc & silk ink waves
              const moonG = ctx.createRadialGradient(cx, cy, minDim * 0.03, cx, cy, minDim * 0.42);
              moonG.addColorStop(0, 'rgba(255,255,255,0.72)');
              moonG.addColorStop(0.55, 'rgba(110,124,138,0.16)');
              moonG.addColorStop(1, 'rgba(110,124,138,0)');
              ctx.fillStyle = moonG;
              ctx.beginPath(); ctx.arc(cx, cy, minDim * 0.42, 0, Math.PI * 2); ctx.fill();
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(t * 0.25);
              ctx.strokeStyle = 'rgba(72,94,116,0.34)';
              ctx.lineWidth = 2;
              ctx.beginPath(); ctx.arc(0, 0, minDim * 0.25, -0.4, Math.PI * 0.85); ctx.stroke();
              ctx.restore();
              ribbons.forEach((r) => {
                ctx.beginPath();
                for (let x = 0; x <= w; x += 28) {
                  const y = h * r.yRatio + Math.sin(x * 0.0055 + t * r.speed + r.phase) * r.amp;
                  if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
                }
                ctx.strokeStyle = 'rgba(67,86,105,0.18)';
                ctx.lineWidth = r.width * 2;
                ctx.stroke();
              });

            } else if (family === 'gold') {
              // 4. GOLD: Gilded calligraphy ink sweep, golden octagon seal & rising gold flakes
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(-t * 0.16);
              ctx.strokeStyle = 'rgba(184,132,20,0.34)';
              ctx.lineWidth = 1.8;
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                const ox = Math.cos(a) * minDim * 0.27;
                const oy = Math.sin(a) * minDim * 0.27;
                if (k === 0) ctx.moveTo(ox, oy); else ctx.lineTo(ox, oy);
              }
              ctx.closePath();
              ctx.stroke();
              ctx.restore();
              particles.forEach((p, idx) => {
                p.y = (p.y - 0.72 + h) % h;
                p.x = (p.x + Math.sin(t * 1.4 + p.phase) * 0.55 + w) % w;
                if (idx % 4 === 0) drawStar4(p.x, p.y, p.r * 1.4, `rgba(196,141,22,${(p.alpha * 0.85).toFixed(3)})`);
                else {
                  ctx.fillStyle = `rgba(218,164,34,${(p.alpha * 0.72).toFixed(3)})`;
                  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2); ctx.fill();
                }
              });

            } else if (family === 'platinum') {
              // 5. PLATINUM: Sharp jade-teal sonar rings, crisp diagonal light needles & bamboo leaves
              for (let k = 0; k < 4; k++) {
                const rad = ((t * 68 + k * (minDim * 0.14)) % (minDim * 0.56)) + 36;
                const a = Math.max(0, 1 - rad / (minDim * 0.56)) * 0.36;
                ctx.strokeStyle = `rgba(21,126,142,${a.toFixed(3)})`;
                ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
              }
              particles.forEach((p) => {
                p.x = (p.x - 1.1 + w) % w;
                p.y = (p.y + 0.75 + h) % h;
                p.rot += p.vrot;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = `rgba(27,148,162,${(p.alpha * 0.72).toFixed(3)})`;
                ctx.beginPath(); ctx.ellipse(0, 0, p.r * 2.1, p.r * 0.42, 0, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
              });

            } else if (family === 'diamond') {
              // 6. DIAMOND: Razor amethyst crystal hex-prism, refracted light shards & floating diamonds
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(t * 0.24);
              for (let k = 0; k < 6; k++) {
                ctx.rotate(Math.PI / 3);
                ctx.strokeStyle = 'rgba(148,68,196,0.34)';
                ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(minDim * 0.13, 0);
                ctx.lineTo(minDim * 0.42, 0);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(255,255,255,0.65)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(minDim * 0.22, -minDim * 0.04);
                ctx.lineTo(minDim * 0.30, 0);
                ctx.lineTo(minDim * 0.22, minDim * 0.04);
                ctx.stroke();
              }
              ctx.restore();
              particles.forEach((p) => {
                p.y = (p.y - 0.75 + h) % h;
                p.rot += p.vrot * 1.4;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = `rgba(156,82,190,${(p.alpha * 0.76).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(0, -p.r * 1.5); ctx.lineTo(p.r * 0.85, 0);
                ctx.lineTo(0, p.r * 1.5); ctx.lineTo(-p.r * 0.85, 0);
                ctx.closePath(); ctx.fill();
                ctx.restore();
              });

            } else if (family === 'ascendant') {
              // 7. EMERALD (翡翠): Crisp double jade Moon-Gate rings, lotus geometry & rising emerald wisps
              ctx.save();
              ctx.translate(cx, cy);
              ctx.strokeStyle = 'rgba(20,138,88,0.38)';
              ctx.lineWidth = 2.2;
              ctx.beginPath(); ctx.arc(0, 0, minDim * 0.31, 0, Math.PI * 2); ctx.stroke();
              ctx.rotate(t * 0.26);
              ctx.setLineDash([14, 10]);
              ctx.strokeStyle = 'rgba(34,179,116,0.44)';
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.arc(0, 0, minDim * 0.36, 0, Math.PI * 2); ctx.stroke();
              ctx.setLineDash([]);
              for (let k = 0; k < 8; k++) {
                ctx.rotate(Math.PI / 4);
                ctx.strokeStyle = 'rgba(22,148,96,0.28)';
                ctx.beginPath();
                ctx.moveTo(minDim * 0.16, 0);
                ctx.quadraticCurveTo(minDim * 0.24, minDim * 0.05, minDim * 0.31, 0);
                ctx.quadraticCurveTo(minDim * 0.24, -minDim * 0.05, minDim * 0.16, 0);
                ctx.stroke();
              }
              ctx.restore();
              particles.forEach((p, idx) => {
                p.y = (p.y - 0.95 + h) % h;
                p.x = (p.x + Math.cos(t * 1.6 + p.phase) * 0.65 + w) % w;
                if (idx % 3 === 0) drawStar4(p.x, p.y, p.r * 1.5, `rgba(26,168,108,${(p.alpha * 0.88).toFixed(3)})`);
                else {
                  ctx.fillStyle = `rgba(34,179,116,${(p.alpha * 0.72).toFixed(3)})`;
                  ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2); ctx.fill();
                }
              });

            } else if (family === 'immortal') {
              // 8. RUBY (红宝): Crimson eclipse halo, twin razor ink-flame arcs & surging ruby sparks
              const ecl = ctx.createRadialGradient(cx, cy, minDim * 0.04, cx, cy, minDim * 0.44);
              ecl.addColorStop(0, 'rgba(214,42,74,0.32)');
              ecl.addColorStop(0.55, 'rgba(158,28,52,0.12)');
              ecl.addColorStop(1, 'rgba(158,28,52,0)');
              ctx.fillStyle = ecl;
              ctx.beginPath(); ctx.arc(cx, cy, minDim * 0.44, 0, Math.PI * 2); ctx.fill();
              ctx.save();
              ctx.translate(cx, cy);
              for (let s = 0; s < 2; s++) {
                ctx.save();
                ctx.rotate(t * (s === 0 ? -0.48 : 0.62) + s * Math.PI);
                ctx.strokeStyle = s === 0 ? 'rgba(196,34,62,0.52)' : 'rgba(255,148,168,0.55)';
                ctx.lineWidth = s === 0 ? 3.5 : 1.8;
                ctx.lineCap = 'round';
                ctx.beginPath(); ctx.arc(0, 0, minDim * (0.25 + s * 0.07), 0.15, Math.PI * 1.25); ctx.stroke();
                ctx.restore();
              }
              ctx.restore();
              particles.forEach((p, idx) => {
                p.y = (p.y - (1.25 + (idx % 3) * 0.35) + h) % h;
                p.x = (p.x + Math.sin(t * 2.2 + p.phase) * 0.9 + w) % w;
                drawStar4(p.x, p.y, p.r * (idx % 3 === 0 ? 1.55 : 0.9), `rgba(214,44,76,${(p.alpha * 0.9).toFixed(3)})`);
              });

            } else if (family === 'radiant') {
              // 9. CITRINE (黄晶战魂): Grand celestial sun-wheel, golden shockwaves & orbiting light orbs
              const pulse = 1 + Math.sin(t * 2.8) * 0.05;
              const sun = ctx.createRadialGradient(cx, cy, minDim * 0.03, cx, cy, minDim * 0.56 * pulse);
              sun.addColorStop(0, 'rgba(255,254,242,0.96)');
              sun.addColorStop(0.28, 'rgba(252,222,120,0.46)');
              sun.addColorStop(0.62, 'rgba(232,178,42,0.20)');
              sun.addColorStop(1, 'rgba(232,178,42,0)');
              ctx.fillStyle = sun;
              ctx.beginPath(); ctx.arc(cx, cy, minDim * 0.56 * pulse, 0, Math.PI * 2); ctx.fill();

              if (t < 0.8) {
                ctx.fillStyle = `rgba(255,250,224,${(Math.pow(1 - t / 0.8, 2) * 0.52).toFixed(3)})`;
                ctx.fillRect(0, 0, w, h);
              }
              for (let k = 0; k < 4; k++) {
                const rad = ((t * 96 + k * (minDim * 0.16)) % (minDim * 0.66)) + minDim * 0.08;
                const a = Math.max(0, 1 - rad / (minDim * 0.68)) * 0.42;
                ctx.strokeStyle = k % 2 === 0 ? `rgba(212,152,18,${a.toFixed(3)})` : `rgba(255,255,255,${(a * 1.4).toFixed(3)})`;
                ctx.lineWidth = k % 2 === 0 ? 2.4 : 1.5;
                ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
              }
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(t * 0.24);
              for (let k = 0; k < 16; k++) {
                ctx.rotate(Math.PI / 8);
                ctx.strokeStyle = k % 2 === 0 ? 'rgba(204,144,16,0.36)' : 'rgba(255,255,255,0.68)';
                ctx.lineWidth = k % 2 === 0 ? 2.4 : 1.3;
                ctx.beginPath(); ctx.moveTo(minDim * 0.11, 0); ctx.lineTo(minDim * (k % 2 === 0 ? 0.52 : 0.36), 0); ctx.stroke();
              }
              ctx.restore();
              particles.forEach((p, idx) => {
                p.y = (p.y - (1.15 + p.r * 0.16) + h) % h;
                p.x = (p.x + Math.sin(t * 2 + p.phase) * 0.75 + w) % w;
                const tw = 0.6 + 0.4 * Math.sin(t * 4.2 + p.phase);
                drawStar4(p.x, p.y, p.r * (idx % 3 === 0 ? 1.65 : 0.95) * tw, `rgba(218,158,18,${(p.alpha * 0.95).toFixed(3)})`);
              });

            } else if (family === 'radiant_ember') {
              // 10. CITRINE 1-3 (黄晶一–三): Blazing solar-flare ring, sharp flame needles & ember vortex
              const pulse = 1 + Math.sin(t * 3.4) * 0.07;
              const g = ctx.createRadialGradient(cx, cy, minDim * 0.02, cx, cy, minDim * 0.62 * pulse);
              g.addColorStop(0, 'rgba(255,248,218,0.94)');
              g.addColorStop(0.32, 'rgba(245,126,32,0.52)');
              g.addColorStop(0.68, 'rgba(186,38,18,0.22)');
              g.addColorStop(1, 'rgba(186,38,18,0)');
              ctx.fillStyle = g;
              ctx.beginPath(); ctx.arc(cx, cy, minDim * 0.62 * pulse, 0, Math.PI * 2); ctx.fill();
              if (t < 0.75) {
                ctx.fillStyle = `rgba(255,214,132,${(Math.pow(1 - t / 0.75, 2) * 0.48).toFixed(3)})`;
                ctx.fillRect(0, 0, w, h);
              }
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(-t * 0.42);
              for (let k = 0; k < 12; k++) {
                ctx.rotate(Math.PI / 6);
                ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,142,46,0.62)' : 'rgba(255,232,162,0.72)';
                ctx.lineWidth = k % 2 === 0 ? 2.6 : 1.4;
                ctx.beginPath(); ctx.moveTo(minDim * 0.16, 0); ctx.lineTo(minDim * 0.48, 0); ctx.stroke();
              }
              ctx.restore();
              for (let k = 0; k < 3; k++) {
                const rad = ((t * 124 + k * (minDim * 0.2)) % (minDim * 0.66)) + 26;
                const a = Math.max(0, 1 - rad / (minDim * 0.66)) * 0.64;
                ctx.strokeStyle = `rgba(255,152,64,${a.toFixed(3)})`;
                ctx.lineWidth = 2.6;
                ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
              }
              particles.forEach((p, idx) => {
                p.y -= 1.85 + (idx % 3) * 0.55;
                p.x += Math.sin(t * 2.8 + p.phase) * 1.1;
                if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
                drawStar4(p.x, p.y, p.r * 1.35, idx % 2 === 0 ? `rgba(255,222,128,${p.alpha.toFixed(3)})` : `rgba(240,78,34,${p.alpha.toFixed(3)})`);
              });

            } else if (family === 'vanguard') {
              // 11. VANGUARD (赤霄 / 先锋): Razor crimson-gold dragon-blade cross-slashes & lightning arcs
              const g = ctx.createRadialGradient(cx, cy, minDim * 0.02, cx, cy, minDim * 0.66);
              g.addColorStop(0, 'rgba(255,222,148,0.62)');
              g.addColorStop(0.34, 'rgba(218,32,42,0.42)');
              g.addColorStop(1, 'rgba(20,3,5,0)');
              ctx.fillStyle = g;
              ctx.beginPath(); ctx.arc(cx, cy, minDim * 0.66, 0, Math.PI * 2); ctx.fill();
              if (t < 0.65) {
                ctx.fillStyle = `rgba(255,120,96,${(Math.pow(1 - t / 0.65, 2) * 0.45).toFixed(3)})`;
                ctx.fillRect(0, 0, w, h);
              }
              ctx.save();
              ctx.translate(cx, cy);
              if (!isLdm && !isMob) { ctx.shadowColor = '#ff4238'; ctx.shadowBlur = 16; }
              for (let s = 0; s < 3; s++) {
                ctx.save();
                ctx.rotate(t * (s % 2 === 0 ? 1.15 : -0.95) + s * (Math.PI * 0.66));
                const r = minDim * (0.21 + s * 0.075);
                ctx.strokeStyle = s === 1 ? 'rgba(255,224,132,0.88)' : 'rgba(255,68,54,0.86)';
                ctx.lineWidth = s === 0 ? 4.8 : 2.6;
                ctx.lineCap = 'round';
                ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 1.1); ctx.stroke();
                ctx.restore();
              }
              // Crisp crossed blade beams
              for (let b = 0; b < 2; b++) {
                ctx.save();
                ctx.rotate((b === 0 ? -0.45 : 0.45) + Math.sin(t * 2) * 0.02);
                ctx.strokeStyle = 'rgba(255,232,168,0.52)';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(-minDim * 0.56, 0); ctx.lineTo(minDim * 0.56, 0); ctx.stroke();
                ctx.restore();
              }
              ctx.restore();
              particles.forEach((p, idx) => {
                p.y -= 2.4 + (idx % 3) * 0.7;
                p.x += Math.cos(t * 2.4 + p.phase) * 1.3;
                if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
                drawStar4(p.x, p.y, p.r * 1.45, idx % 3 === 0 ? `rgba(255,234,148,${p.alpha.toFixed(3)})` : `rgba(255,66,58,${p.alpha.toFixed(3)})`);
              });

            } else if (family === 'sovereign') {
              // 12. SOVEREIGN (帝尊): Imperial violet-gold sacred mandala, counter-rotating squares & orbiting royal seals
              const g = ctx.createRadialGradient(cx, cy, minDim * 0.02, cx, cy, minDim * 0.68);
              g.addColorStop(0, 'rgba(255,244,204,0.72)');
              g.addColorStop(0.34, 'rgba(176,72,226,0.42)');
              g.addColorStop(1, 'rgba(18,6,30,0)');
              ctx.fillStyle = g;
              ctx.beginPath(); ctx.arc(cx, cy, minDim * 0.68, 0, Math.PI * 2); ctx.fill();
              if (t < 0.7) {
                ctx.fillStyle = `rgba(232,178,255,${(Math.pow(1 - t / 0.7, 2) * 0.42).toFixed(3)})`;
                ctx.fillRect(0, 0, w, h);
              }
              ctx.save();
              ctx.translate(cx, cy);
              if (!isLdm && !isMob) { ctx.shadowColor = '#f7d774'; ctx.shadowBlur = 14; }
              for (let k = 0; k < 3; k++) {
                ctx.save();
                ctx.rotate(t * (k % 2 === 0 ? 0.42 : -0.36) + k * 0.52);
                const sz = minDim * (0.20 + k * 0.065);
                ctx.strokeStyle = k % 2 === 0 ? 'rgba(255,224,126,0.78)' : 'rgba(218,142,255,0.68)';
                ctx.lineWidth = k === 0 ? 2.4 : 1.7;
                ctx.strokeRect(-sz, -sz, sz * 2, sz * 2);
                ctx.restore();
              }
              // Outer royal crown ring with 8 diamond nodes
              ctx.rotate(t * 0.2);
              ctx.strokeStyle = 'rgba(255,232,152,0.52)';
              ctx.lineWidth = 1.6;
              ctx.beginPath(); ctx.arc(0, 0, minDim * 0.42, 0, Math.PI * 2); ctx.stroke();
              for (let k = 0; k < 8; k++) {
                const a = (k / 8) * Math.PI * 2;
                drawStar4(Math.cos(a) * minDim * 0.42, Math.sin(a) * minDim * 0.42, 7.5, '#ffe89c');
              }
              ctx.restore();
              particles.forEach((p, idx) => {
                p.y -= 1.3 + (idx % 3) * 0.4;
                p.x += Math.sin(t * 2.1 + p.phase) * 0.9;
                if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
                drawStar4(p.x, p.y, p.r * 1.5, idx % 2 === 0 ? `rgba(255,230,138,${p.alpha.toFixed(3)})` : `rgba(226,156,255,${p.alpha.toFixed(3)})`);
              });

            } else if (family === 'zenith') {
              // 13. APEX (巅峰一–三): Pinnacle obsidian-platinum eclipse, 24 razor god-rays,
              //     twin shockwaves, celestial starlight ribbon & sharp platinum starbursts
              const g = ctx.createRadialGradient(cx, cy, minDim * 0.02, cx, cy, minDim * 0.74);
              g.addColorStop(0, 'rgba(255,255,248,0.96)');
              g.addColorStop(0.22, 'rgba(255,228,138,0.48)');
              g.addColorStop(0.55, 'rgba(180,142,46,0.16)');
              g.addColorStop(1, 'rgba(8,8,14,0)');
              ctx.fillStyle = g;
              ctx.beginPath(); ctx.arc(cx, cy, minDim * 0.74, 0, Math.PI * 2); ctx.fill();

              // Crisp platinum detonation flash (first 0.75s)
              if (t < 0.75) {
                ctx.fillStyle = `rgba(255,254,244,${(Math.pow(1 - t / 0.75, 2) * 0.68).toFixed(3)})`;
                ctx.fillRect(0, 0, w, h);
              }

              // Twin sharp expanding shockwave rings
              for (let k = 0; k < 3; k++) {
                const rad = ((t * 145 + k * (minDim * 0.24)) % (minDim * 0.74)) + minDim * 0.06;
                const a = Math.max(0, 1 - rad / (minDim * 0.76)) * 0.72;
                ctx.strokeStyle = k === 0 ? `rgba(255,255,255,${a.toFixed(3)})` : `rgba(247,215,116,${(a * 0.85).toFixed(3)})`;
                ctx.lineWidth = k === 0 ? 2.8 : 1.6;
                ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke();
              }

              // 24 razor-sharp celestial platinum & gold rays
              ctx.save();
              ctx.translate(cx, cy);
              if (!isLdm && !isMob) { ctx.shadowColor = '#fff4cc'; ctx.shadowBlur = 16; }
              ctx.rotate(t * 0.22);
              for (let r = 0; r < 24; r++) {
                ctx.rotate(Math.PI / 12);
                ctx.strokeStyle = r % 3 === 0 ? 'rgba(255,255,255,0.64)' : 'rgba(247,215,116,0.34)';
                ctx.lineWidth = r % 3 === 0 ? 2.2 : 1.1;
                ctx.beginPath();
                ctx.moveTo(minDim * 0.13, 0);
                ctx.lineTo(minDim * (r % 3 === 0 ? 0.60 : 0.42), 0);
                ctx.stroke();
              }
              // Counter-rotating obsidian-platinum eclipse halo
              ctx.rotate(-t * 0.52);
              ctx.strokeStyle = 'rgba(255,248,220,0.82)';
              ctx.lineWidth = 2.4;
              ctx.beginPath(); ctx.arc(0, 0, minDim * 0.27, 0.2, Math.PI * 1.15); ctx.stroke();
              ctx.beginPath(); ctx.arc(0, 0, minDim * 0.27, Math.PI + 0.2, Math.PI * 2.15); ctx.stroke();
              ctx.restore();

              // High-clarity platinum & gold 4-point starbursts
              particles.forEach((p, idx) => {
                p.y -= 1.65 + (idx % 3) * 0.45;
                p.x += Math.sin(t * 2.4 + p.phase) * 0.9;
                if (p.y < -14) { p.y = h + 14; p.x = Math.random() * w; }
                const tw = 0.65 + 0.35 * Math.sin(t * 5 + p.phase);
                drawStar4(p.x, p.y, p.r * 1.75 * tw, idx % 2 === 0 ? `rgba(255,255,255,${p.alpha.toFixed(3)})` : `rgba(247,215,116,${p.alpha.toFixed(3)})`);
              });
            } else {
              // 14. LEGEND (传奇 · SERVER HIGHEST): Clean Cosmic Assembly Canvas (ZERO cluttered circles/squares)
              //     Phase 1 (0..2.9s): Fine golden/violet energy shards converging cleanly into the center
              //     Phase 2 (2.9..3.9s): Single crisp golden-white fusion flash + outward radial spark burst
              //     Phase 3 (3.0..9.2s): Soft royal nebula glow behind emblem + tranquil rising golden stardust
              const breath = 0.94 + 0.06 * Math.sin(t * 2.1);
              const auraR = minDim * (t < 2.9 ? 0.34 + (t / 2.9) * 0.22 : 0.56 * breath);
              const g = ctx.createRadialGradient(cx, cy, minDim * 0.02, cx, cy, auraR);
              g.addColorStop(0, t >= 2.9 ? 'rgba(255,250,224,0.52)' : 'rgba(253,224,71,0.28)');
              g.addColorStop(0.38, 'rgba(147,51,234,0.24)');
              g.addColorStop(1, 'rgba(6,3,13,0)');
              ctx.fillStyle = g;
              ctx.beginPath(); ctx.arc(cx, cy, auraR, 0, Math.PI * 2); ctx.fill();

              // Phase 1: Clean converging energy shards streaming into center as 6 logo pieces fly in
              if (t < 2.95) {
                const gatherP = Math.min(1, t / 2.9);
                ctx.save();
                ctx.translate(cx, cy);
                particles.forEach((p, idx) => {
                  const prog = ((t * 0.95 + (idx / particles.length)) % 1);
                  const rFar = minDim * (0.68 - prog * 0.62);
                  const rNear = Math.max(6, rFar - minDim * 0.09);
                  const ang = p.ang + t * 0.25;
                  const al = Math.sin(prog * Math.PI) * 0.72 * (1 - gatherP * 0.15);
                  ctx.strokeStyle = idx % 3 === 0
                    ? `rgba(255,252,232,${al.toFixed(3)})`
                    : idx % 2 === 0
                      ? `rgba(253,224,71,${al.toFixed(3)})`
                      : `rgba(192,132,252,${al.toFixed(3)})`;
                  ctx.lineWidth = idx % 4 === 0 ? 2.2 : 1.3;
                  ctx.beginPath();
                  ctx.moveTo(Math.cos(ang) * rFar, Math.sin(ang) * rFar);
                  ctx.lineTo(Math.cos(ang) * rNear, Math.sin(ang) * rNear);
                  ctx.stroke();
                });
                ctx.restore();
              }

              // Phase 2: Single crisp core-lock flash + clean radial spark burst right when core slams in (t ~ 2.92s)
              if (t >= 2.90 && t < 4.15) {
                const bt = (t - 2.90) / 1.25;
                if (bt < 0.55) {
                  const fl = Math.pow(1 - bt / 0.55, 2);
                  ctx.fillStyle = `rgba(255,250,224,${(fl * 0.58).toFixed(3)})`;
                  ctx.fillRect(0, 0, w, h);
                }
                const ease = 1 - Math.pow(1 - bt, 3);
                const fade = Math.max(0, 1 - bt);
                ctx.save();
                ctx.translate(cx, cy);
                particles.forEach((p, idx) => {
                  const dist = ease * (minDim * (0.28 + (idx % 5) * 0.11));
                  const sx = Math.cos(p.ang) * dist;
                  const sy = Math.sin(p.ang) * dist;
                  const sz = (1.6 + (idx % 3) * 1.1) * (0.4 + 0.6 * fade);
                  const col = idx % 3 === 0 ? '255,255,255' : idx % 2 === 0 ? '253,224,71' : '216,180,254';
                  drawStar4(sx, sy, sz * 1.6, `rgba(${col},${(fade * 0.92).toFixed(3)})`);
                });
                ctx.restore();
              }

              // Phase 3: Clean ambient cosmic starfield & gentle upward golden dust (uncluttered showcase)
              const starPalette = ['255,255,255', '253,224,71', '216,180,254'];
              particles.forEach((p, idx) => {
                p.y -= t >= 2.9 ? (0.85 + (idx % 3) * 0.3) : 0.3;
                p.x += Math.sin(t * 1.4 + p.phase) * 0.45;
                if (p.y < -12) { p.y = h + 12; p.x = Math.random() * w; }
                const tw = 0.45 + 0.55 * Math.sin(t * 3.4 + p.phase);
                const col = starPalette[idx % starPalette.length];
                const baseA = t >= 2.9 ? p.alpha * 0.85 : p.alpha * 0.42;
                drawStar4(p.x, p.y, p.r * 1.15 * tw, `rgba(${col},${baseA.toFixed(3)})`);
              });
            }

            rafId = requestAnimationFrame(drawFrame);
          }

          function start(tier) {
            stop();
            canvas = document.getElementById('rankup-bg-canvas');
            if (!canvas) return;
            ctx = canvas.getContext('2d');
            if (!ctx) return;
            family = getFamily(Number(tier) || 3);
            resize();
            seed();
            startAt = performance.now();
            rafId = requestAnimationFrame(drawFrame);
          }

          function stop() {
            if (rafId) {
              cancelAnimationFrame(rafId);
              rafId = null;
            }
            if (ctx && canvas) {
              ctx.clearRect(0, 0, canvas.width, canvas.height);
            }
          }

          return { start, stop };
        })();

        function dismissRankUp() {
          if (!dom.rankupOverlay) return;
          if (autoCloseTimer) { clearTimeout(autoCloseTimer); autoCloseTimer = null; }
          if (finishHideTimer) { clearTimeout(finishHideTimer); finishHideTimer = null; }
          if (dom.rankupOverlay.classList.contains('hidden')) return;
          dom.rankupOverlay.classList.remove('open');
          dom.rankupOverlay.classList.add('closing');
          finishHideTimer = setTimeout(() => {
            finishHideTimer = null;
            RankUpArt.stop();
            if (dom.rankupOverlay) {
              dom.rankupOverlay.classList.add('hidden');
              dom.rankupOverlay.classList.remove('closing');
            }
            const devO = document.getElementById('dev-login-intro');
            const admO = document.getElementById('admin-login-intro');
            const otherActive =
              (devO && devO.getAttribute('aria-hidden') === 'false') ||
              (admO && admO.getAttribute('aria-hidden') === 'false');
            if (!otherActive) {
              document.documentElement.classList.remove('intro-fullscreen-lock');
              document.body.classList.remove('intro-fullscreen-lock');
            }
          }, 290);
        }

        function showRankUp(oldRank, newRank) {
          if (typeof DuelEngine !== 'undefined' && ((DuelEngine.isPlaying && DuelEngine.isPlaying()) || (DuelEngine.isActive && DuelEngine.isActive()))) {
            return;
          }
          if (!dom.rankupOverlay || !newRank) return;
          if (autoCloseTimer) { clearTimeout(autoCloseTimer); autoCloseTimer = null; }
          if (finishHideTimer) { clearTimeout(finishHideTimer); finishHideTimer = null; }

          const tNumRu = Number(newRank.tier) || 0;
          const postRuCol = tNumRu >= 37 ? '#FFF4CC' : tNumRu >= 34 ? '#FFE08A' : tNumRu >= 31 ? '#FFD67A' : tNumRu >= 28 ? '#6B1A06' : (newRank.ruColor || newRank.color);
          dom.rankupOverlay.style.setProperty('--ru-bg-center', newRank.bgCenter || '#FCF5DF');
          dom.rankupOverlay.style.setProperty('--ru-bg-edge', newRank.bgEdge || '#F4E2B5');
          dom.rankupOverlay.style.setProperty('--ru-color', postRuCol);
          if (dom.rankupOldIcon) {
            dom.rankupOldIcon.innerHTML = oldRank ? renderIconHtml(oldRank, 'xl') : '';
          }
          if (dom.rankupNewIcon) {
            dom.rankupNewIcon.innerHTML = (Number(newRank.tier) || 0) >= 40
              ? renderLegendAssemblySvg(newRank)
              : renderIconHtml(newRank, 'xl');
          }
          if (dom.rankupTierTitle) {
            dom.rankupTierTitle.innerHTML = renderNameHtml(newRank);
          }
          const tNum = Number(newRank.tier) || 0;
          const isRad = tNum === 27;
          const isLegend = tNum >= 40;
          const isPostRad = tNum >= 28 && !isLegend;
          const cutinBanner = document.getElementById('rankup-cutin-banner');
          if (cutinBanner) {
            cutinBanner.textContent = isLegend
              ? '至高传奇 · SERVER HIGHEST · LEGEND'
              : `恭喜 · ${newRank.zh || newRank.en || ''} · 晋级`;
          }
          const kickerEl = dom.rankupOverlay && dom.rankupOverlay.querySelector('.rankup-kicker');
          if (kickerEl) {
            kickerEl.textContent = isLegend
              ? '✦ CHÍ TÔN TOÀN SERVER · SERVER HIGHEST ✦'
              : '段位晋升 · RANK UP';
          }
          const ruFam =
            tNum <= 5 ? 'iron' :
            tNum <= 8 ? 'bronze' :
            tNum <= 11 ? 'silver' :
            tNum <= 14 ? 'gold' :
            tNum <= 17 ? 'platinum' :
            tNum <= 20 ? 'diamond' :
            tNum <= 23 ? 'ascendant' :
            tNum <= 26 ? 'immortal' :
            tNum === 27 ? 'radiant' :
            tNum <= 30 ? 'radiant_ember' :
            tNum <= 33 ? 'vanguard' :
            tNum <= 36 ? 'sovereign' :
            tNum <= 39 ? 'zenith' : 'legend';
          dom.rankupOverlay.classList.toggle('is-radiant', isRad);
          dom.rankupOverlay.classList.toggle('is-post-radiant', isPostRad);
          dom.rankupOverlay.classList.toggle('is-legend', isLegend);
          if (ruFam) dom.rankupOverlay.setAttribute('data-ru-family', ruFam);
          else dom.rankupOverlay.removeAttribute('data-ru-family');
          document.documentElement.classList.add('intro-fullscreen-lock');
          document.body.classList.add('intro-fullscreen-lock');
          dom.rankupOverlay.classList.remove('hidden', 'closing', 'open');
          void dom.rankupOverlay.offsetWidth;
          dom.rankupOverlay.classList.add('open');
          RankUpArt.start(newRank.tier);

          if (typeof SoundFX !== 'undefined' && SoundFX.playRankUp) {
            SoundFX.playRankUp();
          }

          // Normal ranks: 5.4s; Radiant & Post-Radiant: 6.8s; LEGEND (Server Highest): 9.6s
          autoCloseTimer = setTimeout(() => {
            dismissRankUp();
          }, isLegend ? 9600 : (isRad || isPostRad) ? 6800 : 5400);
        }

        function init() {
          if (dom.rankupOverlay) {
            dom.rankupOverlay.addEventListener('click', dismissRankUp);
          }
          document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && dom.rankupOverlay && !dom.rankupOverlay.classList.contains('hidden')) {
              dismissRankUp();
            }
          });
          if (!loadCachedSync()) {
            loadIcons(true);
          }
        }

        return { init, loadIcons, getRankForCredits, getAllTiers: () => TIERS.slice(), renderIconHtml, renderNameHtml, showRankUp, dismissRankUp };
      })();

      // ============================================================
      // 3C. USER PROFILE & SOCIAL CREDITS SYSTEM (moyun_user_profile_v2)
      // ============================================================
      const UserProfile = (() => {
        function save() {
          safeSetJson(STORAGE_KEYS.userProfile, {
            name: state.userProfile.name,
            socialCredits: state.userProfile.socialCredits,
            duelWins: Math.max(0, Math.floor(Number(state.userProfile.duelWins) || 0)),
            frame: state.userProfile.frame || 'iron',
            recent: state.userProfile.recent || null,
            favSong: state.userProfile.favSong || null,
            isTestAccount: Boolean(state.userProfile.isTestAccount),
          });
          if (window.MoyunAccount) window.MoyunAccount.scheduleCloudSync();
        }

        function isLoggedInAccount() {
          return Boolean(
            window.MoyunAccount &&
            typeof window.MoyunAccount.getUsername === 'function' &&
            window.MoyunAccount.getUsername()
          );
        }

        function render() {
          const loggedIn = isLoggedInAccount();
          const name = loggedIn ? String(state.userProfile.name || '').trim() : '';
          const score = Math.max(0, Math.floor(Number(state.userProfile.socialCredits) || 0));
          const formattedScore = score.toLocaleString('vi-VN');
          const displayName = loggedIn ? (name || window.MoyunAccount.getUsername()) : 'Guest';
          const rank = ValorantRanks.getRankForCredits(score);

          const roleBadgeSm = window.MoyunAccount ? window.MoyunAccount.renderRoleBadge(window.MoyunAccount.getRole(), 'sm') : '';
          if (dom.profileBtnLabel) {
            dom.profileBtnLabel.innerHTML =
              `<span class="profile-card-rank-ico">${ValorantRanks.renderIconHtml(rank, 'sm')}</span>` +
              `<span class="profile-card-meta">` +
                `<span class="profile-card-row1">` +
                  `<span class="profile-card-name">${escapeHtml(displayName)}</span>` +
                  `<span class="profile-card-sc">${cnFlagSvg(15, 10)}<span>${formattedScore} SC</span></span>` +
                `</span>` +
                `<span class="profile-card-row2" style="--rank-color:${rank.color};">${roleBadgeSm}${ValorantRanks.renderNameHtml(rank)}</span>` +
              `</span>`;
          }
          if (dom.btnOpenProfile) {
            dom.btnOpenProfile.title = `${displayName} · ${rank.name} · ${formattedScore} SC`;
          }
          if (dom.profileScoreVal) {
            dom.profileScoreVal.textContent = `${formattedScore} SC`;
          }
          if (dom.profileRankIconWrap) {
            dom.profileRankIconWrap.innerHTML = ValorantRanks.renderIconHtml(rank, 'lg');
          }
          const roleBadgeMd = window.MoyunAccount ? window.MoyunAccount.renderRoleBadge(window.MoyunAccount.getRole(), 'md') : '';
          if (dom.profileRankBadge) {
            dom.profileRankBadge.innerHTML = `${roleBadgeMd}${ValorantRanks.renderNameHtml(rank)}`;
            dom.profileRankBadge.style.setProperty('--rank-color', rank.color);
          }
          if (dom.profileRrLabel) {
            dom.profileRrLabel.textContent = rank.isMaxRank
              ? `${formattedScore} SC · 巅峰之巅`
              : `${rank.rr.toLocaleString('vi-VN')} / ${rank.rrMax.toLocaleString('vi-VN')} SC`;
          }
          if (dom.profileRrNextLabel) {
            dom.profileRrNextLabel.textContent = '';
            dom.profileRrNextLabel.style.display = 'none';
          }
          if (dom.profileRrFill) {
            dom.profileRrFill.style.width = `${rank.pct}%`;
            dom.profileRrFill.style.setProperty('--rank-color', rank.color);
          }
          if (dom.profileRankNext) {
            dom.profileRankNext.textContent = rank.isMaxRank
              ? 'Đã đạt đỉnh tối cao 巅峰三 / APEX 3 (70.000 SC)'
              : `Còn ${Math.max(0, rank.rrMax - rank.rr).toLocaleString('vi-VN')} SC để lên ${rank.nextZh || ''}`;
          }
        }

        function load() {
          // Reset old v1 scores cleanly: preserve display name if present, remove v1 key, start v2 at 0 SC
          const legacyV1 = safeGetJson(LEGACY_PROFILE_KEY, null);
          safeRemoveKey(LEGACY_PROFILE_KEY);

          const savedV2 = safeGetJson(STORAGE_KEYS.userProfile, null);
          if (savedV2 && typeof savedV2 === 'object' && typeof savedV2.socialCredits === 'number' && Number.isFinite(savedV2.socialCredits)) {
            const name = typeof savedV2.name === 'string' ? savedV2.name.trim().slice(0, 32) : '';
            const duelWins =
              typeof savedV2.duelWins === 'number' && Number.isFinite(savedV2.duelWins)
                ? Math.max(0, Math.floor(savedV2.duelWins))
                : 0;
            const frame = typeof savedV2.frame === 'string' && savedV2.frame ? savedV2.frame : 'iron';
            const recent =
              savedV2.recent && typeof savedV2.recent === 'object' && typeof savedV2.recent.text === 'string'
                ? { text: savedV2.recent.text.slice(0, 90), at: String(savedV2.recent.at || '') }
                : null;
            const favSong =
              savedV2.favSong && typeof savedV2.favSong === 'object' && typeof savedV2.favSong.title === 'string' && savedV2.favSong.title.trim()
                ? { title: savedV2.favSong.title.trim().slice(0, 60), artist: String(savedV2.favSong.artist || '').trim().slice(0, 48) }
                : null;
            state.userProfile = {
              name,
              socialCredits: Math.max(0, Math.floor(savedV2.socialCredits)),
              duelWins,
              frame,
              recent,
              favSong,
              isTestAccount: Boolean(savedV2.isTestAccount),
            };
          } else {
            const carriedName =
              legacyV1 && typeof legacyV1.name === 'string' ? legacyV1.name.trim().slice(0, 32) : '';
            state.userProfile = {
              name: carriedName,
              socialCredits: 0,
              duelWins: 0,
              frame: 'iron',
              recent: null,
              favSong: null,
            };
            save();
          }
          render();
        }

        function showCreditToast(delta = 10, isGolden = false) {
          if (!dom.scToastLayer) return;
          const toast = document.createElement('div');
          toast.className = 'sc-toast';
          toast.innerHTML =
            `<span class="sc-toast-seal" aria-hidden="true">信</span>` +
            `<span>+${Number(delta).toLocaleString('vi-VN')} Social Credits${isGolden ? ' · Giờ vàng ×1.5' : ''}</span>` +
            cnFlagSvg(18, 12);
          dom.scToastLayer.appendChild(toast);

          while (dom.scToastLayer.children.length > 2) {
            dom.scToastLayer.removeChild(dom.scToastLayer.firstChild);
          }

          setTimeout(() => {
            toast.remove();
          }, 1280);
        }

        function isGoldenHourNow() {
          const h = new Date().getHours();
          return (h >= 7 && h < 9) || (h >= 19 && h < 21);
        }

        function awardCredits(delta = 10, opts = {}) {
          if (typeof DuelEngine !== 'undefined' && ((DuelEngine.isPlaying && DuelEngine.isPlaying()) || (DuelEngine.isActive && DuelEngine.isActive()))) {
            return;
          }
          const baseAdd = Math.max(0, Math.floor(Number(delta) || 0));
          if (!baseAdd) return;
          const goldenActive = !(opts && opts.skipGolden) && isGoldenHourNow();
          const add = goldenActive ? Math.max(1, Math.round(baseAdd * 1.5)) : baseAdd;
          const oldSc = Math.max(0, Math.floor(Number(state.userProfile.socialCredits) || 0));
          const oldRank = ValorantRanks.getRankForCredits(oldSc);
          const newSc = oldSc + add;
          const newRank = ValorantRanks.getRankForCredits(newSc);

          state.userProfile.socialCredits = newSc;
          save();
          render();
          showCreditToast(add, goldenActive);
          if (window.MoyunBatch2 && window.MoyunBatch2.onActivityReward) {
            window.MoyunBatch2.onActivityReward(add);
          }
          if (newRank.tier > oldRank.tier) {
            if (window.MoyunV51 && window.MoyunV51.recordRankMoment) {
              window.MoyunV51.recordRankMoment(newRank);
            }
            ValorantRanks.showRankUp(oldRank, newRank);
          }
          if (typeof DuelEngine !== 'undefined' && DuelEngine.isActive && DuelEngine.isActive()) {
            DuelEngine.syncCreditsNow();
          }
          if (typeof LiveLeaderboard !== 'undefined' && LiveLeaderboard.syncProfile) {
            LiveLeaderboard.syncProfile();
          }
        }

        function incrementDuelWins() {
          state.userProfile.duelWins = Math.max(0, Math.floor(Number(state.userProfile.duelWins) || 0)) + 1;
          if (window.MoyunV51 && window.MoyunV51.trackQuest) window.MoyunV51.trackQuest('duelWon', 1);
          save();
          if (typeof LiveLeaderboard !== 'undefined' && LiveLeaderboard.syncProfile) {
            LiveLeaderboard.syncProfile();
          }
        }

        const NAME_LOCK_KEY = 'moyun_last_name_change_at_v1';
        const NAME_LOCK_MS = 7 * 24 * 60 * 60 * 1000;

        function getLastNameChangeMs() {
          const fromAccount =
            window.MoyunAccount && window.MoyunAccount.getLastNameChangeAt
              ? window.MoyunAccount.getLastNameChangeAt()
              : null;
          if (fromAccount) {
            const t = Date.parse(fromAccount);
            if (!Number.isNaN(t)) return t;
          }
          try {
            const raw = localStorage.getItem(NAME_LOCK_KEY);
            if (raw) {
              const t = Date.parse(raw);
              if (!Number.isNaN(t)) return t;
            }
          } catch (_) {}
          return 0;
        }

        function setLocalLastNameChange(isoStr) {
          try {
            if (!isoStr) localStorage.removeItem(NAME_LOCK_KEY);
            else localStorage.setItem(NAME_LOCK_KEY, isoStr);
          } catch (_) {}
        }

        function getRemainingLockMs() {
          const lastMs = getLastNameChangeMs();
          if (!lastMs) return 0;
          return Math.max(0, lastMs + NAME_LOCK_MS - Date.now());
        }

        function formatRemainingLock(ms) {
          const totalHours = Math.max(1, Math.ceil(ms / (60 * 60 * 1000)));
          const days = Math.floor(totalHours / 24);
          const hours = totalHours % 24;
          if (days > 0 && hours > 0) return `${days} ngày ${hours} giờ`;
          if (days > 0) return `${days} ngày`;
          return `${hours} giờ`;
        }

        function syncNameLockUi() {
          const loggedIn = isLoggedInAccount();
          if (!loggedIn) {
            if (dom.profileNameInput) {
              dom.profileNameInput.value = 'Guest';
              dom.profileNameInput.disabled = true;
            }
            if (dom.btnProfileSave) dom.btnProfileSave.disabled = true;
            if (dom.profileNameLockNote) {
              dom.profileNameLockNote.textContent = 'Chế độ Khách (Guest) · Đăng nhập tài khoản bên dưới để đặt tên hiển thị và lên Bảng xếp hạng.';
              dom.profileNameLockNote.classList.add('is-locked');
            }
            return;
          }
          const rem = getRemainingLockMs();
          const locked = rem > 0;
          if (dom.profileNameInput) {
            dom.profileNameInput.disabled = locked;
            if (dom.profileNameInput.value === 'Guest' && state.userProfile.name !== 'Guest') {
              dom.profileNameInput.value = state.userProfile.name || '';
            }
          }
          if (dom.btnProfileSave) dom.btnProfileSave.disabled = locked;
          if (dom.profileNameLockNote) {
            if (locked) {
              dom.profileNameLockNote.textContent = `Đổi tên hiển thị đang bị khóa · Có thể đổi lại sau ${formatRemainingLock(rem)}. (@username cố định không thể đổi)`;
              dom.profileNameLockNote.classList.add('is-locked');
            } else {
              dom.profileNameLockNote.textContent = 'Sau khi đổi tên hiển thị, bạn cần chờ 7 ngày cho lần đổi tiếp theo. Tên đăng nhập (@username) cố định không thể đổi.';
              dom.profileNameLockNote.classList.remove('is-locked');
            }
          }
        }

        let activeProfileTab = 'info';
        let profilePaneTimer = null;

        function switchProfileTab(tabName, animate = true) {
          const isAcc = tabName === 'account';
          const changed = activeProfileTab !== (isAcc ? 'account' : 'info');
          activeProfileTab = isAcc ? 'account' : 'info';

          const tabsWrap = document.getElementById('profile-tabs');
          const btnInfo = document.getElementById('btn-profile-tab-info');
          const btnAcc = document.getElementById('btn-profile-tab-account');
          const paneInfo = document.getElementById('profile-pane-info');
          const paneAcc = document.getElementById('profile-pane-account');
          const stage = document.getElementById('profile-panes-stage');

          if (tabsWrap) tabsWrap.classList.toggle('is-account', isAcc);
          if (btnInfo) {
            btnInfo.classList.toggle('active', !isAcc);
            btnInfo.setAttribute('aria-selected', String(!isAcc));
          }
          if (btnAcc) {
            btnAcc.classList.toggle('active', isAcc);
            btnAcc.setAttribute('aria-selected', String(isAcc));
          }

          const nextPane = isAcc ? paneAcc : paneInfo;
          const prevPane = isAcc ? paneInfo : paneAcc;

          if (stage && animate && changed) {
            clearTimeout(profilePaneTimer);
            const fromH = Math.ceil(stage.getBoundingClientRect().height);
            stage.style.transition = 'none';
            stage.style.height = fromH + 'px';
            if (prevPane) {
              prevPane.classList.add('hidden');
              prevPane.classList.remove('duel-pane-anim-left', 'duel-pane-anim-right');
            }
            if (nextPane) {
              nextPane.classList.remove('hidden', 'duel-pane-anim-left', 'duel-pane-anim-right');
              void nextPane.offsetWidth;
              nextPane.classList.add(isAcc ? 'duel-pane-anim-right' : 'duel-pane-anim-left');
            }
            const toH = nextPane ? Math.ceil(nextPane.getBoundingClientRect().height) : 0;
            void stage.offsetHeight;
            stage.style.transition = '';
            requestAnimationFrame(() => {
              stage.style.height = toH + 'px';
            });
            profilePaneTimer = setTimeout(() => {
              stage.style.height = '';
              if (nextPane) nextPane.classList.remove('duel-pane-anim-left', 'duel-pane-anim-right');
            }, 420);
          } else {
            if (stage) stage.style.height = '';
            if (paneInfo) {
              paneInfo.classList.toggle('hidden', isAcc);
              paneInfo.classList.remove('duel-pane-anim-left', 'duel-pane-anim-right');
            }
            if (paneAcc) {
              paneAcc.classList.toggle('hidden', !isAcc);
              paneAcc.classList.remove('duel-pane-anim-left', 'duel-pane-anim-right');
            }
          }
        }

        const btnProfTabInfo = document.getElementById('btn-profile-tab-info');
        const btnProfTabAcc = document.getElementById('btn-profile-tab-account');
        if (btnProfTabInfo) btnProfTabInfo.addEventListener('click', () => {
          switchProfileTab('info', true);
          if (window.ProfileFrameEngine) requestAnimationFrame(() => window.ProfileFrameEngine.startOwn());
        });
        if (btnProfTabAcc) btnProfTabAcc.addEventListener('click', () => {
          switchProfileTab('account', true);
          if (window.ProfileFrameEngine) window.ProfileFrameEngine.stopOwn();
        });
        window.__moyunSwitchProfileTab = switchProfileTab;

        function openModal(initialTab = 'info') {
          if (!dom.profileModal) return;
          switchProfileTab(initialTab === 'account' ? 'account' : 'info', false);
          render();
          if (dom.profileNameInput) {
            dom.profileNameInput.value = state.userProfile.name || '';
          }
          syncNameLockUi();
          if (dom.profileFeedback) {
            dom.profileFeedback.textContent = '';
            dom.profileFeedback.className = 'modal-feedback';
          }
          dom.profileModal.classList.add('open');
          dom.profileModal.setAttribute('aria-hidden', 'false');
          if (window.ProfileFrameEngine) {
            window.ProfileFrameEngine.syncOwnProfileUi();
            if (activeProfileTab === 'info') {
              requestAnimationFrame(() => window.ProfileFrameEngine.startOwn());
            }
          }
          setTimeout(() => {
            if (dom.profileNameInput && !dom.profileNameInput.disabled && dom.profileModal.classList.contains('open')) {
              try { dom.profileNameInput.focus({ preventScroll: true }); } catch (_) { dom.profileNameInput.focus(); }
            }
          }, 90);
        }

        function closeModal() {
          if (!dom.profileModal) return;
          dom.profileModal.classList.remove('open');
          dom.profileModal.setAttribute('aria-hidden', 'true');
          if (window.ProfileFrameEngine) window.ProfileFrameEngine.stopOwn();
        }

        async function saveNameFromInput(ev) {
          if (ev) ev.preventDefault();
          if (!isLoggedInAccount()) {
            syncNameLockUi();
            if (dom.profileFeedback) {
              setModalFeedback(dom.profileFeedback, 'Vui lòng đăng nhập tài khoản để đặt tên hiển thị.', true);
            }
            return;
          }
          const nextName = dom.profileNameInput ? dom.profileNameInput.value.trim().slice(0, 32) : '';
          const prevName = String(state.userProfile.name || '').trim();

          if (!nextName) {
            if (dom.profileFeedback) {
              setModalFeedback(dom.profileFeedback, 'Vui lòng nhập tên hiển thị hợp lệ.', true);
            }
            return;
          }
          if (nextName === prevName) {
            if (dom.profileFeedback) {
              setModalFeedback(dom.profileFeedback, 'Tên hiển thị mới giống tên hiện tại.');
            }
            return;
          }

          const rem = getRemainingLockMs();
          if (rem > 0) {
            syncNameLockUi();
            if (dom.profileFeedback) {
              setModalFeedback(dom.profileFeedback, `Bạn mới đổi tên gần đây. Vui lòng chờ thêm ${formatRemainingLock(rem)}.`, true);
            }
            return;
          }

          // Server-enforced 7-day lock when logged in
          if (window.MoyunAccount && window.MoyunAccount.getUsername && window.MoyunAccount.getUsername() && window.MoyunAccount.updateDisplayNameCloud) {
            if (dom.btnProfileSave) dom.btnProfileSave.disabled = true;
            if (dom.profileFeedback) setModalFeedback(dom.profileFeedback, 'Đang cập nhật tên hiển thị…');
            const cloudRes = await window.MoyunAccount.updateDisplayNameCloud(nextName);
            if (!cloudRes || !cloudRes.ok) {
              if (cloudRes && cloudRes.last_name_change_at) {
                setLocalLastNameChange(cloudRes.last_name_change_at);
              }
              syncNameLockUi();
              if (dom.profileFeedback) {
                setModalFeedback(dom.profileFeedback, (cloudRes && cloudRes.error) || 'Không thể đổi tên lúc này.', true);
              }
              return;
            }
            const stamp = cloudRes.last_name_change_at || new Date().toISOString();
            setLocalLastNameChange(stamp);
          } else {
            setLocalLastNameChange(new Date().toISOString());
          }

          state.userProfile.name = nextName;
          save();
          render();
          syncNameLockUi();
          if (typeof LiveLeaderboard !== 'undefined' && LiveLeaderboard.syncProfile) {
            LiveLeaderboard.syncProfile();
            LiveLeaderboard.syncUnnamedBanner();
          }
          if (dom.profileFeedback) {
            setModalFeedback(
              dom.profileFeedback,
              `Đã lưu tên hiển thị “${nextName}” (khóa đổi tên trong 7 ngày tới).`
            );
          }
        }

        function recordRecent(activityText) {
          const clean = String(activityText || '').trim().slice(0, 90);
          if (!clean) return;
          state.userProfile.recent = { text: clean, at: new Date().toISOString() };
          save();
          if (window.ProfileFrameEngine) window.ProfileFrameEngine.syncOwnProfileUi();
          LiveLeaderboard.syncProfile();
        }

        return {
          load,
          save,
          render,
          awardCredits,
          incrementDuelWins,
          recordRecent,
          openModal,
          closeModal,
          saveNameFromInput,
          syncNameLockUi,
          setLocalLastNameChange,
          getRemainingLockMs,
        };
      })();

      // ============================================================
      // 3C-2. SUPABASE GLOBAL LIVE LEADERBOARD (public.leaderboard + Realtime)
      // ============================================================
      const LiveLeaderboard = (() => {
        let client = null;
        let realtimeChannel = null;
        let rows = [];
        let isLoaded = false;
        let isSubscribed = false;
        let timeRefreshTimer = null;
        function buildLocalTestRow() {
          const selfId = getSelfId() || 'testaccount';
          const displayName = String(state.userProfile.name || '').trim() || selfId;
          const userRole = window.MoyunAccount ? window.MoyunAccount.getRole() : 'pro';
          return {
            id: selfId,
            display_name: displayName,
            social_credits: Math.max(0, Math.floor(Number(state.userProfile.socialCredits) || 0)),
            words_learned: getWordsLearnedCount(),
            duel_wins: Math.max(0, Math.floor(Number(state.userProfile.duelWins) || 0)),
            role: userRole,
            profile_meta: {
              frame: state.userProfile.frame || 'iron',
              recent: state.userProfile.recent || null,
              favSong: state.userProfile.favSong || null,
              hskDone: [1, 2, 3],
              titles: window.MoyunTitles && window.MoyunTitles.getSyncPayload ? window.MoyunTitles.getSyncPayload() : null,
              peakRank: window.MoyunTitles && window.MoyunTitles.getPeakRankPayload ? window.MoyunTitles.getPeakRankPayload() : null,
              isTestAccount: true,
            },
            updated_at: new Date().toISOString(),
          };
        }

        function getClient() {
          if (client) return client;
          client = getSharedSupabaseClient();
          return client;
        }

        function setLiveStatus(statusKind, text) {
          if (!dom.lbLivePill || !dom.lbLiveText) return;
          dom.lbLivePill.classList.remove('online', 'offline');
          if (statusKind === 'online') dom.lbLivePill.classList.add('online');
          else if (statusKind === 'offline') dom.lbLivePill.classList.add('offline');
          dom.lbLiveText.textContent = text;
        }

        function getWordsLearnedCount() {
          if (state.userProfile && state.userProfile.isTestAccount) {
            const totalHsk = [1, 2, 3].reduce(
              (acc, lv) => acc + ((state.roadmapWordsByLevel && state.roadmapWordsByLevel[lv] && state.roadmapWordsByLevel[lv].length) || 0),
              0
            );
            return totalHsk > 0 ? totalHsk : 2245;
          }
          let count = 0;
          Object.values(state.practiceMap || {}).forEach((rec) => {
            const c = Number(rec?.count);
            if (Number.isFinite(c) && c >= 1) count += 1;
          });
          return count;
        }

        function getSelfId() {
          const accUser =
            window.MoyunAccount && typeof window.MoyunAccount.getUsername === 'function'
              ? window.MoyunAccount.getUsername()
              : '';
          return accUser ? accUser.toLowerCase() : '';
        }

        function syncUnnamedBanner() {
          if (!dom.lbUnnamedBanner) return;
          const hasName = Boolean(getSelfId());
          dom.lbUnnamedBanner.classList.toggle('hidden', hasName);
        }

        function formatRelativeTime(isoStr) {
          if (!isoStr) return 'vừa xong';
          const ts = Date.parse(isoStr);
          if (!Number.isFinite(ts)) return 'vừa xong';
          const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
          if (diffSec < 45) return 'vừa xong';
          const diffMin = Math.floor(diffSec / 60);
          if (diffMin < 60) return `${diffMin} phút trước`;
          const diffHr = Math.floor(diffMin / 60);
          if (diffHr < 24) return `${diffHr} giờ trước`;
          const diffDay = Math.floor(diffHr / 24);
          if (diffDay < 30) return `${diffDay} ngày trước`;
          return new Date(ts).toLocaleDateString('vi-VN');
        }

        function sortRows() {
          rows.sort((a, b) => {
            const scDiff = (Number(b.social_credits) || 0) - (Number(a.social_credits) || 0);
            if (scDiff !== 0) return scDiff;
            const wDiff = (Number(b.words_learned) || 0) - (Number(a.words_learned) || 0);
            if (wDiff !== 0) return wDiff;
            const dDiff = (Number(b.duel_wins) || 0) - (Number(a.duel_wins) || 0);
            if (dDiff !== 0) return dDiff;
            return String(a.display_name || '').localeCompare(String(b.display_name || ''));
          });
        }

        function renderList() {
          if (!dom.lbList) return;
          syncUnnamedBanner();
          const selfId = getSelfId();
          const selfIsTest = Boolean(state.userProfile && state.userProfile.isTestAccount);
          const viewerIsAdmin = Boolean(window.MoyunAccount && window.MoyunAccount.isAdmin && window.MoyunAccount.isAdmin());

          let visibleRows = [];
          if (selfIsTest) {
            visibleRows = [buildLocalTestRow()];
          } else {
            if (!rows.length) {
              dom.lbList.innerHTML =
                '<div class="lb-empty">Chưa có kỳ thủ nào trên bảng xếp hạng. Đặt tên và luyện ngay từ đầu tiên!</div>';
              return;
            }
            sortRows();
            visibleRows = rows.filter((r) => {
              if (r && r.profile_meta && r.profile_meta.isTestAccount === true) return false;
              const rid = String((r && r.id) || '').toLowerCase();
              if (selfIsTest && selfId && rid === selfId) return false;
              return true;
            });
          }
          dom.lbList.innerHTML = visibleRows
            .map((r, idx) => {
              const rank = idx + 1;
              const rowId = String(r.id || '').toLowerCase();
              const isSelf = Boolean(selfId && rowId === selfId);
              const rankClass = rank === 1 ? ' rank-1' : rank === 2 ? ' rank-2' : rank === 3 ? ' rank-3' : '';
              const sc = Math.max(0, Math.floor(Number(r.social_credits) || 0));
              const words = Math.max(0, Math.floor(Number(r.words_learned) || 0));
              const wins = Math.max(0, Math.floor(Number(r.duel_wins) || 0));
              const ago = formatRelativeTime(r.updated_at);
              const valRank = ValorantRanks.getRankForCredits(sc);
              const rawRowRole = String(r.role || 'free').toLowerCase();
              const rowRole = isSelf && window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev() ? 'dev' : rawRowRole;
              const roleBadge = window.MoyunAccount ? window.MoyunAccount.renderRoleBadge(rowRole, 'sm') : '';
              const targetName = String(r.display_name || r.id || 'Admin');
              const pokeBtnHtml =
                viewerIsAdmin && (rowRole === 'admin' || rowRole === 'dev') && !isSelf && rowId
                  ? `<button type="button" class="lb-poke-btn" data-poke-id="${escapeHtml(rowId)}" data-poke-name="${escapeHtml(targetName)}" title="Chọt Admin ${escapeHtml(targetName)}" aria-label="Chọt Admin ${escapeHtml(targetName)}">👆</button>` +
                    `<button type="button" class="lb-msg-btn" data-msg-id="${escapeHtml(rowId)}" data-msg-name="${escapeHtml(targetName)}" title="Gửi tin nhắn realtime tới ${escapeHtml(targetName)}" aria-label="Gửi tin nhắn tới ${escapeHtml(targetName)}">💬</button>`
                  : '';
              const rowNcId = (r.profile_meta && r.profile_meta.nameColor) || (isSelf ? window.__moyunNameColorId : '');
              const rowNcCls = window.__moyunResolveNameColorCls
                ? window.__moyunResolveNameColorCls(rowNcId)
                : (isSelf && window.__moyunNameColorCls ? window.__moyunNameColorCls : '');
              return (
                `<div class="lb-row${rankClass}${isSelf ? ' is-self' : ''}${rowRole === 'dev' ? ' is-dev-row' : rowRole === 'admin' ? ' is-admin-row' : rowRole === 'pro' ? ' is-pro-row' : ''}" data-lb-id="${escapeHtml(rowId)}" title="Bấm để xem hồ sơ">` +
                `<span class="lb-rank-badge">#${rank}</span>` +
                `<div class="lb-info">` +
                `<div class="lb-name-line">` +
                `<div class="lb-name-primary">` +
                (rowNcCls && rowNcCls.includes('name-fx-ziwei')
                  ? `<span class="ziwei-name-pill"><span class="lb-name ${rowNcCls}">${escapeHtml(r.display_name || r.id || 'Ẩn danh')}</span></span>`
                  : `<span class="lb-name${rowNcCls ? ' ' + rowNcCls : ''}">${escapeHtml(r.display_name || r.id || 'Ẩn danh')}</span>`) +
                (isSelf ? '<span class="lb-self-tag">Bạn</span>' : '') +
                pokeBtnHtml +
                `</div>` +
                `<div class="lb-name-badges">` +
                roleBadge +
                `<span class="lb-rank-pill" style="--rank-color:${valRank.color};">${ValorantRanks.renderIconHtml(valRank, 'sm')}${ValorantRanks.renderNameHtml(valRank)}</span>` +
                `</div>` +
                `</div>` +
                `<div class="lb-sub">` +
                `<span>${words.toLocaleString('vi-VN')} từ đã học</span>` +
                `<span>·</span>` +
                `<span>${wins} thắng 1v1</span>` +
                `</div>` +
                `</div>` +
                `<div class="lb-score-col">` +
                `<span class="lb-score-val">${cnFlagSvg(16, 11)}<span>${sc.toLocaleString('vi-VN')} SC</span></span>` +
                `<span class="lb-time-ago">${escapeHtml(ago)}</span>` +
                `</div>` +
                `</div>`
              );
            })
            .join('');
        }

        function renderIfOpen() {
          if (dom.leaderboardModal && dom.leaderboardModal.classList.contains('open') && rows.length > 0) {
            renderList();
          }
        }

        async function syncProfile() {
          const selfId = getSelfId();
          if (!selfId) return false;
          const sb = getClient();
          if (!sb) return false;
          if (state.userProfile && state.userProfile.isTestAccount) {
            try { await sb.from('leaderboard').delete().eq('id', selfId); } catch (_) {}
            return false;
          }
          const displayName = String(state.userProfile.name || '').trim() || selfId;

          const userRole = window.MoyunAccount ? window.MoyunAccount.getRole() : 'free';
          const payload = {
            id: selfId,
            display_name: displayName,
            social_credits: Math.max(0, Math.floor(Number(state.userProfile.socialCredits) || 0)),
            words_learned: getWordsLearnedCount(),
            duel_wins: Math.max(0, Math.floor(Number(state.userProfile.duelWins) || 0)),
            role: userRole,
            profile_meta: {
              frame: state.userProfile.frame || 'iron',
              nameColor: window.__moyunNameColorId || 'name_default',
              recent: state.userProfile.recent || null,
              favSong: state.userProfile.favSong || null,
              hskDone: (() => {
                const st = window.__moyunBridge && window.__moyunBridge.getHskCompletionStatus ? window.__moyunBridge.getHskCompletionStatus() : null;
                return st ? [1, 2, 3].filter((lv) => st[lv]) : [];
              })(),
              titles: window.MoyunTitles && window.MoyunTitles.getSyncPayload ? window.MoyunTitles.getSyncPayload() : null,
              peakRank: window.MoyunTitles && window.MoyunTitles.getPeakRankPayload ? window.MoyunTitles.getPeakRankPayload() : null,
            },
            updated_at: new Date().toISOString(),
          };

          try {
            let { error } = await sb.from('leaderboard').upsert(payload, { onConflict: 'id' });
            if (error && (String(error.message || '').toLowerCase().includes('profile_meta') || String(error.message || '').toLowerCase().includes('role'))) {
              const fallbackPayload = { ...payload };
              if (String(error.message || '').toLowerCase().includes('profile_meta')) delete fallbackPayload.profile_meta;
              if (String(error.message || '').toLowerCase().includes('role')) delete fallbackPayload.role;
              ({ error } = await sb.from('leaderboard').upsert(fallbackPayload, { onConflict: 'id' }));
            }
            if (!error) {
              // Optimistically reflect own row locally too
              const idx = rows.findIndex((r) => String(r.id || '').toLowerCase() === payload.id);
              if (idx >= 0) rows[idx] = payload;
              else rows.push(payload);
              if (dom.leaderboardModal && dom.leaderboardModal.classList.contains('open')) {
                renderList();
              }
              return true;
            }
          } catch (_) {}
          return false;
        }

        async function fetchList() {
          const sb = getClient();
          if (!sb) {
            setLiveStatus('offline', 'Offline');
            if (!isLoaded && dom.lbList) {
              dom.lbList.innerHTML =
                '<div class="lb-empty">Chưa kết nối được Supabase (đang chạy chế độ ngoại tuyến với localStorage).</div>';
            }
            return;
          }

          if (!isLoaded && dom.lbList) {
            dom.lbList.innerHTML = '<div class="lb-empty">Đang tải bảng xếp hạng…</div>';
          }

          try {
            let { data, error } = await sb
              .from('leaderboard')
              .select('id, display_name, social_credits, words_learned, duel_wins, role, profile_meta, updated_at')
              .order('social_credits', { ascending: false })
              .limit(50);

            if (error && String(error.message || '').toLowerCase().includes('profile_meta')) {
              ({ data, error } = await sb
                .from('leaderboard')
                .select('id, display_name, social_credits, words_learned, duel_wins, role, updated_at')
                .order('social_credits', { ascending: false })
                .limit(50));
            }
            if (error && String(error.message || '').toLowerCase().includes('role')) {
              ({ data, error } = await sb
                .from('leaderboard')
                .select('id, display_name, social_credits, words_learned, duel_wins, updated_at')
                .order('social_credits', { ascending: false })
                .limit(50));
            }

            if (error) throw error;
            rows = Array.isArray(data) ? data : [];
            isLoaded = true;
            if (!isSubscribed) setLiveStatus('online', 'Đã đồng bộ');
            renderList();
          } catch (_) {
            setLiveStatus('offline', 'Ngoại tuyến');
            if (!isLoaded && dom.lbList) {
              dom.lbList.innerHTML =
                '<div class="lb-empty">Không thể tải bảng xếp hạng lúc này. Dữ liệu cá nhân vẫn được lưu an toàn trên máy.</div>';
            }
          }
        }

        function handleRealtimeChange(payload) {
          if (!payload) return;
          const evType = payload.eventType;
          if (evType === 'DELETE') {
            const oldId = payload.old && payload.old.id ? String(payload.old.id).toLowerCase() : '';
            if (oldId) {
              rows = rows.filter((r) => String(r.id || '').toLowerCase() !== oldId);
            }
          } else if (payload.new && payload.new.id) {
            const rec = payload.new;
            const recId = String(rec.id).toLowerCase();
            const idx = rows.findIndex((r) => String(r.id || '').toLowerCase() === recId);
            if (idx >= 0) rows[idx] = rec;
            else rows.push(rec);
          }
          isLoaded = true;
          if (dom.leaderboardModal && dom.leaderboardModal.classList.contains('open')) {
            renderList();
          }
        }

        function ensureRealtime() {
          if (realtimeChannel) return;
          const sb = getClient();
          if (!sb || typeof sb.channel !== 'function') {
            setLiveStatus('offline', 'Offline');
            return;
          }
          try {
            realtimeChannel = sb
              .channel('moyun-leaderboard-live')
              .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'leaderboard' },
                handleRealtimeChange
              )
              .subscribe((status) => {
                if (status === 'SUBSCRIBED') {
                  isSubscribed = true;
                  setLiveStatus('online', 'LIVE');
                } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
                  isSubscribed = false;
                  setLiveStatus('offline', 'Ngoại tuyến');
                }
              });
          } catch (_) {
            setLiveStatus('offline', 'Offline');
          }
        }

        function openModal() {
          if (!dom.leaderboardModal) return;
          syncUnnamedBanner();
          if (state.userProfile && state.userProfile.isTestAccount) renderList();
          dom.leaderboardModal.classList.add('open');
          dom.leaderboardModal.setAttribute('aria-hidden', 'false');
          ensureRealtime();
          fetchList();
          if (getSelfId()) syncProfile();
          if (timeRefreshTimer) clearInterval(timeRefreshTimer);
          timeRefreshTimer = setInterval(() => {
            if (dom.leaderboardModal && dom.leaderboardModal.classList.contains('open') && rows.length > 0) {
              renderList();
            }
          }, 30000);
        }

        function closeModal() {
          if (!dom.leaderboardModal) return;
          dom.leaderboardModal.classList.remove('open');
          dom.leaderboardModal.setAttribute('aria-hidden', 'true');
          if (timeRefreshTimer) {
            clearInterval(timeRefreshTimer);
            timeRefreshTimer = null;
          }
        }

        function cleanup() {
          if (timeRefreshTimer) {
            clearInterval(timeRefreshTimer);
            timeRefreshTimer = null;
          }
          if (realtimeChannel && client && typeof client.removeChannel === 'function') {
            try { client.removeChannel(realtimeChannel); } catch (_) {}
          }
          realtimeChannel = null;
          isSubscribed = false;
        }

        function init() {
          if (dom.btnOpenLeaderboard) {
            dom.btnOpenLeaderboard.addEventListener('click', openModal);
          }
          if (dom.btnLbClose) {
            dom.btnLbClose.addEventListener('click', closeModal);
          }
          if (dom.btnLbRefresh) {
            dom.btnLbRefresh.addEventListener('click', () => {
              if (getSelfId()) syncProfile();
              fetchList();
            });
          }
          if (dom.btnLbSetName) {
            dom.btnLbSetName.addEventListener('click', () => {
              closeModal();
              UserProfile.openModal('account');
            });
          }
          if (dom.leaderboardModal) {
            dom.leaderboardModal.addEventListener('click', (e) => {
              if (e.target === dom.leaderboardModal) closeModal();
            });
          }

          // Defer initial Realtime subscription + profile sync slightly so deferred CDN script finishes loading
          const bootConnect = () => {
            if (!getClient()) return;
            ensureRealtime();
            if (getSelfId()) syncProfile();
          };
          const bootAll = () => {
            bootConnect();
            syncPokeChannel();
          };
          if (document.readyState === 'complete') {
            bootAll();
          } else {
            window.addEventListener('load', bootAll, { once: true });
          }
        }

        // ---- ADMIN REALTIME POKE CHANNEL (Broadcast between Admins) ----
        let pokeChannel = null;
        let pokeReady = false;
        const pokeCooldownMap = Object.create(null);

        function playPokeSfx() {
          try {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            const ctx = new AC();
            const now = ctx.currentTime;
            const playPop = (freq, delay, dur) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = 'sine';
              osc.frequency.setValueAtTime(freq, now + delay);
              osc.frequency.exponentialRampToValueAtTime(freq * 1.45, now + delay + dur);
              gain.gain.setValueAtTime(0.0001, now + delay);
              gain.gain.linearRampToValueAtTime(0.075, now + delay + 0.015);
              gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(now + delay);
              osc.stop(now + delay + dur + 0.02);
            };
            playPop(520, 0, 0.09);
            playPop(680, 0.09, 0.11);
          } catch (_) {}
        }

        function showPokeToast(message, isSender = false) {
          const layer = document.getElementById('admin-poke-toast-layer');
          if (!layer) return;
          const toast = document.createElement('div');
          toast.className = `admin-poke-toast${isSender ? ' is-sender' : ''}`;
          toast.innerHTML = `<span class="admin-poke-finger" aria-hidden="true">👆</span><span>${escapeHtml(message)}</span>`;
          const dismiss = () => {
            if (!toast.parentNode) return;
            toast.classList.add('leaving');
            setTimeout(() => { if (toast.parentNode) toast.remove(); }, 280);
          };
          toast.addEventListener('click', dismiss);
          layer.appendChild(toast);
          setTimeout(dismiss, isSender ? 2800 : 5600);
        }

        function syncPokeChannel() {
          const sb = getClient();
          const isAdminNow = Boolean(window.MoyunAccount && window.MoyunAccount.isAdmin && window.MoyunAccount.isAdmin());
          if (!sb || !isAdminNow) {
            if (pokeChannel && sb) {
              try { sb.removeChannel(pokeChannel); } catch (_) {}
            }
            pokeChannel = null;
            pokeReady = false;
            return;
          }
          if (pokeChannel) return;
          try {
            pokeChannel = sb.channel('moyun-admin-poke-v1', {
              config: { broadcast: { self: false } },
            });
            pokeChannel
              .on('broadcast', { event: 'admin_poke' }, (msg) => {
                const payload = msg && msg.payload ? msg.payload : null;
                if (!payload) return;
                const myId = getSelfId();
                const isStillAdmin = Boolean(window.MoyunAccount && window.MoyunAccount.isAdmin && window.MoyunAccount.isAdmin());
                if (!isStillAdmin || !myId) return;
                if (String(payload.toId || '').toLowerCase() !== myId) return;
                const fromName = String(payload.fromName || payload.fromId || 'Admin').trim();
                playPokeSfx();
                showPokeToast(`Bạn đã bị "${fromName}" chọt =))`, false);
              })
              .on('broadcast', { event: 'admin_msg' }, (msg) => {
                const payload = msg && msg.payload ? msg.payload : null;
                if (!payload) return;
                const myId = getSelfId();
                const isStillAdmin = Boolean(window.MoyunAccount && window.MoyunAccount.isAdmin && window.MoyunAccount.isAdmin());
                if (!isStillAdmin || !myId) return;
                if (String(payload.toId || '').toLowerCase() !== myId) return;
                const fromName = String(payload.fromName || payload.fromId || 'Admin').trim();
                const bodyText = String(payload.text || '').trim().slice(0, 160);
                if (!bodyText) return;
                playPokeSfx();
                showAdminMsgToast(fromName, bodyText);
              })
              .subscribe((status) => {
                pokeReady = status === 'SUBSCRIBED';
              });
          } catch (_) {
            pokeChannel = null;
            pokeReady = false;
          }
        }

        async function sendAdminPoke(targetId, targetName, btnEl) {
          const isAdminNow = Boolean(window.MoyunAccount && window.MoyunAccount.isAdmin && window.MoyunAccount.isAdmin());
          const myId = getSelfId();
          if (!isAdminNow || !myId || !targetId || targetId === myId) return;

          const now = Date.now();
          if (pokeCooldownMap[targetId] && now - pokeCooldownMap[targetId] < 1600) return;
          pokeCooldownMap[targetId] = now;

          if (!pokeChannel) syncPokeChannel();
          const fromName = String(state.userProfile.name || '').trim() || myId;

          if (btnEl) {
            btnEl.classList.add('poking');
            btnEl.disabled = true;
            setTimeout(() => {
              btnEl.classList.remove('poking');
              btnEl.disabled = false;
            }, 900);
          }

          if (pokeChannel) {
            try {
              await pokeChannel.send({
                type: 'broadcast',
                event: 'admin_poke',
                payload: {
                  fromId: myId,
                  fromName,
                  toId: String(targetId).toLowerCase(),
                  toName: targetName || targetId,
                  ts: now,
                },
              });
              showPokeToast(`Đã chọt "${targetName || targetId}" =))`, true);
            } catch (_) {
              showPokeToast('Không gửi được lượt chọt, thử lại nhé!', true);
            }
          } else {
            showPokeToast('Chưa kết nối Supabase Realtime để chọt!', true);
          }
        }

        function showAdminMsgToast(fromName, bodyText) {
          const layer = document.getElementById('admin-poke-toast-layer');
          if (!layer) return;
          const toast = document.createElement('div');
          toast.className = 'admin-poke-toast is-msg';
          toast.innerHTML =
            `<span class="admin-poke-finger" aria-hidden="true">💬</span>` +
            `<div class="admin-msg-toast-body">` +
              `<span class="admin-msg-toast-from">${escapeHtml(fromName)} nhắn:</span>` +
              `<span class="admin-msg-toast-text">${escapeHtml(bodyText)}</span>` +
            `</div>`;
          const dismiss = () => {
            if (!toast.parentNode) return;
            toast.classList.add('leaving');
            setTimeout(() => { if (toast.parentNode) toast.remove(); }, 280);
          };
          toast.addEventListener('click', dismiss);
          layer.appendChild(toast);
          setTimeout(dismiss, 7000);
        }

        const msgBar = document.getElementById('lb-admin-msg-bar');
        const msgTargetEl = document.getElementById('lb-admin-msg-target');
        const msgForm = document.getElementById('lb-admin-msg-form');
        const msgInput = document.getElementById('lb-admin-msg-input');
        const msgCloseBtn = document.getElementById('btn-lb-admin-msg-close');
        let activeMsgTarget = null;

        function closeAdminMsgBar() {
          activeMsgTarget = null;
          if (msgBar) msgBar.classList.add('hidden');
          if (msgInput) msgInput.value = '';
        }

        function openAdminMsgBar(targetId, targetName) {
          const isAdminNow = Boolean(window.MoyunAccount && window.MoyunAccount.isAdmin && window.MoyunAccount.isAdmin());
          if (!isAdminNow || !targetId) return;
          activeMsgTarget = { id: String(targetId).toLowerCase(), name: targetName || targetId };
          if (msgTargetEl) msgTargetEl.textContent = `💬 Gửi tin tới "${activeMsgTarget.name}"`;
          if (msgBar) msgBar.classList.remove('hidden');
          if (msgInput) {
            msgInput.value = '';
            setTimeout(() => {
              try { msgInput.focus({ preventScroll: true }); } catch (_) { msgInput.focus(); }
            }, 40);
          }
        }

        async function sendAdminMsg(ev) {
          if (ev) ev.preventDefault();
          const isAdminNow = Boolean(window.MoyunAccount && window.MoyunAccount.isAdmin && window.MoyunAccount.isAdmin());
          const myId = getSelfId();
          if (!isAdminNow || !myId || !activeMsgTarget) return;
          const text = msgInput ? msgInput.value.trim().slice(0, 160) : '';
          if (!text) return;

          if (!pokeChannel) syncPokeChannel();
          const fromName = String(state.userProfile.name || '').trim() || myId;
          const target = activeMsgTarget;

          if (pokeChannel) {
            try {
              await pokeChannel.send({
                type: 'broadcast',
                event: 'admin_msg',
                payload: {
                  fromId: myId,
                  fromName,
                  toId: target.id,
                  toName: target.name,
                  text,
                  ts: Date.now(),
                },
              });
              closeAdminMsgBar();
              showPokeToast(`Đã gửi tin tới "${target.name}"`, true);
            } catch (_) {
              showPokeToast('Không gửi được tin nhắn, thử lại nhé!', true);
            }
          } else {
            showPokeToast('Chưa kết nối Supabase Realtime để gửi tin!', true);
          }
        }

        if (msgCloseBtn) msgCloseBtn.addEventListener('click', closeAdminMsgBar);
        if (msgForm) msgForm.addEventListener('submit', sendAdminMsg);

        if (dom.lbList) {
          dom.lbList.addEventListener('click', (e) => {
            const pokeBtn = e.target.closest('.lb-poke-btn');
            if (pokeBtn) {
              e.stopPropagation();
              const tid = pokeBtn.getAttribute('data-poke-id') || '';
              const tname = pokeBtn.getAttribute('data-poke-name') || '';
              sendAdminPoke(tid, tname, pokeBtn);
              return;
            }
            const msgBtn = e.target.closest('.lb-msg-btn');
            if (msgBtn) {
              e.stopPropagation();
              const tid = msgBtn.getAttribute('data-msg-id') || '';
              const tname = msgBtn.getAttribute('data-msg-name') || '';
              openAdminMsgBar(tid, tname);
              return;
            }
            const rowEl = e.target.closest('.lb-row');
            if (rowEl && window.ProfileFrameEngine) {
              if (state.userProfile && state.userProfile.isTestAccount) {
                window.ProfileFrameEngine.openPopout(buildLocalTestRow(), formatRelativeTime);
                return;
              }
              const rid = String(rowEl.getAttribute('data-lb-id') || '').toLowerCase();
              const found = rows.find((item) => String(item.id || '').toLowerCase() === rid);
              if (found) window.ProfileFrameEngine.openPopout(found, formatRelativeTime);
            }
          });
        }

        window.__moyunSyncLbNow = () => syncProfile();
        window.__moyunGetRankForCredits = (scVal) => ValorantRanks.getRankForCredits(scVal);
        window.__moyunRenderRankForPopout = (scVal, iconEl, badgeEl) => {
          const r = ValorantRanks.getRankForCredits(scVal);
          if (iconEl) iconEl.innerHTML = ValorantRanks.renderIconHtml(r, 'lg');
          if (badgeEl) {
            badgeEl.innerHTML = ValorantRanks.renderNameHtml(r);
            badgeEl.style.setProperty('--rank-color', r.color);
          }
        };
        window.__moyunAuthRefresh = () => {
          UserProfile.render();
          UserProfile.syncNameLockUi();
          if (window.ProfileFrameEngine) window.ProfileFrameEngine.syncOwnProfileUi();
          syncUnnamedBanner();
          renderIfOpen();
          syncPokeChannel();
        };

        return { init, openModal, closeModal, syncProfile, fetchList, renderIfOpen, syncUnnamedBanner, syncPokeChannel, cleanup };
      })();

      // ============================================================
      // 3C-3. SPOKEN CHINESE REFERENCE DICTIONARY (口语手册 · PURE LOOKUP)
      // Fetches spoken_data.json from GitHub -> ./data/spoken_data.json -> 4 offline fallback pairs
      // Strictly NO writing, NO typing, NO progress, NO Social Credits / Rank
      // ============================================================
      const SpokenGuide = (() => {
        const REMOTE_URL = 'https://raw.githubusercontent.com/chimtumtim2-oss/hsktrvu-data/main/data/spoken_data.json';
        const LOCAL_URL = './data/spoken_data.json';
        const FALLBACK_DATA = window.__MOYUN_CATALOG__.SPOKEN_FALLBACK_DATA;

        let topics = [];
        let activeTopicId = 'all';
        let query = '';
        let loaded = false;
        let loading = false;
        let sourceLabel = '';

        function normText(s) {
          return String(s || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'd')
            .toLowerCase()
            .trim();
        }

        function speakerSvg() {
          return (
            '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
            '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
            '</svg>'
          );
        }

        function sanitizeTopics(raw) {
          const arr = Array.isArray(raw?.topics) ? raw.topics : [];
          return arr
            .filter((t) => t && Array.isArray(t.items) && t.items.length > 0)
            .map((t, idx) => ({
              id: String(t.id || `topic_${idx + 1}`),
              name: String(t.name || `Chủ đề ${idx + 1}`),
              zhName: String(t.zhName || ''),
              items: t.items
                .filter((it) => it && it.book && it.real)
                .map((it, j) => ({
                  id: String(it.id || `${idx}_${j}`),
                  book: {
                    zh: String(it.book.zh || ''),
                    pinyin: String(it.book.pinyin || '').normalize('NFC'),
                    vi: String(it.book.vi || ''),
                  },
                  real: {
                    zh: String(it.real.zh || ''),
                    pinyin: String(it.real.pinyin || '').normalize('NFC'),
                    vi: String(it.real.vi || ''),
                  },
                  note: String(it.note || ''),
                })),
            }))
            .filter((t) => t.items.length > 0);
        }

        async function ensureData() {
          if (loaded || loading) return;
          loading = true;
          if (dom.spokenCountMeta) dom.spokenCountMeta.textContent = 'Đang tải sổ tay khẩu ngữ…';

          let parsed = null;
          try {
            const res = await fetch(REMOTE_URL, { cache: 'no-store' });
            if (res.ok) {
              const json = await res.json();
              const clean = sanitizeTopics(json);
              if (clean.length > 0) {
                parsed = clean;
                sourceLabel = 'GitHub';
              }
            }
          } catch (_) {}

          if (!parsed) {
            try {
              const res = await fetch(LOCAL_URL, { cache: 'no-store' });
              if (res.ok) {
                const json = await res.json();
                const clean = sanitizeTopics(json);
                if (clean.length > 0) {
                  parsed = clean;
                  sourceLabel = 'Cục bộ';
                }
              }
            } catch (_) {}
          }

          if (!parsed) {
            parsed = sanitizeTopics(FALLBACK_DATA);
            sourceLabel = 'Mẫu ngoại tuyến';
          }

          topics = parsed;
          loaded = true;
          loading = false;
          renderTopicPills();
          renderList();
        }

        function renderTopicPills() {
          if (!dom.spokenTopicPills) return;
          const totalItems = topics.reduce((acc, t) => acc + t.items.length, 0);
          let html =
            `<button type="button" class="spoken-topic-pill${activeTopicId === 'all' ? ' active' : ''}" data-spoken-topic="all" role="tab" aria-selected="${activeTopicId === 'all'}">` +
            `<span>Tất cả (${totalItems})</span>` +
            `</button>`;
          topics.forEach((t) => {
            const isAct = activeTopicId === t.id;
            html +=
              `<button type="button" class="spoken-topic-pill${isAct ? ' active' : ''}" data-spoken-topic="${escapeHtml(t.id)}" role="tab" aria-selected="${isAct}">` +
              (t.zhName ? `<span class="zh-main" style="font-size:0.92em;">${escapeHtml(t.zhName)}</span>` : '') +
              `<span>${escapeHtml(t.name)}</span>` +
              `</button>`;
          });
          dom.spokenTopicPills.innerHTML = html;
        }

        function matchesItem(it, qRaw, qNorm) {
          if (!qRaw) return true;
          if (it.book.zh.includes(qRaw) || it.real.zh.includes(qRaw) || it.note.includes(qRaw)) return true;
          const hay = normText(
            `${it.book.pinyin} ${it.book.vi} ${it.real.pinyin} ${it.real.vi} ${it.note}`
          );
          return hay.includes(qNorm);
        }

        function renderList() {
          if (!dom.spokenList) return;
          const qRaw = query.trim();
          const qNorm = normText(qRaw);
          const visibleTopics = activeTopicId === 'all' ? topics : topics.filter((t) => t.id === activeTopicId);

          const isPro = window.MoyunAccount ? window.MoyunAccount.isProOrAdmin() : false;
          let matchCount = 0;
          let cardIdx = 0;
          const frag = document.createDocumentFragment();

          visibleTopics.forEach((t) => {
            const matched = t.items.filter((it) => matchesItem(it, qRaw, qNorm));
            if (matched.length === 0) return;
            matchCount += matched.length;

            const heading = document.createElement('div');
            heading.className = 'spoken-topic-heading';
            heading.innerHTML =
              (t.zhName ? `<span class="zh-main">${escapeHtml(t.zhName)}</span>` : '') +
              `<span>${escapeHtml(t.name)}</span>`;
            frag.appendChild(heading);

            matched.forEach((it) => {
              const locked = !isPro && cardIdx >= 3;
              cardIdx += 1;
              const card = document.createElement('article');
              card.className = `spoken-card reveal-box${locked ? ' spoken-card-locked' : ''}`;
              card.innerHTML =
                `<div class="spoken-cols">` +
                `<div class="spoken-col spoken-col-book">` +
                `<div class="spoken-col-head">` +
                `<span class="spoken-tag">书面 · Trong sách</span>` +
                `<button type="button" class="icon-circle-btn tts-btn spoken-tts-btn" data-spoken-zh="${escapeHtml(it.book.zh)}" title="Nghe câu trong sách" aria-label="Nghe câu trong sách">${speakerSvg()}</button>` +
                `</div>` +
                `<div class="spoken-pinyin">${escapeHtml(it.book.pinyin)}</div>` +
                `<div class="spoken-zh">${escapeHtml(it.book.zh)}</div>` +
                `<div class="spoken-vi">${escapeHtml(it.book.vi)}</div>` +
                `</div>` +
                `<div class="spoken-col spoken-col-real">` +
                `<div class="spoken-col-head">` +
                `<span class="spoken-tag">地道 · Thực tế</span>` +
                `<button type="button" class="icon-circle-btn tts-btn spoken-tts-btn" data-spoken-zh="${escapeHtml(it.real.zh)}" title="Nghe câu thực tế" aria-label="Nghe câu thực tế">${speakerSvg()}</button>` +
                `</div>` +
                `<div class="spoken-pinyin">${escapeHtml(it.real.pinyin)}</div>` +
                `<div class="spoken-zh">${escapeHtml(it.real.zh)}</div>` +
                `<div class="spoken-vi">${escapeHtml(it.real.vi)}</div>` +
                `</div>` +
                `</div>` +
                (it.note ? `<div class="spoken-note"><strong>Sắc thái:</strong> ${escapeHtml(it.note)}</div>` : '');
              frag.appendChild(card);
            });
          });

          dom.spokenList.innerHTML = '';
          if (matchCount === 0) {
            dom.spokenList.innerHTML =
              '<div class="spoken-empty">Không tìm thấy mẫu khẩu ngữ nào khớp từ khóa. Thử từ khóa khác hoặc chọn "Tất cả".</div>';
          } else {
            dom.spokenList.appendChild(frag);
            MotionSystem.observeRevealBoxes(dom.spokenList, dom.spokenList);
          }

          if (dom.spokenCountMeta) {
            dom.spokenCountMeta.textContent = `${matchCount} cặp đối chiếu${sourceLabel ? ` · ${sourceLabel}` : ''}`;
          }
        }

        function openModal() {
          if (!dom.spokenModal) return;
          dom.spokenModal.classList.add('open');
          dom.spokenModal.setAttribute('aria-hidden', 'false');
          if (loaded) {
            renderTopicPills();
            renderList();
          } else {
            ensureData();
          }
          MotionSystem.observeRevealBoxes(dom.spokenList, dom.spokenList);
        }

        function refreshList() {
          if (loaded) renderList();
        }

        function closeModal() {
          if (!dom.spokenModal) return;
          dom.spokenModal.classList.remove('open');
          dom.spokenModal.setAttribute('aria-hidden', 'true');
        }

        function init() {
          if (dom.btnOpenSpoken) {
            dom.btnOpenSpoken.addEventListener('click', openModal);
          }
          if (dom.btnSpokenClose) {
            dom.btnSpokenClose.addEventListener('click', closeModal);
          }
          if (dom.spokenModal) {
            dom.spokenModal.addEventListener('click', (e) => {
              if (e.target === dom.spokenModal) closeModal();
            });
          }
          if (dom.spokenTopicPills) {
            dom.spokenTopicPills.addEventListener('click', (e) => {
              const btn = e.target && e.target.closest ? e.target.closest('.spoken-topic-pill') : null;
              if (!btn) return;
              activeTopicId = btn.dataset.spokenTopic || 'all';
              renderTopicPills();
              renderList();
              if (dom.spokenList) dom.spokenList.scrollTop = 0;
            });
          }
          if (dom.spokenSearchInput) {
            dom.spokenSearchInput.addEventListener('input', () => {
              query = dom.spokenSearchInput.value || '';
              if (dom.btnSpokenSearchClear) {
                dom.btnSpokenSearchClear.classList.toggle('hidden', !query.trim());
              }
              renderList();
            });
          }
          if (dom.btnSpokenSearchClear) {
            dom.btnSpokenSearchClear.addEventListener('click', () => {
              query = '';
              if (dom.spokenSearchInput) dom.spokenSearchInput.value = '';
              dom.btnSpokenSearchClear.classList.add('hidden');
              renderList();
            });
          }
          if (dom.spokenList) {
            dom.spokenList.addEventListener('click', (e) => {
              const lockedCard = e.target && e.target.closest ? e.target.closest('.spoken-card-locked') : null;
              if (lockedCard) {
                e.stopPropagation();
                if (window.MoyunAccount) {
                  window.MoyunAccount.openUpgradeModal('Toàn bộ Sổ tay Khẩu ngữ (Trong sách vs Thực tế)');
                }
                return;
              }
              const ttsBtn = e.target && e.target.closest ? e.target.closest('.spoken-tts-btn') : null;
              if (!ttsBtn) return;
              e.stopPropagation();
              const zh = ttsBtn.dataset.spokenZh || '';
              if (zh) speakChinese(zh, ttsBtn);
            });
          }
        }

        return { init, openModal, closeModal, refreshList };
      })();

      // ============================================================
      // 3C-4. CORE CHINESE RADICALS ENGINE (部 · 50 BỘ THỦ CỐT LÕI)
      // Persists to moyun_radicals_v1; awards +5 SC (first time) / +1 SC (review)
      // ============================================================
      const RadicalsEngine = (() => {
        const GROUP_LABELS = {
          human: 'Con người & Cơ thể',
          nature: 'Thiên nhiên & Ngũ hành',
          life: 'Đời sống & Nhà cửa',
          action: 'Hành động & Loài vật',
        };

        const RADICALS_DATA = window.__MOYUN_CATALOG__.RADICALS_DATA;

        let progressMap = {}; // id -> { count, updatedAt }
        let activeGroup = 'all';
        let activeStatus = 'all';
        let hasRendered = false;
        let isDirty = true;
        let lastRenderKey = '';

        function load() {
          const saved = safeGetJson(STORAGE_KEYS.radicals, null);
          progressMap = {};
          if (saved && typeof saved === 'object') {
            Object.entries(saved).forEach(([id, val]) => {
              if (typeof val === 'number' && val > 0) {
                progressMap[id] = { count: Math.floor(val), updatedAt: Date.now() };
              } else if (val && typeof val === 'object' && Number(val.count) > 0) {
                progressMap[id] = { count: Math.floor(Number(val.count)), updatedAt: Number(val.updatedAt) || Date.now() };
              }
            });
          }
          isDirty = true;
        }

        function save() {
          safeSetJson(STORAGE_KEYS.radicals, progressMap);
        }

        function getCount(id) {
          const base = Number(progressMap[id]?.count || 0);
          if (state.userProfile && state.userProfile.isTestAccount && id) {
            return Math.max(1, base);
          }
          return base;
        }

        function markDirty() {
          isDirty = true;
        }

        function recordCompleted(id) {
          if (!id) return;
          const prev = getCount(id);
          progressMap[id] = { count: prev + 1, updatedAt: Date.now() };
          save();
          isDirty = true;
          if (window.MoyunV51 && window.MoyunV51.trackQuest) window.MoyunV51.trackQuest('radicalsDone', 1);
          // Award +5 Social Credits on first completion; +1 on review only when session has >= 5 radicals
          let radCreditDelta = prev === 0 ? 5 : 3;
          if (prev > 0 && isReviewScBlocked()) {
            radCreditDelta = 0;
            notifyReviewScBlockedOnce();
          }
          if (radCreditDelta > 0) UserProfile.awardCredits(radCreditDelta);
          if (state.mode === 'radicals') {
            render();
          }
        }

        function getFilteredList() {
          return RADICALS_DATA.filter((r) => {
            if (activeGroup !== 'all' && r.group !== activeGroup) return false;
            const c = getCount(r.id);
            if (activeStatus === 'unlearned') return c === 0;
            if (activeStatus === 'learned') return c >= 1;
            return true;
          });
        }

        function speakerSvg() {
          return (
            '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
            '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
            '</svg>'
          );
        }

        function buildPracticeQueue(list) {
          return list.map((r) => ({
            word: r.writeChar,
            level: 1,
            pinyin: r.pinyin.normalize('NFC'),
            vi: `${r.hanViet} — ${r.meaning}`,
            en: '',
            context: '',
            radicalMeta: r,
          }));
        }

        function startPracticeList(list, titleLabel) {
          if (!list || list.length === 0) return;
          const queue = buildPracticeQueue(list);
          startWritingWithQueue(queue, {
            fromEl: dom.screenSetup,
            title: titleLabel,
            sealChar: '部',
            sourceMode: 'radicals',
            roadmapStageIdx: null,
            wasStageClearedBefore: false,
          });
        }

        function render() {
          if (!dom.radicalsGrid) return;
          let learnedTotal = 0;
          RADICALS_DATA.forEach((r) => {
            if (getCount(r.id) >= 1) learnedTotal += 1;
          });
          const pct = Math.round((learnedTotal / RADICALS_DATA.length) * 100);

          if (dom.radicalsProgText) {
            dom.radicalsProgText.innerHTML = `Đã làm quen <strong>${learnedTotal} / ${RADICALS_DATA.length}</strong> bộ`;
          }
          if (dom.radicalsProgPct) {
            dom.radicalsProgPct.textContent = `${pct}%`;
          }
          if (dom.radicalsProgFill) {
            dom.radicalsProgFill.style.width = `${pct}%`;
          }
          if (dom.radicalsProgBar) {
            dom.radicalsProgBar.setAttribute('aria-valuenow', String(pct));
          }

          if (dom.radicalsGroupPills) {
            dom.radicalsGroupPills.querySelectorAll('.rad-group-pill').forEach((btn) => {
              const act = btn.dataset.radGroup === activeGroup;
              btn.classList.toggle('active', act);
              btn.setAttribute('aria-selected', String(act));
            });
          }
          if (dom.radicalsStatusBtns) {
            dom.radicalsStatusBtns.forEach((btn) => {
              const act = btn.dataset.radStatus === activeStatus;
              btn.classList.toggle('active', act);
              btn.setAttribute('aria-pressed', String(act));
            });
          }

          const items = getFilteredList();
          dom.radicalsGrid.innerHTML = '';
          if (items.length === 0) {
            dom.radicalsGrid.innerHTML =
              '<div class="roadmap-empty-state" style="grid-column:1 / -1;">Không có bộ thủ nào phù hợp bộ lọc hiện tại.</div>';
            hasRendered = true;
            isDirty = false;
            lastRenderKey = `${activeGroup}|${activeStatus}`;
            return;
          }

          const isPro = window.MoyunAccount ? window.MoyunAccount.isProOrAdmin() : false;
          const frag = document.createDocumentFragment();
          items.forEach((r) => {
            const globalIdx = RADICALS_DATA.findIndex((x) => x.id === r.id);
            const isLocked = !isPro && globalIdx >= 10;
            const c = getCount(r.id);
            const card = document.createElement('article');
            card.className = `radical-card reveal-box${c >= 1 ? ' learned' : ''}${isLocked ? ' radical-card-locked' : ''}`;
            const exHtml = r.examples
              .map(
                (ex) =>
                  `<span class="radical-ex-chip"><span class="ex-hz">${escapeHtml(ex.hz)}</span><span>(${escapeHtml(ex.vi)})</span></span>`
              )
              .join('');

            card.innerHTML =
              `<div class="radical-card-head">` +
              `<div class="radical-glyph-wrap">` +
              `<span class="radical-glyph">${escapeHtml(r.radical)}</span>` +
              `<div class="radical-hv-py">` +
              `<span class="radical-hv">${escapeHtml(r.hanViet)}</span>` +
              `<span class="radical-py">${escapeHtml(r.pinyin.normalize('NFC'))}</span>` +
              `</div>` +
              `</div>` +
              `<div class="radical-head-right">` +
              (c >= 1 ? `<span class="radical-done-tag">×${c}</span>` : '') +
              `<button type="button" class="icon-circle-btn tts-btn rad-tts-btn" data-rad-speak="${escapeHtml(r.fallbackChar || r.writeChar)}" title="Nghe phát âm bộ thủ" aria-label="Nghe phát âm bộ thủ">${speakerSvg()}</button>` +
              `</div>` +
              `</div>` +
              `<div class="radical-meaning">${escapeHtml(r.meaning)}</div>` +
              `<div class="radical-examples">${exHtml}</div>` +
              `<div class="radical-card-foot">` +
              `<span class="radical-group-lbl">${escapeHtml(GROUP_LABELS[r.group] || '')}</span>` +
              `<button type="button" class="btn ${isLocked ? 'btn-secondary' : 'btn-primary'} radical-write-btn" data-rad-write="${escapeHtml(r.id)}" data-rad-locked="${isLocked ? '1' : '0'}">` +
              (isLocked
                ? `<span class="bi-nowrap"><span>Tập viết</span><span class="pro-lock-chip">PRO</span></span>`
                : `<span class="bi-nowrap"><span class="zh-main">写</span><span class="vi-sub">Tập viết</span></span>`) +
              `</button>` +
              `</div>`;
            frag.appendChild(card);
          });
          dom.radicalsGrid.appendChild(frag);
          hasRendered = true;
          isDirty = false;
          lastRenderKey = `${activeGroup}|${activeStatus}`;
          MotionSystem.observeRevealBoxes(dom.radicalsGrid);
        }

        function onEnterMode() {
          const curKey = `${activeGroup}|${activeStatus}`;
          if (!hasRendered || isDirty || lastRenderKey !== curKey) {
            render();
          }
        }

        function init() {
          load();
          if (dom.radicalsGroupPills) {
            dom.radicalsGroupPills.addEventListener('click', (e) => {
              const btn = e.target && e.target.closest ? e.target.closest('.rad-group-pill') : null;
              if (!btn) return;
              const nextGroup = btn.dataset.radGroup || 'all';
              if (nextGroup === activeGroup && hasRendered && !isDirty) return;
              activeGroup = nextGroup;
              isDirty = true;
              render();
            });
          }
          if (dom.radicalsStatusBtns) {
            dom.radicalsStatusBtns.forEach((btn) => {
              btn.addEventListener('click', () => {
                const nextStatus = btn.dataset.radStatus || 'all';
                if (nextStatus === activeStatus && hasRendered && !isDirty) return;
                activeStatus = nextStatus;
                isDirty = true;
                render();
              });
            });
          }
          if (dom.btnRadPracticeGroup) {
            dom.btnRadPracticeGroup.addEventListener('click', () => {
              const isPro = window.MoyunAccount ? window.MoyunAccount.isProOrAdmin() : false;
              const groupList =
                activeGroup === 'all' ? RADICALS_DATA : RADICALS_DATA.filter((r) => r.group === activeGroup);
              const allowedList = isPro
                ? groupList
                : groupList.filter((r) => RADICALS_DATA.findIndex((x) => x.id === r.id) < 10);
              if (allowedList.length === 0) {
                if (window.MoyunAccount) {
                  window.MoyunAccount.openUpgradeModal('Luyện bộ thủ 11–50');
                }
                return;
              }
              const unlearned = allowedList.filter((r) => getCount(r.id) === 0);
              const queueList = unlearned.length > 0 ? unlearned : allowedList;
              const groupLabel =
                !isPro && activeGroup === 'all'
                  ? '10 bộ thủ dùng thử'
                  : activeGroup === 'all'
                  ? 'Tất cả 50 bộ thủ'
                  : GROUP_LABELS[activeGroup];
              startPracticeList(queueList, `部 Bộ thủ · ${groupLabel}`);
            });
          }
          if (dom.radicalsGrid) {
            dom.radicalsGrid.addEventListener('click', (e) => {
              const ttsBtn = e.target && e.target.closest ? e.target.closest('.rad-tts-btn') : null;
              if (ttsBtn) {
                e.stopPropagation();
                const ch = ttsBtn.dataset.radSpeak || '';
                if (ch) speakChinese(ch, ttsBtn);
                return;
              }
              const writeBtn = e.target && e.target.closest ? e.target.closest('.radical-write-btn') : null;
              if (writeBtn) {
                const id = writeBtn.dataset.radWrite;
                const globalIdx = RADICALS_DATA.findIndex((r) => r.id === id);
                const isPro = window.MoyunAccount ? window.MoyunAccount.isProOrAdmin() : false;
                if (!isPro && globalIdx >= 10) {
                  if (window.MoyunAccount) {
                    window.MoyunAccount.openUpgradeModal('Luyện đủ 50 Bộ thủ cốt lõi (bộ 11–50)');
                  }
                  return;
                }
                const found = globalIdx >= 0 ? RADICALS_DATA[globalIdx] : null;
                if (found) {
                  startPracticeList([found], `部 Bộ thủ · ${found.radical} (${found.hanViet})`);
                }
              }
            });
          }
        }

        return { init, onEnterMode, markDirty, render, recordCompleted, getCount };
      })();

      // ============================================================
      // 3C-5. MODE 5: STARRED REVIEW ENGINE (星集 ÔN SAO) + 4 CENTRALIZED HELPERS
      // Storage: moyun_starred_words_v1 (array), moyun_autostar_v1 (boolean, default true)
      // ============================================================
      let starredDirty = true;

      const StarredEngine = (() => {
        let starredList = []; // Array<{ key, char, pinyin, meaning, hskLevel, wrongCount, reviewCount, starredAt }>
        let mistakeTracker = Object.create(null); // key -> cumulative wrongCount even before starring
        let autoStarEnabled = true;
        let activeFilter = 'all'; // 'all' | 'mistakes' | 'unmastered'
        let hasRendered = false;
        let lastRenderKey = '';
        let toastTimer = null;
        let turnMistakeToken = ''; // Prevents counting repeated stroke misses in a single word turn

        function showStarToast(msg) {
          if (!dom.starToast || !msg) return;
          if (toastTimer) {
            clearTimeout(toastTimer);
            toastTimer = null;
          }
          dom.starToast.textContent = msg;
          dom.starToast.classList.add('show');
          toastTimer = setTimeout(() => {
            if (dom.starToast) dom.starToast.classList.remove('show');
            toastTimer = null;
          }, 2300);
        }

        function load() {
          starredList = [];
          mistakeTracker = Object.create(null);
          try {
            const raw = localStorage.getItem(STORAGE_KEYS.starredWords);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (Array.isArray(parsed)) {
                const seen = new Set();
                parsed.forEach((it) => {
                  const char = String(it?.char || it?.key || '').trim();
                  if (!char || seen.has(char)) return;
                  seen.add(char);
                  const entry = {
                    key: char,
                    char,
                    pinyin: String(it?.pinyin || '').normalize('NFC'),
                    meaning: String(it?.meaning || ''),
                    hskLevel: Number(it?.hskLevel) >= 1 && Number(it?.hskLevel) <= 9 ? Math.floor(Number(it.hskLevel)) : 1,
                    wrongCount: Math.max(0, Math.floor(Number(it?.wrongCount) || 0)),
                    reviewCount: Math.max(0, Math.floor(Number(it?.reviewCount) || 0)),
                    starredAt: Number(it?.starredAt) || Date.now(),
                  };
                  starredList.push(entry);
                  mistakeTracker[char] = entry.wrongCount;
                });
              }
            }
          } catch (_) {}

          try {
            const rawAuto = localStorage.getItem(STORAGE_KEYS.autoStar);
            if (rawAuto === null) {
              autoStarEnabled = true;
            } else {
              autoStarEnabled = rawAuto !== 'false' && rawAuto !== '0';
            }
          } catch (_) {
            autoStarEnabled = true;
          }

          if (dom.chkAutostarToggle) {
            dom.chkAutostarToggle.checked = autoStarEnabled;
          }
          starredDirty = true;
        }

        function persistList() {
          try {
            localStorage.setItem(STORAGE_KEYS.starredWords, JSON.stringify(starredList));
          } catch (_) {}
          if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
            window.MoyunAccount.scheduleCloudSync();
          }
        }

        function persistAutoStar() {
          try {
            localStorage.setItem(STORAGE_KEYS.autoStar, String(autoStarEnabled));
          } catch (_) {}
        }

        function normalizeWordPayload(wordObj) {
          if (!wordObj) return null;
          const char = String(wordObj.char || wordObj.word || wordObj.key || '').trim();
          if (!char) return null;
          const dictEntry = state.dictMap.get(char);
          const py = String(wordObj.pinyin || dictEntry?.pinyin || getFallbackPinyin(char) || '').normalize('NFC');
          const meaning = String(
            wordObj.meaning || wordObj.vi || (typeof getWordViMeaning === 'function' ? getWordViMeaning(char) : '') || dictEntry?.en || ''
          ).trim();
          const hskLevel = Number(wordObj.hskLevel || wordObj.level || dictEntry?.level || 1);
          return {
            key: char,
            char,
            pinyin: py,
            meaning,
            hskLevel: hskLevel >= 1 && hskLevel <= 9 ? Math.floor(hskLevel) : 1,
          };
        }

        function findIndex(key) {
          const k = String(key || '').trim();
          if (!k) return -1;
          return starredList.findIndex((it) => it.key === k || it.char === k);
        }

        function syncVisibleStarButtons(key = null) {
          // 1. Practice screen active star button
          if (dom.btnPracticeStar) {
            const curItem = state.practiceQueue && state.practiceQueue[state.wordIdx];
            const curKey = curItem ? String(curItem.word || '') : '';
            const active = Boolean(curKey && isStarred(curKey));
            dom.btnPracticeStar.classList.toggle('is-starred', active);
            dom.btnPracticeStar.setAttribute('aria-pressed', String(active));
            dom.btnPracticeStar.title = active ? 'Bỏ gắn sao từ này' : 'Gắn sao từ này để ôn lại';
          }
          // 2. Roadmap cards (or any DOM element carrying data-star-word)
          const selector = key ? `.btn-star-toggle[data-star-word="${CSS.escape ? CSS.escape(key) : key}"]` : '.btn-star-toggle[data-star-word]';
          try {
            document.querySelectorAll(selector).forEach((btn) => {
              const w = btn.dataset.starWord || '';
              const active = Boolean(w && isStarred(w));
              btn.classList.toggle('is-starred', active);
              btn.setAttribute('aria-pressed', String(active));
              btn.title = active ? 'Bỏ gắn sao từ này' : 'Gắn sao từ này để ôn lại';
            });
          } catch (_) {}
        }

        function resetTurnMistakeGuard(turnToken) {
          turnMistakeToken = String(turnToken || '');
        }

        function hasRecordedMistakeThisTurn(turnToken) {
          return Boolean(turnToken && turnMistakeToken === String(turnToken));
        }

        function isStarredImpl(key) {
          return findIndex(key) !== -1;
        }

        function toggleStarWordImpl(wordObj) {
          const info = normalizeWordPayload(wordObj);
          if (!info) return false;
          const idx = findIndex(info.key);
          let nowStarred = false;
          if (idx !== -1) {
            starredList.splice(idx, 1);
            nowStarred = false;
            showStarToast(`Đã bỏ ★「${info.char}」`);
          } else {
            const prevWrong = Math.max(0, Number(mistakeTracker[info.key] || 0));
            starredList.unshift({
              key: info.key,
              char: info.char,
              pinyin: info.pinyin,
              meaning: info.meaning,
              hskLevel: info.hskLevel,
              wrongCount: prevWrong,
              reviewCount: 0,
              starredAt: Date.now(),
            });
            nowStarred = true;
            showStarToast(`Đã thêm「${info.char}」vào Ôn tập`);
          }
          persistList();
          starredDirty = true;
          syncVisibleStarButtons(info.key);
          if (state.mode === 'starred') {
            render();
          }
          return nowStarred;
        }

        function recordWordMistakeImpl(wordObj, turnToken = '') {
          const info = normalizeWordPayload(wordObj);
          if (!info) return 0;
          const token = String(turnToken || `${state.stage}|${state.wordIdx}|${info.key}`);
          // Increment at most ONCE per practice turn of this word
          if (turnMistakeToken === token) {
            return Number(mistakeTracker[info.key] || 0);
          }
          turnMistakeToken = token;

          const idx = findIndex(info.key);
          const nextWrong = (idx !== -1 ? starredList[idx].wrongCount : Number(mistakeTracker[info.key] || 0)) + 1;
          mistakeTracker[info.key] = nextWrong;

          if (idx !== -1) {
            starredList[idx].wrongCount = nextWrong;
            if (!starredList[idx].meaning && info.meaning) starredList[idx].meaning = info.meaning;
            if (!starredList[idx].pinyin && info.pinyin) starredList[idx].pinyin = info.pinyin;
            persistList();
            starredDirty = true;
          } else if (autoStarEnabled && nextWrong >= 3) {
            starredList.unshift({
              key: info.key,
              char: info.char,
              pinyin: info.pinyin,
              meaning: info.meaning,
              hskLevel: info.hskLevel,
              wrongCount: nextWrong,
              reviewCount: 0,
              starredAt: Date.now(),
            });
            persistList();
            starredDirty = true;
            syncVisibleStarButtons(info.key);
            showStarToast(`Tự gắn ★「${info.char}」(sai ${nextWrong} lần)`);
          }

          if (state.mode === 'starred') {
            render();
          }
          return nextWrong;
        }

        function recordStarReviewPassImpl(key, cleanPass = true) {
          const idx = findIndex(key);
          if (idx === -1) return;
          const entry = starredList[idx];
          entry.reviewCount = Math.max(0, Number(entry.reviewCount || 0)) + 1;
          if (cleanPass && entry.wrongCount > 0) {
            entry.wrongCount = Math.max(0, entry.wrongCount - 1);
            mistakeTracker[entry.key] = entry.wrongCount;
          }
          persistList();
          starredDirty = true;
          if (state.mode === 'starred') {
            render();
          }
        }

        function getFilteredList() {
          return starredList.filter((it) => {
            if (activeFilter === 'mistakes') return it.wrongCount >= 2;
            if (activeFilter === 'unmastered') return it.reviewCount === 0 || it.wrongCount > 0;
            return true;
          });
        }

        function buildReviewQueue(list) {
          return list.map((it) => {
            const dictRec = state.dictMap.get(it.char);
            const staticRec = state.staticDataMap.get(it.char);
            return {
              word: it.char,
              level: it.hskLevel || dictRec?.level || 1,
              pinyin: (it.pinyin || dictRec?.pinyin || getFallbackPinyin(it.char)).normalize('NFC'),
              vi: it.meaning || staticRec?.vi || (typeof getWordViMeaning === 'function' ? getWordViMeaning(it.char) : '') || '',
              en: dictRec?.en || '',
              ex: staticRec?.ex || '',
              exVi: staticRec?.exVi || '',
              context: staticRec?.ex || '',
            };
          });
        }

        function startReviewList(list, titleLabel) {
          if (!list || list.length === 0) {
            showStarToast('Danh sách lọc hiện đang trống — hãy gắn ★ hoặc đổi bộ lọc.');
            return;
          }
          const queue = buildReviewQueue(list);
          startWritingWithQueue(queue, {
            fromEl: dom.screenSetup,
            title: titleLabel || `温故 · Ôn tập (${queue.length} từ)`,
            sealChar: '星',
            sourceMode: 'starred',
            roadmapStageIdx: null,
            wasStageClearedBefore: false,
          });
        }

        function speakerSvg() {
          return (
            '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
            '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
            '</svg>'
          );
        }

        function starFilledSvg() {
          return (
            '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
            '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>' +
            '</svg>'
          );
        }

        function render() {
          if (!dom.starredGrid) return;
          const totalCount = starredList.length;
          const totalMistakes = starredList.reduce((acc, it) => acc + Math.max(0, Number(it.wrongCount || 0)), 0);

          if (dom.starredTotalCount) dom.starredTotalCount.textContent = String(totalCount);
          const tabVocabCnt = document.getElementById('starred-tab-vocab-cnt');
          if (tabVocabCnt) tabVocabCnt.textContent = String(totalCount);
          if (typeof LessonTheory !== 'undefined' && LessonTheory.renderStarredTheory) LessonTheory.renderStarredTheory();
          if (window.MoyunHskExam && typeof window.MoyunHskExam.renderReviewShelf === 'function') {
            window.MoyunHskExam.renderReviewShelf();
          }
          if (dom.starredTotalMistakes) dom.starredTotalMistakes.textContent = String(totalMistakes);
          if (dom.chkAutostarToggle) dom.chkAutostarToggle.checked = autoStarEnabled;

          if (dom.starredFilterGroup) {
            dom.starredFilterGroup.querySelectorAll('.starred-filter-btn').forEach((btn) => {
              const act = btn.dataset.starFilter === activeFilter;
              btn.classList.toggle('active', act);
              btn.setAttribute('aria-selected', String(act));
            });
          }

          const items = getFilteredList();
          if (dom.btnStarredStart) {
            dom.btnStarredStart.disabled = items.length === 0;
          }

          dom.starredGrid.innerHTML = '';
          if (items.length === 0) {
            const emptyMsg =
              totalCount === 0
                ? `<div class="starred-empty-box reveal-box">` +
                  `<div class="starred-empty-ico" aria-hidden="true">★</div>` +
                  `<div class="starred-empty-title">Chưa có từ nào được gắn sao</div>` +
                  `<div class="starred-empty-desc">Khi luyện viết/gõ hoặc xem từ trong <strong>Lộ trình</strong>, bấm biểu tượng <strong>★</strong> để lưu lại từ khó. Ngoài ra, nếu bật <em>Tự gắn sao (sai ≥ 3)</em>, các từ hay viết sai sẽ tự động xuất hiện ở đây!</div>` +
                  `</div>`
                : `<div class="starred-empty-box reveal-box">` +
                  `<div class="starred-empty-ico" aria-hidden="true">★</div>` +
                  `<div class="starred-empty-title">Không có từ sao nào khớp bộ lọc này</div>` +
                  `<div class="starred-empty-desc">Chuyển sang <strong>Tất cả sao</strong> để xem toàn bộ ${totalCount} từ đã lưu.</div>` +
                  `</div>`;
            dom.starredGrid.innerHTML = emptyMsg;
            hasRendered = true;
            starredDirty = false;
            lastRenderKey = activeFilter;
            MotionSystem.observeRevealBoxes(dom.starredGrid);
            return;
          }

          const frag = document.createDocumentFragment();
          items.forEach((it) => {
            const card = document.createElement('article');
            card.className = 'starred-card reveal-box';
            const meaningTxt = it.meaning || (typeof getWordViMeaning === 'function' ? getWordViMeaning(it.char) : '') || 'Từ đã đánh dấu';
            card.innerHTML =
              `<div class="starred-card-head">` +
              `<div class="starred-word-main">` +
              `<span class="starred-char">${escapeHtml(it.char)}</span>` +
              `<span class="starred-pinyin">${escapeHtml((it.pinyin || getFallbackPinyin(it.char)).normalize('NFC'))}</span>` +
              `</div>` +
              `<div class="starred-head-actions">` +
              `<button type="button" class="icon-circle-btn tts-btn star-tts-btn" data-star-speak="${escapeHtml(it.char)}" title="Nghe phát âm" aria-label="Nghe phát âm ${escapeHtml(it.char)}">${speakerSvg()}</button>` +
              `<button type="button" class="btn-star-toggle is-starred star-remove-btn" data-star-unstar="${escapeHtml(it.key)}" title="Bỏ gắn sao" aria-label="Bỏ gắn sao ${escapeHtml(it.char)}" aria-pressed="true">${starFilledSvg()}</button>` +
              `</div>` +
              `</div>` +
              `<div class="starred-meaning">${escapeHtml(meaningTxt)}</div>` +
              `<div class="starred-card-foot">` +
              `<div class="starred-badges-wrap">` +
              `<span class="hsk-badge lv-${Math.min(3, Math.max(1, it.hskLevel || 1))}">HSK ${it.hskLevel || 1}</span>` +
              (it.wrongCount > 0 ? `<span class="starred-wrong-badge">Sai ${it.wrongCount} lần</span>` : '') +
              (it.reviewCount > 0 ? `<span class="starred-pass-badge">Ôn ×${it.reviewCount}</span>` : '') +
              `</div>` +
              `<button type="button" class="btn btn-primary starred-practice-one-btn" data-star-practice="${escapeHtml(it.key)}">Ôn ngay</button>` +
              `</div>`;
            frag.appendChild(card);
          });
          dom.starredGrid.appendChild(frag);
          hasRendered = true;
          starredDirty = false;
          lastRenderKey = activeFilter;
          MotionSystem.observeRevealBoxes(dom.starredGrid);
        }

        function onEnterMode() {
          if (window.MoyunHskExam && typeof window.MoyunHskExam.renderReviewShelf === 'function') {
            window.MoyunHskExam.renderReviewShelf();
          }
          if (!hasRendered || starredDirty || lastRenderKey !== activeFilter) {
            render();
          }
        }

        function init() {
          load();
          if (dom.starredFilterGroup) {
            dom.starredFilterGroup.addEventListener('click', (e) => {
              const btn = e.target && e.target.closest ? e.target.closest('.starred-filter-btn') : null;
              if (!btn) return;
              const next = btn.dataset.starFilter || 'all';
              if (next === activeFilter && hasRendered && !starredDirty) return;
              activeFilter = next;
              starredDirty = true;
              render();
            });
          }
          if (dom.chkAutostarToggle) {
            dom.chkAutostarToggle.addEventListener('change', () => {
              autoStarEnabled = Boolean(dom.chkAutostarToggle.checked);
              persistAutoStar();
              showStarToast(autoStarEnabled ? 'Đã bật Tự gắn sao (sai ≥ 3 lần)' : 'Đã tắt Tự gắn sao tự động');
            });
          }
          if (dom.btnStarredStart) {
            dom.btnStarredStart.addEventListener('click', () => {
              if (window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
                window.MoyunAccount.openUpgradeModal('Chế độ 温故 Ôn tập chuỗi từ');
                return;
              }
              const list = getFilteredList();
              startReviewList(list, `温故 · Ôn tập (${list.length} từ)`);
            });
          }
          if (dom.starredGrid) {
            dom.starredGrid.addEventListener('click', (e) => {
              const ttsBtn = e.target && e.target.closest ? e.target.closest('.star-tts-btn') : null;
              if (ttsBtn) {
                e.stopPropagation();
                const ch = ttsBtn.dataset.starSpeak || '';
                if (ch) speakChinese(ch, ttsBtn);
                return;
              }
              const unstarBtn = e.target && e.target.closest ? e.target.closest('.star-remove-btn') : null;
              if (unstarBtn) {
                e.stopPropagation();
                const key = unstarBtn.dataset.starUnstar || '';
                if (key) toggleStarWordImpl({ key, char: key });
                return;
              }
              const pracBtn = e.target && e.target.closest ? e.target.closest('.starred-practice-one-btn') : null;
              if (pracBtn) {
                if (window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
                  window.MoyunAccount.openUpgradeModal('Chế độ 温故 Ôn tập từ khó');
                  return;
                }
                const key = pracBtn.dataset.starPractice || '';
                const idx = findIndex(key);
                if (idx !== -1) {
                  startReviewList([starredList[idx]], `温故 · Ôn tập · ${starredList[idx].char}`);
                }
              }
            });
          }
        }

        function reload() {
          load();
          lastRenderKey = '';
          if (state.mode === 'starred') {
            render();
          }
        }

        function getMistakeMapImpl() {
          return Object.assign({}, mistakeTracker);
        }

        return {
          init,
          reload,
          onEnterMode,
          render,
          getMistakeMap: getMistakeMapImpl,
          isStarred: isStarredImpl,
          toggleStarWord: toggleStarWordImpl,
          recordWordMistake: recordWordMistakeImpl,
          recordStarReviewPass: recordStarReviewPassImpl,
          syncVisibleStarButtons,
          resetTurnMistakeGuard,
          hasRecordedMistakeThisTurn,
          showStarToast,
        };
      })();

      // 4 Centralized Starred Review Helper Functions (Shared across all 5 Modes)
      function isStarred(key) {
        return StarredEngine.isStarred(key);
      }
      function toggleStarWord(wordObj) {
        return StarredEngine.toggleStarWord(wordObj);
      }
      function recordWordMistake(wordObj, turnToken = '') {
        return StarredEngine.recordWordMistake(wordObj, turnToken);
      }
      function recordStarReviewPass(key, cleanPass = true) {
        return StarredEngine.recordStarReviewPass(key, cleanPass);
      }

      // ============================================================
      // 3D. PARALLEL DUEL MODE (对决模式 · PeerJS / WebRTC + BroadcastChannel)
      // ============================================================
      const DuelEngine = (() => {
        const SENDER_ID = `p_${Math.random().toString(36).slice(2, 10)}`;
        const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

        let peer = null;
        let conn = null;
        let bc = null;
        let transport = null; // null | 'peer' | 'bc'
        let joinTimeout = null;
        let countdownTimer = null;
        let liveClockTimer = null;
        let connectFallbackTimer = null;

        const duel = {
          phase: 'idle', // 'idle' | 'lobby' | 'countdown' | 'playing' | 'summary'
          role: 'host', // 'host' | 'guest'
          roomCode: '',
          hostTab: 'host',
          selectedMode: 'write', // 'write' | 'typing' | 'falling'
          selectedFallingDiff: 'easy',
          selectedFallingInput: 'write',
          selectedSrc: 'hsk1', // 'hsk1' | 'hsk2' | 'hsk3' | 'map' | 'starred'
          selectedStageVal: 'random', // 'random' | stageIndex string
          selectedCount: '10', // '5' | '10' | 'all'
          config: null, // { mode, sourceLabel, totalCount }
          words: [], // Array<{ word, level, pinyin, vi, ex, exVi }>
          matchStartMs: 0,
          me: null,
          opp: null,
        };

        function createPlayerObj(name, sc = 0) {
          return {
            name: String(name || '').trim() || 'Kỳ thủ',
            socialCredits: Math.max(0, Math.floor(Number(sc) || 0)),
            ready: false,
            connected: true,
            doneCount: 0,
            correctCount: 0,
            totalCount: 0,
            mistakes: 0,
            accuracy: 100,
            elapsedMs: 0,
            finished: false,
            finishedOrder: 0,
          };
        }

        let finishOrderCounter = 0;

        function generateRoomCode() {
          let suffix = '';
          for (let i = 0; i < 3; i++) {
            suffix += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
          }
          return `MOYUN-${suffix}`;
        }

        function normalizeRoomCode(raw) {
          const clean = String(raw || '')
            .trim()
            .toUpperCase()
            .replace(/[^A-Z0-9-]/g, '');
          if (!clean) return '';
          if (clean.startsWith('MOYUN-')) return clean;
          if (clean.length === 3) return `MOYUN-${clean}`;
          return clean;
        }

        function formatElapsed(ms) {
          const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
          const m = Math.floor(totalSec / 60);
          const s = totalSec % 60;
          return `${m}:${String(s).padStart(2, '0')}`;
        }

        function shuffleCopy(arr) {
          const copy = arr.slice();
          for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
          }
          return copy;
        }

        function setSetupFeedback(msg, type = '') {
          if (!dom.duelSetupFeedback) return;
          dom.duelSetupFeedback.textContent = msg || '';
          dom.duelSetupFeedback.className = `duel-conn-note${type ? ' ' + type : ''}`;
        }

        function setRoomStatus(msg, type = '') {
          if (!dom.duelRoomStatus) return;
          dom.duelRoomStatus.textContent = msg || '';
          dom.duelRoomStatus.className = `duel-conn-note${type ? ' ' + type : ''}`;
        }

        function isActive() {
          return duel.phase === 'playing' || duel.phase === 'countdown' || duel.phase === 'summary';
        }

        function isPlaying() {
          return duel.phase === 'playing';
        }

        function getActiveMode() {
          return duel.config ? duel.config.mode : duel.selectedMode;
        }

        function populateStagePicker() {
          if (!dom.duelStageSelect || !dom.duelStagePickerWrap) return;
          const isMap = duel.selectedSrc === 'map' || duel.selectedSrc === 'starred';
          dom.duelStagePickerWrap.classList.toggle('hidden', isMap);
          if (isMap) return;

          const lv = duel.selectedSrc === 'hsk2' ? 2 : duel.selectedSrc === 'hsk3' ? 3 : 1;
          const stages = RoadmapEngine && RoadmapEngine.getStagesForLevel ? RoadmapEngine.getStagesForLevel(lv) : [];
          dom.duelStageSelect.innerHTML = '';

          const optRand = document.createElement('option');
          optRand.value = 'random';
          optRand.textContent = `Ngẫu nhiên trong toàn bộ HSK ${lv}`;
          dom.duelStageSelect.appendChild(optRand);

          stages.forEach((st, idx) => {
            const opt = document.createElement('option');
            opt.value = String(idx);
            const num = String(idx + 1).padStart(2, '0');
            opt.textContent = st.topicName
              ? `Ải ${num} · ${st.topicName} (${st.words.length} từ)`
              : `第 ${num} 关 · Ải ${num} (${st.words.length} từ)`;
            dom.duelStageSelect.appendChild(opt);
          });

          if (Array.from(dom.duelStageSelect.options).some((o) => o.value === duel.selectedStageVal)) {
            dom.duelStageSelect.value = duel.selectedStageVal;
          } else {
            duel.selectedStageVal = 'random';
            dom.duelStageSelect.value = 'random';
          }
        }

        function buildHostWordBatch() {
          let pool = [];
          let sourceLabel = '';

          if (duel.selectedSrc === 'starred') {
            const allCards = Array.from(document.querySelectorAll('#starred-grid .starred-card'));
            const picked = allCards.filter((c) => c.classList.contains('fg-picked'));
            const useCards = picked.length > 0 ? picked : allCards;
            const fromStarred = useCards.map((c) => {
              const word = (c.querySelector('.starred-char')?.textContent || '').trim();
              const pinyin = (c.querySelector('.starred-pinyin')?.textContent || '').trim();
              const vi = (c.querySelector('.starred-meaning')?.textContent || '').trim();
              const st = state.staticDataMap.get(word);
              return { word, level: 1, pinyin: pinyin || getFallbackPinyin(word), vi: vi || (st ? st.vi : ''), ex: st ? st.ex : '', exVi: st ? st.exVi : '' };
            }).filter((x) => x.word);
            pool = shuffleCopy(fromStarred);
            sourceLabel = picked.length > 0 ? `Ôn tập (${picked.length} từ đã chọn)` : 'Ôn tập (từ gắn sao)';
          } else if (duel.selectedSrc === 'map') {
            const fromSelected = [];
            state.extractedWords.forEach(({ entry, context }, word) => {
              if (state.selectedWords.size === 0 || state.selectedWords.has(word)) {
                const st = state.staticDataMap.get(word);
                fromSelected.push({
                  word,
                  level: entry.level || 1,
                  pinyin: entry.pinyin || getFallbackPinyin(word),
                  vi: entry.vi || (st ? st.vi : '') || getWordViMeaning(word) || entry.en || '',
                  ex: (st ? st.ex : '') || context || '',
                  exVi: (st ? st.exVi : '') || '',
                });
              }
            });
            pool = shuffleCopy(fromSelected);
            sourceLabel = state.currentTitle ? `Màn 2 · ${state.currentTitle}` : 'Từ Màn 2';
          } else {
            const lv = duel.selectedSrc === 'hsk2' ? 2 : duel.selectedSrc === 'hsk3' ? 3 : 1;
            const stages = RoadmapEngine && RoadmapEngine.getStagesForLevel ? RoadmapEngine.getStagesForLevel(lv) : [];
            if (duel.selectedStageVal !== 'random' && stages[Number(duel.selectedStageVal)]) {
              const stObj = stages[Number(duel.selectedStageVal)];
              pool = shuffleCopy(stObj.words);
              sourceLabel = `HSK ${lv} · Ải ${Number(duel.selectedStageVal) + 1}`;
            } else {
              const allLv = state.roadmapWordsByLevel[lv] || [];
              pool = shuffleCopy(allLv);
              sourceLabel = `HSK ${lv} Ngẫu nhiên`;
            }
          }

          if (pool.length === 0) return { words: [], sourceLabel };

          let limit = pool.length;
          if (duel.selectedCount === '5') limit = Math.min(5, pool.length);
          else if (duel.selectedCount === '10') limit = Math.min(10, pool.length);
          else if (duel.selectedStageVal === 'random' && duel.selectedSrc !== 'map') {
            limit = Math.min(20, pool.length);
          }

          const cleanWords = pool.slice(0, limit).map((it) => {
            const st = state.staticDataMap.get(it.word);
            return {
              word: it.word,
              level: Number(it.level) || 1,
              pinyin: it.pinyin || getFallbackPinyin(it.word),
              vi: it.vi || (st ? st.vi : '') || getWordViMeaning(it.word) || it.en || '',
              ex: it.ex || (st ? st.ex : '') || '',
              exVi: it.exVi || (st ? st.exVi : '') || '',
            };
          });
          return { words: cleanWords, sourceLabel };
        }

        function sendMsg(msg) {
          const envelope = Object.assign({ senderId: SENDER_ID }, msg);
          if (conn && conn.open) {
            try { conn.send(envelope); } catch (_) {}
          }
          if (bc && (transport === 'bc' || !conn || !conn.open)) {
            try { bc.postMessage(envelope); } catch (_) {}
          }
        }

        function teardownTransports() {
          if (joinTimeout) { clearTimeout(joinTimeout); joinTimeout = null; }
          if (connectFallbackTimer) { clearTimeout(connectFallbackTimer); connectFallbackTimer = null; }
          if (countdownTimer) { clearTimeout(countdownTimer); countdownTimer = null; }
          if (liveClockTimer) { clearInterval(liveClockTimer); liveClockTimer = null; }
          try { if (conn) conn.close(); } catch (_) {}
          try { if (peer && !peer.destroyed) peer.destroy(); } catch (_) {}
          try { if (bc) bc.close(); } catch (_) {}
          conn = null;
          peer = null;
          bc = null;
          transport = null;
        }

        function renderReadyRoom() {
          if (dom.duelRoomCodeText) dom.duelRoomCodeText.textContent = duel.roomCode || '---';

          if (dom.duelConfigSummary && duel.config) {
            const diffTxt = duel.config.fallingDiff === 'hard' ? 'Khó' : duel.config.fallingDiff === 'medium' ? 'TB' : 'Dễ';
            const modeLabel = duel.config.mode === 'falling'
              ? `Rơi chữ (${diffTxt} · ${duel.config.fallingInput === 'type' ? 'Gõ' : 'Vẽ'})`
              : duel.config.mode === 'typing' ? 'Gõ phím IME' : 'Viết tay';
            dom.duelConfigSummary.innerHTML =
              `<span class="duel-config-pill">${escapeHtml(modeLabel)}</span>` +
              `<span class="duel-config-pill">${escapeHtml(duel.config.sourceLabel)}</span>` +
              `<span class="duel-config-pill">${duel.words.length} từ</span>`;
          }

          if (dom.duelPlayersGrid) {
            const hostCardObj = duel.role === 'host' ? duel.me : duel.opp;
            const guestCardObj = duel.role === 'guest' ? duel.me : duel.opp;
            const renderCard = (roleLabel, p, isMe) => {
              if (!p) {
                return (
                  `<div class="duel-player-card">` +
                  `<span class="duel-player-role">${roleLabel}</span>` +
                  `<div class="duel-player-name" style="color:var(--ink-soft);">Đang chờ đối thủ…</div>` +
                  `<div class="duel-player-status">Chưa kết nối</div>` +
                  `</div>`
                );
              }
              return (
                `<div class="duel-player-card${p.ready ? ' ready' : ''}">` +
                `<span class="duel-player-role">${roleLabel}${isMe ? ' · Bạn' : ''}</span>` +
                `<div class="duel-player-name">${escapeHtml(p.name)}</div>` +
                `<div class="duel-player-sc">${cnFlagSvg(16, 11)}<span>${p.socialCredits.toLocaleString('vi-VN')} SC</span></div>` +
                `<div class="duel-player-status">${p.ready ? '✓ Đã sẵn sàng' : 'Chưa sẵn sàng'}</div>` +
                `</div>`
              );
            };
            dom.duelPlayersGrid.innerHTML =
              renderCard('Chủ phòng (Host)', hostCardObj, duel.role === 'host') +
              renderCard('Khách (Guest)', guestCardObj, duel.role === 'guest');
          }

          if (dom.btnDuelReady) {
            const hasOpp = Boolean(duel.opp && duel.opp.connected);
            dom.btnDuelReady.disabled = !hasOpp || !duel.words.length;
            dom.btnDuelReady.innerHTML = duel.me && duel.me.ready
              ? '<span class="bi-nowrap"><span class="zh-main">取消准备</span><span class="vi-sub">Hủy sẵn sàng</span></span>'
              : '<span class="bi-nowrap"><span class="zh-main">准备</span><span class="vi-sub">Sẵn sàng</span></span>';
          }
        }

        function sortDuoRankings(players) {
          return players.slice().sort((a, b) => {
            // 1. Finished first (hoàn thành trước)
            if (a.finished !== b.finished) return a.finished ? -1 : 1;
            if (!a.finished && !b.finished && a.doneCount !== b.doneCount) {
              return b.doneCount - a.doneCount;
            }
            // 2. Accuracy (độ chính xác)
            if (a.accuracy !== b.accuracy) return b.accuracy - a.accuracy;
            // 3. Shorter elapsed time (thời gian ngắn hơn)
            if (a.elapsedMs !== b.elapsedMs) return a.elapsedMs - b.elapsedMs;
            return (a.finishedOrder || 99) - (b.finishedOrder || 99);
          });
        }

        function buildLeaderboardRowHtml(p, rankIdx, isMe, isSummary = false) {
          const total = Math.max(1, p.totalCount || duel.words.length || 1);
          const pct = Math.min(100, Math.round((p.doneCount / total) * 100));
          const rankLabel = rankIdx === 0 ? '#1' : '#2';
          const statusTag = p.finished ? ' · ✓ Xong' : '';
          return (
            `<div class="duel-lb-row${rankIdx === 0 ? ' leader' : ''} ${isMe ? 'is-me' : 'is-opp'}">` +
            `<div class="duel-lb-top">` +
            `<span class="duel-lb-name-wrap"><span class="duel-lb-rank">${rankLabel}</span><span class="duel-lb-name">${escapeHtml(p.name)}${isMe ? ' (Bạn)' : ''}</span></span>` +
            `<span style="font-weight:700;color:var(--ink-deep);">${p.doneCount}/${total}${statusTag}</span>` +
            `</div>` +
            `<div class="duel-lb-track"><div class="duel-lb-fill" style="width:${pct}%"></div></div>` +
            `<div class="duel-lb-stats">` +
            `<span>Chính xác: <strong>${p.accuracy}%</strong> · ${formatElapsed(p.elapsedMs)}</span>` +
            `<span class="duel-lb-sc">${cnFlagSvg(15, 10)}<span>${p.socialCredits.toLocaleString('vi-VN')} SC</span></span>` +
            `</div>` +
            `</div>`
          );
        }

        function renderLiveLeaderboard() {
          if (!dom.duelLiveBar || !dom.duelLiveRows || !duel.me) return;
          if (!isActive()) {
            dom.duelLiveBar.classList.add('hidden');
            return;
          }
          dom.duelLiveBar.classList.remove('hidden');

          if (duel.phase === 'playing' && !duel.me.finished && duel.matchStartMs > 0) {
            duel.me.elapsedMs = Math.max(0, performance.now() - duel.matchStartMs);
          }

          if (dom.duelLiveMeta && duel.config) {
            const modeText = duel.config.mode === 'typing' ? 'Gõ phím' : 'Viết tay';
            dom.duelLiveMeta.textContent = `${duel.roomCode} · ${modeText} · ${formatElapsed(duel.me.elapsedMs)}`;
          }

          const list = duel.opp ? [duel.me, duel.opp] : [duel.me];
          const sorted = sortDuoRankings(list);
          dom.duelLiveRows.innerHTML = sorted
            .map((p, idx) => buildLeaderboardRowHtml(p, idx, p === duel.me, false))
            .join('');

          if (duel.phase === 'summary') {
            renderDuelSummaryModal();
          }
        }

        function mountLiveBarForMode(mode) {
          if (!dom.duelLiveBar) return;
          const targetSlot = mode === 'falling'
            ? document.getElementById('duel-live-slot-falling')
            : mode === 'typing' ? dom.duelLiveSlotTyping : dom.duelLiveSlotPractice;
          if (targetSlot && dom.duelLiveBar.parentElement !== targetSlot) {
            targetSlot.appendChild(dom.duelLiveBar);
          }
          dom.duelLiveBar.classList.remove('hidden');
          renderLiveLeaderboard();
        }

        function broadcastProgress() {
          if (!duel.me || !isActive()) return;
          if (!duel.me.finished && duel.matchStartMs > 0) {
            duel.me.elapsedMs = Math.max(0, performance.now() - duel.matchStartMs);
          }
          duel.me.socialCredits = Math.max(0, Math.floor(Number(state.userProfile.socialCredits) || 0));
          sendMsg({
            type: 'progress',
            payload: {
              name: duel.me.name,
              doneCount: duel.me.doneCount,
              totalCount: duel.me.totalCount,
              mistakes: duel.me.mistakes,
              accuracy: duel.me.accuracy,
              elapsedMs: Math.round(duel.me.elapsedMs),
              socialCredits: duel.me.socialCredits,
              finished: duel.me.finished,
            },
          });
          renderLiveLeaderboard();
        }

        function renderDuelSummaryModal() {
          if (!dom.duelSummaryModal || !duel.me) return;
          const list = duel.opp ? [duel.me, duel.opp] : [duel.me];
          const sorted = sortDuoRankings(list);
          const bothFinished = !duel.opp || (duel.me.finished && duel.opp.finished);

          if (dom.duelWinnerTitle && dom.duelWinnerSub) {
            if (!bothFinished) {
              dom.duelWinnerTitle.textContent = 'Bạn đã về đích! Đang chờ đối thủ hoàn thành…';
              dom.duelWinnerSub.textContent = `Tiến độ đối thủ: ${duel.opp.doneCount}/${duel.opp.totalCount || duel.words.length} · Bảng xếp hạng cập nhật trực tiếp`;
            } else {
              const winner = sorted[0];
              const isMeWinner = winner === duel.me;
              if (!duel.winRecorded) {
                duel.winRecorded = true;
                if (duel.opp && isMeWinner) {
                  UserProfile.incrementDuelWins();
                } else if (typeof LiveLeaderboard !== 'undefined' && LiveLeaderboard.syncProfile) {
                  LiveLeaderboard.syncProfile();
                }
              }
              dom.duelWinnerTitle.textContent = isMeWinner
                ? `Chiến thắng! ${winner.name} về nhất`
                : `${winner.name} giành chiến thắng!`;
              dom.duelWinnerSub.textContent =
                'Xếp hạng theo: Hoàn thành trước → Độ chính xác → Thời gian ngắn hơn';
            }
          }

          if (dom.duelSummaryList) {
            dom.duelSummaryList.innerHTML = sorted
              .map((p, idx) => buildLeaderboardRowHtml(p, idx, p === duel.me, true))
              .join('');
          }
        }

        function openDuelSummaryModal() {
          duel.phase = 'summary';
          renderDuelSummaryModal();
          if (dom.duelSummaryModal) {
            dom.duelSummaryModal.classList.add('open');
            dom.duelSummaryModal.setAttribute('aria-hidden', 'false');
          }
        }

        function closeDuelSummaryModal() {
          if (dom.duelSummaryModal) {
            dom.duelSummaryModal.classList.remove('open');
            dom.duelSummaryModal.setAttribute('aria-hidden', 'true');
          }
        }

        function launchMatchNow() {
          duel.phase = 'playing';
          duel.matchStartMs = performance.now();
          duel.winRecorded = false;
          finishOrderCounter = 0;

          const total = duel.words.length;
          [duel.me, duel.opp].forEach((p) => {
            if (!p) return;
            p.doneCount = 0;
            p.correctCount = 0;
            p.totalCount = total;
            p.mistakes = 0;
            p.accuracy = 100;
            p.elapsedMs = 0;
            p.finished = false;
            p.finishedOrder = 0;
          });

          if (liveClockTimer) clearInterval(liveClockTimer);
          liveClockTimer = setInterval(() => {
            if (duel.phase === 'playing') renderLiveLeaderboard();
          }, 1000);

          const activeFromEl = !dom.screenPractice.classList.contains('hidden')
            ? dom.screenPractice
            : !dom.screenTyping.classList.contains('hidden')
            ? dom.screenTyping
            : !dom.screenMap.classList.contains('hidden')
            ? dom.screenMap
            : dom.screenSetup;

          const mode = getActiveMode();
          const title = `对决 · ${duel.config ? duel.config.sourceLabel : 'HSK'}`;
          mountLiveBarForMode(mode);

          if (mode === 'falling' && window.MoyunV51 && window.MoyunV51.openFallingDuel) {
            window.MoyunV51.openFallingDuel(duel.words, {
              diff: (duel.config && duel.config.fallingDiff) || 'easy',
              inputMode: (duel.config && duel.config.fallingInput) || 'write',
              title,
            });
          } else if (mode === 'typing') {
            TypingEngine.start(duel.words, {
              fromEl: activeFromEl,
              title,
              sourceMode: 'duel',
            });
          } else {
            startWritingWithQueue(duel.words, {
              fromEl: activeFromEl,
              title,
              sealChar: '决',
              sourceMode: 'duel',
              duelStartStage: 3,
            });
          }

          broadcastProgress();
        }

        function runCountdownAndLaunch() {
          if (duel.phase === 'countdown' || duel.phase === 'playing') return;
          duel.phase = 'countdown';
          closeLobbyModal(false);
          closeDuelSummaryModal();

          const steps = ['3', '2', '1', '开战!'];
          let idx = 0;
          if (dom.duelCountdownOverlay) dom.duelCountdownOverlay.classList.remove('hidden');

          const showStep = () => {
            if (duel.phase !== 'countdown') return;
            const val = steps[idx];
            if (dom.duelCountdownNum) {
              dom.duelCountdownNum.textContent = val;
              dom.duelCountdownNum.style.animation = 'none';
              void dom.duelCountdownNum.offsetWidth;
              dom.duelCountdownNum.style.animation = '';
            }
            if (dom.duelCountdownSub) {
              const modeLabel = getActiveMode() === 'typing' ? 'Gõ phím IME' : 'Viết tay';
              dom.duelCountdownSub.textContent =
                idx < 3
                  ? `${modeLabel} · ${duel.words.length} từ · Chuẩn bị!`
                  : 'Bắt đầu!';
            }
            if (idx < 3) SoundFX.playCharComplete();
            else SoundFX.playWordSuccess();

            idx += 1;
            if (idx < steps.length) {
              countdownTimer = setTimeout(showStep, 820);
            } else {
              countdownTimer = setTimeout(() => {
                if (dom.duelCountdownOverlay) dom.duelCountdownOverlay.classList.add('hidden');
                launchMatchNow();
              }, 460);
            }
          };
          showStep();
        }

        function checkBothReady() {
          if (duel.role !== 'host' || duel.phase !== 'lobby') return;
          if (duel.me && duel.me.ready && duel.opp && duel.opp.ready && duel.words.length > 0) {
            sendMsg({
              type: 'start_countdown',
              config: duel.config,
              words: duel.words,
            });
            runCountdownAndLaunch();
          }
        }

        function handleIncomingMessage(msg, via) {
          if (!msg || typeof msg !== 'object' || msg.senderId === SENDER_ID) return;
          if (!transport && via) transport = via;

          switch (msg.type) {
            case 'hello': {
              if (duel.role !== 'host') return;
              duel.opp = createPlayerObj(msg.name || 'Kỳ thủ 2', msg.socialCredits || 0);
              duel.opp.totalCount = duel.words.length;
              setRoomStatus(`Đã kết nối với ${duel.opp.name}! Cả 2 cùng bấm Sẵn sàng để bắt đầu.`, 'ok');
              sendMsg({
                type: 'room_sync',
                host: {
                  name: duel.me.name,
                  socialCredits: duel.me.socialCredits,
                  ready: duel.me.ready,
                },
                config: duel.config,
                words: duel.words,
              });
              renderReadyRoom();
              break;
            }
            case 'room_sync': {
              if (duel.role !== 'guest') return;
              if (joinTimeout) { clearTimeout(joinTimeout); joinTimeout = null; }
              duel.config = msg.config || duel.config;
              duel.words = Array.isArray(msg.words) ? msg.words : [];
              duel.opp = createPlayerObj(msg.host?.name || 'Chủ phòng', msg.host?.socialCredits || 0);
              duel.opp.ready = Boolean(msg.host?.ready);
              duel.opp.totalCount = duel.words.length;
              if (duel.me) duel.me.totalCount = duel.words.length;
              duel.phase = 'lobby';
              showReadyRoomView();
              setRoomStatus(`Đã vào phòng ${duel.roomCode}! Bấm Sẵn sàng để bắt đầu.`, 'ok');
              renderReadyRoom();
              break;
            }
            case 'ready': {
              if (!duel.opp) {
                duel.opp = createPlayerObj(msg.name || 'Đối thủ', msg.socialCredits || 0);
              }
              duel.opp.ready = Boolean(msg.ready);
              if (msg.name) duel.opp.name = msg.name;
              if (typeof msg.socialCredits === 'number') duel.opp.socialCredits = msg.socialCredits;
              renderReadyRoom();
              checkBothReady();
              break;
            }
            case 'start_countdown': {
              if (msg.config) duel.config = msg.config;
              if (Array.isArray(msg.words) && msg.words.length > 0) duel.words = msg.words;
              runCountdownAndLaunch();
              break;
            }
            case 'progress': {
              const p = msg.payload || {};
              if (!duel.opp) duel.opp = createPlayerObj(p.name || 'Đối thủ', p.socialCredits || 0);
              if (p.name) duel.opp.name = p.name;
              duel.opp.doneCount = Math.max(0, Number(p.doneCount) || 0);
              duel.opp.totalCount = Math.max(1, Number(p.totalCount) || duel.words.length || 1);
              duel.opp.mistakes = Math.max(0, Number(p.mistakes) || 0);
              duel.opp.accuracy = Math.max(0, Math.min(100, Number(p.accuracy ?? 100)));
              duel.opp.elapsedMs = Math.max(0, Number(p.elapsedMs) || 0);
              duel.opp.socialCredits = Math.max(0, Number(p.socialCredits) || 0);
              if (p.finished && !duel.opp.finished) {
                duel.opp.finished = true;
                duel.opp.finishedOrder = ++finishOrderCounter;
              }
              renderLiveLeaderboard();
              break;
            }
            case 'rematch_req': {
              enterRematchLobby(false);
              break;
            }
            case 'leave': {
              if (duel.opp) duel.opp.connected = false;
              setRoomStatus('Đối thủ đã rời phòng đấu.', 'err');
              if (duel.phase === 'lobby') {
                duel.opp = null;
                if (duel.me) duel.me.ready = false;
                renderReadyRoom();
              } else if (duel.phase === 'summary') {
                if (dom.duelWinnerSub) dom.duelWinnerSub.textContent = 'Đối thủ đã rời phòng.';
              }
              break;
            }
          }
        }

        function attachPeerConn(c) {
          conn = c;
          c.on('open', () => {
            transport = 'peer';
            if (duel.role === 'guest') {
              sendMsg({
                type: 'hello',
                name: duel.me.name,
                socialCredits: duel.me.socialCredits,
              });
            }
          });
          c.on('data', (data) => handleIncomingMessage(data, 'peer'));
          c.on('close', () => {
            if (transport === 'peer') {
              handleIncomingMessage({ senderId: 'sys', type: 'leave' }, 'peer');
            }
          });
        }

        function openBroadcastChannel(code) {
          if (typeof BroadcastChannel === 'undefined') return;
          try {
            bc = new BroadcastChannel(`moyun_duel_${code}`);
            bc.onmessage = (ev) => handleIncomingMessage(ev.data, 'bc');
          } catch (_) {
            bc = null;
          }
        }

        function showReadyRoomView() {
          if (dom.duelSetupView) dom.duelSetupView.classList.add('hidden');
          if (dom.duelRoomView) dom.duelRoomView.classList.remove('hidden');
          renderReadyRoom();
        }

        function showSetupView() {
          if (dom.duelRoomView) dom.duelRoomView.classList.add('hidden');
          if (dom.duelSetupView) dom.duelSetupView.classList.remove('hidden');
          setSetupFeedback('');
        }

        function createRoom() {
          const { words, sourceLabel } = buildHostWordBatch();
          if (words.length === 0) {
            setSetupFeedback('Chưa có từ vựng trong nguồn này. Hãy đợi từ điển tải xong hoặc chọn cấp HSK khác.', 'err');
            return;
          }

          teardownTransports();
          const accSessHost = window.MoyunAccount && window.MoyunAccount.getSession ? window.MoyunAccount.getSession() : null;
          const hostName = String((accSessHost && accSessHost.display_name) || state.userProfile.name || '').trim() || 'Chủ phòng';
          if (dom.duelHostName) dom.duelHostName.value = hostName;

          duel.role = 'host';
          duel.roomCode = generateRoomCode();
          duel.words = words;
          duel.config = {
            mode: duel.selectedMode,
            fallingDiff: duel.selectedFallingDiff || 'easy',
            fallingInput: duel.selectedFallingInput || 'write',
            sourceLabel,
            totalCount: words.length,
          };
          duel.me = createPlayerObj(hostName, state.userProfile.socialCredits);
          duel.me.totalCount = words.length;
          duel.opp = null;
          duel.phase = 'lobby';

          openBroadcastChannel(duel.roomCode);

          if (typeof window.Peer === 'function') {
            try {
              const peerId = `moyun-duel-${duel.roomCode.toLowerCase()}`;
              peer = new window.Peer(peerId);
              let hostReconnectTries = 0;
              peer.on('open', () => {
                hostReconnectTries = 0;
                if (duel.phase === 'lobby' && !duel.opp) {
                  setRoomStatus('Phòng đã mở (WebRTC + Tab cục bộ). Gửi mã phòng cho đối thủ để bắt đầu!', 'ok');
                }
              });
              peer.on('connection', (incomingConn) => {
                attachPeerConn(incomingConn);
              });
              peer.on('disconnected', () => {
                if (!peer || peer.destroyed || hostReconnectTries >= 3) return;
                hostReconnectTries += 1;
                if (duel.phase === 'lobby') {
                  setRoomStatus(`Mất tín hiệu máy chủ PeerJS, đang kết nối lại (${hostReconnectTries}/3)…`);
                }
                setTimeout(() => {
                  try {
                    if (peer && !peer.destroyed && peer.disconnected) peer.reconnect();
                  } catch (_) {}
                }, 1500);
              });
              peer.on('error', () => {
                if (duel.phase === 'lobby' && !duel.opp) {
                  setRoomStatus('Đang dùng chế độ phòng cục bộ cùng trình duyệt (BroadcastChannel). Mở tab thứ 2 để đấu ngay!');
                }
              });
            } catch (_) {}
          }

          showReadyRoomView();
          setRoomStatus('Đang chờ đối thủ nhập mã phòng để kết nối…');
        }

        function joinRoom() {
          const code = normalizeRoomCode(dom.duelJoinCode ? dom.duelJoinCode.value : '');
          if (!code || code.length < 4) {
            setSetupFeedback('Vui lòng nhập mã phòng hợp lệ (VD: MOYUN-4X9).', 'err');
            if (dom.duelJoinCode) dom.duelJoinCode.focus();
            return;
          }

          teardownTransports();
          const accSessGuest = window.MoyunAccount && window.MoyunAccount.getSession ? window.MoyunAccount.getSession() : null;
          const guestName = String((accSessGuest && accSessGuest.display_name) || state.userProfile.name || '').trim() || 'Khách';
          if (dom.duelGuestName) dom.duelGuestName.value = guestName;

          duel.role = 'guest';
          duel.roomCode = code;
          duel.words = [];
          duel.config = null;
          duel.me = createPlayerObj(guestName, state.userProfile.socialCredits);
          duel.opp = null;
          duel.phase = 'lobby';

          setSetupFeedback(`Đang kết nối tới phòng ${code}…`);
          openBroadcastChannel(code);

          // Instant same-browser 2-tab handshake via BroadcastChannel
          if (bc) {
            try {
              bc.postMessage({
                senderId: SENDER_ID,
                type: 'hello',
                name: duel.me.name,
                socialCredits: duel.me.socialCredits,
              });
            } catch (_) {}
          }

          // Cross-device WebRTC handshake via PeerJS
          if (typeof window.Peer === 'function') {
            try {
              peer = new window.Peer();
              let guestReconnectTries = 0;
              peer.on('open', () => {
                guestReconnectTries = 0;
                if (transport === 'bc') return; // Already connected instantly via BroadcastChannel
                const targetId = `moyun-duel-${code.toLowerCase()}`;
                const c = peer.connect(targetId, { reliable: true });
                attachPeerConn(c);
              });
              peer.on('disconnected', () => {
                if (!peer || peer.destroyed || guestReconnectTries >= 3) return;
                guestReconnectTries += 1;
                if (duel.phase === 'lobby' && !duel.opp) {
                  setSetupFeedback(`Mất kết nối PeerJS, đang thử kết nối lại (${guestReconnectTries}/3)…`);
                }
                setTimeout(() => {
                  try {
                    if (peer && !peer.destroyed && peer.disconnected) peer.reconnect();
                  } catch (_) {}
                }, 1500);
              });
              peer.on('error', () => {
                if (!transport) {
                  setSetupFeedback('Không kết nối được qua PeerJS. Nếu thử trên cùng máy, hãy đảm bảo chủ phòng đang mở ở tab khác.', 'err');
                }
              });
            } catch (_) {}
          }

          joinTimeout = setTimeout(() => {
            if (!duel.opp) {
              setSetupFeedback(`Chưa tìm thấy phòng ${code}. Kiểm tra lại mã phòng hoặc bảo chủ phòng giữ cửa sổ mở.`, 'err');
            }
          }, 8000);
        }

        function toggleReady() {
          if (!duel.me || !duel.opp) return;
          duel.me.ready = !duel.me.ready;
          duel.me.socialCredits = state.userProfile.socialCredits;
          sendMsg({
            type: 'ready',
            ready: duel.me.ready,
            name: duel.me.name,
            socialCredits: duel.me.socialCredits,
          });
          renderReadyRoom();
          checkBothReady();
        }

        function enterRematchLobby(isInitiator = true) {
          closeDuelSummaryModal();
          if (liveClockTimer) { clearInterval(liveClockTimer); liveClockTimer = null; }
          if (dom.duelLiveBar) dom.duelLiveBar.classList.add('hidden');
          duel.phase = 'lobby';
          if (duel.me) duel.me.ready = false;
          if (duel.opp) duel.opp.ready = false;

          if (isInitiator) {
            sendMsg({ type: 'rematch_req' });
          }

          if (duel.role === 'host') {
            const { words, sourceLabel } = buildHostWordBatch();
            if (words.length > 0) {
              duel.words = words;
              duel.config = { mode: duel.selectedMode, sourceLabel, totalCount: words.length };
            }
            sendMsg({
              type: 'room_sync',
              host: {
                name: duel.me.name,
                socialCredits: state.userProfile.socialCredits,
                ready: false,
              },
              config: duel.config,
              words: duel.words,
            });
          }

          openLobbyModal(true);
          setRoomStatus('Sẵn sàng cho ván mới! Cả 2 bấm Sẵn sàng để bắt đầu.', 'ok');
          renderReadyRoom();
        }

        function leaveRoom(returnHome = true) {
          if (duel.phase !== 'idle') {
            sendMsg({ type: 'leave' });
          }
          teardownTransports();
          closeDuelSummaryModal();
          closeLobbyModal(false);
          if (dom.duelCountdownOverlay) dom.duelCountdownOverlay.classList.add('hidden');
          if (dom.duelLiveBar) dom.duelLiveBar.classList.add('hidden');
          if (dom.practiceStageStepper) dom.practiceStageStepper.classList.remove('hidden');

          duel.phase = 'idle';
          duel.roomCode = '';
          duel.words = [];
          duel.config = null;
          duel.me = null;
          duel.opp = null;

          const fgEl = document.getElementById('screen-falling-game');
          if (returnHome && fgEl && !fgEl.classList.contains('hidden') && window.MoyunV51 && window.MoyunV51.closeFallingGame) {
            window.MoyunV51.closeFallingGame();
          } else if (returnHome && (dom.screenPractice && !dom.screenPractice.classList.contains('hidden') || dom.screenTyping && !dom.screenTyping.classList.contains('hidden'))) {
            returnToSetup();
          }
        }

        let duelPaneTimer = null;
        function setDuelTab(tab) {
          const isHost = tab !== 'guest';
          const prevTab = duel.hostTab;
          const changed = prevTab && prevTab !== (isHost ? 'host' : 'guest');
          duel.hostTab = isHost ? 'host' : 'guest';

          const tabsBar = document.getElementById('duel-tabs-bar');
          if (tabsBar) tabsBar.classList.toggle('is-guest', !isHost);

          if (dom.btnDuelTabHost) {
            dom.btnDuelTabHost.classList.toggle('active', isHost);
            dom.btnDuelTabHost.setAttribute('aria-selected', String(isHost));
          }
          if (dom.btnDuelTabGuest) {
            dom.btnDuelTabGuest.classList.toggle('active', !isHost);
            dom.btnDuelTabGuest.setAttribute('aria-selected', String(!isHost));
          }

          const stage = document.getElementById('duel-panes-stage');
          const nextPane = isHost ? dom.duelHostPane : dom.duelGuestPane;
          const prevPane = isHost ? dom.duelGuestPane : dom.duelHostPane;

          if (stage && changed) {
            clearTimeout(duelPaneTimer);
            const fromH = stage.getBoundingClientRect().height;
            stage.style.height = fromH + 'px';
            if (prevPane) {
              prevPane.classList.add('hidden');
              prevPane.classList.remove('duel-pane-anim-left', 'duel-pane-anim-right');
            }
            if (nextPane) {
              nextPane.classList.remove('hidden', 'duel-pane-anim-left', 'duel-pane-anim-right');
              void nextPane.offsetWidth;
              nextPane.classList.add(isHost ? 'duel-pane-anim-left' : 'duel-pane-anim-right');
            }
            const toH = nextPane ? nextPane.scrollHeight + 12 : 0;
            requestAnimationFrame(() => {
              stage.style.height = toH + 'px';
            });
            duelPaneTimer = setTimeout(() => {
              stage.style.height = '';
            }, 400);
          } else {
            if (dom.duelHostPane) {
              dom.duelHostPane.classList.toggle('hidden', !isHost);
              dom.duelHostPane.classList.remove('duel-pane-anim-left', 'duel-pane-anim-right');
            }
            if (dom.duelGuestPane) {
              dom.duelGuestPane.classList.toggle('hidden', isHost);
              dom.duelGuestPane.classList.remove('duel-pane-anim-left', 'duel-pane-anim-right');
            }
            if (stage) stage.style.height = '';
          }
          setSetupFeedback('');
        }

        function openLobbyModal(stayInRoom = false) {
          if (!dom.duelModal) return;
          const accSessOpen = window.MoyunAccount && window.MoyunAccount.getSession ? window.MoyunAccount.getSession() : null;
          const savedName = String((accSessOpen && accSessOpen.display_name) || state.userProfile.name || '').trim();
          if (dom.duelHostName) dom.duelHostName.value = savedName;
          if (dom.duelGuestName) dom.duelGuestName.value = savedName;

          const hasMapWords = state.extractedWords && state.extractedWords.size > 0;
          if (dom.btnDuelSrcMap) {
            dom.btnDuelSrcMap.disabled = !hasMapWords;
            dom.btnDuelSrcMap.title = hasMapWords
              ? `Dùng ${state.selectedWords.size || state.extractedWords.size} từ ở Màn 2`
              : 'Hãy phân tích một bài hát hoặc văn bản trước để dùng nguồn Màn 2';
            if (!hasMapWords && duel.selectedSrc === 'map') {
              duel.selectedSrc = 'hsk1';
              dom.duelSrcBtns.forEach((b) => b.classList.toggle('active', b.dataset.duelSrc === 'hsk1'));
            }
          }
          populateStagePicker();

          if (stayInRoom && duel.roomCode) {
            showReadyRoomView();
          } else if (duel.phase === 'lobby' && duel.roomCode) {
            showReadyRoomView();
          } else {
            showSetupView();
            setDuelTab(duel.hostTab || 'host');
          }

          dom.duelModal.classList.add('open');
          dom.duelModal.setAttribute('aria-hidden', 'false');
        }

        function closeLobbyModal(resetIfWaiting = false) {
          if (dom.duelModal) {
            dom.duelModal.classList.remove('open');
            dom.duelModal.setAttribute('aria-hidden', 'true');
          }
          if (resetIfWaiting && duel.phase === 'lobby') {
            leaveRoom(false);
          }
        }

        function recordWordDone(doneCount, mistakesCount, accuracyPct) {
          if (!isPlaying() || !duel.me) return;
          duel.me.doneCount = Math.min(duel.me.totalCount || duel.words.length, Math.max(0, Number(doneCount) || 0));
          duel.me.mistakes = Math.max(0, Number(mistakesCount) || 0);
          duel.me.accuracy = Math.max(0, Math.min(100, Math.round(Number(accuracyPct ?? 100))));
          broadcastProgress();
        }

        function recordMistake(mistakesCount, accuracyPct) {
          if (!isPlaying() || !duel.me) return;
          duel.me.mistakes = Math.max(0, Number(mistakesCount) || 0);
          duel.me.accuracy = Math.max(0, Math.min(100, Math.round(Number(accuracyPct ?? 100))));
          broadcastProgress();
        }

        function recordMatchFinished(doneCount, mistakesCount, accuracyPct) {
          if (!isPlaying() || !duel.me) return;
          duel.me.doneCount = Math.min(duel.me.totalCount || duel.words.length, Math.max(0, Number(doneCount) || 0));
          duel.me.mistakes = Math.max(0, Number(mistakesCount) || 0);
          duel.me.accuracy = Math.max(0, Math.min(100, Math.round(Number(accuracyPct ?? 100))));
          duel.me.elapsedMs = Math.max(0, performance.now() - duel.matchStartMs);
          if (!duel.me.finished) {
            duel.me.finished = true;
            duel.me.finishedOrder = ++finishOrderCounter;
          }
          broadcastProgress();
          openDuelSummaryModal();
        }

        function syncCreditsNow() {
          if (duel.me) {
            duel.me.socialCredits = state.userProfile.socialCredits;
            if (isPlaying() || duel.phase === 'summary') broadcastProgress();
            else if (duel.phase === 'lobby') renderReadyRoom();
          }
        }

        function initEvents() {
          if (dom.btnOpenDuel) dom.btnOpenDuel.addEventListener('click', () => openLobbyModal(false));
          if (dom.btnDuelClose) dom.btnDuelClose.addEventListener('click', () => closeLobbyModal(false));
          if (dom.duelModal) {
            dom.duelModal.addEventListener('click', (e) => {
              if (e.target === dom.duelModal) closeLobbyModal(false);
            });
          }

          if (dom.btnDuelTabHost) {
            dom.btnDuelTabHost.addEventListener('click', () => setDuelTab('host'));
          }

          if (dom.btnDuelTabGuest) {
            dom.btnDuelTabGuest.addEventListener('click', () => setDuelTab('guest'));
          }

          dom.duelModeBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
              const m = btn.dataset.duelMode;
              duel.selectedMode = m === 'typing' ? 'typing' : m === 'falling' ? 'falling' : 'write';
              dom.duelModeBtns.forEach((b) => b.classList.toggle('active', b === btn));
              const fgOpts = document.getElementById('duel-falling-opts');
              if (fgOpts) fgOpts.classList.toggle('hidden', duel.selectedMode !== 'falling');
            });
          });
          document.querySelectorAll('#duel-fg-diff-group .duel-seg-btn').forEach((b) => {
            b.addEventListener('click', () => {
              duel.selectedFallingDiff = b.dataset.duelFgdiff || 'easy';
              document.querySelectorAll('#duel-fg-diff-group .duel-seg-btn').forEach((x) => x.classList.toggle('active', x === b));
            });
          });
          document.querySelectorAll('#duel-fg-in-group .duel-seg-btn').forEach((b) => {
            b.addEventListener('click', () => {
              duel.selectedFallingInput = b.dataset.duelFgin || 'write';
              document.querySelectorAll('#duel-fg-in-group .duel-seg-btn').forEach((x) => x.classList.toggle('active', x === b));
            });
          });

          dom.duelSrcBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
              if (btn.disabled) return;
              duel.selectedSrc = btn.dataset.duelSrc || 'hsk1';
              duel.selectedStageVal = 'random';
              dom.duelSrcBtns.forEach((b) => b.classList.toggle('active', b === btn));
              populateStagePicker();
            });
          });

          if (dom.duelStageSelect) {
            dom.duelStageSelect.addEventListener('change', () => {
              duel.selectedStageVal = dom.duelStageSelect.value || 'random';
            });
          }

          dom.duelCountBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
              duel.selectedCount = btn.dataset.duelCount || '10';
              dom.duelCountBtns.forEach((b) => b.classList.toggle('active', b === btn));
            });
          });

          const guardedCreateRoom = () => {
            if (window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
              window.MoyunAccount.openUpgradeModal('Tạo phòng đấu 1v1 (对决)');
              return;
            }
            createRoom();
          };
          const guardedJoinRoom = () => {
            if (window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
              window.MoyunAccount.openUpgradeModal('Tham gia phòng đấu 1v1 (对决)');
              return;
            }
            joinRoom();
          };
          if (dom.btnDuelCreate) dom.btnDuelCreate.addEventListener('click', guardedCreateRoom);
          if (dom.btnDuelJoin) dom.btnDuelJoin.addEventListener('click', guardedJoinRoom);
          if (dom.duelJoinCode) {
            dom.duelJoinCode.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                guardedJoinRoom();
              }
            });
          }

          if (dom.btnDuelCopyCode) {
            dom.btnDuelCopyCode.addEventListener('click', async () => {
              if (!duel.roomCode) return;
              try {
                await navigator.clipboard.writeText(duel.roomCode);
                setRoomStatus(`Đã chép mã phòng ${duel.roomCode}! Gửi cho bạn bè hoặc mở tab thứ 2.`, 'ok');
              } catch (_) {
                setRoomStatus(`Mã phòng của bạn: ${duel.roomCode}`);
              }
            });
          }

          if (dom.btnDuelReady) dom.btnDuelReady.addEventListener('click', toggleReady);
          if (dom.btnDuelLeave) dom.btnDuelLeave.addEventListener('click', () => leaveRoom(false));
          if (dom.btnDuelRematch) dom.btnDuelRematch.addEventListener('click', () => enterRematchLobby(true));
          if (dom.btnDuelExit) dom.btnDuelExit.addEventListener('click', () => leaveRoom(true));
        }

        return {
          initEvents,
          openLobbyModal,
          closeLobbyModal,
          isActive,
          isPlaying,
          recordWordDone,
          recordMistake,
          recordMatchFinished,
          syncCreditsNow,
          leaveRoom,
        };
      })();

      // ============================================================
      // 4. SCREEN 2: READ-ONLY PRACTICE COUNT, QUICK-SELECT, SONG+ARTICLE RUBY PINYIN & TRANSLATION BOX
      // ============================================================
      function getWordPracticeCount(word) {
        const rec = state.practiceMap[word];
        const c = Number(rec?.count);
        const base = Number.isFinite(c) && c > 0 ? Math.floor(c) : 0;
        if (state.userProfile && state.userProfile.isTestAccount && word) {
          return Math.max(1, base);
        }
        return base;
      }

      // Auto-incremented ONLY upon completing Stage 3 Handwriting or Typing word (+10 SC new word, +1 SC review)
      function incrementWordPracticeCount(word, levelHint = 0) {
        if (!word) return 0;
        const prevCount = getWordPracticeCount(word);
        const nextCount = prevCount + 1;
        const lv = Number(levelHint || state.practiceMap[word]?.level || state.dictMap.get(word)?.level || 1);
        state.practiceMap[word] = {
          count: nextCount,
          level: lv >= 1 && lv <= 9 ? lv : 1,
          updatedAt: Date.now(),
        };
        persistPracticeProgress();
        if (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.markDirty) {
          RoadmapEngine.markDirty();
        }
        if (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.checkAndAwardMilestones) {
          RoadmapEngine.checkAndAwardMilestones(word, lv);
        }
        if (window.MoyunV51 && window.MoyunV51.trackQuest) window.MoyunV51.trackQuest('wordsPracticed', 1);
        let creditDelta = prevCount === 0 ? 10 : 3;
        if (prevCount > 0 && isReviewScBlocked()) {
          creditDelta = 0;
          notifyReviewScBlockedOnce();
        }
        if (creditDelta > 0) UserProfile.awardCredits(creditDelta);
        return nextCount;
      }

      function updateMapHintText() {
        if (!dom.mapHintText) return;
        dom.mapHintText.innerHTML = '';
        if (state.mapInteractMode === 'quick') {
          dom.mapHintText.appendChild(
            makeBilingualFragment(
              '快选模式：轻点词语即选/取消，电脑右键可查词义',
              'Chế độ Chọn nhanh: chạm 1 lần để chọn/bỏ chọn (PC chuột phải để xem nghĩa)'
            )
          );
        } else {
          dom.mapHintText.appendChild(
            makeBilingualFragment(
              '点击高亮词语查看释义或增删练习词表',
              'Bấm vào từ để xem nghĩa & chọn luyện viết'
            )
          );
        }
      }

      function setMapInteractMode(mode) {
        state.mapInteractMode = mode === 'quick' ? 'quick' : 'lookup';
        const isQuick = state.mapInteractMode === 'quick';
        if (isQuick) closeWordPopover();
        if (dom.btnMapModeLookup) {
          dom.btnMapModeLookup.classList.toggle('active', !isQuick);
          dom.btnMapModeLookup.setAttribute('aria-pressed', String(!isQuick));
        }
        if (dom.btnMapModeQuick) {
          dom.btnMapModeQuick.classList.toggle('active', isQuick);
          dom.btnMapModeQuick.setAttribute('aria-pressed', String(isQuick));
        }
        MotionSystem.updateMapModePill();
        updateMapHintText();
      }

      function persistArticlePrefs() {
        safeSetJson(STORAGE_KEYS.articlePrefs, state.articlePrefs);
      }

      function syncArticleViewControls(triggerTranslateIfVisible = false) {
        const isArticle = state.mode === 'article';
        if (dom.articleToolsGroup) {
          dom.articleToolsGroup.classList.remove('hidden');
        }

        const showPy = Boolean(state.articlePrefs.showPinyin);
        const showTrans = isArticle && Boolean(state.articlePrefs.showTrans);
        const wasTransHidden = dom.articleTransCard ? dom.articleTransCard.classList.contains('hidden') : true;
        const transStateChanged = showTrans === wasTransHidden;

        if (dom.btnToggleArticlePinyin) {
          dom.btnToggleArticlePinyin.classList.toggle('active', showPy);
          dom.btnToggleArticlePinyin.setAttribute('aria-pressed', String(showPy));
        }
        if (dom.btnToggleArticleTrans) {
          // Translation toggle & card remain strictly exclusive to Article Mode
          dom.btnToggleArticleTrans.classList.toggle('hidden', !isArticle);
          dom.btnToggleArticleTrans.classList.toggle('active', state.articlePrefs.showTrans);
          dom.btnToggleArticleTrans.setAttribute('aria-pressed', String(state.articlePrefs.showTrans));
        }

        // Per-character vertical Ruby Pinyin works in BOTH Song Mode & Article Mode
        dom.textMapContainer.classList.add('ruby-mode');
        dom.textMapContainer.classList.toggle('hide-article-pinyin', !showPy);

        const applyTransDom = () => {
          if (dom.mapReadingLayout) {
            dom.mapReadingLayout.classList.toggle('with-trans', showTrans);
          }
          if (dom.articleTransCard) {
            dom.articleTransCard.classList.toggle('hidden', !showTrans);
          }
        };

        // Use PC-only GSAP Flip (and lightweight Mobile slide) when user interactively toggles Translation Box
        if (triggerTranslateIfVisible && transStateChanged && !dom.screenMap.classList.contains('hidden')) {
          MotionSystem.animateTransCardToggle(showTrans, applyTransDom);
        } else {
          applyTransDom();
        }

        if (showTrans && dom.articleTransBody && wasTransHidden) {
          dom.articleTransBody.scrollTop = 0;
        }

        if (showTrans && triggerTranslateIfVisible) {
          renderAndTranslateArticleParagraphs();
        }
        MotionSystem.syncReadingProgressVisibility();
      }

      // Attach closing Chinese punctuation directly to preceding Hanzi/HSK token so it never orphans at line start
      const CLOSING_PUNCT_RE = /^([，。、？！：；”’》）】]+)/;
      function attachClosingPunctuation(containerEl) {
        if (!containerEl) return;
        let node = containerEl.firstElementChild;
        while (node) {
          const next = node.nextElementSibling;
          if (node.classList.contains('ruby-punct') && node.textContent) {
            const match = node.textContent.match(CLOSING_PUNCT_RE);
            const prev = node.previousElementSibling;
            const canGlue =
              match &&
              prev &&
              !prev.classList.contains('para-num') &&
              (prev.classList.contains('ruby-char') ||
                prev.classList.contains('hsk-token') ||
                prev.classList.contains('no-break-punct'));
            if (canGlue) {
              const punctStr = match[1];
              const restStr = node.textContent.slice(punctStr.length);
              let gluedPunct = node;
              if (restStr.length > 0) {
                gluedPunct = document.createElement('span');
                gluedPunct.className = 'ruby-punct';
                gluedPunct.textContent = punctStr;
                node.textContent = restStr;
              }
              if (prev.classList.contains('no-break-punct')) {
                prev.appendChild(gluedPunct);
              } else {
                const wrap = document.createElement('span');
                wrap.className = 'no-break-punct';
                containerEl.insertBefore(wrap, prev);
                wrap.appendChild(prev);
                wrap.appendChild(gluedPunct);
              }
              if (restStr.length > 0) {
                node = next;
                continue;
              }
            }
          }
          node = next;
        }
      }

      function updateMapStats() {
        const counts = { 1: 0, 2: 0, 3: 0 };
        state.extractedWords.forEach(({ entry }) => {
          if (counts[entry.level] !== undefined) counts[entry.level] += 1;
        });

        dom.statLv1.textContent = `HSK 1: ${counts[1]}`;
        dom.statLv2.textContent = `HSK 2: ${counts[2]}`;
        dom.statLv3.textContent = `HSK 3: ${counts[3]}`;

        const sel = state.selectedWords.size;
        dom.statSelected.innerHTML = '';
        dom.statSelected.appendChild(makeBilingualFragment(`已选 ${sel} 词`, `${sel} từ`));
        dom.btnStartWriting.disabled = sel === 0;

        if (dom.mobileStatSelected) {
          dom.mobileStatSelected.innerHTML = '';
          dom.mobileStatSelected.appendChild(makeBilingualFragment(`已选 ${sel} 词`, `${sel} từ`));
        }
        if (dom.btnStartWritingMobile) {
          dom.btnStartWritingMobile.disabled = sel === 0;
        }
      }

      function applyTokenPracticeVisuals(btn, word) {
        const count = getWordPracticeCount(word);
        btn.classList.toggle('selected', state.selectedWords.has(word));
        btn.classList.toggle('practiced-mid', count === 1 || count === 2);
        btn.classList.toggle('practiced-high', count >= 3);

        let badge = btn.querySelector('.token-count-badge');
        if (count >= 1) {
          if (!badge) {
            badge = document.createElement('span');
            badge.className = 'token-count-badge';
            badge.setAttribute('aria-hidden', 'true');
            btn.appendChild(badge);
          }
          badge.textContent = `×${count}`;
        } else if (badge) {
          badge.remove();
        }
      }

      function syncMapTokenStyles() {
        const tokenBtns = dom.textMapContainer.querySelectorAll('.hsk-token');
        tokenBtns.forEach((btn) => {
          applyTokenPracticeVisuals(btn, btn.dataset.word);
        });
        updateMapStats();
      }

      function handleTokenInteraction(word, btnEl) {
        if (state.mapInteractMode === 'quick') {
          if (state.selectedWords.has(word)) state.selectedWords.delete(word);
          else state.selectedWords.add(word);
          syncMapTokenStyles();
          if (btnEl) {
            btnEl.classList.remove('quick-pop');
            void btnEl.offsetWidth;
            btnEl.classList.add('quick-pop');
          }
        } else {
          openWordPopover(word, btnEl);
        }
      }

      function getArticleParagraphsList() {
        return state.analyzedLines
          .map((lineObj) => (lineObj.rawLine || '').trim())
          .filter((txt) => txt.length > 0);
      }

      function renderTransParaContent(paraEl, paraIdx, rawPara, status, payload = '') {
        paraEl.innerHTML = '';
        const num = document.createElement('span');
        num.className = 'trans-para-num';
        num.textContent = String(paraIdx + 1).padStart(2, '0');
        paraEl.appendChild(num);

        if (status === 'done') {
          const textDiv = document.createElement('div');
          textDiv.className = 'trans-para-text';
          textDiv.textContent = payload;
          paraEl.appendChild(textDiv);
        } else if (status === 'loading') {
          const load = document.createElement('div');
          load.className = 'trans-para-loading';
          load.innerHTML = '<span class="spinner spinner-dark" aria-hidden="true"></span>';
          load.appendChild(makeBilingualFragment('正在翻译…', 'Đang dịch...'));
          paraEl.appendChild(load);
        } else {
          const errWrap = document.createElement('div');
          errWrap.className = 'trans-para-error';
          const msg = document.createElement('span');
          msg.appendChild(makeBilingualFragment('翻译失败', 'Lỗi mạng khi dịch đoạn này'));
          const retryBtn = document.createElement('button');
          retryBtn.type = 'button';
          retryBtn.className = 'btn-trans-retry';
          retryBtn.appendChild(makeBilingualFragment('重试', 'Thử lại'));
          retryBtn.addEventListener('click', () => {
            retrySingleArticleParagraph(paraEl, paraIdx, rawPara);
          });
          errWrap.appendChild(msg);
          errWrap.appendChild(retryBtn);
          paraEl.appendChild(errWrap);
        }
      }

      async function retrySingleArticleParagraph(paraEl, paraIdx, rawPara) {
        renderTransParaContent(paraEl, paraIdx, rawPara, 'loading');
        try {
          const vi = await translateParagraphViaGtx(rawPara);
          state.articleTransCache.set(rawPara, vi);
          renderTransParaContent(paraEl, paraIdx, rawPara, 'done', vi);
        } catch (_) {
          renderTransParaContent(paraEl, paraIdx, rawPara, 'error');
        }
      }

      async function renderAndTranslateArticleParagraphs() {
        if (state.mode !== 'article' || !state.articlePrefs.showTrans) return;
        const paragraphs = getArticleParagraphsList();
        const runId = ++state.articleTransRunId;
        dom.articleTransBody.innerHTML = '';
        dom.articleTransBody.scrollTop = 0;

        if (paragraphs.length === 0) {
          dom.transProgressPill.textContent = '';
          return;
        }

        const paraEls = [];
        const pendingIndices = [];

        paragraphs.forEach((rawPara, idx) => {
          const el = document.createElement('div');
          el.className = 'trans-para';
          el.dataset.paraIndex = String(idx);
          const cached = state.articleTransCache.get(rawPara);
          if (cached) {
            renderTransParaContent(el, idx, rawPara, 'done', cached);
          } else {
            renderTransParaContent(el, idx, rawPara, 'loading');
            pendingIndices.push(idx);
          }
          dom.articleTransBody.appendChild(el);
          paraEls.push(el);
        });

        dom.articleTransBody.scrollTop = 0;

        if (pendingIndices.length === 0) {
          dom.transProgressPill.textContent = `${paragraphs.length} đoạn`;
          return;
        }

        let completed = paragraphs.length - pendingIndices.length;
        const updatePill = () => {
          if (runId !== state.articleTransRunId) return;
          dom.transProgressPill.textContent =
            completed >= paragraphs.length
              ? `${paragraphs.length} đoạn`
              : `Đang dịch ${completed}/${paragraphs.length}…`;
        };
        updatePill();

        // Throttled concurrency: 2 paragraphs per batch with ~150ms pacing (never jumps scroll!)
        for (let i = 0; i < pendingIndices.length; i += 2) {
          if (runId !== state.articleTransRunId) return;
          const batch = pendingIndices.slice(i, i + 2);
          await Promise.all(
            batch.map(async (pIdx) => {
              const rawPara = paragraphs[pIdx];
              const paraEl = paraEls[pIdx];
              try {
                const vi = await translateParagraphViaGtx(rawPara);
                if (runId !== state.articleTransRunId) return;
                state.articleTransCache.set(rawPara, vi);
                renderTransParaContent(paraEl, pIdx, rawPara, 'done', vi);
              } catch (_) {
                if (runId !== state.articleTransRunId) return;
                renderTransParaContent(paraEl, pIdx, rawPara, 'error');
              } finally {
                completed += 1;
                updatePill();
              }
            })
          );
          if (i + 2 < pendingIndices.length && runId === state.articleTransRunId) {
            await new Promise((r) => setTimeout(r, 155));
          }
        }
      }

      let activeHoverParaIdx = null;
      function setSyncedParaHighlight(paraIdx, fromSource = 'text') {
        if (activeHoverParaIdx === paraIdx) return;
        if (activeHoverParaIdx !== null) {
          const prevNodes = dom.mapReadingLayout.querySelectorAll(`[data-para-index="${activeHoverParaIdx}"]`);
          prevNodes.forEach((n) => n.classList.remove('para-sync-active'));
        }
        activeHoverParaIdx = paraIdx;
        if (paraIdx !== null) {
          const nextNodes = dom.mapReadingLayout.querySelectorAll(`[data-para-index="${paraIdx}"]`);
          nextNodes.forEach((n) => n.classList.add('para-sync-active'));

          // Internal scroll-only inside .trans-body if matching translation para is obscured (keeps page scroll untouched)
          if (
            fromSource === 'text' &&
            state.mode === 'article' &&
            state.articlePrefs.showTrans &&
            window.innerWidth >= 1024 &&
            dom.articleTransBody
          ) {
            const transTarget = dom.articleTransBody.querySelector(`.trans-para[data-para-index="${paraIdx}"]`);
            if (transTarget) {
              const body = dom.articleTransBody;
              const pTop = transTarget.offsetTop;
              const pBottom = pTop + transTarget.offsetHeight;
              const vTop = body.scrollTop;
              const vBottom = vTop + body.clientHeight;
              if (pTop < vTop + 6 || pBottom > vBottom - 6) {
                body.scrollTo({ top: Math.max(0, pTop - 14), behavior: 'smooth' });
              }
            }
          }
        }
      }

      function renderTextMap() {
        dom.textMapContainer.innerHTML = '';
        if (dom.articleTransBody) dom.articleTransBody.scrollTop = 0;
        dom.mapSeal.textContent = state.mode === 'article' ? '文' : '乐';
        dom.mapTitleDisplay.textContent = state.currentTitle;
        dom.mapTitleDisplay.title = state.currentTitle;

        const isArticle = state.mode === 'article';
        syncArticleViewControls(false);
        updateMapHintText();

        if (!isArticle && state.extractedWords.size === 0) {
          const empty = document.createElement('div');
          empty.className = 'empty-map-notice';
          empty.appendChild(
            makeBilingualFragment(
              '当前所选等级未匹配到 HSK 3.0 词汇',
              'Không tìm thấy từ thuộc cấp HSK 3.0 đã chọn trong bài hát này.'
            )
          );
          dom.textMapContainer.appendChild(empty);
          updateMapStats();
          return;
        }

        const frag = document.createDocumentFragment();

        if (isArticle && state.extractedWords.size === 0) {
          const banner = document.createElement('div');
          banner.className = 'empty-map-banner';
          banner.appendChild(
            makeBilingualFragment(
              '当前所选等级未匹配到 HSK 3.0 词汇',
              'Không có từ HSK 3.0 khớp cấp đã chọn — bạn vẫn có thể đọc Pinyin & bản dịch bên cạnh.'
            )
          );
          frag.appendChild(banner);
        }

        let paraIdx = 0;
        state.analyzedLines.forEach((lineObj) => {
          const rawLine = lineObj.rawLine || '';
          const tokens = lineObj.tokens || [];
          const p = document.createElement('p');

          if (tokens.length === 0) {
            p.className = 'text-map-line';
            p.innerHTML = '&nbsp;';
            frag.appendChild(p);
            return;
          }

          if (isArticle) {
            const curParaIdx = paraIdx++;
            p.className = 'text-map-line article-para';
            p.dataset.paraIndex = String(curParaIdx);

            const numSpan = document.createElement('span');
            numSpan.className = 'para-num';
            numSpan.textContent = String(curParaIdx + 1).padStart(2, '0');
            p.appendChild(numSpan);
          } else {
            p.className = 'text-map-line';
          }

          // Compute contextual Pinyin per line/paragraph for BOTH Song Mode & Article Mode
          const pyMap = computeContextualPinyinMap(rawLine);

          tokens.forEach((tk) => {
            if (tk.type === 'text') {
              appendRubySegment(p, tk.text, tk.start || 0, pyMap);
            } else {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = `hsk-token lv-${tk.entry.level}`;
              btn.dataset.word = tk.text;

              const charsWrap = document.createElement('span');
              charsWrap.className = 'token-chars';
              appendRubySegment(charsWrap, tk.text, tk.start || 0, pyMap);
              btn.appendChild(charsWrap);

              applyTokenPracticeVisuals(btn, tk.text);

              btn.addEventListener('click', (ev) => handleTokenInteraction(tk.text, ev.currentTarget));
              btn.addEventListener('contextmenu', (ev) => {
                if (state.mapInteractMode === 'quick') {
                  ev.preventDefault();
                  openWordPopover(tk.text, ev.currentTarget);
                }
              });
              p.appendChild(btn);
            }
          });

          // Anti-orphan closing punctuation pass (keeps ，。、？！：； attached to preceding char/token)
          attachClosingPunctuation(p);
          frag.appendChild(p);
        });

        dom.textMapContainer.appendChild(frag);
        updateMapStats();
        MotionSystem.setupMapScrollReveal(dom.textMapContainer);

        if (isArticle && state.articlePrefs.showTrans) {
          renderAndTranslateArticleParagraphs();
        }
      }

      function getWordEntryForPopover(word, directItem = null) {
        if (directItem) return directItem;
        const mapRec = state.extractedWords.get(word);
        if (mapRec && mapRec.entry) return mapRec.entry;
        return state.dictMap.get(word) || null;
      }

      function refreshPopoverMeaning(word, directItem = null) {
        const entry = getWordEntryForPopover(word, directItem);
        const vi = getWordViMeaning(word) || (entry && entry.vi) || '';
        const pickedPopEx = pickRandomWordExample(word, (entry && entry.ex) || '', (entry && entry.exVi) || '');
        const ex = pickedPopEx.sentence || '';
        const exVi = pickedPopEx.vi || '';
        dom.popMeaningEn.innerHTML = '';

        const partsStr = (entry && entry.parts) || (state.staticDataMap.get(word) && state.staticDataMap.get(word).parts) || '';
        if (partsStr) {
          const partsEl = document.createElement('div');
          partsEl.className = 'pop-word-parts';
          partsEl.textContent = partsStr;
          dom.popMeaningEn.appendChild(partsEl);
        }

        if (vi) {
          dom.popMeaningVi.textContent = vi;
          if (ex) {
            const rubyRow = document.createElement('div');
            rubyRow.className = 'pop-ex-ruby';
            const pyMap = computeContextualPinyinMap(ex);
            appendRubySegment(rubyRow, ex, 0, pyMap);
            dom.popMeaningEn.appendChild(rubyRow);
            if (exVi) {
              const exViEl = document.createElement('div');
              exViEl.className = 'pop-ex-vi';
              exViEl.textContent = exVi;
              dom.popMeaningEn.appendChild(exViEl);
            }
          }
        } else {
          dom.popMeaningVi.textContent = (entry && entry.en) || 'Đang dịch nghĩa tiếng Việt…';
        }
      }

      function updatePopoverActionButtons(word) {
        // 1. Read-Only Practice Count Status (zero manual +/- controls)
        const count = getWordPracticeCount(word);
        if (dom.popCountStatus) {
          dom.popCountStatus.classList.toggle('practiced', count >= 1);
        }
        dom.popCountLabel.innerHTML = '';
        dom.popCountLabel.appendChild(
          count >= 1
            ? makeBilingualFragment(`已练 ${count} 次`, `Đã luyện ${count} lượt`)
            : makeBilingualFragment('未练习', 'Chưa luyện lần nào')
        );

        // 2. Context-aware action button (Screen 2 / Roadmap Stage / Roadmap Search)
        dom.btnPopToggle.innerHTML = '';
        if (state.popoverOrigin === 'roadmap-search') {
          dom.btnPopToggle.className = 'btn btn-primary';
          dom.btnPopToggle.appendChild(makeBilingualFragment('练写此词', 'Luyện từ này'));
        } else if (state.popoverOrigin === 'roadmap-stage') {
          const selected = state.roadmapSelectedWords.has(word);
          dom.btnPopToggle.className = selected ? 'btn btn-secondary' : 'btn btn-primary';
          dom.btnPopToggle.appendChild(
            selected
              ? makeBilingualFragment('取消选择', 'Bỏ chọn')
              : makeBilingualFragment('加入练习', 'Chọn viết')
          );
        } else {
          const selected = state.selectedWords.has(word);
          dom.btnPopToggle.className = selected ? 'btn btn-secondary' : 'btn btn-primary';
          dom.btnPopToggle.appendChild(
            selected
              ? makeBilingualFragment('移出练习', 'Bỏ chọn')
              : makeBilingualFragment('加入练习', 'Chọn viết')
          );
        }
      }

      window.__moyunSpeak = speakChinese;

      async function openWordPopover(word, anchorEl, origin = 'map', directItem = null) {
        const entry = getWordEntryForPopover(word, directItem);
        if (!entry) return;
        state.activePopoverWord = word;
        state.popoverOrigin = origin;

        dom.popWord.textContent = word;
        dom.popHskBadge.textContent = `HSK ${entry.level || 1}`;
        dom.popHskBadge.className = `hsk-badge lv-${entry.level || 1}`;
        dom.popPinyin.textContent = (entry.pinyin || getFallbackPinyin(word)).normalize('NFC');

        refreshPopoverMeaning(word, entry);
        updatePopoverActionButtons(word);
        if (window.StudyBuddy && window.StudyBuddy.onWordLookup) {
          window.StudyBuddy.onWordLookup(
            word,
            (entry.pinyin || getFallbackPinyin(word)).normalize('NFC'),
            entry.vi || entry.en || ''
          );
        }

        if (window.innerWidth > 768 && anchorEl) {
          const rect = anchorEl.getBoundingClientRect();
          const popW = 392;
          const popH = 270;
          let left = rect.left + rect.width / 2 - popW / 2;
          left = Math.max(12, Math.min(window.innerWidth - popW - 12, left));
          let top = rect.bottom + 8;
          if (top + popH > window.innerHeight - 12) {
            top = Math.max(12, rect.top - popH - 8);
          }
          dom.wordPopover.style.left = `${left}px`;
          dom.wordPopover.style.top = `${top}px`;
        }

        MotionSystem.animatePopoverOpen();

        if (!getWordViMeaning(word)) {
          await translateFallbackViaGtx(word, true);
          if (state.activePopoverWord === word) refreshPopoverMeaning(word, entry);
        }
      }

      function closeWordPopover() {
        state.activePopoverWord = null;
        MotionSystem.animatePopoverClose();
      }

      // ============================================================
      // 5. DUAL-LAYER REAL HANDWRITING BRUSH LAYER (FOR STAGE 2 & STAGE 3)
      // ============================================================
      const BRUSH_SIZE_KEY = 'moyun_brush_size_scale';
      const BRUSH_SIZE_ALLOWED = [0.6, 0.8, 1.0, 1.3];
      let currentBrushSizeScale = 0.8;
      try {
        const savedScale = Number(localStorage.getItem(BRUSH_SIZE_KEY));
        if (BRUSH_SIZE_ALLOWED.includes(savedScale)) {
          currentBrushSizeScale = savedScale;
        }
      } catch (_) {}

      function getBrushSizeScale() {
        return currentBrushSizeScale;
      }

      function computeDrawingWidth(boxSize) {
        return Math.max(7, Math.round(boxSize * 0.068 * currentBrushSizeScale));
      }

      function syncBrushSizeUI() {
        const bar = document.getElementById('brush-size-bar');
        if (!bar) return;
        bar.querySelectorAll('.brush-size-btn').forEach((btn) => {
          const val = Number(btn.dataset.brushScale);
          const isMatch = Math.abs(val - currentBrushSizeScale) < 0.01;
          btn.classList.toggle('active', isMatch);
          btn.setAttribute('aria-pressed', isMatch ? 'true' : 'false');
        });
      }

      function setBrushSizeScale(val) {
        const num = Number(val);
        if (!BRUSH_SIZE_ALLOWED.includes(num)) return;
        currentBrushSizeScale = num;
        try { localStorage.setItem(BRUSH_SIZE_KEY, String(num)); } catch (_) {}
        syncBrushSizeUI();
        // Live-update HanziWriter drawingWidth for next stroke without resetting quiz or clearing strokes
        if (state && Array.isArray(state.activeWriters)) {
          state.activeWriters.forEach((w, idx) => {
            if (!w) return;
            try {
              const boxEl = state.activeBoxEls && state.activeBoxEls[idx];
              const sz = (boxEl && (parseFloat(boxEl.style.width) || boxEl.clientWidth)) || 200;
              const nextW = computeDrawingWidth(sz);
              if (w._options) w._options.drawingWidth = nextW;
              if (w._quiz && w._quiz._options) w._quiz._options.drawingWidth = nextW;
            } catch (_) {}
          });
        }
      }

      (() => {
        const bar = document.getElementById('brush-size-bar');
        if (bar) {
          bar.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('.brush-size-btn') : null;
            if (!btn) return;
            setBrushSizeScale(btn.dataset.brushScale);
          });
        }
        syncBrushSizeUI();
      })();

      function createRealHandLayer(boxEl, canvasEl, boxIndex, initialSize) {
        const ctx = canvasEl.getContext('2d');

        let size = initialSize || boxEl.clientWidth || 220;
        let dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        let committedStrokes = [];
        let committedPairs = [];
        let activeStroke = null;
        let pendingStroke = null;
        let pendingCleanupTimer = null;
        let activePointerId = null;
        let customStrokeHandler = null;

        let smoothX = 0;
        let smoothY = 0;
        let lastTime = 0;
        let lastRadius = 1.6;
        let arcLen = 0;
        let lastVel = 0.25;

        function resize(newSize) {
          const prevSize = size;
          size = newSize;
          dpr = Math.min(window.devicePixelRatio || 1, 2.5);
          canvasEl.width = Math.round(size * dpr);
          canvasEl.height = Math.round(size * dpr);
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          if (prevSize > 0 && Math.abs(size - prevSize) > 1 && committedStrokes.length > 0) {
            const scale = size / prevSize;
            committedStrokes.forEach((st) =>
              st.forEach((p) => {
                p.x *= scale;
                p.y *= scale;
                p.r *= scale;
              })
            );
          }
          redraw();
        }

        function stamp(x, y, r, alpha, colorCore, colorBleed, brushMode, velHint) {
          if (r <= 0.18 || alpha <= 0.02) return;
          const pal = colorCore === undefined ? getWriterPalette() : null;
          const isErrColor = colorCore !== undefined && colorCore !== WRITER_PALETTE.handCore;
          const fxPaint = !isErrColor && window.__moyunInkId && window.__moyunInkId !== 'ink_default' && typeof window.__moyunGetInkPaint === 'function'
            ? window.__moyunGetInkPaint(ctx, size, size, window.__moyunInkId)
            : null;
          const core = fxPaint ? fxPaint.fill : (colorCore !== undefined ? colorCore : pal.handCore);
          const isBlackGoldInk = window.__moyunInkId === 'ink_blackgold';
          const isZiweiInk = !isErrColor && window.__moyunInkId === 'ink_ziwei_galaxy';
          const isKaishu = brushMode === 'kaishu';
          const isFeibai = brushMode === 'feibai';
          const isStarlight = brushMode === 'starlight';
          if (isZiweiInk) {
            ctx.save();
            ctx.globalCompositeOperation = 'destination-over';
            ctx.fillStyle = 'rgba(216, 180, 254, 0.44)';
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.globalAlpha = Math.min(0.85, alpha);
            ctx.beginPath();
            if (isKaishu) ctx.ellipse(x, y, r * 1.32 + 1.1, Math.max(0.5, r * 0.74 + 1.0), -0.68, 0, Math.PI * 2);
            else ctx.arc(x, y, r + 1.15, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          if (isBlackGoldInk) {
            // Crisp razor-sharp gold-leaf border behind pure obsidian lacquer (zero muddy blur!)
            ctx.save();
            ctx.globalCompositeOperation = 'destination-over';
            ctx.fillStyle = '#d9a426';
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.globalAlpha = Math.min(1, alpha);
            ctx.beginPath();
            if (isKaishu) ctx.ellipse(x, y, r * 1.24 + 1.25, Math.max(0.5, r * 0.68 + 1.1), -0.68, 0, Math.PI * 2);
            else ctx.arc(x, y, r + 1.2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
          ctx.fillStyle = isBlackGoldInk ? '#0d0c0a' : core;
          ctx.globalAlpha = alpha;
          ctx.beginPath();
          if (isKaishu) {
            ctx.ellipse(x, y, r * 1.24, Math.max(0.35, r * 0.68), -0.68, 0, Math.PI * 2);
            ctx.fill();
            if ((velHint || 0) > 0.72 && r > 1.4) {
              ctx.globalAlpha = alpha * 0.26;
              ctx.beginPath();
              ctx.ellipse(x + r * 0.55, y - r * 0.35, r * 0.42, Math.max(0.25, r * 0.2), -0.68, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (isFeibai) {
            // Hành Thư Phi Bạch (飞白): bold sweeping calligraphy core + parallel dry-bristle streaks
            const v = velHint || 0;
            const dry = Math.min(1, Math.max(0, (v - 0.32) / 0.85));
            // Solid bold center stroke (continuous, never dotted)
            ctx.globalAlpha = alpha * (0.96 - dry * 0.16);
            ctx.beginPath();
            ctx.ellipse(x, y, r * (1.28 - dry * 0.22), Math.max(0.55, r * (0.54 - dry * 0.16)), -0.58, 0, Math.PI * 2);
            ctx.fill();
            // Parallel dry-bristle outer hair tracks flanking the main stroke
            const gap = r * (0.42 + dry * 0.42);
            [-1, 1].forEach((sgn) => {
              ctx.globalAlpha = alpha * (0.44 - dry * 0.12);
              ctx.beginPath();
              ctx.ellipse(x + sgn * gap * 0.82, y - sgn * gap * 0.56, Math.max(0.5, r * 0.62), Math.max(0.28, r * 0.20), -0.58, 0, Math.PI * 2);
              ctx.fill();
            });
            if (dry > 0.28) {
              ctx.globalAlpha = alpha * 0.24;
              ctx.beginPath();
              ctx.ellipse(x + gap * 1.45, y - gap * 0.95, Math.max(0.4, r * 0.42), Math.max(0.22, r * 0.14), -0.58, 0, Math.PI * 2);
              ctx.fill();
            }
          } else if (isStarlight) {
            // Bút Dạ Quang Tinh Vân (星光笔): vivid dual-tone neon nebula aura + white-gold core + 4-pt star glints
            ctx.save();
            ctx.globalAlpha = alpha * 0.22;
            ctx.fillStyle = isErrColor ? core : '#a855f7';
            ctx.beginPath();
            ctx.arc(x, y, r * 2.35, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.36;
            ctx.fillStyle = isErrColor ? core : '#38bdf8';
            ctx.beginPath();
            ctx.arc(x, y, r * 1.48, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = core;
            ctx.beginPath();
            ctx.arc(x, y, r * 0.92, 0, Math.PI * 2);
            ctx.fill();
            if (!isErrColor) {
              ctx.globalAlpha = alpha * 0.85;
              ctx.fillStyle = '#fffbeb';
              ctx.beginPath();
              ctx.arc(x, y, Math.max(0.6, r * 0.38), 0, Math.PI * 2);
              ctx.fill();
              if (Math.sin(x * 0.42 + y * 0.39) > 0.72) {
                const sx = x + Math.cos(y * 0.8) * r * 2.1;
                const sy = y + Math.sin(x * 0.8) * r * 2.1;
                const sr = Math.max(1.8, r * 0.88);
                ctx.fillStyle = Math.cos(x) > 0 ? '#fef08a' : '#e0f2fe';
                ctx.globalAlpha = 0.95;
                ctx.beginPath();
                ctx.moveTo(sx, sy - sr); ctx.lineTo(sx + sr * 0.28, sy - sr * 0.28);
                ctx.lineTo(sx + sr, sy); ctx.lineTo(sx + sr * 0.28, sy + sr * 0.28);
                ctx.lineTo(sx, sy + sr); ctx.lineTo(sx - sr * 0.28, sy + sr * 0.28);
                ctx.lineTo(sx - sr, sy); ctx.lineTo(sx - sr * 0.28, sy - sr * 0.28);
                ctx.closePath();
                ctx.fill();
              }
            }
            ctx.restore();
          } else {
            ctx.arc(x, y, r, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }

        function catmullRom(p0, p1, p2, p3, t) {
          const t2 = t * t;
          const t3 = t2 * t;
          return (
            0.5 *
            (2 * p1 +
              (-p0 + p2) * t +
              (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
              (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
          );
        }

        function drawSeg(p0, p1, p2, p3, core, bleed) {
          const pal = core === undefined ? getWriterPalette() : null;
          const cCore = core !== undefined ? core : pal.handCore;
          const cBleed = bleed !== undefined ? bleed : (pal ? pal.handBleed : null);
          const bMode = p2.m || p1.m || window.__moyunBrushStyle || 'normal';
          const vHint = p2.v || p1.v || 0;
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          const stepDiv = bMode === 'kaishu' ? 0.65 : 0.9;
          const steps = Math.max(2, Math.ceil(dist / stepDiv));
          for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const x = catmullRom(p0.x, p1.x, p2.x, p3.x, t);
            const y = catmullRom(p0.y, p1.y, p2.y, p3.y, t);
            const r = p1.r + (p2.r - p1.r) * t;
            const a = p1.a + (p2.a - p1.a) * t;
            stamp(x, y, r, a, cCore, cBleed, bMode, vHint);
          }
        }

        function drawPoints(pts, core, bleed) {
          if (!pts || pts.length === 0) return;
          const pal = core === undefined ? getWriterPalette() : null;
          const cCore = core !== undefined ? core : pal.handCore;
          const cBleed = bleed !== undefined ? bleed : (pal ? pal.handBleed : null);
          const bMode = pts[0].m || window.__moyunBrushStyle || 'normal';
          stamp(pts[0].x, pts[0].y, pts[0].r, pts[0].a, cCore, cBleed, bMode, pts[0].v || 0);
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[Math.max(0, i - 1)];
            const p1 = pts[i];
            const p2 = pts[i + 1];
            const p3 = pts[Math.min(pts.length - 1, i + 2)];
            drawSeg(p0, p1, p2, p3, cCore, cBleed);
          }
        }

        function redraw(flashErrStroke = null) {
          const pal = getWriterPalette();
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, size, size);
          for (let i = 0; i < committedStrokes.length; i++) {
            drawPoints(committedStrokes[i], pal.handCore, pal.handBleed);
          }
          if (activeStroke) drawPoints(activeStroke, pal.handCore, pal.handBleed);
          if (flashErrStroke) drawPoints(flashErrStroke, pal.handErr, null);
        }

        function getPos(e) {
          const rect = boxEl.getBoundingClientRect();
          return {
            x: Math.max(0, Math.min(rect.width, e.clientX - rect.left)),
            y: Math.max(0, Math.min(rect.height, e.clientY - rect.top)),
          };
        }

        // Capture phase listeners so we draw simultaneously with HanziWriter's invisible SVG quiz
        function onPointerDown(e) {
          if (boxIndex !== state.charIdx) return;
          if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
          if (activePointerId !== null) return;

          clearTimeout(pendingCleanupTimer);
          pendingStroke = null;
          activePointerId = e.pointerId;
          state.isPointerWriting = true;

          const pos = getPos(e);
          smoothX = pos.x;
          smoothY = pos.y;
          lastTime = performance.now();
          arcLen = 0;
          lastVel = 0.25;
          // Slightly scaled brush thickness for the Mi-zi-ge box size & user brush preference
          const baseScale = Math.max(0.72, size / 220) * getBrushSizeScale();
          const bMode = window.__moyunBrushStyle || 'normal';
          lastRadius = ((bMode === 'kaishu' || bMode === 'feibai') ? 4.4 : (bMode === 'starlight' ? 2.4 : 1.65)) * baseScale;

          const pt = { x: pos.x, y: pos.y, r: lastRadius, a: bMode === 'kaishu' ? 0.98 : 0.95, m: bMode, v: 0 };
          activeStroke = [pt];
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          stamp(pt.x, pt.y, pt.r, pt.a, undefined, undefined, bMode, 0);
        }

        function onPointerMove(e) {
          if (e.pointerId !== activePointerId || !activeStroke) return;
          const raw = getPos(e);
          const nx = smoothX * 0.28 + raw.x * 0.72;
          const ny = smoothY * 0.28 + raw.y * 0.72;
          const dx = nx - smoothX;
          const dy = ny - smoothY;
          const dist = Math.hypot(dx, dy);
          if (dist < 1.3) return;

          const now = performance.now();
          const dt = Math.max(1, now - lastTime);
          arcLen += dist;
          lastVel = lastVel * 0.55 + (dist / dt) * 0.45;

          const baseScale = Math.max(0.72, size / 220) * getBrushSizeScale();
          const bMode = (activeStroke[0] && activeStroke[0].m) || (window.__moyunBrushStyle || 'normal');
          const isExpressive = bMode === 'kaishu' || bMode === 'feibai';
          const minR = (isExpressive ? 1.15 : 1.35) * baseScale;
          const maxR = (isExpressive ? 6.2 : (bMode === 'starlight' ? 3.5 : 3.1)) * baseScale;
          const normV = Math.min(1, Math.max(0, (lastVel - 0.05) / (bMode === 'kaishu' ? 1.15 : 1.35)));
          let targetR = maxR - Math.pow(normV, bMode === 'kaishu' ? 0.68 : 0.8) * (maxR - minR);
          if (bMode === 'kaishu') {
            if (arcLen < 10) targetR = Math.max(targetR, 4.4 * baseScale * (1 - 0.15 * (arcLen / 10)));
          } else {
            if (arcLen < 12) targetR *= 0.62 + 0.38 * (arcLen / 12);
          }
          const r = lastRadius * (bMode === 'kaishu' ? 0.56 : 0.62) + targetR * (bMode === 'kaishu' ? 0.44 : 0.38);

          const pt = { x: nx, y: ny, r, a: 1, m: bMode, v: lastVel };
          activeStroke.push(pt);
          const n = activeStroke.length;
          if (n >= 2) {
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            drawSeg(
              activeStroke[Math.max(0, n - 3)],
              activeStroke[n - 2],
              activeStroke[n - 1],
              activeStroke[n - 1]
            );
          }

          smoothX = nx;
          smoothY = ny;
          lastRadius = r;
          lastTime = now;
        }

        function onPointerUp(e) {
          if (e.pointerId !== activePointerId) return;
          activePointerId = null;
          state.isPointerWriting = false;

          if (activeStroke) {
            // Subtle tapered tail
            if (activeStroke.length >= 2) {
              const last = activeStroke[activeStroke.length - 1];
              const prev = activeStroke[activeStroke.length - 2];
              const dx = last.x - prev.x;
              const dy = last.y - prev.y;
              const len = Math.hypot(dx, dy);
              if (len > 0.5) {
                const bMode = (activeStroke[0] && activeStroke[0].m) || 'normal';
                const tailLen = bMode === 'kaishu'
                  ? Math.min(16, Math.max(5.5, lastVel * 11))
                  : Math.min(9, Math.max(2.5, lastVel * 6));
                const tp = {
                  x: Math.max(0, Math.min(size, last.x + (dx / len) * tailLen)),
                  y: Math.max(0, Math.min(size, last.y + (dy / len) * tailLen)),
                  r: bMode === 'kaishu' ? 0.32 : Math.max(0.6, last.r * 0.42),
                  a: bMode === 'kaishu' ? 0.82 : 0.72,
                  m: bMode,
                  v: lastVel,
                };
                activeStroke.push(tp);
                const n = activeStroke.length;
                ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                drawSeg(activeStroke[Math.max(0, n - 3)], activeStroke[n - 2], tp, tp);
              }
            }
            if (e && typeof e.clientX === 'number' && typeof e.clientY === 'number') {
              window.__moyunLastPenUp = { x: e.clientX, y: e.clientY, ts: Date.now() };
            }
            pendingStroke = activeStroke;
            activeStroke = null;
            if (typeof customStrokeHandler === 'function') {
              const pts = pendingStroke;
              if (pts && pts.length >= 2) {
                customStrokeHandler(pts);
              } else {
                pendingStroke = null;
                redraw();
              }
            } else {
              // If HanziWriter ignores a tiny accidental tap, clean it up cleanly after 110ms
              clearTimeout(pendingCleanupTimer);
              pendingCleanupTimer = setTimeout(() => {
                if (pendingStroke) {
                  pendingStroke = null;
                  redraw();
                }
              }, 110);
            }
          }
        }

        // Attach in capture phase so pointer events are captured before or alongside SVG quiz
        boxEl.addEventListener('pointerdown', onPointerDown, true);
        window.addEventListener('pointermove', onPointerMove, true);
        window.addEventListener('pointerup', onPointerUp, true);
        window.addEventListener('pointercancel', onPointerUp, true);

        function commitCorrectStroke() {
          clearTimeout(pendingCleanupTimer);
          const st = pendingStroke || activeStroke;
          if (st && st.length > 0) {
            committedStrokes.push(st);
          }
          pendingStroke = null;
          activeStroke = null;
          redraw();
        }

        function rejectMistakeStroke() {
          clearTimeout(pendingCleanupTimer);
          const bad = pendingStroke || activeStroke;
          pendingStroke = null;
          activeStroke = null;
          if (bad && bad.length > 0) {
            redraw(bad);
            setTimeout(() => redraw(), 250);
          } else {
            redraw();
          }
        }

        function clear() {
          clearTimeout(pendingCleanupTimer);
          committedStrokes = [];
          committedPairs = [];
          activeStroke = null;
          pendingStroke = null;
          activePointerId = null;
          redraw();
        }

        function setStrokeHandler(fn) {
          customStrokeHandler = typeof fn === 'function' ? fn : null;
        }

        function getCommittedPairs() {
          return committedPairs;
        }

        function pushCommittedPair(pair) {
          committedPairs.push(pair);
        }

        function getCommittedCount() {
          return committedStrokes.length;
        }

        function setDimmed(dimmed) {
          canvasEl.style.opacity = dimmed ? '0.16' : '1';
        }

        function destroy() {
          clearTimeout(pendingCleanupTimer);
          boxEl.removeEventListener('pointerdown', onPointerDown, true);
          window.removeEventListener('pointermove', onPointerMove, true);
          window.removeEventListener('pointerup', onPointerUp, true);
          window.removeEventListener('pointercancel', onPointerUp, true);
        }

        resize(size);
        return { resize, commitCorrectStroke, rejectMistakeStroke, clear, redraw, getCommittedCount, setDimmed, destroy, setStrokeHandler, getCommittedPairs, pushCommittedPair };
      }

      // ============================================================
      // SCREEN 3: 3-STAGE WRITING ENGINE
      // ============================================================
      function loadHanziCharData(char, onLoad, onError) {
        if (state.charDataMemoryCache.has(char)) {
          onLoad(state.charDataMemoryCache.get(char));
          return;
        }
        const encoded = encodeURIComponent(char);
        const u1 = `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${encoded}.json`;
        const u2 = `https://unpkg.com/hanzi-writer-data@2.0/${encoded}.json`;
        fetch(u1)
          .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
          .catch(() => fetch(u2).then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status)))))
          .then((data) => {
            state.charDataMemoryCache.set(char, data);
            onLoad(data);
          })
          .catch((err) => {
            if (onError) onError(err);
          });
      }

      // 2. Scaled-up Desktop box sizing + Mobile Touch sizing (min(82vw, 300px) for 1 char)
      function computeWriterBoxSize(charCount) {
        const vw = window.innerWidth;
        const vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight;
        const isLandscapeShort = vh <= 540 && vw > vh;

        // Measure actual remaining viewport height below the prompt card so writing box NEVER pushes off-screen
        let availH = Math.floor(vh * 0.44);
        const promptCard = document.getElementById('word-prompt-card');
        if (promptCard && promptCard.offsetHeight > 0) {
          const rect = promptCard.getBoundingClientRect();
          const measured = Math.floor(vh - rect.bottom - 24);
          if (measured >= 116) availH = measured;
        }

        if (isLandscapeShort) {
          const maxH = Math.max(108, Math.min(180, availH));
          const maxW = Math.floor((vw * 0.9 - (charCount - 1) * 10) / Math.min(charCount, 4));
          return Math.max(104, Math.min(180, maxH, maxW));
        }

        if (vw >= 1024) {
          const availW = Math.min(1040, vw - 72);
          const gap = 18;
          const perRow = charCount <= 4 ? charCount : 3;
          const rows = Math.ceil(charCount / perRow);
          const maxByWidth = Math.floor((availW - (perRow - 1) * gap) / perRow);
          const maxByHeight = Math.floor((availH - (rows - 1) * gap) / rows);
          const ideal = charCount === 1 ? 268 : charCount === 2 ? 236 : 204;
          return Math.max(146, Math.min(ideal, maxByWidth, maxByHeight));
        }

        if (vw <= 768) {
          const availW = vw - 28;
          const gap = 10;
          const perRow = Math.min(charCount, 2);
          const rows = Math.ceil(charCount / perRow);
          const maxByWidth = Math.floor((availW - (perRow - 1) * gap) / perRow);
          const maxByHeight = Math.floor((availH - (rows - 1) * gap) / rows);
          if (charCount === 1) {
            const ideal = Math.min(Math.floor(vw * 0.72), 252);
            return Math.max(120, Math.min(ideal, maxByWidth, maxByHeight));
          }
          if (charCount === 2) {
            return Math.max(120, Math.min(176, maxByWidth, maxByHeight));
          }
          const ideal = 168;
          const floorMin = Math.min(145, maxByWidth);
          return Math.max(floorMin, Math.min(ideal, maxByWidth, maxByHeight));
        }

        const availW = Math.min(820, vw - 28);
        const gap = 14;
        const perRow = charCount <= 3 ? charCount : 2;
        const rows = Math.ceil(charCount / perRow);
        const maxByWidth = Math.floor((availW - (perRow - 1) * gap) / perRow);
        const maxByHeight = Math.floor((availH - (rows - 1) * gap) / rows);
        const ideal = charCount === 1 ? 248 : charCount === 2 ? 208 : 178;
        return Math.max(128, Math.min(ideal, maxByWidth, maxByHeight));
      }

      function syncWriterStageLayout(charCount, boxSize) {
        if (!dom.writerStage) return;
        if (window.innerWidth <= 768 && charCount >= 3) {
          dom.writerStage.style.maxWidth = `${boxSize * 2 + 12}px`;
          dom.writerStage.classList.add('is-mobile-two-col');
        } else {
          dom.writerStage.style.maxWidth = '';
          dom.writerStage.classList.remove('is-mobile-two-col');
        }
      }

      function updateStageHeaderUI() {
        const stageMeta = {
          1: { zh: '一阶 · 描红', vi: 'Cấp 1' },
          2: { zh: '二阶 · 默写', vi: 'Cấp 2' },
          3: { zh: '三阶 · 考核', vi: 'Cấp 3' },
        }[state.stage];

        dom.practiceStagePill.innerHTML = '';
        dom.practiceStagePill.appendChild(
          makeBilingualFragment(`${stageMeta.zh} ${state.wordIdx + 1}/${state.practiceQueue.length}`, stageMeta.vi)
        );

        [1, 2, 3].forEach((n) => {
          const el = dom[`stepInd${n}`];
          el.classList.toggle('active', state.stage === n);
          el.classList.toggle('done', state.stage > n);
        });

        requestAnimationFrame(() => MotionSystem.updateStagePill(state.stage, false));
      }

      // Stage 3 Cloze: hides blank Pinyin completely while writing; fills Hanzi + Pinyin in-place ONLY upon completion!
      function renderClozeContext(word, sentence, fullVi, isCompleted = false) {
        state.stage3CurrentEx = { word, sentence: sentence || word, vi: fullVi || '' };
        dom.promptContextZh.innerHTML = '';
        if (dom.promptContextPy) dom.promptContextPy.textContent = '';

        const text = sentence || word;
        const charLen = Array.from(word).length;
        const re = new RegExp(escapeRegExp(word), 'g');
        const pyMap = computeContextualPinyinMap(text);

        let lastIndex = 0;
        let match;
        let matchedAny = false;
        while ((match = re.exec(text)) !== null) {
          matchedAny = true;
          if (match.index > lastIndex) {
            const seg = text.slice(lastIndex, match.index);
            appendRubySegment(dom.promptContextZh, seg, lastIndex, pyMap);
          }

          if (isCompleted) {
            const filled = document.createElement('span');
            filled.className = 'cloze-filled';
            appendRubySegment(filled, word, match.index, pyMap);
            dom.promptContextZh.appendChild(filled);
          } else {
            const blankWrap = document.createElement('span');
            blankWrap.className = 'cloze-blank-wrap';
            const blank = document.createElement('span');
            blank.className = 'cloze-blank';
            blank.textContent = '___'.repeat(Math.min(charLen, 2));
            blankWrap.appendChild(blank);
            dom.promptContextZh.appendChild(blankWrap);
          }

          lastIndex = match.index + match[0].length;
        }
        if (lastIndex < text.length) {
          const tail = text.slice(lastIndex);
          appendRubySegment(dom.promptContextZh, tail, lastIndex, pyMap);
        }
        if (!matchedAny) {
          if (isCompleted) {
            const filled = document.createElement('span');
            filled.className = 'cloze-filled';
            const fallbackMap = computeContextualPinyinMap(word);
            appendRubySegment(filled, word, 0, fallbackMap);
            dom.promptContextZh.appendChild(filled);
          } else {
            const blankWrap = document.createElement('span');
            blankWrap.className = 'cloze-blank-wrap';
            const blank = document.createElement('span');
            blank.className = 'cloze-blank';
            blank.textContent = '___';
            blankWrap.appendChild(blank);
            dom.promptContextZh.appendChild(blankWrap);
          }
        }

        dom.promptContextVi.textContent = fullVi || '';
      }

      function clearPeekTimer() {
        if (state.peekTimer) {
          clearTimeout(state.peekTimer);
          state.peekTimer = null;
        }
      }

      function cancelActiveWriters() {
        clearPeekTimer();
        state.activeWriters.forEach((w) => {
          try { if (w && typeof w.cancelQuiz === 'function') w.cancelQuiz(); } catch (_) {}
        });
        state.activeHandLayers.forEach((hl) => {
          try { if (hl) hl.destroy(); } catch (_) {}
        });
        state.activeWriters = [];
        state.activeBoxEls = [];
        state.activeHandLayers = [];
        state.isPointerWriting = false;
      }

      function updateStage3MistakeUI() {
        if (state.stage !== 3 || state.charMistakesOnCurrentChar === 0) {
          dom.mistakeCounterBadge.classList.add('hidden');
          dom.mistakeCounterBadge.classList.remove('assist');
          return;
        }
        dom.mistakeCounterBadge.textContent = `错 ${state.charMistakesOnCurrentChar}`;
        dom.mistakeCounterBadge.classList.remove('assist');
        dom.mistakeCounterBadge.classList.remove('hidden');
      }

      // Stage 3 "偷看 Xem thoáng": flashes active character's outline (3.2s + full word flash if Free Peek Talisman active)
      function peekCurrentCharacter() {
        if (state.stage !== 3) return;
        const idx = state.charIdx;
        const writer = state.activeWriters[idx];
        if (!writer || typeof writer.showOutline !== 'function') return;

        let peekMs = 1800;
        let usedTalisman = false;
        if (window.MoyunBatch2 && typeof window.MoyunBatch2.consumeFreePeek === 'function') {
          const left = window.MoyunBatch2.consumeFreePeek();
          if (left >= 0) {
            usedTalisman = true;
            peekMs = 3200;
            if (typeof showStageBanner === 'function') {
              showStageBanner('灵眼符发动 · Bùa Soi Nét', `Hiện nét 3.2 giây không tính lỗi (còn ${left} lần)`, 2400);
            }
          }
        }

        clearPeekTimer();
        writer.showOutline();
        if (usedTalisman && dom.promptRevealedHanzi && state.practiceQueue[state.wordIdx]) {
          dom.promptRevealedHanzi.textContent = state.practiceQueue[state.wordIdx].word;
          dom.promptRevealedHanzi.classList.remove('hidden');
        }
        state.peekTimer = setTimeout(() => {
          state.peekTimer = null;
          if (usedTalisman && dom.promptRevealedHanzi) {
            dom.promptRevealedHanzi.classList.add('hidden');
          }
          if (
            state.stage === 3 &&
            state.activeWriters[state.charIdx] === writer &&
            typeof writer.hideOutline === 'function'
          ) {
            try { writer.hideOutline(); } catch (_) {}
          }
        }, peekMs);
      }

      let practiceTurnSeq = 0;
      let currentPracticeTurnToken = '';

      // ============================================================
      // SHARED INPUT MODE CONTROLLER (✍ Viết nét <-> ⌨ Gõ phím) FOR ALL 5 MODES
      // Persists choice in localStorage (moyun_input_mode_v1); disabled during 1v1 Duel
      // ============================================================
      const PracticeInputMode = (() => {
        let mode = 'write'; // 'write' | 'type'
        let isComposing = false;
        let locked = false;
        let hintVisible = false;

        function normalizePinyinForMatch(str) {
          return String(str || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/ü/gi, 'u')
            .replace(/v/gi, 'u')
            .toLowerCase()
            .replace(/[^a-z0-9]/g, '');
        }

        function matchesAnswer(rawVal, item) {
          if (!item) return false;
          const clean = String(rawVal || '').trim();
          if (!clean) return false;

          // 1. Exact Hanzi match (and Radical variants if practicing Radicals)
          if (clean === String(item.word || '').trim()) return true;
          if (item.radicalMeta) {
            const variants = String(item.radicalMeta.radical || '')
              .split(/[\/·,\s]+/)
              .map((s) => s.trim())
              .filter(Boolean);
            if (item.radicalMeta.writeChar) variants.push(item.radicalMeta.writeChar);
            if (item.radicalMeta.fallbackChar) variants.push(item.radicalMeta.fallbackChar);
            if (variants.includes(clean)) return true;
          }

          // 2. Toneless Pinyin match (NFD diacritics stripped, ü/v/u unified)
          const normUser = normalizePinyinForMatch(clean);
          const normTarget = normalizePinyinForMatch(item.pinyin || getFallbackPinyin(item.word));
          if (normUser && normTarget && normUser === normTarget) return true;

          return false;
        }

        function load() {
          try {
            const saved = localStorage.getItem(STORAGE_KEYS.inputMode);
            mode = saved === 'type' ? 'type' : 'write';
          } catch (_) {
            mode = 'write';
          }
        }

        function save() {
          try {
            localStorage.setItem(STORAGE_KEYS.inputMode, mode);
          } catch (_) {}
        }

        function getTypingLockReason() {
          const src = state.practiceSource;
          if (!src) return '';
          const srcMode = src.sourceMode || '';
          if (srcMode === 'starred' || src.isRoadmapReview) {
            const len = Array.isArray(state.practiceQueue) ? state.practiceQueue.length : 0;
            if (len <= 20) {
              return `Chế độ Ôn tập cần trên 20 từ để mở khóa Gõ phím (hiện có ${len} từ).`;
            }
            return '';
          }
          if (srcMode === 'roadmap') {
            const lv = src.roadmapLevel || state.roadmapLevel || 1;
            const sIdx = src.typingStageIdx !== undefined && src.typingStageIdx !== null ? src.typingStageIdx : src.roadmapStageIdx;
            if (sIdx === null || sIdx === undefined || !RoadmapEngine.isStageCleared(lv, sIdx)) {
              return 'Hoàn thành viết hết ải này để mở khóa Gõ phím!';
            }
          }
          return '';
        }

        function isTypingActive() {
          return mode === 'type' && !DuelEngine.isPlaying() && !getTypingLockReason();
        }

        function applyUI(animate = false) {
          const isDuel = DuelEngine.isPlaying();
          const lockReason = isDuel ? '' : getTypingLockReason();
          const typing = !isDuel && !lockReason && mode === 'type';
          const srcMode = state.practiceSource ? state.practiceSource.sourceMode : '';
          const isSinglePass = isDuel || srcMode === 'starred';

          if (dom.practiceInputModeBar) {
            dom.practiceInputModeBar.classList.toggle('hidden', isDuel);
          }
          if (dom.btnInputWrite) {
            dom.btnInputWrite.classList.toggle('active', !typing);
            dom.btnInputWrite.setAttribute('aria-pressed', String(!typing));
          }
          if (dom.btnInputType) {
            dom.btnInputType.classList.toggle('active', typing);
            dom.btnInputType.classList.toggle('is-locked', Boolean(lockReason));
            dom.btnInputType.setAttribute('aria-pressed', String(typing));
            dom.btnInputType.setAttribute('aria-disabled', String(Boolean(lockReason)));
            dom.btnInputType.title = lockReason || '';
          }
          if (dom.practiceStageShell) {
            dom.practiceStageShell.classList.toggle('input-mode-type', typing);
          }
          if (dom.practiceTypingPane) {
            dom.practiceTypingPane.classList.toggle('hidden', !typing);
          }
          if (dom.practiceStageStepper) {
            dom.practiceStageStepper.classList.toggle('hidden', isSinglePass || typing);
          }

          if (animate) {
            const targetPane = typing ? dom.practiceTypingPane : dom.writerStage;
            if (targetPane) MotionSystem.playInteractionBlur(targetPane);
          }

          if (typing && dom.practiceTypeInput && dom.screenPractice && !dom.screenPractice.classList.contains('hidden')) {
            requestAnimationFrame(() => {
              try { dom.practiceTypeInput.focus({ preventScroll: true }); } catch (_) {}
            });
          } else if (!typing && dom.practiceTypeInput && document.activeElement === dom.practiceTypeInput) {
            dom.practiceTypeInput.blur();
          }
        }

        function setMode(nextMode, animate = true) {
          const clean = nextMode === 'type' ? 'type' : 'write';
          if (clean === 'type') {
            const lockReason = getTypingLockReason();
            if (lockReason) {
              if (typeof showStarToast === 'function') showStarToast(lockReason);
              applyUI(false);
              return;
            }
          }
          if (clean === mode && !animate) {
            applyUI(false);
            return;
          }
          mode = clean;
          save();
          applyUI(animate);
          const item = state.practiceQueue && state.practiceQueue[state.wordIdx];
          if (item && isTypingActive()) {
            syncForCurrentWord(item);
          }
        }

        function syncForCurrentWord(item) {
          locked = false;
          hintVisible = false;
          if (!item) return;
          if (dom.practiceTypeInput) {
            dom.practiceTypeInput.value = '';
            dom.practiceTypeInput.classList.remove('ptype-correct', 'ptype-wrong');
          }
          if (dom.btnPtypeSkip) dom.btnPtypeSkip.classList.toggle('hidden', DuelEngine.isPlaying());
          if (dom.practiceTypeFeedback) {
            dom.practiceTypeFeedback.textContent = '';
            dom.practiceTypeFeedback.className = 'ptype-feedback';
          }
          if (dom.ptypeHintStrip) {
            dom.ptypeHintStrip.classList.add('hidden');
          }
          if (dom.ptypeHintZh) {
            dom.ptypeHintZh.textContent = item.radicalMeta ? item.radicalMeta.radical : item.word;
          }
          if (dom.ptypeHintPy) {
            dom.ptypeHintPy.textContent = (item.pinyin || getFallbackPinyin(item.word)).normalize('NFC');
          }
          if (dom.btnPtypeHint) {
            dom.btnPtypeHint.setAttribute('aria-pressed', 'false');
          }
          applyUI(false);
        }

        function toggleHint() {
          if (!dom.ptypeHintStrip) return;
          hintVisible = !hintVisible;
          dom.ptypeHintStrip.classList.toggle('hidden', !hintVisible);
          if (dom.btnPtypeHint) dom.btnPtypeHint.setAttribute('aria-pressed', String(hintVisible));
          if (hintVisible) {
            MotionSystem.playInteractionBlur(dom.ptypeHintStrip);
          }
        }

        function triggerWrongShake(msg) {
          if (dom.practiceTypeInput) {
            dom.practiceTypeInput.classList.remove('ptype-wrong', 'ptype-correct');
            requestAnimationFrame(() => {
              if (dom.practiceTypeInput) dom.practiceTypeInput.classList.add('ptype-wrong');
            });
          }
          if (dom.practiceTypeFeedback) {
            dom.practiceTypeFeedback.textContent = msg;
            dom.practiceTypeFeedback.className = 'ptype-feedback err';
          }
        }

        function submitCheck() {
          if (isComposing || locked || !isTypingActive()) return;
          const item = state.practiceQueue && state.practiceQueue[state.wordIdx];
          if (!item || !dom.practiceTypeInput) return;

          const raw = dom.practiceTypeInput.value;
          if (!raw.trim()) {
            triggerWrongShake('Vui lòng gõ chữ Hán hoặc Pinyin không dấu.');
            return;
          }

          if (matchesAnswer(raw, item)) {
            locked = true;
            state.totalStrokesCorrect += 1;
            dom.practiceTypeInput.classList.remove('ptype-wrong');
            dom.practiceTypeInput.classList.add('ptype-correct');
            if (dom.practiceTypeFeedback) {
              dom.practiceTypeFeedback.textContent = `Chính xác! ${item.word} (${item.pinyin})`;
              dom.practiceTypeFeedback.className = 'ptype-feedback ok';
            }
            speakChinese(item.word);
            setTimeout(() => {
              handleWordCompleted(item, { fromTyping: true });
            }, 260);
          } else {
            state.totalStrokesMistakes += 1;
            SoundFX.playMistake();
            if (window.StudyBuddy && window.StudyBuddy.onMistake) window.StudyBuddy.onMistake();
            recordWordMistake(item, currentPracticeTurnToken);
            const ans = item.radicalMeta ? `${item.radicalMeta.radical} (${item.pinyin})` : `${item.word} (${item.pinyin})`;
            triggerWrongShake(`Chưa khớp · Đáp án: ${ans}`);
            dom.practiceTypeInput.select();
          }
        }

        function init() {
          load();
          if (dom.btnInputWrite) {
            dom.btnInputWrite.addEventListener('click', () => setMode('write', true));
          }
          if (dom.btnInputType) {
            dom.btnInputType.addEventListener('click', () => setMode('type', true));
          }
          if (dom.btnPtypeHint) {
            dom.btnPtypeHint.addEventListener('click', toggleHint);
          }
          if (dom.btnPtypeCheck) {
            dom.btnPtypeCheck.addEventListener('click', submitCheck);
          }
          if (dom.btnPtypeSkip) {
            dom.btnPtypeSkip.addEventListener('click', () => skipCurrentWord(true));
          }
          if (dom.practiceTypeInput) {
            dom.practiceTypeInput.addEventListener('compositionstart', () => {
              isComposing = true;
            });
            dom.practiceTypeInput.addEventListener('compositionend', () => {
              isComposing = false;
            });
            dom.practiceTypeInput.addEventListener('keydown', (e) => {
              // Allow Escape and Alt+R / Alt+H global shortcuts even while focused in input
              if (e.key === 'Escape' || (e.altKey && (e.code === 'KeyR' || e.code === 'KeyH'))) {
                return;
              }
              e.stopPropagation();
              if (e.key === 'Enter' && !isComposing && !e.isComposing && e.keyCode !== 229) {
                e.preventDefault();
                submitCheck();
              }
            });
          }
        }

        return { init, setMode, applyUI, syncForCurrentWord, isTypingActive };
      })();

      // "跳过 Bỏ qua": skips current word cleanly WITHOUT incrementing practiceCount (disabled in 1v1 Duel)
      function skipCurrentWord(forceAllow = false) {
        if (DuelEngine.isPlaying()) return;
        const isStarredMode = Boolean(state.practiceSource && state.practiceSource.sourceMode === 'starred');
        if (!forceAllow && state.stage !== 3 && !isStarredMode && !PracticeInputMode.isTypingActive()) return;
        const item = state.practiceQueue[state.wordIdx];
        if (!item) return;

        if (!DuelEngine.isPlaying()) recordWordMistake(item, currentPracticeTurnToken);
        clearPeekTimer();
        cancelActiveWriters();
        stopTts();
        showStageBanner(`已跳过「${item.word}」`, 'Đã bỏ qua từ này (không cộng lượt luyện)', 2000);

        if (DuelEngine.isPlaying()) {
          state.totalStrokesMistakes += 1;
          const totalAtt = state.totalStrokesCorrect + state.totalStrokesMistakes;
          const acc = totalAtt > 0 ? Math.round((state.totalStrokesCorrect / totalAtt) * 100) : 0;
          DuelEngine.recordWordDone(state.wordIdx + 1, state.totalStrokesMistakes, acc);
        }

        const isLastWordInStage = state.wordIdx >= state.practiceQueue.length - 1;
        if (!isLastWordInStage) {
          state.wordIdx += 1;
          renderCurrentPracticeWord();
        } else {
          showPracticeSummary();
        }
      }

      function activateCharacterQuiz(cIndex, startStrokeNum = 0) {
        const item = state.practiceQueue[state.wordIdx];
        if (!item) return;

        clearPeekTimer();
        state.charIdx = cIndex;
        if (startStrokeNum === 0) {
          state.charMistakesOnCurrentChar = 0;
          updateStage3MistakeUI();
        }

        state.activeBoxEls.forEach((box, idx) => {
          box.classList.toggle('active', idx === cIndex);
          box.classList.toggle('pending', idx > cIndex);
          box.classList.toggle('completed', idx < cIndex);
        });

        const writer = state.activeWriters[cIndex];
        const boxEl = state.activeBoxEls[cIndex];
        const handLayer = state.activeHandLayers[cIndex]; // null in Stage 1; active in Stage 2 & 3
        const ch = Array.from(item.word || '')[cIndex] || '';
        if (!writer) return;

        const isDualLayer = state.stage >= 2 && Boolean(handLayer);

        const quizOpts = {
          leniency: 1.2,
          quizStartStrokeNum: startStrokeNum,
          highlightOnComplete: !isDualLayer,
          showHintAfterMisses: false,
          onMistake(strokeData) {
            state.totalStrokesMistakes += 1;
            if (window.MoyunV51 && window.MoyunV51.recordStrokeMistake) {
              window.MoyunV51.recordStrokeMistake(ch, strokeData && typeof strokeData.strokeNum === 'number' ? strokeData.strokeNum : 0);
            }
            SoundFX.playMistake();
            if (window.StudyBuddy && window.StudyBuddy.onMistake) window.StudyBuddy.onMistake();
            // Record mistake at most ONCE per practice turn for Auto-Star tracking (personal practice only, not 1v1)
            if (!DuelEngine.isPlaying()) recordWordMistake(item, currentPracticeTurnToken);

            if (isDualLayer) {
              handLayer.rejectMistakeStroke();
            }

            boxEl.classList.remove('shake');
            void boxEl.offsetWidth;
            boxEl.classList.add('shake');

            if (state.stage === 3) {
              state.charMistakesOnCurrentWord += 1;
              state.charMistakesOnCurrentChar += 1;
              updateStage3MistakeUI();
              if (DuelEngine.isPlaying()) {
                const totalAtt = state.totalStrokesCorrect + state.totalStrokesMistakes;
                const acc = totalAtt > 0 ? Math.round((state.totalStrokesCorrect / totalAtt) * 100) : 100;
                DuelEngine.recordMistake(state.totalStrokesMistakes, acc);
              }
            }
          },
          onCorrectStroke() {
            state.totalStrokesCorrect += 1;
            if (isDualLayer) {
              // Keep the user's real brush stroke permanently on canvas — NO auto-snapping!
              handLayer.commitCorrectStroke();
            }
            if (typeof SoundFX !== 'undefined' && SoundFX.playStrokeHit) {
              SoundFX.playStrokeHit();
            }
            // Trigger equipped shop burst at exact pen-up tip for every correct stroke (handwriting only)
            if (typeof window.__moyunSpawnBurst === 'function') {
              window.__moyunSpawnBurst();
            }
          },
          onComplete() {
            clearPeekTimer();
            boxEl.classList.remove('active', 'shake');
            boxEl.classList.add('completed');

            const chars = Array.from(item.word);
            if (cIndex < chars.length - 1) {
              SoundFX.playCharComplete();
              setTimeout(() => activateCharacterQuiz(cIndex + 1, 0), 260);
            } else {
              handleWordCompleted(item);
            }
          },
        };

        if (isDualLayer && window.MoyunV51 && window.MoyunV51.getNormalizedMedians && window.MoyunV51.verifyFreehandStroke) {
          if (typeof writer.cancelQuiz === 'function') writer.cancelQuiz();
          if (handLayer.setStrokeHandler) handLayer.setStrokeHandler(null);
          const quizGen = `${state.wordIdx}|${cIndex}|${Date.now()}`;
          boxEl.dataset.v63Gen = quizGen;
          window.MoyunV51.getNormalizedMedians(ch).then((medians) => {
            if (boxEl.dataset.v63Gen !== quizGen) return;
            if (!medians || medians.length === 0) {
              writer.quiz(quizOpts);
              return;
            }
            let curStrokeIdx = Math.max(0, Math.min(startStrokeNum, medians.length - 1));
            handLayer.setStrokeHandler((strokePts) => {
              if (boxEl.dataset.v63Gen !== quizGen) return;
              if (cIndex !== state.charIdx) return;
              const tplPts = medians[curStrokeIdx];
              const refH = boxEl.clientHeight || 220;
              const res = window.MoyunV51.verifyFreehandStroke(
                strokePts,
                tplPts,
                handLayer.getCommittedPairs(),
                refH
              );
              if (res.ok) {
                handLayer.pushCommittedPair({ tpl: res.T, usr: res.U });
                quizOpts.onCorrectStroke();
                curStrokeIdx += 1;
                if (curStrokeIdx >= medians.length) {
                  handLayer.setStrokeHandler(null);
                  quizOpts.onComplete();
                }
              } else {
                quizOpts.onMistake({ strokeNum: curStrokeIdx });
              }
            });
          });
        } else {
          if (handLayer && handLayer.setStrokeHandler) handLayer.setStrokeHandler(null);
          writer.quiz(quizOpts);
        }
      }

      function showStageBanner(zhMsg, viMsg, durationMs = 1700) {
        dom.stageBanner.innerHTML = '';
        dom.stageBanner.appendChild(makeBilingualFragment(zhMsg, viMsg));
        dom.stageBanner.classList.remove('hidden');
        if (durationMs > 0) setTimeout(() => dom.stageBanner.classList.add('hidden'), durationMs);
      }

      const stageCreditCounts = Object.create(null);
function awardStagePracticeCredits(word, stageNum, opts = {}) {
  const isRad = Boolean(opts && opts.isRadical);
  const radId = isRad && opts.radicalId ? String(opts.radicalId) : '';
  const unitKey = isRad ? (radId || word) : word;
  if (!unitKey) return 0;
  const prevPracticedCount = isRad
    ? (typeof RadicalsEngine !== 'undefined' && RadicalsEngine.getCount && radId ? RadicalsEngine.getCount(radId) : 0)
    : getWordPracticeCount(word);
  if (prevPracticedCount > 0 && isReviewScBlocked()) {
    notifyReviewScBlockedOnce();
    return 0;
  }
  const key = `${isRad ? 'rad:' : ''}${stageNum}:${unitKey}`;
  const prevSession = stageCreditCounts[key] || 0;
  const nextSession = prevSession + 1;
  stageCreditCounts[key] = nextSession;
  // Already practiced words/radicals only earn +1 SC once per stage (never +5 SC)
  const delta = prevPracticedCount > 0
    ? (nextSession === 1 ? 3 : 0)
    : (nextSession === 1 ? 5 : nextSession === 2 ? 3 : 0);
  if (delta > 0 && typeof UserProfile !== 'undefined' && UserProfile.awardCredits) {
    UserProfile.awardCredits(delta);
  }
  return delta;
}

function handleWordCompleted(item, opts = {}) {
        clearPeekTimer();
        SoundFX.playWordSuccess();
        if (window.StudyBuddy && window.StudyBuddy.onWordCorrect) {
          window.StudyBuddy.onWordCorrect(item && item.word, { delayVoiceMs: opts && opts.fromTyping ? 700 : 180 });
        }

        const fromTyping = Boolean(opts && opts.fromTyping);
        const isRadicalsMode = Boolean(state.practiceSource && state.practiceSource.sourceMode === 'radicals');
        const isStarredMode = Boolean(state.practiceSource && state.practiceSource.sourceMode === 'starred');
        const hadMistakeThisTurn = StarredEngine.hasRecordedMistakeThisTurn(currentPracticeTurnToken);
        if (!fromTyping && !hadMistakeThisTurn && !(typeof DuelEngine !== 'undefined' && DuelEngine.isPlaying && DuelEngine.isPlaying())) {
          if (window.MoyunV51 && window.MoyunV51.trackQuest) window.MoyunV51.trackQuest('noHintWrites', 1);
        }

        MotionSystem.triggerWordCompletionStampAndBurst(state.stage === 3 || isStarredMode || fromTyping);

        if (isStarredMode || fromTyping) {
          state.stage3CompletedWords.push(item);
          if (isRadicalsMode) {
            if (item.radicalMeta && item.radicalMeta.id) {
              RadicalsEngine.recordCompleted(item.radicalMeta.id);
            }
          } else {
            // Reuse exact existing Social Credits progression (+10 new / +1 review) -> syncs Profile, Rank, Supabase Leaderboard
            incrementWordPracticeCount(item.word, item.level);
          }
          if (isStarredMode || isStarred(item.word)) {
            if (window.MoyunV51 && window.MoyunV51.trackQuest) window.MoyunV51.trackQuest('starredReviewed', 1);
            recordStarReviewPass(item.word, !hadMistakeThisTurn);
          }
          const isLastWord = state.wordIdx >= state.practiceQueue.length - 1;
          setTimeout(() => {
            if (!isLastWord) {
              state.wordIdx += 1;
              renderCurrentPracticeWord();
            } else {
              showPracticeSummary();
            }
          }, fromTyping ? 520 : 820);
          return;
        }

        if (state.stage === 1 || state.stage === 2) {
          awardStagePracticeCredits(item.word, state.stage, {
            isRadical: isRadicalsMode,
            radicalId: item.radicalMeta && item.radicalMeta.id,
          });
        }

        if (state.stage === 3) {
          dom.promptPinyin.textContent = item.pinyin;
          dom.promptPinyinRow.style.display = 'inline-flex';
          if (isRadicalsMode && item.radicalMeta) {
            // Reveal hidden radical glyph in banner on Stage 3 completion
            const radGlyphEl = dom.radicalPracticeTop && dom.radicalPracticeTop.querySelector('.radical-practice-glyph');
            if (radGlyphEl) radGlyphEl.textContent = item.radicalMeta.radical;
            state.stage3CompletedWords.push(item);
            if (item.radicalMeta.id) {
              RadicalsEngine.recordCompleted(item.radicalMeta.id);
            }
          } else {
            if (state.stage3CurrentEx && state.stage3CurrentEx.word === item.word) {
              // Fill completed Hanzi + matching contextual Pinyin into the cloze slot!
              renderClozeContext(item.word, state.stage3CurrentEx.sentence, state.stage3CurrentEx.vi, true);
            }
            // Auto-increment practice count (+1) upon completing Stage 3 of this word
            state.stage3CompletedWords.push(item);
            incrementWordPracticeCount(item.word, item.level);
          }
          if (isStarred(item.word)) {
            recordStarReviewPass(item.word, !hadMistakeThisTurn);
          }
          if (DuelEngine.isPlaying()) {
            const totalAtt = state.totalStrokesCorrect + state.totalStrokesMistakes;
            const acc = totalAtt > 0 ? Math.round((state.totalStrokesCorrect / totalAtt) * 100) : 100;
            DuelEngine.recordWordDone(state.wordIdx + 1, state.totalStrokesMistakes, acc);
          }
        }

        setTimeout(() => {
          let nextSlot = findNextEligiblePracticeSlot(state.stage, state.wordIdx + 1);
          if (nextSlot) {
            const isDuel = Boolean(state.practiceSource && state.practiceSource.sourceMode === 'duel');
            if (nextSlot.stage > state.stage && !isDuel && !isRadicalsMode && state.practiceQueue.length > 1) {
              const prevFirst = state.stageFirstWord || '';
              state.practiceQueue = shuffleWordsRandomly(state.practiceQueue);
              nextSlot = findNextEligiblePracticeSlot(nextSlot.stage, 0);
              if (nextSlot) {
                const firstItem = state.practiceQueue[nextSlot.wordIdx];
                if (firstItem && (firstItem.word === prevFirst || firstItem.word === item.word)) {
                  // Avoid starting the new stage with the exact same first/last word when another eligible word exists
                  const altIdx = state.practiceQueue.findIndex((w, idx) =>
                    idx !== nextSlot.wordIdx &&
                    nextSlot.stage >= getMinStageForPracticeWord(w) &&
                    w.word !== prevFirst &&
                    w.word !== item.word
                  );
                  const fallbackIdx = altIdx !== -1 ? altIdx : state.practiceQueue.findIndex((w, idx) =>
                    idx !== nextSlot.wordIdx &&
                    nextSlot.stage >= getMinStageForPracticeWord(w) &&
                    w.word !== prevFirst
                  );
                  if (fallbackIdx !== -1) {
                    const tmp = state.practiceQueue[nextSlot.wordIdx];
                    state.practiceQueue[nextSlot.wordIdx] = state.practiceQueue[fallbackIdx];
                    state.practiceQueue[fallbackIdx] = tmp;
                  }
                }
                state.stageFirstWord = (state.practiceQueue[nextSlot.wordIdx] && state.practiceQueue[nextSlot.wordIdx].word) || '';
              }
            }
            if (nextSlot) {
              state.stage = nextSlot.stage;
              state.wordIdx = nextSlot.wordIdx;
              renderCurrentPracticeWord();
            } else {
              showPracticeSummary();
            }
          } else {
            showPracticeSummary();
          }
        }, 860);
      }

      async function renderCurrentPracticeWord() {
        const item = state.practiceQueue[state.wordIdx];
        if (!item) return;

        cancelActiveWriters();
        stopTts();
        if (dom.stampOverlay) dom.stampOverlay.innerHTML = '';

        // Fresh turn token for per-turn mistake de-duplication
        currentPracticeTurnToken = `${++practiceTurnSeq}|${item.word}`;
        StarredEngine.resetTurnMistakeGuard('');
        StarredEngine.syncVisibleStarButtons(item.word);

        const isRadicalsMode = Boolean(state.practiceSource && state.practiceSource.sourceMode === 'radicals');
        const isStarredMode = Boolean(state.practiceSource && state.practiceSource.sourceMode === 'starred');
        const radMeta = isRadicalsMode ? item.radicalMeta : null;
        if (isStarredMode) {
          dom.practiceStagePill.innerHTML = '';
          dom.practiceStagePill.appendChild(
            makeBilingualFragment(`星标 ${state.wordIdx + 1}/${state.practiceQueue.length}`, 'Ôn từ gắn sao')
          );
        } else {
          updateStageHeaderUI();
        }

        state.charIdx = 0;
        state.stage3HintShown = false;
        state.charMistakesOnCurrentWord = 0;
        state.charMistakesOnCurrentChar = 0;

        const chars = Array.from(item.word);
        if (radMeta) {
          dom.promptHskBadge.textContent = `Bộ ${radMeta.hanViet}`;
          dom.promptHskBadge.className = 'hsk-badge lv-3';
          dom.promptCharCount.textContent = state.stage === 1 ? `Bộ thủ ${radMeta.radical}` : `Tự viết bộ ${radMeta.hanViet}`;
        } else {
          dom.promptHskBadge.textContent = `HSK ${item.level}`;
          dom.promptHskBadge.className = `hsk-badge lv-${item.level}`;
          dom.promptCharCount.textContent = `${chars.length} chữ Hán`;
        }
        dom.promptRevealedHanzi.classList.add('hidden');
        dom.promptRevealedHanzi.textContent = '';
        updateStage3MistakeUI();

        // Radical Info Banner above writing box
        if (dom.radicalPracticeInfo) {
          if (radMeta) {
            dom.radicalPracticeInfo.classList.remove('hidden');
            if (dom.radicalPracticeTop) {
              const showRadGlyph = state.stage === 1;
              dom.radicalPracticeTop.innerHTML =
                `<span class="radical-practice-glyph">${showRadGlyph ? escapeHtml(radMeta.radical) : '？'}</span>` +
                `<strong>${escapeHtml(radMeta.hanViet)}</strong>` +
                (state.stage !== 3 ? `<span>(${escapeHtml(radMeta.pinyin.normalize('NFC'))})</span>` : '') +
                `<span id="rad-fallback-pill" class="radical-practice-fallback-note hidden"></span>`;
            }
            if (dom.radicalPracticeExamples) {
              dom.radicalPracticeExamples.innerHTML = radMeta.examples
                .map(
                  (ex) =>
                    `<span class="radical-ex-chip"><span class="ex-hz">${escapeHtml(ex.hz)}</span><span>(${escapeHtml(ex.vi)})</span></span>`
                )
                .join('');
            }
          } else {
            dom.radicalPracticeInfo.classList.add('hidden');
          }
        }

        // Meaning display (Radicals use embedded meaning; HSK prioritizes GitHub static vi meaning)
        if (radMeta) {
          dom.promptMeaning.textContent = radMeta.meaning;
          dom.promptMeaningEn.textContent = '';
        } else {
          const viNow = getWordViMeaning(item.word);
          const partsNow = item.parts || (state.staticDataMap.get(item.word) && state.staticDataMap.get(item.word).parts) || '';
          dom.promptMeaning.textContent = viNow || item.vi || item.en || 'Đang tải nghĩa tiếng Việt…';
          dom.promptMeaningEn.textContent = state.stage !== 3 && partsNow ? partsNow : '';
          if (!viNow && !item.vi) {
            translateFallbackViaGtx(item.word, true).then((vi) => {
              const cur = state.practiceQueue[state.wordIdx];
              if (vi && cur && cur.word === item.word) {
                dom.promptMeaning.textContent = vi;
              }
            });
          }
        }

        // Stage-specific prompt & helper buttons
        if (state.stage === 1 || isStarredMode) {
          dom.promptPinyin.textContent = item.pinyin;
          dom.promptPinyinRow.style.display = 'inline-flex';
          dom.promptContextWrap.classList.add('hidden');
          dom.btnDemoStroke.classList.remove('hidden');
          dom.btnStage3Hint.classList.add('hidden');
          dom.btnStage3Peek.classList.add('hidden');
          dom.btnStage3Skip.classList.toggle('hidden', !isStarredMode || DuelEngine.isPlaying());
          const btnBlindS1 = document.getElementById('btn-blind-dictation');
          if (btnBlindS1) btnBlindS1.classList.remove('hidden');
          MotionSystem.triggerMaskedReveal([dom.promptPinyinRow, dom.promptMeaning]);
        } else if (state.stage === 2) {
          dom.promptPinyin.textContent = item.pinyin;
          dom.promptPinyinRow.style.display = 'inline-flex';
          dom.promptContextWrap.classList.add('hidden');
          dom.btnDemoStroke.classList.remove('hidden');
          dom.btnStage3Hint.classList.add('hidden');
          dom.btnStage3Peek.classList.add('hidden');
          dom.btnStage3Skip.classList.add('hidden');
          const btnBlindS2 = document.getElementById('btn-blind-dictation');
          if (btnBlindS2) { btnBlindS2.classList.add('hidden'); btnBlindS2.classList.remove('active'); }
          if (window.MoyunV51 && window.MoyunV51.disableBlindMode) window.MoyunV51.disableBlindMode();
          MotionSystem.triggerMaskedReveal([dom.promptPinyinRow, dom.promptMeaning]);
        } else {
          // Stage 3: Hide Pinyin & Demo Stroke initially; show Hint, Peek (1.8s), and Skip (hidden in 1v1 Duel)
          dom.promptPinyin.textContent = '';
          dom.promptPinyinRow.style.display = 'none';
          dom.promptContextWrap.classList.remove('hidden');
          dom.btnDemoStroke.classList.add('hidden');
          dom.btnStage3Hint.classList.remove('hidden');
          dom.btnStage3Peek.classList.remove('hidden');
          dom.btnStage3Skip.classList.toggle('hidden', DuelEngine.isPlaying());
          const btnBlindS3 = document.getElementById('btn-blind-dictation');
          if (btnBlindS3) { btnBlindS3.classList.add('hidden'); btnBlindS3.classList.remove('active'); }
          if (window.MoyunV51 && window.MoyunV51.disableBlindMode) window.MoyunV51.disableBlindMode();

          if (isRadicalsMode) {
            dom.promptContextWrap.classList.add('hidden');
            MotionSystem.triggerMaskedReveal([dom.promptMeaning]);
          } else {
            const pickedS3 = pickRandomWordExample(item.word, item.ex || '', item.exVi || '');
            if (pickedS3 && pickedS3.sentence && pickedS3.sentence.includes(item.word)) {
              renderClozeContext(item.word, pickedS3.sentence, pickedS3.vi || '', false);
            } else {
              renderClozeContext(item.word, item.context || item.word, 'Đang dịch câu ví dụ…', false);
              resolveExampleForStage3(item).then((ex) => {
                const cur = state.practiceQueue[state.wordIdx];
                if (cur && cur.word === item.word && state.stage === 3) {
                  renderClozeContext(item.word, ex.sentence, ex.vi, false);
                }
              });
            }
            MotionSystem.triggerMaskedReveal([dom.promptMeaning, dom.promptContextWrap]);
          }
        }

        // Sync Shared Typing Pane state & focus if ⌨ Gõ phím is active
        PracticeInputMode.syncForCurrentWord(item);
        if (PracticeInputMode.isTypingActive()) {
          MotionSystem.playInteractionBlur(dom.practiceTypingPane);
        }

        // Build multi-character boxes (Stage 1 / Starred: standard HanziWriter with outline ON; Stage 2 & 3 including Radicals: Dual-layer real brush canvas)
        dom.writerStage.innerHTML = '';
        const boxSize = computeWriterBoxSize(chars.length);
        syncWriterStageLayout(chars.length, boxSize);
        const pad = Math.max(12, Math.round(boxSize * 0.08));
        const isStage1 = state.stage === 1 || isStarredMode;

        if (!window.HanziWriter) {
          const msg = document.createElement('div');
          msg.className = 'empty-map-notice';
          msg.textContent = 'Không thể tải thư viện hanzi-writer. Vui lòng kiểm tra kết nối Wi-Fi.';
          dom.writerStage.appendChild(msg);
          return;
        }

        let loadedCount = 0;
        const totalChars = chars.length;

        const radicalAwareCharLoader = (reqChar, onLoad, onError) => {
          loadHanziCharData(reqChar, onLoad, (err) => {
            if (radMeta && radMeta.fallbackChar && radMeta.fallbackChar !== reqChar) {
              loadHanziCharData(
                radMeta.fallbackChar,
                (fbData) => {
                  const pill = dom.radicalPracticeTop ? dom.radicalPracticeTop.querySelector('#rad-fallback-pill') : null;
                  if (pill) {
                    pill.textContent = `Tập theo chữ gốc: ${radMeta.fallbackChar}`;
                    pill.classList.remove('hidden');
                  }
                  onLoad(fbData);
                },
                onError
              );
            } else if (onError) {
              onError(err);
            }
          });
        };

        chars.forEach((ch, idx) => {
          const box = document.createElement('div');
          box.className = `writer-box ${idx === 0 ? 'active' : 'pending'}`;
          box.style.width = `${boxSize}px`;
          box.style.height = `${boxSize}px`;

          box.innerHTML = `
            <span class="writer-box-index">${idx + 1}</span>
            <svg class="mizige-svg" viewBox="0 0 200 200" aria-hidden="true">
              <line x1="0" y1="0" x2="200" y2="200" stroke="rgba(181,56,42,0.16)" stroke-width="1" stroke-dasharray="4 4"/>
              <line x1="200" y1="0" x2="0" y2="200" stroke="rgba(181,56,42,0.16)" stroke-width="1" stroke-dasharray="4 4"/>
              <line x1="100" y1="0" x2="100" y2="200" stroke="rgba(181,56,42,0.22)" stroke-width="1" stroke-dasharray="4 3"/>
              <line x1="0" y1="100" x2="200" y2="100" stroke="rgba(181,56,42,0.22)" stroke-width="1" stroke-dasharray="4 3"/>
            </svg>
            ${isStage1 ? '' : '<canvas class="hand-canvas" aria-hidden="true"></canvas>'}
            <div class="writer-target"></div>
            <div class="writer-box-status">加载中…</div>
          `;

          const targetEl = box.querySelector('.writer-target');
          const statusEl = box.querySelector('.writer-box-status');

          // Block touch scroll strictly inside the writing box & pause bg canvas during finger strokes
          const blockTouchStart = (ev) => {
            if (ev.cancelable) ev.preventDefault();
            state.isPointerWriting = true;
          };
          const blockTouchMove = (ev) => {
            if (ev.cancelable) ev.preventDefault();
          };
          const releaseTouch = () => {
            state.isPointerWriting = false;
          };
          box.addEventListener('touchstart', blockTouchStart, { passive: false });
          box.addEventListener('touchmove', blockTouchMove, { passive: false });
          box.addEventListener('touchend', releaseTouch, { passive: true });
          box.addEventListener('touchcancel', releaseTouch, { passive: true });

          dom.writerStage.appendChild(box);
          state.activeBoxEls.push(box);

          let handLayer = null;
          if (!isStage1) {
            const handCanvas = box.querySelector('.hand-canvas');
            handLayer = createRealHandLayer(box, handCanvas, idx, boxSize);
          } else {
            targetEl.addEventListener('pointerdown', () => { state.isPointerWriting = true; });
            targetEl.addEventListener('pointerup', () => { state.isPointerWriting = false; });
            targetEl.addEventListener('pointercancel', () => { state.isPointerWriting = false; });
          }
          state.activeHandLayers.push(handLayer);

          const pal = getWriterPalette();
          const writer = window.HanziWriter.create(targetEl, ch, {
            width: boxSize,
            height: boxSize,
            padding: pad,
            showCharacter: false,
            showOutline: isStage1 && !(window.MoyunV51 && window.MoyunV51.isBlindModeOn && window.MoyunV51.isBlindModeOn()),
            // In Stage 2 & 3, make HanziWriter's own strokes completely transparent so real brush strokes stay untouched!
            strokeColor: isStage1 ? pal.strokeColor : 'rgba(0,0,0,0)',
            radicalColor: isStage1 ? pal.radicalColor : 'rgba(0,0,0,0)',
            outlineColor: pal.outlineColor,
            drawingColor: isStage1 ? pal.drawingColor : 'rgba(0,0,0,0)',
            drawingWidth: computeDrawingWidth(boxSize),
            highlightColor: isStage1 ? pal.highlightColor : 'rgba(0,0,0,0)',
            highlightCompleteColor: isStage1 ? pal.highlightCompleteColor : 'rgba(0,0,0,0)',
            strokeAnimationSpeed: 1,
            delayBetweenStrokes: 240,
            charDataLoader: isRadicalsMode ? radicalAwareCharLoader : loadHanziCharData,
            onLoadCharDataSuccess() {
              statusEl.classList.add('hidden');
              loadedCount += 1;
              if (loadedCount === totalChars) activateCharacterQuiz(0, 0);
            },
            onLoadCharDataError() {
              statusEl.textContent = `Thiếu dữ liệu nét「${ch}」`;
              loadedCount += 1;
              if (loadedCount === totalChars) activateCharacterQuiz(0, 0);
            },
          });

          state.activeWriters.push(writer);
        });
      }

      function runStrokeDemoOnActiveChar() {
        const idx = state.charIdx;
        const writer = state.activeWriters[idx];
        const handLayer = state.activeHandLayers[idx];
        if (!writer) return;

        clearPeekTimer();
        if (typeof writer.cancelQuiz === 'function') writer.cancelQuiz();

        if (state.stage >= 2 && handLayer) {
          // Temporarily reveal HanziWriter stroke color for animation, then hide again and preserve user's progress!
          const pal = getWriterPalette();
          const resumeFrom = handLayer.getCommittedCount();
          handLayer.setDimmed(true);
          writer.updateColor('strokeColor', pal.strokeColor);
          writer.updateColor('radicalColor', pal.radicalColor);
          writer.animateCharacter({
            onComplete() {
              writer.hideCharacter({ duration: 0 });
              writer.updateColor('strokeColor', 'rgba(0,0,0,0)');
              writer.updateColor('radicalColor', 'rgba(0,0,0,0)');
              handLayer.setDimmed(false);
              activateCharacterQuiz(idx, resumeFrom);
            },
          });
        } else {
          writer.animateCharacter({
            onComplete() {
              activateCharacterQuiz(idx, 0);
            },
          });
        }
      }

      function showPracticeSummary() {
        cancelActiveWriters();
        dom.practiceStageShell.classList.add('hidden');
        dom.summaryCard.classList.remove('hidden');

        [1, 2, 3].forEach((n) => {
          const el = dom[`stepInd${n}`];
          el.classList.remove('active');
          el.classList.add('done');
        });
        MotionSystem.updateStagePill(3, true);

        const totalAttempts = state.totalStrokesCorrect + state.totalStrokesMistakes;
        const acc = totalAttempts > 0 ? Math.round((state.totalStrokesCorrect / totalAttempts) * 100) : 100;

        dom.summaryMasteredCount.textContent = String(state.stage3CompletedWords.length);
        dom.summaryAccuracy.textContent = `${acc}%`;

        dom.summaryWordList.innerHTML = '';
        const listToShow = state.stage3CompletedWords.length > 0 ? state.stage3CompletedWords : state.practiceQueue;
        listToShow.forEach((item) => {
          const chip = document.createElement('button');
          chip.type = 'button';
          chip.className = 'summary-word-chip';
          chip.title = 'Bấm để nghe phát âm';
          chip.innerHTML = `<span class="zh-main">${item.word}</span><span class="chip-py">${item.pinyin}</span>`;
          chip.addEventListener('click', () => speakChinese(item.word));
          dom.summaryWordList.appendChild(chip);
        });

        SoundFX.playWordSuccess();
        if (DuelEngine.isPlaying()) {
          DuelEngine.recordMatchFinished(state.practiceQueue.length, state.totalStrokesMistakes, acc);
        }
      }

      function updatePracticeBackButtonLabels() {
        const src = state.practiceSource || { sourceMode: 'lyrics', roadmapStageIdx: null };
        let zh = '返回文本';
        let vi = 'Bản đồ từ';
        if (src.sourceMode === 'duel') {
          zh = '退出对决';
          vi = 'Rời phòng';
        } else if (src.sourceMode === 'starred') {
          zh = '返回星标';
          vi = 'Về Ôn tập';
        } else if (src.sourceMode === 'radicals') {
          zh = '返回部首';
          vi = 'Về bộ thủ';
        } else if (src.sourceMode === 'roadmap') {
          if (src.roadmapStageIdx !== null && src.roadmapStageIdx !== undefined) {
            zh = '返回关卡';
            vi = 'Quay về ải';
          } else {
            zh = '返回修习';
            vi = 'Về lộ trình';
          }
        }

        if (dom.btnBackMap) {
          dom.btnBackMap.innerHTML =
            '<svg class="svg-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"></path></svg>';
          const span = document.createElement('span');
          span.className = 'bi-nowrap';
          span.appendChild(makeBilingualFragment(zh, vi));
          dom.btnBackMap.appendChild(span);
        }
        if (dom.btnSummaryBackMap) {
          dom.btnSummaryBackMap.innerHTML = '';
          const span = document.createElement('span');
          span.className = 'bi-nowrap';
          span.appendChild(makeBilingualFragment(zh, vi));
          dom.btnSummaryBackMap.appendChild(span);
        }
      }

      function shuffleWordsRandomly(list) {
        const arr = Array.isArray(list) ? list.slice() : [];
        for (let i = arr.length - 1; i > 0; i -= 1) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = arr[i];
          arr[i] = arr[j];
          arr[j] = tmp;
        }
        return arr;
      }

      // Auto-skip stages for mastered words: >10 times -> skip Stage 1; >20 times -> skip Stage 1 & 2
      function getMinStageForPracticeWord(item) {
        if (!item || !item.word) return 1;
        const srcMode = state.practiceSource && state.practiceSource.sourceMode;
        if (srcMode === 'duel' || srcMode === 'radicals' || srcMode === 'starred') return 1;
        const cnt = getWordPracticeCount(item.word);
        if (cnt > 20) return 3;
        if (cnt > 10) return 2;
        return 1;
      }

      function findNextEligiblePracticeSlot(stageNum, fromWordIdx) {
        const q = state.practiceQueue || [];
        for (let i = fromWordIdx; i < q.length; i++) {
          if (stageNum >= getMinStageForPracticeWord(q[i])) {
            return { stage: stageNum, wordIdx: i };
          }
        }
        if (stageNum < 3) {
          return findNextEligiblePracticeSlot(stageNum + 1, 0);
        }
        return null;
      }

      function startWritingWithQueue(queue, opts = {}) {
        if (!queue || queue.length === 0) return;

        practiceSessionGen += 1;
        const isDuel = opts.sourceMode === 'duel';
        const isRadicals = opts.sourceMode === 'radicals';
        const isStarredReview = opts.sourceMode === 'starred';
        // Automatically randomize selected multi-word queues across HSK 1, 2, 3 (keep 1v1 duel strictly synced)
        state.practiceQueue = !isDuel && !isRadicals && queue.length > 1 ? shuffleWordsRandomly(queue) : queue;
        if (UserProfile.recordRecent) {
          const actLabel = isDuel
            ? `Đấu 1v1 · ${opts.title || 'HSK'}`
            : isRadicals
            ? `Luyện bộ thủ · ${opts.title || queue.length + ' bộ'}`
            : isStarredReview
            ? `Ôn tập ${queue.length} từ gắn sao`
            : opts.sourceMode === 'roadmap'
            ? `Luyện viết · ${opts.title || 'HSK ' + (opts.roadmapLevel || 1)}`
            : `${state.mode === 'article' ? 'Văn bản' : 'Bài hát'}: ${opts.title || state.currentTitle || 'HSK'}`;
          UserProfile.recordRecent(actLabel);
        }
        state.practiceSource = {
          sourceMode: opts.sourceMode || (state.mode === 'article' ? 'article' : 'lyrics'),
          roadmapLevel: opts.roadmapLevel || state.roadmapLevel || 1,
          roadmapStageIdx: opts.roadmapStageIdx !== undefined ? opts.roadmapStageIdx : null,
          typingStageIdx: opts.typingStageIdx !== undefined ? opts.typingStageIdx : (opts.roadmapStageIdx !== undefined ? opts.roadmapStageIdx : null),
          isRoadmapReview: Boolean(opts.isRoadmapReview),
          wasStageClearedBefore: Boolean(opts.wasStageClearedBefore),
        };
        state.stage3CompletedWords = [];
        if (opts.duelStartStage) {
          state.stage = Number(opts.duelStartStage);
          state.wordIdx = 0;
        } else {
          const firstSlot = findNextEligiblePracticeSlot(1, 0);
          state.stage = firstSlot ? firstSlot.stage : 1;
          state.wordIdx = firstSlot ? firstSlot.wordIdx : 0;
        }
        state.stageFirstWord = (state.practiceQueue[state.wordIdx] && state.practiceQueue[state.wordIdx].word) || '';
        state.charIdx = 0;
        state.totalStrokesCorrect = 0;
        state.totalStrokesMistakes = 0;

        if (dom.practiceStageStepper) {
          dom.practiceStageStepper.classList.toggle('hidden', isDuel || isStarredReview || PracticeInputMode.isTypingActive());
        }
        if (!isDuel && dom.duelLiveBar) {
          dom.duelLiveBar.classList.add('hidden');
        }

        dom.practiceSeal.textContent = opts.sealChar || (state.mode === 'article' ? '文' : '墨');
        dom.practiceTitleDisplay.textContent = opts.title || state.currentTitle;
        dom.practiceTitleDisplay.title = opts.title || state.currentTitle;
        dom.practiceStageShell.classList.remove('hidden');
        dom.summaryCard.classList.add('hidden');
        dom.stageBanner.classList.add('hidden');
        updatePracticeBackButtonLabels();
        PracticeInputMode.applyUI(false);

        closeWordPopover();
        const fromEl = opts.fromEl || dom.screenMap;
        MotionSystem.transitionScreens(fromEl, dom.screenPractice, () => {
          dom.screenSetup.classList.add('hidden');
          dom.screenMap.classList.add('hidden');
          if (dom.screenTyping) dom.screenTyping.classList.add('hidden');
          dom.screenPractice.classList.remove('hidden');
          mountMiniPlayerToActiveScreen();
          window.scrollTo({ top: 0, behavior: 'auto' });
          renderCurrentPracticeWord();
        });
      }

      function startWritingSession() {
        const queue = [];
        state.extractedWords.forEach(({ entry, context }, word) => {
          if (state.selectedWords.has(word)) {
            queue.push({
              word,
              level: entry.level,
              pinyin: entry.pinyin || getFallbackPinyin(word),
              en: entry.en,
              context,
            });
          }
        });
        if (queue.length === 0) return;

        startWritingWithQueue(queue, {
          fromEl: dom.screenMap,
          title: state.currentTitle,
          sealChar: state.mode === 'article' ? '文' : '墨',
          sourceMode: state.mode === 'article' ? 'article' : 'lyrics',
          roadmapStageIdx: null,
          wasStageClearedBefore: false,
        });
      }

      // ============================================================
      // PROGRESS (practiceCount), DICTIONARY REFRESH & BACKUP/RESTORE (localStorage)
      // ============================================================
      function normalizePracticeEntry(word, rawVal) {
        if (rawVal === null || rawVal === undefined || rawVal === false) return null;
        let count = 0;
        let level = Number(state.dictMap.get(word)?.level || 1);
        let updatedAt = Date.now();

        if (typeof rawVal === 'number') {
          count = Math.floor(rawVal);
        } else if (rawVal === true) {
          // Legacy boolean mastered -> 1 practice round
          count = 1;
        } else if (typeof rawVal === 'object') {
          if (typeof rawVal.count === 'number' && Number.isFinite(rawVal.count)) {
            count = Math.floor(rawVal.count);
          } else {
            // Legacy mastered object { level, masteredAt } -> 1 practice round
            count = 1;
          }
          if (rawVal.level) level = Number(rawVal.level);
          if (rawVal.updatedAt || rawVal.masteredAt) {
            updatedAt = Number(rawVal.updatedAt || rawVal.masteredAt) || Date.now();
          }
        }

        if (!Number.isFinite(count) || count <= 0) return null;
        return {
          count,
          level: level >= 1 && level <= 9 ? level : 1,
          updatedAt,
        };
      }

      function loadPersistedData() {
        const saved = safeGetJson(STORAGE_KEYS.mastered, null);
        const migrated = {};
        if (saved && typeof saved === 'object') {
          const rawCounts = saved.practiceCounts && typeof saved.practiceCounts === 'object' ? saved.practiceCounts : null;
          const rawWords = saved.words && typeof saved.words === 'object' ? saved.words : null;
          if (rawWords) {
            Object.entries(rawWords).forEach(([word, meta]) => {
              if (!HANZI_ONLY_REGEX.test(word)) return;
              const norm = normalizePracticeEntry(word, meta);
              if (norm) migrated[word] = norm;
            });
          }
          if (rawCounts) {
            Object.entries(rawCounts).forEach(([word, cnt]) => {
              if (!HANZI_ONLY_REGEX.test(word)) return;
              const norm = normalizePracticeEntry(word, cnt);
              if (norm && (!migrated[word] || norm.count > migrated[word].count)) {
                migrated[word] = norm;
              }
            });
          }
        }
        state.practiceMap = migrated;
        state.viCache = safeGetJson(STORAGE_KEYS.viCache, {});

        const savedPrefs = safeGetJson(STORAGE_KEYS.articlePrefs, null);
        if (savedPrefs && typeof savedPrefs === 'object') {
          state.articlePrefs = {
            showPinyin: savedPrefs.showPinyin !== false,
            showTrans: savedPrefs.showTrans !== false,
          };
        } else {
          state.articlePrefs = { showPinyin: true, showTrans: true };
        }
      }

      function buildPlainPracticeCounts() {
        const out = {};
        Object.entries(state.practiceMap).forEach(([w, rec]) => {
          const c = Number(rec?.count) || 0;
          if (c > 0) out[w] = c;
        });
        return out;
      }

      function persistPracticeProgress() {
        safeSetJson(STORAGE_KEYS.mastered, {
          version: 4,
          updatedAt: new Date().toISOString(),
          practiceCounts: buildPlainPracticeCounts(),
          words: state.practiceMap,
        });
        updateProgressUI();
        if (window.MoyunAccount) window.MoyunAccount.scheduleCloudSync();
      }

      function computePracticeStats() {
        const wordsByLv = { 1: 0, 2: 0, 3: 0 };
        const roundsByLv = { 1: 0, 2: 0, 3: 0 };
        let totalWords = 0;
        let totalRounds = 0;

        Object.entries(state.practiceMap).forEach(([w, rec]) => {
          const c = Number(rec?.count) || 0;
          if (c <= 0) return;
          const lv = Number(rec?.level || state.dictMap.get(w)?.level || 0);
          if (wordsByLv[lv] !== undefined) {
            wordsByLv[lv] += 1;
            roundsByLv[lv] += c;
          }
          totalWords += 1;
          totalRounds += c;
        });

        return { wordsByLv, roundsByLv, totalWords, totalRounds };
      }

      function updateProgressUI() {
        const st = computePracticeStats();
        dom.progressBtnLabel.innerHTML = '';
        dom.progressBtnLabel.appendChild(
          makeBilingualFragment('词库进度', `${st.totalWords} từ · ${st.totalRounds} lượt`)
        );

        if (dom.progSummaryBanner) {
          dom.progSummaryBanner.innerHTML = '';
          dom.progSummaryBanner.appendChild(
            makeBilingualFragment(
              `已练 ${st.totalWords} 词 · 共 ${st.totalRounds} 次`,
              `Đã luyện ${st.totalWords} từ · Tổng ${st.totalRounds} lượt`
            )
          );
        }

        [1, 2, 3].forEach((lv) => {
          const totalInLv = state.dictCountsByLevel[lv] || 1;
          const practicedWords = st.wordsByLv[lv] || 0;
          const practicedRounds = st.roundsByLv[lv] || 0;
          const pct = Math.min(100, Math.round((practicedWords / totalInLv) * 100));
          dom[`progText${lv}`].textContent = `${practicedWords} / ${totalInLv} (${pct}%) · ${practicedRounds} lượt`;
          dom[`progBar${lv}`].style.width = `${pct}%`;
        });
      }

      function buildBackupJsonString() {
        return JSON.stringify({
          app: 'moyun-hsk30',
          version: 5,
          exportedAt: new Date().toISOString(),
          practiceCounts: buildPlainPracticeCounts(),
          words: state.practiceMap,
          srsMap: safeGetJson('moyun_srs_v1', {}),
          roadmapMilestones: safeGetJson(STORAGE_KEYS.roadmapMilestones, { stages: {}, lessons: {}, levels: {} }),
          hskExam: safeGetJson(STORAGE_KEYS.hskExam, null),
        });
      }

      function mergeImportedBackup(jsonString) {
        let parsed;
        try {
          parsed = JSON.parse(jsonString.trim());
        } catch (_) {
          return { ok: false, message: 'Mã sao lưu không đúng định dạng JSON.' };
        }

        const hasCounts = parsed && typeof parsed.practiceCounts === 'object' && parsed.practiceCounts !== null;
        const hasWords = parsed && typeof parsed.words === 'object' && parsed.words !== null;
        if (!hasCounts && !hasWords) {
          return { ok: false, message: 'Dữ liệu sao lưu không hợp lệ (thiếu trường practiceCounts hoặc words).' };
        }

        const incoming = new Map();
        if (hasWords) {
          Object.entries(parsed.words).forEach(([word, meta]) => {
            if (!HANZI_ONLY_REGEX.test(word)) return;
            const norm = normalizePracticeEntry(word, meta);
            if (norm) incoming.set(word, norm);
          });
        }
        if (hasCounts) {
          Object.entries(parsed.practiceCounts).forEach(([word, cnt]) => {
            if (!HANZI_ONLY_REGEX.test(word)) return;
            const norm = normalizePracticeEntry(word, cnt);
            if (norm && (!incoming.has(word) || norm.count > incoming.get(word).count)) {
              incoming.set(word, norm);
            }
          });
        }

        let updated = 0;
        const totalValid = incoming.size;
        incoming.forEach((norm, word) => {
          const curCount = getWordPracticeCount(word);
          if (norm.count > curCount) {
            state.practiceMap[word] = norm;
            updated += 1;
          }
        });

        persistPracticeProgress();
        if (parsed.srsMap && typeof parsed.srsMap === 'object') {
          window.__moyunBridge && window.__moyunBridge.mergeSrsMap && window.__moyunBridge.mergeSrsMap(parsed.srsMap);
        }
        if (parsed.roadmapMilestones && typeof parsed.roadmapMilestones === 'object') {
          window.__moyunBridge && window.__moyunBridge.mergeRoadmapMilestones && window.__moyunBridge.mergeRoadmapMilestones(parsed.roadmapMilestones);
        }
        if (parsed.hskExam && typeof parsed.hskExam === 'object') {
          if (window.MoyunHskExam && typeof window.MoyunHskExam.mergeCloudData === 'function') {
            window.MoyunHskExam.mergeCloudData(parsed.hskExam);
          } else {
            safeSetJson(STORAGE_KEYS.hskExam, parsed.hskExam);
          }
        }
        if (!dom.screenMap.classList.contains('hidden')) syncMapTokenStyles();

        return {
          ok: true,
          message: `Khôi phục thành công! Đã gộp cập nhật ${updated}/${totalValid} từ (tự động quy đổi backup cũ sang 1 lượt).`,
        };
      }

      async function handleRefreshDictionary() {
        dom.btnRefreshDict.disabled = true;
        const prevHtml = dom.btnRefreshDict.innerHTML;
        dom.btnRefreshDict.innerHTML =
          '<span class="spinner spinner-dark" aria-hidden="true"></span><span class="bi-nowrap"><span class="zh-main">更新中…</span><span class="vi-sub">Đang tải…</span></span>';
        setModalFeedback(dom.modalFeedback, 'Đang xóa cache cũ và tải bộ từ vựng HSK 1–3 mới nhất từ GitHub…');

        const res = await loadHSKDictionary(true);
        dom.btnRefreshDict.innerHTML = prevHtml;
        dom.btnRefreshDict.disabled = false;

        if (res.ok) {
          // Refresh extractedWords references if Screen 2 is already active
          state.extractedWords.forEach((rec, word) => {
            const fresh = state.dictMap.get(word);
            if (fresh) rec.entry = fresh;
          });
          if (state.activePopoverWord) refreshPopoverMeaning(state.activePopoverWord);
          setModalFeedback(
            dom.modalFeedback,
            `Đã cập nhật thành công ${res.staticCount} mục nghĩa & ví dụ chuẩn HSK 3.0 từ GitHub!`
          );
        } else {
          setModalFeedback(
            dom.modalFeedback,
            'Không thể tải bản mới từ GitHub. Vui lòng kiểm tra Wi-Fi và thử lại.',
            true
          );
        }
      }

      function openProgressModal() {
        updateProgressUI();
        dom.modalFeedback.textContent = '';
        dom.modalFeedback.classList.remove('error');
        dom.resetConfirmBox.classList.add('hidden');
        dom.progressModal.classList.add('open');
        dom.progressModal.setAttribute('aria-hidden', 'false');
      }

      function closeProgressModal() {
        dom.progressModal.classList.remove('open');
        dom.progressModal.setAttribute('aria-hidden', 'true');
      }

      function setModalFeedback(el, msg, isError = false) {
        el.textContent = msg;
        el.classList.toggle('error', isError);
      }

      async function copyBackupToClipboard() {
        const str = buildBackupJsonString();
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(str);
          } else {
            throw new Error('fallback');
          }
          setModalFeedback(dom.modalFeedback, 'Đã sao chép mã sao lưu tiến độ! Dán gửi qua Zalo sang thiết bị khác.');
        } catch (_) {
          const ta = document.createElement('textarea');
          ta.value = str;
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          try {
            document.execCommand('copy');
            setModalFeedback(dom.modalFeedback, 'Đã sao chép mã sao lưu! Bạn có thể gửi qua Zalo sang thiết bị khác.');
          } catch (__) {
            setModalFeedback(dom.modalFeedback, 'Không thể tự động sao chép vào khay nhớ tạm.', true);
          }
          document.body.removeChild(ta);
        }
      }

      function downloadBackupFile() {
        const str = buildBackupJsonString();
        const blob = new Blob([str], { type: 'application/json;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
        a.href = url;
        a.download = `moyun-hsk30-backup-${dateTag}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        setModalFeedback(dom.modalFeedback, 'Đã tải xuống file sao lưu .json.');
      }

      // ============================================================
      // SCREEN 4: HSK TYPING PRACTICE ENGINE (⌨ 打字 · LUYỆN GÕ PHÍM)
      // ============================================================
      const TypingEngine = (() => {
        function clearTimers() {
          if (state.typingPeekTimer) {
            clearTimeout(state.typingPeekTimer);
            state.typingPeekTimer = null;
          }
          if (state.typingAutoNextTimer) {
            clearTimeout(state.typingAutoNextTimer);
            state.typingAutoNextTimer = null;
          }
        }

        function renderCloze(word, sentence, exVi, revealed = false) {
          if (!dom.typingContextBox || !dom.typingContextZh || !dom.typingContextVi) return;
          const cleanSent = String(sentence || '').trim();
          if (!cleanSent || !cleanSent.includes(word)) {
            dom.typingContextBox.classList.add('hidden');
            return;
          }
          dom.typingContextBox.classList.remove('hidden');
          dom.typingContextZh.innerHTML = '';

          const parts = cleanSent.split(word);
          const charLen = Array.from(word).length;
          parts.forEach((seg, idx) => {
            if (seg) dom.typingContextZh.appendChild(document.createTextNode(seg));
            if (idx < parts.length - 1) {
              const span = document.createElement('span');
              if (revealed) {
                span.className = 'typing-context-filled';
                span.textContent = word;
              } else {
                span.className = 'typing-context-blank';
                span.textContent = '____'.slice(0, Math.max(2, Math.min(4, charLen * 2)));
              }
              dom.typingContextZh.appendChild(span);
            }
          });
          dom.typingContextVi.textContent = exVi || '';
        }

        function renderCurrentWord() {
          clearTimers();
          stopTts();
          const item = state.typingQueue[state.typingIdx];
          if (!item) {
            showSummary();
            return;
          }

          state.typingLocked = false;
          state.typingAwaitingNext = false;
          state.typingIsComposing = false;

          const chars = Array.from(item.word);
          if (dom.typingProgressPill) {
            dom.typingProgressPill.textContent = `${state.typingIdx + 1} / ${state.typingQueue.length}`;
          }
          if (dom.typingHskBadge) {
            dom.typingHskBadge.textContent = `HSK ${item.level || 1}`;
            dom.typingHskBadge.className = `hsk-badge lv-${item.level || 1}`;
          }
          if (dom.typingSlotsBadge) {
            dom.typingSlotsBadge.textContent = `${chars.map(() => '□').join(' ')} · ${chars.length} chữ`;
          }

          const staticRec = state.staticDataMap.get(item.word);
          const viMeaning = item.vi || getWordViMeaning(item.word) || (staticRec ? staticRec.vi : '') || item.en || '';
          if (dom.typingMeaningVi) {
            dom.typingMeaningVi.textContent = viMeaning || 'Nhập từ Hán tương ứng';
          }

          // Hide Hanzi, Pinyin, and TTS button until hint / peek / correct
          if (dom.typingRevealedHanzi) {
            dom.typingRevealedHanzi.textContent = '';
            dom.typingRevealedHanzi.classList.add('hidden');
            dom.typingRevealedHanzi.classList.remove('peek-mode');
          }
          if (dom.typingRevealedPy) {
            dom.typingRevealedPy.textContent = '';
            dom.typingRevealedPy.classList.add('hidden');
          }
          if (dom.btnTypingTts) {
            dom.btnTypingTts.classList.add('hidden');
          }

          const pickedTypeEx = pickRandomWordExample(item.word, item.ex || '', item.exVi || '');
          state.typingCurrentEx = {
            word: item.word,
            sentence: pickedTypeEx.sentence || item.ex || '',
            vi: pickedTypeEx.vi || item.exVi || '',
          };
          renderCloze(item.word, state.typingCurrentEx.sentence, state.typingCurrentEx.vi, false);

          if (dom.typingFeedback) {
            if (dom.btnTypingSkip) dom.btnTypingSkip.classList.toggle('hidden', DuelEngine.isPlaying());
          dom.typingFeedback.textContent = '';
            dom.typingFeedback.className = 'typing-feedback';
          }
          if (dom.typingHanziInput) {
            dom.typingHanziInput.value = '';
            dom.typingHanziInput.disabled = false;
            dom.typingHanziInput.classList.remove('correct', 'wrong');
            setTimeout(() => {
              if (dom.screenTyping && !dom.screenTyping.classList.contains('hidden')) {
                try { dom.typingHanziInput.focus({ preventScroll: true }); } catch (_) { dom.typingHanziInput.focus(); }
              }
            }, 60);
          }

          MotionSystem.triggerMaskedReveal([dom.typingMeaningVi, dom.typingContextBox]);
        }

        function advanceNext() {
          clearTimers();
          if (state.typingIdx < state.typingQueue.length - 1) {
            state.typingIdx += 1;
            renderCurrentWord();
          } else {
            showSummary();
          }
        }

        function checkAnswer() {
          if (state.typingAwaitingNext) {
            advanceNext();
            return;
          }
          if (state.typingLocked || state.typingIsComposing) return;
          const item = state.typingQueue[state.typingIdx];
          if (!item || !dom.typingHanziInput) return;

          const typed = dom.typingHanziInput.value.replace(/\s+/g, '').trim();
          if (!typed) {
            dom.typingHanziInput.focus();
            return;
          }

          state.typingAttempts += 1;

          if (typed === item.word) {
            state.typingLocked = true;
            state.typingAwaitingNext = true;
            state.typingCorrect += 1;
            state.typingCompletedWords.push(item);
            if (window.MoyunV51 && window.MoyunV51.trackQuest) window.MoyunV51.trackQuest('typingDone', 1);
            incrementWordPracticeCount(item.word, item.level);

            SoundFX.playWordSuccess();
            if (window.StudyBuddy && window.StudyBuddy.onWordCorrect) {
              window.StudyBuddy.onWordCorrect(item && item.word, { delayVoiceMs: 700 });
            }
            dom.typingHanziInput.classList.remove('wrong');
            dom.typingHanziInput.classList.add('correct');

            if (dom.typingRevealedHanzi) {
              dom.typingRevealedHanzi.textContent = item.word;
              dom.typingRevealedHanzi.classList.remove('hidden', 'peek-mode');
            }
            if (dom.typingRevealedPy) {
              dom.typingRevealedPy.textContent = item.pinyin || getFallbackPinyin(item.word);
              dom.typingRevealedPy.classList.remove('hidden');
            }
            if (dom.btnTypingTts) {
              dom.btnTypingTts.classList.remove('hidden');
            }

            const curEx =
              state.typingCurrentEx && state.typingCurrentEx.word === item.word
                ? state.typingCurrentEx
                : pickRandomWordExample(item.word, item.ex || '', item.exVi || '');
            renderCloze(item.word, curEx.sentence || '', curEx.vi || '', true);

            if (dom.typingFeedback) {
              dom.typingFeedback.textContent = '✓ 正解 · Chính xác! (+1 lượt luyện)';
              dom.typingFeedback.className = 'typing-feedback ok';
            }

            if (DuelEngine.isPlaying()) {
              const mistakes = Math.max(0, state.typingAttempts - state.typingCorrect);
              const acc = state.typingAttempts > 0 ? Math.min(100, Math.round((state.typingCorrect / state.typingAttempts) * 100)) : 100;
              DuelEngine.recordWordDone(state.typingIdx + 1, mistakes, acc);
            }

            // Auto-TTS right inside the user submit event stack for iOS/Android compatibility
            speakChinese(item.word, dom.btnTypingTts, { silentFail: true });

            state.typingAutoNextTimer = setTimeout(() => {
              advanceNext();
            }, 720);
          } else {
            SoundFX.playMistake();
            if (window.StudyBuddy && window.StudyBuddy.onMistake) window.StudyBuddy.onMistake();
            dom.typingHanziInput.classList.remove('wrong');
            void dom.typingHanziInput.offsetWidth;
            dom.typingHanziInput.classList.add('wrong');
            if (dom.typingFeedback) {
              dom.typingFeedback.textContent = 'Chưa đúng, thử lại nhé';
              dom.typingFeedback.className = 'typing-feedback err';
            }
            if (DuelEngine.isPlaying()) {
              const mistakes = Math.max(0, state.typingAttempts - state.typingCorrect);
              const acc = state.typingAttempts > 0 ? Math.min(100, Math.round((state.typingCorrect / state.typingAttempts) * 100)) : 100;
              DuelEngine.recordMistake(mistakes, acc);
            } else {
              recordWordMistake(item, `typing|${state.typingIdx}|${item.word}`);
            }
            dom.typingHanziInput.focus();
            dom.typingHanziInput.select();
          }
        }

        function showPinyinHint() {
          const item = state.typingQueue[state.typingIdx];
          if (!item || !dom.typingRevealedPy) return;
          dom.typingRevealedPy.textContent = item.pinyin || getFallbackPinyin(item.word);
          dom.typingRevealedPy.classList.remove('hidden');
          if (dom.typingHanziInput) dom.typingHanziInput.focus();
        }

        function peekHanzi() {
          if (state.typingLocked) return;
          const item = state.typingQueue[state.typingIdx];
          if (!item || !dom.typingRevealedHanzi) return;
          if (state.typingPeekTimer) clearTimeout(state.typingPeekTimer);
          dom.typingRevealedHanzi.textContent = item.word;
          dom.typingRevealedHanzi.classList.remove('hidden');
          dom.typingRevealedHanzi.classList.add('peek-mode');
          state.typingPeekTimer = setTimeout(() => {
            state.typingPeekTimer = null;
            if (!state.typingLocked && dom.typingRevealedHanzi) {
              dom.typingRevealedHanzi.classList.add('hidden');
              dom.typingRevealedHanzi.classList.remove('peek-mode');
            }
          }, 1800);
          if (dom.typingHanziInput) dom.typingHanziInput.focus();
        }

        function skipWord() {
          if (DuelEngine.isPlaying()) return;
          if (state.typingLocked) {
            advanceNext();
            return;
          }
          const item = state.typingQueue[state.typingIdx];
          if (dom.typingFeedback && item) {
            dom.typingFeedback.textContent = `Đã bỏ qua「${item.word}」(không cộng lượt luyện)`;
            dom.typingFeedback.className = 'typing-feedback';
          }
          if (DuelEngine.isPlaying()) {
            state.typingAttempts += 1;
            const mistakes = Math.max(0, state.typingAttempts - state.typingCorrect);
            const acc = state.typingAttempts > 0 ? Math.min(100, Math.round((state.typingCorrect / state.typingAttempts) * 100)) : 0;
            DuelEngine.recordWordDone(state.typingIdx + 1, mistakes, acc);
          }
          clearTimers();
          state.typingAutoNextTimer = setTimeout(() => {
            advanceNext();
          }, 360);
        }

        function showSummary() {
          clearTimers();
          if (dom.typingStageShell) dom.typingStageShell.classList.add('hidden');
          if (dom.typingSummaryCard) dom.typingSummaryCard.classList.remove('hidden');

          const acc = state.typingAttempts > 0
            ? Math.min(100, Math.round((state.typingCorrect / state.typingAttempts) * 100))
            : 100;
          if (dom.typingSummaryCount) dom.typingSummaryCount.textContent = String(state.typingCompletedWords.length);
          if (dom.typingSummaryAcc) dom.typingSummaryAcc.textContent = `${acc}%`;

          const src = state.practiceSource || {};
          const stageClearedNow =
            src.sourceMode === 'roadmap' &&
            src.roadmapStageIdx !== null &&
            src.roadmapStageIdx !== undefined &&
            RoadmapEngine.isStageCleared(src.roadmapLevel || state.roadmapLevel, src.roadmapStageIdx);

          if (dom.typingSummarySeal) {
            dom.typingSummarySeal.textContent = stageClearedNow ? '通关' : '成';
          }

          if (dom.typingSummaryWordList) {
            dom.typingSummaryWordList.innerHTML = '';
            state.typingQueue.forEach((it) => {
              const chip = document.createElement('button');
              chip.type = 'button';
              chip.className = 'summary-word-chip';
              chip.title = `Nghe phát âm ${it.word}`;
              chip.innerHTML = `<span class="zh-main">${it.word}</span><span class="vi-sub">${it.pinyin || ''}</span>`;
              chip.addEventListener('click', () => speakChinese(it.word, chip));
              dom.typingSummaryWordList.appendChild(chip);
            });
          }
          SoundFX.playWordSuccess();
          if (DuelEngine.isPlaying()) {
            const mistakes = Math.max(0, state.typingAttempts - state.typingCorrect);
            DuelEngine.recordMatchFinished(state.typingQueue.length, mistakes, acc);
          }
        }

        function exitToRoadmap(goOverview = false) {
          clearTimers();
          stopTts();
          if (state.practiceSource && state.practiceSource.sourceMode === 'duel') {
            DuelEngine.leaveRoom(true);
            return;
          }
          const src = state.practiceSource || { sourceMode: 'roadmap', roadmapLevel: state.roadmapLevel, roadmapStageIdx: null };
          state.roadmapLevel = src.roadmapLevel || state.roadmapLevel || 1;
          state.roadmapStageIdx = goOverview
            ? null
            : src.roadmapStageIdx !== undefined && src.roadmapStageIdx !== null
            ? src.roadmapStageIdx
            : null;

          const newlyCleared =
            !goOverview &&
            state.roadmapStageIdx !== null &&
            !src.wasStageClearedBefore &&
            RoadmapEngine.isStageCleared(state.roadmapLevel, state.roadmapStageIdx);

          MotionSystem.transitionScreens(dom.screenTyping, dom.screenSetup, () => {
            dom.screenTyping.classList.add('hidden');
            dom.screenPractice.classList.add('hidden');
            dom.screenMap.classList.add('hidden');
            dom.screenSetup.classList.remove('hidden');
            if (state.mode !== 'roadmap') setMode('roadmap', false);
            mountMiniPlayerToActiveScreen();
            window.scrollTo({ top: 0, behavior: 'auto' });
            RoadmapEngine.refresh(newlyCleared);
            requestAnimationFrame(() => {
              MotionSystem.updateModePill(true);
              if (state.roadmapStageIdx === null) MotionSystem.updateRoadmapHskPill(true);
            });
          });
        }

        function start(queue, options = {}) {
          if (!queue || queue.length === 0) return;
          clearTimers();
          closeWordPopover();
          stopTts();

          const isDuel = options.sourceMode === 'duel';
          if (!isDuel && dom.duelLiveBar) {
            dom.duelLiveBar.classList.add('hidden');
          }

          practiceSessionGen += 1;
          state.typingQueue = !isDuel && queue.length > 1 ? shuffleWordsRandomly(queue) : queue;
          if (UserProfile.recordRecent) {
            UserProfile.recordRecent(isDuel ? `Đấu gõ 1v1 · ${options.title || 'HSK'}` : `Gõ phím · ${options.title || 'HSK ' + (options.roadmapLevel || 1)}`);
          }
          state.typingIdx = 0;
          state.typingCorrect = 0;
          state.typingAttempts = 0;
          state.typingCompletedWords = [];
          state.practiceSource = {
            sourceMode: options.sourceMode || 'roadmap',
            roadmapLevel: options.roadmapLevel || state.roadmapLevel || 1,
            roadmapStageIdx: options.roadmapStageIdx !== undefined ? options.roadmapStageIdx : null,
            wasStageClearedBefore: Boolean(options.wasStageClearedBefore),
          };

          if (dom.btnTypingBack) {
            const lbl = dom.btnTypingBack.querySelector('.bi-nowrap');
            if (lbl) {
              lbl.innerHTML = '';
              lbl.appendChild(
                makeBilingualFragment(isDuel ? '退出对决' : '返回关卡', isDuel ? 'Rời phòng' : 'Quay lại ải')
              );
            }
          }
          if (dom.typingTitleDisplay) dom.typingTitleDisplay.textContent = options.title || `HSK ${state.roadmapLevel}`;
          if (dom.typingSummaryCard) dom.typingSummaryCard.classList.add('hidden');
          if (dom.typingStageShell) dom.typingStageShell.classList.remove('hidden');

          const fromEl = options.fromEl || dom.screenSetup;
          MotionSystem.transitionScreens(fromEl, dom.screenTyping, () => {
            dom.screenSetup.classList.add('hidden');
            dom.screenMap.classList.add('hidden');
            dom.screenPractice.classList.add('hidden');
            dom.screenTyping.classList.remove('hidden');
            mountMiniPlayerToActiveScreen();
            window.scrollTo({ top: 0, behavior: 'auto' });
            renderCurrentWord();
          });
        }

        function initEvents() {
          if (dom.btnTypingBack) {
            dom.btnTypingBack.addEventListener('click', () => exitToRoadmap(false));
          }
          if (dom.btnTypingSummaryBack) {
            dom.btnTypingSummaryBack.addEventListener('click', () => exitToRoadmap(false));
          }
          if (dom.btnTypingSummaryOverview) {
            dom.btnTypingSummaryOverview.addEventListener('click', () => exitToRoadmap(true));
          }
          if (dom.btnTypingCheck) {
            dom.btnTypingCheck.addEventListener('click', checkAnswer);
          }
          if (dom.btnTypingHintPy) {
            dom.btnTypingHintPy.addEventListener('click', showPinyinHint);
          }
          if (dom.btnTypingPeek) {
            dom.btnTypingPeek.addEventListener('click', peekHanzi);
          }
          if (dom.btnTypingSkip) {
            dom.btnTypingSkip.addEventListener('click', skipWord);
          }
          if (dom.btnTypingTts) {
            dom.btnTypingTts.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const item = state.typingQueue[state.typingIdx];
              if (item) speakChinese(item.word, dom.btnTypingTts);
            });
          }
          if (dom.typingHanziInput) {
            dom.typingHanziInput.addEventListener('compositionstart', () => {
              state.typingIsComposing = true;
            });
            dom.typingHanziInput.addEventListener('compositionend', () => {
              state.typingIsComposing = false;
            });
            dom.typingHanziInput.addEventListener('keydown', (e) => {
              // Strictly ignore Enter while Chinese IME candidate list is open
              if (e.isComposing || state.typingIsComposing || e.keyCode === 229) return;
              if (e.key === 'Enter') {
                e.preventDefault();
                checkAnswer();
              }
            });
          }
        }

        return { start, initEvents, exitToRoadmap };
      })();

      // ============================================================
      // NAVIGATION & EVENT BINDING
      // ============================================================
      function handleAnalyzeSubmit(e) {
        e.preventDefault();
        dom.setupError.classList.add('hidden');
        hideLrcDropdown();

        if (state.mode === 'article' && window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
          window.MoyunAccount.openUpgradeModal('Chế độ 文章 Phân tích Văn bản');
          return;
        }

        if (state.selectedLevels.size === 0) {
          dom.setupError.innerHTML = '';
          dom.setupError.appendChild(makeBilingualFragment('请至少选择一个 HSK 等级', 'Vui lòng chọn ít nhất 1 cấp độ HSK 3.0.'));
          dom.setupError.classList.remove('hidden');
          return;
        }

        let title = dom.contentTitleInput.value.trim();
        let text = dom.contentInput.value;

        if (!HANZI_REGEX.test(text)) {
          dom.setupError.innerHTML = '';
          dom.setupError.appendChild(makeBilingualFragment('请输入含汉字的内容', 'Vui lòng nhập lời bài hát hoặc văn bản có chứa chữ Hán.'));
          dom.setupError.classList.remove('hidden');
          dom.contentInput.focus();
          return;
        }

        if (dom.optT2s.checked) {
          title = convertT2S(title);
          text = convertT2S(text);
          dom.contentTitleInput.value = title;
          dom.contentInput.value = text;
          updateContentCounter();
        }

        state.currentTitle = title || (state.mode === 'article' ? '无题文章' : '无题歌曲');

        const { analyzedLines, extractedWords } = analyzeDocument(text, state.selectedLevels);
        state.analyzedLines = analyzedLines;
        state.extractedWords = extractedWords;

        // Default to Lookup mode (查词 Xem nghĩa) whenever entering Screen 2 fresh
        setMapInteractMode('lookup');

        // Item 6: Default to 0 selected words (已选 0 词) — user chooses via 全选 / 全选未练 / individual pick
        state.selectedWords.clear();

        MotionSystem.transitionScreens(dom.screenSetup, dom.screenMap, () => {
          dom.screenSetup.classList.add('hidden');
          dom.screenPractice.classList.add('hidden');
          if (dom.screenTyping) dom.screenTyping.classList.add('hidden');
          dom.screenMap.classList.remove('hidden');
          mountMiniPlayerToActiveScreen();
          window.scrollTo({ top: 0, behavior: 'auto' });
          renderTextMap();
        });
        prefetchMissingViMeanings(Array.from(extractedWords.keys()));
      }

      function returnToMapFromPractice() {
        cancelActiveWriters();
        stopTts();

        const src = state.practiceSource || { sourceMode: 'lyrics', roadmapStageIdx: null };
        if (src.sourceMode === 'duel') {
          DuelEngine.leaveRoom(true);
          return;
        }
        if (src.sourceMode === 'radicals') {
          MotionSystem.transitionScreens(dom.screenPractice, dom.screenSetup, () => {
            dom.screenPractice.classList.add('hidden');
            if (dom.screenTyping) dom.screenTyping.classList.add('hidden');
            dom.screenMap.classList.add('hidden');
            dom.screenSetup.classList.remove('hidden');
            if (state.mode !== 'radicals') {
              setMode('radicals', false);
            } else {
              RadicalsEngine.onEnterMode();
            }
            mountMiniPlayerToActiveScreen();
            window.scrollTo({ top: 0, behavior: 'auto' });
          });
          return;
        }
        if (src.sourceMode === 'starred') {
          MotionSystem.transitionScreens(dom.screenPractice, dom.screenSetup, () => {
            dom.screenPractice.classList.add('hidden');
            if (dom.screenTyping) dom.screenTyping.classList.add('hidden');
            dom.screenMap.classList.add('hidden');
            dom.screenSetup.classList.remove('hidden');
            if (state.mode !== 'starred') {
              setMode('starred', false);
            } else {
              StarredEngine.render();
            }
            mountMiniPlayerToActiveScreen();
            window.scrollTo({ top: 0, behavior: 'auto' });
            MotionSystem.observeRevealBoxes(dom.starredPanel);
            requestAnimationFrame(() => MotionSystem.updateModePill(true));
          });
          return;
        }
        if (src.sourceMode === 'roadmap') {
          state.roadmapLevel = src.roadmapLevel || state.roadmapLevel || 1;
          state.roadmapStageIdx =
            src.roadmapStageIdx !== undefined && src.roadmapStageIdx !== null ? src.roadmapStageIdx : null;
          const newlyCleared =
            state.roadmapStageIdx !== null &&
            !src.wasStageClearedBefore &&
            RoadmapEngine.isStageCleared(state.roadmapLevel, state.roadmapStageIdx);

          MotionSystem.transitionScreens(dom.screenPractice, dom.screenSetup, () => {
            dom.screenPractice.classList.add('hidden');
            if (dom.screenTyping) dom.screenTyping.classList.add('hidden');
            dom.screenMap.classList.add('hidden');
            dom.screenSetup.classList.remove('hidden');
            if (state.mode !== 'roadmap') {
              setMode('roadmap', false);
            }
            mountMiniPlayerToActiveScreen();
            window.scrollTo({ top: 0, behavior: 'auto' });
            RoadmapEngine.refresh(newlyCleared);
            requestAnimationFrame(() => {
              MotionSystem.updateModePill(true);
              if (state.roadmapStageIdx === null) MotionSystem.updateRoadmapHskPill(true);
            });
          });
          return;
        }

        MotionSystem.transitionScreens(dom.screenPractice, dom.screenMap, () => {
          dom.screenPractice.classList.add('hidden');
          if (dom.screenTyping) dom.screenTyping.classList.add('hidden');
          dom.screenMap.classList.remove('hidden');
          mountMiniPlayerToActiveScreen();
          window.scrollTo({ top: 0, behavior: 'auto' });
          renderTextMap();
        });
      }

      function returnToSetup() {
        cancelActiveWriters();
        closeWordPopover();
        stopTts();
        const fromScreen = !dom.screenPractice.classList.contains('hidden')
          ? dom.screenPractice
          : dom.screenTyping && !dom.screenTyping.classList.contains('hidden')
          ? dom.screenTyping
          : dom.screenMap;
        MotionSystem.transitionScreens(fromScreen, dom.screenSetup, () => {
          dom.screenMap.classList.add('hidden');
          dom.screenPractice.classList.add('hidden');
          if (dom.screenTyping) dom.screenTyping.classList.add('hidden');
          dom.screenSetup.classList.remove('hidden');
          mountMiniPlayerToActiveScreen();
          window.scrollTo({ top: 0, behavior: 'auto' });
          if (state.mode === 'roadmap') {
            RoadmapEngine.refresh(false);
          } else if (state.mode === 'radicals') {
            RadicalsEngine.onEnterMode();
            MotionSystem.observeRevealBoxes(dom.radicalsPanel);
          } else if (state.mode === 'starred') {
            StarredEngine.onEnterMode();
            MotionSystem.observeRevealBoxes(dom.starredPanel);
          }
        });
      }

      function bindEvents() {
        // 3-Mode switcher (Song / Article / Roadmap — keeps music playing, 60fps Silk GPU crossfade)
        dom.btnModeSong.addEventListener('click', () => setMode('song', true));
        dom.btnModeArticle.addEventListener('click', () => setMode('article', true));
        if (dom.btnModeRoadmap) {
          dom.btnModeRoadmap.addEventListener('click', () => setMode('roadmap', false));
        }
        if (dom.btnModeRadicals) {
          dom.btnModeRadicals.addEventListener('click', () => setMode('radicals', false));
        }
        if (dom.btnModeStarred) {
          dom.btnModeStarred.addEventListener('click', () => setMode('starred', false));
        }
        if (dom.btnModeDev) {
          dom.btnModeDev.addEventListener('click', () => setMode('dev', false));
        }
        RoadmapEngine.initEvents();
        TypingEngine.initEvents();
        DuelEngine.initEvents();
        LiveLeaderboard.init();
        SpokenGuide.init();
        RadicalsEngine.init();
        StarredEngine.init();
        PracticeInputMode.init();

        // Live content counter
        dom.contentInput.addEventListener('input', updateContentCounter);

        // LRCLIB search
        dom.btnLrcSearch.addEventListener('click', searchLrclib);
        dom.lrcSearchInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            searchLrclib();
          } else if (e.key === 'Escape') {
            hideLrcDropdown();
          }
        });
        document.addEventListener('click', (e) => {
          if (!dom.lrcDropdown.contains(e.target) && e.target !== dom.lrcSearchInput && !dom.btnLrcSearch.contains(e.target)) {
            hideLrcDropdown();
          }
        });

        // HSK Level toggles (HSK 2 & HSK 3 gated for PRO/ADMIN)
        dom.hskToggleBtns.forEach((btn) => {
          btn.addEventListener('click', () => {
            const lv = Number(btn.dataset.level);
            if (lv >= 2 && window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
              window.MoyunAccount.openUpgradeModal(`Bộ từ vựng HSK ${lv}`);
              return;
            }
            if (state.selectedLevels.has(lv)) {
              if (state.selectedLevels.size === 1) return;
              state.selectedLevels.delete(lv);
              btn.classList.remove('active');
              btn.setAttribute('aria-pressed', 'false');
            } else {
              state.selectedLevels.add(lv);
              btn.classList.add('active');
              btn.setAttribute('aria-pressed', 'true');
            }
          });
        });

        // Multi-file MP3 Playlist controls
        dom.btnPickAudio.addEventListener('click', () => dom.audioFileInput.click());
        dom.audioFileInput.addEventListener('change', (e) => addAudioFiles(e.target.files));
        dom.btnClearPlaylist.addEventListener('click', clearEntirePlaylist);

        dom.btnAudioPrev.addEventListener('click', () => playAdjacentTrack(-1));
        dom.btnAudioNext.addEventListener('click', () => playAdjacentTrack(1));
        dom.btnAudioToggle.addEventListener('click', () => {
          if (state.playlist.length === 0) return;
          if (state.currentTrackIdx < 0) loadTrackAt(0, true);
          else if (dom.songAudio.paused) {
            pauseYouTubeIfPlaying();
            dom.songAudio.play().catch(() => {});
          } else {
            dom.songAudio.pause();
          }
        });

        dom.songAudio.addEventListener('play', () => {
          pauseYouTubeIfPlaying();
          updatePlayButtonIcon();
        });
        dom.songAudio.addEventListener('pause', updatePlayButtonIcon);
        dom.songAudio.addEventListener('timeupdate', updateAudioTimeDisplay);
        dom.songAudio.addEventListener('loadedmetadata', updateAudioTimeDisplay);
        dom.songAudio.addEventListener('ended', () => {
          if (window.MoyunV51 && window.MoyunV51.trackQuest) window.MoyunV51.trackQuest('lrcCompleted', 1);
          if (state.loopMode === 'list' && state.playlist.length > 0) {
            playAdjacentTrack(1);
          } else {
            updatePlayButtonIcon();
          }
        });

        dom.btnAudioSpeed.addEventListener('click', () => {
          const isSlow = Math.abs(dom.songAudio.playbackRate - 0.75) < 0.05;
          dom.songAudio.playbackRate = isSlow ? 1 : 0.75;
          dom.btnAudioSpeed.textContent = isSlow ? '1x' : '0.75x';
          dom.btnAudioSpeed.classList.toggle('active', !isSlow);
        });

        dom.btnAudioLoop.addEventListener('click', () => {
          state.loopMode = state.loopMode === 'list' ? 'single' : 'list';
          updateLoopModeUI();
        });

        // Unified SoundCloud & YouTube controls + Favorites/Recent Library
        dom.btnLoadYt.addEventListener('click', () => loadMediaFromInput());
        dom.ytUrlInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            loadMediaFromInput();
          }
        });

        if (dom.btnMusicLibToggle) {
          dom.btnMusicLibToggle.addEventListener('click', () => MusicLibrary.toggleDrawer());
        }
        dom.musicLibTabs.forEach((tab) => {
          tab.addEventListener('click', () => MusicLibrary.setTab(tab.dataset.musicTab));
        });

        if (dom.btnDockExpand) {
          dom.btnDockExpand.addEventListener('click', () => {
            if (dom.ytDock.classList.contains('collapsed')) {
              setDockCollapsed(false);
            }
          });
        }

        if (dom.btnDockFav) {
          dom.btnDockFav.addEventListener('click', () => {
            if (!state.activeMediaUrl) return;
            MusicLibrary.toggleFav(state.activeMediaUrl);
            syncDockFavButton();
          });
        }

        dom.btnYtCollapse.addEventListener('click', () => {
          const nextCollapsed = !dom.ytDock.classList.contains('collapsed');
          setDockCollapsed(nextCollapsed);
        });

        dom.btnYtClose.addEventListener('click', closeYouTubeDock);

        // Screen 1 -> Screen 2
        dom.setupForm.addEventListener('submit', handleAnalyzeSubmit);

        // Screen 2 controls
        dom.btnBackSetup.addEventListener('click', returnToSetup);

        // Lookup (查词) vs Quick-Select (快选) toggle
        dom.btnMapModeLookup.addEventListener('click', () => setMapInteractMode('lookup'));
        dom.btnMapModeQuick.addEventListener('click', () => setMapInteractMode('quick'));

        // Pinyin toggle (Both Song & Article Modes) + Translation toggle (Article Mode Only), persisted in localStorage
        dom.btnToggleArticlePinyin.addEventListener('click', () => {
          state.articlePrefs.showPinyin = !state.articlePrefs.showPinyin;
          persistArticlePrefs();
          syncArticleViewControls(false);
        });
        dom.btnToggleArticleTrans.addEventListener('click', () => {
          state.articlePrefs.showTrans = !state.articlePrefs.showTrans;
          persistArticlePrefs();
          syncArticleViewControls(true);
        });

        // Desktop-only paragraph hover sync between Chinese Article & Vietnamese Translation Box
        dom.mapReadingLayout.addEventListener(
          'pointerover',
          (e) => {
            if (state.mode !== 'article' || !MotionSystem.isDesktopRichMotion() || e.pointerType !== 'mouse') return;
            const para = e.target && e.target.closest ? e.target.closest('[data-para-index]') : null;
            if (para) {
              const fromSource = e.target.closest('#text-map-container') ? 'text' : 'trans';
              setSyncedParaHighlight(para.dataset.paraIndex, fromSource);
            }
          },
          { passive: true }
        );
        dom.mapReadingLayout.addEventListener(
          'pointerleave',
          () => {
            setSyncedParaHighlight(null);
          },
          { passive: true }
        );

        // 全选: Select EVERY HSK 1-3 word in document (including already practiced)
        if (dom.btnSelectAll) {
          dom.btnSelectAll.addEventListener('click', () => {
            state.selectedWords.clear();
            state.extractedWords.forEach((_, w) => {
              state.selectedWords.add(w);
            });
            syncMapTokenStyles();
          });
        }

        // 全选未练: Select all words currently at 0 practice rounds
        dom.btnSelectUnmastered.addEventListener('click', () => {
          state.selectedWords.clear();
          state.extractedWords.forEach((_, w) => {
            if (getWordPracticeCount(w) === 0) state.selectedWords.add(w);
          });
          syncMapTokenStyles();
        });
        dom.btnDeselectAll.addEventListener('click', () => {
          state.selectedWords.clear();
          syncMapTokenStyles();
        });
        dom.btnStartWriting.addEventListener('click', startWritingSession);
        if (dom.btnStartWritingMobile) {
          dom.btnStartWritingMobile.addEventListener('click', startWritingSession);
        }

        // Popover controls (Read-Only Practice Count + context-aware action toggle)
        dom.popoverBackdrop.addEventListener('click', closeWordPopover);
        dom.btnPopClose.addEventListener('click', closeWordPopover);
        dom.btnPopTts.addEventListener('click', (ev) => {
          ev.stopPropagation();
          if (state.activePopoverWord) speakChinese(state.activePopoverWord, dom.btnPopTts);
        });

        dom.btnPopToggle.addEventListener('click', () => {
          const w = state.activePopoverWord;
          if (!w) return;
          if (state.popoverOrigin === 'roadmap-search') {
            const entry = getWordEntryForPopover(w);
            closeWordPopover();
            if (entry) {
              const lv = entry.level || state.roadmapLevel;
              const sIdx = RoadmapEngine.findWordStageIdx ? RoadmapEngine.findWordStageIdx(entry.word, lv) : null;
              RoadmapEngine.launchPracticeFromRoadmap(
                [entry],
                `HSK ${lv} · ${entry.word}`,
                null,
                { roadmapLevel: lv, typingStageIdx: sIdx }
              );
            }
            return;
          }
          if (state.popoverOrigin === 'roadmap-stage') {
            if (state.roadmapSelectedWords.has(w)) state.roadmapSelectedWords.delete(w);
            else state.roadmapSelectedWords.add(w);
            updatePopoverActionButtons(w);
            RoadmapEngine.renderStageDetail(false, false);
            return;
          }
          if (state.selectedWords.has(w)) state.selectedWords.delete(w);
          else state.selectedWords.add(w);
          updatePopoverActionButtons(w);
          syncMapTokenStyles();
        });

        // Screen 3 controls
        dom.btnBackMap.addEventListener('click', returnToMapFromPractice);
        dom.btnSummaryBackMap.addEventListener('click', returnToMapFromPractice);
        dom.btnSummaryNew.addEventListener('click', returnToSetup);

        dom.btnPracticeTts.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const item = state.practiceQueue[state.wordIdx];
          if (item) speakChinese(item.word, dom.btnPracticeTts);
        });

        dom.btnDemoStroke.addEventListener('click', runStrokeDemoOnActiveChar);

        dom.btnStage3Hint.addEventListener('click', () => {
          const item = state.practiceQueue[state.wordIdx];
          if (!item || state.stage !== 3) return;
          state.stage3HintShown = true;
          dom.promptPinyin.textContent = item.pinyin;
          dom.promptPinyinRow.style.display = 'inline-flex';
          dom.btnStage3Hint.classList.add('hidden');
          MotionSystem.triggerMaskedReveal([dom.promptPinyinRow]);
        });

        dom.btnResetChar.addEventListener('click', () => {
          const idx = state.charIdx;
          const writer = state.activeWriters[idx];
          const handLayer = state.activeHandLayers[idx];
          if (!writer) return;
          clearPeekTimer();
          if (typeof writer.cancelQuiz === 'function') writer.cancelQuiz();
          if (handLayer) handLayer.clear();
          activateCharacterQuiz(idx, 0);
        });

        dom.btnStage3Peek.addEventListener('click', peekCurrentCharacter);
        dom.btnStage3Skip.addEventListener('click', () => skipCurrentWord(false));

        // Shared ☆/★ star toggle on practice screen (all 5 modes)
        if (dom.btnPracticeStar) {
          dom.btnPracticeStar.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const item = state.practiceQueue[state.wordIdx];
            if (!item) return;
            toggleStarWord({
              word: item.word,
              pinyin: item.pinyin,
              meaning: item.vi || '',
              level: item.level,
            });
            StarredEngine.syncVisibleStarButtons(item.word);
          });
        }

        // Global Shui-Mo ink ripple at exact click/tap coordinate anywhere on the page
        document.addEventListener(
          'pointerdown',
          (e) => {
            if (e.button && e.button !== 0) return;
            MotionSystem.spawnClickInkRipple(e.clientX, e.clientY);
          },
          { passive: true }
        );

        // Responsive resize for both HanziWriter & dual-layer real hand canvas
        let resizeWriterTimer = null;
        const handlePracticeResize = () => {
          if (dom.screenPractice.classList.contains('hidden')) return;
          if (!dom.summaryCard.classList.contains('hidden')) return;
          clearTimeout(resizeWriterTimer);
          resizeWriterTimer = setTimeout(() => {
            const item = state.practiceQueue[state.wordIdx];
            if (!item) return;
            const chars = Array.from(item.word);
            const newSize = computeWriterBoxSize(chars.length);
            syncWriterStageLayout(chars.length, newSize);
            const newPad = Math.max(12, Math.round(newSize * 0.08));
            const nextDrawW = computeDrawingWidth(newSize);
            state.activeBoxEls.forEach((box, idx) => {
              box.style.width = `${newSize}px`;
              box.style.height = `${newSize}px`;
              const w = state.activeWriters[idx];
              if (w && typeof w.updateDimensions === 'function') {
                w.updateDimensions({ width: newSize, height: newSize, padding: newPad });
              }
              try {
                if (w && w._options) w._options.drawingWidth = nextDrawW;
                if (w && w._quiz && w._quiz._options) w._quiz._options.drawingWidth = nextDrawW;
              } catch (_) {}
              const hl = state.activeHandLayers[idx];
              if (hl) hl.resize(newSize);
            });
            MotionSystem.updateStagePill(state.stage, false);
          }, 180);
        };
        window.addEventListener('resize', handlePracticeResize);
        window.addEventListener('orientationchange', () => {
          handlePracticeResize();
          setTimeout(handlePracticeResize, 320);
        });

        // User Profile & Social Credits Modal
        if (dom.btnOpenProfile) dom.btnOpenProfile.addEventListener('click', UserProfile.openModal);
        if (dom.btnProfileClose) dom.btnProfileClose.addEventListener('click', UserProfile.closeModal);
        if (dom.profileModal) {
          dom.profileModal.addEventListener('click', (e) => {
            if (e.target === dom.profileModal) UserProfile.closeModal();
          });
        }
        if (dom.profileNameForm) {
          dom.profileNameForm.addEventListener('submit', UserProfile.saveNameFromInput);
        }
        if (dom.optT2s) {
          dom.optT2s.addEventListener('change', () => FavSongs.renderChips());
        }

        // Progress, Dictionary Refresh & Backup Modal
        dom.btnOpenProgress.addEventListener('click', openProgressModal);
        dom.btnProgressClose.addEventListener('click', closeProgressModal);
        dom.btnProgressDone.addEventListener('click', closeProgressModal);
        dom.progressModal.addEventListener('click', (e) => {
          if (e.target === dom.progressModal) closeProgressModal();
        });
        dom.btnRefreshDict.addEventListener('click', handleRefreshDictionary);

        dom.btnResetPrompt.addEventListener('click', () => dom.resetConfirmBox.classList.toggle('hidden'));
        dom.btnCancelReset.addEventListener('click', () => dom.resetConfirmBox.classList.add('hidden'));
        dom.btnConfirmReset.addEventListener('click', () => {
          state.practiceMap = {};
          persistPracticeProgress();
          dom.resetConfirmBox.classList.add('hidden');
          setModalFeedback(dom.modalFeedback, 'Đã xóa toàn bộ số lượt luyện của các từ.');
          if (!dom.screenMap.classList.contains('hidden')) syncMapTokenStyles();
          RoadmapEngine.refresh(false);
        });

        document.addEventListener('keydown', (e) => {

          const clickVisible = (el) => {
            if (el && !el.disabled && !el.classList.contains('hidden')) {
              el.click();
              return true;
            }
            return false;
          };

          if (e.key === 'Escape') {
            if (dom.rankupOverlay && !dom.rankupOverlay.classList.contains('hidden')) {
              e.preventDefault();
              ValorantRanks.dismissRankUp();
            } else if (dom.duelSummaryModal && dom.duelSummaryModal.classList.contains('open')) {
              e.preventDefault();
              clickVisible(dom.btnDuelExit);
            } else if (dom.spokenModal && dom.spokenModal.classList.contains('open')) {
              e.preventDefault();
              SpokenGuide.closeModal();
            } else if (dom.leaderboardModal && dom.leaderboardModal.classList.contains('open')) {
              e.preventDefault();
              LiveLeaderboard.closeModal();
            } else if (dom.duelModal && dom.duelModal.classList.contains('open')) {
              e.preventDefault();
              DuelEngine.closeLobbyModal(false);
            } else if (dom.profileModal && dom.profileModal.classList.contains('open')) {
              e.preventDefault();
              UserProfile.closeModal();
            } else if (dom.progressModal && dom.progressModal.classList.contains('open')) {
              e.preventDefault();
              closeProgressModal();
            } else if (dom.wordPopover && dom.wordPopover.classList.contains('open')) {
              e.preventDefault();
              closeWordPopover();
            } else if (dom.lrcDropdown && !dom.lrcDropdown.classList.contains('hidden')) {
              e.preventDefault();
              hideLrcDropdown();
            } else if (dom.screenPractice && !dom.screenPractice.classList.contains('hidden')) {
              e.preventDefault();
              returnToMapFromPractice();
            } else if (dom.screenTyping && !dom.screenTyping.classList.contains('hidden')) {
              e.preventDefault();
              clickVisible(dom.btnTypingBack);
            } else if (dom.screenMap && !dom.screenMap.classList.contains('hidden')) {
              e.preventDefault();
              clickVisible(dom.btnBackSetup);
            } else if (
              dom.screenSetup &&
              !dom.screenSetup.classList.contains('hidden') &&
              dom.roadmapDetailView &&
              !dom.roadmapDetailView.classList.contains('hidden')
            ) {
              e.preventDefault();
              clickVisible(dom.btnRoadmapBackStages);
            }
            return;
          }

          if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyR') {
            if (dom.wordPopover && dom.wordPopover.classList.contains('open') && clickVisible(dom.btnPopTts)) {
              e.preventDefault();
            } else if (dom.screenPractice && !dom.screenPractice.classList.contains('hidden') && clickVisible(dom.btnPracticeTts)) {
              e.preventDefault();
            } else if (dom.screenTyping && !dom.screenTyping.classList.contains('hidden') && clickVisible(dom.btnTypingTts)) {
              e.preventDefault();
            }
            return;
          }

          if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyH') {
            if (dom.screenPractice && !dom.screenPractice.classList.contains('hidden')) {
              if (dom.practiceTypingPane && !dom.practiceTypingPane.classList.contains('hidden')) {
                if (clickVisible(dom.btnPtypeHint)) e.preventDefault();
              } else if (clickVisible(dom.btnStage3Hint) || clickVisible(dom.btnDemoStroke)) {
                e.preventDefault();
              }
            } else if (dom.screenTyping && !dom.screenTyping.classList.contains('hidden')) {
              if (clickVisible(dom.btnTypingHintPy)) e.preventDefault();
            }
          }
        });

        window.addEventListener('beforeunload', () => {
          stopTts();
          DuelEngine.leaveRoom(false);
          LiveLeaderboard.cleanup();
          state.playlist.forEach((tr) => {
            if (tr.url) URL.revokeObjectURL(tr.url);
          });
        });
      }

      // ============================================================
      // BOOTSTRAP
      // ============================================================
      loadPersistedData();
      ValorantRanks.init();
      UserProfile.load();
      FavSongs.load();
      FavSongs.renderChips();
      MusicLibrary.load();
      MusicLibrary.render();
      initXuanPaperGrain();
      updateProgressUI();
      updateLoopModeUI();
      updateContentCounter();
      MotionSystem.init();
      window.__moyunBridge = {
        state,
        STORAGE_KEYS,
        isDev: () => Boolean(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev()),
        getSupabaseClient: () => getSharedSupabaseClient(),
        getLocalSnapshot: () => ({
          version: 1,
          updatedAt: new Date().toISOString(),
          isDevOwner: Boolean(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev()),
          userProfile: {
            name: String(state.userProfile.name || ''),
            socialCredits: Math.max(0, Math.floor(Number(state.userProfile.socialCredits) || 0)),
            duelWins: Math.max(0, Math.floor(Number(state.userProfile.duelWins) || 0)),
            frame: state.userProfile.frame || 'iron',
            recent: state.userProfile.recent || null,
            favSong: state.userProfile.favSong || null,
            isTestAccount: Boolean(state.userProfile.isTestAccount),
          },
          practiceMap: state.practiceMap || {},
          lessonTheoryDone: safeGetJson(STORAGE_KEYS.lessonTheoryDone, {}),
          roadmapMilestones: safeGetJson(STORAGE_KEYS.roadmapMilestones, { stages: {}, lessons: {}, levels: {} }),
          hskExam: safeGetJson(STORAGE_KEYS.hskExam, null),
          starredTheory: safeGetJson(STORAGE_KEYS.starredTheory, {}),
          radicals: safeGetJson(STORAGE_KEYS.radicals, {}),
          starredWords: safeGetJson(STORAGE_KEYS.starredWords, []),
          favSongs: safeGetJson(STORAGE_KEYS.favSongs, []),
          musicLibrary: safeGetJson(STORAGE_KEYS.musicLibrary, []),
          adminCloudTracks: safeGetJson('moyun_admin_cloud_mp3_v1', []),
          rankMoments: safeGetJson('moyun_rank_moments_v1', []),
          dailyQuests: safeGetJson('moyun_daily_quests_v1', null),
          srsMap: safeGetJson('moyun_srs_v1', {}),
          streakData: safeGetJson('moyun_streak_v1', null),
          shopData: safeGetJson('moyun_shop_v1', null),
        }),
        getAudioElement: () => dom.songAudio,
        setMode: (m) => setMode(m, false),
        awardCredits: (delta) => UserProfile.awardCredits && UserProfile.awardCredits(delta),
        grantRpgReward: ({ sc = 0, inkCoins = 0, reason = '' } = {}) => {
          const addSc = Math.max(0, Math.floor(Number(sc) || 0));
          const addCoins = Math.max(0, Math.floor(Number(inkCoins) || 0));
          let totalSc = Math.max(0, Math.floor(Number(state.userProfile && state.userProfile.socialCredits) || 0));
          let totalCoins = 0;

          if (addSc > 0 && state.userProfile) {
            const oldRank = typeof ValorantRanks !== 'undefined' && ValorantRanks.getRankForCredits
              ? ValorantRanks.getRankForCredits(totalSc) : null;
            totalSc += addSc;
            state.userProfile.socialCredits = totalSc;
            if (reason && typeof UserProfile.recordRecent === 'function') {
              state.userProfile.recent = { text: String(reason).slice(0, 90), at: new Date().toISOString() };
            }
            if (UserProfile && UserProfile.save) UserProfile.save();
            if (UserProfile && UserProfile.render) UserProfile.render();
            const newRank = typeof ValorantRanks !== 'undefined' && ValorantRanks.getRankForCredits
              ? ValorantRanks.getRankForCredits(totalSc) : null;
            if (oldRank && newRank && newRank.tier > oldRank.tier && window.MoyunV51 && window.MoyunV51.recordRankMoment) {
              window.MoyunV51.recordRankMoment(newRank);
            }
            if (typeof LiveLeaderboard !== 'undefined' && LiveLeaderboard.syncProfile) {
              LiveLeaderboard.syncProfile();
            }
          }

          if (addCoins > 0) {
            const SHOP_KEY = 'moyun_shop_v1';
            const defOwned = ['ink_default', 'brush_normal', 'burst_default', 'paper_default', 'stamp_default', 'sound_default', 'name_default'];
            const defEq = { ink: 'ink_default', brush: 'brush_normal', burst: 'burst_default', paper: 'paper_default', stamp: 'stamp_default', sound: 'sound_default', namecolor: 'name_default', frame: null };
            let sh = null;
            try {
              const raw = localStorage.getItem(SHOP_KEY);
              sh = raw ? JSON.parse(raw) : null;
            } catch (_) { sh = null; }
            if (!sh || typeof sh !== 'object') {
              sh = { coins: 0, owned: defOwned.slice(), equipped: Object.assign({}, defEq), doubleCoinsUntil: 0, freePeeks: 0, updatedAt: 0 };
            }
            sh.coins = Math.max(0, Math.floor(Number(sh.coins) || 0)) + addCoins;
            sh.updatedAt = Date.now();
            totalCoins = sh.coins;
            try { localStorage.setItem(SHOP_KEY, JSON.stringify(sh)); } catch (_) {}
            const hdrCoins = document.getElementById('header-shop-coins');
            if (hdrCoins) hdrCoins.textContent = `${sh.coins} xu`;
            const shopBal = document.getElementById('shop-balance-val');
            if (shopBal) shopBal.textContent = `🏮 ${sh.coins} 墨币 (Mực Xu)`;
            if (window.MoyunBatch2 && typeof window.MoyunBatch2.syncAllUi === 'function') {
              window.MoyunBatch2.syncAllUi();
            }
            if (window.MoyunAccount && typeof window.MoyunAccount.scheduleCloudSync === 'function') {
              window.MoyunAccount.scheduleCloudSync();
            }
          }
          return { ok: true, scAdded: addSc, inkCoinsAdded: addCoins, totalSc, totalCoins };
        },
        getBreakTimerState: () => (window.__moyunRestTimer ? window.__moyunRestTimer.getState() : { enabled: false, remainingSec: 0, isBreakDue: false, durationMin: 0, lockRemainingSec: 0 }),
        confirmBreakAndRestart: () => (window.__moyunRestTimer ? window.__moyunRestTimer.confirmBreakAndRestart() : null),
        snoozeBreak: (minutes = 5) => (window.__moyunRestTimer ? window.__moyunRestTimer.snoozeBreak(minutes) : null),
        dismissBreakForHome: () => (window.__moyunRestTimer ? window.__moyunRestTimer.dismissBreakForHome() : null),
        subscribeBreakTimer: (fn) => (window.__moyunRestTimer ? window.__moyunRestTimer.subscribe(fn) : (() => {})),
        getStagesForLevel: (lv) => (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.getStagesForLevel ? RoadmapEngine.getStagesForLevel(lv) : []),
        getLevelWords: (lv) => {
          const n = Number(lv);
          if (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.getLevelWords) {
            return RoadmapEngine.getLevelWords(n);
          }
          return (state.roadmapWordsByLevel && state.roadmapWordsByLevel[n]) || [];
        },
        getWordInfo: (word) => {
          const ch = String(word || '').trim();
          if (!ch) return null;
          const dictRec = state.dictMap ? state.dictMap.get(ch) : null;
          const staticRec = state.staticDataMap ? state.staticDataMap.get(ch) : null;
          if (!dictRec && !staticRec) return null;
          return {
            word: ch,
            level: (dictRec && dictRec.level) || (staticRec && staticRec.level) || 1,
            pinyin: ((dictRec && dictRec.pinyin) || (staticRec && staticRec.py) || getFallbackPinyin(ch) || '').normalize('NFC'),
            vi: (staticRec && staticRec.vi) || (typeof getWordViMeaning === 'function' ? getWordViMeaning(ch) : '') || (dictRec && dictRec.vi) || '',
            en: (dictRec && dictRec.en) || '',
            ex: (staticRec && staticRec.ex) || '',
            exVi: (staticRec && staticRec.exVi) || '',
          };
        },
        claimLevelReward: (lv) => (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.claimLevelReward ? RoadmapEngine.claimLevelReward(lv) : { ok: false, reason: 'unavailable' }),
        resetLevelMilestonesForDev: () => (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.resetLevelMilestonesForDev ? RoadmapEngine.resetLevelMilestonesForDev() : false),
        refreshRoadmap: () => {
          if (typeof RoadmapEngine !== 'undefined' && RoadmapEngine.refresh) {
            try { RoadmapEngine.refresh(false); } catch (_) {}
          }
        },
        refreshStarred: () => {
          if (typeof StarredEngine !== 'undefined' && StarredEngine.reload) {
            try { StarredEngine.reload(); } catch (_) {}
          }
        },
        syncLeaderboardProfile: () => {
          if (typeof LiveLeaderboard !== 'undefined' && LiveLeaderboard.syncProfile) {
            try { LiveLeaderboard.syncProfile(); } catch (_) {}
          }
        },
        startExamWrongPractice: (words, title) => {
          const list = Array.isArray(words) ? words : [];
          const queue = list
            .map((raw) => {
              const ch = String(typeof raw === 'string' ? raw : (raw && raw.word) || '').trim();
              if (!ch) return null;
              const dictRec = state.dictMap ? state.dictMap.get(ch) : null;
              const staticRec = state.staticDataMap ? state.staticDataMap.get(ch) : null;
              return {
                word: ch,
                level: (dictRec && dictRec.level) || (staticRec && staticRec.level) || 1,
                pinyin: ((dictRec && dictRec.pinyin) || (staticRec && staticRec.py) || getFallbackPinyin(ch) || '').normalize('NFC'),
                vi: (staticRec && staticRec.vi) || (typeof getWordViMeaning === 'function' ? getWordViMeaning(ch) : '') || (dictRec && dictRec.vi) || '',
                en: (dictRec && dictRec.en) || '',
                ex: (staticRec && staticRec.ex) || '',
                exVi: (staticRec && staticRec.exVi) || '',
                context: (staticRec && staticRec.ex) || '',
              };
            })
            .filter(Boolean);
          if (!queue.length) return false;
          startWritingWithQueue(queue, {
            fromEl: dom.screenSetup,
            title: title || `Từ sai Kỳ Thi (${queue.length} từ)`,
            sealChar: '考',
            sourceMode: 'starred',
            roadmapStageIdx: null,
            wasStageClearedBefore: false,
          });
          return true;
        },
        setWriterInkColor: (hex, bleedRgba) => {
          if (!hex) return;
          WRITER_PALETTE.strokeColor = hex;
          WRITER_PALETTE.radicalColor = hex;
          WRITER_PALETTE.drawingColor = hex;
          WRITER_PALETTE.handCore = hex;
          WRITER_PALETTE.handBleed = null;
          document.documentElement.style.setProperty('--moyun-ink-color', hex);
          if (Array.isArray(state.activeWriters)) {
            state.activeWriters.forEach((w) => {
              if (!w || typeof w.updateColor !== 'function') return;
              try {
                if (state.stage === 1) {
                  w.updateColor('strokeColor', hex);
                  w.updateColor('radicalColor', hex);
                  w.updateColor('drawingColor', hex);
                }
              } catch (_) {}
            });
          }
        },
        syncNameLockUi: () => UserProfile.syncNameLockUi && UserProfile.syncNameLockUi(),
        setLocalLastNameChange: (iso) => UserProfile.setLocalLastNameChange && UserProfile.setLocalLastNameChange(iso),
        getRemainingLockMs: () => (UserProfile.getRemainingLockMs ? UserProfile.getRemainingLockMs() : 0),
        getHskCompletionStatus: () => {
          const out = { 1: false, 2: false, 3: false, stats: {} };
          const msRaw = safeGetJson(STORAGE_KEYS.roadmapMilestones, null);
          const msLevels = msRaw && msRaw.levels && typeof msRaw.levels === 'object' ? msRaw.levels : {};
          [1, 2, 3].forEach((lv) => {
            const words = (state.roadmapWordsByLevel && state.roadmapWordsByLevel[lv]) || [];
            let done = 0;
            for (let i = 0; i < words.length; i++) {
              if (getWordPracticeCount(words[i].word) >= 1) done++;
            }
            const roadmapDone = words.length > 0 && done >= words.length;
            const legacyClaimed = Boolean(msLevels[String(lv)]);
            const examPassed = Boolean(
              window.MoyunHskExam && typeof window.MoyunHskExam.isPassed === 'function' && window.MoyunHskExam.isPassed(lv)
            );
            const rewardAmount =
              typeof RoadmapEngine !== 'undefined' && RoadmapEngine.getLevelRewardAmount
                ? RoadmapEngine.getLevelRewardAmount(lv)
                : ({ 1: 9999, 2: 6666, 3: 13579 }[lv] || 0);
            out[lv] = Boolean(legacyClaimed || examPassed);
            out.stats[lv] = {
              done,
              total: words.length,
              roadmapDone,
              examPassed,
              rewardClaimed: legacyClaimed,
              rewardAmount,
            };
          });
          return out;
        },
        setSocialCreditsSilent: (nextSc) => {
          const val = Math.max(0, Math.floor(Number(nextSc) || 0));
          state.userProfile.socialCredits = val;
          safeSetJson(STORAGE_KEYS.userProfile, state.userProfile);
          if (UserProfile && UserProfile.renderProfileButton) UserProfile.renderProfileButton();
          if (UserProfile && UserProfile.renderProfileModal) UserProfile.renderProfileModal();
        },
        refreshLeaderboard: () => LiveLeaderboard && LiveLeaderboard.fetchLeaderboard && LiveLeaderboard.fetchLeaderboard(),
        getRankTiers: () => (typeof ValorantRanks !== 'undefined' && ValorantRanks.getAllTiers ? ValorantRanks.getAllTiers() : []),
        previewRankUp: (targetIdx) => {
          if (typeof ValorantRanks !== 'undefined' && ValorantRanks.showRankUp) {
            const tiers = ValorantRanks.getAllTiers ? ValorantRanks.getAllTiers() : [];
            const idxNum = targetIdx === '' || targetIdx == null ? NaN : Number(targetIdx);
            if (Number.isInteger(idxNum) && idxNum >= 0 && idxNum < tiers.length) {
              const prevIdx = Math.max(0, idxNum - 1);
              const scAt = (i) => (tiers[i] && typeof tiers[i].minSc === 'number' ? tiers[i].minSc : i * 100);
              const cur = ValorantRanks.getRankForCredits(scAt(prevIdx));
              const nxt = ValorantRanks.getRankForCredits(scAt(idxNum));
              ValorantRanks.showRankUp(cur, nxt);
              return;
            }
            const curSc = Math.max(0, Math.floor(Number(state.userProfile.socialCredits) || 0));
            const cur = ValorantRanks.getRankForCredits(curSc);
            const nxt = ValorantRanks.getRankForCredits(curSc + 100);
            ValorantRanks.showRankUp(cur, nxt);
          }
        },
        getPlaylist: () => state.playlist || [],
        loadTrackAt: (idx, autoplay) => loadTrackAt(idx, autoplay),
        addExternalTrackAndPlay: (name, url, autoplay = true) => {
          const existingIdx = state.playlist.findIndex((t) => t.url === url);
          if (existingIdx !== -1) {
            loadTrackAt(existingIdx, autoplay);
            return existingIdx;
          }
          state.playlist.push({
            id: `cloud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            name: name || 'Cloud MP3',
            url,
            isCloud: true,
          });
          const newIdx = state.playlist.length - 1;
          loadTrackAt(newIdx, autoplay);
          return newIdx;
        },
        mergeSrsMap: (incomingMap) => {
          if (!incomingMap || typeof incomingMap !== 'object') return;
          const curSrs = safeGetJson('moyun_srs_v1', {});
          const mergedSrs = Object.assign({}, curSrs);
          Object.keys(incomingMap).forEach((k) => {
            const a = mergedSrs[k];
            const b = incomingMap[k];
            if (k.startsWith('__stage_') && a && b) {
              mergedSrs[k] = {
                count: Math.max(Number(a.count) || 0, Number(b.count) || 0),
                bestPct: Math.max(Number(a.bestPct) || 0, Number(b.bestPct) || 0),
                updatedAt: Math.max(Number(a.updatedAt) || 0, Number(b.updatedAt) || 0),
              };
            } else if (k === '__starred_srs_sc' && a && b) {
              const dA = String(a.lastDate || '');
              const dB = String(b.lastDate || '');
              mergedSrs[k] = {
                lastDate: dB > dA ? dB : dA,
                count: Math.max(Number(a.count) || 0, Number(b.count) || 0),
                updatedAt: Math.max(Number(a.updatedAt) || 0, Number(b.updatedAt) || 0),
              };
            } else if (!a || Number(b && b.updatedAt || 0) >= Number(a && a.updatedAt || 0)) {
              mergedSrs[k] = b;
            }
          });
          safeSetJson('moyun_srs_v1', mergedSrs);
          if (window.MoyunBatch1 && window.MoyunBatch1.refreshSrsBadges) window.MoyunBatch1.refreshSrsBadges();
        },
        mergeRoadmapMilestones: (incomingMs) => {
          if (!incomingMs || typeof incomingMs !== 'object') return;
          const curMs = safeGetJson(STORAGE_KEYS.roadmapMilestones, {}) || {};
          const mergeMap = (locObj, cloudObj) => {
            const out = Object.assign({}, locObj && typeof locObj === 'object' ? locObj : {});
            if (cloudObj && typeof cloudObj === 'object') {
              Object.entries(cloudObj).forEach(([k, ts]) => {
                const n = Number(ts) || 0;
                if (n > 0 && (!out[k] || n < Number(out[k]))) out[k] = n;
              });
            }
            return out;
          };
          safeSetJson(STORAGE_KEYS.roadmapMilestones, {
            stages: mergeMap(curMs.stages, incomingMs.stages),
            lessons: mergeMap(curMs.lessons, incomingMs.lessons),
            levels: mergeMap(curMs.levels, incomingMs.levels),
          });
        },
        applyCloudSnapshot: (snap) => {
          if (!snap || typeof snap !== 'object') return;
          if (Array.isArray(snap.adminCloudTracks)) {
            safeSetJson('moyun_admin_cloud_mp3_v1', snap.adminCloudTracks);
            if (window.MoyunAdminCloudMp3) window.MoyunAdminCloudMp3.render();
          }
          if (snap.srsMap && typeof snap.srsMap === 'object') {
            window.__moyunBridge.mergeSrsMap(snap.srsMap);
          }
          if (snap.streakData && typeof snap.streakData === 'object') {
            const locS = safeGetJson('moyun_streak_v1', { days: {}, freezeTokens: 0, freezePurchases: 0, updatedAt: 0 });
            const mergedDays = Object.assign({}, locS.days || {});
            const cDays = snap.streakData.days || {};
            Object.keys(cDays).forEach((d) => {
              mergedDays[d] = Math.max(Number(mergedDays[d]) || 0, Number(cDays[d]) || 0);
            });
            const locSTs = Number(locS.updatedAt) || 0;
            const cloudSTs = Number(snap.streakData.updatedAt) || 0;
            // Last-write-wins for consumable freezeTokens; cloud wins when neither has a timestamp
            const useCloudStreak = cloudSTs > 0 ? cloudSTs >= locSTs : (locSTs === 0 && snap.streakData.freezeTokens != null);
            safeSetJson('moyun_streak_v1', {
              days: mergedDays,
              freezeTokens: Math.max(0, Math.floor(Number(useCloudStreak ? snap.streakData.freezeTokens : locS.freezeTokens) || 0)),
              freezePurchases: Math.max(Number(locS.freezePurchases) || 0, Number(snap.streakData.freezePurchases) || 0),
              lastFreezeUsed: useCloudStreak
                ? (snap.streakData.lastFreezeUsed || locS.lastFreezeUsed || null)
                : (locS.lastFreezeUsed || snap.streakData.lastFreezeUsed || null),
              updatedAt: Math.max(locSTs, cloudSTs),
            });
          }
          if (snap.shopData && typeof snap.shopData === 'object') {
            const defEq = { ink: 'ink_default', brush: 'brush_normal', burst: 'burst_default', paper: 'paper_default', stamp: 'stamp_default', sound: 'sound_default', namecolor: 'name_default', frame: null };
            const defOwned = ['ink_default', 'brush_normal', 'burst_default', 'paper_default', 'stamp_default', 'sound_default', 'name_default'];
            const locSh = safeGetJson('moyun_shop_v1', { coins: 0, freePeeks: 0, owned: defOwned, equipped: defEq, updatedAt: 0, adminCoinsAt: 0 });
            const ownedSet = new Set([...defOwned, ...(locSh.owned || []), ...(snap.shopData.owned || [])]);
            const locShTs = Number(locSh.updatedAt) || 0;
            const cloudShTs = Number(snap.shopData.updatedAt) || 0;
            const locAdminAt = Number(locSh.adminCoinsAt) || 0;
            const cloudAdminAt = Number(snap.shopData.adminCoinsAt) || 0;
            const adminOverride = cloudAdminAt > locAdminAt;
            // Last-write-wins for mutable coins/equipped/freePeeks so spending coins never resurrects on another device
            // shortcut: relies on device clocks; adminCoinsAt overrides clock skew when DEV edits coins
            const useCloudShop = adminOverride || (cloudShTs > 0 ? cloudShTs >= locShTs : (locShTs === 0 && snap.shopData.coins != null));
            const cloudPeeks = snap.shopData.freePeeks != null ? Number(snap.shopData.freePeeks) : null;
            const locPeeks = locSh.freePeeks != null ? Number(locSh.freePeeks) : 0;
            const mergedPeeks = useCloudShop
              ? (cloudPeeks !== null ? cloudPeeks : locPeeks)
              : locPeeks;
            safeSetJson('moyun_shop_v1', {
              coins: Math.max(0, Math.floor(Number(useCloudShop ? snap.shopData.coins : locSh.coins) || 0)),
              freePeeks: Math.max(0, Math.floor(Number(mergedPeeks) || 0)),
              owned: Array.from(ownedSet),
              equipped: useCloudShop
                ? Object.assign({}, defEq, locSh.equipped || {}, snap.shopData.equipped || {})
                : Object.assign({}, defEq, snap.shopData.equipped || {}, locSh.equipped || {}),
              updatedAt: Math.max(locShTs, cloudShTs),
              adminCoinsAt: Math.max(locAdminAt, cloudAdminAt),
            });
          }
          if (window.MoyunBatch2 && window.MoyunBatch2.syncAllUi) window.MoyunBatch2.syncAllUi();
          if (false) {
          }
          if (Array.isArray(snap.rankMoments)) {
            safeSetJson('moyun_rank_moments_v1', snap.rankMoments);
            if (window.MoyunV51 && window.MoyunV51.renderRankMoments) window.MoyunV51.renderRankMoments();
          }
          if (snap.dailyQuests && typeof snap.dailyQuests === 'object' && snap.dailyQuests.date) {
            const locQ = safeGetJson('moyun_daily_quests_v1', null);
            const cQ = snap.dailyQuests;
            if (locQ && locQ.date === cQ.date) {
              const merged = {
                date: cQ.date,
                noHintWrites: Math.max(Number(locQ.noHintWrites) || 0, Number(cQ.noHintWrites) || 0),
                lrcCompleted: Math.max(Number(locQ.lrcCompleted) || 0, Number(cQ.lrcCompleted) || 0),
                duelWon: Math.max(Number(locQ.duelWon) || 0, Number(cQ.duelWon) || 0),
                claimed: {
                  noHintWrites: Boolean((locQ.claimed && locQ.claimed.noHintWrites) || (cQ.claimed && cQ.claimed.noHintWrites)),
                  lrcCompleted: Boolean((locQ.claimed && locQ.claimed.lrcCompleted) || (cQ.claimed && cQ.claimed.lrcCompleted)),
                  duelWon: Boolean((locQ.claimed && locQ.claimed.duelWon) || (cQ.claimed && cQ.claimed.duelWon)),
                  chest: Boolean((locQ.claimed && locQ.claimed.chest) || (cQ.claimed && cQ.claimed.chest)),
                },
              };
              safeSetJson('moyun_daily_quests_v1', merged);
            } else {
              safeSetJson('moyun_daily_quests_v1', cQ);
            }
          } else {
            safeRemoveKey('moyun_daily_quests_v1');
          }
          if (window.MoyunV51 && window.MoyunV51.refreshDailyQuests) window.MoyunV51.refreshDailyQuests();
          // 1. Merge UserProfile (max SC & duelWins, adopt cloud name if local empty)
          if (snap.userProfile && typeof snap.userProfile === 'object') {
            const cName = String(snap.userProfile.name || '').trim();
            if (cName && !String(state.userProfile.name || '').trim()) {
              state.userProfile.name = cName;
            }
            const cSc = Math.max(0, Math.floor(Number(snap.userProfile.socialCredits) || 0));
            const cWins = Math.max(0, Math.floor(Number(snap.userProfile.duelWins) || 0));
            if (cSc > (Number(state.userProfile.socialCredits) || 0)) state.userProfile.socialCredits = cSc;
            if (cWins > (Number(state.userProfile.duelWins) || 0)) state.userProfile.duelWins = cWins;
            if (typeof snap.userProfile.frame === 'string' && snap.userProfile.frame) {
              state.userProfile.frame = snap.userProfile.frame;
            }
            if (snap.userProfile.isTestAccount === true) {
              state.userProfile.isTestAccount = true;
            }
            if (snap.userProfile.recent && typeof snap.userProfile.recent.text === 'string') {
              state.userProfile.recent = { text: snap.userProfile.recent.text.slice(0, 90), at: String(snap.userProfile.recent.at || '') };
            }
            if (snap.userProfile.favSong && typeof snap.userProfile.favSong.title === 'string' && snap.userProfile.favSong.title.trim()) {
              state.userProfile.favSong = { title: snap.userProfile.favSong.title.trim().slice(0, 60), artist: String(snap.userProfile.favSong.artist || '').trim().slice(0, 48) };
            }
            safeSetJson(STORAGE_KEYS.userProfile, {
              name: state.userProfile.name,
              socialCredits: state.userProfile.socialCredits,
              duelWins: state.userProfile.duelWins,
              frame: state.userProfile.frame || 'iron',
              recent: state.userProfile.recent || null,
              favSong: state.userProfile.favSong || null,
            });
          }
          // 2. Merge practiceMap (keep max count per word)
          if (snap.practiceMap && typeof snap.practiceMap === 'object') {
            Object.entries(snap.practiceMap).forEach(([word, rec]) => {
              if (!rec || typeof rec !== 'object') return;
              const c = Math.max(0, Math.floor(Number(rec.count) || 0));
              if (c <= 0) return;
              const cur = state.practiceMap[word];
              const curC = cur ? Math.max(0, Math.floor(Number(cur.count) || 0)) : 0;
              if (c > curC) {
                state.practiceMap[word] = {
                  count: c,
                  level: Number(rec.level) || (cur && cur.level) || 1,
                  updatedAt: Number(rec.updatedAt) || Date.now(),
                };
              }
            });
            safeSetJson(STORAGE_KEYS.mastered, {
              version: 4,
              updatedAt: new Date().toISOString(),
              practiceCounts: buildPlainPracticeCounts(),
              words: state.practiceMap,
            });
          }
          // 2b. Merge lessonTheoryDone & roadmapMilestones (union of completed lessons/stages)
          if (snap.lessonTheoryDone && typeof snap.lessonTheoryDone === 'object') {
            const curLt = safeGetJson(STORAGE_KEYS.lessonTheoryDone, {}) || {};
            const mergedLt = Object.assign({}, curLt);
            Object.entries(snap.lessonTheoryDone).forEach(([k, ts]) => {
              const n = Number(ts) || 0;
              if (n > 0 && (!mergedLt[k] || n < Number(mergedLt[k]))) mergedLt[k] = n;
            });
            safeSetJson(STORAGE_KEYS.lessonTheoryDone, mergedLt);
          }
          if (snap.roadmapMilestones && typeof snap.roadmapMilestones === 'object') {
            window.__moyunBridge.mergeRoadmapMilestones(snap.roadmapMilestones);
          }
          if (snap.hskExam && typeof snap.hskExam === 'object') {
            if (window.MoyunHskExam && typeof window.MoyunHskExam.mergeCloudData === 'function') {
              try { window.MoyunHskExam.mergeCloudData(snap.hskExam); } catch (_) {}
            } else {
              safeSetJson(STORAGE_KEYS.hskExam, snap.hskExam);
            }
          }
          if (snap.starredTheory && typeof snap.starredTheory === 'object') {
            const curSt = safeGetJson(STORAGE_KEYS.starredTheory, {}) || {};
            const mergedSt = Object.assign({}, curSt);
            Object.entries(snap.starredTheory).forEach(([k, val]) => {
              if (!val || typeof val !== 'object') return;
              const ts = Number(val.ts) || Date.now();
              if (!mergedSt[k] || ts > Number(mergedSt[k].ts || 0)) {
                mergedSt[k] = { ts, title: String(val.title || '') };
              }
            });
            safeSetJson(STORAGE_KEYS.starredTheory, mergedSt);
            if (typeof LessonTheory !== 'undefined' && LessonTheory.renderStarredTheory) {
              try { LessonTheory.renderStarredTheory(); } catch (_) {}
            }
          }
          // 3. Merge radicals
          if (snap.radicals && typeof snap.radicals === 'object') {
            const localRad = safeGetJson(STORAGE_KEYS.radicals, {}) || {};
            Object.entries(snap.radicals).forEach(([id, val]) => {
              const c = typeof val === 'number' ? val : Number(val && val.count) || 0;
              const cur = localRad[id];
              const curC = typeof cur === 'number' ? cur : Number(cur && cur.count) || 0;
              if (c > curC) {
                localRad[id] = { count: c, updatedAt: Date.now() };
              }
            });
            safeSetJson(STORAGE_KEYS.radicals, localRad);
            if (typeof RadicalsEngine !== 'undefined' && RadicalsEngine.load) {
              try { RadicalsEngine.load(); } catch (_) {}
            }
          }
          // 4. Merge starredWords (sync wrongCount / reviewCount & reload in-memory StarredEngine)
          if (Array.isArray(snap.starredWords) && snap.starredWords.length > 0) {
            const localStar = safeGetJson(STORAGE_KEYS.starredWords, []);
            const map = new Map();
            (Array.isArray(localStar) ? localStar : []).forEach((it) => {
              if (it && (it.char || it.key)) map.set(String(it.char || it.key), it);
            });
            snap.starredWords.forEach((it) => {
              const k = it && (it.char || it.key) ? String(it.char || it.key) : '';
              if (!k) return;
              if (!map.has(k)) {
                map.set(k, it);
              } else {
                const cur = map.get(k);
                cur.wrongCount = Math.max(Number(cur.wrongCount) || 0, Number(it.wrongCount) || 0);
                cur.reviewCount = Math.max(Number(cur.reviewCount) || 0, Number(it.reviewCount) || 0);
                if (!cur.pinyin && it.pinyin) cur.pinyin = it.pinyin;
                if (!cur.meaning && it.meaning) cur.meaning = it.meaning;
              }
            });
            safeSetJson(STORAGE_KEYS.starredWords, Array.from(map.values()));
            if (typeof StarredEngine !== 'undefined' && StarredEngine.reload) {
              try { StarredEngine.reload(); } catch (_) {}
            }
          }
          // 5. Merge favSongs (LRCLIB favorite songs)
          if (Array.isArray(snap.favSongs) && snap.favSongs.length > 0) {
            const localFavs = safeGetJson(STORAGE_KEYS.favSongs, []);
            const favMap = new Map();
            (Array.isArray(localFavs) ? localFavs : []).forEach((it) => {
              const k = (typeof FavSongs !== 'undefined' && FavSongs.getSongKey) ? FavSongs.getSongKey(it) : String(it && it.key || '');
              if (k) favMap.set(k, it);
            });
            snap.favSongs.forEach((it) => {
              const k = (typeof FavSongs !== 'undefined' && FavSongs.getSongKey) ? FavSongs.getSongKey(it) : String(it && it.key || '');
              if (k && !favMap.has(k)) favMap.set(k, it);
            });
            safeSetJson(STORAGE_KEYS.favSongs, Array.from(favMap.values()).slice(0, 60));
            if (typeof FavSongs !== 'undefined') {
              try {
                FavSongs.load();
                FavSongs.renderChips();
                FavSongs.syncDropdownStars();
              } catch (_) {}
            }
          }
          // 6. Merge musicLibrary (SoundCloud / YouTube favorites & history)
          if (Array.isArray(snap.musicLibrary) && snap.musicLibrary.length > 0) {
            const localLib = safeGetJson(STORAGE_KEYS.musicLibrary, []);
            const libMap = new Map();
            (Array.isArray(localLib) ? localLib : []).forEach((it) => {
              if (it && typeof it.url === 'string' && it.url.trim()) libMap.set(it.url.trim(), it);
            });
            snap.musicLibrary.forEach((it) => {
              const u = it && typeof it.url === 'string' ? it.url.trim() : '';
              if (!u) return;
              if (!libMap.has(u)) {
                libMap.set(u, it);
              } else {
                const cur = libMap.get(u);
                cur.fav = Boolean(cur.fav || it.fav);
                cur.lastPlayed = Math.max(Number(cur.lastPlayed) || 0, Number(it.lastPlayed) || 0);
                if (!cur.title && it.title) cur.title = it.title;
              }
            });
            safeSetJson(STORAGE_KEYS.musicLibrary, Array.from(libMap.values()));
            if (typeof MusicLibrary !== 'undefined') {
              try {
                MusicLibrary.load();
                MusicLibrary.render();
              } catch (_) {}
            }
          }
          UserProfile.render();
          updateProgressUI();
          if (typeof RoadmapEngine !== 'undefined') {
            try {
              if (state.mode === 'roadmap' && RoadmapEngine.refresh) RoadmapEngine.refresh(false);
              else if (RoadmapEngine.markDirty) RoadmapEngine.markDirty();
            } catch (_) {}
          }
          LiveLeaderboard.syncProfile();
        },
        refreshProfileAndLeaderboard: () => {
          UserProfile.render();
          LiveLeaderboard.syncProfile();
          LiveLeaderboard.fetchList();
        },
        setDisplayName: (newName) => {
          const clean = String(newName || '').trim().slice(0, 32);
          if (!clean) return;
          state.userProfile.name = clean;
          UserProfile.save();
          UserProfile.render();
          if (dom.profileNameInput) dom.profileNameInput.value = clean;
          LiveLeaderboard.syncProfile();
        },
        resetLocalUserData: () => {
          state.userProfile.name = '';
          state.userProfile.socialCredits = 0;
          state.userProfile.duelWins = 0;
          state.userProfile.frame = 'iron';
          state.userProfile.recent = null;
          state.userProfile.favSong = null;
          state.userProfile.isTestAccount = false;
          safeRemoveKey(STORAGE_KEYS.userProfile);
          safeRemoveKey('moyun_shop_v1');
          safeRemoveKey('moyun_streak_v1');
          safeRemoveKey('moyun_srs_v1');
          safeRemoveKey('moyun_rank_moments_v1');
          if (window.MoyunV51 && window.MoyunV51.renderRankMoments) window.MoyunV51.renderRankMoments();
          if (window.MoyunBatch1 && window.MoyunBatch1.refreshSrsBadges) window.MoyunBatch1.refreshSrsBadges();
          if (window.MoyunBatch2 && window.MoyunBatch2.syncAllUi) window.MoyunBatch2.syncAllUi();

          state.practiceMap = {};
          safeRemoveKey(STORAGE_KEYS.mastered);
          safeRemoveKey(STORAGE_KEYS.lessonTheoryDone);
          safeRemoveKey(STORAGE_KEYS.roadmapMilestones);
          safeRemoveKey(STORAGE_KEYS.hskExam);
          if (window.MoyunHskExam) {
            try {
              if (window.MoyunHskExam.renderRoadmapPortal) window.MoyunHskExam.renderRoadmapPortal(state.roadmapLevel || 1);
              if (window.MoyunHskExam.renderReviewShelf) window.MoyunHskExam.renderReviewShelf();
            } catch (_) {}
          }
          safeRemoveKey(STORAGE_KEYS.starredTheory);
          if (typeof LessonTheory !== 'undefined' && LessonTheory.renderStarredTheory) {
            try { LessonTheory.renderStarredTheory(); } catch (_) {}
          }

          safeRemoveKey(STORAGE_KEYS.radicals);
          if (typeof RadicalsEngine !== 'undefined' && RadicalsEngine.load) {
            try { RadicalsEngine.load(); } catch (_) {}
          }

          safeRemoveKey('moyun_admin_cloud_mp3_v1');
          if (window.MoyunAdminCloudMp3) window.MoyunAdminCloudMp3.render();
          safeRemoveKey('moyun_daily_quests_v1');
          if (window.MoyunV51 && window.MoyunV51.refreshDailyQuests) window.MoyunV51.refreshDailyQuests();
          safeRemoveKey(STORAGE_KEYS.starredWords);
          if (typeof StarredEngine !== 'undefined' && StarredEngine.reload) {
            try { StarredEngine.reload(); } catch (_) {}
          }
          safeRemoveKey(STORAGE_KEYS.favSongs);
          if (typeof FavSongs !== 'undefined') {
            try { FavSongs.load(); FavSongs.renderChips(); FavSongs.syncDropdownStars(); } catch (_) {}
          }
          safeRemoveKey(STORAGE_KEYS.musicLibrary);
          if (typeof MusicLibrary !== 'undefined') {
            try { MusicLibrary.load(); MusicLibrary.render(); } catch (_) {}
          }

          if (dom.profileNameInput) dom.profileNameInput.value = '';
          UserProfile.render();
          updateProgressUI();
          if (typeof RoadmapEngine !== 'undefined') {
            try {
              if (state.mode === 'roadmap' && RoadmapEngine.refresh) RoadmapEngine.refresh(false);
              else if (RoadmapEngine.markDirty) RoadmapEngine.markDirty();
            } catch (_) {}
          }
          if (state.mode === 'radicals' && typeof RadicalsEngine !== 'undefined' && RadicalsEngine.render) {
            try { RadicalsEngine.render(); } catch (_) {}
          }
          if (state.mode === 'starred' && typeof StarredEngine !== 'undefined' && StarredEngine.render) {
            try { StarredEngine.render(); } catch (_) {}
          }
        },
        replaceWithCloudSnapshot: (snap, fallbackDisplayName = '') => {
          window.__moyunBridge.resetLocalUserData();
          const hasSnap = snap && typeof snap === 'object';
          if (hasSnap) {
            window.__moyunBridge.applyCloudSnapshot(snap);
          }
          const cleanFallback = String(fallbackDisplayName || '').trim().slice(0, 32);
          if (!String(state.userProfile.name || '').trim() && cleanFallback) {
            state.userProfile.name = cleanFallback;
            safeSetJson(STORAGE_KEYS.userProfile, {
              name: state.userProfile.name,
              socialCredits: state.userProfile.socialCredits,
              duelWins: state.userProfile.duelWins,
            });
          }
          if (dom.profileNameInput) dom.profileNameInput.value = state.userProfile.name || '';
          UserProfile.render();
          updateProgressUI();
          LiveLeaderboard.syncProfile();
        },
        enforceAccessLocks: (unlocked) => {
          if (!unlocked) {
            state.selectedLevels.clear();
            state.selectedLevels.add(1);
            dom.hskToggleBtns.forEach((btn) => {
              const lv = Number(btn.dataset.level);
              const isOne = lv === 1;
              btn.classList.toggle('active', isOne);
              btn.setAttribute('aria-pressed', String(isOne));
            });
          }
          if (typeof RadicalsEngine !== 'undefined' && RadicalsEngine.render) {
            try { RadicalsEngine.render(); } catch (_) {}
          }
          if (typeof SpokenGuide !== 'undefined' && SpokenGuide.refreshList) {
            try { SpokenGuide.refreshList(); } catch (_) {}
          }
        },
      };

      document.body.classList.remove('access-locked');
      IntroController.init();
      ShuiMoBackground.init();
      setMode('song', false);
      generateCalligraphyAppIcons();
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
          generateCalligraphyAppIcons();
        });
      }
      requestAnimationFrame(() => MotionSystem.updateModePill());
      mountMiniPlayerToActiveScreen();
      bindEvents();
      loadHSKDictionary(false);
    })();
