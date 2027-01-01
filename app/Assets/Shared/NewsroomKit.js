// Atlas Cosmosis - Shared Cosmos World News (CWN) Studio Engine
// Single source of truth for all CWN games across expeditions.
window.AtlasNewsroomKit = (function () {
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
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

  // Reusable Telemetry SVG Builders (keeps every CWN game lean and crisp)
  function svgBars(title, items, opts) {
    const o = opts || {};
    const bg = o.bg || '#07171f';
    const ink = o.ink || '#94a3b8';
    const n = Math.max(1, items.length);
    const gap = 14;
    const totalW = 360;
    const barW = Math.floor((totalW - gap * (n - 1)) / n);
    const maxV = Math.max(1, ...items.map(x => Number(x.v) || 0));
    const bars = items.map((it, i) => {
      const x = 30 + i * (barW + gap);
      const h = Math.max(10, Math.round(((Number(it.v) || 0) / maxV) * 92));
      const y = 142 - h;
      const col = it.c || '#34d399';
      return (
        `<rect x="${x}" y="${y}" width="${barW}" height="${h}" rx="6" fill="${col}" opacity="0.9"/>` +
        `<text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" fill="#ffffff" font-size="11" font-weight="800">${esc(it.val != null ? it.val : it.v)}</text>` +
        `<text x="${x + barW / 2}" y="160" text-anchor="middle" fill="#cbd5e1" font-size="10" font-weight="700">${esc(it.lbl)}</text>`
      );
    }).join('');
    return (
      `<svg viewBox="0 0 420 180" xmlns="http://www.w3.org/2000/svg">` +
      `<rect width="420" height="180" fill="${bg}"/>` +
      `<text x="20" y="22" fill="${ink}" font-size="10.5" font-weight="800" letter-spacing="0.06em">${esc(title)}</text>` +
      `<line x1="22" y1="142" x2="398" y2="142" stroke="#334155" stroke-width="1.5"/>` +
      bars +
      `</svg>`
    );
  }

  function svgTrend(title, series, opts) {
    const o = opts || {};
    const bg = o.bg || '#07171f';
    const xLabel = o.xLabel || '';
    const lines = series.map(s => {
      const pts = s.pts.map((v, i) => {
        const x = 38 + (i / Math.max(1, s.pts.length - 1)) * 348;
        const y = 140 - Math.max(0, Math.min(100, v)) * 1.02;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      const lastX = 38 + 348;
      const lastY = 140 - Math.max(0, Math.min(100, s.pts[s.pts.length - 1])) * 1.02;
      const dash = s.dashed ? ' stroke-dasharray="6,4"' : '';
      return (
        `<polyline fill="none" stroke="${s.c || '#38bdf8'}" stroke-width="3.2"${dash} points="${pts}"/>` +
        `<circle cx="${lastX}" cy="${lastY.toFixed(1)}" r="4.5" fill="${s.c || '#38bdf8'}"/>` +
        `<text x="${(s.lblX || 235)}" y="${(s.lblY || Math.max(36, lastY - 8))}" fill="${s.c || '#38bdf8'}" font-size="10.5" font-weight="800">${esc(s.label || '')}</text>`
      );
    }).join('');
    return (
      `<svg viewBox="0 0 420 180" xmlns="http://www.w3.org/2000/svg">` +
      `<rect width="420" height="180" fill="${bg}"/>` +
      `<text x="20" y="22" fill="#94a3b8" font-size="10.5" font-weight="800" letter-spacing="0.06em">${esc(title)}</text>` +
      `<line x1="36" y1="142" x2="394" y2="142" stroke="#475569" stroke-width="1.5"/>` +
      `<line x1="36" y1="32" x2="36" y2="142" stroke="#475569" stroke-width="1.5"/>` +
      `<line x1="36" y1="88" x2="394" y2="88" stroke="#1e293b" stroke-dasharray="4,4"/>` +
      lines +
      (xLabel ? `<text x="215" y="166" text-anchor="middle" fill="#94a3b8" font-size="10" font-weight="700">${esc(xLabel)}</text>` : '') +
      `</svg>`
    );
  }

  function svgCompare(title, left, right, opts) {
    const o = opts || {};
    const bg = o.bg || '#07171f';
    return (
      `<svg viewBox="0 0 420 180" xmlns="http://www.w3.org/2000/svg">` +
      `<rect width="420" height="180" fill="${bg}"/>` +
      `<text x="20" y="22" fill="#94a3b8" font-size="10.5" font-weight="800" letter-spacing="0.06em">${esc(title)}</text>` +
      `<rect x="18" y="34" width="184" height="128" rx="11" fill="rgba(15,23,42,0.85)" stroke="${left.c || '#34d399'}" stroke-width="2"/>` +
      `<text x="110" y="58" text-anchor="middle" fill="${left.c || '#34d399'}" font-size="11" font-weight="900">${esc(left.head)}</text>` +
      `<text x="110" y="96" text-anchor="middle" fill="#ffffff" font-size="24" font-weight="900">${esc(left.big)}</text>` +
      `<text x="110" y="122" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-weight="700">${esc(left.sub || '')}</text>` +
      `<text x="110" y="142" text-anchor="middle" fill="#94a3b8" font-size="9.5">${esc(left.note || '')}</text>` +
      `<rect x="218" y="34" width="184" height="128" rx="11" fill="rgba(15,23,42,0.85)" stroke="${right.c || '#f87171'}" stroke-width="2"/>` +
      `<text x="310" y="58" text-anchor="middle" fill="${right.c || '#f87171'}" font-size="11" font-weight="900">${esc(right.head)}</text>` +
      `<text x="310" y="96" text-anchor="middle" fill="#ffffff" font-size="24" font-weight="900">${esc(right.big)}</text>` +
      `<text x="310" y="122" text-anchor="middle" fill="#cbd5e1" font-size="10.5" font-weight="700">${esc(right.sub || '')}</text>` +
      `<text x="310" y="142" text-anchor="middle" fill="#94a3b8" font-size="9.5">${esc(right.note || '')}</text>` +
      `</svg>`
    );
  }

  function svgRadar(title, centerLabel, metric, sub, accent) {
    const col = accent || '#38bdf8';
    return (
      `<svg viewBox="0 0 420 180" xmlns="http://www.w3.org/2000/svg">` +
      `<rect width="420" height="180" fill="#061420"/>` +
      `<text x="18" y="22" fill="#94a3b8" font-size="10.5" font-weight="800" letter-spacing="0.06em">${esc(title)}</text>` +
      `<circle cx="128" cy="100" r="62" fill="none" stroke="${col}" stroke-opacity="0.25" stroke-width="1.5"/>` +
      `<circle cx="128" cy="100" r="42" fill="none" stroke="${col}" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="4,4"/>` +
      `<circle cx="128" cy="100" r="22" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="2"/>` +
      `<line x1="66" y1="100" x2="190" y2="100" stroke="${col}" stroke-opacity="0.25"/>` +
      `<line x1="128" y1="38" x2="128" y2="162" stroke="${col}" stroke-opacity="0.25"/>` +
      `<text x="128" y="104" text-anchor="middle" fill="#ffffff" font-size="12" font-weight="900">${esc(centerLabel)}</text>` +
      `<rect x="216" y="42" width="184" height="114" rx="11" fill="rgba(10,28,44,0.88)" stroke="${col}" stroke-width="1.5"/>` +
      `<text x="232" y="68" fill="${col}" font-size="10.5" font-weight="900" letter-spacing="0.08em">LIVE TELEMETRY</text>` +
      `<text x="232" y="102" fill="#ffffff" font-size="22" font-weight="900">${esc(metric)}</text>` +
      `<text x="232" y="128" fill="#cbd5e1" font-size="11" font-weight="700">${esc(sub)}</text>` +
      `</svg>`
    );
  }

  // Backward-compatible session helper
  function createSession(config) {
    const cfg = config || {};
    const gameId = cfg.gameId || 'cosmos-world-news';
    const roundSize = cfg.roundSize || 5;
    const pool = Array.isArray(cfg.stories) ? cfg.stories : [];
    const bridge = window.AtlasGameBridge;
    if (bridge) bridge.hello(gameId);

    const state = {
      deck: [],
      index: 0,
      score: 0,
      correct: 0,
      streak: 0,
      bestStreak: 0,
      answered: false,
      finished: false,
      mood: 'normal'
    };

    function start() {
      state.deck = shuffle(pool).slice(0, Math.min(roundSize, pool.length));
      state.index = 0;
      state.score = 0;
      state.correct = 0;
      state.streak = 0;
      state.bestStreak = 0;
      state.answered = false;
      state.finished = false;
      state.mood = 'normal';
      if (bridge) bridge.sfx('news');
      return current();
    }

    function current() {
      return state.deck[state.index] || null;
    }

    function answer(choiceIdx) {
      if (state.answered || state.finished) return null;
      const item = current();
      if (!item) return null;
      state.answered = true;
      const ok = choiceIdx === item.answer;
      if (ok) {
        state.correct++;
        state.streak++;
        if (state.streak > state.bestStreak) state.bestStreak = state.streak;
        state.score += 100 + Math.min(50, (state.streak - 1) * 15);
        state.mood = 'happy';
        if (bridge) bridge.sfx('signalOK');
      } else {
        state.streak = 0;
        state.mood = 'think';
        if (bridge) bridge.sfx('signalFail');
      }
      return { ok, item, score: state.score, correct: state.correct, streak: state.streak };
    }

    function next() {
      if (state.index + 1 >= state.deck.length) {
        state.finished = true;
        const won = state.correct >= Math.min(state.deck.length, 4);
        state.mood = won ? 'happy' : 'think';
        if (bridge) {
          bridge.sfx(won ? 'achievement' : 'news');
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
      state.mood = 'normal';
      return current();
    }

    return { state, start, current, answer, next, shuffle };
  }

  // Full Shared CWN Studio UI Mount
  function mount(config) {
    const cfg = config || {};
    const gameId = cfg.gameId || 'cosmos-world-news';
    const brandTitle = cfg.brandTitle || 'Cosmos World News';
    const studioTag = cfg.studioTag || 'ON AIR · STUDIO A';
    const camTag = cfg.camTag || 'CWN-HD 1080p';
    const deskLogo = cfg.deskLogo || 'CWN · LIVE DESK';
    const tickerTag = cfg.tickerTag || 'LIVE WIRE';
    const tickerItems = Array.isArray(cfg.tickerItems) && cfg.tickerItems.length
      ? cfg.tickerItems
      : ['CWN LIVE DESK: Standing by for verified broadcast bulletins across the Atlas Cosmosis network.'];
    const stories = Array.isArray(cfg.stories) ? cfg.stories : [];
    const roundSize = Math.min(cfg.roundSize || 5, stories.length);
    const bridge = window.AtlasGameBridge;
    const root = document.getElementById(cfg.rootId || 'cwnRoot') || document.body;

    if (bridge) bridge.hello(gameId);

    const tickerJoined = tickerItems.join('   |   ');

    root.innerHTML = `
      <div class="cwn-app" data-cwn-game="${esc(gameId)}">
        <header class="cwn-topbar atlas-shell-topbar">
          <div class="cwn-brand">
            <span class="cwn-live-pill"><span class="cwn-live-dot"></span>LIVE</span>
            <span class="cwn-brand-title">${esc(brandTitle)}</span>
          </div>
          <div class="cwn-hud">
            <div class="cwn-pill">BULLETIN<span id="cwnNum">1/${roundSize}</span></div>
            <div class="cwn-pill">ACCURACY<span id="cwnAcc">100%</span></div>
            <div class="cwn-pill">STREAK<span id="cwnStreak">0</span></div>
            <button class="atlas-shell-exit" id="cwnExitBtn" type="button">Exit</button>
          </div>
        </header>

        <main class="cwn-stage-wrap">
          <section class="cwn-studio-stage" aria-label="Broadcast Studio">
            <div class="cwn-monitor-wall">
              <div class="cwn-monitor-head">
                <span class="cwn-beat" id="cwnBeat">LIVE FEED</span>
                <span class="cwn-feed-tag" id="cwnFeed">CAM 01</span>
              </div>
              <div class="cwn-chart-box" id="cwnChart"></div>
              <div class="cwn-lower-third">
                <div class="cwn-lt-kicker" id="cwnKicker">BREAKING DESK</div>
                <div class="cwn-lt-headline" id="cwnHeadline">Preparing broadcast...</div>
              </div>
            </div>

            <aside class="cwn-anchor-set" aria-label="Anchor Desk">
              <div class="cwn-anchor-meta">
                <div class="cwn-on-air-bar">
                  <span class="cwn-on-air-chip">${esc(studioTag)}</span>
                  <span class="cwn-cam-tag">${esc(camTag)}</span>
                </div>
                <div class="cwn-anchor-quote" id="cwnQuote">Standing by for your teleprompter line.</div>
              </div>
              <div class="cwn-anchor-visual">
                <img id="cwnAnchorImg" class="cwn-anchor-img" alt="Anchor Cosmos">
                <div class="cwn-news-desk"><span class="cwn-desk-logo">${esc(deskLogo)}</span></div>
              </div>
            </aside>
          </section>

          <section class="cwn-console-card" aria-label="Teleprompter Line Selector">
            <div class="cwn-desk-bar" id="cwnDeskBar">
              <div class="cwn-desk-copy" id="cwnDeskCopy"></div>
              <button class="cwn-next-btn" id="cwnNextBtn" type="button">Next Bulletin -&gt;</button>
            </div>
            <div class="cwn-choices" id="cwnChoices"></div>
          </section>
        </main>

        <footer class="cwn-ticker" aria-label="Live Newscrawl">
          <span class="cwn-ticker-tag">${esc(tickerTag)}</span>
          <div class="cwn-ticker-viewport">
            <div class="cwn-ticker-track">
              <span class="cwn-ticker-seg">${esc(tickerJoined)}</span>
              <span class="cwn-ticker-seg" aria-hidden="true">${esc(tickerJoined)}</span>
            </div>
          </div>
        </footer>

        <div class="cwn-modal-backdrop" id="cwnSummaryModal" role="dialog" aria-modal="true" aria-label="Broadcast Shift Summary">
          <div class="cwn-summary-card">
            <img id="cwnSummaryAvatar" class="cwn-summary-avatar" alt="Cosmos">
            <div class="cwn-summary-kicker" id="cwnSummaryKicker">SHIFT COMPLETE</div>
            <h2 class="cwn-summary-title" id="cwnSummaryTitle">Broadcast Wrapped</h2>
            <p class="cwn-summary-sub" id="cwnSummarySub"></p>
            <div class="cwn-summary-stats">
              <div class="cwn-stat-box"><b id="cwnSumAcc">0%</b><span>Accuracy</span></div>
              <div class="cwn-stat-box"><b id="cwnSumScore">0/0</b><span>Verified</span></div>
              <div class="cwn-stat-box"><b id="cwnSumStreak">0</b><span>Best Streak</span></div>
            </div>
            <div class="cwn-summary-actions">
              <button class="cwn-next-btn" id="cwnReplayBtn" type="button">Start Fresh Shift</button>
              <button class="cwn-sec-btn" id="cwnSummaryExitBtn" type="button">Exit Studio</button>
            </div>
          </div>
        </div>

        <div class="cwn-modal-backdrop" id="cwnZoomModal" role="dialog" aria-modal="true" aria-label="Evidence Enlarged">
          <div class="cwn-zoom-card">
            <div class="cwn-zoom-head">
              <span id="cwnZoomTitle">Broadcast Evidence</span>
              <button class="cwn-sec-btn" id="cwnZoomClose" type="button" style="padding:5px 12px;">Close</button>
            </div>
            <img id="cwnZoomImg" alt="Enlarged broadcast evidence">
          </div>
        </div>
      </div>
    `;

    const elNum = document.getElementById('cwnNum');
    const elAcc = document.getElementById('cwnAcc');
    const elStreak = document.getElementById('cwnStreak');
    const elBeat = document.getElementById('cwnBeat');
    const elFeed = document.getElementById('cwnFeed');
    const elChart = document.getElementById('cwnChart');
    const elKicker = document.getElementById('cwnKicker');
    const elHeadline = document.getElementById('cwnHeadline');
    const elQuote = document.getElementById('cwnQuote');
    const elAnchorImg = document.getElementById('cwnAnchorImg');
    const elDeskBar = document.getElementById('cwnDeskBar');
    const elDeskCopy = document.getElementById('cwnDeskCopy');
    const elNextBtn = document.getElementById('cwnNextBtn');
    const elChoices = document.getElementById('cwnChoices');
    const elSummaryModal = document.getElementById('cwnSummaryModal');
    const elZoomModal = document.getElementById('cwnZoomModal');

    let deck = [];
    let idx = 0;
    let answered = 0;
    let correct = 0;
    let streak = 0;
    let bestStreak = 0;
    let score = 0;
    let locked = false;
    let activeOptions = [];

    function setCosmos(mood) {
      elAnchorImg.src = getCosmosFace(mood);
    }

    function openZoom(src, title) {
      document.getElementById('cwnZoomImg').src = src;
      document.getElementById('cwnZoomTitle').textContent = title || 'Broadcast Evidence';
      elZoomModal.classList.add('open');
    }

    function closeZoom() {
      elZoomModal.classList.remove('open');
    }

    function renderBulletin() {
      const b = deck[idx];
      if (!b) return;
      locked = false;

      elNum.textContent = (idx + 1) + '/' + deck.length;
      elAcc.textContent = answered ? Math.round((correct / answered) * 100) + '%' : '100%';
      elStreak.textContent = String(streak);
      elBeat.textContent = b.beat || b.biome || 'LIVE FIELD DESK';
      elFeed.textContent = b.feed || 'CAM 01';
      elKicker.textContent = b.kicker || 'LIVE BULLETIN';
      elHeadline.textContent = b.headline || '';
      elQuote.textContent = b.quote || 'Ready on camera. Send me the verified on-air line.';

      if (b.image) {
        elChart.innerHTML =
          `<img class="cwn-evidence-img" src="${esc(b.image)}" alt="${esc(b.headline || 'Evidence')}">` +
          `<button class="cwn-zoom-btn" type="button">Enlarge</button>`;
        const imgEl = elChart.querySelector('.cwn-evidence-img');
        const zoomBtn = elChart.querySelector('.cwn-zoom-btn');
        if (imgEl) imgEl.onclick = () => openZoom(b.image, b.headline);
        if (zoomBtn) zoomBtn.onclick = () => openZoom(b.image, b.headline);
      } else {
        const svgContent = typeof b.svg === 'function' ? b.svg() : (b.svg || '');
        elChart.innerHTML = svgContent;
      }

      elDeskBar.className = 'cwn-desk-bar';
      elDeskCopy.innerHTML =
        `<span class="cwn-desk-badge">ON-AIR LINE CUE</span>${esc(b.cue || 'Choose the accurate on-air line for Cosmos to read live:')}`;
      elNextBtn.classList.remove('show');
      setCosmos('normal');

      // Shuffle choices while tracking which index is correct
      const rawLines = Array.isArray(b.lines) ? b.lines : (Array.isArray(b.choices) ? b.choices : []);
      const rightIdx = typeof b.answer === 'number' ? b.answer : 0;
      activeOptions = shuffle(rawLines.map((text, origIdx) => ({ text, isRight: origIdx === rightIdx })));

      elChoices.innerHTML = '';
      const keys = ['A', 'B', 'C', 'D'];
      activeOptions.forEach((opt, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'cwn-choice-btn';
        btn.dataset.choiceIndex = String(i);
        btn.innerHTML =
          `<span class="cwn-choice-key">${keys[i] || (i + 1)}</span>` +
          `<span class="cwn-choice-text">${esc(opt.text)}</span>`;
        btn.onclick = () => pickOption(i);
        elChoices.appendChild(btn);
      });
    }

    function pickOption(i) {
      if (locked) return;
      const b = deck[idx];
      const opt = activeOptions[i];
      if (!b || !opt) return;

      locked = true;
      answered++;
      const btns = Array.from(elChoices.querySelectorAll('.cwn-choice-btn'));
      btns.forEach((btn, bi) => {
        btn.disabled = true;
        if (activeOptions[bi] && activeOptions[bi].isRight) {
          btn.classList.add('is-correct');
        }
      });

      if (opt.isRight) {
        correct++;
        streak++;
        if (streak > bestStreak) bestStreak = streak;
        score += 100 + Math.min(50, (streak - 1) * 15);
        setCosmos('happy');
        elQuote.textContent = b.okQuote || 'Clean take! That verified line just went out live across the network.';
        elDeskBar.className = 'cwn-desk-bar is-ok';
        elDeskCopy.innerHTML = `<span class="cwn-desk-badge">VERIFIED ON AIR</span>${esc(b.explain || '')}`;
        if (bridge) bridge.sfx('signalOK');
      } else {
        streak = 0;
        if (btns[i]) btns[i].classList.add('is-wrong');
        setCosmos('think');
        elQuote.textContent = b.badQuote || 'Hold the teleprompter! Let us run the verified correction on air.';
        elDeskBar.className = 'cwn-desk-bar is-bad';
        elDeskCopy.innerHTML = `<span class="cwn-desk-badge">DESK CORRECTION</span>${esc(b.explain || '')}`;
        if (bridge) bridge.sfx('signalFail');
      }

      elAcc.textContent = Math.round((correct / answered) * 100) + '%';
      elStreak.textContent = String(streak);
      elNextBtn.textContent = (idx < deck.length - 1) ? 'Next Bulletin ->' : 'View Shift Report ->';
      elNextBtn.classList.add('show');
    }

    function finishShift() {
      const pct = deck.length ? Math.round((correct / deck.length) * 100) : 0;
      const fired = correct <= 1;
      const probation = correct >= 2 && correct <= 3;
      const won = correct >= 4;
      const perfect = correct === deck.length;
      document.getElementById('cwnSummaryAvatar').src = getCosmosFace(won ? 'happy' : 'think');
      document.getElementById('cwnSummaryKicker').textContent = fired
        ? 'OFF AIR · CONTRACT TERMINATED'
        : (probation ? 'EDITORIAL REVIEW · PROBATION' : (perfect ? 'PERFECT BROADCAST SHIFT' : 'GREAT JOB ON AIR'));
      document.getElementById('cwnSummaryTitle').textContent = fired
        ? 'Cosmos Fired from the Desk'
        : (probation ? 'Desk Probation' : (perfect ? 'Great Job, Lead Anchor!' : 'Great Job!'));
      document.getElementById('cwnSummarySub').textContent = fired
        ? `You only verified ${correct} of ${deck.length} bulletins, so Cosmos has been fired from the anchor desk. Start a fresh shift to win back the chair.`
        : (probation
            ? `You verified ${correct} of ${deck.length} bulletins and are on desk probation. Hit 4 or 5 accurate calls on your next shift to clear review.`
            : `Great job! You delivered ${correct} of ${deck.length} accurate live bulletins from a pool of ${stories.length} dispatches. Start a fresh shift for new stories.`);
      document.getElementById('cwnSumAcc').textContent = pct + '%';
      document.getElementById('cwnSumScore').textContent = correct + '/' + deck.length;
      document.getElementById('cwnSumStreak').textContent = String(bestStreak);
      elSummaryModal.classList.add('open');

      if (bridge) {
        bridge.sfx(won ? 'achievement' : 'news');
        bridge.reportScore(gameId, {
          score,
          won,
          correct,
          total: deck.length,
          fragment: won
        });
      }
    }

    function startShift() {
      elSummaryModal.classList.remove('open');
      deck = shuffle(stories).slice(0, roundSize);
      idx = 0;
      answered = 0;
      correct = 0;
      streak = 0;
      bestStreak = 0;
      score = 0;
      locked = false;
      if (bridge) bridge.sfx('news');
      renderBulletin();
    }

    elNextBtn.onclick = () => {
      if (idx + 1 < deck.length) {
        idx++;
        renderBulletin();
      } else {
        finishShift();
      }
    };

    document.getElementById('cwnExitBtn').onclick = () => {
      if (bridge) bridge.exit();
    };
    document.getElementById('cwnSummaryExitBtn').onclick = () => {
      if (bridge) bridge.exit();
    };
    document.getElementById('cwnReplayBtn').onclick = startShift;
    document.getElementById('cwnZoomClose').onclick = closeZoom;
    elZoomModal.onclick = (e) => {
      if (e.target === elZoomModal) closeZoom();
    };

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && elZoomModal.classList.contains('open')) {
        closeZoom();
        return;
      }
      if (elSummaryModal.classList.contains('open')) return;
      if (!locked) {
        const keyMap = { '1': 0, '2': 1, '3': 2, '4': 3, a: 0, b: 1, c: 2, d: 3 };
        const k = e.key.toLowerCase();
        if (k in keyMap && activeOptions[keyMap[k]]) {
          pickOption(keyMap[k]);
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        elNextBtn.click();
      }
    });

    if (bridge && typeof bridge.requirePortrait === 'function') {
      bridge.requirePortrait({
        title: 'Rotate to Portrait',
        message: 'Cosmos World News plays best upright on phones. Rotate your device back to portrait to resume.'
      });
    }
    if (bridge && typeof bridge.normalizeGameShell === 'function') {
      bridge.normalizeGameShell();
    }

    startShift();
    return { startShift };
  }

  return Object.freeze({
    mount,
    createSession,
    shuffle,
    svgBars,
    svgTrend,
    svgCompare,
    svgRadar
  });
})();
