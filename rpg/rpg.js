(() => {
  'use strict';

  const STORY_URL = './rpg/story.json?v=1';
  let storyCache = null;
  let rootEl = null;
  let activeWriter = null;

  const state = {
    open: false,
    story: null,
    nightIdx: 0,
    phase: 'dusk', // 'dusk' | 'scavenge' | 'blood' | 'defense' | 'boss' | 'nightDone' | 'victory' | 'gameover'
    doorHp: 100,
    power: 100,
    inventory: [],
    spotsDone: new Set(),
    knockIdx: 0,
    showPinyin: true,
    missedWords: new Set(),
    tonightWords: [],
    scavengeCtx: null,
    defenseCtx: null,
    lastFeedback: null,
    rewardClaimed: false,
  };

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

  function getLessonWords(lv, lessonNums) {
    const out = [];
    const seen = new Set();
    const pushWord = (w) => {
      if (!w || !w.word || seen.has(w.word)) return;
      seen.add(w.word);
      out.push({
        word: String(w.word).trim(),
        pinyin: String(w.pinyin || w.py || '').trim(),
        vi: String(w.vi || w.meaning || '').trim(),
      });
    };

    // Pull live words from main app's HSK roadmap stages first
    const br = window.__moyunBridge;
    if (br && typeof br.getStagesForLevel === 'function') {
      const stages = br.getStagesForLevel(lv) || [];
      stages.forEach((st) => {
        if (lessonNums.includes(Number(st.topicIndex)) && Array.isArray(st.words)) {
          st.words.forEach(pushWord);
        }
      });
    }

    // Fallback to bundled story vocab if dict hasn't loaded yet
    if (out.length < 4 && storyCache && storyCache.fallbackVocab) {
      lessonNums.forEach((n) => {
        const list = storyCache.fallbackVocab[String(n)] || [];
        list.forEach(pushWord);
      });
    }
    return out.filter((w) => w.word && w.vi);
  }

  function renderRichText(raw) {
    // Converts {{汉字|pinyin|vi}} into clickable TTS tokens
    return esc(raw).replace(/\{\{([^|}]+)\|([^|}]+)\|([^}]+)\}\}/g, (_, zh, py, vi) => (
      `<button type="button" class="rpg-zh-tok" data-rpg-speak="${zh}" title="${vi}">` +
      `<span>${zh}</span><span class="tok-py">${py}</span></button>`
    ));
  }

  function curNight() {
    return state.story ? state.story.nights[state.nightIdx] : null;
  }

  function itemInfo(id) {
    return (storyCache && storyCache.items && storyCache.items[id]) || { id, icon: '🎒', name: id, zh: '', desc: '' };
  }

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

  function startRun(story) {
    state.story = story;
    state.nightIdx = 0;
    state.doorHp = 100;
    state.power = 100;
    state.inventory = [];
    state.missedWords = new Set();
    state.rewardClaimed = false;
    beginNight(0);
  }

  function beginNight(idx) {
    activeWriter = null;
    state.nightIdx = idx;
    state.phase = 'dusk';
    state.spotsDone = new Set();
    state.knockIdx = 0;
    state.scavengeCtx = null;
    state.defenseCtx = null;
    state.lastFeedback = null;
    const night = curNight();
    const pool = getLessonWords(state.story.hskLevel || 1, night.lessonNums || [1]);
    // Prioritize missed words on Night 4 & 5 so players reinforce weak vocab
    const missed = pool.filter((w) => state.missedWords.has(w.word));
    const rest = shuffle(pool.filter((w) => !state.missedWords.has(w.word)));
    state.tonightWords = [...missed, ...rest].slice(0, 8);
    render();
  }

  function buildVocabQuestion(target, pool) {
    const distractors = shuffle(pool.filter((w) => w.word !== target.word)).slice(0, 2);
    return {
      target,
      options: shuffle([target, ...distractors]),
    };
  }

  function startScavenge(spotId) {
    const night = curNight();
    const spot = (night.spots || []).find((s) => s.id === spotId);
    if (!spot || state.spotsDone.has(spotId)) return;
    const picked = shuffle(state.tonightWords).slice(0, 2);
    if (!picked.length) return;
    state.scavengeCtx = {
      spot,
      queue: picked.map((t) => buildVocabQuestion(t, state.tonightWords)),
      qIdx: 0,
      locked: false,
    };
    state.phase = 'scavenge';
    state.lastFeedback = null;
    render();
  }

  function enterBloodMoon() {
    state.phase = 'blood';
    state.knockIdx = 0;
    state.lastFeedback = { type: '', text: '00:00 — Trăng máu đã lên đỉnh. Có tiếng gõ cửa ngoài hành lang…' };
    render();
    triggerDoorShakeAndSpeak();
  }

  function triggerDoorShakeAndSpeak() {
    const night = curNight();
    const k = night && night.knocks ? night.knocks[state.knockIdx] : null;
    if (!k) return;
    const card = rootEl && rootEl.querySelector('.rpg-scene-card');
    if (card) {
      card.classList.remove('door-shake');
      void card.offsetWidth;
      card.classList.add('door-shake');
    }
    speak(k.zh);
  }

  function handleDoorDecision(action) {
    const night = curNight();
    const k = night.knocks[state.knockIdx];
    if (!k) return;

    if (action === 'open') {
      if (!k.isZombie) {
        state.doorHp = Math.min(100, state.doorHp + 10);
        state.power = Math.min(100, state.power + 10);
        state.lastFeedback = { type: 'ok', text: `✓ Đúng người thật! ${k.reason} (+10 HP cửa, +10 Pin)` };
        advanceKnock();
      } else {
        state.doorHp = Math.max(0, state.doorHp - 30);
        state.lastFeedback = { type: 'err', text: `⚠ MỞ NHẦM ZOMBIE! ${k.reason} (-30 HP cửa). Phải giải câu chữ đẩy lùi ngay!` };
        if (state.doorHp <= 0) {
          state.phase = 'gameover';
          render();
          return;
        }
        startDefenseQuiz(2);
      }
    } else {
      if (k.isZombie) {
        const hasLock = state.inventory.includes('lock');
        let qCount = 2;
        if (hasLock) {
          state.inventory.splice(state.inventory.indexOf('lock'), 1);
          qCount = 1;
          state.lastFeedback = { type: 'ok', text: '🔒 Khóa sắt đã cản bớt lực tông cửa! Chỉ cần giải 1 từ để đẩy lùi zombie.' };
        } else {
          state.lastFeedback = { type: 'ok', text: `✓ Phát hiện zombie! ${k.reason} Giải nhanh 2 từ để chặn cửa!` };
        }
        startDefenseQuiz(qCount);
      } else {
        state.power = Math.max(0, state.power - 10);
        state.lastFeedback = { type: 'err', text: `Chặn nhầm người thật (${k.reason}). Mất 10 Pin và lỡ tiếp tế.` };
        advanceKnock();
      }
    }
  }

  function startDefenseQuiz(count) {
    const picked = shuffle(state.tonightWords).slice(0, Math.max(1, count));
    state.defenseCtx = {
      queue: picked.map((t) => buildVocabQuestion(t, state.tonightWords)),
      qIdx: 0,
      locked: false,
    };
    state.phase = 'defense';
    render();
  }

  function advanceKnock() {
    const night = curNight();
    state.knockIdx += 1;
    if (state.knockIdx < (night.knocks || []).length) {
      state.phase = 'blood';
      render();
      setTimeout(triggerDoorShakeAndSpeak, 220);
      return;
    }
    if (night.bossSeal) {
      state.phase = 'boss';
      state.lastFeedback = { type: 'err', text: night.bossSeal.prompt };
      render();
      mountBossWriter(night.bossSeal.char);
    } else {
      finishNight();
    }
  }

  function mountBossWriter(charStr) {
    const box = document.getElementById('rpg-boss-writer');
    if (!box) return;
    box.innerHTML = '';
    if (typeof window.HanziWriter === 'undefined') {
      box.innerHTML = `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="boss-fallback">Dán bùa ${esc(charStr)}</button>`;
      return;
    }
    try {
      activeWriter = window.HanziWriter.create(box, charStr, {
        width: 196,
        height: 196,
        padding: 12,
        strokeColor: '#b52d20',
        outlineColor: '#d9c8ae',
        drawingColor: '#991b1b',
        showOutline: true,
        showCharacter: false,
      });
      activeWriter.quiz({
        onMistake: () => {
          state.doorHp = Math.max(5, state.doorHp - 5);
          const hpEl = rootEl && rootEl.querySelector('[data-rpg-hp]');
          if (hpEl) hpEl.textContent = `${state.doorHp}%`;
        },
        onComplete: () => {
          speak(charStr);
          state.lastFeedback = { type: 'ok', text: `🧧 Phong ấn ${charStr} thành công! Boss Trăng Máu đã bị đánh bật ra ngoài!` };
          finishNight();
        },
      });
    } catch (_) {
      box.innerHTML = `<button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="boss-fallback">Dán bùa ${esc(charStr)}</button>`;
    }
  }

  function finishNight() {
    const isLast = state.nightIdx >= state.story.nights.length - 1;
    if (isLast) {
      state.phase = 'victory';
      if (!state.rewardClaimed && window.__moyunBridge && window.__moyunBridge.awardCredits) {
        state.rewardClaimed = true;
        window.__moyunBridge.awardCredits(state.story.rewardSc || 50);
      }
    } else {
      state.phase = 'nightDone';
    }
    render();
  }

  function useItem(itemId) {
    const idx = state.inventory.indexOf(itemId);
    if (idx === -1) return;
    if (itemId === 'tea') {
      state.inventory.splice(idx, 1);
      state.doorHp = Math.min(100, state.doorHp + 20);
      state.lastFeedback = { type: 'ok', text: '🍵 Uống trà nóng giữ tỉnh táo — hồi +20 HP cửa!' };
      render();
    } else if (itemId === 'flashlight') {
      state.inventory.splice(idx, 1);
      state.power = Math.min(100, state.power + 20);
      state.showPinyin = true;
      state.lastFeedback = { type: 'ok', text: '🔦 Bật đèn pin — hồi +20 Pin và soi rõ Pinyin!' };
      render();
    } else {
      state.lastFeedback = { type: '', text: `${itemInfo(itemId).icon} ${itemInfo(itemId).name} sẽ tự kích hoạt khi chặn zombie hoặc phong ấn Đêm 5.` };
      render();
    }
  }

  function handleOptionPick(wordPicked, btn) {
    const isScav = state.phase === 'scavenge';
    const ctx = isScav ? state.scavengeCtx : state.defenseCtx;
    if (!ctx || ctx.locked) return;
    ctx.locked = true;
    const q = ctx.queue[ctx.qIdx];
    const ok = wordPicked === q.target.word;
    speak(q.target.word);

    if (ok) {
      btn.classList.add('is-ok');
    } else {
      btn.classList.add('is-err');
      state.missedWords.add(q.target.word);
      if (!isScav) {
        state.doorHp = Math.max(0, state.doorHp - 15);
      }
    }

    setTimeout(() => {
      if (!state.open) return;
      if (state.doorHp <= 0) {
        state.phase = 'gameover';
        render();
        return;
      }
      if (!ok) {
        ctx.locked = false;
        state.lastFeedback = { type: 'err', text: `Sai rồi! Đáp án là ${q.target.word} (${q.target.pinyin}) — thử lại nhé.` };
        render();
        return;
      }
      ctx.qIdx += 1;
      ctx.locked = false;
      if (ctx.qIdx < ctx.queue.length) {
        render();
      } else if (isScav) {
        state.spotsDone.add(ctx.spot.id);
        state.inventory.push(ctx.spot.rewardItem);
        const it = itemInfo(ctx.spot.rewardItem);
        state.lastFeedback = { type: 'ok', text: `✓ Tìm thấy ${it.icon} ${it.name} (${it.zh})!` };
        state.phase = 'dusk';
        state.scavengeCtx = null;
        render();
      } else {
        state.lastFeedback = { type: 'ok', text: '✓ Đẩy lùi zombie thành công! Cánh cửa đã yên tĩnh trở lại.' };
        state.defenseCtx = null;
        advanceKnock();
      }
    }, ok ? 480 : 820);
  }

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
    const spotBtn = e.target.closest('[data-rpg-spot]');
    if (spotBtn) {
      startScavenge(spotBtn.dataset.rpgSpot);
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
    else if (act === 'toggle-py') { state.showPinyin = !state.showPinyin; render(); }
    else if (act === 'start-blood') enterBloodMoon();
    else if (act === 'door-open') handleDoorDecision('open');
    else if (act === 'door-repel') handleDoorDecision('repel');
    else if (act === 'next-night') beginNight(state.nightIdx + 1);
    else if (act === 'retry') startRun(state.story);
    else if (act === 'boss-fallback') {
      const ch = curNight().bossSeal.char;
      speak(ch);
      finishNight();
    }
  }

  function sceneSvg(isBlood) {
    const moonColor = isBlood ? '#dc2626' : '#f5d08a';
    const glow = isBlood ? 'rgba(220,38,38,0.38)' : 'rgba(245,208,138,0.22)';
    return `
      <svg class="rpg-scene-art" viewBox="0 0 180 120" fill="none" aria-hidden="true">
        <circle cx="132" cy="42" r="34" fill="${glow}"/>
        <circle cx="132" cy="42" r="22" fill="${moonColor}"/>
        <rect x="18" y="14" width="62" height="96" rx="4" stroke="rgba(255,232,204,0.32)" stroke-width="2" fill="rgba(18,12,14,0.5)"/>
        <line x1="49" y1="14" x2="49" y2="110" stroke="rgba(255,232,204,0.22)" stroke-width="1.4"/>
        <circle cx="70" cy="64" r="3" fill="${moonColor}"/>
      </svg>`;
  }

  function renderActionBody(night) {
    if (state.phase === 'dusk') {
      const spotsHtml = (night.spots || []).map((s) => {
        const done = state.spotsDone.has(s.id);
        const it = itemInfo(s.rewardItem);
        return `
          <button type="button" class="rpg-spot-btn" data-rpg-spot="${esc(s.id)}" ${done ? 'disabled' : ''}>
            <span class="rpg-spot-head">${s.icon} ${esc(s.label)} ${done ? '✓' : ''}</span>
            <span class="rpg-spot-desc">${done ? `Đã lấy ${it.icon} ${it.name}` : esc(s.desc)}</span>
          </button>`;
      }).join('');
      return `
        <div class="rpg-spots-grid">${spotsHtml}</div>
        <div class="rpg-btn-row">
          <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="start-blood">
            🌙 Đóng đèn · Bước vào Đêm Trăng Máu (00:00)
          </button>
        </div>`;
    }

    if (state.phase === 'scavenge' || state.phase === 'defense') {
      const isScav = state.phase === 'scavenge';
      const ctx = isScav ? state.scavengeCtx : state.defenseCtx;
      const q = ctx.queue[ctx.qIdx];
      const title = isScav
        ? `🔍 Lục soát ${ctx.spot.label} (${ctx.qIdx + 1}/${ctx.queue.length})`
        : `⚔ Đẩy lùi Zombie ở cửa (${ctx.qIdx + 1}/${ctx.queue.length})`;
      const opts = q.options.map((o) => `
        <button type="button" class="rpg-opt-btn" data-rpg-opt="${esc(o.word)}">
          <span>${esc(o.word)}</span>
          <span class="rpg-opt-sub tok-py">${esc(o.pinyin)}</span>
        </button>`).join('');
      return `
        <div class="rpg-quiz-prompt">${title} — Chọn chữ Hán có nghĩa: <strong style="color:#fde68a;">"${esc(q.target.vi)}"</strong></div>
        <div class="rpg-quiz-options">${opts}</div>`;
    }

    if (state.phase === 'blood') {
      const k = night.knocks[state.knockIdx];
      return `
        <div class="rpg-knock-box">
          <div class="rpg-knock-speaker">
            <span>🚪 Lượt gõ cửa ${state.knockIdx + 1}/${night.knocks.length} · ${esc(k.speaker)}</span>
            <button type="button" class="rpg-hud-btn" data-rpg-speak="${esc(k.zh)}">🔊 Nghe lại</button>
          </div>
          <div class="rpg-knock-zh">${esc(k.zh)}</div>
          <div class="rpg-knock-py">${esc(k.py)}</div>
          <div class="rpg-knock-vi">${esc(k.vi)}</div>
        </div>
        <div class="rpg-btn-row">
          <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="door-open">🚪 Mở cửa (Người thật)</button>
          <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="door-repel">🛡 Chặn cửa / Đẩy lùi (Zombie)</button>
        </div>`;
    }

    if (state.phase === 'boss') {
      const b = night.bossSeal;
      return `
        <div class="rpg-seal-wrap">
          <div id="rpg-boss-writer" class="rpg-seal-box"></div>
          <div style="flex:1;min-width:220px;display:flex;flex-direction:column;gap:8px;">
            <div class="rpg-quiz-prompt">🧧 Vẽ chữ <span style="font-size:1.5em;color:#f87171;">${esc(b.char)}</span> (${esc(b.pinyin)})</div>
            <div style="font-size:0.86rem;color:#d6c5b3;line-height:1.5;">${esc(b.vi)} — Tô đúng nét lên ô giấy chu sa để phong ấn Boss Trăng Máu!</div>
            <button type="button" class="rpg-btn rpg-btn-ghost" style="align-self:flex-start;" data-rpg-speak="${esc(b.char)}">🔊 Nghe chữ ${esc(b.char)}</button>
          </div>
        </div>`;
    }

    if (state.phase === 'nightDone') {
      return `
        <div class="rpg-quiz-prompt">🌅 Bình minh đã lên! Bạn sống sót qua Đêm ${night.night}/5.</div>
        <div class="rpg-btn-row">
          <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="next-night">Sang Đêm ${night.night + 1} →</button>
        </div>`;
    }

    if (state.phase === 'victory') {
      return `
        <div class="rpg-quiz-prompt" style="color:#6ee7b7;">🎉 THÔNG QUAN CỐT TRUYỆN 1 · PHÒNG 404!</div>
        <div style="font-size:0.9rem;color:#e7dac8;line-height:1.6;">
          Bạn đã sống sót qua cả 5 đêm Trăng Máu (ôn trọn Bài 1–3 HSK 1) và phong ấn thành công cánh cửa!
          Thưởng <strong>+${state.story.rewardSc || 50} Social Credits</strong>.
        </div>
        <div class="rpg-btn-row">
          <button type="button" class="rpg-btn rpg-btn-safe" data-rpg-action="retry">↻ Chơi lại từ Đêm 1</button>
          <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close">← Quay về học</button>
        </div>`;
    }

    // gameover
    return `
      <div class="rpg-quiz-prompt" style="color:#fca5a5;">💀 Cánh cửa Phòng 404 đã vỡ toang!</div>
      <div style="font-size:0.88rem;color:#d6c5b3;">Đọc kỹ lại tờ Quy Tắc bên phải trước khi mở cửa nhé.</div>
      <div class="rpg-btn-row">
        <button type="button" class="rpg-btn rpg-btn-primary" data-rpg-action="retry">↻ Thử lại từ Đêm 1</button>
        <button type="button" class="rpg-btn rpg-btn-ghost" data-rpg-action="close">← Quay về học</button>
      </div>`;
  }

  function render() {
    if (!rootEl || !state.story) return;
    const night = curNight();
    const isBlood = ['blood', 'defense', 'boss', 'gameover'].includes(state.phase);
    rootEl.classList.toggle('phase-blood', isBlood);
    rootEl.classList.toggle('hide-py', !state.showPinyin);

    const invHtml = state.inventory.length
      ? state.inventory.map((id) => {
          const it = itemInfo(id);
          return `<button type="button" class="rpg-inv-chip" data-rpg-item="${esc(id)}" title="${esc(it.desc)}">${it.icon} ${esc(it.name)}</button>`;
        }).join('')
      : '<span style="font-size:0.78rem;color:#9a8b7a;">Chưa có vật phẩm — hãy lục phòng lúc Chạng vạng.</span>';

    const vocabHtml = state.tonightWords.map((w) => `
      <button type="button" class="rpg-vocab-chip" data-rpg-speak="${esc(w.word)}" title="Bấm để nghe phát âm">
        <span class="rpg-vocab-hz">${esc(w.word)}</span>
        <span class="rpg-vocab-py">${esc(w.pinyin)}</span>
        <span class="rpg-vocab-vi">${esc(w.vi)}</span>
      </button>`).join('');

    const fbHtml = state.lastFeedback
      ? `<div class="rpg-feedback ${state.lastFeedback.type || ''}">${esc(state.lastFeedback.text)}</div>`
      : '';

    rootEl.innerHTML = `
      <header class="rpg-hud">
        <div class="rpg-hud-left">
          <span class="rpg-title-badge"><span class="zh">${esc(state.story.titleZh)}</span><span>${esc(state.story.titleVi)}</span></span>
          <span class="rpg-phase-pill">Đêm ${night.night}/5 · ${isBlood ? '🩸 Trăng Máu 00:00' : '🌆 Chạng vạng'}</span>
          <span class="rpg-stat-meter">🚪 Cửa <span class="rpg-meter-track"><span class="rpg-meter-fill hp" style="width:${state.doorHp}%"></span></span> <strong data-rpg-hp>${state.doorHp}%</strong></span>
          <span class="rpg-stat-meter">🔋 Pin <span class="rpg-meter-track"><span class="rpg-meter-fill pwr" style="width:${state.power}%"></span></span> <strong>${state.power}%</strong></span>
        </div>
        <div class="rpg-hud-right">
          <button type="button" class="rpg-hud-btn ${state.showPinyin ? 'active' : ''}" data-rpg-action="toggle-py">Pinyin: ${state.showPinyin ? 'Bật' : 'Tắt'}</button>
          <button type="button" class="rpg-hud-btn" data-rpg-action="close">← Thoát về học</button>
        </div>
      </header>
      <main class="rpg-main">
        <section class="rpg-stage-col">
          <div class="rpg-scene-card">
            ${sceneSvg(isBlood)}
            <h2 class="rpg-scene-title">${esc(night.title)} <span style="font-size:0.78rem;opacity:0.72;font-weight:500;">(Bài ${night.lessonNums.join(', ')} HSK 1)</span></h2>
            <p class="rpg-narrative">${renderRichText(night.duskIntro)}</p>
          </div>
          <div class="rpg-action-card">
            ${fbHtml}
            ${renderActionBody(night)}
          </div>
        </section>
        <aside class="rpg-side-col">
          <div class="rpg-rules-paper">
            <div class="rpg-rules-head"><span>📜 QUY TẮC SINH TỒN · ĐÊM ${night.night}</span><span>禁</span></div>
            <ul class="rpg-rules-list">${(night.rules || []).map((r) => `<li>${esc(r)}</li>`).join('')}</ul>
          </div>
          <div class="rpg-side-box">
            <div class="rpg-side-title">🎒 Túi đồ phòng thủ (bấm để dùng)</div>
            <div class="rpg-inv-list">${invHtml}</div>
          </div>
          <div class="rpg-side-box">
            <div class="rpg-side-title">📖 Từ vựng Đêm ${night.night} (bấm để nghe)</div>
            <div class="rpg-vocab-list">${vocabHtml}</div>
          </div>
        </aside>
      </main>`;
  }

  function onKeydown(e) {
    if (e.key === 'Escape' && state.open) {
      e.preventDefault();
      close();
    }
  }

  async function open() {
    ensureRoot();
    if (!storyCache) {
      const res = await fetch(STORY_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error('Không tải được ./rpg/story.json');
      storyCache = await res.json();
    }
    state.open = true;
    startRun(storyCache.stories[0]);
    requestAnimationFrame(() => rootEl.classList.add('open'));
    document.addEventListener('keydown', onKeydown);
  }

  function close() {
    state.open = false;
    activeWriter = null;
    if (rootEl) rootEl.classList.remove('open');
    document.removeEventListener('keydown', onKeydown);
  }

  window.MoyunRPG = { open, close };
})();
