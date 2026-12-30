/* ============================================================
   MOYUN HSK 1 / 2 / 3 FINAL EXAM SYSTEM
   Classic IIFE (no ES module) exposing window.MoyunHskExam
   Standard: 200 questions · 30 min · 70% Vocab / 30% Fill-in · Pass >= 80%
   DEV Quick: 5 questions (3 Vocab + 2 Fill-in) · 3 min · Pass >= 80%
============================================================ */
(function () {
  'use strict';

  const STORAGE_KEY = 'moyun_hsk_exam_v1';
  const STARRED_STORAGE_KEY = 'moyun_starred_words_v1';
  const DEV_UNLOCK_SESSION_KEY = 'moyun_dev_exam_unlock_v1';
  const SENTENCES_URL = './data/hsk-exam-sentences.json';
  const HSK_REWARDS = { 1: 9999, 2: 6666, 3: 13579 };
  const OPTION_KEYS = ['A', 'B', 'C', 'D'];
  const AUTO_NEXT_DELAY_MS = 240;

  let sentencesCache = null;
  let sentencesPromise = null;
  const fallbackDictCache = { 1: null, 2: null, 3: null };

  let activeBriefingEl = null;
  let activeWrongModalEl = null;
  let activeOverlayEl = null;
  let activeConfirmEl = null;
  let activeSession = null;
  let timerIntervalId = 0;
  let autoNextTimerId = 0;
  let countUpRafId = 0;
  let devUnlockedTemp = false;

  try {
    devUnlockedTemp = sessionStorage.getItem(DEV_UNLOCK_SESSION_KEY) === '1';
  } catch (_) {}

  /* ---------------- Utilities ---------------- */
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fisherYates(arr) {
    const a = Array.isArray(arr) ? arr.slice() : [];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  function normalizeViKey(vi) {
    return String(vi || '')
      .trim()
      .toLowerCase()
      .replace(/\([^)]*\)/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function formatMmSs(totalSec) {
    const s = Math.max(0, Math.ceil(Number(totalSec) || 0));
    const m = Math.floor(s / 60);
    const rem = s % 60;
    return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function formatDateShort(ts) {
    const n = Number(ts) || 0;
    if (!n) return '';
    try {
      const d = new Date(n);
      return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    } catch (_) {
      return '';
    }
  }

  function isDevUser() {
    return Boolean(
      (window.MoyunAccount && typeof window.MoyunAccount.isDev === 'function' && window.MoyunAccount.isDev()) ||
      (window.__moyunBridge && typeof window.__moyunBridge.isDev === 'function' && window.__moyunBridge.isDev())
    );
  }

  function isDevPortalUnlocked() {
    return isDevUser() && devUnlockedTemp;
  }

  function speakerSvg() {
    return (
      '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      '<polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>' +
      '<path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>' +
      '</svg>'
    );
  }

  function speakWord(ch, btnEl) {
    if (!ch) return;
    if (typeof window.__moyunSpeak === 'function') {
      try {
        window.__moyunSpeak(ch, btnEl);
        return;
      } catch (_) {}
    }
    try {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(ch);
        u.lang = 'zh-CN';
        u.rate = 0.88;
        window.speechSynthesis.speak(u);
      }
    } catch (_) {}
  }

  function lockBodyScroll(lock) {
    document.body.classList.toggle('hsk-exam-open', Boolean(lock));
  }

  /* ---------------- Storage & Cloud Sync ---------------- */
  function defaultRecord(bestTotal = 200) {
    return {
      examPassed: false,
      bestScore: 0,
      bestPercent: 0,
      bestTotal,
      passedAt: 0,
      lastWrongWords: [],
      updatedAt: 0,
    };
  }

  function defaultStore() {
    return {
      version: 1,
      hsk1: defaultRecord(200),
      hsk2: defaultRecord(200),
      hsk3: defaultRecord(200),
    };
  }

  function normalizeRecord(rec) {
    const r = rec && typeof rec === 'object' ? rec : {};
    const wrongSet = new Set();
    if (Array.isArray(r.lastWrongWords)) {
      r.lastWrongWords.forEach((w) => {
        const s = String(w || '').trim();
        if (s) wrongSet.add(s);
      });
    }
    return {
      examPassed: Boolean(r.examPassed),
      bestScore: Math.max(0, Math.floor(Number(r.bestScore) || 0)),
      bestPercent: Math.max(0, Math.min(100, Number(r.bestPercent) || 0)),
      bestTotal: Math.max(1, Math.floor(Number(r.bestTotal) || 200)),
      passedAt: Math.max(0, Math.floor(Number(r.passedAt) || 0)),
      lastWrongWords: Array.from(wrongSet),
      updatedAt: Math.max(0, Math.floor(Number(r.updatedAt) || 0)),
    };
  }

  function loadStore() {
    const base = defaultStore();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object') return base;
      base.hsk1 = normalizeRecord(parsed.hsk1);
      base.hsk2 = normalizeRecord(parsed.hsk2);
      base.hsk3 = normalizeRecord(parsed.hsk3);
    } catch (_) {}
    return base;
  }

  function saveStore(store, triggerSync = true) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {}
    if (triggerSync && window.MoyunAccount && typeof window.MoyunAccount.scheduleCloudSync === 'function') {
      window.MoyunAccount.scheduleCloudSync();
    }
  }

  function getRecord(level) {
    const lv = Number(level);
    const key = `hsk${lv}`;
    const store = loadStore();
    return normalizeRecord(store[key]);
  }

  function isPassed(level) {
    return getRecord(level).examPassed;
  }

  function getAllWrongSummary() {
    const store = loadStore();
    const byLevel = {
      1: store.hsk1.lastWrongWords.slice(),
      2: store.hsk2.lastWrongWords.slice(),
      3: store.hsk3.lastWrongWords.slice(),
    };
    return {
      total: byLevel[1].length + byLevel[2].length + byLevel[3].length,
      byLevel,
    };
  }

  function mergeCloudData(incoming) {
    if (!incoming || typeof incoming !== 'object') return;
    const loc = loadStore();
    [1, 2, 3].forEach((lv) => {
      const key = `hsk${lv}`;
      const a = normalizeRecord(loc[key]);
      const b = normalizeRecord(incoming[key]);
      const useCloudWrong = b.updatedAt > a.updatedAt;
      const bestIsB = b.bestPercent > a.bestPercent || (b.bestPercent === a.bestPercent && b.bestScore > a.bestScore);
      const passedAt = a.passedAt && b.passedAt ? Math.min(a.passedAt, b.passedAt) : (a.passedAt || b.passedAt);
      loc[key] = {
        examPassed: Boolean(a.examPassed || b.examPassed),
        bestScore: bestIsB ? b.bestScore : a.bestScore,
        bestPercent: Math.max(a.bestPercent, b.bestPercent),
        bestTotal: bestIsB ? b.bestTotal : a.bestTotal,
        passedAt,
        lastWrongWords: useCloudWrong ? b.lastWrongWords : a.lastWrongWords,
        updatedAt: Math.max(a.updatedAt, b.updatedAt),
      };
    });
    saveStore(loc, false);
    refreshHostUis();
  }

  function persistExamResult(level, result, isDevQuick) {
    const lv = Number(level);
    const key = `hsk${lv}`;
    const store = loadStore();
    const prev = normalizeRecord(store[key]);
    const now = Date.now();
    const next = Object.assign({}, prev);

    // Update best record (keep standard 200-q record if user already has one unless strictly higher)
    if (!isDevQuick || !prev.bestScore || prev.bestTotal === result.total) {
      if (result.percent > prev.bestPercent || (result.percent === prev.bestPercent && result.correct > prev.bestScore)) {
        next.bestScore = result.correct;
        next.bestPercent = result.percent;
        next.bestTotal = result.total;
      }
    }

    if (result.passed) {
      next.examPassed = true;
      if (!next.passedAt) next.passedAt = now;
    }

    // Always persist latest wrong words (cleared to [] if 100% correct!)
    next.lastWrongWords = result.wrongWords.slice();
    next.updatedAt = now;

    store[key] = next;
    saveStore(store, true);

    if (result.passed && window.__moyunBridge && typeof window.__moyunBridge.syncLeaderboardProfile === 'function') {
      try {
        window.__moyunBridge.syncLeaderboardProfile();
      } catch (_) {}
    }
    refreshHostUis();
    return next;
  }

  function refreshHostUis() {
    const activeLv = (window.__moyunBridge && window.__moyunBridge.state && window.__moyunBridge.state.roadmapLevel) || 1;
    renderRoadmapPortal(activeLv);
    renderReviewShelf();
    if (window.__moyunBridge && typeof window.__moyunBridge.refreshRoadmap === 'function') {
      try { window.__moyunBridge.refreshRoadmap(); } catch (_) {}
    }
    if (window.__moyunBridge && typeof window.__moyunBridge.refreshStarred === 'function') {
      try { window.__moyunBridge.refreshStarred(); } catch (_) {}
    }
  }

  /* ---------------- Data Loading ---------------- */
  async function loadSentences() {
    if (sentencesCache) return sentencesCache;
    if (sentencesPromise) return sentencesPromise;
    sentencesPromise = fetch(SENTENCES_URL, { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then((data) => {
        sentencesCache = data;
        return data;
      })
      .catch((err) => {
        sentencesPromise = null;
        throw err;
      });
    return sentencesPromise;
  }

  async function loadLevelWordsAsync(level) {
    const lv = Number(level);
    const br = window.__moyunBridge;
    if (br && typeof br.getLevelWords === 'function') {
      const words = br.getLevelWords(lv);
      if (Array.isArray(words) && words.length > 0) {
        return words;
      }
    }
    if (fallbackDictCache[lv]) return fallbackDictCache[lv];
    const res = await fetch(`./data/hsk${lv}.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Không tải được dữ liệu HSK ${lv}`);
    const dict = await res.json();
    const list = Object.entries(dict).map(([word, rec]) => ({
      word,
      level: lv,
      pinyin: String((rec && rec.py) || ''),
      vi: String((rec && rec.vi) || ''),
      ex: String((rec && rec.ex) || ''),
      exVi: String((rec && rec.exVi) || ''),
    }));
    fallbackDictCache[lv] = list;
    return list;
  }

  function lookupWordDetails(word, levelHint) {
    const ch = String(word || '').trim();
    const br = window.__moyunBridge;
    if (br && typeof br.getWordInfo === 'function') {
      const info = br.getWordInfo(ch);
      if (info && info.word) return info;
    }
    const lv = Number(levelHint) || 1;
    const fb = fallbackDictCache[lv] || [];
    const hit = fb.find((w) => w.word === ch);
    if (hit) return hit;
    return { word: ch, level: lv, pinyin: '', vi: '' };
  }

  /* ---------------- Pure Exam Generator & Grader ---------------- */
  function generateExam(level, opts = {}) {
    const lv = Number(level) || 1;
    const devQuick = Boolean(opts && opts.devQuick);
    const rawWords = Array.isArray(opts.words) ? opts.words : [];
    const rawSentences = Array.isArray(opts.sentences) ? opts.sentences : [];

    const totalCount = devQuick ? 5 : 200;
    const vocabCount = devQuick ? 3 : 140;
    const fillCount = devQuick ? 2 : 60;
    const durationSec = devQuick ? 180 : 1800;

    // Deduplicate valid level words
    const wordMap = new Map();
    rawWords.forEach((w) => {
      if (!w) return;
      const hanzi = String(w.word || '').trim();
      const vi = String(w.vi || '').trim();
      if (!hanzi || !vi || wordMap.has(hanzi)) return;
      wordMap.set(hanzi, { word: hanzi, vi, pinyin: String(w.pinyin || w.py || '') });
    });
    const cleanWords = Array.from(wordMap.values());
    if (cleanWords.length < 4) {
      throw new Error(`Kho từ vựng HSK ${lv} không đủ để tạo đề thi.`);
    }

    // Build distractor pool for Vocab questions
    const buildVocabOptions = (target) => {
      const tVi = normalizeViKey(target.vi);
      const seenW = new Set([target.word]);
      const seenVi = new Set([tVi]);
      const cands = [];
      const shuffled = fisherYates(cleanWords);
      for (let i = 0; i < shuffled.length; i++) {
        const c = shuffled[i];
        const cVi = normalizeViKey(c.vi);
        if (seenW.has(c.word) || seenVi.has(cVi)) continue;
        seenW.add(c.word);
        seenVi.add(cVi);
        cands.push(c.word);
        if (cands.length >= 3) break;
      }
      // Fallback if Vietnamese meanings happened to collide
      if (cands.length < 3) {
        for (let i = 0; i < shuffled.length && cands.length < 3; i++) {
          if (!seenW.has(shuffled[i].word)) {
            seenW.add(shuffled[i].word);
            cands.push(shuffled[i].word);
          }
        }
      }
      return fisherYates([target.word, ...cands.slice(0, 3)]);
    };

    // 1. Sample 70% Vocab targets (no duplicates when pool >= vocabCount)
    const shuffledWords = fisherYates(cleanWords);
    const vocabTargets = [];
    for (let i = 0; i < vocabCount; i++) {
      vocabTargets.push(shuffledWords[i % shuffledWords.length]);
    }
    const usedVocabSet = new Set(vocabTargets.map((t) => t.word));

    function sanitizeVocabPrompt(vi, word, pinyin) {
      let s = String(vi || '').trim();
      const target = String(word || '').trim();
      const normPy = String(pinyin || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toLowerCase();
      if (!s) return s;
      // Strip parenthetical notes that contain the target Hanzi or Pinyin tone hints (e.g. (dé), (děi))
      const cleanedParens = s
        .replace(/\s*\(([^)]*)\)/g, (full, inner) => {
          const trimmed = String(inner || '').trim();
          if (target && trimmed.includes(target)) return '';
          if (/[āēīōūǎěǐǒǔǖǘǚǜ]/.test(trimmed)) return '';
          const innerAscii = trimmed.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').toLowerCase();
          if (normPy && /^[a-z]+$/.test(innerAscii) && (innerAscii === normPy || innerAscii === 'de' || innerAscii === 'dei')) {
            if (/[áàéèíìóòúù]/.test(trimmed) || innerAscii === normPy) return '';
          }
          return full;
        })
        .replace(/\s{2,}/g, ' ')
        .replace(/\s+([,;:.!?])/g, '$1')
        .trim();
      if (target && cleanedParens.includes(target)) {
        return cleanedParens.split(target).join('___');
      }
      return cleanedParens || s;
    }

    const vocabQuestions = vocabTargets.map((t) => ({
      type: 'vocab',
      word: t.word,
      prompt: sanitizeVocabPrompt(t.vi, t.word, t.pinyin),
      answer: t.word,
      options: buildVocabOptions(t),
    }));

    // 2. Sample 30% Fill-in-the-blank sentences (prioritize words not already asked in vocab!)
    const validSents = rawSentences.filter((s) => (
      s &&
      typeof s.word === 'string' &&
      typeof s.sentence === 'string' &&
      s.sentence.split('____').length === 2 &&
      !/[A-Za-z0-9]/.test(s.sentence.replace('____', ''))
    ));
    if (validSents.length < fillCount) {
      throw new Error(`Ngân hàng câu điền từ HSK ${lv} không đủ (${validSents.length}/${fillCount}).`);
    }
    const freshSents = fisherYates(validSents.filter((s) => !usedVocabSet.has(s.word)));
    const overlapSents = fisherYates(validSents.filter((s) => usedVocabSet.has(s.word)));
    const selectedSents = freshSents.concat(overlapSents).slice(0, fillCount);

    const fillQuestions = selectedSents.map((s) => {
      const seenOpt = new Set([s.word]);
      const dists = [];
      (Array.isArray(s.distractors) ? s.distractors : []).forEach((d) => {
        const ds = String(d || '').trim();
        if (ds && !seenOpt.has(ds) && dists.length < 3) {
          seenOpt.add(ds);
          dists.push(ds);
        }
      });
      if (dists.length < 3) {
        const back = fisherYates(cleanWords);
        for (let i = 0; i < back.length && dists.length < 3; i++) {
          if (!seenOpt.has(back[i].word)) {
            seenOpt.add(back[i].word);
            dists.push(back[i].word);
          }
        }
      }
      const options = fisherYates([s.word, ...dists.slice(0, 3)]);
      const item = {
        type: 'fill',
        word: s.word,
        prompt: s.sentence,
        answer: s.word,
        options,
      };
      if (lv === 1) {
        item.optionPinyins = options.map((opt) => {
          const rec = wordMap.get(opt);
          return rec && rec.pinyin ? String(rec.pinyin).normalize('NFC') : '';
        });
      }
      return item;
    });

    // 3. Mix all questions together with Fisher-Yates
    const questions = fisherYates(vocabQuestions.concat(fillQuestions));

    return {
      level: lv,
      devQuick,
      totalCount: questions.length,
      vocabCount: vocabQuestions.length,
      fillCount: fillQuestions.length,
      durationSec,
      questions,
    };
  }

  function gradeExam(questions, answers) {
    const qs = Array.isArray(questions) ? questions : [];
    const ans = Array.isArray(answers) ? answers : [];
    const total = qs.length;
    if (total === 0) {
      return { passed: false, correct: 0, total: 0, percent: 0, wrongWords: [] };
    }
    let correct = 0;
    const wrongSet = new Set();
    for (let i = 0; i < total; i++) {
      const q = qs[i];
      if (ans[i] && ans[i] === q.answer) {
        correct += 1;
      } else if (q && q.word) {
        wrongSet.add(q.word);
      }
    }
    const percent = Math.round((correct / total) * 1000) / 10;
    const passed = (correct * 100) >= (total * 80);
    return {
      passed,
      correct,
      total,
      percent,
      wrongWords: fisherYates(Array.from(wrongSet)),
    };
  }

  /* ---------------- Confirm Dialog ---------------- */
  function closeConfirm() {
    if (!activeConfirmEl) return;
    const el = activeConfirmEl;
    activeConfirmEl = null;
    el.classList.remove('is-open');
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 200);
  }

  function openConfirm({ title, message, confirmLabel, cancelLabel, danger = false, onConfirm }) {
    closeConfirm();
    const wrap = document.createElement('div');
    wrap.className = 'hsk-exam-confirm-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.innerHTML = `
      <div class="hsk-exam-confirm-card">
        <h4 class="hsk-exam-confirm-title">${esc(title)}</h4>
        <p class="hsk-exam-confirm-msg">${esc(message)}</p>
        <div class="hsk-exam-confirm-actions">
          <button type="button" class="hsk-exam-btn" data-exam-confirm="cancel">${esc(cancelLabel || 'Hủy')}</button>
          <button type="button" class="hsk-exam-btn ${danger ? 'hsk-exam-btn-crimson' : 'hsk-exam-btn-primary'}" data-exam-confirm="ok">${esc(confirmLabel || 'Xác nhận')}</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    activeConfirmEl = wrap;
    requestAnimationFrame(() => wrap.classList.add('is-open'));

    wrap.addEventListener('click', (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-exam-confirm]') : null;
      if (!btn) {
        if (ev.target === wrap) closeConfirm();
        return;
      }
      const act = btn.dataset.examConfirm;
      closeConfirm();
      if (act === 'ok' && typeof onConfirm === 'function') onConfirm();
    });
  }

  /* ---------------- Manual Star Sync (ZERO Auto-Starring) ---------------- */
  function loadStarredArray() {
    try {
      const raw = localStorage.getItem(STARRED_STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function isWordStarred(word) {
    const ch = String(word || '').trim();
    if (!ch) return false;
    const list = loadStarredArray();
    return list.some((it) => it && (it.key === ch || it.char === ch));
  }

  function syncMainPageStarButtons(word, active) {
    const ch = String(word || '').trim();
    if (!ch) return;
    try {
      const escSel = (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') ? CSS.escape(ch) : ch;
      document.querySelectorAll(`.btn-star-toggle[data-star-word="${escSel}"]`).forEach((btn) => {
        btn.classList.toggle('is-starred', Boolean(active));
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
        btn.title = active ? 'Bỏ gắn sao từ này' : 'Gắn sao từ này để ôn lại';
      });
    } catch (_) {}
  }

  function toggleManualStarWord(word, levelHint) {
    const ch = String(word || '').trim();
    if (!ch) return false;
    const list = loadStarredArray();
    const idx = list.findIndex((it) => it && (it.key === ch || it.char === ch));
    let nowStarred = false;
    if (idx !== -1) {
      list.splice(idx, 1);
      nowStarred = false;
    } else {
      const info = lookupWordDetails(ch, levelHint);
      const rawLv = Number((info && info.level) || levelHint || 1);
      const hskLevel = rawLv >= 1 && rawLv <= 9 ? Math.floor(rawLv) : 1;
      list.unshift({
        key: ch,
        char: ch,
        pinyin: String((info && info.pinyin) || '').normalize('NFC'),
        meaning: String((info && info.vi) || '').trim(),
        hskLevel,
        wrongCount: 0,
        reviewCount: 0,
        starredAt: Date.now(),
      });
      nowStarred = true;
    }
    try {
      localStorage.setItem(STARRED_STORAGE_KEY, JSON.stringify(list));
    } catch (_) {}
    if (window.__moyunBridge && typeof window.__moyunBridge.refreshStarred === 'function') {
      try { window.__moyunBridge.refreshStarred(); } catch (_) {}
    }
    if (window.MoyunAccount && typeof window.MoyunAccount.scheduleCloudSync === 'function') {
      try { window.MoyunAccount.scheduleCloudSync(); } catch (_) {}
    }
    syncMainPageStarButtons(ch, nowStarred);
    return nowStarred;
  }

  function triggerCardFlipAnim(card) {
    if (!card) return;
    card.classList.remove('is-flipping');
    void card.offsetWidth;
    card.classList.add('is-flipping');
    card.classList.toggle('is-revealed');
    if (card.__flipCleanupTimer) clearTimeout(card.__flipCleanupTimer);
    const cleanup = () => {
      if (card.__flipCleanupTimer) {
        clearTimeout(card.__flipCleanupTimer);
        card.__flipCleanupTimer = 0;
      }
      card.classList.remove('is-flipping');
    };
    card.addEventListener('animationend', cleanup, { once: true });
    card.__flipCleanupTimer = setTimeout(cleanup, 300);
  }

  /* ---------------- Blind Wrong-Words Card Grid HTML ---------------- */
  function buildWrongGridHtml(words, levelHint) {
    const lv = Number(levelHint) || 1;
    const list = Array.isArray(words) ? words : [];
    return list.map((ch, idx) => {
      const info = lookupWordDetails(ch, lv);
      const py = String(info.pinyin || '').trim();
      const vi = String(info.vi || '').trim() || 'Từ cần ôn kỹ lại';
      const starred = isWordStarred(ch);
      return `
        <article class="hsk-exam-wcard" style="--stagger-i:${Math.min(idx, 22)}" data-exam-wcard="${esc(ch)}" tabindex="0" role="button" aria-label="Lật thẻ từ ${esc(ch)}">
          <div class="hsk-exam-wcard-top">
            <span class="hsk-exam-wcard-zh">${esc(ch)}</span>
            <div class="hsk-exam-wcard-tools">
              <button type="button" class="hsk-exam-wcard-star${starred ? ' is-starred' : ''}" data-exam-star="${esc(ch)}" data-exam-star-lv="${lv}" aria-pressed="${starred ? 'true' : 'false'}" title="${starred ? 'Bỏ gắn sao từ này' : 'Gắn sao vào Ôn tập'}" aria-label="${starred ? 'Bỏ gắn sao' : 'Gắn sao'} ${esc(ch)}">${starred ? '★' : '☆'}</button>
              <button type="button" class="hsk-exam-wcard-tts" data-exam-speak="${esc(ch)}" title="Nghe phát âm ${esc(ch)}" aria-label="Nghe phát âm ${esc(ch)}">${speakerSvg()}</button>
            </div>
          </div>
          <div class="hsk-exam-wcard-hint">Bấm để lật xem Pinyin &amp; nghĩa</div>
          <div class="hsk-exam-wcard-back">
            ${py ? `<span class="hsk-exam-wcard-py">${esc(py)}</span>` : ''}
            <span class="hsk-exam-wcard-vi">${esc(vi)}</span>
          </div>
        </article>`;
    }).join('');
  }

  function bindWrongGridEvents(container) {
    if (!container) return;
    container.addEventListener('click', (ev) => {
      const starBtn = ev.target && ev.target.closest ? ev.target.closest('[data-exam-star]') : null;
      if (starBtn) {
        ev.stopPropagation();
        const ch = starBtn.dataset.examStar || '';
        const lv = Number(starBtn.dataset.examStarLv) || 1;
        const nowStarred = toggleManualStarWord(ch, lv);
        starBtn.classList.toggle('is-starred', nowStarred);
        starBtn.classList.remove('is-star-pop');
        void starBtn.offsetWidth;
        starBtn.classList.add('is-star-pop');
        starBtn.textContent = nowStarred ? '★' : '☆';
        starBtn.setAttribute('aria-pressed', nowStarred ? 'true' : 'false');
        starBtn.title = nowStarred ? 'Bỏ gắn sao từ này' : 'Gắn sao vào Ôn tập';
        starBtn.setAttribute('aria-label', `${nowStarred ? 'Bỏ gắn sao' : 'Gắn sao'} ${ch}`);
        if (starBtn.__starPopTimer) clearTimeout(starBtn.__starPopTimer);
        starBtn.__starPopTimer = setTimeout(() => starBtn.classList.remove('is-star-pop'), 280);
        return;
      }
      const ttsBtn = ev.target && ev.target.closest ? ev.target.closest('[data-exam-speak]') : null;
      if (ttsBtn) {
        ev.stopPropagation();
        speakWord(ttsBtn.dataset.examSpeak || '', ttsBtn);
        return;
      }
      const card = ev.target && ev.target.closest ? ev.target.closest('[data-exam-wcard]') : null;
      if (card) {
        triggerCardFlipAnim(card);
      }
    });
    container.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      const card = ev.target && ev.target.closest ? ev.target.closest('[data-exam-wcard]') : null;
      if (card && !ev.target.closest('[data-exam-speak]') && !ev.target.closest('[data-exam-star]')) {
        ev.preventDefault();
        triggerCardFlipAnim(card);
      }
    });
  }

  /* ---------------- Wrong-Words Standalone Modal ---------------- */
  function closeWrongWordsModal() {
    if (!activeWrongModalEl) return;
    const el = activeWrongModalEl;
    activeWrongModalEl = null;
    el.classList.remove('is-open');
    if (!activeOverlayEl && !activeBriefingEl) lockBodyScroll(false);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
  }

  async function openWrongWordsModal(level) {
    const lv = Number(level) || 1;
    const rec = getRecord(lv);
    if (!rec.lastWrongWords.length) return;
    try { await loadLevelWordsAsync(lv); } catch (_) {}

    closeWrongWordsModal();
    const wrap = document.createElement('div');
    wrap.className = 'hsk-exam-modal-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    const shuffled = fisherYates(rec.lastWrongWords);
    wrap.innerHTML = `
      <div class="hsk-exam-wrong-modal-card">
        <div class="hsk-exam-wrong-head">
          <div>
            <h3 class="hsk-exam-wrong-title">Từ sai Kỳ Thi HSK ${lv} (${shuffled.length} từ)</h3>
            <p class="hsk-exam-wrong-note">Hệ thống ẩn vị trí câu sai để bạn ôn lại toàn diện. Bấm từng thẻ để lật xem Pinyin &amp; nghĩa, hoặc bấm loa để nghe phát âm.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="hsk-exam-btn hsk-exam-btn-crimson" data-wm-act="practice">✍ Luyện viết bộ từ này</button>
            <button type="button" class="hsk-exam-btn" data-wm-act="close">Đóng</button>
          </div>
        </div>
        <div class="hsk-exam-wrong-grid" id="hsk-exam-wm-grid">
          ${buildWrongGridHtml(shuffled, lv)}
        </div>
      </div>`;
    document.body.appendChild(wrap);
    activeWrongModalEl = wrap;
    lockBodyScroll(true);
    requestAnimationFrame(() => wrap.classList.add('is-open'));

    bindWrongGridEvents(wrap.querySelector('#hsk-exam-wm-grid'));
    wrap.addEventListener('click', (ev) => {
      if (ev.target === wrap) { closeWrongWordsModal(); return; }
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-wm-act]') : null;
      if (!btn) return;
      if (btn.dataset.wmAct === 'close') closeWrongWordsModal();
      else if (btn.dataset.wmAct === 'practice') {
        closeWrongWordsModal();
        closeBriefing();
        if (activeOverlayEl) teardownExamOverlay();
        launchWrongWordsPractice(shuffled, lv);
      }
    });
  }

  function launchWrongWordsPractice(words, level) {
    const lv = Number(level) || 1;
    const list = Array.isArray(words) ? words : [];
    if (!list.length) return;
    if (window.__moyunBridge && typeof window.__moyunBridge.startExamWrongPractice === 'function') {
      window.__moyunBridge.startExamWrongPractice(list, `Từ sai Kỳ Thi HSK ${lv} (${list.length} từ)`);
    }
  }

  /* ---------------- Portal Eligibility Check ---------------- */
  function getLevelGateInfo(level) {
    const lv = Number(level) || 1;
    const st = window.__moyunBridge && typeof window.__moyunBridge.getHskCompletionStatus === 'function'
      ? window.__moyunBridge.getHskCompletionStatus()
      : null;
    const stat = (st && st.stats && st.stats[lv]) || { done: 0, total: 0, roadmapDone: false, examPassed: false, rewardClaimed: false, rewardAmount: HSK_REWARDS[lv] || 0 };
    const rec = getRecord(lv);
    const roadmapDone = Boolean(stat.roadmapDone || (stat.total > 0 && stat.done >= stat.total));
    const examPassed = Boolean(rec.examPassed || stat.examPassed);
    const rewardClaimed = Boolean(stat.rewardClaimed);
    const rewardAmount = Number(stat.rewardAmount) || HSK_REWARDS[lv] || 0;
    const canOpenExam = roadmapDone || isDevPortalUnlocked();
    return {
      level: lv,
      done: stat.done || 0,
      total: stat.total || 0,
      roadmapDone,
      examPassed,
      rewardClaimed,
      rewardAmount,
      canOpenExam,
      record: rec,
    };
  }

  /* ---------------- Briefing Modal ---------------- */
  function closeBriefing() {
    if (!activeBriefingEl) return;
    const el = activeBriefingEl;
    activeBriefingEl = null;
    el.classList.remove('is-open');
    if (!activeOverlayEl && !activeWrongModalEl) lockBodyScroll(false);
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
  }

  function openBriefing(level) {
    const lv = Number(level) || 1;
    const gate = getLevelGateInfo(lv);
    if (!gate.canOpenExam) return;

    closeBriefing();
    const rec = gate.record;
    const wrap = document.createElement('div');
    wrap.className = 'hsk-exam-modal-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    const wrongCnt = rec.lastWrongWords.length;
    const bestHtml = rec.bestScore > 0
      ? `<div class="hsk-exam-record-row">
           <span>Kỷ lục cao nhất: <strong>${rec.bestPercent}% (${rec.bestScore}/${rec.bestTotal} câu)</strong></span>
           <span>${rec.examPassed ? `✓ Đã đạt${rec.passedAt ? ` · ${formatDateShort(rec.passedAt)}` : ''}` : 'Chưa đạt mốc 80%'}</span>
         </div>`
      : '';
    const devBadge = isDevPortalUnlocked() && !gate.roadmapDone
      ? `<span class="hsk-exam-portal-badge" style="margin-left:8px;">DEV BYPASS</span>`
      : '';

    wrap.innerHTML = `
      <div class="hsk-exam-briefing-card">
        <div class="hsk-exam-brief-head">
          <div class="hsk-exam-brief-seal" aria-hidden="true"><span>考</span></div>
          <div>
            <div class="hsk-exam-brief-kicker">墨韵练字 · KỲ THI TỔNG KẾT${devBadge}</div>
            <h3 class="hsk-exam-brief-title">Kỳ Thi Tổng Kết HSK ${lv}</h3>
          </div>
        </div>
        <div class="hsk-exam-stat-grid">
          <div class="hsk-exam-stat-pill"><span>Số lượng câu hỏi</span><strong>200 câu (đề mới mỗi lượt)</strong></div>
          <div class="hsk-exam-stat-pill"><span>Thời gian làm bài</span><strong>30 phút (liên tục)</strong></div>
          <div class="hsk-exam-stat-pill"><span>Cấu trúc đề thi</span><strong>70% Từ vựng · 30% Điền câu</strong></div>
          <div class="hsk-exam-stat-pill"><span>Điều kiện đạt &amp; thưởng</span><strong>≥ 80% (160/200) · +${gate.rewardAmount.toLocaleString('vi-VN')} SC</strong></div>
        </div>
        <div class="hsk-exam-warn-box">
          <strong>Lưu ý quan trọng:</strong> ${
            lv === 1
              ? 'Phần <strong>Từ vựng (70%) ẩn 100% Pinyin</strong>; phần <strong>Điền vào câu (30%) có hỗ trợ Pinyin dưới 4 đáp án A–D</strong>.'
              : 'Toàn bộ Pinyin sẽ bị <strong>ẩn 100%</strong> trong phòng thi.'
          } Bài thi <strong>không thể tạm dừng</strong> — thoát ra giữa chừng sẽ hủy bài và lần sau phải làm lại đề mới 200 câu.
        </div>
        ${bestHtml}
        <div class="hsk-exam-brief-actions">
          ${wrongCnt > 0 ? `<button type="button" class="hsk-exam-btn hsk-exam-btn-wrong" data-brief-act="wrong">📖 Ôn lại từ sai lần thi trước (${wrongCnt} từ)</button>` : ''}
          <button type="button" class="hsk-exam-btn" data-brief-act="close">Để sau</button>
          <button type="button" class="hsk-exam-btn hsk-exam-btn-primary" data-brief-act="start">Bắt đầu làm bài</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    activeBriefingEl = wrap;
    lockBodyScroll(true);
    requestAnimationFrame(() => wrap.classList.add('is-open'));

    wrap.addEventListener('click', (ev) => {
      if (ev.target === wrap) { closeBriefing(); return; }
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-brief-act]') : null;
      if (!btn) return;
      const act = btn.dataset.briefAct;
      if (act === 'close') closeBriefing();
      else if (act === 'wrong') openWrongWordsModal(lv);
      else if (act === 'start') {
        btn.disabled = true;
        btn.textContent = 'Đang trộn đề mới…';
        startExam(lv, { devQuick: false }).catch((err) => {
          btn.disabled = false;
          btn.textContent = 'Bắt đầu làm bài';
          alert('Không thể khởi tạo đề thi: ' + (err && err.message ? err.message : 'Lỗi tải dữ liệu'));
        });
      }
    });
  }

  /* ---------------- Exam Room Engine ---------------- */
  function stopTimer() {
    if (timerIntervalId) {
      clearInterval(timerIntervalId);
      timerIntervalId = 0;
    }
    if (autoNextTimerId) {
      clearTimeout(autoNextTimerId);
      autoNextTimerId = 0;
    }
    if (countUpRafId) {
      cancelAnimationFrame(countUpRafId);
      countUpRafId = 0;
    }
  }

  function handleExamKeydown(ev) {
    if (!activeSession || activeSession.submitted) return;
    if (activeConfirmEl) return;
    const k = ev.key;
    if (k === 'Escape') {
      ev.preventDefault();
      requestExitExam();
      return;
    }
    const lower = String(k || '').toLowerCase();
    if (lower === 'f') {
      ev.preventDefault();
      toggleFlagCurrent();
      return;
    }
    const mapIdx = { a: 0, b: 1, c: 2, d: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
    if (Object.prototype.hasOwnProperty.call(mapIdx, lower)) {
      ev.preventDefault();
      const q = activeSession.questions[activeSession.currentIdx];
      const optIdx = mapIdx[lower];
      if (q && q.options[optIdx] !== undefined) {
        selectAnswer(q.options[optIdx]);
      }
      return;
    }
    if (k === 'ArrowRight') {
      ev.preventDefault();
      if (activeSession.currentIdx < activeSession.questions.length - 1) {
        goToQuestion(activeSession.currentIdx + 1, 'next');
      }
    } else if (k === 'ArrowLeft') {
      ev.preventDefault();
      if (activeSession.currentIdx > 0) {
        goToQuestion(activeSession.currentIdx - 1, 'prev');
      }
    }
  }

  function teardownExamOverlay() {
    stopTimer();
    document.removeEventListener('keydown', handleExamKeydown);
    closeConfirm();
    activeSession = null;
    if (activeOverlayEl) {
      const el = activeOverlayEl;
      activeOverlayEl = null;
      el.classList.remove('is-open');
      setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, 240);
    }
    if (!activeBriefingEl && !activeWrongModalEl) lockBodyScroll(false);
  }

  function countAnswered(session) {
    if (!session) return 0;
    let c = 0;
    for (let i = 0; i < session.answers.length; i++) {
      if (session.answers[i]) c += 1;
    }
    return c;
  }

  function countFlagged(session) {
    if (!session || !Array.isArray(session.flagged)) return 0;
    let c = 0;
    for (let i = 0; i < session.flagged.length; i++) {
      if (session.flagged[i]) c += 1;
    }
    return c;
  }

  function syncFlagButton(isFlagged, pulse = false) {
    if (!activeOverlayEl) return;
    const btn = activeOverlayEl.querySelector('#hsk-exam-flag-btn');
    if (!btn) return;
    btn.classList.toggle('is-flagged', Boolean(isFlagged));
    btn.setAttribute('aria-pressed', isFlagged ? 'true' : 'false');
    btn.textContent = isFlagged ? '⚑ Đã đánh dấu' : '⚑ Đánh dấu';
    if (pulse) {
      btn.classList.remove('just-toggled');
      void btn.offsetWidth;
      btn.classList.add('just-toggled');
      if (btn.__flagPulseTimer) clearTimeout(btn.__flagPulseTimer);
      btn.__flagPulseTimer = setTimeout(() => btn.classList.remove('just-toggled'), 280);
    }
  }

  function toggleFlagCurrent() {
    if (!activeSession || activeSession.submitted || !Array.isArray(activeSession.flagged)) return;
    const idx = activeSession.currentIdx;
    const next = !activeSession.flagged[idx];
    activeSession.flagged[idx] = next;
    syncFlagButton(next, true);
    updateTopbarAndMap(-1);
  }

  function updateTopbarAndMap(popCellIdx = -1) {
    if (!activeOverlayEl || !activeSession) return;
    const total = activeSession.questions.length;
    const answered = countAnswered(activeSession);
    const unanswered = total - answered;
    const flaggedCount = countFlagged(activeSession);

    const progTxt = activeOverlayEl.querySelector('#hsk-exam-prog-txt');
    const progFill = activeOverlayEl.querySelector('#hsk-exam-prog-fill');
    if (progTxt) progTxt.textContent = `${answered} / ${total} câu`;
    if (progFill) progFill.style.transform = `scaleX(${(total > 0 ? answered / total : 0).toFixed(4)})`;

    const fAll = activeOverlayEl.querySelector('#hsk-exam-f-all');
    const fUn = activeOverlayEl.querySelector('#hsk-exam-f-un');
    const fFlag = activeOverlayEl.querySelector('#hsk-exam-f-flag');
    if (fAll) fAll.textContent = `Tất cả (${total})`;
    if (fUn) fUn.textContent = `Chưa làm (${unanswered})`;
    if (fFlag) fFlag.textContent = `Đánh dấu (${flaggedCount})`;

    const fAllBtn = activeOverlayEl.querySelector('[data-map-filter="all"]');
    const fUnBtn = activeOverlayEl.querySelector('[data-map-filter="unanswered"]');
    const fFlagBtn = activeOverlayEl.querySelector('[data-map-filter="flagged"]');
    if (fAllBtn) fAllBtn.classList.toggle('active', activeSession.mapFilter === 'all');
    if (fUnBtn) fUnBtn.classList.toggle('active', activeSession.mapFilter === 'unanswered');
    if (fFlagBtn) fFlagBtn.classList.toggle('active', activeSession.mapFilter === 'flagged');

    const grid = activeOverlayEl.querySelector('#hsk-exam-map-grid');
    if (!grid) return;

    const showUnOnly = activeSession.mapFilter === 'unanswered';
    const showFlagOnly = activeSession.mapFilter === 'flagged';
    const cells = [];
    for (let i = 0; i < total; i++) {
      const isDone = Boolean(activeSession.answers[i]);
      const isFlag = Boolean(activeSession.flagged && activeSession.flagged[i]);
      if (showUnOnly && isDone) continue;
      if (showFlagOnly && !isFlag) continue;
      const isCur = i === activeSession.currentIdx;
      const popCls = i === popCellIdx ? ' just-popped' : '';
      cells.push(
        `<button type="button" class="hsk-exam-cell${isDone ? ' is-answered' : ''}${isFlag ? ' is-flagged' : ''}${isCur ? ' is-current' : ''}${popCls}" data-jump-idx="${i}" title="${isFlag ? `Câu ${i + 1} · Đã đánh dấu xem lại` : `Câu ${i + 1}`}">${i + 1}</button>`
      );
    }
    if (cells.length) {
      grid.innerHTML = cells.join('');
    } else if (showFlagOnly) {
      grid.innerHTML = '<div class="hsk-exam-map-empty is-muted">Chưa có câu nào được đánh dấu.</div>';
    } else {
      grid.innerHTML = '<div class="hsk-exam-map-empty">✓ Đã hoàn thành tất cả các câu!</div>';
    }
  }

  function renderCurrentQuestion(dir = '') {
    if (!activeOverlayEl || !activeSession) return;
    const idx = activeSession.currentIdx;
    const total = activeSession.questions.length;
    const q = activeSession.questions[idx];
    const picked = activeSession.answers[idx] || '';
    const isFlag = Boolean(activeSession.flagged && activeSession.flagged[idx]);
    const showHsk1FillPinyin = activeSession.level === 1 && q.type === 'fill';

    const qNumEl = activeOverlayEl.querySelector('#hsk-exam-qnum');
    const qTypeEl = activeOverlayEl.querySelector('#hsk-exam-qtype');
    if (qNumEl) qNumEl.textContent = `Câu ${idx + 1} / ${total}`;
    if (qTypeEl) {
      qTypeEl.textContent = q.type === 'fill' ? 'Điền vào câu' : 'Từ vựng';
      qTypeEl.classList.toggle('is-fill', q.type === 'fill');
    }
    syncFlagButton(isFlag, false);

    const stage = activeOverlayEl.querySelector('#hsk-exam-qstage');
    if (stage) {
      let promptHtml = '';
      if (q.type === 'fill') {
        const parts = q.prompt.split('____');
        const blankHtml = picked
          ? `<span class="hsk-exam-blank is-filled">${esc(picked)}</span>`
          : '<span class="hsk-exam-blank" aria-label="chỗ trống">&nbsp;</span>';
        promptHtml =
          `<div class="hsk-exam-prompt-label">Chọn từ thích hợp nhất để điền vào chỗ trống:</div>` +
          `<div class="hsk-exam-prompt-zh">${esc(parts[0])}${blankHtml}${esc(parts[1] || '')}</div>`;
      } else {
        promptHtml =
          `<div class="hsk-exam-prompt-label">Chọn chữ Hán đúng với nghĩa tiếng Việt sau:</div>` +
          `<div class="hsk-exam-prompt-vi">${esc(q.prompt)}</div>`;
      }

      const optsHtml = q.options.map((optZh, oi) => {
        const isSel = picked === optZh;
        if (showHsk1FillPinyin) {
          const pyRaw = (Array.isArray(q.optionPinyins) && q.optionPinyins[oi])
            ? q.optionPinyins[oi]
            : (lookupWordDetails(optZh, 1).pinyin || '');
          const py = String(pyRaw || '').trim();
          return `
            <button type="button" class="hsk-exam-opt${isSel ? ' is-selected' : ''}" data-opt-val="${esc(optZh)}">
              <span class="hsk-exam-opt-key">${OPTION_KEYS[oi] || String(oi + 1)}</span>
              <span class="hsk-exam-opt-body">
                <span class="hsk-exam-opt-zh">${esc(optZh)}</span>
                ${py ? `<span class="hsk-exam-opt-py">${esc(py)}</span>` : ''}
              </span>
            </button>`;
        }
        return `
          <button type="button" class="hsk-exam-opt${isSel ? ' is-selected' : ''}" data-opt-val="${esc(optZh)}">
            <span class="hsk-exam-opt-key">${OPTION_KEYS[oi] || String(oi + 1)}</span>
            <span class="hsk-exam-opt-zh">${esc(optZh)}</span>
          </button>`;
      }).join('');

      stage.classList.remove('is-slide-next', 'is-slide-prev');
      if (stage.__slideCleanupTimer) {
        clearTimeout(stage.__slideCleanupTimer);
        stage.__slideCleanupTimer = 0;
      }
      stage.innerHTML = `${promptHtml}<div class="hsk-exam-options">${optsHtml}</div>`;
      if (dir === 'next' || dir === 'prev') {
        void stage.offsetWidth;
        stage.classList.add(dir === 'next' ? 'is-slide-next' : 'is-slide-prev');
        const cleanSlide = () => {
          if (stage.__slideCleanupTimer) {
            clearTimeout(stage.__slideCleanupTimer);
            stage.__slideCleanupTimer = 0;
          }
          stage.classList.remove('is-slide-next', 'is-slide-prev');
        };
        stage.addEventListener('animationend', cleanSlide, { once: true });
        stage.__slideCleanupTimer = setTimeout(cleanSlide, 320);
      }
    }

    const prevBtn = activeOverlayEl.querySelector('#hsk-exam-prev');
    const nextBtn = activeOverlayEl.querySelector('#hsk-exam-next');
    if (prevBtn) prevBtn.disabled = idx <= 0;
    if (nextBtn) {
      nextBtn.disabled = idx >= total - 1;
      nextBtn.textContent = picked ? 'Câu tiếp →' : 'Bỏ qua →';
    }
  }

  function goToQuestion(nextIdx, dirHint = '') {
    if (!activeSession || activeSession.submitted) return;
    if (autoNextTimerId) {
      clearTimeout(autoNextTimerId);
      autoNextTimerId = 0;
    }
    const maxIdx = activeSession.questions.length - 1;
    const clamped = Math.max(0, Math.min(maxIdx, Number(nextIdx) || 0));
    const dir = dirHint || (clamped > activeSession.currentIdx ? 'next' : (clamped < activeSession.currentIdx ? 'prev' : ''));
    activeSession.currentIdx = clamped;
    renderCurrentQuestion(dir);
    updateTopbarAndMap(-1);
  }

  function selectAnswer(optVal) {
    if (!activeSession || activeSession.submitted) return;
    const idx = activeSession.currentIdx;
    const q = activeSession.questions[idx];
    if (!q) return;

    activeSession.answers[idx] = optVal;
    if (autoNextTimerId) {
      clearTimeout(autoNextTimerId);
      autoNextTimerId = 0;
    }

    // Update option selected state in-place for snappy micro-bounce
    const optBtns = activeOverlayEl.querySelectorAll('.hsk-exam-opt');
    optBtns.forEach((b) => {
      const sel = b.dataset.optVal === optVal;
      b.classList.remove('is-selected');
      if (sel) {
        void b.offsetWidth;
        b.classList.add('is-selected');
      }
    });

    // Smoothly fill the blank if this is a fill-in-the-blank question
    if (q.type === 'fill') {
      const blankEl = activeOverlayEl.querySelector('.hsk-exam-blank');
      if (blankEl) {
        blankEl.textContent = optVal;
        blankEl.classList.remove('is-filled');
        void blankEl.offsetWidth;
        blankEl.classList.add('is-filled');
      }
    }

    const nextBtn = activeOverlayEl.querySelector('#hsk-exam-next');
    if (nextBtn) nextBtn.textContent = 'Câu tiếp →';

    updateTopbarAndMap(idx);

    if (activeSession.autoNext && idx < activeSession.questions.length - 1) {
      autoNextTimerId = setTimeout(() => {
        autoNextTimerId = 0;
        if (activeSession && !activeSession.submitted && activeSession.currentIdx === idx) {
          goToQuestion(idx + 1, 'next');
        }
      }, AUTO_NEXT_DELAY_MS);
    }
  }

  function tickExamTimer() {
    if (!activeSession || activeSession.submitted || !activeOverlayEl) return;
    const remMs = activeSession.endTime - Date.now();
    const remSec = Math.max(0, Math.ceil(remMs / 1000));
    const timerEl = activeOverlayEl.querySelector('#hsk-exam-timer');
    if (timerEl) {
      timerEl.textContent = formatMmSs(remSec);
      timerEl.classList.toggle('is-warn', remSec > 60 && remSec < 300);
      timerEl.classList.toggle('is-urgent', remSec <= 60);
    }
    if (remMs <= 0) {
      submitExam(true);
    }
  }

  function requestExitExam() {
    if (!activeSession || activeSession.submitted) {
      teardownExamOverlay();
      return;
    }
    openConfirm({
      title: 'Thoát phòng thi?',
      message: 'Thoát ngay sẽ hủy toàn bộ bài làm hiện tại, lần sau vào sẽ phải làm đề mới 200 câu. Chắc chắn thoát?',
      confirmLabel: 'Thoát & hủy bài',
      cancelLabel: 'Ở lại làm tiếp',
      danger: true,
      onConfirm: () => teardownExamOverlay(),
    });
  }

  function requestSubmitExam() {
    if (!activeSession || activeSession.submitted) return;
    const total = activeSession.questions.length;
    const answered = countAnswered(activeSession);
    const left = total - answered;
    if (left > 0) {
      openConfirm({
        title: 'Xác nhận nộp bài',
        message: `Bạn còn ${left} câu chưa làm (câu bỏ trống sẽ tính là sai), vẫn muốn nộp bài?`,
        confirmLabel: 'Vẫn nộp bài',
        cancelLabel: 'Quay lại làm tiếp',
        onConfirm: () => submitExam(false),
      });
    } else {
      submitExam(false);
    }
  }

  function submitExam(autoTimedOut = false) {
    if (!activeSession || activeSession.submitted || !activeOverlayEl) return;
    activeSession.submitted = true;
    stopTimer();
    closeConfirm();

    const lv = activeSession.level;
    const isDevQuick = activeSession.devQuick;
    const result = gradeExam(activeSession.questions, activeSession.answers);
    persistExamResult(lv, result, isDevQuick);

    const gate = getLevelGateInfo(lv);
    const r = 60;
    const circ = 2 * Math.PI * r;
    const targetOffset = circ * (1 - Math.max(0, Math.min(100, result.percent)) / 100);

    const rewardActionHtml = result.passed
      ? (gate.rewardClaimed
        ? `<span class="hsk-exam-claimed-pill">✓ Đã nhận thưởng +${gate.rewardAmount.toLocaleString('vi-VN')} SC</span>`
        : `<button type="button" class="hsk-exam-btn hsk-exam-btn-gold" data-res-act="claim">🎁 Nhận ngay +${gate.rewardAmount.toLocaleString('vi-VN')} SC</button>`)
      : '';

    const wrongSectionHtml = result.wrongWords.length > 0
      ? `
        <div class="hsk-exam-wrong-section">
          <div class="hsk-exam-wrong-head">
            <div>
              <h4 class="hsk-exam-wrong-title">Các từ cần ôn kỹ lại (${result.wrongWords.length} từ)</h4>
              <p class="hsk-exam-wrong-note">Hệ thống ẩn vị trí câu sai để bạn ôn lại toàn diện các từ dưới đây. Danh sách đã được lưu để bạn mở lại ở mục Ôn tập.</p>
            </div>
            <button type="button" class="hsk-exam-btn hsk-exam-btn-wrong" data-res-act="practice-wrong">✍ Luyện viết bộ từ sai</button>
          </div>
          <div class="hsk-exam-wrong-grid" id="hsk-exam-res-wrong-grid">
            ${buildWrongGridHtml(result.wrongWords, lv)}
          </div>
        </div>`
      : `<div class="hsk-exam-perfect-box">🎉 Tuyệt đối 100%! Bạn không sai từ nào trong lượt thi này.</div>`;

    activeOverlayEl.innerHTML = `
      <header class="hsk-exam-topbar">
        <div class="hsk-exam-top-title">
          <span class="hsk-exam-top-zh">成绩</span>
          <span class="hsk-exam-top-name">Kết quả Kỳ Thi HSK ${lv}${isDevQuick ? ' (DEV 5 câu)' : ''}</span>
        </div>
        <div class="hsk-exam-top-right">
          <button type="button" class="hsk-exam-btn" data-res-act="close">Đóng</button>
        </div>
      </header>
      <div class="hsk-exam-result-scroll">
        <div class="hsk-exam-result-card">
          <div class="hsk-exam-res-hero">
            <div class="hsk-exam-ring-wrap">
              <svg class="hsk-exam-ring-svg" viewBox="0 0 146 146">
                <circle class="hsk-exam-ring-bg" cx="73" cy="73" r="${r}"></circle>
                <circle class="hsk-exam-ring-fg${result.passed ? ' is-pass' : ''}" id="hsk-exam-ring-fg" cx="73" cy="73" r="${r}" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${circ.toFixed(2)}"></circle>
              </svg>
              <div class="hsk-exam-ring-center">
                <span class="hsk-exam-ring-pct" id="hsk-exam-res-pct">0%</span>
                <span class="hsk-exam-ring-score" id="hsk-exam-res-score">0 / ${result.total}</span>
              </div>
            </div>
            <div class="hsk-exam-res-info">
              <div class="hsk-exam-res-stamp${result.passed ? ' is-pass' : ''}">
                <span class="zh-seal">${result.passed ? '合格' : '未达'}</span>
                <span>${result.passed ? 'ĐẠT CHUẨN' : 'CHƯA ĐẠT'}</span>
              </div>
              <h3 class="hsk-exam-res-title">${
                autoTimedOut
                  ? 'Hết giờ làm bài — Hệ thống đã tự nộp!'
                  : (result.passed ? `Chúc mừng bạn đã vượt qua HSK ${lv}!` : `Cần đạt từ 80% trở lên để vượt qua HSK ${lv}`)
              }</h3>
              <p class="hsk-exam-res-desc">${
                result.passed
                  ? `Bạn đã đạt chuẩn Kỳ Thi Tổng Kết HSK ${lv}. Trạng thái hoàn thành HSK ${lv} đã được ghi nhận và phần thưởng ${gate.rewardAmount.toLocaleString('vi-VN')} SC đã mở khóa.`
                  : `Bạn đúng ${result.correct}/${result.total} câu (${result.percent}%). Hãy ôn kỹ các thẻ từ bên dưới rồi thử lại với một đề mới 100%!`
              }</p>
              <div class="hsk-exam-res-actions" id="hsk-exam-res-actions">
                ${rewardActionHtml}
                <button type="button" class="hsk-exam-btn hsk-exam-btn-primary" data-res-act="retake">↻ Thi lại (Đề mới 100%)</button>
                <button type="button" class="hsk-exam-btn" data-res-act="close">Về Lộ trình</button>
              </div>
            </div>
          </div>
          ${wrongSectionHtml}
        </div>
      </div>`;

    // Animate SVG progress ring & count-up score
    requestAnimationFrame(() => {
      const fg = activeOverlayEl && activeOverlayEl.querySelector('#hsk-exam-ring-fg');
      if (fg) fg.style.strokeDashoffset = targetOffset.toFixed(2);
    });
    const pctEl = activeOverlayEl.querySelector('#hsk-exam-res-pct');
    const scoreEl = activeOverlayEl.querySelector('#hsk-exam-res-score');
    const startTs = performance.now();
    const durMs = 820;
    const stepCountUp = (now) => {
      const p = Math.min(1, (now - startTs) / durMs);
      const ease = 1 - Math.pow(1 - p, 3);
      if (pctEl) pctEl.textContent = `${(result.percent * ease).toFixed(p < 1 ? 1 : (result.percent % 1 === 0 ? 0 : 1))}%`;
      if (scoreEl) scoreEl.textContent = `${Math.round(result.correct * ease)} / ${result.total}`;
      if (p < 1) countUpRafId = requestAnimationFrame(stepCountUp);
      else countUpRafId = 0;
    };
    countUpRafId = requestAnimationFrame(stepCountUp);

    bindWrongGridEvents(activeOverlayEl.querySelector('#hsk-exam-res-wrong-grid'));

    activeOverlayEl.onclick = (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-res-act]') : null;
      if (!btn) return;
      const act = btn.dataset.resAct;
      if (act === 'close') {
        teardownExamOverlay();
      } else if (act === 'retake') {
        const retryLv = lv;
        const retryDev = isDevQuick;
        teardownExamOverlay();
        startExam(retryLv, { devQuick: retryDev });
      } else if (act === 'practice-wrong') {
        const wrongCopy = result.wrongWords.slice();
        teardownExamOverlay();
        launchWrongWordsPractice(wrongCopy, lv);
      } else if (act === 'claim') {
        if (window.__moyunBridge && typeof window.__moyunBridge.claimLevelReward === 'function') {
          const out = window.__moyunBridge.claimLevelReward(lv);
          if (out && out.ok) {
            btn.outerHTML = `<span class="hsk-exam-claimed-pill">✓ Đã nhận thưởng +${Number(out.reward || gate.rewardAmount).toLocaleString('vi-VN')} SC</span>`;
            renderRoadmapPortal(lv);
          }
        }
      }
    };
  }

  async function startExam(level, opts = {}) {
    const lv = Number(level) || 1;
    const devQuick = Boolean(opts && opts.devQuick);
    if (devQuick && !isDevUser()) {
      throw new Error('Chế độ test nhanh 5 câu chỉ dành cho tài khoản DEV.');
    }

    const [words, sentData] = await Promise.all([
      loadLevelWordsAsync(lv),
      loadSentences(),
    ]);
    const sentList = (sentData && sentData[`hsk${lv}`]) || [];
    const generated = generateExam(lv, { devQuick, words, sentences: sentList });

    closeBriefing();
    closeWrongWordsModal();
    teardownExamOverlay();

    activeSession = {
      level: lv,
      devQuick,
      questions: generated.questions,
      answers: new Array(generated.questions.length).fill(null),
      flagged: new Array(generated.questions.length).fill(false),
      currentIdx: 0,
      mapFilter: 'all',
      autoNext: true,
      submitted: false,
      endTime: Date.now() + generated.durationSec * 1000,
    };

    const overlay = document.createElement('div');
    overlay.className = 'hsk-exam-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', `Kỳ Thi Tổng Kết HSK ${lv}`);
    overlay.innerHTML = `
      <header class="hsk-exam-topbar">
        <div class="hsk-exam-top-title">
          <span class="hsk-exam-top-zh">总考</span>
          <span class="hsk-exam-top-name">Kỳ Thi Tổng Kết HSK ${lv}${devQuick ? ' · DEV 5 câu' : ''}</span>
        </div>
        <div class="hsk-exam-top-center">
          <div class="hsk-exam-prog-meta">
            <span>Tiến độ làm bài</span>
            <span id="hsk-exam-prog-txt">0 / ${generated.totalCount} câu</span>
          </div>
          <div class="hsk-exam-prog-track"><div class="hsk-exam-prog-fill" id="hsk-exam-prog-fill"></div></div>
        </div>
        <div class="hsk-exam-top-right">
          <span class="hsk-exam-timer" id="hsk-exam-timer">${formatMmSs(generated.durationSec)}</span>
          <button type="button" class="hsk-exam-btn hsk-exam-btn-crimson" data-exam-nav="submit">Nộp bài</button>
          <button type="button" class="hsk-exam-btn" data-exam-nav="exit">Thoát</button>
        </div>
      </header>
      <main class="hsk-exam-body">
        <section class="hsk-exam-qbox" aria-label="Khu vực câu hỏi">
          <div class="hsk-exam-qhead">
            <div class="hsk-exam-qmeta">
              <span class="hsk-exam-qnum" id="hsk-exam-qnum">Câu 1 / ${generated.totalCount}</span>
              <span class="hsk-exam-qtype" id="hsk-exam-qtype">Từ vựng</span>
            </div>
            <div class="hsk-exam-qhead-controls">
              <button type="button" class="hsk-exam-flag-btn" id="hsk-exam-flag-btn" data-exam-nav="flag" aria-pressed="false" title="Đánh dấu xem lại (Phím F)">⚑ Đánh dấu</button>
              <label class="hsk-exam-auto-toggle">
                <input type="checkbox" id="hsk-exam-auto-next" checked />
                <span>Tự qua câu</span>
              </label>
            </div>
          </div>
          <div class="hsk-exam-qstage" id="hsk-exam-qstage"></div>
          <footer class="hsk-exam-qfoot">
            <button type="button" class="hsk-exam-btn" id="hsk-exam-prev" data-exam-nav="prev">← Câu trước</button>
            <span class="hsk-exam-shortcut-hint">Phím tắt: A–D / 1–4 chọn · F đánh dấu · ← → chuyển câu</span>
            <button type="button" class="hsk-exam-btn hsk-exam-btn-primary" id="hsk-exam-next" data-exam-nav="next">Bỏ qua →</button>
          </footer>
        </section>
        <aside class="hsk-exam-mapbox" aria-label="Bảng số câu">
          <div class="hsk-exam-map-head">
            <div class="hsk-exam-map-filters">
              <button type="button" class="hsk-exam-filter-btn active" data-map-filter="all" id="hsk-exam-f-all">Tất cả (${generated.totalCount})</button>
              <button type="button" class="hsk-exam-filter-btn" data-map-filter="unanswered" id="hsk-exam-f-un">Chưa làm (${generated.totalCount})</button>
              <button type="button" class="hsk-exam-filter-btn" data-map-filter="flagged" id="hsk-exam-f-flag">Đánh dấu (0)</button>
            </div>
            <div class="hsk-exam-legend">
              <span><i class="hsk-exam-dot"></i>Chưa làm</span>
              <span><i class="hsk-exam-dot is-cur"></i>Đang xem</span>
              <span><i class="hsk-exam-dot is-done"></i>Đã chọn</span>
              <span><i class="hsk-exam-dot is-flag"></i>⚑ Đánh dấu</span>
            </div>
          </div>
          <div class="hsk-exam-map-grid" id="hsk-exam-map-grid"></div>
        </aside>
      </main>`;

    document.body.appendChild(overlay);
    activeOverlayEl = overlay;
    lockBodyScroll(true);
    requestAnimationFrame(() => overlay.classList.add('is-open'));

    renderCurrentQuestion('');
    updateTopbarAndMap(-1);
    tickExamTimer();
    timerIntervalId = setInterval(tickExamTimer, 250);
    document.addEventListener('keydown', handleExamKeydown);

    overlay.addEventListener('click', (ev) => {
      if (!activeSession || activeSession.submitted) return;
      const optBtn = ev.target && ev.target.closest ? ev.target.closest('[data-opt-val]') : null;
      if (optBtn) {
        selectAnswer(optBtn.dataset.optVal);
        return;
      }
      const jumpBtn = ev.target && ev.target.closest ? ev.target.closest('[data-jump-idx]') : null;
      if (jumpBtn) {
        goToQuestion(Number(jumpBtn.dataset.jumpIdx), '');
        return;
      }
      const filterBtn = ev.target && ev.target.closest ? ev.target.closest('[data-map-filter]') : null;
      if (filterBtn) {
        const mf = filterBtn.dataset.mapFilter;
        activeSession.mapFilter = (mf === 'unanswered' || mf === 'flagged') ? mf : 'all';
        updateTopbarAndMap(-1);
        return;
      }
      const navBtn = ev.target && ev.target.closest ? ev.target.closest('[data-exam-nav]') : null;
      if (navBtn) {
        const nav = navBtn.dataset.examNav;
        if (nav === 'prev' && activeSession.currentIdx > 0) goToQuestion(activeSession.currentIdx - 1, 'prev');
        else if (nav === 'next' && activeSession.currentIdx < activeSession.questions.length - 1) goToQuestion(activeSession.currentIdx + 1, 'next');
        else if (nav === 'flag') toggleFlagCurrent();
        else if (nav === 'submit') requestSubmitExam();
        else if (nav === 'exit') requestExitExam();
      }
    });

    const autoChk = overlay.querySelector('#hsk-exam-auto-next');
    if (autoChk) {
      autoChk.addEventListener('change', () => {
        if (activeSession) activeSession.autoNext = Boolean(autoChk.checked);
      });
    }
  }

  /* ---------------- Roadmap Portal Card ---------------- */
  function renderRoadmapPortal(level) {
    const slot = document.getElementById('hsk-exam-portal-slot');
    if (!slot) return;
    const lv = Number(level) || 1;
    const gate = getLevelGateInfo(lv);
    const rewTxt = gate.rewardAmount.toLocaleString('vi-VN');
    const wrongCnt = gate.record.lastWrongWords.length;

    let cardCls = 'hsk-exam-portal-card';
    let badgeHtml = '';
    let subTxt = '';
    let primaryBtnHtml = '';
    let rewardBtnHtml = '';

    if (gate.examPassed) {
      cardCls += ' is-passed';
      badgeHtml = `<span class="hsk-exam-portal-badge is-pass">✓ Đã đạt · ${gate.record.bestPercent}%</span>`;
      subTxt = gate.record.bestScore > 0
        ? `Kỷ lục: ${gate.record.bestScore}/${gate.record.bestTotal} câu (${gate.record.bestPercent}%)${gate.record.passedAt ? ` · Ngày đạt ${formatDateShort(gate.record.passedAt)}` : ''}`
        : `Bạn đã vượt qua Kỳ Thi Tổng Kết HSK ${lv}.`;
      primaryBtnHtml = `<button type="button" class="hsk-exam-btn" data-portal-act="exam">↻ Thi lại (200 câu)</button>`;
      rewardBtnHtml = gate.rewardClaimed
        ? `<span class="hsk-exam-claimed-pill">✓ Đã nhận thưởng ${rewTxt} SC</span>`
        : `<button type="button" class="hsk-exam-btn hsk-exam-btn-gold" data-portal-act="claim">🎁 Nhận thưởng ${rewTxt} SC</button>`;
    } else if (gate.canOpenExam) {
      cardCls += ' is-unlocked';
      const devNote = !gate.roadmapDone && isDevPortalUnlocked() ? ' · DEV mở tạm' : '';
      badgeHtml = `<span class="hsk-exam-portal-badge">Sẵn sàng thi${devNote}</span>`;
      subTxt = gate.record.bestScore > 0
        ? `Kỷ lục: ${gate.record.bestPercent}% (${gate.record.bestScore}/${gate.record.bestTotal}) · Cần đạt ≥ 80% để hoàn thành HSK ${lv}`
        : `200 câu · 30 phút · 70% Từ vựng / 30% Điền câu · 0 Pinyin · Đạt ≥ 80%`;
      primaryBtnHtml = `<button type="button" class="hsk-exam-btn hsk-exam-btn-crimson" data-portal-act="exam">📜 Vào Kỳ Thi HSK ${lv}</button>`;
      rewardBtnHtml = gate.rewardClaimed
        ? `<span class="hsk-exam-claimed-pill">✓ Đã nhận thưởng ${rewTxt} SC</span>`
        : `<button type="button" class="hsk-exam-btn hsk-exam-btn-reward-wait" data-portal-act="exam">📜 Đạt ≥ 80% để mở khóa ${rewTxt} SC</button>`;
    } else {
      cardCls += ' is-locked';
      badgeHtml = `<span class="hsk-exam-portal-badge is-lock">Đang khóa</span>`;
      subTxt = `Hoàn thành 100% từ trong lộ trình HSK ${lv} để mở khóa Kỳ Thi &amp; thưởng ${rewTxt} SC.`;
      primaryBtnHtml = `<button type="button" class="hsk-exam-btn" disabled>🔒 Hoàn thành lộ trình để mở thi (${gate.done}/${gate.total} từ)</button>`;
      rewardBtnHtml = gate.rewardClaimed
        ? `<span class="hsk-exam-claimed-pill">✓ Đã nhận thưởng ${rewTxt} SC</span>`
        : '';
    }

    const wrongBtnHtml = wrongCnt > 0
      ? `<button type="button" class="hsk-exam-btn hsk-exam-btn-wrong" data-portal-act="wrong">📖 Ôn từ sai kỳ thi (${wrongCnt} từ)</button>`
      : '';

    slot.innerHTML = `
      <div class="${cardCls}">
        <div class="hsk-exam-portal-left">
          <div class="hsk-exam-seal-mini" aria-hidden="true">${gate.examPassed ? '合' : '考'}</div>
          <div class="hsk-exam-portal-info">
            <div class="hsk-exam-portal-title">
              <span>Kỳ Thi Tổng Kết HSK ${lv}</span>
              ${badgeHtml}
            </div>
            <div class="hsk-exam-portal-sub">${subTxt}</div>
          </div>
        </div>
        <div class="hsk-exam-portal-actions">
          ${wrongBtnHtml}
          ${rewardBtnHtml}
          ${primaryBtnHtml}
        </div>
      </div>`;

    slot.onclick = (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-portal-act]') : null;
      if (!btn || btn.disabled) return;
      const act = btn.dataset.portalAct;
      if (act === 'exam') openBriefing(lv);
      else if (act === 'wrong') openWrongWordsModal(lv);
      else if (act === 'claim') {
        if (window.__moyunBridge && typeof window.__moyunBridge.claimLevelReward === 'function') {
          const out = window.__moyunBridge.claimLevelReward(lv);
          if (out && out.ok) renderRoadmapPortal(lv);
        }
      }
    };
  }

  /* ---------------- Starred / Review Wrong-Words Shelf ---------------- */
  function renderReviewShelf() {
    const slot = document.getElementById('hsk-exam-review-slot');
    if (!slot) return;
    const summary = getAllWrongSummary();
    if (!summary.total) {
      slot.classList.add('hidden');
      slot.innerHTML = '';
      return;
    }
    slot.classList.remove('hidden');
    const chipsHtml = [1, 2, 3].filter((lv) => summary.byLevel[lv].length > 0).map((lv) => {
      const cnt = summary.byLevel[lv].length;
      return `
        <span class="hsk-exam-review-chip">
          <span>HSK ${lv}: <strong>${cnt} từ</strong></span>
          <button type="button" class="hsk-exam-chip-btn" data-rev-act="view" data-rev-lv="${lv}">Xem thẻ</button>
          <button type="button" class="hsk-exam-chip-btn is-prac" data-rev-act="practice" data-rev-lv="${lv}">Luyện viết</button>
        </span>`;
    }).join('');

    slot.innerHTML = `
      <div class="hsk-exam-review-shelf">
        <div class="hsk-exam-review-title">
          <span>📖 Từ sai Kỳ Thi (${summary.total} từ)</span>
        </div>
        <div class="hsk-exam-review-chips">${chipsHtml}</div>
      </div>`;

    slot.onclick = (ev) => {
      const btn = ev.target && ev.target.closest ? ev.target.closest('[data-rev-act]') : null;
      if (!btn) return;
      const lv = Number(btn.dataset.revLv) || 1;
      const act = btn.dataset.revAct;
      if (act === 'view') openWrongWordsModal(lv);
      else if (act === 'practice') {
        const list = getRecord(lv).lastWrongWords;
        launchWrongWordsPractice(list, lv);
      }
    };
  }

  /* ---------------- DEV Panel Controls ---------------- */
  function resetAllForDev() {
    if (!isDevUser()) return false;
    const fresh = defaultStore();
    saveStore(fresh, true);
    if (window.__moyunBridge && typeof window.__moyunBridge.resetLevelMilestonesForDev === 'function') {
      window.__moyunBridge.resetLevelMilestonesForDev();
    }
    refreshHostUis();
    return true;
  }

  function initDevPanel() {
    const card = document.getElementById('dev-hsk-exam-card');
    if (!card) return;
    const fb = document.getElementById('dev-exam-feedback');
    const unlockBtn = document.getElementById('btn-dev-exam-unlock');

    const syncUnlockBtn = () => {
      if (!unlockBtn) return;
      unlockBtn.textContent = devUnlockedTemp
        ? '🔓 Đang mở tạm cổng thi 200 câu (Bấm để khóa)'
        : '🔒 Mở khóa tạm thời cổng thi 200 câu';
      unlockBtn.classList.toggle('dev-btn-solid', devUnlockedTemp);
    };
    syncUnlockBtn();

    const setFb = (msg, ok = true) => {
      if (!fb) return;
      fb.textContent = msg;
      fb.className = 'dev-feedback ' + (ok ? 'ok' : 'err');
    };

    [1, 2, 3].forEach((lv) => {
      const btn = document.getElementById(`btn-dev-exam-${lv}`);
      if (!btn) return;
      btn.addEventListener('click', () => {
        if (!isDevUser()) { setFb('Chỉ tài khoản DEV được phép chạy test nhanh.', false); return; }
        setFb(`Đang tạo đề test nhanh HSK ${lv} (5 câu · 3 Từ vựng + 2 Điền câu)…`, true);
        startExam(lv, { devQuick: true })
          .then(() => setFb(`Đã mở đề test nhanh HSK ${lv} (5 câu · 3 phút).`, true))
          .catch((err) => setFb('Lỗi: ' + (err && err.message ? err.message : 'Không tải được dữ liệu'), false));
      });
    });

    if (unlockBtn) {
      unlockBtn.addEventListener('click', () => {
        if (!isDevUser()) { setFb('Chỉ tài khoản DEV được phép.', false); return; }
        devUnlockedTemp = !devUnlockedTemp;
        try { sessionStorage.setItem(DEV_UNLOCK_SESSION_KEY, devUnlockedTemp ? '1' : '0'); } catch (_) {}
        syncUnlockBtn();
        refreshHostUis();
        setFb(devUnlockedTemp ? 'Đã mở khóa tạm thời cổng thi 200 câu (HSK 1/2/3).' : 'Đã trả cổng thi về khóa chuẩn 100% lộ trình.', true);
      });
    }

    const resetBtn = document.getElementById('btn-dev-exam-reset');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (!isDevUser()) { setFb('Chỉ tài khoản DEV được phép.', false); return; }
        resetAllForDev();
        setFb('Đã reset kết quả thi, danh sách từ sai & trạng thái nhận thưởng cấp HSK 1/2/3.', true);
      });
    }
  }

  function init() {
    initDevPanel();
    renderReviewShelf();
    const lv = (window.__moyunBridge && window.__moyunBridge.state && window.__moyunBridge.state.roadmapLevel) || 1;
    renderRoadmapPortal(lv);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.MoyunHskExam = {
    openBriefing,
    startExam,
    openWrongWordsModal,
    renderRoadmapPortal,
    renderReviewShelf,
    isPassed,
    getRecord,
    getAllWrongSummary,
    mergeCloudData,
    generateExam,
    gradeExam,
    isWordStarred,
    toggleManualStarWord,
    resetAllForDev,
    STORAGE_KEY,
  };
})();
