    (function initProfileFrameAndExtras() {
      const FRAMES = [
        { id: 'pro', name: '鎏金牡丹', kind: 'role', reqRole: 'pro', dot: '#d49b24', ink: '#c9911a', inkSoft: 'rgba(246,214,122,0.34)', accent: '#f6d67a', petal: '#ffebb0', style: 'pro' },
        { id: 'admin', name: '沧龙御海', kind: 'role', reqRole: 'admin', dot: '#1d4f82', ink: '#3b82d6', inkSoft: 'rgba(37,137,245,0.34)', accent: '#6bb4f8', petal: '#dceeff', style: 'admin' },
        { id: 'dev', name: '紫微星轨', kind: 'role', reqRole: 'dev', dot: '#5B5FC7', ink: '#6e72db', inkSoft: 'rgba(91,95,199,0.34)', accent: '#9ea2ff', petal: '#e0e2ff', style: 'dev' },
        { id: 'hsk1_calli', name: '墨韵初成 · HSK 1', kind: 'hsk', reqHsk: 1, reqLabel: 'Hoàn thành lộ trình HSK 1', dot: '#2d261e', ink: '#2c2620', inkSoft: 'rgba(45,38,30,0.22)', accent: '#236e56', petal: '#a8281c', style: 'hsk1_calli' },
        { id: 'hsk2_calli', name: '笔走龙蛇 · HSK 2', kind: 'hsk', reqHsk: 2, reqLabel: 'Hoàn thành lộ trình HSK 2', dot: '#1e40af', ink: '#1e3a8a', inkSoft: 'rgba(30,64,175,0.24)', accent: '#3b82f6', petal: '#bfdbfe', style: 'hsk2_calli' },
        { id: 'hsk3_calli', name: '丹青登峰 · HSK 3', kind: 'hsk', reqHsk: 3, reqLabel: 'Hoàn thành lộ trình HSK 3', dot: '#b91c1c', ink: '#d97706', inkSoft: 'rgba(217,119,6,0.34)', accent: '#fbbf24', petal: '#fef3c7', style: 'hsk3_calli' },
        { id: 'shop_bamboo', name: '竹林幽韵 · Trúc Lâm', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (380 墨币)', dot: '#1f6b50', ink: '#1b5e46', inkSoft: 'rgba(31,107,80,0.24)', accent: '#2e8f70', petal: '#a7f3d0', style: 'shop_bamboo' },
        { id: 'shop_plum', name: '雪梅映丹 · Tuyết Mai', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (520 墨币)', dot: '#b5384a', ink: '#8f2234', inkSoft: 'rgba(181,56,74,0.24)', accent: '#e14b63', petal: '#ffe4e8', style: 'shop_plum' },
        { id: 'shop_dragon', name: '墨龙凌霄 · Thủy Mặc Long', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (700 墨币)', dot: '#d97706', ink: '#d49b24', inkSoft: 'rgba(217,119,6,0.34)', accent: '#fbbf24', petal: '#fef3c7', style: 'shop_dragon' },
        { id: 'shop_phoenix', name: '朱雀浴火 · Phượng Hoàng Lửa', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (1120 墨币)', dot: '#ea580c', ink: '#fb923c', inkSoft: 'rgba(234,88,12,0.36)', accent: '#fde047', petal: '#fed7aa', style: 'shop_phoenix' },
        { id: 'shop_lotus', name: '青莲池韵 · Thanh Liên', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (150 墨币)', dot: '#14b8a6', ink: '#0f766e', inkSoft: 'rgba(20,184,166,0.28)', accent: '#f472b6', petal: '#fbcfe8', style: 'shop_lotus' },
        { id: 'shop_autumn', name: '秋菊金韵 · Cúc Thu', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (150 墨币)', dot: '#d97706', ink: '#92400e', inkSoft: 'rgba(217,119,6,0.28)', accent: '#f59e0b', petal: '#fde047', style: 'shop_autumn' },
        { id: 'shop_tiger', name: '白虎啸雪 · Bạch Hổ Tuyết', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (1420 墨币)', dot: '#38bdf8', ink: '#bae6fd', inkSoft: 'rgba(56,189,248,0.34)', accent: '#e0f2fe', petal: '#ffffff', style: 'shop_tiger' },
        { id: 'shop_xuanwu', name: '玄武镇海 · Huyền Vũ', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (1570 墨币)', dot: '#2dd4bf', ink: '#5eead4', inkSoft: 'rgba(45,212,191,0.34)', accent: '#99f6e4', petal: '#38bdf8', style: 'shop_xuanwu' },
        { id: 'shop_qilin', name: '麒麟圣兽 · Kỳ Lân Đế Vương', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (2220 墨币)', dot: '#facc15', ink: '#fde047', inkSoft: 'rgba(168,85,247,0.38)', accent: '#e9d5ff', petal: '#fef08a', style: 'shop_qilin' },
        { id: 'shop_ziwei_galaxy', name: '紫微星河 · Tử Vi Tinh Hà', kind: 'shop', reqLabel: 'Cửa hàng Mực Xu (9999 墨币)', dot: '#a855f7', ink: '#d8b4fe', inkSoft: 'rgba(168,85,247,0.44)', accent: '#fde047', petal: '#fef9c3', style: 'shop_ziwei_galaxy' },
        { id: 'iron', name: '枯枝初墨', kind: 'rank', minSc: 0, reqLabel: '黑铁一 (0 SC)', dot: '#6b7075', ink: '#4c5157', inkSoft: 'rgba(107,112,117,0.28)', accent: '#6b7075', petal: '#8e949b', style: 'iron' },
        { id: 'bronze', name: '铜芦摇秋', kind: 'rank', minSc: 300, reqLabel: '青铜一 (300 SC)', dot: '#9c6b43', ink: '#7d502d', inkSoft: 'rgba(156,107,67,0.30)', accent: '#b88356', petal: '#dcb388', style: 'bronze' },
        { id: 'silver', name: '银雪寒梅', kind: 'rank', minSc: 600, reqLabel: '白银一 (600 SC)', dot: '#6e7c8a', ink: '#435363', inkSoft: 'rgba(110,124,138,0.28)', accent: '#d8e4f0', petal: '#ffffff', style: 'silver' },
        { id: 'gold', name: '金秋银杏', kind: 'rank', minSc: 900, reqLabel: '黄金一 (900 SC)', dot: '#c48d16', ink: '#664612', inkSoft: 'rgba(196,141,22,0.30)', accent: '#e3a81e', petal: '#f7cf54', style: 'gold' },
        { id: 'platinum', name: '碧水青莲', kind: 'rank', minSc: 1200, reqLabel: '铂金一 (1200 SC)', dot: '#2194a0', ink: '#14626b', inkSoft: 'rgba(33,148,160,0.28)', accent: '#2cb3c2', petal: '#8ae8f0', style: 'platinum' },
        { id: 'diamond', name: '紫晶垂藤', kind: 'rank', minSc: 1500, reqLabel: '钻石一 (1500 SC)', dot: '#9c52be', ink: '#572870', inkSoft: 'rgba(156,82,190,0.30)', accent: '#b167d4', petal: '#e0b8f7', style: 'diamond' },
        { id: 'ascendant', name: '翡翠幽兰', kind: 'rank', minSc: 1800, reqLabel: '翡翠一 (1800 SC)', dot: '#1a925e', ink: '#146341', inkSoft: 'rgba(26,146,94,0.28)', accent: '#22b374', petal: '#7bf0ba', style: 'ascendant' },
        { id: 'immortal', name: '赤焰丹枫', kind: 'rank', minSc: 2100, reqLabel: '红宝一 (2100 SC)', dot: '#b52c4a', ink: '#691527', inkSoft: 'rgba(181,44,74,0.30)', accent: '#d63659', petal: '#ff708d', style: 'immortal' },
        { id: 'radiant', name: '金曜盛华', kind: 'rank', minSc: 2400, reqLabel: '黄晶战魂 (2400 SC)', dot: '#cfa126', ink: '#946509', inkSoft: 'rgba(240,184,41,0.36)', accent: '#f0b829', petal: '#fff0a8', style: 'radiant' },
        { id: 'radiant_ember', name: '赤焰金枝', kind: 'rank', minSc: 4200, reqLabel: '黄晶一 (4200 SC)', dot: '#d9571f', ink: '#a62614', inkSoft: 'rgba(217,87,31,0.38)', accent: '#ff7a38', petal: '#ffcf86', style: 'radiant_ember' },
        { id: 'vanguard', name: '赤龙盘御', kind: 'rank', minSc: 13500, reqLabel: '先锋一 (13500 SC)', dot: '#b81d25', ink: '#8f1118', inkSoft: 'rgba(217,35,46,0.42)', accent: '#ff4238', petal: '#ffd67a', style: 'vanguard' },
        { id: 'sovereign', name: '紫金双龙', kind: 'rank', minSc: 36500, reqLabel: '圣皇一 (36500 SC)', dot: '#7d26ad', ink: '#5e1785', inkSoft: 'rgba(168,67,214,0.40)', accent: '#e08aff', petal: '#ffe082', style: 'sovereign' },
        { id: 'zenith', name: '极境神龙', kind: 'rank', minSc: 61500, reqLabel: '巅峰一 (61500 SC)', dot: '#14131a', ink: '#d4a336', inkSoft: 'rgba(247,215,116,0.38)', accent: '#fff4c2', petal: '#ffffff', style: 'zenith' },
        { id: 'legend', name: '传奇至尊', kind: 'rank', minSc: 80000, reqLabel: '传奇 (80000 SC)', dot: '#d99b18', ink: '#fde047', inkSoft: 'rgba(192,132,252,0.42)', accent: '#fff4c2', petal: '#e9d5ff', style: 'legend' },
      ];

      const FRAME_MAP = Object.create(null);
      FRAMES.forEach((f) => { FRAME_MAP[f.id] = f; });

      const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
      const lerp = (a, b, t) => a + (b - a) * t;
      const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
      const easeOutBack = (t) => {
        const c1 = 1.70158, c3 = c1 + 1;
        return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      };
      const cubicPt = (p0, p1, p2, p3, t) => {
        const u = 1 - t, tt = t * t, uu = u * u, uuu = uu * u, ttt = tt * t;
        return {
          x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
          y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
        };
      };

      // Deterministic PRNG so each frame's tree layout is always balanced & edge-hugging
      function makeRng(seed) {
        let a = seed >>> 0;
        return () => {
          a |= 0; a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      }

      // ---- Pre-rendered High-Detail Offscreen Shui-Mo Sprites (matched to #ink-bg-canvas quality) ----
      let SPRITES = null;
      function getSprites() {
        if (SPRITES) return SPRITES;
        const mk = (s) => { const c = document.createElement('canvas'); c.width = s; c.height = s; return c; };

        const makePlum = (cOuter, cInner, cCore) => {
          const s = 48, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s / 2);
          for (let i = 0; i < 5; i++) {
            g.save();
            g.rotate((i * Math.PI * 2) / 5);
            const gr = g.createRadialGradient(0, -6, 1, 0, -10, 11);
            gr.addColorStop(0, cInner);
            gr.addColorStop(1, cOuter);
            g.fillStyle = gr;
            g.beginPath();
            g.moveTo(0, -1.5);
            g.bezierCurveTo(6.8, -5.5, 7.2, -16, 0, -18.5);
            g.bezierCurveTo(-7.2, -16, -6.8, -5.5, 0, -1.5);
            g.fill();
            g.restore();
          }
          g.fillStyle = cCore;
          g.beginPath(); g.arc(0, 0, 2.8, 0, Math.PI * 2); g.fill();
          g.strokeStyle = cCore; g.lineWidth = 0.9;
          for (let i = 0; i < 6; i++) {
            const a = (i * Math.PI * 2) / 6;
            g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 6, Math.sin(a) * 6); g.stroke();
            g.beginPath(); g.arc(Math.cos(a) * 6.4, Math.sin(a) * 6.4, 1.1, 0, Math.PI * 2); g.fill();
          }
          return c;
        };

        const makePeony = (cOut, cMid, cIn, cCore) => {
          const s = 56, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s / 2);
          for (let i = 0; i < 8; i++) {
            g.save();
            g.rotate((i * Math.PI * 2) / 8);
            const gr = g.createRadialGradient(0, -8, 1, 0, -13, 14);
            gr.addColorStop(0, cMid);
            gr.addColorStop(1, cOut);
            g.fillStyle = gr;
            g.beginPath();
            g.moveTo(0, -2);
            g.bezierCurveTo(9, -6, 11, -20, 0, -24);
            g.bezierCurveTo(-11, -20, -9, -6, 0, -2);
            g.fill();
            g.restore();
          }
          for (let i = 0; i < 6; i++) {
            g.save();
            g.rotate((i * Math.PI * 2) / 6 + 0.35);
            const gr = g.createRadialGradient(0, -4, 1, 0, -8, 10);
            gr.addColorStop(0, cIn);
            gr.addColorStop(1, cMid);
            g.fillStyle = gr;
            g.beginPath();
            g.moveTo(0, -1);
            g.bezierCurveTo(6.5, -4, 7.5, -13, 0, -16);
            g.bezierCurveTo(-7.5, -13, -6.5, -4, 0, -1);
            g.fill();
            g.restore();
          }
          g.fillStyle = cCore;
          g.beginPath(); g.arc(0, 0, 3.6, 0, Math.PI * 2); g.fill();
          return c;
        };

        const makeGinkgo = (c1, c2, cVein) => {
          const s = 48, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s * 0.78);
          const gr = g.createLinearGradient(0, 0, 0, -30);
          gr.addColorStop(0, c1);
          gr.addColorStop(1, c2);
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(0, 0);
          g.bezierCurveTo(-18, -10, -21, -26, -8, -31);
          g.quadraticCurveTo(-2, -28, 0, -23);
          g.quadraticCurveTo(2, -28, 8, -31);
          g.bezierCurveTo(21, -26, 18, -10, 0, 0);
          g.closePath();
          g.fill();
          g.strokeStyle = cVein;
          g.lineWidth = 0.7;
          g.globalAlpha = 0.45;
          for (let a = -0.52; a <= 0.52; a += 0.26) {
            g.beginPath(); g.moveTo(0, -2); g.lineTo(Math.sin(a) * 23, -Math.cos(a) * 25); g.stroke();
          }
          return c;
        };

        const makeMaple = (c1, c2) => {
          const s = 48, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s * 0.56);
          const gr = g.createRadialGradient(0, -3, 2, 0, -4, 21);
          gr.addColorStop(0, c2);
          gr.addColorStop(1, c1);
          g.fillStyle = gr;
          const lobes = [-1.45, -0.78, 0, 0.78, 1.45];
          const lens = [13, 18.5, 22, 18.5, 13];
          g.beginPath();
          g.moveTo(0, 7);
          lobes.forEach((ang, idx) => {
            const tx = Math.sin(ang) * lens[idx];
            const ty = -Math.cos(ang) * lens[idx];
            g.lineTo(tx, ty);
            if (idx < lobes.length - 1) {
              const mid = (ang + lobes[idx + 1]) / 2;
              g.lineTo(Math.sin(mid) * 7.5, -Math.cos(mid) * 7.5);
            }
          });
          g.closePath();
          g.fill();
          return c;
        };

        const makeLotus = (cOut, cIn, cCore) => {
          const s = 54, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s * 0.76);
          [-0.96, -0.48, 0, 0.48, 0.96].forEach((ang, i) => {
            g.save();
            g.rotate(ang);
            const hL = i === 2 ? 32 : i === 1 || i === 3 ? 27 : 22;
            const gr = g.createLinearGradient(0, 0, 0, -hL);
            gr.addColorStop(0, cOut);
            gr.addColorStop(1, cIn);
            g.fillStyle = gr;
            g.beginPath();
            g.moveTo(0, 0);
            g.bezierCurveTo(-9, -hL * 0.42, -6, -hL * 0.85, 0, -hL);
            g.bezierCurveTo(6, -hL * 0.85, 9, -hL * 0.42, 0, 0);
            g.fill();
            g.restore();
          });
          g.fillStyle = cCore;
          g.beginPath(); g.arc(0, -5, 3, 0, Math.PI * 2); g.fill();
          return c;
        };

        const makeBambooLeaf = (c1, c2) => {
          const s = 44, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s / 2);
          const gr = g.createLinearGradient(-19, 0, 19, 0);
          gr.addColorStop(0, c1);
          gr.addColorStop(1, c2);
          g.fillStyle = gr;
          g.beginPath();
          g.moveTo(-19, 0);
          g.quadraticCurveTo(0, -6.2, 19, 0);
          g.quadraticCurveTo(0, 6.2, -19, 0);
          g.fill();
          return c;
        };

        const makeReedPlume = (c1, c2) => {
          const s = 48, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s * 0.86);
          g.strokeStyle = c1;
          g.lineWidth = 1.4;
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(3, -18, 6, -34); g.stroke();
          for (let i = 0; i < 12; i++) {
            const t = i / 11;
            const y = -6 - t * 28;
            const x = t * 5;
            const len = (1 - t * 0.45) * 10;
            g.strokeStyle = i % 2 === 0 ? c2 : c1;
            g.lineWidth = 1.3;
            g.globalAlpha = 0.85 - t * 0.25;
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - len * 0.6, y - 5, x - len, y - 8); g.stroke();
            g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + len * 0.6, y - 4, x + len * 0.85, y - 7); g.stroke();
          }
          return c;
        };

        const makeSnowflake = () => {
          const s = 28, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s / 2);
          g.strokeStyle = 'rgba(255,255,255,0.92)';
          g.lineWidth = 1.3;
          g.lineCap = 'round';
          for (let i = 0; i < 6; i++) {
            g.save();
            g.rotate((i * Math.PI) / 3);
            g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -10); g.stroke();
            g.beginPath(); g.moveTo(0, -6); g.lineTo(-3, -8.5); g.moveTo(0, -6); g.lineTo(3, -8.5); g.stroke();
            g.restore();
          }
          return c;
        };

        const makeStar4 = (col) => {
          const s = 32, c = mk(s), g = c.getContext('2d');
          g.translate(s / 2, s / 2);
          const gr = g.createRadialGradient(0, 0, 1, 0, 0, 13);
          gr.addColorStop(0, '#ffffff');
          gr.addColorStop(0.45, col);
          gr.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr;
          g.beginPath();
          for (let i = 0; i < 8; i++) {
            const rad = i % 2 === 0 ? 13 : 3.4;
            const a = (i * Math.PI) / 4;
            if (i === 0) g.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else g.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
          }
          g.closePath();
          g.fill();
          return c;
        };

        SPRITES = {
          plumSilver: makePlum('#d6e3f0', '#ffffff', '#7e93a8'),
          plumAdmin: makePlum('#d93829', '#ff9885', '#ffe184'),
          plumAdminBlue: makePlum('#4d7ea8', '#9ec5e3', '#e8f3fb'),
          peonyGold: makePeony('#c98c16', '#f2c144', '#fff2b2', '#ffffff'),
          peonyPro: makePeony('#a6720c', '#e6b235', '#fff0a8', '#ffffff'),
          ginkgoGold: makeGinkgo('#d19117', '#fce074', '#8f5d08'),
          mapleCrimson: makeMaple('#a31f3b', '#ff6e8a'),
          lotusTeal: makeLotus('#1e8e9c', '#aef2f7', '#ffe285'),
          orchidJade: makeLotus('#188a58', '#8cf5c4', '#fff5b8'),
          bambooLeaf: makeBambooLeaf('#156e47', '#35b87e'),
          reedPlume: makeReedPlume('#9c6b43', '#e5c199'),
          snowflake: makeSnowflake(),
          starPurple: makeStar4('#d8a6f7'),
          starGold: makeStar4('#ffe07a'),
        };
        return SPRITES;
      }

      function getBridge() { return window.__moyunBridge || null; }
      function getRoleNow() {
        return window.MoyunAccount && window.MoyunAccount.getRole ? String(window.MoyunAccount.getRole()).toLowerCase() : 'free';
      }
      function isUnlocked(frameDef, sc, role, hskDoneArr = null) {
        if (!frameDef) return false;
        if (frameDef.kind === 'role') {
          if (frameDef.reqRole === 'dev') return role === 'dev';
          if (frameDef.reqRole === 'admin') return role === 'admin' || role === 'dev';
          if (frameDef.reqRole === 'pro') return role === 'pro' || role === 'admin' || role === 'dev';
          return false;
        }
        if (frameDef.kind === 'hsk') {
          if (Array.isArray(hskDoneArr)) return hskDoneArr.includes(frameDef.reqHsk);
          const st = window.__moyunBridge && window.__moyunBridge.getHskCompletionStatus ? window.__moyunBridge.getHskCompletionStatus() : null;
          return Boolean(st && st[frameDef.reqHsk]);
        }
        if (frameDef.kind === 'shop') {
          try {
            const raw = localStorage.getItem('moyun_shop_v1');
            const parsed = raw ? JSON.parse(raw) : null;
            return Boolean(parsed && Array.isArray(parsed.owned) && parsed.owned.includes(frameDef.id));
          } catch (_) {
            return false;
          }
        }
        return sc >= (frameDef.minSc || 0);
      }
      function isVisibleInPicker(frameDef, role) {
        if (frameDef.kind === 'rank' || frameDef.kind === 'hsk' || frameDef.kind === 'shop') return true;
        if (frameDef.id === 'pro') return role === 'pro' || role === 'admin' || role === 'dev';
        if (frameDef.id === 'admin') return role === 'admin' || role === 'dev';
        if (frameDef.id === 'dev') return role === 'dev';
        return role === 'dev';
      }
      function sanitizeFrameForPlayer(frameId, sc, role, hskDoneArr = null) {
        const def = FRAME_MAP[frameId];
        return def && isUnlocked(def, sc, role, hskDoneArr) ? def.id : 'iron';
      }
      function formatRelShort(iso) {
        if (!iso) return '';
        const ts = Date.parse(iso);
        if (!Number.isFinite(ts)) return '';
        const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
        if (diffSec < 60) return 'vừa xong';
        const m = Math.floor(diffSec / 60);
        if (m < 60) return `${m} phút trước`;
        const h = Math.floor(m / 60);
        if (h < 24) return `${h} giờ trước`;
        return `${Math.floor(h / 24)} ngày trước`;
      }

      // ---- High-Craft Background-Grade Perimeter Canvas Renderer ----
      function createFrameRenderer(cardEl, canvasEl) {
        let rafId = null;
        let activeFrame = 'iron';
        let lastTs = 0;
        let elapsed = 0;
        let sceneTime = 0;
        let w = 360;
        let h = 300;
        let branches = [];
        let blossoms = [];
        let bambooStalks = [];
        let wisteriaStrands = [];
        let circuits = [];
        let particles = [];
        let fxQueue = [];
        let windBoost = 0;
        let sealFlash = 0;
        let isHovering = false;
        let lastTrailTs = 0;
        let ziweiPhase = 0;

        function growTree(rng, x, y, angle, length, thickness, depth, maxDepth, startDelay, spriteKey, blossomScale) {
          const endX = x + Math.cos(angle) * length;
          const endY = y + Math.sin(angle) * length;
          const perp = angle + Math.PI / 2;
          const curve = length * (0.16 + rng() * 0.16) * (rng() > 0.5 ? 1 : -1);
          const cp1 = { x: lerp(x, endX, 0.35) + Math.cos(perp) * curve * 0.6, y: lerp(y, endY, 0.35) + Math.sin(perp) * curve * 0.6 };
          const cp2 = { x: lerp(x, endX, 0.72) - Math.cos(perp) * curve * 0.4, y: lerp(y, endY, 0.72) - Math.sin(perp) * curve * 0.4 };
          const duration = 0.36 + rng() * 0.18;
          const br = {
            p0: { x, y }, p1: cp1, p2: cp2, p3: { x: endX, y: endY },
            thickStart: thickness,
            thickEnd: Math.max(0.9, thickness * 0.55),
            depth, startDelay, duration,
            phase: rng() * Math.PI * 2,
            swayAmp: (depth + 1) * 1.9,
          };
          branches.push(br);

          if (spriteKey && depth >= 1) {
            const count = depth === maxDepth ? 3 + Math.floor(rng() * 3) : 2 + Math.floor(rng() * 2);
            for (let i = 0; i < count; i++) {
              const t = 0.28 + rng() * 0.72;
              blossoms.push({
                branch: br, t,
                spriteKey,
                size: (11 + rng() * 8) * (blossomScale || 1),
                rot: rng() * Math.PI * 2,
                popDelay: startDelay + duration * t + 0.05 + rng() * 0.12,
              });
            }
          }
          if (depth >= maxDepth) return;

          const subCount = depth === 0 ? 2 : 1 + (rng() > 0.45 ? 1 : 0);
          for (let i = 0; i < subCount; i++) {
            const splitT = depth === 0 ? (i === 0 ? 0.52 : 0.96) : (0.62 + rng() * 0.35);
            const pt = cubicPt(br.p0, br.p1, br.p2, br.p3, splitT);
            const spread = (i % 2 === 0 ? 1 : -1) * (0.28 + rng() * 0.34);
            growTree(
              rng, pt.x, pt.y, angle + spread,
              length * (0.62 + rng() * 0.16),
              Math.max(1.1, thickness * 0.62),
              depth + 1, maxDepth,
              startDelay + duration * splitT * 0.82,
              spriteKey, blossomScale
            );
          }
        }

        function buildScene(style) {
          sceneTime = 0;
          elapsed = 0;
          branches = [];
          blossoms = [];
          bambooStalks = [];
          wisteriaStrands = [];
          circuits = [];
          particles = [];
          fxQueue = [];
          windBoost = 0;
          sealFlash = 0;

          let seed = 1337;
          for (let i = 0; i < style.length; i++) seed = (seed * 31 + style.charCodeAt(i)) >>> 0;
          const rng = makeRng(seed);
          const minDim = Math.min(w, h);

          if (style === 'iron') {
            growTree(rng, -6, 28, 0.22, minDim * 0.24, 3.6, 0, 1, 0.04, null, 1);
            growTree(rng, w + 6, h - 26, Math.PI + 0.22, minDim * 0.24, 3.4, 0, 1, 0.16, null, 1);
          } else if (style === 'bronze') {
            const xs = [12, 24, w - 12, w - 24];
            xs.forEach((sx, idx) => {
              const dir = idx < 2 ? 1 : -1;
              const segs = 5;
              const topY = idx % 2 === 0 ? h * 0.24 : h * 0.44;
              const nodes = [];
              for (let i = 0; i <= segs; i++) {
                const t = i / segs;
                nodes.push({ x: sx + dir * Math.pow(t, 1.5) * 18, y: lerp(h + 4, topY, t) });
              }
              bambooStalks.push({ nodes, thickness: idx % 2 === 0 ? 2.6 : 1.9, startDelay: 0.05 + idx * 0.08, duration: 0.65, phase: rng() * 6, isReed: true, dir });
            });
          } else if (style === 'silver') {
            growTree(rng, -8, 28, 0.28, minDim * 0.28, 4.4, 0, 2, 0.04, 'plumSilver', 0.95);
            growTree(rng, w + 8, 30, Math.PI - 0.28, minDim * 0.26, 4.0, 0, 2, 0.14, 'plumSilver', 0.9);
          } else if (style === 'gold') {
            growTree(rng, -8, 24, 0.26, minDim * 0.30, 4.8, 0, 2, 0.04, 'ginkgoGold', 1.05);
            growTree(rng, w + 8, h - 24, Math.PI + 0.24, minDim * 0.29, 4.4, 0, 2, 0.14, 'ginkgoGold', 1.0);
          } else if (style === 'platinum') {
            growTree(rng, -6, h - 18, -0.35, minDim * 0.22, 3.2, 0, 1, 0.06, 'lotusTeal', 1.35);
            growTree(rng, w + 6, h - 18, Math.PI + 0.35, minDim * 0.22, 3.2, 0, 1, 0.14, 'lotusTeal', 1.35);
          } else if (style === 'diamond') {
            growTree(rng, -8, 16, 0.12, w * 0.28, 3.8, 0, 1, 0.04, null, 1);
            growTree(rng, w + 8, 16, Math.PI - 0.12, w * 0.28, 3.8, 0, 1, 0.10, null, 1);
            [18, 38, 60, 82, w - 18, w - 38, w - 60, w - 82].forEach((vx, idx) => {
              wisteriaStrands.push({
                x: vx,
                y0: 14 + (idx % 3) * 4,
                count: 4 + (idx % 4),
                delay: 0.18 + idx * 0.05,
                phase: rng() * Math.PI * 2,
              });
            });
          } else if (style === 'ascendant') {
            const xs = [11, 22, w - 11, w - 22];
            xs.forEach((sx, idx) => {
              const dir = idx < 2 ? 1 : -1;
              const segs = 6;
              const nodes = [];
              for (let i = 0; i <= segs; i++) {
                const t = i / segs;
                nodes.push({ x: sx + dir * Math.sin(t * 1.4) * 7, y: lerp(h + 4, idx % 2 === 0 ? 18 : 64, t) });
              }
              bambooStalks.push({ nodes, thickness: idx % 2 === 0 ? 3.4 : 2.3, startDelay: 0.04 + idx * 0.07, duration: 0.62, phase: rng() * 6, isReed: false, dir });
            });
            growTree(rng, -4, h - 14, -0.58, minDim * 0.22, 2.8, 0, 1, 0.22, 'orchidJade', 1.25);
            growTree(rng, w + 4, h - 14, Math.PI + 0.58, minDim * 0.22, 2.8, 0, 1, 0.28, 'orchidJade', 1.25);
          } else if (style === 'immortal') {
            growTree(rng, -8, 22, 0.30, minDim * 0.29, 4.8, 0, 2, 0.03, 'mapleCrimson', 1.05);
            growTree(rng, w + 8, 22, Math.PI - 0.30, minDim * 0.29, 4.8, 0, 2, 0.10, 'mapleCrimson', 1.05);
            growTree(rng, -8, h - 22, -0.32, minDim * 0.26, 4.2, 0, 2, 0.18, 'mapleCrimson', 0.98);
            growTree(rng, w + 8, h - 22, Math.PI + 0.32, minDim * 0.26, 4.2, 0, 2, 0.24, 'mapleCrimson', 0.98);
          } else if (style === 'radiant') {
            growTree(rng, -8, 18, 0.30, minDim * 0.33, 5.4, 0, 2, 0.02, 'peonyGold', 1.32);
            growTree(rng, w + 8, 18, Math.PI - 0.30, minDim * 0.33, 5.4, 0, 2, 0.07, 'peonyGold', 1.32);
            growTree(rng, -8, h - 18, -0.32, minDim * 0.31, 4.8, 0, 2, 0.12, 'peonyGold', 1.24);
            growTree(rng, w + 8, h - 18, Math.PI + 0.32, minDim * 0.31, 4.8, 0, 2, 0.17, 'peonyGold', 1.24);
            // Extra delicate golden side sprigs framing the middle edges
            growTree(rng, -6, h * 0.52, -0.18, minDim * 0.19, 3.0, 0, 1, 0.24, 'peonyGold', 0.96);
            growTree(rng, w + 6, h * 0.52, Math.PI + 0.18, minDim * 0.19, 3.0, 0, 1, 0.28, 'peonyGold', 0.96);
          } else if (style === 'radiant_ember') {
            growTree(rng, -8, h * 0.56, -0.26, minDim * 0.30, 4.6, 0, 2, 0.03, 'peonyGold', 1.18);
            growTree(rng, w + 8, 28, Math.PI - 0.34, minDim * 0.31, 4.8, 0, 2, 0.12, 'plumAdmin', 1.15);
          } else if (style === 'vanguard') {
            growTree(rng, -8, h - 26, -0.36, minDim * 0.32, 4.8, 0, 2, 0.03, 'mapleCrimson', 1.22);
            growTree(rng, w + 8, 24, Math.PI - 0.32, minDim * 0.32, 4.8, 0, 2, 0.11, 'mapleCrimson', 1.20);
          } else if (style === 'sovereign') {
            [w * 0.18, w * 0.32, w * 0.68, w * 0.82].forEach((vx, idx) => {
              wisteriaStrands.push({ x: vx, y0: 10, count: 4 + (idx % 2), delay: 0.14 + idx * 0.06, phase: rng() * 6 });
            });
            growTree(rng, -6, h - 20, -0.28, minDim * 0.26, 4.0, 0, 2, 0.14, 'peonyPro', 1.14);
            growTree(rng, w + 6, h - 20, Math.PI + 0.28, minDim * 0.26, 4.0, 0, 2, 0.20, 'peonyPro', 1.14);
          } else if (style === 'zenith') {
            growTree(rng, -8, 24, 0.30, minDim * 0.33, 5.2, 0, 2, 0.03, 'peonyGold', 1.28);
            growTree(rng, w + 8, h - 24, Math.PI + 0.30, minDim * 0.33, 5.2, 0, 2, 0.12, 'peonyPro', 1.25);
          } else if (style === 'legend') {
            // LEGEND frame: bespoke cosmic-imperial inner art (no generic peony trees)
          } else if (style === 'pro') {
            // PRO frame: clean gold-obsidian without growing tree branches
          } else if (style === 'admin') {
            // Abyssal Ocean Mystical Currents + Corner Nodes (similar dark tech aura to DEV in deep ocean blue)
            const aPts = [
              [[8, 12], [46, 12], [62, 26], [88, 26]],
              [[8, 12], [8, 56], [20, 72]],
              [[w - 8, 12], [w - 46, 12], [w - 62, 26], [w - 88, 26]],
              [[w - 8, 12], [w - 8, 56], [w - 20, 72]],
              [[8, h - 12], [48, h - 12], [64, h - 26]],
              [[8, h - 12], [8, h - 58], [20, h - 74]],
              [[w - 8, h - 12], [w - 48, h - 12], [w - 64, h - 26]],
              [[w - 8, h - 12], [w - 8, h - 58], [w - 20, h - 74]],
            ];
            aPts.forEach((pts, idx) => {
              let total = 0;
              for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
              circuits.push({ pts, total, delay: 0.04 + (idx % 4) * 0.07, duration: 0.58, pulseOff: idx * 0.2 });
            });
          } else if (style === 'dev') {
            const cPts = [
              [[8, 8], [58, 8], [72, 22], [96, 22]],
              [[8, 8], [8, 52], [22, 66]],
              [[w - 8, 8], [w - 58, 8], [w - 72, 22], [w - 96, 22]],
              [[w - 8, 8], [w - 8, 52], [w - 22, 66]],
              [[8, h - 8], [56, h - 8], [70, h - 22]],
              [[8, h - 8], [8, h - 54], [22, h - 68]],
              [[w - 8, h - 8], [w - 56, h - 8], [w - 70, h - 22]],
              [[w - 8, h - 8], [w - 8, h - 54], [w - 22, h - 68]],
            ];
            cPts.forEach((pts, idx) => {
              let total = 0;
              for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
              circuits.push({ pts, total, delay: 0.04 + (idx % 4) * 0.07, duration: 0.55, pulseOff: idx * 0.18 });
            });
          }

          // Ambient particles
          const pCount = style === 'radiant' ? 28 : style === 'pro' || style === 'admin' || style === 'immortal' ? 18 : style === 'iron' ? 6 : 12;
          const rises = style === 'platinum' || style === 'ascendant' || style === 'admin' || style === 'pro';
          for (let i = 0; i < pCount; i++) {
            const onLeft = i % 2 === 0;
            particles.push({
              x: onLeft ? rng() * 0.22 : 0.78 + rng() * 0.22,
              y: rng(),
              vx: (rng() - 0.5) * 0.025,
              vy: (rises ? -1 : 1) * (0.04 + rng() * 0.065),
              size: 5 + rng() * 7,
              rot: rng() * Math.PI * 2,
              vrot: (rng() - 0.5) * 1.4,
              phase: rng() * Math.PI * 2,
            });
          }
        }

        function resizeCanvas() {
          if (!cardEl || !canvasEl) return false;
          const rect = cardEl.getBoundingClientRect();
          if (rect.width < 20 || rect.height < 20) return false;
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          w = Math.round(rect.width);
          h = Math.round(rect.height);
          canvasEl.width = Math.round(w * dpr);
          canvasEl.height = Math.round(h * dpr);
          const ctx = canvasEl.getContext('2d');
          if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          return true;
        }

        function drawSmoothBranches(ctx, def, t) {
          const sprites = getSprites();
          ctx.lineCap = 'round';
          for (const br of branches) {
            const localT = clamp((sceneTime - br.startDelay) / br.duration, 0, 1);
            if (localT <= 0) continue;
            const prog = easeOutCubic(localT);
            const sway = Math.sin(t * 1.35 + br.phase) * br.swayAmp + windBoost * (br.depth + 1) * 0.45;
            const segs = 16;
            const exact = prog * segs;
            const full = Math.floor(exact);

            const evalPt = (u) => {
              const p = cubicPt(br.p0, br.p1, br.p2, br.p3, u);
              const bend = u * u;
              return { x: p.x + sway * bend, y: p.y + Math.abs(sway) * 0.14 * bend };
            };

            let prev = br.p0;
            for (let i = 1; i <= segs; i++) {
              const u = i <= full ? i / segs : prog;
              if (i > full + 1) break;
              if (i === full + 1 && exact - full < 0.002) break;
              const cur = evalPt(u);
              const lw = lerp(br.thickStart, br.thickEnd, u);

              // Soft shui-mo outer ink wash
              ctx.strokeStyle = def.inkSoft;
              ctx.lineWidth = lw * 1.45;
              ctx.beginPath(); ctx.moveTo(prev.x + 0.6, prev.y + 0.6); ctx.lineTo(cur.x + 0.6, cur.y + 0.6); ctx.stroke();

              // Crisp tapered main ink stroke
              ctx.strokeStyle = def.ink;
              ctx.lineWidth = lw;
              ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(cur.x, cur.y); ctx.stroke();
              prev = cur;
            }
          }

          for (const bl of blossoms) {
            const localT = clamp((sceneTime - bl.popDelay) / 0.44, 0, 1);
            if (localT <= 0) continue;
            const sc = easeOutBack(localT);
            const br = bl.branch;
            const sway = Math.sin(t * 1.35 + br.phase) * br.swayAmp + windBoost * (br.depth + 1) * 0.45;
            const p = cubicPt(br.p0, br.p1, br.p2, br.p3, bl.t);
            const bend = bl.t * bl.t;
            const img = sprites[bl.spriteKey];
            if (!img) continue;
            const sz = bl.size * sc;
            ctx.save();
            ctx.translate(p.x + sway * bend, p.y + Math.abs(sway) * 0.14 * bend);
            ctx.rotate(bl.rot + Math.sin(t * 1.6 + br.phase) * 0.09);
            ctx.globalAlpha = clamp(localT * 1.4, 0, 0.96);
            ctx.drawImage(img, -sz / 2, -sz / 2, sz, sz);
            ctx.restore();
          }
        }

        function drawBambooOrReeds(ctx, def, t) {
          const sprites = getSprites();
          ctx.lineCap = 'round';
          for (const st of bambooStalks) {
            const localT = clamp((sceneTime - st.startDelay) / st.duration, 0, 1);
            if (localT <= 0) continue;
            const prog = easeOutCubic(localT);
            const sway = Math.sin(t * 1.15 + st.phase) * (st.isReed ? 6.5 : 4.2);
            const totalSegs = st.nodes.length - 1;
            const exact = prog * totalSegs;
            const getP = (idx) => {
              const u = idx / totalSegs;
              const n = st.nodes[idx];
              return { x: n.x + sway * u * u, y: n.y };
            };

            for (let i = 0; i < totalSegs; i++) {
              const sp = clamp(exact - i, 0, 1);
              if (sp <= 0) break;
              const a = getP(i), b = getP(i + 1);
              const cur = { x: lerp(a.x, b.x, sp), y: lerp(a.y, b.y, sp) };
              ctx.strokeStyle = def.ink;
              ctx.lineWidth = lerp(st.thickness, st.thickness * 0.5, i / totalSegs);
              ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(cur.x, cur.y); ctx.stroke();

              if (!st.isReed && sp >= 0.98) {
                // Crisp bamboo joint & swaying leaf cluster
                ctx.strokeStyle = def.ink;
                ctx.lineWidth = 1.8;
                ctx.beginPath(); ctx.moveTo(b.x - 3, b.y); ctx.lineTo(b.x + 3, b.y); ctx.stroke();
                if (i >= 1 && i < totalSegs) {
                  const lf = sprites.bambooLeaf;
                  const lPop = easeOutBack(clamp((sceneTime - (st.startDelay + st.duration * ((i + 1) / totalSegs))) / 0.36, 0, 1));
                  if (lf && lPop > 0.05) {
                    ctx.save();
                    ctx.translate(b.x, b.y);
                    ctx.rotate((st.dir > 0 ? -0.45 : Math.PI + 0.45) + Math.sin(t * 1.7 + i) * 0.08);
                    ctx.drawImage(lf, 0, -8 * lPop, 24 * lPop, 16 * lPop);
                    ctx.restore();
                  }
                }
              }
            }

            if (st.isReed && prog > 0.72) {
              const tip = getP(totalSegs);
              const plPop = easeOutBack(clamp((prog - 0.72) / 0.28, 0, 1));
              const pl = sprites.reedPlume;
              if (pl && plPop > 0.05) {
                ctx.save();
                ctx.translate(tip.x, tip.y);
                ctx.rotate((st.dir > 0 ? 0.16 : -0.16) + Math.sin(t * 1.4 + st.phase) * 0.12);
                const sz = 36 * plPop;
                ctx.drawImage(pl, -sz / 2, -sz * 0.85, sz, sz);
                ctx.restore();
              }
            }
          }
        }

        function drawFrameScene(now) {
          if (!canvasEl) return;
          const ctx = canvasEl.getContext('2d');
          if (!ctx) return;
          if (document.body && document.body.classList.contains('ultra-ldm-mode')) {
            ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
            rafId = 0;
            return;
          }
          const def = FRAME_MAP[activeFrame] || FRAME_MAP.iron;
          const sprites = getSprites();
          const isLdm = document.body && document.body.classList.contains('ldm-mode');
          if (!isLdm && sceneTime > 0 && now - lastTs < 13.5) {
            rafId = requestAnimationFrame(drawFrameScene);
            return;
          }

          const dt = isLdm ? 0 : Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
          lastTs = now;
          if (isLdm) {
            sceneTime = 4;
            elapsed = 2;
          } else {
            sceneTime += dt;
            elapsed += dt;
            ziweiPhase += dt * (isHovering ? 1.25 : 0.72);
            if (windBoost !== 0) windBoost *= Math.pow(0.06, dt);
            if (Math.abs(windBoost) < 0.02) windBoost = 0;
            if (sealFlash > 0) sealFlash = Math.max(0, sealFlash - dt * 1.6);
          }
          const t = elapsed;

          ctx.clearRect(0, 0, w, h);

          // Delicate hairline inner border
          if (def.style !== 'shop_ziwei_galaxy') {
            ctx.save();
            ctx.strokeStyle = def.accent;
            ctx.globalAlpha = def.style === 'radiant' || def.style === 'pro' || def.style === 'admin' ? 0.34 : 0.2;
            ctx.lineWidth = 1.3;
            ctx.strokeRect(5, 5, w - 10, h - 10);
            ctx.restore();
          }

          // Special per-tier background atmospheric ribbons / water / shimmer (under branches)
          if (def.style === 'admin') {
            // ADMIN INNER: Abyssal Deep-Sea Scroll (沧海御澜) — Underwater Caustic Light Rays + Vertical Calligraphy + 4-Layer Glowing Waves + Water Rivulets & Bubbles
            ctx.save();
            // 1. Soft descending underwater caustic sunlight shafts
            for (let r = 0; r < 3; r++) {
              const rx = w * (0.20 + r * 0.30) + (isLdm ? 0 : Math.sin(t * 0.55 + r * 1.9) * 12);
              const rayG = ctx.createLinearGradient(rx, 0, rx + 36, h * 0.78);
              rayG.addColorStop(0, `rgba(56, 189, 248, ${(0.11 - r * 0.02).toFixed(3)})`);
              rayG.addColorStop(0.55, 'rgba(14, 165, 233, 0.035)');
              rayG.addColorStop(1, 'rgba(14, 165, 233, 0)');
              ctx.fillStyle = rayG;
              ctx.beginPath();
              ctx.moveTo(rx - 18, 0);
              ctx.lineTo(rx + 22, 0);
              ctx.lineTo(rx + 66, h * 0.80);
              ctx.lineTo(rx - 8, h * 0.80);
              ctx.closePath();
              ctx.fill();
            }

            // 2. Twin Vertical Deep-Sea Calligraphy Columns (HSK2-inspired layout, luminous ocean cyan)
            ctx.fillStyle = 'rgba(125, 211, 252, 0.21)';
            ctx.font = '400 25px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const seaL = ['沧', '海', '御', '澜'];
            const seaR = ['深', '渊', '潜', '龙'];
            seaL.forEach((ch, idx) => {
              const fy = isLdm ? 0 : Math.sin(t * 1.05 + idx * 0.75) * 2.0;
              ctx.fillText(ch, 24, h * 0.21 + idx * Math.min(39, h * 0.145) + fy);
            });
            seaR.forEach((ch, idx) => {
              const fy = isLdm ? 0 : Math.cos(t * 0.95 + idx * 0.75) * 2.0;
              ctx.fillText(ch, w - 24, h * 0.23 + idx * Math.min(39, h * 0.145) + fy);
            });

            // 3. Expanding concentric abyssal water ripples
            const ripples = [
              { x: w * 0.20, y: h * 0.32, ph: 0.0, spd: 0.22, maxR: 28 },
              { x: w * 0.82, y: h * 0.58, ph: 0.45, spd: 0.19, maxR: 32 },
              { x: w * 0.26, y: h * 0.72, ph: 0.78, spd: 0.21, maxR: 24 },
            ];
            ripples.forEach((rp) => {
              const p = isLdm ? 0.5 : (t * rp.spd + rp.ph) % 1;
              ctx.strokeStyle = `rgba(125, 211, 252, ${((1 - p) * 0.22).toFixed(3)})`;
              ctx.lineWidth = 1.0;
              ctx.beginPath();
              ctx.ellipse(rp.x, rp.y, rp.maxR * p, rp.maxR * p * 0.58, 0, 0, Math.PI * 2);
              ctx.stroke();
            });

            // 4. 4-Layer Rolling Deep-Ocean Waves with glowing seafoam crests
            for (let layer = 0; layer < 4; layer++) {
              const baseY = h - 18 - layer * 13;
              ctx.beginPath();
              ctx.moveTo(0, h);
              for (let x = 0; x <= w; x += 12) {
                const wy = baseY + Math.sin(x * (0.022 + layer * 0.004) + t * (1.05 + layer * 0.28) + layer * 1.7) * (5.2 - layer * 0.85);
                ctx.lineTo(x, wy);
              }
              ctx.lineTo(w, h);
              ctx.closePath();
              ctx.fillStyle = layer === 0
                ? 'rgba(7, 89, 133, 0.26)'
                : layer === 1
                ? 'rgba(3, 105, 161, 0.19)'
                : layer === 2
                ? 'rgba(14, 165, 233, 0.13)'
                : 'rgba(56, 189, 248, 0.08)';
              ctx.fill();

              // Luminous foam crest on front two waves
              if (layer <= 1) {
                ctx.beginPath();
                for (let x = 0; x <= w; x += 12) {
                  const wy = baseY + Math.sin(x * (0.022 + layer * 0.004) + t * (1.05 + layer * 0.28) + layer * 1.7) * (5.2 - layer * 0.85);
                  if (x === 0) ctx.moveTo(x, wy);
                  else ctx.lineTo(x, wy);
                }
                ctx.strokeStyle = layer === 0 ? 'rgba(186, 230, 253, 0.38)' : 'rgba(56, 189, 248, 0.24)';
                ctx.lineWidth = layer === 0 ? 1.35 : 0.95;
                ctx.stroke();
              }
            }

            // 5. Shimmering Water Rivulets dripping down sides + Rising Translucent Sea Bubbles
            const rivulets = [
              { x: 11, spd: 0.17, len: h * 0.36, off: 0.08, w: 2.0 },
              { x: w - 11, spd: 0.15, len: h * 0.34, off: 0.48, w: 2.0 },
              { x: 37, spd: 0.12, len: h * 0.22, off: 0.72, w: 1.35 },
              { x: w - 37, spd: 0.13, len: h * 0.24, off: 0.26, w: 1.35 },
            ];
            rivulets.forEach((d) => {
              const ph = isLdm ? 0.55 : (t * d.spd + d.off) % 1;
              const curLen = d.len * easeOutCubic(Math.min(1, ph * 1.25));
              const fade = ph > 0.80 ? (1 - ph) / 0.20 : 1;
              const g = ctx.createLinearGradient(d.x, 8, d.x, 8 + curLen);
              g.addColorStop(0, 'rgba(56, 189, 248, 0)');
              g.addColorStop(0.35, 'rgba(56, 189, 248, 0.36)');
              g.addColorStop(1, 'rgba(186, 230, 253, 0.72)');
              ctx.globalAlpha = fade * 0.82;
              ctx.strokeStyle = g;
              ctx.lineWidth = d.w;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(d.x, 8);
              ctx.lineTo(d.x, 8 + curLen);
              ctx.stroke();
              ctx.fillStyle = '#e0f2fe';
              ctx.beginPath();
              ctx.arc(d.x, 8 + curLen, d.w * 0.82, 0, Math.PI * 2);
              ctx.fill();
            });

            if (!isLdm) {
              for (let b = 0; b < 9; b++) {
                const ph = (t * (0.14 + (b % 3) * 0.04) + b * 0.13) % 1;
                const bx = (b % 2 === 0 ? 18 + (b * 9) % 34 : w - 18 - (b * 9) % 34) + Math.sin(t * 2.2 + b) * 4.5;
                const by = h - 14 - ph * (h * 0.74);
                const br = 1.6 + (b % 3) * 1.05;
                const ba = Math.sin(ph * Math.PI) * 0.52;
                ctx.globalAlpha = ba;
                ctx.strokeStyle = '#bae6fd';
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.arc(bx, by, br, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(0.45, br * 0.28), 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();
          } else           if (def.style === 'hsk1_calli') {
            // HSK 1 INNER: Antique Red-Ruled Xuan Letter Paper (红格信笺) + Faint Center '初' + Ink-Drop Ripples
            ctx.save();
            ctx.strokeStyle = 'rgba(168, 40, 28, 0.13)';
            ctx.lineWidth = 0.85;
            [20, 44, w - 44, w - 20].forEach((gx) => {
              ctx.beginPath();
              ctx.moveTo(gx, 14);
              ctx.lineTo(gx, h - 14);
              ctx.stroke();
            });
            ctx.fillStyle = 'rgba(42, 34, 24, 0.065)';
            ctx.font = '400 132px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('初', w * 0.5, h * 0.44);

            const drops = [
              { x: w * 0.16, y: h * 0.28, ph: 0.0, spd: 0.24, maxR: 26 },
              { x: w * 0.84, y: h * 0.66, ph: 0.48, spd: 0.22, maxR: 30 },
              { x: w * 0.18, y: h * 0.78, ph: 0.76, spd: 0.20, maxR: 22 },
            ];
            drops.forEach((dp) => {
              const p = isLdm ? 0.45 : (t * dp.spd + dp.ph) % 1;
              const r = 3 + dp.maxR * easeOutCubic(p);
              const a = Math.sin(p * Math.PI) * 0.24;
              ctx.strokeStyle = `rgba(34, 30, 24, ${a.toFixed(3)})`;
              ctx.lineWidth = 1.4 * (1 - p * 0.5);
              ctx.beginPath();
              ctx.arc(dp.x, dp.y, r, 0, Math.PI * 2);
              ctx.stroke();
              if (p < 0.35) {
                ctx.fillStyle = `rgba(34, 30, 24, ${(a * 0.9).toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(dp.x, dp.y, 2.2 * (1 - p), 0, Math.PI * 2);
                ctx.fill();
              }
            });
            ctx.restore();
          } else if (def.style === 'hsk2_calli') {
            // HSK 2 INNER: Qinghua Silk Scroll — Vertical Calligraphy (笔走龙蛇) + Dripping Indigo Ink + Misty Ink-River Waves
            ctx.save();
            ctx.fillStyle = 'rgba(24, 58, 118, 0.16)';
            ctx.font = '400 26px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const colL = ['笔', '走', '龙', '蛇'];
            const colR = ['行', '云', '流', '水'];
            colL.forEach((ch, idx) => {
              const fy = isLdm ? 0 : Math.sin(t * 1.1 + idx * 0.7) * 1.5;
              ctx.fillText(ch, 24, h * 0.22 + idx * Math.min(40, h * 0.15) + fy);
            });
            colR.forEach((ch, idx) => {
              const fy = isLdm ? 0 : Math.cos(t * 1.0 + idx * 0.7) * 1.5;
              ctx.fillText(ch, w - 24, h * 0.24 + idx * Math.min(40, h * 0.15) + fy);
            });

            for (let layer = 0; layer < 3; layer++) {
              const baseY = h - 22 - layer * 14;
              ctx.beginPath();
              ctx.moveTo(0, h);
              for (let x = 0; x <= w; x += 14) {
                const wy = baseY + Math.sin(x * 0.024 + t * (0.9 + layer * 0.25) + layer * 1.8) * (4.5 - layer * 0.8);
                ctx.lineTo(x, wy);
              }
              ctx.lineTo(w, h);
              ctx.closePath();
              ctx.fillStyle = `rgba(30, 74, 148, ${(0.075 - layer * 0.018).toFixed(3)})`;
              ctx.fill();
            }

            const drips = [
              { x: 11, spd: 0.16, len: h * 0.36, off: 0.05, w: 2.2 },
              { x: w - 11, spd: 0.14, len: h * 0.34, off: 0.44, w: 2.2 },
              { x: 36, spd: 0.11, len: h * 0.20, off: 0.72, w: 1.5 },
              { x: w - 36, spd: 0.12, len: h * 0.22, off: 0.22, w: 1.5 },
            ];
            drips.forEach((d) => {
              const ph = isLdm ? 0.6 : (t * d.spd + d.off) % 1;
              const curLen = d.len * easeOutCubic(Math.min(1, ph * 1.25));
              const fade = ph > 0.82 ? (1 - ph) / 0.18 : 1;
              const g = ctx.createLinearGradient(d.x, 6, d.x, 6 + curLen);
              g.addColorStop(0, 'rgba(30, 64, 175, 0)');
              g.addColorStop(0.3, 'rgba(30, 64, 175, 0.36)');
              g.addColorStop(1, 'rgba(59, 130, 246, 0.62)');
              ctx.globalAlpha = fade * 0.85;
              ctx.strokeStyle = g;
              ctx.lineWidth = d.w;
              ctx.lineCap = 'round';
              ctx.beginPath();
              ctx.moveTo(d.x, 6);
              ctx.lineTo(d.x, 6 + curLen);
              ctx.stroke();
              ctx.fillStyle = 'rgba(59, 130, 246, 0.68)';
              ctx.beginPath();
              ctx.ellipse(d.x, 6 + curLen, d.w * 0.9, d.w * 1.25, 0, 0, Math.PI * 2);
              ctx.fill();
            });
            ctx.restore();
          } else if (def.style === 'legend') {
            // LEGEND INNER (传奇至尊 · 80,000 SC): Royal Cosmic Silk Slash + Giant '传/奇' Gold Watermark + Prismatic Starfield
            ctx.save();
            // Twin sweeping celestial gold-amethyst brush arcs
            const arc1 = ctx.createLinearGradient(0, h * 0.86, w, h * 0.12);
            arc1.addColorStop(0, 'rgba(147, 51, 234, 0.04)');
            arc1.addColorStop(0.32, 'rgba(192, 132, 252, 0.22)');
            arc1.addColorStop(0.62, 'rgba(253, 224, 71, 0.24)');
            arc1.addColorStop(1, 'rgba(56, 189, 248, 0.05)');
            ctx.strokeStyle = arc1;
            ctx.lineWidth = 26;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(w * 0.03, h * 0.86);
            ctx.bezierCurveTo(w * 0.30, h * 0.56, w * 0.68, h * 0.42, w * 0.97, h * 0.12);
            ctx.stroke();

            const arc2 = ctx.createLinearGradient(w, h * 0.82, 0, h * 0.18);
            arc2.addColorStop(0, 'rgba(56, 189, 248, 0.03)');
            arc2.addColorStop(0.45, 'rgba(253, 224, 71, 0.14)');
            arc2.addColorStop(1, 'rgba(168, 85, 247, 0.04)');
            ctx.strokeStyle = arc2;
            ctx.lineWidth = 10;
            ctx.beginPath();
            ctx.moveTo(w * 0.96, h * 0.78);
            ctx.bezierCurveTo(w * 0.62, h * 0.60, w * 0.36, h * 0.34, w * 0.04, h * 0.18);
            ctx.stroke();

            // Subtle imperial calligraphy watermark '传' & '奇'
            ctx.fillStyle = 'rgba(253, 224, 71, 0.085)';
            ctx.font = '400 92px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('传', w * 0.23, h * 0.28);
            ctx.fillText('奇', w * 0.77, h * 0.72);

            // Drifting prismatic 4-point celestial sparkles (gold, white, amethyst, cyan)
            const lgCols = ['#fef08a', '#ffffff', '#d8b4fe', '#7dd3fc'];
            const starCnt = isLdm ? 8 : 24;
            for (let i = 0; i < starCnt; i++) {
              const gx = ((i * 59.7 + 7) % 90 + 5) * 0.01 * w + (isLdm ? 0 : Math.sin(t * 1.1 + i) * 4);
              const baseGy = ((i * 41.3 + 9) % 88 + 6) * 0.01 * h;
              const gy = isLdm ? baseGy : (baseGy - t * (7 + (i % 4) * 2.8) + h * 4) % h;
              const tw = isLdm ? 0.6 : 0.28 + 0.68 * Math.abs(Math.sin(t * 1.9 + i * 1.3));
              const sr = 2.4 + (i % 3) * 1.5;
              ctx.globalAlpha = tw;
              ctx.fillStyle = lgCols[i % lgCols.length];
              ctx.beginPath();
              ctx.moveTo(gx, gy - sr);
              ctx.lineTo(gx + sr * 0.28, gy - sr * 0.28);
              ctx.lineTo(gx + sr, gy);
              ctx.lineTo(gx + sr * 0.28, gy + sr * 0.28);
              ctx.lineTo(gx, gy + sr);
              ctx.lineTo(gx - sr * 0.28, gy + sr * 0.28);
              ctx.lineTo(gx - sr, gy);
              ctx.lineTo(gx - sr * 0.28, gy - sr * 0.28);
              ctx.closePath();
              ctx.fill();
            }
            ctx.restore();
          } else if (def.style === 'hsk3_calli') {
            // HSK 3 INNER: Black Xuan Gold-Leaf Paper (黑宣洒金) + Diagonal Wild-Cursive Slash + Rising Gold Embers
            ctx.save();
            const slashG = ctx.createLinearGradient(0, h * 0.82, w, h * 0.16);
            slashG.addColorStop(0, 'rgba(185, 28, 28, 0.04)');
            slashG.addColorStop(0.35, 'rgba(217, 119, 6, 0.16)');
            slashG.addColorStop(0.68, 'rgba(251, 191, 36, 0.19)');
            slashG.addColorStop(1, 'rgba(185, 28, 28, 0.03)');
            ctx.strokeStyle = slashG;
            ctx.lineWidth = 24;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(w * 0.04, h * 0.82);
            ctx.bezierCurveTo(w * 0.32, h * 0.62, w * 0.66, h * 0.36, w * 0.96, h * 0.15);
            ctx.stroke();

            ctx.fillStyle = 'rgba(251, 191, 36, 0.075)';
            ctx.font = '400 84px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('登', w * 0.24, h * 0.30);
            ctx.fillText('峰', w * 0.76, h * 0.72);

            for (let i = 0; i < 22; i++) {
              const gx = ((i * 67.3) % 90 + 5) * 0.01 * w;
              const baseGy = ((i * 43.9) % 88 + 6) * 0.01 * h;
              const gy = isLdm ? baseGy : (baseGy - t * (6 + (i % 4) * 2.5) + h * 4) % h;
              const tw = isLdm ? 0.55 : 0.28 + 0.62 * Math.abs(Math.sin(t * 1.6 + i * 1.1));
              ctx.globalAlpha = tw;
              ctx.fillStyle = i % 4 === 0 ? '#ef4444' : i % 2 === 0 ? '#fef3c7' : '#f59e0b';
              ctx.save();
              ctx.translate(gx, gy);
              ctx.rotate(i * 0.8 + (isLdm ? 0 : t * 0.6));
              ctx.fillRect(-2, -1.1, 4, 2.2);
              ctx.restore();
            }
            ctx.restore();
          } else if (def.style === 'shop_bamboo') {
            // SHOP BAMBOO INNER (竹林幽韵): Misty Jade Xuan Paper + Distant Bamboo Silhouettes + Faint '竹' + Drifting Jade Leaves
            ctx.save();
            ctx.strokeStyle = 'rgba(25, 92, 68, 0.11)';
            ctx.lineWidth = 0.9;
            [22, 46, w - 46, w - 22].forEach((gx) => {
              ctx.beginPath(); ctx.moveTo(gx, 14); ctx.lineTo(gx, h - 14); ctx.stroke();
            });
            const drawStalk = (sx, segs, dir) => {
              ctx.strokeStyle = 'rgba(27, 94, 70, 0.14)';
              ctx.lineWidth = 3.2;
              ctx.beginPath();
              ctx.moveTo(sx, h - 10);
              const sway = isLdm ? 0 : Math.sin(t * 1.1 + sx) * 3.5;
              ctx.quadraticCurveTo(sx + dir * 6 + sway * 0.5, h * 0.5, sx + dir * 10 + sway, 14);
              ctx.stroke();
              for (let s = 1; s <= segs; s++) {
                const ny = h - 10 - ((h - 24) * s) / (segs + 0.5);
                ctx.fillStyle = 'rgba(27, 94, 70, 0.22)';
                ctx.fillRect(sx + dir * (s * 1.6) - 4, ny, 8, 1.8);
              }
            };
            drawStalk(26, 4, 1);
            drawStalk(w - 28, 4, -1);

            ctx.fillStyle = 'rgba(25, 92, 68, 0.08)';
            ctx.font = '400 132px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('竹', w * 0.5, h * 0.44);

            for (let i = 0; i < (isLdm ? 4 : 9); i++) {
              const p = ((t * (0.14 + (i % 3) * 0.04) + i * 0.17) % 1);
              const lx = (w * 0.14 + ((i * 89) % (w * 0.72))) + Math.sin(t * 1.4 + i) * 10;
              const ly = p * (h + 20) - 10;
              ctx.save();
              ctx.translate(lx, ly);
              ctx.rotate(Math.sin(t * 1.2 + i) * 0.6 + 0.5);
              ctx.globalAlpha = Math.sin(p * Math.PI) * 0.42;
              ctx.fillStyle = i % 2 === 0 ? '#1f6b50' : '#3ca37c';
              ctx.beginPath();
              ctx.ellipse(0, 0, 7.5, 2.2, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();
          } else if (def.style === 'shop_plum') {
            // SHOP PLUM INNER (雪梅映丹): Snow-Rose Xuan Paper + Faint '梅' + Falling Snowflakes & Crimson Petals
            ctx.save();
            ctx.fillStyle = 'rgba(154, 34, 54, 0.075)';
            ctx.font = '400 132px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('梅', w * 0.5, h * 0.44);

            for (let i = 0; i < (isLdm ? 5 : 12); i++) {
              const p = ((t * (0.11 + (i % 3) * 0.03) + i * 0.19) % 1);
              const sx = (w * 0.08 + ((i * 73) % (w * 0.84))) + Math.sin(t + i) * 7;
              const sy = p * (h + 16) - 8;
              ctx.globalAlpha = Math.sin(p * Math.PI) * 0.65;
              ctx.fillStyle = '#ffffff';
              ctx.beginPath();
              ctx.arc(sx, sy, 1.8 + (i % 3) * 0.7, 0, Math.PI * 2);
              ctx.fill();
            }
            for (let i = 0; i < (isLdm ? 4 : 8); i++) {
              const p = ((t * (0.15 + (i % 2) * 0.04) + i * 0.23) % 1);
              const px = (w * 0.12 + ((i * 97) % (w * 0.76))) + Math.cos(t * 1.3 + i) * 11;
              const py = p * (h + 20) - 10;
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(t * 0.8 + i);
              ctx.globalAlpha = Math.sin(p * Math.PI) * 0.48;
              ctx.fillStyle = i % 2 === 0 ? '#c9344c' : '#e8788a';
              ctx.beginPath();
              ctx.ellipse(0, 0, 4.2, 2.8, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();
          } else if (def.style === 'shop_dragon') {
            // SHOP DRAGON INNER (墨龙凌霄): Black Xuan Gold-Leaf + Sweeping Ink-Gold Dragon Arc + Faint '龙' + Rising Gold Embers
            ctx.save();
            const arcG = ctx.createLinearGradient(0, h * 0.84, w, h * 0.14);
            arcG.addColorStop(0, 'rgba(185, 28, 28, 0.06)');
            arcG.addColorStop(0.38, 'rgba(217, 119, 6, 0.22)');
            arcG.addColorStop(0.68, 'rgba(251, 191, 36, 0.24)');
            arcG.addColorStop(1, 'rgba(185, 28, 28, 0.04)');
            ctx.strokeStyle = arcG;
            ctx.lineWidth = 22;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(w * 0.05, h * 0.80);
            ctx.bezierCurveTo(w * 0.28, h * 0.35, w * 0.72, h * 0.68, w * 0.95, h * 0.18);
            ctx.stroke();

            ctx.fillStyle = 'rgba(251, 191, 36, 0.09)';
            ctx.font = '400 132px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('龙', w * 0.5, h * 0.44);

            for (let i = 0; i < (isLdm ? 6 : 16); i++) {
              const p = ((t * (0.16 + (i % 4) * 0.04) + i * 0.13) % 1);
              const gx = (w * 0.08 + ((i * 67) % (w * 0.84))) + Math.sin(t * 1.4 + i) * 6;
              const gy = h - p * (h + 18) + 8;
              ctx.globalAlpha = Math.sin(p * Math.PI) * 0.72;
              ctx.fillStyle = i % 4 === 0 ? '#ef4444' : i % 2 === 0 ? '#fef3c7' : '#f59e0b';
              ctx.save();
              ctx.translate(gx, gy);
              ctx.rotate(i * 0.7 + (isLdm ? 0 : t * 0.7));
              ctx.fillRect(-2.2, -1.2, 4.4, 2.4);
              ctx.restore();
            }
            ctx.restore();
          } else if (def.style === 'shop_phoenix') {
            // SHOP PHOENIX INNER (朱雀浴火): Blazing vermilion-gold flame arc + faint '凤' + rising fire sparks
            ctx.save();
            const fArc = ctx.createLinearGradient(0, h * 0.85, w, h * 0.14);
            fArc.addColorStop(0, 'rgba(185, 28, 28, 0.08)');
            fArc.addColorStop(0.42, 'rgba(234, 88, 12, 0.28)');
            fArc.addColorStop(0.76, 'rgba(253, 224, 71, 0.28)');
            fArc.addColorStop(1, 'rgba(239, 68, 68, 0.05)');
            ctx.strokeStyle = fArc;
            ctx.lineWidth = 24;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(w * 0.04, h * 0.84);
            ctx.bezierCurveTo(w * 0.34, h * 0.42, w * 0.66, h * 0.64, w * 0.96, h * 0.14);
            ctx.stroke();

            ctx.fillStyle = 'rgba(251, 146, 60, 0.10)';
            ctx.font = '400 130px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('凤', w * 0.5, h * 0.45);

            for (let i = 0; i < (isLdm ? 7 : 18); i++) {
              const p = ((t * (0.20 + (i % 4) * 0.04) + i * 0.12) % 1);
              const gx = (w * 0.08 + ((i * 61) % (w * 0.84))) + Math.sin(t * 2.2 + i) * 7;
              const gy = h - p * (h + 16) + 8;
              ctx.globalAlpha = Math.sin(p * Math.PI) * 0.82;
              ctx.fillStyle = i % 3 === 0 ? '#fef08a' : (i % 2 === 0 ? '#fb923c' : '#ef4444');
              ctx.beginPath();
              ctx.arc(gx, gy, 1.8 + (i % 3) * 0.9, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (def.style === 'shop_tiger') {
            // SHOP WHITE TIGER INNER (白虎啸雪): Icy frost-silver slash + faint '虎' + drifting snow crystals
            ctx.save();
            const tArc = ctx.createLinearGradient(0, h * 0.16, w, h * 0.84);
            tArc.addColorStop(0, 'rgba(224, 242, 254, 0.06)');
            tArc.addColorStop(0.45, 'rgba(125, 211, 252, 0.24)');
            tArc.addColorStop(0.75, 'rgba(255, 255, 255, 0.22)');
            tArc.addColorStop(1, 'rgba(56, 189, 248, 0.04)');
            ctx.strokeStyle = tArc;
            ctx.lineWidth = 22;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(w * 0.05, h * 0.20);
            ctx.bezierCurveTo(w * 0.36, h * 0.52, w * 0.64, h * 0.36, w * 0.95, h * 0.82);
            ctx.stroke();

            ctx.fillStyle = 'rgba(186, 230, 253, 0.095)';
            ctx.font = '400 130px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('虎', w * 0.5, h * 0.45);

            for (let i = 0; i < (isLdm ? 7 : 20); i++) {
              const p = ((t * (0.14 + (i % 4) * 0.03) + i * 0.11) % 1);
              const gx = (w * 0.06 + ((i * 53) % (w * 0.88))) + Math.sin(t * 1.4 + i) * 8;
              const gy = p * (h + 16) - 8;
              ctx.globalAlpha = Math.sin(p * Math.PI) * 0.78;
              ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#7dd3fc';
              ctx.beginPath();
              ctx.arc(gx, gy, 1.5 + (i % 3) * 0.8, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (def.style === 'shop_lotus') {
            ctx.save();
            for (let r = 0; r < 3; r++) {
              const p = (t * 0.22 + r * 0.33) % 1;
              ctx.strokeStyle = `rgba(13,148,136,${((1 - p) * 0.22).toFixed(3)})`;
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.arc(w * 0.5, h * 0.52, 22 + p * Math.min(w, h) * 0.44, 0, Math.PI * 2);
              ctx.stroke();
            }
            for (let i = 0; i < 10; i++) {
              const p = (t * 0.14 + i * 0.17) % 1;
              const px = w * (0.1 + ((i * 37) % 80) / 100) + Math.sin(t * 1.4 + i) * 10;
              const py = p * (h + 16) - 8;
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(t * 0.9 + i);
              ctx.fillStyle = i % 2 === 0 ? 'rgba(244,114,182,0.42)' : 'rgba(20,184,166,0.34)';
              ctx.beginPath();
              ctx.ellipse(0, 0, 5.2, 2.4, 0, 0, Math.PI * 2);
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();
          } else if (def.style === 'shop_autumn') {
            ctx.save();
            for (let i = 0; i < 12; i++) {
              const p = (t * 0.16 + i * 0.14) % 1;
              const gx = ((i * 61 + Math.sin(t * 1.2 + i) * 18) % (w + 16)) - 8;
              const gy = p * (h + 20) - 10;
              ctx.save();
              ctx.translate(gx, gy);
              ctx.rotate(t * 1.1 + i * 0.8);
              ctx.fillStyle = i % 2 === 0 ? 'rgba(217,119,6,0.42)' : 'rgba(245,158,11,0.48)';
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.arc(0, 0, 6.2, -2.3, -0.8);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();
          } else if (def.style === 'shop_xuanwu') {
            ctx.save();
            for (let wv = 0; wv < 3; wv++) {
              ctx.strokeStyle = `rgba(45,212,191,${(0.16 + wv * 0.05).toFixed(2)})`;
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              for (let x = 0; x <= w; x += 14) {
                const y = h * (0.68 + wv * 0.10) + Math.sin(x * 0.035 + t * 2.0 + wv * 1.4) * 6;
                if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
              }
              ctx.stroke();
            }
            for (let i = 0; i < 14; i++) {
              const p = (t * 0.22 + i * 0.16) % 1;
              const bx = ((i * 59) % Math.max(20, w - 20)) + 10 + Math.sin(t * 1.8 + i) * 8;
              const by = h - p * (h + 16);
              ctx.fillStyle = i % 2 === 0 ? 'rgba(94,234,212,0.58)' : 'rgba(56,189,248,0.52)';
              ctx.beginPath();
              ctx.arc(bx, by, 1.5 + (i % 3) * 0.9, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (def.style === 'shop_qilin') {
            ctx.save();
            const qGrad = ctx.createLinearGradient(0, h, w, 0);
            qGrad.addColorStop(0, 'rgba(168,85,247,0)');
            qGrad.addColorStop(0.45, 'rgba(250,204,21,0.16)');
            qGrad.addColorStop(0.55, 'rgba(192,132,252,0.22)');
            qGrad.addColorStop(1, 'rgba(250,204,21,0)');
            ctx.fillStyle = qGrad;
            ctx.fillRect(0, 0, w, h);
            for (let i = 0; i < 18; i++) {
              const sx = ((i * 67 + 19) % Math.max(20, w - 16)) + 8;
              const sy = ((i * 43 + 17) % Math.max(20, h - 16)) + 8;
              const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 2.4 + i * 1.1));
              ctx.fillStyle = i % 3 === 0 ? `rgba(254,240,138,${tw.toFixed(2)})` : `rgba(216,180,254,${(tw * 0.85).toFixed(2)})`;
              ctx.beginPath();
              ctx.arc(sx, sy, 1.2 + (i % 3) * 0.85, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else if (def.style === 'shop_ziwei_galaxy') {
            ctx.save();
            // Sweeping translucent Milky Way diagonal nebula band
            const mw = ctx.createLinearGradient(0, h * 0.92, w, h * 0.08);
            mw.addColorStop(0, 'rgba(109,40,217,0.03)');
            mw.addColorStop(0.32, 'rgba(168,85,247,0.22)');
            mw.addColorStop(0.52, 'rgba(253,224,71,0.16)');
            mw.addColorStop(0.72, 'rgba(192,132,252,0.20)');
            mw.addColorStop(1, 'rgba(88,28,135,0.03)');
            ctx.strokeStyle = mw;
            ctx.lineWidth = Math.max(26, Math.min(w, h) * 0.14);
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(w * 0.02, h * 0.86);
            ctx.bezierCurveTo(w * 0.34, h * 0.56, w * 0.66, h * 0.42, w * 0.98, h * 0.14);
            ctx.stroke();

            // Subtle imperial calligraphy watermark '紫' & '微'
            ctx.fillStyle = 'rgba(216, 180, 254, 0.075)';
            ctx.font = '400 84px "Ma Shan Zheng", "ToneOZ-Tsuipita-TC", "Noto Serif SC", serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('紫', w * 0.20, h * 0.26);
            ctx.fillText('微', w * 0.80, h * 0.74);

            // Live DEV-inspired Violet-Gold Constellation Star-Network (continuous phase, zero hover jump)
            const nStars = isLdm ? 10 : 22;
            const zPts = [];
            for (let i = 0; i < nStars; i++) {
              const bx = ((i * 73.1 + 17) % 88 + 6) * 0.01 * w;
              const by = ((i * 47.3 + 11) % 86 + 7) * 0.01 * h;
              const dx = isLdm ? 0 : Math.sin(ziweiPhase * 0.52 + i * 1.7) * 14;
              const dy = isLdm ? 0 : Math.cos(ziweiPhase * 0.44 + i * 2.1) * 11;
              zPts.push({
                x: clamp(bx + dx, 8, w - 8),
                y: clamp(by + dy, 8, h - 8),
                gold: i % 3 === 0,
                major: i % 4 === 0,
                tw: isLdm ? 0.72 : 0.38 + 0.62 * Math.abs(Math.sin(t * 2.1 + i * 1.3)),
              });
            }
            const linkDist = Math.min(w, h) * 0.34;
            ctx.lineWidth = 0.85;
            for (let i = 0; i < zPts.length; i++) {
              for (let j = i + 1; j < zPts.length; j++) {
                const d = Math.hypot(zPts[i].x - zPts[j].x, zPts[i].y - zPts[j].y);
                if (d < linkDist) {
                  const la = (1 - d / linkDist) * 0.42 * Math.min(zPts[i].tw, zPts[j].tw);
                  ctx.strokeStyle = (zPts[i].gold || zPts[j].gold)
                    ? `rgba(253, 224, 71, ${la.toFixed(3)})`
                    : `rgba(216, 180, 254, ${la.toFixed(3)})`;
                  ctx.beginPath();
                  ctx.moveTo(zPts[i].x, zPts[i].y);
                  ctx.lineTo(zPts[j].x, zPts[j].y);
                  ctx.stroke();
                }
              }
            }
            for (let i = 0; i < zPts.length; i++) {
              const p = zPts[i];
              ctx.globalAlpha = p.tw;
              ctx.fillStyle = p.gold ? '#fef08a' : (p.major ? '#ffffff' : '#d8b4fe');
              if (p.major) {
                const sr = 3.6 + (i % 2) * 1.2;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y - sr); ctx.lineTo(p.x + sr * 0.26, p.y - sr * 0.26);
                ctx.lineTo(p.x + sr, p.y); ctx.lineTo(p.x + sr * 0.26, p.y + sr * 0.26);
                ctx.lineTo(p.x, p.y + sr); ctx.lineTo(p.x - sr * 0.26, p.y + sr * 0.26);
                ctx.lineTo(p.x - sr, p.y); ctx.lineTo(p.x - sr * 0.26, p.y - sr * 0.26);
                ctx.closePath();
                ctx.fill();
              } else {
                ctx.beginPath();
                ctx.arc(p.x, p.y, 1.5 + (i % 2) * 0.7, 0, Math.PI * 2);
                ctx.fill();
              }
            }
            ctx.restore();
          }
          if (def.style === 'platinum') {
            ctx.save();
            ctx.strokeStyle = def.accent;
            ctx.lineWidth = 1.25;
            for (let r = 0; r < 3; r++) {
              ctx.globalAlpha = (0.26 - r * 0.06) * clamp(sceneTime / 0.7, 0, 1);
              const ry = h - 10 - r * 7;
              ctx.beginPath();
              for (let x = 10; x <= w - 10; x += 8) {
                const wy = ry + Math.sin(x * 0.045 + t * 2.1 + r * 1.3) * 2.2;
                if (x === 10) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
              }
              ctx.stroke();
            }
            ctx.restore();
          } else if (def.style === 'radiant') {
            // 1. Radiant Sunburst Halo rotating behind Rank Emblem
            const cx = w * 0.5, cy = Math.min(h * 0.30, 96);
            const haloFade = clamp(sceneTime / 0.55, 0, 1);
            ctx.save();
            const radGlow = ctx.createRadialGradient(cx, cy, 8, cx, cy, Math.max(w, h) * 0.46);
            radGlow.addColorStop(0, 'rgba(255, 255, 240, 0.58)');
            radGlow.addColorStop(0.36, 'rgba(255, 224, 112, 0.24)');
            radGlow.addColorStop(1, 'rgba(255, 210, 72, 0)');
            ctx.fillStyle = radGlow;
            ctx.globalAlpha = haloFade;
            ctx.fillRect(0, 0, w, h);

            // Rotating Sunburst Rays
            ctx.translate(cx, cy);
            ctx.rotate(isLdm ? 0.2 : t * 0.16);
            const rayCount = 12;
            const rayLen = Math.max(w, h) * 0.62;
            for (let i = 0; i < rayCount; i++) {
              ctx.save();
              ctx.rotate((i * Math.PI * 2) / rayCount);
              const rg = ctx.createLinearGradient(0, 0, 0, -rayLen);
              rg.addColorStop(0, 'rgba(255, 248, 200, 0.34)');
              rg.addColorStop(0.55, 'rgba(246, 200, 68, 0.12)');
              rg.addColorStop(1, 'rgba(246, 200, 68, 0)');
              ctx.fillStyle = rg;
              ctx.beginPath();
              ctx.moveTo(0, 0);
              ctx.lineTo(-12, -rayLen);
              ctx.lineTo(12, -rayLen);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            }
            ctx.restore();

            // 2. Opening Shockwave Burst Ring on open (0 -> 0.95s)
            if (!isLdm && sceneTime < 0.98) {
              const p = easeOutCubic(clamp(sceneTime / 0.95, 0, 1));
              ctx.save();
              ctx.strokeStyle = '#fff5c2';
              ctx.lineWidth = lerp(4.2, 0.8, p);
              ctx.globalAlpha = (1 - p) * 0.85;
              ctx.beginPath();
              ctx.arc(cx, cy, 18 + p * Math.max(w, h) * 0.58, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();
            }

            // 3. Diagonal Prism Shimmer Sweep
            if (!isLdm) {
              const sweepPos = ((t * 160) % (w + h + 200)) - 100;
              ctx.save();
              const gr = ctx.createLinearGradient(sweepPos - 64, 0, sweepPos + 64, h * 0.78);
              gr.addColorStop(0, 'rgba(255,255,255,0)');
              gr.addColorStop(0.5, 'rgba(255,254,240,0.44)');
              gr.addColorStop(1, 'rgba(255,255,255,0)');
              ctx.fillStyle = gr;
              ctx.fillRect(0, 0, w, h);
              ctx.restore();
            }

            // 4. Dual Undulating Golden Silk Ribbons on edges
            ctx.save();
            ctx.strokeStyle = def.accent;
            ctx.globalAlpha = 0.48 * haloFade;
            ctx.lineWidth = 2.0;
            for (let s = 0; s < 2; s++) {
              const bx = s === 0 ? 13 : w - 13;
              ctx.beginPath();
              for (let y = 20; y <= h - 20; y += 7) {
                const sx = bx + Math.sin(y * 0.042 + t * 2.4 + s * 2.4) * 5.2;
                if (y === 20) ctx.moveTo(sx, y); else ctx.lineTo(sx, y);
              }
              ctx.stroke();
            }
            ctx.restore();
          }

          // Smooth Tapered Chasing Perimeter LED Beams for VIP & Post-Radiant frames
          if (!isLdm && ['pro', 'admin', 'dev', 'radiant', 'radiant_ember', 'vanguard', 'sovereign', 'zenith', 'legend', 'shop_phoenix', 'shop_tiger', 'shop_xuanwu', 'shop_qilin'].includes(def.style)) {
            const pad = 4;
            const topL = Math.max(10, w - pad * 2);
            const rightL = Math.max(10, h - pad * 2);
            const perim = 2 * (topL + rightL);
            const ledCfg =
              def.style === 'radiant'
                ? { count: 4, speed: 210, tail: 68, steps: 20, colTail: '#f5b82e', colHead: '#ffffff', glow: '#ffdf6b', width: 2.8 }
                : def.style === 'admin'
                ? { count: 2, speed: 185, tail: 78, steps: 20, colTail: '#1d74d8', colHead: '#bae6fd', glow: '#2589f5', width: 2.9 }
                : def.style === 'dev'
                ? { count: 2, speed: 225, tail: 62, steps: 18, colTail: '#a1a1aa', colHead: '#ffffff', glow: '#ffffff', width: 2.2 }
                : def.style === 'shop_phoenix'
                ? { count: 3, speed: 220, tail: 74, steps: 20, colTail: '#f97316', colHead: '#fef08a', glow: '#fb923c', width: 3.0 }
                : def.style === 'shop_tiger'
                ? { count: 3, speed: 215, tail: 74, steps: 20, colTail: '#38bdf8', colHead: '#ffffff', glow: '#7dd3fc', width: 3.0 }
                : def.style === 'shop_xuanwu'
                ? { count: 3, speed: 205, tail: 78, steps: 20, colTail: '#0d9488', colHead: '#99f6e4', glow: '#2dd4bf', width: 3.0 }
                : def.style === 'shop_qilin'
                ? { count: 4, speed: 235, tail: 82, steps: 22, colTail: '#a855f7', colHead: '#fef08a', glow: '#facc15', width: 3.2 }
                : def.style === 'shop_ziwei_galaxy'
                ? { count: 4, speed: 220, tail: 86, steps: 24, colTail: '#9333ea', colHead: '#fef9c3', glow: '#d8b4fe', width: 3.2 }
                : { count: 2, speed: 175, tail: 70, steps: 20, colTail: '#e6b235', colHead: '#fff7cc', glow: '#f6d67a', width: 2.5 };

            const pointOnPerim = (d) => {
              const dd = ((d % perim) + perim) % perim;
              if (dd < topL) return [pad + dd, pad];
              if (dd < topL + rightL) return [w - pad, pad + (dd - topL)];
              if (dd < 2 * topL + rightL) return [w - pad - (dd - topL - rightL), h - pad];
              return [pad, h - pad - (dd - 2 * topL - rightL)];
            };

            ctx.save();
            ctx.lineCap = 'round';
            for (let s = 0; s < ledCfg.count; s++) {
              const headDist = (t * ledCfg.speed + s * (perim / ledCfg.count)) % perim;
              const segStep = ledCfg.tail / ledCfg.steps;
              let prevPt = pointOnPerim(headDist - ledCfg.tail);
              for (let k = 1; k <= ledCfg.steps; k++) {
                const frac = k / ledCfg.steps;
                const curPt = pointOnPerim(headDist - ledCfg.tail + k * segStep);
                ctx.strokeStyle = frac > 0.72 ? ledCfg.colHead : ledCfg.colTail;
                ctx.lineWidth = lerp(0.7, ledCfg.width, frac);
                ctx.globalAlpha = frac * frac * 0.95;
                ctx.shadowColor = ledCfg.glow;
                ctx.shadowBlur = frac > 0.75 ? 10 : 4;
                ctx.beginPath();
                ctx.moveTo(prevPt[0], prevPt[1]);
                ctx.lineTo(curPt[0], curPt[1]);
                ctx.stroke();
                prevPt = curPt;
              }
              // Bright glowing comet tip
              ctx.fillStyle = ledCfg.colHead;
              ctx.globalAlpha = 0.98;
              ctx.shadowColor = ledCfg.glow;
              ctx.shadowBlur = 12;
              ctx.beginPath();
              ctx.arc(prevPt[0], prevPt[1], ledCfg.width * 0.82, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          }

          // Main Botanical / Circuit Layers
          if (branches.length > 0) drawSmoothBranches(ctx, def, t);
          if (bambooStalks.length > 0) drawBambooOrReeds(ctx, def, t);

          if (def.style === 'diamond' && wisteriaStrands.length > 0) {
            for (const st of wisteriaStrands) {
              const lp = easeOutCubic(clamp((sceneTime - st.delay) / 0.65, 0, 1));
              if (lp <= 0) continue;
              const sw = Math.sin(t * 1.5 + st.phase) * 3.2;
              ctx.save();
              for (let k = 0; k < st.count; k++) {
                const u = k / st.count;
                if (u > lp) break;
                const px = st.x + sw * u * u;
                const py = st.y0 + k * 10.5 * lp;
                const rad = Math.max(2.0, 4.8 - k * 0.52);
                const gr = ctx.createRadialGradient(px - 1, py - 1, 0.5, px, py, rad);
                gr.addColorStop(0, '#f7e8ff');
                gr.addColorStop(1, k % 2 === 0 ? def.accent : '#9348b8');
                ctx.fillStyle = gr;
                ctx.globalAlpha = (0.9 - k * 0.09) * lp;
                ctx.beginPath(); ctx.arc(px, py, rad, 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();
            }
          }

          if (false && def.style === 'admin' && sceneTime > 0.35) {
            const sealPop = easeOutBack(clamp((sceneTime - 0.35) / 0.45, 0, 1));
            const flashScale = 1 + sealFlash * 0.38;
            const sealA = Math.min(1, (0.24 + (isLdm ? 0.08 : Math.sin(t * 2.4) * 0.1) + sealFlash * 0.72) * clamp(sealPop, 0, 1));
            ctx.save();
            ctx.translate(w - 28, h - 68);
            ctx.rotate(-0.12 + sealFlash * 0.08);
            ctx.scale(sealPop * flashScale, sealPop * flashScale);
            if (sealFlash > 0.05) {
              ctx.shadowColor = '#8ec0e6';
              ctx.shadowBlur = 16 * sealFlash;
            }
            ctx.strokeStyle = sealFlash > 0.1 ? '#e8f4fc' : def.petal;
            ctx.fillStyle = sealFlash > 0.1 ? '#e8f4fc' : def.petal;
            ctx.globalAlpha = sealA;
            ctx.lineWidth = 1.6 + sealFlash * 0.9;
            ctx.strokeRect(-12, -12, 24, 24);
            ctx.font = '700 14px serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('御', 0, 1);
            ctx.restore();
          }

          if (def.style === 'dev' && circuits.length > 0) {
            ctx.save();
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            for (const c of circuits) {
              const lp = easeOutCubic(clamp((sceneTime - c.delay) / c.duration, 0, 1));
              if (lp <= 0) continue;
              let rem = c.total * lp;
              ctx.strokeStyle = def.ink;
              ctx.globalAlpha = 0.52;
              ctx.lineWidth = 1.35;
              ctx.beginPath();
              ctx.moveTo(c.pts[0][0], c.pts[0][1]);
              let endPt = c.pts[0];
              for (let i = 1; i < c.pts.length; i++) {
                const segL = Math.hypot(c.pts[i][0] - c.pts[i - 1][0], c.pts[i][1] - c.pts[i - 1][1]);
                if (rem >= segL) {
                  ctx.lineTo(c.pts[i][0], c.pts[i][1]);
                  endPt = c.pts[i];
                  rem -= segL;
                } else {
                  const u = segL > 0 ? rem / segL : 0;
                  endPt = [lerp(c.pts[i - 1][0], c.pts[i][0], u), lerp(c.pts[i - 1][1], c.pts[i][1], u)];
                  ctx.lineTo(endPt[0], endPt[1]);
                  break;
                }
              }
              ctx.stroke();

              if (lp > 0.92) {
                const tip = c.pts[c.pts.length - 1];
                ctx.fillStyle = '#ffffff';
                ctx.globalAlpha = 0.85;
                ctx.fillRect(tip[0] - 2, tip[1] - 2, 4, 4);

                if (!isLdm) {
                  const ptPhase = (t * (isHovering ? 1.55 : 0.72) + c.pulseOff) % 1;
                  let dist = c.total * ptPhase;
                  let sx = c.pts[0][0], sy = c.pts[0][1];
                  for (let i = 1; i < c.pts.length; i++) {
                    const segL = Math.hypot(c.pts[i][0] - c.pts[i - 1][0], c.pts[i][1] - c.pts[i - 1][1]);
                    if (dist <= segL) {
                      const u = segL > 0 ? dist / segL : 0;
                      sx = lerp(c.pts[i - 1][0], c.pts[i][0], u);
                      sy = lerp(c.pts[i - 1][1], c.pts[i][1], u);
                      break;
                    }
                    dist -= segL;
                  }
                  ctx.fillStyle = '#ffffff';
                  ctx.globalAlpha = 0.95;
                  ctx.beginPath(); ctx.arc(sx, sy, 2.2, 0, Math.PI * 2); ctx.fill();
                  if (ptPhase > 0.86) {
                    const ping = (ptPhase - 0.86) / 0.14;
                    ctx.strokeStyle = '#ffffff';
                    ctx.globalAlpha = (1 - ping) * 0.72;
                    const sz = 4 + ping * 12;
                    ctx.strokeRect(tip[0] - sz / 2, tip[1] - sz / 2, sz, sz);
                  }
                }
              }
            }
            if (!isLdm) {
              ctx.fillStyle = '#d4d4d8';
              ctx.font = '10px ui-monospace, monospace';
              ctx.globalAlpha = 0.2;
              const hex = '01A7F9C3E5';
              const off = Math.floor(t * 5);
              for (let r = 0; r < 6; r++) {
                const y = 78 + r * 24;
                if (y < h - 68) {
                  ctx.fillText(hex[(r + off) % hex.length], 10, y);
                  ctx.fillText(hex[(r + off + 4) % hex.length], w - 18, y);
                }
              }
            }
            ctx.restore();
          }

          // Ambient Floating Sprites / Bokeh (dimmed inside center safe-zone; disabled in LDM)
          if (!isLdm) {
            for (const p of particles) {
              p.x += (p.vx + Math.sin(t * 1.4 + p.phase) * 0.014) * dt;
              p.y += p.vy * dt;
              p.rot += p.vrot * dt;
              if (p.y > 1.06) { p.y = -0.05; p.x = Math.random() < 0.5 ? Math.random() * 0.22 : 0.78 + Math.random() * 0.22; }
              if (p.y < -0.06) { p.y = 1.05; p.x = Math.random() < 0.5 ? Math.random() * 0.22 : 0.78 + Math.random() * 0.22; }
              const px = p.x * w, py = p.y * h;
              const inCenter = p.x > 0.22 && p.x < 0.78;
              const alpha = (0.55 + Math.sin(t * 2.6 + p.phase) * 0.22) * (inCenter ? 0.14 : 1);
              ctx.save();
              ctx.translate(px, py);
              ctx.rotate(p.rot);
              ctx.globalAlpha = alpha;
              if (def.style === 'silver') {
                ctx.drawImage(sprites.snowflake, -p.size, -p.size, p.size * 2, p.size * 2);
              } else if (def.style === 'gold') {
                ctx.drawImage(sprites.ginkgoGold, -p.size, -p.size, p.size * 2, p.size * 2);
              } else if (def.style === 'immortal') {
                ctx.drawImage(sprites.mapleCrimson, -p.size, -p.size, p.size * 2, p.size * 2);
              } else if (def.style === 'diamond') {
                ctx.drawImage(sprites.starPurple, -p.size, -p.size, p.size * 2, p.size * 2);
              } else if (def.style === 'radiant' || def.style === 'pro') {
                ctx.drawImage(sprites.starGold, -p.size, -p.size, p.size * 2, p.size * 2);
              } else {
                ctx.fillStyle = def.petal;
                ctx.beginPath(); ctx.arc(0, 0, p.size * 0.36, 0, Math.PI * 2); ctx.fill();
              }
              ctx.restore();
            }
            // Render transient signature hover/click FX (shockwaves, stardust, petals, embers, dev radar)
            if (fxQueue.length > 0) {
              for (let i = fxQueue.length - 1; i >= 0; i--) {
                const fx = fxQueue[i];
                fx.age += dt;
                if (fx.age >= fx.life) { fxQueue.splice(i, 1); continue; }
                const p = fx.age / fx.life;
                const inv = 1 - p;
                ctx.save();
                if (fx.type === 'ring') {
                  ctx.strokeStyle = fx.col;
                  ctx.lineWidth = lerp(3.0, 0.7, p);
                  ctx.globalAlpha = inv * 0.9;
                  ctx.beginPath();
                  ctx.arc(fx.x, fx.y, 6 + easeOutCubic(p) * fx.maxR, 0, Math.PI * 2);
                  ctx.stroke();
                } else if (fx.type === 'radar') {
                  const sz = 8 + easeOutCubic(p) * fx.maxR;
                  ctx.strokeStyle = '#ffffff';
                  ctx.lineWidth = lerp(2.0, 0.7, p);
                  ctx.globalAlpha = inv * 0.88;
                  ctx.strokeRect(fx.x - sz / 2, fx.y - sz / 2, sz, sz);
                } else if (fx.type === 'hex') {
                  fx.y += fx.vy * dt;
                  ctx.fillStyle = '#ffffff';
                  ctx.font = '700 11px ui-monospace, monospace';
                  ctx.globalAlpha = inv * 0.85;
                  ctx.fillText(fx.ch, fx.x, fx.y);
                } else if (fx.type === 'star') {
                  fx.x += fx.vx * dt;
                  fx.y += fx.vy * dt;
                  fx.rot += fx.vrot * dt;
                  ctx.translate(fx.x, fx.y);
                  ctx.rotate(fx.rot);
                  ctx.globalAlpha = inv * 0.95;
                  const s = fx.size * (0.6 + inv * 0.6);
                  ctx.drawImage(sprites.starGold, -s, -s, s * 2, s * 2);
                } else if (fx.type === 'petal') {
                  fx.x += fx.vx * dt;
                  fx.y += fx.vy * dt;
                  fx.vy += 42 * dt;
                  fx.rot += fx.vrot * dt;
                  ctx.translate(fx.x, fx.y);
                  ctx.rotate(fx.rot);
                  ctx.globalAlpha = inv * 0.92;
                  const s = fx.size;
                  ctx.drawImage(sprites.peonyPro, -s, -s, s * 2, s * 2);
                } else if (fx.type === 'ember') {
                  fx.x += (fx.vx + Math.sin(t * 8 + fx.phase) * 14) * dt;
                  fx.y += fx.vy * dt;
                  ctx.fillStyle = fx.col;
                  ctx.globalAlpha = inv * 0.92;
                  ctx.beginPath();
                  ctx.arc(fx.x, fx.y, fx.size * inv, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.restore();
              }
            }

            rafId = requestAnimationFrame(drawFrameScene);
          }
        }

        function onMove(x, y, vx) {
          const def = FRAME_MAP[activeFrame];
          if (!def || (document.body && document.body.classList.contains('ldm-mode'))) return;
          isHovering = true;
          const nowMs = performance.now();
          if (def.style === 'radiant' && nowMs - lastTrailTs > 42 && fxQueue.length < 48) {
            lastTrailTs = nowMs;
            fxQueue.push({ type: 'star', x, y, vx: (Math.random() - 0.5) * 28, vy: (Math.random() - 0.5) * 28 - 10, size: 5 + Math.random() * 5, rot: Math.random() * 6, vrot: 3, age: 0, life: 0.65 });
          } else if (def.style === 'pro') {
            windBoost = clamp(windBoost + clamp(vx * 0.25, -5, 5), -14, 14);
            if (Math.abs(vx) > 4 && nowMs - lastTrailTs > 75 && fxQueue.length < 44) {
              lastTrailTs = nowMs;
              fxQueue.push({ type: 'petal', x, y, vx: vx * 2.2 + (Math.random() - 0.5) * 30, vy: -18 - Math.random() * 24, size: 6 + Math.random() * 4, rot: Math.random() * 6, vrot: (Math.random() - 0.5) * 5, age: 0, life: 0.95 });
            }
          }
        }

        function onLeave() {
          isHovering = false;
        }

        function onClick(x, y) {
          const def = FRAME_MAP[activeFrame];
          if (!def || (document.body && document.body.classList.contains('ldm-mode'))) return;
          if (def.style === 'radiant') {
            fxQueue.push({ type: 'ring', x, y, maxR: 72, col: '#fff7c4', age: 0, life: 0.62 });
            for (let i = 0; i < 8; i++) {
              const a = (i * Math.PI * 2) / 8 + Math.random() * 0.3;
              const sp = 42 + Math.random() * 48;
              fxQueue.push({ type: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 6 + Math.random() * 4, rot: a, vrot: 4, age: 0, life: 0.72 });
            }
          } else if (def.style === 'pro') {
            windBoost = (Math.random() > 0.5 ? 1 : -1) * 12;
            for (let i = 0; i < 7; i++) {
              const a = (i * Math.PI * 2) / 7 + Math.random() * 0.4;
              const sp = 35 + Math.random() * 42;
              fxQueue.push({ type: 'petal', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 28, size: 7 + Math.random() * 4, rot: a, vrot: (Math.random() - 0.5) * 6, age: 0, life: 1.05 });
            }
          } else if (def.style === 'admin') {
            sealFlash = 1;
            fxQueue.push({ type: 'ring', x: w - 28, y: h - 68, maxR: 46, col: '#7cc4ff', age: 0, life: 0.55 });
            for (let i = 0; i < 12; i++) {
              const fromSeal = i < 5;
              fxQueue.push({
                type: 'ember',
                x: fromSeal ? w - 28 + (Math.random() - 0.5) * 18 : x + (Math.random() - 0.5) * 26,
                y: fromSeal ? h - 68 + (Math.random() - 0.5) * 14 : y + (Math.random() - 0.5) * 16,
                vx: (Math.random() - 0.5) * 32,
                vy: -48 - Math.random() * 58,
                size: 2.6 + Math.random() * 2.4,
                col: i % 2 === 0 ? '#7cc4ff' : '#2589f5',
                phase: Math.random() * 6,
                age: 0,
                life: 0.9 + Math.random() * 0.4,
              });
            }
          } else if (def.style === 'dev') {
            fxQueue.push({ type: 'radar', x, y, maxR: 68, age: 0, life: 0.52 });
            const hex = '01A7F9C3E5';
            for (let i = 0; i < 6; i++) {
              fxQueue.push({ type: 'hex', x: x + (Math.random() - 0.5) * 44, y: y + (Math.random() - 0.5) * 24, vy: -26 - Math.random() * 24, ch: hex[Math.floor(Math.random() * hex.length)], age: 0, life: 0.65 });
            }
          } else if (def.style === 'shop_ziwei_galaxy') {
            fxQueue.push({ type: 'ring', x, y, maxR: 78, col: '#e9d5ff', age: 0, life: 0.66 });
            fxQueue.push({ type: 'ring', x, y, maxR: 54, col: '#fef08a', age: 0, life: 0.52 });
            for (let i = 0; i < 10; i++) {
              const a = (i * Math.PI * 2) / 10 + Math.random() * 0.25;
              const sp = 44 + Math.random() * 52;
              fxQueue.push({ type: 'star', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, size: 5.5 + Math.random() * 4, rot: a, vrot: 4.5, age: 0, life: 0.78 });
            }
          }
        }

        function stop() {
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          isHovering = false;
          if (cardEl && window.MoyunV51 && window.MoyunV51.stopOverflowFrame) {
            window.MoyunV51.stopOverflowFrame(cardEl);
          }
        }

        function start(frameId) {
          stop();
          activeFrame = FRAME_MAP[frameId] ? frameId : 'iron';
          const isElite = ['admin', 'dev', 'radiant', 'radiant_ember', 'vanguard', 'sovereign', 'zenith', 'legend', 'hsk1_calli', 'hsk2_calli', 'hsk3_calli', 'shop_bamboo', 'shop_plum', 'shop_dragon', 'shop_lotus', 'shop_autumn', 'shop_phoenix', 'shop_tiger', 'shop_xuanwu', 'shop_qilin', 'shop_ziwei_galaxy'].includes(activeFrame);
          const hasOverflow = ['radiant_ember', 'vanguard', 'sovereign', 'zenith', 'legend', 'admin', 'dev', 'hsk1_calli', 'hsk2_calli', 'hsk3_calli', 'shop_bamboo', 'shop_plum', 'shop_dragon', 'shop_phoenix', 'shop_tiger', 'shop_xuanwu', 'shop_qilin', 'shop_ziwei_galaxy'].includes(activeFrame);
          if (cardEl) {
            cardEl.setAttribute('data-pframe', activeFrame);
            cardEl.classList.toggle('is-elite-3d', isElite);
            cardEl.classList.toggle('has-overflow-frame', hasOverflow);
            if (window.MoyunV51 && window.MoyunV51.syncOverflowFrame) {
              window.MoyunV51.syncOverflowFrame(cardEl, hasOverflow ? activeFrame : null);
            }
            if (!isElite) {
              cardEl.classList.remove('is-tilting');
              cardEl.style.removeProperty('--rx');
              cardEl.style.removeProperty('--ry');
              cardEl.style.removeProperty('--glare-op');
              cardEl.style.removeProperty('--edge-op');
              cardEl.style.removeProperty('--px-shift');
              cardEl.style.removeProperty('--py-shift');
            }
          }
          if (!resizeCanvas()) return;
          buildScene(FRAME_MAP[activeFrame].style);
          lastTs = performance.now();
          drawFrameScene(lastTs);
        }

        return { start, stop, onMove, onLeave, onClick };
      }

      const ownCard = document.getElementById('profile-score-card');
      const ownCanvas = document.getElementById('profile-frame-canvas');
      const ownRenderer = createFrameRenderer(ownCard, ownCanvas);

      const popoutModal = document.getElementById('lb-profile-popout');
      const popoutCard = document.getElementById('popout-score-card');
      const popoutCanvas = document.getElementById('popout-frame-canvas');
      const popoutRenderer = createFrameRenderer(popoutCard, popoutCanvas);

      function bindElite3DCard(cardEl, renderer) {
        if (!cardEl || !renderer) return;
        let lastX = null;
        let touchTilting = false;

        const applyTiltAt = (clientX, clientY) => {
          if (!cardEl.classList.contains('is-elite-3d')) return;
          if (document.body && document.body.classList.contains('ldm-mode')) return;
          const rect = cardEl.getBoundingClientRect();
          if (rect.width < 20 || rect.height < 20) return;
          const x = clamp(clientX - rect.left, 0, rect.width);
          const y = clamp(clientY - rect.top, 0, rect.height);
          const nx = x / rect.width - 0.5;
          const ny = y / rect.height - 0.5;
          const vx = lastX === null ? 0 : x - lastX;
          lastX = x;

          cardEl.classList.add('is-tilting');
          cardEl.style.setProperty('--rx', `${(-ny * 14).toFixed(2)}deg`);
          cardEl.style.setProperty('--ry', `${(nx * 15).toFixed(2)}deg`);
          cardEl.style.setProperty('--px', `${((x / rect.width) * 100).toFixed(1)}%`);
          cardEl.style.setProperty('--py', `${((y / rect.height) * 100).toFixed(1)}%`);
          cardEl.style.setProperty('--gx', `${((1 - x / rect.width) * 100).toFixed(1)}%`);
          cardEl.style.setProperty('--gy', `${((1 - y / rect.height) * 100).toFixed(1)}%`);
          const edgeFactor = clamp((Math.hypot(nx, ny) - 0.18) / 0.36, 0, 1);
          cardEl.style.setProperty('--glare-op', (edgeFactor * edgeFactor * 0.85).toFixed(2));
          cardEl.style.setProperty('--edge-op', '1');
          cardEl.style.setProperty('--px-shift', `${(nx * 10).toFixed(2)}px`);
          cardEl.style.setProperty('--py-shift', `${(ny * 8).toFixed(2)}px`);
          renderer.onMove(x, y, vx);
        };

        const resetTilt = () => {
          lastX = null;
          touchTilting = false;
          cardEl.classList.remove('is-tilting');
          cardEl.style.setProperty('--rx', '0deg');
          cardEl.style.setProperty('--ry', '0deg');
          cardEl.style.setProperty('--glare-op', '0');
          cardEl.style.setProperty('--edge-op', '0');
          cardEl.style.setProperty('--px-shift', '0px');
          cardEl.style.setProperty('--py-shift', '0px');
          renderer.onLeave();
        };

        // Desktop mouse hover tilt
        cardEl.addEventListener('pointermove', (e) => {
          if (e.pointerType !== 'mouse') return;
          applyTiltAt(e.clientX, e.clientY);
        });
        cardEl.addEventListener('pointerleave', resetTilt);

        // Mobile touch-hold & slide 3D tilt (Leaderboard popout & Profile card)
        cardEl.addEventListener('touchstart', (e) => {
          if (!cardEl.classList.contains('is-elite-3d')) return;
          if (e.target && e.target.closest('button, input, a, select')) return;
          if (!e.touches || e.touches.length === 0) return;
          touchTilting = true;
          const t = e.touches[0];
          applyTiltAt(t.clientX, t.clientY);
        }, { passive: true });

        cardEl.addEventListener('touchmove', (e) => {
          if (!touchTilting || !e.touches || e.touches.length === 0) return;
          if (e.cancelable) e.preventDefault();
          const t = e.touches[0];
          applyTiltAt(t.clientX, t.clientY);
        }, { passive: false });

        cardEl.addEventListener('touchend', () => {
          if (touchTilting) resetTilt();
        }, { passive: true });

        cardEl.addEventListener('touchcancel', () => {
          if (touchTilting) resetTilt();
        }, { passive: true });

        cardEl.addEventListener('click', (e) => {
          if (e.target && e.target.closest('button, input, a')) return;
          const rect = cardEl.getBoundingClientRect();
          renderer.onClick(e.clientX - rect.left, e.clientY - rect.top);
        });
      }

      bindElite3DCard(ownCard, ownRenderer);
      bindElite3DCard(popoutCard, popoutRenderer);

      let previewTimer = null;
      let previewFrameId = null;
      let songFbTimer = null;

      function setSongFeedback(msg) {
        const fb = document.getElementById('profile-song-feedback');
        if (!fb) return;
        fb.textContent = msg || '';
        fb.classList.remove('error');
        clearTimeout(songFbTimer);
        if (msg) songFbTimer = setTimeout(() => { fb.textContent = ''; }, 3200);
      }

      function renderOwnMetaUi() {
        const br = getBridge();
        if (!br) return;
        const up = br.state.userProfile || {};
        const sc = Math.max(0, Math.floor(Number(up.socialCredits) || 0));
        const role = getRoleNow();
        const safeFrame = sanitizeFrameForPlayer(up.frame || 'iron', sc, role);
        if (up.frame !== safeFrame && !previewFrameId) up.frame = safeFrame;
        if (ownCard) ownCard.setAttribute('data-pframe', previewFrameId || safeFrame);

        const recBox = document.getElementById('profile-recent-box');
        const recTxt = document.getElementById('profile-recent-text');
        if (recBox && recTxt) {
          if (up.recent && up.recent.text) {
            const rel = formatRelShort(up.recent.at);
            recTxt.textContent = rel ? `${up.recent.text} · ${rel}` : up.recent.text;
            recBox.classList.remove('hidden');
          } else {
            recBox.classList.add('hidden');
          }
        }

        const songBox = document.getElementById('profile-favsong-box');
        const songTrack = document.getElementById('profile-favsong-track');
        const songArtist = document.getElementById('profile-favsong-artist');
        const songClearBtn = document.getElementById('btn-profile-song-clear');
        const curSong = up.favSong && up.favSong.title ? up.favSong : null;

        if (songBox && songTrack && songArtist) {
          if (curSong) {
            songTrack.textContent = curSong.title;
            songArtist.textContent = curSong.artist || 'Nghệ sĩ chưa rõ';
            songBox.classList.remove('hidden');
          } else {
            songBox.classList.add('hidden');
          }
        }
        if (songClearBtn) songClearBtn.classList.toggle('hidden', !curSong);

        const quickWrap = document.getElementById('profile-song-quick');
        if (quickWrap) {
          const favs = Array.isArray(br.state.favSongs) ? br.state.favSongs : [];
          if (favs.length > 0) {
            quickWrap.innerHTML = favs
              .map((s, idx) => {
                const t = String(s.trackName || '').trim();
                const a = String(s.artistName || '').trim();
                const isAct = Boolean(curSong && curSong.title === t && (curSong.artist || '') === a);
                const safeT = t.replace(/</g, '&lt;');
                const safeA = a.replace(/</g, '&lt;');
                return (
                  `<button type="button" class="profile-song-qchip${isAct ? ' active' : ''}" data-qsong-idx="${idx}">` +
                  `<span>${isAct ? '✓ ' : '♪ '}${safeT}</span>` +
                  (safeA ? `<span class="profile-song-qchip-sub">· ${safeA}</span>` : '') +
                  `</button>`
                );
              })
              .join('');
          } else {
            quickWrap.innerHTML = '<p class="profile-song-empty">Chưa có bài hát yêu thích nào. Hãy tìm bài ở mục LRCLIB rồi bấm ★ yêu thích trước nhé!</p>';
          }
        }

        const picker = document.getElementById('profile-frame-picker');
        const noteEl = document.getElementById('profile-frame-note');
        if (picker) {
          picker.innerHTML = FRAMES.filter((f) => isVisibleInPicker(f, role))
            .map((f) => {
              const unlocked = isUnlocked(f, sc, role);
              const isAct = !previewFrameId && f.id === safeFrame;
              const isPrev = previewFrameId === f.id;
              return (
                `<button type="button" class="frame-chip${isAct ? ' active' : ''}${!unlocked ? ' locked' : ''}${isPrev ? ' previewing' : ''}" data-frame-id="${f.id}">` +
                `<span class="frame-chip-dot" style="background:${f.dot};"></span>` +
                `<span>${unlocked ? '' : '🔒 '}${f.name}</span>` +
                `</button>`
              );
            })
            .join('');
          if (noteEl && !previewFrameId) {
            const cur = FRAME_MAP[safeFrame];
            noteEl.textContent = cur ? `Đang đeo: ${cur.name} · Cày rank để mở thêm khung miễn phí!` : '';
          }
        }
      }

      const pickerEl = document.getElementById('profile-frame-picker');
      if (pickerEl) {
        pickerEl.addEventListener('click', (e) => {
          const btn = e.target.closest('.frame-chip');
          if (!btn) return;
          const fid = btn.getAttribute('data-frame-id');
          const def = FRAME_MAP[fid];
          const br = getBridge();
          if (!def || !br) return;
          const sc = Math.max(0, Math.floor(Number(br.state.userProfile.socialCredits) || 0));
          const role = getRoleNow();
          const noteEl = document.getElementById('profile-frame-note');

          clearTimeout(previewTimer);
          if (isUnlocked(def, sc, role)) {
            previewFrameId = null;
            br.state.userProfile.frame = def.id;
            try { localStorage.setItem(br.STORAGE_KEYS.userProfile, JSON.stringify(br.state.userProfile)); } catch (_) {}
            if (window.MoyunAccount) window.MoyunAccount.scheduleCloudSync();
            if (window.__moyunSyncLbNow) window.__moyunSyncLbNow();
            renderOwnMetaUi();
            ownRenderer.start(def.id);
          } else {
            previewFrameId = def.id;
            if (noteEl) noteEl.textContent = `Đang xem thử "${def.name}" (5 giây) · Đạt ${def.reqLabel} để mở khóa!`;
            renderOwnMetaUi();
            ownRenderer.start(def.id);
            previewTimer = setTimeout(() => {
              previewFrameId = null;
              const fallback = sanitizeFrameForPlayer(br.state.userProfile.frame || 'iron', sc, role);
              renderOwnMetaUi();
              ownRenderer.start(fallback);
            }, 5000);
          }
        });
      }

      const songClearBtn = document.getElementById('btn-profile-song-clear');
      const songQuickEl = document.getElementById('profile-song-quick');

      function commitFavSong(title, artist) {
        const br = getBridge();
        if (!br) return;
        const cleanTitle = String(title || '').trim().slice(0, 60);
        const cleanArtist = String(artist || '').trim().slice(0, 48);
        br.state.userProfile.favSong = cleanTitle ? { title: cleanTitle, artist: cleanArtist } : null;
        try { localStorage.setItem(br.STORAGE_KEYS.userProfile, JSON.stringify(br.state.userProfile)); } catch (_) {}
        if (window.MoyunAccount) window.MoyunAccount.scheduleCloudSync();
        if (window.__moyunSyncLbNow) window.__moyunSyncLbNow();
        renderOwnMetaUi();
        setSongFeedback(cleanTitle ? `Đã lưu "${cleanTitle}" lên hồ sơ!` : 'Đã gỡ bài nhạc khỏi hồ sơ.');
      }

      if (songClearBtn) songClearBtn.addEventListener('click', () => commitFavSong('', ''));
      if (songQuickEl) {
        songQuickEl.addEventListener('click', (e) => {
          const chip = e.target.closest('.profile-song-qchip');
          if (!chip) return;
          const br = getBridge();
          const idx = Number(chip.getAttribute('data-qsong-idx'));
          const item = br && Array.isArray(br.state.favSongs) ? br.state.favSongs[idx] : null;
          if (!item) return;
          commitFavSong(item.trackName, item.artistName);
        });
      }

      function closePopout() {
        if (!popoutModal) return;
        popoutModal.classList.remove('open');
        popoutModal.setAttribute('aria-hidden', 'true');
        popoutRenderer.stop();
      }

      const btnPopoutClose = document.getElementById('btn-lb-popout-close');
      if (btnPopoutClose) btnPopoutClose.addEventListener('click', closePopout);
      if (popoutModal) {
        popoutModal.addEventListener('click', (e) => { if (e.target === popoutModal) closePopout(); });
      }
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && popoutModal && popoutModal.classList.contains('open')) closePopout();
      });

      function openPopout(row, relTimeFn) {
        if (!popoutModal || !row) return;
        const sc = Math.max(0, Math.floor(Number(row.social_credits) || 0));
        const words = Math.max(0, Math.floor(Number(row.words_learned) || 0));
        const wins = Math.max(0, Math.floor(Number(row.duel_wins) || 0));
        const rowRole = String(row.role || 'free').toLowerCase();
        const meta = row.profile_meta && typeof row.profile_meta === 'object' ? row.profile_meta : {};
        const popHskDone = Array.isArray(meta.hskDone) ? meta.hskDone : [];
        const reqFid = meta.frame || 'iron';
        const frameId = (meta.forcePreview && FRAME_MAP[reqFid]) || (FRAME_MAP[reqFid] && FRAME_MAP[reqFid].kind === 'shop')
          ? reqFid
          : sanitizeFrameForPlayer(reqFid, sc, rowRole, popHskDone);
        const nameStr = String(row.display_name || row.id || 'Ẩn danh');

        const nameEl = document.getElementById('popout-player-name');
        const iconWrap = document.getElementById('popout-rank-icon-wrap');
        const badgeEl = document.getElementById('popout-rank-badge');
        const scEl = document.getElementById('popout-score-val');
        const statsEl = document.getElementById('popout-stats-row');
        const recBox = document.getElementById('popout-recent-box');
        const recTxt = document.getElementById('popout-recent-text');
        const songBox = document.getElementById('popout-favsong-box');
        const songTrack = document.getElementById('popout-favsong-track');
        const songArtist = document.getElementById('popout-favsong-artist');

        const roleBadge = window.MoyunAccount ? window.MoyunAccount.renderRoleBadge(rowRole, 'md') : '';
        const brSelf = window.__moyunBridge && window.__moyunBridge.state && window.__moyunBridge.state.userProfile;
        const accSess = window.MoyunAccount && window.MoyunAccount.getSession ? window.MoyunAccount.getSession() : null;
        const isOwnPop = row.id === 'shop_preview'
          || (brSelf && row.id && row.id === brSelf.id)
          || (accSess && accSess.username && String(row.id || '').toLowerCase() === ('acc_' + accSess.username).toLowerCase())
          || (brSelf && brSelf.name && nameStr === brSelf.name);
        const popNcId = (meta && meta.nameColor) || (isOwnPop ? window.__moyunNameColorId : '');
        const popResolvedCls = window.__moyunResolveNameColorCls
          ? window.__moyunResolveNameColorCls(popNcId)
          : (isOwnPop && window.__moyunNameColorCls ? window.__moyunNameColorCls : '');
        const popNameCls = popResolvedCls ? ` class="${popResolvedCls}"` : '';
        const popNameSpan = popResolvedCls && popResolvedCls.includes('name-fx-ziwei')
          ? `<span class="ziwei-name-pill"><span${popNameCls}>${window.escHtml(nameStr)}</span></span>`
          : `<span${popNameCls}>${window.escHtml(nameStr)}</span>`;
        if (nameEl) nameEl.innerHTML = `${roleBadge}${popNameSpan}`;
        if (window.MoyunTitles && window.MoyunTitles.renderPopout) window.MoyunTitles.renderPopout(meta, sc, rowRole);
        if (window.__moyunRenderRankForPopout) window.__moyunRenderRankForPopout(sc, iconWrap, badgeEl);
        if (scEl) scEl.textContent = `${sc.toLocaleString('vi-VN')} SC`;
        if (statsEl) statsEl.textContent = `${words.toLocaleString('vi-VN')} từ đã học · ${wins} thắng 1v1`;
        if (recBox && recTxt) {
          if (meta.recent && meta.recent.text) {
            const rel = typeof relTimeFn === 'function' ? relTimeFn(meta.recent.at) : formatRelShort(meta.recent.at);
            recTxt.textContent = rel ? `${meta.recent.text} · ${rel}` : meta.recent.text;
            recBox.classList.remove('hidden');
          } else {
            recBox.classList.add('hidden');
          }
        }
        if (songBox && songTrack && songArtist) {
          if (meta.favSong && meta.favSong.title) {
            songTrack.textContent = meta.favSong.title;
            songArtist.textContent = meta.favSong.artist || 'Nghệ sĩ chưa rõ';
            songBox.classList.remove('hidden');
          } else {
            songBox.classList.add('hidden');
          }
        }

        popoutModal.classList.add('open');
        popoutModal.setAttribute('aria-hidden', 'false');
        requestAnimationFrame(() => popoutRenderer.start(frameId));
      }

      window.ProfileFrameEngine = {
        syncOwnProfileUi: renderOwnMetaUi,
        startOwn: () => {
          const br = getBridge();
          if (!br) return;
          const sc = Math.max(0, Math.floor(Number(br.state.userProfile.socialCredits) || 0));
          const frameId = previewFrameId || sanitizeFrameForPlayer(br.state.userProfile.frame || 'iron', sc, getRoleNow());
          ownRenderer.start(frameId);
        },
        stopOwn: () => {
          clearTimeout(previewTimer);
          previewFrameId = null;
          ownRenderer.stop();
        },
        openPopout,
        closePopout,
      };
    })();

    (function initMoyunV51() {
      const br = window.__moyunBridge;
      if (!br) return;
      const awardSc = (delta) => {
        if (br && typeof br.awardCredits === 'function') br.awardCredits(delta);
        else if (typeof UserProfile !== 'undefined' && UserProfile.awardCredits) UserProfile.awardCredits(delta);
      };

      const MOMENTS_KEY = 'moyun_rank_moments_v1';
      const QUESTS_KEY = 'moyun_daily_quests_v1';
      const STROKE_ERR_KEY = 'moyun_stroke_mistakes_v1';
      const FG_RUNS_KEY = 'moyun_fg_daily_runs_v1';

      const todayKey = () => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      };
      const loadJson = (k, fb) => {
        try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? fb : v; } catch (_) { return fb; }
      };
      const saveJson = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
      const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

      // 1. 6 DISTINCT PROGRESSIVELY-GROWING OVERFLOW BORDERS (ZERO OVERLAP)
      const overflowRenderers = new WeakMap();

      function stopOverflowFrame(cardEl) {
        const inst = overflowRenderers.get(cardEl);
        if (inst) {
          if (inst.raf) cancelAnimationFrame(inst.raf);
          if (inst.canvas && inst.canvas.parentNode) inst.canvas.remove();
          overflowRenderers.delete(cardEl);
        }
      }

      function syncOverflowFrame(cardEl, frameId) {
        stopOverflowFrame(cardEl);
        if (!cardEl || !frameId) return;
        const canvas = document.createElement('canvas');
        canvas.className = 'profile-overflow-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        cardEl.appendChild(canvas);

        const inst = { canvas, raf: null, t0: performance.now(), frameId };
        overflowRenderers.set(cardEl, inst);

        const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
        const easeOut3 = (v) => 1 - Math.pow(1 - clamp01(v), 3);

        // Draw a cubic bezier curve progressively from u=0 to u=prog (like growTree)
        const evalCubic = (p0, p1, p2, p3, u) => {
          const m = 1 - u;
          return {
            x: m*m*m*p0.x + 3*m*m*u*p1.x + 3*m*u*u*p2.x + u*u*u*p3.x,
            y: m*m*m*p0.y + 3*m*m*u*p1.y + 3*m*u*u*p2.y + u*u*u*p3.y,
          };
        };

        const strokeGrowCubic = (ctx, p0, p1, p2, p3, prog, wStart, wEnd, col, swayX = 0, swayY = 0) => {
          const p = clamp01(prog);
          if (p <= 0.005) return null;
          const steps = 22;
          const maxI = Math.max(1, Math.floor(steps * p));
          let prev = p0;
          ctx.lineCap = 'round';
          ctx.strokeStyle = col;
          for (let i = 1; i <= maxI; i++) {
            const u = (i / steps);
            const pt = evalCubic(p0, p1, p2, p3, u);
            const cur = { x: pt.x + swayX * u * u, y: pt.y + swayY * u * u };
            ctx.lineWidth = wStart + (wEnd - wStart) * u;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(cur.x, cur.y);
            ctx.stroke();
            prev = cur;
          }
          return prev;
        };

        // Draw a polyline progressively from 0 to prog
        const strokeGrowPoly = (ctx, pts, prog, lw, col) => {
          const p = clamp01(prog);
          if (p <= 0.005 || pts.length < 2) return pts[0];
          const lens = [];
          let total = 0;
          for (let i = 1; i < pts.length; i++) {
            const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
            lens.push(d);
            total += d;
          }
          let rem = total * p;
          ctx.strokeStyle = col;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(pts[0][0], pts[0][1]);
          let tip = { x: pts[0][0], y: pts[0][1] };
          for (let i = 0; i < lens.length; i++) {
            const seg = lens[i];
            if (rem >= seg) {
              ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
              tip = { x: pts[i + 1][0], y: pts[i + 1][1] };
              rem -= seg;
            } else {
              const r = seg > 0 ? rem / seg : 0;
              tip = {
                x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * r,
                y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * r,
              };
              ctx.lineTo(tip.x, tip.y);
              break;
            }
          }
          ctx.stroke();
          return tip;
        };

        const drawFivePetal = (ctx, x, y, r, colPetal, colCore, scale) => {
          if (scale <= 0.02) return;
          ctx.save();
          ctx.translate(x, y);
          ctx.scale(scale, scale);
          ctx.fillStyle = colPetal;
          for (let k = 0; k < 5; k++) {
            const a = (k * Math.PI * 2) / 5 - Math.PI / 2;
            ctx.beginPath();
            ctx.arc(Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, r * 0.54, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = colCore;
          ctx.beginPath();
          ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        };

        let cachedW = 0;
        let cachedH = 0;
        let frameTick = 0;
        let lastDrawTs = 0;
        const draw = (now) => {
          if (!document.body.contains(canvas)) { stopOverflowFrame(cardEl); return; }
          const ctx = canvas.getContext('2d');
          if (document.body.classList.contains('ultra-ldm-mode')) {
            if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
            inst.raf = 0;
            return;
          }
          const _isLdmCap = document.body.classList.contains('ldm-mode');
          if (!_isLdmCap && lastDrawTs > 0 && now - lastDrawTs < 13.5) {
            inst.raf = requestAnimationFrame(draw);
            return;
          }
          lastDrawTs = now;
          // Only re-measure layout on first frame and every 24 frames (prefer offsetWidth/Height so 3D CSS tilt on hover never distorts canvas coords!)
          if (cachedW < 20 || cachedH < 20 || frameTick % 24 === 0) {
            const ow = canvas.offsetWidth;
            const oh = canvas.offsetHeight;
            if (ow >= 20 && oh >= 20) {
              cachedW = ow;
              cachedH = oh;
            } else {
              const rect = canvas.getBoundingClientRect();
              cachedW = rect.width;
              cachedH = rect.height;
            }
          }
          frameTick++;
          if (cachedW < 20 || cachedH < 20) {
            inst.raf = requestAnimationFrame(draw);
            return;
          }
          const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
          const cw = Math.round(cachedW * dpr);
          const ch = Math.round(cachedH * dpr);
          if (canvas.width !== cw || canvas.height !== ch) {
            canvas.width = cw;
            canvas.height = ch;
          }
          const rect = { width: cachedW, height: cachedH };
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          const w = rect.width, h = rect.height;
          const pad = window.innerWidth <= 768 ? 18 : 28;
          const isLdm = document.body.classList.contains('ldm-mode');
          const t = isLdm ? 2.0 : (now - inst.t0) / 1000;
          ctx.clearRect(0, 0, w, h);

          // ------------------------------------------------------------
          // STYLE 1: RADIANT 1-3 (赤焰金枝) — Asymmetric Ember Vines growing from BL -> Left & TR -> Top
          // ------------------------------------------------------------
          if (frameId === 'radiant_ember') {
            const pMain = easeOut3(t / 0.85);
            const pTwig = easeOut3((t - 0.38) / 0.65);
            const pBloom = easeOut3((t - 0.65) / 0.55);
            const sway = isLdm ? 0 : Math.sin(t * 1.9) * 2.2;

            // Left-bottom climbing vine
            strokeGrowCubic(ctx,
              { x: pad + 18, y: h - pad + 4 },
              { x: pad - 10, y: h * 0.72 },
              { x: pad - 8, y: h * 0.44 },
              { x: pad + 6, y: pad + 26 },
              pMain, 4.2, 1.4, '#b82e12', sway * 0.6, 0
            );
            strokeGrowCubic(ctx,
              { x: pad - 4, y: h * 0.58 },
              { x: pad - 14, y: h * 0.46 },
              { x: pad - 11, y: h * 0.32 },
              { x: pad - 2, y: h * 0.22 },
              pTwig, 2.2, 0.9, '#e8681f', sway, 0
            );
            // Top-right sweeping amber vine
            strokeGrowCubic(ctx,
              { x: w - pad - 16, y: pad - 4 },
              { x: w - pad + 10, y: pad + 26 },
              { x: w - pad + 8, y: h * 0.42 },
              { x: w - pad - 4, y: h * 0.64 },
              pMain, 4.0, 1.3, '#b82e12', -sway * 0.6, 0
            );
            // Glowing flame-buds blooming along the vines
            const buds = [
              [pad - 4, h * 0.62, 4.6], [pad - 7, h * 0.38, 4.0], [pad + 4, pad + 30, 3.6],
              [w - pad + 5, pad + 32, 4.6], [w - pad + 6, h * 0.46, 3.8],
            ];
            buds.forEach(([bx, by, br], idx) => {
              const s = easeOut3((t - 0.55 - idx * 0.08) / 0.45);
              if (s > 0.02) {
                ctx.save();
                ctx.shadowColor = '#ffaa3b';
                ctx.shadowBlur = isLdm ? 0 : 8;
                drawFivePetal(ctx, bx + sway * 0.3, by, br, '#ff7326', '#fff2b3', s);
                ctx.restore();
              }
            });
            if (!isLdm && pBloom > 0.5) {
              for (let i = 0; i < 6; i++) {
                const ph = (t * 0.5 + i * 0.19) % 1;
                const ex = i % 2 === 0 ? pad - 6 + Math.sin(t * 2 + i) * 4 : w - pad + 6 + Math.cos(t * 2 + i) * 4;
                const ey = h - pad - ph * (h - pad * 2);
                ctx.fillStyle = i % 2 === 0 ? '#ffd67a' : '#ff5a1f';
                ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.85;
                ctx.beginPath(); ctx.arc(ex, ey, 2.0, 0, Math.PI * 2); ctx.fill();
              }
              ctx.globalAlpha = 1;
            }
          }

          // ------------------------------------------------------------
          // STYLE 2: VANGUARD 1-3 (赤龙盘御) — Twin Crimson-Gold Dragon Serpents uncoiling from Bottom-Center up both sides to Top Horned Crests
          // ------------------------------------------------------------
          else if (frameId === 'vanguard') {
            const pCoil = easeOut3(t / 0.95);
            const pHorns = easeOut3((t - 0.65) / 0.45);
            const pulse = isLdm ? 0 : Math.sin(t * 2.8) * 1.6;

            ctx.save();
            ctx.shadowColor = '#ff4a38';
            ctx.shadowBlur = isLdm ? 0 : 10;
            strokeGrowCubic(ctx,
              { x: pad - 6, y: h * 0.52 },
              { x: pad - 15, y: h * 0.24 },
              { x: pad - 12, y: pad - 14 },
              { x: w * 0.44, y: pad - 5 },
              pCoil, 5.2, 2.0, '#c91822', 0, pulse * 0.35
            );
            strokeGrowCubic(ctx,
              { x: pad - 5, y: h * 0.48 },
              { x: pad - 13, y: h * 0.24 },
              { x: pad - 10, y: pad - 12 },
              { x: w * 0.42, y: pad - 4 },
              pCoil, 2.0, 0.8, '#ffd67a', 0, pulse * 0.35
            );
            strokeGrowCubic(ctx,
              { x: w - pad + 6, y: h * 0.48 },
              { x: w - pad + 15, y: h * 0.76 },
              { x: w - pad + 12, y: h - pad + 14 },
              { x: w * 0.56, y: h - pad + 5 },
              pCoil, 5.2, 2.0, '#c91822', 0, -pulse * 0.35
            );
            strokeGrowCubic(ctx,
              { x: w - pad + 5, y: h * 0.52 },
              { x: w - pad + 13, y: h * 0.76 },
              { x: w - pad + 10, y: h - pad + 12 },
              { x: w * 0.58, y: h - pad + 4 },
              pCoil, 2.0, 0.8, '#ffd67a', 0, -pulse * 0.35
            );

            // Sharp angular dragon horns & glowing eyes appear once serpents reach top corners
            if (pHorns > 0.02) {
              [[pad - 2, pad - 5, 1], [w - pad + 2, pad - 5, -1]].forEach(([hx, hy, dir]) => {
                ctx.save();
                ctx.translate(hx, hy);
                ctx.scale(dir * pHorns, pHorns);
                ctx.strokeStyle = '#ffd67a';
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(2, 0); ctx.lineTo(-10, -10 - pulse * 0.4);
                ctx.moveTo(10, -1); ctx.lineTo(1, -12 - pulse * 0.3);
                ctx.stroke();
                ctx.fillStyle = '#fff5cc';
                ctx.beginPath(); ctx.arc(8, 0, 2.6, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
              });
            }
            ctx.restore();
          }

          // ------------------------------------------------------------
          // STYLE 3: SOVEREIGN 1-3 (紫金双龙) — Royal Imperial Crown Arch at Top + 4 Cardinal Geometric Spires (NO vines/trees!)
          // ------------------------------------------------------------
          else if (frameId === 'sovereign') {
            const pArch = easeOut3(t / 0.85);
            const pSpire = easeOut3((t - 0.35) / 0.65);
            const pJewel = easeOut3((t - 0.65) / 0.45);
            const glow = isLdm ? 0.85 : 0.72 + 0.28 * Math.sin(t * 2.4);

            ctx.save();
            ctx.shadowColor = '#e08aff';
            ctx.shadowBlur = isLdm ? 0 : 10;

            // Top imperial double-arch drawing outward from top-center
            const topL = [[w * 0.5, pad - 12], [w * 0.36, pad - 5], [pad + 18, pad - 5], [pad - 5, pad + 18], [pad - 5, h * 0.38]];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pArch, 2.8, '#e6b84c');
            strokeGrowPoly(ctx, topR, pArch, 2.8, '#e6b84c');
            strokeGrowPoly(ctx, topL, pArch, 1.2, '#f5d4ff');
            strokeGrowPoly(ctx, topR, pArch, 1.2, '#f5d4ff');

            // Bottom imperial chalice curve drawing outward from bottom-center
            const botL = [[w * 0.5, h - pad + 11], [w * 0.34, h - pad + 5], [pad + 22, h - pad + 5], [pad - 5, h - pad - 18], [pad - 5, h * 0.64]];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pSpire, 2.4, '#a843d6');
            strokeGrowPoly(ctx, botR, pSpire, 2.4, '#a843d6');

            // Top-center Sovereign Crown Jewel + Bottom diamond jewel
            if (pJewel > 0.02) {
              const drawDiamond = (cx, cy, rx, ry, col) => {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(pJewel, pJewel);
                ctx.globalAlpha = glow;
                ctx.fillStyle = col;
                ctx.strokeStyle = '#ffe699';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(0, -ry); ctx.lineTo(rx, 0); ctx.lineTo(0, ry); ctx.lineTo(-rx, 0);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.restore();
              };
              drawDiamond(w * 0.5, pad - 10, 8, 6, '#b84ce6');
              drawDiamond(w * 0.5, h - pad + 9, 6, 5, '#e6b84c');
              drawDiamond(pad - 6, h * 0.5, 4.5, 8, '#b84ce6');
              drawDiamond(w - pad + 6, h * 0.5, 4.5, 8, '#b84ce6');
            }
            ctx.restore();
          }

          // ------------------------------------------------------------
          // STYLE 4: ZENITH 1-3 (极境神龙) — Celestial Perimeter Ribbon tracing 360° + Platinum Corner Blades + Stamped 极 Seal
          // ------------------------------------------------------------
          else if (frameId === 'zenith') {
            const pPerim = easeOut3(t / 1.0);
            const pBlades = easeOut3((t - 0.55) / 0.5);
            const pSeal = easeOut3((t - 0.78) / 0.38);

            // Progressive golden-platinum perimeter ribbon
            const perimPts = [
              [w * 0.5, pad - 4],
              [w - pad + 4, pad - 4],
              [w - pad + 4, h - pad + 4],
              [pad - 4, h - pad + 4],
              [pad - 4, pad - 4],
              [w * 0.5, pad - 4],
            ];
            ctx.save();
            ctx.shadowColor = '#f7d774';
            ctx.shadowBlur = isLdm ? 0 : 12;
            strokeGrowPoly(ctx, perimPts, pPerim, 2.2, '#f7d774');

            // 4 Celestial sharp platinum wing-blades radiating cleanly outward at 4 corners
            if (pBlades > 0.02) {
              const corners = [
                [pad - 4, pad - 4, -1, -1],
                [w - pad + 4, pad - 4, 1, -1],
                [pad - 4, h - pad + 4, -1, 1],
                [w - pad + 4, h - pad + 4, 1, 1],
              ];
              corners.forEach(([cx, cy, dx, dy]) => {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(pBlades, pBlades);
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#f7d774';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(dx * 11, dy * 3);
                ctx.lineTo(dx * 13, dy * 13);
                ctx.lineTo(dx * 3, dy * 11);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              });
            }

            // Orbiting platinum starlight orb gliding smoothly around outer rim
            if (!isLdm && pPerim > 0.95) {
              const bx = pad - 4, by = pad - 4, bw = w - (pad - 4) * 2, bh = h - (pad - 4) * 2;
              const P = 2 * (bw + bh);
              for (let k = 0; k < 2; k++) {
                const d = ((t * 125 + k * (P / 2)) % P + P) % P;
                let ox = bx, oy = by;
                if (d < bw) { ox = bx + d; oy = by; }
                else if (d < bw + bh) { ox = bx + bw; oy = by + (d - bw); }
                else if (d < 2 * bw + bh) { ox = bx + bw - (d - bw - bh); oy = by + bh; }
                else { ox = bx; oy = by + bh - (d - 2 * bw - bh); }
                ctx.fillStyle = k === 0 ? '#ffffff' : '#f7d774';
                ctx.beginPath(); ctx.arc(ox, oy, 3.2, 0, Math.PI * 2); ctx.fill();
              }
            }

            // Zenith apex seal 极 stamping cleanly at top-center
            if (pSeal > 0.02) {
              const sc = 1 + (1 - pSeal) * 0.45;
              ctx.save();
              ctx.translate(w * 0.5, pad - 4);
              ctx.scale(sc, sc);
              ctx.globalAlpha = pSeal;
              ctx.fillStyle = '#111017';
              ctx.strokeStyle = '#f7d774';
              ctx.lineWidth = 1.6;
              ctx.fillRect(-11, -11, 22, 22);
              ctx.strokeRect(-11, -11, 22, 22);
              ctx.fillStyle = '#fff8dc';
              ctx.font = '700 13px serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('极', 0, 1);
              ctx.restore();
            }
            ctx.restore();
          }

          // ------------------------------------------------------------
          // STYLE 4B: LEGEND (传奇至尊 · 80,000 SC) — Supreme Server-Highest Imperial Stepped Arch,
          //           Sculpted Winged Crown Seal, Swaying Royal Gold-Violet Tassels, Corner Spires & Engraved Plaque
          // ------------------------------------------------------------
          else if (frameId === 'legend') {
            const pTop = easeOut3(t / 0.80);
            const pBot = easeOut3((t - 0.22) / 0.66);
            const pWings = easeOut3((t - 0.34) / 0.50);
            const pSeal = easeOut3((t - 0.48) / 0.44);
            const sway = isLdm ? 0 : Math.sin(t * 2.0) * 3.4;
            const pulse = isLdm ? 1 : 0.84 + 0.16 * Math.sin(t * 2.8);

            ctx.save();
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = isLdm ? 0 : 14;

            // Top Imperial stepped chamfered cosmic-gold arch tracing outward from top-center
            const topL = [
              [w * 0.5, pad - 11],
              [w * 0.36, pad - 11],
              [w * 0.31, pad - 5],
              [pad + 16, pad - 5],
              [pad - 5, pad + 16],
              [pad - 5, h * 0.46],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.6, '#7e22ce');
            strokeGrowPoly(ctx, topR, pTop, 3.6, '#7e22ce');
            strokeGrowPoly(ctx, topL, pTop, 1.8, '#fde047');
            strokeGrowPoly(ctx, topR, pTop, 1.8, '#fde047');
            strokeGrowPoly(ctx, topL, pTop, 0.7, '#ffffff');
            strokeGrowPoly(ctx, topR, pTop, 0.7, '#ffffff');

            // Double chamfered corner wing ticks at top
            const tickTL1 = [[pad + 14, pad - 10], [pad - 10, pad + 14]];
            const tickTR1 = tickTL1.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickTL1, easeOut3((t - 0.32) / 0.40), 1.8, '#fde047');
            strokeGrowPoly(ctx, tickTR1, easeOut3((t - 0.32) / 0.40), 1.8, '#fde047');
            const tickTL2 = [[pad + 20, pad - 13], [pad - 13, pad + 20]];
            const tickTR2 = tickTL2.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickTL2, easeOut3((t - 0.40) / 0.40), 1.1, '#c084fc');
            strokeGrowPoly(ctx, tickTR2, easeOut3((t - 0.40) / 0.40), 1.1, '#c084fc');

            // Bottom Imperial stepped chamfered cosmic-gold arch
            const botL = [
              [w * 0.5, h - pad + 10],
              [w * 0.36, h - pad + 10],
              [w * 0.31, h - pad + 5],
              [pad + 16, h - pad + 5],
              [pad - 5, h - pad - 16],
              [pad - 5, h * 0.54],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 3.4, '#6b21a8');
            strokeGrowPoly(ctx, botR, pBot, 3.4, '#6b21a8');
            strokeGrowPoly(ctx, botL, pBot, 1.65, '#fbbf24');
            strokeGrowPoly(ctx, botR, pBot, 1.65, '#fbbf24');
            strokeGrowPoly(ctx, botL, pBot, 0.65, '#fef9c3');
            strokeGrowPoly(ctx, botR, pBot, 0.65, '#fef9c3');

            const tickBL = [[pad + 14, h - pad + 10], [pad - 10, h - pad - 14]];
            const tickBR = tickBL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickBL, easeOut3((t - 0.42) / 0.40), 1.6, '#fde047');
            strokeGrowPoly(ctx, tickBR, easeOut3((t - 0.42) / 0.40), 1.6, '#fde047');
            ctx.restore();

            // Mid-side celestial crystal diamond nodes (Left & Right)
            if (pWings > 0.02) {
              const drawSideGem = (sx, sy) => {
                ctx.save();
                ctx.globalAlpha = pWings;
                ctx.translate(sx, sy);
                ctx.fillStyle = '#3b0764';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, -10); ctx.lineTo(6, 0); ctx.lineTo(0, 10); ctx.lineTo(-6, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = `rgba(125, 211, 252, ${(0.9 * pulse).toFixed(3)})`;
                ctx.beginPath();
                ctx.moveTo(0, -5); ctx.lineTo(3, 0); ctx.lineTo(0, 5); ctx.lineTo(-3, 0);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              };
              drawSideGem(pad - 5, h * 0.5);
              drawSideGem(w - pad + 5, h * 0.5);
            }

            // Bottom-Left & Bottom-Right Sculpted Golden Wing-Spires
            if (pWings > 0.02) {
              const drawCornerWing = (bx, by, flip) => {
                ctx.save();
                ctx.globalAlpha = pWings;
                ctx.translate(bx, by);
                ctx.scale(flip, 1);
                ctx.fillStyle = 'rgba(20, 7, 40, 0.94)';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(10, -24);
                ctx.lineTo(22, -11);
                ctx.lineTo(38, -28);
                ctx.lineTo(54, -4);
                ctx.lineTo(62, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                // Inner violet wing vein
                ctx.strokeStyle = '#c084fc';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(8, -4); ctx.lineTo(34, -20);
                ctx.stroke();
                ctx.restore();
              };
              drawCornerWing(pad - 6, h - pad + 5, 1);
              drawCornerWing(w - pad + 6, h - pad + 5, -1);
            }

            if (pSeal > 0.02) {
              // Swaying Royal Gold & Amethyst Silk Tassels from Top Shoulders
              const drawLegendTassel = (tx, ty, phaseSign) => {
                ctx.save();
                ctx.globalAlpha = pSeal;
                const dx = sway * phaseSign;
                // Golden tassel cap bead
                ctx.fillStyle = '#fde047';
                ctx.strokeStyle = '#9333ea';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.arc(tx, ty, 4.2, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
                ctx.lineCap = 'round';
                for (let s = -2; s <= 2; s++) {
                  ctx.strokeStyle = s === 0 ? '#fef08a' : (Math.abs(s) === 1 ? '#c084fc' : '#f59e0b');
                  ctx.lineWidth = s === 0 ? 1.5 : 1.2;
                  ctx.beginPath();
                  ctx.moveTo(tx + s * 1.1, ty + 3.5);
                  ctx.quadraticCurveTo(tx + s * 1.7 + dx * 0.5, ty + 20, tx + s * 2.2 + dx, ty + 36);
                  ctx.stroke();
                }
                ctx.restore();
              };
              drawLegendTassel(pad - 5, pad + 18, 1);
              drawLegendTassel(w - pad + 5, pad + 18, -1);

              // Top-Center Grand Winged Imperial Crown + '传奇' Prismatic Medallion
              const dScaleLg = pad <= 18 ? 0.84 : 1.0;
              ctx.save();
              ctx.translate(w * 0.5, pad - 9);
              ctx.scale(pSeal * dScaleLg, pSeal * dScaleLg);
              ctx.shadowColor = '#fde047';
              ctx.shadowBlur = isLdm ? 0 : 14;

              // Sweeping golden wings flanking top crown
              [-1, 1].forEach((dir) => {
                ctx.fillStyle = '#fde047';
                ctx.strokeStyle = '#7e22ce';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.moveTo(dir * 16, 2);
                ctx.lineTo(dir * 42, -9);
                ctx.lineTo(dir * 34, 1);
                ctx.lineTo(dir * 48, -2);
                ctx.lineTo(dir * 26, 7);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              });

              // Crown spikes above diamond seal
              ctx.fillStyle = '#fde047';
              ctx.strokeStyle = '#7e22ce';
              ctx.lineWidth = 1.2;
              ctx.beginPath();
              ctx.moveTo(-16, -3);
              ctx.lineTo(-13, -15);
              ctx.lineTo(-5, -8);
              ctx.lineTo(0, -21);
              ctx.lineTo(5, -8);
              ctx.lineTo(13, -15);
              ctx.lineTo(16, -3);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();

              // Central Royal Amethyst-Gold Diamond Medallion
              ctx.fillStyle = '#1e0b3b';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.9;
              ctx.beginPath();
              ctx.moveTo(0, -14);
              ctx.lineTo(16, 2);
              ctx.lineTo(0, 18);
              ctx.lineTo(-16, 2);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fffbeb';
              ctx.font = '700 11px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('传', 0, -2.5);
              ctx.fillText('奇', 0, 7.5);
              ctx.restore();

              // Bottom-Center Engraved Imperial Legend Plaque
              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 196, tagH = 26;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#14062b';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.8;
              ctx.shadowColor = '#a855f7';
              ctx.shadowBlur = isLdm ? 0 : 12;
              // Chamfered imperial plaque shape
              const ch = 6;
              ctx.beginPath();
              ctx.moveTo(tx + ch, ty);
              ctx.lineTo(tx + tagW - ch, ty);
              ctx.lineTo(tx + tagW, ty + ch);
              ctx.lineTo(tx + tagW, ty + tagH - ch);
              ctx.lineTo(tx + tagW - ch, ty + tagH);
              ctx.lineTo(tx + ch, ty + tagH);
              ctx.lineTo(tx, ty + tagH - ch);
              ctx.lineTo(tx, ty + ch);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef08a';
              ctx.font = '700 10.5px "Be Vietnam Pro", "Noto Serif SC", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('✦ 传奇至尊 · LEGEND ✦', w * 0.5, ty + tagH * 0.52);
              ctx.restore();
            }
          }

          // ------------------------------------------------------------
          // STYLE 5: ADMIN (朱砂御印) — Asymmetric Shui-Mo Imperial Plum Branch growing from Top-Left + Stamped Vermilion 御 Seal at Bottom-Right
          // ------------------------------------------------------------
          else if (frameId === 'admin') {
            // ADMIN OUTER: 沧海御澜 — HSK3-Style Stepped Chamfered Abyssal Ocean Rim + 2 Sculpted Crashing Ocean Wave Icons + Ocean Silk Tassels
            const pTop = easeOut3(t / 0.80);
            const pBot = easeOut3((t - 0.24) / 0.66);
            const pWave = easeOut3((t - 0.30) / 0.52);
            const pSeal = easeOut3((t - 0.50) / 0.42);
            const sway = isLdm ? 0 : Math.sin(t * 2.1) * 3.0;
            const glow = isLdm ? 0.88 : 0.68 + 0.32 * Math.sin(t * 2.4);

            ctx.save();
            ctx.shadowColor = 'rgba(14, 165, 233, 0.65)';
            ctx.shadowBlur = isLdm ? 0 : 12;

            // 1. Top Stepped Chamfered Abyssal Rim (HSK3-style architecture in Deep Ocean Blue -> Luminous Cyan -> Ice)
            const topL = [
              [w * 0.5, pad - 10],
              [w * 0.38, pad - 10],
              [w * 0.34, pad - 5],
              [pad + 14, pad - 5],
              [pad - 5, pad + 14],
              [pad - 5, h * 0.45],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.2, '#075985');
            strokeGrowPoly(ctx, topR, pTop, 3.2, '#075985');
            strokeGrowPoly(ctx, topL, pTop, 1.55, '#38bdf8');
            strokeGrowPoly(ctx, topR, pTop, 1.55, '#38bdf8');
            strokeGrowPoly(ctx, topL, pTop, 0.7, '#e0f2fe');
            strokeGrowPoly(ctx, topR, pTop, 0.7, '#e0f2fe');

            // Fine corner chamfer accent ticks at top
            const tickTL = [[pad + 12, pad - 9], [pad - 9, pad + 12]];
            const tickTR = tickTL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickTL, easeOut3((t - 0.34) / 0.40), 1.45, '#7dd3fc');
            strokeGrowPoly(ctx, tickTR, easeOut3((t - 0.34) / 0.40), 1.45, '#7dd3fc');

            // 2. Bottom Stepped Chamfered Abyssal Rim (HSK3-style)
            const botL = [
              [w * 0.5, h - pad + 9],
              [w * 0.37, h - pad + 9],
              [w * 0.33, h - pad + 5],
              [pad + 14, h - pad + 5],
              [pad - 5, h - pad - 14],
              [pad - 5, h * 0.55],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 3.0, '#0369a1');
            strokeGrowPoly(ctx, botR, pBot, 3.0, '#0369a1');
            strokeGrowPoly(ctx, botL, pBot, 1.4, '#38bdf8');
            strokeGrowPoly(ctx, botR, pBot, 1.4, '#38bdf8');
            strokeGrowPoly(ctx, botL, pBot, 0.65, '#e0f2fe');
            strokeGrowPoly(ctx, botR, pBot, 0.65, '#e0f2fe');

            // Fine corner chamfer accent ticks at bottom
            const tickBL = [[pad + 12, h - pad + 9], [pad - 9, h - pad - 12]];
            const tickBR = tickBL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickBL, easeOut3((t - 0.44) / 0.40), 1.45, '#7dd3fc');
            strokeGrowPoly(ctx, tickBR, easeOut3((t - 0.44) / 0.40), 1.45, '#7dd3fc');
            ctx.restore();

            // 3. 2 Unmistakable Sculpted Crashing Ocean Wave Icons (Great-Wave Hooked Crests) at Bottom-Left & Bottom-Right
            if (pWave > 0.02) {
              const drawOceanWaveIcon = (bx, by, flip) => {
                ctx.save();
                ctx.globalAlpha = pWave;
                ctx.translate(bx, by);
                ctx.scale(flip, 1);

                // Back secondary wave crest
                const backG = ctx.createLinearGradient(0, -28, 54, 4);
                backG.addColorStop(0, '#0369a1');
                backG.addColorStop(1, '#02152e');
                ctx.fillStyle = backG;
                ctx.strokeStyle = 'rgba(125, 211, 252, 0.72)';
                ctx.lineWidth = 1.15;
                ctx.beginPath();
                ctx.moveTo(4, 2);
                ctx.bezierCurveTo(10, -18, 28, -28, 40, -16);
                ctx.bezierCurveTo(33, -18, 28, -12, 34, -7);
                ctx.bezierCurveTo(44, -12, 54, -6, 62, 2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Main Great-Wave curling crest with sharp hooked breaking tip
                const mainG = ctx.createLinearGradient(0, -34, 46, 4);
                mainG.addColorStop(0, '#38bdf8');
                mainG.addColorStop(0.45, '#0284c7');
                mainG.addColorStop(1, '#021226');
                ctx.fillStyle = mainG;
                ctx.strokeStyle = '#bae6fd';
                ctx.lineWidth = 1.5;
                ctx.shadowColor = 'rgba(56, 189, 248, 0.55)';
                ctx.shadowBlur = isLdm ? 0 : 7;
                ctx.beginPath();
                ctx.moveTo(-4, 2);
                ctx.bezierCurveTo(-6, -18, 8, -36, 26, -33);
                ctx.bezierCurveTo(34, -32, 37, -25, 31, -21);
                ctx.bezierCurveTo(26, -18, 22, -23, 25, -26);
                ctx.bezierCurveTo(18, -26, 14, -18, 19, -11);
                ctx.bezierCurveTo(27, -2, 42, -5, 56, 2);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // Crisp white-ice seafoam inner flow lines
                ctx.shadowBlur = 0;
                ctx.strokeStyle = '#e0f2fe';
                ctx.lineWidth = 1.25;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(3, -5);
                ctx.bezierCurveTo(4, -18, 14, -29, 27, -29);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(186, 230, 253, 0.82)';
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(10, -2);
                ctx.bezierCurveTo(11, -12, 18, -20, 25, -20);
                ctx.stroke();

                // Leaping sea-spray droplets above the breaking crest
                ctx.fillStyle = '#e0f2fe';
                [[28, -37, 2.0], [36, -32, 1.55], [40, -24, 1.4], [18, -36, 1.3], [46, -14, 1.35]].forEach(([dx, dy, dr]) => {
                  ctx.beginPath();
                  ctx.arc(dx, dy, dr, 0, Math.PI * 2);
                  ctx.fill();
                });
                ctx.restore();
              };
              drawOceanWaveIcon(pad - 4, h - pad + 4, 1);
              drawOceanWaveIcon(w - pad + 4, h - pad + 4, -1);
            }

            // 4. Rising Bioluminescent Sea Bubbles along the sides
            if (!isLdm && pTop > 0.45) {
              ctx.save();
              for (let i = 0; i < 8; i++) {
                const ph = (t * 0.26 + i * 0.15) % 1;
                const bx = i % 2 === 0
                  ? pad - 8 + Math.sin(t * 2.1 + i) * 3.2
                  : w - pad + 8 + Math.cos(t * 2.1 + i) * 3.2;
                const by = h - pad - ph * (h - pad * 2);
                const br = 1.5 + (i % 3) * 0.65;
                ctx.globalAlpha = Math.sin(ph * Math.PI) * 0.78 * glow;
                ctx.strokeStyle = '#bae6fd';
                ctx.lineWidth = 0.9;
                ctx.beginPath();
                ctx.arc(bx, by, br, 0, Math.PI * 2);
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(bx - br * 0.3, by - br * 0.3, 0.55, 0, Math.PI * 2);
                ctx.fill();
              }
              ctx.restore();
            }

            // 5. Swaying Ocean-Silk Corner Tassels + Top-Center Diamond Emblem ('御海') + Bottom Chamfered Plaque
            if (pSeal > 0.02) {
              const drawSeaTassel = (tx, ty, phaseSign) => {
                ctx.save();
                ctx.globalAlpha = pSeal;
                const dx = sway * phaseSign;
                ctx.fillStyle = '#7dd3fc';
                ctx.beginPath();
                ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#0ea5e9';
                ctx.lineCap = 'round';
                for (let s = -2; s <= 2; s++) {
                  ctx.lineWidth = 1.25;
                  ctx.beginPath();
                  ctx.moveTo(tx + s * 1.1, ty + 3);
                  ctx.quadraticCurveTo(tx + s * 1.5 + dx * 0.5, ty + 18, tx + s * 2.0 + dx, ty + 31);
                  ctx.stroke();
                }
                ctx.restore();
              };
              drawSeaTassel(pad - 5, pad + 16, 1);
              drawSeaTassel(w - pad + 5, pad + 16, -1);

              // Top-center diamond medallion (HSK3-style in deep ocean blue + cyan rim)
              const dScale = pad <= 18 ? 0.84 : 1.0;
              ctx.save();
              ctx.translate(w * 0.5, pad - 7);
              ctx.scale(pSeal * dScale, pSeal * dScale);
              ctx.shadowColor = '#0284c7';
              ctx.shadowBlur = isLdm ? 0 : 11;
              ctx.fillStyle = '#031b38';
              ctx.strokeStyle = '#7dd3fc';
              ctx.lineWidth = 1.7;
              ctx.beginPath();
              ctx.moveTo(0, -17);
              ctx.lineTo(17, 0);
              ctx.lineTo(0, 17);
              ctx.lineTo(-17, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#e0f2fe';
              ctx.font = '700 10.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('御', 0, -5);
              ctx.fillText('海', 0, 5.5);
              ctx.restore();

              // Bottom-center hexagonal chamfered plaque (HSK3-style)
              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 172, tagH = 24;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#020f24';
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 1.6;
              ctx.shadowColor = '#0284c7';
              ctx.shadowBlur = isLdm ? 0 : 10;
              ctx.beginPath();
              ctx.moveTo(tx + 8, ty);
              ctx.lineTo(tx + tagW - 8, ty);
              ctx.lineTo(tx + tagW, ty + tagH / 2);
              ctx.lineTo(tx + tagW - 8, ty + tagH);
              ctx.lineTo(tx + 8, ty + tagH);
              ctx.lineTo(tx, ty + tagH / 2);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#e0f2fe';
              ctx.font = '700 10.2px ui-monospace, SFMono-Regular, Menlo, monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('◈ ADMIN 墨韵练字 ◈', w * 0.5, ty + tagH / 2 + 0.5);
              ctx.restore();
            }
          }

          // ------------------------------------------------------------
          // STYLE 6: DEV墨韵练字 — Sovereign-Inspired Cyber-Tech Arch + Pulsing LED Nodes (Cyan/Obsidian)
          // ------------------------------------------------------------
          else if (frameId === 'dev') {
            const pTop = easeOut3(t / 0.82);
            const pBot = easeOut3((t - 0.28) / 0.68);
            const pNodes = easeOut3((t - 0.56) / 0.44);
            const pulse = isLdm ? 0.90 : 0.62 + 0.38 * Math.sin(t * 3.0);

            ctx.save();
            ctx.shadowColor = '#6e72db';
            ctx.shadowBlur = isLdm ? 0 : 14;

            // Top stepped 45° cyber-arch drawing outward from top-center (soft indigo-purple #5B5FC7)
            const topL = [
              [w * 0.5, pad - 11],
              [w * 0.37, pad - 11],
              [w * 0.33, pad - 5],
              [pad + 20, pad - 5],
              [pad - 5, pad + 20],
              [pad - 5, h * 0.40],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 2.8, '#5B5FC7');
            strokeGrowPoly(ctx, topR, pTop, 2.8, '#5B5FC7');
            strokeGrowPoly(ctx, topL, pTop, 1.15, '#d6d8ff');
            strokeGrowPoly(ctx, topR, pTop, 1.15, '#d6d8ff');

            // Secondary fine tech chamfer accent lines at top corners
            const tickTL = [[pad + 14, pad - 9], [pad - 9, pad + 14]];
            const tickTR = tickTL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickTL, easeOut3((t - 0.38) / 0.42), 1.35, '#8f93f5');
            strokeGrowPoly(ctx, tickTR, easeOut3((t - 0.38) / 0.42), 1.35, '#8f93f5');

            // Bottom stepped 45° cyber-arch drawing outward from bottom-center
            const botL = [
              [w * 0.5, h - pad + 10],
              [w * 0.36, h - pad + 10],
              [w * 0.32, h - pad + 5],
              [pad + 20, h - pad + 5],
              [pad - 5, h - pad - 20],
              [pad - 5, h * 0.60],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 2.5, '#4A4EB5');
            strokeGrowPoly(ctx, botR, pBot, 2.5, '#4A4EB5');
            strokeGrowPoly(ctx, botL, pBot, 1.05, '#c7cafc');
            strokeGrowPoly(ctx, botR, pBot, 1.05, '#c7cafc');

            // Secondary fine tech chamfer accent lines at bottom corners
            const tickBL = [[pad + 14, h - pad + 9], [pad - 9, h - pad - 14]];
            const tickBR = tickBL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickBL, easeOut3((t - 0.48) / 0.42), 1.35, '#8f93f5');
            strokeGrowPoly(ctx, tickBR, easeOut3((t - 0.48) / 0.42), 1.35, '#8f93f5');

            // Cyber-tech LED nodes at Top-Center, Left-Mid & Right-Mid
            if (pNodes > 0.02) {
              const drawTechNode = (cx, cy, rx, ry) => {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(pNodes, pNodes);
                ctx.fillStyle = '#070712';
                ctx.strokeStyle = '#9ea2ff';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(0, -ry);
                ctx.lineTo(rx, -ry * 0.45);
                ctx.lineTo(rx, ry * 0.45);
                ctx.lineTo(0, ry);
                ctx.lineTo(-rx, ry * 0.45);
                ctx.lineTo(-rx, -ry * 0.45);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.globalAlpha = pulse;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(0, 0, Math.min(rx, ry) * 0.42, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              };
              drawTechNode(w * 0.5, pad - 11, 8.5, 6.5);
              drawTechNode(pad - 5, h * 0.5, 5.0, 9.0);
              drawTechNode(w - pad + 5, h * 0.5, 5.0, 9.0);

              // Bottom-center holographic micro-tag: </> DEV墨韵练字
              ctx.save();
              ctx.globalAlpha = pNodes;
              const tagW = 132, tagH = 19;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 3;
              ctx.fillStyle = '#070712';
              ctx.strokeStyle = '#8f93f5';
              ctx.lineWidth = 1.25;
              ctx.beginPath();
              ctx.roundRect(tx, ty, tagW, tagH, 9.5);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#f5f3ff';
              ctx.font = '700 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('</> DEV墨韵练字', w * 0.5, ty + tagH / 2 + 0.5);
              ctx.restore();
            }
            ctx.restore();
          } else if (frameId === 'hsk1_calli') {
            // HSK 1 OUTER: 墨韵初成 — DEV-Style Symmetric Trace Border + 回纹 Corner Frets + Growing Ink-Bamboo + Bamboo-Slip Plaque
            const pTop = easeOut3(t / 0.80);
            const pBot = easeOut3((t - 0.24) / 0.66);
            const pBamboo = easeOut3((t - 0.18) / 0.72);
            const pSeal = easeOut3((t - 0.52) / 0.42);
            const breeze = isLdm ? 0 : Math.sin(t * 1.7) * 2.0;

            ctx.save();
            ctx.shadowColor = 'rgba(35, 110, 86, 0.35)';
            ctx.shadowBlur = isLdm ? 0 : 7;

            // Top symmetric brush-ink rail tracing outward from top-center -> 回纹 fret -> down left/right edges
            const topL = [
              [w * 0.5, pad - 5],
              [pad + 18, pad - 5],
              [pad + 18, pad + 2],
              [pad + 2, pad + 2],
              [pad + 2, pad + 11],
              [pad - 5, pad + 11],
              [pad - 5, pad - 5],
              [pad - 5, h * 0.47],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 2.4, '#2c2620');
            strokeGrowPoly(ctx, topR, pTop, 2.4, '#2c2620');
            strokeGrowPoly(ctx, topL, pTop, 0.9, '#8c7a5b');
            strokeGrowPoly(ctx, topR, pTop, 0.9, '#8c7a5b');

            // Bottom symmetric brush-ink rail tracing outward from bottom-center -> 回纹 fret -> up sides
            const botL = [
              [w * 0.5, h - pad + 5],
              [pad + 18, h - pad + 5],
              [pad + 18, h - pad - 2],
              [pad + 2, h - pad - 2],
              [pad + 2, h - pad - 11],
              [pad - 5, h - pad - 11],
              [pad - 5, h - pad + 5],
              [pad - 5, h * 0.53],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 2.2, '#2c2620');
            strokeGrowPoly(ctx, botR, pBot, 2.2, '#2c2620');
            strokeGrowPoly(ctx, botL, pBot, 0.85, '#236e56');
            strokeGrowPoly(ctx, botR, pBot, 0.85, '#236e56');

            // Fine jade accent corner ticks tracing in
            const tickTL = [[pad + 24, pad - 9], [pad - 9, pad - 9], [pad - 9, pad + 24]];
            const tickTR = tickTL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickTL, easeOut3((t - 0.34) / 0.42), 1.25, '#236e56');
            strokeGrowPoly(ctx, tickTR, easeOut3((t - 0.34) / 0.42), 1.25, '#236e56');
            ctx.restore();

            // Arching Ink-Bamboo Stalk growing upward along Left Rim
            if (pBamboo > 0.02) {
              ctx.save();
              const bamPts = [
                [pad - 6, h - pad - 18],
                [pad - 8 + breeze * 0.2, h * 0.66],
                [pad - 5 + breeze * 0.5, h * 0.40],
                [pad - 1 + breeze * 0.85, pad + 26],
              ];
              strokeGrowPoly(ctx, bamPts, pBamboo, 3.2, '#244a3a');
              strokeGrowPoly(ctx, bamPts, pBamboo, 1.1, '#5ca887');

              // Bamboo node rings & leaves fade/pop as stalk reaches them
              const pLeaf = easeOut3((t - 0.48) / 0.42);
              if (pLeaf > 0.02) {
                ctx.globalAlpha = pLeaf;
                ctx.strokeStyle = '#142b21';
                ctx.lineWidth = 2.0;
                [bamPts[1], bamPts[2]].forEach(([nx, ny]) => {
                  ctx.beginPath();
                  ctx.moveTo(nx - 4, ny);
                  ctx.lineTo(nx + 4, ny);
                  ctx.stroke();
                });

                const drawLeaf = (lx, ly, ang, len, col) => {
                  ctx.save();
                  ctx.translate(lx, ly);
                  ctx.rotate(ang);
                  ctx.scale(pLeaf, pLeaf);
                  ctx.fillStyle = col;
                  ctx.beginPath();
                  ctx.moveTo(0, 0);
                  ctx.quadraticCurveTo(len * 0.35, -3.6, len, 0);
                  ctx.quadraticCurveTo(len * 0.35, 3.2, 0, 0);
                  ctx.fill();
                  ctx.restore();
                };
                drawLeaf(pad - 6 + breeze * 0.5, h * 0.40, -0.55 + breeze * 0.02, 22, '#1f5742');
                drawLeaf(pad - 6 + breeze * 0.5, h * 0.40, -1.05 + breeze * 0.02, 16, '#2d6e54');
                drawLeaf(pad - 2 + breeze * 0.8, pad + 32, -0.25 + breeze * 0.03, 24, '#1b4736');
                drawLeaf(pad - 2 + breeze * 0.8, pad + 32, 0.35 + breeze * 0.03, 19, '#2a6950');
                drawLeaf(pad - 2 + breeze * 0.8, pad + 32, -0.82 + breeze * 0.03, 17, '#3a8265');
              }
              ctx.restore();
            }

            if (pSeal > 0.02) {
              ctx.save();
              ctx.translate(w - pad - 2, pad + 18);
              ctx.rotate(0.08);
              ctx.scale(pSeal, pSeal);
              ctx.fillStyle = '#a8281c';
              ctx.strokeStyle = '#f5d0c5';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.roundRect(-13, -13, 26, 26, 3);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#fff8f2';
              ctx.font = '700 10px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('初', 0, -5);
              ctx.fillText('成', 0, 5.5);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 154, tagH = 23;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#f4e6c3';
              ctx.strokeStyle = '#5c4728';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(tx, ty, tagW, tagH, 4);
              ctx.fill();
              ctx.stroke();
              ctx.strokeStyle = '#a8281c';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(tx + 14, ty); ctx.lineTo(tx + 14, ty + tagH);
              ctx.moveTo(tx + tagW - 14, ty); ctx.lineTo(tx + tagW - 14, ty + tagH);
              ctx.stroke();
              ctx.fillStyle = '#1f1811';
              ctx.font = '700 13px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('征服 HSK 1', w * 0.5, ty + tagH / 2 + 0.5);
              ctx.restore();
            }
          } else if (frameId === 'hsk2_calli') {
            // HSK 2 OUTER: 笔走龙蛇 — DEV-Style Unfurling Scroll Rails (画轴) & Indigo-Silver Rim + Smooth Fading Clouds
            const pTop = easeOut3(t / 0.80);
            const pBot = easeOut3((t - 0.24) / 0.68);
            const pCloud = easeOut3((t - 0.30) / 0.55);
            const pSeal = easeOut3((t - 0.52) / 0.42);
            const drift = isLdm ? 0 : Math.sin(t * 1.4) * 2.4;

            ctx.save();
            ctx.shadowColor = 'rgba(59, 130, 246, 0.45)';
            ctx.shadowBlur = isLdm ? 0 : 9;

            // Top silk-scroll rail tracing outward from top-center -> down left/right scroll edges
            const topL = [
              [w * 0.5, pad - 5],
              [pad - 5, pad - 5],
              [pad - 5, h * 0.48],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.0, '#1e3a8a');
            strokeGrowPoly(ctx, topR, pTop, 3.0, '#1e3a8a');
            strokeGrowPoly(ctx, topL, pTop, 1.15, '#93c5fd');
            strokeGrowPoly(ctx, topR, pTop, 1.15, '#93c5fd');

            // Bottom silk-scroll rail tracing outward from bottom-center -> up sides
            const botL = [
              [w * 0.5, h - pad + 5],
              [pad - 5, h - pad + 5],
              [pad - 5, h * 0.52],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 2.8, '#1d4ed8');
            strokeGrowPoly(ctx, botR, pBot, 2.8, '#1d4ed8');
            strokeGrowPoly(ctx, botL, pBot, 1.05, '#bfdbfe');
            strokeGrowPoly(ctx, botR, pBot, 1.05, '#bfdbfe');

            // Top & Bottom Horizontal Scroll Rods (画轴) unfurling outward from center
            const rodMaxHalf = (w - (pad - 10) * 2) * 0.5;
            if (pTop > 0.04) {
              const halfT = rodMaxHalf * pTop;
              const topG = ctx.createLinearGradient(0, pad - 9, 0, pad - 1);
              topG.addColorStop(0, '#102247');
              topG.addColorStop(0.5, '#2b57a3');
              topG.addColorStop(1, '#0e1d3d');
              ctx.fillStyle = topG;
              ctx.beginPath();
              ctx.roundRect(w * 0.5 - halfT, pad - 9, halfT * 2, 7.5, 3.5);
              ctx.fill();
              if (pTop > 0.72) {
                const capA = (pTop - 0.72) / 0.28;
                ctx.save();
                ctx.globalAlpha = capA;
                ctx.fillStyle = '#dbeafe';
                ctx.strokeStyle = '#1e3a8a';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.roundRect(w * 0.5 - halfT - 5, pad - 10, 8, 9.5, 2.5);
                ctx.roundRect(w * 0.5 + halfT - 3, pad - 10, 8, 9.5, 2.5);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              }
            }
            if (pBot > 0.04) {
              const halfB = rodMaxHalf * pBot;
              const botG = ctx.createLinearGradient(0, h - pad + 1.5, 0, h - pad + 9.5);
              botG.addColorStop(0, '#102247');
              botG.addColorStop(0.5, '#2b57a3');
              botG.addColorStop(1, '#0e1d3d');
              ctx.fillStyle = botG;
              ctx.beginPath();
              ctx.roundRect(w * 0.5 - halfB, h - pad + 1.5, halfB * 2, 7.5, 3.5);
              ctx.fill();
              if (pBot > 0.72) {
                const capA = (pBot - 0.72) / 0.28;
                ctx.save();
                ctx.globalAlpha = capA;
                ctx.fillStyle = '#dbeafe';
                ctx.strokeStyle = '#1e3a8a';
                ctx.lineWidth = 1.1;
                ctx.beginPath();
                ctx.roundRect(w * 0.5 - halfB - 5, h - pad + 0.5, 8, 9.5, 2.5);
                ctx.roundRect(w * 0.5 + halfB - 3, h - pad + 0.5, 8, 9.5, 2.5);
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              }
            }
            ctx.restore();

            // 2 Asymmetric Billowing Clouds smoothly fading in
            if (pCloud > 0.02) {
              const drawBigCloud = (cx, cy, sx, sy) => {
                ctx.save();
                ctx.globalAlpha = pCloud;
                ctx.translate(cx, cy);
                ctx.scale(sx, sy);
                ctx.strokeStyle = 'rgba(37, 99, 235, 0.52)';
                ctx.lineWidth = 2.0;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(26, 4);
                ctx.quadraticCurveTo(44, -2, 58, 6);
                ctx.stroke();
                ctx.fillStyle = 'rgba(241, 247, 255, 0.96)';
                ctx.strokeStyle = '#1e40af';
                ctx.lineWidth = 1.7;
                ctx.beginPath();
                ctx.moveTo(-30, 7);
                ctx.bezierCurveTo(-34, -5, -20, -13, -10, -6);
                ctx.bezierCurveTo(-7, -18, 10, -20, 17, -7);
                ctx.bezierCurveTo(27, -11, 35, -1, 28, 7);
                ctx.bezierCurveTo(16, 11, 4, 6, -6, 9);
                ctx.bezierCurveTo(-18, 12, -26, 11, -30, 7);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.strokeStyle = '#60a5fa';
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                ctx.arc(-9, 0, 4.8, 0.3, Math.PI * 1.7);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(10, -2, 5.4, Math.PI * 0.7, Math.PI * 2.15);
                ctx.stroke();
                ctx.restore();
              };
              drawBigCloud(pad + 26 + drift, pad + 3, 1.05, 1.0);
              drawBigCloud(w - pad - 26 - drift, h - pad - 4, -1.05, 1.0);
            }

            if (pSeal > 0.02) {
              ctx.save();
              ctx.translate(w - pad - 4, pad + 20);
              ctx.scale(pSeal, pSeal);
              ctx.fillStyle = '#172e5c';
              ctx.strokeStyle = '#bfdbfe';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#f0f9ff';
              ctx.font = '700 14px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('龙', 0, 1);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 160, tagH = 23;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#0f234a';
              ctx.strokeStyle = '#93c5fd';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(tx, ty, tagW, tagH, 11.5);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#f0f9ff';
              ctx.font = '700 13px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('～ 征服 HSK 2 ～', w * 0.5, ty + tagH / 2 + 0.5);
              ctx.restore();
            }
          } else if (frameId === 'hsk3_calli') {
            // HSK 3 OUTER: 丹青登峰 — DEV-Style Imperial Chamfered Gold Trace Rim + Fading Mountain Peaks + Swaying Tassels
            const pTop = easeOut3(t / 0.82);
            const pBot = easeOut3((t - 0.26) / 0.68);
            const pPeaks = easeOut3((t - 0.34) / 0.52);
            const pSeal = easeOut3((t - 0.52) / 0.42);
            const sway = isLdm ? 0 : Math.sin(t * 2.1) * 3.2;

            ctx.save();
            ctx.shadowColor = '#d97706';
            ctx.shadowBlur = isLdm ? 0 : 12;

            // Top Imperial stepped chamfered gold-lacquer arch tracing outward from top-center (DEV-style!)
            const topL = [
              [w * 0.5, pad - 10],
              [w * 0.38, pad - 10],
              [w * 0.34, pad - 5],
              [pad + 14, pad - 5],
              [pad - 5, pad + 14],
              [pad - 5, h * 0.45],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.0, '#b91c1c');
            strokeGrowPoly(ctx, topR, pTop, 3.0, '#b91c1c');
            strokeGrowPoly(ctx, topL, pTop, 1.5, '#fbbf24');
            strokeGrowPoly(ctx, topR, pTop, 1.5, '#fbbf24');
            strokeGrowPoly(ctx, topL, pTop, 0.65, '#fef3c7');
            strokeGrowPoly(ctx, topR, pTop, 0.65, '#fef3c7');

            // Fine corner chamfer accent ticks at top
            const tickTL = [[pad + 12, pad - 9], [pad - 9, pad + 12]];
            const tickTR = tickTL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickTL, easeOut3((t - 0.36) / 0.42), 1.4, '#fcd34d');
            strokeGrowPoly(ctx, tickTR, easeOut3((t - 0.36) / 0.42), 1.4, '#fcd34d');

            // Bottom Imperial stepped chamfered gold-lacquer arch tracing outward from bottom-center
            const botL = [
              [w * 0.5, h - pad + 9],
              [w * 0.37, h - pad + 9],
              [w * 0.33, h - pad + 5],
              [pad + 14, h - pad + 5],
              [pad - 5, h - pad - 14],
              [pad - 5, h * 0.55],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 2.8, '#991b1b');
            strokeGrowPoly(ctx, botR, pBot, 2.8, '#991b1b');
            strokeGrowPoly(ctx, botL, pBot, 1.35, '#f59e0b');
            strokeGrowPoly(ctx, botR, pBot, 1.35, '#f59e0b');
            strokeGrowPoly(ctx, botL, pBot, 0.6, '#fef3c7');
            strokeGrowPoly(ctx, botR, pBot, 0.6, '#fef3c7');

            // Fine corner chamfer accent ticks at bottom
            const tickBL = [[pad + 12, h - pad + 9], [pad - 9, h - pad - 12]];
            const tickBR = tickBL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, tickBL, easeOut3((t - 0.46) / 0.42), 1.4, '#fcd34d');
            strokeGrowPoly(ctx, tickBR, easeOut3((t - 0.46) / 0.42), 1.4, '#fcd34d');
            ctx.restore();

            // Golden Mountain Peaks (山峰) smoothly fading in at Bottom-Left & Bottom-Right
            if (pPeaks > 0.02) {
              const drawPeaks = (bx, by, flip) => {
                ctx.save();
                ctx.globalAlpha = pPeaks;
                ctx.translate(bx, by);
                ctx.scale(flip, 1);
                ctx.fillStyle = 'rgba(26, 9, 8, 0.94)';
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(14, -22);
                ctx.lineTo(26, -8);
                ctx.lineTo(42, -30);
                ctx.lineTo(62, 0);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
              };
              drawPeaks(pad - 6, h - pad + 5, 1);
              drawPeaks(w - pad + 6, h - pad + 5, -1);
            }

            if (pSeal > 0.02) {
              const drawTassel = (tx, ty, phaseSign) => {
                ctx.save();
                ctx.globalAlpha = pSeal;
                const dx = sway * phaseSign;
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.arc(tx, ty, 3.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#dc2626';
                ctx.lineCap = 'round';
                for (let s = -2; s <= 2; s++) {
                  ctx.lineWidth = 1.3;
                  ctx.beginPath();
                  ctx.moveTo(tx + s * 1.1, ty + 3);
                  ctx.quadraticCurveTo(tx + s * 1.6 + dx * 0.5, ty + 18, tx + s * 2.1 + dx, ty + 32);
                  ctx.stroke();
                }
                ctx.restore();
              };
              drawTassel(pad - 5, pad + 16, 1);
              drawTassel(w - pad + 5, pad + 16, -1);

              const dScaleH3 = pad <= 18 ? 0.84 : 1.0;
              ctx.save();
              ctx.translate(w * 0.5, pad - 7);
              ctx.scale(pSeal * dScaleH3, pSeal * dScaleH3);
              ctx.shadowColor = '#d97706';
              ctx.shadowBlur = isLdm ? 0 : 10;
              ctx.fillStyle = '#7f1d1d';
              ctx.strokeStyle = '#fcd34d';
              ctx.lineWidth = 1.7;
              ctx.beginPath();
              ctx.moveTo(0, -17);
              ctx.lineTo(17, 0);
              ctx.lineTo(0, 17);
              ctx.lineTo(-17, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef3c7';
              ctx.font = '700 10.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('登', 0, -5);
              ctx.fillText('峰', 0, 5.5);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 176, tagH = 24;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#240707';
              ctx.strokeStyle = '#fbbf24';
              ctx.lineWidth = 1.6;
              ctx.shadowColor = '#d97706';
              ctx.shadowBlur = isLdm ? 0 : 9;
              ctx.beginPath();
              ctx.moveTo(tx + 8, ty);
              ctx.lineTo(tx + tagW - 8, ty);
              ctx.lineTo(tx + tagW, ty + tagH / 2);
              ctx.lineTo(tx + tagW - 8, ty + tagH);
              ctx.lineTo(tx + 8, ty + tagH);
              ctx.lineTo(tx, ty + tagH / 2);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef3c7';
              ctx.font = '700 12px "Be Vietnam Pro", "Noto Serif SC", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('❖ 征服 HSK 3 ❖', w * 0.5, ty + tagH / 2 + 0.5);
              ctx.restore();
            }
          } else if (frameId === 'shop_bamboo') {
            // SHOP BAMBOO OUTER (竹林幽韵): Symmetric Jade-Bamboo Rail + Node Joints + Swaying Bamboo Tufts + Top Seal + Bottom Plaque
            const pTop = easeOut3(t / 0.78);
            const pBot = easeOut3((t - 0.22) / 0.66);
            const pTuft = easeOut3((t - 0.20) / 0.68);
            const pSeal = easeOut3((t - 0.48) / 0.42);
            const breeze = isLdm ? 0 : Math.sin(t * 1.8) * 2.4;

            ctx.save();
            ctx.shadowColor = 'rgba(25, 92, 68, 0.38)';
            ctx.shadowBlur = isLdm ? 0 : 8;

            const topL = [
              [w * 0.5, pad - 5],
              [pad + 16, pad - 5],
              [pad + 16, pad + 1],
              [pad + 1, pad + 1],
              [pad - 5, pad + 8],
              [pad - 5, h * 0.46],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 2.8, '#175740');
            strokeGrowPoly(ctx, topR, pTop, 2.8, '#175740');
            strokeGrowPoly(ctx, topL, pTop, 1.1, '#7ad6b0');
            strokeGrowPoly(ctx, topR, pTop, 1.1, '#7ad6b0');

            const botL = [
              [w * 0.5, h - pad + 5],
              [pad + 16, h - pad + 5],
              [pad + 16, h - pad - 1],
              [pad + 1, h - pad - 1],
              [pad - 5, h - pad - 8],
              [pad - 5, h * 0.54],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 2.8, '#175740');
            strokeGrowPoly(ctx, botR, pBot, 2.8, '#175740');
            strokeGrowPoly(ctx, botL, pBot, 1.1, '#7ad6b0');
            strokeGrowPoly(ctx, botR, pBot, 1.1, '#7ad6b0');

            if (pTuft > 0.05) {
              const drawLeafCluster = (cx, cy, flipX) => {
                ctx.save();
                ctx.translate(cx, cy);
                ctx.scale(flipX * pTuft, pTuft);
                const angles = [-0.85, -0.35, 0.25];
                angles.forEach((ang, idx) => {
                  ctx.save();
                  ctx.rotate(ang + breeze * 0.025 * (idx + 1));
                  ctx.fillStyle = idx === 1 ? '#2e8f70' : '#175740';
                  ctx.beginPath();
                  ctx.moveTo(0, 0);
                  ctx.quadraticCurveTo(10, -4, 22, -1);
                  ctx.quadraticCurveTo(10, 3, 0, 0);
                  ctx.fill();
                  ctx.restore();
                });
                ctx.restore();
              };
              drawLeafCluster(pad - 4, pad + 26, 1);
              drawLeafCluster(w - pad + 4, pad + 26, -1);
              drawLeafCluster(pad - 4, h - pad - 24, 1);
              drawLeafCluster(w - pad + 4, h - pad - 24, -1);
            }

            if (pSeal > 0.02) {
              ctx.save();
              ctx.translate(w * 0.5, pad - 7);
              ctx.scale(pSeal, pSeal);
              ctx.fillStyle = '#175740';
              ctx.strokeStyle = '#a7f3d0';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(-16, -11, 32, 22, 5);
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#ecfdf5';
              ctx.font = '700 11.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('竹韵', 0, 0.5);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 126, tagH = 22;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 5;
              ctx.fillStyle = '#133d2e';
              ctx.strokeStyle = '#7ad6b0';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.roundRect(tx, ty, tagW, tagH, 11);
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#ecfdf5';
              ctx.font = '700 13.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('❖ 竹林幽韵 ❖', w * 0.5, ty + tagH / 2 + 0.5);
              ctx.restore();
            }
            ctx.restore();
          } else if (frameId === 'shop_plum') {
            // SHOP PLUM OUTER (雪梅映丹): Symmetric Crimson-Silver Rail + Plum Blossoms & Snow Dots + Top Seal + Bottom Plaque
            const pTop = easeOut3(t / 0.78);
            const pBot = easeOut3((t - 0.22) / 0.66);
            const pBlossom = easeOut3((t - 0.24) / 0.64);
            const pSeal = easeOut3((t - 0.48) / 0.42);
            const pulse = isLdm ? 1 : 0.96 + 0.06 * Math.sin(t * 2.2);

            ctx.save();
            ctx.shadowColor = 'rgba(181, 56, 74, 0.36)';
            ctx.shadowBlur = isLdm ? 0 : 8;

            const topL = [
              [w * 0.5, pad - 5],
              [pad + 20, pad - 5],
              [pad + 8, pad + 2],
              [pad - 5, pad + 14],
              [pad - 5, h * 0.46],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 2.8, '#9a2236');
            strokeGrowPoly(ctx, topR, pTop, 2.8, '#9a2236');
            strokeGrowPoly(ctx, topL, pTop, 1.1, '#ffd6de');
            strokeGrowPoly(ctx, topR, pTop, 1.1, '#ffd6de');

            const botL = [
              [w * 0.5, h - pad + 5],
              [pad + 20, h - pad + 5],
              [pad + 8, h - pad - 2],
              [pad - 5, h - pad - 14],
              [pad - 5, h * 0.54],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 2.8, '#9a2236');
            strokeGrowPoly(ctx, botR, pBot, 2.8, '#9a2236');
            strokeGrowPoly(ctx, botL, pBot, 1.1, '#ffd6de');
            strokeGrowPoly(ctx, botR, pBot, 1.1, '#ffd6de');

            if (pBlossom > 0.05) {
              const drawPlumFlower = (fx, fy, sc) => {
                ctx.save();
                ctx.translate(fx, fy);
                ctx.scale(sc * pBlossom * pulse, sc * pBlossom * pulse);
                ctx.fillStyle = '#c9344c';
                for (let k = 0; k < 5; k++) {
                  const a = (Math.PI * 2 * k) / 5;
                  ctx.beginPath();
                  ctx.arc(Math.cos(a) * 5.2, Math.sin(a) * 5.2, 4.1, 0, Math.PI * 2);
                  ctx.fill();
                }
                ctx.fillStyle = '#fff5f7';
                ctx.beginPath();
                ctx.arc(0, 0, 2.6, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
              };
              drawPlumFlower(pad - 3, pad + 18, 1.05);
              drawPlumFlower(pad + 14, pad - 2, 0.78);
              drawPlumFlower(w - pad + 3, pad + 18, 1.05);
              drawPlumFlower(w - pad - 14, pad - 2, 0.78);
              drawPlumFlower(pad - 3, h - pad - 20, 0.9);
              drawPlumFlower(w - pad + 3, h - pad - 20, 0.9);
            }

            if (pSeal > 0.02) {
              ctx.save();
              ctx.translate(w * 0.5, pad - 7);
              ctx.scale(pSeal, pSeal);
              ctx.fillStyle = '#9a2236';
              ctx.strokeStyle = '#ffe4e8';
              ctx.lineWidth = 1.5;
              ctx.beginPath();
              ctx.roundRect(-16, -11, 32, 22, 5);
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fff5f7';
              ctx.font = '700 11.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('雪梅', 0, 0.5);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 126, tagH = 22;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 5;
              ctx.fillStyle = '#6e1625';
              ctx.strokeStyle = '#ffc2ce';
              ctx.lineWidth = 1.4;
              ctx.beginPath();
              ctx.roundRect(tx, ty, tagW, tagH, 11);
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fff5f7';
              ctx.font = '700 13.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('❖ 雪梅映丹 ❖', w * 0.5, ty + tagH / 2 + 0.5);
              ctx.restore();
            }
            ctx.restore();
          } else if (frameId === 'shop_dragon') {
            // SHOP DRAGON OUTER (墨龙凌霄): Imperial Stepped Gold-Crimson Rim + Dragon Cloud Ribbons + Diamond Seal + Imperial Plaque
            const pTop = easeOut3(t / 0.80);
            const pBot = easeOut3((t - 0.24) / 0.66);
            const pCloud = easeOut3((t - 0.28) / 0.56);
            const pSeal = easeOut3((t - 0.50) / 0.42);
            const wave = isLdm ? 0 : Math.sin(t * 2.1) * 3.0;

            ctx.save();
            ctx.shadowColor = '#d97706';
            ctx.shadowBlur = isLdm ? 0 : 12;

            const topL = [
              [w * 0.5, pad - 10],
              [w * 0.36, pad - 10],
              [w * 0.32, pad - 5],
              [pad + 14, pad - 5],
              [pad - 5, pad + 14],
              [pad - 5, h * 0.46],
            ];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.2, '#b91c1c');
            strokeGrowPoly(ctx, topR, pTop, 3.2, '#b91c1c');
            strokeGrowPoly(ctx, topL, pTop, 1.5, '#fbbf24');
            strokeGrowPoly(ctx, topR, pTop, 1.5, '#fbbf24');

            const botL = [
              [w * 0.5, h - pad + 10],
              [w * 0.36, h - pad + 10],
              [w * 0.32, h - pad + 5],
              [pad + 14, h - pad + 5],
              [pad - 5, h - pad - 14],
              [pad - 5, h * 0.54],
            ];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 3.2, '#b91c1c');
            strokeGrowPoly(ctx, botR, pBot, 3.2, '#b91c1c');
            strokeGrowPoly(ctx, botL, pBot, 1.5, '#fbbf24');
            strokeGrowPoly(ctx, botR, pBot, 1.5, '#fbbf24');

            if (pCloud > 0.04) {
              const drawDragonRibbon = (sx, dir) => {
                ctx.save();
                ctx.globalAlpha = pCloud;
                ctx.strokeStyle = '#fbbf24';
                ctx.lineWidth = 2.0;
                ctx.beginPath();
                ctx.moveTo(sx, pad + 24);
                ctx.bezierCurveTo(
                  sx + dir * (14 + wave), h * 0.36,
                  sx - dir * (10 - wave), h * 0.62,
                  sx + dir * 6, h - pad - 26
                );
                ctx.stroke();
                ctx.restore();
              };
              drawDragonRibbon(pad - 6, -1);
              drawDragonRibbon(w - pad + 6, 1);
            }

            if (pSeal > 0.02) {
              ctx.save();
              ctx.translate(w * 0.5, pad - 9);
              ctx.scale(pSeal, pSeal);
              ctx.fillStyle = '#7f1d1d';
              ctx.strokeStyle = '#fcd34d';
              ctx.lineWidth = 1.7;
              ctx.beginPath();
              ctx.moveTo(0, -17);
              ctx.lineTo(17, 0);
              ctx.lineTo(0, 17);
              ctx.lineTo(-17, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef3c7';
              ctx.font = '700 10.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('墨', 0, -5);
              ctx.fillText('龙', 0, 5.5);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 136, tagH = 24;
              const tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#240707';
              ctx.strokeStyle = '#fbbf24';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.moveTo(tx + 8, ty);
              ctx.lineTo(tx + tagW - 8, ty);
              ctx.lineTo(tx + tagW, ty + tagH / 2);
              ctx.lineTo(tx + tagW - 8, ty + tagH);
              ctx.lineTo(tx + 8, ty + tagH);
              ctx.lineTo(tx, ty + tagH / 2);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef3c7';
              ctx.font = '700 13.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('❖ 墨龙凌霄 ❖', w * 0.5, ty + tagH / 2 + 0.5);
              ctx.restore();
            }
            ctx.restore();
          } else if (frameId === 'shop_phoenix') {
            // SHOP PHOENIX OUTER (朱雀浴火 · 900 xu): Clean unclipped flame wisps, flapping wings & imperial arch
            const pTop = easeOut3(t / 0.76);
            const pBot = easeOut3((t - 0.18) / 0.62);
            const pSeal = easeOut3((t - 0.36) / 0.44);
            const sway = isLdm ? 0 : Math.sin(t * 2.4) * 3.5;

            ctx.save();
            // 1. Floating external fire embers & flame wisps safely within canvas bleed
            if (!isLdm && pTop > 0.25) {
              const maxOff = Math.max(6, pad - 10);
              for (let i = 0; i < 16; i++) {
                const cyc = (t * (0.40 + (i % 4) * 0.08) + i * 0.17) % 1;
                const side = i % 4;
                let fx = 0, fy = 0;
                if (side === 0) {
                  fx = pad - 5 - Math.sin(cyc * Math.PI) * (maxOff * 0.65);
                  fy = h - pad - cyc * (h - pad * 2);
                } else if (side === 1) {
                  fx = w - pad + 5 + Math.sin(cyc * Math.PI) * (maxOff * 0.65);
                  fy = h - pad - cyc * (h - pad * 2);
                } else if (side === 2) {
                  fx = pad + 12 + ((i * 53) % Math.max(20, w - pad * 2 - 24)) + Math.sin(t * 2.6 + i) * 4;
                  fy = pad - 4 - cyc * (maxOff * 0.72);
                } else {
                  fx = pad + 12 + ((i * 67) % Math.max(20, w - pad * 2 - 24));
                  fy = h - pad + 4 + Math.sin(cyc * Math.PI) * (maxOff * 0.55);
                }
                const fa = Math.sin(cyc * Math.PI) * 0.88 * pTop;
                ctx.save();
                ctx.globalAlpha = fa;
                ctx.translate(fx, fy);
                ctx.rotate(Math.sin(t * 2.8 + i) * 0.4);
                const fSize = 2.6 + (i % 3) * 1.2;
                ctx.fillStyle = i % 3 === 0 ? '#fef08a' : (i % 2 === 0 ? '#fb923c' : '#ef4444');
                ctx.beginPath();
                ctx.moveTo(0, -fSize * 1.35);
                ctx.quadraticCurveTo(fSize * 0.85, 0, 0, fSize);
                ctx.quadraticCurveTo(-fSize * 0.85, 0, 0, -fSize * 1.35);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              }
            }

            // 2. Imperial stepped fire-gold arch (crisp shadowBlur = 6 so zero canvas edge clipping!)
            ctx.shadowColor = '#f97316';
            ctx.shadowBlur = isLdm ? 0 : 6;
            const topL = [[w * 0.5, pad - 9], [w * 0.35, pad - 9], [w * 0.30, pad - 4], [pad + 15, pad - 4], [pad - 4, pad + 15], [pad - 4, h * 0.46]];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.6, '#dc2626');
            strokeGrowPoly(ctx, topR, pTop, 3.6, '#dc2626');
            strokeGrowPoly(ctx, topL, pTop, 1.8, '#fb923c');
            strokeGrowPoly(ctx, topR, pTop, 1.8, '#fb923c');
            strokeGrowPoly(ctx, topL, pTop, 0.75, '#fef08a');
            strokeGrowPoly(ctx, topR, pTop, 0.75, '#fef08a');

            const botL = [[w * 0.5, h - pad + 9], [w * 0.35, h - pad + 9], [w * 0.30, h - pad + 4], [pad + 15, h - pad + 4], [pad - 4, h - pad - 15], [pad - 4, h * 0.54]];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 3.4, '#b91c1c');
            strokeGrowPoly(ctx, botR, pBot, 3.4, '#b91c1c');
            strokeGrowPoly(ctx, botL, pBot, 1.6, '#fbbf24');
            strokeGrowPoly(ctx, botR, pBot, 1.6, '#fbbf24');

            if (pSeal > 0.02) {
              // Swaying dual-layer phoenix fire tassels
              [-1, 1].forEach((sgn) => {
                const tx = sgn < 0 ? pad - 4 : w - pad + 4;
                const ty = pad + 18;
                ctx.save();
                ctx.globalAlpha = pSeal;
                ctx.fillStyle = '#fde047';
                ctx.beginPath(); ctx.arc(tx, ty, 3.8, 0, Math.PI * 2); ctx.fill();
                for (let s = -2; s <= 2; s++) {
                  ctx.strokeStyle = s === 0 ? '#fef08a' : (Math.abs(s) === 1 ? '#fb923c' : '#dc2626');
                  ctx.lineWidth = s === 0 ? 1.5 : 1.2;
                  ctx.beginPath();
                  ctx.moveTo(tx + s * 1.0, ty + 3);
                  ctx.quadraticCurveTo(tx + s * 1.6 + sway * sgn * 0.55, ty + 20, tx + s * 2.0 + sway * sgn, ty + 36);
                  ctx.stroke();
                }
                ctx.restore();
              });
              // Top Articulated Dual-Layer Phoenix Wing Crest
              const flap = isLdm ? 0 : Math.sin(t * 2.6) * 0.06;
              ctx.save();
              ctx.translate(w * 0.5, pad - 7);
              ctx.scale(pSeal * (pad <= 18 ? 0.84 : 1), pSeal * (pad <= 18 ? 0.84 : 1));
              [-1, 1].forEach((dir) => {
                ctx.save();
                ctx.rotate(dir * flap);
                ctx.fillStyle = '#dc2626';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(dir * 12, 3);
                ctx.lineTo(dir * 52, -13);
                ctx.lineTo(dir * 40, -2);
                ctx.lineTo(dir * 60, -4);
                ctx.lineTo(dir * 42, 5);
                ctx.lineTo(dir * 50, 8);
                ctx.lineTo(dir * 22, 9);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
                ctx.fillStyle = '#fb923c';
                ctx.beginPath();
                ctx.moveTo(dir * 14, 2);
                ctx.lineTo(dir * 40, -8);
                ctx.lineTo(dir * 30, 1);
                ctx.lineTo(dir * 44, -1);
                ctx.lineTo(dir * 22, 6);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              });
              ctx.fillStyle = '#7f1d1d';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.9;
              ctx.beginPath();
              ctx.moveTo(0, -16); ctx.lineTo(16, 0); ctx.lineTo(0, 16); ctx.lineTo(-16, 0);
              ctx.closePath(); ctx.fill(); ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef08a';
              ctx.font = '700 13.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('凤', 0, 1);
              ctx.restore();

              // Bottom Engraved Phoenix Plaque
              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 196, tagH = 26, tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#2d0806';
              ctx.strokeStyle = '#fb923c';
              ctx.lineWidth = 1.8;
              ctx.fillRect(tx, ty, tagW, tagH);
              ctx.strokeRect(tx, ty, tagW, tagH);
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef08a';
              ctx.font = '700 10.5px "Be Vietnam Pro", "Noto Serif SC", sans-serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('🔥 朱雀浴火 · PHOENIX 🔥', w * 0.5, ty + tagH * 0.52);
              ctx.restore();
            }
            ctx.restore();
          } else if (frameId === 'shop_tiger') {
            // SHOP WHITE TIGER OUTER (白虎啸雪 · 1200 xu): Clean unclipped blizzard crystals, platinum arch & winged crest (no corner triangles!)
            const pTop = easeOut3(t / 0.76);
            const pBot = easeOut3((t - 0.18) / 0.62);
            const pSeal = easeOut3((t - 0.36) / 0.44);

            ctx.save();
            // 1. Swirling external blizzard crystals safely within canvas bleed
            if (!isLdm && pTop > 0.25) {
              const maxOff = Math.max(6, pad - 10);
              for (let i = 0; i < 18; i++) {
                const cyc = (t * (0.36 + (i % 4) * 0.08) + i * 0.15) % 1;
                const side = i % 4;
                let sx = 0, sy = 0;
                if (side === 0) {
                  sx = pad - 5 - Math.sin(cyc * Math.PI) * (maxOff * 0.65);
                  sy = pad + cyc * (h - pad * 2);
                } else if (side === 1) {
                  sx = w - pad + 5 + Math.sin(cyc * Math.PI) * (maxOff * 0.65);
                  sy = pad + cyc * (h - pad * 2);
                } else if (side === 2) {
                  sx = pad + 12 + ((i * 49) % Math.max(20, w - pad * 2 - 24)) + Math.cos(t * 2.2 + i) * 5;
                  sy = pad - 4 - Math.sin(cyc * Math.PI) * (maxOff * 0.68);
                } else {
                  sx = pad + 12 + ((i * 63) % Math.max(20, w - pad * 2 - 24)) - Math.cos(t * 2.2 + i) * 5;
                  sy = h - pad + 4 + Math.sin(cyc * Math.PI) * (maxOff * 0.6);
                }
                const sa = Math.sin(cyc * Math.PI) * 0.9 * pTop;
                const sr = 2.4 + (i % 3) * 1.2;
                ctx.save();
                ctx.globalAlpha = sa;
                ctx.translate(sx, sy);
                ctx.rotate(t * 1.8 + i);
                ctx.fillStyle = i % 3 === 0 ? '#ffffff' : (i % 2 === 0 ? '#bae6fd' : '#38bdf8');
                ctx.beginPath();
                ctx.moveTo(0, -sr * 1.35); ctx.lineTo(sr * 0.55, 0);
                ctx.lineTo(0, sr * 1.35); ctx.lineTo(-sr * 0.55, 0);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
              }
            }

            // 2. Platinum-Ice Stepped Imperial Arch (crisp shadowBlur = 6, zero canvas edge clipping!)
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = isLdm ? 0 : 6;
            const topL = [[w * 0.5, pad - 9], [w * 0.35, pad - 9], [w * 0.30, pad - 4], [pad + 15, pad - 4], [pad - 4, pad + 15], [pad - 4, h * 0.46]];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.6, '#0284c7');
            strokeGrowPoly(ctx, topR, pTop, 3.6, '#0284c7');
            strokeGrowPoly(ctx, topL, pTop, 1.8, '#bae6fd');
            strokeGrowPoly(ctx, topR, pTop, 1.8, '#bae6fd');
            strokeGrowPoly(ctx, topL, pTop, 0.75, '#ffffff');
            strokeGrowPoly(ctx, topR, pTop, 0.75, '#ffffff');

            const botL = [[w * 0.5, h - pad + 9], [w * 0.35, h - pad + 9], [w * 0.30, h - pad + 4], [pad + 15, h - pad + 4], [pad - 4, h - pad - 15], [pad - 4, h * 0.54]];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 3.4, '#0369a1');
            strokeGrowPoly(ctx, botR, pBot, 3.4, '#0369a1');
            strokeGrowPoly(ctx, botL, pBot, 1.6, '#e0f2fe');
            strokeGrowPoly(ctx, botR, pBot, 1.6, '#e0f2fe');

            if (pSeal > 0.02) {
              // Side Frost Crystal Blades (Mid Left & Mid Right)
              [-1, 1].forEach((dir) => {
                const sx = dir < 0 ? pad - 5 : w - pad + 5;
                ctx.save();
                ctx.globalAlpha = pSeal;
                ctx.translate(sx, h * 0.5);
                ctx.fillStyle = '#0c4a6e';
                ctx.strokeStyle = '#bae6fd';
                ctx.lineWidth = 1.4;
                ctx.beginPath();
                ctx.moveTo(0, -13); ctx.lineTo(dir * 10, 0); ctx.lineTo(0, 13); ctx.lineTo(-dir * 4, 0);
                ctx.closePath(); ctx.fill(); ctx.stroke();
                ctx.restore();
              });
              // Top White Tiger Winged Crest
              ctx.save();
              ctx.translate(w * 0.5, pad - 7);
              ctx.scale(pSeal * (pad <= 18 ? 0.84 : 1), pSeal * (pad <= 18 ? 0.84 : 1));
              [-1, 1].forEach((dir) => {
                ctx.fillStyle = '#bae6fd';
                ctx.strokeStyle = '#0284c7';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(dir * 14, 1);
                ctx.lineTo(dir * 44, -10);
                ctx.lineTo(dir * 32, 0);
                ctx.lineTo(dir * 50, 2);
                ctx.lineTo(dir * 24, 8);
                ctx.closePath();
                ctx.fill(); ctx.stroke();
              });
              ctx.fillStyle = '#0c192c';
              ctx.strokeStyle = '#e0f2fe';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(0, -16); ctx.lineTo(16, 0); ctx.lineTo(0, 16); ctx.lineTo(-16, 0);
              ctx.closePath(); ctx.fill(); ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#ffffff';
              ctx.font = '700 13.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('虎', 0, 1);
              ctx.restore();

              // Bottom Engraved White Tiger Plaque
              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 204, tagH = 26, tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#081221';
              ctx.strokeStyle = '#7dd3fc';
              ctx.lineWidth = 1.8;
              ctx.fillRect(tx, ty, tagW, tagH);
              ctx.strokeRect(tx, ty, tagW, tagH);
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#e0f2fe';
              ctx.font = '700 10.5px "Be Vietnam Pro", "Noto Serif SC", sans-serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('❄️ 白虎啸雪 · WHITE TIGER ❄️', w * 0.5, ty + tagH * 0.52);
              ctx.restore();
            }
            ctx.restore();
          } else if (frameId === 'shop_xuanwu') {
            const pTop = easeOut3(t / 0.76);
            const pBot = easeOut3((t - 0.18) / 0.62);
            const pSeal = easeOut3((t - 0.36) / 0.44);
            ctx.save();
            if (!isLdm && pTop > 0.25) {
              const maxOff = Math.max(6, pad - 10);
              for (let i = 0; i < 16; i++) {
                const cyc = (t * (0.34 + (i % 4) * 0.07) + i * 0.17) % 1;
                const side = i % 2;
                const bx = side === 0 ? pad - 5 - Math.sin(cyc * Math.PI) * (maxOff * 0.6) : w - pad + 5 + Math.sin(cyc * Math.PI) * (maxOff * 0.6);
                const by = h - pad - cyc * (h - pad * 2);
                ctx.save();
                ctx.globalAlpha = Math.sin(cyc * Math.PI) * 0.85 * pTop;
                ctx.fillStyle = i % 3 === 0 ? '#99f6e4' : '#2dd4bf';
                ctx.beginPath(); ctx.arc(bx, by, 2.2 + (i % 3) * 1.0, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
              }
            }
            ctx.shadowColor = '#14b8a6';
            ctx.shadowBlur = isLdm ? 0 : 6;
            const topL = [[w * 0.5, pad - 9], [w * 0.34, pad - 9], [w * 0.29, pad - 4], [pad + 15, pad - 4], [pad - 4, pad + 15], [pad - 4, h * 0.46]];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.6, '#0f766e');
            strokeGrowPoly(ctx, topR, pTop, 3.6, '#0f766e');
            strokeGrowPoly(ctx, topL, pTop, 1.8, '#2dd4bf');
            strokeGrowPoly(ctx, topR, pTop, 1.8, '#2dd4bf');
            strokeGrowPoly(ctx, topL, pTop, 0.75, '#ccfbf1');
            strokeGrowPoly(ctx, topR, pTop, 0.75, '#ccfbf1');

            const botL = [[w * 0.5, h - pad + 9], [w * 0.34, h - pad + 9], [w * 0.29, h - pad + 4], [pad + 15, h - pad + 4], [pad - 4, h - pad - 15], [pad - 4, h * 0.54]];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 3.4, '#115e59');
            strokeGrowPoly(ctx, botR, pBot, 3.4, '#115e59');
            strokeGrowPoly(ctx, botL, pBot, 1.6, '#5eead4');
            strokeGrowPoly(ctx, botR, pBot, 1.6, '#5eead4');

            if (pSeal > 0.02) {
              ctx.save();
              ctx.translate(w * 0.5, pad - 7);
              ctx.scale(pSeal * (pad <= 18 ? 0.84 : 1), pSeal * (pad <= 18 ? 0.84 : 1));
              [-1, 1].forEach((dir) => {
                ctx.fillStyle = '#0f766e';
                ctx.strokeStyle = '#99f6e4';
                ctx.lineWidth = 1.2;
                ctx.beginPath();
                ctx.moveTo(dir * 13, 2);
                ctx.quadraticCurveTo(dir * 32, -14, dir * 48, -2);
                ctx.quadraticCurveTo(dir * 34, 8, dir * 15, 7);
                ctx.closePath(); ctx.fill(); ctx.stroke();
              });
              ctx.fillStyle = '#042f2e';
              ctx.strokeStyle = '#5eead4';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              for (let k = 0; k < 6; k++) {
                const a = (Math.PI / 3) * k - Math.PI / 2;
                const hx = Math.cos(a) * 16, hy = Math.sin(a) * 16;
                if (k === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy);
              }
              ctx.closePath(); ctx.fill(); ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#ccfbf1';
              ctx.font = '700 13.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('玄', 0, 1);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 196, tagH = 26, tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#042024';
              ctx.strokeStyle = '#2dd4bf';
              ctx.lineWidth = 1.8;
              ctx.fillRect(tx, ty, tagW, tagH);
              ctx.strokeRect(tx, ty, tagW, tagH);
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#ccfbf1';
              ctx.font = '700 10.5px "Be Vietnam Pro", "Noto Serif SC", sans-serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('🐢 玄武镇海 · XUANWU 🐢', w * 0.5, ty + tagH * 0.52);
              ctx.restore();
            }
            ctx.restore();
          } else if (frameId === 'shop_qilin') {
            const pTop = easeOut3(t / 0.76);
            const pBot = easeOut3((t - 0.18) / 0.62);
            const pSeal = easeOut3((t - 0.36) / 0.44);
            ctx.save();
            if (!isLdm && pTop > 0.25) {
              const maxOff = Math.max(6, pad - 10);
              for (let i = 0; i < 20; i++) {
                const cyc = (t * (0.38 + (i % 4) * 0.08) + i * 0.14) % 1;
                const side = i % 4;
                let qx = 0, qy = 0;
                if (side === 0) { qx = pad - 5 - Math.sin(cyc * Math.PI) * (maxOff * 0.68); qy = h - pad - cyc * (h - pad * 2); }
                else if (side === 1) { qx = w - pad + 5 + Math.sin(cyc * Math.PI) * (maxOff * 0.68); qy = h - pad - cyc * (h - pad * 2); }
                else if (side === 2) { qx = pad + 14 + ((i * 53) % Math.max(20, w - pad * 2 - 28)); qy = pad - 4 - Math.sin(cyc * Math.PI) * (maxOff * 0.65); }
                else { qx = pad + 14 + ((i * 61) % Math.max(20, w - pad * 2 - 28)); qy = h - pad + 4 + Math.sin(cyc * Math.PI) * (maxOff * 0.58); }
                const qa = Math.sin(cyc * Math.PI) * 0.92 * pTop;
                const qr = 2.4 + (i % 3) * 1.2;
                ctx.save();
                ctx.globalAlpha = qa;
                ctx.translate(qx, qy);
                ctx.rotate(t * 2.2 + i);
                ctx.fillStyle = i % 2 === 0 ? '#fef08a' : '#c084fc';
                ctx.beginPath();
                ctx.moveTo(0, -qr * 1.4); ctx.lineTo(qr * 0.45, -qr * 0.45); ctx.lineTo(qr * 1.4, 0);
                ctx.lineTo(qr * 0.45, qr * 0.45); ctx.lineTo(0, qr * 1.4); ctx.lineTo(-qr * 0.45, qr * 0.45);
                ctx.lineTo(-qr * 1.4, 0); ctx.lineTo(-qr * 0.45, -qr * 0.45);
                ctx.closePath(); ctx.fill();
                ctx.restore();
              }
            }
            ctx.shadowColor = '#facc15';
            ctx.shadowBlur = isLdm ? 0 : 6;
            const topL = [[w * 0.5, pad - 10], [w * 0.34, pad - 10], [w * 0.28, pad - 4], [pad + 15, pad - 4], [pad - 4, pad + 15], [pad - 4, h * 0.46]];
            const topR = topL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, topL, pTop, 3.8, '#7e22ce');
            strokeGrowPoly(ctx, topR, pTop, 3.8, '#7e22ce');
            strokeGrowPoly(ctx, topL, pTop, 2.0, '#facc15');
            strokeGrowPoly(ctx, topR, pTop, 2.0, '#facc15');
            strokeGrowPoly(ctx, topL, pTop, 0.8, '#fef9c3');
            strokeGrowPoly(ctx, topR, pTop, 0.8, '#fef9c3');

            const botL = [[w * 0.5, h - pad + 10], [w * 0.34, h - pad + 10], [w * 0.28, h - pad + 4], [pad + 15, h - pad + 4], [pad - 4, h - pad - 15], [pad - 4, h * 0.54]];
            const botR = botL.map(([x, y]) => [w - x, y]);
            strokeGrowPoly(ctx, botL, pBot, 3.6, '#6b21a8');
            strokeGrowPoly(ctx, botR, pBot, 3.6, '#6b21a8');
            strokeGrowPoly(ctx, botL, pBot, 1.8, '#fde047');
            strokeGrowPoly(ctx, botR, pBot, 1.8, '#fde047');

            if (pSeal > 0.02) {
              ctx.save();
              ctx.translate(w * 0.5, pad - 8);
              ctx.scale(pSeal * (pad <= 18 ? 0.84 : 1), pSeal * (pad <= 18 ? 0.84 : 1));
              [-1, 1].forEach((dir) => {
                ctx.fillStyle = '#9333ea';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(dir * 13, 3);
                ctx.lineTo(dir * 54, -14);
                ctx.lineTo(dir * 42, -1);
                ctx.lineTo(dir * 62, -2);
                ctx.lineTo(dir * 38, 7);
                ctx.lineTo(dir * 18, 9);
                ctx.closePath(); ctx.fill(); ctx.stroke();
              });
              ctx.fillStyle = '#1e0b36';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 2.2;
              ctx.beginPath();
              ctx.moveTo(0, -17); ctx.lineTo(17, 0); ctx.lineTo(0, 17); ctx.lineTo(-17, 0);
              ctx.closePath(); ctx.fill(); ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef08a';
              ctx.font = '700 13.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('麒', 0, 1);
              ctx.restore();

              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = 194, tagH = 26, tx = w * 0.5 - tagW / 2, ty = h - pad - 6;
              ctx.fillStyle = '#160829';
              ctx.strokeStyle = '#facc15';
              ctx.lineWidth = 1.9;
              ctx.fillRect(tx, ty, tagW, tagH);
              ctx.strokeRect(tx, ty, tagW, tagH);
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef08a';
              ctx.font = '700 10.5px "Be Vietnam Pro", "Noto Serif SC", sans-serif';
              ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
              ctx.fillText('👑 麒麟圣兽 · QILIN 👑', w * 0.5, ty + tagH * 0.52);
              ctx.restore();
            }
            ctx.restore();
          } else if (frameId === 'shop_ziwei_galaxy') {
            const pFrame = easeOut3(t / 0.72);
            const pSeal = easeOut3((t - 0.24) / 0.48);
            const pulse = isLdm ? 0.92 : 0.74 + 0.26 * Math.sin(t * 2.6);
            const fx = pad - 2;
            const fy = pad - 2;
            const fw = Math.max(40, w - fx * 2);
            const fh = Math.max(40, h - fy * 2);
            const fr = 17;

            // Helper: point along the exact rounded-rect perimeter (zero sharp-corner misalignment!)
            const straightW = Math.max(1, fw - fr * 2);
            const straightH = Math.max(1, fh - fr * 2);
            const arcL = (Math.PI * 0.5) * fr;
            const perim = 2 * straightW + 2 * straightH + 4 * arcL;
            const ptOnRoundRect = (dist) => {
              let d = ((dist % perim) + perim) % perim;
              if (d < straightW) return [fx + fr + d, fy];
              d -= straightW;
              if (d < arcL) { const a = -Math.PI / 2 + (d / arcL) * (Math.PI / 2); return [fx + fw - fr + Math.cos(a) * fr, fy + fr + Math.sin(a) * fr]; }
              d -= arcL;
              if (d < straightH) return [fx + fw, fy + fr + d];
              d -= straightH;
              if (d < arcL) { const a = (d / arcL) * (Math.PI / 2); return [fx + fw - fr + Math.cos(a) * fr, fy + fh - fr + Math.sin(a) * fr]; }
              d -= arcL;
              if (d < straightW) return [fx + fw - fr - d, fy + fh];
              d -= straightW;
              if (d < arcL) { const a = Math.PI / 2 + (d / arcL) * (Math.PI / 2); return [fx + fr + Math.cos(a) * fr, fy + fh - fr + Math.sin(a) * fr]; }
              d -= arcL;
              if (d < straightH) return [fx, fy + fh - fr - d];
              d -= straightH;
              const a = Math.PI + (d / arcL) * (Math.PI / 2);
              return [fx + fr + Math.cos(a) * fr, fy + fr + Math.sin(a) * fr];
            };

            const drawStar4 = (sx, sy, sr, col, rot) => {
              ctx.save();
              ctx.translate(sx, sy);
              ctx.rotate(rot || 0);
              ctx.fillStyle = col;
              ctx.beginPath();
              ctx.moveTo(0, -sr); ctx.lineTo(sr * 0.28, -sr * 0.28); ctx.lineTo(sr, 0);
              ctx.lineTo(sr * 0.28, sr * 0.28); ctx.lineTo(0, sr); ctx.lineTo(-sr * 0.28, sr * 0.28);
              ctx.lineTo(-sr, 0); ctx.lineTo(-sr * 0.28, -sr * 0.28);
              ctx.closePath();
              ctx.fill();
              ctx.restore();
            };

            ctx.save();

            // 1. Orbiting 4-point purple & champagne-gold stars strictly clamped inside canvas bounds (zero edge clipping!)
            if (!isLdm && pFrame > 0.2) {
              const safeMargin = 7;
              const driftSpan = Math.max(4, pad - 12);
              for (let i = 0; i < 24; i++) {
                const cyc = (t * (0.28 + (i % 5) * 0.05) + i * 0.13) % 1;
                const baseD = ((i / 24) * perim + t * (i % 2 === 0 ? 18 : -14)) % perim;
                const bp = ptOnRoundRect(baseD);
                const outX = bp[0] < w * 0.5 ? -1 : 1;
                const outY = bp[1] < h * 0.5 ? -1 : 1;
                const off = 3 + Math.sin(cyc * Math.PI) * driftSpan;
                const zx = Math.max(safeMargin, Math.min(w - safeMargin, bp[0] + outX * off * (Math.abs(bp[0] - w * 0.5) > fw * 0.36 ? 1 : 0.25)));
                const zy = Math.max(safeMargin, Math.min(h - safeMargin, bp[1] + outY * off * (Math.abs(bp[1] - h * 0.5) > fh * 0.36 ? 1 : 0.25)));
                const za = Math.sin(cyc * Math.PI) * 0.92 * pFrame;
                const zr = 2.6 + (i % 3) * 1.2;
                ctx.globalAlpha = za;
                drawStar4(zx, zy, zr, i % 3 === 0 ? '#fef08a' : (i % 3 === 1 ? '#d8b4fe' : '#ffffff'), t * 1.6 + i);
              }
            }

            // 2. Seamless Continuous 360° Rounded Double Celestial Border (perfectly aligned to the card!)
            ctx.globalAlpha = pFrame;
            ctx.shadowColor = '#a855f7';
            ctx.shadowBlur = isLdm ? 0 : 9;
            // Outer royal violet rail
            ctx.strokeStyle = '#7c3aed';
            ctx.lineWidth = 3.4;
            ctx.beginPath();
            ctx.roundRect(fx, fy, fw, fh, fr);
            ctx.stroke();
            // Mid luminous lavender silk line
            ctx.strokeStyle = '#d8b4fe';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.roundRect(fx, fy, fw, fh, fr);
            ctx.stroke();
            // Inner delicate champagne-gold filigree rail
            ctx.shadowColor = '#fde047';
            ctx.shadowBlur = isLdm ? 0 : 4;
            ctx.strokeStyle = 'rgba(253, 224, 71, 0.78)';
            ctx.lineWidth = 0.85;
            ctx.beginPath();
            ctx.roundRect(fx - 3.5, fy - 3.5, fw + 7, fh + 7, fr + 3);
            ctx.stroke();

            // 3. Smooth Chasing Celestial Comets gliding seamlessly along the rounded perimeter!
            if (!isLdm && pFrame > 0.7) {
              ctx.save();
              ctx.lineCap = 'round';
              const cometCount = 4;
              const tailLen = 78;
              const steps = 22;
              for (let c = 0; c < cometCount; c++) {
                const headD = (t * 175 + c * (perim / cometCount)) % perim;
                const isGoldComet = c % 2 === 0;
                let prev = ptOnRoundRect(headD - tailLen);
                for (let s = 1; s <= steps; s++) {
                  const u = s / steps;
                  const cur = ptOnRoundRect(headD - tailLen + tailLen * u);
                  ctx.strokeStyle = u > 0.72 ? '#ffffff' : (isGoldComet ? '#fde047' : '#c084fc');
                  ctx.lineWidth = 0.7 + u * 2.3;
                  ctx.globalAlpha = u * u * 0.92 * pFrame;
                  ctx.shadowColor = isGoldComet ? '#facc15' : '#a855f7';
                  ctx.shadowBlur = u > 0.7 ? 10 : 4;
                  ctx.beginPath();
                  ctx.moveTo(prev[0], prev[1]);
                  ctx.lineTo(cur[0], cur[1]);
                  ctx.stroke();
                  prev = cur;
                }
                ctx.globalAlpha = 0.98 * pFrame;
                drawStar4(prev[0], prev[1], 4.2, isGoldComet ? '#fef9c3' : '#f3e8ff', t * 3 + c);
              }
              ctx.restore();
            }

            // 4. Four Corner Celestial Star Clasps & Left/Right Mid Jewel Nodes
            if (pSeal > 0.02) {
              const corners = [
                [fx + 5, fy + 5],
                [fx + fw - 5, fy + 5],
                [fx + 5, fy + fh - 5],
                [fx + fw - 5, fy + fh - 5],
              ];
              ctx.save();
              ctx.globalAlpha = pSeal;
              ctx.shadowColor = '#fde047';
              ctx.shadowBlur = isLdm ? 0 : 7;
              corners.forEach(([cxp, cyp], idx) => {
                drawStar4(cxp, cyp, 6.2 * pSeal, '#fde047', (idx % 2 === 0 ? 1 : -1) * (isLdm ? 0 : t * 0.4));
                drawStar4(cxp, cyp, 3.4 * pSeal, '#ffffff', 0);
              });
              // Symmetric Left & Right Mid Star Nodes
              [fx - 3.5, fx + fw + 3.5].forEach((nx) => {
                ctx.fillStyle = '#180733';
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.3;
                ctx.beginPath();
                ctx.moveTo(nx, h * 0.5 - 8 * pSeal);
                ctx.lineTo(nx + 4.5 * pSeal, h * 0.5);
                ctx.lineTo(nx, h * 0.5 + 8 * pSeal);
                ctx.lineTo(nx - 4.5 * pSeal, h * 0.5);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                drawStar4(nx, h * 0.5, 3.0 * pSeal, '#fef9c3', 0);
              });
              ctx.restore();

              // 5. Top-Center Celestial Astral Crown '紫微' (carefully positioned with full headroom — ZERO top clipping!)
              ctx.save();
              const crownY = fy - 1;
              ctx.translate(w * 0.5, crownY);
              const crownSc = pSeal * (pad <= 18 ? 0.76 : 0.92);
              ctx.scale(crownSc, crownSc);
              ctx.shadowColor = '#a855f7';
              ctx.shadowBlur = isLdm ? 0 : 8;
              [-1, 1].forEach((dir) => {
                const wg = ctx.createLinearGradient(dir * 12, 0, dir * 60, -8);
                wg.addColorStop(0, '#4c1d95');
                wg.addColorStop(0.55, '#9333ea');
                wg.addColorStop(1, '#e9d5ff');
                ctx.fillStyle = wg;
                ctx.strokeStyle = '#fde047';
                ctx.lineWidth = 1.25;
                ctx.beginPath();
                ctx.moveTo(dir * 12, 2);
                ctx.lineTo(dir * 52, -11);
                ctx.lineTo(dir * 40, -1);
                ctx.lineTo(dir * 60, -2);
                ctx.lineTo(dir * 36, 7);
                ctx.lineTo(dir * 16, 8);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
              });
              // Subtle glowing astral halo ring (radius 17 fits well inside pad=28!)
              ctx.save();
              ctx.globalAlpha = 0.58 * pulse;
              ctx.strokeStyle = '#fef08a';
              ctx.lineWidth = 1.1;
              ctx.beginPath();
              ctx.arc(0, 0, 17, 0, Math.PI * 2);
              ctx.stroke();
              ctx.restore();

              ctx.fillStyle = '#14062b';
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 2.0;
              ctx.beginPath();
              ctx.moveTo(0, -14.5); ctx.lineTo(14.5, 0); ctx.lineTo(0, 14.5); ctx.lineTo(-14.5, 0);
              ctx.closePath();
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef9c3';
              ctx.font = '700 10.5px "Ma Shan Zheng", "Noto Serif SC", serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('紫微', 0, 0.8);
              ctx.restore();

              // 6. Bottom-Center Imperial Starlight Plaque (perfectly centered on bottom rail, zero clipping!)
              ctx.save();
              ctx.globalAlpha = pSeal;
              const tagW = Math.min(212, fw - 24);
              const tagH = 24;
              const tx = w * 0.5 - tagW / 2;
              const ty = fy + fh - tagH * 0.5;
              const tg = ctx.createLinearGradient(tx, ty, tx + tagW, ty);
              tg.addColorStop(0, '#14062b');
              tg.addColorStop(0.5, '#2e1065');
              tg.addColorStop(1, '#14062b');
              ctx.fillStyle = tg;
              ctx.strokeStyle = '#fde047';
              ctx.lineWidth = 1.6;
              ctx.beginPath();
              ctx.roundRect(tx, ty, tagW, tagH, 12);
              ctx.fill();
              ctx.stroke();
              ctx.shadowBlur = 0;
              ctx.fillStyle = '#fef9c3';
              ctx.font = '700 10px "Be Vietnam Pro", "Noto Serif SC", sans-serif';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText('✦ 紫微星河 · ZIWEI GALAXY ✦', w * 0.5, ty + tagH * 0.52);
              ctx.restore();
            }
            ctx.restore();
          }
          if (!isLdm) inst.raf = requestAnimationFrame(draw);
        };

        inst.raf = requestAnimationFrame(draw);
      }

      // 2. RANK MOMENTS VAULT
      function getRankMoments() {
        const list = loadJson(MOMENTS_KEY, []);
        return Array.isArray(list) ? list : [];
      }

      function recordRankMoment(rankInfo) {
        if (!rankInfo) return;
        const list = getRankMoments();
        if (list.length > 0 && Number(list[0].tier) === Number(rankInfo.tier)) return;
        list.unshift({
          tier: Number(rankInfo.tier),
          zh: rankInfo.zh,
          en: rankInfo.en,
          color: rankInfo.color,
          at: new Date().toISOString(),
        });
        saveJson(MOMENTS_KEY, list.slice(0, 40));
        renderRankMoments();
        if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
          window.MoyunAccount.scheduleCloudSync();
        }
      }

      async function resetRankMoments(syncCloud = true) {
        saveJson(MOMENTS_KEY, []);
        renderRankMoments();
        if (!syncCloud) return { ok: true, cloud: false };
        const hasSession = Boolean(window.MoyunAccount && window.MoyunAccount.getSession && window.MoyunAccount.getSession());
        if (hasSession && window.MoyunAccount.saveCloudNow) {
          try {
            const ok = await window.MoyunAccount.saveCloudNow(true);
            return { ok: Boolean(ok), cloud: true };
          } catch (_) {
            return { ok: false, cloud: true };
          }
        }
        return { ok: true, cloud: false };
      }

      function renderRankMoments() {
        const sec = document.getElementById('rank-moments-section');
        const box = document.getElementById('rank-moments-list');
        const resetBtn = document.getElementById('btn-admin-reset-moments');
        const role = window.MoyunAccount && window.MoyunAccount.getRole ? window.MoyunAccount.getRole() : 'free';
        const isStaff = role === 'admin' || role === 'dev';
        if (sec) sec.classList.remove('hidden');
        if (resetBtn) resetBtn.classList.toggle('hidden', !isStaff);
        if (!box) return;
        const list = getRankMoments();
        if (list.length === 0) {
          box.innerHTML = '<div style="font-size:0.8rem;color:var(--ink-muted);">Chưa có khoảnh khắc lên rank nào (chỉ ghi khi thăng hạng thật).</div>';
          return;
        }
        box.innerHTML = list.map((m) => {
          const dt = m.at ? new Date(m.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
          return `<div class="rm-moment-row">` +
            `<div class="rm-moment-left">` +
              `<span style="width:10px;height:10px;border-radius:50%;background:${esc(m.color || '#6b7075')};flex-shrink:0;"></span>` +
              `<span class="rm-moment-title">${esc(m.zh)} / ${esc(m.en)}</span>` +
            `</div>` +
            `<span class="rm-moment-sub">${esc(dt)}</span>` +
          `</div>`;
        }).join('');
      }

      document.getElementById('btn-admin-reset-moments')?.addEventListener('click', async (e) => {
        const role = window.MoyunAccount && window.MoyunAccount.getRole ? window.MoyunAccount.getRole() : 'free';
        if (role !== 'admin' && role !== 'dev') return;
        if (!confirm('Xóa toàn bộ Tủ khoảnh khắc lên rank (và đồng bộ lên Supabase nếu đang đăng nhập)?')) return;
        const btn = e.currentTarget;
        const fb = document.getElementById('rank-moments-feedback') || document.getElementById('profile-feedback');
        if (btn) { btn.disabled = true; btn.textContent = 'Đang đồng bộ…'; }
        const res = await resetRankMoments(true);
        if (btn) { btn.disabled = false; btn.textContent = 'Reset (Admin)'; }
        if (fb) {
          fb.classList.toggle('error', res.cloud && !res.ok);
          fb.textContent = res.cloud
            ? (res.ok ? 'Đã reset khoảnh khắc lên rank & đồng bộ lên Supabase!' : 'Đã xóa trên máy nhưng chưa đồng bộ được Supabase.')
            : 'Đã reset khoảnh khắc lên rank trên máy (chưa đăng nhập Cloud).';
        }
      });

      // 3. DAILY QUESTS & GOLDEN HOUR HSK
      function isGoldenHour() {
        const h = new Date().getHours();
        return (h >= 7 && h < 9) || (h >= 19 && h < 21);
      }

      function getDailyQuestState() {
        const dKey = todayKey();
        const raw = loadJson(QUESTS_KEY, null);
        if (raw && raw.date === dKey) return raw;
        const fresh = {
          date: dKey,
          noHintWrites: 0,
          lrcCompleted: 0,
          duelWon: 0,
          claimed: { noHintWrites: false, lrcCompleted: false, duelWon: false, chest: false },
        };
        saveJson(QUESTS_KEY, fresh);
        return fresh;
      }

      const ALL_QUEST_POOL = [
        { id: 'noHintWrites', title: 'Viết 15 chữ không gợi ý', titleZh: '无提示书写 15 字', target: 15, baseSc: 30 },
        { id: 'wordsPracticed', title: 'Hoàn thành 10 từ bất kỳ', titleZh: '完成 10 个词练习', target: 10, baseSc: 25 },
        { id: 'typingDone', title: 'Gõ đúng 12 từ chữ Hán', titleZh: '正确输入 12 个词语', target: 12, baseSc: 25 },
        { id: 'radicalsDone', title: 'Luyện 5 bộ thủ', titleZh: '练习 5 个部首', target: 5, baseSc: 20 },
        { id: 'starredReviewed', title: 'Ôn lại 5 từ gắn sao', titleZh: '复习 5 个星标词', target: 5, baseSc: 25 },
        { id: 'fgPlayed', title: 'Chơi 1 ván Chữ rơi', titleZh: '游玩 1 局落字守宠', target: 1, baseSc: 20 },
        { id: 'lrcCompleted', title: 'Nghe hết 1 bài LRC', titleZh: '听完 1 首同步歌词歌曲', target: 1, baseSc: 20 },
        { id: 'duelWon', title: 'Thắng 1 ván phòng đấu', titleZh: '赢得 1 场对决', target: 1, baseSc: 40 },
      ];

      function getTodaysQuestDefs() {
        const dKey = todayKey();
        let seed = 2166136261;
        for (let i = 0; i < dKey.length; i++) {
          seed ^= dKey.charCodeAt(i);
          seed = Math.imul(seed, 16777619) >>> 0;
        }
        const pool = ALL_QUEST_POOL.slice();
        for (let i = pool.length - 1; i > 0; i--) {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          const j = seed % (i + 1);
          const tmp = pool[i];
          pool[i] = pool[j];
          pool[j] = tmp;
        }
        return pool.slice(0, 3);
      }
      const QUEST_DEFS = getTodaysQuestDefs();

      function updateDailyQuestBadge() {
        const q = getDailyQuestState();
        const doneCount = QUEST_DEFS.filter((d) => (q[d.id] || 0) >= d.target).length;
        const sub = document.getElementById('daily-quest-pill-sub');
        const btn = document.getElementById('btn-open-daily-quests');
        const golden = isGoldenHour();
        if (sub) sub.textContent = golden ? `${doneCount}/3 · ×1.5` : `${doneCount}/3`;
        if (btn) btn.classList.toggle('golden-on', golden);
      }

      function trackQuest(id, delta = 1) {
        const q = getDailyQuestState();
        q[id] = (q[id] || 0) + delta;
        saveJson(QUESTS_KEY, q);
        updateDailyQuestBadge();
        if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
          window.MoyunAccount.scheduleCloudSync();
        }
      }

      function renderDailyQuestsModal() {
        const q = getDailyQuestState();
        const golden = isGoldenHour();
        const isZh = document.body.classList.contains('lang-zh-only');
        const mult = golden ? 1.5 : 1;
        const banner = document.getElementById('dq-golden-banner');
        if (banner) {
          banner.classList.toggle('is-golden', golden);
          banner.innerHTML = golden
            ? (isZh
                ? `<span>✨ <strong>HSK 黄金时段已开启 (07:00–09:00 &amp; 19:00–21:00)</strong></span><span>奖励 ×1.5 SC</span>`
                : `<span>✨ <strong>Giờ vàng HSK đang mở (07:00–09:00 &amp; 19:00–21:00)</strong></span><span>Thưởng ×1.5 SC</span>`)
            : (isZh
                ? `<span>🕒 HSK 黄金时段：<strong>07:00–09:00</strong> &amp; <strong>19:00–21:00</strong>（奖励 ×1.5 SC）</span>`
                : `<span>🕒 Giờ vàng HSK: <strong>07:00–09:00</strong> &amp; <strong>19:00–21:00</strong> (nhân 1.5× SC thưởng)</span>`);
        }
        const listEl = document.getElementById('dq-list');
        if (listEl) {
          listEl.innerHTML = QUEST_DEFS.map((d) => {
            const cur = Math.min(d.target, q[d.id] || 0);
            const pct = Math.round((cur / d.target) * 100);
            const done = cur >= d.target;
            const claimed = !!q.claimed[d.id];
            const reward = Math.round(d.baseSc * mult);
            const qTitle = isZh ? (d.titleZh || d.title) : d.title;
            return `<div class="dq-row ${done ? 'done' : ''}">` +
              `<div class="dq-info">` +
                `<div class="dq-title">${esc(qTitle)} <span style="color:var(--ink-muted);font-weight:500;">(${cur}/${d.target})</span></div>` +
                `<div class="dq-bar"><div class="dq-bar-fill" style="width:${pct}%"></div></div>` +
              `</div>` +
              `<button type="button" class="btn ${done && !claimed ? 'btn-primary' : 'btn-secondary'} acc-mini-btn dq-claim-btn" data-qid="${d.id}" ${!done || claimed ? 'disabled' : ''}>` +
                `${claimed ? (isZh ? '已领取' : 'Đã nhận') : `+${reward} SC`}` +
              `</button>` +
            `</div>`;
          }).join('');

          listEl.querySelectorAll('.dq-claim-btn').forEach((btn) => {
            btn.addEventListener('click', () => {
              const qid = btn.dataset.qid;
              const def = QUEST_DEFS.find((x) => x.id === qid);
              const curQ = getDailyQuestState();
              if (!def || curQ.claimed[qid] || (curQ[qid] || 0) < def.target) return;
              curQ.claimed[qid] = true;
              saveJson(QUESTS_KEY, curQ);
              awardSc(def.baseSc);
              if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
                window.MoyunAccount.scheduleCloudSync();
              }
              renderDailyQuestsModal();
              updateDailyQuestBadge();
            });
          });
        }

        const allDone = QUEST_DEFS.every((d) => (q[d.id] || 0) >= d.target);
        const chestClaimed = !!q.claimed.chest;
        const chestReward = Math.round(60 * mult);
        const chestBox = document.getElementById('dq-chest-box');
        if (chestBox) {
          chestBox.innerHTML =
            (isZh
              ? `<div><strong>🎁 完成 3/3 每日任务宝箱</strong><div style="font-size:0.76rem;color:var(--ink-muted);">每日额外奖励 +${chestReward} SC</div></div>`
              : `<div><strong>🎁 Rương hoàn thành 3/3 nhiệm vụ</strong><div style="font-size:0.76rem;color:var(--ink-muted);">Thưởng thêm +${chestReward} SC mỗi ngày</div></div>`) +
            `<button type="button" id="btn-dq-claim-chest" class="btn ${allDone && !chestClaimed ? 'btn-primary' : 'btn-secondary'} acc-mini-btn" ${!allDone || chestClaimed ? 'disabled' : ''}>` +
              `${chestClaimed ? (isZh ? '已开启' : 'Đã mở rương') : allDone ? (isZh ? '立即开启' : 'Mở rương ngay') : (isZh ? '未满 3/3' : 'Chưa đủ 3/3')}` +
            `</button>`;
          const chestBtn = document.getElementById('btn-dq-claim-chest');
          if (chestBtn) {
            chestBtn.addEventListener('click', () => {
              const curQ = getDailyQuestState();
              if (curQ.claimed.chest || !QUEST_DEFS.every((d) => (curQ[d.id] || 0) >= d.target)) return;
              curQ.claimed.chest = true;
              saveJson(QUESTS_KEY, curQ);
              awardSc(60);
              if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
                window.MoyunAccount.scheduleCloudSync();
              }
              renderDailyQuestsModal();
              updateDailyQuestBadge();
            });
          }
        }
      }

      // 4. HSK CORE UPGRADES: BLIND DICTATION, STROKE FOCUS, CONFUSION PAIRS & RADICAL FORGE
      let blindModeOn = false;
      const btnBlind = document.getElementById('btn-blind-dictation');
      const focusPill = document.getElementById('stroke-focus-pill');

      function recordStrokeMistake(ch, strokeNum) {
        if (!ch) return;
        const map = loadJson(STROKE_ERR_KEY, {});
        if (!map[ch]) map[ch] = {};
        const key = String(strokeNum);
        map[ch][key] = (map[ch][key] || 0) + 1;
        saveJson(STROKE_ERR_KEY, map);
        refreshStrokeFocusUI(ch);
      }

      function getTopMistakeStroke(ch) {
        const map = loadJson(STROKE_ERR_KEY, {});
        const rec = map[ch];
        if (!rec) return null;
        let bestK = null, bestV = 0;
        for (const k of Object.keys(rec)) {
          if (rec[k] > bestV) { bestV = rec[k]; bestK = Number(k); }
        }
        return bestV > 0 ? { strokeNum: bestK, count: bestV } : null;
      }

      function refreshStrokeFocusUI(ch) {
        if (!focusPill) return;
        const top = ch ? getTopMistakeStroke(ch) : null;
        if (!top) {
          focusPill.classList.add('hidden');
          return;
        }
        focusPill.textContent = `Trọng tâm: nét #${top.strokeNum + 1} (sai ${top.count} lần)`;
        focusPill.classList.remove('hidden');
      }

      if (btnBlind) {
        btnBlind.addEventListener('click', () => {
          blindModeOn = !blindModeOn;
          btnBlind.classList.toggle('active', blindModeOn);
          const writers = br.state.activeWriters || [];
          writers.forEach((w) => {
            if (!w) return;
            try { if (blindModeOn) w.hideOutline(); else w.showOutline(); } catch (_) {}
          });
          const curItem = (br.state.practiceQueue || [])[br.state.wordIdx || 0];
          if (blindModeOn && curItem && curItem.word) {
            try {
              if (typeof window.__moyunSpeak === 'function') {
                window.__moyunSpeak(curItem.word, null, { silentFail: true });
              }
            } catch (_) {}
          }
        });
      }

      if (focusPill) {
        focusPill.addEventListener('click', () => {
          const w = (br.state.activeWriters || [])[br.state.charIdx || 0];
          if (w && typeof w.animateCharacter === 'function') {
            try { w.animateCharacter(); } catch (_) {}
          }
        });
      }

      const promptPinyinEl = document.getElementById('prompt-pinyin');
      if (promptPinyinEl && typeof MutationObserver !== 'undefined') {
        new MutationObserver(() => {
          const item = (br.state.practiceQueue || [])[br.state.wordIdx || 0];
          const ch = item && item.word ? item.word[br.state.charIdx || 0] : '';
          refreshStrokeFocusUI(ch);
          if (blindModeOn) {
            setTimeout(() => {
              (br.state.activeWriters || []).forEach((w) => {
                if (w && typeof w.hideOutline === 'function') { try { w.hideOutline(); } catch (_) {} }
              });
            }, 180);
          }
        }).observe(promptPinyinEl, { childList: true, characterData: true, subtree: true });
      }

      const CONFUSION_PAIRS = [
        { chars: ['己', '已', '巳'], target: '已', py: 'yǐ', vi: 'đã (đã rồi)' },
        { chars: ['买', '卖'], target: '卖', py: 'mài', vi: 'bán (bán hàng)' },
        { chars: ['买', '卖'], target: '买', py: 'mǎi', vi: 'mua' },
        { chars: ['天', '夫'], target: '夫', py: 'fū', vi: 'chồng / người làm công' },
        { chars: ['住', '往'], target: '往', py: 'wǎng', vi: 'hướng về / đi tới' },
        { chars: ['人', '入', '八'], target: '入', py: 'rù', vi: 'vào (nhập)' },
        { chars: ['大', '太', '犬'], target: '太', py: 'tài', vi: 'quá / rất' },
        { chars: ['日', '曰', '目'], target: '目', py: 'mù', vi: 'mắt (mục)' },
        { chars: ['未', '末'], target: '末', py: 'mò', vi: 'cuối cùng (mạt)' },
        { chars: ['土', '士'], target: '士', py: 'shì', vi: 'kẻ sĩ / chiến sĩ' },
        { chars: ['午', '牛'], target: '午', py: 'wǔ', vi: 'buổi trưa' },
        { chars: ['干', '千'], target: '千', py: 'qiān', vi: 'một nghìn' },
        { chars: ['刀', '力'], target: '力', py: 'lì', vi: 'sức lực' },
        { chars: ['问', '间'], target: '间', py: 'jiān', vi: 'khoảng / gian phòng' },
        { chars: ['晴', '睛'], target: '晴', py: 'qíng', vi: 'trời nắng quang đãng' },
        { chars: ['喝', '渴'], target: '渴', py: 'kě', vi: 'khát nước' },
        { chars: ['在', '再'], target: '再', py: 'zài', vi: 'lại / lần nữa' },
        { chars: ['做', '作'], target: '作', py: 'zuò', vi: 'tác phẩm / bài tập (作业)' },
      ];

      const RADICAL_FORGE = [
        { parts: ['女', '子'], decoys: ['木', '口'], res: '好', py: 'hǎo', vi: 'tốt, đẹp', ex: '你好！(Xin chào!)' },
        { parts: ['日', '月'], decoys: ['水', '火'], res: '明', py: 'míng', vi: 'sáng, ngày mai', ex: '明天见。(Hẹn gặp ngày mai.)' },
        { parts: ['亻', '木'], decoys: ['氵', '女'], res: '休', py: 'xiū', vi: 'nghỉ ngơi', ex: '休息一下。(Nghỉ một lát.)' },
        { parts: ['口', '马'], decoys: ['女', '土'], res: '吗', py: 'ma', vi: 'trợ từ nghi vấn (...không?)', ex: '你忙吗？(Bạn bận không?)' },
        { parts: ['女', '马'], decoys: ['口', '心'], res: '妈', py: 'mā', vi: 'mẹ', ex: '妈妈做饭。(Mẹ nấu cơm.)' },
        { parts: ['氵', '青'], decoys: ['日', '目'], res: '清', py: 'qīng', vi: 'trong sạch, rõ ràng', ex: '听清楚了。(Nghe rõ rồi.)' },
        { parts: ['日', '青'], decoys: ['氵', '讠'], res: '晴', py: 'qíng', vi: 'nắng đẹp', ex: '今天是晴天。(Hôm nay trời nắng.)' },
        { parts: ['讠', '青'], decoys: ['忄', '氵'], res: '请', py: 'qǐng', vi: 'mời, xin vui lòng', ex: '请坐。(Mời ngồi.)' },
        { parts: ['忄', '青'], decoys: ['讠', '目'], res: '情', py: 'qíng', vi: 'tình cảm, sự việc', ex: '心情很好。(Tâm trạng rất tốt.)' },
        { parts: ['木', '木'], decoys: ['火', '土'], res: '林', py: 'lín', vi: 'rừng cây', ex: '森林公园。(Công viên rừng.)' },
        { parts: ['小', '土'], decoys: ['大', '石'], res: '尘', py: 'chén', vi: 'bụi bẩn', ex: '灰尘很多。(Nhiều bụi quá.)' },
        { parts: ['田', '力'], decoys: ['女', '人'], res: '男', py: 'nán', vi: 'nam giới', ex: '男朋友。(Bạn trai.)' },
      ];

      let pairTimerId = null, pairStreak = 0, curPair = null, pairLeft = 10.0;
      let curForge = null, forgePicked = [];
      function stopPairTimer() { if (pairTimerId) { clearInterval(pairTimerId); pairTimerId = null; } }

      function loadNextPair() {
        stopPairTimer();
        curPair = CONFUSION_PAIRS[Math.floor(Math.random() * CONFUSION_PAIRS.length)];
        pairLeft = 10.0;
        const pEl = document.getElementById('lab-pair-prompt');
        const optsEl = document.getElementById('lab-pair-options');
        const fbEl = document.getElementById('lab-pair-fb');
        const tEl = document.getElementById('lab-pair-timer');
        const sEl = document.getElementById('lab-pair-streak');
        if (sEl) sEl.textContent = `Chuỗi đúng: ${pairStreak}`;
        if (pEl) pEl.textContent = `${curPair.py} · ${curPair.vi}`;
        if (fbEl) fbEl.textContent = '';
        if (tEl) tEl.textContent = '10.0s';
        if (optsEl) {
          optsEl.innerHTML = curPair.chars.map((c) => `<button type="button" class="lab-opt-btn" data-ch="${c}">${c}</button>`).join('');
          optsEl.querySelectorAll('.lab-opt-btn').forEach((b) => {
            b.addEventListener('click', () => {
              if (!curPair) return;
              stopPairTimer();
              const ok = b.dataset.ch === curPair.target;
              b.classList.add(ok ? 'ok' : 'bad');
              if (ok) {
                pairStreak += 1;
                if (fbEl) { fbEl.style.color = '#1b6149'; fbEl.textContent = `Chuẩn xác! ${curPair.target} (${curPair.py})`; }
                if (pairStreak % 3 === 0) awardSc(5);
              } else {
                pairStreak = 0;
                if (fbEl) { fbEl.style.color = '#a12c20'; fbEl.textContent = `Nhầm rồi! Đáp án đúng là ${curPair.target} (${curPair.py})`; }
              }
              if (sEl) sEl.textContent = `Chuỗi đúng: ${pairStreak}`;
              setTimeout(loadNextPair, 850);
            });
          });
        }
        pairTimerId = setInterval(() => {
          pairLeft = Math.max(0, pairLeft - 0.1);
          if (tEl) tEl.textContent = `${pairLeft.toFixed(1)}s`;
          if (pairLeft <= 0) {
            stopPairTimer();
            pairStreak = 0;
            if (fbEl) { fbEl.style.color = '#a12c20'; fbEl.textContent = `Hết 10 giây! Đáp án: ${curPair.target}`; }
            if (sEl) sEl.textContent = `Chuỗi đúng: 0`;
          }
        }, 100);
      }

      function loadNextForge() {
        curForge = RADICAL_FORGE[Math.floor(Math.random() * RADICAL_FORGE.length)];
        forgePicked = [];
        const clueEl = document.getElementById('lab-forge-clue');
        const optsEl = document.getElementById('lab-forge-options');
        const fbEl = document.getElementById('lab-forge-fb');
        if (clueEl) clueEl.textContent = `Nghĩa: "${curForge.vi}"`;
        if (fbEl) fbEl.textContent = '';
        const pool = curForge.parts.concat(curForge.decoys).sort(() => Math.random() - 0.5);
        if (optsEl) {
          optsEl.innerHTML = pool.map((p, i) => `<button type="button" class="lab-opt-btn" data-idx="${i}" data-p="${p}">${p}</button>`).join('');
          optsEl.querySelectorAll('.lab-opt-btn').forEach((b) => {
            b.addEventListener('click', () => {
              const key = b.dataset.idx;
              const existing = forgePicked.findIndex((x) => x.key === key);
              if (existing >= 0) {
                forgePicked.splice(existing, 1);
                b.classList.remove('picked');
                return;
              }
              if (forgePicked.length >= 2) return;
              forgePicked.push({ key, p: b.dataset.p, btn: b });
              b.classList.add('picked');
              if (forgePicked.length === 2) {
                const chosen = forgePicked.map((x) => x.p).sort().join('+');
                const target = curForge.parts.slice().sort().join('+');
                const ok = chosen === target;
                forgePicked.forEach((x) => { x.btn.classList.remove('picked'); x.btn.classList.add(ok ? 'ok' : 'bad'); });
                if (ok) {
                  if (fbEl) fbEl.innerHTML = `<strong style="color:#1b6149;">Ghép thành: ${curForge.res} (${curForge.py})</strong> — ${esc(curForge.ex)}`;
                  awardSc(3);
                  setTimeout(loadNextForge, 1400);
                } else {
                  if (fbEl) fbEl.innerHTML = `<span style="color:#a12c20;">Chưa đúng bộ thủ, thử lại nhé!</span>`;
                  setTimeout(() => {
                    forgePicked.forEach((x) => x.btn.classList.remove('bad'));
                    forgePicked = [];
                  }, 550);
                }
              }
            });
          });
        }
      }

      // 5. FULL-SCREEN FALLING-WORD GAME (STARRED ONLY · >= 10 WORDS · 1 WORD AT A TIME · FREEHAND BRUSH)
      const fgScreen = document.getElementById('screen-falling-game');
      const setupScreen = document.getElementById('screen-setup');
      const fgSky = document.getElementById('fg-sky');
      const fgTypeInput = document.getElementById('fg-type-input');
      const fgWriteDeck = document.getElementById('fg-write-deck');
      const fgTypeRow = document.getElementById('fg-type-row');
      const fgWriteBoxes = document.getElementById('fg-write-boxes');
      const fgResultBox = document.getElementById('fg-result-box');

      const fgState = {
        running: false, paused: false, diff: 'easy', inputMode: 'write',
        isDuel: false, source: 'starred', sourceLabel: '',
        pool: [], queue: [], current: null,
        hp: 5, maxHp: 5, cleared: 0, total: 0, mistakes: 0,
        raf: null, lastTs: 0, activeWriters: [], cleanups: [],
        cdTimer: null,
      };

      const strokeCountCache = Object.create(null);
      async function getStrokeCountForWord(word) {
        if (!word) return 6;
        if (strokeCountCache[word]) return strokeCountCache[word];
        let total = 0;
        for (const ch of Array.from(word)) {
          if (window.HanziWriter && typeof window.HanziWriter.loadCharacterData === 'function') {
            try {
              const data = await window.HanziWriter.loadCharacterData(ch);
              total += (data && data.strokes ? data.strokes.length : 7);
            } catch (_) { total += 7; }
          } else { total += 7; }
        }
        strokeCountCache[word] = Math.max(2, total);
        return strokeCountCache[word];
      }

      function computeFallSpeed(strokes, diff, inputMode) {
        const base = diff === 'hard' ? 34 : diff === 'medium' ? 28 : 22;
        const modeScale = inputMode === 'write' ? 0.56 : 1.0;
        const strokeFactor = 1 / (1 + Math.max(0, strokes - 4) * 0.085);
        return Math.max(9.0, base * modeScale * strokeFactor);
      }

      function computeFallingReward(pct, diff) {
        const mult = diff === 'hard' ? 1.8 : diff === 'medium' ? 1.3 : 1.0;
        let base = 0, tierTxt = 'Khuyến khích';
        if (pct >= 80) { base = 45; tierTxt = 'Đỉnh cao (≥80%) · Dấu triện Thủ Hộ'; }
        else if (pct >= 60) { base = 30; tierTxt = 'Xuất sắc (60–79%)'; }
        else if (pct >= 40) { base = 20; tierTxt = 'Khá tốt (40–59%)'; }
        else if (pct >= 20) { base = 10; tierTxt = 'Ổn định (20–39%)'; }
        else { base = 3; tierTxt = 'Dưới 20% · Cố lên nhé'; }

        const runs = loadJson(FG_RUNS_KEY, { date: todayKey(), count: 0 });
        if (runs.date !== todayKey()) { runs.date = todayKey(); runs.count = 0; }
        const antiSpam = runs.count === 0 ? 1 : runs.count === 1 ? 0.5 : 0.25;
        runs.count += 1;
        saveJson(FG_RUNS_KEY, runs);

        const goldenMult = isGoldenHour() ? 1.5 : 1;
        const baseSc = Math.max(1, Math.round(base * mult * antiSpam));
        const sc = Math.max(1, Math.round(baseSc * goldenMult));
        return { sc, baseSc, tierTxt, antiSpam, goldenMult };
      }

      function setCornerBuddyHidden(hide) {
        const dock = document.getElementById('study-buddy-dock');
        if (dock) dock.style.visibility = hide ? 'hidden' : '';
      }

      function updateFgHud() {
        const hpEl = document.getElementById('fg-hp-hearts');
        const prEl = document.getElementById('fg-progress-label');
        const srEl = document.getElementById('fg-source-label');
        if (hpEl) hpEl.textContent = '♥'.repeat(Math.max(0, fgState.hp)) + '♡'.repeat(Math.max(0, fgState.maxHp - fgState.hp));
        if (prEl) prEl.textContent = `Đã hạ: ${fgState.cleared} / ${fgState.total}`;
        if (srEl) srEl.textContent = fgState.sourceLabel || `Ôn tập (${fgState.total} từ)`;
      }

      function clearCurrentFgWord() {
        fgState.cleanups.forEach((fn) => { try { fn(); } catch (_) {} });
        fgState.cleanups = [];
        fgState.activeWriters = [];
        if (fgState.current && fgState.current.el) fgState.current.el.remove();
        fgState.current = null;
        if (fgWriteBoxes) fgWriteBoxes.innerHTML = '';
      }

      // ============================================================
      // V60: FULL-BOX FREEHAND STROKE-ORDER & ANTI-WORM RECOGNIZER
      // Position-independent & scale-independent using HanziWriter character medians
      // ============================================================
      const fgCharDataCache = Object.create(null);

      async function getFgNormalizedMedians(ch) {
        if (fgCharDataCache[ch]) return fgCharDataCache[ch];
        if (!window.HanziWriter || typeof window.HanziWriter.loadCharacterData !== 'function') return null;
        try {
          const data = await window.HanziWriter.loadCharacterData(ch);
          if (!data || !Array.isArray(data.medians) || data.medians.length === 0) return null;
          let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
          const rawStrokes = data.medians.map((m) =>
            m.map(([x, y]) => {
              const sy = 900 - y;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;
              if (sy < minY) minY = sy;
              if (sy > maxY) maxY = sy;
              return { x, y: sy };
            })
          );
          const span = Math.max(maxX - minX, maxY - minY, 320);
          const cx = (minX + maxX) / 2;
          const cy = (minY + maxY) / 2;
          const norm = rawStrokes.map((pts) =>
            pts.map((p) => ({ x: (p.x - cx) / span, y: (p.y - cy) / span }))
          );
          fgCharDataCache[ch] = norm;
          return norm;
        } catch (_) {
          return null;
        }
      }

      function fgDist(a, b) {
        return Math.hypot(a.x - b.x, a.y - b.y);
      }

      function fgPathLen(pts) {
        let len = 0;
        for (let i = 1; i < pts.length; i++) len += fgDist(pts[i - 1], pts[i]);
        return len;
      }

      function fgResample(pts, k) {
        if (!pts || pts.length === 0) return [];
        if (pts.length === 1) return Array.from({ length: k }, () => ({ x: pts[0].x, y: pts[0].y }));
        const total = fgPathLen(pts);
        if (total < 1e-6) return Array.from({ length: k }, () => ({ x: pts[0].x, y: pts[0].y }));
        const step = total / (k - 1);
        const out = [{ x: pts[0].x, y: pts[0].y }];
        let acc = 0;
        let prev = pts[0];
        let i = 1;
        while (i < pts.length && out.length < k) {
          const d = fgDist(prev, pts[i]);
          if (acc + d >= step) {
            const t = (step - acc) / Math.max(d, 1e-6);
            const np = { x: prev.x + t * (pts[i].x - prev.x), y: prev.y + t * (pts[i].y - prev.y) };
            out.push(np);
            prev = np;
            acc = 0;
          } else {
            acc += d;
            prev = pts[i];
            i++;
          }
        }
        while (out.length < k) {
          const last = pts[pts.length - 1];
          out.push({ x: last.x, y: last.y });
        }
        return out;
      }

      function fgSmoothPts(pts, passes = 3) {
        if (!pts || pts.length < 4) return pts ? pts.slice() : [];
        let cur = pts.map((p) => ({ x: p.x, y: p.y }));
        const n = cur.length;
        for (let pass = 0; pass < passes; pass++) {
          const nxt = [cur[0]];
          for (let i = 1; i < n - 1; i++) {
            nxt.push({
              x: 0.25 * cur[i - 1].x + 0.5 * cur[i].x + 0.25 * cur[i + 1].x,
              y: 0.25 * cur[i - 1].y + 0.5 * cur[i].y + 0.25 * cur[i + 1].y,
            });
          }
          nxt.push(cur[n - 1]);
          cur = nxt;
        }
        return cur;
      }

      function fgTotalTurn(pts, m) {
        const r = m ? fgResample(pts, m) : pts;
        let turn = 0;
        for (let i = 1; i < r.length - 1; i++) {
          const v1x = r[i].x - r[i - 1].x, v1y = r[i].y - r[i - 1].y;
          const v2x = r[i + 1].x - r[i].x, v2y = r[i + 1].y - r[i].y;
          const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
          if (l1 < 1e-5 || l2 < 1e-5) continue;
          const c = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
          turn += Math.acos(c);
        }
        return turn;
      }

      function verifyFgFreehandStroke(userPts, tplPts, committedPairs, canvasH) {
        const rawLen = fgPathLen(userPts);
        const tLen = fgPathLen(tplPts);
        const isDot = tLen < 0.17;
        if (rawLen < (isDot ? 4 : 13)) return { ok: false, msg: 'Nét quá ngắn' };

        const K = 24;
        // 3-pass Gaussian smoothing removes mouse hand-tremor while keeping real worm waves intact
        const U = fgSmoothPts(fgResample(userPts, K), 3);
        const T = fgResample(tplPts, K);

        const uLen = fgPathLen(U);
        const uChord = fgDist(U[0], U[K - 1]);
        const tChord = fgDist(T[0], T[K - 1]);
        const uTort = uLen / Math.max(1, uChord);
        const tTort = tLen / Math.max(0.01, tChord);

        // 1. Overall start -> end direction (skipped for U-turn/loop strokes where chord is tiny)
        if (tChord > 0.11 && (tChord / Math.max(0.01, tLen)) > 0.42) {
          const uvx = U[K - 1].x - U[0].x, uvy = U[K - 1].y - U[0].y;
          const tvx = T[K - 1].x - T[0].x, tvy = T[K - 1].y - T[0].y;
          const ul = Math.hypot(uvx, uvy), tl = Math.hypot(tvx, tvy);
          if (ul < 1e-3) return { ok: false, msg: 'Nét chưa rõ hướng' };
          const overallCos = (uvx * tvx + uvy * tvy) / (ul * tl);
          if (overallCos < 0.28) return { ok: false, msg: 'Sai hướng hoặc thứ tự nét' };
        }

        // 2. Macro tangent correlation on smoothed stroke (stride 3 -> forgiving of mouse shake & messy writing)
        let cosSum = 0, badSeg = 0, segCnt = 0;
        for (let i = 0; i < K - 3; i++) {
          const uvx = U[i + 3].x - U[i].x, uvy = U[i + 3].y - U[i].y;
          const tvx = T[i + 3].x - T[i].x, tvy = T[i + 3].y - T[i].y;
          const ul = Math.hypot(uvx, uvy), tl = Math.hypot(tvx, tvy);
          if (ul < 1e-4 || tl < 1e-5) continue;
          const c = (uvx * tvx + uvy * tvy) / (ul * tl);
          cosSum += c;
          if (c < 0) badSeg++;
          segCnt++;
        }
        const avgCos = cosSum / Math.max(1, segCnt);
        if (avgCos < (isDot ? 0.20 : 0.44)) return { ok: false, msg: 'Nét vẽ chưa khớp mẫu' };
        if (!isDot && (badSeg / Math.max(1, segCnt)) > 0.42) return { ok: false, msg: 'Nét vẽ bị lệch hướng' };

        // 3. Anti-worm & missing-bend check on coarse smoothed path (dots exempt from turn check)
        if (!isDot) {
          if (tTort < 1.15 && uTort > 1.38) return { ok: false, msg: 'Nét hơi ngoằn ngoèo, viết dứt khoát hơn nhé' };
          if ((uTort / Math.max(1, tTort)) > 1.48) return { ok: false, msg: 'Nét hơi ngoằn ngoèo' };
          if (tTort >= 1.32 && uTort < 1.12) return { ok: false, msg: 'Nét này cần có góc gập/móc' };
          const uTurn = fgTotalTurn(U, 8);
          const tTurn = fgTotalTurn(T, 8);
          if ((uTurn - tTurn) > 2.05) return { ok: false, msg: 'Nét uốn lượn quá mức' };
        }

        // 4. Normalized shape RMSE on smoothed stroke (position- & scale-invariant)
        const normShape = (P) => {
          let mx = 0, my = 0;
          for (let i = 0; i < P.length; i++) { mx += P[i].x; my += P[i].y; }
          mx /= P.length; my /= P.length;
          let s2 = 0;
          for (let i = 0; i < P.length; i++) s2 += (P[i].x - mx) ** 2 + (P[i].y - my) ** 2;
          const rad = Math.max(Math.sqrt(s2 / P.length), 1e-4);
          return P.map((p) => ({ x: (p.x - mx) / rad, y: (p.y - my) / rad }));
        };
        const Un = normShape(U), Tn = normShape(T);
        let mse = 0;
        for (let i = 0; i < K; i++) mse += (Un[i].x - Tn[i].x) ** 2 + (Un[i].y - Tn[i].y) ** 2;
        const rmse = Math.sqrt(mse / K);
        if (rmse > (isDot ? 0.90 : 0.68)) return { ok: false, msg: 'Hình dáng nét chưa chuẩn' };

        // 5. Relative spatial placement & scale consistency against committed strokes
        if (committedPairs && committedPairs.length > 0) {
          let sumTx = 0, sumTy = 0, sumUx = 0, sumUy = 0, totalN = 0;
          committedPairs.forEach((pair) => {
            for (let i = 0; i < pair.tpl.length; i++) {
              sumTx += pair.tpl[i].x; sumTy += pair.tpl[i].y;
              sumUx += pair.usr[i].x; sumUy += pair.usr[i].y;
              totalN++;
            }
          });
          const mtX = sumTx / totalN, mtY = sumTy / totalN;
          const muX = sumUx / totalN, muY = sumUy / totalN;
          let varT = 0, dotUT = 0;
          committedPairs.forEach((pair) => {
            for (let i = 0; i < pair.tpl.length; i++) {
              const dtx = pair.tpl[i].x - mtX, dty = pair.tpl[i].y - mtY;
              const dux = pair.usr[i].x - muX, duy = pair.usr[i].y - muY;
              varT += dtx * dtx + dty * dty;
              dotUT += dux * dtx + duy * dty;
            }
          });

          if (varT > 0.022) {
            const scale = Math.max(32, Math.min((canvasH || 240) * 1.55, dotUT / varT));
            const tx = muX - scale * mtX;
            const ty = muY - scale * mtY;
            let posSum = 0;
            for (let i = 0; i < K; i++) {
              posSum += fgDist(U[i], { x: T[i].x * scale + tx, y: T[i].y * scale + ty });
            }
            const posErr = posSum / (K * scale);
            const maxPosErr = committedPairs.length === 1 ? 0.68 : 0.58;
            if (posErr > maxPosErr) return { ok: false, msg: 'Vị trí nét bị lệch so với các nét trước' };

            const predLen = tLen * scale;
            const minR = committedPairs.length === 1 ? 0.24 : 0.30;
            const maxR = committedPairs.length === 1 ? 3.00 : 2.75;
            if (uLen < predLen * minR || uLen > predLen * maxR) {
              return { ok: false, msg: 'Độ dài nét chưa cân đối với chữ đang viết' };
            }
          }
        }

        return { ok: true, U, T };
      }

      window.__moyunFgTestHooks = {
        getMedians: getFgNormalizedMedians,
        verify: verifyFgFreehandStroke,
        resample: fgResample,
      };

      async function mountFreehandWriters(ent) {
        if (!fgWriteBoxes) return;
        fgWriteBoxes.innerHTML = '';
        fgState.activeWriters = [];
        const chars = Array.from(ent.item.word || '').filter((c) => /[一-鿿]/.test(c));
        if (chars.length === 0) return;

        const hintEl = document.getElementById('fg-write-hint-txt');
        const fbEl = document.getElementById('fg-write-feedback');
        const clearBtn = document.getElementById('btn-fg-clear-char');

        const padWrap = document.createElement('div');
        padWrap.className = 'fg-freehand-pad';
        padWrap.innerHTML = `<canvas class="fg-freehand-canvas" aria-label="Khung viết tự do"></canvas>`;
        fgWriteBoxes.appendChild(padWrap);
        const canvasEl = padWrap.querySelector('.fg-freehand-canvas');

        let charIdx = 0;
        let strokeIdx = 0;
        let curMedians = null;
        let completedCharsStrokes = [];
        let committedStrokes = [];
        let committedPairs = [];
        let activePts = null;
        let activePid = null;
        let errFlash = null;
        let errTimer = null;
        let successFlash = false;
        let fbTimer = null;

        const showFb = (txt, isErr) => {
          if (!fbEl) return;
          fbEl.textContent = txt || '';
          fbEl.classList.toggle('err', Boolean(isErr));
          if (fbTimer) clearTimeout(fbTimer);
          if (txt) fbTimer = setTimeout(() => { if (fbEl) fbEl.textContent = ''; }, 1350);
        };

        const updatePrompt = () => {
          if (!hintEl) return;
          const totalS = curMedians ? curMedians.length : '?';
          hintEl.textContent = chars.length > 1
            ? `Vẽ tự do trong khung · Chữ ${charIdx + 1}/${chars.length} · Nét ${Math.min(strokeIdx + 1, totalS)}/${totalS}`
            : `Vẽ tự do trong khung · Nét ${Math.min(strokeIdx + 1, totalS)}/${totalS}`;
        };

        let cW = 600, cH = 240;
        const resizeCanvas = () => {
          const r = padWrap.getBoundingClientRect();
          cW = Math.max(240, Math.round(r.width || 600));
          cH = Math.max(180, Math.round(r.height || 240));
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          canvasEl.width = Math.round(cW * dpr);
          canvasEl.height = Math.round(cH * dpr);
          const ctx = canvasEl.getContext('2d');
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          redraw();
        };

        const drawStrokePath = (ctx, pts, col, width, useInkFx = false) => {
          if (!pts || pts.length === 0) return;
          ctx.save();
          const fxPaint = useInkFx && typeof window.__moyunGetInkPaint === 'function'
            ? window.__moyunGetInkPaint(ctx, cW, cH, window.__moyunInkId)
            : null;
          ctx.strokeStyle = fxPaint ? fxPaint.fill : col;
          ctx.fillStyle = fxPaint ? fxPaint.fill : col;
          if (window.__moyunBrushStyle === 'kaishu') {
            const baseR = Math.max(3.4, Math.min(4.6, width * 0.88));
            if (pts.length === 1) {
              ctx.beginPath();
              ctx.ellipse(pts[0].x, pts[0].y, baseR * 1.25, baseR * 0.7, -0.68, 0, Math.PI * 2);
              ctx.fill();
            } else {
              let prevR = baseR * 1.15;
              for (let i = 1; i < pts.length; i++) {
                const a = pts[i - 1];
                const b = pts[i];
                const dist = Math.hypot(b.x - a.x, b.y - a.y);
                const frac = i / (pts.length - 1);
                let targetR = baseR * (1.28 - Math.min(0.75, dist / 22));
                if (frac > 0.82) targetR *= Math.max(0.18, 1 - (frac - 0.82) / 0.18);
                const steps = Math.max(2, Math.ceil(dist / 1.1));
                for (let s = 1; s <= steps; s++) {
                  const t = s / steps;
                  const x = a.x + (b.x - a.x) * t;
                  const y = a.y + (b.y - a.y) * t;
                  const r = prevR + (targetR - prevR) * t;
                  ctx.beginPath();
                  ctx.ellipse(x, y, Math.max(0.5, r * 1.22), Math.max(0.35, r * 0.68), -0.68, 0, Math.PI * 2);
                  ctx.fill();
                }
                prevR = targetR;
              }
            }
            ctx.restore();
            return;
          }
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.lineWidth = width;
          if (pts.length === 1) {
            ctx.beginPath(); ctx.arc(pts[0].x, pts[0].y, width * 0.5, 0, Math.PI * 2); ctx.fill();
          } else {
            ctx.beginPath();
            ctx.moveTo(pts[0].x, pts[0].y);
            for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
            ctx.stroke();
          }
          ctx.restore();
        };

        const redraw = () => {
          const ctx = canvasEl.getContext('2d');
          ctx.clearRect(0, 0, cW, cH);
          const strokeW = Math.max(3.8, Math.min(5.2, cH * 0.019));
          completedCharsStrokes.forEach((charStrokes) => {
            charStrokes.forEach((s) => drawStrokePath(ctx, s, 'rgba(27, 122, 82, 0.78)', strokeW));
          });
          const equippedInk = (getComputedStyle(document.documentElement).getPropertyValue('--moyun-ink-color') || '').trim() || '#1a1714'; const mainCol = successFlash ? '#1b7a52' : equippedInk;
          committedStrokes.forEach((s) => drawStrokePath(ctx, s, mainCol, strokeW, !successFlash));
          if (activePts) drawStrokePath(ctx, activePts, equippedInk, strokeW, true);
          if (errFlash) drawStrokePath(ctx, errFlash, '#cf3d2e', strokeW);
        };

        const loadChar = async (idx) => {
          if (!fgState.running || !fgState.current || fgState.current !== ent) return;
          if (idx >= chars.length) {
            resolveCurrentFgWord(true);
            return;
          }
          charIdx = idx;
          strokeIdx = 0;
          committedStrokes = [];
          committedPairs = [];
          activePts = null;
          errFlash = null;
          successFlash = false;
          curMedians = await getFgNormalizedMedians(chars[charIdx]);
          if (!fgState.running || !fgState.current || fgState.current !== ent) return;
          if (!curMedians || curMedians.length === 0) {
            loadChar(charIdx + 1);
            return;
          }
          updatePrompt();
          redraw();
        };

        const ptOf = (e) => {
          const r = padWrap.getBoundingClientRect();
          return { x: e.clientX - r.left, y: e.clientY - r.top };
        };

        const onDown = (e) => {
          if (!fgState.running || fgState.paused || successFlash || !curMedians) return;
          if (activePid !== null) return;
          e.preventDefault();
          activePid = e.pointerId;
          try { padWrap.setPointerCapture(e.pointerId); } catch (_) {}
          activePts = [ptOf(e)];
          redraw();
        };

        const onMove = (e) => {
          if (e.pointerId !== activePid || !activePts) return;
          const p = ptOf(e);
          const last = activePts[activePts.length - 1];
          if (fgDist(last, p) >= 1.8) {
            activePts.push(p);
            redraw();
          }
        };

        const onUp = (e) => {
          if (e.pointerId !== activePid) return;
          const pts = activePts;
          activePts = null;
          activePid = null;
          if (!pts || pts.length < 2 || !curMedians || !fgState.running || fgState.current !== ent) {
            redraw();
            return;
          }

          const tplPts = curMedians[strokeIdx];
          const res = verifyFgFreehandStroke(pts, tplPts, committedPairs, cH);
          if (res.ok) {
            committedStrokes.push(pts);
            committedPairs.push({ tpl: res.T, usr: res.U });
            strokeIdx += 1;
            if (typeof window.__moyunSpawnBurst === 'function') {
              window.__moyunSpawnBurst(undefined, e && typeof e.clientX === 'number' ? e.clientX : undefined, e && typeof e.clientY === 'number' ? e.clientY : undefined);
            }
            showFb('', false);
            if (strokeIdx >= curMedians.length) {
              successFlash = true;
              redraw();
              if (typeof SoundFX !== 'undefined' && SoundFX.playCharComplete) SoundFX.playCharComplete();
              const finishedStrokes = committedStrokes.slice();
              setTimeout(() => {
                if (fgState.running && fgState.current === ent) {
                  completedCharsStrokes.push(finishedStrokes);
                  loadChar(charIdx + 1);
                }
              }, 210);
            } else {
              updatePrompt();
              redraw();
            }
          } else {
            errFlash = pts;
            redraw();
            if (errTimer) clearTimeout(errTimer);
            errTimer = setTimeout(() => { errFlash = null; redraw(); }, 280);
            padWrap.classList.remove('shake');
            void padWrap.offsetWidth;
            padWrap.classList.add('shake');
            showFb(res.msg || 'Chưa đúng nét', true);
            if (typeof SoundFX !== 'undefined' && SoundFX.playMistake) SoundFX.playMistake();
          }
        };

        const onClearChar = () => {
          if (!fgState.running || fgState.current !== ent || successFlash) return;
          strokeIdx = 0;
          committedStrokes = [];
          committedPairs = [];
          activePts = null;
          errFlash = null;
          showFb('Đã xóa nét, viết lại nhé', false);
          updatePrompt();
          redraw();
        };

        padWrap.addEventListener('pointerdown', onDown);
        padWrap.addEventListener('pointermove', onMove);
        padWrap.addEventListener('pointerup', onUp);
        padWrap.addEventListener('pointercancel', onUp);
        window.addEventListener('resize', resizeCanvas);
        if (clearBtn) clearBtn.addEventListener('click', onClearChar);

        fgState.cleanups.push(() => {
          padWrap.removeEventListener('pointerdown', onDown);
          padWrap.removeEventListener('pointermove', onMove);
          padWrap.removeEventListener('pointerup', onUp);
          padWrap.removeEventListener('pointercancel', onUp);
          window.removeEventListener('resize', resizeCanvas);
          if (clearBtn) clearBtn.removeEventListener('click', onClearChar);
          if (errTimer) clearTimeout(errTimer);
          if (fbTimer) clearTimeout(fbTimer);
        });

        resizeCanvas();
        await loadChar(0);
      }

      async function spawnSingleFallingWord() {
        if (!fgState.running || fgState.current || fgState.queue.length === 0 || !fgSky) return;
        const item = fgState.queue.shift();
        const strokes = await getStrokeCountForWord(item.word);
        if (!fgState.running) return;
        const speed = computeFallSpeed(strokes, fgState.diff, fgState.inputMode);
        const el = document.createElement('div');
        el.className = 'fg-word-chip locked';
        el.style.left = '50%';
        el.style.top = '-10px';
        const showHz = fgState.diff === 'easy';
        const showPy = fgState.diff === 'easy' || fgState.diff === 'medium';
        el.innerHTML =
          (showHz ? `<div class="fg-chip-hz">${esc(item.word)}</div>` : '') +
          (showPy && item.pinyin ? `<div class="fg-chip-py">${esc(item.pinyin)}</div>` : '') +
          `<div class="fg-chip-vi">${esc(item.vi || item.word)}</div>`;
        const ent = { item, strokes, speed, y: -10, el };
        fgSky.appendChild(el);
        fgState.current = ent;
        if (fgState.inputMode === 'write') mountFreehandWriters(ent);
      }

      function spawnFgClearBurst(xPx, yPx) {
        if (!fgSky) return;
        const colors = ['#1b7a52', '#5B5FC7', '#e6a825', '#cf3d2e'];
        for (let i = 0; i < 14; i++) {
          const dot = document.createElement('span');
          dot.className = 'fg-clear-burst-dot';
          const ang = (Math.PI * 2 * i) / 14 + (Math.random() - 0.5) * 0.35;
          const dist = 28 + Math.random() * 44;
          dot.style.left = `${xPx}px`;
          dot.style.top = `${yPx}px`;
          dot.style.background = colors[i % colors.length];
          dot.style.setProperty('--dx', `${(Math.cos(ang) * dist).toFixed(1)}px`);
          dot.style.setProperty('--dy', `${(Math.sin(ang) * dist).toFixed(1)}px`);
          fgSky.appendChild(dot);
          setTimeout(() => dot.remove(), 540);
        }
        const stamp = document.createElement('span');
        stamp.className = 'fg-clear-stamp';
        stamp.textContent = '准!';
        stamp.style.left = `${xPx}px`;
        stamp.style.top = `${yPx}px`;
        fgSky.appendChild(stamp);
        setTimeout(() => stamp.remove(), 500);
      }

      function resolveCurrentFgWord(scored) {
        if (!fgState.current || fgState.current.resolving) return;
        const ent = fgState.current;
        ent.resolving = true;

        if (scored) {
          fgState.cleared += 1;
          if (fgState.isDuel && typeof DuelEngine !== 'undefined' && DuelEngine.recordWordDone) {
            const acc = Math.round((fgState.cleared / Math.max(1, fgState.cleared + fgState.mistakes)) * 100);
            DuelEngine.recordWordDone(fgState.cleared, fgState.mistakes, acc);
          }
          if (typeof SoundFX !== 'undefined' && SoundFX.playWordSuccess) SoundFX.playWordSuccess();
          const cx = fgSky ? fgSky.clientWidth * 0.5 : 220;
          const cy = Math.max(36, ent.y + 26);
          spawnFgClearBurst(cx, cy);
          if (ent.el) ent.el.classList.add('fg-clearing');
          updateFgHud();
          setTimeout(() => {
            if (fgState.current === ent) clearCurrentFgWord();
            if (!fgState.running) return;
            if (fgState.hp <= 0 || fgState.queue.length === 0) finishFallingGame();
            else spawnSingleFallingWord();
          }, 340);
          return;
        }

        clearCurrentFgWord();
        fgState.hp = Math.max(0, fgState.hp - 1);
        fgState.mistakes += 1;
        if (fgState.isDuel && typeof DuelEngine !== 'undefined' && DuelEngine.recordMistake) {
          const acc = Math.round((fgState.cleared / Math.max(1, fgState.cleared + fgState.mistakes)) * 100);
          DuelEngine.recordMistake(fgState.mistakes, acc);
        }
        const floor = document.getElementById('fg-mascot-floor');
        const mouth = document.getElementById('fg-mascot-mouth');
        if (mouth) mouth.setAttribute('d', 'M28 45 Q32 40 36 45');
        if (floor) {
          floor.classList.remove('hurt');
          void floor.offsetWidth;
          floor.classList.add('hurt');
          clearTimeout(floor._hurtTimer);
          floor._hurtTimer = setTimeout(() => {
            floor.classList.remove('hurt');
            if (mouth) mouth.setAttribute('d', 'M28 42 Q32 46 36 42');
          }, 420);
        }
        if (typeof SoundFX !== 'undefined' && SoundFX.playMistake) SoundFX.playMistake();
        updateFgHud();
        if (fgState.hp <= 0 || fgState.queue.length === 0) {
          finishFallingGame();
        } else {
          spawnSingleFallingWord();
        }
      }

      function finishFallingGame() {
        fgState.running = false;
        if (fgState.raf) { cancelAnimationFrame(fgState.raf); fgState.raf = null; }
        clearCurrentFgWord();
        const pct = fgState.total > 0 ? Math.round((fgState.cleared / fgState.total) * 100) : 0;
        if (fgState.isDuel) {
          const acc = Math.round((fgState.cleared / Math.max(1, fgState.cleared + fgState.mistakes)) * 100);
          if (typeof DuelEngine !== 'undefined' && DuelEngine.recordMatchFinished) {
            DuelEngine.recordMatchFinished(fgState.cleared, fgState.mistakes, acc);
          }
          if (fgResultBox) {
            fgResultBox.classList.remove('hidden');
            fgResultBox.innerHTML =
              `<div style="font-size:1.1rem;font-weight:700;color:var(--ink-deep);">⚔️ Đã hoàn thành lượt đấu 1v1!</div>` +
              `<div style="font-size:0.9rem;">Đã hạ: <strong>${fgState.cleared}/${fgState.total} (${pct}%)</strong> · Không cộng SC trong phòng đấu</div>`;
          }
          return;
        }
        const rew = computeFallingReward(pct, fgState.diff);
        awardSc(rew.baseSc);
        trackQuest('fgPlayed', 1);
        if (fgResultBox) {
          fgResultBox.classList.remove('hidden');
          fgResultBox.innerHTML =
            `<div style="font-size:1.15rem;font-weight:700;color:var(--ink-deep);">${fgState.hp > 0 ? '🎉 Bảo vệ linh vật thành công!' : '💔 Linh vật đã kiệt sức!'}</div>` +
            `<div style="font-size:0.94rem;">Hoàn thành: <strong>${fgState.cleared}/${fgState.total} (${pct}%)</strong> · ${esc(rew.tierTxt)}</div>` +
            `<div style="font-size:1.06rem;font-weight:700;color:#a93226;">+${rew.sc} SC ${rew.goldenMult > 1 ? '(Giờ vàng ×1.5)' : ''} ${rew.antiSpam < 1 ? '· Lượt chơi lại trong ngày' : ''}</div>`;
        }
      }

      function fgTick(now) {
        if (!fgState.running) return;
        const dt = Math.min(0.06, Math.max(0.004, (now - fgState.lastTs) / 1000));
        fgState.lastTs = now;
        if (!fgState.paused && fgState.current && !fgState.current.resolving) {
          const skyH = fgSky ? fgSky.clientHeight : 280;
          const chipH = (fgState.current.el && fgState.current.el.offsetHeight) || 96;
          const floorEl = document.getElementById('fg-mascot-floor');
          const mascotH = floorEl ? floorEl.offsetHeight + 8 : 72;
          const maxY = Math.max(24, skyH - chipH - mascotH);
          fgState.current.y += fgState.current.speed * dt;
          fgState.current.el.style.top = `${fgState.current.y.toFixed(1)}px`;
          if (fgState.current.y >= maxY) {
            resolveCurrentFgWord(false);
          }
        }
        if (fgState.running) fgState.raf = requestAnimationFrame(fgTick);
      }

      function clearFgCountdown() {
        if (fgState.cdTimer) { clearTimeout(fgState.cdTimer); fgState.cdTimer = null; }
        const ov = document.getElementById('fg-countdown-overlay');
        if (ov) ov.classList.add('hidden');
      }

      function startFallingRun() {
        clearFgCountdown();
        if (fgState.raf) cancelAnimationFrame(fgState.raf);
        clearCurrentFgWord();
        if (fgResultBox) fgResultBox.classList.add('hidden');
        fgState.queue = fgState.pool.slice().sort(() => Math.random() - 0.5);
        fgState.total = fgState.queue.length;
        fgState.cleared = 0;
        fgState.hp = fgState.maxHp;
        fgState.paused = false;
        fgState.running = false;
        if (fgTypeRow) fgTypeRow.classList.toggle('hidden', fgState.inputMode !== 'type');
        if (fgWriteDeck) fgWriteDeck.classList.toggle('hidden', fgState.inputMode !== 'write');
        updateFgHud();
        if (fgState.total === 0) return;

        const ov = document.getElementById('fg-countdown-overlay');
        const numEl = document.getElementById('fg-countdown-num');
        const steps = ['3', '2', '1', '开始!'];
        let stepIdx = 0;

        const runStep = () => {
          if (stepIdx >= steps.length) {
            clearFgCountdown();
            fgState.running = true;
            fgState.lastTs = performance.now();
            spawnSingleFallingWord();
            fgState.raf = requestAnimationFrame(fgTick);
            if (fgState.inputMode === 'type' && fgTypeInput) { fgTypeInput.value = ''; fgTypeInput.focus(); }
            return;
          }
          if (ov && numEl) {
            ov.classList.remove('hidden');
            numEl.textContent = steps[stepIdx];
            numEl.style.animation = 'none';
            void numEl.offsetWidth;
            numEl.style.animation = '';
          }
          stepIdx += 1;
          fgState.cdTimer = setTimeout(runStep, stepIdx === steps.length ? 480 : 760);
        };
        runStep();
      }

      function setFgModeLocked(locked) {
        ['fg-diff-seg', 'fg-input-seg'].forEach((id) => {
          const el = document.getElementById(id);
          if (!el) return;
          el.classList.toggle('fg-seg-locked', Boolean(locked));
          el.querySelectorAll('button').forEach((btn) => { btn.disabled = Boolean(locked); });
        });
      }

      function syncFgModeButtons() {
        document.querySelectorAll('#fg-diff-seg .fg-seg-btn, #fg-pre-diff .fg-choice-btn').forEach((x) => x.classList.toggle('active', x.dataset.diff === fgState.diff));
        document.querySelectorAll('#fg-input-seg .fg-seg-btn, #fg-pre-input .fg-choice-btn').forEach((x) => x.classList.toggle('active', x.dataset.in === fgState.inputMode));
      }

      function showFgScreenShell() {
        setCornerBuddyHidden(true);
        ['screen-setup', 'screen-map', 'screen-practice', 'screen-typing'].forEach((id) => {
          document.getElementById(id)?.classList.add('hidden');
        });
        if (fgScreen) {
          fgScreen.classList.remove('hidden', 'fg-entering');
          void fgScreen.offsetWidth;
          fgScreen.classList.add('fg-entering');
        }
        window.scrollTo({ top: 0, behavior: 'auto' });
      }

      function openFallingGame(words, opts = {}) {
        const source = opts.source === 'roadmap' ? 'roadmap' : 'starred';
        const minWords = typeof opts.minWords === 'number' ? opts.minWords : (source === 'roadmap' ? 1 : 11);
        const clean = (words || []).map((w) => ({
          word: String(w.word || '').trim(),
          pinyin: String(w.pinyin || '').trim(),
          vi: String(w.vi || '').trim(),
        })).filter((w) => w.word);
        if (clean.length < minWords) {
          const msg = source === 'starred'
            ? `Mục Ôn tập cần chọn trên 10 từ (từ 11 từ trở lên) để chơi Game rơi chữ (đã chọn ${clean.length} từ).`
            : `Ải này chưa đủ từ để chơi Game rơi chữ.`;
          alert(msg);
          return;
        }
        fgState.isDuel = false;
        fgState.source = source;
        fgState.sourceLabel = opts.sourceLabel || (source === 'roadmap' ? `Lộ trình · Full ải (${clean.length} từ)` : `Ôn tập (${clean.length} từ đã chọn)`);
        fgState.pool = clean;
        fgState.mistakes = 0;
        clearFgCountdown();
        if (fgState.raf) { cancelAnimationFrame(fgState.raf); fgState.raf = null; }
        clearCurrentFgWord();
        document.getElementById('fg-diff-seg')?.classList.remove('hidden');
        document.getElementById('fg-input-seg')?.classList.remove('hidden');
        document.getElementById('btn-fg-restart')?.classList.remove('hidden');
        document.getElementById('btn-fg-pause')?.classList.remove('hidden');
        document.getElementById('fg-pregame-card')?.classList.remove('hidden');
        document.getElementById('fg-play-wrap')?.classList.add('hidden');
        const backBtn = document.getElementById('btn-fg-back');
        if (backBtn) {
          const zh = backBtn.querySelector('.zh-main');
          const vi = backBtn.querySelector('.vi-sub');
          if (zh) zh.textContent = source === 'roadmap' ? '返回修习' : '返回温故';
          if (vi) vi.textContent = source === 'roadmap' ? 'Về Lộ trình' : 'Về Ôn tập';
        }
        const subEl = document.getElementById('fg-pregame-sub');
        if (subEl) {
          subEl.textContent = source === 'roadmap'
            ? `${fgState.sourceLabel} · Chơi toàn bộ ải · Chọn mức độ trước khi bắt đầu`
            : `Đã chọn ${clean.length} từ từ mục Ôn tập · Hãy chọn mức độ trước khi bắt đầu`;
        }
        setFgModeLocked(false);
        syncFgModeButtons();
        showFgScreenShell();
      }

      function openFallingDuel(words, opts = {}) {
        const clean = (words || []).map((w) => ({
          word: String(w.word || '').trim(),
          pinyin: String(w.pinyin || '').trim(),
          vi: String(w.vi || '').trim(),
        })).filter((w) => w.word);
        if (clean.length === 0) return;
        fgState.isDuel = true;
        fgState.diff = opts.diff || 'easy';
        fgState.inputMode = opts.inputMode || 'write';
        fgState.pool = clean;
        fgState.mistakes = 0;
        document.getElementById('fg-diff-seg')?.classList.add('hidden');
        document.getElementById('fg-input-seg')?.classList.add('hidden');
        document.getElementById('btn-fg-restart')?.classList.add('hidden');
        document.getElementById('btn-fg-pause')?.classList.add('hidden');
        document.getElementById('fg-pregame-card')?.classList.add('hidden');
        document.getElementById('fg-play-wrap')?.classList.remove('hidden');
        syncFgModeButtons();
        showFgScreenShell();
        clearFgCountdown();
        if (fgState.raf) cancelAnimationFrame(fgState.raf);
        clearCurrentFgWord();
        if (fgResultBox) fgResultBox.classList.add('hidden');
        fgState.queue = fgState.pool.slice();
        fgState.total = fgState.queue.length;
        fgState.cleared = 0;
        fgState.hp = fgState.maxHp;
        fgState.paused = false;
        fgState.running = true;
        if (fgTypeRow) fgTypeRow.classList.toggle('hidden', fgState.inputMode !== 'type');
        if (fgWriteDeck) fgWriteDeck.classList.toggle('hidden', fgState.inputMode !== 'write');
        updateFgHud();
        fgState.lastTs = performance.now();
        spawnSingleFallingWord();
        fgState.raf = requestAnimationFrame(fgTick);
        if (fgState.inputMode === 'type' && fgTypeInput) { fgTypeInput.value = ''; fgTypeInput.focus(); }
      }

      function closeFallingGame() {
        clearFgCountdown();
        fgState.running = false;
        if (fgState.raf) { cancelAnimationFrame(fgState.raf); fgState.raf = null; }
        clearCurrentFgWord();
        setCornerBuddyHidden(false);
        if (fgScreen) fgScreen.classList.add('hidden');
        if (setupScreen) setupScreen.classList.remove('hidden');
        if (fgState.isDuel && typeof DuelEngine !== 'undefined' && DuelEngine.isActive && DuelEngine.isActive()) {
          fgState.isDuel = false;
          DuelEngine.leaveRoom(false);
        }
        fgState.isDuel = false;
      }

      document.querySelectorAll('#fg-pre-diff .fg-choice-btn').forEach((b) => {
        b.addEventListener('click', () => {
          fgState.diff = b.dataset.diff || 'easy';
          syncFgModeButtons();
        });
      });
      document.querySelectorAll('#fg-pre-input .fg-choice-btn').forEach((b) => {
        b.addEventListener('click', () => {
          fgState.inputMode = b.dataset.in || 'write';
          syncFgModeButtons();
        });
      });
      document.getElementById('btn-fg-pregame-start')?.addEventListener('click', () => {
        document.getElementById('fg-pregame-card')?.classList.add('hidden');
        document.getElementById('fg-play-wrap')?.classList.remove('hidden');
        setFgModeLocked(true);
        window.scrollTo(0, 0);
        requestAnimationFrame(() => {
          window.scrollTo(0, 0);
          startFallingRun();
          requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
        });
      });

      function normPy(s) {
        return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, '');
      }

      function submitFgType() {
        if (!fgState.running || !fgState.current || !fgTypeInput) return;
        const val = fgTypeInput.value.trim();
        if (!val) return;
        const a = fgState.current;
        if (a.item.word === val || (a.item.pinyin && normPy(a.item.pinyin) === normPy(val))) {
          fgTypeInput.value = '';
          resolveCurrentFgWord(true);
        } else if (typeof SoundFX !== 'undefined' && SoundFX.playMistake) {
          SoundFX.playMistake();
        }
      }

      const starredGridEl = document.getElementById('starred-grid');
      const updateStarredPickUi = () => {
        const countEl = document.getElementById('starred-fg-pick-count');
        if (!countEl) return;
        const pickedN = document.querySelectorAll('#starred-grid .starred-card.fg-picked').length;
        countEl.innerHTML = pickedN > 10
          ? `Đã chọn <strong>${pickedN}</strong> từ · Đủ điều kiện chơi Game rơi chữ!`
          : `Chạm vào thẻ từ để chọn chơi Game rơi chữ (cần chọn &gt; 10 từ · đã chọn <strong>${pickedN}</strong>)`;
        countEl.classList.toggle('is-ready', pickedN > 10);
      };

      if (starredGridEl) {
        starredGridEl.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          const card = e.target.closest('.starred-card');
          if (!card) return;
          card.classList.toggle('fg-picked');
          updateStarredPickUi();
        });
      }

      document.getElementById('btn-starred-pick-all')?.addEventListener('click', () => {
        document.querySelectorAll('#starred-grid .starred-card').forEach((c) => c.classList.add('fg-picked'));
        updateStarredPickUi();
      });

      document.getElementById('btn-starred-pick-clear')?.addEventListener('click', () => {
        document.querySelectorAll('#starred-grid .starred-card.fg-picked').forEach((c) => c.classList.remove('fg-picked'));
        updateStarredPickUi();
      });

      document.getElementById('btn-starred-falling-game')?.addEventListener('click', () => {
        const pickedCards = Array.from(document.querySelectorAll('#starred-grid .starred-card.fg-picked'));
        if (pickedCards.length <= 10) {
          alert(`Mục Ôn tập phải chọn trên 10 từ (từ 11 từ trở lên) để chơi Game rơi chữ! Hiện bạn mới chọn ${pickedCards.length} từ.`);
          return;
        }
        const words = pickedCards.map((c) => ({
          word: (c.querySelector('.starred-char')?.textContent || '').trim(),
          pinyin: (c.querySelector('.starred-pinyin')?.textContent || '').trim(),
          vi: (c.querySelector('.starred-meaning')?.textContent || '').trim(),
        })).filter((x) => x.word);
        openFallingGame(words, { source: 'starred', minWords: 11 });
      });

      document.getElementById('btn-fg-back')?.addEventListener('click', closeFallingGame);
      document.getElementById('btn-fg-restart')?.addEventListener('click', () => {
        if (fgState.isDuel) return;
        clearFgCountdown();
        fgState.running = false;
        if (fgState.raf) { cancelAnimationFrame(fgState.raf); fgState.raf = null; }
        clearCurrentFgWord();
        setFgModeLocked(false);
        document.getElementById('fg-pregame-card')?.classList.remove('hidden');
        document.getElementById('fg-play-wrap')?.classList.add('hidden');
        syncFgModeButtons();
      });
      document.getElementById('btn-fg-pause')?.addEventListener('click', (e) => {
        fgState.paused = !fgState.paused;
        e.currentTarget.textContent = fgState.paused ? 'Tiếp tục' : 'Tạm dừng';
      });
      document.getElementById('btn-fg-type-submit')?.addEventListener('click', submitFgType);
      fgTypeInput?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitFgType(); } });

      document.querySelectorAll('#fg-diff-seg .fg-seg-btn').forEach((b) => {
        b.addEventListener('click', () => {
          if (fgState.running || fgState.isDuel) return;
          fgState.diff = b.dataset.diff;
          syncFgModeButtons();
        });
      });
      document.querySelectorAll('#fg-input-seg .fg-seg-btn').forEach((b) => {
        b.addEventListener('click', () => {
          if (fgState.running || fgState.isDuel) return;
          fgState.inputMode = b.dataset.in;
          syncFgModeButtons();
        });
      });

      const labModal = document.getElementById('hsk-lab-modal');
      const dqModal = document.getElementById('daily-quests-modal');

      document.getElementById('btn-open-hsk-lab')?.addEventListener('click', () => {
        if (!labModal) return;
        labModal.classList.add('open');
        labModal.setAttribute('aria-hidden', 'false');
        loadNextPair();
        loadNextForge();
      });
      const closeLab = () => {
        stopPairTimer();
        if (labModal) { labModal.classList.remove('open'); labModal.setAttribute('aria-hidden', 'true'); }
      };
      document.getElementById('btn-hsk-lab-close')?.addEventListener('click', closeLab);
      labModal?.addEventListener('click', (e) => { if (e.target === labModal) closeLab(); });
      document.getElementById('btn-lab-pair-next')?.addEventListener('click', loadNextPair);
      document.getElementById('btn-lab-forge-next')?.addEventListener('click', loadNextForge);
      const CONFUSION_DICT_GROUPS = [
        [{ c: '己', p: 'jǐ', v: 'bản thân (自己)' }, { c: '已', p: 'yǐ', v: 'đã (已经)' }, { c: '巳', p: 'sì', v: 'chi Tỵ (giờ Tỵ)' }],
        [{ c: '买', p: 'mǎi', v: 'mua' }, { c: '卖', p: 'mài', v: 'bán (thêm 十 ở trên)' }],
        [{ c: '天', p: 'tiān', v: 'trời / ngày' }, { c: '夫', p: 'fū', v: 'chồng / người làm công (nét phẩy xuyên lên)' }],
        [{ c: '住', p: 'zhù', v: 'sống, cư trú (bộ Nhân 亻)' }, { c: '往', p: 'wǎng', v: 'hướng về, đi tới (bộ Xích 彳)' }],
        [{ c: '人', p: 'rén', v: 'người' }, { c: '入', p: 'rù', v: 'vào (nhập)' }, { c: '八', p: 'bā', v: 'số tám' }],
        [{ c: '大', p: 'dà', v: 'to, lớn' }, { c: '太', p: 'tài', v: 'quá, rất (chấm dưới)' }, { c: '犬', p: 'quǎn', v: 'chó (chấm trên phải)' }],
        [{ c: '日', p: 'rì', v: 'mặt trời, ngày' }, { c: '曰', p: 'yuē', v: 'nói rằng (bè ngang)' }, { c: '目', p: 'mù', v: 'mắt (2 nét ngang giữa)' }],
        [{ c: '未', p: 'wèi', v: 'chưa (nét trên ngắn)' }, { c: '末', p: 'mò', v: 'cuối cùng (nét trên dài)' }],
        [{ c: '土', p: 'tǔ', v: 'đất (nét dưới dài)' }, { c: '士', p: 'shì', v: 'kẻ sĩ (nét trên dài)' }],
        [{ c: '午', p: 'wǔ', v: 'buổi trưa (không xuyên lên)' }, { c: '牛', p: 'niú', v: 'con bò (xuyên lên trên)' }],
        [{ c: '干', p: 'gān / gàn', v: 'khô / làm (nét trên ngang)' }, { c: '千', p: 'qiān', v: 'một nghìn (nét trên phẩy)' }],
        [{ c: '刀', p: 'dāo', v: 'con dao' }, { c: '力', p: 'lì', v: 'sức lực (nét phẩy xuyên lên)' }],
        [{ c: '问', p: 'wèn', v: 'hỏi (bộ Khẩu 口 trong cửa)' }, { c: '间', p: 'jiān', v: 'khoảng, gian phòng (bộ Nhật 日 trong cửa)' }],
        [{ c: '晴', p: 'qíng', v: 'trời nắng (bộ Nhật 日)' }, { c: '睛', p: 'jīng', v: 'tròng mắt (bộ Mục 目)' }],
        [{ c: '喝', p: 'hē', v: 'uống (bộ Khẩu 口)' }, { c: '渴', p: 'kě', v: 'khát nước (bộ Thủy 氵)' }],
        [{ c: '在', p: 'zài', v: 'ở tại / đang' }, { c: '再', p: 'zài', v: 'lại, lần nữa' }],
        [{ c: '做', p: 'zuò', v: 'làm (việc cụ thể: 做饭)' }, { c: '作', p: 'zuò', v: 'tác phẩm, bài tập (作业, 工作)' }],
      ];

      function renderConfusionDict(qStr = '') {
        const listEl = document.getElementById('lab-dict-list');
        if (!listEl) return;
        const q = String(qStr || '').trim().toLowerCase();
        const filtered = !q
          ? CONFUSION_DICT_GROUPS
          : CONFUSION_DICT_GROUPS.filter((grp) =>
              grp.some((x) => x.c.includes(q) || x.p.toLowerCase().includes(q) || x.v.toLowerCase().includes(q))
            );
        if (filtered.length === 0) {
          listEl.innerHTML = '<div style="text-align:center;font-size:0.84rem;color:var(--ink-muted);padding:18px;">Không tìm thấy cặp chữ phù hợp.</div>';
          return;
        }
        listEl.innerHTML = filtered.map((grp) =>
          `<div class="lab-dict-group">` +
            grp.map((x) =>
              `<div class="lab-dict-row">` +
                `<span class="lab-dict-hz">${esc(x.c)}</span>` +
                `<span class="lab-dict-py">${esc(x.p)}</span>` +
                `<span class="lab-dict-vi">${esc(x.v)}</span>` +
              `</div>`
            ).join('') +
          `</div>`
        ).join('');
      }

      document.getElementById('lab-dict-search')?.addEventListener('input', (e) => {
        renderConfusionDict(e.target.value);
      });

      function switchLabTab(tab) {
        const ids = ['pairs', 'dict', 'forge'];
        ids.forEach((id) => {
          document.getElementById(`btn-lab-tab-${id}`)?.classList.toggle('active', id === tab);
          document.getElementById(`lab-pane-${id}`)?.classList.toggle('hidden', id !== tab);
        });
        if (tab === 'pairs') loadNextPair();
        else {
          stopPairTimer();
          if (tab === 'dict') renderConfusionDict(document.getElementById('lab-dict-search')?.value || '');
          if (tab === 'forge') loadNextForge();
        }
      }

      document.getElementById('btn-lab-tab-pairs')?.addEventListener('click', () => switchLabTab('pairs'));
      document.getElementById('btn-lab-tab-dict')?.addEventListener('click', () => switchLabTab('dict'));
      document.getElementById('btn-lab-tab-forge')?.addEventListener('click', () => switchLabTab('forge'));

      document.getElementById('btn-open-daily-quests')?.addEventListener('click', () => {
        if (!dqModal) return;
        renderDailyQuestsModal();
        dqModal.classList.add('open');
        dqModal.setAttribute('aria-hidden', 'false');
      });
      const closeDq = () => {
        if (dqModal) { dqModal.classList.remove('open'); dqModal.setAttribute('aria-hidden', 'true'); }
      };
      document.getElementById('btn-dq-close')?.addEventListener('click', closeDq);
      dqModal?.addEventListener('click', (e) => { if (e.target === dqModal) closeDq(); });

      document.getElementById('btn-open-profile')?.addEventListener('click', () => {
        setTimeout(renderRankMoments, 40);
      });

      updateDailyQuestBadge();
      renderRankMoments();

      window.MoyunV51 = {
        syncOverflowFrame,
        stopOverflowFrame,
        recordRankMoment,
        renderRankMoments,
        trackQuest,
        recordStrokeMistake,
        getNormalizedMedians: getFgNormalizedMedians,
        verifyFreehandStroke: verifyFgFreehandStroke,
        isBlindModeOn: () => blindModeOn,
        disableBlindMode: () => {
          blindModeOn = false;
          if (btnBlind) btnBlind.classList.remove('active');
        },
        openFallingGame,
        openFallingDuel,
        closeFallingGame,
        resetRankMoments,
        isGoldenHour,
        refreshDailyQuests: () => {
          updateDailyQuestBadge();
          const m = document.getElementById('daily-quests-modal');
          if (m && m.classList.contains('open')) renderDailyQuestsModal();
        },
      };
    })();

    (() => {
      let devIntroRaf = null;
      let devIntroTimers = [];

      function clearIntroTimers() {
        devIntroTimers.forEach((id) => clearTimeout(id));
        devIntroTimers = [];
        if (devIntroRaf) {
          cancelAnimationFrame(devIntroRaf);
          devIntroRaf = null;
        }
      }

      function buildTechBranches(W, H) {
        const branches = [];
        const isPortraitMob = W < 680 && H > W;
        const ySafe = isPortraitMob ? 0.82 : 1;
        const addBranch = (pts, delay, dur, width) => {
          const adj = pts.map(([px, py]) => {
            if (!isPortraitMob) return [px, py];
            const cy = py < H * 0.5 ? py * ySafe : H - (H - py) * ySafe;
            return [px, cy];
          });
          let total = 0;
          for (let i = 1; i < adj.length; i++) {
            total += Math.hypot(adj[i][0] - adj[i - 1][0], adj[i][1] - adj[i - 1][1]);
          }
          branches.push({ pts: adj, total, delay, dur, width });
        };

        // Top-left white tech tree branches
        addBranch([[0, H * 0.14], [W * 0.11, H * 0.14], [W * 0.17, H * 0.22], [W * 0.27, H * 0.22], [W * 0.31, H * 0.28]], 0.35, 1.55, 2.2);
        addBranch([[W * 0.11, H * 0.14], [W * 0.15, H * 0.08], [W * 0.24, H * 0.08]], 0.75, 1.15, 1.4);
        addBranch([[W * 0.17, H * 0.22], [W * 0.17, H * 0.32], [W * 0.22, H * 0.37]], 0.95, 1.10, 1.3);

        // Top-right white tech tree branches
        addBranch([[W, H * 0.16], [W * 0.88, H * 0.16], [W * 0.82, H * 0.24], [W * 0.72, H * 0.24], [W * 0.68, H * 0.30]], 0.42, 1.55, 2.2);
        addBranch([[W * 0.88, H * 0.16], [W * 0.84, H * 0.09], [W * 0.74, H * 0.09]], 0.82, 1.15, 1.4);
        addBranch([[W * 0.82, H * 0.24], [W * 0.82, H * 0.34], [W * 0.77, H * 0.39]], 1.02, 1.10, 1.3);

        // Bottom-left white tech tree branches
        addBranch([[0, H * 0.84], [W * 0.12, H * 0.84], [W * 0.19, H * 0.75], [W * 0.29, H * 0.75], [W * 0.33, H * 0.69]], 0.50, 1.50, 2.1);
        addBranch([[W * 0.12, H * 0.84], [W * 0.16, H * 0.91], [W * 0.26, H * 0.91]], 0.92, 1.10, 1.35);
        addBranch([[W * 0.19, H * 0.75], [W * 0.19, H * 0.64], [W * 0.14, H * 0.58]], 1.12, 1.05, 1.25);

        // Bottom-right white tech tree branches
        addBranch([[W, H * 0.82], [W * 0.87, H * 0.82], [W * 0.80, H * 0.73], [W * 0.70, H * 0.73], [W * 0.66, H * 0.67]], 0.56, 1.50, 2.1);
        addBranch([[W * 0.87, H * 0.82], [W * 0.83, H * 0.90], [W * 0.73, H * 0.90]], 0.98, 1.10, 1.35);
        addBranch([[W * 0.80, H * 0.73], [W * 0.80, H * 0.62], [W * 0.85, H * 0.57]], 1.16, 1.05, 1.25);

        // Side fine circuit roots
        addBranch([[0, H * 0.50], [W * 0.08, H * 0.50], [W * 0.12, H * 0.45], [W * 0.18, H * 0.45]], 0.72, 1.25, 1.45);
        addBranch([[W, H * 0.50], [W * 0.92, H * 0.50], [W * 0.88, H * 0.55], [W * 0.82, H * 0.55]], 0.78, 1.25, 1.45);

        return branches;
      }

      function fitIntroSingleLine(el, maxPx, minPx) {
        if (!el) return;
        const maxW = Math.max(220, (window.innerWidth || 800) - 36);
        let size = Math.max(minPx, Math.min(maxPx, Math.round(maxW * 0.062)));
        el.style.fontSize = size + 'px';
        let guard = 0;
        while (el.scrollWidth > maxW && size > minPx && guard < 40) {
          size = Math.max(minPx, Math.floor(size * Math.min(0.94, maxW / el.scrollWidth)));
          el.style.fontSize = size + 'px';
          guard++;
        }
      }

      window.playDevLoginIntro = function playDevLoginIntro(displayName) {
        const overlay = document.getElementById('dev-login-intro');
        const canvas = document.getElementById('dev-intro-canvas');
        const zhEl = document.getElementById('dev-intro-zh');
        const enEl = document.getElementById('dev-intro-en');
        if (!overlay || !canvas || !zhEl || !enEl) return;

        clearIntroTimers();

        const profModal = document.getElementById('profile-modal');
        if (profModal) {
          profModal.classList.remove('open');
          profModal.setAttribute('aria-hidden', 'true');
        }

        const safeName = String(displayName || 'Developer').trim();
        zhEl.textContent = `欢迎回来，开发者 "${safeName}"`;
        enEl.textContent = `Welcome back, Developer "${safeName}"`;

        // Lock page scroll BEFORE measuring viewport so canvas fills 100% edge-to-edge with zero scrollbar
        document.documentElement.classList.add('intro-fullscreen-lock');
        document.body.classList.add('intro-fullscreen-lock');
        void document.documentElement.offsetWidth;

        // Phase 0: Smooth entry into deep obsidian-indigo (no screen shake)
        document.body.classList.remove('dev-intro-shake', 'dev-blast-app-shake');

        const metaTc = document.getElementById('meta-theme-color');
        const prevThemeColor = metaTc ? metaTc.getAttribute('content') : '#f6f0de';
        if (metaTc) metaTc.setAttribute('content', '#080814');
        setTimeout(() => {
          if (metaTc && prevThemeColor) metaTc.setAttribute('content', prevThemeColor);
        }, 5600);
        overlay.classList.remove('dissolving', 'show-zh', 'show-en', 'flicker-text', 'blast-shake', 'blackout-strobe');
        overlay.setAttribute('aria-hidden', 'false');

        // Auto-shrink Chinese line so it strictly stays on 1 single line across PC & Mobile
        fitIntroSingleLine(zhEl, 50, 15);

        const W = window.innerWidth;
        const H = window.innerHeight;
        const isMob = W < 768;
        const isLdm = document.body.classList.contains('ldm-mode');
        const dpr = Math.min(window.devicePixelRatio || 1, isMob ? 1.5 : 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        // DEV Constellation Star-Network (exact style of DEV mode background, upgraded with phased star-connection intro)
        const starCount = isMob ? 36 : 64;
        const maxLinkDist = isMob ? 128 : 178;
        const stars = Array.from({ length: starCount }, (_, i) => {
          const sx = (((i * 67 + 19) % 94) + 3) * 0.01 * W + ((i % 3) - 1) * 14;
          const sy = (((i * 41 + 13) % 90) + 5) * 0.01 * H + ((i % 2 ? 1 : -1) * 12);
          const distFromCenter = Math.hypot(sx - W * 0.5, sy - H * 0.5) / (Math.hypot(W * 0.5, H * 0.5) || 1);
          return {
            x: sx,
            y: sy,
            vx: ((i % 2 === 0 ? 1 : -1) * (5 + (i % 5) * 2.4)),
            vy: ((i % 3 === 0 ? -1 : 1) * (4 + (i % 4) * 2.2)),
            r: i % 6 === 0 ? 2.6 : 1.3 + (i % 3) * 0.45,
            phase: i * 0.83,
            igniteAt: 0.06 + distFromCenter * 0.48,
            isMajor: i % 6 === 0,
          };
        });
        const starLinks = [];
        for (let i = 0; i < stars.length; i++) {
          for (let j = i + 1; j < stars.length; j++) {
            const d0 = Math.hypot(stars[i].x - stars[j].x, stars[i].y - stars[j].y);
            if (d0 < maxLinkDist * 1.15) {
              const midDist = Math.hypot((stars[i].x + stars[j].x) * 0.5 - W * 0.5, (stars[i].y + stars[j].y) * 0.5 - H * 0.5) / (Math.hypot(W * 0.5, H * 0.5) || 1);
              starLinks.push({
                a: i,
                b: j,
                delay: 0.24 + midDist * 0.72 + ((i + j) % 5) * 0.035,
                dur: 0.38,
              });
            }
          }
        }

        // Left & Right Edge Scrolling Hanzi Columns (Calm slow glide + only 6 sparse character flips across the whole intro)
        const devHanziPool = '墨韵练字枢机星轨代码逻辑算律玄微道衍文渊灵枢乾坤星河幻影光年编译核心阵法纵横破界';
        const colStepY = isMob ? 30 : 32;
        const rowsPerCol = Math.ceil(H / colStepY) + 3;
        const colConfigs = isMob
          ? [
              { x: 18, dir: 1, speed: 18, size: 14, baseA: 0.42 },
              { x: W - 18, dir: -1, speed: 18, size: 14, baseA: 0.42 },
            ]
          : [
              { x: 26, dir: 1, speed: 20, size: 16, baseA: 0.48 },
              { x: 56, dir: -1, speed: 14, size: 13, baseA: 0.26 },
              { x: W - 26, dir: -1, speed: 20, size: 16, baseA: 0.48 },
              { x: W - 56, dir: 1, speed: 14, size: 13, baseA: 0.26 },
            ];
        const edgeStreams = colConfigs.map((cfg, cIdx) => ({
          ...cfg,
          offset: (cIdx * 57) % colStepY,
          cells: Array.from({ length: rowsPerCol }, (_, rIdx) => ({
            ch: devHanziPool[(cIdx * 11 + rIdx * 7) % devHanziPool.length],
            flash: 0,
          })),
        }));
        // Exactly 6 calm random character flips spaced evenly across the intro
        const flipSchedule = [0.65, 1.30, 1.95, 2.60, 3.25, 3.85];
        let flipScheduleIdx = 0;

        // V77: No shockwave / splatter — smooth fade motion out after blackout + text flicker

        const startAt = performance.now();
        let dissolving = false;
        let dissolveStartAt = 0;

        const easeOutCubic = (x) => {
          const c = Math.max(0, Math.min(1, x));
          return 1 - Math.pow(1 - c, 3);
        };
        const easeOutExpo = (x) => {
          const c = Math.max(0, Math.min(1, x));
          return c === 1 ? 1 : 1 - Math.pow(2, -10 * c);
        };

        const triggerBlackoutThenBlast = () => {
          if (dissolving) return;
          dissolving = true;
          dissolveStartAt = performance.now();
          // V78: Run text flicker + blackout strobe + fade motion out simultaneously from the first frame
          overlay.classList.add('flicker-text', 'blackout-strobe', 'dissolving');
          devIntroTimers.push(setTimeout(() => {
            clearIntroTimers();
            overlay.classList.remove('open', 'dissolving', 'show-zh', 'show-en', 'flicker-text', 'blast-shake', 'blackout-strobe');
            overlay.setAttribute('aria-hidden', 'true');
            document.body.classList.remove('dev-intro-shake', 'dev-blast-app-shake');
            document.documentElement.classList.remove('intro-fullscreen-lock');
            document.body.classList.remove('intro-fullscreen-lock');
          }, 1540));
        };

        overlay.onclick = () => {
          if (performance.now() - startAt > 2200) {
            overlay.onclick = null;
            triggerBlackoutThenBlast();
          }
        };

        devIntroTimers.push(setTimeout(() => {
          overlay.classList.add('open');
        }, 120));

        devIntroTimers.push(setTimeout(() => {
          document.body.classList.remove('dev-intro-shake');
        }, 420));

        // Phase 2: After stars ignite & connect (0s -> 1.55s), ghost fade up Chinese, then English subtitle
        devIntroTimers.push(setTimeout(() => {
          overlay.classList.add('show-zh');
        }, 1600));

        devIntroTimers.push(setTimeout(() => {
          overlay.classList.add('show-en');
        }, 2480));

        // Phase 3 & 4 combined: Dying-bulb text flicker + progressive blackout strobe together
        devIntroTimers.push(setTimeout(() => {
          triggerBlackoutThenBlast(false);
        }, 4150));

        const render = (now) => {
          const t = (now - startAt) / 1000;
          ctx.clearRect(0, 0, W, H);

          const cx = W * 0.5;
          const cy = H * 0.5;
          const baseR = Math.min(W, H) * 0.27;

          // Soft ambient indigo mist pulse behind text
          const mistA = easeOutCubic(t / 1.4) * 0.28;
          const mg = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.min(W, H) * 0.58);
          mg.addColorStop(0, `rgba(91, 95, 199, ${mistA.toFixed(3)})`);
          mg.addColorStop(0.55, `rgba(124, 128, 232, ${(mistA * 0.36).toFixed(3)})`);
          mg.addColorStop(1, 'rgba(91, 95, 199, 0)');
          ctx.fillStyle = mg;
          ctx.fillRect(0, 0, W, H);

          // Left & Right Edge Scrolling Random Hanzi Streams (replaces center circle)
          const streamIntroP = easeOutCubic(t / 0.85);
          const streamFadeMul = dissolving ? Math.max(0, 1 - (now - dissolveStartAt) / 1400) : 1;
          if (streamIntroP > 0.01 && streamFadeMul > 0.01) {
            ctx.save();
            // Subtle vertical hairline rails framing left & right Hanzi streams
            const railX = isMob ? 34 : 74;
            const railG = ctx.createLinearGradient(0, 0, 0, H);
            railG.addColorStop(0, 'rgba(139, 143, 245, 0)');
            railG.addColorStop(0.18, `rgba(139, 143, 245, ${(0.24 * streamIntroP * streamFadeMul).toFixed(3)})`);
            railG.addColorStop(0.82, `rgba(139, 143, 245, ${(0.24 * streamIntroP * streamFadeMul).toFixed(3)})`);
            railG.addColorStop(1, 'rgba(139, 143, 245, 0)');
            ctx.strokeStyle = railG;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(railX, 0); ctx.lineTo(railX, H);
            ctx.moveTo(W - railX, 0); ctx.lineTo(W - railX, H);
            ctx.stroke();

            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const totalSpan = rowsPerCol * colStepY;

            // Trigger 1 calm random visible character flip per scheduled timestamp (max 6 total)
            if (!isLdm && flipScheduleIdx < flipSchedule.length && t >= flipSchedule[flipScheduleIdx]) {
              const pickCol = edgeStreams[Math.floor(Math.random() * edgeStreams.length)];
              const visibleCells = [];
              for (let r = 0; r < pickCol.cells.length; r++) {
                const ry = ((r * colStepY + pickCol.offset + pickCol.dir * pickCol.speed * t) % totalSpan + totalSpan) % totalSpan - colStepY;
                if (ry > H * 0.16 && ry < H * 0.84) visibleCells.push(pickCol.cells[r]);
              }
              if (visibleCells.length > 0) {
                const targetCell = visibleCells[Math.floor(Math.random() * visibleCells.length)];
                let nextCh = devHanziPool[Math.floor(Math.random() * devHanziPool.length)];
                if (nextCh === targetCell.ch) {
                  nextCh = devHanziPool[(devHanziPool.indexOf(nextCh) + 5) % devHanziPool.length];
                }
                targetCell.ch = nextCh;
                targetCell.flash = 1.0;
              }
              flipScheduleIdx += 1;
            }

            for (let c = 0; c < edgeStreams.length; c++) {
              const col = edgeStreams[c];
              ctx.font = `500 ${col.size}px "ToneOZ-Tsuipita-TC", "Noto Serif SC", "PingFang SC", serif`;
              for (let r = 0; r < col.cells.length; r++) {
                const cell = col.cells[r];
                if (cell.flash > 0) {
                  cell.flash = Math.max(0, cell.flash - 0.024);
                }

                const rawY = r * colStepY + col.offset + col.dir * col.speed * t;
                const y = ((rawY % totalSpan) + totalSpan) % totalSpan - colStepY;
                if (y < -20 || y > H + 20) continue;

                // Soft fade near top & bottom edges of viewport
                const edgeFade = Math.min(1, Math.min(y + 10, H - y + 10) / (H * 0.16));
                const alpha = Math.max(0, edgeFade) * (col.baseA + cell.flash * 0.44) * streamIntroP * streamFadeMul;
                if (alpha <= 0.01) continue;

                if (cell.flash > 0.35) {
                  ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(1, alpha * 1.25).toFixed(3)})`;
                } else {
                  ctx.fillStyle = c % 2 === 0
                    ? `rgba(176, 180, 255, ${alpha.toFixed(3)})`
                    : `rgba(129, 134, 240, ${alpha.toFixed(3)})`;
                }
                ctx.fillText(cell.ch, col.x, y);
              }
            }
            ctx.restore();
          }

          // DEV Constellation Star-Connection Animation (matches DEV mode background node-network in obsidian-indigo palette)
          const fadeMul = dissolving ? Math.max(0, 1 - (now - dissolveStartAt) / 1400) : 1;
          const pos = stars.map((st) => ({
            x: (st.x + st.vx * t + W * 2) % W,
            y: (st.y + st.vy * t + H * 2) % H,
          }));

          // 1. Progressive Star-to-Star Constellation Connections shooting outward before text appears
          ctx.save();
          ctx.lineCap = 'round';
          for (let k = 0; k < starLinks.length; k++) {
            const lk = starLinks[k];
            const lp = easeOutCubic((t - lk.delay) / lk.dur);
            if (lp <= 0.005) continue;
            const pa = pos[lk.a];
            const pb = pos[lk.b];
            const d = Math.hypot(pa.x - pb.x, pa.y - pb.y);
            if (d > maxLinkDist * 1.12) continue;
            const prox = Math.max(0, 1 - d / (maxLinkDist * 1.12));
            const ex = pa.x + (pb.x - pa.x) * lp;
            const ey = pa.y + (pb.y - pa.y) * lp;

            ctx.strokeStyle = `rgba(158, 162, 255, ${(prox * 0.44 * fadeMul).toFixed(3)})`;
            ctx.lineWidth = 0.95;
            ctx.beginPath();
            ctx.moveTo(pa.x, pa.y);
            ctx.lineTo(ex, ey);
            ctx.stroke();

            if (lp < 0.98) {
              ctx.fillStyle = `rgba(255, 255, 255, ${(0.88 * fadeMul).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(ex, ey, 1.8, 0, Math.PI * 2);
              ctx.fill();
            }
          }
          ctx.restore();

          // 2. Igniting & Twinkling Stars (with subtle 4-point cross-flare on major stars)
          ctx.save();
          for (let i = 0; i < stars.length; i++) {
            const st = stars[i];
            const ip = easeOutCubic((t - st.igniteAt) / 0.42);
            if (ip <= 0.01) continue;
            const p = pos[i];
            const tw = 0.55 + 0.45 * Math.sin(t * 2.8 + st.phase);
            const alpha = ip * tw * fadeMul;
            const rad = st.r * (0.65 + 0.35 * ip);

            if (st.isMajor && !isLdm) {
              ctx.fillStyle = `rgba(129, 134, 248, ${(alpha * 0.32).toFixed(3)})`;
              ctx.beginPath();
              ctx.arc(p.x, p.y, rad * 3.1, 0, Math.PI * 2);
              ctx.fill();

              const arm = rad * 3.6;
              ctx.strokeStyle = `rgba(232, 234, 255, ${(alpha * 0.65).toFixed(3)})`;
              ctx.lineWidth = 0.85;
              ctx.beginPath();
              ctx.moveTo(p.x - arm, p.y); ctx.lineTo(p.x + arm, p.y);
              ctx.moveTo(p.x, p.y - arm); ctx.lineTo(p.x, p.y + arm);
              ctx.stroke();
            }

            ctx.fillStyle = i % 3 === 0
              ? `rgba(165, 168, 255, ${(alpha * 0.95).toFixed(3)})`
              : `rgba(255, 255, 255, ${(alpha * 0.96).toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.restore();

          // V77: Smooth fade motion out handled cleanly by CSS .dissolving (no shockwave)

          devIntroRaf = requestAnimationFrame(render);
        };

        devIntroRaf = requestAnimationFrame(render);
      };

      // ============================================================
      // V71: EXCLUSIVE ADMIN LOGIN CINEMATIC INTRO (~7.4s)
      // Serene Sơn Lam Mist + Imperial 御 Seal Ripples + Gentle Falling Snowflakes
      // ============================================================
      let adminIntroRaf = null;
      let adminIntroTimers = [];

      function clearAdminIntroTimers() {
        adminIntroTimers.forEach((id) => clearTimeout(id));
        adminIntroTimers = [];
        if (adminIntroRaf) {
          cancelAnimationFrame(adminIntroRaf);
          adminIntroRaf = null;
        }
      }



      // V75: COMPREHENSIVE UI LANGUAGE MODE (双语 · Có Tiếng Việt <-> 纯中文 · Full 中文)
      // Preserves learning content: topics (Chủ đề 01...), vocabulary meanings, translations, radicals, spoken notes.
      (function initUiLangMode() {
        const LANG_KEY = 'moyun_ui_lang_v1';
        let curLang = 'bi';
        try {
          const saved = localStorage.getItem(LANG_KEY);
          if (saved === 'zh' || saved === 'bi') curLang = saved;
        } catch (_) {}

        const staticSwaps = [
          // Starred Mode
          ['#btn-starred-start > span:last-child', 'Bắt đầu ôn chuỗi', '开始连练'],
          ['[data-star-filter="all"]', 'Tất cả', '全部'],
          ['[data-star-filter="mistakes"]', 'Sai nhiều', '常错'],
          ['[data-star-filter="unmastered"]', 'Chưa thuộc', '未熟'],
          ['.autostar-switch-lbl > span:last-child', 'Tự gắn sao (sai ≥ 3)', '自动收藏 (错 ≥ 3)'],
          ['#btn-starred-pick-all', 'Chọn tất cả', '全选'],
          ['#btn-starred-pick-clear', 'Bỏ chọn', '取消'],
          // Settings
          ['[data-bg-quality="standard"]', 'Tiêu chuẩn', '标准'],
          ['[data-bg-quality="high"]', 'Cao', '高画质'],
          // Profile Account Tab & PRO Unlock Modal
          ['#btn-acc-tab-login', 'Đăng nhập', '登录'],
          ['#btn-acc-tab-reg', 'Đăng ký mới', '注册新账号'],
          ['#acc-auth-box .acc-hint', 'Tạo tài khoản để nhập mã kích hoạt và đồng bộ tiến trình học trên mọi thiết bị.', '创建账号即可输入激活码，并在所有设备间同步学习进度。'],
          ['#pro-modal-title > span:last-child', 'Mở khóa tính năng', '解锁功能'],
          ['#btn-pro-go-activate > span', 'Đăng nhập / Nhập mã kích hoạt', '登录 / 输入激活码'],
          // Roadmap Write/Type toggle & filters
          ['[data-pm-btn="write"] > span', '手写 Viết tay', '手写'],
          ['[data-pm-btn="typing"] > span', '打字 Gõ phím', '打字'],
          ['[data-rm-filter="all"]', 'Tất cả', '全部'],
          ['[data-rm-filter="unlearned"]', 'Chưa học', '未学'],
          ['[data-rm-filter="learned"]', 'Đã học', '已学'],
          // Radicals status filters
          ['[data-rad-status="all"]', 'Tất cả', '全部'],
          ['[data-rad-status="unlearned"]', 'Chưa học', '未学'],
          ['[data-rad-status="learned"]', 'Đã học', '已学'],
          // Listen Mode (听歌)
          ['#btn-listen-pick-mp3 > span', 'Chọn file .mp3', '选择 .mp3'],
          ['#btn-listen-toggle-py', '拼音 Pinyin', '拼音'],
          ['#btn-listen-toggle-vi', '译文 Nghĩa Việt', '译文'],
          ['#btn-listen-loop', 'Lặp 1 bài', '单曲循环'],
          ['.listen-hsk-group > span', 'Đánh dấu từ:', '标注词汇：'],
          // Practice & Falling Game controls
          ['#btn-fg-pause', 'Tạm dừng', '暂停'],
          ['#btn-fg-restart', 'Chơi lại', '重玩'],
          ['#btn-fg-clear-char', 'Viết lại', '重写'],
          ['#btn-fg-type-submit', 'Bắn', '提交'],
          ['#btn-fg-pregame-start', 'Bắt đầu chơi (3-2-1)', '开始游戏 (3-2-1)'],
          ['#btn-input-mode-write', '✍ Viết nét', '✍ 手写'],
          ['#btn-input-mode-type', '⌨ Gõ phím', '⌨ 打字'],
          ['[data-diff="easy"]', 'Dễ', '简单'],
          ['[data-diff="medium"]', 'Trung bình', '中等'],
          ['[data-diff="hard"]', 'Khó', '困难'],
          ['[data-in="write"]', '✍ Vẽ tự do', '✍ 自由手写'],
          ['[data-in="type"]', '⌨ Gõ phím', '⌨ 键盘输入'],
        ];

        const placeholderSwaps = [
          ['#yt-url-input', 'Dán link SoundCloud (khuyên dùng) hoặc YouTube...', '粘贴 SoundCloud（推荐）或 YouTube 链接...'],
          ['#listen-lrc-input', 'Tìm bài hát trên LRCLIB để chạy lời đồng bộ (VD: 后来, 晴天, 左转灯)...', '在 LRCLIB 搜索歌曲以同步歌词（如：后来、晴天、左转灯）...'],
          ['#lrc-search-input', 'Nhập tên bài hát hoặc ca sĩ (VD: 后来, 晴天, 稻香)...', '输入歌名或歌手（如：后来、晴天、稻香）...'],
          ['#content-title-input', 'Ví dụ: 后来', '例如：后来'],
          ['#content-input', 'Dán lời bài hát tiếng Trung vào đây (hoặc tìm ở ô trên)...', '在此粘贴中文歌词或文章（或在上方搜索）...'],
          ['#roadmap-search-input', 'Tìm nhanh chữ Hán, Pinyin không dấu (vd: airen, xuexi) hoặc nghĩa tiếng Việt...', '快速搜索汉字、无声调拼音（如：airen、xuexi）或释义...'],
          ['#dev-user-search', 'Tìm @username, tên hiển thị hoặc gói (free/pro/admin)...', '搜索 @用户名、昵称或套餐（free/pro/admin）...'],
          ['#practice-type-input', 'Gõ chữ Hán (IME) hoặc Pinyin không dấu...', '输入汉字（IME）或无声调拼音...'],
          ['#typing-hanzi-input', 'Nhập chữ Hán...', '输入汉字...'],
          ['#fg-type-input', 'Gõ chữ Hán hoặc Pinyin rồi Enter...', '输入汉字或拼音后按 Enter...'],
          ['#import-code-input', 'Dán mã sao lưu JSON vào đây...', '在此粘贴 JSON 备份代码...'],
          ['#profile-name-input', 'Nhập tên của bạn...', '输入你的昵称...'],
          ['#acc-username', 'Tên đăng nhập (vd: minhvu123)...', '用户名（如：minhvu123）...'],
          ['#acc-password', 'Mật khẩu (tối thiểu 4 ký tự)...', '密码（至少 4 位）...'],
          ['#acc-old-password', 'Mật khẩu hiện tại...', '当前密码...'],
          ['#acc-new-password', 'Mật khẩu mới (tối thiểu 4 ký tự)...', '新密码（至少 4 位）...'],
          ['#acc-confirm-password', 'Nhập lại mật khẩu mới...', '再次输入新密码...'],
          ['#acc-code-input', 'Nhập mã kích hoạt...', '输入激活码...'],
          ['#acc-dev-code-input', 'Nhập mã bí mật Developer...', '输入 Developer 密钥...'],
          ['#duel-join-code', 'Nhập mã phòng (VD: MOYUN-4X9)...', '输入房间码（如：MOYUN-4X9）...'],
          ['#lb-admin-msg-input', 'Nhập tin nhắn gửi realtime...', '输入实时通知消息...'],
          ['#spoken-search-input', 'Tìm chữ Hán, Pinyin (vd: qingjin, kun) hoặc nghĩa tiếng Việt...', '搜索汉字、拼音（如：qingjin、kun）或释义...'],
        ];

        const LISTEN_EMPTY_VI = `<strong>Chế độ nghe nhạc xem lời song ngữ</strong><br/>1. Chọn file <strong>.mp3</strong> trên máy (hoặc chọn từ Playlist).<br/>2. Tìm bài trên <strong>LRCLIB</strong> (ưu tiên bản có nhãn <strong>SYNC</strong>).<br/>3. Bấm phát — chạm vào bất kỳ câu hát nào để tua đúng đoạn đó.`;
        const LISTEN_EMPTY_ZH = `<strong>同步歌词听歌模式</strong><br/>1. 选择本地 <strong>.mp3</strong> 音频（或从播放列表选取）。<br/>2. 在 <strong>LRCLIB</strong> 搜索歌曲（优先选择带 <strong>SYNC</strong> 标签）。<br/>3. 点击播放，轻触任意歌词行即可跳转至对应片段。`;

        function swapDynamicChrome(isZh) {
          // 1. Music bar collapse/expand button (actual ID: #btn-toggle-music-card)
          const musicBtn = document.getElementById('btn-toggle-music-card');
          if (musicBtn) {
            const t = musicBtn.textContent.trim();
            if (isZh) {
              if (t.includes('Mở rộng')) musicBtn.textContent = '展开 ▾';
              else if (t.includes('Thu gọn')) musicBtn.textContent = '收起 ▴';
            } else {
              if (t.includes('展开')) musicBtn.textContent = 'Mở rộng ▾';
              else if (t.includes('收起')) musicBtn.textContent = 'Thu gọn ▴';
            }
          }

          // 2. Listen Mode dynamic labels (default placeholders & offset/expand buttons)
          const pickedAudio = document.getElementById('listen-picked-audio-name');
          if (pickedAudio) {
            const t = pickedAudio.textContent.trim();
            if (isZh && t === 'Chưa chọn file nhạc') pickedAudio.textContent = '未选择音频';
            else if (!isZh && t === '未选择音频') pickedAudio.textContent = 'Chưa chọn file nhạc';
          }
          const nowTitle = document.getElementById('listen-now-title');
          if (nowTitle) {
            const t = nowTitle.textContent.trim();
            if (isZh && t === 'Chưa chọn bài hát') nowTitle.textContent = '未选择歌曲';
            else if (!isZh && t === '未选择歌曲') nowTitle.textContent = 'Chưa chọn bài hát';
          }
          const nowSub = document.getElementById('listen-now-sub');
          if (nowSub) {
            const t = nowSub.textContent.trim();
            const viDef = 'Chọn file .mp3 + tìm lời trên LRCLIB để chạy đồng bộ Hán · Pinyin · Nghĩa Việt';
            const zhDef = '选择 .mp3 音频并在 LRCLIB 搜索歌词以同步显示';
            if (isZh && t === viDef) nowSub.textContent = zhDef;
            else if (!isZh && t === zhDef) nowSub.textContent = viDef;
            else if (isZh && /^\d+\s*câu$/.test(t)) nowSub.textContent = t.replace(/\s*câu$/, ' 句');
            else if (!isZh && /^\d+\s*句$/.test(t)) nowSub.textContent = t.replace(/\s*句$/, ' câu');
          }
          const expandLbl = document.getElementById('listen-expand-lbl');
          if (expandLbl) {
            const t = expandLbl.textContent.trim();
            if (isZh) {
              if (t === 'Phóng to') expandLbl.textContent = '放大';
              else if (t === 'Thu gọn' || t === 'Thu nhỏ') expandLbl.textContent = '收起';
            } else {
              if (t === '放大') expandLbl.textContent = 'Phóng to';
              else if (t === '收起' || t === '还原') expandLbl.textContent = 'Thu gọn';
            }
          }
          const offBtn = document.getElementById('btn-listen-offset-reset');
          if (offBtn) {
            const t = offBtn.textContent.trim();
            if (isZh && t.startsWith('Lệch:')) offBtn.textContent = t.replace('Lệch:', '偏移:');
            else if (!isZh && t.startsWith('偏移:')) offBtn.textContent = t.replace('偏移:', 'Lệch:');
          }
          const listenEmpty = document.querySelector('#listen-lyrics-stage .listen-empty-state');
          if (listenEmpty) {
            const targetHtml = isZh ? LISTEN_EMPTY_ZH : LISTEN_EMPTY_VI;
            if (listenEmpty.innerHTML.trim() !== targetHtml) listenEmpty.innerHTML = targetHtml;
          }

          // 3. Roadmap dynamic stats (KEEP Chủ đề 01 & topic titles intact!)
          const rmProg = document.getElementById('roadmap-prog-text');
          if (rmProg) {
            const h = rmProg.innerHTML;
            if (isZh) {
              const nh = h
                .replace(/Đã luyện\s*/g, '已练 ')
                .replace(/\s*từ\s*\(/g, ' 词 (')
                .replace(/Đang tải dữ liệu từ vựng…/g, '正在加载词库…');
              if (nh !== h) rmProg.innerHTML = nh;
            } else {
              const nh = h
                .replace(/已练\s*/g, 'Đã luyện ')
                .replace(/\s*词\s*\(/g, ' từ (')
                .replace(/正在加载词库…/g, 'Đang tải dữ liệu từ vựng…');
              if (nh !== h) rmProg.innerHTML = nh;
            }
          }
          const rmCleared = document.getElementById('roadmap-cleared-pill');
          if (rmCleared) {
            const t = rmCleared.textContent.trim();
            if (isZh && t.includes('ải thông quan')) {
              rmCleared.textContent = t.replace(/ải thông quan/g, '关已通关');
            } else if (!isZh && t.includes('关已通关')) {
              rmCleared.textContent = t.replace(/关已通关/g, 'ải thông quan');
            }
          }
          document.querySelectorAll('.roadmap-topic-stats').forEach((el) => {
            const t = el.textContent;
            if (isZh && (t.includes('từ') || t.includes('ải thông quan'))) {
              el.textContent = t.replace(/\s*từ(?=\s|$|[·,.)])/g, ' 词').replace(/ải thông quan/g, '关已通关');
            } else if (!isZh && (t.includes('词') || t.includes('关已通关'))) {
              el.textContent = t.replace(/词/g, 'từ').replace(/关已通关/g, 'ải thông quan');
            }
          });
          const rmDetProg = document.getElementById('roadmap-detail-progress');
          if (rmDetProg) {
            const t = rmDetProg.textContent;
            if (isZh && t.includes('từ đã luyện')) {
              rmDetProg.textContent = t.replace('từ đã luyện', '词已练');
            } else if (!isZh && t.includes('词已练')) {
              rmDetProg.textContent = t.replace('词已练', 'từ đã luyện');
            }
          }

          // 4. Radicals hub progress text (KEEP all radical cards & meanings intact!)
          const radProg = document.getElementById('radicals-prog-text');
          if (radProg) {
            const h = radProg.innerHTML;
            if (isZh && h.includes('Đã làm quen')) {
              radProg.innerHTML = h.replace('Đã làm quen', '已掌握').replace(/\s*bộ(?=\s|$|[<,.)])/, ' 部');
            } else if (!isZh && h.includes('已掌握')) {
              radProg.innerHTML = h.replace('已掌握', 'Đã làm quen').replace(/\s*部/, ' bộ');
            }
          }

          // 5. Starred stats pills & pickbar (preserve strong numbers)
          const stPills = document.querySelectorAll('#starred-panel .starred-stat-pill');
          if (stPills.length >= 2) {
            const n1 = stPills[0].firstChild;
            const n2 = stPills[1].firstChild;
            if (n1 && n1.nodeType === 3) n1.nodeValue = isZh ? '待复习：' : 'Từ cần ôn: ';
            if (n2 && n2.nodeType === 3) n2.nodeValue = isZh ? '累计错误：' : 'Tổng lần sai: ';
          }

          const pickEl = document.getElementById('starred-fg-pick-count');
          if (pickEl) {
            const strong = pickEl.querySelector('strong');
            const cnt = strong ? strong.textContent : '0';
            const expected = isZh
              ? `点击词卡选择落字游戏词库 (需选 > 10 词 · 已选 ${cnt})`
              : `Chạm vào thẻ từ để chọn chơi Game rơi chữ (cần chọn > 10 từ · đã chọn ${cnt})`;
            if (pickEl.textContent !== expected) {
              pickEl.innerHTML = isZh
                ? `点击词卡选择落字游戏词库 (需选 &gt; 10 词 · 已选 <strong>${cnt}</strong>)`
                : `Chạm vào thẻ từ để chọn chơi Game rơi chữ (cần chọn &gt; 10 từ · đã chọn <strong>${cnt}</strong>)`;
            }
          }

          document.querySelectorAll('.starred-practice-one-btn').forEach((b) => {
            const target = isZh ? '复习' : 'Ôn ngay';
            if (b.textContent.trim() !== target) b.textContent = target;
          });

          // 6. Profile Account Tab dynamic texts
          const accSubSpan = document.querySelector('#btn-acc-submit > span');
          if (accSubSpan) {
            const t = accSubSpan.textContent.trim();
            if (isZh) {
              if (t === 'Đăng nhập tài khoản') accSubSpan.textContent = '登录账号';
              else if (t === 'Tạo tài khoản mới') accSubSpan.textContent = '创建新账号';
            } else {
              if (t === '登录账号') accSubSpan.textContent = 'Đăng nhập tài khoản';
              else if (t === '创建新账号') accSubSpan.textContent = 'Tạo tài khoản mới';
            }
          }
          const nameNote = document.getElementById('profile-name-lock-note');
          if (nameNote) {
            const t = nameNote.textContent.trim();
            const viGuest = 'Chế độ Khách (Guest) · Đăng nhập tài khoản bên dưới để đặt tên hiển thị và lên Bảng xếp hạng.';
            const zhGuest = '访客模式 (Guest) · 请在下方登录账号以设置昵称并参与排行榜。';
            const viRule = 'Sau khi đổi tên hiển thị, bạn cần chờ 7 ngày cho lần đổi tiếp theo. Tên đăng nhập (@username) cố định không thể đổi.';
            const zhRule = '修改昵称后需等待 7 天方可再次修改，用户名 (@username) 固定不可更改。';
            if (isZh) {
              if (t === viGuest) nameNote.textContent = zhGuest;
              else if (t === viRule) nameNote.textContent = zhRule;
            } else {
              if (t === zhGuest) nameNote.textContent = viGuest;
              else if (t === zhRule) nameNote.textContent = viRule;
            }
          }
          const accFb = document.getElementById('acc-feedback');
          if (accFb) {
            const t = accFb.textContent.trim();
            if (isZh && t === 'Đã đăng xuất và đặt lại dữ liệu tạm về 0.') {
              accFb.textContent = '已退出登录并重置本地临时数据。';
            } else if (!isZh && t === '已退出登录并重置本地临时数据。') {
              accFb.textContent = 'Đã đăng xuất và đặt lại dữ liệu tạm về 0.';
            }
          }

          // 7. PRO Unlock Modal dynamic reason text
          const proReason = document.getElementById('pro-locked-reason');
          if (proReason) {
            const t = proReason.textContent.trim();
            if (isZh) {
              if (t === 'Tính năng này cần tài khoản PRO để sử dụng.') {
                proReason.textContent = '此功能需要 PRO 账号方可使用。';
              } else if (t.includes('cần tài khoản PRO để sử dụng.')) {
                let nt = t.replace('cần tài khoản PRO để sử dụng.', '需要 PRO 账号方可使用。');
                nt = nt.replace('Linh vật đồng hành (灵宠 · 白眉猫仙 & 鼠道友) chỉ dành cho tài khoản PRO & ADMIN.', '灵宠伴学（白眉猫仙 & 鼠道友）仅限 PRO 与 ADMIN 账号使用。');
                proReason.textContent = nt;
              }
            } else {
              if (t === '此功能需要 PRO 账号方可使用。') {
                proReason.textContent = 'Tính năng này cần tài khoản PRO để sử dụng.';
              } else if (t.includes('需要 PRO 账号方可使用。')) {
                let nt = t.replace('需要 PRO 账号方可使用。', 'cần tài khoản PRO để sử dụng.');
                nt = nt.replace('灵宠伴学（白眉猫仙 & 鼠道友）仅限 PRO 与 ADMIN 账号使用。', 'Linh vật đồng hành (灵宠 · 白眉猫仙 & 鼠道友) chỉ dành cho tài khoản PRO & ADMIN.');
                proReason.textContent = nt;
              }
            }
          }

          // 8. Re-render Daily Quests modal if currently open
          if (window.MoyunV51 && window.MoyunV51.refreshDailyQuests) {
            window.MoyunV51.refreshDailyQuests();
          }
        }

        function applyUiLang(lang) {
          curLang = lang === 'zh' ? 'zh' : 'bi';
          const isZh = curLang === 'zh';
          document.body.classList.toggle('lang-zh-only', isZh);
          try { localStorage.setItem(LANG_KEY, curLang); } catch (_) {}

          document.querySelectorAll('#ui-lang-bar [data-ui-lang]').forEach((btn) => {
            const active = btn.dataset.uiLang === curLang;
            btn.classList.toggle('active', active);
            btn.setAttribute('aria-pressed', String(active));
          });

          staticSwaps.forEach(([sel, viTxt, zhTxt]) => {
            document.querySelectorAll(sel).forEach((el) => {
              if (el.children.length === 0) {
                el.textContent = isZh ? zhTxt : viTxt;
              }
            });
          });

          placeholderSwaps.forEach(([sel, viPh, zhPh]) => {
            const el = document.querySelector(sel);
            if (el) el.setAttribute('placeholder', isZh ? zhPh : viPh);
          });

          swapDynamicChrome(isZh);
          requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
        }

        document.querySelectorAll('#ui-lang-bar [data-ui-lang]').forEach((btn) => {
          btn.addEventListener('click', () => applyUiLang(btn.dataset.uiLang));
        });

        // Keep dynamically re-rendered chrome synced in 纯中文 mode
        let syncScheduled = false;
        const scheduleDynSync = () => {
          if (curLang !== 'zh' || syncScheduled) return;
          syncScheduled = true;
          requestAnimationFrame(() => {
            syncScheduled = false;
            if (curLang === 'zh') swapDynamicChrome(true);
          });
        };

        const dynTargets = [
          document.getElementById('starred-grid'),
          document.getElementById('starred-fg-pick-count'),
          document.getElementById('shared-music-card'),
          document.getElementById('song-listen-panel'),
          document.getElementById('roadmap-panel'),
          document.getElementById('radicals-prog-text'),
          document.getElementById('profile-pane-account'),
          document.getElementById('pro-locked-reason'),
        ].filter(Boolean);
        const dynMo = new MutationObserver(scheduleDynSync);
        dynTargets.forEach((el) => dynMo.observe(el, { childList: true, characterData: true, subtree: true }));

        applyUiLang(curLang);
        // Re-run once after defer/init scripts mount #btn-toggle-music-card & roadmap overview
        setTimeout(() => { if (curLang === 'zh') swapDynamicChrome(true); }, 350);
      })();

      // V73: AUTOMATIC ZERO-SCROLL VIEWPORT SYNC ACROSS ALL STUDY & PLAY SCREENS (PC + MOBILE)
      (function initViewportZeroScrollSync() {
        const ids = ['screen-practice', 'screen-typing', 'screen-falling-game', 'fg-play-wrap'];
        let prevKey = '';
        const sync = () => {
          const sPrac = document.getElementById('screen-practice');
          const sType = document.getElementById('screen-typing');
          const sFg = document.getElementById('screen-falling-game');
          const fgPlay = document.getElementById('fg-play-wrap');
          const onPrac = Boolean(sPrac && !sPrac.classList.contains('hidden'));
          const onType = Boolean(sType && !sType.classList.contains('hidden'));
          const onFg = Boolean(sFg && !sFg.classList.contains('hidden'));
          const onFgPlay = Boolean(onFg && fgPlay && !fgPlay.classList.contains('hidden'));

          document.body.classList.toggle('in-study-screen', onPrac || onType || onFg);
          document.body.classList.toggle('in-fg-screen', onFg);
          document.body.classList.toggle('in-fg-playing', onFgPlay);
          document.documentElement.classList.toggle('fg-viewport-lock', onFg);

          const key = `${onPrac ? 1 : 0}${onType ? 1 : 0}${onFg ? 1 : 0}${onFgPlay ? 1 : 0}`;
          if (key !== prevKey) {
            prevKey = key;
            if (onPrac || onType || onFg) {
              window.scrollTo(0, 0);
              document.documentElement.scrollTop = 0;
              document.body.scrollTop = 0;
              if (onFgPlay) {
                requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
              }
            }
          }
        };

        const mo = new MutationObserver(sync);
        ids.forEach((id) => {
          const el = document.getElementById(id);
          if (el) mo.observe(el, { attributes: true, attributeFilter: ['class'] });
        });
        sync();
      })();

      window.playAdminLoginIntro = function playAdminLoginIntro(displayName) {
        const overlay = document.getElementById('admin-login-intro');
        const canvas = document.getElementById('admin-intro-canvas');
        const zhEl = document.getElementById('admin-intro-zh');
        const enEl = document.getElementById('admin-intro-en');
        if (!overlay || !canvas || !zhEl || !enEl) return;

        clearAdminIntroTimers();

        const profModal = document.getElementById('profile-modal');
        if (profModal) {
          profModal.classList.remove('open');
          profModal.setAttribute('aria-hidden', 'true');
        }

        const safeName = String(displayName || 'Admin').trim();
        zhEl.textContent = `欢迎回来，管理员 "${safeName}"`;
        enEl.textContent = `Welcome back, Admin "${safeName}"`;

        document.documentElement.classList.add('intro-fullscreen-lock');
        document.body.classList.add('intro-fullscreen-lock');
        void document.documentElement.offsetWidth;

        overlay.classList.remove('open', 'dissolving', 'show-seal', 'show-zh', 'show-en', 'seal-impact');
        overlay.setAttribute('aria-hidden', 'false');

        // Auto-shrink Chinese line so it strictly stays on 1 single line across PC & Mobile
        fitIntroSingleLine(zhEl, 48, 15);

        const W = window.innerWidth;
        const H = window.innerHeight;
        const isMob = W < 768;
        const dpr = Math.min(window.devicePixelRatio || 1, isMob ? 1.5 : 2);
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const metaTc = document.getElementById('meta-theme-color');
        const prevThemeColor = metaTc ? metaTc.getAttribute('content') : '#f6f0de';
        if (metaTc) metaTc.setAttribute('content', '#030e1e');
        adminIntroTimers.push(setTimeout(() => {
          if (metaTc && prevThemeColor) metaTc.setAttribute('content', prevThemeColor);
        }, 7200));

        // Gently falling translucent Hanzi characters (Admin Frame Midnight-Cyan Shui-Mo style)
        const adminHanziPool = '墨韵练字御令典章山河清风明月霜华云烟笔意书道雅正沧溟星渊';
        const hanziCount = isMob ? 18 : 30;
        const fallingHanzi = Array.from({ length: hanziCount }, (_, i) => ({
          ch: adminHanziPool[(i * 5 + 3) % adminHanziPool.length],
          x: (((i * 61 + 11) % 94) + 3) / 100 * W,
          y: ((i * 37 + 9) % 100) / 100 * H,
          size: isMob ? 15 + (i % 4) * 3 : 18 + (i % 5) * 3.5,
          vy: 13 + (i % 5) * 3.8,
          swayAmp: 8 + (i % 4) * 5,
          swayFreq: 0.42 + (i % 4) * 0.14,
          phase: i * 1.17,
          rot: ((i % 7) - 3) * 0.06,
          vrot: (i % 2 === 0 ? 1 : -1) * (0.06 + (i % 3) * 0.03),
          alpha: 0.10 + (i % 4) * 0.045,
          isCyan: i % 3 === 0,
        }));

        const startAt = performance.now();
        let sealSlamAt = 0;
        let dissolving = false;
        let dissolveStartAt = 0;

        const easeOutCubic = (x) => {
          const c = Math.max(0, Math.min(1, x));
          return 1 - Math.pow(1 - c, 3);
        };

        const beginDissolve = () => {
          if (dissolving) return;
          dissolving = true;
          dissolveStartAt = performance.now();
          overlay.classList.add('dissolving');
          adminIntroTimers.push(setTimeout(() => {
            clearAdminIntroTimers();
            overlay.classList.remove('open', 'dissolving', 'show-seal', 'show-zh', 'show-en', 'seal-impact');
            overlay.setAttribute('aria-hidden', 'true');
            document.documentElement.classList.remove('intro-fullscreen-lock');
            document.body.classList.remove('intro-fullscreen-lock');
          }, 1260));
        };

        overlay.onclick = () => {
          if (performance.now() - startAt > 2000) {
            overlay.onclick = null;
            beginDissolve();
          }
        };

        adminIntroTimers.push(setTimeout(() => overlay.classList.add('open'), 60));

        // Phase 2: 御 Seal slams down with Sơn Lam water-ink ripples
        adminIntroTimers.push(setTimeout(() => {
          sealSlamAt = performance.now();
          overlay.classList.add('show-seal', 'seal-impact');
        }, 1050));

        adminIntroTimers.push(setTimeout(() => {
          overlay.classList.remove('seal-impact');
        }, 1450));

        // Phase 3: Ghost fade up Chinese, then English subtitle
        adminIntroTimers.push(setTimeout(() => overlay.classList.add('show-zh'), 1950));
        adminIntroTimers.push(setTimeout(() => overlay.classList.add('show-en'), 2950));

        // Phase 4: Longer serene hold, then gentle Sơn Lam mist dissolve (~6.15s -> 7.4s)
        adminIntroTimers.push(setTimeout(() => beginDissolve(), 6150));

        const render = (now) => {
          const t = (now - startAt) / 1000;
          ctx.clearRect(0, 0, W, H);

          const cx = W * 0.5;
          const cy = H * 0.45;

          // Soft ambient deep-cyan glow matching Admin profile frame
          const glowA = easeOutCubic(t / 1.5) * 0.22;
          const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, Math.min(W, H) * 0.52);
          glow.addColorStop(0, `rgba(56, 189, 248, ${glowA.toFixed(3)})`);
          glow.addColorStop(0.55, `rgba(14, 116, 144, ${(glowA * 0.36).toFixed(3)})`);
          glow.addColorStop(1, 'rgba(3, 14, 30, 0)');
          ctx.fillStyle = glow;
          ctx.fillRect(0, 0, W, H);

          // Layered midnight-sapphire mountain-mist silhouette at bottom
          ctx.fillStyle = 'rgba(14, 165, 233, 0.08)';
          ctx.beginPath();
          ctx.moveTo(0, H);
          const step = isMob ? 56 : 40;
          for (let x = 0; x <= W + step; x += step) {
            ctx.lineTo(x, H * 0.80 + Math.sin(x * 0.004 + t * 0.20) * 24 + Math.cos(x * 0.0025 - t * 0.14) * 12);
          }
          ctx.lineTo(W, H);
          ctx.closePath();
          ctx.fill();

          // Water-ink ripple rings expanding from 御 seal slam
          if (sealSlamAt > 0) {
            const st = (now - sealSlamAt) / 1000;
            for (let k = 0; k < 3; k++) {
              const rp = Math.max(0, (st - k * 0.22) / 1.8);
              if (rp > 0 && rp < 1) {
                const rad = 36 + easeOutCubic(rp) * Math.min(W, H) * 0.56;
                const a = (1 - rp) * (k === 0 ? 0.56 : 0.30);
                ctx.strokeStyle = k === 0 ? `rgba(186, 230, 253, ${a.toFixed(3)})` : `rgba(56, 189, 248, ${a.toFixed(3)})`;
                ctx.lineWidth = k === 0 ? 2.4 : 1.4;
                ctx.beginPath();
                ctx.arc(cx, cy - 34, rad, 0, Math.PI * 2);
                ctx.stroke();
              }
            }
          }

          // Gently falling translucent Hanzi characters
          const hzIntroP = easeOutCubic(t / 1.1);
          const hzDissolveMul = dissolving ? Math.max(0, 1 - (now - dissolveStartAt) / 1100) : 1;
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          for (let i = 0; i < fallingHanzi.length; i++) {
            const h = fallingHanzi[i];
            const fy = ((h.y + h.vy * t) % (H + 64)) - 32;
            const fx = h.x + Math.sin(t * h.swayFreq + h.phase) * h.swayAmp;
            const edgeFade = Math.min(1, Math.min(fy + 24, H - fy + 24) / (H * 0.16));
            const pulse = 0.78 + 0.22 * Math.sin(t * 1.1 + h.phase);
            const a = Math.max(0, edgeFade) * h.alpha * pulse * hzIntroP * hzDissolveMul;
            if (a <= 0.008) continue;
            ctx.save();
            ctx.translate(fx, fy);
            ctx.rotate(h.rot + Math.sin(t * 0.5 + h.phase) * 0.09 + h.vrot * t * 0.35);
            ctx.font = `400 ${h.size}px "ToneOZ-Tsuipita-TC", "Noto Serif SC", "PingFang SC", serif`;
            ctx.fillStyle = h.isCyan
              ? `rgba(125, 211, 252, ${a.toFixed(3)})`
              : `rgba(224, 242, 254, ${a.toFixed(3)})`;
            ctx.fillText(h.ch, 0, 0);
            ctx.restore();
          }
          ctx.restore();

          // Calm midnight-cyan mist veil during exit dissolve
          if (dissolving) {
            const dt = (now - dissolveStartAt) / 1000;
            const ep = easeOutCubic(dt / 1.1);
            const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.hypot(W, H) * 0.65 * ep + 20);
            g.addColorStop(0, `rgba(186, 230, 253, ${(0.42 * ep).toFixed(3)})`);
            g.addColorStop(0.6, `rgba(14, 116, 144, ${(0.24 * (1 - ep * 0.4)).toFixed(3)})`);
            g.addColorStop(1, 'rgba(3, 14, 30, 0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, W, H);
          }

          adminIntroRaf = requestAnimationFrame(render);
        };

        adminIntroRaf = requestAnimationFrame(render);
      };
    })();

    (function initMoyunV82() {
      // ============================================================
      // 1. TITLES ENGINE V83 (FIXED KEYS + DYNAMIC WORD PREVIEW + PEAK RANK SYNC)
      // ============================================================
      const TITLES_STORAGE_KEY = 'moyun_equipped_titles_v1';
      const MAX_EQUIPPED = 4;

      const HSK_TITLES = [
        { id: 'hsk_1_done', level: 1, label: '墨海初成 · Chinh phục HSK 1', cls: 't-hsk1', hint: 'Hoàn thành toàn bộ lộ trình HSK 1' },
        { id: 'hsk_2_done', level: 2, label: '笔走龙蛇 · Chinh phục HSK 2', cls: 't-hsk2', hint: 'Hoàn thành toàn bộ lộ trình HSK 2' },
        { id: 'hsk_3_done', level: 3, label: '登峰造极 · Chinh phục HSK 3', cls: 't-hsk3', hint: 'Hoàn thành toàn bộ lộ trình HSK 3' },
      ];
      const PRESET_TITLES = [
        { id: 'rk_citrine', label: 'Vào Chiến Trường', cat: 'rank', cls: 't-rank', needSc: 2400, hint: 'Đạt Citrine (2.400 SC)' },
        { id: 'rk_citrine3', label: 'Hoàng Tinh Giả', cat: 'rank', cls: 't-rank', needSc: 8000, hint: 'Đạt Citrine 3 (8.000 SC)' },
        { id: 'rk_vg1', label: 'Tiên Phong', cat: 'rank', cls: 't-rank', needSc: 13500, hint: 'Đạt Vanguard 1 (13.500 SC)' },
        { id: 'rk_sv1', label: 'Thánh Hoàng', cat: 'rank', cls: 't-rank', needSc: 36500, hint: 'Đạt Sovereign 1 (36.500 SC)' },
        { id: 'rk_ap1', label: 'Đỉnh Phong', cat: 'rank', cls: 't-rank', needSc: 61500, hint: 'Đạt Apex 1 (61.500 SC)' },
        { id: 'rk_ap3', label: 'Vô Đối', cat: 'rank', cls: 't-rank', needSc: 70000, hint: 'Đạt Apex 3 (70.000 SC)' },
        { id: 'rk_legend', label: '传奇 · Chí Tôn Truyền Kỳ', cat: 'rank', cls: 't-legend', needSc: 80000, hint: 'Đạt Legend (80.000 SC)' },
        { id: 'sc_10k', label: 'Vạn Điểm', cat: 'sc', cls: 't-sc', needSc: 10000, hint: 'Đạt 10.000 SC' },
        { id: 'sc_25k', label: 'Chiến Thần', cat: 'sc', cls: 't-sc', needSc: 25000, hint: 'Đạt 25.000 SC' },
        { id: 'sc_50k', label: 'Bất Tử Mực', cat: 'sc', cls: 't-sc', needSc: 50000, hint: 'Đạt 50.000 SC' },
      ];

      function getMilestoneTier(n) {
        if (n >= 200) return 200;
        if (n >= 150) return 150;
        if (n >= 100) return 100;
        if (n >= 50) return 50;
        return 0;
      }

      function readProfileSc() {
        try {
          const raw = localStorage.getItem('moyun_user_profile_v2') || localStorage.getItem('moyun_user_profile_v1');
          if (raw) {
            const p = JSON.parse(raw);
            return Math.max(0, Math.floor(Number(p.socialCredits) || 0));
          }
        } catch (_) {}
        return 0;
      }

      function readPracticeCountsPlain() {
        const out = {};
        try {
          const raw = localStorage.getItem('moyun_mastered_v1');
          if (!raw) return out;
          const parsed = JSON.parse(raw);
          if (!parsed || typeof parsed !== 'object') return out;
          const srcObj =
            parsed.practiceCounts && typeof parsed.practiceCounts === 'object'
              ? parsed.practiceCounts
              : parsed.words && typeof parsed.words === 'object'
                ? parsed.words
                : null;
          if (!srcObj) return out;
          Object.entries(srcObj).forEach(([w, val]) => {
            if (!w || !/[\u4e00-\u9fff]/.test(w)) return;
            const c = typeof val === 'number' ? val : (val && Number(val.count)) || 0;
            if (c > 0) out[w] = Math.floor(c);
          });
        } catch (_) {}
        return out;
      }

      function readMistakeCountsPlain() {
        const out = {};
        try {
          if (typeof StarredEngine !== 'undefined' && StarredEngine.getMistakeMap) {
            const m = StarredEngine.getMistakeMap() || {};
            Object.entries(m).forEach(([w, c]) => {
              if (w && /[\u4e00-\u9fff]/.test(w) && Number(c) > 0) out[w] = Math.floor(Number(c));
            });
            return out;
          }
          const raw = localStorage.getItem('moyun_starred_words_v1');
          if (raw) {
            const parsed = JSON.parse(raw);
            const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.list) ? parsed.list : []);
            arr.forEach((it) => {
              if (it && it.char && /[\u4e00-\u9fff]/.test(it.char) && Number(it.wrongCount) > 0) {
                out[it.char] = Math.floor(Number(it.wrongCount));
              }
            });
          }
        } catch (_) {}
        return out;
      }

      function computeUnlockedTitles(scOverride = null) {
        const sc = scOverride !== null ? scOverride : readProfileSc();
        const unlocked = [];

        PRESET_TITLES.forEach((t) => {
          if (sc >= t.needSc) {
            unlocked.push({ id: t.id, label: t.label, cls: t.cls });
          }
        });

        if (scOverride === null) {
          const hskSt = window.__moyunBridge && window.__moyunBridge.getHskCompletionStatus ? window.__moyunBridge.getHskCompletionStatus() : null;
          HSK_TITLES.forEach((ht) => {
            if (hskSt && hskSt[ht.level]) {
              unlocked.push({ id: ht.id, label: ht.label, cls: ht.cls });
            }
          });
          const pMap = readPracticeCountsPlain();
          Object.entries(pMap).forEach(([word, cnt]) => {
            const tier = getMilestoneTier(cnt);
            if (tier > 0) {
              unlocked.push({
                id: `des:${word}:${tier}`,
                label: `Kẻ huỷ diệt từ "${word}"${tier >= 200 ? ' ×200' : tier > 50 ? ` ×${tier}` : ''}`,
                cls: `t-destroy-${tier}`,
              });
            }
          });

          const mMap = readMistakeCountsPlain();
          Object.entries(mMap).forEach(([word, cnt]) => {
            const tier = getMilestoneTier(cnt);
            if (tier > 0) {
              unlocked.push({
                id: `cur:${word}:${tier}`,
                label: `Kẻ bị từ "${word}" huỷ diệt${tier >= 200 ? ' 💀200' : tier > 50 ? ` ×${tier}` : ''}`,
                cls: `t-cursed-${tier}`,
              });
            }
          });
        }
        return unlocked;
      }

      function getTopWordProgress(mapObj) {
        let bestW = '';
        let bestC = 0;
        Object.entries(mapObj || {}).forEach(([w, c]) => {
          if (c > bestC) {
            bestC = c;
            bestW = w;
          }
        });
        return { word: bestW, count: bestC };
      }

      function getPeakRankPayload() {
        let moments = [];
        try {
          const raw = localStorage.getItem('moyun_rank_moments_v1');
          const arr = raw ? JSON.parse(raw) : [];
          if (Array.isArray(arr)) {
            moments = arr
              .filter((m) => m && m.zh && m.en)
              .slice(0, 20)
              .map((m) => ({
                tier: Number(m.tier) || 0,
                zh: String(m.zh),
                en: String(m.en),
                color: String(m.color || '#6b7075'),
                at: m.at || '',
              }));
          }
        } catch (_) {}
        let peak = null;
        moments.forEach((m) => {
          if (!peak || (m.tier || 0) > (peak.tier || 0)) peak = m;
        });
        return { peak, moments };
      }

      function loadEquippedIds() {
        try {
          const raw = localStorage.getItem(TITLES_STORAGE_KEY);
          const arr = raw ? JSON.parse(raw) : [];
          return Array.isArray(arr) ? arr.slice(0, MAX_EQUIPPED) : [];
        } catch (_) {
          return [];
        }
      }

      function saveEquippedIds(ids) {
        try {
          localStorage.setItem(TITLES_STORAGE_KEY, JSON.stringify(ids.slice(0, MAX_EQUIPPED)));
        } catch (_) {}
      }

      function escHtml(s) {
        return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
      }

      function getSyncPayload() {
        const unlocked = computeUnlockedTitles();
        const unlockedMap = new Map(unlocked.map((t) => [t.id, t]));
        const eqIds = loadEquippedIds().filter((id) => unlockedMap.has(id));
        return {
          equipped: eqIds.map((id) => unlockedMap.get(id)),
          unlocked: unlocked.slice(0, 40),
        };
      }

      function renderOwnProfileTitles() {
        const unlocked = computeUnlockedTitles();
        const unlockedMap = new Map(unlocked.map((t) => [t.id, t]));
        const eqIds = loadEquippedIds().filter((id) => unlockedMap.has(id));

        const cardRow = document.getElementById('profile-titles-row');
        if (cardRow) {
          if (eqIds.length > 0) {
            cardRow.classList.remove('hidden');
            cardRow.innerHTML = eqIds
              .map((id) => {
                const t = unlockedMap.get(id);
                return `<span class="title-pill ${escHtml(t.cls)}">${escHtml(t.label)}</span>`;
              })
              .join('');
          } else {
            cardRow.classList.add('hidden');
            cardRow.innerHTML = '';
          }
        }

        const countEl = document.getElementById('profile-titles-count');
        if (countEl) {
          countEl.textContent = `Đang đeo ${eqIds.length}/${MAX_EQUIPPED} danh hiệu · Đã mở khóa ${unlocked.length} danh hiệu`;
        }

        const picker = document.getElementById('profile-title-picker');
        if (!picker) return;
        const sc = readProfileSc();
        const htmlParts = [];

        unlocked.forEach((t) => {
          const isEq = eqIds.includes(t.id);
          htmlParts.push(
            `<button type="button" class="title-pill title-pick-btn ${escHtml(t.cls)} ${isEq ? 'equipped' : ''}" data-tid="${escHtml(t.id)}">${isEq ? '✓ ' : ''}${escHtml(t.label)}</button>`
          );
        });

        // Show locked previews for HSK 1/2/3 completion titles with roadmap progress
        const hskSt = window.__moyunBridge && window.__moyunBridge.getHskCompletionStatus ? window.__moyunBridge.getHskCompletionStatus() : null;
        HSK_TITLES.forEach((ht) => {
          if (!unlockedMap.has(ht.id)) {
            const st = hskSt && hskSt.stats && hskSt.stats[ht.level] ? hskSt.stats[ht.level] : { done: 0, total: 0 };
            const progTxt = st.total > 0 ? ` (${st.done}/${st.total})` : '';
            htmlParts.push(
              `<button type="button" class="title-pill title-pick-btn ${escHtml(ht.cls)} locked" disabled title="${escHtml(ht.hint)}">🔒 ${escHtml(ht.label)}${progTxt}</button>`
            );
          }
        });

        // Show locked preview for "Kẻ huỷ diệt từ" & "Kẻ bị từ ... huỷ diệt" so users track progress toward 50/100/150/200
        const hasDes = unlocked.some((t) => t.id.startsWith('des:'));
        const hasCur = unlocked.some((t) => t.id.startsWith('cur:'));
        if (!hasDes) {
          const topP = getTopWordProgress(readPracticeCountsPlain());
          const sample = topP.word ? `"${topP.word}" (${topP.count}/50)` : '"..." (0/50)';
          htmlParts.push(
            `<button type="button" class="title-pill title-pick-btn t-destroy-50 locked" disabled title="Luyện 1 từ đạt 50/100/150/200 lần để mở khóa">🔒 Kẻ huỷ diệt từ ${escHtml(sample)}</button>`
          );
        }
        if (!hasCur) {
          const topM = getTopWordProgress(readMistakeCountsPlain());
          const sampleM = topM.word ? `"${topM.word}" (${topM.count}/50)` : '"..." (0/50)';
          htmlParts.push(
            `<button type="button" class="title-pill title-pick-btn t-cursed-50 locked" disabled title="Sai 1 từ đạt 50/100/150/200 lần để mở khóa">🔒 Kẻ bị từ ${escHtml(sampleM)} huỷ diệt</button>`
          );
        }

        PRESET_TITLES.forEach((t) => {
          if (sc < t.needSc) {
            htmlParts.push(
              `<button type="button" class="title-pill title-pick-btn locked" disabled title="${escHtml(t.hint)}">🔒 ${escHtml(t.label)} (${t.needSc.toLocaleString('vi-VN')} SC)</button>`
            );
          }
        });

        picker.innerHTML = htmlParts.join('');
        picker.querySelectorAll('.title-pick-btn:not(.locked)').forEach((btn) => {
          btn.addEventListener('click', () => {
            const tid = btn.dataset.tid;
            if (!tid) return;
            const cur = loadEquippedIds().filter((id) => unlockedMap.has(id));
            const idx = cur.indexOf(tid);
            if (idx !== -1) {
              cur.splice(idx, 1);
            } else {
              if (cur.length >= MAX_EQUIPPED) {
                cur.shift();
              }
              cur.push(tid);
            }
            saveEquippedIds(cur);
            renderOwnProfileTitles();
            if (window.MoyunAccount && window.MoyunAccount.scheduleCloudSync) {
              window.MoyunAccount.scheduleCloudSync();
            }
          });
        });
      }

      function validateTitleList(arr, playerSc, hskDoneArr = null) {
        if (!Array.isArray(arr)) return [];
        const scNum = Math.max(0, Math.floor(Number(playerSc) || 0));
        const hskDoneSet = new Set(Array.isArray(hskDoneArr) ? hskDoneArr.map((n) => Number(n)) : []);
        const presetById = new Map(PRESET_TITLES.map((p) => [p.id, p]));
        const seen = new Set();
        const out = [];
        arr.forEach((t) => {
          if (!t || typeof t !== 'object') return;
          const id = String(t.id || '').trim();
          const label = String(t.label || '').trim();
          if (!id || !label || label.includes('undefined') || seen.has(id)) return;
          if (presetById.has(id)) {
            const pDef = presetById.get(id);
            if (scNum < pDef.needSc) return; // Reject stale/unearned preset titles from old Cloud sync
            seen.add(id);
            out.push({ id: pDef.id, label: pDef.label, cls: pDef.cls });
            return;
          }
          const hskDef = HSK_TITLES.find((h) => h.id === id);
          if (hskDef) {
            if (!hskDoneSet.has(hskDef.level)) return; // Reject unearned HSK completion titles
            seen.add(id);
            out.push({ id: hskDef.id, label: hskDef.label, cls: hskDef.cls });
            return;
          }
          // Dynamic word titles: des:<word>:<50|100|150|200> or cur:<word>:<50|100|150|200>
          const m = id.match(/^(des|cur):(.+):(50|100|150|200)$/);
          if (m && /[\u4e00-\u9fff]/.test(m[2])) {
            seen.add(id);
            out.push({
              id,
              label,
              cls: t.cls || (m[1] === 'des' ? `t-destroy-${m[3]}` : `t-cursed-${m[3]}`),
            });
          }
        });
        return out;
      }

      function renderPopout(meta, sc, rowRole) {
        const scNum = Math.max(0, Math.floor(Number(sc) || 0));
        const titlesObj = meta && meta.titles && typeof meta.titles === 'object' ? meta.titles : null;

        const popHskDone = Array.isArray(meta && meta.hskDone) ? meta.hskDone : [];
        const eqList = validateTitleList(titlesObj && titlesObj.equipped, scNum, popHskDone).slice(0, MAX_EQUIPPED);
        let unlList = validateTitleList(titlesObj && titlesObj.unlocked, scNum, popHskDone);
        // Merge in any preset titles legitimately earned by scNum (never adds anything when scNum < 2400)
        const earnedPreset = computeUnlockedTitles(scNum);
        const existingIds = new Set(unlList.map((t) => t.id));
        earnedPreset.forEach((p) => {
          if (!existingIds.has(p.id)) unlList.push(p);
        });

        const rowEl = document.getElementById('popout-titles-row');
        if (rowEl) {
          if (eqList.length > 0) {
            rowEl.classList.remove('hidden');
            rowEl.innerHTML = eqList
              .map((t) => `<span class="title-pill ${escHtml(t.cls || 't-rank')}">${escHtml(t.label)}</span>`)
              .join('');
          } else {
            rowEl.classList.add('hidden');
            rowEl.innerHTML = '';
          }
        }

        const cabBtn = document.getElementById('btn-popout-cabinet');
        const cabDrawer = document.getElementById('popout-cabinet-drawer');
        if (cabBtn && cabDrawer) {
          cabDrawer.classList.add('hidden');
          if (unlList.length > 0) {
            cabBtn.classList.remove('hidden');
            cabBtn.textContent = `🏅 Tủ danh hiệu (${unlList.length})`;
            cabDrawer.innerHTML = unlList
              .map((t) => `<span class="title-pill ${escHtml(t.cls || 't-rank')}">${escHtml(t.label)}</span>`)
              .join('');
            cabBtn.onclick = (e) => {
              if (e) e.stopPropagation();
              const nowOpen = cabDrawer.classList.toggle('hidden') === false;
              cabBtn.textContent = nowOpen ? `🏅 Thu gọn tủ danh hiệu (${unlList.length})` : `🏅 Tủ danh hiệu (${unlList.length})`;
            };
          } else {
            cabBtn.classList.add('hidden');
            cabBtn.textContent = '';
            cabDrawer.innerHTML = '';
            cabBtn.onclick = null;
          }
        }

        // Peak Rank & Rank History on Popout Profile (always shows at least current rank from SC as Peak Rank)
        const peakObj = meta && meta.peakRank && typeof meta.peakRank === 'object' ? meta.peakRank : null;
        const peakMoments = peakObj && Array.isArray(peakObj.moments) ? peakObj.moments.filter((m) => m && m.zh && m.en) : [];
        const curRankObj = window.__moyunGetRankForCredits ? window.__moyunGetRankForCredits(scNum) : null;
        let peakInfo = peakObj && peakObj.peak && peakObj.peak.zh ? peakObj.peak : null;
        if (curRankObj && (!peakInfo || (Number(curRankObj.tier) || 0) >= (Number(peakInfo.tier) || 0))) {
          peakInfo = {
            tier: curRankObj.tier,
            zh: curRankObj.zh,
            en: curRankObj.en,
            color: curRankObj.color,
          };
        }

        const peakRow = document.getElementById('popout-peak-row');
        if (peakRow) {
          if (peakInfo) {
            peakRow.classList.remove('hidden');
            peakRow.innerHTML =
              `<span>巅峰段位 · Peak Rank:</span>` +
              `<span style="color:${escHtml(peakInfo.color || '#cfa126')};">${escHtml(peakInfo.zh)} / ${escHtml(peakInfo.en)}</span>`;
          } else {
            peakRow.classList.add('hidden');
            peakRow.innerHTML = '';
          }
        }

        const peakBtn = document.getElementById('btn-popout-peak-hist');
        const peakDrawer = document.getElementById('popout-peak-drawer');
        if (peakBtn && peakDrawer) {
          peakDrawer.classList.add('hidden');
          if (peakMoments.length > 0) {
            peakBtn.classList.remove('hidden');
            peakBtn.textContent = `📈 Lịch sử lên rank (${peakMoments.length})`;
            peakDrawer.innerHTML = peakMoments
              .map((m) => {
                const dt = m.at ? new Date(m.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' }) : '';
                return `<div class="popout-peak-item">` +
                  `<span style="display:inline-flex;align-items:center;gap:6px;"><span style="width:8px;height:8px;border-radius:50%;background:${escHtml(m.color || '#6b7075')};flex-shrink:0;"></span><strong>${escHtml(m.zh)} / ${escHtml(m.en)}</strong></span>` +
                  `<span class="popout-peak-dt">${escHtml(dt)}</span>` +
                `</div>`;
              })
              .join('');
            peakBtn.onclick = (e) => {
              if (e) e.stopPropagation();
              const nowOpen = peakDrawer.classList.toggle('hidden') === false;
              peakBtn.textContent = nowOpen ? `📈 Thu gọn lịch sử (${peakMoments.length})` : `📈 Lịch sử lên rank (${peakMoments.length})`;
            };
          } else {
            peakBtn.classList.add('hidden');
            peakBtn.textContent = '';
            peakDrawer.innerHTML = '';
            peakBtn.onclick = null;
          }
        }
      }

      window.MoyunTitles = {
        renderOwnProfileTitles,
        renderPopout,
        getSyncPayload,
        getPeakRankPayload,
      };

      const btnOpenProf = document.getElementById('btn-open-profile');
      if (btnOpenProf) {
        btnOpenProf.addEventListener('click', () => setTimeout(renderOwnProfileTitles, 40));
      }
      setTimeout(() => {
        renderOwnProfileTitles();
        if (window.__moyunBridge && window.__moyunBridge.refreshProfileAndLeaderboard) {
          try { window.__moyunBridge.refreshProfileAndLeaderboard(); } catch (_) {}
        }
      }, 900);

      // ============================================================
      // 2. LISTEN MODE ALTERNATIVE SOURCES: YOUTUBE SYNC + NO-AUDIO TIMER
      // ============================================================
      const ytIn = document.getElementById('listen-yt-input');
      const btnLoadYt = document.getElementById('btn-listen-load-yt');
      const btnNoAudio = document.getElementById('btn-listen-no-audio');
      const ytWrap = document.getElementById('listen-yt-mini-wrap');
      const pickedLbl = document.getElementById('listen-picked-audio-name');
      const listenPlayBtn = document.getElementById('btn-listen-play');
      const listenSeek = document.getElementById('listen-seek-bar');
      const listenTimeTxt = document.getElementById('listen-time-txt');
      const listenIcoPlay = document.getElementById('listen-ico-play');
      const listenIcoPause = document.getElementById('listen-ico-pause');
      const listenStage = document.getElementById('listen-lyrics-stage');

      let altMode = 'none';
      let ytPlayer = null;
      let ytReady = false;
      let ytPollId = 0;
      let timerRunning = false;
      let timerCurSec = 0;
      let timerDurSec = 240;
      let timerLastMs = 0;

      function extractYtId(url) {
        const s = String(url || '').trim();
        const m = s.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
        return m ? m[1] : '';
      }

      function fmtT(sec) {
        const s = Math.max(0, Math.floor(sec || 0));
        return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      }

      function highlightListenLyricsAt(curSec) {
        if (!listenStage) return;
        const nodes = Array.from(listenStage.querySelectorAll('.listen-lyric-line'));
        if (!nodes.length) return;
        let activeIdx = -1;
        for (let i = 0; i < nodes.length; i++) {
          const t = parseFloat(nodes[i].dataset.time);
          if (Number.isFinite(t) && t <= curSec + 0.12) activeIdx = i;
        }
        nodes.forEach((n, i) => {
          n.classList.toggle('active', i === activeIdx);
          n.classList.toggle('past', activeIdx >= 0 && i < activeIdx);
        });
        if (activeIdx >= 0 && nodes[activeIdx]) {
          const act = nodes[activeIdx];
          const targetTop = act.offsetTop - listenStage.clientHeight * 0.42;
          listenStage.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
        }
      }

      function stopAltPlayback() {
        altMode = 'none';
        timerRunning = false;
        if (ytPollId) {
          clearInterval(ytPollId);
          ytPollId = 0;
        }
        if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') {
          try { ytPlayer.pauseVideo(); } catch (_) {}
        }
        if (ytWrap) ytWrap.classList.add('hidden');
      }

      const mp3Btn = document.getElementById('btn-listen-pick-mp3');
      if (mp3Btn) mp3Btn.addEventListener('click', stopAltPlayback);

      function startAltLoop() {
        if (ytPollId) clearInterval(ytPollId);
        ytPollId = setInterval(() => {
          if (altMode === 'yt' && ytPlayer && typeof ytPlayer.getCurrentTime === 'function') {
            const cur = ytPlayer.getCurrentTime() || 0;
            const dur = ytPlayer.getDuration() || 0;
            const st = typeof ytPlayer.getPlayerState === 'function' ? ytPlayer.getPlayerState() : -1;
            const playing = st === 1;
            if (listenIcoPlay) listenIcoPlay.style.display = playing ? 'none' : '';
            if (listenIcoPause) listenIcoPause.style.display = playing ? '' : 'none';
            if (listenTimeTxt) listenTimeTxt.textContent = `${fmtT(cur)} / ${fmtT(dur)}`;
            if (listenSeek && dur > 0) {
              const pct = Math.min(100, (cur / dur) * 100);
              listenSeek.value = String(Math.round(pct * 10));
              listenSeek.style.setProperty('--lseek-pct', `${pct}%`);
            }
            if (playing) highlightListenLyricsAt(cur);
          } else if (altMode === 'timer') {
            if (timerRunning) {
              const now = performance.now();
              timerCurSec += (now - timerLastMs) / 1000;
              timerLastMs = now;
              if (timerCurSec >= timerDurSec) {
                timerCurSec = timerDurSec;
                timerRunning = false;
                if (window.MoyunV51 && window.MoyunV51.trackQuest) window.MoyunV51.trackQuest('lrcCompleted', 1);
              }
              highlightListenLyricsAt(timerCurSec);
            }
            if (listenIcoPlay) listenIcoPlay.style.display = timerRunning ? 'none' : '';
            if (listenIcoPause) listenIcoPause.style.display = timerRunning ? '' : 'none';
            if (listenTimeTxt) listenTimeTxt.textContent = `${fmtT(timerCurSec)} / ${fmtT(timerDurSec)}`;
            if (listenSeek && timerDurSec > 0) {
              const pct = Math.min(100, (timerCurSec / timerDurSec) * 100);
              listenSeek.value = String(Math.round(pct * 10));
              listenSeek.style.setProperty('--lseek-pct', `${pct}%`);
            }
          }
        }, 250);
      }

      if (btnNoAudio) {
        btnNoAudio.addEventListener('click', () => {
          stopAltPlayback();
          const audioEl = window.__moyunBridge && window.__moyunBridge.getAudioElement ? window.__moyunBridge.getAudioElement() : null;
          if (audioEl) { try { audioEl.pause(); } catch (_) {} }
          altMode = 'timer';
          timerCurSec = 0;
          const nodes = listenStage ? listenStage.querySelectorAll('.listen-lyric-line') : [];
          let lastT = 210;
          nodes.forEach((n) => {
            const t = parseFloat(n.dataset.time);
            if (Number.isFinite(t) && t > lastT - 15) lastT = Math.ceil(t + 12);
          });
          timerDurSec = lastT;
          timerRunning = true;
          timerLastMs = performance.now();
          if (pickedLbl) pickedLbl.textContent = '⏱ Đang chạy tự cuộn theo lời LRC (không cần MP3)';
          startAltLoop();
        });
      }

      function ensureYtApi(cb) {
        if (window.YT && window.YT.Player) return cb();
        const prev = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
          if (typeof prev === 'function') prev();
          cb();
        };
        if (!document.getElementById('yt-iframe-api-script')) {
          const s = document.createElement('script');
          s.id = 'yt-iframe-api-script';
          s.src = 'https://www.youtube.com/iframe_api';
          document.head.appendChild(s);
        }
      }

      if (btnLoadYt && ytIn) {
        btnLoadYt.addEventListener('click', () => {
          const vid = extractYtId(ytIn.value);
          if (!vid) {
            if (pickedLbl) pickedLbl.textContent = 'Link YouTube chưa hợp lệ (VD: youtu.be/...)';
            return;
          }
          stopAltPlayback();
          const audioEl = window.__moyunBridge && window.__moyunBridge.getAudioElement ? window.__moyunBridge.getAudioElement() : null;
          if (audioEl) { try { audioEl.pause(); } catch (_) {} }
          altMode = 'yt';
          if (ytWrap) ytWrap.classList.remove('hidden');
          if (pickedLbl) pickedLbl.textContent = `▶ Đang phát YouTube (${vid}) · đồng bộ lời LRC`;
          ensureYtApi(() => {
            if (ytPlayer && ytReady && typeof ytPlayer.loadVideoById === 'function') {
              ytPlayer.loadVideoById(vid);
              startAltLoop();
            } else {
              const host = document.getElementById('listen-yt-host');
              if (!host) return;
              host.innerHTML = '';
              ytPlayer = new window.YT.Player('listen-yt-host', {
                videoId: vid,
                playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
                events: {
                  onReady: () => {
                    ytReady = true;
                    startAltLoop();
                  },
                  onStateChange: (ev) => {
                    if (ev && ev.data === 0 && window.MoyunV51 && window.MoyunV51.trackQuest) {
                      window.MoyunV51.trackQuest('lrcCompleted', 1);
                    }
                  },
                },
              });
            }
          });
        });
      }

      if (listenPlayBtn) {
        listenPlayBtn.addEventListener('click', (e) => {
          if (altMode === 'yt' && ytPlayer) {
            e.stopImmediatePropagation();
            const st = ytPlayer.getPlayerState ? ytPlayer.getPlayerState() : -1;
            if (st === 1) ytPlayer.pauseVideo();
            else ytPlayer.playVideo();
          } else if (altMode === 'timer') {
            e.stopImmediatePropagation();
            timerRunning = !timerRunning;
            timerLastMs = performance.now();
          }
        }, true);
      }

      if (listenSeek) {
        listenSeek.addEventListener('input', (e) => {
          const frac = (Number(listenSeek.value) || 0) / 1000;
          if (altMode === 'yt' && ytPlayer && ytPlayer.getDuration) {
            e.stopImmediatePropagation();
            const dur = ytPlayer.getDuration() || 0;
            if (dur > 0) ytPlayer.seekTo(dur * frac, true);
          } else if (altMode === 'timer') {
            e.stopImmediatePropagation();
            timerCurSec = timerDurSec * frac;
            highlightListenLyricsAt(timerCurSec);
          }
        }, true);
      }

      // ============================================================
      // 3. FALLING GAME iOS VIRTUAL KEYBOARD VIEWPORT FIX
      // ============================================================
      if (window.visualViewport) {
        const syncFgViewport = () => {
          const fgScreen = document.getElementById('screen-falling-game');
          if (!fgScreen || fgScreen.classList.contains('hidden')) {
            document.body.classList.remove('fg-kb-open');
            return;
          }
          const vv = window.visualViewport;
          const kbActive = window.innerHeight - vv.height > 110;
          document.body.classList.toggle('fg-kb-open', kbActive);
          if (kbActive) {
            document.documentElement.style.setProperty('--fg-vvh', `${Math.round(vv.height)}px`);
            window.scrollTo(0, 0);
          }
        };
        window.visualViewport.addEventListener('resize', syncFgViewport);
        window.visualViewport.addEventListener('scroll', syncFgViewport);
      }
    })();
