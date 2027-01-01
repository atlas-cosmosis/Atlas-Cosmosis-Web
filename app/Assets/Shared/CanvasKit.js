// Atlas Cosmosis shared CanvasKit (v5.0 foundation)
// Cached starfield backdrop, bursts, shockwaves, DPR ResizeObserver, reduced-motion, visibility-safe loop.
window.AtlasCanvasKit = (function () {
  const backdrops = new WeakMap();

  function reducedMotion() {
    try {
      if (window.AtlasMotionPolicy && typeof window.AtlasMotionPolicy.isReduced === 'function') {
        if (window.AtlasMotionPolicy.isReduced()) return true;
      }
      if (document.body && document.body.classList.contains('calm')) return true;
      if (typeof state !== 'undefined' && state && state.prefs && (state.prefs.motion === false || state.prefs.calm)) return true;
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
    } catch (_) {}
    return false;
  }

  function paintStars(ctx, W, H, opts) {
    const o = opts || {};
    const c0 = o.topColor || '#071222';
    const c1 = o.midColor || '#1b2444';
    const c2 = o.botColor || '#221836';
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, c0);
    g.addColorStop(0.6, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const n0 = o.nebulaA || '#277c9f39';
    const n1 = o.nebulaB || '#8b4a752b';
    for (let j = 0; j < 2; j++) {
      const x = W * (0.24 + j * 0.51);
      const y = H * (0.25 + j * 0.48);
      const n = ctx.createRadialGradient(x, y, 0, x, y, Math.max(W, H) * 0.62);
      n.addColorStop(0, j ? n1 : n0);
      n.addColorStop(1, '#08132000');
      ctx.fillStyle = n;
      ctx.fillRect(0, 0, W, H);
    }
    const count = o.count || 120;
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = i % 9 === 0 ? '#d5f4ff' : '#8395ba75';
      const x = (i * 137 + 37) % Math.max(1, W);
      const y = (i * 61 + 13) % Math.max(1, H);
      const r = i % 9 === 0 ? 1.5 : 0.6;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      if (i % 23 === 0) {
        ctx.fillRect(x - 3, y - 0.4, 6, 0.8);
        ctx.fillRect(x - 0.4, y - 3, 0.8, 6);
      }
    }
  }

  function releaseBackdrop(ctx) {
    const old = backdrops.get(ctx);
    if (old) {
      old.canvas.width = 0;
      old.canvas.height = 0;
      backdrops.delete(ctx);
    }
  }

  function drawStars(ctx, W, H, opts) {
    const m = ctx.getTransform();
    const key = opts ? JSON.stringify(opts) : '';
    if (
      ctx.globalAlpha !== 1 ||
      ctx.globalCompositeOperation !== 'source-over' ||
      ctx.shadowBlur ||
      ctx.shadowOffsetX ||
      ctx.shadowOffsetY ||
      ctx.filter !== 'none' ||
      !m.isIdentity ||
      W !== ctx.canvas.width ||
      H !== ctx.canvas.height
    ) {
      paintStars(ctx, W, H, opts);
      return;
    }
    let old = backdrops.get(ctx);
    if (!old || old.w !== W || old.h !== H || old.key !== key) {
      releaseBackdrop(ctx);
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const c = canvas.getContext('2d');
      if (!c) {
        paintStars(ctx, W, H, opts);
        return;
      }
      paintStars(c, W, H, opts);
      old = { canvas, w: W, h: H, key };
      backdrops.set(ctx, old);
    }
    ctx.drawImage(old.canvas, 0, 0);
    ctx.fillStyle = '#8395ba75';
    ctx.beginPath();
    ctx.arc((119 * 137 + 37) % Math.max(1, W), (119 * 61 + 13) % Math.max(1, H), 0.6, 0, Math.PI * 2);
  }

  let _sharedParticles = [];
  let _sharedWaves = [];

  function burstAt(x, y, c, count, minSpeed, maxSpeed, trackShared = true) {
    const n = count || 24;
    const lo = minSpeed == null ? 45 : minSpeed;
    const span = maxSpeed == null ? 125 : Math.max(10, maxSpeed - lo);
    const items = Array.from({ length: n }, (_, i) => {
      const a = (i * Math.PI * 2) / n;
      const s = lo + Math.random() * span;
      return { x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c, life: 0.65 + Math.random() * 0.3, size: 3 };
    });
    if (trackShared && _sharedParticles.length < 220) _sharedParticles.push(...items.map(p => ({ ...p })));
    return items;
  }

  function drawBurst(ctx, particles, dt) {
    const useShared = !Array.isArray(particles);
    const list = useShared ? _sharedParticles : particles;
    const step = typeof dt === 'number' ? dt : (typeof particles === 'number' ? particles : 1 / 60);
    for (const p of list) {
      p.x += p.vx * step;
      p.y += p.vy * step;
      p.life -= step;
      if (p.life > 0) {
        ctx.globalAlpha = Math.min(1, p.life / 0.6);
        ctx.fillStyle = p.c;
        const sz = p.size || 3;
        ctx.fillRect(p.x, p.y, sz, sz);
      }
    }
    ctx.globalAlpha = 1;
    const alive = list.filter(p => p.life > 0);
    if (useShared) _sharedParticles = alive;
    return alive;
  }

  function shockwave(x, y, color, maxR, duration) {
    const sw = { x, y, color: color || '#76fbff', r: 6, maxR: maxR || 72, life: duration || 0.42, maxLife: duration || 0.42 };
    if (_sharedWaves.length < 24) _sharedWaves.push({ ...sw });
    return sw;
  }

  function drawShockwaves(ctx, waves, dt) {
    const useShared = !Array.isArray(waves);
    const list = useShared ? _sharedWaves : waves;
    const step = typeof dt === 'number' ? dt : (typeof waves === 'number' ? waves : 1 / 60);
    for (const w of list) {
      w.life -= step;
      if (w.life <= 0) continue;
      const t = 1 - w.life / w.maxLife;
      const rad = w.r + (w.maxR - w.r) * t;
      ctx.save();
      ctx.globalAlpha = Math.max(0, (1 - t) * 0.78);
      ctx.strokeStyle = w.color;
      ctx.lineWidth = Math.max(1, 3 * (1 - t));
      ctx.beginPath();
      ctx.arc(w.x, w.y, rad, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const alive = list.filter(w => w.life > 0);
    if (useShared) _sharedWaves = alive;
    return alive;
  }

  function observeField(field, resize) {
    let lastW = 0, lastH = 0;
    function sync() {
      if (!field.isConnected) return;
      const w = Math.round(field.clientWidth);
      const h = Math.round(field.clientHeight);
      if (w < 40 || h < 40 || (w === lastW && h === lastH)) return;
      lastW = w;
      lastH = h;
      resize(w, h);
    }
    const observer = new ResizeObserver(sync);
    observer.observe(field);
    sync();
    return () => observer.disconnect();
  }

  // Match the drawn image when a fixed buffer is letterboxed by object-fit.
  function pointerPosition(canvas, event) {
    const rect = canvas.getBoundingClientRect();
    const contained = canvas.classList.contains('atlas-canvas-contained');
    const style = getComputedStyle(canvas);
    const px = property => parseFloat(style[property]) || 0;
    const left = px('borderLeftWidth') + px('paddingLeft');
    const top = px('borderTopWidth') + px('paddingTop');
    const width = rect.width - left - px('borderRightWidth') - px('paddingRight');
    const height = rect.height - top - px('borderBottomWidth') - px('paddingBottom');
    const scaleX = width / canvas.width;
    const scaleY = height / canvas.height;
    const xScale = contained ? Math.min(scaleX, scaleY) : scaleX;
    const yScale = contained ? xScale : scaleY;
    return {
      x: (event.clientX - rect.left - left - (width - canvas.width * xScale) / 2) / xScale,
      y: (event.clientY - rect.top - top - (height - canvas.height * yScale) / 2) / yScale
    };
  }

  // Map a canvas point to its displayed area, including object-fit letterboxing.
  function placeAction(button, canvas, x, y) {
    const scale = Math.min(canvas.clientWidth / canvas.width, canvas.clientHeight / canvas.height);
    const fieldWidth = canvas.width * scale;
    const fieldHeight = canvas.height * scale;
    const left = canvas.offsetLeft + (canvas.clientWidth - fieldWidth) / 2;
    const top = canvas.offsetTop + (canvas.clientHeight - fieldHeight) / 2;
    const halfWidth = Math.min(97, fieldWidth / 2);
    const halfHeight = Math.min(26, fieldHeight / 2);
    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    button.style.left = left + clamp(x * scale, halfWidth, fieldWidth - halfWidth) + 'px';
    button.style.top = top + clamp(y * scale, halfHeight, fieldHeight - halfHeight) + 'px';
  }

  function bindPointerDrag(canvas, move) {
    let pointer = null;
    canvas.addEventListener('pointerdown', event => {
      if (pointer !== null || event.button !== 0) return;
      pointer = event.pointerId;
      canvas.setPointerCapture(pointer);
      move(event);
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId === pointer) move(event);
    });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
      canvas.addEventListener(type, event => {
        if (event.pointerId === pointer) pointer = null;
      });
    }
  }

  function fitCanvas(cv, ctx, w, h, maxDpr) {
    const dpr = Math.min(window.devicePixelRatio || 1, maxDpr || 2);
    cv.width = Math.round(w * dpr);
    cv.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return dpr;
  }

  function loop(cv, renderFrame, onHide, extraCleanup) {
    let raf = 0, last = 0, disposed = false;
    function schedule() {
      if (!disposed && !raf && !document.hidden && cv.isConnected) {
        raf = requestAnimationFrame(tick);
      }
    }
    function tick(now) {
      raf = 0;
      if (disposed || !cv.isConnected || document.hidden) return;
      const raw = last ? (now - last) / 1000 : 0;
      const dt = Math.min(0.045, raw);
      last = now;
      renderFrame(dt, now, raw);
      schedule();
    }
    const vis = () => {
      if (disposed) return;
      last = 0;
      if (document.hidden) {
        cancelAnimationFrame(raf);
        raf = 0;
        if (onHide) onHide();
      } else {
        schedule();
      }
    };
    document.addEventListener('visibilitychange', vis);
    schedule();
    return function dispose() {
      if (disposed) return;
      disposed = true;
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', vis);
      if (cv instanceof HTMLCanvasElement) {
        const c = cv.getContext('2d');
        if (c) releaseBackdrop(c);
      }
      if (extraCleanup) extraCleanup();
    };
  }

  function wrapText(ctx, text, maxWidth) {
    const lines = [];
    let line = '';
    for (const word of String(text || '').split(' ')) {
      const trial = line ? line + ' ' + word : word;
      if (line && ctx.measureText(trial).width > maxWidth) {
        lines.push(line);
        line = word;
      } else {
        line = trial;
      }
    }
    if (line) lines.push(line);
    return lines;
  }

  function fitResponsiveCanvas(cv, ctx, container, onSize, maxDpr) {
    const target = container || cv.parentElement || document.body;
    return observeField(target, (w, h) => {
      const dpr = fitCanvas(cv, ctx, w, h, maxDpr || 2);
      cv.style.width = w + 'px';
      cv.style.height = h + 'px';
      if (typeof onSize === 'function') onSize(w, h, dpr);
    });
  }

  // Display fixed-coordinate games without stretching their input coordinate space.
  function fitArtworkCanvases() {
    for (const canvas of document.querySelectorAll('canvas[data-aspect-fit]')) {
      const parent = canvas.parentElement;
      let pending = false;
      const fit = () => {
        pending = false;
        if (!canvas.isConnected || !canvas.width || !canvas.height) return;
        const style = getComputedStyle(parent);
        const number = key => parseFloat(style[key]) || 0;
        const availableWidth = parent.clientWidth - number('paddingLeft') - number('paddingRight');
        const availableHeight = parent.clientHeight - number('paddingTop') - number('paddingBottom');
        if (availableWidth <= 0 || availableHeight <= 0) return;
        const ratio = canvas.width / canvas.height;
        const width = Math.min(availableWidth, availableHeight * ratio);
        const height = width / ratio;
        Object.assign(canvas.style, {
          width: width + 'px', height: height + 'px',
          maxWidth: '100%', maxHeight: 'none', minWidth: '0', minHeight: '0',
          flex: '0 0 auto', objectFit: 'contain',
        });
      };
      const schedule = () => {
        if (pending) return;
        pending = true;
        requestAnimationFrame(fit);
      };
      new ResizeObserver(schedule).observe(parent);
      new MutationObserver(schedule).observe(canvas, { attributes: true, attributeFilter: ['width', 'height'] });
      schedule();
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', fitArtworkCanvases, { once: true });
  } else fitArtworkCanvases();

  return Object.freeze({
    pointerPosition,
    placeAction,
    bindPointerDrag,
    fitResponsiveCanvas,
    reducedMotion,
    paintStars,
    drawStars,
    releaseBackdrop,
    burstAt,
    drawBurst,
    shockwave,
    drawShockwaves,
    observeField,
    fitCanvas,
    loop,
    wrapText
  });
})();
