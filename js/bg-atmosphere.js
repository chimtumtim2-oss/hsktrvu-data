/* ============================================================
   MOYUN LIVING INK-WASH BACKGROUND (HIGH GRAPHICS MODE ONLY)
   Classic IIFE · Zero CDN deps · Zero overhead outside "Cao".
   - Strictly gated by isHighQualityActive()
   - Never touches tabs, buttons, cards, modals, header, or portal
   - Never writes transform on [data-depth] slots or #bg-scroll-parallax-wrap
   ============================================================ */
(function () {
  'use strict';

  if (window.__MOYUN_BG_ATMOSPHERE_INIT__) return;
  window.__MOYUN_BG_ATMOSPHERE_INIT__ = true;

  var QUALITY_KEY = 'moyun_bg_quality_v1';
  var HIGH_CLASS = 'moyun-bg-high-active';
  var PALETTE_LERP_MS = 800;
  var WIND_RADIUS = 130;

  var PALETTES = {
    song: {
      petal: [206, 94, 90],
      highlight: [244, 198, 190],
      dust: [212, 168, 72],
      mist: [194, 148, 52],
    },
    article: {
      petal: [82, 146, 118],
      highlight: [178, 218, 198],
      dust: [126, 178, 148],
      mist: [86, 152, 122],
    },
    roadmap: {
      petal: [96, 144, 186],
      highlight: [188, 214, 236],
      dust: [146, 182, 212],
      mist: [110, 154, 192],
    },
    radicals: {
      petal: [174, 62, 58],
      highlight: [224, 146, 140],
      dust: [186, 142, 86],
      mist: [166, 52, 52],
    },
    starred: {
      petal: [126, 130, 216],
      highlight: [200, 202, 246],
      dust: [166, 168, 236],
      mist: [134, 138, 226],
    },
    dev: {
      petal: [104, 104, 112],
      highlight: [184, 184, 194],
      dust: [142, 142, 152],
      mist: [63, 63, 70],
    },
  };

  var reducedMql = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var coarseMql = window.matchMedia ? window.matchMedia('(pointer: coarse)') : null;

  var active = false;
  var rafId = null;
  var lastTs = 0;
  var simTime = 0;

  // Lazy DOM nodes (created only once High mode actually activates)
  var mistEl = null;
  var mistBands = [];
  var canvasEl = null;
  var ctx = null;
  var resizeObs = null;
  var cw = 0;
  var ch = 0;
  var dpr = 1;

  // Safe inner/foreground targets (never [data-depth] or #bg-scroll-parallax-wrap)
  var farTargets = [];
  var midTargets = [];
  var nearTargets = [];

  // Pointer & breeze state
  var mouseNormX = 0;
  var mouseNormY = 0;
  var curNormX = 0;
  var curNormY = 0;
  var mousePxX = -9999;
  var mousePxY = -9999;
  var mouseVx = 0;
  var mouseVy = 0;
  var lastPointerTs = 0;
  var gustStrength = 0;

  // Particle arrays
  var dustMotes = [];
  var petals = [];

  // Palette interpolation state
  var curModeKey = 'song';
  var palFrom = clonePalette(PALETTES.song);
  var palTo = clonePalette(PALETTES.song);
  var palCur = clonePalette(PALETTES.song);
  var palLerpProgress = 1;

  function clonePalette(p) {
    return {
      petal: [p.petal[0], p.petal[1], p.petal[2]],
      highlight: [p.highlight[0], p.highlight[1], p.highlight[2]],
      dust: [p.dust[0], p.dust[1], p.dust[2]],
      mist: [p.mist[0], p.mist[1], p.mist[2]],
    };
  }

  function damp(cur, target, lambda, dt) {
    return cur + (target - cur) * (1 - Math.exp(-lambda * dt));
  }

  function lerpChannel(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpRgbInto(out, a, b, t) {
    out[0] = Math.round(lerpChannel(a[0], b[0], t));
    out[1] = Math.round(lerpChannel(a[1], b[1], t));
    out[2] = Math.round(lerpChannel(a[2], b[2], t));
  }

  function listenMql(mql, cb) {
    if (!mql) return;
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', cb);
    } else if (typeof mql.addListener === 'function') {
      mql.addListener(cb);
    }
  }

  function safeReadQuality() {
    try {
      return window.localStorage.getItem(QUALITY_KEY) || 'standard';
    } catch (_) {
      return 'standard';
    }
  }

  function isCoarsePointer() {
    return Boolean(coarseMql && coarseMql.matches);
  }

  function isRpgOpen() {
    return Boolean(
      document.documentElement.classList.contains('moyun-rpg-open') ||
      (document.body && document.body.classList.contains('moyun-rpg-open'))
    );
  }

  function isHighQualityActive() {
    if (!document.body) return false;
    if (document.body.classList.contains('ultra-ldm-mode')) return false;
    if (document.body.classList.contains('ldm-mode')) return false;
    if (reducedMql && reducedMql.matches) return false;
    if (document.hidden) return false;
    if (isRpgOpen()) return false;

    var activeBtn =
      document.querySelector('#bg-fx-bar [data-bg-quality].active') ||
      document.querySelector('[data-bg-quality].active');
    if (activeBtn) {
      return activeBtn.getAttribute('data-bg-quality') === 'high';
    }
    return safeReadQuality() === 'high';
  }

  function getCurrentModeKey() {
    var m = document.body ? document.body.getAttribute('data-mode') : 'song';
    return m && PALETTES[m] ? m : 'song';
  }

  function snapPaletteToMode(modeKey) {
    var p = PALETTES[modeKey] || PALETTES.song;
    curModeKey = modeKey;
    palFrom = clonePalette(p);
    palTo = clonePalette(p);
    palCur = clonePalette(p);
    palLerpProgress = 1;
    applyMistColor();
  }

  function transitionPaletteToMode(modeKey) {
    var next = modeKey && PALETTES[modeKey] ? modeKey : 'song';
    if (next === curModeKey) return;
    curModeKey = next;
    palFrom = clonePalette(palCur);
    palTo = clonePalette(PALETTES[next]);
    palLerpProgress = 0;
    gustStrength = 1;
  }

  function applyMistColor() {
    if (!mistEl) return;
    mistEl.style.setProperty('--mu-mist-rgb', palCur.mist[0] + ', ' + palCur.mist[1] + ', ' + palCur.mist[2]);
  }

  function collectSafeTargets() {
    farTargets = [];
    midTargets = [];
    nearTargets = [];

    var farSel =
      '.slot-moon-far .art-svg, .slot-article-moon-far .art-svg, .slot-pavilion-far .art-svg, .moongate-frame-svg, .temple-mountains-svg';
    var midSel =
      '.slot-geese-mid .art-svg, .slot-cranes-mid .art-svg, .clouds-edge-svg, .temple-brush-svg, .starred-clouds-svg';
    var nearSel = '.temple-pavilion-svg, .starred-book-svg';

    var fNodes = document.querySelectorAll(farSel);
    for (var i = 0; i < fNodes.length; i++) {
      farTargets.push(fNodes[i]);
    }
    var mNodes = document.querySelectorAll(midSel);
    for (var j = 0; j < mNodes.length; j++) {
      midTargets.push({ el: mNodes[j], phase: j * 1.1 });
    }
    var bgCanvas = document.getElementById('ink-bg-canvas');
    if (bgCanvas) {
      nearTargets.push({ el: bgCanvas, scale: 1.035, phase: 0 });
    }
    var nNodes = document.querySelectorAll(nearSel);
    for (var k = 0; k < nNodes.length; k++) {
      nearTargets.push({ el: nNodes[k], scale: 1, phase: (k + 1) * 1.4 });
    }
  }

  function clearTargetTransforms() {
    var i;
    for (i = 0; i < farTargets.length; i++) {
      farTargets[i].style.transform = '';
    }
    for (i = 0; i < midTargets.length; i++) {
      midTargets[i].el.style.transform = '';
    }
    for (i = 0; i < nearTargets.length; i++) {
      nearTargets[i].el.style.transform = '';
    }
  }

  function ensureDomLayers() {
    var anchor = document.getElementById('ink-bg-canvas');
    if (!mistEl) {
      mistEl = document.getElementById('moyun-bg-mist');
      if (!mistEl) {
        mistEl = document.createElement('div');
        mistEl.id = 'moyun-bg-mist';
        mistEl.setAttribute('aria-hidden', 'true');
        for (var i = 1; i <= 3; i++) {
          var band = document.createElement('div');
          band.className = 'moyun-mist-band moyun-mist-' + i;
          mistEl.appendChild(band);
          mistBands.push(band);
        }
        if (anchor && anchor.parentNode) {
          anchor.parentNode.insertBefore(mistEl, anchor);
        } else {
          document.body.insertBefore(mistEl, document.body.firstChild);
        }
      } else {
        mistBands = Array.prototype.slice.call(mistEl.querySelectorAll('.moyun-mist-band'));
      }
    }

    if (!canvasEl) {
      canvasEl = document.getElementById('moyun-bg-atmosphere');
      if (!canvasEl) {
        canvasEl = document.createElement('canvas');
        canvasEl.id = 'moyun-bg-atmosphere';
        canvasEl.setAttribute('aria-hidden', 'true');
        if (anchor && anchor.parentNode) {
          anchor.parentNode.insertBefore(canvasEl, anchor.nextSibling);
        } else {
          document.body.insertBefore(canvasEl, document.body.firstChild);
        }
      }
      ctx = canvasEl.getContext('2d');
    }
  }

  function resizeCanvas() {
    if (!canvasEl || !ctx) return;
    cw = Math.max(1, window.innerWidth || document.documentElement.clientWidth || 1);
    ch = Math.max(1, window.innerHeight || document.documentElement.clientHeight || 1);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvasEl.width = Math.floor(cw * dpr);
    canvasEl.height = Math.floor(ch * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles() {
    var w = Math.max(1, cw || window.innerWidth || 1440);
    var h = Math.max(1, ch || window.innerHeight || 900);

    // 11 Far sunlit dust motes (1.2px - 2.5px)
    dustMotes = [];
    for (var i = 0; i < 11; i++) {
      var fx = ((i * 0.61803398875) + 0.09) % 1;
      var fy = ((i * 0.38196601125) + 0.14) % 1;
      dustMotes.push({
        x: fx * w,
        y: fy * h,
        r: 1.2 + (i % 5) * 0.32,
        vx: 3.2 + (i % 3) * 1.4,
        vy: -2.4 - (i % 4) * 1.1,
        swayAmp: 6 + (i % 3) * 3,
        swayFreq: 0.42 + (i % 4) * 0.11,
        phase: i * 1.23,
        alphaBase: 0.16 + (i % 4) * 0.06,
        alphaFreq: 0.55 + (i % 3) * 0.18,
      });
    }

    // 8 Near plum blossom petals (bezier, 3D flip scaleX, mouse wind)
    petals = [];
    for (var j = 0; j < 8; j++) {
      var pfx = ((j * 0.7548776662) + 0.11) % 1;
      var pfy = ((j * 0.5698402909) + 0.05) % 1;
      petals.push({
        x: pfx * w,
        y: pfy * h,
        vx: 14 + (j % 3) * 5.5,
        vy: 19 + (j % 4) * 4.5,
        wx: 0,
        wy: 0,
        size: 6.8 + (j % 3) * 1.7,
        rot: (j * 43) % 360 * (Math.PI / 180),
        rotSpeed: (j % 2 === 0 ? 1 : -1) * (0.48 + (j % 3) * 0.16),
        flipPhase: j * 0.94,
        flipSpeed: 0.95 + (j % 3) * 0.28,
        swayAmp: 15 + (j % 3) * 5,
        swayFreq: 0.58 + (j % 4) * 0.14,
        phase: j * 1.67,
        alpha: 0.34 + (j % 3) * 0.09,
      });
    }
  }

  function drawPetal(p, rgb, hiRgb) {
    var s = p.size;
    var flipX = Math.cos(p.flipPhase) * 0.72 + 0.28;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(flipX, 1);

    // Organic notched plum-blossom petal drawn with cubic Beziers
    ctx.beginPath();
    ctx.moveTo(0, s * 0.92);
    ctx.bezierCurveTo(-s * 0.78, s * 0.56, -s * 0.92, -s * 0.42, -s * 0.18, -s * 0.88);
    ctx.bezierCurveTo(-s * 0.05, -s * 0.68, s * 0.05, -s * 0.68, s * 0.18, -s * 0.88);
    ctx.bezierCurveTo(s * 0.92, -s * 0.42, s * 0.78, s * 0.56, 0, s * 0.92);
    ctx.closePath();

    var grad = ctx.createLinearGradient(0, -s * 0.9, 0, s * 0.9);
    grad.addColorStop(0, 'rgba(' + hiRgb[0] + ',' + hiRgb[1] + ',' + hiRgb[2] + ',' + (p.alpha * 0.85).toFixed(3) + ')');
    grad.addColorStop(0.58, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + p.alpha.toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + (p.alpha * 0.28).toFixed(3) + ')');
    ctx.fillStyle = grad;
    ctx.fill();

    // Delicate inner vein highlight
    ctx.beginPath();
    ctx.moveTo(0, s * 0.7);
    ctx.quadraticCurveTo(s * 0.08, 0, 0, -s * 0.46);
    ctx.strokeStyle = 'rgba(' + hiRgb[0] + ',' + hiRgb[1] + ',' + hiRgb[2] + ',' + (p.alpha * 0.45).toFixed(3) + ')';
    ctx.lineWidth = 0.75;
    ctx.stroke();

    ctx.restore();
  }

  function stepFrame(now) {
    rafId = null;
    if (!active) return;

    if (!lastTs) lastTs = now;
    var dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
    lastTs = now;
    simTime += dt;

    // Palette lerp (800ms on mode switch)
    if (palLerpProgress < 1) {
      palLerpProgress = Math.min(1, palLerpProgress + (dt * 1000) / PALETTE_LERP_MS);
      var eased = 1 - Math.pow(1 - palLerpProgress, 3);
      lerpRgbInto(palCur.petal, palFrom.petal, palTo.petal, eased);
      lerpRgbInto(palCur.highlight, palFrom.highlight, palTo.highlight, eased);
      lerpRgbInto(palCur.dust, palFrom.dust, palTo.dust, eased);
      lerpRgbInto(palCur.mist, palFrom.mist, palTo.mist, eased);
      applyMistColor();
    }

    // Decay seasonal gust & mouse velocity
    gustStrength = damp(gustStrength, 0, 1.35, dt);
    mouseVx = damp(mouseVx, 0, 7.5, dt);
    mouseVy = damp(mouseVy, 0, 7.5, dt);

    // Smooth mouse parallax input (disabled on touch devices)
    var coarse = isCoarsePointer();
    var targetX = coarse ? 0 : mouseNormX;
    var targetY = coarse ? 0 : mouseNormY;
    curNormX = damp(curNormX, targetX, 4.8, dt);
    curNormY = damp(curNormY, targetY, 4.8, dt);

    // 1. Apply 2.5D Parallax & Gentle Breeze to safe SVG/canvas layers
    var i;
    var farX = (-curNormX * 3.5).toFixed(2);
    var farY = (-curNormY * 2.8).toFixed(2);
    for (i = 0; i < farTargets.length; i++) {
      farTargets[i].style.transform = 'translate3d(' + farX + 'px,' + farY + 'px,0)';
    }

    var midX = (-curNormX * 5.5).toFixed(2);
    var midY = (-curNormY * 4.2).toFixed(2);
    for (i = 0; i < midTargets.length; i++) {
      var mt = midTargets[i];
      var midRot = (Math.sin(simTime * 0.72 + mt.phase) * 0.18).toFixed(3);
      mt.el.style.transform = 'translate3d(' + midX + 'px,' + midY + 'px,0) rotate(' + midRot + 'deg)';
    }

    var nearX = (-curNormX * 8.5).toFixed(2);
    var nearY = (-curNormY * 6.5).toFixed(2);
    var breezeOmega = (Math.PI * 2) / 9; // ~9s calm sinusoidal period
    for (i = 0; i < nearTargets.length; i++) {
      var nt = nearTargets[i];
      var nearRot = (Math.sin(simTime * breezeOmega + nt.phase) * (0.45 + gustStrength * 0.25)).toFixed(3);
      var scaleStr = nt.scale !== 1 ? ' scale(' + nt.scale + ')' : '';
      nt.el.style.transform = 'translate3d(' + nearX + 'px,' + nearY + 'px,0) rotate(' + nearRot + 'deg)' + scaleStr;
    }

    // 2. Drift 3 faint radial-gradient mist bands (zero filter: blur)
    if (mistBands.length >= 3) {
      mistBands[0].style.transform =
        'translate3d(' +
        (Math.sin(simTime * 0.24) * 32 - curNormX * 10).toFixed(1) + 'px,' +
        (Math.cos(simTime * 0.19) * 20 - curNormY * 7).toFixed(1) + 'px,0)';
      mistBands[1].style.transform =
        'translate3d(' +
        (Math.cos(simTime * 0.21 + 1.2) * 36 - curNormX * 14).toFixed(1) + 'px,' +
        (Math.sin(simTime * 0.17 + 0.6) * 24 - curNormY * 9).toFixed(1) + 'px,0)';
      mistBands[2].style.transform =
        'translate3d(' +
        (Math.sin(simTime * 0.18 + 2.4) * 40 - curNormX * 8).toFixed(1) + 'px,' +
        (Math.cos(simTime * 0.23 + 0.9) * 16 - curNormY * 6).toFixed(1) + 'px,0)';
    }

    // 3. Render Canvas 2D dust motes & plum petals
    if (ctx && cw > 0 && ch > 0) {
      ctx.clearRect(0, 0, cw, ch);

      var dRgb = palCur.dust;
      var pad = 28;

      for (i = 0; i < dustMotes.length; i++) {
        var d = dustMotes[i];
        d.x += (d.vx + gustStrength * 26 + Math.sin(simTime * d.swayFreq + d.phase) * d.swayAmp * 0.35) * dt;
        d.y += (d.vy + Math.cos(simTime * d.swayFreq * 0.8 + d.phase) * 1.4) * dt;

        if (d.x > cw + pad) d.x = -pad;
        else if (d.x < -pad) d.x = cw + pad;
        if (d.y < -pad) d.y = ch + pad;
        else if (d.y > ch + pad) d.y = -pad;

        var da = d.alphaBase * (0.68 + 0.32 * Math.sin(simTime * d.alphaFreq + d.phase));
        var dg = ctx.createRadialGradient(d.x, d.y, 0, d.x, d.y, d.r * 2.1);
        dg.addColorStop(0, 'rgba(' + dRgb[0] + ',' + dRgb[1] + ',' + dRgb[2] + ',' + da.toFixed(3) + ')');
        dg.addColorStop(1, 'rgba(' + dRgb[0] + ',' + dRgb[1] + ',' + dRgb[2] + ',0)');
        ctx.fillStyle = dg;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      var pRgb = palCur.petal;
      var hiRgb = palCur.highlight;
      for (i = 0; i < petals.length; i++) {
        var p = petals[i];
        // Smooth cursor wind deflection within ~130px radius (desktop only)
        if (!coarse && mousePxX > -900) {
          var dx = p.x - mousePxX;
          var dy = p.y - mousePxY;
          var distSq = dx * dx + dy * dy;
          if (distSq > 1 && distSq < WIND_RADIUS * WIND_RADIUS) {
            var dist = Math.sqrt(distSq);
            var falloff = 1 - dist / WIND_RADIUS;
            var push = falloff * falloff;
            p.wx += ((dx / dist) * 58 + mouseVx * 0.16) * push * dt;
            p.wy += ((dy / dist) * 42 + mouseVy * 0.16) * push * dt;
          }
        }
        p.wx = damp(p.wx, 0, 2.4, dt);
        p.wy = damp(p.wy, 0, 2.4, dt);

        var swayX = Math.sin(simTime * p.swayFreq + p.phase) * p.swayAmp * 0.65;
        p.x += (p.vx + gustStrength * 52 + swayX + p.wx) * dt;
        p.y += (p.vy + gustStrength * 8 + p.wy) * dt;
        p.rot += (p.rotSpeed + gustStrength * 0.6) * dt;
        p.flipPhase += p.flipSpeed * dt;

        if (p.x > cw + pad) p.x = -pad;
        else if (p.x < -pad) p.x = cw + pad;
        if (p.y > ch + pad) {
          p.y = -pad;
          p.wx = 0;
          p.wy = 0;
        } else if (p.y < -pad) {
          p.y = ch + pad;
        }

        drawPetal(p, pRgb, hiRgb);
      }
    }

    rafId = window.requestAnimationFrame(stepFrame);
  }

  function activate() {
    if (active) return;
    active = true;

    ensureDomLayers();
    collectSafeTargets();
    snapPaletteToMode(getCurrentModeKey());
    if (!document.documentElement.classList.contains(HIGH_CLASS)) {
      document.documentElement.classList.add(HIGH_CLASS);
    }

    if (mistEl) mistEl.style.display = '';
    if (canvasEl) canvasEl.style.display = '';

    resizeCanvas();
    if (!dustMotes.length || !petals.length) initParticles();

    if (typeof window.ResizeObserver === 'function' && !resizeObs) {
      resizeObs = new window.ResizeObserver(function () {
        if (active) resizeCanvas();
      });
      resizeObs.observe(document.documentElement);
    }

    lastTs = 0;
    if (!rafId) {
      rafId = window.requestAnimationFrame(stepFrame);
    }
  }

  function deactivate() {
    var hasHighClass = document.documentElement.classList.contains(HIGH_CLASS);
    if (!active && !hasHighClass && !rafId && !resizeObs) return;

    var wasActive = active;
    active = false;

    if (rafId) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
    lastTs = 0;

    if (resizeObs) {
      resizeObs.disconnect();
      resizeObs = null;
    }

    if (hasHighClass) {
      document.documentElement.classList.remove(HIGH_CLASS);
    }

    if (mistEl) mistEl.style.display = 'none';
    if (canvasEl) {
      canvasEl.style.display = 'none';
      if (ctx) ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);
    }

    if (wasActive) {
      clearTargetTransforms();
    }

    curNormX = 0;
    curNormY = 0;
    mouseNormX = 0;
    mouseNormY = 0;
    mousePxX = -9999;
    mousePxY = -9999;
    mouseVx = 0;
    mouseVy = 0;
    gustStrength = 0;
  }

  function syncActiveState() {
    if (isHighQualityActive()) {
      activate();
    } else {
      deactivate();
    }
  }

  function init() {
    if (!document.body) return;

    // Mouse tracking (inert unless active && desktop)
    document.addEventListener(
      'pointermove',
      function (e) {
        if (!active || isCoarsePointer() || e.pointerType !== 'mouse') return;
        var vw = window.innerWidth || 1;
        var vh = window.innerHeight || 1;
        mouseNormX = Math.max(-1, Math.min(1, (e.clientX / vw) * 2 - 1));
        mouseNormY = Math.max(-1, Math.min(1, (e.clientY / vh) * 2 - 1));

        var now = performance.now();
        if (lastPointerTs > 0 && mousePxX > -900) {
          var dt = Math.max(0.008, (now - lastPointerTs) / 1000);
          mouseVx = Math.max(-600, Math.min(600, (e.clientX - mousePxX) / dt));
          mouseVy = Math.max(-600, Math.min(600, (e.clientY - mousePxY) / dt));
        }
        mousePxX = e.clientX;
        mousePxY = e.clientY;
        lastPointerTs = now;
      },
      { passive: true }
    );

    document.documentElement.addEventListener(
      'pointerleave',
      function () {
        mouseNormX = 0;
        mouseNormY = 0;
        mousePxX = -9999;
        mousePxY = -9999;
        mouseVx = 0;
        mouseVy = 0;
      },
      { passive: true }
    );

    // Quality / RPG / Mode observers
    var fxBar = document.getElementById('bg-fx-bar');
    if (fxBar) {
      var fxObs = new MutationObserver(syncActiveState);
      fxObs.observe(fxBar, {
        attributes: true,
        attributeFilter: ['class', 'aria-pressed'],
        subtree: true,
      });
    }

    var lastRpgOpen = isRpgOpen();
    var htmlObs = new MutationObserver(function () {
      var nowRpgOpen = isRpgOpen();
      if (nowRpgOpen !== lastRpgOpen) {
        lastRpgOpen = nowRpgOpen;
        syncActiveState();
      }
    });
    htmlObs.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    var bodyObs = new MutationObserver(function (mutations) {
      var needSync = false;
      var modeChanged = false;
      for (var i = 0; i < mutations.length; i++) {
        if (mutations[i].attributeName === 'class') needSync = true;
        if (mutations[i].attributeName === 'data-mode') modeChanged = true;
      }
      if (needSync) syncActiveState();
      if (modeChanged && active) {
        transitionPaletteToMode(getCurrentModeKey());
      }
    });
    bodyObs.observe(document.body, {
      attributes: true,
      attributeFilter: ['class', 'data-mode'],
    });

    document.addEventListener(
      'click',
      function (e) {
        if (e.target && e.target.closest && e.target.closest('[data-bg-quality]')) {
          if (typeof window.queueMicrotask === 'function') {
            window.queueMicrotask(syncActiveState);
          }
          window.requestAnimationFrame(syncActiveState);
        }
      },
      true
    );

    window.addEventListener('storage', function (e) {
      if (!e || e.key === QUALITY_KEY || e.key === null) {
        syncActiveState();
      }
    });

    document.addEventListener('visibilitychange', syncActiveState);
    listenMql(reducedMql, syncActiveState);
    listenMql(coarseMql, function () {
      if (active && isCoarsePointer()) {
        curNormX = 0;
        curNormY = 0;
        mouseNormX = 0;
        mouseNormY = 0;
        mousePxX = -9999;
        mousePxY = -9999;
      }
    });

    syncActiveState();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})();
