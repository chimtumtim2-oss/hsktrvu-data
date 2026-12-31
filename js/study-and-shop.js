    (function initMoyunBatch1() {
      'use strict';

      const SRS_KEY = 'moyun_srs_v1';
      const DAY_MS = 86400000;

      function isProAllowed() {
        return Boolean(window.MoyunAccount && window.MoyunAccount.isProOrAdmin && window.MoyunAccount.isProOrAdmin());
      }

      function requireProFeature(featureLabel) {
        if (isProAllowed()) return true;
        if (window.MoyunAccount && window.MoyunAccount.openUpgradeModal) {
          window.MoyunAccount.openUpgradeModal(featureLabel);
        }
        return false;
      }

      function escHtml(s) {
        return String(s || '')
          .split('&').join('&amp;')
          .split('<').join('&lt;')
          .split('>').join('&gt;')
          .split('"').join('&quot;');
      }

      function shuffleArr(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }

      function readSrsMap() {
        try {
          const raw = localStorage.getItem(SRS_KEY);
          const parsed = raw ? JSON.parse(raw) : {};
          return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (_) {
          return {};
        }
      }

      function writeSrsMap(map) {
        try {
          localStorage.setItem(SRS_KEY, JSON.stringify(map || {}));
        } catch (_) {}
        if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
          window.MoyunAccount.scheduleCloudSync();
        }
      }

      function getCurrentStageData() {
        const br = window.__moyunBridge;
        const st = br && br.state;
        if (!st) return null;
        const lv = Number(st.roadmapLevel) || 1;
        const stageIdx = Number(st.roadmapStageIdx) || 0;
        const allLvWords = (st.roadmapWordsByLevel && st.roadmapWordsByLevel[lv]) || [];
        const stages = br.getStagesForLevel ? br.getStagesForLevel(lv) : [];
        const stageObj = stages[stageIdx];
        const stageWords = stageObj && Array.isArray(stageObj.words)
          ? stageObj.words
          : allLvWords.slice(stageIdx * 8, (stageIdx + 1) * 8);
        return { lv, stageIdx, stageObj, stageWords, allLvWords, st };
      }

      function formatStageLabel(lv, stageObj, stageIdx) {
        if (stageObj && stageObj.topicName) {
          const m = String(stageObj.topicName).match(/^Bài\s*(\d+)/i);
          const lTag = m ? `Bài ${String(m[1]).padStart(2, '0')}` : `Chủ đề ${stageObj.topicIndex}`;
          return `HSK ${lv} · ${lTag} · Ải ${stageObj.localNum}/${stageObj.localTotal}`;
        }
        return `HSK ${lv} · Ải ${(stageIdx || 0) + 1}`;
      }

      function getWordRecord(wordStr) {
        const br = window.__moyunBridge;
        const st = br && br.state;
        if (!st) return null;
        return (st.staticDataMap && st.staticDataMap.get(wordStr)) || (st.dictMap && st.dictMap.get(wordStr)) || null;
      }

      function cleanViMeaning(rec, fallback) {
        const raw = (rec && (rec.vi || rec.meaning || rec.en)) || fallback || '';
        return String(raw).trim();
      }

      // ============================================================
      // FEATURE 1: STAGE MULTIPLE-CHOICE QUIZ (A/B/C · VI -> HANZI ONLY)
      // ============================================================
      const sqScreen = document.getElementById('screen-stage-quiz');
      const sqModal = sqScreen;
      let sqPrevScreenId = 'screen-setup';
      const sqPlayBox = document.getElementById('sq-play-box');
      const sqSummaryBox = document.getElementById('sq-summary-box');
      const sqStageTag = document.getElementById('sq-stage-tag');
      const sqCounter = document.getElementById('sq-counter');
      const sqFill = document.getElementById('sq-fill');
      const sqQuestionVi = document.getElementById('sq-question-vi');
      const sqRevealPy = document.getElementById('sq-reveal-py');
      const sqOptionsGrid = document.getElementById('sq-options-grid');
      const sqScoreBig = document.getElementById('sq-score-big');
      const sqSummaryMsg = document.getElementById('sq-summary-msg');
      const sqWrongList = document.getElementById('sq-wrong-list');

      let sqState = null;
      let sqAdvanceTimer = null;

      function pickDistractors(targetWord, pool) {
        const target = String(targetWord || '');
        const tChars = Array.from(target);
        const tLen = tChars.length;
        const tSet = new Set(tChars);

        const candidates = [];
        const seen = new Set([target]);
        pool.forEach((it) => {
          const w = String(it && (it.word || it.char || it) || '').trim();
          if (!w || seen.has(w)) return;
          seen.add(w);
          const chars = Array.from(w);
          const sameLen = chars.length === tLen;
          let shared = 0;
          chars.forEach((c) => { if (tSet.has(c)) shared++; });
          candidates.push({ w, sameLen, shared });
        });

        const tier1 = shuffleArr(candidates.filter((c) => c.sameLen && c.shared > 0));
        const tier2 = shuffleArr(candidates.filter((c) => c.sameLen && c.shared === 0));
        const tier3 = shuffleArr(candidates.filter((c) => !c.sameLen && c.shared > 0));
        const tier4 = shuffleArr(candidates.filter((c) => !c.sameLen && c.shared === 0));
        return [...tier1, ...tier2, ...tier3, ...tier4].slice(0, 2).map((c) => c.w);
      }

      function openStageQuiz() {
        if (!requireProFeature('Kiểm tra trắc nghiệm từng ải (A/B/C)')) return;
        const data = getCurrentStageData();
        if (!data || !data.stageWords.length) return;

        const items = data.stageWords
          .map((it) => {
            const w = String(it && it.word ? it.word : it).trim();
            const rec = getWordRecord(w) || it;
            const vi = cleanViMeaning(rec, it && it.vi);
            const py = String((rec && (rec.pinyin || rec.py)) || (it && it.pinyin) || '').trim();
            return { word: w, vi, py };
          })
          .filter((x) => x.word && x.vi);

        if (!items.length) return;

        sqState = {
          lv: data.lv,
          stageIdx: data.stageIdx,
          stageNum: data.stageIdx + 1,
          stageLabel: formatStageLabel(data.lv, data.stageObj, data.stageIdx),
          queue: shuffleArr(items),
          pool: data.allLvWords,
          idx: 0,
          correct: 0,
          wrongItems: [],
          locked: false,
        };

        if (sqPlayBox) sqPlayBox.classList.remove('hidden');
        if (sqSummaryBox) sqSummaryBox.classList.add('hidden');
        sqPrevScreenId = 'screen-setup';
        document.querySelectorAll('.screen').forEach((sc) => {
          if (sc.id !== 'screen-stage-quiz' && !sc.classList.contains('hidden')) {
            sqPrevScreenId = sc.id;
            sc.classList.add('hidden');
          }
        });
        if (sqScreen) {
          sqScreen.classList.remove('hidden', 'sq-entering');
          void sqScreen.offsetWidth;
          sqScreen.classList.add('open', 'sq-entering');
          window.scrollTo({ top: 0, behavior: 'instant' });
        }
        renderSqQuestion();
      }

      function closeStageQuiz() {
        clearTimeout(sqAdvanceTimer);
        if (sqScreen) {
          sqScreen.classList.add('hidden');
          sqScreen.classList.remove('open');
        }
        const prev = document.getElementById(sqPrevScreenId) || document.getElementById('screen-setup');
        if (prev) prev.classList.remove('hidden');
        sqState = null;
      }

      function renderSqQuestion() {
        if (!sqState) return;
        const { queue, idx, correct, lv, stageNum, pool } = sqState;
        if (idx >= queue.length) {
          finishStageQuiz();
          return;
        }
        const cur = queue[idx];
        sqState.locked = false;
        if (sqStageTag) sqStageTag.textContent = sqState.stageLabel || `HSK ${lv} · Ải ${stageNum}`;
        if (sqCounter) sqCounter.textContent = `Câu ${idx + 1} / ${queue.length} · Đúng ${correct}`;
        if (sqFill) sqFill.style.width = `${Math.round((idx / queue.length) * 100)}%`;
        if (sqQuestionVi) sqQuestionVi.textContent = cur.vi;
        if (sqRevealPy) sqRevealPy.textContent = '';
        const qBox = sqPlayBox && sqPlayBox.querySelector('.sq-question-box');
        if (qBox) {
          qBox.classList.remove('sq-card-swap');
          void qBox.offsetWidth;
          qBox.classList.add('sq-card-swap');
        }

        const distractors = pickDistractors(cur.word, pool);
        const options = shuffleArr([cur.word, ...distractors]);
        sqState.currentOptions = options;

        const letters = ['A', 'B', 'C'];
        if (sqOptionsGrid) {
          sqOptionsGrid.innerHTML = options
            .map((opt, i) => `
              <button type="button" class="sq-opt-btn" data-sq-opt="${escHtml(opt)}" data-sq-idx="${i}">
                <span class="sq-opt-key">${letters[i] || i + 1}</span>
                <span class="sq-opt-hanzi">${escHtml(opt)}</span>
              </button>
            `)
            .join('');
        }
      }

      function handleSqChoice(chosenWord) {
        if (!sqState || sqState.locked) return;
        sqState.locked = true;
        const cur = sqState.queue[sqState.idx];
        const isOk = chosenWord === cur.word;

        if (isOk) {
          sqState.correct++;
        } else {
          sqState.wrongItems.push(cur);
          if (window.StarredEngine && window.StarredEngine.recordWordMistake) {
            window.StarredEngine.recordWordMistake(cur.word);
          }
        }

        if (sqOptionsGrid) {
          sqOptionsGrid.querySelectorAll('.sq-opt-btn').forEach((btn) => {
            btn.disabled = true;
            const v = btn.dataset.sqOpt;
            if (v === cur.word) btn.classList.add('is-correct');
            else if (v === chosenWord && !isOk) btn.classList.add('is-wrong');
          });
        }

        if (sqRevealPy) {
          sqRevealPy.textContent = cur.py ? `${cur.word} (${cur.py})` : cur.word;
          sqRevealPy.style.color = isOk ? '#1f8f5f' : '#b5382a';
        }

        if (typeof window.__moyunSpeak === 'function') {
          window.__moyunSpeak(cur.word, null, { silentFail: true });
        }

        clearTimeout(sqAdvanceTimer);
        sqAdvanceTimer = setTimeout(() => {
          if (!sqState) return;
          sqState.idx++;
          renderSqQuestion();
        }, isOk ? 720 : 1250);
      }

      function finishStageQuiz() {
        if (!sqState) return;
        const total = sqState.queue.length;
        const right = sqState.correct;
        const pct = Math.round((right / Math.max(1, total)) * 100);
        if (sqFill) sqFill.style.width = '100%';
        if (sqPlayBox) sqPlayBox.classList.add('hidden');
        if (sqSummaryBox) sqSummaryBox.classList.remove('hidden');
        if (sqScoreBig) {
          sqScoreBig.textContent = `${right} / ${total} (${pct}%)`;
          sqScoreBig.style.color = pct >= 80 ? '#1f8f5f' : pct >= 50 ? '#b8861e' : '#b5382a';
        }

        let scReward = 0;
        let doneCount = 0;
        let isFirstPass = false;
        if (pct >= 50) {
          const rec = recordStageActivity('quiz', sqState.lv, sqState.stageIdx, pct);
          doneCount = rec.count;
          isFirstPass = rec.isFirst;
          scReward = isFirstPass ? (pct >= 80 ? 15 : 5) : 2;
        }

        if (scReward > 0 && window.__moyunBridge && window.__moyunBridge.awardCredits) {
          window.__moyunBridge.awardCredits(scReward);
        }
        if (pct >= 50 && window.MoyunAccount && window.MoyunAccount.saveCloudNow) {
          window.MoyunAccount.saveCloudNow(true);
        }

        if (sqSummaryMsg) {
          if (pct < 50) {
            sqSummaryMsg.textContent = `Đạt ${pct}%. Cần đạt từ 50% trở lên để hoàn thành bài kiểm tra và nhận Social Credits.`;
          } else if (isFirstPass) {
            sqSummaryMsg.textContent =
              pct >= 80
                ? `Xuất sắc! Đạt ${pct}% — thưởng +${scReward} Social Credits (Lượt ×${doneCount}).`
                : `Khá tốt! Đạt ${pct}% — thưởng +${scReward} Social Credits (Lượt ×${doneCount}). Hãy ôn kỹ các từ sai bên dưới.`;
          } else {
            sqSummaryMsg.textContent = `Hoàn thành lượt ×${doneCount} (${pct}%) — thưởng +${scReward} Social Credits ôn lại!`;
          }
        }
        refreshStageActivityBadges(sqState.lv, sqState.stageIdx);

        if (sqWrongList) {
          if (sqState.wrongItems.length === 0) {
            sqWrongList.innerHTML = '<div style="text-align:center;color:#1f8f5f;font-weight:600;padding:8px;">✓ Không sai câu nào!</div>';
          } else {
            sqWrongList.innerHTML = sqState.wrongItems
              .map((w) => `
                <div class="sq-wrong-row">
                  <div><span class="sq-wrong-hz">${escHtml(w.word)}</span> <span style="color:var(--ink-muted);font-family:var(--font-pinyin);">${escHtml(w.py)}</span></div>
                  <div style="text-align:right;color:var(--ink-body);">${escHtml(w.vi)}</div>
                </div>
              `)
              .join('');
          }
        }
      }

      const btnRmQuiz = document.getElementById('btn-rm-stage-quiz');
      if (btnRmQuiz) btnRmQuiz.addEventListener('click', openStageQuiz);
      const btnSqClose = document.getElementById('btn-sq-close');
      const btnSqDone = document.getElementById('btn-sq-done');
      const btnSqRetry = document.getElementById('btn-sq-retry');
      if (btnSqClose) btnSqClose.addEventListener('click', closeStageQuiz);
      if (btnSqDone) btnSqDone.addEventListener('click', closeStageQuiz);
      if (btnSqRetry) btnSqRetry.addEventListener('click', openStageQuiz);
      
      if (sqOptionsGrid) {
        sqOptionsGrid.addEventListener('click', (e) => {
          const btn = e.target.closest('.sq-opt-btn');
          if (!btn || btn.disabled) return;
          handleSqChoice(btn.dataset.sqOpt);
        });
      }

      // ============================================================
      // FEATURE 2: FLASHCARD + SPACED REPETITION SYSTEM (SRS · ANKI)
      // ============================================================
      const srsModal = document.getElementById('srs-modal');
      const srsPlayWrap = document.getElementById('srs-play-wrap');
      const srsDoneWrap = document.getElementById('srs-done-wrap');
      const srsCounter = document.getElementById('srs-counter');
      const btnSrsDir = document.getElementById('btn-srs-dir');
      const srsCardScene = document.getElementById('srs-card-scene');
      const srsFrontMain = document.getElementById('srs-front-main');
      const srsBackHanzi = document.getElementById('srs-back-hanzi');
      const srsBackPy = document.getElementById('srs-back-py');
      const srsBackVi = document.getElementById('srs-back-vi');
      const srsBackEx = document.getElementById('srs-back-ex');
      const btnSrsSpeak = document.getElementById('btn-srs-speak');
      const srsFlipCta = document.getElementById('srs-flip-cta');
      const btnSrsFlip = document.getElementById('btn-srs-flip');
      const srsRatingsGrid = document.getElementById('srs-ratings-grid');
      const srsDoneMsg = document.getElementById('srs-done-msg');
      const srsDueBadge = document.getElementById('srs-due-badge');

      let srsDir = 'zh2vi';
      let srsState = null;

      function computeNextInterval(entry, quality) {
        const prev = Number(entry && entry.interval) || 0;
        if (quality === 1) return 1;
        if (quality === 2) return Math.max(1, prev ? Math.round(prev * 1.2) : 1);
        if (quality === 3) {
          if (prev <= 0) return 1;
          if (prev === 1) return 3;
          if (prev <= 3) return 7;
          if (prev <= 7) return 14;
          return Math.min(60, Math.round(prev * 2));
        }
        if (prev <= 0) return 4;
        if (prev <= 4) return 10;
        if (prev <= 10) return 25;
        return Math.min(90, Math.round(prev * 2.4));
      }

      function getStarredWordList() {
        try {
          const br = window.__moyunBridge;
          const key = (br && br.STORAGE_KEYS && br.STORAGE_KEYS.starredWords) || 'moyun_starred_words_v1';
          const raw = localStorage.getItem(key);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr : [];
        } catch (_) {
          return [];
        }
      }

      function getStageActivityKey(kind, lv, stageIdx) {
        return `__stage_${kind}:${Number(lv) || 1}:${Number(stageIdx) || 0}`;
      }

      function recordStageActivity(kind, lv, stageIdx, pct = 0) {
        const srsMap = readSrsMap();
        const key = getStageActivityKey(kind, lv, stageIdx);
        const prev = srsMap[key] || {};
        const prevCount = Math.max(0, Math.floor(Number(prev.count) || 0));
        const nextCount = prevCount + 1;
        srsMap[key] = {
          count: nextCount,
          bestPct: Math.max(Number(prev.bestPct) || 0, Number(pct) || 0),
          updatedAt: Date.now(),
        };
        writeSrsMap(srsMap);
        return { count: nextCount, isFirst: prevCount === 0 };
      }

      function refreshStageActivityBadges(lv, stageIdx) {
        const br = window.__moyunBridge;
        const st = br && br.state;
        const curLv = lv !== undefined && lv !== null ? Number(lv) : (st ? Number(st.roadmapLevel) || 1 : 1);
        const curIdx = stageIdx !== undefined && stageIdx !== null
          ? Number(stageIdx)
          : (st && st.roadmapStageIdx !== null && st.roadmapStageIdx !== undefined ? Number(st.roadmapStageIdx) : null);
        if (curIdx === null) return;

        const srsMap = readSrsMap();
        const syncOne = (btnId, badgeId, kind) => {
          const btn = document.getElementById(btnId);
          const badge = document.getElementById(badgeId);
          if (!btn || !badge) return;
          const rec = srsMap[getStageActivityKey(kind, curLv, curIdx)];
          const count = Math.max(0, Math.floor(Number(rec && rec.count) || 0));
          btn.classList.toggle('is-done', count >= 1);
          badge.classList.toggle('hidden', count === 0);
          badge.textContent = count >= 1 ? `✓ ×${count}` : '';
        };
        syncOne('btn-rm-stage-quiz', 'rm-stage-quiz-badge', 'quiz');
        syncOne('btn-rm-stage-srs', 'rm-stage-srs-badge', 'srs');
      }

      function refreshSrsBadges() {
        refreshStageActivityBadges();
        if (!srsDueBadge) return;
        const starred = getStarredWordList();
        const srsMap = readSrsMap();
        const now = Date.now();
        let due = 0;
        starred.forEach((it) => {
          const w = String(it && (it.char || it.key || it.word) || '').trim();
          if (!w) return;
          const rec = srsMap[w];
          if (!rec || Number(rec.dueAt || 0) <= now) due++;
        });
        srsDueBadge.textContent = String(due);
        srsDueBadge.classList.toggle('hidden', due === 0);
      }

      function buildSrsCardItem(wordStr, fallbackVi, fallbackPy) {
        const rec = getWordRecord(wordStr);
        const vi = cleanViMeaning(rec, fallbackVi);
        const py = String((rec && (rec.pinyin || rec.py)) || fallbackPy || '').trim();
        let exZh = '', exVi = '';
        if (rec && Array.isArray(rec.exs) && rec.exs.length > 0) {
          exZh = String(rec.exs[0].zh || rec.exs[0].cn || '');
          exVi = String(rec.exs[0].vi || '');
        }
        return { word: wordStr, vi, py, exZh, exVi };
      }

      function openSrsSession(source) {
        if (!requireProFeature('Flashcard lật thẻ & Lặp lại ngắt quãng SRS')) return;
        const srsMap = readSrsMap();
        const now = Date.now();
        let cards = [];
        let label = '';
        let stageLv = null;
        let stageIdx = null;

        if (source === 'stage') {
          const data = getCurrentStageData();
          if (!data || !data.stageWords.length) return;
          stageLv = data.lv;
          stageIdx = data.stageIdx;
          label = formatStageLabel(data.lv, data.stageObj, data.stageIdx);
          cards = data.stageWords.map((it) => {
            const w = String(it && it.word ? it.word : it).trim();
            return buildSrsCardItem(w, it && it.vi, it && it.pinyin);
          }).filter((c) => c.word);
        } else {
          const starred = getStarredWordList();
          label = 'Ôn sao · SRS';
          const dueCards = [];
          const laterCards = [];
          starred.forEach((it) => {
            const w = String(it && (it.char || it.key || it.word) || '').trim();
            if (!w) return;
            const item = buildSrsCardItem(w, it.meaning || it.vi, it.pinyin);
            const rec = srsMap[w];
            if (!rec || Number(rec.dueAt || 0) <= now) dueCards.push(item);
            else laterCards.push(item);
          });
          cards = dueCards.length > 0 ? dueCards : laterCards.slice(0, 20);
        }

        if (!cards.length) {
          if (srsPlayWrap) srsPlayWrap.classList.add('hidden');
          if (srsDoneWrap) srsDoneWrap.classList.remove('hidden');
          if (srsDoneMsg) srsDoneMsg.textContent = 'Chưa có từ nào trong sổ Ôn sao để lật thẻ. Hãy gắn sao vài từ hoặc mở SRS từ một ải trong Lộ trình!';
          if (srsModal) {
            srsModal.classList.add('open');
            srsModal.setAttribute('aria-hidden', 'false');
          }
          return;
        }

        srsState = {
          source,
          lv: stageLv,
          stageIdx,
          label,
          queue: shuffleArr(cards),
          totalInitial: cards.length,
          reviewed: 0,
          flipped: false,
        };

        if (srsPlayWrap) srsPlayWrap.classList.remove('hidden');
        if (srsDoneWrap) srsDoneWrap.classList.add('hidden');
        if (srsModal) {
          srsModal.classList.add('open');
          srsModal.setAttribute('aria-hidden', 'false');
        }
        renderSrsCard();
      }

      function closeSrsModal() {
        if (srsModal) {
          srsModal.classList.remove('open');
          srsModal.setAttribute('aria-hidden', 'true');
        }
        srsState = null;
        refreshSrsBadges();
      }

      function renderSrsCard() {
        if (!srsState) return;
        if (!srsState.queue.length) {
          finishSrsSession();
          return;
        }
        const cur = srsState.queue[0];
        srsState.flipped = false;
        if (srsCardScene) srsCardScene.classList.remove('flipped');
        if (srsFlipCta) srsFlipCta.classList.remove('hidden');
        if (srsRatingsGrid) srsRatingsGrid.classList.add('hidden');

        if (srsCounter) {
          srsCounter.textContent = `${srsState.label} · Còn ${srsState.queue.length} thẻ (đã ôn ${srsState.reviewed})`;
        }
        if (btnSrsDir) {
          btnSrsDir.textContent = srsDir === 'zh2vi' ? 'Hán → Việt' : 'Việt → Hán';
        }

        if (srsFrontMain) {
          srsFrontMain.className = srsDir === 'zh2vi' ? 'srs-front-hanzi' : 'srs-front-vi';
          srsFrontMain.textContent = srsDir === 'zh2vi' ? cur.word : (cur.vi || cur.word);
        }
        if (srsBackHanzi) srsBackHanzi.textContent = cur.word;
        if (srsBackPy) srsBackPy.textContent = cur.py || '—';
        if (srsBackVi) srsBackVi.textContent = cur.vi || '—';
        if (srsBackEx) {
          if (cur.exZh) {
            srsBackEx.innerHTML = `<div style="font-family:var(--font-hanzi);font-size:1.05rem;color:var(--ink-deep);">${escHtml(cur.exZh)}</div><div>${escHtml(cur.exVi)}</div>`;
            srsBackEx.classList.remove('hidden');
          } else {
            srsBackEx.classList.add('hidden');
          }
        }

        const srsMap = readSrsMap();
        const entry = srsMap[cur.word] || null;
        const el1 = document.getElementById('srs-int-1');
        const el2 = document.getElementById('srs-int-2');
        const el3 = document.getElementById('srs-int-3');
        const el4 = document.getElementById('srs-int-4');
        if (el1) el1.textContent = 'Ôn lại ngay';
        if (el2) el2.textContent = `${computeNextInterval(entry, 2)} ngày`;
        if (el3) el3.textContent = `${computeNextInterval(entry, 3)} ngày`;
        if (el4) el4.textContent = `${computeNextInterval(entry, 4)} ngày`;
      }

      function flipSrsCard() {
        if (!srsState || !srsState.queue.length || srsState.flipped) return;
        srsState.flipped = true;
        if (srsCardScene) srsCardScene.classList.add('flipped');
        if (srsFlipCta) srsFlipCta.classList.add('hidden');
        if (srsRatingsGrid) srsRatingsGrid.classList.remove('hidden');
        const cur = srsState.queue[0];
        if (cur && typeof window.__moyunSpeak === 'function') {
          window.__moyunSpeak(cur.word, null, { silentFail: true });
        }
      }

      function rateSrsCard(q) {
        if (!srsState || !srsState.queue.length || !srsState.flipped) return;
        const cur = srsState.queue.shift();
        const srsMap = readSrsMap();
        const prev = srsMap[cur.word] || { interval: 0, reps: 0 };
        const nextDays = computeNextInterval(prev, q);
        const now = Date.now();
        srsMap[cur.word] = {
          interval: nextDays,
          reps: q === 1 ? 0 : (Number(prev.reps) || 0) + 1,
          dueAt: now + nextDays * DAY_MS,
          updatedAt: now,
        };
        writeSrsMap(srsMap);

        if (q === 1) {
          const insertAt = Math.min(2, srsState.queue.length);
          srsState.queue.splice(insertAt, 0, cur);
        } else {
          srsState.reviewed++;
        }
        renderSrsCard();
      }

      function finishSrsSession() {
        if (!srsState) return;
        const reviewed = srsState.reviewed;
        if (srsPlayWrap) srsPlayWrap.classList.add('hidden');
        if (srsDoneWrap) srsDoneWrap.classList.remove('hidden');
        let bonusTxt = '';
        let stageCountTxt = '';
        const minForBonus = Math.min(5, Math.max(1, Number(srsState.totalInitial) || 5));
        const qualified = reviewed >= minForBonus;
        let canAwardSc = false;

        if (srsState.source === 'stage' && srsState.stageIdx !== null) {
          const rec = recordStageActivity('srs', srsState.lv, srsState.stageIdx);
          stageCountTxt = ` (Ải này: ✓ ×${rec.count})`;
          // Anti-spam: only award SC on the first completed SRS round per stage
          canAwardSc = qualified && rec.isFirst;
          if (qualified && !rec.isFirst) {
            bonusTxt = ' SC chỉ thưởng lần đầu mỗi ải để tránh spam.';
          }
        } else if (qualified) {
          // Starred SRS anti-spam: at most 1 SC bonus per calendar day
          const today = new Date().toISOString().slice(0, 10);
          const srsMap = readSrsMap();
          const prev = srsMap.__starred_srs_sc || {};
          if (prev.lastDate !== today) {
            canAwardSc = true;
            srsMap.__starred_srs_sc = { lastDate: today, count: (Number(prev.count) || 0) + 1, updatedAt: Date.now() };
            writeSrsMap(srsMap);
          } else {
            bonusTxt = ' Hôm nay đã nhận thưởng SRS Ôn sao rồi (tối đa 1 lần/ngày).';
          }
        }

        if (canAwardSc && window.__moyunBridge && window.__moyunBridge.awardCredits) {
          window.__moyunBridge.awardCredits(10);
          bonusTxt = ' Thưởng +10 Social Credits!';
        }
        if (window.MoyunAccount && window.MoyunAccount.saveCloudNow) {
          window.MoyunAccount.saveCloudNow(true);
        }
        if (srsDoneMsg) {
          srsDoneMsg.textContent = `Bạn đã hoàn thành ${reviewed} thẻ SRS${stageCountTxt}. Lịch ôn tập đã được tự động đồng bộ Cloud.${bonusTxt}`;
        }
        refreshSrsBadges();
      }

      const btnStarredSrs = document.getElementById('btn-starred-srs');
      const btnRmSrs = document.getElementById('btn-rm-stage-srs');
      if (btnStarredSrs) btnStarredSrs.addEventListener('click', () => openSrsSession('starred'));
      if (btnRmSrs) btnRmSrs.addEventListener('click', () => openSrsSession('stage'));

      const btnSrsClose = document.getElementById('btn-srs-close');
      const btnSrsDoneClose = document.getElementById('btn-srs-done-close');
      if (btnSrsClose) btnSrsClose.addEventListener('click', closeSrsModal);
      if (btnSrsDoneClose) btnSrsDoneClose.addEventListener('click', closeSrsModal);
      if (srsModal) srsModal.addEventListener('click', (e) => { if (e.target === srsModal) closeSrsModal(); });
      if (srsCardScene) {
        srsCardScene.addEventListener('click', (e) => {
          if (e.target.closest('#btn-srs-speak')) return;
          flipSrsCard();
        });
      }
      if (btnSrsFlip) btnSrsFlip.addEventListener('click', flipSrsCard);
      if (btnSrsDir) {
        btnSrsDir.addEventListener('click', () => {
          srsDir = srsDir === 'zh2vi' ? 'vi2zh' : 'zh2vi';
          renderSrsCard();
        });
      }
      if (btnSrsSpeak) {
        btnSrsSpeak.addEventListener('click', (e) => {
          e.stopPropagation();
          if (srsState && srsState.queue[0] && typeof window.__moyunSpeak === 'function') {
            window.__moyunSpeak(srsState.queue[0].word, btnSrsSpeak);
          }
        });
      }
      if (srsRatingsGrid) {
        srsRatingsGrid.addEventListener('click', (e) => {
          const btn = e.target.closest('.srs-rate-btn');
          if (!btn) return;
          rateSrsCard(Number(btn.dataset.q));
        });
      }

      document.addEventListener('keydown', (e) => {
        if (sqModal && sqModal.classList.contains('open') && sqState && !sqState.locked) {
          const k = e.key.toLowerCase();
          const map = { '1': 0, 'a': 0, '2': 1, 'b': 1, '3': 2, 'c': 2 };
          if (k in map && sqState.currentOptions && sqState.currentOptions[map[k]]) {
            e.preventDefault();
            handleSqChoice(sqState.currentOptions[map[k]]);
          } else if (k === 'escape') {
            closeStageQuiz();
          }
          return;
        }
        if (srsModal && srsModal.classList.contains('open') && srsState) {
          if (e.code === 'Space' && !srsState.flipped) {
            e.preventDefault();
            flipSrsCard();
          } else if (srsState.flipped && ['1', '2', '3', '4'].includes(e.key)) {
            e.preventDefault();
            rateSrsCard(Number(e.key));
          } else if (e.key === 'Escape') {
            closeSrsModal();
          }
        }
      });

      // ============================================================
      // FEATURE 3: CORE HSK 1-3 GRAMMAR BOOK (45 STRUCTURES · PRO)
      // ============================================================
      const GRAMMAR_DATA = [
        { lv: 1, title: '是 · Câu phán đoán "là"', formula: 'Chủ ngữ + 是 + Danh từ', ex: [['我是越南学生。', 'Wǒ shì Yuènán xuésheng.', 'Tôi là học sinh Việt Nam.'], ['这不是我的书。', 'Zhè bú shì wǒ de shū.', 'Đây không phải sách của tôi.']], pitfall: 'Không dùng 是 trước tính từ đơn thuần (Sai: 我是很忙 → Đúng: 我很忙).' },
        { lv: 1, title: '吗 · Câu hỏi Có / Không', formula: 'Câu trần thuật + 吗？', ex: [['你喝咖啡吗？', 'Nǐ hē kāfēi ma?', 'Bạn có uống cà phê không?'], ['今天冷吗？', 'Jīntiān lěng ma?', 'Hôm nay trời có lạnh không?']], pitfall: 'Không ghép 吗 với từ để hỏi (什么/哪儿/谁) hoặc câu chính phản (Sai: 你爱不爱我吗？).' },
        { lv: 1, title: '的 · Trợ từ định ngữ (của)', formula: 'Định ngữ + 的 + Danh từ trung tâm', ex: [['这是我朋友的手机。', 'Zhè shì wǒ péngyou de shǒujī.', 'Đây là điện thoại của bạn tôi.'], ['很漂亮的衣服', 'hěn piàoliang de yīfu', 'bộ quần áo rất đẹp']], pitfall: 'Trật tự ngược với tiếng Việt: thành phần mô tả luôn đứng TRƯỚC danh từ chính.' },
        { lv: 1, title: '有 / 没有 · Có / Không có', formula: 'Chủ ngữ + 有 / 没有 + Tân ngữ', ex: [['我有一个弟弟。', 'Wǒ yǒu yí gè dìdi.', 'Tôi có một người em trai.'], ['我现在没有时间。', 'Wǒ xiànzài méiyǒu shíjiān.', 'Bây giờ tôi không có thời gian.']], pitfall: 'Phủ định của 有 luôn là 没有, tuyệt đối không nói 不有.' },
        { lv: 1, title: '在 + Địa điểm · Ở đâu / Làm gì ở đâu', formula: 'Chủ ngữ + 在 + Địa điểm (+ Động từ)', ex: [['我在图书馆学习中文。', 'Wǒ zài túshūguǎn xuéxí Zhōngwén.', 'Tôi học tiếng Trung ở thư viện.'], ['猫在椅子下面。', 'Māo zài yǐzi xiàmiàn.', 'Con mèo ở dưới ghế.']], pitfall: 'Cụm "在 + nơi chốn" phải đặt TRƯỚC động từ, không đặt cuối câu như tiếng Việt.' },
        { lv: 1, title: '很 + Tính từ · Vị ngữ tính từ', formula: 'Chủ ngữ + 很 / 非常 / 真 + Tính từ', ex: [['今天的乌龙茶很好喝。', 'Jīntiān de wūlóngchá hěn hǎohē.', 'Trà ô long hôm nay ngon lắm.'], ['中文不难。', 'Zhōngwén bù nán.', 'Tiếng Trung không khó.']], pitfall: 'Câu khẳng định dùng tính từ làm vị ngữ thường cần 很 để tự nhiên (không mang nghĩa "rất" mạnh).' },
        { lv: 1, title: '不 vs 没 · Phủ định', formula: '不 + Động từ/Tính từ (hiện tại/tương lai) | 没(有) + Động từ (quá khứ)', ex: [['我明天不去公司。', 'Wǒ míngtiān bú qù gōngsī.', 'Ngày mai tôi không đến công ty.'], ['昨天我没吃晚饭。', 'Zuótiān wǒ méi chī wǎnfàn.', 'Hôm qua tôi không ăn tối.']], pitfall: 'Hành động đã không xảy ra trong quá khứ dùng 没, không dùng 不 và bỏ 了 cuối câu.' },
        { lv: 1, title: 'Số từ + Lượng từ + Danh từ', formula: 'Số từ / 这 / 那 + Lượng từ (个/本/杯...) + Danh từ', ex: [['给我两杯冰美式。', 'Gěi wǒ liǎng bēi bīng měishì.', 'Cho tôi hai ly Americano đá.'], ['那本书很有意思。', 'Nà běn shū hěn yǒu yìsi.', 'Cuốn sách kia rất thú vị.']], pitfall: 'Số 2 đứng trước lượng từ đọc là 两 (liǎng), không nói 二个人.' },
        { lv: 1, title: '想 / 要 · Muốn / Cần', formula: 'Chủ ngữ + 想 (nghĩ muốn) / 要 (muốn, sẽ) + Động từ', ex: [['我想去中国旅游。', 'Wǒ xiǎng qù Zhōngguó lǚyóu.', 'Tôi muốn đi Trung Quốc du lịch.'], ['我要买一台新电脑。', 'Wǒ yào mǎi yì tái xīn diànnǎo.', 'Tôi muốn/cần mua một chiếc máy tính mới.']], pitfall: 'Phủ định của 要 (muốn) là 不想; 不要 thường mang nghĩa khuyên ngăn "đừng".' },
        { lv: 1, title: '会 · Biết (kỹ năng) / Sẽ', formula: 'Chủ ngữ + 会 + Động từ', ex: [['我会说一点儿汉语。', 'Wǒ huì shuō yìdiǎnr Hànyǔ.', 'Tôi biết nói một chút tiếng Trung.'], ['明天会下雨吗？', 'Míngtiān huì xiàyǔ ma?', 'Ngày mai trời có mưa không?']], pitfall: 'Phân biệt 会 (biết qua học tập) với 知道 (biết thông tin/sự việc).' },
        { lv: 1, title: '能 / 可以 · Có thể / Được phép', formula: 'Chủ ngữ + 能 / 可以 + Động từ', ex: [['我能坐这儿吗？', 'Wǒ néng zuò zhèr ma?', 'Tôi có thể ngồi đây không?'], ['这里不可以抽烟。', 'Zhèlǐ bù kěyǐ chōuyān.', 'Ở đây không được phép hút thuốc.']], pitfall: 'Từ chối lời xin phép lịch sự dùng 不能 hoặc 不行, ít dùng 不可以 khi nói trực tiếp.' },
        { lv: 1, title: 'Trạng ngữ thời gian', formula: 'Chủ ngữ + Thời gian + Động từ (hoặc Thời gian + Chủ ngữ + Động từ)', ex: [['我每天晚上十点睡觉。', 'Wǒ měitiān wǎnshang shí diǎn shuìjiào.', 'Mỗi tối tôi đi ngủ lúc 10 giờ.'], ['周末我们去看电影吧。', 'Zhōumò wǒmen qù kàn diànyǐng ba.', 'Cuối tuần chúng ta đi xem phim nhé.']], pitfall: 'Thời gian luôn đứng TRƯỚC động từ, không bao giờ đứng cuối câu như tiếng Việt.' },
        { lv: 1, title: '了 (cuối câu) · Sự thay đổi trạng thái', formula: 'Câu + 了', ex: [['天气变冷了。', 'Tiānqì biàn lěng le.', 'Trời trở lạnh rồi.'], ['我不抽烟了。', 'Wǒ bù chōuyān le.', 'Tôi bỏ thuốc lá rồi (không hút nữa).']], pitfall: 'Khi dùng "不 + V + 了" mang nghĩa "không làm gì nữa", khác với 没 + V.' },
        { lv: 1, title: '呢 · Hỏi ngược / Hỏi vị trí', formula: 'Danh từ + 呢？ ("...thì sao?" / "...ở đâu?")', ex: [['我很好，你呢？', 'Wǒ hěn hǎo, nǐ ne?', 'Tôi rất khỏe, còn bạn thì sao?'], ['我的耳机呢？', 'Wǒ de ěrjī ne?', 'Tai nghe của tôi đâu rồi?']], pitfall: '呢 dùng để hỏi tắt khi ngữ cảnh đã rõ, không cần lặp lại cả câu.' },
        { lv: 1, title: '吧 · Trợ từ đề nghị / phỏng đoán', formula: 'Câu + 吧', ex: [['我们一起去健身吧！', 'Wǒmen yìqǐ qù jiànshēn ba!', 'Chúng ta cùng đi tập gym đi!'], ['你累了吧，快休息。', 'Nǐ lèi le ba, kuài xiūxi.', 'Bạn mệt rồi nhỉ, mau nghỉ ngơi đi.']], pitfall: 'Đặt cuối câu để làm giọng điệu mềm mại, rủ rê hoặc đoán chừng nhẹ nhàng.' },
        { lv: 2, title: 'Câu hỏi chính phản (A 不 A / A 没 A)', formula: 'Chủ ngữ + Động/Tính từ + 不/没 + Động/Tính từ', ex: [['你知不知道这件事？', 'Nǐ zhī bù zhīdào zhè jiàn shì?', 'Bạn có biết chuyện này không?'], ['你爱不爱我？', 'Nǐ ài bú ài wǒ?', 'Bạn có yêu tôi không?']], pitfall: 'TUYỆT ĐỐI không thêm 吗 ở cuối câu chính phản (Sai: 你爱不爱我吗？).' },
        { lv: 2, title: '正在 / 在...呢 · Hành động đang diễn ra', formula: 'Chủ ngữ + (正)在 + Động từ + Tân ngữ (+ 呢)', ex: [['我正在写作业呢。', 'Wǒ zhèngzài xiě zuòyè ne.', 'Tôi đang làm bài tập đây.'], ['他在听中文歌。', 'Tā zài tīng Zhōngwén gē.', 'Anh ấy đang nghe nhạc Trung.']], pitfall: 'Không dùng 了 ở cuối câu đang diễn ra (Sai: 我正在吃饭了).' },
        { lv: 2, title: 'Câu so sánh hơn với 比', formula: 'A + 比 + B + Tính từ (+ 一点儿 / 得多 / Cụm số)', ex: [['今天比昨天冷得多。', 'Jīntiān bǐ zuótiān lěng de duō.', 'Hôm nay lạnh hơn hôm qua nhiều.'], ['他比我大两岁。', 'Tā bǐ wǒ dà liǎng suì.', 'Anh ấy lớn hơn tôi hai tuổi.']], pitfall: 'Không dùng 很 / 非常 trước tính từ trong câu chữ 比 (Sai: 今天比昨天很冷).' },
        { lv: 2, title: '没有 · So sánh không bằng', formula: 'A + 没有 + B + (那么) + Tính từ', ex: [['河内没有北京那么冷。', 'Hénèi méiyǒu Běijīng nàme lěng.', 'Hà Nội không lạnh bằng Bắc Kinh.'], ['我唱得没有你好听。', 'Wǒ chàng de méiyǒu nǐ hǎotīng.', 'Tôi hát không hay bằng bạn.']], pitfall: 'Không dùng 不比 để dịch "không bằng" thông thường; 不比 mang nghĩa phản bác "chẳng kém gì".' },
        { lv: 2, title: '了 (sau động từ) · Hành động đã hoàn thành', formula: 'Chủ ngữ + Động từ + 了 + (Số lượng) + Tân ngữ', ex: [['我买了一杯乌龙茶。', 'Wǒ mǎi le yì bēi wūlóngchá.', 'Tôi đã mua một ly trà ô long.'], ['他看了三个小时电影。', 'Tā kàn le sān gè xiǎoshí diànyǐng.', 'Anh ấy đã xem phim suốt 3 tiếng.']], pitfall: 'Tân ngữ sau V+了 thường cần có định ngữ/số lượng để câu trọn ý.' },
        { lv: 2, title: '过 · Từng trải nghiệm trong quá khứ', formula: 'Chủ ngữ + Động từ + 过 + Tân ngữ (Phủ định: 没 + V + 过)', ex: [['我去过上海两次。', 'Wǒ qù guo Shànghǎi liǎng cì.', 'Tôi đã từng đi Thượng Hải hai lần.'], ['我没吃过北京烤鸭。', 'Wǒ méi chī guo Běijīng kǎoyā.', 'Tôi chưa từng ăn vịt quay Bắc Kinh.']], pitfall: 'Khi phủ định với 没, vẫn phải GIỮ chữ 过 (khác với 了 phải bỏ khi có 没).' },
        { lv: 2, title: '因为...所以... · Bởi vì... nên...', formula: '因为 + Nguyên nhân，所以 + Kết quả', ex: [['因为下雨，所以我没去跑步。', 'Yīnwèi xiàyǔ, suǒyǐ wǒ méi qù pǎobù.', 'Vì trời mưa nên tôi không đi chạy bộ.'], ['因为太忙了，所以忘了回消息。', 'Yīnwèi tài máng le, suǒyǐ wàng le huí xiāoxi.', 'Vì bận quá nên quên nhắn tin lại.']], pitfall: 'Nếu 2 vế cùng chủ ngữ, chủ ngữ có thể đặt trước hoặc sau 因为.' },
        { lv: 2, title: '虽然...但是... · Tuy... nhưng...', formula: '虽然 + Vế 1，但是 + Vế 2', ex: [['虽然汉字很难，但是很有趣。', 'Suīrán Hànzì hěn nán, dànshì hěn yǒuqù.', 'Tuy chữ Hán rất khó nhưng rất thú vị.'], ['虽然很累，但我还是坚持学习。', 'Suīrán hěn lèi, dàn wǒ háishi jiānchí xuéxí.', 'Tuy rất mệt nhưng tôi vẫn kiên trì học.']], pitfall: 'Trong tiếng Trung, 虽然 và 但是 thường đi thành cặp cùng lúc (tiếng Anh chỉ dùng 1 trong 2).' },
        { lv: 2, title: '得 · Bổ ngữ trạng thái (đánh giá mức độ)', formula: 'Chủ ngữ + (Tân ngữ) + Động từ + 得 + 很 + Tính từ', ex: [['你汉字写得很漂亮！', 'Nǐ Hànzì xiě de hěn piàoliang!', 'Bạn viết chữ Hán đẹp quá!'], ['他汉语说得非常流利。', 'Tā Hànyǔ shuō de fēicháng liúlì.', 'Anh ấy nói tiếng Trung rất trôi chảy.']], pitfall: 'Nếu động từ có tân ngữ phải lặp lại động từ (说汉语说得很好) hoặc đưa tân ngữ lên trước.' },
        { lv: 2, title: '着 · Trạng thái đang duy trì', formula: 'Chủ ngữ + Động từ + 着 (+ Tân ngữ)', ex: [['门开着呢。', 'Mén kāi zhe ne.', 'Cửa đang mở đấy.'], ['他穿着一件黑色外套。', 'Tā chuān zhe yí jiàn hēisè wàitào.', 'Anh ấy đang mặc một chiếc áo khoác đen.']], pitfall: '着 nhấn mạnh trạng thái tĩnh kéo dài, khác với 正在 nhấn mạnh hành động đang diễn tiến.' },
        { lv: 2, title: '要 / 快要 / 就要...了 · Sắp sửa', formula: '(Thời gian) + 快(要) / 就要 + Động từ + 了', ex: [['快要考试了，我要认真复习。', 'Kuàiyào kǎoshì le, wǒ yào rènzhēn fùxí.', 'Sắp thi rồi, tôi phải ôn tập nghiêm túc.'], ['下个月我就要去北京了。', 'Xià gè yuè wǒ jiùyào qù Běijīng le.', 'Tháng sau tôi sắp đi Bắc Kinh rồi.']], pitfall: 'Khi câu có mốc thời gian cụ thể phía trước (như 下个月), bắt buộc dùng 就要...了, không dùng 快要.' },
        { lv: 2, title: '从...到... · Từ... đến...', formula: '从 + Thời gian/Địa điểm A + 到 + B', ex: [['从河内到胡志明市坐飞机两小时。', 'Cóng Hénèi dào Húzhìmíngshì zuò fēijī liǎng xiǎoshí.', 'Từ Hà Nội đến TP.HCM đi máy bay mất 2 tiếng.'], ['我从八点学到十点。', 'Wǒ cóng bā diǎn xué dào shí diǎn.', 'Tôi học từ 8 giờ đến 10 giờ.']], pitfall: 'Có thể dùng cho cả không gian lẫn thời gian.' },
        { lv: 2, title: '离 · Khoảng cách từ A đến B', formula: 'A + 离 + B + 很近 / 很远 / Số khoảng cách', ex: [['我家离健身房很近。', 'Wǒ jiā lí jiànshēnfáng hěn jìn.', 'Nhà tôi cách phòng gym rất gần.'], ['学校离这里有五公里。', 'Xuéxiào lí zhèlǐ yǒu wǔ gōnglǐ.', 'Trường học cách đây 5 km.']], pitfall: 'Không dùng 从 thay cho 离 khi nói khoảng cách tĩnh (Sai: 我家从学校很近).' },
        { lv: 2, title: '还是 vs 或者 · "Hoặc / Hay là"', formula: '还是 (dùng trong câu hỏi lựa chọn) | 或者 (dùng trong câu trần thuật)', ex: [['你喝茶还是喝咖啡？', 'Nǐ hē chá háishi hē kāfēi?', 'Bạn uống trà hay uống cà phê?'], ['周末我打算看书或者打游戏。', 'Zhōumò wǒ dǎsuàn kànshū huòzhě dǎ yóuxì.', 'Cuối tuần tôi định đọc sách hoặc chơi game.']], pitfall: 'Người Việt hay nhầm dùng 或者 trong câu hỏi — nhớ: có dấu hỏi (?) thì ưu tiên 还是.' },
        { lv: 2, title: 'Bổ ngữ thời lượng (Làm trong bao lâu)', formula: 'Chủ ngữ + Động từ + (了) + Thời lượng + (的) + Tân ngữ', ex: [['我每天练半个小时汉字。', 'Wǒ měitiān liàn bàn gè xiǎoshí Hànzì.', 'Mỗi ngày tôi luyện viết chữ Hán nửa tiếng.'], ['我学中文学了一年了。', 'Wǒ xué Zhōngwén xué le yì nián le.', 'Tôi đã học tiếng Trung được một năm rồi.']], pitfall: 'Nếu động từ mang tân ngữ chung (吃饭, 睡觉, 游泳), phải chèn thời lượng vào giữa (睡了八个小时觉).' },
        { lv: 3, title: 'Câu chữ 把 · Xử lý tác động lên đối tượng', formula: 'Chủ ngữ + 把 + Tân ngữ xác định + Động từ + Thành phần khác (了/完/好/在...)', ex: [['请把手机放到桌子上。', 'Qǐng bǎ shǒujī fàng dào zhuōzi shàng.', 'Xin hãy đặt điện thoại lên bàn.'], ['我把今天的生词都背完了。', 'Wǒ bǎ jīntiān de shēngcí dōu bèi wán le.', 'Tôi đã học thuộc hết từ mới hôm nay rồi.']], pitfall: 'Sau động từ trong câu chữ 把 KHÔNG BAO GIỜ để trơ 1 động từ đơn (Sai: 我把书看 → Đúng: 我把书看完了).' },
        { lv: 3, title: 'Câu bị động với 被 / 叫 / 让', formula: 'Chủ ngữ (bị tác động) + 被 + (Tác nhân) + Động từ + Thành phần khác', ex: [['我的蛋糕被弟弟吃了。', 'Wǒ de dàngāo bèi dìdi chī le.', 'Bánh ngọt của tôi bị em trai ăn mất rồi.'], ['他的手机被人偷走了。', 'Tā de shǒujī bèi rén tōuzǒu le.', 'Điện thoại anh ấy bị người ta lấy trộm mất.']], pitfall: 'Phủ định 没 hoặc phó từ (已经/都) phải đặt TRƯỚC chữ 被, không đặt sau 被.' },
        { lv: 3, title: 'Bổ ngữ kết quả (完/懂/见/错/好/到)', formula: 'Động từ + Kết quả (完/懂/见/错/到/好)', ex: [['我听懂了老师的话。', 'Wǒ tīngdǒng le lǎoshī de huà.', 'Tôi nghe hiểu lời thầy nói rồi.'], ['不好意思，我写错了一个字。', 'Bù hǎoyìsi, wǒ xiěcuò le yí gè zì.', 'Xin lỗi, tôi viết sai mất một chữ.']], pitfall: 'Bổ ngữ kết quả dính liền sau động từ, 了 đứng sau cả cụm (写错了, không phải 写了错).' },
        { lv: 3, title: 'Bổ ngữ khả năng (V + 得/不 + Kết quả)', formula: 'Động từ + 得 (làm được) / 不 (không làm được) + Kết quả', ex: [['这些字你看得清楚吗？', 'Zhèxiē zì nǐ kàn de qīngchu ma?', 'Mấy chữ này bạn nhìn có rõ không?'], ['作业太多了，我今天做不完。', 'Zuòyè tài duō le, wǒ jīntiān zuò bu wán.', 'Bài tập nhiều quá, hôm nay tôi làm không xong.']], pitfall: 'Không dùng đồng thời 能 với dạng phủ định V+不+KQ (Sai: 我不能做不完).' },
        { lv: 3, title: 'Bổ ngữ xu hướng đơn (来 / 去)', formula: 'Động từ + (Địa điểm) + 来 (hướng về người nói) / 去 (ra xa người nói)', ex: [['外面冷，快进来吧！', 'Wàimiàn lěng, kuài jìnlái ba!', 'Ngoài trời lạnh lắm, mau vào đây đi!'], ['他已经回宿舍去了。', 'Tā yǐjīng huí sùshè qù le.', 'Anh ấy đã về ký túc xá rồi.']], pitfall: 'Nếu tân ngữ là NƠI CHỐN (宿舍, 家), bắt buộc đặt giữa động từ và 来/去 (回家去, không nói 回去家).' },
        { lv: 3, title: 'Bổ ngữ xu hướng kép (进来/出去/起来/下来)', formula: 'Động từ + 上/下/进/出/回/过/起 + 来/去', ex: [['他拿出来一本笔记本。', 'Tā náchūlái yì běn bǐjìběn.', 'Anh ấy lấy ra một cuốn sổ tay.'], ['大家突然笑了起来。', 'Dàjiā tūrán xiào le qǐlái.', 'Mọi người bỗng nhiên bật cười.']], pitfall: 'V + 起来 còn có nghĩa mở rộng là "bắt đầu làm gì đó" (như 哭起来, 热起来).' },
        { lv: 3, title: '如果...就... · Nếu... thì...', formula: '如果 + Điều kiện，(Chủ ngữ) + 就 + Kết quả', ex: [['如果你有空，我们就去喝茶。', 'Rúguǒ nǐ yǒukòng, wǒmen jiù qù hēchá.', 'Nếu bạn rảnh thì chúng ta đi uống trà.'], ['如果明天不下雨，我就去爬山。', 'Rúguǒ míngtiān bú xiàyǔ, wǒ jiù qù páshān.', 'Nếu ngày mai không mưa thì tôi đi leo núi.']], pitfall: 'Chữ 就 phải đứng SAU chủ ngữ vế 2 (我们就去, tuyệt đối không nói 就我们去).' },
        { lv: 3, title: '不但...而且... · Không những... mà còn...', formula: '不但 + Vế 1，而且 + Vế 2', ex: [['他不但会写汉字，而且写得很快。', 'Tā búdàn huì xiě Hànzì, érqiě xiě de hěn kuài.', 'Anh ấy không những biết viết chữ Hán mà còn viết rất nhanh.'], ['这家店不但便宜，而且很好吃。', 'Zhè jiā diàn búdàn piányi, érqiě hěn hǎochī.', 'Quán này không những rẻ mà còn rất ngon.']], pitfall: 'Cùng 1 chủ ngữ: đặt chủ ngữ TRƯỚC 不但. Khác chủ ngữ: đặt chủ ngữ SAU 不但.' },
        { lv: 3, title: '一边...一边... · Vừa... vừa...', formula: 'Chủ ngữ + 一边 + Động từ 1，一边 + Động từ 2', ex: [['我喜欢一边听音乐一边练字。', 'Wǒ xǐhuan yìbiān tīng yīnyuè yìbiān liànzì.', 'Tôi thích vừa nghe nhạc vừa luyện chữ.'], ['别一边走路一边看手机。', 'Bié yìbiān zǒulù yìbiān kàn shǒujī.', 'Đừng vừa đi đường vừa xem điện thoại.']], pitfall: 'Chỉ dùng cho 2 hành động CÓ THỂ diễn ra cùng lúc; 2 tính chất dùng 又...又...' },
        { lv: 3, title: '越...越... · Càng... càng...', formula: 'Chủ ngữ + 越 + A + 越 + B (hoặc 越来越 + Tính từ)', ex: [['你的中文说得越来越流利了。', 'Nǐ de Zhōngwén shuō de yuèláiyuè liúlì le.', 'Tiếng Trung của bạn nói càng ngày càng trôi chảy rồi.'], ['天气越冷，我越想喝热茶。', 'Tiānqì yuè lěng, wǒ yuè xiǎng hē rèchá.', 'Trời càng lạnh tôi càng muốn uống trà nóng.']], pitfall: 'Không thêm 很 sau 越来越 (Sai: 越来越很忙 → Đúng: 越来越忙).' },
        { lv: 3, title: '一...就... · Hễ... là... / Vừa... đã...', formula: 'Chủ ngữ + 一 + Động từ 1 + 就 + Động từ 2', ex: [['我一回到家就打开电脑。', 'Wǒ yì huídào jiā jiù dǎkāi diànnǎo.', 'Tôi vừa về tới nhà là mở máy tính ngay.'], ['他一喝咖啡就睡不着。', 'Tā yì hē kāfēi jiù shuìbuzháo.', 'Anh ấy hễ uống cà phê là mất ngủ.']], pitfall: 'Cực hay dùng để diễn tả 2 hành động nối tiếp sát nút hoặc điều kiện tất yếu.' },
        { lv: 3, title: '除了...以外，都 / 还... · Ngoài... ra', formula: '除了 + A (+ 以外)，都 (trừ A ra) / 还 (bao gồm cả A)', ex: [['除了周日以外，我每天都去健身。', 'Chúle Zhōurì yǐwài, wǒ měitiān dōu qù jiànshēn.', 'Trừ Chủ nhật ra, ngày nào tôi cũng đi gym.'], ['除了英语以外，我还学中文。', 'Chúle Yīngyǔ yǐwài, wǒ hái xué Zhōngwén.', 'Ngoài tiếng Anh ra, tôi còn học thêm tiếng Trung.']], pitfall: 'Nhìn vế sau để phân biệt nghĩa: có 都 = loại trừ; có 还/也 = bao gồm thêm.' },
        { lv: 3, title: '才 vs 就 · Muộn/Ít vs Sớm/Nhanh', formula: 'Thời gian/Số lượng + 才 (chậm, khó, ít) / 就 (sớm, nhanh, dễ) + Động từ', ex: [['他八点才起床。', 'Tā bā diǎn cái qǐchuáng.', 'Tận 8 giờ anh ấy mới chịu thức dậy.'], ['我六点就起床了。', 'Wǒ liù diǎn jiù qǐchuáng le.', 'Mới 6 giờ tôi đã thức dậy rồi.']], pitfall: 'Câu dùng 才 thường KHÔNG thêm 了 ở cuối câu; câu dùng 就 hay đi kèm 了.' },
        { lv: 3, title: '先...再...然后... · Trước tiên... sau đó... rồi...', formula: '先 + Hành động 1，再 + Hành động 2，然后 + Hành động 3', ex: [['先背生词，再练写字，然后做测验。', 'Xiān bèi shēngcí, zài liàn xiězì, ránhòu zuò cèyàn.', 'Trước tiên thuộc từ mới, rồi luyện viết, sau đó làm bài kiểm tra.'], ['你先休息一下，再继续工作吧。', 'Nǐ xiān xiūxi yíxià, zài jìxù gōngzuò ba.', 'Bạn nghỉ chút đã rồi hẵng làm việc tiếp nhé.']], pitfall: '再 dùng cho hành động CHƯA xảy ra (tương lai); hành động đã lặp lại trong quá khứ dùng 又.' },
        { lv: 3, title: '是...的 · Nhấn mạnh Thời gian / Địa điểm / Cách thức', formula: 'Chủ ngữ + 是 + [Thời gian / Nơi chốn / Phương thức] + Động từ + 的', ex: [['我是去年开始学中文的。', 'Wǒ shì qùnián kāishǐ xué Zhōngwén de.', 'Tôi bắt đầu học tiếng Trung là vào năm ngoái.'], ['你是怎么来河内的？', 'Nǐ shì zěnme lái Hénèi de?', 'Bạn đến Hà Nội bằng cách nào vậy?']], pitfall: 'Chỉ dùng cho sự việc ĐÃ XẢY RA để nhấn mạnh chi tiết (khi nào, ở đâu, bằng cách nào, ai làm).' }
      ];

      const grModal = document.getElementById('grammar-modal');
      const grList = document.getElementById('grammar-list');
      const grSearch = document.getElementById('grammar-search-input');
      const grClear = document.getElementById('btn-grammar-search-clear');
      const grPills = document.getElementById('grammar-level-pills');
      const grCountText = document.getElementById('grammar-count-text');
      const grWbwBtn = document.getElementById('btn-grammar-wbw-toggle');

      const GRAMMAR_WBW_KEY = 'moyun_grammar_wbw_v1';
      let grLevel = 'all';
      let grQuery = '';
      let grWbwEnabled = true;
      try {
        const savedWbw = localStorage.getItem(GRAMMAR_WBW_KEY);
        if (savedWbw === '0' || savedWbw === 'false') grWbwEnabled = false;
      } catch (_) {}

      let grammarHandbookData = null;
      let grammarHandbookPromise = null;

      function getActiveGrammarData() {
        return Array.isArray(grammarHandbookData) && grammarHandbookData.length ? grammarHandbookData : GRAMMAR_DATA;
      }

      function loadGrammarHandbook() {
        if (grammarHandbookData) return Promise.resolve(grammarHandbookData);
        if (grammarHandbookPromise) return grammarHandbookPromise;
        grammarHandbookPromise = fetch('./data/grammar-handbook.json?v=20261231-2', { cache: 'no-cache' })
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            if (Array.isArray(json) && json.length) {
              grammarHandbookData = json;
            }
            return getActiveGrammarData();
          })
          .catch(() => {
            grammarHandbookPromise = null;
            return getActiveGrammarData();
          });
        return grammarHandbookPromise;
      }

      function syncWbwToggleUi() {
        const btn = document.getElementById('btn-grammar-wbw-toggle') || grWbwBtn;
        if (!btn) return;
        btn.classList.toggle('is-on', grWbwEnabled);
        btn.setAttribute('aria-pressed', grWbwEnabled ? 'true' : 'false');
        btn.textContent = grWbwEnabled ? 'Phân tích từng từ: Bật' : 'Phân tích từng từ: Tắt';
      }
      syncWbwToggleUi();

      function normalizeStr(s) {
        return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      }

      function normalizeGrammarEx(rawEx) {
        if (Array.isArray(rawEx)) {
          return { zh: rawEx[0] || '', py: rawEx[1] || '', vi: rawEx[2] || '', tokens: null };
        }
        return {
          zh: (rawEx && rawEx.zh) || '',
          py: (rawEx && rawEx.py) || '',
          vi: (rawEx && rawEx.vi) || '',
          tokens: rawEx && Array.isArray(rawEx.tokens) ? rawEx.tokens : null,
        };
      }

      function renderTokenBlocksHtml(zhFull, tokens) {
        const src = String(zhFull || '');
        const allowedTypes = { subj: 1, verb: 1, noun: 1, adj: 1, mod: 1, key: 1, time: 1, aux: 1 };
        const punctRe = /[，。？！、；：“”（）,.\?!]/;
        let cursor = 0;
        const parts = [];
        for (let i = 0; i < tokens.length; i++) {
          const t = tokens[i];
          if (!t || !t.zh) continue;
          const pos = src.indexOf(t.zh, cursor);
          if (pos > cursor) {
            const gap = src.slice(cursor, pos).trim();
            if (gap) parts.push(`<span class="grammar-tok-punct" aria-hidden="true">${escHtml(gap)}</span>`);
          }
          const tType = allowedTypes[t.type] ? t.type : 'aux';
          parts.push(
            `<button type="button" class="grammar-tok is-${tType}" data-tts="${escHtml(t.zh)}" title="Bấm để nghe: ${escHtml(t.zh)} (${escHtml(t.py || '')})">` +
              `<span class="grammar-tok-zh">${escHtml(t.zh)}</span>` +
              `<span class="grammar-tok-py">${escHtml(t.py || '')}</span>` +
              `<span class="grammar-tok-vi">${escHtml(t.vi || '')}</span>` +
              `<span class="grammar-tok-role">${escHtml(t.role || '')}</span>` +
            `</button>`
          );
          if (pos !== -1) cursor = pos + t.zh.length;
        }
        if (cursor < src.length) {
          const tail = src.slice(cursor).trim();
          if (tail && punctRe.test(tail)) {
            parts.push(`<span class="grammar-tok-punct" aria-hidden="true">${escHtml(tail)}</span>`);
          }
        }
        return parts.join('');
      }

      function renderGrammarGuideHtml(guide) {
        if (!guide || typeof guide !== 'object') return '';
        const parts = [];
        if (Array.isArray(guide.compare) && guide.compare.length) {
          const cards = guide.compare
            .map((c) => {
              if (!c) return '';
              return `
                <div class="grammar-guide-compare-card">
                  <div class="grammar-guide-label">${escHtml(c.label || '')}</div>
                  <div class="grammar-guide-row">
                    <div class="grammar-guide-head-inline">
                      <span class="grammar-guide-tag is-zh">Trung</span>
                      <span class="grammar-guide-rule">${escHtml(c.zhRule || '')}</span>
                    </div>
                    <span class="grammar-guide-zh">${escHtml(c.zhEx || '')}</span>
                  </div>
                  <div class="grammar-guide-row">
                    <div class="grammar-guide-head-inline">
                      <span class="grammar-guide-tag is-vi">Việt</span>
                      <span class="grammar-guide-rule">${escHtml(c.viRule || '')}</span>
                    </div>
                    <span class="grammar-guide-vi">${escHtml(c.viEx || '')}</span>
                  </div>
                </div>
              `;
            })
            .join('');
          parts.push(`
            ${guide.compareTitle ? `<div class="grammar-guide-sec-title">${escHtml(guide.compareTitle)}</div>` : ''}
            <div class="grammar-guide-compare-grid">${cards}</div>
          `);
        }
        if (Array.isArray(guide.notes) && guide.notes.length) {
          const notesHtml = guide.notes
            .map((n) => {
              if (!n) return '';
              return `
                <div class="grammar-guide-note">
                  <strong>${escHtml(n.label || '')}</strong>
                  <span>${escHtml(n.text || '')}</span>
                </div>
              `;
            })
            .join('');
          parts.push(`
            ${guide.notesTitle ? `<div class="grammar-guide-sec-title">${escHtml(guide.notesTitle)}</div>` : ''}
            <div class="grammar-guide-notes">${notesHtml}</div>
          `);
        }
        if (guide.tip) {
          parts.push(`<div class="grammar-guide-tip"><strong>💡 Mẹo nhớ:</strong> ${escHtml(guide.tip)}</div>`);
        }
        return parts.length ? `<div class="grammar-guide">${parts.join('')}</div>` : '';
      }

      function renderGrammarList() {
        if (!grList) return;
        const dataset = getActiveGrammarData();
        const q = normalizeStr(grQuery.trim());
        const filtered = dataset.filter((item) => {
          if (grLevel !== 'all' && String(item.lv) !== String(grLevel)) return false;
          if (!q) return true;
          const exText = (item.ex || [])
            .map((raw) => {
              const ex = normalizeGrammarEx(raw);
              return `${ex.zh} ${ex.py} ${ex.vi}`;
            })
            .join(' ');
          const g = item.guide;
          const guideText = g && typeof g === 'object'
            ? [
                g.compareTitle || '',
                ...(Array.isArray(g.compare) ? g.compare.map((c) => `${c.label || ''} ${c.zhRule || ''} ${c.zhEx || ''} ${c.viRule || ''} ${c.viEx || ''}`) : []),
                g.notesTitle || '',
                ...(Array.isArray(g.notes) ? g.notes.map((n) => `${n.label || ''} ${n.text || ''}`) : []),
                g.tip || '',
              ].join(' ')
            : '';
          const hay = normalizeStr(item.title + ' ' + item.formula + ' ' + guideText + ' ' + item.pitfall + ' ' + exText);
          return hay.includes(q);
        });

        if (grCountText) {
          grCountText.textContent = `Hiển thị ${filtered.length} / ${dataset.length} cấu trúc ngữ pháp`;
        }
        if (grPills) {
          const allPill = grPills.querySelector('[data-glv="all"]');
          if (allPill) allPill.textContent = `Tất cả (${dataset.length})`;
        }

        if (!filtered.length) {
          grList.innerHTML = '<div class="spoken-empty">Không tìm thấy cấu trúc ngữ pháp nào khớp từ khóa.</div>';
          return;
        }

        const speakerIcon = '<svg class="svg-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>';

        grList.innerHTML = filtered
          .map((item) => {
            const exHtml = (item.ex || [])
              .map((raw) => {
                const ex = normalizeGrammarEx(raw);
                if (grWbwEnabled && ex.tokens && ex.tokens.length) {
                  return `
                    <div class="grammar-ex-item is-wbw">
                      <div class="grammar-ex-top-row">
                        <div class="grammar-tok-row">${renderTokenBlocksHtml(ex.zh, ex.tokens)}</div>
                        <button type="button" class="icon-circle-btn grammar-tts-btn" data-tts="${escHtml(ex.zh)}" title="Nghe cả câu" aria-label="Nghe cả câu">${speakerIcon}</button>
                      </div>
                      <div class="grammar-ex-natural"><span class="grammar-natural-lbl">→ Dịch tự nhiên:</span> ${escHtml(ex.vi)}</div>
                    </div>
                  `;
                }
                return `
                  <div class="grammar-ex-item">
                    <div class="grammar-ex-text">
                      <span class="grammar-ex-zh">${escHtml(ex.zh)}</span>
                      <span class="grammar-ex-py">${escHtml(ex.py)}</span>
                      <span class="grammar-ex-vi">${escHtml(ex.vi)}</span>
                    </div>
                    <button type="button" class="icon-circle-btn grammar-tts-btn" data-tts="${escHtml(ex.zh)}" title="Nghe câu mẫu" aria-label="Nghe câu mẫu">${speakerIcon}</button>
                  </div>
                `;
              })
              .join('');

            return `
              <article class="grammar-card">
                <div class="grammar-card-head">
                  <span class="grammar-title">${escHtml(item.title)}</span>
                  <span class="hsk-badge lv-${item.lv}">${item.lv === 0 ? 'Cơ bản' : `HSK ${item.lv}`}</span>
                </div>
                <div class="grammar-formula">${escHtml(item.formula)}</div>
                ${renderGrammarGuideHtml(item.guide)}
                <div class="grammar-ex-list">${exHtml}</div>
                <div class="grammar-pitfall"><strong>⚠ Hay sai:</strong> ${escHtml(item.pitfall)}</div>
              </article>
            `;
          })
          .join('');
      }

      function openGrammarModal() {
        if (!requireProFeature('Sổ tay Ngữ pháp cốt lõi HSK 1–3')) return;
        syncWbwToggleUi();
        renderGrammarList();
        if (grModal) {
          grModal.classList.add('open');
          grModal.setAttribute('aria-hidden', 'false');
        }
        if (!grammarHandbookData) {
          loadGrammarHandbook().then(() => {
            if (grModal && grModal.classList.contains('open')) renderGrammarList();
          });
        }
      }

      function closeGrammarModal() {
        if (grModal) {
          grModal.classList.remove('open');
          grModal.setAttribute('aria-hidden', 'true');
        }
      }

      const btnOpenGrammar = document.getElementById('btn-open-grammar');
      const btnGrammarClose = document.getElementById('btn-grammar-close');
      if (btnOpenGrammar) btnOpenGrammar.addEventListener('click', openGrammarModal);
      if (btnGrammarClose) btnGrammarClose.addEventListener('click', closeGrammarModal);
      if (grModal) {
        grModal.addEventListener('click', (e) => {
          if (e.target === grModal) {
            closeGrammarModal();
            return;
          }
          const wbwToggle = e.target && e.target.closest ? e.target.closest('#btn-grammar-wbw-toggle') : null;
          if (wbwToggle) {
            grWbwEnabled = !grWbwEnabled;
            try { localStorage.setItem(GRAMMAR_WBW_KEY, grWbwEnabled ? '1' : '0'); } catch (_) {}
            syncWbwToggleUi();
            renderGrammarList();
            try {
              window.dispatchEvent(new CustomEvent('moyun:wbw-changed', { detail: { enabled: grWbwEnabled } }));
            } catch (_) {}
          }
        });
      }
      window.addEventListener('moyun:wbw-changed', (ev) => {
        const nextVal = ev && ev.detail && typeof ev.detail.enabled === 'boolean'
          ? ev.detail.enabled
          : (localStorage.getItem(GRAMMAR_WBW_KEY) !== '0');
        if (nextVal === grWbwEnabled) return;
        grWbwEnabled = nextVal;
        syncWbwToggleUi();
        if (grModal && grModal.classList.contains('open')) renderGrammarList();
      });

      function ensureBasicGrammarPill() {
        if (!grPills || grPills.querySelector('[data-glv="0"], [data-lv="0"]')) return;
        const basicBtn = document.createElement('button');
        basicBtn.type = 'button';
        basicBtn.className = 'spoken-topic-pill';
        basicBtn.dataset.glv = '0';
        basicBtn.dataset.lv = '0';
        basicBtn.textContent = 'Cơ bản';
        const hsk1Btn = grPills.querySelector('[data-glv="1"]');
        const allBtn = grPills.querySelector('[data-glv="all"]');
        if (hsk1Btn) {
          grPills.insertBefore(basicBtn, hsk1Btn);
        } else if (allBtn && allBtn.nextSibling) {
          grPills.insertBefore(basicBtn, allBtn.nextSibling);
        } else {
          grPills.appendChild(basicBtn);
        }
      }

      if (grPills) {
        ensureBasicGrammarPill();
        grPills.addEventListener('click', (e) => {
          const btn = e.target.closest('.spoken-topic-pill');
          if (!btn) return;
          grLevel = btn.dataset.glv || btn.dataset.lv || 'all';
          grPills.querySelectorAll('.spoken-topic-pill').forEach((b) => b.classList.toggle('active', b === btn));
          renderGrammarList();
        });
      }
      if (grSearch) {
        grSearch.addEventListener('input', () => {
          grQuery = grSearch.value || '';
          if (grClear) grClear.classList.toggle('hidden', !grQuery);
          renderGrammarList();
        });
      }
      if (grClear) {
        grClear.addEventListener('click', () => {
          grQuery = '';
          if (grSearch) grSearch.value = '';
          grClear.classList.add('hidden');
          renderGrammarList();
        });
      }
      if (grList) {
        grList.addEventListener('click', (e) => {
          const tokBtn = e.target.closest('.grammar-tok');
          if (tokBtn) {
            tokBtn.classList.remove('is-tok-pop');
            void tokBtn.offsetWidth;
            tokBtn.classList.add('is-tok-pop');
            if (tokBtn.__tokTimer) clearTimeout(tokBtn.__tokTimer);
            tokBtn.__tokTimer = setTimeout(() => tokBtn.classList.remove('is-tok-pop'), 240);
            if (typeof window.__moyunSpeak === 'function') {
              window.__moyunSpeak(tokBtn.dataset.tts, tokBtn);
            }
            return;
          }
          const btn = e.target.closest('.grammar-tts-btn');
          if (!btn) return;
          if (typeof window.__moyunSpeak === 'function') {
            window.__moyunSpeak(btn.dataset.tts, btn);
          }
        });
      }

      // Prefetch immediately so modal opens instantaneously with full word-by-word cards
      loadGrammarHandbook();

      window.MoyunBatch1 = {
        openStageQuiz,
        openSrsSession,
        openGrammarModal,
        refreshSrsBadges,
        refreshStageActivityBadges,
      };

      setTimeout(refreshSrsBadges, 600);
    })();

    (function initMoyunBatch2() {
      'use strict';

      const STREAK_KEY = 'moyun_streak_v1';
      const SHOP_KEY = 'moyun_shop_v1';

      function isProAllowed() {
        return Boolean(window.MoyunAccount && window.MoyunAccount.isProOrAdmin && window.MoyunAccount.isProOrAdmin());
      }

      function requirePro(label) {
        if (isProAllowed()) return true;
        if (window.MoyunAccount && window.MoyunAccount.openUpgradeModal) {
          window.MoyunAccount.openUpgradeModal(label);
        }
        return false;
      }

      function getDateStr(d) {
        const dt = d || new Date();
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const day = String(dt.getDate()).padStart(2, '0');
        return `${y}-${m}-${day}`;
      }

      function addDaysStr(baseDate, offsetDays) {
        const d = new Date(baseDate.getTime());
        d.setDate(d.getDate() + offsetDays);
        return getDateStr(d);
      }

      function readStreak() {
        try {
          const raw = localStorage.getItem(STREAK_KEY);
          const obj = raw ? JSON.parse(raw) : null;
          if (obj && typeof obj === 'object') {
            return {
              days: obj.days && typeof obj.days === 'object' ? obj.days : {},
              freezeTokens: Math.max(0, Math.floor(Number(obj.freezeTokens) || 0)),
              freezePurchases: Math.max(0, Math.floor(Number(obj.freezePurchases) || 0)),
              lastFreezeUsed: obj.lastFreezeUsed || null,
              updatedAt: Number(obj.updatedAt) || 0,
            };
          }
        } catch (_) {}
        return { days: {}, freezeTokens: 0, freezePurchases: 0, lastFreezeUsed: null, updatedAt: 0 };
      }

      function writeStreak(st) {
        st.updatedAt = Date.now();
        try { localStorage.setItem(STREAK_KEY, JSON.stringify(st)); } catch (_) {}
        if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
          window.MoyunAccount.scheduleCloudSync();
        }
      }

      const SHOP_DEFAULTS = ['ink_default', 'brush_normal', 'burst_default', 'paper_default', 'stamp_default', 'sound_default', 'name_default'];
      function readShop() {
        try {
          const raw = localStorage.getItem(SHOP_KEY);
          const obj = raw ? JSON.parse(raw) : null;
          if (obj && typeof obj === 'object') {
            const owned = Array.isArray(obj.owned) ? obj.owned.slice() : SHOP_DEFAULTS.slice();
            SHOP_DEFAULTS.forEach((d) => { if (!owned.includes(d)) owned.push(d); });
            return {
              coins: Math.max(0, Math.floor(Number(obj.coins) || 0)),
              owned,
              equipped: Object.assign({
                ink: 'ink_default',
                brush: 'brush_normal',
                burst: 'burst_default',
                paper: 'paper_default',
                stamp: 'stamp_default',
                sound: 'sound_default',
                namecolor: 'name_default',
                frame: null,
              }, obj.equipped || {}),
              doubleCoinsUntil: Math.max(0, Number(obj.doubleCoinsUntil) || 0),
              freePeeks: Math.max(0, Math.floor(Number(obj.freePeeks) || 0)),
              updatedAt: Number(obj.updatedAt) || 0,
              adminCoinsAt: Number(obj.adminCoinsAt) || 0,
            };
          }
        } catch (_) {}
        return {
          coins: 0,
          owned: SHOP_DEFAULTS.slice(),
          equipped: {
            ink: 'ink_default',
            brush: 'brush_normal',
            burst: 'burst_default',
            paper: 'paper_default',
            stamp: 'stamp_default',
            sound: 'sound_default',
            namecolor: 'name_default',
            frame: null,
          },
          doubleCoinsUntil: 0,
          freePeeks: 0,
          updatedAt: 0,
        };
      }

      function writeShop(sh) {
        sh.updatedAt = Date.now();
        try { localStorage.setItem(SHOP_KEY, JSON.stringify(sh)); } catch (_) {}
        if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
          window.MoyunAccount.scheduleCloudSync();
        }
      }

      function computeStreakStats(st) {
        const now = new Date();
        const today = getDateStr(now);
        const yesterday = addDaysStr(now, -1);
        const days = st.days || {};

        const twoDaysAgo = addDaysStr(now, -2);
        if (!days[yesterday] && days[twoDaysAgo] > 0 && st.freezeTokens > 0 && st.lastFreezeUsed !== yesterday) {
          days[yesterday] = 1;
          st.freezeTokens = Math.max(0, st.freezeTokens - 1);
          st.lastFreezeUsed = yesterday;
          writeStreak(st);
        }

        let cur = 0;
        const startOffset = days[today] > 0 ? 0 : (days[yesterday] > 0 ? -1 : 1);
        if (startOffset <= 0) {
          for (let off = startOffset; off >= -400; off--) {
            if ((days[addDaysStr(now, off)] || 0) > 0) cur++;
            else break;
          }
        }

        const sortedDates = Object.keys(days).filter((k) => (days[k] || 0) > 0).sort();
        let best = 0, run = 0, prevTime = null;
        sortedDates.forEach((ds) => {
          const t = Date.parse(ds + 'T00:00:00');
          if (prevTime !== null && Math.round((t - prevTime) / 86400000) === 1) run++;
          else run = 1;
          if (run > best) best = run;
          prevTime = t;
        });

        return {
          current: cur,
          best: Math.max(best, cur),
          todayCount: Number(days[today]) || 0,
          freezeTokens: st.freezeTokens,
        };
      }

      function renderHeatmap() {
        const st = readStreak();
        const stats = computeStreakStats(st);

        const hdrStreak = document.getElementById('header-streak-count');
        if (hdrStreak) hdrStreak.textContent = `${stats.current} ngày`;

        const badge = document.getElementById('prof-streak-badge');
        const elBest = document.getElementById('prof-streak-best');
        const elToday = document.getElementById('prof-streak-today');
        const elFreeze = document.getElementById('prof-streak-freeze');
        const grid = document.getElementById('prof-heatmap-grid');
        const tip = document.getElementById('prof-heatmap-tip');

        if (badge) badge.textContent = `🔥 ${stats.current} ngày`;
        if (elBest) elBest.textContent = String(stats.best);
        if (elToday) elToday.textContent = String(stats.todayCount);
        if (elFreeze) elFreeze.textContent = String(stats.freezeTokens);

        if (!grid) return;
        const now = new Date();
        const todayStr = getDateStr(now);
        const days = st.days || {};
        const zh = document.body.classList.contains('lang-zh-only');

        if (typeof window.__moyunCalYear !== 'number') window.__moyunCalYear = now.getFullYear();
        if (typeof window.__moyunCalMonth !== 'number') window.__moyunCalMonth = now.getMonth();

        const viewY = window.__moyunCalYear;
        const viewM = window.__moyunCalMonth;

        // Real-time today banner (day of week + date)
        const rtEl = document.getElementById('cal-today-realtime');
        const mLbl = document.getElementById('cal-month-label');
        const dowRow = document.getElementById('cal-dow-row');
        const viDays = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
        const zhDays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
        const dd = String(now.getDate()).padStart(2, '0');
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const yyyy = now.getFullYear();
        if (rtEl) {
          rtEl.textContent = zh
            ? `今天：${yyyy}年${mm}月${dd}日 ${zhDays[now.getDay()]}`
            : `Hôm nay: ${viDays[now.getDay()]}, ${dd}/${mm}/${yyyy}`;
        }
        if (mLbl) {
          mLbl.textContent = zh ? `${viewY}年${viewM + 1}月` : `Tháng ${viewM + 1} / ${viewY}`;
        }
        if (dowRow) {
          dowRow.innerHTML = zh
            ? '<span>一</span><span>二</span><span>三</span><span>四</span><span>五</span><span>六</span><span>日</span>'
            : '<span>T2</span><span>T3</span><span>T4</span><span>T5</span><span>T6</span><span>T7</span><span>CN</span>';
        }

        // Bind month navigation once
        const btnPrev = document.getElementById('btn-cal-prev');
        const btnNext = document.getElementById('btn-cal-next');
        if (btnPrev && !btnPrev.dataset.bound) {
          btnPrev.dataset.bound = '1';
          btnPrev.addEventListener('click', () => {
            window.__moyunCalMonth--;
            if (window.__moyunCalMonth < 0) { window.__moyunCalMonth = 11; window.__moyunCalYear--; }
            renderHeatmap();
          });
        }
        if (btnNext && !btnNext.dataset.bound) {
          btnNext.dataset.bound = '1';
          btnNext.addEventListener('click', () => {
            window.__moyunCalMonth++;
            if (window.__moyunCalMonth > 11) { window.__moyunCalMonth = 0; window.__moyunCalYear++; }
            renderHeatmap();
          });
        }

        // Build calendar month cells (Monday-first: Mon=0 .. Sun=6)
        const firstDay = new Date(viewY, viewM, 1);
        const startPad = (firstDay.getDay() + 6) % 7;
        const daysInMonth = new Date(viewY, viewM + 1, 0).getDate();
        const frag = [];
        for (let p = 0; p < startPad; p++) {
          frag.push('<span class="cal-cell cal-cell-empty" aria-hidden="true"></span>');
        }
        for (let d = 1; d <= daysInMonth; d++) {
          const ds = `${viewY}-${String(viewM + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const cnt = Number(days[ds]) || 0;
          const lv = cnt >= 20 ? 3 : cnt >= 8 ? 2 : cnt >= 1 ? 1 : 0;
          const isToday = ds === todayStr ? ' is-today' : '';
          const dowName = zh ? zhDays[new Date(viewY, viewM, d).getDay()] : viDays[new Date(viewY, viewM, d).getDay()];
          frag.push(`<button type="button" class="cal-cell hm-lv-${lv}${isToday}" data-hm-date="${ds}" data-hm-dow="${dowName}" data-hm-cnt="${cnt}" title="${dowName} (${ds}): ${cnt} hoạt động">${d}</button>`);
        }
        grid.innerHTML = frag.join('');
        grid.onclick = (e) => {
          const cell = e.target.closest('.cal-cell[data-hm-date]');
          if (!cell || !tip) return;
          const c = cell.dataset.hmCnt;
          tip.textContent = zh
            ? `${cell.dataset.hmDate} (${cell.dataset.hmDow})：完成 ${c} 次练习`
            : `${cell.dataset.hmDow}, ${cell.dataset.hmDate}: ${c} hoạt động học tập`;
        };
      }

      const SHOP_CATALOG = [
        { id: 'ink_default', cat: 'ink', name: 'Mực Đen Cổ Điển', desc: 'Mực huyền truyền thống trên giấy tuyên.', price: 0, hex: '#191613', bleed: 'rgba(26, 22, 18, 0.14)' },
        { id: 'ink_cinnabar', cat: 'ink', name: 'Chu Sa Đỏ (朱砂)', desc: 'Sắc đỏ son chuyển sắc, loang mực ẩm & bụi son theo đầu bút.', price: 60, hex: '#b5382a', bleed: 'rgba(181, 56, 42, 0.18)' },
        { id: 'ink_jade', cat: 'ink', name: 'Ngọc Bích (翡翠)', desc: 'Ánh ngọc chuyển sắc, tỏa sương ngọc bích nhẹ theo từng nét.', price: 80, hex: '#1e7a5c', bleed: 'rgba(30, 122, 92, 0.18)' },
        { id: 'ink_indigo', cat: 'ink', name: 'Thanh Hoa Lam (青花)', desc: 'Men lam gốm Minh chuyển sắc, vệt nước chàm mượt theo bút.', price: 80, hex: '#25548a', bleed: 'rgba(37, 84, 138, 0.18)' },
        { id: 'ink_gold', cat: 'ink', name: 'Vàng Kim Hoàng Gia', desc: 'Ánh kim đồng vàng cổ trầm sang, bụi vàng lấp lánh & tia sáng lướt nét.', price: 120, hex: '#9a670c', bleed: 'rgba(154, 103, 12, 0.16)' },
        { id: 'ink_violet', cat: 'ink', name: 'Tử Vi Tinh (紫微)', desc: 'Ánh tím tinh vân chuyển sắc, bụi sao lấp lánh & ánh trăng lướt nét.', price: 120, hex: '#5b5fc7', bleed: 'rgba(91, 95, 199, 0.2)' },
        { id: 'ink_frost', cat: 'ink', name: 'Băng Lam Hàn Băng (寒冰)', desc: 'Mực băng lam chuyển sắc pha lê, ánh sương lướt nét & tinh thể băng rơi theo bút.', price: 180, hex: '#0284c7', bleed: 'rgba(56, 189, 248, 0.24)' },
        { id: 'ink_flame', cat: 'ink', name: 'Hỏa Diễm Chu Tước (烈焰)', desc: 'Mực đỏ rực chuyển sắc dung nham-vàng kim, sóng nhiệt lướt nét & tàn lửa bay lên theo bút.', price: 220, hex: '#dc2626', bleed: 'rgba(249, 115, 22, 0.26)' },
        { id: 'ink_amber', cat: 'ink', name: 'Hổ Phách Trà (琥珀茶)', desc: 'Mực nâu trà mật ong chuyển sắc ấm áp, tỏa bụi hổ phách nhẹ theo bút.', price: 140, hex: '#b45309', bleed: 'rgba(217, 119, 6, 0.22)' },
        { id: 'ink_emerald', cat: 'ink', name: 'Lục Bảo Thạch (祖母绿)', desc: 'Sắc xanh lục bảo sâu ánh pha lê, thả bụi lục bảo theo đường bút.', price: 200, hex: '#047857', bleed: 'rgba(16, 185, 129, 0.24)' },
        { id: 'ink_sakura_pink', cat: 'ink', name: 'Đào Hoa Lưu Ly (樱粉 · Hồng)', desc: 'Mực hồng anh đào ánh ngọc trai chuyển sắc, vệt sáng hồng kim & cánh hoa đào nhỏ rơi trực tiếp từ đầu bút.', price: 280, hex: '#db2777', bleed: 'rgba(244, 114, 182, 0.28)' },
        { id: 'ink_moonlight', cat: 'ink', name: 'Mực Nguyệt Bạch (月白银)', desc: 'Ánh bạc ánh trăng phát sáng nhẹ, rơi sương bạc & cực hợp viết trên Hắc Tuyên.', price: 320, hex: '#64748b', bleed: 'rgba(186, 230, 253, 0.30)' },
        { id: 'ink_rainbow', cat: 'ink', name: 'Cửu Sắc Lưu Quang (流光)', desc: 'Chuyển sắc ngũ sắc mượt theo nét, vệt sáng cầu vồng & sao 4 cánh lấp lánh.', price: 480, hex: '#ec4899', bleed: 'rgba(168, 85, 247, 0.28)' },
        { id: 'ink_blackgold', cat: 'ink', name: 'Hắc Kim Đế Vương (黑金)', desc: 'Mực đen huyền ánh vàng kim đế vương, lướt tia vàng & rơi vảy vàng lá theo đầu bút.', price: 550, hex: '#292014', bleed: 'rgba(234, 179, 8, 0.32)' },
        { id: 'ink_ziwei_galaxy', cat: 'ink', name: 'Tử Vi Tinh Vân (紫微星云)', desc: '✦ Độc Tôn · Mực tím tinh hà chuyển sắc ánh vàng sao, tự động thả nút sao & nối chỉ chòm sao lung linh theo từng đường bút.', price: 9999, hex: '#6d28d9', swatch: 'linear-gradient(135deg, #3b0764 0%, #9333ea 52%, #fde047 100%)', bleed: 'rgba(168, 85, 247, 0.34)' },
        { id: 'brush_normal', cat: 'brush', name: 'Nét Bút Thường (常规)', desc: 'Nét viết tròn đều gọn gàng mặc định.', price: 0, icon: '✒️' },
        { id: 'brush_kaishu', cat: 'brush', name: 'Bút Lông Khải Thư (楷书)', desc: 'Nét thanh đậm có mũi bút nhọn, nhấn mực & vệt lông thư pháp.', price: 50, icon: '🖌️' },

        { id: 'paper_default', cat: 'paper', name: 'Giấy Trắng Mặc Định', desc: 'Ô tập viết nền trắng sáng tiêu chuẩn.', price: 0, icon: '📄' },
        { id: 'paper_xuan', cat: 'paper', name: 'Giấy Tuyên Vàng Cổ (宣纸)', desc: 'Nền giấy ngà ấm cổ điển, lưới Mễ Tự màu chu sa nhạt.', price: 100, icon: '📜' },
        { id: 'paper_gold', cat: 'paper', name: 'Giấy Tuyên Kim Sa (洒金宣)', desc: 'Giấy kem điểm ánh nhũ vàng sang trọng.', price: 100, icon: '✨' },
        { id: 'paper_pattern', cat: 'paper', name: 'Khung Ô Hồi Văn Cổ (回纹格)', desc: 'Viền kép hồi văn cổ điển bao quanh ô luyện viết.', price: 220, icon: '🏛️' },
        { id: 'paper_peach', cat: 'paper', name: 'Giấy Tuyên Hoa Đào (桃花笺)', desc: 'Nền giấy hồng phấn nhẹ điểm ánh hoa đào, lưới Mễ Tự sắc hồng son.', price: 180, icon: '🌸' },
        { id: 'paper_bamboo', cat: 'paper', name: 'Giấy Tuyên Thanh Trúc (竹韵笺)', desc: 'Nền giấy xanh ngọc thanh mát, lưới Mễ Tự màu lục trầm dễ nhìn.', price: 180, icon: '🎋' },
        { id: 'paper_classic', cat: 'paper', name: 'Giấy Sách Cổ Kẻ Cột (古籍格)', desc: 'Viền kép đỏ son & kẻ cột dọc chuẩn phong cách sách mộc bản cổ.', price: 260, icon: '📕' },
        { id: 'paper_porcelain', cat: 'paper', name: 'Lụa Thanh Hoa Lam (青花绢)', desc: 'Nền trắng sứ ánh men lam Thanh Hoa góc ô tinh tế.', price: 340, icon: '🏺' },
        { id: 'paper_black', cat: 'paper', name: 'Hắc Tuyên Ánh Kim (黑宣金)', desc: 'Nền đen tuyền ánh vàng đồng hoàng gia rắc bụi kim sa, tia vàng lướt nhẹ & tự nổi mực sáng.', price: 360, icon: '🖤' },
        { id: 'paper_nebula', cat: 'paper', name: 'Tử Tuyên Tinh Không (紫宣)', desc: 'Nền tím tinh vân điểm ánh sao mờ, tự đổi mực sáng sang chảnh.', price: 450, icon: '🌌' },
        { id: 'paper_ziwei_pearl', cat: 'paper', name: 'Bạch Ngọc Tử Hà (白玉紫霞)', desc: '✦ Độc Tôn · Giấy trắng ngọc trai ánh tím thanh cao, viền ngoài chạy dải ngân hà tím–vàng kim xoay mượt & lấp lánh 4 góc sao.', price: 9999, icon: '💎' },

        { id: 'stamp_default', cat: 'stamp', name: 'Ấn Cổ Điển (过 / 善)', desc: 'Con dấu đỏ mặc định khi hoàn thành từ.', price: 0, icon: '🏮' },
        { id: 'stamp_jue', cat: 'stamp', name: 'Ấn "Tuyệt" (绝)', desc: 'Đóng dấu vuông chu sa khắc chữ 绝 cực chất.', price: 120, icon: '🟥' },
        { id: 'stamp_ding', cat: 'stamp', name: 'Ấn "Đỉnh" (顶)', desc: 'Dấu bầu dục cổ viền vàng khắc chữ 顶.', price: 160, icon: '🏅' },
        { id: 'stamp_shen', cat: 'stamp', name: 'Ấn "Thần" (神)', desc: 'Ngọc tỷ nền son chữ vàng phát sáng ✦ 神 ✦.', price: 200, icon: '👑' },
        { id: 'stamp_wen', cat: 'stamp', name: 'Ấn "Ổn" (稳)', desc: 'Dấu vuông nhỏ gọn nét khắc mảnh sắc nét.', price: 140, icon: '🎯' },
        { id: 'stamp_cai', cat: 'stamp', name: 'Ấn "Tài" (才)', desc: 'Dấu tròn bạch văn cổ khắc chữ trắng trên nền đỏ son.', price: 180, icon: '🔴' },
        { id: 'stamp_ba', cat: 'stamp', name: 'Ấn "Bá" (霸)', desc: 'Dấu vuông cỡ lớn viền tàn biên cổ cực uy lực.', price: 280, icon: '🔥' },
        { id: 'stamp_zhuangyuan', cat: 'stamp', name: 'Ấn "Trạng Nguyên" (状元)', desc: 'Dấu chữ nhật dọc 2 chữ nền son viền vàng kim.', price: 380, icon: '📜' },
        { id: 'stamp_custom', cat: 'stamp', name: 'Ấn "Tự Khắc Tên" (私印)', desc: 'Khắc 2 chữ cái đầu tên bạn lên con dấu hoàn thành.', price: 450, icon: '✍️' },
        { id: 'stamp_yulan', cat: 'stamp', name: 'Ấn "Ngự Tỷ" (御览)', desc: 'Dấu hoàng gia viền kép vàng kim phát hào quang rực rỡ.', price: 520, icon: '👑' },
        { id: 'stamp_ziwei', cat: 'stamp', name: 'Ấn "Tử Vi Đế" (紫微)', desc: '✦ Độc Tôn · Ngọc tỷ hoàng gia nền tím đêm sâu khắc chữ 紫微 ánh vàng sao, đóng dấu bung vòng hào quang tím–vàng.', price: 9999, icon: '🔮' },

        { id: 'burst_default', cat: 'burst', name: 'Mực Loang Cổ Điển', desc: 'Hiệu ứng mặc định khi hoàn thành nét.', price: 0, icon: '⚫' },
        { id: 'burst_sakura', cat: 'burst', name: 'Hoa Đào Rơi', desc: 'Bung cánh hoa đào hồng khi viết đúng nét.', price: 200, icon: '🌸', colors: ['#f472b6', '#fbcfe8', '#e11d48'] },
        { id: 'burst_ginkgo', cat: 'burst', name: 'Lá Ngân Hạnh Vàng', desc: 'Mưa ánh vàng ngân hạnh mùa thu.', price: 200, icon: '🍂', colors: ['#eab308', '#f59e0b', '#fde047'] },
        { id: 'burst_firework', cat: 'burst', name: 'Pháo Hoa Chu Sa', desc: 'Bùng nổ tia pháo đỏ vàng rực rỡ.', price: 125, icon: '✨', colors: ['#ef4444', '#f59e0b', '#fbbf24', '#ffffff'] },
        { id: 'burst_inkwave', cat: 'burst', name: 'Lá Trúc Bay (竹叶)', desc: 'Bung tỏa lá trúc xanh ngọc 360° kèm sương trúc nhẹ nhàng.', price: 180, icon: '🎋', colors: ['#10b981', '#34d399', '#059669'] },
        { id: 'burst_snow', cat: 'burst', name: 'Tuyết Rơi Băng Tinh (飞雪)', desc: 'Bông tuyết 6 cánh & tinh thể băng lam bung tỏa xoay nhẹ.', price: 220, icon: '❄️', colors: ['#e0f2fe', '#7dd3fc', '#ffffff'] },
        { id: 'burst_lantern', cat: 'burst', name: 'Đèn Khổng Minh (孔明灯)', desc: '2–3 chiếc đèn lồng phát sáng bay bổng lên trời kèm tàn vàng.', price: 220, icon: '🏮', colors: ['#fb923c', '#fde047', '#f59e0b'] },
        { id: 'burst_thunder', cat: 'burst', name: 'Sét Thanh Long (青龙雷)', desc: 'Tia sét xanh lam giật sáng chói ngay đầu bút.', price: 240, icon: '⚡', colors: ['#38bdf8', '#7dd3fc', '#ffffff'] },
        { id: 'burst_lotus', cat: 'burst', name: 'Cánh Sen Hồng (莲韵)', desc: 'Cánh hoa sen hồng bung nở cùng vòng gợn sóng nước trong trẻo.', price: 280, icon: '🪷', colors: ['#f9a8d4', '#f472b6', '#fda4af'] },
        { id: 'burst_butterfly', cat: 'burst', name: 'Bướm Thủy Mặc (墨蝶)', desc: 'Đàn bướm thủy mặc ánh ngọc vỗ cánh bay tỏa ra từ đầu bút.', price: 350, icon: '🦋', colors: ['#1e293b', '#38bdf8', '#34d399'] },
        { id: 'burst_phoenix', cat: 'burst', name: 'Hỏa Phượng Vũ (凤羽)', desc: 'Lông vũ đỏ-vàng bốc tàn lửa rực rỡ bung tỏa 360°.', price: 420, icon: '🪶', colors: ['#ef4444', '#f97316', '#fde047'] },
        { id: 'burst_galaxy', cat: 'burst', name: 'Tinh Hà Bùng Nổ (星河)', desc: 'Sóng tinh vân tím-lam kèm chùm sao 4 cánh & vệt sao băng.', price: 480, icon: '🌠', colors: ['#a855f7', '#38bdf8', '#fef08a'] },
        { id: 'burst_ziwei_trinity', cat: 'burst', name: 'Tử Vi Tam Biến (紫微三变)', desc: '✦ Độc Tôn · Phong cách chòm sao DEV ánh tím–vàng kim, tự động xoay vòng 3 hiệu ứng nổ khác nhau: Tinh Võng Tụ Quang · Ngân Hà Song Toàn · Tử Kim Lưu Tinh.', price: 9999, icon: '🌌', colors: ['#9333ea', '#c084fc', '#fde047', '#ffffff'] },

        { id: 'sound_default', cat: 'sound', name: 'Âm Thanh Mặc Định', desc: 'Âm báo nhẹ mặc định khi hoàn thành từ.', price: 0, icon: '🔔' },
        { id: 'sound_muyu', cat: 'sound', name: 'Gõ Mõ & Trống Chầu (木鱼)', desc: 'Gõ mõ "cốc!" mỗi nét đúng, trống chầu khi xong từ.', price: 160, icon: '🥁' },
        { id: 'sound_chime', cat: 'sound', name: 'Chuông Gió Đền Cổ (风铃)', desc: 'Tiếng chuông đồng ngân thanh tao theo từng nét.', price: 180, icon: '🎐' },
        { id: 'sound_guzheng', cat: 'sound', name: 'Cổ Tranh Ngũ Cung (古筝)', desc: 'Mỗi nét gảy 1 nốt ngũ cung, xong từ rải hợp âm đàn.', price: 220, icon: '🪕' },

        { id: 'name_default', cat: 'namecolor', name: 'Màu Tên Mặc Định', desc: 'Màu mực tiêu chuẩn trên Hồ sơ & BXH.', price: 0, icon: '🏷️' },
        { id: 'name_gold', cat: 'namecolor', name: 'Tên Ánh Hoàng Kim (鎏金)', desc: 'Tên ánh kim vàng rực trên Hồ sơ & BXH.', price: 250, icon: '✨' },
        { id: 'name_cinnabar', cat: 'namecolor', name: 'Tên Chu Sa Đỏ (朱砂)', desc: 'Sắc đỏ son trầm cổ điển thuần chất trên Hồ sơ & BXH.', price: 260, icon: '❤️‍🔥' },
        { id: 'name_jade', cat: 'namecolor', name: 'Tên Ngọc Bích (翡翠)', desc: 'Tên chuyển sắc xanh ngọc bích thanh tao.', price: 280, icon: '💚' },
        { id: 'name_frost', cat: 'namecolor', name: 'Tên Băng Lam (寒冰)', desc: 'Xanh băng chuyển sắc trắng tuyết phối bộ Bạch Hổ.', price: 320, icon: '🧊' },
        { id: 'name_flame', cat: 'namecolor', name: 'Tên Hỏa Diễm (烈焰)', desc: 'Chuyển sắc đỏ–cam–vàng rực lửa chảy động.', price: 520, icon: '🔥' },
        { id: 'name_sakura', cat: 'namecolor', name: 'Tên Anh Đào Ngọc Trai (樱粉)', desc: 'Hồng anh đào ánh ngọc trai lấp lánh tinh tế.', price: 580, icon: '🌸' },
        { id: 'name_aurora', cat: 'namecolor', name: 'Tên Tinh Vân Ngũ Sắc (星云)', desc: 'Tên gradient tím-vàng-lam chuyển động cực nổi.', price: 600, icon: '🌈' },
        { id: 'name_blackgold', cat: 'namecolor', name: 'Tên Hắc Kim Hoàng Gia (黑金)', desc: 'Chữ đen đồng quét tia vàng kim đế vương cực hiếm.', price: 750, icon: '👑' },
        { id: 'name_ziwei_galaxy', cat: 'namecolor', name: 'Ngân Hà Tử Tinh (银河紫星)', desc: '✦ Độc Tôn · Chữ chuyển sắc tím–vàng sao kèm dải ngân hà & ánh sao xoay quanh tên (đồng bộ Global trên BXH & Hồ sơ).', price: 9999, icon: '🌌' },

        { id: 'shop_bamboo', cat: 'frame', name: 'Khung Trúc Lâm · 竹林', desc: 'Khung 3D giấy trúc ngọc bích theo tên.', price: 380, icon: '🎋' },
        { id: 'shop_plum', cat: 'frame', name: 'Khung Tuyết Mai · 雪梅', desc: 'Khung 3D sắc mai son ánh tuyết theo tên.', price: 520, icon: '🌺' },
        { id: 'shop_dragon', cat: 'frame', name: 'Khung Thủy Mặc Long · 墨龙', desc: 'Khung 3D hắc tuyên nhũ vàng kim theo tên.', price: 700, icon: '🐉' },
        { id: 'shop_lotus', cat: 'frame', name: 'Khung Thanh Liên · 青莲', desc: 'Khung 3D đầm sen xanh ngọc, gợn sóng nước & cánh sen hồng trôi.', price: 150, icon: '🪷' },
        { id: 'shop_autumn', cat: 'frame', name: 'Khung Cúc Thu · 秋菊', desc: 'Khung 3D vàng mật ong chiều thu cùng lá ngân hạnh rơi viền đồng.', price: 150, icon: '🍂' },
        { id: 'shop_phoenix', cat: 'frame', name: 'Khung Phượng Hoàng Lửa · 朱雀', desc: 'Khung 3D Tứ Tượng hỏa diễm cánh vàng cao cấp.', price: 1120, icon: '🔥' },
        { id: 'shop_tiger', cat: 'frame', name: 'Khung Bạch Hổ Tuyết · 白虎', desc: 'Khung 3D Tứ Tượng băng tuyết bạch kim tối thượng.', price: 1420, icon: '❄️' },
        { id: 'shop_xuanwu', cat: 'frame', name: 'Khung Huyền Vũ · 玄武', desc: 'Hoàn thiện bộ Tứ Tượng: sóng biển thâm lam, lục giác giáp ngọc & aura tỏa ngoài khung.', price: 1570, icon: '🐢' },
        { id: 'shop_qilin', cat: 'frame', name: 'Khung Kỳ Lân Đế Vương · 麒麟', desc: 'Khung 3D tối thượng nền tinh vân tím–vàng kim, cánh Kỳ Lân & hào quang hoàng gia.', price: 2220, icon: '👑' },
        { id: 'shop_ziwei_galaxy', cat: 'frame', name: 'Khung Tử Vi Tinh Hà · 紫微星河', desc: '✦ Độc Tôn · Khung 3D đêm tím ngân hà, mạng chòm sao nối chỉ sống động bên trong & vương miện sao tràn viền tím–vàng kim.', price: 9999, icon: '🌌' },

        { id: 'streak_freeze', cat: 'item', name: 'Thẻ Bảo Vệ Streak (护符)', desc: 'Tự cứu chuỗi ngày học khi quên (180 → 280 → 480+ xu).', price: 180, icon: '🛡️' },
        { id: 'free_peek_pack', cat: 'item', name: 'Bùa Soi Nét ×5 (灵眼符)', desc: '180 xu/cái · Gói 5 lần soi nét Cấp 3 lâu 3.2s + hiện chữ không tính lỗi.', price: 900, icon: '🔮' },
        { id: 'rename_card', cat: 'item', name: 'Thẻ Đổi Tên Ngay (改名卡)', desc: 'Xóa ngay thời gian chờ khóa đổi tên hiển thị.', price: 300, icon: '🪪' },
      ];

      function applyEquippedCosmetics() {
        const sh = readShop();
        const eq = sh.equipped || {};
        const brId = eq.brush || 'brush_normal';
        window.__moyunBrushStyle = brId === 'brush_kaishu' ? 'kaishu' : 'normal';

        const paperId = eq.paper || 'paper_default';
        document.documentElement.dataset.writerPaper = paperId === 'paper_default' ? '' : paperId;

        window.__moyunStampId = eq.stamp || 'stamp_default';
        window.__moyunSoundPack = eq.sound || 'sound_default';

        const NAME_COLOR_CLASS_MAP = {
          name_gold: 'name-fx-gold',
          name_jade: 'name-fx-jade',
          name_aurora: 'name-fx-aurora',
          name_cinnabar: 'name-fx-cinnabar',
          name_frost: 'name-fx-frost',
          name_flame: 'name-fx-flame',
          name_sakura: 'name-fx-sakura',
          name_blackgold: 'name-fx-blackgold',
          name_ziwei_galaxy: 'name-fx-ziwei',
        };
        window.__moyunResolveNameColorCls = (id) => NAME_COLOR_CLASS_MAP[String(id || '')] || '';

        const prevNcId = window.__moyunNameColorId;
        const ncId = eq.namecolor || 'name_default';
        const ALL_NAME_FX = Object.values(NAME_COLOR_CLASS_MAP);
        const ncCls = window.__moyunResolveNameColorCls(ncId);
        window.__moyunNameColorId = ncId;
        window.__moyunNameColorCls = ncCls;
        document.querySelectorAll('.profile-card-name').forEach((el) => {
          el.classList.remove(...ALL_NAME_FX);
          if (ncCls) el.classList.add(ncCls);
        });
        document.querySelectorAll('.profile-card-box').forEach((boxEl) => {
          if (ncId && ncId !== 'name_default') boxEl.setAttribute('data-name-fx', ncId);
          else boxEl.removeAttribute('data-name-fx');
        });
        if (prevNcId !== undefined && prevNcId !== ncId && window.__moyunBridge && window.__moyunBridge.refreshProfileAndLeaderboard) {
          window.__moyunBridge.refreshProfileAndLeaderboard();
        }

        const inkItem = SHOP_CATALOG.find((x) => x.id === eq.ink) || SHOP_CATALOG[0];
        window.__moyunInkId = inkItem ? inkItem.id : 'ink_default';
        document.documentElement.dataset.inkMetallic =
          window.__moyunInkId === 'ink_gold' ? 'gold'
          : window.__moyunInkId === 'ink_violet' ? 'violet'
          : window.__moyunInkId === 'ink_frost' ? 'frost'
          : window.__moyunInkId === 'ink_flame' ? 'flame'
          : window.__moyunInkId === 'ink_sakura_pink' ? 'sakura'
          : window.__moyunInkId === 'ink_moonlight' ? 'moonlight'
          : window.__moyunInkId === 'ink_rainbow' ? 'rainbow'
          : window.__moyunInkId === 'ink_blackgold' ? 'blackgold'
          : window.__moyunInkId === 'ink_ziwei_galaxy' ? 'ziwei' : '';

        // Auto-contrast dark inks on dark papers (paper_black / paper_nebula) for crisp legibility
        const isDarkPaper = paperId === 'paper_black' || paperId === 'paper_nebula';
        const DARK_PAPER_INK_MAP = {
          ink_default: {
            hex: paperId === 'paper_nebula' ? '#f3e8ff' : '#f7e6b5',
            bleed: paperId === 'paper_nebula' ? 'rgba(216, 180, 254, 0.26)' : 'rgba(247, 230, 181, 0.22)',
          },
          ink_blackgold: { hex: '#facc15', bleed: 'rgba(250, 204, 21, 0.34)' },
          ink_indigo: { hex: '#60a5fa', bleed: 'rgba(96, 165, 250, 0.28)' },
          ink_jade: { hex: '#34d399', bleed: 'rgba(52, 211, 153, 0.26)' },
          ink_emerald: { hex: '#10b981', bleed: 'rgba(16, 185, 129, 0.28)' },
          ink_gold: { hex: '#fbbf24', bleed: 'rgba(251, 191, 36, 0.26)' },
          ink_cinnabar: { hex: '#f87171', bleed: 'rgba(248, 113, 113, 0.26)' },
          ink_amber: { hex: '#f59e0b', bleed: 'rgba(245, 158, 11, 0.26)' },
          ink_ziwei_galaxy: { hex: '#d8b4fe', bleed: 'rgba(216, 180, 254, 0.36)' },
        };
        const darkOverride = isDarkPaper ? DARK_PAPER_INK_MAP[window.__moyunInkId] : null;
        const effHex = darkOverride ? darkOverride.hex : (inkItem ? inkItem.hex : '#191613');
        const effBleed = darkOverride ? darkOverride.bleed : (inkItem ? inkItem.bleed : null);
        if (window.__moyunBridge && window.__moyunBridge.setWriterInkColor) {
          window.__moyunBridge.setWriterInkColor(effHex, effBleed);
        }
      }

      function spawnInkSpreadRing(cx, cy) {
        for (let r = 0; r < 2; r++) {
          const ring = document.createElement('span');
          ring.className = 'ink-spread-ring';
          ring.style.left = `${cx}px`;
          ring.style.top = `${cy}px`;
          ring.style.animationDelay = `${r * 110}ms`;
          document.body.appendChild(ring);
          setTimeout(() => ring.remove(), 900);
        }
      }

      // Track exact pen-up coordinates across Mouse, Pointer & Mobile Touch (touchend fires BEFORE pointerup on iOS/Android!)
      if (!window.__moyunPenTrackerBound) {
        window.__moyunPenTrackerBound = true;
        const recordPenPos = (x, y) => {
          if (typeof x === 'number' && typeof y === 'number' && Number.isFinite(x) && Number.isFinite(y)) {
            window.__moyunLastPenUp = { x, y, ts: Date.now() };
          }
        };
        document.addEventListener('pointerup', (ev) => {
          if (ev) recordPenPos(ev.clientX, ev.clientY);
        }, true);
        document.addEventListener('pointermove', (ev) => {
          if (ev && (ev.pointerType !== 'mouse' || ev.buttons !== 0)) {
            recordPenPos(ev.clientX, ev.clientY);
          }
        }, { capture: true, passive: true });
        document.addEventListener('touchend', (ev) => {
          const t = ev && ev.changedTouches && ev.changedTouches[0];
          if (t) recordPenPos(t.clientX, t.clientY);
        }, { capture: true, passive: true });
        document.addEventListener('touchmove', (ev) => {
          const t = ev && ev.touches && ev.touches[0];
          if (t) recordPenPos(t.clientX, t.clientY);
        }, { capture: true, passive: true });
      }

      // 60fps Canvas-driven Completion Burst Engine (silky smooth, delicate scale & soft translucency)
      const MoyunFxCanvas = (() => {
        let cvs = null;
        let ctx = null;
        let dpr = 1;
        let cssW = 0;
        let cssH = 0;
        let rafId = 0;
        let lastTs = 0;
        const rings = [];
        const parts = [];

        function ensureCanvas() {
          if (cvs && cvs.isConnected) return ctx;
          cvs = document.getElementById('moyun-fx-canvas');
          if (!cvs) {
            cvs = document.createElement('canvas');
            cvs.id = 'moyun-fx-canvas';
            // Use inset:0 + width/height:100% (NEVER 100vh!) so mobile browser toolbars never stretch Y coords
            cvs.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;width:100%;height:100%;pointer-events:none;z-index:9960;';
            document.body.appendChild(cvs);
          }
          resize();
          ctx = cvs.getContext('2d');
          return ctx;
        }

        function resize() {
          if (!cvs) return null;
          dpr = Math.min(window.devicePixelRatio || 1, 2);
          const rect = cvs.getBoundingClientRect();
          const w = Math.max(1, Math.round(rect.width || window.innerWidth));
          const h = Math.max(1, Math.round(rect.height || window.innerHeight));
          cssW = w;
          cssH = h;
          const bw = Math.round(w * dpr);
          const bh = Math.round(h * dpr);
          if (cvs.width !== bw || cvs.height !== bh) {
            cvs.width = bw;
            cvs.height = bh;
          }
          return rect;
        }

        function toCanvasPt(clientX, clientY) {
          ensureCanvas();
          const rect = resize();
          const ox = rect ? rect.left : 0;
          const oy = rect ? rect.top : 0;
          return { x: clientX - ox, y: clientY - oy };
        }

        window.addEventListener('resize', resize, { passive: true });
        if (window.visualViewport) {
          window.visualViewport.addEventListener('resize', resize, { passive: true });
        }

        function easeOutCubic(t) {
          const u = 1 - Math.max(0, Math.min(1, t));
          return 1 - u * u * u;
        }

        function drawGinkgoPath(c, s) {
          c.beginPath();
          c.moveTo(0, s * 0.55);
          c.quadraticCurveTo(-s * 0.58, s * 0.05, -s * 0.44, -s * 0.36);
          c.quadraticCurveTo(-s * 0.16, -s * 0.52, 0, -s * 0.22);
          c.quadraticCurveTo(s * 0.16, -s * 0.52, s * 0.44, -s * 0.36);
          c.quadraticCurveTo(s * 0.58, s * 0.05, 0, s * 0.55);
          c.closePath();
        }

        function tick(now) {
          if (!ctx) { rafId = 0; return; }
          const dt = Math.min(0.032, Math.max(0.004, (now - lastTs) / 1000));
          lastTs = now;

          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.clearRect(0, 0, cssW || window.innerWidth, cssH || window.innerHeight);

          // 1. Soft radial glow rings
          for (let i = rings.length - 1; i >= 0; i--) {
            const rg = rings[i];
            rg.age += dt;
            if (rg.age < rg.delay) continue;
            const localAge = rg.age - rg.delay;
            if (localAge >= rg.dur) { rings.splice(i, 1); continue; }
            const p = easeOutCubic(localAge / rg.dur);
            const r = rg.r0 + (rg.r1 - rg.r0) * p;
            const a = rg.alpha * (1 - p);

            ctx.save();
            const grad = ctx.createRadialGradient(rg.x, rg.y, r * 0.15, rg.x, rg.y, r);
            grad.addColorStop(0, `rgba(${rg.rgb}, ${(a * 0.55).toFixed(3)})`);
            grad.addColorStop(0.65, `rgba(${rg.rgb}, ${(a * 0.24).toFixed(3)})`);
            grad.addColorStop(1, `rgba(${rg.rgb}, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(rg.x, rg.y, r, 0, Math.PI * 2);
            ctx.fill();

            if (rg.strokeAlpha > 0) {
              ctx.strokeStyle = `rgba(${rg.rgb}, ${(a * rg.strokeAlpha).toFixed(3)})`;
              ctx.lineWidth = rg.lw || 1.1;
              ctx.beginPath();
              ctx.arc(rg.x, rg.y, r * 0.92, 0, Math.PI * 2);
              ctx.stroke();
            }
            ctx.restore();
          }

          // 2. Smooth physics particles
          for (let i = parts.length - 1; i >= 0; i--) {
            const pt = parts[i];
            pt.age += dt;
            if (pt.age < pt.delay) continue;
            const t = pt.age - pt.delay;
            if (t >= pt.dur) { parts.splice(i, 1); continue; }
            const prog = t / pt.dur;

            // Smooth drag + gravity + optional galaxy spiral swirl + gentle sway
            const drag = Math.pow(pt.drag, dt * 60);
            if (pt.swirl) {
              const swAng = pt.swirl * dt;
              const cosS = Math.cos(swAng);
              const sinS = Math.sin(swAng);
              const nvx = pt.vx * cosS - pt.vy * sinS;
              const nvy = pt.vx * sinS + pt.vy * cosS;
              pt.vx = nvx;
              pt.vy = nvy;
            }
            pt.vx *= drag;
            pt.vy = pt.vy * drag + pt.grav * dt;
            pt.x += (pt.vx + Math.sin(t * pt.swayFreq + pt.phase) * pt.swayAmp) * dt;
            pt.y += pt.vy * dt;
            pt.rot += pt.vrot * dt;

            // Smooth fade-in then soft fade-out
            const fadeIn = Math.min(1, prog / 0.14);
            const fadeOut = Math.pow(1 - prog, 1.35);
            const alpha = pt.alpha * fadeIn * fadeOut;
            if (alpha <= 0.008) continue;

            ctx.save();
            ctx.globalAlpha = alpha;

            if (pt.kind === 'ink') {
              const g = ctx.createRadialGradient(pt.x, pt.y, 0, pt.x, pt.y, pt.size * 1.35);
              g.addColorStop(0, pt.color);
              g.addColorStop(1, 'rgba(28, 24, 20, 0)');
              ctx.fillStyle = g;
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, pt.size * 1.35, 0, Math.PI * 2);
              ctx.fill();
            } else if (pt.kind === 'petal') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              const flip = 0.45 + 0.55 * Math.abs(Math.cos(t * pt.flipFreq + pt.phase));
              ctx.scale(1, flip);
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 6;
              ctx.fillStyle = pt.color;
              ctx.beginPath();
              ctx.moveTo(0, -pt.size * 0.55);
              ctx.bezierCurveTo(pt.size * 0.65, -pt.size * 0.55, pt.size * 0.72, pt.size * 0.35, 0, pt.size * 0.65);
              ctx.bezierCurveTo(-pt.size * 0.72, pt.size * 0.35, -pt.size * 0.65, -pt.size * 0.55, 0, -pt.size * 0.55);
              ctx.fill();
            } else if (pt.kind === 'ginkgo') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              const flip = 0.3 + 0.7 * Math.abs(Math.cos(t * pt.flipFreq + pt.phase));
              ctx.scale(flip, 1);
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 6;
              ctx.fillStyle = pt.color;
              drawGinkgoPath(ctx, pt.size);
              ctx.fill();
            } else if (pt.kind === 'streak') {
              const spd = Math.hypot(pt.vx, pt.vy);
              const ang = spd > 1 ? Math.atan2(pt.vy, pt.vx) : pt.rot;
              const len = Math.max(2.5, pt.size * (1 - prog * 0.55));
              ctx.translate(pt.x, pt.y);
              ctx.rotate(ang);
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 7;
              const g = ctx.createLinearGradient(-len, 0, 2, 0);
              g.addColorStop(0, 'rgba(255,255,255,0)');
              g.addColorStop(0.7, pt.color);
              g.addColorStop(1, '#fffaf0');
              ctx.strokeStyle = g;
              ctx.lineWidth = pt.lw || 1.6;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(-len, 0);
              ctx.lineTo(1.5, 0);
              ctx.stroke();
            } else if (pt.kind === 'lantern') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(Math.sin(t * pt.swayFreq + pt.phase) * 0.14);
              const s = pt.size;
              ctx.shadowColor = 'rgba(251, 146, 60, 0.92)';
              ctx.shadowBlur = 12;
              const lg = ctx.createLinearGradient(0, -s * 1.2, 0, s * 0.9);
              lg.addColorStop(0, '#dc2626');
              lg.addColorStop(0.45, '#f97316');
              lg.addColorStop(0.85, '#fde047');
              lg.addColorStop(1, '#fffbeb');
              ctx.fillStyle = lg;
              ctx.beginPath();
              ctx.moveTo(-s * 0.72, -s * 0.95);
              ctx.quadraticCurveTo(0, -s * 1.35, s * 0.72, -s * 0.95);
              ctx.lineTo(s * 0.46, s * 0.75);
              ctx.lineTo(-s * 0.46, s * 0.75);
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(0, s * 0.42, s * 0.24, 0, Math.PI * 2);
              ctx.fill();
            } else if (pt.kind === 'bamboo') {
              // Slender pointed bamboo leaf fluttering 360°
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              const flip = 0.4 + 0.6 * Math.abs(Math.cos(t * pt.flipFreq + pt.phase));
              ctx.scale(1, flip);
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 5;
              ctx.fillStyle = pt.color;
              ctx.beginPath();
              ctx.moveTo(-pt.size * 1.15, 0);
              ctx.quadraticCurveTo(0, -pt.size * 0.46, pt.size * 1.25, 0);
              ctx.quadraticCurveTo(0, pt.size * 0.46, -pt.size * 1.15, 0);
              ctx.closePath();
              ctx.fill();
            } else if (pt.kind === 'snowflake') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              ctx.strokeStyle = pt.color;
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 6;
              ctx.lineWidth = 1.2;
              ctx.lineCap = 'round';
              const s = pt.size;
              for (let k = 0; k < 3; k++) {
                ctx.rotate(Math.PI / 3);
                ctx.beginPath();
                ctx.moveTo(-s, 0); ctx.lineTo(s, 0);
                ctx.stroke();
              }
            } else if (pt.kind === 'butterfly') {
              const spd = Math.hypot(pt.vx, pt.vy);
              const ang = spd > 1 ? Math.atan2(pt.vy, pt.vx) + Math.PI * 0.5 : pt.rot;
              const flap = 0.25 + 0.75 * Math.abs(Math.sin(t * 14 + pt.phase));
              const s = pt.size;
              ctx.translate(pt.x, pt.y);
              ctx.rotate(ang);
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 6;
              ctx.fillStyle = pt.color;
              [-1, 1].forEach((dir) => {
                ctx.save();
                ctx.scale(dir * flap, 1);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.bezierCurveTo(s * 0.9, -s * 0.85, s * 1.25, -s * 0.1, s * 0.45, s * 0.12);
                ctx.bezierCurveTo(s * 0.85, s * 0.35, s * 0.55, s * 0.9, 0, s * 0.35);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              });
            } else if (pt.kind === 'feather') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              const flip = 0.45 + 0.55 * Math.abs(Math.cos(t * pt.flipFreq + pt.phase));
              ctx.scale(1, flip);
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 8;
              const s = pt.size;
              ctx.fillStyle = pt.color;
              ctx.beginPath();
              ctx.moveTo(-s * 1.25, 0);
              ctx.quadraticCurveTo(-s * 0.1, -s * 0.52, s * 1.3, 0);
              ctx.quadraticCurveTo(-s * 0.1, s * 0.52, -s * 1.25, 0);
              ctx.closePath();
              ctx.fill();
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 0.9;
              ctx.beginPath();
              ctx.moveTo(-s * 1.1, 0); ctx.lineTo(s * 1.0, 0);
              ctx.stroke();
            } else if (pt.kind === 'lotusflower') {
              // Recognizable stylized pink lotus blossom (cupped 5-petal lotus silhouette + golden heart + jade calyx)
              const bloom = easeOutCubic(Math.min(1, prog * 2.1));
              const R = pt.size * (0.45 + 0.65 * bloom);
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              ctx.shadowColor = 'rgba(236, 72, 153, 0.45)';
              ctx.shadowBlur = 4;
              const drawLotusPetal = (ang, len, wid, col) => {
                ctx.save();
                ctx.rotate(ang);
                ctx.fillStyle = col;
                ctx.beginPath();
                ctx.moveTo(0, R * 0.22);
                ctx.quadraticCurveTo(wid, -len * 0.32, 0, -len);
                ctx.quadraticCurveTo(-wid, -len * 0.32, 0, R * 0.22);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              };
              // Outer wide side petals (soft blush pink)
              drawLotusPetal(-1.02, R * 0.88, R * 0.34, '#fbcfe8');
              drawLotusPetal( 1.02, R * 0.88, R * 0.34, '#fbcfe8');
              // Mid cupped petals (medium lotus pink)
              drawLotusPetal(-0.52, R * 1.02, R * 0.38, '#f472b6');
              drawLotusPetal( 0.52, R * 1.02, R * 0.38, '#f472b6');
              // Center tall lotus petal (vivid rose pink)
              drawLotusPetal(0, R * 1.15, R * 0.40, '#ec4899');
              // Inner pearl highlight on center petal
              drawLotusPetal(0, R * 0.68, R * 0.20, '#fff1f2');
              // Tiny golden stamen heart at base
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fde047';
              ctx.beginPath();
              ctx.arc(0, R * 0.14, R * 0.17, 0, Math.PI * 2);
              ctx.fill();
              // Delicate jade lotus calyx cup underneath
              ctx.fillStyle = '#10b981';
              ctx.beginPath();
              ctx.ellipse(0, R * 0.32, R * 0.42, R * 0.12, 0, 0, Math.PI * 2);
              ctx.fill();
            } else if (pt.kind === 'constnode') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              const tw = 0.62 + 0.38 * Math.sin(t * 7.5 + pt.phase);
              const r = pt.size * (0.72 + 0.36 * tw);
              if (!pt.noShadow) {
                ctx.shadowColor = pt.glow;
                ctx.shadowBlur = 8;
              }
              ctx.fillStyle = pt.color;
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const rad = k % 2 === 0 ? r : r * 0.24;
                const a = (k * Math.PI) / 4;
                if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
              }
              ctx.closePath();
              ctx.fill();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#ffffff';
              ctx.globalAlpha = alpha * 0.92;
              ctx.beginPath();
              ctx.arc(0, 0, Math.max(0.7, r * 0.22), 0, Math.PI * 2);
              ctx.fill();
            } else if (pt.kind === 'astrolabe') {
              // Imperial Celestial Astrolabe Sigil expanding & rotating behind Ziwei Seal impact
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              const R = pt.size * (0.28 + 0.88 * easeOutCubic(Math.min(1, prog * 1.45)));
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 12;
              // Outer golden celestial circle
              ctx.strokeStyle = pt.color;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(0, 0, R, 0, Math.PI * 2);
              ctx.stroke();
              // Inner dashed astral ring
              ctx.strokeStyle = '#e9d5ff';
              ctx.lineWidth = 1.1;
              ctx.setLineDash([4, 4]);
              ctx.beginPath();
              ctx.arc(0, 0, R * 0.72, 0, Math.PI * 2);
              ctx.stroke();
              ctx.setLineDash([]);
              // Inscribed twin rotated squares (8-point celestial octagram)
              ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
              ctx.lineWidth = 1.0;
              for (let sq = 0; sq < 2; sq++) {
                ctx.save();
                ctx.rotate((sq * Math.PI) / 4);
                const s = R * 0.68;
                ctx.strokeRect(-s, -s, s * 2, s * 2);
                ctx.restore();
              }
              // 8 cardinal star-spikes on the compass rim
              ctx.fillStyle = '#fef9c3';
              for (let k = 0; k < 8; k++) {
                const a = (k * Math.PI) / 4;
                const px = Math.cos(a) * R;
                const py = Math.sin(a) * R;
                const sr = k % 2 === 0 ? 4.4 : 2.6;
                ctx.beginPath();
                ctx.moveTo(px, py - sr); ctx.lineTo(px + sr * 0.3, py - sr * 0.3);
                ctx.lineTo(px + sr, py); ctx.lineTo(px + sr * 0.3, py + sr * 0.3);
                ctx.lineTo(px, py + sr); ctx.lineTo(px - sr * 0.3, py + sr * 0.3);
                ctx.lineTo(px - sr, py); ctx.lineTo(px - sr * 0.3, py - sr * 0.3);
                ctx.closePath();
                ctx.fill();
              }
            } else if (pt.kind === 'starflare') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              const pulse = Math.sin(prog * Math.PI);
              const R = pt.size * (0.35 + 0.85 * easeOutCubic(Math.min(1, prog * 2.2)));
              ctx.shadowColor = pt.glow;
              ctx.shadowBlur = 14;
              ctx.fillStyle = pt.color;
              ctx.globalAlpha = alpha * (0.55 + 0.45 * pulse);
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const rad = k % 2 === 0 ? R : R * 0.14;
                const a = (k * Math.PI) / 4;
                if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
              }
              ctx.closePath();
              ctx.fill();
              ctx.fillStyle = '#ffffff';
              ctx.globalAlpha = alpha * 0.95;
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const rad = k % 2 === 0 ? R * 0.56 : R * 0.09;
                const a = (k * Math.PI) / 4;
                if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
              }
              ctx.closePath();
              ctx.fill();
            } else if (pt.kind === 'star') {
              ctx.translate(pt.x, pt.y);
              ctx.rotate(pt.rot);
              const sc = 0.55 + 0.55 * Math.sin(prog * Math.PI);
              const r = pt.size * sc;
              ctx.fillStyle = pt.color;
              ctx.beginPath();
              for (let k = 0; k < 8; k++) {
                const rad = k % 2 === 0 ? r : r * 0.28;
                const a = (k * Math.PI) / 4;
                if (k === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
                else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
              }
              ctx.closePath();
              ctx.fill();
            } else {
              // Soft glowing spark / pollen / dust speck
              if (!pt.noShadow) {
                ctx.shadowColor = pt.glow;
                ctx.shadowBlur = 5;
              }
              ctx.fillStyle = pt.color;
              const sc = 0.65 + 0.35 * Math.sin(prog * Math.PI);
              ctx.beginPath();
              ctx.arc(pt.x, pt.y, pt.size * sc, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // 2B. Constellation star-to-star luminous hairline web (DEV-style for Ziwei Galaxy Ink & Burst)
          const constNodes = [];
          for (let i = 0; i < parts.length; i++) {
            const p = parts[i];
            if (p.kind === 'constnode' && p.age >= p.delay && p.age < p.delay + p.dur) {
              const prog = (p.age - p.delay) / p.dur;
              const a = p.alpha * Math.min(1, prog / 0.14) * Math.pow(1 - prog, 1.35);
              if (a > 0.03) constNodes.push({ x: p.x, y: p.y, a, group: p.linkGroup || 'trail', dist: p.linkDist || 68, gold: p.goldLink });
            }
          }
          if (constNodes.length > 1) {
            ctx.save();
            ctx.lineCap = 'round';
            for (let i = 0; i < constNodes.length; i++) {
              const a = constNodes[i];
              let linksForA = 0;
              for (let j = i + 1; j < constNodes.length && linksForA < 3; j++) {
                const b = constNodes[j];
                if (a.group !== b.group) continue;
                const maxD = Math.min(a.dist, b.dist);
                const d = Math.hypot(a.x - b.x, a.y - b.y);
                if (d > 6 && d < maxD) {
                  linksForA++;
                  const la = (1 - d / maxD) * Math.min(a.a, b.a) * 0.72;
                  ctx.strokeStyle = (a.gold && b.gold)
                    ? `rgba(253, 224, 71, ${la.toFixed(3)})`
                    : (a.gold || b.gold)
                      ? `rgba(233, 213, 255, ${la.toFixed(3)})`
                      : `rgba(168, 85, 247, ${la.toFixed(3)})`;
                  ctx.lineWidth = d < maxD * 0.45 ? 1.15 : 0.85;
                  ctx.beginPath();
                  ctx.moveTo(a.x, a.y);
                  ctx.lineTo(b.x, b.y);
                  ctx.stroke();
                }
              }
            }
            ctx.restore();
          }

          if (rings.length > 0 || parts.length > 0) {
            rafId = requestAnimationFrame(tick);
          } else {
            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
            rafId = 0;
          }
        }

        function ensureLoop() {
          if (!rafId) {
            lastTs = performance.now();
            rafId = requestAnimationFrame(tick);
          }
        }

        function spawn(id, rawX, rawY) {
          const pt = toCanvasPt(rawX, rawY);
          const cx = pt.x;
          const cy = pt.y;
          if (id === 'burst_default') {
            rings.push({ x: cx, y: cy, r0: 3, r1: 20, dur: 0.48, delay: 0, age: 0, alpha: 0.22, strokeAlpha: 0.26, lw: 0.85, rgb: '38, 33, 28' });
            rings.push({ x: cx, y: cy, r0: 4, r1: 28, dur: 0.58, delay: 0.06, age: 0, alpha: 0.13, strokeAlpha: 0.18, lw: 0.7, rgb: '76, 66, 54' });
            for (let i = 0; i < 8; i++) {
              const ang = (Math.PI * 2 * i) / 8 + (Math.random() - 0.5) * 0.5;
              const spd = 16 + Math.random() * 26;
              parts.push({
                kind: 'ink', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 4,
                drag: 0.90, grav: 10, swayFreq: 0, swayAmp: 0, phase: 0,
                rot: 0, vrot: 0, flipFreq: 0,
                size: 1.1 + Math.random() * 1.2, alpha: 0.34,
                color: 'rgba(38, 33, 28, 0.55)', glow: 'transparent',
                dur: 0.42 + Math.random() * 0.16, delay: 0, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_sakura') {
            rings.push({ x: cx, y: cy, r0: 5, r1: 36, dur: 0.64, delay: 0, age: 0, alpha: 0.36, strokeAlpha: 0.55, lw: 1.1, rgb: '244, 114, 182' });
            const cols = ['#f9a8d4', '#fbcfe8', '#f472b6', '#fda4af'];
            for (let i = 0; i < 13; i++) {
              const ang = (Math.PI * 2 * i) / 13 + (Math.random() - 0.5) * 0.45;
              const spd = 48 + Math.random() * 68;
              parts.push({
                kind: 'petal', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 16,
                drag: 0.935, grav: 56, swayFreq: 4.5 + Math.random() * 2.5, swayAmp: 14 + Math.random() * 12,
                phase: Math.random() * Math.PI * 2,
                rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 4.2,
                flipFreq: 4.2 + Math.random() * 2.5,
                size: 4.2 + Math.random() * 2.6, alpha: 0.68,
                color: cols[i % cols.length], glow: 'rgba(244, 114, 182, 0.65)',
                dur: 0.78 + Math.random() * 0.28, delay: Math.random() * 0.04, age: 0,
              });
            }
            for (let s = 0; s < 6; s++) {
              const ang = (Math.PI * 2 * s) / 6 + Math.random() * 0.5;
              const spd = 34 + Math.random() * 48;
              parts.push({
                kind: 'spark', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 18,
                drag: 0.92, grav: 16, swayFreq: 0, swayAmp: 0, phase: 0,
                rot: 0, vrot: 0, flipFreq: 0,
                size: 1.5 + Math.random() * 0.9, alpha: 0.58,
                color: '#fff1f2', glow: 'rgba(244, 114, 182, 0.8)',
                dur: 0.55 + Math.random() * 0.22, delay: 0.04 + Math.random() * 0.08, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_ginkgo') {
            rings.push({ x: cx, y: cy, r0: 5, r1: 38, dur: 0.68, delay: 0, age: 0, alpha: 0.36, strokeAlpha: 0.55, lw: 1.1, rgb: '245, 158, 11' });
            const cols = ['#fde047', '#fbbf24', '#f59e0b', '#fef08a'];
            for (let i = 0; i < 12; i++) {
              const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.45;
              const spd = 50 + Math.random() * 68;
              parts.push({
                kind: 'ginkgo', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 18,
                drag: 0.935, grav: 58, swayFreq: 4 + Math.random() * 2.2, swayAmp: 16 + Math.random() * 10,
                phase: Math.random() * Math.PI * 2,
                rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 4.5,
                flipFreq: 4.8 + Math.random() * 2.6,
                size: 5.2 + Math.random() * 2.8, alpha: 0.7,
                color: cols[i % cols.length], glow: 'rgba(245, 158, 11, 0.68)',
                dur: 0.82 + Math.random() * 0.28, delay: Math.random() * 0.04, age: 0,
              });
            }
            for (let g = 0; g < 7; g++) {
              const ang = (Math.PI * 2 * g) / 7 + Math.random() * 0.45;
              const spd = 34 + Math.random() * 52;
              parts.push({
                kind: 'spark', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 22,
                drag: 0.92, grav: 14, swayFreq: 0, swayAmp: 0, phase: 0,
                rot: 0, vrot: 0, flipFreq: 0,
                size: 1.5 + Math.random() * 0.9, alpha: 0.62,
                color: '#fefce8', glow: 'rgba(250, 204, 21, 0.85)',
                dur: 0.58 + Math.random() * 0.22, delay: 0.03 + Math.random() * 0.08, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_inkwave') {
            // Lá Trúc Bay (竹叶): Jade-green bamboo leaves radiating cleanly 360° with light jade mist
            rings.push({ x: cx, y: cy, r0: 5, r1: 38, dur: 0.64, delay: 0, age: 0, alpha: 0.34, strokeAlpha: 0.52, lw: 1.1, rgb: '16, 185, 129' });
            const bCols = ['#059669', '#10b981', '#34d399', '#6ee7b7'];
            for (let i = 0; i < 14; i++) {
              const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.32;
              const spd = 56 + Math.random() * 68;
              parts.push({
                kind: 'bamboo', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 8,
                drag: 0.935, grav: 16, swayFreq: 4.0 + Math.random() * 2.2, swayAmp: 10 + Math.random() * 8,
                phase: Math.random() * Math.PI * 2,
                rot: ang, vrot: (Math.random() - 0.5) * 3.8,
                flipFreq: 4.2 + Math.random() * 2.4,
                size: 4.8 + Math.random() * 2.6, alpha: 0.84,
                color: bCols[i % bCols.length], glow: 'rgba(16, 185, 129, 0.58)',
                dur: 0.72 + Math.random() * 0.26, delay: Math.random() * 0.04, age: 0,
              });
            }
            for (let s = 0; s < 6; s++) {
              const ang = (Math.PI * 2 * s) / 6 + Math.random() * 0.5;
              const spd = 34 + Math.random() * 44;
              parts.push({
                kind: 'spark', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 10,
                drag: 0.92, grav: 8, swayFreq: 0, swayAmp: 0, phase: 0,
                rot: 0, vrot: 0, flipFreq: 0,
                size: 1.6 + Math.random() * 1.0, alpha: 0.65,
                color: '#d1fae5', glow: 'rgba(52, 211, 153, 0.8)',
                dur: 0.54 + Math.random() * 0.2, delay: 0.03, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_snow') {
            rings.push({ x: cx, y: cy, r0: 5, r1: 42, dur: 0.68, delay: 0, age: 0, alpha: 0.36, strokeAlpha: 0.58, lw: 1.1, rgb: '125, 211, 252' });
            const snCols = ['#ffffff', '#e0f2fe', '#7dd3fc', '#bae6fd'];
            for (let i = 0; i < 14; i++) {
              const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.38;
              const spd = 48 + Math.random() * 64;
              parts.push({
                kind: i % 3 === 0 ? 'star' : 'snowflake', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 8,
                drag: 0.94, grav: 20, swayFreq: 3.6 + Math.random() * 2, swayAmp: 10 + Math.random() * 8,
                phase: Math.random() * Math.PI * 2, rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 3.5, flipFreq: 0,
                size: 4.2 + Math.random() * 2.4, alpha: 0.88,
                color: snCols[i % snCols.length], glow: 'rgba(56, 189, 248, 0.78)',
                dur: 0.82 + Math.random() * 0.3, delay: Math.random() * 0.04, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_lotus') {
            // Cánh Sen Hồng (莲韵): 5 crisp stylized pink lotus flowers blooming outward + 2 serene aqua water ripples
            rings.push({ x: cx, y: cy, r0: 5, r1: 38, dur: 0.64, delay: 0, age: 0, alpha: 0.34, strokeAlpha: 0.56, lw: 1.3, rgb: '45, 212, 191' });
            rings.push({ x: cx, y: cy, r0: 8, r1: 56, dur: 0.84, delay: 0.14, age: 0, alpha: 0.22, strokeAlpha: 0.40, lw: 1.0, rgb: '244, 114, 182' });
            const flowerCnt = 5;
            for (let i = 0; i < flowerCnt; i++) {
              const ang = (Math.PI * 2 * i) / flowerCnt - Math.PI * 0.5 + (Math.random() - 0.5) * 0.20;
              const spd = 44 + Math.random() * 26;
              parts.push({
                kind: 'lotusflower', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 8,
                drag: 0.92, grav: 6, swayFreq: 2.6, swayAmp: 4,
                phase: i * 1.2, rot: (Math.random() - 0.5) * 0.45, vrot: (Math.random() - 0.5) * 0.65,
                flipFreq: 0, size: 10.5 + Math.random() * 2.2, alpha: 0.95,
                color: '#ec4899', glow: 'rgba(236, 72, 153, 0.55)',
                dur: 0.86 + Math.random() * 0.20, delay: i * 0.03, age: 0,
              });
            }
            for (let d = 0; d < 6; d++) {
              const ang = (Math.PI * 2 * d) / 6 + 0.3;
              const spd = 24 + Math.random() * 24;
              parts.push({
                kind: 'spark', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 12,
                drag: 0.94, grav: -10, swayFreq: 0, swayAmp: 0, phase: 0,
                rot: 0, vrot: 0, flipFreq: 0,
                size: 1.6 + Math.random() * 0.9, alpha: 0.82,
                color: d % 2 === 0 ? '#fde047' : '#a7f3d0', glow: 'rgba(45, 212, 191, 0.82)',
                dur: 0.65 + Math.random() * 0.2, delay: 0.05, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_butterfly') {
            rings.push({ x: cx, y: cy, r0: 4, r1: 40, dur: 0.62, delay: 0, age: 0, alpha: 0.32, strokeAlpha: 0.48, lw: 1.1, rgb: '56, 189, 248' });
            const bfCols = ['#1e293b', '#0f766e', '#0284c7', '#334155'];
            for (let i = 0; i < 5; i++) {
              const ang = (Math.PI * 2 * i) / 5 - Math.PI * 0.5 + (Math.random() - 0.5) * 0.45;
              const spd = 54 + Math.random() * 44;
              parts.push({
                kind: 'butterfly', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 14,
                drag: 0.96, grav: -10, swayFreq: 5.2 + Math.random() * 2, swayAmp: 16,
                phase: i * 1.3, rot: ang, vrot: 0, flipFreq: 0,
                size: 6.4 + Math.random() * 2.4, alpha: 0.9,
                color: bfCols[i % bfCols.length], glow: 'rgba(56, 189, 248, 0.72)',
                dur: 0.98 + Math.random() * 0.3, delay: i * 0.035, age: 0,
              });
            }
            for (let s = 0; s < 8; s++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 28 + Math.random() * 44;
              parts.push({
                kind: 'spark', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                drag: 0.92, grav: 6, swayFreq: 0, swayAmp: 0, phase: 0, rot: 0, vrot: 0, flipFreq: 0,
                size: 1.6 + Math.random() * 1.1, alpha: 0.72,
                color: '#7dd3fc', glow: 'rgba(56, 189, 248, 0.85)',
                dur: 0.62 + Math.random() * 0.22, delay: 0.04, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_phoenix') {
            rings.push({ x: cx, y: cy, r0: 5, r1: 46, dur: 0.56, delay: 0, age: 0, alpha: 0.46, strokeAlpha: 0.72, lw: 1.5, rgb: '249, 115, 22' });
            rings.push({ x: cx, y: cy, r0: 7, r1: 58, dur: 0.72, delay: 0.08, age: 0, alpha: 0.30, strokeAlpha: 0.48, lw: 1.0, rgb: '253, 224, 71' });
            const phCols = ['#dc2626', '#f97316', '#f59e0b', '#fb923c'];
            for (let i = 0; i < 12; i++) {
              const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.3;
              const spd = 64 + Math.random() * 68;
              parts.push({
                kind: 'feather', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 14,
                drag: 0.93, grav: 12, swayFreq: 4.0, swayAmp: 10,
                phase: i, rot: ang, vrot: (Math.random() - 0.5) * 3.6, flipFreq: 4.0,
                size: 5.8 + Math.random() * 2.6, alpha: 0.9,
                color: phCols[i % phCols.length], glow: 'rgba(249, 115, 22, 0.88)',
                dur: 0.82 + Math.random() * 0.28, delay: Math.random() * 0.03, age: 0,
              });
            }
            for (let s = 0; s < 10; s++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 44 + Math.random() * 66;
              parts.push({
                kind: 'spark', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 22,
                drag: 0.93, grav: -16, swayFreq: 0, swayAmp: 0, phase: 0, rot: 0, vrot: 0, flipFreq: 0,
                size: 1.9 + Math.random() * 1.4, alpha: 0.88,
                color: s % 2 === 0 ? '#fef08a' : '#fb923c', glow: 'rgba(253, 224, 71, 0.92)',
                dur: 0.68 + Math.random() * 0.26, delay: 0.02, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_galaxy') {
            rings.push({ x: cx, y: cy, r0: 4, r1: 48, dur: 0.56, delay: 0, age: 0, alpha: 0.48, strokeAlpha: 0.78, lw: 1.6, rgb: '168, 85, 247' });
            rings.push({ x: cx, y: cy, r0: 6, r1: 62, dur: 0.74, delay: 0.08, age: 0, alpha: 0.34, strokeAlpha: 0.56, lw: 1.1, rgb: '56, 189, 248' });
            const gxCols = ['#c084fc', '#38bdf8', '#fde047', '#f472b6', '#ffffff'];
            for (let i = 0; i < 16; i++) {
              const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.26;
              const spd = 68 + Math.random() * 78;
              parts.push({
                kind: i % 3 === 0 ? 'streak' : 'star', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                drag: 0.92, grav: 4, swayFreq: 0, swayAmp: 0, phase: 0,
                rot: ang, vrot: (Math.random() - 0.5) * 5.0, flipFreq: 0,
                size: i % 3 === 0 ? (7.2 + Math.random() * 4.2) : (3.8 + Math.random() * 2.6), lw: 1.6, alpha: 0.92,
                color: gxCols[i % gxCols.length], glow: 'rgba(168, 85, 247, 0.88)',
                dur: 0.74 + Math.random() * 0.26, delay: Math.random() * 0.03, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_ziwei_trinity') {
            // V176 Mythic 9999 Burst: Tử Vi Tam Biến (紫微三变) — Cycles cleanly through 3 distinct DEV-inspired violet-gold star animations
            const variant = (window.__moyunZiweiBurstStep = ((window.__moyunZiweiBurstStep || 0) + 1) % 3);
            const burstGrp = 'zwb_' + Date.now() + '_' + Math.floor(Math.random() * 999);
            const zwCols = ['#9333ea', '#c084fc', '#e9d5ff', '#fde047', '#fef08a', '#ffffff'];

            if (variant === 1) {
              // VARIANT 1 — Tinh Võng Tụ Quang (星网聚光 · DEV Constellation Web Burst)
              rings.push({ x: cx, y: cy, r0: 4, r1: 58, dur: 0.62, delay: 0, age: 0, alpha: 0.50, strokeAlpha: 0.85, lw: 1.6, rgb: '147, 51, 234' });
              rings.push({ x: cx, y: cy, r0: 7, r1: 74, dur: 0.82, delay: 0.07, age: 0, alpha: 0.34, strokeAlpha: 0.62, lw: 1.15, rgb: '250, 204, 21' });
              for (let i = 0; i < 16; i++) {
                const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.24;
                const spd = 56 + (i % 3) * 28 + Math.random() * 26;
                const isGold = i % 3 === 0;
                parts.push({
                  kind: 'constnode', linkGroup: burstGrp, linkDist: 78, goldLink: isGold,
                  x: cx, y: cy,
                  vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                  drag: 0.925, grav: 0, swayFreq: 2.2, swayAmp: 5, phase: i * 0.7,
                  rot: ang, vrot: (Math.random() - 0.5) * 4.2, flipFreq: 0,
                  size: isGold ? (4.4 + Math.random() * 2.2) : (3.6 + Math.random() * 2.4),
                  alpha: 0.96,
                  color: isGold ? '#fde047' : (i % 2 === 0 ? '#c084fc' : '#a855f7'),
                  glow: isGold ? 'rgba(250, 204, 21, 0.92)' : 'rgba(168, 85, 247, 0.92)',
                  dur: 0.95 + Math.random() * 0.28, delay: Math.random() * 0.03, age: 0,
                });
              }
            } else if (variant === 2) {
              // VARIANT 2 — Ngân Hà Song Toàn (银河双旋 · Twin Galaxy Spiral)
              rings.push({ x: cx, y: cy, r0: 5, r1: 64, dur: 0.76, delay: 0, age: 0, alpha: 0.44, strokeAlpha: 0.76, lw: 1.5, rgb: '168, 85, 247' });
              rings.push({ x: cx, y: cy, r0: 3, r1: 42, dur: 0.54, delay: 0.05, age: 0, alpha: 0.42, strokeAlpha: 0.72, lw: 1.2, rgb: '253, 224, 71' });
              const spiralDir = Math.random() < 0.5 ? 1 : -1;
              for (let arm = 0; arm < 2; arm++) {
                const armBase = arm * Math.PI;
                for (let k = 0; k < 10; k++) {
                  const ang = armBase + k * 0.30 * spiralDir;
                  const spd = 48 + k * 10.5;
                  const isGold = (k + arm) % 3 === 0;
                  parts.push({
                    kind: k % 2 === 0 ? 'constnode' : 'spark',
                    linkGroup: burstGrp + '_a' + arm, linkDist: 54, goldLink: isGold,
                    swirl: 3.1 * spiralDir,
                    x: cx, y: cy,
                    vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                    drag: 0.935, grav: 0, swayFreq: 0, swayAmp: 0, phase: k * 0.5,
                    rot: ang, vrot: 4.5 * spiralDir, flipFreq: 0,
                    size: k % 2 === 0 ? (3.5 + (k % 3) * 1.1) : (1.9 + Math.random() * 1.3),
                    alpha: 0.95,
                    color: isGold ? '#fef08a' : zwCols[(k + arm) % zwCols.length],
                    glow: isGold ? 'rgba(250, 204, 21, 0.92)' : 'rgba(168, 85, 247, 0.92)',
                    dur: 0.88 + k * 0.025, delay: k * 0.015, age: 0,
                  });
                }
              }
            } else {
              // VARIANT 3 — Tử Kim Lưu Tinh (紫金流星 · Astral Supernova Flare & Violet-Gold Meteors)
              rings.push({ x: cx, y: cy, r0: 4, r1: 68, dur: 0.58, delay: 0, age: 0, alpha: 0.52, strokeAlpha: 0.88, lw: 1.8, rgb: '192, 132, 252' });
              rings.push({ x: cx, y: cy, r0: 6, r1: 82, dur: 0.78, delay: 0.06, age: 0, alpha: 0.34, strokeAlpha: 0.64, lw: 1.1, rgb: '250, 204, 21' });
              parts.push({
                kind: 'starflare', x: cx, y: cy,
                vx: 0, vy: 0, drag: 1, grav: 0, swayFreq: 0, swayAmp: 0, phase: 0,
                rot: Math.PI / 4, vrot: 0.65, flipFreq: 0,
                size: 32, alpha: 0.96,
                color: '#fde047', glow: 'rgba(168, 85, 247, 0.95)',
                dur: 0.52, delay: 0, age: 0,
              });
              for (let i = 0; i < 12; i++) {
                const ang = (Math.PI * 2 * i) / 12 + (Math.random() - 0.5) * 0.16;
                const spd = 112 + Math.random() * 76;
                const isGold = i % 2 === 0;
                parts.push({
                  kind: 'streak', x: cx, y: cy,
                  vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                  drag: 0.915, grav: 6, swayFreq: 0, swayAmp: 0, phase: 0,
                  rot: ang, vrot: 0, flipFreq: 0,
                  size: 10.5 + Math.random() * 6.5, lw: isGold ? 1.9 : 1.7, alpha: 0.95,
                  color: isGold ? '#fde047' : '#c084fc',
                  glow: isGold ? 'rgba(250, 204, 21, 0.95)' : 'rgba(168, 85, 247, 0.95)',
                  dur: 0.54 + Math.random() * 0.18, delay: 0, age: 0,
                });
              }
              for (let s = 0; s < 12; s++) {
                const ang = (Math.PI * 2 * s) / 12 + 0.18 + (Math.random() - 0.5) * 0.3;
                const spd = 48 + Math.random() * 68;
                const isGold = s % 3 === 0;
                parts.push({
                  kind: 'star', x: cx, y: cy,
                  vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                  drag: 0.93, grav: 8, swayFreq: 2.5, swayAmp: 4, phase: s,
                  rot: Math.random() * Math.PI, vrot: (Math.random() - 0.5) * 5.2, flipFreq: 0,
                  size: 3.4 + Math.random() * 2.6, alpha: 0.92,
                  color: isGold ? '#fef08a' : (s % 2 === 0 ? '#d8b4fe' : '#a855f7'),
                  glow: isGold ? 'rgba(250, 204, 21, 0.90)' : 'rgba(168, 85, 247, 0.90)',
                  dur: 0.78 + Math.random() * 0.28, delay: 0.06 + Math.random() * 0.06, age: 0,
                });
              }
            }
            ensureLoop();
            return;
          }

          if (id === 'stamp_ziwei_slam') {
            // Dramatic Imperial Ziwei Seal Slam Impact: Rotating Celestial Astrolabe + Triple Shockwave + Constellation Starburst + Meteors
            const slamGrp = 'zw_slam_' + Date.now() + '_' + Math.floor(Math.random() * 999);
            rings.push({ x: cx, y: cy, r0: 12, r1: 86, dur: 0.62, delay: 0, age: 0, alpha: 0.56, strokeAlpha: 0.92, lw: 2.0, rgb: '147, 51, 234' });
            rings.push({ x: cx, y: cy, r0: 14, r1: 110, dur: 0.84, delay: 0.06, age: 0, alpha: 0.42, strokeAlpha: 0.78, lw: 1.4, rgb: '250, 204, 21' });
            rings.push({ x: cx, y: cy, r0: 18, r1: 132, dur: 1.02, delay: 0.12, age: 0, alpha: 0.26, strokeAlpha: 0.52, lw: 1.0, rgb: '216, 180, 254' });

            // Expanding Celestial Astrolabe Sigil
            parts.push({
              kind: 'astrolabe', x: cx, y: cy,
              vx: 0, vy: 0, drag: 1, grav: 0, swayFreq: 0, swayAmp: 0, phase: 0,
              rot: 0, vrot: 1.15, flipFreq: 0,
              size: 74, alpha: 0.94,
              color: '#fde047', glow: 'rgba(168, 85, 247, 0.95)',
              dur: 0.92, delay: 0, age: 0,
            });
            // Central crisp starflare flash
            parts.push({
              kind: 'starflare', x: cx, y: cy,
              vx: 0, vy: 0, drag: 1, grav: 0, swayFreq: 0, swayAmp: 0, phase: 0,
              rot: Math.PI / 8, vrot: -0.9, flipFreq: 0,
              size: 46, alpha: 0.96,
              color: '#fef08a', glow: 'rgba(250, 204, 21, 0.95)',
              dur: 0.48, delay: 0, age: 0,
            });
            // 18 Violet-Gold Constellation Star Nodes weaving web on impact
            for (let i = 0; i < 18; i++) {
              const ang = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.22;
              const spd = 76 + (i % 3) * 32 + Math.random() * 28;
              const isGold = i % 2 === 0;
              parts.push({
                kind: 'constnode', linkGroup: slamGrp, linkDist: 86, goldLink: isGold,
                x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                drag: 0.92, grav: 2, swayFreq: 2.2, swayAmp: 4, phase: i * 0.6,
                rot: ang, vrot: (Math.random() - 0.5) * 5.0, flipFreq: 0,
                size: isGold ? (4.6 + Math.random() * 2.4) : (3.8 + Math.random() * 2.2),
                alpha: 0.98,
                color: isGold ? '#fde047' : (i % 3 === 1 ? '#c084fc' : '#e9d5ff'),
                glow: isGold ? 'rgba(250, 204, 21, 0.95)' : 'rgba(168, 85, 247, 0.95)',
                dur: 1.05 + Math.random() * 0.30, delay: Math.random() * 0.025, age: 0,
              });
            }
            // 10 Imperial Comet Meteors slicing outward
            for (let m = 0; m < 10; m++) {
              const ang = (Math.PI * 2 * m) / 10 + 0.14;
              const spd = 135 + Math.random() * 75;
              const isGold = m % 2 === 0;
              parts.push({
                kind: 'streak', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                drag: 0.90, grav: 4, swayFreq: 0, swayAmp: 0, phase: 0,
                rot: ang, vrot: 0, flipFreq: 0,
                size: 12 + Math.random() * 7, lw: 2.0, alpha: 0.96,
                color: isGold ? '#fef08a' : '#c084fc',
                glow: isGold ? 'rgba(250, 204, 21, 0.95)' : 'rgba(168, 85, 247, 0.95)',
                dur: 0.54 + Math.random() * 0.18, delay: 0, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_lantern') {
            // Đèn Khổng Minh (孔明灯): 2-3 graceful glowing sky lanterns rising with gentle embers
            rings.push({ x: cx, y: cy, r0: 5, r1: 36, dur: 0.64, delay: 0, age: 0, alpha: 0.32, strokeAlpha: 0.45, lw: 1.2, rgb: '249, 115, 22' });
            const lanternCount = Math.random() < 0.5 ? 2 : 3;
            for (let i = 0; i < lanternCount; i++) {
              const spreadX = (i - (lanternCount - 1) / 2) * 20 + (Math.random() - 0.5) * 10;
              parts.push({
                kind: 'lantern', x: cx + spreadX, y: cy + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * 16, vy: -42 - Math.random() * 28,
                drag: 0.988, grav: -24, swayFreq: 2.6 + Math.random() * 1.2, swayAmp: 12 + Math.random() * 8,
                phase: Math.random() * Math.PI * 2, rot: 0, vrot: 0, flipFreq: 0,
                size: 6.4 + Math.random() * 2.4, alpha: 0.95,
                color: '#fb923c', glow: 'rgba(251, 146, 60, 0.92)',
                dur: 1.2 + Math.random() * 0.35, delay: i * 0.07, age: 0,
              });
            }
            for (let s = 0; s < 7; s++) {
              parts.push({
                kind: 'star', x: cx + (Math.random() - 0.5) * 24, y: cy + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 24, vy: -26 - Math.random() * 38,
                drag: 0.96, grav: -16, swayFreq: 3.5, swayAmp: 6, phase: s,
                rot: Math.random() * Math.PI, vrot: 2.2, flipFreq: 0,
                size: 2.0 + Math.random() * 1.4, alpha: 0.78,
                color: s % 2 === 0 ? '#fef08a' : '#fb923c', glow: 'rgba(253, 224, 71, 0.85)',
                dur: 0.82 + Math.random() * 0.3, delay: Math.random() * 0.1, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          if (id === 'burst_thunder') {
            rings.push({ x: cx, y: cy, r0: 3, r1: 44, dur: 0.42, delay: 0, age: 0, alpha: 0.48, strokeAlpha: 0.78, lw: 1.6, rgb: '56, 189, 248' });
            rings.push({ x: cx, y: cy, r0: 5, r1: 56, dur: 0.52, delay: 0.06, age: 0, alpha: 0.3, strokeAlpha: 0.5, lw: 1.0, rgb: '224, 242, 254' });
            const thCols = ['#38bdf8', '#7dd3fc', '#ffffff'];
            for (let i = 0; i < 16; i++) {
              const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.25;
              const spd = 95 + Math.random() * 85;
              parts.push({
                kind: 'streak', x: cx, y: cy,
                vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
                drag: 0.89, grav: 0, swayFreq: 18, swayAmp: 14, phase: i,
                rot: ang, vrot: 0, flipFreq: 0,
                size: 8 + Math.random() * 5, lw: 1.8, alpha: 0.88,
                color: thCols[i % thCols.length], glow: 'rgba(56, 189, 248, 0.95)',
                dur: 0.38 + Math.random() * 0.16, delay: 0, age: 0,
              });
            }
            ensureLoop();
            return;
          }

          // burst_firework (Pháo Hoa Chu Sa): silky dual ring + delicate glowing comet streaks + 2nd-stage soft embers
          rings.push({ x: cx, y: cy, r0: 4, r1: 38, dur: 0.52, delay: 0, age: 0, alpha: 0.42, strokeAlpha: 0.65, lw: 1.2, rgb: '239, 68, 68' });
          rings.push({ x: cx, y: cy, r0: 5, r1: 46, dur: 0.62, delay: 0.08, age: 0, alpha: 0.3, strokeAlpha: 0.52, lw: 1, rgb: '251, 191, 36' });
          const fwCols = [
            { c: '#ef4444', g: 'rgba(239, 68, 68, 0.82)' },
            { c: '#f59e0b', g: 'rgba(245, 158, 11, 0.82)' },
            { c: '#fde047', g: 'rgba(253, 224, 71, 0.85)' },
          ];
          for (let i = 0; i < 16; i++) {
            const ang = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.16;
            const spd = 76 + Math.random() * 72;
            const p = fwCols[i % fwCols.length];
            parts.push({
              kind: 'streak', x: cx, y: cy,
              vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
              drag: 0.915, grav: 44, swayFreq: 0, swayAmp: 0, phase: 0,
              rot: ang, vrot: 0, flipFreq: 0,
              size: 6.5 + Math.random() * 3.8, lw: 1.5, alpha: 0.72,
              color: p.c, glow: p.g,
              dur: 0.52 + Math.random() * 0.18, delay: 0, age: 0,
            });
          }
          for (let k = 0; k < 10; k++) {
            const ang = (Math.PI * 2 * k) / 10 + 0.2 + (Math.random() - 0.5) * 0.28;
            const spd = 62 + Math.random() * 58;
            const isRed = k % 2 === 0;
            parts.push({
              kind: 'spark', x: cx, y: cy,
              vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
              drag: 0.92, grav: 40, swayFreq: 0, swayAmp: 0, phase: 0,
              rot: 0, vrot: 0, flipFreq: 0,
              size: 1.7 + Math.random() * 1.0, alpha: 0.66,
              color: isRed ? '#fee2e2' : '#fef9c3',
              glow: isRed ? 'rgba(239, 68, 68, 0.88)' : 'rgba(251, 191, 36, 0.88)',
              dur: 0.52 + Math.random() * 0.2, delay: 0.08 + Math.random() * 0.07, age: 0,
            });
          }
          ensureLoop();
        }

        const INK_FX = {
          ink_cinnabar: {
            stops: ['#8c1d14', '#c9382a', '#ef7b54', '#a8281d'],
            bleed: 'rgba(198, 56, 42, 0.22)',
            spec: 'rgba(255, 226, 204, 0.42)',
            ringRgb: '198, 56, 42',
            motes: ['#e04f3d', '#fca5a5', '#f59e0b'],
            glow: 'rgba(220, 68, 52, 0.55)',
            metallic: false,
          },
          ink_jade: {
            stops: ['#0f4d39', '#1e7a5c', '#5ec9a1', '#176249'],
            bleed: 'rgba(30, 122, 92, 0.22)',
            spec: 'rgba(209, 250, 229, 0.42)',
            ringRgb: '38, 152, 114',
            motes: ['#34d399', '#a7f3d0', '#1e7a5c'],
            glow: 'rgba(52, 211, 153, 0.52)',
            metallic: false,
          },
          ink_indigo: {
            stops: ['#14345c', '#25548a', '#639ee0', '#1c4473'],
            bleed: 'rgba(37, 84, 138, 0.22)',
            spec: 'rgba(219, 234, 254, 0.45)',
            ringRgb: '48, 108, 178',
            motes: ['#60a5fa', '#bfdbfe', '#3b82f6'],
            glow: 'rgba(96, 165, 250, 0.55)',
            metallic: false,
          },
          ink_gold: {
            stops: ['#5c3a04', '#8f5d0a', '#c98e1a', '#7c4f06', '#b07810'],
            bleed: 'rgba(154, 103, 12, 0.16)',
            spec: 'rgba(255, 236, 168, 0.45)',
            ringRgb: '176, 120, 16',
            motes: ['#c98e1a', '#eab308', '#fde68a', '#92400e'],
            glow: 'rgba(180, 126, 18, 0.5)',
            metallic: true,
          },
          ink_violet: {
            stops: ['#312475', '#5b5fc7', '#c4b5fd', '#4338ca', '#38bdf8'],
            bleed: 'rgba(116, 108, 230, 0.26)',
            spec: 'rgba(233, 213, 255, 0.72)',
            ringRgb: '129, 122, 236',
            motes: ['#e9d5ff', '#a78bfa', '#7dd3fc', '#ffffff'],
            glow: 'rgba(167, 139, 250, 0.85)',
            metallic: true,
          },
          ink_frost: {
            stops: ['#0c4a6e', '#0284c7', '#38bdf8', '#bae6fd', '#0369a1'],
            bleed: 'rgba(56, 189, 248, 0.26)',
            spec: 'rgba(224, 242, 254, 0.72)',
            ringRgb: '56, 189, 248',
            motes: ['#ffffff', '#e0f2fe', '#7dd3fc', '#38bdf8'],
            glow: 'rgba(56, 189, 248, 0.75)',
            metallic: true,
            trailKind: 'frost',
          },
          ink_flame: {
            stops: ['#7f1d1d', '#dc2626', '#f97316', '#fde047', '#b91c1c'],
            bleed: 'rgba(249, 115, 22, 0.28)',
            spec: 'rgba(254, 240, 138, 0.72)',
            ringRgb: '249, 115, 22',
            motes: ['#fef08a', '#fb923c', '#ef4444', '#ffffff'],
            glow: 'rgba(249, 115, 22, 0.78)',
            metallic: true,
            trailKind: 'flame',
          },
          ink_amber: {
            stops: ['#78350f', '#b45309', '#f59e0b', '#92400e'],
            bleed: 'rgba(217, 119, 6, 0.22)',
            spec: 'rgba(254, 243, 199, 0.55)',
            ringRgb: '217, 119, 6',
            motes: ['#fbbf24', '#f59e0b', '#fde68a'],
            glow: 'rgba(245, 158, 11, 0.62)',
            metallic: false,
          },
          ink_emerald: {
            stops: ['#064e3b', '#047857', '#10b981', '#34d399', '#065f46'],
            bleed: 'rgba(16, 185, 129, 0.24)',
            spec: 'rgba(209, 250, 229, 0.65)',
            ringRgb: '16, 185, 129',
            motes: ['#34d399', '#6ee7b7', '#a7f3d0', '#ffffff'],
            glow: 'rgba(16, 185, 129, 0.72)',
            metallic: true,
          },
          ink_sakura_pink: {
            stops: ['#9d174d', '#db2777', '#f472b6', '#fbcfe8', '#ec4899'],
            bleed: 'rgba(244, 114, 182, 0.30)',
            spec: 'rgba(255, 241, 242, 0.78)',
            ringRgb: '244, 114, 182',
            motes: ['#fbcfe8', '#f472b6', '#fda4af', '#fff1f2', '#fde047'],
            glow: 'rgba(244, 114, 182, 0.82)',
            metallic: true,
            trailKind: 'sakura',
          },
          ink_moonlight: {
            stops: ['#475569', '#94a3b8', '#e0f2fe', '#cbd5e1', '#7dd3fc'],
            bleed: 'rgba(186, 230, 253, 0.34)',
            spec: 'rgba(255, 255, 255, 0.85)',
            ringRgb: '186, 230, 253',
            motes: ['#ffffff', '#e0f2fe', '#bae6fd', '#cbd5e1'],
            glow: 'rgba(186, 230, 253, 0.85)',
            metallic: true,
            trailKind: 'frost',
          },
          ink_rainbow: {
            stops: ['#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#a855f7'],
            bleed: 'rgba(168, 85, 247, 0.28)',
            spec: 'rgba(255, 255, 255, 0.82)',
            ringRgb: '168, 85, 247',
            motes: ['#f472b6', '#fbbf24', '#34d399', '#38bdf8', '#c084fc', '#ffffff'],
            glow: 'rgba(168, 85, 247, 0.85)',
            metallic: true,
            trailKind: 'rainbow',
          },
          ink_blackgold: {
            stops: ['#0a0908', '#1c1812', '#0d0b09', '#241d13', '#090807'],
            bleed: 'rgba(14, 12, 10, 0.14)',
            spec: 'rgba(254, 240, 138, 0.95)',
            ringRgb: '234, 179, 8',
            motes: ['#fef08a', '#f5c542', '#eab308', '#ffffff'],
            glow: 'rgba(245, 197, 66, 0.92)',
            metallic: true,
            goldRim: true,
            trailKind: 'blackgold',
          },
          ink_ziwei_galaxy: {
            stops: ['#2e1065', '#6d28d9', '#a855f7', '#e9d5ff', '#fde047', '#7c3aed', '#3b0764'],
            bleed: 'rgba(147, 51, 234, 0.30)',
            spec: 'rgba(254, 240, 138, 0.92)',
            ringRgb: '168, 85, 247',
            motes: ['#c084fc', '#fde047', '#e9d5ff', '#a855f7', '#ffffff'],
            glow: 'rgba(168, 85, 247, 0.94)',
            metallic: true,
            trailKind: 'ziwei_galaxy',
          },
        };

        let lastTrailTs = 0;
        let lastTrailX = -999;
        let lastTrailY = -999;

        const paintCache = new WeakMap();

        function spawnTrail(inkId, rawX, rawY) {
          if (document.body.classList.contains('ultra-ldm-mode')) return;
          const fx = INK_FX[inkId];
          if (!fx) return;
          const now = performance.now();
          if (now - lastTrailTs < 48 || Math.hypot(rawX - lastTrailX, rawY - lastTrailY) < 16) return;
          lastTrailTs = now;
          lastTrailX = rawX;
          lastTrailY = rawY;
          if (parts.length > 44) return;
          const pt = toCanvasPt(rawX, rawY);
          const cx = pt.x;
          const cy = pt.y;

          const tKind = fx.trailKind || '';
          if (tKind === 'ziwei_galaxy') {
            // Mythic Galaxy Constellation Star-Link Loop trailing the brush
            const isGoldNode = Math.random() < 0.36;
            parts.push({
              kind: 'constnode',
              linkGroup: 'ink_ziwei_trail',
              linkDist: 72,
              goldLink: isGoldNode,
              noShadow: false,
              x: cx + (Math.random() - 0.5) * 10,
              y: cy + (Math.random() - 0.5) * 10,
              vx: (Math.random() - 0.5) * 16,
              vy: (Math.random() - 0.5) * 16 - 4,
              drag: 0.955,
              grav: 0,
              swayFreq: 2.4,
              swayAmp: 6,
              phase: Math.random() * Math.PI * 2,
              rot: Math.random() * Math.PI,
              vrot: (Math.random() - 0.5) * 3.2,
              flipFreq: 0,
              size: isGoldNode ? (3.5 + Math.random() * 1.8) : (3.0 + Math.random() * 1.8),
              alpha: 0.95,
              color: isGoldNode ? '#fde047' : (Math.random() < 0.5 ? '#c084fc' : '#e9d5ff'),
              glow: isGoldNode ? 'rgba(250, 204, 21, 0.92)' : 'rgba(168, 85, 247, 0.92)',
              dur: 1.25 + Math.random() * 0.35,
              delay: 0,
              age: 0,
            });
            for (let k = 0; k < 2; k++) {
              const ang = Math.random() * Math.PI * 2;
              const spd = 12 + Math.random() * 18;
              parts.push({
                kind: 'spark',
                noShadow: true,
                x: cx + (Math.random() - 0.5) * 8,
                y: cy + (Math.random() - 0.5) * 8,
                vx: Math.cos(ang) * spd,
                vy: Math.sin(ang) * spd,
                drag: 0.93,
                grav: 2,
                swayFreq: 0,
                swayAmp: 0,
                phase: 0,
                rot: 0,
                vrot: 0,
                flipFreq: 0,
                size: 1.4 + Math.random() * 1.1,
                alpha: 0.82,
                color: k === 0 ? '#fef08a' : '#d8b4fe',
                glow: 'transparent',
                dur: 0.58 + Math.random() * 0.22,
                delay: 0,
                age: 0,
              });
            }
            ensureLoop();
            return;
          }
          const burstCnt = (tKind === 'sakura' || tKind === 'rainbow' || tKind === 'blackgold') ? 3 : (tKind === 'flame' || tKind === 'frost' ? 2 : 1);
          for (let k = 0; k < burstCnt; k++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = (fx.metallic ? 16 : 8) + Math.random() * (fx.metallic ? 24 : 12);
            const pKind = tKind === 'sakura'
              ? (k === 0 ? 'petal' : 'star')
              : (tKind === 'flame' ? (k === 0 ? 'streak' : 'spark')
              : (fx.metallic ? 'star' : 'spark'));
            parts.push({
              kind: pKind,
              noShadow: !tKind,
              x: cx + (Math.random() - 0.5) * 8,
              y: cy + (Math.random() - 0.5) * 8,
              vx: Math.cos(ang) * spd,
              vy: tKind === 'flame' ? (-26 - Math.random() * 34) : (Math.sin(ang) * spd - (tKind === 'sakura' ? 10 : 5)),
              drag: tKind === 'sakura' ? 0.94 : 0.91,
              grav: tKind === 'flame' ? -22 : (tKind === 'sakura' ? 38 : (tKind === 'frost' ? 18 : (fx.metallic ? 6 : 12))),
              swayFreq: tKind === 'sakura' ? 4.8 : 3.2,
              swayAmp: tKind === 'sakura' ? 14 : (fx.metallic ? 6 : 2),
              phase: Math.random() * Math.PI * 2,
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 5.0,
              flipFreq: tKind === 'sakura' ? 4.6 : 0,
              size: pKind === 'petal' ? (3.8 + Math.random() * 2.2) : (pKind === 'streak' ? (5.2 + Math.random() * 2.5) : (fx.metallic ? (2.8 + Math.random() * 2.1) : (1.3 + Math.random() * 1.2))),
              lw: 1.5,
              alpha: tKind ? 0.92 : (fx.metallic ? 0.82 : 0.52),
              color: fx.motes[Math.floor(Math.random() * fx.motes.length)],
              glow: tKind ? fx.glow : 'transparent',
              dur: (tKind === 'sakura' ? 0.72 : (tKind ? 0.54 : (fx.metallic ? 0.42 : 0.32))) + Math.random() * 0.2,
              delay: 0,
              age: 0,
            });
          }
          ensureLoop();
        }

        function getInkPaint(targetCtx, w, h, inkId) {
          const fx = INK_FX[inkId];
          if (!fx || !targetCtx) return null;
          const rw = Math.max(1, Math.round(w));
          const rh = Math.max(1, Math.round(h));
          const key = `${inkId}|${rw}|${rh}`;
          const hit = paintCache.get(targetCtx);
          if (hit && hit.key === key) return hit.paint;
          const g = targetCtx.createLinearGradient(0, 0, rw, rh);
          const n = fx.stops.length - 1;
          for (let i = 0; i <= n; i++) g.addColorStop(i / n, fx.stops[i]);
          const paint = { fill: g, bleed: fx.bleed, spec: fx.spec, metallic: fx.metallic };
          paintCache.set(targetCtx, { key, paint });
          return paint;
        }

        return { spawn, spawnTrail, getInkPaint };
      })();

      window.__moyunSpawnInkTrail = MoyunFxCanvas.spawnTrail;
      window.__moyunGetInkPaint = MoyunFxCanvas.getInkPaint;

      if (!window.__moyunTrailBound) {
        window.__moyunTrailBound = true;
        document.addEventListener('pointermove', (ev) => {
          if (!ev || (ev.pointerType === 'mouse' && ev.buttons === 0)) return;
          const tgt = ev.target && ev.target.closest
            ? ev.target.closest('.writer-box.active, .fg-freehand-canvas, #shop-test-canvas')
            : null;
          if (!tgt) return;
          const inkId = tgt.id === 'shop-test-canvas' ? window.__moyunTestInkId : window.__moyunInkId;
          if (inkId && inkId !== 'ink_default') {
            MoyunFxCanvas.spawnTrail(inkId, ev.clientX, ev.clientY);
          }
        }, true);
      }

      function spawnCustomBurstIfEquipped(forceId, customX, customY) {
        if (document.body.classList.contains('ultra-ldm-mode')) return;
        const sh = readShop();
        const id = forceId !== undefined ? forceId : (sh.equipped ? sh.equipped.burst : 'burst_default');
        if (!id) return;

        let cx = customX;
        let cy = customY;
        if (typeof cx !== 'number' || typeof cy !== 'number') {
          const lastPen = window.__moyunLastPenUp;
          if (lastPen && Date.now() - lastPen.ts < 2000) {
            cx = lastPen.x;
            cy = lastPen.y;
          } else {
            const box = document.querySelector('.writer-box.active, .writer-box.completed');
            const rect = box ? box.getBoundingClientRect() : null;
            cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
            cy = rect ? rect.top + rect.height / 2 : window.innerHeight * 0.46;
          }
        }
        MoyunFxCanvas.spawn(id, cx, cy);
      }

      window.__moyunSpawnBurst = spawnCustomBurstIfEquipped;
      window.__moyunShopSync = () => { try { syncAllUi(); if (shopModal && shopModal.classList.contains('open')) renderShopModal(); } catch (_) {} };

      // V177: Live Moving 4-Point Starfield Engine for Mythic 9999 Paper 'Bạch Ngọc Tử Hà' (paper_ziwei_pearl)
      const ZiweiPaperStarEngine = (() => {
        const activeHosts = new Map(); // hostEl -> { canvas, ctx, stars, shooter, w, h }
        let rafId = 0;
        let lastTs = 0;

        function createStar(w, h, i) {
          // Place stars predominantly along the outer border & corners (keeps center crisp for handwriting)
          const zone = i % 5;
          let x, y;
          if (zone === 0) { x = 8 + Math.random() * (w - 16); y = 7 + Math.random() * Math.min(34, h * 0.22); }
          else if (zone === 1) { x = 8 + Math.random() * (w - 16); y = h - 7 - Math.random() * Math.min(34, h * 0.22); }
          else if (zone === 2) { x = 7 + Math.random() * Math.min(38, w * 0.22); y = 12 + Math.random() * (h - 24); }
          else if (zone === 3) { x = w - 7 - Math.random() * Math.min(38, w * 0.22); y = 12 + Math.random() * (h - 24); }
          else { x = 14 + Math.random() * (w - 28); y = 14 + Math.random() * (h - 28); }
          const palette = ['#7c3aed', '#a855f7', '#eab308', '#c084fc', '#f59e0b'];
          return {
            x, y,
            vx: (Math.random() - 0.5) * 14,
            vy: (Math.random() - 0.5) * 14,
            size: zone === 4 ? (2.0 + Math.random() * 1.4) : (2.8 + Math.random() * 2.4),
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 1.8,
            phase: Math.random() * Math.PI * 2,
            twFreq: 1.8 + Math.random() * 2.2,
            color: palette[i % palette.length],
            gold: i % 3 === 0,
            subtle: zone === 4,
          };
        }

        function drawStar4(c, x, y, r, rot, col, alpha) {
          c.save();
          c.globalAlpha = alpha;
          c.translate(x, y);
          c.rotate(rot);
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(0, -r); c.lineTo(r * 0.24, -r * 0.24); c.lineTo(r, 0);
          c.lineTo(r * 0.24, r * 0.24); c.lineTo(0, r); c.lineTo(-r * 0.24, r * 0.24);
          c.lineTo(-r, 0); c.lineTo(-r * 0.24, -r * 0.24);
          c.closePath();
          c.fill();
          c.fillStyle = '#ffffff';
          c.globalAlpha = alpha * 0.85;
          c.beginPath();
          c.arc(0, 0, Math.max(0.45, r * 0.18), 0, Math.PI * 2);
          c.fill();
          c.restore();
        }

        function mountHost(hostEl) {
          if (!hostEl || activeHosts.has(hostEl)) return;
          const cvs = document.createElement('canvas');
          cvs.className = 'ziwei-paper-stars-canvas';
          cvs.setAttribute('aria-hidden', 'true');
          hostEl.appendChild(cvs);
          const rect = hostEl.getBoundingClientRect();
          const w = Math.max(80, Math.round(rect.width || 220));
          const h = Math.max(80, Math.round(rect.height || 180));
          const stars = Array.from({ length: 22 }, (_, i) => createStar(w, h, i));
          activeHosts.set(hostEl, { canvas: cvs, ctx: cvs.getContext('2d'), stars, shooter: null, nextShoot: 1.6 + Math.random() * 2.4, w, h });
          ensureLoop();
        }

        function unmountHost(hostEl) {
          const st = activeHosts.get(hostEl);
          if (st) {
            if (st.canvas && st.canvas.parentNode) st.canvas.remove();
            activeHosts.delete(hostEl);
          }
        }

        function sync() {
          const isUldm = document.body && document.body.classList.contains('ultra-ldm-mode');
          const wantGlobal = !isUldm && document.documentElement.dataset.writerPaper === 'paper_ziwei_pearl';
          const desired = new Set();
          if (wantGlobal) {
            document.querySelectorAll('.writer-box, .fg-freehand-pad').forEach((el) => desired.add(el));
          }
          if (!isUldm) {
            document.querySelectorAll('.shop-test-pad-canvas-wrap[data-preview-paper="paper_ziwei_pearl"]').forEach((el) => desired.add(el));
          }
          for (const host of Array.from(activeHosts.keys())) {
            if (!host.isConnected || !desired.has(host)) unmountHost(host);
          }
          desired.forEach((host) => mountHost(host));
        }

        function tick(now) {
          if (activeHosts.size === 0 || (document.body && document.body.classList.contains('ultra-ldm-mode'))) {
            rafId = 0;
            return;
          }
          const dt = Math.min(0.04, Math.max(0.008, (now - lastTs) / 1000));
          lastTs = now;
          const t = now * 0.001;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);

          for (const [host, st] of activeHosts.entries()) {
            if (!host.isConnected) { unmountHost(host); continue; }
            const rect = host.getBoundingClientRect();
            if (rect.width < 20 || rect.height < 20) continue;
            const w = Math.round(rect.width);
            const h = Math.round(rect.height);
            const cw = Math.round(w * dpr);
            const ch = Math.round(h * dpr);
            if (st.canvas.width !== cw || st.canvas.height !== ch) {
              st.canvas.width = cw;
              st.canvas.height = ch;
              st.w = w;
              st.h = h;
            }
            const c = st.ctx;
            if (!c) continue;
            c.setTransform(dpr, 0, 0, dpr, 0, 0);
            c.clearRect(0, 0, w, h);

            // Move stars with soft wrap/bounce inside paper bounds
            for (let i = 0; i < st.stars.length; i++) {
              const p = st.stars[i];
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.rot += p.vrot * dt;
              if (p.x < 5) { p.x = 5; p.vx = Math.abs(p.vx); }
              else if (p.x > w - 5) { p.x = w - 5; p.vx = -Math.abs(p.vx); }
              if (p.y < 5) { p.y = 5; p.vy = Math.abs(p.vy); }
              else if (p.y > h - 5) { p.y = h - 5; p.vy = -Math.abs(p.vy); }
            }

            // Delicate constellation threads between nearby perimeter stars
            c.save();
            c.lineWidth = 0.7;
            for (let i = 0; i < st.stars.length; i++) {
              const a = st.stars[i];
              if (a.subtle) continue;
              for (let j = i + 1; j < st.stars.length; j++) {
                const b = st.stars[j];
                if (b.subtle) continue;
                const d = Math.hypot(a.x - b.x, a.y - b.y);
                if (d > 8 && d < 46) {
                  const la = (1 - d / 46) * 0.24;
                  c.strokeStyle = (a.gold || b.gold) ? `rgba(234, 179, 8, ${la.toFixed(3)})` : `rgba(139, 92, 246, ${la.toFixed(3)})`;
                  c.beginPath();
                  c.moveTo(a.x, a.y);
                  c.lineTo(b.x, b.y);
                  c.stroke();
                }
              }
            }
            c.restore();

            // Draw crisp twinkling 4-point stars
            for (let i = 0; i < st.stars.length; i++) {
              const p = st.stars[i];
              const tw = 0.32 + 0.68 * Math.abs(Math.sin(t * p.twFreq + p.phase));
              const alpha = (p.subtle ? 0.34 : 0.78) * tw;
              drawStar4(c, p.x, p.y, p.size * (0.82 + 0.28 * tw), p.rot, p.color, alpha);
            }

            // Occasional gentle micro-meteor gliding across top/corner rim
            st.nextShoot -= dt;
            if (st.nextShoot <= 0 && !st.shooter) {
              const fromLeft = Math.random() < 0.5;
              st.shooter = {
                x: fromLeft ? 10 : w - 10,
                y: 8 + Math.random() * Math.min(34, h * 0.25),
                vx: (fromLeft ? 1 : -1) * (88 + Math.random() * 44),
                vy: 24 + Math.random() * 20,
                age: 0,
                dur: 0.55,
              };
              st.nextShoot = 2.6 + Math.random() * 3.0;
            }
            if (st.shooter) {
              const sh = st.shooter;
              sh.age += dt;
              sh.x += sh.vx * dt;
              sh.y += sh.vy * dt;
              if (sh.age >= sh.dur) {
                st.shooter = null;
              } else {
                const sp = sh.age / sh.dur;
                const sa = Math.sin(sp * Math.PI) * 0.75;
                c.save();
                c.globalAlpha = sa;
                const ang = Math.atan2(sh.vy, sh.vx);
                const len = 24;
                const tx = sh.x - Math.cos(ang) * len;
                const ty = sh.y - Math.sin(ang) * len;
                const g = c.createLinearGradient(tx, ty, sh.x, sh.y);
                g.addColorStop(0, 'rgba(168, 85, 247, 0)');
                g.addColorStop(0.65, 'rgba(168, 85, 247, 0.75)');
                g.addColorStop(1, '#fde047');
                c.strokeStyle = g;
                c.lineWidth = 1.4;
                c.lineCap = 'round';
                c.beginPath();
                c.moveTo(tx, ty);
                c.lineTo(sh.x, sh.y);
                c.stroke();
                drawStar4(c, sh.x, sh.y, 3.2, t * 4, '#eab308', sa);
                c.restore();
              }
            }
          }
          rafId = requestAnimationFrame(tick);
        }

        function ensureLoop() {
          if (!rafId && activeHosts.size > 0) {
            lastTs = performance.now();
            rafId = requestAnimationFrame(tick);
          }
        }

        // Observe DOM additions (when Screen 3 creates new .writer-box elements or Shop opens test pad)
        if (typeof MutationObserver !== 'undefined' && !window.__moyunZiweiPaperObs) {
          window.__moyunZiweiPaperObs = new MutationObserver(() => { sync(); });
          window.__moyunZiweiPaperObs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-preview-paper', 'class'] });
          window.__moyunZiweiPaperHtmlObs = new MutationObserver(() => { sync(); });
          window.__moyunZiweiPaperHtmlObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-writer-paper'] });
        }
        setTimeout(sync, 250);
        return { sync };
      })();
      window.__moyunSyncZiweiPaperStars = ZiweiPaperStarEngine.sync;

      // V179: Live Connected-Star Constellation Galaxy Engine for Mythic 9999 Name Color 'Ngân Hà Tử Tinh' (name_ziwei_galaxy)
      const ZiweiNameGalaxyEngine = (() => {
        const activeHosts = new Map();
        let rafId = 0;
        let lastTs = 0;

        function isHostDark(hostEl) {
          if (!hostEl) return false;
          if (hostEl.classList.contains('is-dark')) return true;
          const card = hostEl.closest('.profile-score-card');
          if (card) {
            const pf = card.getAttribute('data-pframe') || '';
            if (['shop_ziwei_galaxy', 'shop_qilin', 'shop_dragon', 'shop_xuanwu', 'shop_phoenix', 'dev', 'admin', 'pro', 'hsk3_calli', 'vanguard', 'sovereign', 'zenith', 'legend'].includes(pf)) {
              return true;
            }
          }
          return false;
        }

        function createNode(w, h, i) {
          return {
            x: 5 + Math.random() * Math.max(12, w - 10),
            y: 4 + Math.random() * Math.max(8, h - 8),
            vx: (Math.random() - 0.5) * 14,
            vy: (Math.random() - 0.5) * 9,
            size: i % 3 === 0 ? (2.5 + Math.random() * 1.4) : (1.7 + Math.random() * 1.1),
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 2.0,
            phase: Math.random() * Math.PI * 2,
            twFreq: 1.9 + Math.random() * 2.2,
            gold: i % 3 === 0,
            major: i % 4 === 0,
          };
        }

        function drawStar4(c, x, y, r, rot, col, alpha) {
          c.save();
          c.globalAlpha = alpha;
          c.translate(x, y);
          c.rotate(rot);
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(0, -r); c.lineTo(r * 0.25, -r * 0.25); c.lineTo(r, 0);
          c.lineTo(r * 0.25, r * 0.25); c.lineTo(0, r); c.lineTo(-r * 0.25, r * 0.25);
          c.lineTo(-r, 0); c.lineTo(-r * 0.25, -r * 0.25);
          c.closePath();
          c.fill();
          c.restore();
        }

        function mountHost(hostEl) {
          if (!hostEl || activeHosts.has(hostEl)) return;
          const cvs = document.createElement('canvas');
          cvs.className = 'ziwei-name-galaxy-canvas';
          cvs.setAttribute('aria-hidden', 'true');
          hostEl.insertBefore(cvs, hostEl.firstChild);
          const w = Math.max(64, Math.round(hostEl.offsetWidth || 140));
          const h = Math.max(26, Math.round(hostEl.offsetHeight || 42));
          const count = w > 210 ? 15 : 11;
          const stars = Array.from({ length: count }, (_, i) => createNode(w, h, i));
          activeHosts.set(hostEl, { canvas: cvs, ctx: cvs.getContext('2d'), stars, w, h });
          ensureLoop();
        }

        function unmountHost(hostEl) {
          const st = activeHosts.get(hostEl);
          if (st) {
            if (st.canvas && st.canvas.parentNode) st.canvas.remove();
            activeHosts.delete(hostEl);
          }
        }

        function sync() {
          const isUldm = document.body && document.body.classList.contains('ultra-ldm-mode');
          const desired = new Set();
          if (!isUldm) {
            document.querySelectorAll('.shop-live-name-chip[data-name-fx="name_ziwei_galaxy"], .profile-card-box[data-name-fx="name_ziwei_galaxy"], .ziwei-name-pill').forEach((el) => desired.add(el));
          }
          for (const host of Array.from(activeHosts.keys())) {
            if (!host.isConnected || !desired.has(host)) unmountHost(host);
          }
          desired.forEach((host) => mountHost(host));
        }

        function tick(now) {
          if (activeHosts.size === 0 || (document.body && document.body.classList.contains('ultra-ldm-mode'))) {
            rafId = 0;
            return;
          }
          const dt = Math.min(0.04, Math.max(0.008, (now - lastTs) / 1000));
          lastTs = now;
          const t = now * 0.001;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);

          for (const [host, st] of activeHosts.entries()) {
            if (!host.isConnected) { unmountHost(host); continue; }
            const w = Math.round(host.offsetWidth || 0);
            const h = Math.round(host.offsetHeight || 0);
            if (w < 24 || h < 14) continue;
            const cw = Math.round(w * dpr);
            const ch = Math.round(h * dpr);
            if (st.canvas.width !== cw || st.canvas.height !== ch) {
              st.canvas.width = cw;
              st.canvas.height = ch;
              st.w = w;
              st.h = h;
              st.stars.forEach((p) => {
                p.x = Math.max(4, Math.min(w - 4, p.x));
                p.y = Math.max(3, Math.min(h - 3, p.y));
              });
            }
            const c = st.ctx;
            if (!c) continue;
            const dark = isHostDark(host);
            c.setTransform(dpr, 0, 0, dpr, 0, 0);
            c.clearRect(0, 0, w, h);

            // 1. Subtle sweeping Milky Way galaxy band curving behind the name
            c.save();
            const drift = Math.sin(t * 0.7) * (h * 0.14);
            const mw = c.createLinearGradient(0, h * 0.9, w, h * 0.1);
            if (dark) {
              mw.addColorStop(0, 'rgba(147, 51, 234, 0.04)');
              mw.addColorStop(0.35, 'rgba(192, 132, 252, 0.28)');
              mw.addColorStop(0.55, 'rgba(253, 224, 71, 0.22)');
              mw.addColorStop(0.78, 'rgba(168, 85, 247, 0.24)');
              mw.addColorStop(1, 'rgba(88, 28, 135, 0.04)');
            } else {
              mw.addColorStop(0, 'rgba(124, 58, 237, 0.03)');
              mw.addColorStop(0.35, 'rgba(147, 51, 234, 0.20)');
              mw.addColorStop(0.55, 'rgba(234, 179, 8, 0.18)');
              mw.addColorStop(0.78, 'rgba(168, 85, 247, 0.18)');
              mw.addColorStop(1, 'rgba(124, 58, 237, 0.03)');
            }
            c.strokeStyle = mw;
            c.lineWidth = Math.max(10, h * 0.44);
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(-6, h * 0.78 + drift);
            c.bezierCurveTo(w * 0.34, h * 0.35 - drift, w * 0.66, h * 0.65 + drift, w + 6, h * 0.22 - drift);
            c.stroke();
            c.restore();

            // 2. Smoothly drifting star nodes inside nameplate bounds
            for (let i = 0; i < st.stars.length; i++) {
              const p = st.stars[i];
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.rot += p.vrot * dt;
              if (p.x < 4) { p.x = 4; p.vx = Math.abs(p.vx); }
              else if (p.x > w - 4) { p.x = w - 4; p.vx = -Math.abs(p.vx); }
              if (p.y < 3) { p.y = 3; p.vy = Math.abs(p.vy); }
              else if (p.y > h - 3) { p.y = h - 3; p.vy = -Math.abs(p.vy); }
            }

            // 3. Connected-star constellation threads (same signature style as Ziwei Ink / Paper / Frame)
            const linkD = Math.min(54, Math.max(34, w * 0.32));
            c.save();
            c.lineWidth = 0.75;
            for (let i = 0; i < st.stars.length; i++) {
              const a = st.stars[i];
              let cnt = 0;
              for (let j = i + 1; j < st.stars.length && cnt < 3; j++) {
                const b = st.stars[j];
                const d = Math.hypot(a.x - b.x, a.y - b.y);
                if (d > 5 && d < linkD) {
                  cnt++;
                  const la = (1 - d / linkD) * (dark ? 0.56 : 0.44);
                  if (a.gold || b.gold) {
                    c.strokeStyle = dark ? `rgba(253, 224, 71, ${la.toFixed(3)})` : `rgba(217, 119, 6, ${la.toFixed(3)})`;
                  } else {
                    c.strokeStyle = dark ? `rgba(216, 180, 254, ${la.toFixed(3)})` : `rgba(124, 58, 237, ${la.toFixed(3)})`;
                  }
                  c.beginPath();
                  c.moveTo(a.x, a.y);
                  c.lineTo(b.x, b.y);
                  c.stroke();
                }
              }
            }
            c.restore();

            // 4. Crisp twinkling 4-point stars
            for (let i = 0; i < st.stars.length; i++) {
              const p = st.stars[i];
              const tw = 0.36 + 0.64 * Math.abs(Math.sin(t * p.twFreq + p.phase));
              const col = dark
                ? (p.gold ? '#fef08a' : (p.major ? '#ffffff' : '#d8b4fe'))
                : (p.gold ? '#d97706' : (p.major ? '#6d28d9' : '#9333ea'));
              drawStar4(c, p.x, p.y, p.size * (0.82 + 0.28 * tw), p.rot, col, tw * (dark ? 0.95 : 0.88));
            }
          }
          rafId = requestAnimationFrame(tick);
        }

        function ensureLoop() {
          if (!rafId && activeHosts.size > 0) {
            lastTs = performance.now();
            rafId = requestAnimationFrame(tick);
          }
        }

        if (typeof MutationObserver !== 'undefined' && !window.__moyunZiweiNameObs) {
          window.__moyunZiweiNameObs = new MutationObserver(() => { sync(); });
          window.__moyunZiweiNameObs.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-name-fx', 'class'] });
        }
        setTimeout(sync, 280);
        return { sync };
      })();
      window.__moyunSyncZiweiNameGalaxy = ZiweiNameGalaxyEngine.sync;

      const shopModal = document.getElementById('shop-modal');
      const shopBody = document.getElementById('shop-body');
      const shopBalanceVal = document.getElementById('shop-balance-val');
      const shopFeedback = document.getElementById('shop-feedback');

      function renderShopModal() {
        const sh = readShop();
        const st = readStreak();
        const hdrCoins = document.getElementById('header-shop-coins');
        if (hdrCoins) hdrCoins.textContent = `${sh.coins} xu`;
        if (shopBalanceVal) shopBalanceVal.textContent = `🏮 ${sh.coins} 墨币 (Mực Xu)`;
        if (!shopBody) return;

        const sections = [
          { key: 'ink', title: '🖌 Màu mực viết tay' },
          { key: 'brush', title: '✒️ Kiểu nét bút viết tay (Bút pháp)' },
          { key: 'paper', title: '📜 Giấy viết & Ô Mễ Tự (Bấm thẻ để vẽ thử)' },
          { key: 'stamp', title: '🏮 Ấn Triện Hoàn Thành (Bấm thẻ để xem trước)' },
          { key: 'burst', title: '✨ Hiệu ứng hoàn thành nét' },
          { key: 'sound', title: '🎵 Gói Âm Thanh Phản Hồi (Bấm thẻ để nghe thử)' },
          { key: 'namecolor', title: '🌈 Màu Tên Hiển Thị (Hồ sơ & BXH · Bấm thẻ để xem trước)' },
          { key: 'frame', title: '🖼 Khung thẻ Profile 3D Thủy Mặc & Tứ Tượng' },
          { key: 'item', title: '🛡️ Vật phẩm tiêu hao & Hỗ trợ' },
        ];

        shopBody.innerHTML = sections
          .map((sec) => {
            const items = SHOP_CATALOG.filter((x) => x.cat === sec.key).sort((a, b) => (a.price || 0) - (b.price || 0));
            const cards = items
              .map((it) => {
                const isConsumable = it.cat === 'item';
                const owned = !isConsumable && sh.owned.includes(it.id);
                const equipped = !isConsumable && it.cat !== 'frame' && sh.equipped[it.cat] === it.id;
                const swatchHtml = (it.swatch || it.hex)
                  ? `<span class="shop-swatch" style="background:${it.swatch || it.hex};"></span>`
                  : `<span class="shop-swatch" style="background:rgba(45,38,30,0.06);">${it.icon || '🏮'}</span>`;

                let btnHtml = '';
                const isFreezeItem = isConsumable && it.id === 'streak_freeze';
                const pCount = Number(st.freezePurchases) || 0;
                const effPrice = isFreezeItem
                  ? (pCount === 0 ? 180 : (pCount === 1 ? 280 : 480 + (pCount - 2) * 120))
                  : it.price;
                if (isFreezeItem) {
                  btnHtml = `<button type="button" class="btn btn-primary shop-act-btn" data-shop-buy="${it.id}">Mua #${pCount + 1} (có ${st.freezeTokens})</button>`;
                } else if (isConsumable && it.id === 'free_peek_pack') {
                  btnHtml = `<button type="button" class="btn btn-primary shop-act-btn" data-shop-buy="${it.id}">Mua +5 (có ${sh.freePeeks || 0})</button>`;

                } else if (isConsumable && it.id === 'rename_card') {
                  const remLockMs = window.__moyunBridge && window.__moyunBridge.getRemainingLockMs
                    ? Number(window.__moyunBridge.getRemainingLockMs()) || 0
                    : 0;
                  btnHtml = remLockMs > 0
                    ? `<button type="button" class="btn btn-primary shop-act-btn" data-shop-buy="${it.id}">Mở khóa tên</button>`
                    : `<button type="button" class="btn btn-secondary shop-act-btn" disabled title="Bạn hiện có thể đổi tên miễn phí trong Hồ sơ">✓ Đang mở tên</button>`;
                } else if (it.cat === 'frame' && owned) {
                  btnHtml = `<button type="button" class="btn btn-secondary shop-act-btn is-equipped-btn" disabled title="Đã mở khóa · Vào Hồ sơ để chọn đeo khung này">✓ Ở Hồ sơ</button>`;
                } else if (equipped) {
                  if (it.cat === 'burst') {
                    btnHtml = `<button type="button" class="btn btn-secondary shop-act-btn is-equipped-btn" data-shop-unequip="${it.cat}" title="Bấm để tắt hiệu ứng">Đang dùng ✕</button>`;
                  } else if (!SHOP_DEFAULTS.includes(it.id)) {
                    btnHtml = `<button type="button" class="btn btn-secondary shop-act-btn is-equipped-btn" data-shop-unequip="${it.cat}" title="Bấm để tháo về mặc định">Đang dùng ✕</button>`;
                  } else {
                    btnHtml = `<button type="button" class="btn btn-secondary shop-act-btn" disabled>✓ Mặc định</button>`;
                  }
                } else if (owned) {
                  btnHtml = `<button type="button" class="btn btn-secondary shop-act-btn" data-shop-equip="${it.id}">Trang bị</button>`;
                } else {
                  btnHtml = `<button type="button" class="btn btn-primary shop-act-btn" data-shop-buy="${it.id}">Mua ngay</button>`;
                }

                const isMythic9999 = effPrice >= 9999;
                return `
                  <div class="shop-item-card${equipped ? ' is-equipped' : ''}${isMythic9999 ? ' is-mythic-9999' : ''}" data-shop-item-id="${it.id}" data-shop-cat="${it.cat}">
                    <div class="shop-item-head">
                      ${swatchHtml}
                      <span class="shop-item-name">${it.name}</span>
                    </div>
                    <div class="shop-item-desc">${it.desc}</div>
                    <div class="shop-item-foot">
                      <span class="shop-price">${effPrice === 0 ? 'Mặc định' : (isMythic9999 ? `✦ ${effPrice.toLocaleString('vi-VN')} 墨币` : `${effPrice} 墨币`)}</span>
                      ${btnHtml}
                    </div>
                  </div>
                `;
              })
              .join('');

            return `<div><h3 class="shop-cat-title">${sec.title}</h3><div class="shop-grid">${cards}</div></div>`;
          })
          .join('');
      }

      function openShopModal() {
        if (!requirePro('Cửa hàng Mực Xu (墨币商城)')) return;
        if (shopFeedback) { shopFeedback.textContent = ''; shopFeedback.className = 'modal-feedback'; }
        renderShopModal();
        if (shopModal) {
          shopModal.classList.add('open');
          shopModal.setAttribute('aria-hidden', 'false');
        }
      }

      function closeShopModal() {
        if (shopModal) {
          shopModal.classList.remove('open');
          shopModal.setAttribute('aria-hidden', 'true');
        }
      }

      if (shopBody) {
        shopBody.addEventListener('click', (e) => {
          const buyBtn = e.target.closest('[data-shop-buy]');
          const eqBtn = e.target.closest('[data-shop-equip]');
          const unEqBtn = e.target.closest('[data-shop-unequip]');
          const sh = readShop();

          if (buyBtn) {
            const id = buyBtn.dataset.shopBuy;
            const item = SHOP_CATALOG.find((x) => x.id === id);
            if (!item) return;
            const isFreeze = item.cat === 'item' && item.id === 'streak_freeze';
            const st = isFreeze ? readStreak() : null;
            const pCount = isFreeze ? (Number(st.freezePurchases) || 0) : 0;
            const effPrice = isFreeze
              ? (pCount === 0 ? 180 : (pCount === 1 ? 280 : 480 + (pCount - 2) * 120))
              : item.price;
            if (item.id === 'rename_card') {
              const remMs = window.__moyunBridge && window.__moyunBridge.getRemainingLockMs
                ? Number(window.__moyunBridge.getRemainingLockMs()) || 0
                : 0;
              if (remMs <= 0) {
                if (shopFeedback) {
                  shopFeedback.className = 'modal-feedback error';
                  shopFeedback.textContent = 'Bạn hiện không bị khóa đổi tên — có thể vào Hồ sơ để đổi tên miễn phí!';
                }
                return;
              }
            }
            if (sh.coins < effPrice) {
              if (shopFeedback) {
                shopFeedback.className = 'modal-feedback error';
                shopFeedback.textContent = isFreeze
                  ? `Không đủ Mực Xu! Lần mua thứ ${pCount + 1} cần ${effPrice} 墨币 (hiện có ${sh.coins}).`
                  : `Không đủ Mực Xu! Cần ${effPrice} 墨币 (hiện có ${sh.coins}).`;
              }
              return;
            }
            sh.coins -= effPrice;
            if (isFreeze) {
              st.freezeTokens = (Number(st.freezeTokens) || 0) + 1;
              st.freezePurchases = pCount + 1;
              writeStreak(st);
            } else if (item.id === 'free_peek_pack') {
              sh.freePeeks = (Number(sh.freePeeks) || 0) + 5;

            } else if (item.id === 'rename_card') {
              try {
                if (window.__moyunBridge && window.__moyunBridge.setLocalLastNameChange) {
                  window.__moyunBridge.setLocalLastNameChange(null);
                }
                if (window.__moyunBridge && window.__moyunBridge.syncNameLockUi) {
                  window.__moyunBridge.syncNameLockUi();
                }
                if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
                  window.MoyunAccount.scheduleCloudSync();
                }
              } catch (_) {}
            } else {
              if (!sh.owned.includes(item.id)) sh.owned.push(item.id);
              if (item.cat !== 'frame') sh.equipped[item.cat] = item.id;
              if (item.cat === 'sound' && window.SoundFX && window.SoundFX.playWordSuccess) {
                window.SoundFX.playWordSuccess(item.id);
              }
            }
            writeShop(sh);
            applyEquippedCosmetics();
            if (item.cat === 'frame' && window.ProfileFrameEngine && window.ProfileFrameEngine.syncOwnProfileUi) {
              window.ProfileFrameEngine.syncOwnProfileUi();
            }
            renderHeatmap();
            renderShopModal();
            if (typeof window.__moyunShowClaimCelebration === 'function') {
              window.__moyunShowClaimCelebration(item.name, item.icon || '🎁', item.desc || '');
            }
            if (shopFeedback) {
              shopFeedback.className = 'modal-feedback';
              shopFeedback.textContent = item.cat === 'frame'
                ? `✓ Đã mở khóa "${item.name}"! Vào Hồ sơ để chọn đeo.`
                : `✓ Đã mua thành công "${item.name}"!`;
            }
            return;
          }

          if (eqBtn) {
            const id = eqBtn.dataset.shopEquip;
            const item = SHOP_CATALOG.find((x) => x.id === id);
            if (!item || item.cat === 'frame' || !sh.owned.includes(id)) return;
            sh.equipped[item.cat] = id;
            writeShop(sh);
            applyEquippedCosmetics();
            if (item.cat === 'sound' && window.SoundFX && window.SoundFX.playWordSuccess) {
              window.SoundFX.playWordSuccess(id);
            }
            renderShopModal();
            if (shopFeedback) {
              shopFeedback.className = 'modal-feedback';
              shopFeedback.textContent = `✓ Đã trang bị "${item.name}"!`;
            }
            return;
          }

          if (unEqBtn) {
            const cat = unEqBtn.dataset.shopUnequip;
            const defByCat = {
              ink: 'ink_default',
              brush: 'brush_normal',
              paper: 'paper_default',
              stamp: 'stamp_default',
              sound: 'sound_default',
              namecolor: 'name_default',
              burst: null,
            };
            sh.equipped[cat] = Object.prototype.hasOwnProperty.call(defByCat, cat) ? defByCat[cat] : null;
            writeShop(sh);
            applyEquippedCosmetics();
            renderShopModal();
            if (shopFeedback) {
              shopFeedback.className = 'modal-feedback';
              shopFeedback.textContent = cat === 'burst' ? 'Đã tắt hiệu ứng hoàn thành nét.' : 'Đã tháo / đưa về mặc định.';
            }
          }
        });
      }

      const btnShopDisableAll = document.getElementById('btn-shop-disable-all');
      if (btnShopDisableAll) {
        btnShopDisableAll.addEventListener('click', () => {
          const sh = readShop();
          sh.equipped = { ink: 'ink_default', brush: 'brush_normal', burst: null, paper: 'paper_default', stamp: 'stamp_default', sound: 'sound_default', namecolor: 'name_default', frame: null };
          writeShop(sh);
          const br = window.__moyunBridge;
          if (br && br.state && br.state.userProfile && String(br.state.userProfile.frame || '').startsWith('shop_')) {
            br.state.userProfile.frame = 'iron';
            if (br.saveProfile) br.saveProfile();
            if (window.ProfileFrameEngine && window.ProfileFrameEngine.startOwn) window.ProfileFrameEngine.startOwn();
            if (window.ProfileFrameEngine && window.ProfileFrameEngine.syncOwnProfileUi) window.ProfileFrameEngine.syncOwnProfileUi();
          }
          applyEquippedCosmetics();
          renderShopModal();
          if (shopFeedback) {
            shopFeedback.className = 'modal-feedback';
            shopFeedback.textContent = '✓ Đã tắt toàn bộ đồ Shop (về mặc định, không dùng hiệu ứng).';
          }
        });
      }
      const btnOpenShop = document.getElementById('btn-open-shop');
      const btnShopClose = document.getElementById('btn-shop-close');
      if (btnOpenShop) btnOpenShop.addEventListener('click', openShopModal);
      if (btnShopClose) btnShopClose.addEventListener('click', closeShopModal);
      if (shopModal) shopModal.addEventListener('click', (e) => { if (e.target === shopModal) closeShopModal(); });

      const btnOpenStreak = document.getElementById('btn-open-streak');
      if (btnOpenStreak) {
        btnOpenStreak.addEventListener('click', () => {
          if (!requirePro('Chuỗi ngày học & Biểu đồ nhiệt (Heatmap)')) return;
          renderHeatmap();
          const profileBtn = document.getElementById('btn-open-profile');
          if (profileBtn) profileBtn.click();
          setTimeout(() => {
            const sec = document.getElementById('profile-streak-section');
            if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }, 220);
        });
      }

      const profileTrigger = document.getElementById('btn-open-profile');
      if (profileTrigger) {
        profileTrigger.addEventListener('click', () => {
          const sec = document.getElementById('profile-streak-section');
          if (sec) sec.classList.toggle('hidden', !isProAllowed());
          if (isProAllowed()) {
            renderHeatmap();
            applyEquippedCosmetics();
          }
        });
      }

      function onActivityReward(scAdded) {
        if (!isProAllowed()) return;
        const st = readStreak();
        const today = getDateStr();
        const wasZeroToday = !(Number(st.days[today]) > 0);
        st.days[today] = (Number(st.days[today]) || 0) + 1;
        writeStreak(st);

        const sh = readShop();
        const coinGain = Math.max(2, Math.round((Number(scAdded) || 5) * 0.8)) + (wasZeroToday ? 5 : 0);
        sh.coins = (Number(sh.coins) || 0) + coinGain;
        writeShop(sh);

        syncAllUi();
      }

      function syncAllUi() {
        const sh = readShop();
        const hdrCoins = document.getElementById('header-shop-coins');
        if (hdrCoins) hdrCoins.textContent = `${sh.coins} xu`;
        renderHeatmap();
        applyEquippedCosmetics();
      }

      function consumeFreePeek() {
        const sh = readShop();
        if ((Number(sh.freePeeks) || 0) <= 0) return -1;
        sh.freePeeks = Math.max(0, Math.floor(sh.freePeeks) - 1);
        writeShop(sh);
        return sh.freePeeks;
      }

      window.MoyunBatch2 = {
        onActivityReward,
        openShopModal,
        renderHeatmap,
        syncAllUi,
        consumeFreePeek,
      };

      setTimeout(syncAllUi, 650);
    })();

    (function initMoyunV105Enhancements() {
      'use strict';

      const SHOP_KEY = 'moyun_shop_v1';
      const INK_ITEMS = [
        { id: 'ink_default', name: 'Mực Đen', zh: '墨黑', hex: '#191613', bleed: 'rgba(26, 22, 18, 0.14)' },
        { id: 'ink_cinnabar', name: 'Chu Sa', zh: '朱砂', hex: '#b5382a', bleed: 'rgba(181, 56, 42, 0.18)' },
        { id: 'ink_jade', name: 'Ngọc Bích', zh: '翡翠', hex: '#1e7a5c', bleed: 'rgba(30, 122, 92, 0.18)' },
        { id: 'ink_indigo', name: 'Thanh Hoa', zh: '青花', hex: '#25548a', bleed: 'rgba(37, 84, 138, 0.18)' },
        { id: 'ink_gold', name: 'Vàng Kim', zh: '鎏金', hex: '#9a670c', bleed: 'rgba(154, 103, 12, 0.16)' },
        { id: 'ink_violet', name: 'Tử Vi', zh: '紫微', hex: '#5b5fc7', bleed: 'rgba(91, 95, 199, 0.2)' },
        { id: 'ink_frost', name: 'Băng Lam Hàn Băng', zh: '寒冰', hex: '#0284c7', bleed: 'rgba(56, 189, 248, 0.24)' },
        { id: 'ink_flame', name: 'Hỏa Diễm Chu Tước', zh: '烈焰', hex: '#dc2626', bleed: 'rgba(249, 115, 22, 0.26)' },
        { id: 'ink_amber', name: 'Hổ Phách Trà', zh: '琥珀茶', hex: '#b45309', bleed: 'rgba(217, 119, 6, 0.22)' },
        { id: 'ink_emerald', name: 'Lục Bảo Thạch', zh: '祖母绿', hex: '#047857', bleed: 'rgba(16, 185, 129, 0.24)' },
        { id: 'ink_sakura_pink', name: 'Đào Hoa Lưu Ly (Hồng)', zh: '樱粉', hex: '#db2777', bleed: 'rgba(244, 114, 182, 0.28)' },
        { id: 'ink_moonlight', name: 'Mực Nguyệt Bạch', zh: '月白银', hex: '#64748b', bleed: 'rgba(186, 230, 253, 0.30)' },
        { id: 'ink_rainbow', name: 'Cửu Sắc Lưu Quang', zh: '流光', hex: '#ec4899', bleed: 'rgba(168, 85, 247, 0.28)' },
        { id: 'ink_blackgold', name: 'Hắc Kim Đế Vương', zh: '黑金', hex: '#292014', bleed: 'rgba(234, 179, 8, 0.32)' },
        { id: 'ink_ziwei_galaxy', name: 'Tử Vi Tinh Vân (紫微星云)', zh: '紫微星云', hex: '#7c3aed', bleed: 'rgba(168, 85, 247, 0.34)' },
      ];
      const PAPER_ITEMS = [
        { id: 'paper_default', name: 'Giấy Trắng Mặc Định' },
        { id: 'paper_xuan', name: 'Giấy Tuyên Vàng Cổ (宣纸)' },
        { id: 'paper_gold', name: 'Giấy Tuyên Kim Sa (洒金宣)' },
        { id: 'paper_peach', name: 'Giấy Tuyên Hoa Đào (桃花笺)' },
        { id: 'paper_bamboo', name: 'Giấy Tuyên Thanh Trúc (竹韵笺)' },
        { id: 'paper_pattern', name: 'Khung Ô Hồi Văn Cổ (回纹格)' },
        { id: 'paper_classic', name: 'Giấy Sách Cổ Kẻ Cột (古籍格)' },
        { id: 'paper_porcelain', name: 'Lụa Thanh Hoa Lam (青花绢)' },
        { id: 'paper_black', name: 'Hắc Tuyên Ánh Kim (黑宣金)' },
        { id: 'paper_nebula', name: 'Tử Tuyên Tinh Không (紫宣)' },
        { id: 'paper_ziwei_pearl', name: 'Bạch Ngọc Tử Hà (白玉紫霞)' },
      ];
      const STAMP_ITEMS = [
        { id: 'stamp_default', name: 'Ấn Cổ Điển (过 / 善)', ch: '过', cls: 'stamp-anim-t1', tier: 1 },
        { id: 'stamp_jue', name: 'Ấn "Tuyệt" (绝)', ch: '绝', cls: 'stamp-anim-t1', tier: 1 },
        { id: 'stamp_wen', name: 'Ấn "Ổn" (稳)', ch: '稳', cls: 'stamp-style-wen stamp-anim-t1', tier: 1 },
        { id: 'stamp_ding', name: 'Ấn "Đỉnh" (顶)', ch: '顶', cls: 'stamp-style-oval stamp-anim-t1', tier: 1 },
        { id: 'stamp_cai', name: 'Ấn "Tài" (才)', ch: '才', cls: 'stamp-style-round-solid stamp-anim-t1', tier: 1 },
        { id: 'stamp_shen', name: 'Ấn "Thần" (神)', ch: '神', cls: 'stamp-style-imperial stamp-anim-t2', tier: 2 },
        { id: 'stamp_ba', name: 'Ấn "Bá" (霸)', ch: '霸', cls: 'stamp-style-ba stamp-anim-t2', tier: 2 },
        { id: 'stamp_zhuangyuan', name: 'Ấn "Trạng Nguyên" (状元)', ch: '状元', cls: 'stamp-style-tall stamp-anim-t2', tier: 2 },
        { id: 'stamp_custom', name: 'Ấn "Tự Khắc Tên" (私印)', ch: 'ME', cls: 'stamp-style-custom stamp-anim-t3', tier: 3 },
        { id: 'stamp_yulan', name: 'Ấn "Ngự Tỷ" (御览)', ch: '御览', cls: 'stamp-style-yulan stamp-anim-t3', tier: 3 },
        { id: 'stamp_ziwei', name: 'Ấn "Tử Vi Đế" (紫微)', ch: '紫微', cls: 'stamp-style-ziwei stamp-anim-t3', tier: 3 },
      ];
      const SOUND_ITEMS = [
        { id: 'sound_default', name: 'Âm Thanh Mặc Định' },
        { id: 'sound_muyu', name: 'Gõ Mõ & Trống Chầu (木鱼)' },
        { id: 'sound_chime', name: 'Chuông Gió Đền Cổ (风铃)' },
        { id: 'sound_guzheng', name: 'Cổ Tranh Ngũ Cung (古筝)' },
      ];
      const NAMECOLOR_ITEMS = [
        { id: 'name_default', name: 'Màu Tên Mặc Định', cls: '' },
        { id: 'name_gold', name: 'Tên Ánh Hoàng Kim (鎏金)', cls: 'name-fx-gold' },
        { id: 'name_cinnabar', name: 'Tên Chu Sa Đỏ (朱砂)', cls: 'name-fx-cinnabar' },
        { id: 'name_jade', name: 'Tên Ngọc Bích (翡翠)', cls: 'name-fx-jade' },
        { id: 'name_frost', name: 'Tên Băng Lam (寒冰)', cls: 'name-fx-frost' },
        { id: 'name_flame', name: 'Tên Hỏa Diễm (烈焰)', cls: 'name-fx-flame' },
        { id: 'name_sakura', name: 'Tên Anh Đào Ngọc Trai (樱粉)', cls: 'name-fx-sakura' },
        { id: 'name_aurora', name: 'Tên Tinh Vân Ngũ Sắc (星云)', cls: 'name-fx-aurora' },
        { id: 'name_blackgold', name: 'Tên Hắc Kim Hoàng Gia (黑金)', cls: 'name-fx-blackgold' },
        { id: 'name_ziwei_galaxy', name: 'Ngân Hà Tử Tinh (银河紫星)', cls: 'name-fx-ziwei' },
      ];
      let shopTestPaper = PAPER_ITEMS[0];
      let shopTestStamp = STAMP_ITEMS[0];
      let shopTestSound = SOUND_ITEMS[0];
      let shopTestNameColor = NAMECOLOR_ITEMS[0];
      const BURST_ITEMS = [
        { id: 'burst_default', name: 'Mực Loang', zh: '墨韵', colors: ['#2d2822', '#5b4331', '#a87718'] },
        { id: 'burst_sakura', name: 'Hoa Đào Rơi', zh: '落樱', colors: ['#f472b6', '#fbcfe8', '#e11d48'] },
        { id: 'burst_ginkgo', name: 'Lá Ngân Hạnh', zh: '银杏', colors: ['#eab308', '#f59e0b', '#fde047'] },
        { id: 'burst_firework', name: 'Pháo Hoa Chu Sa', zh: '烟花', colors: ['#ef4444', '#f59e0b', '#fbbf24', '#ffffff'] },
        { id: 'burst_inkwave', name: 'Lá Trúc Bay', zh: '竹叶', colors: ['#10b981', '#34d399', '#059669'] },
        { id: 'burst_snow', name: 'Tuyết Rơi Băng Tinh', zh: '飞雪', colors: ['#e0f2fe', '#7dd3fc', '#ffffff'] },
        { id: 'burst_lantern', name: 'Đèn Khổng Minh', zh: '孔明灯', colors: ['#fb923c', '#fde047', '#f59e0b'] },
        { id: 'burst_thunder', name: 'Sét Thanh Long', zh: '青龙雷', colors: ['#38bdf8', '#7dd3fc', '#ffffff'] },
        { id: 'burst_lotus', name: 'Cánh Sen Hồng', zh: '莲韵', colors: ['#f9a8d4', '#f472b6', '#fda4af'] },
        { id: 'burst_butterfly', name: 'Bướm Thủy Mặc', zh: '墨蝶', colors: ['#1e293b', '#38bdf8', '#34d399'] },
        { id: 'burst_phoenix', name: 'Hỏa Phượng Vũ', zh: '凤羽', colors: ['#ef4444', '#f97316', '#fde047'] },
        { id: 'burst_galaxy', name: 'Tinh Hà Bùng Nổ', zh: '星河', colors: ['#a855f7', '#38bdf8', '#fef08a'] },
        { id: 'burst_ziwei_trinity', name: 'Tử Vi Tam Biến (3 hiệu ứng)', zh: '紫微三变', colors: ['#9333ea', '#c084fc', '#fde047', '#ffffff'] },
      ];
      const BRUSH_ITEMS = [
        { id: 'brush_normal', name: 'Nét Bút Thường (常规)', mode: 'normal' },
        { id: 'brush_kaishu', name: 'Bút Lông Khải Thư (楷书)', mode: 'kaishu' },
      ];
      let shopTestBrush = BRUSH_ITEMS[0];
      const FRAME_META = {
        shop_bamboo: { vi: 'Khung Trúc Lâm', zh: '竹林清韵框' },
        shop_plum: { vi: 'Khung Tuyết Mai', zh: '雪梅映雪框' },
        shop_dragon: { vi: 'Khung Thủy Mặc Long', zh: '水墨游龙框' },
        shop_lotus: { vi: 'Khung Thanh Liên', zh: '青莲池韵框' },
        shop_autumn: { vi: 'Khung Cúc Thu', zh: '秋菊金韵框' },
        shop_phoenix: { vi: 'Khung Phượng Hoàng Lửa', zh: '朱雀浴火框' },
        shop_tiger: { vi: 'Khung Bạch Hổ Tuyết', zh: '白虎啸雪框' },
        shop_xuanwu: { vi: 'Khung Huyền Vũ', zh: '玄武镇海框' },
        shop_qilin: { vi: 'Khung Kỳ Lân Đế Vương', zh: '麒麟圣兽框' },
        shop_ziwei_galaxy: { vi: 'Khung Tử Vi Tinh Hà', zh: '紫微星河框' },
      };

      function isZhOnly() {
        return document.body.classList.contains('lang-zh-only');
      }

      // ------------------------------------------------------------
      // 1. SHOP FRAME LIVE PREVIEW (Click any frame card in #shop-body)
      // ------------------------------------------------------------
      const shopBody = document.getElementById('shop-body');
      let previewFrameId = null;

      function ensurePreviewBanner() {
        if (!shopBody) return null;
        let box = document.getElementById('shop-frame-preview-box');
        if (!box) {
          box = document.createElement('div');
          box.id = 'shop-frame-preview-box';
          box.className = 'shop-frame-preview-box hidden';
          shopBody.prepend(box);
        }
        return box;
      }

      function renderFramePreview(frameId) {
        previewFrameId = frameId;
        const box = ensurePreviewBanner();
        if (box) {
          box.classList.add('hidden');
          box.innerHTML = '';
        }
        if (!frameId || !FRAME_META[frameId]) return;
        const br = window.__moyunBridge;
        const prof = (br && br.state && br.state.userProfile) || { name: 'Guest', socialCredits: 0 };
        const role = window.MoyunAccount && window.MoyunAccount.getRole ? window.MoyunAccount.getRole() : 'free';
        if (window.ProfileFrameEngine && window.ProfileFrameEngine.openPopout) {
          window.ProfileFrameEngine.openPopout({
            id: 'shop_preview',
            display_name: prof.name || 'Guest',
            social_credits: Math.max(0, Math.floor(Number(prof.socialCredits) || 0)),
            words_learned: Object.keys((br && br.state && br.state.wordCounts) || {}).length,
            duel_wins: 0,
            role,
            profile_meta: {
              frame: frameId,
              forcePreview: true,
              bio: `${FRAME_META[frameId].vi} — Xem trước khung 3D`,
            },
          });
        }
      }

      let shopTestInk = INK_ITEMS[0];
      let shopTestBurst = BURST_ITEMS[0];
      let shopTestOpen = false;
      let shopTestMode = 'ink'; // 'ink' | 'burst'

      function fireShopPadBurst(canvasEl, burstItem, clientX, clientY) {
        if (!burstItem) return;
        const rect = canvasEl ? canvasEl.getBoundingClientRect() : null;
        const cx = typeof clientX === 'number' ? clientX : (rect ? rect.left + rect.width / 2 : window.innerWidth / 2);
        const cy = typeof clientY === 'number' ? clientY : (rect ? rect.top + rect.height / 2 : window.innerHeight * 0.45);
        if (typeof window.__moyunSpawnBurst === 'function') {
          window.__moyunSpawnBurst(burstItem.id, cx, cy);
        }
      }

      function renderShopTestPad() {
        if (!shopBody) return;
        const previewPane = document.getElementById('shop-preview-pane');
        const useSidePane = Boolean(previewPane && window.innerWidth >= 920);
        const emptyHint = previewPane ? previewPane.querySelector('.shop-preview-empty') : null;
        let box = document.getElementById('shop-test-pad-box');
        if (!shopTestOpen) {
          if (box) box.remove();
          if (emptyHint) emptyHint.style.display = '';
          return;
        }
        if (emptyHint) emptyHint.style.display = 'none';
        if (!box) {
          box = document.createElement('div');
          box.id = 'shop-test-pad-box';
          box.className = 'shop-test-pad-box';
        }
        if (useSidePane) {
          if (box.parentElement !== previewPane) previewPane.appendChild(box);
        } else {
          if (box.parentElement !== shopBody) shopBody.prepend(box);
          try { shopBody.scrollTo({ top: 0, behavior: 'smooth' }); } catch (_) { shopBody.scrollTop = 0; }
        }
        if (shopTestMode === 'stamp' || shopTestMode === 'sound' || shopTestMode === 'namecolor') {
          const br = window.__moyunBridge;
          const rawName = (br && br.state && br.state.userProfile && br.state.userProfile.name) || '墨韵 Học Viên';
          if (shopTestMode === 'stamp') {
            const parts = String(rawName).trim().split(/\s+/).filter(Boolean);
            const customCh = parts.length >= 2
              ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
              : (Array.from(String(rawName).trim()).slice(0, 2).join('').toUpperCase() || '印');
            const dispCh = shopTestStamp.id === 'stamp_custom' ? customCh : shopTestStamp.ch;
            box.innerHTML = `
              <div class="shop-test-pad-head">
                <span>🏮 Xem trước Ấn Triện: ${shopTestStamp.name}</span>
                <button type="button" id="btn-shop-test-close" class="btn btn-secondary shop-act-btn">Đóng</button>
              </div>
              <div class="shop-live-showcase">
                <div id="shop-stamp-preview-seal" class="stamp-seal-pop ${shopTestStamp.cls}">${dispCh}</div>
                <button type="button" id="btn-shop-replay-stamp" class="btn btn-primary shop-act-btn">🏮 Đóng dấu thử lại</button>
              </div>
            `;
            const fireStampPreviewFx = () => {
              if (shopTestStamp.id !== 'stamp_ziwei') return;
              const sEl = document.getElementById('shop-stamp-preview-seal');
              const scEl = sEl ? sEl.closest('.shop-live-showcase') : null;
              if (!sEl) return;
              setTimeout(() => {
                if (!sEl.isConnected) return;
                const r = sEl.getBoundingClientRect();
                if (r.width > 0 && typeof window.__moyunSpawnBurst === 'function') {
                  window.__moyunSpawnBurst('stamp_ziwei_slam', r.left + r.width * 0.5, r.top + r.height * 0.5);
                }
                if (scEl) {
                  scEl.classList.remove('is-ziwei-shake');
                  void scEl.offsetWidth;
                  scEl.classList.add('is-ziwei-shake');
                }
              }, 235);
            };
            fireStampPreviewFx();
            const btnClose = document.getElementById('btn-shop-test-close');
            if (btnClose) btnClose.onclick = () => { shopTestOpen = false; renderShopTestPad(); markFrameCards(); };
            const btnReplay = document.getElementById('btn-shop-replay-stamp');
            if (btnReplay) btnReplay.onclick = () => {
              const sEl = document.getElementById('shop-stamp-preview-seal');
              if (!sEl) return;
              sEl.style.animation = 'none';
              void sEl.offsetWidth;
              sEl.style.animation = '';
              fireStampPreviewFx();
            };
            return;
          }
          if (shopTestMode === 'sound') {
            const playSample = () => {
              const sfx = window.SoundFX;
              if (!sfx) return;
              if (sfx.playStrokeHit) {
                sfx.playStrokeHit(shopTestSound.id);
                setTimeout(() => sfx.playStrokeHit(shopTestSound.id), 220);
                setTimeout(() => sfx.playStrokeHit(shopTestSound.id), 440);
              }
              if (sfx.playWordSuccess) {
                setTimeout(() => sfx.playWordSuccess(shopTestSound.id), 680);
              }
            };
            box.innerHTML = `
              <div class="shop-test-pad-head">
                <span>🎵 Nghe thử Âm Thanh: ${shopTestSound.name}</span>
                <button type="button" id="btn-shop-test-close" class="btn btn-secondary shop-act-btn">Đóng</button>
              </div>
              <div class="shop-live-showcase">
                <div style="font-size:0.9rem;color:var(--ink-muted);">Đang phát thử 3 nét viết đúng + âm hoàn thành từ...</div>
                <button type="button" id="btn-shop-replay-sound" class="btn btn-primary shop-act-btn">🔊 Nghe thử lại</button>
              </div>
            `;
            playSample();
            const btnClose = document.getElementById('btn-shop-test-close');
            if (btnClose) btnClose.onclick = () => { shopTestOpen = false; renderShopTestPad(); markFrameCards(); };
            const btnReplay = document.getElementById('btn-shop-replay-sound');
            if (btnReplay) btnReplay.onclick = playSample;
            return;
          }
          if (shopTestMode === 'namecolor') {
            const safeRawName = window.escHtml(rawName);
            box.innerHTML = `
              <div class="shop-test-pad-head">
                <span>🌈 Xem trước Màu Tên: ${window.escHtml(shopTestNameColor.name)}</span>
                <button type="button" id="btn-shop-test-close" class="btn btn-secondary shop-act-btn">Đóng</button>
              </div>
              <div class="shop-live-showcase">
                <div class="shop-live-name-dual">
                  <div class="shop-live-name-chip is-light" data-name-fx="${shopTestNameColor.id}"><span class="${shopTestNameColor.cls}">${safeRawName}</span></div>
                  <div class="shop-live-name-chip is-dark" data-name-fx="${shopTestNameColor.id}"><span class="${shopTestNameColor.cls}">${safeRawName}</span></div>
                </div>
                <div style="font-size:0.78rem;color:var(--ink-muted);">Hiển thị trên cả nền giấy sáng (BXH / Header) & khung nền tối (Hồ sơ 3D)</div>
              </div>
            `;
            const btnClose = document.getElementById('btn-shop-test-close');
            if (btnClose) btnClose.onclick = () => { shopTestOpen = false; renderShopTestPad(); markFrameCards(); };
            return;
          }
        }

        const title = shopTestMode === 'burst'
          ? `✨ Vẽ & Test hiệu ứng: ${shopTestBurst.name}`
          : shopTestMode === 'brush'
            ? `✒️ Vẽ thử bút pháp: ${shopTestBrush.name}`
            : shopTestMode === 'paper'
              ? `📜 Vẽ thử trên giấy: ${shopTestPaper.name}`
              : `✍ Vẽ thử trực tiếp: ${shopTestInk.name}`;
        const metallicTag =
          shopTestInk.id === 'ink_gold' ? 'gold'
          : shopTestInk.id === 'ink_violet' ? 'violet'
          : shopTestInk.id === 'ink_frost' ? 'frost'
          : shopTestInk.id === 'ink_flame' ? 'flame'
          : shopTestInk.id === 'ink_sakura_pink' ? 'sakura'
          : shopTestInk.id === 'ink_moonlight' ? 'moonlight'
          : shopTestInk.id === 'ink_rainbow' ? 'rainbow'
          : shopTestInk.id === 'ink_blackgold' ? 'blackgold'
          : shopTestInk.id === 'ink_ziwei_galaxy' ? 'ziwei' : '';
        const previewPaperAttr = shopTestMode === 'paper' ? shopTestPaper.id : (document.documentElement.dataset.writerPaper || '');
        box.innerHTML = `
          <div class="shop-test-pad-head">
            <span>${title}</span>
            <button type="button" id="btn-shop-test-close" class="btn btn-secondary shop-act-btn">Đóng</button>
          </div>
          <div class="shop-test-pad-canvas-wrap" data-preview-metallic="${metallicTag}" data-preview-paper="${previewPaperAttr}">
            <svg class="mizige-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
              <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(168,52,40,0.22)" stroke-width="0.8" stroke-dasharray="3,3"/>
              <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(168,52,40,0.22)" stroke-width="0.8" stroke-dasharray="3,3"/>
              <line x1="0" y1="0" x2="100" y2="100" stroke="rgba(168,52,40,0.14)" stroke-width="0.7" stroke-dasharray="3,3"/>
              <line x1="100" y1="0" x2="0" y2="100" stroke="rgba(168,52,40,0.14)" stroke-width="0.7" stroke-dasharray="3,3"/>
            </svg>
            <canvas id="shop-test-canvas" class="shop-test-pad-canvas" width="260" height="180"></canvas>
          </div>
          <p class="shop-test-pad-hint">Vẽ trực tiếp bằng chuột hoặc tay lên ô giấy. Nhả nét hoặc bấm "Nổ hiệu ứng" để xem hiệu ứng hoàn thành chữ!</p>
          <div class="shop-test-pad-actions">
            <button type="button" id="btn-shop-test-clear" class="btn btn-secondary shop-act-btn">🧹 Xóa nét</button>
            <button type="button" id="btn-shop-test-burst" class="btn btn-primary shop-act-btn">✨ Nổ hiệu ứng (${shopTestBurst ? shopTestBurst.name : 'Đang tắt'})</button>
          </div>
        `;

        const cvs = document.getElementById('shop-test-canvas');
        const ctx = cvs && cvs.getContext ? cvs.getContext('2d') : null;
        if (cvs && ctx) {
          let drawing = false;
          let lastP = null;
          let lastT = 0;
          let lastR = 4.6;
          let lastV = 0.25;
          const activeBrushMode = () => {
            if (shopTestMode === 'brush') return shopTestBrush.mode;
            return window.__moyunBrushStyle || 'normal';
          };
          const getPt = (ev) => {
            const r = cvs.getBoundingClientRect();
            return {
              x: ((ev.clientX - r.left) / r.width) * cvs.width,
              y: ((ev.clientY - r.top) / r.height) * cvs.height,
            };
          };
          window.__moyunTestInkId = shopTestInk.id;
          const stampBrush = (x, y, r, mode, vel) => {
            const fxPaint = typeof window.__moyunGetInkPaint === 'function'
              ? window.__moyunGetInkPaint(ctx, cvs.width, cvs.height, shopTestInk.id)
              : null;
            if (fxPaint && fxPaint.bleed) {
              ctx.save();
              ctx.fillStyle = fxPaint.bleed;
              ctx.globalAlpha = fxPaint.metallic ? 0.5 : 0.35;
              ctx.beginPath();
              if (mode === 'kaishu') ctx.ellipse(x, y, r * 1.38, Math.max(0.5, r * 0.85), -0.68, 0, Math.PI * 2);
              else ctx.arc(x, y, r + 1.0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            const isPadBlackGold = shopTestInk.id === 'ink_blackgold';
            const isPadZiwei = shopTestInk.id === 'ink_ziwei_galaxy';
            if (isPadZiwei) {
              ctx.save();
              ctx.globalCompositeOperation = 'destination-over';
              ctx.fillStyle = 'rgba(216, 180, 254, 0.44)';
              ctx.shadowColor = 'transparent';
              ctx.shadowBlur = 0;
              ctx.globalAlpha = 0.85;
              ctx.beginPath();
              if (mode === 'kaishu') ctx.ellipse(x, y, r * 1.32 + 1.1, Math.max(0.5, r * 0.74 + 1.0), -0.68, 0, Math.PI * 2);
              else ctx.arc(x, y, r + 1.15, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            if (isPadBlackGold) {
              // Crisp razor-sharp gold-leaf border behind pure obsidian lacquer (zero muddy blur!)
              ctx.save();
              ctx.globalCompositeOperation = 'destination-over';
              ctx.fillStyle = '#d9a426';
              ctx.shadowColor = 'transparent';
              ctx.shadowBlur = 0;
              ctx.globalAlpha = 1;
              ctx.beginPath();
              if (mode === 'kaishu') ctx.ellipse(x, y, r * 1.24 + 1.25, Math.max(0.5, r * 0.68 + 1.1), -0.68, 0, Math.PI * 2);
              else ctx.arc(x, y, r + 1.2, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            ctx.fillStyle = isPadBlackGold ? '#0d0c0a' : (fxPaint ? fxPaint.fill : shopTestInk.hex);
            ctx.shadowColor = 'transparent';
            ctx.shadowBlur = 0;
            ctx.beginPath();
            const curPadPaper = shopTestMode === 'paper' ? shopTestPaper.id : document.documentElement.dataset.writerPaper;
            if ((curPadPaper === 'paper_black' || curPadPaper === 'paper_nebula') && shopTestInk.id === 'ink_default') {
              ctx.fillStyle = curPadPaper === 'paper_nebula' ? '#f3e8ff' : '#f7e6b5';
            }
            if (mode === 'kaishu') {
              ctx.ellipse(x, y, r * 1.24, Math.max(0.35, r * 0.68), -0.68, 0, Math.PI * 2);
              ctx.fill();
              if (vel > 0.72 && r > 1.4) {
                ctx.save();
                ctx.globalAlpha = 0.25;
                ctx.beginPath();
                ctx.ellipse(x + r * 0.55, y - r * 0.35, r * 0.42, Math.max(0.25, r * 0.2), -0.68, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              }
            } else if (mode === 'feibai') {
              const v = vel || 0;
              const dry = Math.min(1, Math.max(0, (v - 0.32) / 0.85));
              ctx.save();
              ctx.globalAlpha = 0.96 - dry * 0.16;
              ctx.beginPath();
              ctx.ellipse(x, y, r * (1.28 - dry * 0.22), Math.max(0.55, r * (0.54 - dry * 0.16)), -0.58, 0, Math.PI * 2);
              ctx.fill();
              const gap = r * (0.42 + dry * 0.42);
              [-1, 1].forEach((sgn) => {
                ctx.globalAlpha = 0.44 - dry * 0.12;
                ctx.beginPath();
                ctx.ellipse(x + sgn * gap * 0.82, y - sgn * gap * 0.56, Math.max(0.5, r * 0.62), Math.max(0.28, r * 0.20), -0.58, 0, Math.PI * 2);
                ctx.fill();
              });
              if (dry > 0.28) {
                ctx.globalAlpha = 0.24;
                ctx.beginPath();
                ctx.ellipse(x + gap * 1.45, y - gap * 0.95, Math.max(0.4, r * 0.42), Math.max(0.22, r * 0.14), -0.58, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            } else if (mode === 'starlight') {
              ctx.save();
              ctx.globalAlpha = 0.22;
              ctx.fillStyle = '#a855f7';
              ctx.beginPath(); ctx.arc(x, y, r * 2.35, 0, Math.PI * 2); ctx.fill();
              ctx.globalAlpha = 0.36;
              ctx.fillStyle = '#38bdf8';
              ctx.beginPath(); ctx.arc(x, y, r * 1.48, 0, Math.PI * 2); ctx.fill();
              ctx.globalAlpha = 1;
              ctx.fillStyle = fxPaint ? fxPaint.fill : (isBlackPaper && shopTestInk.id === 'ink_default' ? '#f7e6b5' : shopTestInk.hex);
              ctx.beginPath(); ctx.arc(x, y, r * 0.92, 0, Math.PI * 2); ctx.fill();
              ctx.globalAlpha = 0.85;
              ctx.fillStyle = '#fffbeb';
              ctx.beginPath(); ctx.arc(x, y, Math.max(0.6, r * 0.38), 0, Math.PI * 2); ctx.fill();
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
                ctx.closePath(); ctx.fill();
              }
              ctx.restore();
            } else {
              ctx.arc(x, y, r, 0, Math.PI * 2);
              ctx.fill();
            }
            if (fxPaint && fxPaint.spec && r > 1.3) {
              ctx.save();
              ctx.fillStyle = fxPaint.spec;
              ctx.globalAlpha = fxPaint.metallic ? 0.42 : 0.2;
              ctx.beginPath();
              ctx.arc(x - r * 0.24, y - r * 0.24, Math.max(0.45, r * 0.34), 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
          };
          cvs.addEventListener('pointerdown', (ev) => {
            drawing = true;
            try { cvs.setPointerCapture(ev.pointerId); } catch (_) {}
            const p = getPt(ev);
            lastP = p;
            lastT = performance.now();
            lastV = 0.25;
            const mode = activeBrushMode();
            lastR = mode === 'kaishu' ? 5.2 : 2.75;
            stampBrush(p.x, p.y, lastR, mode, 0);
          });
          cvs.addEventListener('pointermove', (ev) => {
            if (!drawing || !lastP) return;
            const p = getPt(ev);
            const dx = p.x - lastP.x;
            const dy = p.y - lastP.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 1) return;
            const now = performance.now();
            const dt = Math.max(1, now - lastT);
            lastV = lastV * 0.55 + (dist / dt) * 0.45;
            const mode = activeBrushMode();
            let targetR = mode === 'starlight' ? 3.2 : 2.75;
            if (mode === 'kaishu' || mode === 'feibai') {
              const normV = Math.min(1, Math.max(0, (lastV - 0.05) / 1.15));
              targetR = 6.8 - Math.pow(normV, 0.68) * (6.8 - 1.2);
            }
            const nextR = lastR * 0.56 + targetR * 0.44;
            const steps = Math.max(2, Math.ceil(dist / (mode === 'kaishu' ? 0.7 : 1.0)));
            for (let i = 1; i <= steps; i++) {
              const t = i / steps;
              stampBrush(lastP.x + dx * t, lastP.y + dy * t, lastR + (nextR - lastR) * t, mode, lastV);
            }
            lastP = p;
            lastR = nextR;
            lastT = now;
          });
          const endDraw = (ev) => {
            if (!drawing) return;
            const mode = activeBrushMode();
            if (mode === 'kaishu' && lastP && lastV > 0.15) {
              const p = getPt(ev);
              const dx = p.x - lastP.x;
              const dy = p.y - lastP.y;
              const len = Math.hypot(dx, dy);
              if (len > 0.5) {
                const tailLen = Math.min(14, Math.max(5, lastV * 10));
                const steps = 10;
                for (let i = 1; i <= steps; i++) {
                  const t = i / steps;
                  stampBrush(lastP.x + (dx / len) * tailLen * t, lastP.y + (dy / len) * tailLen * t, Math.max(0.3, lastR * (1 - t * 0.9)), 'kaishu', lastV);
                }
              }
            }
            drawing = false;
            lastP = null;
            {
              const ex = ev && typeof ev.clientX === 'number' ? ev.clientX : undefined;
              const ey = ev && typeof ev.clientY === 'number' ? ev.clientY : undefined;
              fireShopPadBurst(cvs, shopTestBurst, ex, ey);
            }
          };
          cvs.addEventListener('pointerup', endDraw);
          cvs.addEventListener('pointercancel', endDraw);
        }

        const btnClose = document.getElementById('btn-shop-test-close');
        if (btnClose) btnClose.addEventListener('click', () => { shopTestOpen = false; renderShopTestPad(); });
        const btnClear = document.getElementById('btn-shop-test-clear');
        if (btnClear && cvs && ctx) btnClear.addEventListener('click', () => ctx.clearRect(0, 0, cvs.width, cvs.height));
        const btnBurst = document.getElementById('btn-shop-test-burst');
        if (btnBurst) btnBurst.addEventListener('click', () => fireShopPadBurst(cvs, shopTestBurst));

        box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        if (shopTestMode === 'burst' && cvs) {
          setTimeout(() => fireShopPadBurst(cvs, shopTestBurst), 80);
        }
      }

      function markFrameCards() {
        if (!shopBody) return;
        shopBody.querySelectorAll('.shop-item-card').forEach((card) => {
          const itemId = card.dataset.shopItemId || '';
          const cat = card.dataset.shopCat || '';

          if (cat === 'frame' || FRAME_META[itemId]) {
            card.classList.add('is-frame-card');
            card.dataset.previewFrame = itemId;
            card.classList.toggle('is-previewing', Boolean(previewFrameId && itemId === previewFrameId));
            return;
          }

          if (cat === 'ink') {
            card.classList.add('is-testable-card');
            card.dataset.testInk = itemId;
            delete card.dataset.testBurst;
            card.classList.toggle('is-previewing', Boolean(shopTestOpen && shopTestMode === 'ink' && shopTestInk && shopTestInk.id === itemId));
            return;
          }

          if (cat === 'brush') {
            card.classList.add('is-testable-card');
            card.dataset.testBrush = itemId;
            delete card.dataset.testInk;
            delete card.dataset.testBurst;
            card.classList.toggle('is-previewing', Boolean(shopTestOpen && shopTestMode === 'brush' && shopTestBrush && shopTestBrush.id === itemId));
            return;
          }

          if (cat === 'burst') {
            card.classList.add('is-testable-card');
            card.dataset.testBurst = itemId;
            delete card.dataset.testInk;
            delete card.dataset.testBrush;
            card.classList.toggle('is-previewing', Boolean(shopTestOpen && shopTestMode === 'burst' && shopTestBurst && shopTestBurst.id === itemId));
            return;
          }

          if (cat === 'paper') {
            card.classList.add('is-testable-card');
            card.dataset.testPaper = itemId;
            card.classList.toggle('is-previewing', Boolean(shopTestOpen && shopTestMode === 'paper' && shopTestPaper && shopTestPaper.id === itemId));
            return;
          }

          if (cat === 'stamp') {
            card.classList.add('is-testable-card');
            card.dataset.testStamp = itemId;
            card.classList.toggle('is-previewing', Boolean(shopTestOpen && shopTestMode === 'stamp' && shopTestStamp && shopTestStamp.id === itemId));
            return;
          }

          if (cat === 'sound') {
            card.classList.add('is-testable-card');
            card.dataset.testSound = itemId;
            card.classList.toggle('is-previewing', Boolean(shopTestOpen && shopTestMode === 'sound' && shopTestSound && shopTestSound.id === itemId));
            return;
          }

          if (cat === 'namecolor') {
            card.classList.add('is-testable-card');
            card.dataset.testNameColor = itemId;
            card.classList.toggle('is-previewing', Boolean(shopTestOpen && shopTestMode === 'namecolor' && shopTestNameColor && shopTestNameColor.id === itemId));
          }
        });
      }

      if (shopBody) {
        let isSyncingShopBody = false;
        const obs = new MutationObserver(() => {
          if (isSyncingShopBody) return;
          isSyncingShopBody = true;
          try {
            markFrameCards();
            if (shopTestOpen && !document.getElementById('shop-test-pad-box')) {
              renderShopTestPad();
            }
          } finally {
            isSyncingShopBody = false;
          }
        });
        obs.observe(shopBody, { childList: true });

        shopBody.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          const frameCard = e.target.closest('.shop-item-card.is-frame-card');
          if (frameCard && frameCard.dataset.previewFrame) {
            renderFramePreview(frameCard.dataset.previewFrame);
            markFrameCards();
            return;
          }
          const testCard = e.target.closest('.shop-item-card.is-testable-card');
          if (testCard) {
            if (testCard.dataset.testBurst) {
              shopTestBurst = BURST_ITEMS.find((x) => x.id === testCard.dataset.testBurst) || BURST_ITEMS[0];
              shopTestMode = 'burst';
              shopTestOpen = true;
              renderShopTestPad();
              markFrameCards();
            } else if (testCard.dataset.testBrush) {
              let curEqBurst = 'burst_default';
              try {
                const rawSh = JSON.parse(localStorage.getItem(SHOP_KEY) || '{}');
                if (rawSh && rawSh.equipped && 'burst' in rawSh.equipped) curEqBurst = rawSh.equipped.burst;
              } catch (_) {}
              shopTestBurst = curEqBurst ? (BURST_ITEMS.find((x) => x.id === curEqBurst) || BURST_ITEMS[0]) : null;
              shopTestBrush = BRUSH_ITEMS.find((x) => x.id === testCard.dataset.testBrush) || BRUSH_ITEMS[0];
              shopTestMode = 'brush';
              shopTestOpen = true;
              renderShopTestPad();
              markFrameCards();
            } else if (testCard.dataset.testInk) {
              let curEqBurst = 'burst_default';
              try {
                const rawSh = JSON.parse(localStorage.getItem(SHOP_KEY) || '{}');
                if (rawSh && rawSh.equipped && 'burst' in rawSh.equipped) curEqBurst = rawSh.equipped.burst;
              } catch (_) {}
              shopTestBurst = curEqBurst ? (BURST_ITEMS.find((x) => x.id === curEqBurst) || BURST_ITEMS[0]) : null;
              shopTestInk = INK_ITEMS.find((x) => x.id === testCard.dataset.testInk) || INK_ITEMS[0];
              shopTestMode = 'ink';
              shopTestOpen = true;
              renderShopTestPad();
              markFrameCards();
            } else if (testCard.dataset.testPaper) {
              shopTestPaper = PAPER_ITEMS.find((x) => x.id === testCard.dataset.testPaper) || PAPER_ITEMS[0];
              shopTestMode = 'paper';
              shopTestOpen = true;
              renderShopTestPad();
              markFrameCards();
            } else if (testCard.dataset.testStamp) {
              shopTestStamp = STAMP_ITEMS.find((x) => x.id === testCard.dataset.testStamp) || STAMP_ITEMS[0];
              shopTestMode = 'stamp';
              shopTestOpen = true;
              renderShopTestPad();
              markFrameCards();
            } else if (testCard.dataset.testSound) {
              shopTestSound = SOUND_ITEMS.find((x) => x.id === testCard.dataset.testSound) || SOUND_ITEMS[0];
              shopTestMode = 'sound';
              shopTestOpen = true;
              renderShopTestPad();
              markFrameCards();
            } else if (testCard.dataset.testNameColor) {
              shopTestNameColor = NAMECOLOR_ITEMS.find((x) => x.id === testCard.dataset.testNameColor) || NAMECOLOR_ITEMS[0];
              shopTestMode = 'namecolor';
              shopTestOpen = true;
              renderShopTestPad();
              markFrameCards();
            }
          }
        });
      }

      // (Legacy Dev Console Ink Pad & Burst Tester removed — replaced by Shop Live Test Pad)

      // ------------------------------------------------------------
      // 3. SYNC 中文 (ZH-ONLY UI LANGUAGE) FOR ALL NEW BATCH 1 & 2 MODES
      // ------------------------------------------------------------
      function syncNewModesLang() {
        const zh = isZhOnly();

        // Header Streak & Shop value units
        const elStreak = document.getElementById('header-streak-count');
        if (elStreak) {
          const num = parseInt(elStreak.textContent, 10) || 0;
          elStreak.textContent = zh ? `${num}天` : `${num} ngày`;
        }
        const elCoins = document.getElementById('header-shop-coins');
        if (elCoins) {
          const num = parseInt(elCoins.textContent, 10) || 0;
          elCoins.textContent = zh ? `${num}币` : `${num} xu`;
        }

        // Stage Quiz static labels
        const sqLbl = document.querySelector('#screen-stage-quiz .sq-question-label');
        if (sqLbl) sqLbl.textContent = zh ? '选择与词义相符的汉字（无提示）' : 'Chọn từ Hán đúng với nghĩa tiếng Việt (không gợi ý)';
        const btnSqRetry = document.getElementById('btn-sq-retry');
        if (btnSqRetry) btnSqRetry.textContent = zh ? '↻ 重新测验' : '↻ Làm lại bài kiểm tra';
        const btnSqDone = document.getElementById('btn-sq-done');
        if (btnSqDone) btnSqDone.textContent = zh ? '← 返回关卡' : '← Quay lại ải';

        // SRS Flashcard static labels
        const srsHint = document.querySelector('#srs-modal .srs-flip-hint');
        if (srsHint) srsHint.textContent = zh ? '点击卡片或按空格键翻面' : 'Chạm vào thẻ hoặc nhấn phím Space để lật';
        const btnSrsFlip = document.getElementById('btn-srs-flip');
        if (btnSrsFlip) btnSrsFlip.textContent = zh ? '↻ 翻面查看答案 (Space)' : '↻ Lật xem đáp án (Space)';
        const rateTitles = zh ? ['1 · 忘记', '2 · 困难', '3 · 良好', '4 · 简单'] : ['1 · Quên', '2 · Khó', '3 · Tốt', '4 · Dễ'];
        document.querySelectorAll('#srs-ratings-grid .srs-rate-title').forEach((el, i) => {
          if (rateTitles[i]) el.textContent = rateTitles[i];
        });

        // Grammar Book static labels
        const grSearch = document.getElementById('grammar-search-input');
        if (grSearch) {
          grSearch.placeholder = zh ? '搜索语法：把、被、比、了、正反问...' : 'Tìm cấu trúc: 把, 被, 比, 了, chính phản, so sánh...';
        }
        const grAll = document.querySelector('#grammar-level-pills [data-glv="all"]');
        if (grAll) grAll.textContent = zh ? '全部 (45)' : 'Tất cả (45)';

        // Profile Streak & Heatmap
        const hmTip = document.getElementById('prof-heatmap-tip');
        if (hmTip && (hmTip.textContent.includes('Chạm vào') || hmTip.textContent.includes('点击方格'))) {
          hmTip.textContent = zh ? '点击方格查看当日学习记录' : 'Chạm vào ô để xem chi tiết ngày';
        }
      }

      document.querySelectorAll('#ui-lang-bar [data-ui-lang]').forEach((btn) => {
        btn.addEventListener('click', () => setTimeout(syncNewModesLang, 30));
      });

      // Also re-sync whenever Batch 2 updates header counts
      if (window.MoyunBatch2 && window.MoyunBatch2.syncAllUi) {
        const origSync = window.MoyunBatch2.syncAllUi;
        window.MoyunBatch2.syncAllUi = function () {
          origSync();
          syncNewModesLang();
        };
      }

      setTimeout(syncNewModesLang, 750);
    })();

    (function initMoyunV108TtsUpgrade() {
      'use strict';

      // V161: Default to hugolpz/audio-cmn native Mandarin MP3 (CC-BY-SA 4.0) via jsDelivr, auto-fallback to free voices
      const TTS_PREF_KEY = 'moyun_tts_engine_v4';
      const AUDIOCMN_BASE = 'https://cdn.jsdelivr.net/gh/hugolpz/audio-cmn@master/64k/hsk/cmn-';
      const audioCmnMiss = new Set();

      let ttsMode = 'native'; // 'native' (default) | 'dict' | 'local' | 'pinyin'
      try {
        const saved = localStorage.getItem(TTS_PREF_KEY);
        if (saved && ['native', 'dict', 'local', 'pinyin'].includes(saved)) ttsMode = saved;
      } catch (_) {}

      // Cache resolved working audio URL per key (full-text or individual syllable)
      const ttsResolvedCache = new Map();
      const syllableUrlCache = new Map();
      const NEUTRAL_ANCHORS = {
        '的': '这个的',
        '了': '好了',
        '得': '做得好',
        '地': '慢慢地',
        '吗': '好吗',
        '呢': '你呢',
        '吧': '好吧',
      };

      let runSeq = 0;
      let activeBtn = null;
      let activeAudio = null;
      let cachedVoices = [];

      function refreshVoices() {
        if (!('speechSynthesis' in window)) return;
        try { cachedVoices = window.speechSynthesis.getVoices() || []; } catch (_) { cachedVoices = []; }
      }
      if ('speechSynthesis' in window) {
        refreshVoices();
        try { window.speechSynthesis.onvoiceschanged = refreshVoices; } catch (_) {}
      }

      function showToast(msg) {
        const el = document.getElementById('tts-toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(el.__v108Timer);
        el.__v108Timer = setTimeout(() => el.classList.remove('show'), 3200);
      }

      function clearBtnUI() {
        if (activeBtn) {
          activeBtn.classList.remove('speaking');
          activeBtn = null;
        }
        document.querySelectorAll('.icon-circle-btn.speaking').forEach((b) => b.classList.remove('speaking'));
      }

      function stopAllTts() {
        runSeq++;
        if (activeAudio) {
          try {
            activeAudio.onended = null;
            activeAudio.onerror = null;
            activeAudio.onloadedmetadata = null;
            activeAudio.onplaying = null;
            activeAudio.pause();
            activeAudio.currentTime = 0;
            activeAudio.playbackRate = 1;
            activeAudio.volume = 1;
          } catch (_) {}
        }
        if ('speechSynthesis' in window) {
          try {
            if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
              window.speechSynthesis.cancel();
            }
          } catch (_) {}
        }
        clearBtnUI();
      }

      function normalizeSyllableEntry(rawPy) {
        let py = String(rawPy || '').toLowerCase().trim();
        py = py.replace(/ü/g, 'v').replace(/[^a-z0-5]/g, '');
        if (!py) return null;
        const keys = [];
        let isNeutral = false;
        if (/[1-4]$/.test(py)) {
          keys.push(py);
        } else if (py.endsWith('0') || py.endsWith('5')) {
          isNeutral = true;
          const base = py.slice(0, -1);
          if (base) keys.push(base + '5', base + '0', base + '1');
        } else {
          isNeutral = true;
          keys.push(py + '5', py + '0', py + '1');
        }
        return keys.length ? { keys: Array.from(new Set(keys)), isNeutral } : null;
      }

      // Extract ordered Pinyin+Tone syllables for single char, compound word, or sentence
      function extractPinyinSyllables(text) {
        const hanziOnly = String(text || '').replace(/[^\u4e00-\u9fff]/g, '');
        if (!hanziOnly) return [];
        const out = [];
        try {
          if (window.pinyinPro && typeof window.pinyinPro.pinyin === 'function') {
            const arr = window.pinyinPro.pinyin(hanziOnly, { toneType: 'num', type: 'array', v: true });
            if (Array.isArray(arr)) {
              arr.forEach((raw) => {
                const entry = normalizeSyllableEntry(raw);
                if (entry) out.push(entry);
              });
            }
          }
        } catch (_) {}
        return out;
      }

      function getSyllableCandidateUrls(entry) {
        const cacheKey = entry.keys[0];
        const cached = syllableUrlCache.get(cacheKey);
        if (cached) return [cached];
        const urls = [];
        // Open-data Pinyin+Tone MP3 (hugolpz/audio-cmn 64k syllabs via jsDelivr)
        entry.keys.forEach((k) => {
          if (/[1-4]$/.test(k)) {
            urls.push(`https://cdn.jsdelivr.net/gh/hugolpz/audio-cmn@master/64k/syllabs/cmn-${k}.mp3`);
          }
        });
        return urls;
      }

      function preloadNextSyllable(nextEntry) {
        if (!nextEntry) return;
        const urls = getSyllableCandidateUrls(nextEntry);
        const firstCdn = urls.find((u) => u.startsWith('https://'));
        if (!firstCdn) return;
        try {
          const pre = new Audio();
          pre.preload = 'auto';
          pre.src = firstCdn;
        } catch (_) {}
      }

      function isSingleHanzi(str) {
        return /^[\u4e00-\u9fff]$/.test(str);
      }

      function scoreChineseVoice(v, preferMale) {
        if (!v) return -1;
        const lang = String(v.lang || '').toLowerCase().replace('_', '-');
        if (!lang.startsWith('zh') && !lang.startsWith('cmn')) return -1;
        const name = String(v.name || '');
        let score = lang === 'zh-cn' || lang.startsWith('zh-cn') || lang.startsWith('cmn') ? 15 : 5;
        if (/natural|online/i.test(name)) score += 100;
        else if (/google/i.test(name)) score += 70;
        else if (/ting-?ting|meijia|sinji|xiaoxiao|yunxi|yunjian|xiaoyi/i.test(name)) score += 55;
        if (preferMale && /yunxi|yunjian|yunyang|kangkang|male/i.test(name)) score += 20;
        if (!preferMale && /xiaoxiao|xiaoyi|ting-?ting|meijia|female/i.test(name)) score += 20;
        return score;
      }

      function findStrictChineseVoice(preferMale = false, minScore = 0) {
        refreshVoices();
        if (!cachedVoices.length) return null;
        let best = null;
        let bestScore = minScore - 1;
        for (let i = 0; i < cachedVoices.length; i++) {
          const s = scoreChineseVoice(cachedVoices[i], preferMale);
          if (s > bestScore) {
            bestScore = s;
            best = cachedVoices[i];
          }
        }
        return best;
      }

      const UA_TTS = navigator.userAgent || '';
      const IS_IOS_TTS = /iP(hone|ad|od)/i.test(UA_TTS)
        || (navigator.platform === 'MacIntel' && Number(navigator.maxTouchPoints || 0) > 1);
      const IS_WEBVIEW_TTS = /Zalo|FBAN|FBAV|Messenger|Instagram|Line|MicroMessenger|wv\)/i.test(UA_TTS);
      const IS_MOBILE_TTS = IS_IOS_TTS || /Android|Mobile/i.test(UA_TTS) || IS_WEBVIEW_TTS;
      let activeUtterance = null; // Prevent iOS/WebKit GC from cutting off longer sentences mid-speech
      const providerFailCount = { baidu: 0, youdao: 0, speech: 0 };

      // Permanently unlock shared #tts-audio on first user tap (iOS Safari, Android Chrome, Zalo & Messenger WebView)
      (function bindFirstGestureAudioUnlock() {
        const SILENT_WAV_TTS = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';
        let unlocked = false;
        const doUnlock = () => {
          if (unlocked) return;
          unlocked = true;
          const a = document.getElementById('tts-audio');
          if (a) {
            try {
              a.muted = true;
              a.src = SILENT_WAV_TTS;
              const p = a.play();
              if (p && typeof p.then === 'function') {
                p.then(() => { if (a.src === SILENT_WAV_TTS) a.pause(); a.muted = false; }).catch(() => { a.muted = false; });
              } else {
                a.pause();
                a.muted = false;
              }
            } catch (_) {
              try { a.muted = false; } catch (__) {}
            }
          }
          ['pointerdown', 'touchstart', 'click'].forEach((ev) => document.removeEventListener(ev, doUnlock, true));
        };
        ['pointerdown', 'touchstart', 'click'].forEach((ev) => document.addEventListener(ev, doUnlock, { capture: true, passive: true }));
      })();

      function speakStrictBrowserTts(cleanText, btnEl, mySeq, silentFail, preferMale = false, minScore = 0) {
        if (mySeq !== runSeq) return Promise.resolve(false);
        if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
          return Promise.resolve(false);
        }
        const zhVoice = findStrictChineseVoice(preferMale, minScore);
        // On mobile/WebView, getVoices() is often empty on first call even when OS has zh-CN TTS
        if (!zhVoice && !IS_MOBILE_TTS) {
          return Promise.resolve(false);
        }
        return new Promise((resolve) => {
          let settled = false;
          let started = false;
          const finish = (ok) => {
            if (settled) return;
            settled = true;
            activeUtterance = null;
            clearInterval(cancelPoll);
            clearTimeout(startWatchdog);
            clearTimeout(safetyTimer);
            if (mySeq === runSeq) clearBtnUI();
            resolve(ok);
          };
          const cancelPoll = setInterval(() => {
            if (mySeq !== runSeq) finish(false);
          }, 120);
          // Fail fast (1.1s) if Zalo/Messenger WebView silently ignores speechSynthesis.speak()
          const startWatchdog = setTimeout(() => {
            if (!started && !settled) {
              try { window.speechSynthesis.cancel(); } catch (_) {}
              providerFailCount.speech += 1;
              finish(false);
            }
          }, 1150);
          const safetyTimer = setTimeout(() => finish(started), Math.max(6500, cleanText.length * 750));
          try {
            const synth = window.speechSynthesis;
            if (synth.speaking || synth.pending) synth.cancel();
            const spokenText = (isSingleHanzi(cleanText) && NEUTRAL_ANCHORS[cleanText])
              ? NEUTRAL_ANCHORS[cleanText]
              : cleanText.replace(/[—–…]+/g, '，');
            const u = new SpeechSynthesisUtterance(spokenText);
            if (zhVoice) u.voice = zhVoice;
            u.lang = (zhVoice && zhVoice.lang) ? zhVoice.lang : 'zh-CN';
            u.rate = isSingleHanzi(cleanText) ? 0.82 : 0.9;
            u.onstart = () => {
              started = true;
              providerFailCount.speech = 0;
              clearTimeout(startWatchdog);
              if (mySeq === runSeq && btnEl) btnEl.classList.add('speaking');
            };
            u.onend = () => finish(true);
            u.onerror = () => {
              providerFailCount.speech += 1;
              finish(false);
            };
            activeUtterance = u;
            synth.speak(u);
          } catch (_) {
            providerFailCount.speech += 1;
            finish(false);
          }
        });
      }

      function playUrlWithTimeout(url, mySeq, timeoutMs, rate = 1, vol = 1) {
        return new Promise((resolve, reject) => {
          if (mySeq !== runSeq) return reject(new Error('cancelled'));
          const audio = document.getElementById('tts-audio') || new Audio();
          activeAudio = audio;
          let settled = false;
          let playCeilingTimer = null;

          const cleanup = () => {
            clearTimeout(loadTimer);
            if (playCeilingTimer) clearTimeout(playCeilingTimer);
            audio.onended = null;
            audio.onerror = null;
            audio.onloadedmetadata = null;
            audio.onplaying = null;
          };

          const loadTimer = setTimeout(() => {
            if (settled) return;
            settled = true;
            cleanup();
            try { audio.pause(); } catch (_) {}
            reject(new Error('timeout'));
          }, timeoutMs || 3000);

          audio.onerror = () => {
            if (settled) return;
            settled = true;
            cleanup();
            reject(new Error('audio_error'));
          };

          // Only cancel loadTimer on actual playback start (onloadedmetadata often fires with duration=Infinity on chunked TTS)
          audio.onplaying = () => {
            clearTimeout(loadTimer);
            if (!playCeilingTimer) {
              const ceilMs = Number.isFinite(audio.duration) && audio.duration > 0
                ? Math.max(4000, Math.ceil(audio.duration * 1000 / Math.max(0.5, rate)) + 2500)
                : 14000;
              playCeilingTimer = setTimeout(() => {
                if (settled) return;
                settled = true;
                cleanup();
                resolve(url);
              }, ceilMs);
            }
          };

          audio.onended = () => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve(url);
          };

          try { audio.pause(); } catch (_) {}
          audio.src = url;
          try {
            audio.muted = false;
            audio.playbackRate = rate;
            audio.volume = vol;
          } catch (_) {}
          const p = audio.play();
          if (p && typeof p.catch === 'function') {
            p.catch((err) => {
              if (settled) return;
              settled = true;
              cleanup();
              reject(err || new Error('play_rejected'));
            });
          }
        });
      }

      async function playPinyinSequence(syllables, mySeq) {
        if (!syllables.length) return false;
        const isMulti = syllables.length > 1;
        let playedAny = false;
        for (let idx = 0; idx < syllables.length; idx++) {
          if (mySeq !== runSeq) return true;
          const entry = syllables[idx];
          if (idx + 1 < syllables.length) preloadNextSyllable(syllables[idx + 1]);
          const urls = getSyllableCandidateUrls(entry);
          const rate = entry.isNeutral ? 1.22 : (isMulti ? 1.14 : 1.0);
          const vol = entry.isNeutral ? 0.82 : 1.0;
          let ok = false;
          for (let j = 0; j < urls.length; j++) {
            if (mySeq !== runSeq) return true;
            try {
              await playUrlWithTimeout(urls[j], mySeq, 2200, rate, vol);
              syllableUrlCache.set(entry.keys[0], urls[j]);
              ok = true;
              playedAny = true;
              break;
            } catch (_) {
              if (j === 0 && syllableUrlCache.get(entry.keys[0]) === urls[j]) {
                syllableUrlCache.delete(entry.keys[0]);
              }
            }
          }
          if (!ok && !isMulti) return false;
        }
        return playedAny;
      }

      async function playAudioCmn(clean, mySeq) {
        // Audio-CMN only holds HSK vocab words (1-6 hanzi); skip long sentences immediately
        if (!/^[一-鿿]{1,6}$/.test(clean) || audioCmnMiss.has(clean)) return false;
        const url = `${AUDIOCMN_BASE}${encodeURIComponent(clean)}.mp3`;
        try {
          await playUrlWithTimeout(url, mySeq, 2200, 1.0, 1.0);
          return true;
        } catch (_) {
          if (mySeq === runSeq) audioCmnMiss.add(clean);
          return false;
        }
      }

      const RADICAL_SPEAK_MAP = {
        '宀': '家',
        '辶': '走',
        '彳': '行',
        '攵': '文',
        '疒': '病',
        '艹': '草',
        '纟': '丝',
        '犭': '犬',
      };

      async function speakChineseV108(text, btnEl, opts = {}) {
        const raw = String(text || '').trim();
        if (!raw) return;
        const clean = RADICAL_SPEAK_MAP[raw] || raw;
        const silentFail = Boolean(opts && opts.silentFail);

        stopAllTts();
        const mySeq = runSeq;
        activeBtn = btnEl || null;
        if (btnEl) btnEl.classList.add('speaking');

        const isShortVocab = /^[一-鿿]{1,6}$/.test(clean) && !audioCmnMiss.has(clean);

        // 1. Native human speaker (hugolpz/audio-cmn on jsDelivr — reliable on iOS, Android, Zalo, Messenger & PC)
        if (ttsMode === 'native' && isShortVocab) {
          const ok = await playAudioCmn(clean, mySeq);
          if (mySeq !== runSeq) return;
          if (ok) {
            clearBtnUI();
            return;
          }
        }

        // 2. Local browser voice mode OR iOS Safari sentences (sync user gesture before any network await)
        if (ttsMode === 'local' || (IS_IOS_TTS && !IS_WEBVIEW_TTS && ttsMode !== 'pinyin' && providerFailCount.speech < 2)) {
          if (await speakStrictBrowserTts(clean, btnEl, mySeq, silentFail, false, 0)) return;
          if (mySeq !== runSeq) return;
        }

        // 3. Pinyin+Tone stitched syllable mode (optional)
        if (ttsMode === 'pinyin') {
          const syllables = extractPinyinSyllables(clean);
          if (syllables.length) {
            const ok = await playPinyinSequence(syllables, mySeq);
            if (mySeq !== runSeq) return;
            if (ok) {
              clearBtnUI();
              return;
            }
          }
        }

        // 4. Online Sentence MP3 (Baidu TTS + Youdao TTS) -> works on Android, Zalo, Messenger WebView, iOS & PC
        const sentenceText = clean.replace(/[—–…]+/g, '，').replace(/\s+/g, ' ').trim();
        const cacheKey = `dict:${sentenceText}`;
        const cached = ttsResolvedCache.get(cacheKey);
        if (cached === 'speech' && providerFailCount.speech < 2) {
          if (await speakStrictBrowserTts(clean, btnEl, mySeq, silentFail, false, 0)) return;
          if (mySeq !== runSeq) return;
        }

        const candidates = [];
        if (cached && cached !== 'speech') {
          candidates.push({ provider: cached.includes('baidu.com') ? 'baidu' : 'youdao', url: cached });
        } else {
          if (providerFailCount.baidu < 2) {
            candidates.push({
              provider: 'baidu',
              url: `https://fanyi.baidu.com/gettts?lan=zh&text=${encodeURIComponent(sentenceText)}&spd=4&source=web`,
            });
          }
          if (providerFailCount.youdao < 2) {
            candidates.push({
              provider: 'youdao',
              url: `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(sentenceText)}&le=zh&type=2`,
            });
            candidates.push({
              provider: 'youdao',
              url: `https://dict.youdao.com/dictvoice?audio=${encodeURIComponent(sentenceText)}&le=zh`,
            });
          }
        }

        const loadTimeoutMs = sentenceText.length > 6 ? 3400 : 2500;
        for (let i = 0; i < candidates.length; i++) {
          if (mySeq !== runSeq) return;
          const c = candidates[i];
          try {
            await playUrlWithTimeout(c.url, mySeq, loadTimeoutMs, 1.0, 1.0);
            if (mySeq === runSeq) {
              providerFailCount[c.provider] = 0;
              ttsResolvedCache.set(cacheKey, c.url);
              clearBtnUI();
            }
            return;
          } catch (_) {
            providerFailCount[c.provider] = (providerFailCount[c.provider] || 0) + 1;
            if (cached && i === 0) ttsResolvedCache.delete(cacheKey);
          }
        }

        // 5. Fallback to device zh-CN voice (with 1.15s no-start watchdog)
        if (mySeq === runSeq && providerFailCount.speech < 2) {
          if (await speakStrictBrowserTts(clean, btnEl, mySeq, silentFail, false, 0)) return;
        }

        // 6. Ultimate guaranteed fallback: jsDelivr Pinyin+Tone syllable MP3s (works even inside strict Zalo/Messenger WebViews)
        if (mySeq === runSeq) {
          const syllables = extractPinyinSyllables(clean);
          if (syllables.length) {
            const ok = await playPinyinSequence(syllables, mySeq);
            if (ok && mySeq === runSeq) {
              clearBtnUI();
              return;
            }
          }
          clearBtnUI();
          if (!silentFail) showToast('Không phát được âm thanh trên trình duyệt này — hãy mở bằng Safari hoặc Chrome.');
        }
      }

      // Override global __moyunSpeak cleanly
      window.__moyunSpeak = speakChineseV108;

      // Wire Settings Popover TTS Engine Selector
      const bar = document.getElementById('tts-engine-bar');
      function syncEngineButtons() {
        if (!bar) return;
        bar.querySelectorAll('[data-tts-engine]').forEach((b) => {
          const active = b.dataset.ttsEngine === ttsMode;
          b.classList.toggle('active', active);
          b.setAttribute('aria-pressed', String(active));
        });
      }
      if (bar) {
        bar.addEventListener('click', (e) => {
          const btn = e.target.closest('[data-tts-engine]');
          if (!btn) return;
          ttsMode = btn.dataset.ttsEngine || 'native';
          try { localStorage.setItem(TTS_PREF_KEY, ttsMode); } catch (_) {}
          syncEngineButtons();
          showToast(`Đã chuyển nguồn phát âm: ${btn.textContent.trim()}`);
        });
        syncEngineButtons();
      }
    })();

    (() => {
      'use strict';
      const SHOP_KEY = 'moyun_shop_v1';

      function readShopRaw() {
        const defEq = { ink: 'ink_default', brush: 'brush_normal', burst: 'burst_default', paper: 'paper_default', stamp: 'stamp_default', sound: 'sound_default', namecolor: 'name_default', frame: null };
        const defOwned = ['ink_default', 'brush_normal', 'burst_default', 'paper_default', 'stamp_default', 'sound_default', 'name_default'];
        try {
          const raw = localStorage.getItem(SHOP_KEY);
          const obj = raw ? JSON.parse(raw) : null;
          if (obj && typeof obj === 'object') {
            return Object.assign({}, obj, {
              coins: Math.max(0, Math.floor(Number(obj.coins) || 0)),
              freePeeks: Math.max(0, Math.floor(Number(obj.freePeeks) || 0)),
              owned: Array.isArray(obj.owned) ? obj.owned : defOwned,
              equipped: Object.assign({}, defEq, obj.equipped || {}),
              updatedAt: Number(obj.updatedAt) || 0,
            });
          }
        } catch (_) {}
        return { coins: 0, freePeeks: 0, owned: defOwned, equipped: defEq, updatedAt: 0 };
      }

      function writeShopRaw(sh) {
        sh.updatedAt = Date.now();
        try { localStorage.setItem(SHOP_KEY, JSON.stringify(sh)); } catch (_) {}
        if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
          window.MoyunAccount.scheduleCloudSync();
        }
      }

      let claimTimer = null;
      function showClaimCelebration(itemName, icon = '🎁', desc = '') {
        let overlay = document.getElementById('moyun-shop-claim-overlay');
        if (!overlay) {
          overlay = document.createElement('div');
          overlay.id = 'moyun-shop-claim-overlay';
          overlay.className = 'shop-claim-overlay';
          overlay.setAttribute('role', 'dialog');
          overlay.setAttribute('aria-modal', 'true');
          overlay.innerHTML = `
            <div class="shop-claim-card">
              <div class="shop-claim-icon-ring"></div>
              <div class="shop-claim-kicker">墨韵商店 · SHOP</div>
              <div class="shop-claim-title">Chúc mừng đã nhận được!</div>
              <div class="shop-claim-item"></div>
              <div class="shop-claim-desc"></div>
              <button type="button" class="shop-claim-btn">Tuyệt vời ✨</button>
            </div>
          `;
          overlay.addEventListener('click', (e) => {
            if (e.target === overlay || e.target.closest('.shop-claim-btn')) {
              overlay.classList.remove('show');
              clearTimeout(claimTimer);
            }
          });
          document.body.appendChild(overlay);
        }
        const ring = overlay.querySelector('.shop-claim-icon-ring');
        const itemEl = overlay.querySelector('.shop-claim-item');
        const descEl = overlay.querySelector('.shop-claim-desc');
        if (ring) {
          ring.textContent = icon;
          ring.style.animation = 'none';
          void ring.offsetWidth;
          ring.style.animation = '';
        }
        if (itemEl) itemEl.textContent = itemName;
        if (descEl) descEl.textContent = desc || 'Vật phẩm đã được thêm vào kho và trang bị sẵn.';

        clearTimeout(claimTimer);
        overlay.classList.remove('show');
        void overlay.offsetWidth;
        overlay.classList.add('show');

        // Trigger golden firework burst at screen center for celebration
        if (typeof window.__moyunSpawnBurst === 'function') {
          window.__moyunSpawnBurst('burst_firework', window.innerWidth * 0.5, window.innerHeight * 0.44);
        }

        claimTimer = setTimeout(() => {
          overlay.classList.remove('show');
        }, 3200);
      }
      window.__moyunShowClaimCelebration = showClaimCelebration;
    })();
