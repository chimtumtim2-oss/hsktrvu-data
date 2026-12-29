    (() => {
      'use strict';

      const miniPlayer = document.getElementById('mini-player');
      const songAudio = document.getElementById('song-audio');
      const audioTimeEl = document.getElementById('audio-time');
      const mpTitleEl = document.getElementById('mp-track-title');
      const playlistList = document.getElementById('playlist-list');
      const musicCard = document.getElementById('shared-music-card');

      function fmtSec(sec) {
        if (!Number.isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return m + ':' + (s < 10 ? '0' : '') + s;
      }

      function triggerBoxBlur(el) {
        if (
          !el ||
          (document.body && document.body.classList.contains('ultra-ldm-mode'))
        ) return;
        el.classList.remove('box-blur-open');
        requestAnimationFrame(() => {
          el.classList.add('box-blur-open');
        });
        const cleanup = (ev) => {
          if (ev && ev.target !== el) return;
          el.classList.remove('box-blur-open');
          el.removeEventListener('animationend', cleanup);
        };
        el.addEventListener('animationend', cleanup);
      }

      // 1. Upgraded 2-Row MP3 Player: Seek Bar + Mini Volume
      if (miniPlayer && songAudio && !document.getElementById('mp-seek-bar')) {
        const rowTop = document.createElement('div');
        rowTop.className = 'mp-row-top';
        const rowSeek = document.createElement('div');
        rowSeek.className = 'mp-row-seek';

        Array.from(miniPlayer.childNodes).forEach((node) => {
          if (node === audioTimeEl) return;
          if (node.nodeType === 1) rowTop.appendChild(node);
        });

        const seekBar = document.createElement('input');
        seekBar.type = 'range';
        seekBar.id = 'mp-seek-bar';
        seekBar.className = 'mp-seek-bar';
        seekBar.min = '0';
        seekBar.max = '1000';
        seekBar.step = '1';
        seekBar.value = '0';
        seekBar.setAttribute('aria-label', 'Tua thời gian bài hát');
        rowSeek.appendChild(seekBar);

        if (audioTimeEl) rowSeek.appendChild(audioTimeEl);

        const VOL_KEY = 'moyun_audio_vol_v1';
        const volWrap = document.createElement('div');
        volWrap.className = 'mp-vol-wrap';

        const volBtn = document.createElement('button');
        volBtn.type = 'button';
        volBtn.className = 'mp-vol-btn';
        volBtn.title = 'Tắt / Bật tiếng nhạc nền';
        volBtn.setAttribute('aria-label', 'Tắt hoặc bật tiếng nhạc nền');

        const volBar = document.createElement('input');
        volBar.type = 'range';
        volBar.className = 'mp-vol-bar';
        volBar.min = '0';
        volBar.max = '1';
        volBar.step = '0.02';
        volBar.setAttribute('aria-label', 'Âm lượng nhạc nền');

        let savedVol = 0.85;
        try {
          const parsed = parseFloat(localStorage.getItem(VOL_KEY));
          if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) savedVol = parsed;
        } catch (_) {}
        let lastNonZeroVol = savedVol > 0 ? savedVol : 0.7;

        function renderVolUI(v) {
          const clamped = Math.max(0, Math.min(1, v));
          songAudio.volume = clamped;
          volBar.value = String(clamped);
          volBar.style.setProperty('--vol-pct', Math.round(clamped * 100) + '%');
          volBtn.innerHTML =
            clamped === 0
              ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
              : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>';
        }
        renderVolUI(savedVol);

        volBar.addEventListener('input', () => {
          const v = parseFloat(volBar.value);
          if (v > 0) lastNonZeroVol = v;
          renderVolUI(v);
          try {
            localStorage.setItem(VOL_KEY, String(v));
          } catch (_) {}
        });

        volBtn.addEventListener('click', () => {
          const next = songAudio.volume > 0 ? 0 : lastNonZeroVol;
          renderVolUI(next);
          try {
            localStorage.setItem(VOL_KEY, String(next));
          } catch (_) {}
        });

        volWrap.appendChild(volBtn);
        volWrap.appendChild(volBar);
        rowSeek.appendChild(volWrap);

        miniPlayer.textContent = '';
        miniPlayer.appendChild(rowTop);
        miniPlayer.appendChild(rowSeek);

        let isSeeking = false;

        function syncSeekFromAudio() {
          if (isSeeking) return;
          const dur = songAudio.duration;
          if (!Number.isFinite(dur) || dur <= 0) {
            seekBar.value = '0';
            seekBar.style.setProperty('--seek-pct', '0%');
            return;
          }
          const pct = Math.max(0, Math.min(100, (songAudio.currentTime / dur) * 100));
          seekBar.value = String(Math.round(pct * 10));
          seekBar.style.setProperty('--seek-pct', pct.toFixed(2) + '%');
        }

        seekBar.addEventListener('pointerdown', () => {
          isSeeking = true;
        });
        seekBar.addEventListener(
          'touchstart',
          () => {
            isSeeking = true;
          },
          { passive: true }
        );

        seekBar.addEventListener('input', () => {
          isSeeking = true;
          const pct = Math.max(0, Math.min(100, Number(seekBar.value) / 10));
          seekBar.style.setProperty('--seek-pct', pct.toFixed(2) + '%');
          const dur = songAudio.duration;
          if (audioTimeEl && Number.isFinite(dur) && dur > 0) {
            audioTimeEl.textContent = fmtSec((dur * pct) / 100) + ' / ' + fmtSec(dur);
          }
        });

        function commitSeek() {
          const dur = songAudio.duration;
          if (Number.isFinite(dur) && dur > 0) {
            const pct = Math.max(0, Math.min(100, Number(seekBar.value) / 10));
            songAudio.currentTime = (dur * pct) / 100;
          }
          isSeeking = false;
        }

        seekBar.addEventListener('change', commitSeek);
        seekBar.addEventListener('pointerup', () => {
          if (isSeeking) commitSeek();
        });
        seekBar.addEventListener('touchend', () => {
          if (isSeeking) commitSeek();
        });
        seekBar.addEventListener('blur', () => {
          isSeeking = false;
        });

        songAudio.addEventListener('timeupdate', syncSeekFromAudio);
        songAudio.addEventListener('loadedmetadata', syncSeekFromAudio);
        songAudio.addEventListener('durationchange', syncSeekFromAudio);
        songAudio.addEventListener('ended', syncSeekFromAudio);
        syncSeekFromAudio();
      }

      // 2. Collapse / Expand Shared Music Card (ALWAYS collapsed by default across all 5 modes)
      if (musicCard) {
        const labelRow = musicCard.querySelector('.card-label-row');
        if (labelRow && !document.getElementById('btn-toggle-music-card')) {
          const foldBtn = document.createElement('button');
          foldBtn.type = 'button';
          foldBtn.id = 'btn-toggle-music-card';
          foldBtn.className = 'btn-music-collapse';

          let folded = true;

          function applyFold(state, animate) {
            folded = Boolean(state);
            musicCard.classList.toggle('is-collapsed', folded);
            foldBtn.textContent = folded ? 'Mở rộng ▾' : 'Thu gọn ▴';
            foldBtn.setAttribute('aria-expanded', String(!folded));
            if (animate && !folded) triggerBoxBlur(musicCard);
          }

          window.__moyunFoldMusicCard = applyFold;

          foldBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            applyFold(!folded, true);
          });

          labelRow.style.cursor = 'pointer';
          labelRow.addEventListener('click', (ev) => {
            if (ev.target && ev.target.closest('button')) return;
            applyFold(!folded, true);
          });

          labelRow.appendChild(foldBtn);
          applyFold(true, false);
        }
      }

      // 3. Rename Local MP3 Tracks (saved by original filename in localStorage)
      const RENAME_KEY = 'moyun_mp3_aliases_v1';
      let renameMap = {};
      try {
        renameMap = JSON.parse(localStorage.getItem(RENAME_KEY) || '{}') || {};
      } catch (_) {
        renameMap = {};
      }

      function saveRenameMap() {
        try {
          localStorage.setItem(RENAME_KEY, JSON.stringify(renameMap));
        } catch (_) {}
      }

      let syncingNames = false;

      function applyTitleAlias() {
        if (!mpTitleEl || syncingNames) return;
        const txt = (mpTitleEl.textContent || '').trim();
        if (!txt) return;
        const raw =
          mpTitleEl.dataset.rawName && renameMap[mpTitleEl.dataset.rawName] === txt
            ? mpTitleEl.dataset.rawName
            : txt;
        mpTitleEl.dataset.rawName = raw;
        if (renameMap[raw] && mpTitleEl.textContent !== renameMap[raw]) {
          syncingNames = true;
          mpTitleEl.textContent = renameMap[raw];
          mpTitleEl.title = renameMap[raw];
          syncingNames = false;
        }
      }

      function enhancePlaylistRows() {
        if (!playlistList || syncingNames) return;
        syncingNames = true;
        try {
          playlistList.querySelectorAll('.playlist-row').forEach((row) => {
            const nameEl = row.querySelector('.playlist-row-name');
            if (!nameEl) return;
            const raw = row.dataset.rawName || (nameEl.textContent || '').trim();
            if (!raw) return;
            row.dataset.rawName = raw;

            const display = renameMap[raw] || raw;
            if (nameEl.textContent !== display) {
              nameEl.textContent = display;
              nameEl.title = display;
            }

            if (!row.querySelector('.playlist-rename-btn')) {
              const editBtn = document.createElement('button');
              editBtn.type = 'button';
              editBtn.className = 'playlist-rename-btn';
              editBtn.title = 'Đổi tên hiển thị bài nhạc';
              editBtn.setAttribute('aria-label', 'Đổi tên bài nhạc');
              editBtn.textContent = '✎';
              editBtn.addEventListener('click', (ev) => {
                ev.stopPropagation();
                const cur = renameMap[raw] || raw;
                const next = window.prompt('Đổi tên hiển thị cho bài nhạc:', cur);
                if (next === null) return;
                const cleaned = next.trim();
                if (cleaned && cleaned !== raw) {
                  renameMap[raw] = cleaned;
                } else {
                  delete renameMap[raw];
                }
                saveRenameMap();
                const updated = renameMap[raw] || raw;
                nameEl.textContent = updated;
                nameEl.title = updated;
                if (mpTitleEl && mpTitleEl.dataset.rawName === raw) {
                  mpTitleEl.textContent = updated;
                  mpTitleEl.title = updated;
                }
              });

              const delBtn = row.querySelector('.playlist-del-btn');
              if (delBtn && delBtn.parentNode === row) {
                const wrap = document.createElement('span');
                wrap.className = 'playlist-row-actions';
                row.insertBefore(wrap, delBtn);
                wrap.appendChild(editBtn);
                wrap.appendChild(delBtn);
              } else {
                row.appendChild(editBtn);
              }
            }
          });
        } finally {
          syncingNames = false;
        }
      }

      if (playlistList) {
        new MutationObserver(() => enhancePlaylistRows()).observe(playlistList, { childList: true });
        enhancePlaylistRows();
      }
      if (mpTitleEl) {
        new MutationObserver(() => applyTitleAlias()).observe(mpTitleEl, {
          childList: true,
          characterData: true,
          subtree: true,
        });
        applyTitleAlias();
      }

      // 4. Extra Boosted Motion Blur when revealing key interactive boxes
      ['roadmap-detail-view', 'music-lib-drawer', 'lrc-dropdown', 'practice-typing-pane', 'article-trans-card'].forEach(
        (id) => {
          const el = document.getElementById(id);
          if (!el) return;
          let wasHidden = el.classList.contains('hidden');
          new MutationObserver(() => {
            const isHidden = el.classList.contains('hidden');
            if (wasHidden && !isHidden) triggerBoxBlur(el);
            wasHidden = isHidden;
          }).observe(el, { attributes: true, attributeFilter: ['class'] });
        }
      );
    })();

    (() => {
      'use strict';

      const SESSION_KEY = 'moyun_account_session_v1';
      let session = null; // { username, display_name, role: 'free'|'pro'|'admin', token }
      let authMode = 'login';
      let syncTimer = null;

      function loadSession() {
        try {
          const raw = localStorage.getItem(SESSION_KEY);
          if (!raw) return null;
          const p = JSON.parse(raw);
          if (p && p.username && p.token) {
            return {
              username: String(p.username),
              display_name: String(p.display_name || p.username),
              role: p.role === 'dev' ? 'dev' : p.role === 'admin' ? 'admin' : p.role === 'pro' ? 'pro' : 'free',
              token: String(p.token),
            };
          }
        } catch (_) {}
        return null;
      }

      let sessionHeartbeatTimer = null;

      function stopSessionHeartbeat() {
        if (sessionHeartbeatTimer) {
          clearInterval(sessionHeartbeatTimer);
          sessionHeartbeatTimer = null;
        }
      }

      function startSessionHeartbeat() {
        if (sessionHeartbeatTimer || !session) return;
        sessionHeartbeatTimer = setInterval(() => {
          if (!session) {
            stopSessionHeartbeat();
            return;
          }
          if (document.visibilityState === 'visible') {
            syncSessionStatusLive(false);
          }
        }, 15000);
      }

      function saveSession(s) {
        session = s;
        try {
          if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
          else localStorage.removeItem(SESSION_KEY);
        } catch (_) {}
        if (s) startSessionHeartbeat();
        else stopSessionHeartbeat();
      }

      const ADMIN_QUOTA_KEY = 'moyun_admin_code_quota_v1';
      const ADMIN_MAX_CODES_24H = 3;

      function normalizeRole(rawRole, uname, cloudProgress) {
        const r = String(rawRole || 'free').toLowerCase();
        const cloudIsDev = Boolean(cloudProgress && cloudProgress.isDevOwner === true && (r === 'admin' || r === 'dev'));
        if (r === 'dev' || cloudIsDev) return 'dev';
        if (r === 'admin') return 'admin';
        if (r === 'pro' || Boolean(cloudProgress && cloudProgress.userProfile && cloudProgress.userProfile.isTestAccount === true)) return 'pro';
        return 'free';
      }

      function getRole() {
        if (!session) return 'free';
        return normalizeRole(session.role, session.username);
      }

      function getUsername() {
        return session ? session.username : '';
      }

      function isDev() {
        return getRole() === 'dev';
      }

      function isProOrAdmin() {
        const r = getRole();
        return r === 'pro' || r === 'admin' || r === 'dev';
      }

      function isAdmin() {
        const r = getRole();
        return r === 'admin' || r === 'dev';
      }

      function renderRoleBadge(role, size = 'sm') {
        const r = String(role || 'free').toLowerCase();
        const sz = size === 'md' ? 'role-md' : 'role-sm';
        if (r === 'dev') {
          return `<span class="role-badge role-dev ${sz}" title="Nhà phát triển (Developer)">DEV</span>`;
        }
        if (r === 'admin') {
          return `<span class="role-badge role-admin ${sz}" title="Quản trị viên">ADMIN</span>`;
        }
        if (r === 'pro') {
          return `<span class="role-badge role-pro ${sz}" title="Thành viên PRO">PRO</span>`;
        }
        return '';
      }

      // Pure-JS SHA-256 fallback so secret verification works on both HTTPS and file://
      async function sha256Hex(str) {
        const data = new TextEncoder().encode(str);
        if (window.crypto && window.crypto.subtle) {
          const buf = await window.crypto.subtle.digest('SHA-256', data);
          return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
        }
        const K = [
          0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
          0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
          0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
          0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
          0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
          0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
          0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
          0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
        ];
        const H = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
        const l = data.length;
        const padLen = ((l + 9 + 63) >> 6) << 6;
        const m = new Uint8Array(padLen);
        m.set(data);
        m[l] = 0x80;
        const dv = new DataView(m.buffer);
        dv.setUint32(padLen - 4, (l * 8) >>> 0, false);
        dv.setUint32(padLen - 8, Math.floor((l * 8) / 0x100000000) >>> 0, false);
        const w = new Uint32Array(64);
        const rotr = (x, n) => (x >>> n) | (x << (32 - n));
        for (let i = 0; i < padLen; i += 64) {
          for (let j = 0; j < 16; j++) w[j] = dv.getUint32(i + j * 4, false);
          for (let j = 16; j < 64; j++) {
            const s0 = rotr(w[j - 15], 7) ^ rotr(w[j - 15], 18) ^ (w[j - 15] >>> 3);
            const s1 = rotr(w[j - 2], 17) ^ rotr(w[j - 2], 19) ^ (w[j - 2] >>> 10);
            w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
          }
          let [a, b, c, d, e, f, g, h] = H;
          for (let j = 0; j < 64; j++) {
            const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
            const ch = (e & f) ^ ((~e) & g);
            const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
            const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
            const maj = (a & b) ^ (a & c) ^ (b & c);
            const t2 = (S0 + maj) >>> 0;
            h = g; g = f; f = e; e = (d + t1) >>> 0;
            d = c; c = b; b = a; a = (t1 + t2) >>> 0;
          }
          H[0]=(H[0]+a)>>>0; H[1]=(H[1]+b)>>>0; H[2]=(H[2]+c)>>>0; H[3]=(H[3]+d)>>>0;
          H[4]=(H[4]+e)>>>0; H[5]=(H[5]+f)>>>0; H[6]=(H[6]+g)>>>0; H[7]=(H[7]+h)>>>0;
        }
        return H.map((v) => v.toString(16).padStart(8, '0')).join('');
      }

      function checkAdminCodeQuota(requestedCount) {
        if (isDev()) return { ok: true, remaining: Infinity };
        const uname = getUsername();
        const now = Date.now();
        const dayMs = 24 * 60 * 60 * 1000;
        let map = {};
        try { map = JSON.parse(localStorage.getItem(ADMIN_QUOTA_KEY) || '{}') || {}; } catch (_) { map = {}; }
        const list = Array.isArray(map[uname]) ? map[uname].filter((ts) => now - ts < dayMs) : [];
        const remaining = Math.max(0, ADMIN_MAX_CODES_24H - list.length);
        if (requestedCount > remaining) {
          return {
            ok: false,
            remaining,
            error: `Admin chỉ được tạo tối đa ${ADMIN_MAX_CODES_24H} mã trong 24 giờ (còn ${remaining}/${ADMIN_MAX_CODES_24H} lượt).`,
          };
        }
        return { ok: true, remaining };
      }

      function recordAdminCodeQuota(count) {
        if (isDev()) return;
        const uname = getUsername();
        const now = Date.now();
        const dayMs = 24 * 60 * 60 * 1000;
        let map = {};
        try { map = JSON.parse(localStorage.getItem(ADMIN_QUOTA_KEY) || '{}') || {}; } catch (_) { map = {}; }
        const list = Array.isArray(map[uname]) ? map[uname].filter((ts) => now - ts < dayMs) : [];
        for (let i = 0; i < count; i++) list.push(now);
        map[uname] = list;
        try { localStorage.setItem(ADMIN_QUOTA_KEY, JSON.stringify(map)); } catch (_) {}
      }

      function setFeedback(msg, isErr = false) {
        const el = document.getElementById('acc-feedback');
        if (!el) return;
        el.textContent = msg || '';
        el.classList.toggle('error', Boolean(isErr));
      }

      function updateLockChips() {
        const unlocked = isProOrAdmin();
        const targets = [
          document.getElementById('btn-mode-article'),
          document.getElementById('btn-mode-starred'),
          document.getElementById('btn-open-spoken'),
          document.getElementById('btn-open-duel'),
          document.getElementById('btn-rm-tab-2'),
          document.getElementById('btn-rm-tab-3'),
          document.querySelector('.hsk-toggle-btn[data-level="2"]'),
          document.querySelector('.hsk-toggle-btn[data-level="3"]'),
          document.getElementById('btn-song-sub-listen'),
          document.getElementById('btn-toggle-buddy'),
          document.getElementById('btn-open-grammar'),
          document.getElementById('btn-rm-stage-quiz'),
          document.getElementById('btn-rm-stage-srs'),
          document.getElementById('btn-starred-srs'),
          document.getElementById('btn-open-streak'),
          document.getElementById('btn-open-shop'),
        ];
        targets.forEach((btn) => {
          if (!btn) return;
          let chip = btn.querySelector('.pro-lock-chip');
          if (!unlocked) {
            if (!chip) {
              chip = document.createElement('span');
              chip.className = 'pro-lock-chip';
              chip.textContent = 'PRO';
              btn.appendChild(chip);
            }
          } else if (chip) {
            chip.remove();
          }
        });
        if (window.StudyBuddy && typeof window.StudyBuddy.syncAccess === 'function') {
          window.StudyBuddy.syncAccess();
        }
        if (typeof window.__moyunAuthRefresh === 'function') {
          window.__moyunAuthRefresh();
        }
      }

      function renderAccountUi() {
        const pill = document.getElementById('acc-tier-pill');
        const authBox = document.getElementById('acc-auth-box');
        const signedBox = document.getElementById('acc-signed-box');
        const userEl = document.getElementById('acc-signed-user');
        const cloudEl = document.getElementById('acc-cloud-status');
        const syncBtn = document.getElementById('btn-acc-sync-now');
        const adminPanel = document.getElementById('acc-admin-panel');
        const role = getRole();

        if (pill) {
          pill.className = `acc-tier-pill tier-${role}`;
          pill.textContent = role.toUpperCase();
        }

        if (session) {
          if (authBox) authBox.classList.add('hidden');
          if (signedBox) signedBox.classList.remove('hidden');
          if (userEl) userEl.textContent = `@${session.username}`;
          if (cloudEl) {
            cloudEl.textContent = isProOrAdmin()
              ? 'Cloud Sync đang bật · Tự động lưu tiến trình (PRO)'
              : 'Cloud Sync đang bật · Tự động lưu tiến trình (Free)';
            cloudEl.classList.add('synced');
          }
          const redeemFormEl = document.getElementById('acc-redeem-form');
          if (redeemFormEl) redeemFormEl.classList.toggle('hidden', isProOrAdmin());
          if (syncBtn) syncBtn.classList.toggle('hidden', false);
          if (adminPanel) adminPanel.classList.toggle('hidden', !isAdmin());
          if (window.MoyunV51 && window.MoyunV51.renderRankMoments) window.MoyunV51.renderRankMoments();
          const devTrigRow = document.getElementById('acc-dev-trigger-row');
          const devRedeemForm = document.getElementById('acc-dev-redeem-form');
          if (devTrigRow) devTrigRow.classList.toggle('hidden', isDev());
          if (devRedeemForm && isDev()) devRedeemForm.classList.add('hidden');
          const gen5Acc = document.getElementById('btn-admin-gen-5');
          if (gen5Acc) gen5Acc.classList.toggle('hidden', !isDev());
        } else {
          if (authBox) authBox.classList.remove('hidden');
          if (signedBox) signedBox.classList.add('hidden');
          if (adminPanel) adminPanel.classList.add('hidden');
          const devTrigRow = document.getElementById('acc-dev-trigger-row');
          const devRedeemForm = document.getElementById('acc-dev-redeem-form');
          if (devTrigRow) devTrigRow.classList.add('hidden');
          if (devRedeemForm) devRedeemForm.classList.add('hidden');
        }

        updateLockChips();
        const devActive = isDev();
        document.body.classList.toggle('has-dev-tab', devActive);
        const devTabBtn = document.getElementById('btn-mode-dev');
        if (devTabBtn) devTabBtn.classList.toggle('hidden', !devActive);
        const devPanelEl = document.getElementById('dev-panel');
        if (!devActive && devPanelEl) devPanelEl.classList.add('hidden');
        if (!devActive && document.body.getAttribute('data-mode') === 'dev' && window.__moyunBridge && window.__moyunBridge.setMode) {
          window.__moyunBridge.setMode('song');
        }
        if (window.__moyunBridge && window.__moyunBridge.syncNameLockUi) {
          window.__moyunBridge.syncNameLockUi();
        }
        if (window.MoyunAdminCloudMp3) window.MoyunAdminCloudMp3.syncVisibility();
        if (window.MoyunListenMode) window.MoyunListenMode.refreshQuickTracks();
        if (window.__moyunBridge && window.__moyunBridge.enforceAccessLocks) {
          window.__moyunBridge.enforceAccessLocks(isProOrAdmin());
        }
        if (window.__moyunBridge && window.__moyunBridge.refreshProfileAndLeaderboard) {
          window.__moyunBridge.refreshProfileAndLeaderboard();
        }
      }

      function openUpgradeModal(featureName) {
        const modal = document.getElementById('pro-upgrade-modal');
        const reason = document.getElementById('pro-locked-reason');
        if (reason) {
          reason.textContent = featureName
            ? `"${featureName}" cần tài khoản PRO để sử dụng.`
            : 'Tính năng này cần tài khoản PRO để sử dụng.';
        }
        if (modal) {
          modal.classList.add('open');
          modal.setAttribute('aria-hidden', 'false');
        }
      }

      function closeUpgradeModal() {
        const modal = document.getElementById('pro-upgrade-modal');
        if (modal) {
          modal.classList.remove('open');
          modal.setAttribute('aria-hidden', 'true');
        }
      }

      async function callRpc(fnName, params) {
        const sb = window.__moyunBridge ? window.__moyunBridge.getSupabaseClient() : null;
        if (!sb) return { ok: false, error: 'Chưa kết nối được máy chủ Supabase.' };
        try {
          const { data, error } = await sb.rpc(fnName, params);
          if (error) {
            return { ok: false, error: error.message || 'Lỗi máy chủ Supabase.' };
          }
          return data || { ok: false, error: 'Phản hồi trống.' };
        } catch (err) {
          return { ok: false, error: 'Không thể kết nối mạng.' };
        }
      }

      async function saveCloudNow(silent = true) {
        if (syncTimer) {
          clearTimeout(syncTimer);
          syncTimer = null;
        }
        if (!session || !window.__moyunBridge) return false;
        const snap = window.__moyunBridge.getLocalSnapshot();
        const res = await callRpc('moyun_save_progress', {
          p_username: session.username,
          p_token: session.token,
          p_progress: snap,
          p_display_name: snap.userProfile.name || session.display_name,
        });
        const cloudEl = document.getElementById('acc-cloud-status');
        if (res && res.ok) {
          if (cloudEl) {
            cloudEl.textContent = 'Đã đồng bộ Cloud lúc ' + new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
            cloudEl.classList.add('synced');
          }
          if (!silent) setFeedback('Đã đồng bộ tiến trình lên Cloud thành công!');
          return true;
        }
        if (res && res.invalid_session) {
          handleSessionKicked();
          return false;
        }
        if (!silent) setFeedback(res.error || 'Chưa đồng bộ được Cloud.', true);
        return false;
      }

      function handleSessionKicked() {
        if (!session) return;
        toggleChangePwForm(false);
        saveSession(null);
        if (window.__moyunBridge && window.__moyunBridge.resetLocalUserData) {
          window.__moyunBridge.resetLocalUserData();
        }
        const curMode = document.body.getAttribute('data-mode');
        if ((curMode === 'starred' || curMode === 'dev') && window.__moyunBridge && window.__moyunBridge.setMode) {
          window.__moyunBridge.setMode('song');
        }
        renderAccountUi();
        const msg = 'Tài khoản đã đăng nhập ở thiết bị khác — đã tự động đăng xuất và đặt lại dữ liệu tạm.';
        setFeedback(msg, true);
        const toastEl = document.getElementById('tts-toast');
        if (toastEl) {
          toastEl.textContent = msg;
          toastEl.classList.add('show');
          clearTimeout(window.__moyunKickToastTimer);
          window.__moyunKickToastTimer = setTimeout(() => toastEl.classList.remove('show'), 4500);
        }
      }

      function scheduleCloudSync() {
        if (!session) return;
        clearTimeout(syncTimer);
        syncTimer = setTimeout(() => {
          syncTimer = null;
          saveCloudNow(true);
        }, 2200);
      }

      // Flush pending Cloud sync if user switches tab / closes app before the 2.2s debounce fires
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && session && syncTimer) {
          saveCloudNow(true);
        }
      });

      function resolveCloudSc(res) {
        if (!res) return null;
        const rawSnap =
          res.progress_json && res.progress_json.userProfile && res.progress_json.userProfile.socialCredits != null
            ? Number(res.progress_json.userProfile.socialCredits)
            : NaN;
        const rawCol = res.social_credits != null ? Number(res.social_credits) : NaN;
        const hasSnap = !Number.isNaN(rawSnap);
        const hasCol = !Number.isNaN(rawCol);
        if (hasSnap) {
          const snapVal = Math.max(0, Math.floor(rawSnap));
          if (snapVal === 0 && hasCol && rawCol > 0) return Math.max(0, Math.floor(rawCol));
          return snapVal;
        }
        if (hasCol) return Math.max(0, Math.floor(rawCol));
        return null;
      }

      async function restoreSessionFromCloud() {
        session = loadSession();
        renderAccountUi();
        if (!session) return;

        const res = await callRpc('moyun_session_info', {
          p_username: session.username,
          p_token: session.token,
        });
        if (res && res.ok) {
          saveSession({
            username: res.username,
            display_name: res.display_name || session.display_name,
            role: normalizeRole(res.role, res.username || session.username, res.progress_json),
            token: session.token,
            last_name_change_at: res.last_name_change_at || null,
          });
          if (isDev() && !(res.progress_json && res.progress_json.isDevOwner)) {
            saveCloudNow(true);
          }
          if (window.__moyunBridge && window.__moyunBridge.setLocalLastNameChange) {
            window.__moyunBridge.setLocalLastNameChange(res.last_name_change_at || null);
          }
          if (res.progress_json && window.__moyunBridge) {
            window.__moyunBridge.applyCloudSnapshot(res.progress_json);
          }
          const cloudSc = resolveCloudSc(res);
          if (cloudSc !== null && window.__moyunBridge && window.__moyunBridge.setSocialCreditsSilent) {
            window.__moyunBridge.setSocialCreditsSilent(cloudSc);
          }
          renderAccountUi();
          if (isAdmin()) loadAdminCodes();
        } else if (res && res.invalid_session) {
          handleSessionKicked();
        }
      }

      async function handleAuthSubmit(ev) {
        ev.preventDefault();
        const uEl = document.getElementById('acc-username');
        const pEl = document.getElementById('acc-password');
        const btn = document.getElementById('btn-acc-submit');
        const username = String(uEl ? uEl.value : '').trim().toLowerCase();
        const password = String(pEl ? pEl.value : '');

        if (!/^[a-z0-9_.-]{3,24}$/.test(username)) {
          setFeedback('Tên đăng nhập gồm 3–24 ký tự không dấu (chữ, số, _ . -).', true);
          return;
        }
        if (password.length < 4) {
          setFeedback('Mật khẩu cần ít nhất 4 ký tự.', true);
          return;
        }

        if (btn) btn.disabled = true;
        setFeedback(authMode === 'register' ? 'Đang tạo tài khoản…' : 'Đang đăng nhập…');

        const rpcName = authMode === 'register' ? 'moyun_register' : 'moyun_login';
        const payload =
          authMode === 'register'
            ? { p_username: username, p_password: password, p_display_name: username }
            : { p_username: username, p_password: password };

        const res = await callRpc(rpcName, payload);
        if (btn) btn.disabled = false;

        if (!res || !res.ok) {
          setFeedback((res && res.error) || 'Thao tác thất bại. Kiểm tra lại thông tin.', true);
          return;
        }

        saveSession({
          username: res.username,
          display_name: res.display_name || username,
          role: normalizeRole(res.role, res.username, res.progress_json),
          token: res.session_token,
          last_name_change_at: res.last_name_change_at || null,
        });
        if (window.__moyunBridge && window.__moyunBridge.setLocalLastNameChange) {
          window.__moyunBridge.setLocalLastNameChange(res.last_name_change_at || null);
        }

        if (pEl) pEl.value = '';
        if (window.__moyunBridge && window.__moyunBridge.replaceWithCloudSnapshot) {
          const cloudSnap = authMode === 'login' ? res.progress_json || {} : {};
          window.__moyunBridge.replaceWithCloudSnapshot(cloudSnap, res.display_name || res.username);
        }
        if (authMode === 'login') {
          const loginCloudSc = resolveCloudSc(res);
          if (loginCloudSc !== null && window.__moyunBridge && window.__moyunBridge.setSocialCreditsSilent) {
            window.__moyunBridge.setSocialCreditsSilent(loginCloudSc);
          }
        }
        renderAccountUi();
        setFeedback(
          authMode === 'register'
            ? `Tạo tài khoản @${res.username} thành công! Bạn có thể nhập mã kích hoạt bên dưới.`
            : `Chào mừng @${res.username} quay lại!`
        );
        if (isAdmin()) loadAdminCodes();
        if (authMode === 'login') {
          const dispName = (window.__moyunBridge && window.__moyunBridge.state && window.__moyunBridge.state.userProfile && window.__moyunBridge.state.userProfile.name)
            || res.display_name || res.username;
          if (isDev() && typeof window.playDevLoginIntro === 'function') {
            window.playDevLoginIntro(dispName);
          } else if (getRole() === 'admin' && typeof window.playAdminLoginIntro === 'function') {
            window.playAdminLoginIntro(dispName);
          }
        }
      }

      async function handleRedeemSubmit(ev) {
        ev.preventDefault();
        if (!session) {
          setFeedback('Hãy đăng nhập hoặc đăng ký tài khoản trước khi nhập mã.', true);
          return;
        }
        const input = document.getElementById('acc-code-input');
        const btn = document.getElementById('btn-acc-redeem');
        const code = String(input ? input.value : '').trim().toUpperCase();
        if (!code) {
          setFeedback('Vui lòng nhập mã kích hoạt.', true);
          return;
        }

        if (code === 'MOYUN-TEST-PRO') {
          if (btn) btn.disabled = true;
          setFeedback('Đang kiểm tra mã Test Account duy nhất trên máy chủ…');
          const res = await callRpc('moyun_redeem_test_code', {
            p_username: session.username,
            p_token: session.token,
            p_code: code,
          });
          if (!res || !res.ok) {
            if (btn) btn.disabled = false;
            setFeedback((res && res.error) || 'Mã MOYUN-TEST-PRO đã được dùng hoặc chưa cài hàm moyun_redeem_test_code trên Supabase.', true);
            return;
          }
          const nextRole = isAdmin() ? getRole() : 'pro';
          saveSession({ ...session, role: nextRole });
          if (window.__moyunBridge && window.__moyunBridge.state && window.__moyunBridge.state.userProfile) {
            window.__moyunBridge.state.userProfile.isTestAccount = true;
            if (window.__moyunBridge.setSocialCreditsSilent) {
              window.__moyunBridge.setSocialCreditsSilent(99999);
            } else {
              window.__moyunBridge.state.userProfile.socialCredits = 99999;
            }
          }
          try {
            const rawSh = localStorage.getItem('moyun_shop_v1');
            const sh = rawSh ? JSON.parse(rawSh) : { coins: 0, owned: ['ink_default', 'brush_normal', 'burst_default'], equipped: { ink: 'ink_default', brush: 'brush_normal', burst: 'burst_default', frame: null } };
            sh.coins = 9999;
            sh.updatedAt = Date.now();
            localStorage.setItem('moyun_shop_v1', JSON.stringify(sh));
          } catch (_) {}
          if (window.MoyunBatch2 && window.MoyunBatch2.syncAllUi) window.MoyunBatch2.syncAllUi();
          if (input) input.value = '';
          renderAccountUi();
          await saveCloudNow(true);
          if (window.ProfileFrameEngine && window.ProfileFrameEngine.syncOwnProfileUi) {
            window.ProfileFrameEngine.syncOwnProfileUi();
          }
          if (btn) btn.disabled = false;
          setFeedback('Đã kích hoạt Test Account duy nhất (PRO · Full HSK 1–3 · 9.999 Xu · 99.999 SC · BXH Riêng)!');
          return;
        }

        if (btn) btn.disabled = true;
        setFeedback('Đang kiểm tra mã kích hoạt…');

        const res = await callRpc('moyun_redeem_code', {
          p_username: session.username,
          p_token: session.token,
          p_code: code,
        });

        if (btn) btn.disabled = false;

        if (!res || !res.ok) {
          setFeedback((res && res.error) || 'Mã không hợp lệ hoặc đã được sử dụng.', true);
          return;
        }

        saveSession({
          ...session,
          role: res.role === 'admin' ? 'admin' : 'pro',
        });
        if (input) input.value = '';
        renderAccountUi();
        await saveCloudNow(true);
        setFeedback(
          session.role === 'admin'
            ? 'Kích hoạt quyền ADMIN thành công! Đã mở khóa toàn bộ tính năng & Kho mã.'
            : 'Kích hoạt PRO thành công! Đã mở khóa toàn bộ tính năng & Cloud Sync.'
        );
        if (isAdmin()) loadAdminCodes();
      }

      async function loadAdminCodes() {
        if (!session || !isAdmin()) return;
        const listEl = document.getElementById('acc-admin-code-list');
        if (!listEl) return;
        listEl.innerHTML = '<div class="admin-code-meta">Đang tải kho mã…</div>';

        const res = await callRpc('moyun_admin_list_codes', {
          p_username: session.username,
          p_token: session.token,
        });

        if (!res || !res.ok || !Array.isArray(res.codes)) {
          listEl.innerHTML = `<div class="admin-code-meta" style="color:var(--cinnabar);">${(res && res.error) || 'Không tải được kho mã.'}</div>`;
          return;
        }

        if (res.codes.length === 0) {
          listEl.innerHTML = '<div class="admin-code-meta">Chưa có mã nào. Bấm "+ Tạo 5 mã" để tạo mã bán!</div>';
          return;
        }

        listEl.innerHTML = res.codes
          .map((c) => {
            const used = Boolean(c.used_by);
            const tag = c.role === 'admin' ? '<span class="role-badge role-admin role-sm">ADMIN</span>' : '';
            return (
              `<div class="admin-code-row${used ? ' is-used' : ''}">` +
                `<span>${tag}${c.code}</span>` +
                (used
                  ? `<span class="admin-code-meta">Đã dùng: @${c.used_by}</span>`
                  : `<button type="button" class="btn btn-secondary acc-mini-btn" data-copy-code="${c.code}">Copy</button>`) +
              `</div>`
            );
          })
          .join('');
      }

      async function generateAdminCodes(count) {
        if (!session || !isAdmin()) return;
        const qCheck = checkAdminCodeQuota(count);
        if (!qCheck.ok) {
          setFeedback(qCheck.error, true);
          return;
        }
        setFeedback(`Đang tạo ${count} mã PRO mới…`);
        const res = await callRpc('moyun_admin_generate_codes', {
          p_username: session.username,
          p_token: session.token,
          p_count: count,
        });
        if (res && res.ok) {
          recordAdminCodeQuota(count);
          setFeedback(`Đã tạo xong ${count} mã PRO mới!`);
          loadAdminCodes();
        } else {
          setFeedback((res && res.error) || 'Không tạo được mã.', true);
        }
      }

      async function handleDevSecretRedeem(ev) {
        ev.preventDefault();
        if (!session) {
          setFeedback('Hãy đăng nhập trước khi xác thực Developer.', true);
          return;
        }
        if (isDev()) {
          setFeedback('Tài khoản của bạn đã có quyền DEV.');
          return;
        }
        const inp = document.getElementById('acc-dev-code-input');
        if (inp) inp.value = '';
        const devForm = document.getElementById('acc-dev-redeem-form');
        if (devForm) devForm.classList.add('hidden');
        setFeedback('Quyền DEV chỉ được cấp trực tiếp từ máy chủ Supabase (không xác thực mã bí mật phía trình duyệt).', true);
      }

      function toggleChangePwForm(show) {
        const form = document.getElementById('acc-changepw-form');
        const stage = document.getElementById('profile-panes-stage');
        const paneAcc = document.getElementById('profile-pane-account');
        const oldEl = document.getElementById('acc-old-password');
        const newEl = document.getElementById('acc-new-password');
        const cfmEl = document.getElementById('acc-confirm-password');
        if (!form) return;
        const willOpen = typeof show === 'boolean' ? show : form.classList.contains('hidden');
        const canAnimStage = Boolean(stage && paneAcc && !paneAcc.classList.contains('hidden'));
        const fromH = canAnimStage ? Math.ceil(stage.getBoundingClientRect().height) : 0;

        if (canAnimStage) {
          stage.style.transition = 'none';
          stage.style.height = fromH + 'px';
        }

        form.classList.toggle('hidden', !willOpen);
        if (!willOpen) {
          if (oldEl) oldEl.value = '';
          if (newEl) newEl.value = '';
          if (cfmEl) cfmEl.value = '';
        } else if (oldEl) {
          setTimeout(() => oldEl.focus(), 80);
        }

        if (canAnimStage) {
          const toH = Math.ceil(paneAcc.getBoundingClientRect().height);
          void stage.offsetHeight;
          stage.style.transition = '';
          requestAnimationFrame(() => {
            stage.style.height = toH + 'px';
          });
          setTimeout(() => {
            if (stage.style.height === toH + 'px') stage.style.height = '';
          }, 400);
        }
      }

      async function handleChangePasswordSubmit(ev) {
        ev.preventDefault();
        if (!session) {
          setFeedback('Hãy đăng nhập trước khi đổi mật khẩu.', true);
          return;
        }
        const oldEl = document.getElementById('acc-old-password');
        const newEl = document.getElementById('acc-new-password');
        const cfmEl = document.getElementById('acc-confirm-password');
        const btn = document.getElementById('btn-acc-save-pw');

        const oldPassword = String(oldEl ? oldEl.value : '');
        const newPassword = String(newEl ? newEl.value : '');
        const confirmPassword = String(cfmEl ? cfmEl.value : '');

        if (!oldPassword) {
          setFeedback('Hãy nhập mật khẩu hiện tại.', true);
          return;
        }
        if (newPassword.length < 4) {
          setFeedback('Mật khẩu mới cần ít nhất 4 ký tự.', true);
          return;
        }
        if (newPassword !== confirmPassword) {
          setFeedback('Mật khẩu nhập lại chưa khớp.', true);
          return;
        }
        if (newPassword === oldPassword) {
          setFeedback('Mật khẩu mới phải khác mật khẩu hiện tại.', true);
          return;
        }

        if (btn) btn.disabled = true;
        setFeedback('Đang cập nhật mật khẩu…');

        const res = await callRpc('moyun_change_password', {
          p_username: session.username,
          p_token: session.token,
          p_old_password: oldPassword,
          p_new_password: newPassword,
        });

        if (btn) btn.disabled = false;

        if (!res || !res.ok) {
          const errMsg = String((res && res.error) || '');
          if (/moyun_change_password|could not find the function/i.test(errMsg)) {
            setFeedback('Chưa cài hàm moyun_change_password trên Supabase SQL Editor.', true);
          } else {
            setFeedback(errMsg || 'Đổi mật khẩu thất bại. Kiểm tra lại mật khẩu cũ.', true);
          }
          return;
        }

        if (res.session_token) {
          saveSession({
            username: session.username,
            display_name: session.display_name,
            role: session.role,
            token: res.session_token,
          });
        }
        toggleChangePwForm(false);
        setFeedback('Đã đổi mật khẩu thành công!');
      }

      function bindUi() {
        const tabLogin = document.getElementById('btn-acc-tab-login');
        const tabReg = document.getElementById('btn-acc-tab-reg');
        const submitBtn = document.getElementById('btn-acc-submit');
        const setAuthTab = (m) => {
          authMode = m === 'register' ? 'register' : 'login';
          if (tabLogin) tabLogin.classList.toggle('active', authMode === 'login');
          if (tabReg) tabReg.classList.toggle('active', authMode === 'register');
          if (submitBtn) submitBtn.textContent = authMode === 'register' ? 'Tạo tài khoản miễn phí' : 'Đăng nhập tài khoản';
          setFeedback('');
        };
        if (tabLogin) tabLogin.addEventListener('click', () => setAuthTab('login'));
        if (tabReg) tabReg.addEventListener('click', () => setAuthTab('register'));

        const authForm = document.getElementById('acc-auth-form');
        if (authForm) authForm.addEventListener('submit', handleAuthSubmit);

        const redeemForm = document.getElementById('acc-redeem-form');
        if (redeemForm) redeemForm.addEventListener('submit', handleRedeemSubmit);

        const togglePwBtn = document.getElementById('btn-acc-toggle-pw');
        const cancelPwBtn = document.getElementById('btn-acc-cancel-pw');
        const changePwForm = document.getElementById('acc-changepw-form');
        if (togglePwBtn) togglePwBtn.addEventListener('click', () => toggleChangePwForm());
        if (cancelPwBtn) cancelPwBtn.addEventListener('click', () => toggleChangePwForm(false));
        if (changePwForm) changePwForm.addEventListener('submit', handleChangePasswordSubmit);

        const logoutBtn = document.getElementById('btn-acc-logout');
        if (logoutBtn) {
          logoutBtn.addEventListener('click', async () => {
            if (session && syncTimer) {
              await saveCloudNow(true);
            }
            toggleChangePwForm(false);
            saveSession(null);
            if (window.__moyunBridge && window.__moyunBridge.resetLocalUserData) {
              window.__moyunBridge.resetLocalUserData();
            }
            renderAccountUi();
            setFeedback('Đã đăng xuất và đặt lại dữ liệu tạm về 0.');
          });
        }

        const syncNowBtn = document.getElementById('btn-acc-sync-now');
        if (syncNowBtn) syncNowBtn.addEventListener('click', () => saveCloudNow(false));

        const gen1 = document.getElementById('btn-admin-gen-1');
        const gen5 = document.getElementById('btn-admin-gen-5');
        const refBtn = document.getElementById('btn-admin-refresh');
        if (gen1) gen1.addEventListener('click', () => generateAdminCodes(1));
        if (gen5) gen5.addEventListener('click', () => generateAdminCodes(5));
        if (refBtn) refBtn.addEventListener('click', loadAdminCodes);

        const devToggleBtn = document.getElementById('btn-acc-dev-toggle');
        const devRedeemForm = document.getElementById('acc-dev-redeem-form');
        if (devToggleBtn && devRedeemForm) {
          devToggleBtn.addEventListener('click', () => {
            devRedeemForm.classList.toggle('hidden');
            if (!devRedeemForm.classList.contains('hidden')) {
              const di = document.getElementById('acc-dev-code-input');
              if (di) di.focus();
            }
          });
        }
        if (devRedeemForm) {
          devRedeemForm.addEventListener('submit', handleDevSecretRedeem);
        }

        const codeList = document.getElementById('acc-admin-code-list');
        if (codeList) {
          codeList.addEventListener('click', (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('[data-copy-code]') : null;
            if (!btn) return;
            const code = btn.getAttribute('data-copy-code');
            if (navigator.clipboard && code) {
              navigator.clipboard.writeText(code).then(() => {
                btn.textContent = 'Đã chép';
                setTimeout(() => { btn.textContent = 'Copy'; }, 1200);
              }).catch(() => {});
            }
          });
        }

        const proClose = document.getElementById('btn-pro-modal-close');
        const proModal = document.getElementById('pro-upgrade-modal');
        const proGo = document.getElementById('btn-pro-go-activate');
        if (proClose) proClose.addEventListener('click', closeUpgradeModal);
        if (proModal) {
          proModal.addEventListener('click', (e) => {
            if (e.target === proModal) closeUpgradeModal();
          });
        }
        if (proGo) {
          proGo.addEventListener('click', () => {
            closeUpgradeModal();
            const openProfileBtn = document.getElementById('btn-open-profile');
            if (openProfileBtn) openProfileBtn.click();
            setTimeout(() => {
              const targetInput = session
                ? document.getElementById('acc-code-input')
                : document.getElementById('acc-username');
              if (targetInput) targetInput.focus();
            }, 220);
          });
        }
      }

      async function updateDisplayNameCloud(newDisplayName) {
        if (!session) return { ok: false, error: 'Chưa đăng nhập.' };
        const res = await callRpc('moyun_update_display_name', {
          p_username: session.username,
          p_token: session.token,
          p_display_name: newDisplayName,
        });
        if (res && res.ok) {
          saveSession({
            ...session,
            display_name: newDisplayName,
            last_name_change_at: res.last_name_change_at || new Date().toISOString(),
          });
        } else if (res && res.last_name_change_at) {
          saveSession({
            ...session,
            last_name_change_at: res.last_name_change_at,
          });
        }
        return res;
      }

      window.MoyunAccount = {
        getRole,
        getUsername,
        getSession: () => (session ? { ...session } : null),
        getLastNameChangeAt: () => (session && session.last_name_change_at ? session.last_name_change_at : null),
        clearLocalNameLock: () => {
          if (session) {
            saveSession({ ...session, last_name_change_at: null });
          }
          if (window.__moyunBridge && window.__moyunBridge.setLocalLastNameChange) {
            window.__moyunBridge.setLocalLastNameChange(null);
          }
          if (window.__moyunBridge && window.__moyunBridge.syncNameLockUi) {
            window.__moyunBridge.syncNameLockUi();
          }
        },
        callRpc,
        updateDisplayNameCloud,
        isProOrAdmin,
        isAdmin,
        isDev,
        checkAdminCodeQuota,
        recordAdminCodeQuota,
        renderRoleBadge,
        openUpgradeModal,
        closeUpgradeModal,
        scheduleCloudSync,
        saveCloudNow,
      };

      // Live session & role sync (catches ADMIN downgrade/upgrade/delete/pw-reset without logout or reload)
      let sessionCheckInFlight = false;
      let lastSessionCheckAt = 0;

      async function syncSessionStatusLive(force = false) {
        if (!session || sessionCheckInFlight) return;
        const now = Date.now();
        if (!force && now - lastSessionCheckAt < 5000) return;
        sessionCheckInFlight = true;
        lastSessionCheckAt = now;
        try {
          const prevRole = getRole();
          const prevLock = session.last_name_change_at || null;
          const res = await callRpc('moyun_session_info', {
            p_username: session.username,
            p_token: session.token,
          });
          if (res && res.ok) {
            const nextRole = normalizeRole(res.role, res.username, res.progress_json);
            const nextLock = res.last_name_change_at || null;
            const roleChanged = nextRole !== prevRole;
            const lockChanged = nextLock !== prevLock;
            saveSession({
              username: res.username,
              display_name: res.display_name || session.display_name,
              role: nextRole,
              token: session.token,
              last_name_change_at: nextLock,
            });
            if (lockChanged && window.__moyunBridge && window.__moyunBridge.setLocalLastNameChange) {
              window.__moyunBridge.setLocalLastNameChange(nextLock);
            }
            const cloudSc = resolveCloudSc(res);
            const localSc =
              window.__moyunBridge && window.__moyunBridge.state && window.__moyunBridge.state.userProfile
                ? Math.max(0, Math.floor(Number(window.__moyunBridge.state.userProfile.socialCredits) || 0))
                : null;
            const scChanged = cloudSc !== null && localSc !== null && cloudSc !== localSc;
            if (scChanged && window.__moyunBridge && window.__moyunBridge.setSocialCreditsSilent) {
              window.__moyunBridge.setSocialCreditsSilent(cloudSc);
            }
            let coinsChanged = false;
            try {
              const cloudShop = res.progress_json && (res.progress_json.shopData || res.progress_json.shop);
              if (cloudShop && cloudShop.coins != null) {
                const rawLoc = localStorage.getItem('moyun_shop_v1');
                const locSh = rawLoc ? JSON.parse(rawLoc) : { coins: 0, owned: ['ink_default', 'brush_normal', 'burst_default'], equipped: { ink: 'ink_default', brush: 'brush_normal', burst: 'burst_default', frame: null }, updatedAt: 0, adminCoinsAt: 0 };
                const cloudTs = Number(cloudShop.updatedAt) || 0;
                const locTs = Number(locSh.updatedAt) || 0;
                const cloudAdminAt = Number(cloudShop.adminCoinsAt) || 0;
                const locAdminAt = Number(locSh.adminCoinsAt) || 0;
                const nextCoins = Math.max(0, Math.floor(Number(cloudShop.coins) || 0));
                const curCoins = Math.max(0, Math.floor(Number(locSh.coins) || 0));
                const recentlyEditedLocally = locTs > 0 && Math.abs(Date.now() - locTs) < 5000;
                const shouldSyncCoins =
                  nextCoins !== curCoins &&
                  (cloudAdminAt > locAdminAt || cloudTs > locTs || !recentlyEditedLocally);
                if (shouldSyncCoins) {
                  locSh.coins = nextCoins;
                  locSh.updatedAt = Math.max(Date.now(), cloudTs);
                  if (cloudAdminAt > locAdminAt) locSh.adminCoinsAt = cloudAdminAt;
                  localStorage.setItem('moyun_shop_v1', JSON.stringify(locSh));
                  coinsChanged = true;
                  if (window.MoyunBatch2 && window.MoyunBatch2.syncAllUi) window.MoyunBatch2.syncAllUi();
                  if (typeof window.__moyunShopSync === 'function') window.__moyunShopSync();
                } else if (cloudAdminAt > locAdminAt) {
                  locSh.adminCoinsAt = cloudAdminAt;
                  localStorage.setItem('moyun_shop_v1', JSON.stringify(locSh));
                }
              }
            } catch (_) {}
            if (roleChanged || lockChanged || scChanged || coinsChanged) {
              renderAccountUi();
              if (roleChanged && nextRole === 'free') {
                // If downgraded while inside a PRO-only mode, return safely to Song mode
                const curMode = document.body.getAttribute('data-mode');
                if ((curMode === 'starred' || curMode === 'dev') && window.__moyunBridge && window.__moyunBridge.setMode) {
                  window.__moyunBridge.setMode('song');
                }
              }
            }
          } else if (res && res.invalid_session) {
            handleSessionKicked();
          }
        } catch (_) {
          // Silent ignore on transient network hiccup
        } finally {
          sessionCheckInFlight = false;
        }
      }

      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          syncSessionStatusLive(true);
        }
      });
      window.addEventListener('focus', () => {
        syncSessionStatusLive(false);
      });
      if (session) startSessionHeartbeat();

      bindUi();
      restoreSessionFromCloud();
    })();

    (() => {
      'use strict';

      const ADMIN_CLOUD_KEY = 'moyun_admin_cloud_mp3_v1';
      const ADMIN_BUCKET = 'admin-music';
      const LRCLIB_URL = 'https://lrclib.net/api/search';
      const GTX_URL = 'https://translate.googleapis.com/translate_a/single';

      const safeGet = (k, fb) => {
        try {
          const r = localStorage.getItem(k);
          return r ? JSON.parse(r) : fb;
        } catch (_) {
          return fb;
        }
      };

      const safeSet = (k, v) => {
        try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {}
      };

      const esc = (s) =>
        String(s || '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replaceAll('"', '&quot;');

      const fmtTime = (sec) => {
        if (!Number.isFinite(sec) || sec < 0) return '0:00';
        const m = Math.floor(sec / 60);
        const s = Math.floor(sec % 60);
        return `${m}:${String(s).padStart(2, '0')}`;
      };

      const getSb = () => {
        if (window.__moyunBridge && typeof window.__moyunBridge.getSupabaseClient === 'function') {
          return window.__moyunBridge.getSupabaseClient();
        }
        return null;
      };

      // ============================================================
      // PART A: HIDDEN ADMIN-ONLY CLOUD MP3 STORAGE (Supabase Storage)
      // ============================================================
      const AdminCloudMp3 = (() => {
        const box = document.getElementById('admin-cloud-mp3-box');
        const fileIn = document.getElementById('admin-cloud-mp3-input');
        const btnUpload = document.getElementById('btn-admin-upload-mp3');
        const btnRefresh = document.getElementById('btn-admin-refresh-mp3');
        const statusEl = document.getElementById('admin-cloud-mp3-status');
        const listEl = document.getElementById('admin-cloud-mp3-list');

        let tracks = safeGet(ADMIN_CLOUD_KEY, []);
        if (!Array.isArray(tracks)) tracks = [];

        function setStatus(msg, cls = '') {
          if (!statusEl) return;
          statusEl.textContent = msg;
          statusEl.className = 'admin-cloud-status' + (cls ? ' ' + cls : '');
        }

        function isAdminNow() {
          return Boolean(window.MoyunAccount && window.MoyunAccount.isAdmin());
        }

        function getOwnerPrefix() {
          const u = window.MoyunAccount && window.MoyunAccount.getUsername ? window.MoyunAccount.getUsername() : '';
          return (u || 'admin').toLowerCase().replace(/[^a-z0-9_-]/g, '');
        }

        function persistAndSync() {
          safeSet(ADMIN_CLOUD_KEY, tracks);
          if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
            window.MoyunAccount.scheduleCloudSync();
          }
          if (window.MoyunListenMode) window.MoyunListenMode.refreshQuickTracks();
        }

        function render() {
          tracks = safeGet(ADMIN_CLOUD_KEY, []);
          if (!Array.isArray(tracks)) tracks = [];
          if (!listEl) return;
          listEl.innerHTML = '';
          if (tracks.length === 0) {
            listEl.innerHTML = '<div style="font-size:0.75rem;color:var(--ink-soft);padding:3px 2px;">Chưa có file MP3 nào trên Cloud.</div>';
            return;
          }
          tracks.forEach((tr, idx) => {
            const row = document.createElement('div');
            row.className = 'admin-cloud-row';
            row.innerHTML =
              `<span class="admin-cloud-name" title="${esc(tr.name)}">☁ ${esc(tr.name)}</span>` +
              `<button type="button" class="playlist-del-btn" data-cloud-del="${idx}" title="Xóa khỏi Cloud">×</button>`;
            row.addEventListener('click', (e) => {
              if (e.target && e.target.closest && e.target.closest('[data-cloud-del]')) return;
              if (window.__moyunBridge && window.__moyunBridge.addExternalTrackAndPlay) {
                window.__moyunBridge.addExternalTrackAndPlay(tr.name, tr.url, true);
              }
              if (window.MoyunListenMode) {
                window.MoyunListenMode.attachTrackMeta(tr.name, tr.url);
              }
              setStatus(`Đang phát từ Cloud: ${tr.name}`, 'ok');
            });
            const delBtn = row.querySelector('[data-cloud-del]');
            if (delBtn) {
              delBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                await deleteTrack(idx);
              });
            }
            listEl.appendChild(row);
          });
        }

        async function refreshFromBucket() {
          if (!isAdminNow()) return;
          const sb = getSb();
          if (!sb) {
            setStatus('Chưa kết nối được Supabase.', 'err');
            return;
          }
          const prefix = getOwnerPrefix();
          setStatus('Đang kiểm tra kho nhạc Cloud…');
          try {
            const { data, error } = await sb.storage.from(ADMIN_BUCKET).list(prefix, { limit: 50, sortBy: { column: 'created_at', order: 'desc' } });
            if (error) {
              setStatus(`Chưa tạo bucket "${ADMIN_BUCKET}" trên Supabase hoặc thiếu quyền Storage.`, 'err');
              return;
            }
            const existingByPath = new Map(tracks.map((t) => [t.path, t]));
            const merged = [];
            (data || []).forEach((item) => {
              if (!item || !item.name || item.name.startsWith('.')) return;
              const fullPath = `${prefix}/${item.name}`;
              const pub = sb.storage.from(ADMIN_BUCKET).getPublicUrl(fullPath);
              const url = pub && pub.data ? pub.data.publicUrl : '';
              if (!url) return;
              const old = existingByPath.get(fullPath);
              const cleanName = old ? old.name : item.name.replace(/^\d+_/, '').replace(/\.[^.]+$/, '');
              merged.push({
                id: old ? old.id : fullPath,
                name: cleanName,
                path: fullPath,
                url,
              });
            });
            tracks = merged;
            persistAndSync();
            render();
            setStatus(`Đã đồng bộ ${tracks.length} bài nhạc trên Cloud.`, 'ok');
          } catch (_) {
            setStatus('Không thể kết nối Supabase Storage.', 'err');
          }
        }

        async function uploadFiles(fileList) {
          if (!isAdminNow()) return;
          const files = Array.from(fileList || []);
          if (files.length === 0) return;
          const sb = getSb();
          if (!sb) {
            setStatus('Chưa kết nối được Supabase.', 'err');
            return;
          }
          const prefix = getOwnerPrefix();
          if (btnUpload) btnUpload.disabled = true;
          let okCount = 0;

          for (const f of files) {
            if (f.size > 25 * 1024 * 1024) {
              setStatus(`File "${f.name}" vượt quá 25MB, hãy chọn file nhẹ hơn.`, 'err');
              continue;
            }
            const origBase = f.name.replace(/\.[^.]+$/, '');
            const ext = (f.name.match(/\.[^.]+$/) || ['.mp3'])[0].toLowerCase();
            const safeSlug = origBase
              .normalize('NFD')
              .replace(/[\u0300-\u036f]/g, '')
              .replace(/[^a-zA-Z0-9_-]+/g, '_')
              .replace(/^_+|_+$/g, '')
              .slice(0, 48) || 'track';
            const storagePath = `${prefix}/${Date.now()}_${safeSlug}${ext}`;
            setStatus(`Đang tải "${origBase}" lên Cloud…`);
            try {
              const { error } = await sb.storage.from(ADMIN_BUCKET).upload(storagePath, f, {
                cacheControl: '31536000',
                upsert: false,
                contentType: f.type || 'audio/mpeg',
              });
              if (error) {
                setStatus(`Lỗi tải "${origBase}": ${error.message || 'Kiểm tra lại bucket admin-music'}`, 'err');
                continue;
              }
              const pub = sb.storage.from(ADMIN_BUCKET).getPublicUrl(storagePath);
              const url = pub && pub.data ? pub.data.publicUrl : '';
              if (url) {
                tracks.unshift({ id: storagePath, name: origBase, path: storagePath, url });
                okCount += 1;
              }
            } catch (_) {
              setStatus(`Lỗi mạng khi tải "${origBase}".`, 'err');
            }
          }

          if (fileIn) fileIn.value = '';
          if (btnUpload) btnUpload.disabled = false;
          if (okCount > 0) {
            persistAndSync();
            render();
            setStatus(`Đã lưu ${okCount} file lên Cloud thành công!`, 'ok');
          }
        }

        async function deleteTrack(idx) {
          if (!isAdminNow()) return;
          const tr = tracks[idx];
          if (!tr) return;
          const sb = getSb();
          if (sb && tr.path) {
            try { await sb.storage.from(ADMIN_BUCKET).remove([tr.path]); } catch (_) {}
          }
          tracks.splice(idx, 1);
          persistAndSync();
          render();
          setStatus(`Đã xóa "${tr.name}" khỏi Cloud.`);
        }

        function syncVisibility() {
          if (!box) return;
          const show = isAdminNow();
          box.classList.toggle('hidden', !show);
          if (show) render();
        }

        if (btnUpload && fileIn) {
          btnUpload.addEventListener('click', () => fileIn.click());
          fileIn.addEventListener('change', (e) => uploadFiles(e.target.files));
        }
        if (btnRefresh) {
          btnRefresh.addEventListener('click', refreshFromBucket);
        }

        return {
          syncVisibility,
          render,
          getTracks: () => (isAdminNow() ? safeGet(ADMIN_CLOUD_KEY, []) : []),
        };
      })();

      window.MoyunAdminCloudMp3 = AdminCloudMp3;

      // ============================================================
      // PART B: SYNCED LYRICS MUSIC MODE (听歌 Nghe nhạc — PRO & ADMIN)
      // ============================================================
      const ListenMode = (() => {
        const subBar = document.getElementById('song-submode-bar');
        const btnSubStudy = document.getElementById('btn-song-sub-study');
        const btnSubListen = document.getElementById('btn-song-sub-listen');
        const setupForm = document.getElementById('setup-form');
        const listenPanel = document.getElementById('song-listen-panel');

        const fileIn = document.getElementById('listen-file-input');
        const btnPickMp3 = document.getElementById('btn-listen-pick-mp3');
        const pickedNameEl = document.getElementById('listen-picked-audio-name');
        const quickTracksEl = document.getElementById('listen-quick-tracks');
        const lrcInput = document.getElementById('listen-lrc-input');
        const btnLrcSearch = document.getElementById('btn-listen-lrc-search');
        const lrcDrop = document.getElementById('listen-lrc-dropdown');

        const nowTitleEl = document.getElementById('listen-now-title');
        const nowSubEl = document.getElementById('listen-now-sub');
        const transStatusEl = document.getElementById('listen-trans-status');
        const btnPlay = document.getElementById('btn-listen-play');
        const icoPlay = document.getElementById('listen-ico-play');
        const icoPause = document.getElementById('listen-ico-pause');
        const btnBack5 = document.getElementById('btn-listen-back5');
        const btnFwd5 = document.getElementById('btn-listen-fwd5');
        const seekBar = document.getElementById('listen-seek-bar');
        const timeTxt = document.getElementById('listen-time-txt');

        const btnPy = document.getElementById('btn-listen-toggle-py');
        const btnVi = document.getElementById('btn-listen-toggle-vi');
        const btnT2s = document.getElementById('btn-listen-toggle-t2s');
        const btnOffMinus = document.getElementById('btn-listen-offset-minus');
        const btnOffReset = document.getElementById('btn-listen-offset-reset');
        const btnOffPlus = document.getElementById('btn-listen-offset-plus');
        const btnLoop = document.getElementById('btn-listen-loop');
        const btnExpand = document.getElementById('btn-listen-expand');
        const expandLbl = document.getElementById('listen-expand-lbl');
        const stageEl = document.getElementById('listen-lyrics-stage');
        const hskBtns = Array.from(document.querySelectorAll('.listen-hsk-btn'));
        const hskCountEl = document.getElementById('listen-hsk-count-badge');
        const musicSlotSetup = document.getElementById('music-slot-setup');
        const miniPlayerSlotSetup = document.getElementById('mini-player-slot-setup');

        let subMode = 'study';
        let hostMode = 'song';
        let lines = [];
        let activeLineIdx = -1;
        let offsetSec = 0;
        let showPy = true;
        let showVi = true;
        let autoT2s = true;
        let loopOne = false;
        let isExpanded = false;
        const selectedHskLevels = new Set([1, 2, 3]);
        let isSeeking = false;
        let userScrollPauseUntil = 0;
        let currentSongLabel = '';
        let currentTrackUrl = '';
        let searchSeq = 0;
        let translateSeq = 0;
        const viLineCache = new Map();
        let t2sConverter = null;

        function ensureProOrModal() {
          if (window.MoyunAccount && !window.MoyunAccount.isProOrAdmin()) {
            window.MoyunAccount.openUpgradeModal('Chế độ 听歌 Nghe nhạc chạy lời đồng bộ');
            return false;
          }
          return true;
        }

        function getAudio() {
          return window.__moyunBridge && window.__moyunBridge.getAudioElement
            ? window.__moyunBridge.getAudioElement()
            : document.getElementById('song-audio');
        }

        function toSimplified(str) {
          if (!autoT2s || !str) return str;
          try {
            if (!t2sConverter && window.OpenCC && typeof window.OpenCC.Converter === 'function') {
              t2sConverter = window.OpenCC.Converter({ from: 't', to: 'cn' });
            }
            return t2sConverter ? t2sConverter(str) : str;
          } catch (_) {
            return str;
          }
        }

        function toPinyin(str) {
          if (!str || !/[\u4e00-\u9fff]/.test(str)) return '';
          try {
            if (window.pinyinPro && typeof window.pinyinPro.pinyin === 'function') {
              return window.pinyinPro.pinyin(str, { toneType: 'symbol', type: 'string' });
            }
          } catch (_) {}
          return '';
        }

        function parseLrcText(syncedText, plainText) {
          const out = [];
          const hasSynced = Boolean(syncedText && /\[\d{1,2}:\d{2}/.test(syncedText));
          if (hasSynced) {
            const rawLines = syncedText.split(/\r?\n/);
            const tagRe = /\[(\d{1,2}):(\d{2})(?:[.:](\d{1,3}))?\]/g;
            rawLines.forEach((raw) => {
              const times = [];
              let m;
              tagRe.lastIndex = 0;
              while ((m = tagRe.exec(raw)) !== null) {
                const mins = Number(m[1]) || 0;
                const secs = Number(m[2]) || 0;
                const fracStr = m[3] || '0';
                const frac = Number(fracStr) / Math.pow(10, fracStr.length);
                times.push(mins * 60 + secs + frac);
              }
              const content = raw.replace(tagRe, '').trim();
              if (!content || times.length === 0) return;
              times.forEach((t) => {
                const zh = toSimplified(content);
                out.push({ time: t, rawZh: content, zh, py: toPinyin(zh), vi: viLineCache.get(zh) || '' });
              });
            });
            out.sort((a, b) => a.time - b.time);
          } else if (plainText) {
            plainText.split(/\r?\n/).forEach((raw) => {
              const content = raw.trim();
              if (!content) return;
              const zh = toSimplified(content);
              out.push({ time: null, rawZh: content, zh, py: toPinyin(zh), vi: viLineCache.get(zh) || '' });
            });
          }
          return { lines: out, isSynced: hasSynced };
        }

        async function translateLinesBatch(seq) {
          const pending = [];
          lines.forEach((ln, idx) => {
            if (!ln.vi && /[\u4e00-\u9fff]/.test(ln.zh)) {
              pending.push({ idx, zh: ln.zh });
            }
          });
          if (pending.length === 0) {
            if (transStatusEl) transStatusEl.textContent = '';
            return;
          }

          // Deduplicate repeated chorus lines before translating to save tokens and keep chorus wording identical
          const uniqueZh = [];
          const seenZh = new Set();
          pending.forEach((p) => {
            if (!seenZh.has(p.zh)) {
              seenZh.add(p.zh);
              uniqueZh.push(p.zh);
            }
          });

          const applyMap = (mapObj) => {
            let applied = 0;
            pending.forEach((b) => {
              const viTxt = String(mapObj[b.zh] || '').trim();
              if (!viTxt) return;
              viLineCache.set(b.zh, viTxt);
              if (lines[b.idx]) {
                lines[b.idx].vi = viTxt;
                const el = stageEl && stageEl.querySelector(`[data-lidx="${b.idx}"] .listen-line-vi`);
                if (el) el.textContent = viTxt;
                applied++;
              }
            });
            return applied;
          };

          // 1. Try contextual AI translation via Supabase Edge Function (cached per song on Supabase)
          const sb = getSb();
          if (sb && sb.functions && typeof sb.functions.invoke === 'function') {
            if (transStatusEl) transStatusEl.textContent = `Đang dịch AI theo ngữ cảnh (${uniqueZh.length} câu)…`;
            try {
              const { data, error } = await sb.functions.invoke('translate-lyrics', {
                body: { songTitle: currentSongLabel || '', lines: uniqueZh },
              });
              if (seq !== translateSeq) return;
              if (!error && data && data.ok && Array.isArray(data.translations) && data.translations.length === uniqueZh.length) {
                const mapObj = {};
                uniqueZh.forEach((zh, i) => { mapObj[zh] = data.translations[i] || ''; });
                if (applyMap(mapObj) > 0) {
                  if (transStatusEl) {
                    transStatusEl.textContent = data.cached ? 'Đã tải bản dịch AI' : 'Đã dịch AI theo ngữ cảnh';
                    setTimeout(() => {
                      if (seq === translateSeq && transStatusEl) transStatusEl.textContent = '';
                    }, 1800);
                  }
                  return;
                }
              }
            } catch (_) {}
          }

          // 2. Fallback to Google Translate if Edge Function is unavailable or Free Tier quota is reached
          if (seq !== translateSeq) return;
          if (transStatusEl) transStatusEl.textContent = `Đang dịch ${pending.length} câu…`;
          const CHUNK = 10;
          for (let i = 0; i < pending.length; i += CHUNK) {
            if (seq !== translateSeq) return;
            const batch = pending.slice(i, i + CHUNK);
            const joined = batch.map((b) => b.zh).join('\n');
            try {
              const url = `${GTX_URL}?client=gtx&sl=zh-CN&tl=vi&dt=t&q=${encodeURIComponent(joined)}`;
              const res = await fetch(url);
              if (!res.ok) continue;
              const data = await res.json();
              const fullVi = Array.isArray(data && data[0])
                ? data[0].map((seg) => (Array.isArray(seg) ? seg[0] : '')).join('')
                : '';
              const splitVi = fullVi.split(/\r?\n/);
              const mapObj = {};
              batch.forEach((b, k) => {
                const viTxt = (splitVi[k] || '').trim();
                if (viTxt) mapObj[b.zh] = viTxt;
              });
              applyMap(mapObj);
            } catch (_) {}
          }
          if (seq === translateSeq && transStatusEl) {
            transStatusEl.textContent = 'Đã dịch xong';
            setTimeout(() => {
              if (seq === translateSeq && transStatusEl) transStatusEl.textContent = '';
            }, 1800);
          }
        }

        function getCharPinyinArray(str) {
          const chars = Array.from(str || '');
          if (chars.length === 0) return [];
          try {
            if (window.pinyinPro && typeof window.pinyinPro.pinyin === 'function') {
              const arr = window.pinyinPro.pinyin(str, { toneType: 'symbol', type: 'array' });
              if (Array.isArray(arr) && arr.length === chars.length) return arr;
            }
          } catch (_) {}
          return chars.map((ch) => (/[\u4e00-\u9fff]/.test(ch) ? toPinyin(ch) : ''));
        }

        function buildRubyLineHtml(zhText, matchedWordsSet) {
          const chars = Array.from(zhText || '');
          const pyArr = getCharPinyinArray(zhText);
          const brState = window.__moyunBridge ? window.__moyunBridge.state : null;
          const dictMap = brState && brState.dictMap ? brState.dictMap : null;
          const maxLen = brState && brState.dictMaxWordLen ? brState.dictMaxWordLen : 4;

          let html = '';
          let i = 0;
          while (i < chars.length) {
            let matched = null;
            let matchedLen = 0;

            if (dictMap && selectedHskLevels.size > 0 && /[\u4e00-\u9fff]/.test(chars[i])) {
              const limit = Math.min(maxLen, chars.length - i);
              for (let len = limit; len >= 1; len--) {
                const sub = chars.slice(i, i + len).join('');
                const entry = dictMap.get(sub);
                if (entry && selectedHskLevels.has(Number(entry.level))) {
                  matched = entry;
                  matchedLen = len;
                  break;
                }
              }
            }

            if (matched) {
              matchedWordsSet.add(matched.word);
              const tip = `${matched.word} (${matched.pinyin || ''}) · HSK ${matched.level}${matched.vi ? ': ' + matched.vi : matched.en ? ': ' + matched.en : ''}`;
              let inner = '';
              for (let k = 0; k < matchedLen; k++) {
                const ch = chars[i + k];
                const py = pyArr[i + k] || '';
                inner += `<span class="lruby-char"><span class="lruby-hz">${esc(ch)}</span><span class="lruby-py">${esc(py)}</span></span>`;
              }
              html += `<span class="listen-hsk-tok lv-${matched.level}" title="${esc(tip)}">${inner}</span>`;
              i += matchedLen;
            } else {
              const ch = chars[i];
              if (/[\u4e00-\u9fff]/.test(ch)) {
                const py = pyArr[i] || '';
                html += `<span class="lruby-char"><span class="lruby-hz">${esc(ch)}</span><span class="lruby-py">${esc(py)}</span></span>`;
              } else {
                html += `<span class="lruby-punct">${esc(ch)}</span>`;
              }
              i += 1;
            }
          }
          return html;
        }

        function renderLyricsStage() {
          if (!stageEl) return;
          stageEl.classList.toggle('hide-py', !showPy);
          stageEl.classList.toggle('hide-vi', !showVi);
          stageEl.innerHTML = '';
          activeLineIdx = -1;

          if (lines.length === 0) {
            if (hskCountEl) hskCountEl.textContent = '';
            stageEl.innerHTML =
              '<div class="listen-empty-state"><strong>Chưa có lời bài hát</strong><br/>Tìm tên bài ở ô LRCLIB phía trên để tải lời đồng bộ Hán · Pinyin · Nghĩa Việt.</div>';
            return;
          }

          const matchedWordsSet = new Set();
          const track = document.createElement('div');
          track.className = 'listen-lyrics-track';
          lines.forEach((ln, idx) => {
            const row = document.createElement('div');
            row.className = 'listen-lyric-line';
            row.dataset.lidx = String(idx);
            const rubyHtml = buildRubyLineHtml(ln.zh, matchedWordsSet);
            row.innerHTML =
              `<div class="listen-ruby-row">${rubyHtml}</div>` +
              `<div class="listen-line-vi">${esc(ln.vi)}</div>`;
            row.addEventListener('click', () => {
              if (!ensureProOrModal()) return;
              const audio = getAudio();
              if (!audio || !audio.src) {
                if (nowSubEl) nowSubEl.textContent = 'Hãy chọn file .mp3 trước để phát & tua theo câu!';
                return;
              }
              if (ln.time !== null) {
                userScrollPauseUntil = 0;
                audio.currentTime = Math.max(0, ln.time - offsetSec);
                audio.play().catch(() => {});
                syncHighlight(true, true);
              }
            });
            track.appendChild(row);
          });
          stageEl.appendChild(track);
          if (hskCountEl) {
            hskCountEl.textContent =
              selectedHskLevels.size === 0
                ? 'Đã tắt đánh dấu HSK'
                : `${matchedWordsSet.size} từ HSK trong bài`;
          }
          syncHighlight(true, true);
        }

        let scrollAnimRaf = null;

        function animateLyricsScrollTo(targetTop) {
          if (!stageEl) return;
          if (scrollAnimRaf) {
            cancelAnimationFrame(scrollAnimRaf);
            scrollAnimRaf = null;
          }

          const startTop = stageEl.scrollTop;
          const destTop = Math.max(0, targetTop);
          const dist = destTop - startTop;
          if (Math.abs(dist) < 2) return;

          const reduceMotion = Boolean(document.body && document.body.classList.contains('ultra-ldm-mode'));
          if (reduceMotion) {
            stageEl.scrollTop = destTop;
            return;
          }

          // Smooth Cubic Ease-Out (instant 0ms start, silky deceleration, zero lag or motion blur)
          const duration = Math.min(540, Math.max(340, 340 + Math.abs(dist) * 0.35));
          const t0 = performance.now();
          const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

          const step = (now) => {
            const p = Math.min(1, (now - t0) / duration);
            stageEl.scrollTop = startTop + dist * easeOutCubic(p);
            if (p < 1) {
              scrollAnimRaf = requestAnimationFrame(step);
            } else {
              scrollAnimRaf = null;
            }
          };
          scrollAnimRaf = requestAnimationFrame(step);
        }

        function syncHighlight(forceScroll = false) {
          const audio = getAudio();
          if (!audio || lines.length === 0) return;
          const synced = lines[0].time !== null;
          if (!synced) return;

          const curT = (audio.currentTime || 0) + offsetSec;
          let found = -1;
          for (let i = 0; i < lines.length; i++) {
            if (lines[i].time !== null && lines[i].time <= curT + 0.08) {
              found = i;
            } else {
              break;
            }
          }
          const lineChanged = found !== activeLineIdx;
          if (!lineChanged && !forceScroll) return;
          activeLineIdx = found;

          if (!stageEl) return;
          const nodes = stageEl.querySelectorAll('.listen-lyric-line');
          nodes.forEach((node, i) => {
            node.classList.toggle('active', i === activeLineIdx);
            node.classList.toggle('past', activeLineIdx >= 0 && i < activeLineIdx);
          });

          if (activeLineIdx >= 0 && (forceScroll || Date.now() > userScrollPauseUntil)) {
            const activeNode = nodes[activeLineIdx];
            if (activeNode) {
              const stageRect = stageEl.getBoundingClientRect();
              const nodeRect = activeNode.getBoundingClientRect();
              const nodeTopInStage = stageEl.scrollTop + (nodeRect.top - stageRect.top);
              const targetTop = nodeTopInStage - (stageEl.clientHeight - activeNode.offsetHeight) / 2;
              animateLyricsScrollTo(targetTop);
            }
          }
        }

        function syncAudioUI() {
          const audio = getAudio();
          if (!audio) return;
          const paused = audio.paused;
          if (icoPlay) icoPlay.style.display = paused ? '' : 'none';
          if (icoPause) icoPause.style.display = paused ? 'none' : '';

          const cur = Number.isFinite(audio.currentTime) ? audio.currentTime : 0;
          const dur = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
          if (timeTxt) timeTxt.textContent = `${fmtTime(cur)} / ${fmtTime(dur)}`;
          if (seekBar && !isSeeking) {
            const pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
            seekBar.value = String(Math.round(pct * 10));
            seekBar.style.setProperty('--lseek-pct', `${pct}%`);
          }
          if (subMode === 'listen' && hostMode === 'song') {
            syncHighlight(false);
          }
        }

        function refreshQuickTracks() {
          if (!quickTracksEl) return;
          const localList = window.__moyunBridge && window.__moyunBridge.getPlaylist ? window.__moyunBridge.getPlaylist() : [];
          const cloudList = window.MoyunAdminCloudMp3 ? window.MoyunAdminCloudMp3.getTracks() : [];
          const combined = [];
          const seenUrl = new Set();
          localList.forEach((t, idx) => {
            if (!t || !t.url || seenUrl.has(t.url)) return;
            seenUrl.add(t.url);
            combined.push({ name: t.name, url: t.url, localIdx: idx, isCloud: Boolean(t.isCloud) });
          });
          cloudList.forEach((t) => {
            if (!t || !t.url || seenUrl.has(t.url)) return;
            seenUrl.add(t.url);
            combined.push({ name: t.name, url: t.url, localIdx: -1, isCloud: true });
          });

          quickTracksEl.innerHTML = '';
          quickTracksEl.classList.toggle('hidden', combined.length === 0);
          combined.forEach((tr) => {
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.className = `listen-track-chip${tr.url === currentTrackUrl ? ' active' : ''}`;
            chip.innerHTML = `<span>${tr.isCloud ? '☁ ' : '♪ '}${esc(tr.name)}</span>`;
            chip.addEventListener('click', () => {
              if (!ensureProOrModal()) return;
              if (tr.localIdx >= 0 && window.__moyunBridge && window.__moyunBridge.loadTrackAt) {
                window.__moyunBridge.loadTrackAt(tr.localIdx, true);
              } else if (window.__moyunBridge && window.__moyunBridge.addExternalTrackAndPlay) {
                window.__moyunBridge.addExternalTrackAndPlay(tr.name, tr.url, true);
              }
              attachTrackMeta(tr.name, tr.url);
              if (lrcInput && !lrcInput.value.trim()) {
                lrcInput.value = tr.name;
              }
            });
            quickTracksEl.appendChild(chip);
          });
        }

        function attachTrackMeta(name, url) {
          currentTrackUrl = url || '';
          if (pickedNameEl) pickedNameEl.textContent = `Đã chọn: ${name}`;
          if (nowTitleEl && !currentSongLabel) nowTitleEl.textContent = name;
          refreshQuickTracks();
          syncAudioUI();
        }

        async function searchSyncedLrc() {
          if (!ensureProOrModal()) return;
          const q = (lrcInput && lrcInput.value ? lrcInput.value : '').trim();
          if (!q || !lrcDrop) return;
          const reqId = ++searchSeq;
          if (btnLrcSearch) btnLrcSearch.disabled = true;
          lrcDrop.innerHTML = '<div class="lrc-status"><span class="spinner spinner-dark"></span><span>Đang tìm lời trên LRCLIB…</span></div>';
          lrcDrop.classList.remove('hidden');

          try {
            const res = await fetch(`${LRCLIB_URL}?q=${encodeURIComponent(q)}`);
            if (!res.ok) throw new Error('HTTP ' + res.status);
            const data = await res.json();
            if (reqId !== searchSeq) return;
            const list = Array.isArray(data) ? data.filter((x) => x && (x.syncedLyrics || x.plainLyrics)) : [];
            list.sort((a, b) => (b.syncedLyrics ? 1 : 0) - (a.syncedLyrics ? 1 : 0));

            lrcDrop.innerHTML = '';
            if (list.length === 0) {
              lrcDrop.innerHTML = '<div class="lrc-status">Không tìm thấy lời bài hát phù hợp trên LRCLIB.</div>';
              return;
            }
            list.slice(0, 12).forEach((item) => {
              const row = document.createElement('button');
              row.type = 'button';
              row.className = 'lrc-item';
              const hasSync = Boolean(item.syncedLyrics);
              const durTxt = item.duration ? fmtTime(item.duration) : '';
              row.innerHTML =
                `<div class="lrc-item-main">` +
                `<div class="lrc-track">${esc(item.trackName || item.name || q)}</div>` +
                `<div class="lrc-artist">${esc(item.artistName || '')}${durTxt ? ' · ' + durTxt : ''}</div>` +
                `</div>` +
                `<span class="listen-lrc-badge ${hasSync ? 'synced' : 'plain'}">${hasSync ? 'SYNC' : 'TĨNH'}</span>`;
              row.addEventListener('click', () => {
                lrcDrop.classList.add('hidden');
                const parsed = parseLrcText(item.syncedLyrics || '', item.plainLyrics || '');
                lines = parsed.lines;
                offsetSec = 0;
                if (btnOffReset) btnOffReset.textContent = 'Lệch: 0.0s';
                currentSongLabel = `${item.trackName || q}${item.artistName ? ' — ' + item.artistName : ''}`;
                if (nowTitleEl) nowTitleEl.textContent = currentSongLabel;
                if (nowSubEl) {
                  const isZhUi = document.body.classList.contains('lang-zh-only');
                  nowSubEl.textContent = isZhUi ? `${lines.length} 句` : `${lines.length} câu`;
                }
                renderLyricsStage();
                translateLinesBatch(++translateSeq);
              });
              lrcDrop.appendChild(row);
            });
          } catch (_) {
            if (reqId === searchSeq) {
              lrcDrop.innerHTML = '<div class="lrc-status error">Không kết nối được LRCLIB. Thử lại sau giây lát.</div>';
            }
          } finally {
            if (btnLrcSearch) btnLrcSearch.disabled = false;
          }
        }

        function setExpanded(next) {
          isExpanded = Boolean(next);
          document.body.classList.toggle('listen-expanded', isExpanded && hostMode === 'song' && subMode === 'listen');
          if (btnExpand) {
            btnExpand.classList.toggle('active', isExpanded);
            btnExpand.setAttribute('aria-pressed', String(isExpanded));
          }
          if (expandLbl) {
            const isZhUi = document.body.classList.contains('lang-zh-only');
            expandLbl.textContent = isZhUi
              ? (isExpanded ? '收起' : '放大')
              : (isExpanded ? 'Thu gọn' : 'Phóng to');
          }
          if (hostMode === 'song' && subMode === 'listen') {
            setTimeout(() => syncHighlight(true), 220);
          }
        }

        function syncMusicChrome() {
          const hideChrome = hostMode === 'song' && subMode === 'listen';
          if (musicSlotSetup) musicSlotSetup.style.display = hideChrome ? 'none' : '';
          if (miniPlayerSlotSetup) miniPlayerSlotSetup.style.display = hideChrome ? 'none' : '';
          document.body.classList.toggle('listen-expanded', isExpanded && hideChrome);
        }

        function setSubMode(next) {
          subMode = next === 'listen' ? 'listen' : 'study';
          if (btnSubStudy) {
            btnSubStudy.classList.toggle('active', subMode === 'study');
            btnSubStudy.setAttribute('aria-selected', String(subMode === 'study'));
          }
          if (btnSubListen) {
            btnSubListen.classList.toggle('active', subMode === 'listen');
            btnSubListen.setAttribute('aria-selected', String(subMode === 'listen'));
          }
          if (hostMode === 'song') {
            if (setupForm) setupForm.classList.toggle('hidden', subMode === 'listen');
            if (listenPanel) {
              listenPanel.classList.toggle('hidden', subMode !== 'listen');
              if (subMode === 'listen') {
                listenPanel.classList.remove('motion-blur-in');
                void listenPanel.offsetWidth;
                listenPanel.classList.add('motion-blur-in');
                refreshQuickTracks();
                syncAudioUI();
              }
            }
          }
          syncMusicChrome();
        }

        function syncHostMode(mode) {
          hostMode = mode;
          const isSong = mode === 'song';
          if (subBar) subBar.classList.toggle('hidden', !isSong);
          if (!isSong) {
            if (listenPanel) listenPanel.classList.add('hidden');
            if (setupForm && mode === 'article') setupForm.classList.remove('hidden');
          } else {
            if (setupForm) setupForm.classList.toggle('hidden', subMode === 'listen');
            if (listenPanel) listenPanel.classList.toggle('hidden', subMode !== 'listen');
            if (subMode === 'listen') refreshQuickTracks();
          }
          syncMusicChrome();
        }

        function updateOffset(delta, reset = false) {
          offsetSec = reset ? 0 : Math.round((offsetSec + delta) * 10) / 10;
          if (btnOffReset) {
            const sign = offsetSec > 0 ? '+' : '';
            btnOffReset.textContent = `Lệch: ${sign}${offsetSec.toFixed(1)}s`;
          }
          syncHighlight(true);
        }

        function bindEvents() {
          if (btnSubStudy) btnSubStudy.addEventListener('click', () => setSubMode('study'));
          if (btnSubListen) btnSubListen.addEventListener('click', () => setSubMode('listen'));

          if (btnPickMp3 && fileIn) {
            btnPickMp3.addEventListener('click', () => {
              if (!ensureProOrModal()) return;
              fileIn.click();
            });
            fileIn.addEventListener('change', (e) => {
              const f = e.target.files && e.target.files[0];
              if (!f) return;
              const url = URL.createObjectURL(f);
              const name = f.name.replace(/\.[^.]+$/, '');
              if (window.__moyunBridge && window.__moyunBridge.addExternalTrackAndPlay) {
                window.__moyunBridge.addExternalTrackAndPlay(name, url, true);
              }
              attachTrackMeta(name, url);
              if (lrcInput && !lrcInput.value.trim()) lrcInput.value = name;
              fileIn.value = '';
            });
          }

          if (btnLrcSearch) btnLrcSearch.addEventListener('click', searchSyncedLrc);
          if (lrcInput) {
            lrcInput.addEventListener('keydown', (e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                searchSyncedLrc();
              }
            });
          }

          if (btnPlay) {
            btnPlay.addEventListener('click', () => {
              if (!ensureProOrModal()) return;
              const audio = getAudio();
              if (!audio || !audio.src) {
                if (nowSubEl) nowSubEl.textContent = 'Hãy bấm "Chọn file .mp3" trước nhé!';
                return;
              }
              if (audio.paused) audio.play().catch(() => {});
              else audio.pause();
            });
          }

          if (btnBack5) {
            btnBack5.addEventListener('click', () => {
              if (!ensureProOrModal()) return;
              const audio = getAudio();
              if (audio && audio.src) audio.currentTime = Math.max(0, (audio.currentTime || 0) - 5);
            });
          }

          if (btnFwd5) {
            btnFwd5.addEventListener('click', () => {
              if (!ensureProOrModal()) return;
              const audio = getAudio();
              if (audio && audio.src && Number.isFinite(audio.duration)) {
                audio.currentTime = Math.min(audio.duration, (audio.currentTime || 0) + 5);
              }
            });
          }

          if (seekBar) {
            seekBar.addEventListener('input', () => {
              isSeeking = true;
              const pct = Number(seekBar.value) / 10;
              seekBar.style.setProperty('--lseek-pct', `${pct}%`);
            });
            seekBar.addEventListener('change', () => {
              isSeeking = false;
              const audio = getAudio();
              if (audio && Number.isFinite(audio.duration) && audio.duration > 0) {
                audio.currentTime = (Number(seekBar.value) / 1000) * audio.duration;
                syncHighlight(true);
              }
            });
          }

          if (btnPy) {
            btnPy.addEventListener('click', () => {
              showPy = !showPy;
              btnPy.classList.toggle('active', showPy);
              btnPy.setAttribute('aria-pressed', String(showPy));
              if (stageEl) stageEl.classList.toggle('hide-py', !showPy);
            });
          }
          if (btnVi) {
            btnVi.addEventListener('click', () => {
              showVi = !showVi;
              btnVi.classList.toggle('active', showVi);
              btnVi.setAttribute('aria-pressed', String(showVi));
              if (stageEl) stageEl.classList.toggle('hide-vi', !showVi);
            });
          }
          if (btnT2s) {
            btnT2s.addEventListener('click', () => {
              autoT2s = !autoT2s;
              btnT2s.classList.toggle('active', autoT2s);
              btnT2s.setAttribute('aria-pressed', String(autoT2s));
              if (lines.length > 0) {
                lines = lines.map((ln) => {
                  const zh = toSimplified(ln.rawZh);
                  return { ...ln, zh, py: toPinyin(zh) };
                });
                renderLyricsStage();
              }
            });
          }

          if (btnOffMinus) btnOffMinus.addEventListener('click', () => updateOffset(-0.5));
          if (btnOffReset) btnOffReset.addEventListener('click', () => updateOffset(0, true));
          if (btnOffPlus) btnOffPlus.addEventListener('click', () => updateOffset(0.5));

          hskBtns.forEach((btn) => {
            btn.addEventListener('click', () => {
              const lv = Number(btn.dataset.lhsk);
              if (selectedHskLevels.has(lv)) {
                selectedHskLevels.delete(lv);
                btn.classList.remove('active');
                btn.setAttribute('aria-pressed', 'false');
              } else {
                selectedHskLevels.add(lv);
                btn.classList.add('active');
                btn.setAttribute('aria-pressed', 'true');
              }
              if (lines.length > 0) renderLyricsStage();
            });
          });

          if (btnExpand) {
            btnExpand.addEventListener('click', () => setExpanded(!isExpanded));
          }

          if (btnLoop) {
            btnLoop.addEventListener('click', () => {
              loopOne = !loopOne;
              btnLoop.classList.toggle('active', loopOne);
              const audio = getAudio();
              if (audio) audio.loop = loopOne;
            });
          }

          if (stageEl) {
            const pauseAuto = () => {
              userScrollPauseUntil = Date.now() + 3200;
              if (scrollAnimRaf) { cancelAnimationFrame(scrollAnimRaf); scrollAnimRaf = null; }
            };
            stageEl.addEventListener('wheel', pauseAuto, { passive: true });
            stageEl.addEventListener('touchstart', pauseAuto, { passive: true });
          }

          const audio = getAudio();
          if (audio) {
            audio.addEventListener('timeupdate', syncAudioUI);
            audio.addEventListener('play', syncAudioUI);
            audio.addEventListener('pause', syncAudioUI);
            audio.addEventListener('loadedmetadata', syncAudioUI);
          }

          document.addEventListener('click', (e) => {
            if (lrcDrop && !lrcDrop.classList.contains('hidden')) {
              const target = e.target;
              if (target && !lrcDrop.contains(target) && target !== lrcInput && target !== btnLrcSearch) {
                lrcDrop.classList.add('hidden');
              }
            }
          });
        }

        bindEvents();

        return {
          syncHostMode,
          refreshQuickTracks,
          attachTrackMeta,
          isListening: () => subMode === 'listen',
        };
      })();

      window.MoyunListenMode = ListenMode;

      // Initial sync after account module boots
      setTimeout(() => {
        AdminCloudMp3.syncVisibility();
        ListenMode.refreshQuickTracks();
      }, 60);
    })();

    /* ============================================================
       V1.7: INTERACTIVE MINI-ANIMATION USER GUIDE (指南 · HDSD)
    ============================================================ */
    (function initInteractiveGuide() {
      const btnOpen = document.getElementById('btn-open-guide');
      const modal = document.getElementById('guide-modal');
      const btnClose = document.getElementById('btn-close-guide');
      const tabsBar = document.getElementById('guide-tabs-bar');
      const stageFrame = document.getElementById('guide-stage-frame');
      const stepsList = document.getElementById('guide-steps-list');
      const btnPrev = document.getElementById('btn-guide-prev');
      const btnNext = document.getElementById('btn-guide-next');
      const btnTry = document.getElementById('btn-guide-try');
      if (!btnOpen || !modal || !stageFrame || !stepsList) return;

      const ORDER = [
        'song', 'article', 'roadmap', 'radicals', 'starred', 'duel',
        'leaderboard', 'spoken', 'grammar', 'hsklab', 'quests',
        'buddy', 'shop', 'streak', 'account', 'flex'
      ];
      let currentKey = 'song';

      const GUIDES = {
        song: {
          tryLabel: 'Mở Bài hát →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Bài hát</span>
            <div class="guide-scene">
              <div class="gs-song-search">
                <span class="gs-song-typed">后来 · 刘若英</span>
                <span class="gs-song-btn">LRCLIB</span>
              </div>
              <div class="gs-song-stage">
                <div class="gs-lyric-row r1">
                  <span class="gs-hsk-chip">后来</span> 我总算学会了如何去<span class="gs-hsk-chip lv2">爱</span>
                  <span class="gs-lyric-vi">Sau này tôi mới học được cách yêu</span>
                </div>
                <div class="gs-lyric-row r2">
                  可惜你早已远去 消失在<span class="gs-hsk-chip lv2">人海</span>
                  <span class="gs-lyric-vi">Tiếc rằng em đã đi xa giữa biển người</span>
                </div>
              </div>
            </div>`,
          steps: [
            'Tìm bài hát trên <strong>LRCLIB</strong> (hoặc dán lời thủ công) để tự động lọc từ vựng HSK 1–3.',
            'Bấm <strong>Phân tích từ vựng</strong> để xem Pinyin dưới chân chữ, bấm từng từ xem nghĩa và luyện viết 3 cấp độ.',
            'Chuyển tab <strong>听歌 Nghe nhạc</strong> + chọn file <code>.mp3</code> để chạy lời đồng bộ, căn giữa và bấm <strong>Phóng to</strong>.'
          ]
        },
        article: {
          tryLabel: 'Mở Văn bản →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Văn bản</span>
            <div class="guide-scene">
              <div class="gs-art-split">
                <div class="gs-art-card">
                  <div class="gs-art-head"><span>原文 Văn bản</span><span>拼音 Bật</span></div>
                  <div class="gs-art-zh">
                    今天<span class="gs-hsk-chip">天气</span>很好，我去<span class="gs-hsk-chip lv2">公园</span>散步。
                    <span class="gs-art-py">jīn tiān tiān qì hěn hǎo, wǒ qù gōng yuán sàn bù.</span>
                  </div>
                </div>
                <div class="gs-art-card gs-art-trans">
                  <div class="gs-art-head"><span>译文 Bản dịch</span><span>Đoạn 1</span></div>
                  <div class="gs-art-vi">Hôm nay thời tiết rất đẹp, tôi ra công viên đi dạo.</div>
                </div>
              </div>
            </div>`,
          steps: [
            'Chuyển sang tab <strong>文章 Văn bản</strong> rồi dán đoạn đọc, truyện ngắn hoặc hội thoại tiếng Trung.',
            'Bật nút <strong>拼音 Pinyin</strong> và <strong>译文 Bản dịch</strong> để đối chiếu từng đoạn song song.',
            'Bật chế độ <strong>Chọn nhanh</strong> để gom hàng loạt từ mới rồi bấm <strong>Bắt đầu luyện viết</strong>.'
          ]
        },
        roadmap: {
          tryLabel: 'Mở Lộ trình →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Lộ trình</span>
            <div class="guide-scene">
              <div class="gs-rm-card">
                <div class="gs-rm-top">
                  <span class="gs-rm-title">HSK 1 · 第 01 关 (10 từ)</span>
                  <span class="gs-rm-modes"><span class="gs-rm-pill on">手写</span><span class="gs-rm-pill">打字</span></span>
                </div>
                <div class="gs-rm-track"><div class="gs-rm-fill"></div></div>
                <div class="gs-rm-words">爱 · 八 · 爸爸 · 杯子 · 北京 · 本…</div>
                <div class="gs-rm-stamp">通关</div>
              </div>
            </div>`,
          steps: [
            'Chọn cấp <strong>HSK 1 / 2 / 3</strong> — mỗi cấp chia sẵn thành từng chủ đề và ải nhỏ 6–8 từ đều tay, dễ học.',
            'Chọn hình thức <strong>手写 Viết tay</strong> (tập tô theo nét) hoặc <strong>打字 Gõ phím</strong> (luyện phản xạ Pinyin).',
            'Luyện đủ các từ trong ải để đóng dấu đỏ <strong>通关</strong> và cộng điểm Social Credits.'
          ]
        },
        radicals: {
          tryLabel: 'Mở Bộ thủ →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Bộ thủ</span>
            <div class="guide-scene">
              <div class="gs-rad-wrap">
                <div class="gs-mizige">
                  <svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">
                    <line x1="50" y1="0" x2="50" y2="100" stroke="rgba(166,52,52,0.22)" stroke-dasharray="3 3"/>
                    <line x1="0" y1="50" x2="100" y2="50" stroke="rgba(166,52,52,0.22)" stroke-dasharray="3 3"/>
                    <line x1="0" y1="0" x2="100" y2="100" stroke="rgba(166,52,52,0.12)" stroke-dasharray="3 3"/>
                    <line x1="100" y1="0" x2="0" y2="100" stroke="rgba(166,52,52,0.12)" stroke-dasharray="3 3"/>
                    <text x="50" y="72" text-anchor="middle" font-size="68" fill="rgba(38,38,38,0.12)" font-family="serif">木</text>
                    <path class="gs-rad-stroke s1" d="M22 38 L78 38"/>
                    <path class="gs-rad-stroke s2" d="M50 14 L50 86"/>
                    <path class="gs-rad-stroke s3" d="M50 40 C42 56 32 70 18 80"/>
                    <path class="gs-rad-stroke s4" d="M50 40 C58 56 68 70 82 80"/>
                  </svg>
                </div>
                <div class="gs-rad-meta">
                  <div class="gs-rad-name">木 · Bộ Mộc (mù)</div>
                  <div class="gs-rad-desc">Cây cối, đồ gỗ<br/>VD: 林 (rừng), 树 (cây)</div>
                  <span class="gs-rad-sc">+5 SC lần đầu</span>
                </div>
              </div>
            </div>`,
          steps: [
            'Lọc theo 4 nhóm chủ đề lớn trong <strong>50 bộ thủ cốt lõi</strong> hay gặp nhất.',
            'Khi tập viết có sẵn <strong>nét mờ dẫn hướng</strong> trong ô chữ Mễ (米字格) giúp nhớ thứ tự nét chuẩn.',
            'Hoàn thành bộ thủ lần đầu được <strong>+5 SC</strong>, ôn lại vẫn được <strong>+1 SC</strong>.'
          ]
        },
        starred: {
          tryLabel: 'Mở Ôn tập →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Ôn tập</span>
            <div class="guide-scene">
              <div class="gs-star-card">
                <div class="gs-star-left">
                  <span class="gs-star-hz">习惯</span>
                  <span class="gs-star-py">xí guàn · thói quen</span>
                </div>
                <div class="gs-star-right">
                  <span class="gs-star-err">Sai 3 lần</span>
                  <span class="gs-star-ico">★</span>
                </div>
              </div>
              <div class="gs-star-banner">★ Tự động thêm vào kho Ôn tập (温故)</div>
            </div>`,
          steps: [
            'Bấm nút <strong>☆</strong> ở khung luyện viết hoặc thẻ từ vựng bất kỳ để đánh dấu từ khó.',
            'Bật công tắc <strong>Tự gắn sao (sai ≥ 3)</strong> để web tự gom những từ bạn hay viết/gõ nhầm.',
            'Vào tab <strong>温故 Ôn tập</strong> rồi bấm <strong>Bắt đầu ôn chuỗi</strong> để xử lý gọn từng từ.'
          ]
        },
        duel: {
          tryLabel: 'Mở Phòng đấu →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Phòng đấu 1v1</span>
            <div class="guide-scene">
              <div class="gs-duel-code">MÃ PHÒNG: MV-8291</div>
              <div class="gs-duel-bars">
                <div class="gs-duel-row">
                  <div class="gs-duel-meta"><span>#1 Bạn (Chủ phòng)</span><span style="color:#b5382a;">10/10 từ</span></div>
                  <div class="gs-duel-track"><div class="gs-duel-fill-me"></div></div>
                </div>
                <div class="gs-duel-row">
                  <div class="gs-duel-meta"><span>#2 Đối thủ</span><span style="color:#355876;">8/10 từ</span></div>
                  <div class="gs-duel-track"><div class="gs-duel-fill-opp"></div></div>
                </div>
              </div>
            </div>`,
          steps: [
            'Bấm <strong>对决 Phòng đấu</strong> trên thanh công cụ để tạo phòng lấy mã hoặc nhập mã vào phòng của bạn bè.',
            'Chọn bộ từ HSK + chế độ thi (<strong>Viết tay</strong> / <strong>Gõ phím</strong>) rồi cả hai bấm <strong>Sẵn sàng</strong>.',
            'Đếm ngược 3-2-1 và đua tốc độ song song — bảng tiến độ trực tiếp cập nhật từng từ hoàn thành.'
          ]
        },
        leaderboard: {
          tryLabel: 'Mở BXH →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Bấm BXH → Bấm tên → Hiện khung</span>
            <div class="guide-scene">
              <div class="gs-stage-box">
                <div class="gs-pill-btn gs-lb-trigger">🏆 榜 Bảng xếp hạng</div>
                <div class="gs-lb-list">
                  <div class="gs-lb-row top1"><span>🥇 #1 · 墨韵学者</span><span class="gs-lb-sc">24.850 SC</span></div>
                  <div class="gs-lb-row"><span>🥈 #2 · 陈武</span><span class="gs-lb-sc">18.420 SC</span></div>
                  <div class="gs-lb-row"><span>🥉 #3 · 小明</span><span class="gs-lb-sc">12.100 SC</span></div>
                </div>
                <div class="gs-lb-popout">
                  <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.78rem;font-weight:700;">
                    <span>✨ 墨韵学者</span>
                    <span style="font-size:0.65rem;padding:1px 6px;border-radius:4px;background:rgba(212,166,68,0.28);color:#ffe7a8;">PRO</span>
                  </div>
                  <div style="font-size:0.69rem;color:#f4d68c;">🏅 Danh hiệu: 墨客 · 24.850 SC</div>
                  <div style="font-size:0.67rem;color:#e6dcc8;">♪ 后来 · 刘若英</div>
                </div>
              </div>
            </div>`,
          steps: [
            '<strong>排行榜 · Mở BXH trực tuyến:</strong> bấm nút <strong>榜 Bảng xếp hạng</strong> để xem thứ hạng theo điểm <strong>Social Credits (SC)</strong> và bậc rank.',
            '<strong>点击查看 · Bấm vào tên xem khung:</strong> chạm vào bất kỳ người chơi nào trên BXH để mở thẻ hồ sơ nổi hiện <strong>khung nền, danh hiệu và bài hát yêu thích</strong>.',
            '<strong>同步 · Đồng bộ tài khoản:</strong> đăng nhập để tự động cập nhật điểm SC, thứ hạng và hồ sơ của bạn lên BXH trực tuyến.'
          ]
        },
        spoken: {
          tryLabel: 'Mở Khẩu ngữ →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Lọc chủ đề → So sánh Sách vs Thực tế</span>
            <div class="guide-scene">
              <div class="gs-sp-bar">
                <span class="gs-sp-chip hit">Chào hỏi</span>
                <span class="gs-sp-chip">Ăn uống</span>
                <span class="gs-sp-chip">Cảm xúc</span>
              </div>
              <div class="gs-split-2">
                <div class="gs-mini-card gs-sp-book">
                  <span class="gs-mini-tag">书本 · Trong sách</span>
                  <div style="font-family:var(--font-hanzi);font-size:0.94rem;">你吃饭了吗？</div>
                  <div style="font-size:0.7rem;color:var(--ink-muted);">Bạn ăn cơm chưa?</div>
                </div>
                <div class="gs-mini-card gs-sp-real">
                  <span class="gs-mini-tag" style="color:#2b6e5f;">口语 · Thực tế 🔊</span>
                  <div style="font-family:var(--font-hanzi);font-size:0.94rem;color:#1b4d42;">吃了吗您？/ 吃了没？</div>
                  <div style="font-size:0.7rem;color:#2b6e5f;">Cách nói tự nhiên ngoài đời</div>
                </div>
              </div>
            </div>`,
          steps: [
            '<strong>对比 · Trong sách vs Thực tế (PRO):</strong> đối chiếu câu văn viết trong giáo trình với cách người Trung giao tiếp tự nhiên hằng ngày.',
            '<strong>筛选 · Lọc chủ đề & tìm kiếm:</strong> chọn theo 6 chủ đề giao tiếp hoặc nhập chữ Hán / Pinyin / tiếng Việt để tra nhanh.',
            '<strong>听读 · Nghe phát âm & ghi chú:</strong> bấm nút loa nghe đọc chuẩn và xem phần ghi chú ngữ cảnh dùng câu.'
          ]
        },
        grammar: {
          tryLabel: 'Mở Ngữ pháp →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Chọn cấp HSK → Hiện công thức & ví dụ</span>
            <div class="guide-scene">
              <div class="gs-gr-filter">
                <span class="gs-gr-pill">HSK 1</span>
                <span class="gs-gr-pill hit">HSK 2</span>
                <span class="gs-gr-pill">HSK 3</span>
              </div>
              <div class="gs-gram-formula">A + 比 + B + 形容词 (So sánh hơn)</div>
              <div class="gs-mini-card gs-gr-ex">
                <div style="font-family:var(--font-hanzi);font-size:0.94rem;">今天<strong>比</strong>昨天更暖和。</div>
                <div style="font-size:0.72rem;color:var(--ink-muted);">Hôm nay ấm hơn hôm qua. · <em>Lưu ý: không dùng kèm 很</em></div>
              </div>
            </div>`,
          steps: [
            '<strong>分级 · Sổ tay Ngữ pháp HSK 1–3 (PRO):</strong> lọc cấu trúc theo từng cấp HSK hoặc tìm nhanh theo từ khóa.',
            '<strong>例句 · Công thức & ví dụ song ngữ:</strong> mỗi mục đều có khung công thức rõ ràng kèm câu mẫu Hán – Pinyin – Việt.',
            '<strong>注意 · Ghi chú tránh lỗi sai:</strong> xem phần lưu ý cách dùng để đặt câu đúng trật tự từ.'
          ]
        },
        hsklab: {
          tryLabel: 'Mở Luyện sâu →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Đếm ngược 10s → Chọn đúng chữ</span>
            <div class="guide-scene">
              <div class="gs-lab-top"><span>Cặp dễ nhầm · Nghĩa: "mua"</span><span style="color:#b5382a;">⏱ 10.0s</span></div>
              <div class="gs-lab-bar"><div class="gs-lab-bar-fill"></div></div>
              <div class="gs-lab-pair">
                <div class="gs-lab-box correct">
                  <div class="gs-lab-hz">买</div>
                  <div class="gs-lab-sub">mǎi</div>
                </div>
                <div class="gs-lab-box">
                  <div class="gs-lab-hz">卖</div>
                  <div class="gs-lab-sub">mài</div>
                </div>
              </div>
              <div class="gs-lab-ok">✓ Chính xác! Chuỗi đúng +1</div>
            </div>`,
          steps: [
            '<strong>易混字 · Cặp dễ nhầm (10s):</strong> luyện phản xạ nhanh trong 10 giây giữa các chữ dễ nhầm nét/âm (như 买/卖, 已/己) và giữ chuỗi đúng.',
            '<strong>词典 · Từ điển dễ nhầm:</strong> tra cứu danh sách các cặp chữ hay nhầm kèm mẹo phân biệt nhanh.',
            '<strong>拼字 · Ghép bộ thủ:</strong> ghép đúng các bộ thủ tạo thành chữ Hán hoàn chỉnh để nhớ sâu mặt chữ.'
          ]
        },
        quests: {
          tryLabel: 'Mở Nhiệm vụ →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Hoàn thành nhiệm vụ → Giờ vàng ×1.5 SC</span>
            <div class="guide-scene">
              <div class="gs-stack">
                <div class="gs-quest-row">
                  <div class="gs-quest-head"><span>① Viết hoàn chỉnh 5 từ HSK</span><span style="color:#236e56;">5/5 ✓</span></div>
                  <div class="gs-quest-track"><div class="gs-quest-fill"></div></div>
                </div>
                <div class="gs-quest-gold">✨ Giờ vàng HSK (07:00–09:00 &amp; 19:00–21:00) · Thưởng ×1.5 SC</div>
              </div>
            </div>`,
          steps: [
            '<strong>每日任务 · 3 nhiệm vụ hằng ngày:</strong> mỗi ngày hệ thống giao 3 mục tiêu ngắn gọn (viết tay, gõ phím, ôn tập) và tự làm mới sang ngày hôm sau.',
            '<strong>进度 · Tự động tính tiến độ:</strong> mọi lượt học đều cộng thẳng vào thanh tiến độ — xong mục nào nhận thưởng SC ngay mục đó.',
            '<strong>黄金时段 · Giờ vàng HSK:</strong> học vào khung <strong>07:00–09:00</strong> hoặc <strong>19:00–21:00</strong> được nhân <strong>×1.5 SC</strong> thưởng.'
          ]
        },
        buddy: {
          tryLabel: 'Bật / Mở Linh vật →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Bấm 换 đổi linh vật → Hiện lời cổ vũ</span>
            <div class="guide-scene">
              <div class="gs-buddy-wrap">
                <div class="gs-buddy-col">
                  <div class="gs-buddy-avatar" aria-hidden="true">
                    <span class="gs-buddy-cat">🐱</span>
                    <span class="gs-buddy-mouse">🐭</span>
                  </div>
                  <span class="gs-buddy-switch">换 Đổi · 🔊</span>
                </div>
                <div class="gs-buddy-bubble">
                  <div style="font-family:var(--font-hanzi);font-weight:700;color:#9c4a5f;">鼠道友 · 加油！(Jiāyóu!)</div>
                  <div style="font-size:0.71rem;color:var(--ink-muted);margin-top:2px;">Cố lên nào! Chạm vào mình để nghe phát âm nhé.</div>
                </div>
              </div>
            </div>`,
          steps: [
            '<strong>开关 · Bật/tắt linh vật (PRO):</strong> bấm nút <strong>灵宠 Linh vật</strong> trên thanh công cụ để gọi hoặc ẩn linh vật đồng hành góc màn hình.',
            '<strong>切换 · Đổi 2 linh vật:</strong> bấm nút <strong>换</strong> bên dưới linh vật để đổi giữa <strong>白眉猫仙</strong> và <strong>鼠道友</strong> (mobile có nút <strong>−</strong> thu gọn).',
            '<strong>互动 · Chọc tương tác & âm đọc:</strong> chạm vào linh vật để nhận câu cổ vũ Trung – Pinyin – Việt và bật/tắt nút <strong>Loa</strong> nghe đọc.'
          ]
        },
        shop: {
          tryLabel: 'Mở Cửa hàng →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Chọn đồ Shop (PRO) → Vẽ thử → Trang bị</span>
            <div class="guide-scene">
              <div class="gs-shop-split">
                <div class="gs-shop-card">
                  <span class="gs-mini-tag" style="color:#8f6214;">PRO · 墨币商城</span>
                  <strong>✒️ Mực Vàng Kim</strong>
                  <span style="color:#8f6214;font-weight:700;">🏮 120 墨币</span>
                </div>
                <div class="gs-shop-pad">
                  <svg viewBox="0 0 140 70" width="130" height="62" aria-hidden="true">
                    <path class="gs-shop-stroke" d="M22 48 C44 18, 72 18, 86 42 C96 56, 112 24, 122 20" />
                  </svg>
                  <span class="gs-shop-eq">✓ Đang dùng</span>
                </div>
              </div>
            </div>`,
          steps: [
            '<strong>专属权限 · Dành cho tài khoản PRO trở lên:</strong> Cửa hàng Mực Xu (<strong>墨币商城</strong>) mở khóa cho thành viên từ gói <strong>PRO</strong> trở lên.',
            '<strong>墨币 · Kiếm & tiêu không tụt Rank:</strong> tích <strong>墨币 (Mực Xu)</strong> qua luyện viết, kiểm tra, ôn SRS & giữ Streak — tiêu xu mua đồ không làm giảm điểm SC.',
            '<strong>试用 · Vẽ & nghe thử trực tiếp:</strong> bấm vào Mực, Bút, Giấy, Ấn triện, Hiệu ứng nổ, Âm thanh, Màu tên hoặc <strong>Thẻ Bảo Vệ Streak (护符)</strong> để test ngay trước khi mua.'
          ]
        },
        streak: {
          tryLabel: 'Mở Chuỗi Streak →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Biểu đồ nhiệt thắp sáng → Giữ chuỗi ngày</span>
            <div class="guide-scene">
              <div class="gs-stack" style="align-items:center;">
                <div style="font-size:0.82rem;font-weight:700;color:#b54524;">🔥 打卡 Chuỗi học: 7 ngày · 🛡️ 护符 Sẵn sàng</div>
                <div class="gs-streak-grid" aria-hidden="true">
                  <span class="gs-streak-cell d1"></span>
                  <span class="gs-streak-cell d2"></span>
                  <span class="gs-streak-cell d3"></span>
                  <span class="gs-streak-cell d4"></span>
                  <span class="gs-streak-cell d5"></span>
                  <span class="gs-streak-cell d6"></span>
                  <span class="gs-streak-cell d7"></span>
                </div>
                <div style="font-size:0.7rem;color:var(--ink-muted);">T2 · T3 · T4 · T5 · T6 · T7 · <strong>CN (Hôm nay)</strong></div>
              </div>
            </div>`,
          steps: [
            '<strong>连续打卡 · Chuỗi ngày học (PRO):</strong> học tối thiểu 1 lượt mỗi ngày để nối dài chuỗi Streak và nhận thưởng Mực Xu.',
            '<strong>热力图 · Biểu đồ nhiệt:</strong> quan sát lịch sử học từng ngày — ô càng đậm chứng tỏ hôm đó bạn luyện càng nhiều từ.',
            '<strong>护符 · Bảo vệ chuỗi:</strong> có thể mua <strong>Thẻ Bảo Vệ Streak (护符)</strong> trong Shop để tự động cứu chuỗi khi lỡ quên 1 ngày.'
          ]
        },
        account: {
          tryLabel: 'Mở Tài khoản →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Máy mới đăng nhập → Đồng bộ & đá phiên cũ</span>
            <div class="guide-scene">
              <div class="gs-acc-row">
                <div class="gs-acc-dev old">💻 Máy cũ<br/><span style="font-size:0.65rem;color:#b5382a;">invalid_session</span></div>
                <div class="gs-acc-cloud">☁️ Cloud Sync</div>
                <div class="gs-acc-dev new">📱 Máy mới<br/><span style="font-size:0.65rem;color:#236e56;">✓ Đang hoạt động</span></div>
              </div>
            </div>`,
          steps: [
            '<strong>登录注册 · Đăng nhập & đồng bộ Cloud:</strong> mở Hồ sơ → tab <strong>Tài khoản</strong> để đăng ký/đăng nhập, tự lưu tiến độ HSK, SC và vật phẩm lên Cloud.',
            '<strong>单设备保护 · Đá phiên (<code>invalid_session</code>):</strong> mỗi tài khoản chỉ giữ 1 phiên đăng nhập duy nhất; đăng nhập ở máy khác sẽ tự đăng xuất máy cũ.',
            '<strong>改名 · Đổi tên hiển thị:</strong> có thể đổi tên hiển thị trong Hồ sơ (mỗi lần đổi cách nhau <strong>7 ngày</strong> để giữ BXH ổn định).'
          ]
        },
        flex: {
          tryLabel: 'Mở Hồ sơ & Gắn flex →',
          scene: `
            <span class="guide-loop-badge">Mô phỏng · Chọn Khung + Danh hiệu + Bài hát → Lên Hồ sơ</span>
            <div class="guide-scene">
              <div class="gs-flex-pills">
                <span class="gs-flex-pill p1">🖼️ Khung nền</span>
                <span class="gs-flex-pill p2">🏅 Danh hiệu</span>
                <span class="gs-flex-pill p3">♪ Bài hát yêu thích</span>
              </div>
              <div class="gs-flex-card">
                <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.79rem;font-weight:700;">
                  <span>墨韵学者</span>
                  <span class="gs-flex-badge">🏅 墨客 · Danh hiệu</span>
                </div>
                <div class="gs-flex-song">♪ Đang gắn: 后来 · 刘若英 → Hiện trên BXH &amp; 1v1</div>
              </div>
            </div>`,
          steps: [
            '<strong>边框 · Gắn khung nền:</strong> mở <strong>Hồ sơ</strong> (bấm vào thẻ tên trên Header), chọn khung nền đã mở khóa theo Rank / HSK / Shop rồi bấm <strong>Lưu</strong>.',
            '<strong>称号 · Gắn danh hiệu:</strong> chọn danh hiệu bạn đã đạt được trong phần <strong>Danh hiệu</strong> ngay trong Hồ sơ để hiện kèm dưới tên.',
            '<strong>最爱歌曲 · Gắn bài hát yêu thích:</strong> bấm biểu tượng <strong>♥</strong> ở bài hát bạn thích rồi chọn gắn lên Hồ sơ — cả 3 mục sẽ tự hiển thị khi người khác bấm tên bạn trên <strong>BXH</strong>.'
          ]
        }
      };

      function renderGuide(key) {
        if (!GUIDES[key]) key = 'song';
        currentKey = key;
        const data = GUIDES[key];

        tabsBar.querySelectorAll('.guide-tab-btn').forEach((btn) => {
          const act = btn.dataset.gmode === key;
          btn.classList.toggle('active', act);
          btn.setAttribute('aria-selected', String(act));
          if (act && window.innerWidth <= 640) {
            btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
          }
        });

        stageFrame.dataset.theme = key;
        stageFrame.innerHTML = data.scene;

        stepsList.innerHTML = data.steps.map((txt, idx) =>
          `<li class="guide-step-item"><span class="guide-step-num">${idx + 1}</span><span>${txt}</span></li>`
        ).join('');

        if (btnTry) btnTry.textContent = data.tryLabel;
      }

      function openGuide(initialKey) {
        const activeBodyMode = document.body.getAttribute('data-mode') || 'song';
        const target = initialKey && GUIDES[initialKey]
          ? initialKey
          : (GUIDES[activeBodyMode] ? activeBodyMode : 'song');
        renderGuide(target);
        modal.classList.add('open');
        modal.setAttribute('aria-hidden', 'false');
      }

      function closeGuide() {
        modal.classList.remove('open');
        modal.setAttribute('aria-hidden', 'true');
      }

      btnOpen.addEventListener('click', () => openGuide());
      if (btnClose) btnClose.addEventListener('click', closeGuide);
      modal.addEventListener('click', (e) => {
        if (e.target === modal) closeGuide();
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && modal.classList.contains('open')) closeGuide();
      });

      tabsBar.addEventListener('click', (e) => {
        const btn = e.target.closest('.guide-tab-btn');
        if (!btn) return;
        renderGuide(btn.dataset.gmode);
      });

      if (btnPrev) {
        btnPrev.addEventListener('click', () => {
          const i = ORDER.indexOf(currentKey);
          renderGuide(ORDER[(i - 1 + ORDER.length) % ORDER.length]);
        });
      }

      if (btnNext) {
        btnNext.addEventListener('click', () => {
          const i = ORDER.indexOf(currentKey);
          renderGuide(ORDER[(i + 1) % ORDER.length]);
        });
      }

      if (btnTry) {
        btnTry.addEventListener('click', () => {
          closeGuide();
          const btnMap = {
            song: 'btn-mode-song',
            article: 'btn-mode-article',
            roadmap: 'btn-mode-roadmap',
            radicals: 'btn-mode-radicals',
            starred: 'btn-mode-starred',
            duel: 'btn-open-duel',
            leaderboard: 'btn-open-leaderboard',
            spoken: 'btn-open-spoken',
            grammar: 'btn-open-grammar',
            hsklab: 'btn-open-hsk-lab',
            quests: 'btn-open-daily-quests',
            buddy: 'btn-toggle-buddy',
            shop: 'btn-open-shop',
            streak: 'btn-open-streak',
            account: 'btn-open-profile',
            flex: 'btn-open-profile'
          };
          const targetEl = document.getElementById(btnMap[currentKey]);
          if (targetEl) {
            targetEl.click();
            if (currentKey === 'account') {
              const accTab = document.getElementById('btn-profile-tab-account');
              if (accTab) setTimeout(() => accTab.click(), 40);
            } else if (currentKey === 'flex') {
              const infoTab = document.getElementById('btn-profile-tab-info');
              if (infoTab) setTimeout(() => infoTab.click(), 40);
            }
          }
        });
      }


    /* ============================================================
       V2.1: HIDDEN ADMIN DEV MODE CONSOLE (MONOCHROME IT)
    ============================================================ */
    (function initDevConsole() {
      const panel = document.getElementById('dev-panel');
      if (!panel) return;

      const elTotal = document.getElementById('dev-stat-total');
      const elFree = document.getElementById('dev-stat-free');
      const elPro = document.getElementById('dev-stat-pro');
      const elAdmin = document.getElementById('dev-stat-admin');
      const elSb = document.getElementById('dev-stat-sb');
      const elLs = document.getElementById('dev-stat-ls');
      const elFb = document.getElementById('dev-global-feedback');

      const searchInput = document.getElementById('dev-user-search');
      const usersList = document.getElementById('dev-users-list');
      const usersCountBadge = document.getElementById('dev-users-count-badge');
      const codesList = document.getElementById('dev-codes-list');
      const lbList = document.getElementById('dev-lb-list');

      let allUsers = [];
      let pendingDeleteUser = null;

      function esc(str) {
        return String(str == null ? '' : str)
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;')
          .replace(/"/g, '&quot;');
      }

      function setFb(msg, type = '') {
        if (!elFb) return;
        elFb.textContent = msg || '';
        elFb.className = 'dev-feedback' + (type ? ' ' + type : '');
      }

      function getAdminAuth() {
        if (!window.MoyunAccount || !window.MoyunAccount.isDev || !window.MoyunAccount.isDev()) return null;
        const sess = window.MoyunAccount.getSession ? window.MoyunAccount.getSession() : null;
        if (!sess || !sess.username || !sess.token) return null;
        return { p_admin_username: sess.username, p_admin_token: sess.token };
      }

      async function adminRpc(fnName, extra = {}) {
        const auth = getAdminAuth();
        if (!auth) return { ok: false, error: 'Chỉ tài khoản DEV mới được phép thực thi.' };
        return window.MoyunAccount.callRpc(fnName, { ...auth, ...extra });
      }

      function updateLocalStats() {
        try {
          let bytes = 0;
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            const v = localStorage.getItem(k) || '';
            bytes += (k.length + v.length) * 2;
          }
          if (elLs) elLs.textContent = (bytes / 1024).toFixed(1) + ' KB';
        } catch (_) {
          if (elLs) elLs.textContent = 'N/A';
        }
        const sb = window.__moyunBridge ? window.__moyunBridge.getSupabaseClient() : null;
        if (elSb) elSb.textContent = sb ? 'ONLINE' : 'OFFLINE';
      }

      function renderUsers() {
        if (!usersList) return;
        const q = String(searchInput ? searchInput.value : '').trim().toLowerCase();
        const filtered = allUsers.filter((u) => {
          if (!q) return true;
          return (
            String(u.username || '').toLowerCase().includes(q) ||
            String(u.display_name || '').toLowerCase().includes(q) ||
            String(u.role || '').toLowerCase().includes(q)
          );
        });

        if (usersCountBadge) usersCountBadge.textContent = `${filtered.length} / ${allUsers.length} users`;

        if (!filtered.length) {
          usersList.innerHTML = '<div class="dev-inline-row">Không có người dùng nào khớp bộ lọc.</div>';
          return;
        }

        const nowMs = Date.now();
        const sevenDays = 7 * 24 * 60 * 60 * 1000;
        const selfUser = (window.MoyunAccount && window.MoyunAccount.getUsername()) || '';

        usersList.innerHTML = filtered
          .map((u) => {
            const uname = String(u.username || '');
            const dname = String(u.display_name || uname);
            const role = String(u.role || 'free');
            const sc = Number(u.social_credits || 0);
            const lockAt = u.last_name_change_at ? Date.parse(u.last_name_change_at) : 0;
            const remMs = lockAt ? Math.max(0, lockAt + sevenDays - nowMs) : 0;
            const lockTxt =
              remMs > 0
                ? `🔒 Khóa đổi tên (${Math.ceil(remMs / 3600000)}h)`
                : '✓ Được đổi tên';
            const isConfirmDel = pendingDeleteUser === uname;
            const isSelf = uname === selfUser;
            const callerIsDev = !!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev());
            const isDevUser = role === 'dev' || (isSelf && callerIsDev);
            const effRole = isDevUser ? 'dev' : role;

            return `
              <div class="dev-user-row" data-dev-user="${esc(uname)}">
                <div class="dev-user-top">
                  <div class="dev-user-id">
                    <span>@${esc(uname)}</span>
                    <span class="dev-mono-tag" ${isDevUser ? 'style="background:#5B5FC7;"' : ''}>${esc(effRole)}</span>
                    ${isSelf ? '<span style="font-size:0.7rem;color:#52525b;">(Bạn)</span>' : ''}
                  </div>
                  <div class="dev-user-meta">
                    <span>Tên: <strong>${esc(dname)}</strong></span>
                    <span>SC: <strong>${sc}</strong></span>
                    <span>${lockTxt}</span>
                  </div>
                </div>
                <div class="dev-user-controls">
                  ${
                    isDevUser
                      ? '<span class="dev-mono-tag" style="background:#5B5FC7;">DEV (Tối cao)</span>'
                      : role === 'admin' && !callerIsDev
                      ? '<span class="dev-mono-tag" style="opacity:0.75;">ADMIN (Cố định)</span>'
                      : `<select class="dev-role-select" data-role-select="${esc(uname)}">
                          <option value="free" ${role === 'free' ? 'selected' : ''}>FREE</option>
                          <option value="pro" ${role === 'pro' ? 'selected' : ''}>PRO</option>
                          ${callerIsDev ? `<option value="admin" ${role === 'admin' ? 'selected' : ''}>ADMIN</option>` : ''}
                        </select>
                        <button type="button" class="dev-btn" data-act="set-role" data-u="${esc(uname)}">Đổi gói</button>`
                  }
                  ${
                    isDevUser
                      ? `<span class="dev-protected-pill">⚡ Quyền DEV tối cao</span>
                         <button type="button" class="dev-btn" data-act="reset-lock" data-u="${esc(uname)}">Reset đổi tên</button>
                         ${callerIsDev ? `<button type="button" class="dev-btn dev-btn-solid" data-act="set-sc" data-u="${esc(uname)}" data-sc="${sc}">Sửa SC</button>
                         <button type="button" class="dev-btn" data-act="set-coins" data-u="${esc(uname)}">Sửa Xu</button>` : ''}`
                      : `<button type="button" class="dev-btn" data-act="reset-lock" data-u="${esc(uname)}">Reset đổi tên</button>
                         <button type="button" class="dev-btn" data-act="reset-pw" data-u="${esc(uname)}">Đặt lại MK</button>
                         <button type="button" class="dev-btn" data-act="set-sc" data-u="${esc(uname)}" data-sc="${sc}">Sửa SC</button>
                         ${callerIsDev ? `<button type="button" class="dev-btn" data-act="set-coins" data-u="${esc(uname)}">Sửa Xu</button>` : ''}
                         ${
                           isSelf || (role === 'admin' && !callerIsDev)
                             ? ''
                             : `<button type="button" class="dev-btn dev-btn-danger" data-act="delete-user" data-u="${esc(uname)}">${
                                 isConfirmDel ? 'Bấm lần nữa để XÓA!' : role === 'admin' ? 'Xóa Admin' : 'Xóa user'
                               }</button>`
                         }`
                  }
                </div>
              </div>`;
          })
          .join('');
      }

      async function loadUsers() {
        if (!usersList) return;
        usersList.innerHTML = '<div class="dev-inline-row">Đang tải danh sách người dùng…</div>';
        const res = await adminRpc('moyun_admin_list_users');
        if (!res || !res.ok) {
          const msg = (res && res.error) || 'Chưa cài hàm moyun_admin_list_users trên Supabase.';
          usersList.innerHTML = `<div class="dev-inline-row" style="color:#991b1b;">${esc(msg)}</div>`;
          return;
        }
        allUsers = Array.isArray(res.users) ? res.users : [];
        const cFree = allUsers.filter((u) => u.role === 'free').length;
        const cPro = allUsers.filter((u) => u.role === 'pro').length;
        const cAdmin = allUsers.filter((u) => u.role === 'admin').length;
        if (elTotal) elTotal.textContent = String(allUsers.length);
        if (elFree) elFree.textContent = String(cFree);
        if (elPro) elPro.textContent = String(cPro);
        if (elAdmin) elAdmin.textContent = String(cAdmin);
        renderUsers();
      }

      async function loadCodes() {
        if (!codesList) return;
        const auth = getAdminAuth();
        if (!auth) {
          codesList.innerHTML = '<div class="dev-inline-row" style="color:#991b1b;">Chỉ tài khoản ADMIN mới được phép xem kho mã.</div>';
          return;
        }
        codesList.innerHTML = '<div class="dev-inline-row">Đang tải kho mã PRO…</div>';
        const res = await window.MoyunAccount.callRpc('moyun_admin_list_codes', {
          p_username: auth.p_admin_username,
          p_token: auth.p_admin_token,
        });
        if (!res || !res.ok) {
          codesList.innerHTML = `<div class="dev-inline-row" style="color:#991b1b;">${esc((res && res.error) || 'Không tải được kho mã.')}</div>`;
          return;
        }
        const rows = Array.isArray(res.codes) ? res.codes : [];
        if (!rows.length) {
          codesList.innerHTML = '<div class="dev-inline-row">Chưa có mã PRO nào.</div>';
          return;
        }
        codesList.innerHTML = rows
          .map((r) => {
            const used = !!r.used_by;
            return `
              <div class="dev-inline-row ${used ? 'is-used' : ''}">
                <span><strong>${esc(r.code)}</strong> · ${used ? `Đã dùng: @${esc(r.used_by)}` : 'Còn trống'}</span>
                <span class="dev-actions-row">
                  ${used ? '' : `<button type="button" class="dev-btn" data-act="copy-code" data-code="${esc(r.code)}">Copy</button>`}
                  <button type="button" class="dev-btn dev-btn-danger" data-act="revoke-code" data-code="${esc(r.code)}">Xóa mã</button>
                </span>
              </div>`;
          })
          .join('');
      }

      async function loadLeaderboardRows() {
        if (!lbList) return;
        const sb = window.__moyunBridge ? window.__moyunBridge.getSupabaseClient() : null;
        if (!sb) {
          lbList.innerHTML = '<div class="dev-inline-row">Chưa kết nối Supabase.</div>';
          return;
        }
        lbList.innerHTML = '<div class="dev-inline-row">Đang tải Bảng xếp hạng…</div>';
        try {
          let { data, error } = await sb
            .from('leaderboard')
            .select('id, display_name, social_credits, role, updated_at')
            .order('social_credits', { ascending: false })
            .limit(40);
          if (error && String(error.message || '').toLowerCase().includes('role')) {
            ({ data, error } = await sb
              .from('leaderboard')
              .select('id, display_name, social_credits, updated_at')
              .order('social_credits', { ascending: false })
              .limit(40));
          }
          if (error) {
            lbList.innerHTML = `<div class="dev-inline-row" style="color:#991b1b;">${esc(error.message)}</div>`;
            return;
          }
          const rows = Array.isArray(data) ? data : [];
          if (!rows.length) {
            lbList.innerHTML = '<div class="dev-inline-row">Bảng xếp hạng đang trống.</div>';
            return;
          }
          lbList.innerHTML = rows
            .map(
              (r, idx) => `
              <div class="dev-inline-row">
                <span>#${idx + 1} <strong>${esc(r.display_name || '(Chưa đặt tên)')}</strong> · ${Number(r.social_credits || 0)} SC · [${esc(r.role || 'free')}]</span>
                <button type="button" class="dev-btn dev-btn-danger" data-act="del-lb" data-id="${esc(r.id)}">Xóa dòng</button>
              </div>`
            )
            .join('');
        } catch (err) {
          lbList.innerHTML = '<div class="dev-inline-row" style="color:#991b1b;">Lỗi tải BXH.</div>';
        }
      }

      function syncDevOnlyButtons() {
        const callerIsDev = !!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev());
        const bSync = document.getElementById('btn-dev-sync-cloud');
        const bCache = document.getElementById('btn-dev-clear-cache');
        const bGen5 = document.getElementById('btn-dev-gen-5');
        if (bSync) bSync.classList.toggle('hidden', !callerIsDev);
        if (bCache) bCache.classList.toggle('hidden', !callerIsDev);
        if (bGen5) bGen5.classList.toggle('hidden', !callerIsDev);
      }

      async function refreshAll() {
        syncDevOnlyButtons();
        updateLocalStats();
        setFb('Đang đồng bộ dữ liệu DEV Console…');
        await Promise.all([loadUsers(), loadCodes(), loadLeaderboardRows()]);
        setFb('Đã tải xong dữ liệu hệ thống.', 'ok');
      }

      function bindEvents() {
        const btnRefreshAll = document.getElementById('btn-dev-refresh-all');
        const btnReloadUsers = document.getElementById('btn-dev-reload-users');
        const btnReloadCodes = document.getElementById('btn-dev-reload-codes');
        const btnReloadLb = document.getElementById('btn-dev-reload-lb');
        const btnGen1 = document.getElementById('btn-dev-gen-1');
        const btnGen5 = document.getElementById('btn-dev-gen-5');
        const btnTestRu = document.getElementById('btn-dev-test-rankup');
        const btnSyncCloud = document.getElementById('btn-dev-sync-cloud');
        const btnClearCache = document.getElementById('btn-dev-clear-cache');

        if (btnRefreshAll) btnRefreshAll.addEventListener('click', refreshAll);

        // V100: Batch Stroke-Recognizer Self-Test across HSK 1-3 using real HanziWriter CDN data
        (function initDevStrokeBatchTester() {
          const selLv = document.getElementById('dev-st-level');
          const btnRun = document.getElementById('btn-dev-st-run');
          const btnStop = document.getElementById('btn-dev-st-stop');
          const btnCopy = document.getElementById('btn-dev-st-copy');
          const elScanned = document.getElementById('dev-st-scanned');
          const elTp = document.getElementById('dev-st-tp');
          const elFn = document.getElementById('dev-st-fn');
          const elFp = document.getElementById('dev-st-fp');
          const elStatus = document.getElementById('dev-st-status');
          const elLog = document.getElementById('dev-st-log');
          if (!btnRun || !selLv || !elLog) return;

          let abortFlag = false;
          let running = false;
          let lastReportText = '';

          const collectUniqueChars = (lvVal) => {
            const bridge = window.__moyunBridge;
            const st = bridge && bridge.state;
            const set = new Set();
            const addWord = (w) => {
              for (const ch of Array.from(String(w || ''))) {
                if (/[一-鿿]/.test(ch)) set.add(ch);
              }
            };
            if (st && st.roadmapWordsByLevel) {
              const lvs = lvVal === 'all' ? [1, 2, 3] : [Number(lvVal)];
              lvs.forEach((lv) => {
                (st.roadmapWordsByLevel[lv] || []).forEach((item) => addWord(item && item.word ? item.word : item));
              });
            }
            if (set.size === 0 && st && st.dictMap) {
              st.dictMap.forEach((rec, word) => {
                if (lvVal === 'all' || Number(rec && rec.level) === Number(lvVal)) addWord(word);
              });
            }
            return Array.from(set);
          };

          const makeUserStroke = (tpl, sx, sy, ox, oy, jitter) => {
            const S = 150;
            const cx = 300, cy = 120;
            return tpl.map((p, idx) => {
              const w = Math.sin(idx * 1.37) * jitter;
              return { x: cx + (p.x * sx + ox) * S + w, y: cy + (p.y * sy + oy) * S - w * 0.7 };
            });
          };

          const testSingleChar = async (ch, hooks) => {
            const meds = await hooks.getMedians(ch);
            if (!meds || !meds.length) return { skipped: true };

            // Case A: Slightly messy + 1.18x wider human mouse writing (should PASS)
            let pairs = [];
            for (let i = 0; i < meds.length; i++) {
              const u = makeUserStroke(meds[i], 1.18, 0.96, 0.0, 0.0, 1.4);
              const r = hooks.verify(u, meds[i], pairs, 240);
              if (!r.ok) {
                return { fn: true, char: ch, stroke: i + 1, total: meds.length, reason: r.msg || 'Rejected legit stroke' };
              }
              pairs.push({ tpl: r.T, usr: r.U });
            }

            // Case B: Reversed direction on stroke 1 (should FAIL; ignore tiny dots)
            let fpInfo = null;
            const m0 = meds[0];
            if (m0 && m0.length >= 2) {
              let len0 = 0;
              for (let k = 1; k < m0.length; k++) len0 += Math.hypot(m0[k].x - m0[k - 1].x, m0[k].y - m0[k - 1].y);
              if (len0 >= 0.22) {
                const rev = makeUserStroke(m0.slice().reverse(), 1.0, 1.0, 0, 0, 0);
                const rBad = hooks.verify(rev, m0, [], 240);
                if (rBad.ok) fpInfo = { fp: true, char: ch, stroke: 1, total: meds.length, reason: 'Lọt nét vẽ ngược chiều' };
              }
            }
            // Case C: Wildly displaced stroke 2 (offset +0.55 right, should FAIL)
            if (!fpInfo && meds.length >= 2) {
              const p0 = makeUserStroke(meds[0], 1.0, 1.0, 0, 0, 0);
              const r0 = hooks.verify(p0, meds[0], [], 240);
              if (r0.ok) {
                const bad2 = makeUserStroke(meds[1], 1.0, 1.0, 0.55, 0.15, 0);
                const rBad2 = hooks.verify(bad2, meds[1], [{ tpl: r0.T, usr: r0.U }], 240);
                if (rBad2.ok) fpInfo = { fp: true, char: ch, stroke: 2, total: meds.length, reason: 'Lọt nét lệch vị trí (+0.55)' };
              }
            }
            return fpInfo || { ok: true };
          };

          btnStop.addEventListener('click', () => {
            abortFlag = true;
            if (elStatus) elStatus.textContent = 'Đang dừng test...';
          });

          btnCopy.addEventListener('click', async () => {
            if (!lastReportText) return;
            try {
              await navigator.clipboard.writeText(lastReportText);
              if (elStatus) { elStatus.className = 'dev-feedback ok'; elStatus.textContent = 'Đã copy báo cáo test nhận nét vào clipboard!'; }
            } catch (_) {}
          });

          btnRun.addEventListener('click', async () => {
            if (running) return;
            const hooks = window.__moyunFgTestHooks;
            if (!hooks) {
              elStatus.className = 'dev-feedback err';
              elStatus.textContent = 'Không tìm thấy __moyunFgTestHooks.';
              return;
            }
            const chars = collectUniqueChars(selLv.value);
            if (chars.length === 0) {
              elStatus.className = 'dev-feedback err';
              elStatus.textContent = 'Chưa tải xong kho từ HSK. Vui lòng đợi 1–2 giây rồi bấm lại.';
              return;
            }

            running = true;
            abortFlag = false;
            btnRun.disabled = true;
            btnStop.disabled = false;
            btnCopy.disabled = true;
            elLog.innerHTML = '';
            elStatus.className = 'dev-feedback';
            elStatus.textContent = `Đang tải & quét ${chars.length} chữ Hán từ HanziWriter...`;

            let scanned = 0, skipped = 0, tp = 0, fnList = [], fpList = [];
            const CONC = 6;
            let cursor = 0;

            const worker = async () => {
              while (!abortFlag && cursor < chars.length) {
                const ch = chars[cursor++];
                const res = await testSingleChar(ch, hooks);
                scanned++;
                if (res.skipped) skipped++;
                else if (res.fn) fnList.push(res);
                else if (res.fp) { tp++; fpList.push(res); }
                else tp++;

                if (scanned % 8 === 0 || scanned === chars.length) {
                  elScanned.textContent = `${scanned} / ${chars.length}`;
                  elTp.textContent = String(tp);
                  elFn.textContent = String(fnList.length);
                  elFp.textContent = String(fpList.length);
                }
              }
            };

            await Promise.all(Array.from({ length: Math.min(CONC, chars.length) }, worker));

            elScanned.textContent = `${scanned} / ${chars.length}`;
            elTp.textContent = String(tp);
            elFn.textContent = String(fnList.length);
            elFp.textContent = String(fpList.length);

            const tested = Math.max(1, scanned - skipped);
            const passRate = ((tp / tested) * 100).toFixed(1);
            elStatus.className = fnList.length === 0 && fpList.length === 0 ? 'dev-feedback ok' : 'dev-feedback';
            elStatus.textContent =
              `${abortFlag ? 'Đã dừng sớm' : 'Hoàn tất'}: ${scanned}/${chars.length} chữ (bỏ qua CDN: ${skipped}) · Pass viết chuẩn: ${passRate}% · Chặn oan (FN): ${fnList.length} · Lọt sai (FP): ${fpList.length}`;

            const rows = [];
            fnList.forEach((x) => {
              rows.push(`<div class="dev-inline-row"><span style="font-weight:700;color:#991b1b;">[FN · Chặn oan] ${x.char} (nét ${x.stroke}/${x.total})</span><span>${x.reason}</span></div>`);
            });
            fpList.forEach((x) => {
              rows.push(`<div class="dev-inline-row"><span style="font-weight:700;color:#92400e;">[FP · Lọt sai] ${x.char} (nét ${x.stroke}/${x.total})</span><span>${x.reason}</span></div>`);
            });
            if (rows.length === 0) {
              elLog.innerHTML = `<div class="dev-inline-row" style="color:#166534;">✓ 100% chữ đã quét đều qua chuẩn cả viết tay hơi rộng lẫn chặn nét sai!</div>`;
            } else {
              elLog.innerHTML = rows.slice(0, 120).join('') + (rows.length > 120 ? `<div class="dev-inline-row">… và ${rows.length - 120} mục khác (bấm Copy báo cáo để xem đầy đủ)</div>` : '');
            }

            lastReportText =
              `[STROKE TEST HSK=${selLv.value}] Scanned=${scanned}/${chars.length}, Skipped=${skipped}, TP=${tp} (${passRate}%), FN=${fnList.length}, FP=${fpList.length}\n` +
              fnList.map((x) => `FN | ${x.char} | stroke ${x.stroke}/${x.total} | ${x.reason}`).join('\n') +
              (fnList.length && fpList.length ? '\n' : '') +
              fpList.map((x) => `FP | ${x.char} | stroke ${x.stroke}/${x.total} | ${x.reason}`).join('\n');

            running = false;
            btnRun.disabled = false;
            btnStop.disabled = true;
            btnCopy.disabled = false;
          });
        })();
        if (btnReloadUsers) btnReloadUsers.addEventListener('click', loadUsers);
        if (btnReloadCodes) btnReloadCodes.addEventListener('click', loadCodes);
        if (btnReloadLb) btnReloadLb.addEventListener('click', loadLeaderboardRows);
        if (searchInput) searchInput.addEventListener('input', renderUsers);

        if (btnGen1) {
          btnGen1.addEventListener('click', async () => {
            const auth = getAdminAuth();
            if (!auth) return;
            const q = window.MoyunAccount.checkAdminCodeQuota ? window.MoyunAccount.checkAdminCodeQuota(1) : { ok: true };
            if (!q.ok) { setFb(q.error, 'err'); return; }
            setFb('Đang tạo 1 mã PRO…');
            const res = await window.MoyunAccount.callRpc('moyun_admin_generate_codes', {
              p_username: auth.p_admin_username,
              p_token: auth.p_admin_token,
              p_count: 1,
            });
            if (res && res.ok) {
              if (window.MoyunAccount.recordAdminCodeQuota) window.MoyunAccount.recordAdminCodeQuota(1);
              setFb('Đã tạo 1 mã PRO mới!', 'ok');
              loadCodes();
            } else {
              setFb((res && res.error) || 'Tạo mã thất bại.', 'err');
            }
          });
        }
        if (btnGen5) {
          btnGen5.addEventListener('click', async () => {
            const auth = getAdminAuth();
            if (!auth) return;
            const q = window.MoyunAccount.checkAdminCodeQuota ? window.MoyunAccount.checkAdminCodeQuota(5) : { ok: true };
            if (!q.ok) { setFb(q.error, 'err'); return; }
            setFb('Đang tạo 5 mã PRO…');
            const res = await window.MoyunAccount.callRpc('moyun_admin_generate_codes', {
              p_username: auth.p_admin_username,
              p_token: auth.p_admin_token,
              p_count: 5,
            });
            if (res && res.ok) {
              if (window.MoyunAccount.recordAdminCodeQuota) window.MoyunAccount.recordAdminCodeQuota(5);
              setFb('Đã tạo 5 mã PRO mới!', 'ok');
              loadCodes();
            } else {
              setFb((res && res.error) || 'Tạo mã thất bại.', 'err');
            }
          });
        }

        const rankSelect = document.getElementById('dev-rank-select');
        if (rankSelect && window.__moyunBridge && window.__moyunBridge.getRankTiers) {
          const tiers = window.__moyunBridge.getRankTiers();
          if (tiers.length) {
            rankSelect.innerHTML =
              '<option value="">Tự động (+1 bậc)</option>' +
              tiers.map((t, i) => `<option value="${i}">${esc(t.zh)} / ${esc(t.en)}</option>`).join('');
          }
        }

        if (btnTestRu) {
          btnTestRu.addEventListener('click', () => {
            if (window.__moyunBridge && window.__moyunBridge.previewRankUp) {
              const val = rankSelect ? rankSelect.value : '';
              window.__moyunBridge.previewRankUp(val);
            }
          });
        }

        const btnTestDevIntro = document.getElementById('btn-dev-test-dev-intro');
        if (btnTestDevIntro) {
          btnTestDevIntro.addEventListener('click', () => {
            const dispName = (window.__moyunBridge && window.__moyunBridge.state && window.__moyunBridge.state.userProfile && window.__moyunBridge.state.userProfile.name)
              || (window.MoyunAccount && window.MoyunAccount.getUsername && window.MoyunAccount.getUsername())
              || 'Developer';
            if (typeof window.playDevLoginIntro === 'function') window.playDevLoginIntro(dispName);
          });
        }

        const btnTestAdminIntro = document.getElementById('btn-dev-test-admin-intro');
        if (btnTestAdminIntro) {
          btnTestAdminIntro.addEventListener('click', () => {
            const dispName = (window.__moyunBridge && window.__moyunBridge.state && window.__moyunBridge.state.userProfile && window.__moyunBridge.state.userProfile.name)
              || (window.MoyunAccount && window.MoyunAccount.getUsername && window.MoyunAccount.getUsername())
              || 'Admin';
            if (typeof window.playAdminLoginIntro === 'function') window.playAdminLoginIntro(dispName);
          });
        }

        if (btnSyncCloud) {
          btnSyncCloud.addEventListener('click', async () => {
            if (!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev())) {
              setFb('Chỉ Developer (DEV) mới được dùng Sync Cloud hệ thống.', 'err');
              return;
            }
            if (window.MoyunAccount && window.MoyunAccount.saveCloudNow) {
              const ok = await window.MoyunAccount.saveCloudNow(false);
              setFb(ok ? 'Đã đồng bộ Cloud thành công!' : 'Sync Cloud thất bại.', ok ? 'ok' : 'err');
            }
          });
        }

        if (btnClearCache) {
          btnClearCache.addEventListener('click', () => {
            if (!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev())) {
              setFb('Chỉ Developer (DEV) mới được dọn cache hệ thống.', 'err');
              return;
            }
            let removed = 0;
            const keepPrefixes = ['moyun_account_session', 'moyun_user_profile', 'moyun_practice', 'moyun_radicals', 'moyun_starred', 'moyun_bg_quality', 'moyun_last_name_change'];
            const keys = [];
            for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
            keys.forEach((k) => {
              if (!keepPrefixes.some((p) => k.startsWith(p))) {
                try {
                  localStorage.removeItem(k);
                  removed++;
                } catch (_) {}
              }
            });
            updateLocalStats();
            setFb(`Đã dọn ${removed} mục cache tạm (giữ nguyên tài khoản & tiến trình).`, 'ok');
          });
        }

        if (usersList) {
          usersList.addEventListener('click', async (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
            if (!btn) return;
            const act = btn.getAttribute('data-act');
            const u = btn.getAttribute('data-u');
            if (!u) return;

            if (act === 'set-role') {
              const targetRoleRow = allUsers.find((x) => String(x.username || '').toLowerCase() === String(u || '').toLowerCase());
              if (targetRoleRow && targetRoleRow.role === 'dev') {
                setFb('Tài khoản DEV được bảo vệ, không thể đổi gói.', 'err');
                return;
              }
              const sel = usersList.querySelector(`[data-role-select="${CSS.escape(u)}"]`);
              const newRole = sel ? sel.value : 'free';
              const callerIsDev = !!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev());
              if (newRole !== 'free' && newRole !== 'pro' && !(callerIsDev && newRole === 'admin')) {
                setFb('Chỉ được đổi giữa gói FREE và PRO.', 'err');
                return;
              }
              setFb(`Đang đổi gói @${u} → ${newRole.toUpperCase()}…`);
              const res = await adminRpc('moyun_admin_set_role', { p_target_username: u, p_new_role: newRole });
              if (res && res.ok) {
                setFb(`Đã đổi gói @${u} thành ${newRole.toUpperCase()}.`, 'ok');
                loadUsers();
              } else {
                setFb((res && res.error) || 'Đổi gói thất bại.', 'err');
              }
            } else if (act === 'reset-lock') {
              setFb(`Đang mở khóa đổi tên cho @${u}…`);
              const res = await adminRpc('moyun_admin_reset_name_lock', { p_target_username: u });
              if (res && res.ok) {
                if (window.MoyunAccount && window.MoyunAccount.getUsername() === u) {
                  window.MoyunAccount.clearLocalNameLock();
                }
                setFb(`Đã reset khóa đổi tên 7 ngày cho @${u}.`, 'ok');
                loadUsers();
              } else {
                setFb((res && res.error) || 'Reset khóa thất bại.', 'err');
              }
            } else if (act === 'reset-pw') {
              const npw = window.prompt(`Nhập mật khẩu mới cho @${u} (tối thiểu 4 ký tự):`);
              if (npw === null) return;
              if (npw.length < 4) {
                setFb('Mật khẩu mới cần tối thiểu 4 ký tự.', 'err');
                return;
              }
              setFb(`Đang đặt lại mật khẩu cho @${u}…`);
              const res = await adminRpc('moyun_admin_reset_password', { p_target_username: u, p_new_password: npw });
              if (res && res.ok) {
                setFb(`Đã đặt lại mật khẩu cho @${u} thành công!`, 'ok');
              } else {
                setFb((res && res.error) || 'Đặt lại mật khẩu thất bại.', 'err');
              }
            } else if (act === 'set-sc') {
              const targetScRow = allUsers.find((x) => String(x.username || '').toLowerCase() === String(u || '').toLowerCase());
              const callerIsDev = !!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev());
              const me = window.MoyunAccount && window.MoyunAccount.getSession ? window.MoyunAccount.getSession() : null;
              const isSelfTarget = !!(me && String(me.username || '').toLowerCase() === String(u || '').toLowerCase());
              if (targetScRow && targetScRow.role === 'dev' && !callerIsDev) {
                setFb('Tài khoản DEV được bảo vệ, chỉ riêng DEV mới có quyền sửa SC.', 'err');
                return;
              }
              const curSc = btn.getAttribute('data-sc') || '0';
              const nextRaw = window.prompt(`Nhập điểm Social Credits mới cho @${u}:`, curSc);
              if (nextRaw === null) return;
              const nextSc = parseInt(nextRaw, 10);
              if (Number.isNaN(nextSc) || nextSc < 0) {
                setFb('Điểm SC phải là số nguyên >= 0.', 'err');
                return;
              }
              setFb(`Đang cập nhật SC của @${u} → ${nextSc}…`);
              const res = await adminRpc('moyun_admin_set_sc', { p_target_username: u, p_social_credits: nextSc });
              if ((res && res.ok) || (callerIsDev && isSelfTarget)) {
                if (isSelfTarget) {
                  if (window.__moyunBridge && window.__moyunBridge.setSocialCreditsSilent) {
                    window.__moyunBridge.setSocialCreditsSilent(nextSc);
                  }
                  if (window.MoyunTitles && window.MoyunTitles.renderOwn) window.MoyunTitles.renderOwn();
                  if (window.ProfileFrameEngine && window.ProfileFrameEngine.syncOwnProfileUi) {
                    window.ProfileFrameEngine.syncOwnProfileUi();
                  }
                  if (window.__moyunSyncLbNow) window.__moyunSyncLbNow();
                  if (window.MoyunAccount && window.MoyunAccount.syncCloudNow) {
                    try { await window.MoyunAccount.syncCloudNow(); } catch (_) {}
                  }
                }
                setFb(
                  res && res.ok
                    ? `Đã cập nhật SC của @${u} thành ${nextSc}.`
                    : `Đã cập nhật SC DEV (@${u}) thành ${nextSc} (đồng bộ Cloud & BXH).`,
                  'ok'
                );
                loadUsers();
                loadLeaderboardRows();
              } else {
                setFb((res && res.error) || 'Cập nhật SC thất bại.', 'err');
              }
            } else if (act === 'set-coins') {
              const callerIsDev = !!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev());
              if (!callerIsDev) {
                setFb('Chỉ Developer (DEV) mới có quyền chỉnh Mực Xu.', 'err');
                return;
              }
              const nextRaw = window.prompt(`Nhập số Mực Xu (墨币) mới cho @${u}:`, '9999');
              if (nextRaw === null) return;
              const nextCoins = parseInt(nextRaw, 10);
              if (Number.isNaN(nextCoins) || nextCoins < 0) {
                setFb('Số Mực Xu phải là số nguyên >= 0.', 'err');
                return;
              }
              setFb(`Đang cập nhật Mực Xu của @${u} → ${nextCoins}…`);
              const res = await adminRpc('moyun_admin_set_coins', { p_target_username: u, p_coins: nextCoins });
              const me = window.MoyunAccount && window.MoyunAccount.getSession ? window.MoyunAccount.getSession() : null;
              const isSelfTarget = !!(me && String(me.username || '').toLowerCase() === String(u || '').toLowerCase());
              if (res && res.ok) {
                if (isSelfTarget) {
                  try {
                    const rawSh = localStorage.getItem('moyun_shop_v1');
                    const sh = rawSh ? JSON.parse(rawSh) : { coins: 0, owned: ['ink_default', 'brush_normal', 'burst_default'], equipped: { ink: 'ink_default', brush: 'brush_normal', burst: 'burst_default', frame: null } };
                    sh.coins = nextCoins;
                    sh.updatedAt = Date.now();
                    localStorage.setItem('moyun_shop_v1', JSON.stringify(sh));
                  } catch (_) {}
                  if (window.MoyunBatch2 && window.MoyunBatch2.syncAllUi) window.MoyunBatch2.syncAllUi();
                  if (typeof window.__moyunShopSync === 'function') window.__moyunShopSync();
                }
                setFb(`Đã đặt Mực Xu của @${u} thành ${nextCoins} 墨币!`, 'ok');
              } else {
                setFb((res && res.error) || 'Cập nhật Mực Xu thất bại (hãy chạy SQL moyun_admin_set_coins trên Supabase).', 'err');
              }
            } else if (act === 'delete-user') {
              const targetRow = allUsers.find((x) => String(x.username || '').toLowerCase() === String(u || '').toLowerCase());
              const callerIsDev = !!(window.MoyunAccount && window.MoyunAccount.isDev && window.MoyunAccount.isDev());
              if (targetRow && targetRow.role === 'dev') {
                setFb('Không thể xóa tài khoản DEV.', 'err');
                return;
              }
              if (targetRow && targetRow.role === 'admin' && !callerIsDev) {
                setFb('Chỉ Developer (DEV) mới có quyền xóa tài khoản ADMIN.', 'err');
                return;
              }
              if (pendingDeleteUser !== u) {
                pendingDeleteUser = u;
                renderUsers();
                setFb(`Bấm lại nút xóa của @${u} để xác nhận xóa vĩnh viễn.`, 'err');
                return;
              }
              pendingDeleteUser = null;
              setFb(`Đang xóa tài khoản @${u}…`);
              const res = await adminRpc('moyun_admin_delete_user', { p_target_username: u });
              if (res && res.ok) {
                if (res.deleted_count === 0) {
                  setFb(`Supabase báo ok nhưng 0 dòng bị xóa cho @${u} — hãy chạy lại SQL sửa RLS/ROW_COUNT.`, 'err');
                } else {
                  setFb(`Đã xóa vĩnh viễn @${u} khỏi hệ thống.`, 'ok');
                }
                await loadUsers();
                loadLeaderboardRows();
              } else {
                setFb((res && res.error) || 'Xóa user thất bại.', 'err');
              }
            }
          });
        }

        if (codesList) {
          codesList.addEventListener('click', async (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('[data-act]') : null;
            if (!btn) return;
            const act = btn.getAttribute('data-act');
            const code = btn.getAttribute('data-code');
            if (!code) return;
            if (act === 'copy-code') {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(code).then(() => {
                  btn.textContent = 'Đã chép';
                  setTimeout(() => { btn.textContent = 'Copy'; }, 1200);
                }).catch(() => {});
              }
            } else if (act === 'revoke-code') {
              const res = await adminRpc('moyun_admin_revoke_code', { p_code: code });
              if (res && res.ok) {
                setFb(`Đã thu hồi & xóa mã ${code}.`, 'ok');
                loadCodes();
              } else {
                setFb((res && res.error) || 'Xóa mã thất bại.', 'err');
              }
            }
          });
        }

        if (lbList) {
          lbList.addEventListener('click', async (ev) => {
            const btn = ev.target && ev.target.closest ? ev.target.closest('[data-act="del-lb"]') : null;
            if (!btn) return;
            const rowId = btn.getAttribute('data-id');
            if (!rowId) return;
            const res = await adminRpc('moyun_admin_delete_lb_row', { p_row_id: rowId });
            if (res && res.ok) {
              setFb('Đã xóa dòng khỏi Bảng xếp hạng.', 'ok');
              loadLeaderboardRows();
              if (window.__moyunBridge && window.__moyunBridge.refreshLeaderboard) {
                window.__moyunBridge.refreshLeaderboard();
              }
            } else {
              setFb((res && res.error) || 'Xóa dòng BXH thất bại.', 'err');
            }
          });
        }
      }

      bindEvents();
      window.MoyunDevConsole = { onEnter: refreshAll, refreshAll };
    })();

      // Mobile touch swipe left/right on the animation stage to switch modes
      let touchStartX = 0;
      let touchStartY = 0;
      stageFrame.addEventListener('touchstart', (e) => {
        if (!e.touches || !e.touches[0]) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
      }, { passive: true });
      stageFrame.addEventListener('touchend', (e) => {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        const dx = e.changedTouches[0].clientX - touchStartX;
        const dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.4) {
          const i = ORDER.indexOf(currentKey);
          renderGuide(ORDER[(i + (dx < 0 ? 1 : -1) + ORDER.length) % ORDER.length]);
        }
      }, { passive: true });
    })();

    // ============================================================
    // V2.3: HEADER SETTINGS POPOVER ([⚙]) + FRAMELESS RIGHT-SIDE MASCOT (灵宠 · 8 EXPRESSIONS)
    // ============================================================
    (function () {
      // 1. Settings Gear Popover ([⚙] Tiêu chuẩn / Cao)
      const btnBgSettings = document.getElementById('btn-open-bg-settings');
      const bgPopover = document.getElementById('bg-fx-popover');
      if (btnBgSettings && bgPopover) {
        function closeBgPop() {
          bgPopover.classList.add('hidden');
          btnBgSettings.setAttribute('aria-expanded', 'false');
        }
        btnBgSettings.addEventListener('click', (e) => {
          e.stopPropagation();
          const willOpen = bgPopover.classList.contains('hidden');
          if (willOpen && window.innerWidth <= 768) {
            const rect = btnBgSettings.getBoundingClientRect();
            const topPx = Math.max(54, Math.min(Math.round(rect.bottom + 8), window.innerHeight - 240));
            bgPopover.style.setProperty('top', topPx + 'px', 'important');
          } else if (!willOpen || window.innerWidth > 768) {
            bgPopover.style.removeProperty('top');
          }
          bgPopover.classList.toggle('hidden', !willOpen);
          btnBgSettings.setAttribute('aria-expanded', String(willOpen));
        });
        bgPopover.addEventListener('click', (e) => e.stopPropagation());
        document.addEventListener('click', closeBgPop);
        document.addEventListener('keydown', (e) => {
          if (e.key === 'Escape') closeBgPop();
        });
      }

      // 2. Virtual Mascot Engine (灵宠 · 白眉猫仙 & 鼠道友 · PRO/ADMIN)
      const STORAGE_KEY = 'moyun_study_buddy_v1';

      function getFaceSvg(mascot, expr) {
        const isCat = mascot === 'cat';
        const eyeY = 49;
        const leftX = isCat ? 44 : 44.5;
        const rightX = isCat ? 66 : 65.5;
        const noseHtml = isCat
          ? '<polygon points="55,54.5 52.4,51.8 57.6,51.8" fill="#d97b72"/>'
          : '<ellipse cx="55" cy="54" rx="3.4" ry="2.4" fill="#d97b72"/>';

        const normalMouth = isCat
          ? '<path d="M50.5 57 Q53 59.5 55 56.5 Q57 59.5 59.5 57" stroke="#241f1a" stroke-width="1.8" stroke-linecap="round" fill="none"/>'
          : '<path d="M49.5 58.5 Q55 62.5 60.5 58.5" stroke="#211d18" stroke-width="1.9" stroke-linecap="round" fill="none"/><rect x="53.3" y="59.4" width="3.4" height="3.2" rx="0.8" fill="#ffffff" stroke="#211d18" stroke-width="1.1"/>';

        if (expr === 'sad') {
          return `
            <path d="M38 43 L48 45.5 M72 43 L62 45.5" stroke="#5b5044" stroke-width="2" stroke-linecap="round"/>
            <circle cx="${leftX}" cy="${eyeY + 1}" r="3.6" fill="#1d1814"/>
            <circle cx="${leftX - 1}" cy="${eyeY - 0.3}" r="1.4" fill="#ffffff"/>
            <circle cx="${leftX + 1.1}" cy="${eyeY + 2}" r="1.1" fill="#8fd3ff"/>
            <circle cx="${rightX}" cy="${eyeY + 1}" r="3.6" fill="#1d1814"/>
            <circle cx="${rightX - 1}" cy="${eyeY - 0.3}" r="1.4" fill="#ffffff"/>
            <circle cx="${rightX + 1.1}" cy="${eyeY + 2}" r="1.1" fill="#8fd3ff"/>
            <path class="buddy-tear-anim" d="M${leftX - 1} 54 C${leftX - 2.5} 58 ${leftX + 0.5} 58 ${leftX - 1} 54 Z" fill="#6ec6ff"/>
            <path class="buddy-tear-anim" d="M${rightX + 1} 54 C${rightX - 0.5} 58 ${rightX + 2.5} 58 ${rightX + 1} 54 Z" fill="#6ec6ff"/>
            ${noseHtml}
            <path d="M50.5 60 Q55 56.5 59.5 60" stroke="#241f1a" stroke-width="1.9" stroke-linecap="round" fill="none"/>
          `;
        }

        if (expr === 'angry') {
          return `
            <ellipse cx="36" cy="56" rx="5.5" ry="3.2" fill="#e05246" opacity="0.65"/>
            <ellipse cx="74" cy="56" rx="5.5" ry="3.2" fill="#e05246" opacity="0.65"/>
            <path d="M39 44 L49 48 M71 44 L61 48" stroke="#241f1a" stroke-width="2.4" stroke-linecap="round"/>
            <circle cx="${leftX}" cy="${eyeY + 1}" r="3.2" fill="#1d1814"/>
            <circle cx="${rightX}" cy="${eyeY + 1}" r="3.2" fill="#1d1814"/>
            ${noseHtml}
            <path d="M49.5 59.5 Q52.5 56.5 55 59 Q57.5 56.5 60.5 59.5" stroke="#241f1a" stroke-width="2" stroke-linecap="round" fill="none"/>
            <!-- Red anger vein mark 💢 -->
            <g class="buddy-fx-float" stroke="#cf3226" stroke-width="2.2" stroke-linecap="round" fill="none">
              <path d="M84 22 L87 25 L84 28"/>
              <path d="M93 22 L90 25 L93 28"/>
              <path d="M86 19 L88.5 22 L91 19"/>
              <path d="M86 31 L88.5 28 L91 31"/>
            </g>
          `;
        }

        if (expr === 'confused') {
          return `
            <path d="M39 43 Q44 40 49 43.5" stroke="#4a4035" stroke-width="1.8" stroke-linecap="round" fill="none"/>
            <path d="M61 45 L71 43" stroke="#4a4035" stroke-width="1.8" stroke-linecap="round"/>
            <circle cx="${leftX}" cy="${eyeY}" r="4.2" fill="#ffffff" stroke="#1d1814" stroke-width="1.8"/>
            <circle cx="${leftX}" cy="${eyeY}" r="1.7" fill="#1d1814"/>
            <circle cx="${rightX}" cy="${eyeY + 1}" r="2.6" fill="#1d1814"/>
            <circle cx="${rightX + 0.8}" cy="${eyeY}" r="0.9" fill="#ffffff"/>
            ${noseHtml}
            <path d="M51 59 Q55 57.5 59 59.5" stroke="#241f1a" stroke-width="1.8" stroke-linecap="round" fill="none"/>
            <!-- Floating ??? -->
            <text class="buddy-fx-float" x="80" y="29" font-family="Be Vietnam Pro, sans-serif" font-size="14" font-weight="800" fill="#b5382a">???</text>
          `;
        }

        if (expr === 'sleepy') {
          return `
            <path d="M39 50 Q44 52.5 49 50" stroke="#241f1a" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            <path d="M61 50 Q66 52.5 71 50" stroke="#241f1a" stroke-width="2.2" stroke-linecap="round" fill="none"/>
            ${noseHtml}
            <ellipse cx="55" cy="59" rx="2.6" ry="3.1" fill="#d97b72" stroke="#241f1a" stroke-width="1.4"/>
            <!-- Floating Zzz -->
            <g class="buddy-fx-float" font-family="Be Vietnam Pro, sans-serif" font-weight="800" fill="#466885">
              <text x="80" y="30" font-size="11">Z</text>
              <text x="88" y="23" font-size="9" opacity="0.82">z</text>
              <text x="94" y="17" font-size="7.5" opacity="0.64">z</text>
            </g>
          `;
        }

        if (expr === 'happy') {
          return `
            <ellipse cx="35" cy="55.5" rx="5.5" ry="3.2" fill="#ea8a7e" opacity="0.65"/>
            <ellipse cx="75" cy="55.5" rx="5.5" ry="3.2" fill="#ea8a7e" opacity="0.65"/>
            <path d="M39 50 Q44 44.5 49 50" stroke="#1d1814" stroke-width="2.4" stroke-linecap="round" fill="none"/>
            <path d="M61 50 Q66 44.5 71 50" stroke="#1d1814" stroke-width="2.4" stroke-linecap="round" fill="none"/>
            ${noseHtml}
            <path d="M49.5 57 Q55 64 60.5 57 Z" fill="#e07c72" stroke="#241f1a" stroke-width="1.6" stroke-linejoin="round"/>
          `;
        }

        if (expr === 'sparkle') {
          return `
            <ellipse cx="35" cy="55.5" rx="5.2" ry="3" fill="#ea8a7e" opacity="0.6"/>
            <ellipse cx="75" cy="55.5" rx="5.2" ry="3" fill="#ea8a7e" opacity="0.6"/>
            <!-- Golden Star Eyes ★ ★ -->
            <polygon points="${leftX},43.5 ${leftX + 1.6},47.4 ${leftX + 5.6},47.8 ${leftX + 2.5},50.3 ${leftX + 3.4},54.2 ${leftX},52 ${leftX - 3.4},54.2 ${leftX - 2.5},50.3 ${leftX - 5.6},47.8 ${leftX - 1.6},47.4" fill="#eab326" stroke="#241f1a" stroke-width="1.1"/>
            <polygon points="${rightX},43.5 ${rightX + 1.6},47.4 ${rightX + 5.6},47.8 ${rightX + 2.5},50.3 ${rightX + 3.4},54.2 ${rightX},52 ${rightX - 3.4},54.2 ${rightX - 2.5},50.3 ${rightX - 5.6},47.8 ${rightX - 1.6},47.4" fill="#eab326" stroke="#241f1a" stroke-width="1.1"/>
            ${noseHtml}
            <path d="M49 57.5 Q55 64.5 61 57.5 Z" fill="#e07c72" stroke="#241f1a" stroke-width="1.6" stroke-linejoin="round"/>
            <text class="buddy-fx-float" x="82" y="27" font-size="13" fill="#d99b18">✦</text>
          `;
        }

        if (expr === 'tears_joy') {
          return `
            <ellipse cx="35" cy="56" rx="5.4" ry="3.2" fill="#ea8a7e" opacity="0.64"/>
            <ellipse cx="75" cy="56" rx="5.4" ry="3.2" fill="#ea8a7e" opacity="0.64"/>
            <!-- Laughing > < eyes -->
            <path d="M39 46.5 L48 49.5 L39 52.5" stroke="#1d1814" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <path d="M71 46.5 L62 49.5 L71 52.5" stroke="#1d1814" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
            <!-- Twin shimmering tears of joy -->
            <path class="buddy-tear-anim" d="M37 51 C33 56 35 61 38 58 C40 56 39 53 37 51 Z" fill="#63c5ff" stroke="#2986cc" stroke-width="0.9"/>
            <path class="buddy-tear-anim" d="M73 51 C77 56 75 61 72 58 C70 56 71 53 73 51 Z" fill="#63c5ff" stroke="#2986cc" stroke-width="0.9"/>
            ${noseHtml}
            <path d="M49 57.5 Q55 65 61 57.5 Z" fill="#e07c72" stroke="#241f1a" stroke-width="1.6" stroke-linejoin="round"/>
          `;
        }

        if (expr === 'smug') {
          return `
            <circle cx="${leftX}" cy="${eyeY}" r="3.4" fill="#1d1814"/>
            <circle cx="${leftX + 1.1}" cy="${eyeY - 1.2}" r="1.2" fill="#ffffff"/>
            <path d="M61 49.5 Q66 46 71 49.5" stroke="#1d1814" stroke-width="2.3" stroke-linecap="round" fill="none"/>
            ${noseHtml}
            <path d="M51 58.5 Q56 60.5 61.5 56.5" stroke="#241f1a" stroke-width="1.9" stroke-linecap="round" fill="none"/>
          `;
        }

        // Default normal blinking face
        return `
          <g class="buddy-eye-group">
            <circle cx="${leftX}" cy="${eyeY}" r="${isCat ? 3.4 : 3.7}" fill="#1d1814"/>
            <circle cx="${leftX + 1.2}" cy="${eyeY - 1.3}" r="${isCat ? 1.2 : 1.35}" fill="#ffffff"/>
            <circle cx="${rightX}" cy="${eyeY}" r="${isCat ? 3.4 : 3.7}" fill="#1d1814"/>
            <circle cx="${rightX + 1.2}" cy="${eyeY - 1.3}" r="${isCat ? 1.2 : 1.35}" fill="#ffffff"/>
          </g>
          ${noseHtml}
          ${normalMouth}
        `;
      }

      const MODE_OUTFITS = {
        song: {
          shadow: '#d9c596',
          catRobe: '#f5e4b8', catTrim: '#c8942a', catSash: '#b5382a', catKnot: '#f0c44d',
          catCrown: '#e5b33d', catPin: '#c8942a', catDot: '#b5382a',
          mouseRobe: '#d8b464', mouseLapel: '#fffaf0', mouseTrim: '#2b2215',
          mouseBelt: '#2b2215', mouseBuckle: '#f0c44d', mouseCap: '#241d15',
          mouseCapTrim: '#e5b33d', mouseFan: '#fff5d6', mouseFanRib: '#b8861e',
          glasses: false,
        },
        article: {
          shadow: '#b8d1c2',
          catRobe: '#cce3d4', catTrim: '#2a6b52', catSash: '#1f5440', catKnot: '#e5c158',
          catCrown: '#3d8c6d', catPin: '#214536', catDot: '#d4a63a',
          mouseRobe: '#447962', mouseLapel: '#f3fbf6', mouseTrim: '#214536',
          mouseBelt: '#1d4032', mouseBuckle: '#d9b44a', mouseCap: '#214536',
          mouseCapTrim: '#8fd1b5', mouseFan: '#e8f7ee', mouseFanRib: '#2d6e53',
          glasses: false,
        },
        roadmap: {
          shadow: '#bccdde',
          catRobe: '#d2e2f0', catTrim: '#355876', catSash: '#27445e', catKnot: '#e5b84b',
          catCrown: '#5b8ab3', catPin: '#355876', catDot: '#c9932c',
          mouseRobe: '#4f7494', mouseLapel: '#f4f9fd', mouseTrim: '#d49e2d',
          mouseBelt: '#2b455c', mouseBuckle: '#e5b84b', mouseCap: '#2d4861',
          mouseCapTrim: '#e2ae3b', mouseFan: '#eef5fc', mouseFanRib: '#4c7394',
          glasses: false,
        },
        radicals: {
          shadow: '#cfcfc7',
          catRobe: '#e3e2db', catTrim: '#A63434', catSash: '#A63434', catKnot: '#262626',
          catCrown: '#4a4a46', catPin: '#A63434', catDot: '#A63434',
          mouseRobe: '#6c6c66', mouseLapel: '#fafaf7', mouseTrim: '#A63434',
          mouseBelt: '#262626', mouseBuckle: '#c44545', mouseCap: '#2e2e2b',
          mouseCapTrim: '#c94c4c', mouseFan: '#f7f7f2', mouseFanRib: '#A63434',
          glasses: false,
        },
        starred: {
          shadow: '#c8cbe8',
          catRobe: '#dfe2fa', catTrim: '#5B5FC7', catSash: '#3d4196', catKnot: '#f2c94c',
          catCrown: '#7378db', catPin: '#4A4EB5', catDot: '#f2c94c',
          mouseRobe: '#5f64bd', mouseLapel: '#f5f6ff', mouseTrim: '#f2c94c',
          mouseBelt: '#2f3266', mouseBuckle: '#f2c94c', mouseCap: '#2f3266',
          mouseCapTrim: '#a8acf5', mouseFan: '#eef0ff', mouseFanRib: '#5B5FC7',
          glasses: false,
        },
        dev: {
          shadow: '#d4d4d8',
          catRobe: '#e4e4e7', catTrim: '#18181b', catSash: '#27272a', catKnot: '#fafafa',
          catCrown: '#3f3f46', catPin: '#18181b', catDot: '#71717a',
          mouseRobe: '#3f3f46', mouseLapel: '#ffffff', mouseTrim: '#18181b',
          mouseBelt: '#18181b', mouseBuckle: '#e4e4e7', mouseCap: '#18181b',
          mouseCapTrim: '#a1a1aa', mouseFan: '#f4f4f5', mouseFanRib: '#27272a',
          glasses: true,
        },
      };

      function getCurrentModeKey() {
        const m = (document.body && document.body.getAttribute('data-mode')) || 'song';
        return MODE_OUTFITS[m] ? m : 'song';
      }

      function buildMascotSvg(mascot, expr = 'normal') {
        const face = getFaceSvg(mascot, expr);
        const pal = MODE_OUTFITS[getCurrentModeKey()] || MODE_OUTFITS.song;
        const devGlasses = pal.glasses
          ? `<g stroke="#18181b" stroke-width="1.8" fill="rgba(255,255,255,0.28)">
               <rect x="36.5" y="43.5" width="14.5" height="10.5" rx="2.5"/>
               <rect x="59" y="43.5" width="14.5" height="10.5" rx="2.5"/>
               <line x1="51" y1="48.5" x2="59" y2="48.5"/>
             </g>`
          : '';

        if (mascot === 'mouse') {
          return `
            <svg viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg">
              <ellipse cx="55" cy="97" rx="34" ry="7" fill="${pal.shadow}" opacity="0.5"/>
              <!-- Mode-matched Ancient Chinese Hanfu Robe -->
              <path d="M25 95 C26 74 37 66 55 66 C73 66 84 74 85 95 Z" fill="${pal.mouseRobe}" stroke="#211d18" stroke-width="2.4" stroke-linejoin="round"/>
              <path d="M40 67 L58 84 L70 67" fill="${pal.mouseLapel}" stroke="#211d18" stroke-width="2" stroke-linejoin="round"/>
              <path d="M43 67 L58 81" stroke="${pal.mouseTrim}" stroke-width="2.2" stroke-linecap="round"/>
              <path d="M31 86 Q55 91 79 86" stroke="${pal.mouseBelt}" stroke-width="4" stroke-linecap="round"/>
              <rect x="51" y="85" width="8" height="6" rx="2" fill="${pal.mouseBuckle}" stroke="#211d18" stroke-width="1.3"/>
              <!-- Mode-matched Folding Fan -->
              <path d="M77 83 L95 72 A18 18 0 0 0 80 58 Z" fill="${pal.mouseFan}" stroke="#211d18" stroke-width="1.9" stroke-linejoin="round"/>
              <path d="M77 83 L88 64 M77 83 L92 68" stroke="${pal.mouseFanRib}" stroke-width="1.05" stroke-linecap="round"/>
              <!-- Round Mouse Ears -->
              <circle cx="29" cy="34" r="13.5" fill="#e9e2d4" stroke="#211d18" stroke-width="2.5"/>
              <circle cx="29" cy="34" r="7.5" fill="#f0bfb4" opacity="0.78"/>
              <circle cx="81" cy="34" r="13.5" fill="#e9e2d4" stroke="#211d18" stroke-width="2.5"/>
              <circle cx="81" cy="34" r="7.5" fill="#f0bfb4" opacity="0.78"/>
              <!-- Mode-matched Ancient Scholar Cap -->
              <path d="M39 30 C41 19 48 16 55 16 C62 16 69 19 71 30 Z" fill="${pal.mouseCap}" stroke="#211d18" stroke-width="2.2" stroke-linejoin="round"/>
              <path d="M37 30 Q55 26 73 30" stroke="${pal.mouseCapTrim}" stroke-width="2.4" stroke-linecap="round"/>
              <circle cx="55" cy="23.5" r="2.6" fill="${pal.mouseCapTrim}"/>
              <!-- Chubby Mouse Head -->
              <ellipse cx="55" cy="52" rx="26.5" ry="22.5" fill="#f5efe2" stroke="#211d18" stroke-width="2.5"/>
              <ellipse cx="36" cy="56" rx="4.6" ry="2.8" fill="#ea9b8e" opacity="0.45"/>
              <ellipse cx="74" cy="56" rx="4.6" ry="2.8" fill="#ea9b8e" opacity="0.45"/>
              ${face}
              ${devGlasses}
              <path d="M31 53 L20 51 M31 58 L21 60 M79 53 L90 51 M79 58 L89 60" stroke="#4a4035" stroke-width="1.35" stroke-linecap="round"/>
            </svg>
          `;
        }
        return `
          <svg viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg">
            <ellipse cx="55" cy="97" rx="34" ry="7" fill="${pal.shadow}" opacity="0.5"/>
            <!-- Mode-matched Immortal Daoist Robe -->
            <path d="M26 95 C26 74 37 66 55 66 C73 66 84 74 84 95 Z" fill="${pal.catRobe}" stroke="#241f1a" stroke-width="2.4" stroke-linejoin="round"/>
            <path d="M41 68 L55 83 L69 68" stroke="#241f1a" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M44 68 L55 80 L66 68" stroke="${pal.catTrim}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" opacity="0.92"/>
            <path d="M33 86 Q55 91 77 86" stroke="${pal.catSash}" stroke-width="3.2" stroke-linecap="round"/>
            <circle cx="55" cy="88.5" r="3" fill="${pal.catKnot}" stroke="#241f1a" stroke-width="1.3"/>
            <!-- Horsetail Whisk (拂尘) -->
            <path d="M81 84 L92 60" stroke="#7c5329" stroke-width="2.4" stroke-linecap="round"/>
            <path d="M92 60 C96 51 102 52 99 61 C97 65 92 64 92 60 Z" fill="#fffdf7" stroke="#241f1a" stroke-width="1.7"/>
            <path d="M94 59 C96 55 98 56 97 59" stroke="#9e9484" stroke-width="1.1" stroke-linecap="round"/>
            <!-- Cat Ears -->
            <path d="M30 40 L25 18 L43 29 Z" fill="#fffdf7" stroke="#241f1a" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M31 35 L29 24 L39 30 Z" fill="#f0c8ba" opacity="0.72"/>
            <path d="M80 40 L85 18 L67 29 Z" fill="#fffdf7" stroke="#241f1a" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M79 35 L81 24 L71 30 Z" fill="#f0c8ba" opacity="0.72"/>
            <!-- Mode-matched Daoist Hairpin Crown -->
            <ellipse cx="55" cy="24" rx="8.5" ry="6" fill="#2c2620"/>
            <path d="M47 25 Q55 18 63 25 L61 29 Q55 26 49 29 Z" fill="${pal.catCrown}" stroke="#241f1a" stroke-width="1.6"/>
            <line x1="40" y1="22" x2="70" y2="22" stroke="${pal.catPin}" stroke-width="2" stroke-linecap="round"/>
            <circle cx="40" cy="22" r="2.1" fill="${pal.catDot}"/>
            <circle cx="70" cy="22" r="2.1" fill="${pal.catDot}"/>
            <!-- Round Cat Face -->
            <ellipse cx="55" cy="51" rx="28" ry="23.5" fill="#fffdf7" stroke="#241f1a" stroke-width="2.5"/>
            <ellipse cx="36" cy="56" rx="4.6" ry="2.7" fill="#e69a8d" opacity="0.42"/>
            <ellipse cx="74" cy="56" rx="4.6" ry="2.7" fill="#e69a8d" opacity="0.42"/>
            ${face}
            ${devGlasses}
            <!-- Long White Immortal Eyebrows -->
            <path d="M49 42.5 C42 37.5 32 38.5 24 43.5" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/>
            <path d="M49 42.5 C42 37.5 32 38.5 24 43.5" stroke="#7d7466" stroke-width="1.25" stroke-linecap="round"/>
            <path d="M61 42.5 C68 37.5 78 38.5 86 43.5" stroke="#ffffff" stroke-width="4.2" stroke-linecap="round"/>
            <path d="M61 42.5 C68 37.5 78 38.5 86 43.5" stroke="#7d7466" stroke-width="1.25" stroke-linecap="round"/>
            <!-- Long White Immortal Beard -->
            <path d="M47 61 C46 72 49 82 55 86 C61 82 64 72 63 61 Q55 65 47 61 Z" fill="#ffffff" stroke="#787062" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M52 65 Q53 74 55 82 M58 65 Q57 74 55 82" stroke="#b8b0a0" stroke-width="1.1" stroke-linecap="round"/>
            <path d="M29 53 L19 51 M29 57 L20 59 M81 53 L91 51 M81 57 L90 59" stroke="#4a4035" stroke-width="1.35" stroke-linecap="round"/>
          </svg>
        `;
      }

      const MASCOT_DATA = {
        cat: {
          name: '白眉猫仙',
          greet: [
            { zh: '贫道白眉猫仙，今日陪你修习汉字！', py: 'Píndào Báiméi Māoxiān, jīnrì péi nǐ xiūxí Hànzì!', vi: 'Bần đạo Bạch Mi Miêu Tiên, hôm nay cùng ngươi tu luyện chữ Hán!' },
            { zh: '小友来啦？先静心，再落笔！', py: 'Xiǎoyǒu lái la? Xiān jìngxīn, zài luòbǐ!', vi: 'Tiểu hữu tới rồi à? Tĩnh tâm trước rồi hãy hạ bút!' },
            { zh: '喵哈哈，本仙刚泡好茶，开始练字吧！', py: 'Miāo hāhā, běn xiān gāng pào hǎo chá, kāishǐ liànzì ba!', vi: 'Meo haha, bổn tiên vừa pha xong trà, bắt đầu luyện chữ nào!' },
            { zh: '笔墨纸砚已备齐，小友请赐教！', py: 'Bǐ mò zhǐ yàn yǐ bèi qí, xiǎoyǒu qǐng cìjiào!', vi: 'Bút mực giấy nghiên đã đủ cả, mời tiểu hữu ra chiêu!' },
            { zh: '今日灵气不错，定能连破数关！', py: 'Jīnrì língqì búcuò, dìng néng lián pò shù guān!', vi: 'Hôm nay linh khí rất tốt, nhất định vượt liền mấy ải!' },
          ],
          tease: [
            { zh: '哎呀小友，手抖得像在画符呀！', py: 'Āiyā xiǎoyǒu, shǒu dǒu de xiàng zài huà fú ya!', vi: 'Ối tiểu hữu ơi, tay run như đang vẽ bùa thế kia!' },
            { zh: '喵？这笔画是去游山玩水了吗？', py: 'Miāo? Zhè bǐhuà shì qù yóushān-wánshuǐ le ma?', vi: 'Meo? Nét chữ này đi du sơn ngoạn thủy mất rồi à?' },
            { zh: '心静自然稳，深呼吸再来一笔！', py: 'Xīn jìng zìrán wěn, shēnhūxī zài lái yī bǐ!', vi: 'Tâm tĩnh tay tự vững, hít sâu rồi viết lại một nét nào!' },
            { zh: '再错下去，本仙的白胡子都要气翘了！', py: 'Zài cuò xiàqù, běn xiān de báihúzi dōu yào qì qiào le!', vi: 'Sai nữa là râu trắng của bổn tiên dựng ngược lên vì tức đấy!' },
            { zh: '别急别急，慢工出细活嘛！', py: 'Bié jí bié jí, màngōng chū xìhuó ma!', vi: 'Đừng vội đừng vội, chậm mà chắc mới đẹp chứ!' },
            { zh: '哈哈，这字写得很有仙气……就是不太对！', py: 'Hāhā, zhè zì xiě de hěn yǒu xiānqì... jiùshì bú tài duì!', vi: 'Haha, chữ này viết rất có tiên khí... mỗi tội chưa đúng lắm!' },
            { zh: '小友莫慌，先看看笔顺再出手！', py: 'Xiǎoyǒu mò huāng, xiān kànkan bǐshùn zài chūshǒu!', vi: 'Tiểu hữu chớ hoảng, ngó qua thứ tự nét rồi hãy ra tay!' },
            { zh: '差一点点啦，集中灵力再来一次！', py: 'Chà yīdiǎndiǎn la, jízhōng línglì zài lái yī cì!', vi: 'Thiếu xíu nữa thôi, tập trung linh lực thử lại lần nữa nào!' },
            { zh: '喵呜，是不是昨晚熬夜修仙没睡好？', py: 'Miāowū, shì búshì zuówǎn áoyè xiūxiān méi shuì hǎo?', vi: 'Meo ư, có phải tối qua thức khuya tu tiên nên thiếu ngủ không?' },
            { zh: '这笔拐弯太猛，差点甩出纸外啦！', py: 'Zhè bǐ guǎiwān tài měng, chàdiǎn shuǎi chū zhǐ wài la!', vi: 'Nét này bẻ cua gắt quá, suýt văng ra ngoài tờ giấy rồi!' },
            { zh: '不怕错，错了十次就成大师了！', py: 'Bú pà cuò, cuò le shí cì jiù chéng dàshī le!', vi: 'Đừng sợ sai, sai chục lần là thành đại sư ngay!' },
            { zh: '喝口乌龙茶压压惊，下一笔必中！', py: 'Hē kǒu wūlóngchá yāyājīng, xià yī bǐ bì zhòng!', vi: 'Làm ngụm trà ô long cho bình tĩnh, nét sau chắc chắn trúng!' },
            { zh: '稳住小友，本仙相信你下一秒就开窍！', py: 'Wěnzhù xiǎoyǒu, běn xiān xiāngxìn nǐ xià yī miǎo jiù kāiqiào!', vi: 'Giữ vững nhé tiểu hữu, bổn tiên tin giây sau ngươi sẽ khai sáng!' },
            { zh: '哎哟，差点把本仙的茶杯震翻了！', py: 'Āiyō, chàdiǎn bǎ běn xiān de chábēi zhèn fān le!', vi: 'Ối giời, suýt làm đổ chén trà của bổn tiên rồi!' },
            { zh: '这字有点调皮，咱们慢慢驯服它！', py: 'Zhè zì yǒudiǎn tiáopí, zánmen mànmàn xùnfú tā!', vi: 'Chữ này hơi nghịch ngợm, ta cứ từ từ thu phục nó!' },
          ],
          praise: [
            { zh: '妙哉妙哉！小友悟性真高！', py: 'Miàozāi miàozāi! Xiǎoyǒu wùxìng zhēn gāo!', vi: 'Tuyệt diệu! Ngộ tính của tiểu hữu cao thật đấy!' },
            { zh: '漂亮！这一手行云流水啊！', py: 'Piàoliang! Zhè yīshǒu xíngyún-liúshuǐ a!', vi: 'Đẹp quá! Đường bút trôi chảy như mây trôi nước chảy!' },
            { zh: '好极了！离飞升又近了一步！', py: 'Hǎo jíle! Lí fēishēng yòu jìn le yī bù!', vi: 'Tuyệt đỉnh! Lại gần ngày phi thăng thêm một bước rồi!' },
            { zh: '喵哈哈，本仙果然没看错人！', py: 'Miāo hāhā, běn xiān guǒrán méi kàncuò rén!', vi: 'Meo haha, bổn tiên quả nhiên không nhìn nhầm người!' },
            { zh: '稳如泰山，笔笔精准！', py: 'Wěn rú Tàishān, bǐbǐ jīngzhǔn!', vi: 'Vững như núi Thái Sơn, nét nào chuẩn nét đó!' },
            { zh: '太厉害了，连本仙都感动得落泪了！', py: 'Tài lìhai le, lián běn xiān dōu gǎndòng de luòlèi le!', vi: 'Đỉnh quá đi mất, đến bổn tiên cũng cảm động rưng rưng nước mắt!' },
            { zh: '这手字写得真有大家风范！', py: 'Zhè shǒu zì xiě de zhēn yǒu dàjiā fēngfàn!', vi: 'Nét chữ này viết thật có phong thái bậc đại gia!' },
            { zh: '修为大涨！继续保持这股气势！', py: 'Xiūwéi dà zhǎng! Jìxù bǎochí zhè gǔ qìshì!', vi: 'Tu vi tăng vọt! Giữ nguyên khí thế này nhé!' },
            { zh: '干净利落，赏你一朵小红花！', py: 'Gānjìng lìluo, shǎng nǐ yī duǒ xiǎohónghuā!', vi: 'Gọn gàng dứt khoát, thưởng ngươi một bông hoa đỏ!' },
            { zh: '厉害厉害，简直是天选练字人！', py: 'Lìhai lìhai, jiǎnzhí shì tiānxuǎn liànzìrén!', vi: 'Quá đỉnh, đúng chuẩn người được trời chọn để luyện chữ!' },
            { zh: '好字！本仙捋着胡子表示很满意！', py: 'Hǎo zì! Běn xiān lǚzhe húzi biǎoshì hěn mǎnyì!', vi: 'Chữ đẹp! Bổn tiên vuốt râu tỏ vẻ cực kỳ hài lòng!' },
            { zh: '一气呵成，帅呆了小友！', py: 'Yīqì-hēchéng, shuàidāi le xiǎoyǒu!', vi: 'Viết liền một mạch, ngầu đét luôn tiểu hữu ơi!' },
            { zh: '功力深厚，汉语界未来可期！', py: 'Gōnglì shēnhòu, Hànyǔ jiè wèilái kěqī!', vi: 'Công lực thâm hậu, tương lai giới Hán ngữ rất đáng mong chờ!' },
            { zh: '完美收官！本仙给你点个大大的赞！', py: 'Wánměi shōuguān! Běn xiān gěi nǐ diǎn ge dàdà de zàn!', vi: 'Kết thúc hoàn mỹ! Bổn tiên thả cho ngươi một like to đùng!' },
            { zh: '如此神速，今天必上大分！', py: 'Rúcǐ shénsù, jīntiān bì shàng dàfēn!', vi: 'Thần tốc thế này, hôm nay chắc chắn lên điểm ầm ầm!' },
          ],
          pet: [
            { zh: '别摸本仙的胡子，会掉灵气的！', py: 'Bié mō běn xiān de húzi, huì diào língqì de!', vi: 'Đừng vuốt râu bổn tiên, rơi mất linh khí bây giờ!' },
            { zh: '喵～摸头可以，记得好好练字哦！', py: 'Miāo~ Mōtóu kěyǐ, jìde hǎohǎo liànzì o!', vi: 'Meo~ Xoa đầu thì được, nhớ chăm chỉ luyện chữ đấy!' },
            { zh: '本仙正在打坐，顺便监督你！', py: 'Běn xiān zhèngzài dǎzuò, shùnbiàn jiāndū nǐ!', vi: 'Bổn tiên đang ngồi thiền, tiện thể giám sát ngươi luôn!' },
            { zh: '累了就歇会儿，喝杯茶再战！', py: 'Lèi le jiù xiē huìr, hē bēi chá zài zhàn!', vi: 'Mệt thì nghỉ lát, làm chén trà rồi chiến tiếp!' },
            { zh: '每天练十个字，今年肯定过关！', py: 'Měitiān liàn shí ge zì, jīnnián kěndìng guòguān!', vi: 'Mỗi ngày luyện mười chữ, năm nay chắc chắn qua ải!' },
            { zh: '小友，你点我这么勤快，是想偷懒吗？', py: 'Xiǎoyǒu, nǐ diǎn wǒ zhème qínkuài, shì xiǎng tōulǎn ma?', vi: 'Tiểu hữu bấm ta chăm thế, định lười học đúng không?' },
            { zh: '喵呜，今天也要元气满满哦！', py: 'Miāowū, jīntiān yě yào yuánqì mǎnmǎn o!', vi: 'Meo ư, hôm nay cũng phải tràn đầy năng lượng nhé!' },
            { zh: '本仙掐指一算，你今天必成学霸！', py: 'Běn xiān qiāzhǐ yī suàn, nǐ jīntiān bì chéng xuébà!', vi: 'Bổn tiên bấm đốt ngón tay tính rồi, hôm nay ngươi chắc chắn thành học bá!' },
          ],
        },
        mouse: {
          name: '鼠道友',
          greet: [
            { zh: '道友有礼了！在下鼠道友，一起上分吧！', py: 'Dàoyǒu yǒulǐ le! Zàixià Shǔ Dàoyǒu, yīqǐ shàngfēn ba!', vi: 'Đạo hữu đa lễ! Tại hạ Thử Đạo Hữu, cùng nhau leo điểm nào!' },
            { zh: '吱吱！道友今天气色极佳，开练开练！', py: 'Zhīzhī! Dàoyǒu jīntiān qìsè jíjiā, kāiliàn kāiliàn!', vi: 'Chít chít! Hôm nay khí sắc đạo hữu cực tốt, mở bát luyện thôi!' },
            { zh: '扇子一摇，汉字全会！道友请！', py: 'Shànzi yī yáo, Hànzì quán huì! Dàoyǒu qǐng!', vi: 'Quạt phe phẩy một cái, chữ Hán thuộc làu! Mời đạo hữu!' },
            { zh: '同门相见，今天咱们多拿下几个词！', py: 'Tóngmén xiāngjiàn, jīntiān zánmen duō náxià jǐ ge cí!', vi: 'Đồng môn tương ngộ, hôm nay ta hốt thêm thật nhiều từ mới nhé!' },
            { zh: '在下已备好瓜子，坐看道友大显身手！', py: 'Zàixià yǐ bèi hǎo guāzǐ, zuò kàn dàoyǒu dàxiǎn-shēnshǒu!', vi: 'Tại hạ đã chuẩn bị sẵn hạt dưa, ngồi xem đạo hữu trổ tài!' },
          ],
          tease: [
            { zh: '道友，手滑了吗？这笔飞太远啦！', py: 'Dàoyǒu, shǒu huá le ma? Zhè bǐ fēi tài yuǎn la!', vi: 'Đạo hữu trượt tay à? Nét này bay hơi xa rồi đấy!' },
            { zh: '吱呀！这字是不是跟你有仇呀？', py: 'Zhīyā! Zhè zì shì búshì gēn nǐ yǒu chóu ya?', vi: 'Chít chít! Chữ này có thù với đạo hữu hay sao thế?' },
            { zh: '哈哈道友别急，我在旁边给你扇风冷静一下！', py: 'Hāhā dàoyǒu bié jí, wǒ zài pángbiān gěi nǐ shānfēng lěngjìng yīxià!', vi: 'Haha đạo hữu bình tĩnh, để tại hạ quạt mát bên cạnh cho hạ hỏa!' },
            { zh: '差点就对了！就差那么一丢丢！', py: 'Chàdiǎn jiù duì le! Jiù chà nàme yī diūdiū!', vi: 'Suýt thì đúng rồi! Chỉ thiếu đúng một xíu xiu thôi!' },
            { zh: '道友莫慌，这招没中咱们换个姿势再来！', py: 'Dàoyǒu mò huāng, zhè zhāo méi zhòng zánmen huàn ge zīshì zài lái!', vi: 'Đạo hữu chớ hoảng, chiêu này trượt ta đổi thế đánh lại!' },
            { zh: '再错一次，我的瓜子都要吓掉了！', py: 'Zài cuò yī cì, wǒ de guāzǐ dōu yào xià diào le!', vi: 'Sai thêm phát nữa là rơi hết hạt dưa của tại hạ luôn đấy!' },
            { zh: '哎哟喂，这笔法颇有抽象大师之风！', py: 'Āiyō wèi, zhè bǐfǎ pō yǒu chōuxiàng dàshī zhī fēng!', vi: 'Ối giời ơi, bút pháp này đậm chất đại sư trường phái trừu tượng!' },
            { zh: '稳住稳住！看清字形再出招！', py: 'Wěnzhù wěnzhù! Kànqīng zìxíng zài chūzhāo!', vi: 'Bình tĩnh bình tĩnh! Nhìn rõ mặt chữ rồi hãy ra chiêu!' },
            { zh: '道友，你的键盘和鼠标是不是在闹脾气？', py: 'Dàoyǒu, nǐ de jiànpán hé shǔbiāo shì búshì zài nào píqi?', vi: 'Đạo hữu ơi, bàn phím với chuột đang dỗi bạn à?' },
            { zh: '小失误不算啥，英雄都是从手滑开始的！', py: 'Xiǎo shīwù bú suàn shá, yīngxióng dōu shì cóng shǒuhuá kāishǐ de!', vi: 'Lỗi nhỏ không sao, anh hùng nào chẳng bắt đầu từ trượt tay!' },
            { zh: '吱吱，要不要偷瞄一下提示呀？', py: 'Zhīzhī, yào búyào tōumiáo yīxià tíshì ya?', vi: 'Chít chít, có muốn liếc trộm gợi ý một tẹo không?' },
            { zh: '慢一点，慢一点，咱们不赶时间！', py: 'Màn yīdiǎn, màn yīdiǎn, zánmen bù gǎn shíjiān!', vi: 'Chậm chút thôi, chậm chút thôi, ta không vội đâu!' },
            { zh: '道友加油，把这只拦路虎拿下！', py: 'Dàoyǒu jiāyóu, bǎ zhè zhī lánlùhǔ náxià!', vi: 'Cố lên đạo hữu, hạ gục con hổ chắn đường này đi!' },
            { zh: '哈哈，这叫战略性试探，下一次必过！', py: 'Hāhā, zhè jiào zhànlüèxìng shìtàn, xià yī cì bì guò!', vi: 'Haha, đây gọi là thăm dò chiến lược, lần tới chắc chắn qua!' },
            { zh: '别气馁，吃颗精神瓜子继续冲！', py: 'Bié qìněi, chī kē jīngshén guāzǐ jìxù chōng!', vi: 'Đừng nản, ăn hạt dưa tinh thần rồi xông lên tiếp nào!' },
          ],
          praise: [
            { zh: '厉害了道友！这波操作满分！', py: 'Lìhai le dàoyǒu! Zhè bō cāozuò mǎnfēn!', vi: 'Đỉnh quá đạo hữu ơi! Pha xử lý này 10 điểm!' },
            { zh: '绝了绝了！道友真乃神人也！', py: 'Jué le jué le! Dàoyǒu zhēn nǎi shénrén yě!', vi: 'Đỉnh của chóp! Đạo hữu đúng là thần nhân!' },
            { zh: '吱吱！这速度，我扇子都跟不上了！', py: 'Zhīzhī! Zhè sùdù, wǒ shànzi dōu gēn bú shàng le!', vi: 'Chít chít! Tốc độ này quạt của tại hạ theo không kịp luôn!' },
            { zh: '太丝滑了！道友今天手感火热！', py: 'Tài sīhuá le! Dàoyǒu jīntiān shǒugǎn huǒrè!', vi: 'Mượt quá trời! Hôm nay tay đạo hữu đang cực kỳ vào form!' },
            { zh: '佩服佩服！在下感动得热泪盈眶！', py: 'Pèifú pèifú! Zàixià gǎndòng de rèlèi-yíngkuàng!', vi: 'Bái phục bái phục! Tại hạ cảm động rưng rưng nước mắt!' },
            { zh: '牛啊道友！这都能一遍过！', py: 'Niú a dàoyǒu! Zhè dōu néng yībiàn guò!', vi: 'Đỉnh ghê đạo hữu! Từ này mà cũng qua một phát ăn ngay!' },
            { zh: '稳稳拿下！离高分越来越近啦！', py: 'Wěnwěn náxià! Lí gāofēn yuèláiyuè jìn la!', vi: 'Chốt đơn gọn gàng! Càng ngày càng gần điểm cao rồi!' },
            { zh: '好一个妙笔生花，在下佩服！', py: 'Hǎo yī ge miàobǐ-shēnghuā, zàixià pèifú!', vi: 'Đúng là diệu bút sinh hoa, tại hạ bái phục!' },
            { zh: '连击不断，道友今天无敌啦！', py: 'Liánjī búduàn, dàoyǒu jīntiān wúdí la!', vi: 'Combo liên tù tì, hôm nay đạo hữu vô đối rồi!' },
            { zh: '太帅了！给你疯狂打call！', py: 'Tài shuài le! Gěi nǐ fēngkuáng dǎ call!', vi: 'Quá ngầu! Cổ vũ nhiệt tình cho đạo hữu luôn!' },
            { zh: '这波细节拉满，必须加鸡腿！', py: 'Zhè bō xìjié lāmǎn, bìxū jiā jītuǐ!', vi: 'Pha này chuẩn từng milimet, phải thưởng thêm đùi gà!' },
            { zh: '高！实在是高！继续冲刺！', py: 'Gāo! Shízài shì gāo! Jìxù chōngcì!', vi: 'Cao thủ! Quá cao thủ! Tăng tốc tiếp nào!' },
            { zh: '道友这记忆力，简直过目不忘！', py: 'Dàoyǒu zhè jìyìlì, jiǎnzhí guòmù-búwàng!', vi: 'Trí nhớ của đạo hữu đúng chuẩn nhìn qua là nhớ mãi!' },
            { zh: '优雅，太优雅了！满分通过！', py: 'Yōuyǎ, tài yōuyǎ le! Mǎnfēn tōngguò!', vi: 'Thanh lịch, quá thanh lịch! Qua ải điểm tuyệt đối!' },
            { zh: '吱哈哈，照这样下去很快就能登顶榜首！', py: 'Zhī hāhā, zhào zhèyàng xiàqù hěn kuài jiù néng dēngdǐng bǎngshǒu!', vi: 'Chít haha, cứ đà này chẳng mấy chốc đứng top 1 bảng xếp hạng!' },
          ],
          pet: [
            { zh: '吱吱！道友戳我干嘛，痒痒的！', py: 'Zhīzhī! Dàoyǒu chuō wǒ gànmá, yǎngyǎng de!', vi: 'Chít chít! Đạo hữu chọc tại hạ làm gì, nhột quá!' },
            { zh: '别光顾着逗我，快去多学两个词！', py: 'Bié guānggùzhe dòu wǒ, kuài qù duō xué liǎng ge cí!', vi: 'Đừng mải trêu tại hạ nữa, mau đi học thêm vài từ đi!' },
            { zh: '这身古装帅不帅？特地为你穿的！', py: 'Zhè shēn gǔzhuāng shuài bú shuài? Tèdì wèi nǐ chuān de!', vi: 'Bộ cổ trang này đẹp không? Mặc riêng cho đạo hữu ngắm đấy!' },
            { zh: '累了就听听歌，咱们劳逸结合！', py: 'Lèi le jiù tīngting gē, zánmen láoyì-jiéhé!', vi: 'Mệt thì nghe chút nhạc, học đi đôi với nghỉ ngơi!' },
            { zh: '道友，要不要比比今天谁记得多？', py: 'Dàoyǒu, yào búyào bǐbi jīntiān shéi jìde duō?', vi: 'Đạo hữu có muốn thi xem hôm nay ai nhớ nhiều từ hơn không?' },
            { zh: '我藏了一兜瓜子，练完分你一半！', py: 'Wǒ cáng le yī dōu guāzǐ, liànwán fēn nǐ yībàn!', vi: 'Tại hạ giấu một túi hạt dưa, luyện xong chia đạo hữu một nửa!' },
            { zh: '有鼠道友陪着，背单词绝不无聊！', py: 'Yǒu Shǔ Dàoyǒu péizhe, bèi dāncí juébù wúliáo!', vi: 'Có Thử Đạo Hữu đồng hành, học từ vựng không bao giờ chán!' },
            { zh: '今日宜练字，宜上分，忌摸鱼！', py: 'Jīnrì yí liànzì, yí shàngfēn, jì mōyú!', vi: 'Hôm nay hợp luyện chữ, hợp leo điểm, kỵ lười biếng!' },
          ],
        },
      };

      const dock = document.getElementById('study-buddy-dock');
      const ytDock = document.getElementById('yt-dock');
      const bubble = document.getElementById('buddy-bubble');
      const msgZh = document.getElementById('buddy-msg-zh');
      const msgPy = document.getElementById('buddy-msg-py');
      const msgVi = document.getElementById('buddy-msg-vi');
      const avatarCard = document.getElementById('buddy-avatar-card');
      const svgWrap = document.getElementById('buddy-svg-wrap');
      const nameplate = document.getElementById('buddy-nameplate');
      const btnToggle = document.getElementById('btn-toggle-buddy');
      const btnSwitch = document.getElementById('btn-buddy-switch');
      const btnVoice = document.getElementById('btn-buddy-voice');

      let cfg = { enabled: false, mascot: 'cat', voice: true };
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          cfg.enabled = Boolean(parsed.enabled);
          cfg.mascot = parsed.mascot === 'mouse' ? 'mouse' : 'cat';
          cfg.voice = parsed.voice !== false;
        }
      } catch (_) {}

      let currentExpr = 'normal';
      let mistakeStreak = 0;
      let mistakeTarget = Math.random() < 0.5 ? 2 : 3;
      let correctStreak = 0;
      let praiseTarget = Math.random() < 0.5 ? 2 : 3;
      let totalCorrectRun = 0;
      let lastLineMap = Object.create(null);
      let bubbleTimer = null;
      let exprResetTimer = null;
      let reactTimer = null;
      let lastBubbleAt = 0;

      function saveCfg() {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch (_) {}
      }

      function hasAccess() {
        return Boolean(window.MoyunAccount && window.MoyunAccount.isProOrAdmin && window.MoyunAccount.isProOrAdmin());
      }

      function isActive() {
        return cfg.enabled && hasAccess();
      }

      const btnMobileMin = document.getElementById('btn-buddy-mobile-min');
      const POS_STORAGE_KEY = 'moyun_study_buddy_pos_v1';
      let mobileMinimized = false;
      let mobilePos = null; // { x, y } for left/top when user dragged mascot on mobile
      let suppressNextAvatarClick = false;

      try {
        const rawPos = localStorage.getItem(POS_STORAGE_KEY);
        if (rawPos) {
          const parsedPos = JSON.parse(rawPos);
          if (parsedPos && Number.isFinite(parsedPos.x) && Number.isFinite(parsedPos.y)) {
            mobilePos = { x: parsedPos.x, y: parsedPos.y };
          }
        }
      } catch (_) {}

      function saveMobilePos() {
        try {
          if (mobilePos) localStorage.setItem(POS_STORAGE_KEY, JSON.stringify(mobilePos));
          else localStorage.removeItem(POS_STORAGE_KEY);
        } catch (_) {}
      }

      function clampMobilePos(x, y) {
        const vw = window.innerWidth || 360;
        const vh = window.innerHeight || 640;
        const rect = dock ? dock.getBoundingClientRect() : { width: 96, height: 112 };
        const w = Math.min(rect.width || 96, vw - 16);
        const h = Math.min(rect.height || 112, vh - 16);
        const minX = 8;
        const maxX = Math.max(minX, vw - w - 8);
        const minY = 8;
        const maxY = Math.max(minY, vh - h - 8);
        return {
          x: Math.round(Math.min(maxX, Math.max(minX, x))),
          y: Math.round(Math.min(maxY, Math.max(minY, y))),
        };
      }

      function applyMobilePosition() {
        if (!dock) return;
        const isMob = window.innerWidth <= 768;
        if (!isMob || !mobilePos) {
          dock.classList.remove('mobile-custom-pos', 'mobile-align-left', 'mobile-bubble-below');
          dock.style.left = '';
          dock.style.top = '';
          return;
        }
        const clamped = clampMobilePos(mobilePos.x, mobilePos.y);
        mobilePos = clamped;
        dock.classList.add('mobile-custom-pos');
        dock.style.left = `${clamped.x}px`;
        dock.style.top = `${clamped.y}px`;
        const rect = dock.getBoundingClientRect();
        const centerX = clamped.x + (rect.width || 90) / 2;
        const centerY = clamped.y + (rect.height || 100) / 2;
        dock.classList.toggle('mobile-align-left', centerX < window.innerWidth * 0.5);
        dock.classList.toggle('mobile-bubble-below', centerY < window.innerHeight * 0.36);
      }

      function syncMobileLayout() {
        if (!dock) return;
        const isMob = window.innerWidth <= 768;
        const screenMap = document.getElementById('screen-map');
        const screenPractice = document.getElementById('screen-practice');
        const onMap = Boolean(isMob && !mobilePos && screenMap && !screenMap.classList.contains('hidden'));
        const onPractice = Boolean(isMob && screenPractice && !screenPractice.classList.contains('hidden'));
        dock.classList.toggle('mobile-above-bar', onMap);
        dock.classList.toggle('mobile-practice-compact', onPractice);
        dock.classList.toggle('mobile-minimized', Boolean(isMob && mobileMinimized));
        if (btnMobileMin) {
          btnMobileMin.textContent = mobileMinimized ? '+' : '−';
          btnMobileMin.title = mobileMinimized ? 'Mở rộng linh vật' : 'Thu gọn linh vật';
        }
        applyMobilePosition();
      }

      // Free Pointer Dragging on Mobile (distinguishes tap vs drag cleanly)
      if (avatarCard && dock) {
        let dragActive = false;
        let dragMoved = false;
        let dragPointerId = null;
        let startClientX = 0;
        let startClientY = 0;
        let originLeft = 0;
        let originTop = 0;

        avatarCard.addEventListener('pointerdown', (e) => {
          if (window.innerWidth > 768 || !isActive()) return;
          if (e.button !== undefined && e.button !== 0) return;
          dragActive = true;
          dragMoved = false;
          dragPointerId = e.pointerId;
          const rect = dock.getBoundingClientRect();
          startClientX = e.clientX;
          startClientY = e.clientY;
          originLeft = rect.left;
          originTop = rect.top;
          try { avatarCard.setPointerCapture(e.pointerId); } catch (_) {}
        });

        avatarCard.addEventListener('pointermove', (e) => {
          if (!dragActive || e.pointerId !== dragPointerId) return;
          const dx = e.clientX - startClientX;
          const dy = e.clientY - startClientY;
          if (!dragMoved && Math.hypot(dx, dy) > 7) {
            dragMoved = true;
            dock.classList.add('mobile-dragging');
            hideBubble();
          }
          if (!dragMoved) return;
          mobilePos = clampMobilePos(originLeft + dx, originTop + dy);
          applyMobilePosition();
        });

        function finishDrag(e) {
          if (!dragActive || (e && dragPointerId !== null && e.pointerId !== dragPointerId)) return;
          dragActive = false;
          try { if (dragPointerId !== null) avatarCard.releasePointerCapture(dragPointerId); } catch (_) {}
          dragPointerId = null;
          dock.classList.remove('mobile-dragging');
          if (dragMoved) {
            suppressNextAvatarClick = true;
            setTimeout(() => { suppressNextAvatarClick = false; }, 120);
            saveMobilePos();
            applyMobilePosition();
          }
        }

        avatarCard.addEventListener('pointerup', finishDrag);
        avatarCard.addEventListener('pointercancel', finishDrag);
      }

      if (btnMobileMin) {
        btnMobileMin.addEventListener('click', (e) => {
          e.stopPropagation();
          mobileMinimized = !mobileMinimized;
          if (mobileMinimized) hideBubble();
          syncMobileLayout();
        });
      }

      // Observe screen switches on mobile to keep mascot clear of sticky bars & writing boxes
      const appShellEl = document.querySelector('.app-shell');
      if (appShellEl && typeof MutationObserver !== 'undefined') {
        const screenObs = new MutationObserver(() => requestAnimationFrame(syncMobileLayout));
        appShellEl.querySelectorAll(':scope > .screen').forEach((scEl) => {
          screenObs.observe(scEl, { attributes: true, attributeFilter: ['class'] });
        });
      }

      function syncDockOffset() {
        if (!dock) return;
        syncMobileLayout();
        if (window.innerWidth <= 768 && mobilePos) {
          dock.style.bottom = '';
          return;
        }
        if (ytDock && !ytDock.classList.contains('hidden')) {
          const h = ytDock.getBoundingClientRect().height || 0;
          dock.style.bottom = `${Math.round(h + 24)}px`;
        } else {
          dock.style.bottom = '';
        }
      }

      if (ytDock && typeof MutationObserver !== 'undefined') {
        const obs = new MutationObserver(() => requestAnimationFrame(syncDockOffset));
        obs.observe(ytDock, { attributes: true, attributeFilter: ['class', 'style'] });
      }
      window.addEventListener('resize', syncDockOffset, { passive: true });

      function pickLine(category) {
        const m = MASCOT_DATA[cfg.mascot] || MASCOT_DATA.cat;
        const pool = m[category] || m.pet;
        if (!pool || !pool.length) return null;
        const key = `${cfg.mascot}:${category}`;
        const lastIdx = lastLineMap[key];
        let idx = Math.floor(Math.random() * pool.length);
        if (pool.length > 1 && idx === lastIdx) {
          idx = (idx + 1 + Math.floor(Math.random() * (pool.length - 1))) % pool.length;
        }
        lastLineMap[key] = idx;
        return pool[idx];
      }

      function renderMascot(expr = currentExpr) {
        currentExpr = expr || 'normal';
        const m = MASCOT_DATA[cfg.mascot] || MASCOT_DATA.cat;
        if (svgWrap) svgWrap.innerHTML = buildMascotSvg(cfg.mascot, currentExpr);
        if (nameplate) nameplate.textContent = m.name;
        if (btnVoice) {
          btnVoice.classList.toggle('muted', !cfg.voice);
          btnVoice.title = cfg.voice ? 'Tắt đọc phát âm từ' : 'Bật đọc phát âm từ';
          btnVoice.innerHTML = cfg.voice
            ? '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>'
            : '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>';
        }
      }

      function setExpression(expr, resetAfterMs = 5200) {
        clearTimeout(exprResetTimer);
        renderMascot(expr);
        if (expr !== 'normal' && resetAfterMs > 0) {
          exprResetTimer = setTimeout(() => {
            renderMascot('normal');
          }, resetAfterMs);
        }
      }

      function syncAccess() {
        const active = isActive();
        if (dock) dock.classList.toggle('hidden', !active);
        if (btnToggle) {
          btnToggle.classList.toggle('buddy-on', active);
          btnToggle.setAttribute('aria-pressed', String(active));
        }
        if (active) {
          renderMascot('normal');
          syncDockOffset();
        }
      }

      function triggerReactionAnim(kind) {
        if (!dock) return;
        clearTimeout(reactTimer);
        dock.classList.remove('react-praise', 'react-tease', 'react-sleepy');
        void dock.offsetWidth;
        if (kind === 'sleepy') dock.classList.add('react-sleepy');
        else if (kind === 'tease') dock.classList.add('react-tease');
        else dock.classList.add('react-praise');
        reactTimer = setTimeout(() => {
          dock.classList.remove('react-praise', 'react-tease', 'react-sleepy');
        }, kind === 'sleepy' ? 2800 : 620);
      }

      function hideBubble() {
        clearTimeout(bubbleTimer);
        if (bubble) bubble.classList.remove('open');
      }

      let sfxCtx = null;
      function getSfxCtx() {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        if (!sfxCtx) sfxCtx = new AC();
        if (sfxCtx.state === 'suspended') {
          try { sfxCtx.resume(); } catch (_) {}
        }
        return sfxCtx;
      }

      function playTone(ctx, type, f0, f1, delay, dur, peakGain) {
        const now = ctx.currentTime + delay;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f0, now);
        if (f1 !== f0) {
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + dur);
        }
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(peakGain, now + Math.min(0.025, dur * 0.25));
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.02);
      }

      function playExprSfx(expr) {
        if (!cfg.voice || !isActive()) return;
        const ctx = getSfxCtx();
        if (!ctx) return;
        try {
          switch (expr) {
            case 'happy':
              // Soft cheerful 2-note chime
              playTone(ctx, 'sine', 659, 659, 0, 0.12, 0.05);
              playTone(ctx, 'sine', 880, 900, 0.085, 0.16, 0.055);
              break;
            case 'sparkle':
              // Delicate 3-note fairy twinkle
              playTone(ctx, 'sine', 880, 880, 0, 0.11, 0.042);
              playTone(ctx, 'sine', 1108, 1108, 0.07, 0.12, 0.046);
              playTone(ctx, 'sine', 1318, 1340, 0.14, 0.18, 0.048);
              break;
            case 'tears_joy':
              // Warm shimmering emotional swell
              playTone(ctx, 'triangle', 587, 587, 0, 0.16, 0.045);
              playTone(ctx, 'sine', 740, 740, 0.08, 0.18, 0.048);
              playTone(ctx, 'sine', 1174, 1185, 0.16, 0.24, 0.05);
              break;
            case 'sad':
              // Gentle descending soft sigh
              playTone(ctx, 'triangle', 494, 415, 0, 0.16, 0.048);
              playTone(ctx, 'sine', 392, 311, 0.12, 0.24, 0.044);
              break;
            case 'angry':
              // Comical tiny grumpy double-bonk
              playTone(ctx, 'triangle', 235, 175, 0, 0.09, 0.062);
              playTone(ctx, 'triangle', 205, 145, 0.1, 0.11, 0.062);
              break;
            case 'confused':
              // Playful upward "huh?!" pitch slide
              playTone(ctx, 'sine', 370, 620, 0, 0.19, 0.052);
              break;
            case 'sleepy':
              // Soft dreamy yawn hum
              playTone(ctx, 'sine', 420, 290, 0, 0.34, 0.042);
              break;
            case 'smug':
              // Cheeky playful chirp
              playTone(ctx, 'sine', 520, 640, 0, 0.09, 0.048);
              playTone(ctx, 'sine', 640, 740, 0.08, 0.11, 0.048);
              break;
            default:
              break;
          }
        } catch (_) {}
      }

      function speakWordOnly(wordText) {
        if (!cfg.voice || !wordText || !isActive()) return;
        if (typeof window.__moyunSpeak === 'function') {
          window.__moyunSpeak(wordText, null, { silentFail: true });
        }
      }

      function showLine(line, mood = 'praise', opts = {}) {
        if (!isActive() || !line || !bubble) return;
        const now = Date.now();
        if (!opts.bypassCooldown && now - lastBubbleAt < 1100) return;
        lastBubbleAt = now;

        if (msgZh) msgZh.textContent = line.zh || '';
        if (msgPy) msgPy.textContent = line.py || '';
        if (msgVi) msgVi.textContent = line.vi || '';

        bubble.classList.remove('mood-tease', 'mood-praise', 'mood-word', 'anim-pop', 'anim-wobble');
        if (mood === 'tease') bubble.classList.add('mood-tease');
        else if (mood === 'word') bubble.classList.add('mood-word');
        else bubble.classList.add('mood-praise');
        void bubble.offsetWidth;
        bubble.classList.add('open', mood === 'tease' ? 'anim-wobble' : 'anim-pop');

        const expr = opts.expr || (mood === 'tease' ? 'confused' : 'happy');
        setExpression(expr, opts.durationMs || 5600);
        triggerReactionAnim(expr === 'sleepy' ? 'sleepy' : mood === 'tease' ? 'tease' : 'praise');

        // Voice is ONLY played for single-word pronunciation lookups; expression SFX plays softly for emotions
        if (opts.speakWord) {
          speakWordOnly(opts.speakWord);
        } else if (opts.sfx !== false) {
          playExprSfx(expr);
        }

        clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(() => {
          bubble.classList.remove('open', 'anim-pop', 'anim-wobble');
        }, opts.durationMs || 5800);
      }

      function toggleEnabled(forceState) {
        if (!hasAccess()) {
          if (window.MoyunAccount && window.MoyunAccount.openUpgradeModal) {
            window.MoyunAccount.openUpgradeModal('Linh vật đồng hành (灵宠 · 白眉猫仙 & 鼠道友) chỉ dành cho tài khoản PRO & ADMIN.');
          }
          return;
        }
        cfg.enabled = typeof forceState === 'boolean' ? forceState : !cfg.enabled;
        saveCfg();
        syncAccess();
        if (cfg.enabled) {
          const line = pickLine('greet');
          showLine(line, 'praise', { bypassCooldown: true, expr: 'happy', durationMs: 5200 });
        } else {
          hideBubble();
        }
      }

      function switchMascot() {
        if (!isActive()) return;
        cfg.mascot = cfg.mascot === 'cat' ? 'mouse' : 'cat';
        saveCfg();
        renderMascot('happy');
        const line = pickLine('greet');
        showLine(line, 'praise', { bypassCooldown: true, expr: 'happy', durationMs: 5000 });
      }

      function toggleVoice() {
        cfg.voice = !cfg.voice;
        saveCfg();
        renderMascot(currentExpr);
      }

      const NEGATIVE_EXPRS = ['sad', 'angry', 'confused', 'sleepy'];
      function onMistake() {
        if (!isActive()) return;
        correctStreak = 0;
        totalCorrectRun = 0;
        mistakeStreak += 1;
        if (mistakeStreak >= mistakeTarget) {
          mistakeStreak = 0;
          mistakeTarget = Math.random() < 0.5 ? 2 : 3;
          const expr = NEGATIVE_EXPRS[Math.floor(Math.random() * NEGATIVE_EXPRS.length)];
          const line = pickLine('tease');
          showLine(line, 'tease', { expr, durationMs: 6000 });
        }
      }

      function onWordCorrect() {
        if (!isActive()) return;
        mistakeStreak = 0;
        totalCorrectRun += 1;
        // Praise EVERY correct word! Higher chance of tears of joy on long streaks (>= 4)
        let expr = 'happy';
        if (totalCorrectRun >= 4 && Math.random() < 0.55) {
          expr = 'tears_joy';
        } else {
          const roll = Math.random();
          expr = roll < 0.45 ? 'happy' : roll < 0.80 ? 'sparkle' : 'tears_joy';
        }
        const line = pickLine('praise');
        showLine(line, 'praise', { bypassCooldown: true, expr, durationMs: 5400 });
      }

      // Live Mode-Adaptive Outfit Observer (switches mascot outfit automatically with body[data-mode])
      let lastRenderedMode = getCurrentModeKey();
      let outfitTimer = null;
      if (document.body && typeof MutationObserver !== 'undefined') {
        const modeObs = new MutationObserver(() => {
          const nextMode = getCurrentModeKey();
          if (nextMode === lastRenderedMode) return;
          lastRenderedMode = nextMode;
          if (!isActive()) return;
          renderMascot(currentExpr);
          if (dock) {
            clearTimeout(outfitTimer);
            dock.classList.remove('react-outfit');
            void dock.offsetWidth;
            dock.classList.add('react-outfit');
            outfitTimer = setTimeout(() => dock.classList.remove('react-outfit'), 500);
          }
        });
        modeObs.observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
      }

      function onWordLookup(word, pinyin, vi) {
        if (!isActive() || !word) return;
        const cleanVi = String(vi || '').trim();
        showLine(
          {
            zh: word,
            py: pinyin || '',
            vi: cleanVi || 'Đang tra nghĩa từ này…',
          },
          'word',
          {
            bypassCooldown: true,
            expr: 'happy',
            speakWord: word,
            durationMs: 4600,
          }
        );
      }

      if (btnToggle) {
        btnToggle.addEventListener('click', () => toggleEnabled());
      }
      if (btnSwitch) {
        btnSwitch.addEventListener('click', (e) => {
          e.stopPropagation();
          switchMascot();
        });
      }
      if (btnVoice) {
        btnVoice.addEventListener('click', (e) => {
          e.stopPropagation();
          toggleVoice();
        });
      }
      if (avatarCard) {
        avatarCard.addEventListener('click', () => {
          if (!isActive() || suppressNextAvatarClick) return;
          if (window.innerWidth <= 768 && mobileMinimized) {
            mobileMinimized = false;
            syncMobileLayout();
            return;
          }
          const line = pickLine('pet');
          const expr = Math.random() < 0.55 ? 'smug' : 'happy';
          showLine(line, 'praise', { bypassCooldown: true, expr, durationMs: 5200 });
        });
      }
      if (bubble) {
        bubble.addEventListener('click', hideBubble);
      }

      window.StudyBuddy = {
        syncAccess,
        toggleEnabled,
        switchMascot,
        onMistake,
        onWordCorrect,
        onWordLookup,
      };

      renderMascot('normal');
      syncAccess();
    })();
