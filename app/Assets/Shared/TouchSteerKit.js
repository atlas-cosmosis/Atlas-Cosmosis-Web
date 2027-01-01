// Atlas Cosmosis shared TouchSteerKit
// Reusable touch-first finger-follow, thumb D-pad, and keyboard steering controller.
window.AtlasTouchSteerKit = (function () {
  function create(canvas, dpadEl, opts) {
    const o = opts || {};
    const deadzone = typeof o.deadzone === 'number' ? o.deadzone : 10;
    const isActive = typeof o.isActive === 'function' ? o.isActive : () => true;
    const keys = { up: false, down: false, left: false, right: false };
    const pointer = { active: false, x: 0, y: 0 };

    function toCanvas(e) {
      const rect = canvas.getBoundingClientRect();
      return {
        x: ((e.clientX - rect.left) / rect.width) * canvas.width,
        y: ((e.clientY - rect.top) / rect.height) * canvas.height
      };
    }

    canvas.addEventListener('pointerdown', (e) => {
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      }
      const pt = toCanvas(e);
      pointer.active = true;
      pointer.x = pt.x;
      pointer.y = pt.y;
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!pointer.active) return;
      const pt = toCanvas(e);
      pointer.x = pt.x;
      pointer.y = pt.y;
    });
    const endPtr = () => { pointer.active = false; };
    canvas.addEventListener('pointerup', endPtr);
    canvas.addEventListener('pointercancel', endPtr);

    if (dpadEl) {
      dpadEl.querySelectorAll('[data-dir]').forEach((b) => {
        const dir = b.dataset.dir;
        const down = (e) => { e.preventDefault(); keys[dir] = true; b.classList.add('pressed'); };
        const up = (e) => { e.preventDefault(); keys[dir] = false; b.classList.remove('pressed'); };
        b.addEventListener('pointerdown', down);
        b.addEventListener('pointerup', up);
        b.addEventListener('pointerleave', up);
        b.addEventListener('pointercancel', up);
      });
    }

    window.addEventListener('keydown', (e) => {
      if (!isActive()) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') { keys.up = true; e.preventDefault(); }
      if (k === 'arrowdown' || k === 's') { keys.down = true; e.preventDefault(); }
      if (k === 'arrowleft' || k === 'a') { keys.left = true; e.preventDefault(); }
      if (k === 'arrowright' || k === 'd') { keys.right = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowup' || k === 'w') keys.up = false;
      if (k === 'arrowdown' || k === 's') keys.down = false;
      if (k === 'arrowleft' || k === 'a') keys.left = false;
      if (k === 'arrowright' || k === 'd') keys.right = false;
    });

    function reset() {
      pointer.active = false;
      keys.up = keys.down = keys.left = keys.right = false;
    }

    function getVector(px, py) {
      const dx = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
      const dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      if (dx !== 0 || dy !== 0) {
        const m = Math.hypot(dx, dy);
        return { x: dx / m, y: dy / m };
      }
      if (pointer.active) {
        const rx = pointer.x - px;
        const ry = pointer.y - py;
        const d = Math.hypot(rx, ry);
        if (d > deadzone) return { x: rx / d, y: ry / d };
      }
      return { x: 0, y: 0 };
    }

    return { pointer, keys, getVector, reset };
  }

  return Object.freeze({ create });
})();
