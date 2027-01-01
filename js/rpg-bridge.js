    (() => {
      'use strict';

      const STORAGE_KEY = 'moyun_rest_timer_v1';
      const VALID_INTERVALS = [0, 15, 25, 35, 45];
      const VALID_LOCKS = [30, 60, 120, 360];

      const btnOpen = document.getElementById('btn-open-rest-timer');
      const badgeEl = document.getElementById('rest-timer-badge');
      const popover = document.getElementById('rest-timer-popover');
      const intervalSeg = document.getElementById('rest-interval-seg');
      const lockSeg = document.getElementById('rest-lock-seg');
      const statusEl = document.getElementById('rest-timer-status');
      const btnApply = document.getElementById('btn-rest-apply');
      const alertOverlay = document.getElementById('rest-alert-overlay');
      const alertZh = document.getElementById('rest-alert-zh');
      const alertVi = document.getElementById('rest-alert-vi');
      const btnAlertClose = document.getElementById('btn-rest-alert-close');
      const btnAlertChange = document.getElementById('btn-rest-alert-change');
      if (!btnOpen || !popover || !alertOverlay || !btnAlertClose) return;

      let activeIntervalMin = 0;
      let activeLockSec = 30;
      let draftIntervalMin = 0;
      let draftLockSec = 30;
      let savedCycleEndMs = 0;

      let targetEndMs = 0;
      let tickTimer = null;
      let lockTimer = null;
      let lockRemaining = 0;
      let pendingAlert = false;
      let alertOpen = false;
      let cycleLocked = false;
      let awaitingChange = false;

      function isZhOnly() {
        return document.body.classList.contains('lang-zh-only');
      }

      function formatMmSs(totalSec) {
        const s = Math.max(0, Math.ceil(totalSec));
        const m = Math.floor(s / 60);
        const rem = s % 60;
        return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
      }

      function formatLockCountdown(sec) {
        return sec >= 60 ? formatMmSs(sec) : `${sec}s`;
      }

      function isBusyInMatchOrGame() {
        const duelBar = document.getElementById('duel-live-bar');
        if (duelBar && !duelBar.classList.contains('hidden')) return true;
        if (document.body.classList.contains('in-fg-playing')) return true;
        const fgScreen = document.getElementById('screen-falling-game');
        if (fgScreen && !fgScreen.classList.contains('hidden')) return true;
        return false;
      }

      function loadConfig() {
        try {
          const raw = localStorage.getItem(STORAGE_KEY);
          if (!raw) return;
          const parsed = JSON.parse(raw);
          if (parsed && VALID_INTERVALS.includes(Number(parsed.intervalMin))) {
            activeIntervalMin = Number(parsed.intervalMin);
          }
          if (parsed && VALID_LOCKS.includes(Number(parsed.lockSec))) {
            activeLockSec = Number(parsed.lockSec);
          }
          if (parsed && Number(parsed.cycleEndMs) > 0) {
            savedCycleEndMs = Number(parsed.cycleEndMs);
          }
        } catch (_) {}
      }

      function saveConfig() {
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify({
            intervalMin: activeIntervalMin,
            lockSec: activeLockSec,
            cycleEndMs: cycleLocked && targetEndMs > 0 ? targetEndMs : 0,
          }));
        } catch (_) {}
      }

      function clearTickTimer() {
        if (tickTimer) {
          clearInterval(tickTimer);
          tickTimer = null;
        }
      }

      function clearLockTimer() {
        if (lockTimer) {
          clearInterval(lockTimer);
          lockTimer = null;
        }
      }

      function renderDraftButtons() {
        const zh = isZhOnly();
        if (intervalSeg) {
          intervalSeg.querySelectorAll('[data-rest-min]').forEach((b) => {
            const on = Number(b.dataset.restMin) === draftIntervalMin;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
            b.disabled = cycleLocked;
          });
        }
        if (lockSeg) {
          lockSeg.querySelectorAll('[data-rest-lock]').forEach((b) => {
            const on = Number(b.dataset.restLock) === draftLockSec;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
            b.disabled = cycleLocked;
          });
        }
        if (btnApply) {
          btnApply.disabled = cycleLocked;
          if (cycleLocked) {
            btnApply.textContent = zh ? '🔒 等待本周期结束' : '🔒 Đợi hết chu kỳ để đổi';
          } else {
            btnApply.innerHTML = '<span class="zh-main">应用</span><span class="vi-sub">Áp dụng</span>';
          }
        }
      }

      function renderStatusAndBadge() {
        const zh = isZhOnly();
        if (activeIntervalMin <= 0) {
          btnOpen.classList.remove('is-active');
          if (badgeEl) {
            badgeEl.textContent = '';
            badgeEl.classList.add('hidden');
          }
          if (statusEl) {
            statusEl.classList.remove('is-running');
            statusEl.textContent = zh ? '已关闭' : 'Đang tắt';
          }
          return;
        }

        btnOpen.classList.add('is-active');
        if (awaitingChange) {
          if (badgeEl) {
            badgeEl.textContent = '✓';
            badgeEl.classList.remove('hidden');
          }
          if (statusEl) {
            statusEl.classList.remove('is-running');
            statusEl.textContent = zh
              ? '本周期已结束 · 可修改或关闭继续'
              : 'Hết chu kỳ · Đổi mốc mới hoặc đóng để tiếp tục';
          }
          return;
        }

        if (pendingAlert) {
          if (badgeEl) {
            badgeEl.textContent = '⏳';
            badgeEl.classList.remove('hidden');
          }
          if (statusEl) {
            statusEl.classList.add('is-running');
            statusEl.textContent = zh ? '等待本局结束后提醒休息…' : 'Đang chờ hết trận để nhắc nghỉ…';
          }
          return;
        }

        if (alertOpen) {
          if (badgeEl) {
            badgeEl.textContent = '00:00';
            badgeEl.classList.remove('hidden');
          }
          if (statusEl) {
            statusEl.classList.add('is-running');
            statusEl.textContent = zh ? '正在休息中…' : 'Đang trong thời gian nghỉ…';
          }
          return;
        }

        const remSec = Math.max(0, Math.ceil((targetEndMs - Date.now()) / 1000));
        const mmss = formatMmSs(remSec);
        if (badgeEl) {
          badgeEl.textContent = mmss;
          badgeEl.classList.remove('hidden');
        }
        if (statusEl) {
          statusEl.classList.add('is-running');
          statusEl.textContent = zh
            ? `倒计时：${mmss}（${activeIntervalMin}分 · 休${activeLockSec}s）`
            : `Đang đếm: ${mmss} (${activeIntervalMin}p · nghỉ ${activeLockSec}s)`;
        }
      }

      function renderAlertCloseBtn() {
        const zh = isZhOnly();
        if (lockRemaining > 0) {
          const cd = formatLockCountdown(lockRemaining);
          btnAlertClose.disabled = true;
          btnAlertClose.textContent = zh
            ? `休息好了 (${cd})`
            : `Đã nghỉ xong (${cd})`;
          if (btnAlertChange) btnAlertChange.classList.add('hidden');
        } else {
          btnAlertClose.disabled = false;
          btnAlertClose.textContent = zh ? '休息好了 · 继续下一周期' : 'Đã nghỉ xong · Tiếp tục';
          if (btnAlertChange) {
            btnAlertChange.textContent = zh ? '修改周期 / 关闭' : 'Đổi mốc nghỉ / Tắt';
            btnAlertChange.classList.remove('hidden');
          }
        }
      }

      function closePopover() {
        popover.classList.add('hidden');
        btnOpen.setAttribute('aria-expanded', 'false');
        // If user finished a cycle and dismissed the popover without applying changes, continue the cycle
        if (awaitingChange) {
          awaitingChange = false;
          if (activeIntervalMin > 0) {
            cycleLocked = true;
            startCycle();
          } else {
            renderStatusAndBadge();
          }
        }
      }

      function openPopover() {
        const bgPop = document.getElementById('bg-fx-popover');
        const bgBtn = document.getElementById('btn-open-bg-settings');
        if (bgPop && !bgPop.classList.contains('hidden')) {
          bgPop.classList.add('hidden');
          if (bgBtn) bgBtn.setAttribute('aria-expanded', 'false');
        }
        draftIntervalMin = activeIntervalMin;
        draftLockSec = activeLockSec;
        renderDraftButtons();
        renderStatusAndBadge();
        popover.classList.remove('hidden');
        btnOpen.setAttribute('aria-expanded', 'true');
      }

      const breakListeners = new Set();

      function isRpgOpen() {
        return document.documentElement.classList.contains('moyun-rpg-open')
          || document.body.classList.contains('moyun-rpg-open');
      }

      function getRestTimerState() {
        const enabled = activeIntervalMin > 0;
        const remainingSec = !enabled || alertOpen
          ? 0
          : (targetEndMs > 0 ? Math.max(0, Math.ceil((targetEndMs - Date.now()) / 1000)) : 0);
        return {
          enabled,
          remainingSec,
          isBreakDue: Boolean(alertOpen),
          durationMin: activeIntervalMin,
          lockSec: activeLockSec,
          lockRemainingSec: Math.max(0, Math.floor(Number(lockRemaining) || 0)),
        };
      }

      function notifyBreakListeners(justTriggered = false) {
        if (!breakListeners.size) return;
        const snap = getRestTimerState();
        breakListeners.forEach((fn) => {
          try { fn(snap, justTriggered); } catch (_) {}
        });
      }

      function openRestAlert() {
        if (alertOpen) return;
        pendingAlert = false;
        alertOpen = true;
        cycleLocked = true;
        closePopover();

        const mins = activeIntervalMin || 15;
        if (alertZh) {
          alertZh.textContent = `你已经坐了 ${mins} 分钟了😡 赶紧站起来走动走动！！！`;
        }
        if (alertVi) {
          alertVi.textContent = `Bạn đã ngồi ${mins} phút rồi đấy😡 đứng dậy đi lại mau!!!`;
        }

        lockRemaining = activeLockSec;
        renderAlertCloseBtn();
        if (!isRpgOpen()) {
          alertOverlay.classList.remove('hidden');
          alertOverlay.setAttribute('aria-hidden', 'false');
        } else {
          alertOverlay.classList.add('hidden');
          alertOverlay.setAttribute('aria-hidden', 'true');
        }
        renderStatusAndBadge();
        notifyBreakListeners(true);

        clearLockTimer();
        lockTimer = setInterval(() => {
          lockRemaining = Math.max(0, lockRemaining - 1);
          renderAlertCloseBtn();
          notifyBreakListeners(false);
          if (lockRemaining <= 0) {
            clearLockTimer();
          }
        }, 1000);
      }

      function closeRestAlertAndRestart(forceFromRpg = false) {
        if (!forceFromRpg && lockRemaining > 0) return;
        clearLockTimer();
        lockRemaining = 0;
        alertOpen = false;
        awaitingChange = false;
        alertOverlay.classList.add('hidden');
        alertOverlay.setAttribute('aria-hidden', 'true');
        if (activeIntervalMin > 0) {
          cycleLocked = true;
          startCycle();
        } else {
          cycleLocked = false;
          saveConfig();
          renderStatusAndBadge();
        }
        notifyBreakListeners(false);
        return getRestTimerState();
      }

      function snoozeBreakFromRpg(minutes = 5) {
        const mins = Math.max(1, Math.min(30, Number(minutes) || 5));
        clearLockTimer();
        clearTickTimer();
        lockRemaining = 0;
        alertOpen = false;
        awaitingChange = false;
        alertOverlay.classList.add('hidden');
        alertOverlay.setAttribute('aria-hidden', 'true');
        if (activeIntervalMin <= 0) activeIntervalMin = 15;
        cycleLocked = true;
        startCycle(Date.now() + mins * 60 * 1000);
        notifyBreakListeners(false);
        return getRestTimerState();
      }

      function dismissBreakForHome() {
        return closeRestAlertAndRestart(true);
      }

      function openChangeFromAlert(e) {
        if (e) e.stopPropagation();
        if (lockRemaining > 0) return;
        clearLockTimer();
        clearTickTimer();
        alertOpen = false;
        cycleLocked = false;
        awaitingChange = true;
        targetEndMs = 0;
        alertOverlay.classList.add('hidden');
        alertOverlay.setAttribute('aria-hidden', 'true');
        saveConfig();
        openPopover();
        notifyBreakListeners(false);
      }

      function startCycle(resumeEndMs = 0) {
        clearTickTimer();
        pendingAlert = false;
        if (activeIntervalMin <= 0) {
          targetEndMs = 0;
          cycleLocked = false;
          saveConfig();
          renderDraftButtons();
          renderStatusAndBadge();
          notifyBreakListeners(false);
          return;
        }
        targetEndMs = resumeEndMs > Date.now()
          ? resumeEndMs
          : Date.now() + activeIntervalMin * 60 * 1000;
        saveConfig();
        renderDraftButtons();
        renderStatusAndBadge();
        notifyBreakListeners(false);
        tickTimer = setInterval(() => {
          if (activeIntervalMin <= 0) {
            clearTickTimer();
            renderStatusAndBadge();
            notifyBreakListeners(false);
            return;
          }
          if (alertOpen) return;
          if (pendingAlert) {
            if (!isBusyInMatchOrGame()) {
              clearTickTimer();
              openRestAlert();
            } else {
              renderStatusAndBadge();
              notifyBreakListeners(false);
            }
            return;
          }
          if (Date.now() >= targetEndMs) {
            if (isBusyInMatchOrGame()) {
              pendingAlert = true;
              renderStatusAndBadge();
              notifyBreakListeners(false);
            } else {
              clearTickTimer();
              openRestAlert();
            }
            return;
          }
          renderStatusAndBadge();
          notifyBreakListeners(false);
        }, 1000);
      }

      btnOpen.addEventListener('click', (e) => {
        e.stopPropagation();
        if (popover.classList.contains('hidden')) openPopover();
        else closePopover();
      });

      if (intervalSeg) {
        intervalSeg.addEventListener('click', (e) => {
          if (cycleLocked) return;
          const b = e.target.closest('[data-rest-min]');
          if (!b) return;
          const val = Number(b.dataset.restMin);
          if (VALID_INTERVALS.includes(val)) {
            draftIntervalMin = val;
            renderDraftButtons();
          }
        });
      }

      if (lockSeg) {
        lockSeg.addEventListener('click', (e) => {
          if (cycleLocked) return;
          const b = e.target.closest('[data-rest-lock]');
          if (!b) return;
          const val = Number(b.dataset.restLock);
          if (VALID_LOCKS.includes(val)) {
            draftLockSec = val;
            renderDraftButtons();
          }
        });
      }

      if (btnApply) {
        btnApply.addEventListener('click', () => {
          if (cycleLocked) return;
          awaitingChange = false;
          activeIntervalMin = draftIntervalMin;
          activeLockSec = draftLockSec;
          cycleLocked = activeIntervalMin > 0;
          closePopover();
          if (!alertOpen) {
            startCycle();
          } else {
            saveConfig();
            renderStatusAndBadge();
            notifyBreakListeners(false);
          }
        });
      }

      btnAlertClose.addEventListener('click', () => closeRestAlertAndRestart(false));
      if (btnAlertChange) {
        btnAlertChange.addEventListener('click', openChangeFromAlert);
      }

      // Block clicking outside overlay while mandatory rest lock is active
      alertOverlay.addEventListener('click', (e) => {
        if (e.target === alertOverlay) {
          e.stopPropagation();
        }
      });

      // Click outside closes popover
      document.addEventListener('click', (e) => {
        if (popover.classList.contains('hidden')) return;
        if (!popover.contains(e.target) && !btnOpen.contains(e.target)) {
          closePopover();
        }
      });

      // Capture-phase Escape guard: block Esc while mandatory rest alert is locked on homepage
      document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        if (alertOpen && !isRpgOpen()) {
          e.preventDefault();
          e.stopImmediatePropagation();
          if (lockRemaining <= 0) {
            closeRestAlertAndRestart(false);
          }
          return;
        }
        if (!popover.classList.contains('hidden')) {
          closePopover();
        }
      }, true);

      const btnBgSettings = document.getElementById('btn-open-bg-settings');
      if (btnBgSettings) {
        btnBgSettings.addEventListener('click', () => {
          if (!popover.classList.contains('hidden')) closePopover();
        });
      }

      // Sync bilingual labels when UI language toggles
      const uiLangBar = document.getElementById('ui-lang-bar');
      if (uiLangBar) {
        uiLangBar.addEventListener('click', () => {
          setTimeout(() => {
            renderDraftButtons();
            renderStatusAndBadge();
            if (alertOpen) renderAlertCloseBtn();
          }, 0);
        });
      }

      window.addEventListener('beforeunload', () => {
        clearTickTimer();
        clearLockTimer();
      });

      window.__moyunRestTimer = {
        getState: getRestTimerState,
        confirmBreakAndRestart: () => closeRestAlertAndRestart(true),
        snoozeBreak: (minutes = 5) => snoozeBreakFromRpg(minutes),
        dismissBreakForHome,
        subscribe: (fn) => {
          if (typeof fn !== 'function') return () => {};
          breakListeners.add(fn);
          return () => { breakListeners.delete(fn); };
        },
      };

      loadConfig();
      draftIntervalMin = activeIntervalMin;
      draftLockSec = activeLockSec;
      if (activeIntervalMin > 0) {
        // shortcut: relies on device clock for cross-reload cycleEndMs persistence
        if (savedCycleEndMs > Date.now()) {
          cycleLocked = true;
          startCycle(savedCycleEndMs);
        } else {
          // Previous cycle already ended while tab was closed -> continue ticking unlocked until user applies a change
          cycleLocked = false;
          startCycle();
        }
      } else {
        renderDraftButtons();
        renderStatusAndBadge();
      }
    })();

    (() => {
      'use strict';

      const RPG_ASSET_VER = '4';
      const portalBtn = document.getElementById('moyun-bloodmoon-portal');
      const fxEl = document.getElementById('moyun-rpg-portal-fx');
      if (!portalBtn || !fxEl) return;

      const COMPACT_STORAGE_KEY = 'moyun_rpg_portal_compact';
      const STUDY_SCREEN_IDS = [
        'screen-map',
        'screen-practice',
        'screen-typing',
        'screen-falling-game',
        'screen-stage-quiz'
      ];
      let rpgLoaded = false;
      let isTransitioning = false;
      let fxAudioCtx = null;
      let userCompactPref = '1';
      let sessionOverrideHome = false;
      let manualExpandDuringStudy = false;
      let wasInStudyMode = false;
      let compactSyncRaf = 0;
      let resizeDebounceTimer = null;

      try {
        const storedPref = localStorage.getItem(COMPACT_STORAGE_KEY);
        if (storedPref === '1' || storedPref === '0') userCompactPref = storedPref;
      } catch (_) {}

      let tooltipEl = portalBtn.querySelector('.bm-portal-tooltip');
      if (!tooltipEl) {
        tooltipEl = document.createElement('span');
        tooltipEl.className = 'bm-portal-tooltip';
        tooltipEl.setAttribute('aria-hidden', 'true');
        tooltipEl.textContent = '血月宿舍 · Trăng Máu 404';
        portalBtn.appendChild(tooltipEl);
      }

      let toggleEl = portalBtn.querySelector('.bm-portal-toggle');
      if (!toggleEl) {
        toggleEl = document.createElement('span');
        toggleEl.setAttribute('role', 'button');
        toggleEl.setAttribute('tabindex', '0');
        toggleEl.className = 'bm-portal-toggle';
        toggleEl.setAttribute('aria-label', 'Mở rộng thẻ Trăng Máu');
        toggleEl.setAttribute('title', 'Mở rộng thẻ Trăng Máu');
        toggleEl.textContent = '⤢';
        portalBtn.appendChild(toggleEl);
      }

      function isPhoneDevice() {
        const ua = navigator.userAgent || '';
        if (/Android.*Mobile|iPhone|iPod/i.test(ua)) return true;
        return window.innerWidth <= 767;
      }

      function isPcDesktop() {
        return !isPhoneDevice();
      }

      function hasProAccess() {
        return !!(window.MoyunAccount && typeof window.MoyunAccount.isProOrAdmin === 'function' && window.MoyunAccount.isProOrAdmin());
      }

      function isElementVisible(el) {
        if (!el || el.classList.contains('hidden')) return false;
        const style = window.getComputedStyle(el);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        const rect = el.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0;
      }

      function isInStudyOrModalMode() {
        const setupScreen = document.getElementById('screen-setup');
        if (setupScreen && setupScreen.classList.contains('hidden')) return true;

        for (let i = 0; i < STUDY_SCREEN_IDS.length; i += 1) {
          const el = document.getElementById(STUDY_SCREEN_IDS[i]);
          if (el && !el.classList.contains('hidden')) return true;
        }

        const body = document.body;
        if (
          body.classList.contains('hsk-exam-open')
          || body.classList.contains('in-fg-playing')
          || body.classList.contains('moyun-rpg-open')
          || body.classList.contains('intro-fullscreen-lock')
        ) {
          return true;
        }

        const duelLiveBar = document.getElementById('duel-live-bar');
        if (duelLiveBar && !duelLiveBar.classList.contains('hidden')) return true;
        const duelCountdown = document.getElementById('duel-countdown-overlay');
        if (duelCountdown && !duelCountdown.classList.contains('hidden')) return true;

        const heroBar = document.querySelector('.setup-hero-bar');
        if (heroBar) {
          const heroStyle = window.getComputedStyle(heroBar);
          if (
            heroStyle.display === 'none'
            || heroBar.offsetParent === null
            || heroBar.getBoundingClientRect().height < 10
          ) {
            return true;
          }
        }

        if (document.querySelector('.modal-backdrop.open, .modal-backdrop.is-open, .hsk-exam-overlay.is-open')) {
          return true;
        }

        return false;
      }

      function wouldOverlapProfileOnHome() {
        if (window.innerWidth <= 1460) return true;
        const heroRight = document.querySelector('.hero-top-right');
        if (heroRight && isElementVisible(heroRight)) {
          const rect = heroRight.getBoundingClientRect();
          if (rect.width > 0 && rect.right > window.innerWidth - 246 && rect.top < 96 && rect.bottom > 10) {
            return true;
          }
        }
        return false;
      }

      function syncPortalCompactState() {
        const inStudy = isInStudyOrModalMode();
        if (!wasInStudyMode && inStudy) {
          manualExpandDuringStudy = false;
        }
        wasInStudyMode = inStudy;

        const isManualCompact = userCompactPref === '1';
        const isAutoCompact = inStudy
          ? !manualExpandDuringStudy
          : (wouldOverlapProfileOnHome() && !sessionOverrideHome);

        portalBtn.classList.toggle('is-compact', isManualCompact);
        portalBtn.classList.toggle('is-auto-compact', !isManualCompact && isAutoCompact);

        const compactNow = isManualCompact || isAutoCompact;
        if (toggleEl) {
          const label = compactNow ? 'Mở rộng thẻ Trăng Máu' : 'Thu nhỏ góc phải';
          toggleEl.textContent = compactNow ? '⤢' : '−';
          toggleEl.setAttribute('title', label);
          toggleEl.setAttribute('aria-label', label);
          toggleEl.setAttribute('aria-pressed', String(compactNow));
        }
      }

      function scheduleSyncCompact() {
        if (compactSyncRaf) return;
        compactSyncRaf = requestAnimationFrame(() => {
          compactSyncRaf = 0;
          syncPortalCompactState();
        });
      }

      function saveCompactPref(val) {
        userCompactPref = val;
        try {
          localStorage.setItem(COMPACT_STORAGE_KEY, val);
        } catch (_) {}
      }

      function handleToggleCompact(e) {
        e.preventDefault();
        e.stopPropagation();
        const currentlyCompact = portalBtn.classList.contains('is-compact')
          || portalBtn.classList.contains('is-auto-compact');
        const inStudy = isInStudyOrModalMode();

        if (currentlyCompact) {
          saveCompactPref('0');
          if (inStudy) manualExpandDuringStudy = true;
          else sessionOverrideHome = true;
        } else {
          saveCompactPref('1');
          if (inStudy) manualExpandDuringStudy = false;
          else sessionOverrideHome = false;
        }
        syncPortalCompactState();
      }

      function syncPortalAccessUi() {
        const onPhone = isPhoneDevice();
        portalBtn.style.display = onPhone ? 'none' : '';
        const unlocked = hasProAccess();
        portalBtn.classList.toggle('is-unlocked', unlocked);
        const hintEl = portalBtn.querySelector('.bm-portal-pro-hint');
        if (hintEl) hintEl.style.display = unlocked ? 'none' : '';
        syncPortalCompactState();
      }

      function getPortalOrigin() {
        const moon = portalBtn.querySelector('.bm-portal-moon') || portalBtn;
        const rect = moon.getBoundingClientRect();
        if (rect && rect.width > 0 && rect.height > 0) {
          return { x: Math.round(rect.left + rect.width * 0.5), y: Math.round(rect.top + rect.height * 0.5) };
        }
        return { x: Math.max(40, window.innerWidth - 115), y: 52 };
      }

      function setFxOrigin(pt) {
        fxEl.style.setProperty('--px', `${pt.x}px`);
        fxEl.style.setProperty('--py', `${pt.y}px`);
      }

      function playPortalSound(isExit) {
        try {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          if (!fxAudioCtx) fxAudioCtx = new AC();
          if (fxAudioCtx.state === 'suspended') fxAudioCtx.resume().catch(() => {});
          const now = fxAudioCtx.currentTime;
          const master = fxAudioCtx.createGain();
          master.gain.setValueAtTime(0.001, now);
          master.gain.linearRampToValueAtTime(isExit ? 0.16 : 0.24, now + 0.04);
          master.gain.exponentialRampToValueAtTime(0.0008, now + (isExit ? 0.42 : 0.95));
          master.connect(fxAudioCtx.destination);

          // Sub-bass swell
          const sub = fxAudioCtx.createOscillator();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(isExit ? 92 : 64, now);
          sub.frequency.exponentialRampToValueAtTime(isExit ? 44 : 34, now + (isExit ? 0.38 : 0.88));
          sub.connect(master);
          sub.start(now);
          sub.stop(now + (isExit ? 0.44 : 0.96));

          // Muffled bronze bell / gong overtone
          const gong = fxAudioCtx.createOscillator();
          const gongGain = fxAudioCtx.createGain();
          const lp = fxAudioCtx.createBiquadFilter();
          gong.type = 'triangle';
          gong.frequency.setValueAtTime(isExit ? 196 : 146.8, now);
          gong.frequency.exponentialRampToValueAtTime(isExit ? 130 : 110, now + (isExit ? 0.35 : 0.85));
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(isExit ? 520 : 680, now);
          lp.frequency.exponentialRampToValueAtTime(160, now + (isExit ? 0.36 : 0.88));
          gongGain.gain.setValueAtTime(0.45, now);
          gongGain.gain.exponentialRampToValueAtTime(0.001, now + (isExit ? 0.38 : 0.9));
          gong.connect(lp);
          lp.connect(gongGain);
          gongGain.connect(master);
          gong.start(now);
          gong.stop(now + (isExit ? 0.42 : 0.94));
        } catch (_) {}
      }

      function waitMs(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
      }

      function nextFrames(count = 2) {
        return new Promise((resolve) => {
          let left = count;
          function step() {
            left -= 1;
            if (left <= 0) resolve();
            else requestAnimationFrame(step);
          }
          requestAnimationFrame(step);
        });
      }

      function loadRpgAssets() {
        if (rpgLoaded && window.MoyunRPG && typeof window.MoyunRPG.open === 'function') {
          return Promise.resolve();
        }
        return new Promise((resolve, reject) => {
          if (!document.getElementById('moyun-rpg-css')) {
            const link = document.createElement('link');
            link.id = 'moyun-rpg-css';
            link.rel = 'stylesheet';
            link.href = `./rpg/rpg.css?v=${RPG_ASSET_VER}`;
            document.head.appendChild(link);
          }
          const existing = document.getElementById('moyun-rpg-js');
          if (existing) existing.remove();
          const s = document.createElement('script');
          s.id = 'moyun-rpg-js';
          s.src = `./rpg/rpg.js?v=${RPG_ASSET_VER}`;
          s.onload = () => {
            if (window.MoyunRPG && typeof window.MoyunRPG.open === 'function') {
              rpgLoaded = true;
              resolve();
            } else {
              reject(new Error('File rpg/rpg.js không xuất window.MoyunRPG.open()'));
            }
          };
          s.onerror = () => reject(new Error('Không thể tải ./rpg/rpg.js. Vui lòng thử lại.'));
          document.head.appendChild(s);
        });
      }

      function showProLockedNotice() {
        const msg = '血月宿舍 · Ký Túc Xá Trăng Máu chỉ mở từ gói Pro trở lên.';
        if (window.MoyunAccount && typeof window.MoyunAccount.openUpgradeModal === 'function') {
          window.MoyunAccount.openUpgradeModal(msg);
          const reasonEl = document.getElementById('pro-locked-reason');
          if (reasonEl) reasonEl.textContent = msg;
        } else {
          window.alert(msg);
        }
      }

      async function enterBloodMoon() {
        if (!isPcDesktop() || isTransitioning) return;
        syncPortalAccessUi();
        if (!hasProAccess()) {
          showProLockedNotice();
          return;
        }

        isTransitioning = true;
        portalBtn.classList.add('is-launching');
        const origin = getPortalOrigin();
        setFxOrigin(origin);
        playPortalSound(false);

        fxEl.classList.remove('mode-enter', 'fade-out', 'mode-exit-cover', 'mode-exit-shrink');
        fxEl.classList.add('is-active');
        void fxEl.offsetWidth;
        fxEl.classList.add('mode-enter');

        try {
          const assetPromise = loadRpgAssets();
          await Promise.all([assetPromise, waitMs(520)]);
          await Promise.resolve(window.MoyunRPG.open());
          await nextFrames(2);
          fxEl.classList.add('fade-out');
          await waitMs(260);
        } catch (err) {
          fxEl.classList.add('fade-out');
          await waitMs(220);
          window.alert((err && err.message) || 'Không thể mở Ký Túc Xá Trăng Máu.');
        } finally {
          fxEl.classList.remove('is-active', 'mode-enter', 'fade-out', 'mode-exit-cover', 'mode-exit-shrink');
          portalBtn.classList.remove('is-launching');
          isTransitioning = false;
        }
      }

      async function exitToHome(closeFn) {
        if (isTransitioning) {
          if (typeof closeFn === 'function') closeFn();
          return;
        }
        isTransitioning = true;
        const origin = getPortalOrigin();
        setFxOrigin(origin);
        playPortalSound(true);

        fxEl.classList.remove('mode-enter', 'fade-out', 'mode-exit-cover', 'mode-exit-shrink');
        fxEl.classList.add('is-active');
        void fxEl.offsetWidth;
        fxEl.classList.add('mode-exit-cover');

        await waitMs(170);
        try {
          if (typeof closeFn === 'function') closeFn();
        } catch (_) {}
        syncPortalAccessUi();
        await nextFrames(2);

        fxEl.classList.remove('mode-exit-cover');
        fxEl.classList.add('mode-exit-shrink');
        await waitMs(320);

        fxEl.classList.remove('is-active', 'mode-exit-shrink');
        isTransitioning = false;
      }

      if (toggleEl) {
        toggleEl.addEventListener('click', handleToggleCompact);
        toggleEl.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            handleToggleCompact(e);
          }
        });
      }
      portalBtn.addEventListener('click', enterBloodMoon);

      // Keep Pro badge synced whenever account role pill updates
      syncPortalAccessUi();
      const tierPill = document.getElementById('acc-tier-pill');
      if (tierPill && typeof MutationObserver !== 'undefined') {
        const obs = new MutationObserver(syncPortalAccessUi);
        obs.observe(tierPill, { attributes: true, childList: true, characterData: true, subtree: true });
      }

      if (typeof MutationObserver !== 'undefined') {
        const compactObs = new MutationObserver(scheduleSyncCompact);
        const obsOpts = { attributes: true, attributeFilter: ['class', 'style'] };
        const targets = [
          document.body,
          document.getElementById('screen-setup'),
          document.getElementById('duel-live-bar'),
          document.getElementById('duel-countdown-overlay'),
          document.querySelector('.setup-hero-bar')
        ];
        STUDY_SCREEN_IDS.forEach((id) => targets.push(document.getElementById(id)));
        document.querySelectorAll('.modal-backdrop').forEach((el) => targets.push(el));
        targets.forEach((el) => {
          if (el) compactObs.observe(el, obsOpts);
        });
      }

      window.addEventListener('load', syncPortalAccessUi);
      window.addEventListener('resize', () => {
        if (resizeDebounceTimer) clearTimeout(resizeDebounceTimer);
        resizeDebounceTimer = setTimeout(() => {
          resizeDebounceTimer = null;
          scheduleSyncCompact();
          syncPortalAccessUi();
        }, 120);
      }, { passive: true });
      setTimeout(syncPortalAccessUi, 700);
      setTimeout(syncPortalAccessUi, 2000);

      window.MoyunRPGPortal = {
        enter: enterBloodMoon,
        exitToHome,
        syncAccess: syncPortalAccessUi,
        syncCompact: syncPortalCompactState
      };
    })();
