// Atlas Cosmosis shared GameBridge + Web Audio SFX bank
window.AtlasGameBridge = (function () {
  let audioCtx = null;
  let muted = false;

  const PRESETS = Object.freeze({
    // Legacy ClassicGames.js keys (exact parameters preserved)
    ballWink: [0.19, 0.58, 840, 1450, 'sine', false, true],
    ballWarp: [0.65, 0.44, 140, 1200, 'sine', false, false],
    ballPop: [0.23, 0.54, 130, 35, 'triangle', true, false],
    wrongImpact: [0.13, 0.18, 165, 90, 'sine', false, false],
    novaCorrect: [0.32, 0.24, 460, 1150, 'sine', false, true],
    novaPop: [0.22, 0.21, 100, 30, 'triangle', true, false],
    novaCrash: [1.35, 0.19, 85, 25, 'triangle', true, false],
    novaWarp: [0.65, 0.13, 140, 1000, 'sine', false, false],
    novaBoost: [2.0, 0.115, 75, 440, 'sawtooth', true, false],
    signalGlitch: [0.24, 0.24, 1320, 145, 'square', true, false],
    // Universal exclusive presets
    collect: [0.24, 0.28, 520, 1080, 'sine', false, true],
    boost: [0.85, 0.18, 140, 680, 'sawtooth', true, false],
    warp: [0.55, 0.24, 180, 1120, 'sine', false, false],
    impact: [0.2, 0.26, 150, 48, 'triangle', true, false],
    crash: [0.7, 0.24, 100, 28, 'triangle', true, false],
    stamp: [0.14, 0.28, 220, 75, 'triangle', true, false],
    cash: [0.26, 0.26, 660, 1320, 'sine', false, true],
    signalOK: [0.28, 0.26, 540, 1080, 'sine', false, true],
    signalFail: [0.24, 0.22, 210, 95, 'sawtooth', false, false],
    news: [0.22, 0.2, 440, 660, 'triangle', false, true],
    achievement: [0.42, 0.3, 520, 1560, 'sine', false, true],
    click: [0.06, 0.14, 480, 620, 'sine', false, false],
    alert: [0.3, 0.24, 720, 320, 'square', false, false],
    waveClear: [0.45, 0.28, 420, 1240, 'sine', false, true]
  });

  function isMuted() {
    return muted;
  }

  function setMuted(val) {
    muted = !!val;
    return muted;
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function sfx(kind, opts) {
    if (muted) return;
    let master = 0.7;
    if (opts && typeof opts.volume === 'number') {
      master = opts.volume;
    } else if (typeof state !== 'undefined' && state && state.prefs) {
      if (!state.prefs.sound || !state.prefs.fxVolume) return;
      master = state.prefs.fxVolume / 100;
    }
    if (master <= 0) return;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      if (!audioCtx) audioCtx = new Ctor();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const ac = audioCtx;
      const t = ac.currentTime;
      const spec = PRESETS[kind] || [0.18, 0.25, 140, 60, 'triangle', false, false];
      const [dur, level, from, to, type, noise, harmonic] = spec;
      const v = Math.min(0.8, master * level);

      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(from, t);
      o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur * 0.85);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(v, t + Math.min(0.035, dur * 0.18));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ac.destination);
      o.start(t);
      o.stop(t + dur);

      if (harmonic) {
        const o2 = ac.createOscillator();
        const g2 = ac.createGain();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(to * 0.8, t + 0.06);
        o2.frequency.exponentialRampToValueAtTime(to * 1.24, t + dur);
        g2.gain.setValueAtTime(0.0001, t + 0.06);
        g2.gain.linearRampToValueAtTime(v * 0.65, t + 0.085);
        g2.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o2.connect(g2).connect(ac.destination);
        o2.start(t + 0.06);
        o2.stop(t + dur);
      }

      if (noise) {
        const len = Math.max(1, Math.floor(ac.sampleRate * dur));
        const b = ac.createBuffer(1, len, ac.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
          d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 0.85);
        }
        const n = ac.createBufferSource();
        const f = ac.createBiquadFilter();
        const ng = ac.createGain();
        n.buffer = b;
        f.type = 'lowpass';
        const rising = kind === 'novaBoost' || kind === 'boost';
        f.frequency.setValueAtTime(rising ? 450 : 2200, t);
        f.frequency.exponentialRampToValueAtTime(rising ? 2600 : 110, t + dur);
        ng.gain.value = v * 0.8;
        n.connect(f).connect(ng).connect(ac.destination);
        n.start(t);
      }
    } catch (_) {}
  }

  function postAtlas(kind, payload) {
    try {
      if (window.parent && window.parent !== window) {
        const normKind = (kind === 'exit') ? 'exitGame' : kind;
        window.parent.postMessage(Object.assign({ atlasMsg: normKind }, payload || {}), '*');
      }
    } catch (_) {}
  }

  function post(game, type, payload) {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage(Object.assign({ atlasBreak: true, game, type }, payload || {}), '*');
      }
    } catch (_) {}
  }

  function hello(game) {
    post(game, 'hello', {});
  }

  function reportScore(game, data) {
    const d = data || {};
    post(game, 'score', {
      score: Math.round(Number(d.score) || 0),
      won: !!d.won,
      correct: d.correct == null ? 0 : d.correct,
      total: d.total == null ? 0 : d.total,
      fragment: !!d.fragment,
      mode: d.mode || 'standard'
    });
  }

  function getCosmosArt() {
    if (typeof art !== 'undefined' && art) return art;
    if (window.art) return window.art;
    if (window.AtlasExpeditionArt) return window.AtlasExpeditionArt;
    return { normal: '', happy: '', think: '' };
  }

  function exit() {
    if (window.parent && window.parent !== window) {
      postAtlas('exitGame', {});
    } else if (window.history.length > 1) {
      window.history.back();
    }
  }

  // Universal Pause + Timer Pacing (1.0x, 1.5x, Untimed)
  let paused = false;
  const pauseListeners = new Set();
  let pauseOverlayEl = null;
  let pauseBtnEl = null;
  const nativeRAF = window.requestAnimationFrame.bind(window);
  const nativeCAF = window.cancelAnimationFrame.bind(window);
  const nativeTimeout = window.setTimeout.bind(window);
  const nativeClearTimeout = window.clearTimeout.bind(window);
  let taskSequence = 0;
  let virtualFrameTime = performance.now();
  let lastFrameTime = 0;
  const frameTasks = new Map();
  const timerTasks = new Map();

  function getTimerPace() {
    try {
      const raw = localStorage.getItem('atlasTimerPace');
      if (raw === '0' || raw === '1.5' || raw === '1') return Number(raw);
    } catch (_) {}
    return 1;
  }

  function setTimerPace(val) {
    const num = Number(val);
    const clean = (num === 0 || num === 1.5) ? num : 1;
    try { localStorage.setItem('atlasTimerPace', String(clean)); } catch (_) {}
    if (pauseOverlayEl) {
      pauseOverlayEl.querySelectorAll('[data-atlas-pace]').forEach(btn => {
        const active = Number(btn.getAttribute('data-atlas-pace')) === clean;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
    }
    return clean;
  }

  function isPaused() {
    return paused;
  }

  function setPaused(val) {
    const next = !!val;
    if (paused === next) return paused;
    paused = next;
    if (pauseOverlayEl) pauseOverlayEl.hidden = !paused;
    if (pauseBtnEl) {
      pauseBtnEl.textContent = paused ? 'Resume' : 'Pause';
      pauseBtnEl.setAttribute('aria-pressed', paused ? 'true' : 'false');
    }
    pauseListeners.forEach(fn => { try { fn(paused); } catch (_) {} });
    return paused;
  }

  function togglePause() {
    return setPaused(!paused);
  }

  function onPause(cb) {
    if (typeof cb === 'function') pauseListeners.add(cb);
    return () => pauseListeners.delete(cb);
  }

  // Explicit game clock API: game code opts in instead of replacing browser globals.
  function requestGameFrame(callback) {
    if (typeof callback !== 'function') throw new TypeError('Frame callback must be a function');
    const id = ++taskSequence;
    const task = { handle: 0, timeout: false, callback };
    frameTasks.set(id, task);
    const tick = now => {
      if (!frameTasks.has(id)) return;
      if (paused || document.hidden) {
        task.timeout = true;
        task.handle = nativeTimeout(() => { task.timeout = false; task.handle = nativeRAF(tick); }, 80);
        return;
      }
      frameTasks.delete(id);
      const delta = lastFrameTime ? Math.max(0, Math.min(100, now - lastFrameTime)) : 0;
      lastFrameTime = now;
      virtualFrameTime += delta * (getTimerPace() === 1.5 ? 1 / 1.5 : 1);
      callback(virtualFrameTime);
    };
    task.handle = nativeRAF(tick);
    return id;
  }

  function cancelGameFrame(id) {
    const task = frameTasks.get(id);
    if (!task) return;
    (task.timeout ? nativeClearTimeout : nativeCAF)(task.handle);
    frameTasks.delete(id);
  }

  function scheduleGameTimeout(callback, delay, repeat, args) {
    if (typeof callback !== 'function') throw new TypeError('Timer callback must be a function');
    const id = ++taskSequence;
    const wait = Math.max(0, Number(delay) || 0);
    const task = { handle: 0, repeat, callback, args, wait };
    timerTasks.set(id, task);
    const run = () => {
      if (!timerTasks.has(id)) return;
      if (paused || document.hidden) { task.handle = nativeTimeout(run, 80); return; }
      if (!repeat) timerTasks.delete(id);
      callback.apply(window, args);
      if (repeat && timerTasks.has(id)) task.handle = nativeTimeout(run, wait);
    };
    task.handle = nativeTimeout(run, wait);
    return id;
  }

  function clearGameTimer(id) {
    const task = timerTasks.get(id);
    if (!task) return;
    nativeClearTimeout(task.handle);
    timerTasks.delete(id);
  }

  function injectSharedStyles() {
    if (document.getElementById('atlasGameBridgeStyles')) return;
    const style = document.createElement('style');
    style.id = 'atlasGameBridgeStyles';
    style.textContent = `
      .atlas-pause-overlay{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(5,12,24,0.86);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#f1f5f9;}
      .atlas-pause-overlay[hidden]{display:none;}
      .atlas-pause-card{width:min(420px,92vw);background:linear-gradient(180deg,#0f2238,#081526);border:1.5px solid rgba(103,232,249,0.45);border-radius:18px;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.65);text-align:center;display:grid;gap:14px;}
      .atlas-pause-card h2{margin:0;font-size:20px;font-weight:800;color:#e0f2fe;}
      .atlas-pause-card p{margin:0;font-size:13px;color:#cbd5e1;line-height:1.45;}
      .atlas-pace-group{display:grid;gap:8px;text-align:left;background:rgba(4,12,22,0.55);border:1px solid rgba(148,163,184,0.22);border-radius:12px;padding:10px 12px;}
      .atlas-pace-group small{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#7dd3fc;}
      .atlas-pace-btns{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;}
      .atlas-pace-btns button{min-height:38px;border-radius:9px;border:1px solid rgba(148,163,184,0.35);background:rgba(15,34,56,0.9);color:#e2e8f0;font-size:12px;font-weight:700;cursor:pointer;padding:6px 8px;}
      .atlas-pace-btns button.is-active{background:#0ea5e9;color:#041322;border-color:#7dd3fc;}
      .atlas-pause-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;}
      .atlas-pause-actions button{min-height:42px;padding:8px 18px;border-radius:999px;font-size:13px;font-weight:800;cursor:pointer;border:1px solid rgba(125,211,252,0.45);background:rgba(15,34,56,0.95);color:#f8fafc;}
      .atlas-pause-actions button.primary{background:linear-gradient(135deg,#2dd4bf,#0ea5e9);color:#041621;border-color:#5eead4;}
      .atlas-rotate-guard{display:none;position:fixed;inset:0;z-index:9999;background:rgba(6,14,26,0.96);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center;padding:24px;color:#f1f5f9;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;}
      .atlas-rotate-guard svg{width:56px;height:56px;color:#38bdf8;animation:atlasRotHint 2.2s ease-in-out infinite;}
      .atlas-rotate-guard h3{margin:0;font-size:20px;font-weight:800;color:#e0f2fe;}
      .atlas-rotate-guard p{margin:0;font-size:13.5px;color:#cbd5e1;max-width:300px;line-height:1.45;}
      @keyframes atlasRotHint{0%,100%{transform:rotate(0deg)}45%{transform:rotate(-90deg)}65%{transform:rotate(-90deg)}}
      @media(max-width:680px) and (orientation:portrait){.atlas-rotate-guard:not([data-direction="portrait"]){display:flex;}}
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function mountPauseControl(opts) {
    const cfg = opts || {};
    const mountNow = () => {
      if (pauseOverlayEl) return;
      injectSharedStyles();
      const overlay = document.createElement('div');
      overlay.className = 'atlas-pause-overlay';
      overlay.id = 'atlasPauseOverlay';
      overlay.setAttribute('role', 'dialog');
      overlay.setAttribute('aria-modal', 'true');
      overlay.setAttribute('aria-label', 'Game paused');
      overlay.hidden = true;
      const curPace = getTimerPace();
      const paceHtml = cfg.timed ? `
        <div class="atlas-pace-group">
          <small>Timer pacing (applies next round)</small>
          <div class="atlas-pace-btns">
            <button type="button" data-atlas-pace="1" class="${curPace===1?'is-active':''}" aria-pressed="${curPace===1?'true':'false'}">1.0x Standard</button>
            <button type="button" data-atlas-pace="1.5" class="${curPace===1.5?'is-active':''}" aria-pressed="${curPace===1.5?'true':'false'}">1.5x Relaxed</button>
            <button type="button" data-atlas-pace="0" class="${curPace===0?'is-active':''}" aria-pressed="${curPace===0?'true':'false'}">Untimed</button>
          </div>
        </div>` : '';
      overlay.innerHTML = `
        <div class="atlas-pause-card">
          <h2>Paused</h2>
          <p>${cfg.title ? cfg.title + ' is paused. Take a breather and resume whenever you are ready.' : 'Take a breather and resume whenever you are ready.'}</p>
          ${paceHtml}
          <div class="atlas-pause-actions">
            <button type="button" class="primary" id="atlasPauseResumeBtn">Resume (P)</button>
            <button type="button" id="atlasPauseExitBtn">Exit Game</button>
          </div>
        </div>`;
      document.body.appendChild(overlay);
      pauseOverlayEl = overlay;

      overlay.querySelector('#atlasPauseResumeBtn').addEventListener('click', () => setPaused(false));
      overlay.querySelector('#atlasPauseExitBtn').addEventListener('click', () => {
        setPaused(false);
        exit();
      });
      overlay.querySelectorAll('[data-atlas-pace]').forEach(btn => {
        btn.addEventListener('click', () => {
          const p = setTimerPace(btn.getAttribute('data-atlas-pace'));
          if (typeof cfg.onPaceChange === 'function') cfg.onPaceChange(p);
        });
      });

      const container = cfg.container ? document.querySelector(cfg.container) : null;
      if (container && !document.getElementById('atlasPauseBtn')) {
        const btn = document.createElement('button');
        btn.id = 'atlasPauseBtn';
        btn.type = 'button';
        btn.textContent = 'Pause';
        btn.setAttribute('aria-label', 'Pause game (P)');
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', () => togglePause());
        const ref = cfg.insertBefore ? container.querySelector(cfg.insertBefore) : null;
        if (ref) container.insertBefore(btn, ref);
        else container.appendChild(btn);
        pauseBtnEl = btn;
      }
      normalizeGameShell();

      window.addEventListener('keydown', e => {
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (e.key === 'p' || e.key === 'P') {
          e.preventDefault();
          togglePause();
        } else if (e.key === 'Escape' && paused) {
          e.preventDefault();
          setPaused(false);
        }
      });
    };
    if (document.body) mountNow();
    else document.addEventListener('DOMContentLoaded', mountNow, { once: true });
  }

  let requiredOrientation = null;
  let orientationPaused = false;
  let orientationWatcherBound = false;

  function checkOrientationGuard() {
    if (!requiredOrientation) return;
    const guard = document.getElementById('atlasRotateGuard');
    const vw = window.innerWidth || document.documentElement.clientWidth || 0;
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    const isPortrait = vh >= vw;
    const isMobileLandscape = !isPortrait && vh <= 560;
    const isMobilePortrait = isPortrait && vw <= 680;
    const wrong = (requiredOrientation === 'landscape' && isMobilePortrait) ||
                  (requiredOrientation === 'portrait' && isMobileLandscape);
    if (guard) {
      guard.dataset.active = wrong ? 'true' : 'false';
      guard.setAttribute('aria-hidden', wrong ? 'false' : 'true');
    }
    if (wrong && !orientationPaused) {
      orientationPaused = true;
      paused = true;
      pauseListeners.forEach(fn => { try { fn(true); } catch (_) {} });
    } else if (!wrong && orientationPaused) {
      orientationPaused = false;
      const overlayOpen = pauseOverlayEl && !pauseOverlayEl.hidden;
      if (!overlayOpen) {
        paused = false;
        pauseListeners.forEach(fn => { try { fn(false); } catch (_) {} });
      }
    }
  }

  function bindOrientationWatcher() {
    if (orientationWatcherBound) return;
    orientationWatcherBound = true;
    window.addEventListener('resize', checkOrientationGuard, { passive: true });
    window.addEventListener('orientationchange', () => setTimeout(checkOrientationGuard, 80), { passive: true });
  }

  function mountOrientationGuard(direction, opts) {
    const cfg = opts || {};
    requiredOrientation = direction;
    document.documentElement.dataset.requireOrientation = direction;
    const mountNow = () => {
      injectSharedStyles();
      let guard = document.getElementById('atlasRotateGuard');
      if (!guard) {
        guard = document.createElement('div');
        guard.id = 'atlasRotateGuard';
        guard.className = 'atlas-rotate-guard rotate-guard';
        guard.setAttribute('role', 'region');
        document.body.appendChild(guard);
      }
      guard.dataset.direction = direction;
      guard.setAttribute('aria-label', direction === 'portrait' ? 'Rotate device to portrait' : 'Rotate device to landscape');
      const title = cfg.title || 'Rotate Your Screen';
      const msg = cfg.message || (direction === 'portrait'
        ? 'Turn your phone upright to portrait mode for comfortable reading and controls.'
        : 'Turn your phone sideways to landscape mode for the full interactive board and comfortable tap targets.');
      guard.innerHTML = `
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <rect x="6" y="3" width="12" height="18" rx="2.5"></rect>
          <path d="M10 17h4"></path>
        </svg>
        <h3>${title}</h3>
        <p>${msg}</p>
        <button type="button" id="atlasRotateExitBtn">Exit to Arcade</button>`;
      guard.querySelector('#atlasRotateExitBtn').addEventListener('click', () => exit());
      bindOrientationWatcher();
      checkOrientationGuard();
    };
    if (document.body) mountNow();
    else document.addEventListener('DOMContentLoaded', mountNow, { once: true });
  }

  function requirePortrait(opts) {
    return mountOrientationGuard('portrait', opts);
  }

  function requireLandscape(opts) {
    return mountOrientationGuard('landscape', opts);
  }

  // Virtual-clock wrapper for universal pause & timer pacing in timed games
  function enableUniversalPause(opts) {
    const cfg = Object.assign({ timed: true }, opts || {});
    const mountAuto = () => {
      const candidates = ['.h-actions', '.header-actions', '.hdr-actions', '.hdr-right', '.topbar-right', '.hud-right', '.actions', '.g-hud', '.hud-pills', '.controls', '.runHud', 'header .right', 'header'];
      let chosen = cfg.container || null;
      if (!chosen) {
        for (const sel of candidates) {
          if (document.querySelector(sel)) { chosen = sel; break; }
        }
      }
      if (chosen) {
        mountPauseControl(Object.assign({}, cfg, { container: chosen }));
      } else {
        mountPauseControl(cfg);
        if (!document.getElementById('atlasPauseBtn')) {
          injectSharedStyles();
          const btn = document.createElement('button');
          btn.id = 'atlasPauseBtn';
          btn.type = 'button';
          btn.textContent = 'Pause';
          btn.setAttribute('aria-label', 'Pause game (P)');
          btn.setAttribute('aria-pressed', 'false');
          btn.style.cssText = 'position:fixed;top:10px;right:10px;z-index:9990;min-height:36px;padding:6px 14px;border-radius:999px;border:1px solid rgba(125,211,252,0.5);background:rgba(10,24,42,0.92);color:#e0f2fe;font:700 12px system-ui,sans-serif;cursor:pointer;';
          btn.addEventListener('click', () => togglePause());
          document.body.appendChild(btn);
          pauseBtnEl = btn;
        }
      }
    };
    if (document.body) mountAuto();
    else document.addEventListener('DOMContentLoaded', mountAuto, { once: true });
  }


  function ensureShellCss() {
    if (document.querySelector('link[href*="ExclusiveGameShell.css"]')) return;
    try {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      const selfScript = document.querySelector('script[src*="GameBridge.js"]');
      link.href = selfScript
        ? selfScript.getAttribute('src').replace(/GameBridge\.js.*$/, 'ExclusiveGameShell.css')
        : '../../../Assets/Shared/ExclusiveGameShell.css';
      (document.head || document.documentElement).appendChild(link);
    } catch (_) {}
  }

  function findPrimaryExitButton() {
    const selectors = [
      'header #btn-exit', 'header #exitBtn', 'header #exit', 'header .g-exit', 'header .btn-exit',
      '.topbar #btn-exit', '.topbar #exitBtn', '.topbar #exit', '.topbar .g-exit', '.topbar .btn-exit',
      '.g-header #btn-exit', '.g-header .g-exit', '.hdr #btn-exit', '.hdr #exitBtn', '.hdr .btn-exit',
      '#btn-exit', '#exitBtn', '#exit', '.g-exit', '.btn-exit', '.exitBtn', '[data-game-exit]', '.atlas-shell-exit'
    ];
    for (const sel of selectors) {
      const candidates = [...document.querySelectorAll(sel)];
      for (const el of candidates) {
        if (el.id === 'atlasPauseExitBtn' || el.id === 'atlasRotateExitBtn' || el.id === 'atlasFallbackExit') continue;
        if (el.closest('.atlas-pause-overlay, .atlas-rotate-guard, .modal, .overlay, #startScreen, #endScreen, #ov')) continue;
        return el;
      }
    }
    return null;
  }

  function normalizeGameShell() {
    ensureShellCss();
    if (document.documentElement.dataset.gameShell === 'custom') return;
    const identity = `${document.title || ''} ${document.body?.dataset.game || ''} ${document.body?.dataset.gameId || ''}`;
    const systemId = document.documentElement.dataset.atlasSystemId || '';
    const isKidsSystem = /^(?:ATLAS101|ASTR101|DINO101|GEO101)$/i.test(systemId);
    const isKidsNews = /\b(?:CWN|Cosmos World News|News Desk|Planet Report)\b/i.test(identity);
    document.documentElement.dataset.atlasGameKind = isKidsSystem || isKidsNews ? 'kids' : 'adult';
    let exitBtn = findPrimaryExitButton();
    if (!exitBtn && window.parent !== window) {
      const header = document.querySelector('header, .hud, .topbar, .top-bar, .g-topbar, .g-header, .hdr, .header, .hud-bar, .ad-topbar, .adk-topbar, .nr-topbar');
      if (header) {
        exitBtn = document.createElement('button');
        exitBtn.type = 'button';
        exitBtn.textContent = 'Exit';
        exitBtn.addEventListener('click', exit);
        header.appendChild(exitBtn);
      } else {
        let fallback = document.getElementById('atlasFallbackExit');
        if (!fallback) {
          const shell = document.createElement('div');
          shell.id = 'atlasFallbackShell';
          shell.className = 'atlas-shell-topbar atlas-shell-fallback';
          fallback = document.createElement('button');
          fallback.id = 'atlasFallbackExit';
          fallback.type = 'button';
          fallback.textContent = 'Exit';
          fallback.addEventListener('click', exit);
          shell.appendChild(fallback);
          document.body.appendChild(shell);
        }
        exitBtn = fallback;
      }
    }
    const fallbackShell = document.getElementById('atlasFallbackShell');
    if (fallbackShell && exitBtn && exitBtn !== fallbackShell.querySelector('#atlasFallbackExit')) {
      fallbackShell.remove();
    }
    const pauseBtn = document.getElementById('atlasPauseBtn') || document.getElementById('pauseBtn');
    if (pauseBtn) pauseBtn.classList.add('atlas-shell-pause');
    if (!exitBtn) return;

    exitBtn.classList.add('atlas-shell-exit');
    const txt = (exitBtn.textContent || '').trim();
    if (!txt || txt === '✕' || txt === '×' || txt === 'X' || /^exit\s*game$/i.test(txt)) {
      exitBtn.textContent = 'Exit';
    }
    if (!exitBtn.getAttribute('aria-label')) exitBtn.setAttribute('aria-label', 'Exit to Arcade');

    const parent = exitBtn.parentElement;
    if (!parent) return;

    // Identify the outer top bar containing the exit button
    const topBar = exitBtn.closest('header') || exitBtn.closest('.topbar, .top-bar, .g-topbar, .g-header, .hdr, .header, .hud-bar, .bar, .ad-topbar, .adk-topbar, .nr-topbar, .hud') || parent;
    topBar.classList.add('atlas-shell-topbar');
    const title = topBar.querySelector(':scope h1, :scope h2, :scope [data-game-title], :scope .game-title, :scope .aq-title, :scope .tw-title, :scope .cwn-brand-title');
    if (title) title.classList.add('atlas-shell-title');

    // Pin Pause + Exit inside a dedicated non-wrapping .atlas-shell-actions cluster at top-right
    let actions = topBar.querySelector(':scope > .atlas-shell-actions');
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'atlas-shell-actions';
      topBar.appendChild(actions);
    } else if (topBar.lastElementChild !== actions) {
      topBar.appendChild(actions);
    }

    if (pauseBtn && pauseBtn !== exitBtn && !pauseBtn.closest('.atlas-pause-overlay')) {
      pauseBtn.style.position = '';
      pauseBtn.style.top = '';
      pauseBtn.style.right = '';
      pauseBtn.style.zIndex = '';
      actions.appendChild(pauseBtn);
    }
    actions.appendChild(exitBtn);
  }

  // Automatic ARIA coverage for canvases, icon buttons, and HUD/status elements
  function enhanceA11y() {
    const apply = () => {
      const title = (document.title || 'Atlas Cosmosis game').trim();
      document.querySelectorAll('canvas').forEach((cv, idx) => {
        if (!cv.getAttribute('aria-label')) {
          cv.setAttribute('aria-label', idx === 0 ? title + ' interactive board' : title + ' canvas ' + (idx + 1));
        }
        if (!cv.getAttribute('role')) cv.setAttribute('role', 'img');
      });
      document.querySelectorAll('button').forEach(btn => {
        if (!btn.getAttribute('aria-label') && !(btn.textContent || '').trim()) {
          btn.setAttribute('aria-label', btn.title || 'Game control');
        }
      });
      const statusSels = '.hud,.g-hud,.hud-pills,.hudUi,#statusText,.status,.feedback,#feedback,.runHud,.bar,.deal-bar';
      let marked = false;
      document.querySelectorAll(statusSels).forEach(el => {
        if (!el.getAttribute('role')) el.setAttribute('role', 'status');
        if (!el.getAttribute('aria-live')) el.setAttribute('aria-live', 'polite');
        marked = true;
      });
      if (!marked && document.body && !document.getElementById('atlasLiveRegion')) {
        const live = document.createElement('div');
        live.id = 'atlasLiveRegion';
        live.setAttribute('role', 'status');
        live.setAttribute('aria-live', 'polite');
        live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;';
        document.body.appendChild(live);
      }
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => { apply(); setTimeout(apply, 350); }, { once: true });
    } else {
      apply();
      setTimeout(apply, 350);
    }
  }

  enhanceA11y();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { normalizeGameShell(); setTimeout(normalizeGameShell, 250); }, { once: true });
  else { normalizeGameShell(); setTimeout(normalizeGameShell, 250); }

  return Object.freeze({
    exit,
    sfx,
    isMuted,
    setMuted,
    toggleMute,
    postAtlas,
    post,
    hello,
    reportScore,
    getCosmosArt,
    isPaused,
    setPaused,
    togglePause,
    onPause,
    requestAnimationFrame: requestGameFrame,
    cancelAnimationFrame: cancelGameFrame,
    setTimeout: (callback, delay, ...args) => scheduleGameTimeout(callback, delay, false, args),
    setInterval: (callback, delay, ...args) => scheduleGameTimeout(callback, delay, true, args),
    clearTimeout: clearGameTimer,
    clearInterval: clearGameTimer,
    getTimerPace,
    setTimerPace,
    triggerPatch(patchId) { if (typeof patchId === 'string' && patchId) post('patchEvent', { patchId }); },
    mountPauseControl,
    enableUniversalPause,
    requireLandscape,
    requirePortrait,
    enhanceA11y,
    normalizeGameShell
  });
})();
