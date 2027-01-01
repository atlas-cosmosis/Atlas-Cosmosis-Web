// Atlas Cosmosis - Shared AuditDeskKit
// Reusable dossier inspection, stamp verdict, streak, reputation, big-button styling, and fail/complete popup modal.
window.AtlasAuditDeskKit = (function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function getCosmosFace(mood) {
    const bridge = window.AtlasGameBridge;
    const artObj = (bridge && typeof bridge.getCosmosArt === 'function' ? bridge.getCosmosArt() : null)
      || window.art
      || window.AtlasExpeditionArt
      || window.AtlasExpeditionArt30
      || {};
    return artObj[mood] || artObj.normal || artObj.happy || '';
  }

  function ensureStyles() {
    if (document.getElementById('atlasAuditDeskStyles')) return;
    const st = document.createElement('style');
    st.id = 'atlasAuditDeskStyles';
    st.textContent = `
      .adk-stamp-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
        gap: 12px;
        width: 100%;
        margin-top: auto;
      }
      .adk-stamp-stack {
        display: flex;
        flex-direction: column;
        gap: 11px;
        width: 100%;
      }
      .adk-stamp-btn,
      .adk-next-btn {
        min-height: 56px;
        padding: 14px 20px;
        border-radius: 13px;
        font-family: inherit;
        font-size: 15px;
        font-weight: 900;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        transition: transform 0.12s ease, filter 0.15s ease, opacity 0.15s ease;
      }
      .adk-stamp-btn:hover:not(:disabled),
      .adk-next-btn:hover:not(:disabled) {
        transform: translateY(-1px);
        filter: brightness(1.07);
      }
      .adk-stamp-btn:disabled {
        opacity: 0.52;
        cursor: default;
        transform: none;
      }
      .adk-next-btn {
        width: 100%;
        min-height: 52px;
        background: linear-gradient(135deg, #fbbf24, #f59e0b);
        color: #0b1422;
        border: none;
        box-shadow: 0 6px 18px rgba(245, 158, 11, 0.28);
      }
      .adk-modal-backdrop {
        position: fixed;
        inset: 0;
        z-index: 950;
        display: none;
        align-items: center;
        justify-content: center;
        padding: 20px;
        background: rgba(3, 9, 18, 0.86);
        backdrop-filter: blur(5px);
      }
      .adk-modal-backdrop.open {
        display: flex;
      }
      .adk-modal-card {
        width: min(500px, 100%);
        background: linear-gradient(180deg, #102138, #081322);
        border: 2px solid #38bdf8;
        border-radius: 18px;
        padding: 24px 24px 22px;
        text-align: center;
        color: #f1f5f9;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.65);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 12px;
      }
      .adk-modal-card.is-fail {
        border-color: #fb7185;
        background: linear-gradient(180deg, #271222, #120914);
      }
      .adk-modal-card.is-win {
        border-color: #34d399;
        background: linear-gradient(180deg, #0e2829, #07151c);
      }
      .adk-modal-avatar {
        width: 92px;
        height: 92px;
        object-fit: contain;
      }
      .adk-modal-kicker {
        font-size: 11px;
        font-weight: 900;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        padding: 4px 12px;
        border-radius: 999px;
        background: rgba(56, 189, 248, 0.18);
        color: #bae6fd;
      }
      .adk-modal-card.is-fail .adk-modal-kicker {
        background: rgba(244, 63, 94, 0.22);
        color: #fecdd3;
      }
      .adk-modal-card.is-win .adk-modal-kicker {
        background: rgba(16, 185, 129, 0.22);
        color: #a7f3d0;
      }
      .adk-modal-title {
        font-size: 23px;
        font-weight: 900;
        color: #ffffff;
        margin: 0;
      }
      .adk-modal-desc {
        font-size: 13.5px;
        line-height: 1.5;
        color: #cbd5e1;
        margin: 0;
      }
      .adk-modal-stats {
        width: 100%;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 8px;
      }
      .adk-modal-stat {
        background: rgba(4, 12, 22, 0.78);
        border: 1px solid rgba(148, 163, 184, 0.24);
        border-radius: 10px;
        padding: 10px 8px;
      }
      .adk-modal-stat b {
        display: block;
        font-size: 20px;
        font-weight: 900;
        color: #ffffff;
      }
      .adk-modal-stat span {
        font-size: 10.5px;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: #94a3b8;
      }
      .adk-modal-actions {
        width: 100%;
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 10px;
        margin-top: 4px;
      }
      .adk-modal-exit {
        min-height: 52px;
        padding: 12px 18px;
        border-radius: 13px;
        border: 1px solid rgba(251, 113, 133, 0.58);
        background: rgba(244, 63, 94, 0.16);
        color: #ffe4e6;
        font-size: 14px;
        font-weight: 800;
        cursor: pointer;
      }
      .adk-modal-exit:hover {
        background: rgba(244, 63, 94, 0.28);
        color: #ffffff;
      }
    `;
    document.head.appendChild(st);
  }

  let modalEl = null;

  function ensureModal() {
    ensureStyles();
    if (modalEl && document.body.contains(modalEl)) return modalEl;
    modalEl = document.createElement('div');
    modalEl.className = 'adk-modal-backdrop';
    modalEl.id = 'adkEndModal';
    modalEl.setAttribute('role', 'dialog');
    modalEl.setAttribute('aria-modal', 'true');
    modalEl.innerHTML = `
      <div class="adk-modal-card" id="adkModalCard">
        <img class="adk-modal-avatar" id="adkModalAvatar" alt="Cosmos">
        <div class="adk-modal-kicker" id="adkModalKicker">AUDIT STATUS</div>
        <h2 class="adk-modal-title" id="adkModalTitle">Shift Ended</h2>
        <p class="adk-modal-desc" id="adkModalDesc"></p>
        <div class="adk-modal-stats" id="adkModalStats"></div>
        <div class="adk-modal-actions">
          <button type="button" class="adk-next-btn" id="adkModalRestart">Start New Shift</button>
          <button type="button" class="adk-modal-exit" id="adkModalExit">Exit</button>
        </div>
      </div>
    `;
    document.body.appendChild(modalEl);
    return modalEl;
  }

  function showEndModal(opts) {
    const o = opts || {};
    const m = ensureModal();
    const card = document.getElementById('adkModalCard');
    const isFail = !!o.failed || (!o.won && o.failed !== false);
    card.className = 'adk-modal-card ' + (o.won ? 'is-win' : 'is-fail');
    document.getElementById('adkModalAvatar').src = getCosmosFace(o.won ? 'happy' : 'think');
    document.getElementById('adkModalKicker').textContent = o.kicker || (o.won ? 'AUDIT SHIFT PASSED' : 'SHIFT FAILED');
    document.getElementById('adkModalTitle').textContent = o.title || (o.won ? 'Audit Commended' : 'Credibility Depleted');
    document.getElementById('adkModalDesc').textContent = o.description || '';
    const stats = Array.isArray(o.stats) ? o.stats : [];
    document.getElementById('adkModalStats').innerHTML = stats.map(s =>
      `<div class="adk-modal-stat"><b>${esc(s.value)}</b><span>${esc(s.label)}</span></div>`
    ).join('');
    const restartBtn = document.getElementById('adkModalRestart');
    restartBtn.textContent = o.restartLabel || 'Start New Shift';
    restartBtn.onclick = () => {
      hideEndModal();
      if (typeof o.onRestart === 'function') o.onRestart();
    };
    const exitBtn = document.getElementById('adkModalExit');
    exitBtn.onclick = () => {
      if (window.AtlasGameBridge) window.AtlasGameBridge.exit();
    };
    m.classList.add('open');
  }

  function hideEndModal() {
    if (modalEl) modalEl.classList.remove('open');
  }

  function createDesk(config) {
    ensureStyles();
    const cfg = config || {};
    const gameId = cfg.gameId || 'greenwash-detector';
    const cases = Array.isArray(cfg.cases) ? cfg.cases : [];
    const roundSize = cfg.roundSize || 10;
    const repPenalty = typeof cfg.reputationPenalty === 'number' ? cfg.reputationPenalty : 20;
    const bridge = window.AtlasGameBridge;
    if (bridge) bridge.hello(gameId);

    const state = {
      deck: [],
      index: 0,
      score: 0,
      correct: 0,
      streak: 0,
      reputation: 100,
      answered: false,
      finished: false
    };

    function start() {
      hideEndModal();
      state.deck = shuffle(cases).slice(0, Math.min(roundSize, cases.length));
      state.index = 0;
      state.score = 0;
      state.correct = 0;
      state.streak = 0;
      state.reputation = 100;
      state.answered = false;
      state.finished = false;
      return current();
    }

    function current() {
      return state.deck[state.index] || null;
    }

    function judge(verdict) {
      if (state.answered || state.finished) return null;
      const item = current();
      if (!item) return null;
      state.answered = true;
      const ok = verdict === item.verdict;
      if (bridge) bridge.sfx('stamp');
      if (ok) {
        state.correct++;
        state.streak++;
        state.score += 120 + Math.min(80, (state.streak - 1) * 20);
        state.reputation = Math.min(100, state.reputation + 5);
        if (bridge) bridge.sfx('signalOK');
      } else {
        state.streak = 0;
        state.reputation = Math.max(0, state.reputation - repPenalty);
        if (bridge) bridge.sfx('signalFail');
      }
      const failed = state.reputation <= 0;
      if (failed) {
        state.finished = true;
        if (bridge) {
          bridge.sfx('alert');
          bridge.reportScore(gameId, {
            score: state.score,
            won: false,
            correct: state.correct,
            total: state.deck.length,
            fragment: false
          });
        }
      }
      return { ok, failed, item, score: state.score, reputation: state.reputation, streak: state.streak };
    }

    function next() {
      if (state.reputation <= 0 || state.index + 1 >= state.deck.length) {
        state.finished = true;
        const won = state.reputation > 0 && state.correct >= Math.ceil(state.deck.length * 0.6);
        if (bridge) {
          bridge.sfx(won ? 'achievement' : 'alert');
          bridge.reportScore(gameId, {
            score: state.score,
            won,
            correct: state.correct,
            total: state.deck.length,
            fragment: won
          });
        }
        return null;
      }
      state.index++;
      state.answered = false;
      return current();
    }

    return { state, start, current, judge, next, shuffle };
  }

  return Object.freeze({ createDesk, shuffle, ensureStyles, showEndModal, hideEndModal });
})();
