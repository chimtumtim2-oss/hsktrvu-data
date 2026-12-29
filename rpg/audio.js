(() => {
  'use strict';

  function createAudioEngine() {
    let ac = null;
    let masterGain = null;
    let bgmBus = null;
    let sfxBus = null;
    let dryGain = null;
    let wetGain = null;
    let convolver = null;
    let compressor = null;

    let muted = false;
    let bgmVol = 0.60;
    let sfxVol = 0.90;
    let episodeId = 1;
    let currentBgmKey = 'off';
    let wantedBgmKey = 'off';
    let bgmCutoffHz = 2200;
    let unlocked = false;
    let lastBlipAt = 0;

    // Every persistent loop stores { nodes: AudioNode[], timers: number[], gain: GainNode|null, panner: StereoPannerNode|null }
    const activeLoops = new Map();
    const oneShotTimers = new Set();

    function sched(fn, ms) {
      const id = setTimeout(() => {
        oneShotTimers.delete(id);
        fn();
      }, ms);
      oneShotTimers.add(id);
      return id;
    }

    function clearOneShotTimers() {
      oneShotTimers.forEach((id) => clearTimeout(id));
      oneShotTimers.clear();
    }

    function buildCorridorIR(ctx, durSec = 1.3, decay = 2.6) {
      const len = Math.floor(ctx.sampleRate * durSec);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = buf.getChannelData(ch);
        for (let i = 0; i < len; i++) {
          const t = i / len;
          const env = Math.pow(1 - t, decay);
          // Subtle early corridor reflection flutter + diffuse tail
          const early = (i === Math.floor(ctx.sampleRate * 0.042) || i === Math.floor(ctx.sampleRate * 0.088)) ? 0.45 : 0;
          data[i] = ((Math.random() * 2 - 1) * env * 0.65) + early * (ch === 0 ? 1 : -0.9);
        }
      }
      return buf;
    }

    function ensureContext() {
      if (ac) return ac;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      ac = new Ctx();

      compressor = ac.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-14, ac.currentTime);
      compressor.knee.setValueAtTime(12, ac.currentTime);
      compressor.ratio.setValueAtTime(4, ac.currentTime);
      compressor.attack.setValueAtTime(0.008, ac.currentTime);
      compressor.release.setValueAtTime(0.18, ac.currentTime);

      masterGain = ac.createGain();
      masterGain.gain.setValueAtTime(muted ? 0 : 1, ac.currentTime);

      dryGain = ac.createGain();
      dryGain.gain.setValueAtTime(0.78, ac.currentTime);

      wetGain = ac.createGain();
      wetGain.gain.setValueAtTime(0.22, ac.currentTime);

      convolver = ac.createConvolver();
      convolver.buffer = buildCorridorIR(ac, 1.3, 2.5);

      bgmBus = ac.createGain();
      bgmBus.gain.setValueAtTime(bgmVol, ac.currentTime);

      sfxBus = ac.createGain();
      sfxBus.gain.setValueAtTime(sfxVol, ac.currentTime);

      bgmBus.connect(dryGain);
      bgmBus.connect(convolver);
      sfxBus.connect(dryGain);
      sfxBus.connect(convolver);

      convolver.connect(wetGain);
      dryGain.connect(compressor);
      wetGain.connect(compressor);
      compressor.connect(masterGain);
      masterGain.connect(ac.destination);

      return ac;
    }

    function applyVolumes() {
      if (!ac) return;
      const now = ac.currentTime;
      if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : 1, now, 0.02);
      if (bgmBus) bgmBus.gain.setTargetAtTime(bgmVol, now, 0.03);
      if (sfxBus) sfxBus.gain.setTargetAtTime(sfxVol, now, 0.03);
    }

    function unlock() {
      const ctx = ensureContext();
      if (!ctx) return;
      if (ctx.state === 'suspended') {
        ctx.resume().then(() => {
          unlocked = true;
          if (wantedBgmKey && wantedBgmKey !== 'off' && !activeLoops.has('bgm')) {
            startBgmTrack(wantedBgmKey, 0.8);
          }
        }).catch(() => {});
      } else {
        unlocked = true;
        if (wantedBgmKey && wantedBgmKey !== 'off' && !activeLoops.has('bgm')) {
          startBgmTrack(wantedBgmKey, 0.8);
        }
      }
    }

    function stopLoop(key, fadeSec = 0.35) {
      const rec = activeLoops.get(key);
      if (!rec) return;
      activeLoops.delete(key);
      rec.timers.forEach((id) => clearInterval(id));
      rec.timeouts.forEach((id) => clearTimeout(id));
      const ctx = ac;
      const f = Math.max(0.02, fadeSec);
      if (ctx && rec.gain) {
        try {
          const now = ctx.currentTime;
          rec.gain.gain.cancelScheduledValues(now);
          rec.gain.gain.setValueAtTime(Math.max(0.0001, rec.gain.gain.value || 0.0001), now);
          rec.gain.gain.exponentialRampToValueAtTime(0.0001, now + f);
        } catch (_) {}
      }
      const killNodes = () => {
        rec.nodes.forEach((n) => {
          try { if (typeof n.stop === 'function') n.stop(); } catch (_) {}
          try { if (typeof n.disconnect === 'function') n.disconnect(); } catch (_) {}
        });
      };
      if (f > 0.04) sched(killNodes, Math.round(f * 1000) + 45);
      else killNodes();
    }

    function stopAllLoops(fadeSec = 0.15) {
      Array.from(activeLoops.keys()).forEach((k) => stopLoop(k, fadeSec));
      currentBgmKey = 'off';
    }

    function makeNoiseBuffer(ctx, sec) {
      const len = Math.max(64, Math.floor(ctx.sampleRate * sec));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      return buf;
    }

    function playTone(freq, dur, type = 'sine', gainVal = 0.14, delay = 0, slideTo = null, bus = 'sfx', extraWet = 0, panVal = 0) {
      const ctx = ensureContext();
      if (!ctx || ctx.state === 'suspended' || muted) return;
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, freq), t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, gainVal), t0 + Math.min(0.015, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      let outNode = g;
      if (panVal !== 0 && typeof ctx.createStereoPanner === 'function') {
        const pan = ctx.createStereoPanner();
        pan.pan.setValueAtTime(Math.max(-1, Math.min(1, panVal)), t0);
        g.connect(pan);
        outNode = pan;
      }
      osc.connect(g);
      const targetBus = bus === 'bgm' ? bgmBus : sfxBus;
      outNode.connect(targetBus);
      if (extraWet > 0 && convolver) {
        const eg = ctx.createGain();
        eg.gain.setValueAtTime(extraWet, t0);
        outNode.connect(eg);
        eg.connect(convolver);
      }
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    function playNoise(dur, filterFreq = 1200, gainVal = 0.14, delay = 0, q = 1.0, filterType = 'bandpass', bus = 'sfx', extraWet = 0) {
      const ctx = ensureContext();
      if (!ctx || ctx.state === 'suspended' || muted) return;
      const t0 = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer(ctx, Math.min(2.0, dur + 0.05));
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(filterFreq, t0);
      flt.Q.setValueAtTime(q, t0);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, gainVal), t0 + Math.min(0.015, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      src.connect(flt);
      flt.connect(g);
      const targetBus = bus === 'bgm' ? bgmBus : sfxBus;
      g.connect(targetBus);
      if (extraWet > 0 && convolver) {
        const eg = ctx.createGain();
        eg.gain.setValueAtTime(extraWet, t0);
        g.connect(eg);
        eg.connect(convolver);
      }
      src.start(t0);
      src.stop(t0 + dur + 0.03);
    }

    // ============================================================
    // 5-LAYER DYNAMIC HORROR BGM (1.5s CROSSFADE + EPISODE TINTS)
    // ============================================================
    function startBgmTrack(key, fadeSec = 1.5) {
      wantedBgmKey = key;
      if (key === 'off') {
        stopLoop('bgm', fadeSec);
        currentBgmKey = 'off';
        return;
      }
      const ctx = ensureContext();
      if (!ctx || ctx.state === 'suspended') {
        currentBgmKey = key;
        return;
      }
      if (currentBgmKey === key && activeLoops.has('bgm')) return;

      // Crossfade old bgm cleanly under a retiring key
      if (activeLoops.has('bgm')) {
        const old = activeLoops.get('bgm');
        activeLoops.delete('bgm');
        const retireKey = `bgm_old_${Date.now()}_${Math.random()}`;
        activeLoops.set(retireKey, old);
        stopLoop(retireKey, fadeSec);
      }

      currentBgmKey = key;
      const now = ctx.currentTime;
      const rec = { nodes: [], timers: [], timeouts: [], gain: null, filter: null, panner: null };
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(1.0, now + Math.max(0.15, fadeSec));

      const flt = ctx.createBiquadFilter();
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(bgmCutoffHz, now);
      flt.connect(g);
      g.connect(bgmBus);
      rec.gain = g;
      rec.filter = flt;
      rec.nodes.push(flt, g);

      const addDrone = (freq, type, amp, lfoHz = 0, lfoDepth = 0, detuneCents = 0) => {
        const o = ctx.createOscillator();
        const og = ctx.createGain();
        o.type = type;
        o.frequency.setValueAtTime(freq, now);
        if (detuneCents) o.detune.setValueAtTime(detuneCents, now);
        og.gain.setValueAtTime(amp, now);
        if (lfoHz > 0) {
          const lfo = ctx.createOscillator();
          const lg = ctx.createGain();
          lfo.frequency.setValueAtTime(lfoHz, now);
          lg.gain.setValueAtTime(lfoDepth, now);
          lfo.connect(lg);
          lg.connect(o.frequency);
          lfo.start(now);
          rec.nodes.push(lfo, lg);
        }
        o.connect(og);
        og.connect(flt);
        o.start(now);
        rec.nodes.push(o, og);
      };

      const addWindLayer = (freq, amp) => {
        const src = ctx.createBufferSource();
        src.buffer = makeNoiseBuffer(ctx, 2.0);
        src.loop = true;
        const wf = ctx.createBiquadFilter();
        wf.type = 'bandpass';
        wf.frequency.setValueAtTime(freq, now);
        wf.Q.setValueAtTime(2.0, now);
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(amp, now);
        src.connect(wf);
        wf.connect(wg);
        wg.connect(flt);
        src.start(now);
        rec.nodes.push(src, wf, wg);
      };

      if (key === 'title') {
        // Detuned haunted music box (D minor pentatonic: D5, F5, G5, A5, C6) over soft night wind
        addWindLayer(290, 0.045);
        addDrone(73.42, 'sine', 0.07, 0.12, 1.2);
        const notes = [587.33, 698.46, 783.99, 880.0, 1046.5, 880.0, 698.46, 659.25];
        let step = 0;
        const playBoxNote = () => {
          if (!activeLoops.has('bgm') || currentBgmKey !== 'title' || muted || ctx.state !== 'running') return;
          const n = notes[step % notes.length];
          step++;
          const detune = (Math.random() < 0.45 ? 1 : -1) * (4 + Math.random() * 4);
          const o = ctx.createOscillator();
          const og = ctx.createGain();
          const t0 = ctx.currentTime;
          o.type = 'triangle';
          o.frequency.setValueAtTime(n, t0);
          o.detune.setValueAtTime(detune, t0);
          og.gain.setValueAtTime(0.0001, t0);
          og.gain.linearRampToValueAtTime(0.068, t0 + 0.014);
          og.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.45);
          o.connect(og);
          og.connect(flt);
          if (convolver) {
            const wg = ctx.createGain();
            wg.gain.setValueAtTime(0.38, t0);
            og.connect(wg);
            wg.connect(convolver);
          }
          o.start(t0);
          o.stop(t0 + 1.5);
        };
        playBoxNote();
        rec.timers.push(setInterval(playBoxNote, 1380));
      } else if (key === 'calm') {
        // Pre-00:00 eerie stillness: quiet night wind + low cold pad + 1Hz wall clock tick + episode tint
        addWindLayer(240, 0.038);
        addDrone(65.41, 'sine', 0.065, 0.1, 0.9);
        addDrone(98.0, 'triangle', 0.025, 0.08, 0.6);
        if (episodeId === 4) {
          // Ep4 Server 307 steady low server fan hum
          addDrone(118, 'sawtooth', 0.018, 0.4, 1.5);
          addWindLayer(520, 0.022);
        }
        let tickOdd = false;
        rec.timers.push(setInterval(() => {
          if (!activeLoops.has('bgm') || currentBgmKey !== 'calm' || muted || ctx.state !== 'running') return;
          tickOdd = !tickOdd;
          playTone(tickOdd ? 1180 : 940, 0.024, 'triangle', 0.032, 0, tickOdd ? 720 : 580, 'bgm');
        }, 1000));
        if (episodeId === 2) {
          // Ep2 Ward 502 distant ECG hospital monitor beep every 3.5s
          rec.timers.push(setInterval(() => {
            if (!activeLoops.has('bgm') || currentBgmKey !== 'calm' || muted || ctx.state !== 'running') return;
            playTone(1040, 0.09, 'sine', 0.035, 0, null, 'bgm', 0.25);
          }, 3500));
        }
      } else if (key === 'bloodmoon') {
        // Blood Moon Dark Ambient: deep pulsing sub-bass + cold eerie bowed strings + rare sparse dark chime
        flt.frequency.setValueAtTime(Math.min(bgmCutoffHz, 680), now);
        addDrone(46.25, 'sine', 0.14, 0.24, 2.2);
        addDrone(92.5, 'sawtooth', 0.045, 0.16, 1.5, -6);
        addDrone(138.59, 'triangle', 0.04, 0.19, 1.8, 7);
        addWindLayer(310, 0.048);
        const darkNotes = [293.66, 311.13, 220.0, 207.65, 349.23];
        rec.timers.push(setInterval(() => {
          if (!activeLoops.has('bgm') || currentBgmKey !== 'bloodmoon' || muted || ctx.state !== 'running') return;
          if (Math.random() > 0.58) return;
          const fn = darkNotes[Math.floor(Math.random() * darkNotes.length)];
          playTone(fn, 2.1, 'sine', 0.042, 0, fn * 0.985, 'bgm', 0.45);
        }, 3800));
      } else if (key === 'tension') {
        // High-urgency Defense / Zombie Rush / Boss: racing heartbeat (78 -> 125 BPM) + pulsing bass
        addDrone(55, 'sawtooth', 0.08, 2.2, 3.5);
        addDrone(82.41, 'triangle', 0.055, 1.5, 2.0, -9);
        let beatStep = 0;
        const scheduleBeat = () => {
          if (!activeLoops.has('bgm') || currentBgmKey !== 'tension') return;
          if (!muted && ctx.state === 'running') {
            playTone(58, 0.12, 'sine', 0.22, 0, 34, 'bgm');
            playTone(52, 0.14, 'sine', 0.16, 0.16, 28, 'bgm');
            if (beatStep % 2 === 0) playTone(110, 0.08, 'sawtooth', 0.055, 0.02, 72, 'bgm');
          }
          beatStep++;
          const bpm = Math.min(125, 82 + beatStep * 2.2);
          const nextMs = Math.round(60000 / bpm);
          rec.timeouts.push(setTimeout(scheduleBeat, nextMs));
        };
        scheduleBeat();
      } else if (key === 'dawn') {
        // 05:00 Dawn relief: warm major pad + shimmering wind chimes
        addDrone(261.63, 'sine', 0.075, 0.15, 0.5);
        addDrone(329.63, 'sine', 0.06, 0.12, 0.5);
        addDrone(392.0, 'triangle', 0.045, 0.18, 0.6);
        const chimes = [523.25, 659.25, 783.99, 987.77, 1046.5];
        chimes.forEach((f, idx) => {
          playTone(f, 1.6, 'sine', 0.065, idx * 0.24, null, 'bgm', 0.42);
        });
      }

      activeLoops.set('bgm', rec);
    }

    // ============================================================
    // FORCEFUL DOOR SFX & STEREO BLOOD MOON EYE SWEEP
    // ============================================================
    function doorKnock(isFake = false) {
      // 3 weighty hollow wood/iron knocks; if fake, 3rd knock drags eerily by +90ms
      const times = isFake ? [0, 0.24, 0.57] : [0, 0.23, 0.46];
      times.forEach((d, idx) => {
        const pitch = idx === 2 && isFake ? 132 : (175 - idx * 8);
        playTone(pitch, 0.11, 'triangle', 0.26, d, 72, 'sfx', 0.32);
        playTone(920, 0.028, 'sine', 0.11, d, 420, 'sfx', 0.18);
        playNoise(0.06, 680, 0.17, d, 1.4, 'bandpass', 'sfx', 0.28);
      });
    }

    function doorBang(intensity = 1.0) {
      const k = Math.max(0.5, Math.min(1.5, Number(intensity) || 1.0));
      // Heavy 55-90Hz pitch-drop punch + mid-low wood/steel crash + latch rattle
      playTone(88, 0.34, 'sine', 0.36 * k, 0, 42, 'sfx', 0.35);
      playTone(62, 0.28, 'triangle', 0.24 * k, 0.01, 32, 'sfx', 0.22);
      playNoise(0.28, 360, 0.34 * k, 0, 0.85, 'lowpass', 'sfx', 0.34);
      playNoise(0.14, 1450, 0.18 * k, 0.02, 1.2, 'bandpass', 'sfx', 0.25);
      // Metal bolt rattle tail
      playTone(1680, 0.04, 'square', 0.055 * k, 0.07, 1120, 'sfx');
      playTone(1420, 0.045, 'square', 0.045 * k, 0.13, 980, 'sfx');
    }

    function doorOpen() {
      // Metal bolt clack + 0.45s slow creaking hinge
      playTone(1150, 0.035, 'square', 0.09, 0, 560, 'sfx');
      playNoise(0.04, 1800, 0.09, 0, 2.2, 'bandpass', 'sfx');
      playTone(340, 0.45, 'sawtooth', 0.065, 0.06, 510, 'sfx', 0.32);
      playTone(690, 0.42, 'triangle', 0.04, 0.08, 430, 'sfx', 0.28);
    }

    function doorClose() {
      // Heavy shut thud + lock latch snap
      playTone(95, 0.16, 'sine', 0.26, 0, 44, 'sfx', 0.22);
      playNoise(0.11, 480, 0.22, 0, 1.0, 'lowpass', 'sfx', 0.2);
      playTone(1240, 0.032, 'square', 0.085, 0.11, 680, 'sfx');
    }

    function chainRattle() {
      [0, 0.065, 0.13, 0.21].forEach((d, i) => {
        playTone(1950 + i * 190, 0.055, 'triangle', 0.09, d, 1300, 'sfx', 0.22);
        playNoise(0.05, 3200, 0.08, d, 2.6, 'highpass', 'sfx', 0.18);
      });
    }

    function emDoorToggle(isLock = true) {
      // Pneumatic hiss + magnetic lock heavy clunk
      playNoise(0.22, isLock ? 2400 : 1800, 0.14, 0, 1.4, 'bandpass', 'sfx', 0.2);
      playTone(isLock ? 130 : 210, 0.14, 'sawtooth', 0.2, 0.08, isLock ? 52 : 110, 'sfx', 0.18);
      playTone(isLock ? 820 : 560, 0.06, 'square', 0.075, 0.14, isLock ? 620 : 780, 'sfx');
    }

    function eyeWarnStart() {
      // 3s rising supernatural pressure & eerie whistle before sweep
      playTone(72, 2.7, 'sawtooth', 0.095, 0, 165, 'sfx', 0.42);
      playTone(340, 2.6, 'sine', 0.06, 0.1, 680, 'sfx', 0.45);
      playNoise(2.4, 520, 0.075, 0.15, 2.4, 'bandpass', 'sfx', 0.35);
    }

    function eyeSweepStart() {
      stopLoop('eyeSweep', 0.05);
      const ctx = ensureContext();
      if (!ctx || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      const rec = { nodes: [], timers: [], timeouts: [], gain: null, panner: null };

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.22, now + 0.35);

      const panner = typeof ctx.createStereoPanner === 'function' ? ctx.createStereoPanner() : null;
      if (panner) {
        panner.pan.setValueAtTime(0, now);
        g.connect(panner);
        panner.connect(sfxBus);
        if (convolver) panner.connect(convolver);
        rec.panner = panner;
        rec.nodes.push(panner);
      } else {
        g.connect(sfxBus);
      }

      const o1 = ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(62, now);
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.setValueAtTime(5.2, now);
      lg.gain.setValueAtTime(6.0, now);
      lfo.connect(lg);
      lg.connect(o1.frequency);

      const f1 = ctx.createBiquadFilter();
      f1.type = 'lowpass';
      f1.frequency.setValueAtTime(340, now);

      const wind = ctx.createBufferSource();
      wind.buffer = makeNoiseBuffer(ctx, 1.8);
      wind.loop = true;
      const wf = ctx.createBiquadFilter();
      wf.type = 'bandpass';
      wf.frequency.setValueAtTime(760, now);
      wf.Q.setValueAtTime(3.2, now);
      const wg = ctx.createGain();
      wg.gain.setValueAtTime(0.45, now);

      o1.connect(f1);
      f1.connect(g);
      wind.connect(wf);
      wf.connect(wg);
      wg.connect(g);

      o1.start(now);
      lfo.start(now);
      wind.start(now);
      rec.gain = g;
      rec.nodes.push(o1, lfo, lg, f1, wind, wf, wg, g);
      activeLoops.set('eyeSweep', rec);
    }

    function eyeSweepPan(normX = 0) {
      const rec = activeLoops.get('eyeSweep');
      if (!rec || !rec.panner || !ac) return;
      const clamped = Math.max(-1, Math.min(1, Number(normX) || 0));
      rec.panner.pan.setTargetAtTime(clamped, ac.currentTime, 0.04);
    }

    function eyeSpotted() {
      // Sharp dissonant horror sting + heavy heart thud
      playTone(740, 0.62, 'sawtooth', 0.22, 0, 145, 'sfx', 0.45);
      playTone(784, 0.58, 'square', 0.15, 0.02, 138, 'sfx', 0.4);
      playTone(54, 0.35, 'sine', 0.32, 0, 30, 'sfx');
      playNoise(0.42, 1100, 0.2, 0, 0.9, 'bandpass', 'sfx', 0.35);
    }

    function eyeSweepStop() {
      stopLoop('eyeSweep', 0.45);
    }

    // ============================================================
    // HORROR VOICE BLIPS (10 PROFILES + DISTORTED TRANCE/BITE MODE)
    // ============================================================
    const VOICE_PROFILES = {
      minh: { f: 320, type: 'triangle', jitter: 22 },
      kiet: { f: 175, type: 'triangle', jitter: 10 },
      hao: { f: 230, type: 'sine', jitter: 12 },
      tinh: { f: 350, type: 'sine', jitter: 14 },
      nhien: { f: 310, type: 'triangle', jitter: 16 },
      vuong: { f: 155, type: 'sawtooth', jitter: 9 },
      dao: { f: 410, type: 'sine', jitter: 18 },
      chuminh: { f: 270, type: 'triangle', jitter: 14 },
      covuong: { f: 300, type: 'sine', jitter: 11 },
      trieu: { f: 150, type: 'sawtooth', jitter: 10 },
    };

    function playVoiceBlip(profileName = 'minh', isDistorted = false) {
      const ctx = ensureContext();
      if (!ctx || ctx.state !== 'running' || muted) return;
      const nowMs = performance.now();
      if (nowMs - lastBlipAt < 65) return;
      lastBlipAt = nowMs;

      const prof = VOICE_PROFILES[profileName] || VOICE_PROFILES.minh;
      const baseF = prof.f + (Math.random() - 0.5) * prof.jitter;
      const freq = isDistorted ? Math.max(75, baseF - 45) : baseF;
      const dur = isDistorted ? 0.056 : 0.044;
      const t0 = ctx.currentTime;

      const flt = ctx.createBiquadFilter();
      flt.type = 'bandpass';
      flt.frequency.setValueAtTime(freq * 1.35, t0);
      flt.Q.setValueAtTime(1.8, t0);

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(isDistorted ? 0.085 : 0.072, t0 + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      const o1 = ctx.createOscillator();
      o1.type = prof.type;
      o1.frequency.setValueAtTime(freq, t0);
      if (isDistorted) {
        o1.detune.setValueAtTime(-18, t0);
        o1.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.86), t0 + dur);
        const o2 = ctx.createOscillator();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(freq, t0);
        o2.detune.setValueAtTime(18, t0);
        o2.connect(flt);
        o2.start(t0);
        o2.stop(t0 + dur + 0.02);
      }
      o1.connect(flt);
      flt.connect(g);
      g.connect(sfxBus);
      if (isDistorted && convolver) {
        const wg = ctx.createGain();
        wg.gain.setValueAtTime(0.55, t0);
        g.connect(wg);
        wg.connect(convolver);
      }
      o1.start(t0);
      o1.stop(t0 + dur + 0.02);
    }

    function playVoiceBurst(profileName = 'minh', isDistorted = false) {
      [0, 80, 165].forEach((ms) => {
        sched(() => {
          lastBlipAt = 0;
          playVoiceBlip(profileName, isDistorted);
        }, ms);
      });
    }

    // ============================================================
    // AMBIENT SUB-LOOPS (BLOOD RAIN, COLD WIND, HEATER, PHONE RING)
    // ============================================================
    function startNoiseLoop(loopKey, filterType, freq, q, gainVal, fadeSec = 0.5) {
      if (activeLoops.has(loopKey)) return;
      const ctx = ensureContext();
      if (!ctx || ctx.state === 'suspended') return;
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = makeNoiseBuffer(ctx, 2.0);
      src.loop = true;
      const flt = ctx.createBiquadFilter();
      flt.type = filterType;
      flt.frequency.setValueAtTime(freq, now);
      flt.Q.setValueAtTime(q, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(gainVal, now + fadeSec);
      src.connect(flt);
      flt.connect(g);
      g.connect(sfxBus);
      src.start(now);
      activeLoops.set(loopKey, { nodes: [src, flt, g], timers: [], timeouts: [], gain: g, panner: null });
    }

    function bloodRainStart() { startNoiseLoop('bloodRain', 'bandpass', 1150, 0.9, 0.11, 0.6); }
    function bloodRainStop() { stopLoop('bloodRain', 0.5); }
    function coldWindStart() { startNoiseLoop('coldWind', 'bandpass', 420, 2.4, 0.12, 0.7); }
    function coldWindStop() { stopLoop('coldWind', 0.5); }
    function heaterHumStart() { startNoiseLoop('heaterHum', 'lowpass', 240, 1.2, 0.09, 0.35); }
    function heaterHumStop() { stopLoop('heaterHum', 0.3); }

    function phoneRingStart() {
      if (activeLoops.has('phoneRing')) return;
      const ctx = ensureContext();
      if (!ctx || ctx.state === 'suspended') return;
      const rec = { nodes: [], timers: [], timeouts: [], gain: null, panner: null };
      const ringBurst = () => {
        if (!activeLoops.has('phoneRing') || muted || ctx.state !== 'running') return;
        for (let i = 0; i < 6; i++) {
          playTone(i % 2 === 0 ? 1180 : 1480, 0.07, 'square', 0.085, i * 0.085, null, 'sfx', 0.25);
        }
      };
      ringBurst();
      rec.timers.push(setInterval(ringBurst, 1550));
      activeLoops.set('phoneRing', rec);
    }

    function phoneRingStop() {
      stopLoop('phoneRing', 0.05);
    }

    // ============================================================
    // FULL 5-EPISODE SFX LIBRARY + BACKWARD-COMPATIBLE ALIASES
    // ============================================================
    const api = {
      unlock,
      stopLoop,
      stopAllLoops,
      setEpisode(id) { episodeId = Math.max(1, Math.min(5, Number(id) || 1)); },
      setBgm(key, fadeSec = 1.5) { startBgmTrack(key, fadeSec); },
      // Backward-compatible alias for legacy setAmbient('dusk'|'blood'|'hush'|'off')
      setAmbient(mode, fadeSec = 1.2) {
        if (mode === 'off') { startBgmTrack('off', fadeSec); return; }
        if (mode === 'hush') {
          const rec = activeLoops.get('bgm');
          if (rec && rec.gain && ac) {
            rec.gain.gain.setTargetAtTime(0.08, ac.currentTime, 0.18);
          }
          return;
        }
        if (mode === 'dusk') startBgmTrack('calm', fadeSec);
        else if (mode === 'blood') startBgmTrack('bloodmoon', fadeSec);
        else startBgmTrack(mode, fadeSec);
      },
      setBgmCutoff(hz, tau = 0.25) {
        bgmCutoffHz = hz;
        const rec = activeLoops.get('bgm');
        if (rec && rec.filter && ac) rec.filter.frequency.setTargetAtTime(hz, ac.currentTime, tau);
      },
      dipBgm(sec = 0.65) {
        const rec = activeLoops.get('bgm');
        if (!rec || !rec.gain || !ac) return;
        const now = ac.currentTime;
        rec.gain.gain.cancelScheduledValues(now);
        rec.gain.gain.setTargetAtTime(0.06, now, 0.06);
        sched(() => {
          const r2 = activeLoops.get('bgm');
          if (r2 && r2.gain && ac) r2.gain.gain.setTargetAtTime(1.0, ac.currentTime, 0.22);
        }, Math.round(sec * 1000));
      },
      getBgmVolume() { return bgmVol; },
      setBgmVolume(v) { bgmVol = Math.max(0, Math.min(1, Number(v) || 0)); applyVolumes(); },
      getSfxVolume() { return sfxVol; },
      setSfxVolume(v) { sfxVol = Math.max(0, Math.min(1, Number(v) || 0)); applyVolumes(); },
      getVolume() { return sfxVol; },
      setVolume(v) {
        const n = Math.max(0, Math.min(1, Number(v) || 0));
        sfxVol = n;
        bgmVol = Math.max(0, Math.min(1, n * 0.72));
        applyVolumes();
      },
      isMuted() { return muted; },
      toggleMute() { muted = !muted; applyVolumes(); return muted; },
      getDebugState() {
        return {
          ctxState: ac ? ac.state : 'uninit',
          bgm: currentBgmKey,
          loops: activeLoops.size,
          muted,
        };
      },
      shutdown() {
        stopAllLoops(0.05);
        clearOneShotTimers();
        wantedBgmKey = 'off';
        currentBgmKey = 'off';
        if (ac && ac.state === 'running') {
          try { ac.suspend(); } catch (_) {}
        }
      },

      // Doors & Eye Sweep
      doorKnock,
      doorBang,
      doorOpen,
      doorClose,
      chainRattle,
      emDoorToggle,
      eyeWarnStart,
      eyeSweepStart,
      eyeSweepPan,
      eyeSpotted,
      eyeSweepStop,

      // Voice Blips
      playVoiceBlip,
      playVoiceBurst,

      // Sub-loops
      bloodRainStart,
      bloodRainStop,
      coldWindStart,
      coldWindStop,
      heaterHumStart,
      heaterHumStop,
      phoneRingStart,
      phoneRingStop,

      // Surfaces & Interactions
      footstep(surface = 'wood') {
        if (surface === 'tile') {
          playNoise(0.032, 1950 + Math.random() * 240, 0.058, 0, 2.4);
          playTone(210 + Math.random() * 25, 0.03, 'sine', 0.045, 0, 120);
        } else if (surface === 'concrete') {
          playNoise(0.048, 920 + Math.random() * 180, 0.072, 0, 1.5);
          playTone(135 + Math.random() * 18, 0.04, 'triangle', 0.055, 0, 72);
        } else {
          playNoise(0.042, 620 + Math.random() * 160, 0.065, 0, 1.6);
          playTone(155 + Math.random() * 20, 0.045, 'triangle', 0.05, 0, 88);
        }
      },
      flashlightToggle() {
        playNoise(0.024, 2900, 0.11, 0, 3.0);
        playTone(1120, 0.022, 'square', 0.055, 0, 520);
      },
      lightSwitch() {
        playNoise(0.032, 2400, 0.13, 0, 2.8);
        playTone(960, 0.026, 'square', 0.068, 0, 420);
      },
      curtainSlide() { playNoise(0.24, 920, 0.09, 0, 1.4); },
      wechatPing() {
        playTone(880, 0.08, 'sine', 0.085, 0);
        playTone(1175, 0.13, 'sine', 0.085, 0.09);
      },
      paperFlip() {
        playNoise(0.16, 1850, 0.085, 0, 1.4);
        playNoise(0.11, 2650, 0.05, 0.07, 1.8);
      },
      fridgeOpen() {
        playNoise(0.16, 1100, 0.1, 0, 1.5);
        playTone(240, 0.12, 'triangle', 0.07, 0.04, 140);
      },
      kettleBoil() {
        playNoise(0.22, 1650, 0.065, 0, 1.8);
        playTone(320, 0.06, 'sine', 0.045, 0.04, 520);
      },
      kettleDone() {
        playTone(1046, 0.14, 'sine', 0.11, 0);
        playTone(1318, 0.22, 'sine', 0.1, 0.11);
      },
      radioTune() {
        playNoise(0.28, 2200, 0.12, 0, 2.2);
        playTone(540, 0.18, 'sine', 0.06, 0.04, 880);
      },
      talismanChime() {
        playTone(784, 0.22, 'triangle', 0.1, 0, null, 'sfx', 0.35);
        playTone(1175, 0.34, 'sine', 0.085, 0.08, null, 'sfx', 0.4);
      },
      crankTick() {
        playTone(420, 0.04, 'sawtooth', 0.08, 0, 260);
        playNoise(0.03, 1900, 0.07, 0, 2.2);
      },
      answerRight() {
        playTone(587, 0.075, 'triangle', 0.095, 0);
        playTone(880, 0.14, 'triangle', 0.095, 0.07);
      },
      answerWrong() {
        playTone(215, 0.15, 'sawtooth', 0.12, 0, 125);
        playTone(142, 0.19, 'sawtooth', 0.12, 0.12, 82);
      },
      bossStroke() {
        playNoise(0.07, 2100, 0.065, 0, 1.8);
        playTone(620, 0.06, 'sine', 0.045, 0, 780);
      },
      bossSealStamp() {
        playTone(96, 0.26, 'sine', 0.28, 0, 44, 'sfx', 0.3);
        playNoise(0.18, 860, 0.2, 0, 1.2, 'lowpass', 'sfx', 0.25);
        playTone(523, 0.22, 'triangle', 0.09, 0.08, 784, 'sfx', 0.35);
      },
      starDing(idx = 1) {
        const freqs = [587, 740, 880];
        const f = freqs[Math.max(0, Math.min(2, idx - 1))];
        playTone(f, 0.16, 'triangle', 0.11, 0, null, 'sfx', 0.25);
        playTone(f * 1.5, 0.24, 'sine', 0.07, 0.06, null, 'sfx', 0.3);
      },
      crawlerScratch() {
        [0, 0.12, 0.26].forEach((d) => {
          playNoise(0.09, 2600 + Math.random() * 600, 0.12, d, 2.8, 'bandpass', 'sfx', 0.25);
          playTone(340, 0.08, 'sawtooth', 0.055, d, 190);
        });
      },
      serumBrew() {
        playTone(520, 0.12, 'sine', 0.08, 0, 740);
        playNoise(0.18, 2200, 0.07, 0.08, 2.2);
        playTone(880, 0.18, 'triangle', 0.09, 0.16);
      },
      serumInject() {
        playNoise(0.14, 3400, 0.11, 0, 2.4);
        playTone(660, 0.12, 'sine', 0.09, 0.06, 988);
        playTone(988, 0.22, 'triangle', 0.09, 0.16);
      },
      calendarTear() {
        playNoise(0.19, 2800, 0.16, 0, 1.1, 'highpass', 'sfx', 0.22);
        playNoise(0.12, 1600, 0.12, 0.08, 1.5);
      },
      counterBell() {
        playTone(1568, 0.55, 'sine', 0.14, 0, null, 'sfx', 0.42);
        playTone(3136, 0.38, 'sine', 0.06, 0.01, null, 'sfx', 0.38);
      },
      catHiss() {
        playNoise(0.32, 3600, 0.16, 0, 1.8, 'highpass', 'sfx', 0.25);
        playTone(720, 0.24, 'sawtooth', 0.07, 0.02, 420);
      },
      cctvSwitch() {
        playNoise(0.065, 2900, 0.13, 0, 1.2);
        playTone(1240, 0.03, 'square', 0.06, 0, 820);
      },
      phonePickup() {
        playTone(380, 0.05, 'triangle', 0.12, 0, 220);
        playNoise(0.04, 1500, 0.09, 0.02, 1.6);
      },
      fuelPour() {
        for (let i = 0; i < 4; i++) {
          playNoise(0.09, 680 + i * 90, 0.09, i * 0.1, 2.2);
          playTone(220 + i * 35, 0.07, 'sine', 0.055, i * 0.1, 310 + i * 40);
        }
      },
      busHorn() {
        playTone(233, 0.55, 'sawtooth', 0.16, 0, 228, 'sfx', 0.35);
        playTone(293, 0.55, 'sawtooth', 0.14, 0, 288, 'sfx', 0.35);
      },
      headlightsFlash() {
        playTone(180, 0.16, 'sawtooth', 0.14, 0, 620);
        playNoise(0.24, 1800, 0.13, 0.04, 1.2);
      },
      uiHover() { playTone(640, 0.026, 'sine', 0.025, 0, 780); },
      uiClick() {
        playNoise(0.024, 2400, 0.09, 0, 2.8);
        playTone(880, 0.022, 'square', 0.048, 0, 460);
      },
      shadowBurn() {
        playNoise(0.28, 2200, 0.14, 0, 1.4);
        playTone(520, 0.26, 'sawtooth', 0.09, 0, 140);
      },
      zap() {
        playNoise(0.2, 2800, 0.18, 0, 0.7);
        playTone(180, 0.18, 'sawtooth', 0.14, 0, 58);
      },
      heartbeat() {
        playTone(56, 0.12, 'sine', 0.22, 0, 34);
        playTone(50, 0.15, 'sine', 0.16, 0.17, 28);
      },
      screech() {
        playTone(720, 0.56, 'sawtooth', 0.19, 0, 130, 'sfx', 0.35);
        playTone(460, 0.62, 'square', 0.15, 0.04, 62, 'sfx', 0.3);
        playNoise(0.52, 980, 0.21, 0, 0.7);
      },
      breath() { playNoise(0.36, 480, 0.06, 0, 2.2); },
      tick(urgent = false) {
        playTone(urgent ? 1320 : 880, 0.03, 'square', urgent ? 0.088 : 0.05, 0, urgent ? 940 : 620);
      },
      bloodMoon() {
        playTone(96, 1.35, 'sawtooth', 0.16, 0, 42, 'sfx', 0.42);
        playTone(54, 1.5, 'sine', 0.24, 0.05, 32, 'sfx', 0.38);
        playNoise(0.75, 220, 0.15, 0.08, 0.8, 'lowpass', 'sfx', 0.35);
      },
      bloodMoonImpact() {
        doorBang(1.35);
        playTone(48, 1.4, 'sine', 0.28, 0.02, 28, 'sfx', 0.45);
      },
      dawn() {
        startBgmTrack('dawn', 1.2);
      },
      pickup() {
        playTone(523, 0.07, 'triangle', 0.085, 0);
        playTone(659, 0.07, 'triangle', 0.085, 0.07);
        playTone(784, 0.13, 'triangle', 0.085, 0.14);
      },

      // Legacy Sfx.* aliases so every existing call site works seamlessly
      step(s) { api.footstep(s || 'wood'); },
      knock(isFake) { doorKnock(Boolean(isFake)); },
      slam(heavy) { doorBang(heavy ? 1.25 : 0.9); },
      switchClick() { api.lightSwitch(); },
      curtain() { api.curtainSlide(); },
      wechat() { api.wechatPing(); },
      paperRustle() { api.paperFlip(); },
      phoneOpen() { api.phonePickup(); },
      lockClick() { doorClose(); },
      boilBubble() { api.kettleBoil(); },
      ok() { api.answerRight(); },
      wrong() { api.answerWrong(); },
      stampThud() { api.bossSealStamp(); },
      starChime(idx) { api.starDing(idx); },
      eyeWarn() { eyeWarnStart(); },
      hoverTick() { api.uiHover(); },
      playBgm(track, fadeSec = 1.5) { startBgmTrack(track, fadeSec); },
      sprayAlcohol() {
        playNoise(0.26, 3600, 0.16, 0, 1.4, 'bandpass', 'sfx', 0.18);
        playNoise(0.18, 5400, 0.11, 0.06, 2.0, 'highpass', 'sfx', 0.12);
      },
      getStatus() {
        return {
          ctxState: ac ? ac.state : 'idle',
          bgmTrack: currentBgmKey,
          episode: episodeId,
          muted,
          bgmVol,
          sfxVol,
          activeLoops: activeLoops.size,
        };
      },
    };

    return api;
  }

  window.__moyunRpgAudioFactory = createAudioEngine;
})();
