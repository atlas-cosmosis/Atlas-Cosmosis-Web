// Atlas Cosmosis shared TileBuilderKit
// Reusable timed multi-level spatial grid, strike/firing tracker, and star-rating session engine.
window.AtlasTileBuilderKit = (function () {
  function createSession(config) {
    const cfg = config || {};
    const rows = cfg.rows || 4;
    const cols = cfg.cols || 5;
    const levels = Array.isArray(cfg.levels) ? cfg.levels : [];
    const maxStrikes = typeof cfg.maxStrikes === 'number' ? cfg.maxStrikes : 3;

    const state = {
      levelIdx: 0,
      timed: cfg.timed !== false,
      timeLeft: levels[0] ? levels[0].timeLimit : 60,
      strikes: 0,
      maxStrikes,
      done: false,
      failed: false,
      failReason: '',
      stars: levels.map(() => 0),
      grid: []
    };

    function loadLevel(idx) {
      state.levelIdx = Math.max(0, Math.min(levels.length - 1, idx));
      const lv = levels[state.levelIdx];
      state.grid = Array.from({ length: rows }, () => Array(cols).fill(null));
      if (lv && Array.isArray(lv.fixed)) {
        lv.fixed.forEach(([r, c, kind]) => {
          if (r >= 0 && r < rows && c >= 0 && c < cols) state.grid[r][c] = kind;
        });
      }
      state.timeLeft = lv ? lv.timeLimit : 60;
      state.strikes = 0;
      state.done = false;
      state.failed = false;
      state.failReason = '';
      return lv;
    }

    function currentLevel() {
      return levels[state.levelIdx] || null;
    }

    function completeLevel() {
      if (state.done || state.failed) return 0;
      state.done = true;
      const lv = currentLevel();
      const ratio = state.timed && lv ? state.timeLeft / lv.timeLimit : 0.8;
      const earned = ratio >= 0.45 ? 3 : ratio >= 0.2 ? 2 : 1;
      state.stars[state.levelIdx] = Math.max(state.stars[state.levelIdx], earned);
      return earned;
    }

    function addStrike(reason) {
      if (state.done || state.failed) return false;
      state.strikes = Math.min(state.maxStrikes, state.strikes + 1);
      if (state.strikes >= state.maxStrikes) {
        state.failed = true;
        state.failReason = reason || 'Too many council violations.';
        return true;
      }
      return false;
    }

    function failLevel(reason) {
      if (state.done || state.failed) return;
      state.failed = true;
      state.failReason = reason || 'Council deadline missed.';
    }

    function tick(dt) {
      if (!state.timed || state.done || state.failed) return false;
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        return true;
      }
      return false;
    }

    function totalStars() {
      return state.stars.reduce((acc, s) => acc + s, 0);
    }

    return { state, loadLevel, currentLevel, completeLevel, addStrike, failLevel, tick, totalStars };
  }

  return Object.freeze({ createSession });
})();
