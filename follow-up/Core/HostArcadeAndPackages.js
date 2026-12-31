/* Core/HostArcadeAndPackages.js - consolidated host-only Arcade & Local Packages module (exact original execution order preserved) */

;/* Atlas 3.7.1-2. Local-only Arcade preview and pilot games.
   The original lesson and official exclusive files remain pinned and unchanged. */
const AtlasArcade = (() => {
  // The pilot layouts scroll vertically on compact screens. Retain all
  // previously supported sizes and admit the tested compact layouts.
  const canPlayBase = canPlay;
  canPlay = function(id) {
    if (canPlayBase(id)) return true;
    const pilot = ['defence','ANAT101:body-in-crisis','ENVR111:cosmos-world-news','HYDR311:cosmos-weather','ECOL101:cosmos-ecology-news','PLAN121:cwn-civic-desk'].includes(id);
    return pilot && ((innerWidth >= 320 && innerHeight >= 480) ||
                     (innerWidth >= 600 && innerHeight >= 360));
  };
  const reduced = () => state.prefs.motion === false || state.prefs.calm ||
    state.prefs.gameTransitions!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  let origin = null;
  const remember = () => {
    const b = document.activeElement?.closest('.cabinet');
    if (b) origin = { game:b.dataset.game, custom:b.dataset.custom, view };
  };
  function restore() {
    const from = origin; origin = null;
    if (!from || from.view !== view) return;
    const selector = from.game ? '[data-game="' + CSS.escape(from.game) + '"]' :
      from.custom ? '[data-custom="' + CSS.escape(from.custom) + '"]' : '';
    if (selector) document.querySelector('.cabinet' + selector)?.focus({preventScroll:true});
  }
  const navigateBase = navigate;
  navigate = function(destination) {
    const previous = view;
    if (destination !== previous) origin = null;
    if (previous !== 'arcade' && destination !== 'arcade') return navigateBase(destination);
    if (destination === previous || !['hub','home','repo','arcade','graph','obs','settings'].includes(destination)) return;
    stopSpeech();
    view = destination;
    AtlasGameFlow.travel($('content'),()=>{render();window.scrollTo(0,0)},
      destination==='arcade'?'Entering Arcade':'Leaving Arcade');
  };
  const closeBase = closeModal;
  closeModal = function() { const hadOrigin = !!origin; closeBase(); if (hadOrigin) restore(); };
  $('closeModal').onclick = closeModal;
  // Remember the actual invoking cabinet even when a pointer does not focus buttons.
  window.addEventListener('click', e => {
    const b = e.target.closest('.cabinet');
    if (b && (b.dataset.game || b.dataset.custom)) {
      origin = {game:b.dataset.game, custom:b.dataset.custom, view};
    }
  }, true);
  const startBase = gameStart;
  gameStart = function(id) {
    remember();
    const result = startBase(id);
    const g = games.find(x => x[0] === id), body = $('modalbody');
    const heroSlot = $('arcadeBriefHeroSlot');
    if (!g || !$('briefStart3') || !body || !heroSlot || heroSlot.querySelector('.arcadeBriefArt')) return result;
    const i = games.indexOf(g);
    const best = state.arcadeScores?.[id];
    const artSvg = previewUi(id, colorsUi[i], i);
    heroSlot.innerHTML =
      '<div class="arcadeBriefArt'+(id==='defence'?' arcadeBriefAstro':'')+'">' + artSvg +
      '<div class="arcadeBriefMeta"><span class="arcadeBriefKicker">Universal game</span>' +
      (best ? '<span class="arcadeBriefBest">Best ' + esc(String(best)) + '</span>' : '') +
      '</div></div>';
    window.AtlasButtons?.refresh(body);
    return result;
  };
  // This is the existing question selection and scoring contract, with a
  // purpose-built target field and explicit hit/impact/loss feedback.
  const flightBase = quizFlight;
  quizFlight = function(id) {
    if (id === 'speed') return runLightspeedQuiz();
    if (id !== 'defence') return flightBase(id);
    const qs = AtlasReplay.universal(id, quizQuestions(id), 12);
    if (!qs.length) return emptyGame(id);
    let round = 0, score = 0, hull = 3, locked = false, wrongCursor12 = 0;
    const hard = state.prefs.smashDifficulty === 'hard';
    const letters = ['A','B','C','D','E','F'];
    const WRONG_MODES = [
      { id: 'weak_shot', banner: 'WEAK SHOT! SWARM STILL HITS!', fb: 'Weak shot destroyed 1 meteor, but the swarm still hit.' },
      { id: 'wild_miss', banner: 'WIDE MISS! SWARM HITS!', fb: 'Off-target shot missed the main cluster and the swarm hit.' },
      { id: 'weapon_jam', banner: 'WEAPON MALFUNCTION!', fb: 'Cannon misfired before impact.' },
      { id: 'ricochet', banner: 'SHOT RICOCHETED!', fb: 'Weak beam bounced off a giant boulder before impact.' }
    ];

    function fxTone(fn) {
      if (!state.prefs.sound || !state.prefs.fxVolume) return;
      try {
        window.gameAudio = window.gameAudio || new (window.AudioContext || window.webkitAudioContext)();
        if (window.gameAudio.state === 'suspended') window.gameAudio.resume();
        fn(window.gameAudio, Math.max(0.05, (state.prefs.fxVolume ?? 40) / 100));
      } catch {}
    }

    function playChargeFx() {
      fxTone((ac, vol) => {
        const now = ac.currentTime;
        const o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
        o1.type = 'sine'; o2.type = 'triangle';
        o1.frequency.setValueAtTime(195, now); o1.frequency.exponentialRampToValueAtTime(880, now + 0.38);
        o2.frequency.setValueAtTime(290, now); o2.frequency.exponentialRampToValueAtTime(1320, now + 0.38);
        g.gain.setValueAtTime(0.02 * vol, now);
        g.gain.linearRampToValueAtTime(0.24 * vol, now + 0.34);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
        o1.connect(g); o2.connect(g); g.connect(ac.destination);
        o1.start(now); o2.start(now); o1.stop(now + 0.44); o2.stop(now + 0.44);
      });
    }

    function playMegaSmashFx() {
      fxTone((ac, vol) => {
        const now = ac.currentTime;
        const sub = ac.createOscillator(), sg = ac.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(165, now); sub.frequency.exponentialRampToValueAtTime(26, now + 0.85);
        sg.gain.setValueAtTime(0.42 * vol, now); sg.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        sub.connect(sg); sg.connect(ac.destination);
        sub.start(now); sub.stop(now + 0.92);
        const len = Math.floor(ac.sampleRate * 0.85);
        const buf = ac.createBuffer(1, len, ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.35);
        const n = ac.createBufferSource(); n.buffer = buf;
        const f = ac.createBiquadFilter(); f.type = 'lowpass';
        f.frequency.setValueAtTime(2200, now); f.frequency.exponentialRampToValueAtTime(150, now + 0.82);
        const ng = ac.createGain(); ng.gain.setValueAtTime(0.36 * vol, now); ng.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        n.connect(f); f.connect(ng); ng.connect(ac.destination); n.start(now);
      });
    }

    function playWrongFx(modeId) {
      fxTone((ac, vol) => {
        const now = ac.currentTime;
        const o = ac.createOscillator(), g = ac.createGain();
        if (modeId === 'weapon_jam') {
          o.type = 'square';
          o.frequency.setValueAtTime(250, now);
          o.frequency.linearRampToValueAtTime(115, now + 0.12);
          o.frequency.linearRampToValueAtTime(70, now + 0.32);
        } else if (modeId === 'ricochet') {
          o.type = 'triangle';
          o.frequency.setValueAtTime(600, now);
          o.frequency.exponentialRampToValueAtTime(1420, now + 0.14);
          o.frequency.exponentialRampToValueAtTime(410, now + 0.28);
        } else {
          o.type = 'sawtooth';
          o.frequency.setValueAtTime(510, now);
          o.frequency.exponentialRampToValueAtTime(115, now + 0.16);
        }
        g.gain.setValueAtTime(0.16 * vol, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.36);
      });
    }

    function display() {
      if (typeof arcadeCleanup === 'function') { try { arcadeCleanup(); } catch {} }
      if (round >= qs.length || hull <= 0) {
        recordArcade(hard ? 'defenceHard' : id, score);
        shellUi(id, '<div class="bigResult">' + img(hull ? 'happy' : 'think','small') +
          '<div class="kicker">' + (hull ? 'Mission complete' : 'Ship lost') + '</div><h2>' + score + ' / ' + round +
          '</h2><p>' + (hull ? 'All incoming asteroid waves cleared.' : 'Review the explanations and launch again.') +
          '</p><p>' + (hard ? 'Hard' : 'Normal') + ' · Best ' + (state.arcadeScores?.[hard ? 'defenceHard' : id] || 0) +
          '</p><button class="primary" data-game="' + id + '">Play again →</button> ' +
          '<button data-view="arcade">Back to Arcade</button></div>');
        return;
      }
      const q = qs[round];
      locked = false;
      const _pace = window.AtlasGameBridge ? window.AtlasGameBridge.getTimerPace() : 1;
      const limit = _pace === 0 ? 0 : Math.max(6, Math.round(Math.max(8, 21 - round) * (hard ? 0.8 : 1) * _pace));
      let timeLeft = limit;
      let lastWhole = limit;
      let rafId = 0, lastTs = 0;

      shellUi(id, '<div class="hudUi"><strong>Wave ' + (round + 1) + '/' + qs.length +
        ' · <span id="scoreUi">' + score + ' cleared</span></strong><strong id="shieldUi">Hull ' +
        '◆'.repeat(hull) + '◇'.repeat(3 - hull) + '</strong><strong id="timerUi">Impact in ' + limit + 's</strong></div>' +
        '<div class="gameScene smashField smashStage12" id="sceneUi"><canvas id="smashCanvas12" aria-label="Incoming asteroid field approaching Cosmos rocket"></canvas></div>' +
        '<div class="meterUi" aria-label="Time until impact"><i id="timebar" style="width:100%"></i></div>' +
        '<div class="questionCard">' + (poolMode !== 'all' && q.earned ? '' : '<small>Preview · does not award fragments</small>') +
        questionMarkup(q.question) + '</div><div class="answerGrid asteroidAnswers smashAnswers">' +
        q.answers.map((a,i) => '<button data-q="' + i + '"><b aria-hidden="true">' + (letters[i] || i+1) +
          '</b><span>' + esc(a) + '</span></button>').join('') + '</div><div id="feedbackUi" aria-live="polite"></div>');

      const sceneEl = $('sceneUi');
      const canvas = $('smashCanvas12');
      const ctx = canvas.getContext('2d');
      const calm = reduced();
      let width = 640, height = 185, dpr = 1;
      let phase = 'active'; // active | charging | smashing | cleared | wrong_seq | impact
      let chargeTimer = 0;
      const CHARGE_DUR = calm ? 0.12 : 0.38;
      let screenShake = 0, flashAlpha = 0, flashColor = '#ffffff', hitStop = 0;
      let smashWave = null, wrongAction = null, banner = null;
      let stars = [], nebulae = [], engineParticles = [], asteroids = [], particles = [], chunks = [], shockwaves = [];
      const ship = { x: 540, y: 92, targetY: 92, pitch: 0, recoil: 0, surge: 0, hurtTimer: 0, bob: 0 };

      function shipX() { return Math.max(width - Math.min(96, width * 0.15), width * 0.78); }
      function impactX() { return shipX() - 42; }

      function buildShape(seed, verts) {
        const pts = [];
        for (let k = 0; k < verts; k++) {
          const a = (Math.PI * 2 * k) / verts;
          const j = 0.75 + ((Math.sin(seed * 17.3 + k * 5.3) + 1) * 0.21);
          pts.push([Math.cos(a) * j, Math.sin(a) * j]);
        }
        return pts;
      }

      function seedSpace() {
        stars = [];
        for (let k = 0; k < 110; k++) {
          const layer = k < 56 ? 0 : k < 92 ? 1 : 2;
          stars.push({
            x: Math.random() * width,
            y: Math.random() * height,
            r: layer === 0 ? 0.65 : layer === 1 ? 1.1 : 1.65,
            len: layer === 2 ? 11 + Math.random() * 16 : layer === 1 ? 4 + Math.random() * 5 : 0,
            a: layer === 0 ? 0.28 + Math.random() * 0.34 : layer === 1 ? 0.45 + Math.random() * 0.38 : 0.68 + Math.random() * 0.3,
            speed: layer === 0 ? 20 + Math.random() * 16 : layer === 1 ? 60 + Math.random() * 42 : 165 + Math.random() * 105,
            tw: Math.random() * Math.PI * 2,
            tint: k % 9 === 0 ? '#a5f3fc' : k % 11 === 0 ? '#d8b4fe' : '#dbeafe'
          });
        }
        nebulae = [
          { x: width * 0.24, y: height * 0.32, rx: 160, ry: 72, color: 'rgba(92, 54, 178, 0.15)', speed: 14 },
          { x: width * 0.68, y: height * 0.68, rx: 185, ry: 82, color: 'rgba(38, 130, 178, 0.13)', speed: 18 },
          { x: width * 0.9, y: height * 0.22, rx: 130, ry: 60, color: 'rgba(145, 58, 135, 0.11)', speed: 11 }
        ];
      }

      function spawnSwarm() {
        const count = 6 + Math.floor(Math.random() * 6); // 6 to 11 varied unlabelled meteors
        const startBase = Math.max(28, width * 0.045);
        const list = [];
        const hScale = Math.max(0.76, Math.min(1.42, height / 210));
        for (let k = 0; k < count; k++) {
          let tier = 'medium';
          if (k === 0 || (k === 1 && count >= 9)) tier = 'large';
          else if (k % 2 === 1) tier = 'small';
          const radius = (tier === 'large' ? 23 + Math.random() * 9 : tier === 'medium' ? 14 + Math.random() * 6 : 8 + Math.random() * 5) * hScale;
          const band = (k + 0.5) / count;
          const baseY = Math.max(radius + 10, Math.min(height - radius - 10, height * (0.12 + band * 0.76) + (Math.random() - 0.5) * 20));
          const xOff = (Math.random() - 0.5) * 78;
          const speedFactor = tier === 'small' ? 1.04 + Math.random() * 0.07 : tier === 'large' ? 0.95 + Math.random() * 0.05 : 0.99 + Math.random() * 0.06;
          list.push({
            tier, radius,
            startX: startBase + xOff, x: startBase + xOff,
            baseY, y: baseY, speedFactor,
            angle: Math.random() * Math.PI * 2,
            spin: (Math.random() < 0.5 ? -1 : 1) * (tier === 'small' ? 1.4 + Math.random() * 1.2 : 0.35 + Math.random() * 0.6),
            wobblePhase: Math.random() * Math.PI * 2,
            wobbleAmp: 2.5 + Math.random() * 4.5,
            shape: buildShape(round * 19 + k * 3 + Math.random() * 4, tier === 'large' ? 10 : tier === 'medium' ? 9 : 7),
            alive: true, surgeSpeed: 0
          });
        }
        const maxX = Math.max(...list.map(a => a.startX));
        const shift = startBase + 22 - maxX;
        list.forEach(a => { a.startX += shift; a.x = a.startX; });
        asteroids = list;
      }

      function explodeRock(a, mega) {
        a.alive = false;
        const cx = a.x, cy = a.y, sc = Math.max(0.7, a.radius / 19);
        shockwaves.push(
          { x: cx, y: cy, r: 5, maxR: (mega ? 108 : 60) * sc, alpha: 0.95, w: mega ? 5.5 : 3, color: '#ffffff', speed: mega ? 440 : 260 },
          { x: cx, y: cy, r: 3, maxR: (mega ? 88 : 46) * sc, alpha: 0.88, w: mega ? 4 : 2.2, color: mega ? '#ffd166' : '#ff9e57', speed: mega ? 340 : 210 }
        );
        const cCount = mega ? Math.round(9 * sc) : Math.round(5 * sc);
        for (let k = 0; k < cCount; k++) {
          const ang = Math.random() * Math.PI * 2, spd = (mega ? 105 : 65) + Math.random() * (mega ? 220 : 120);
          chunks.push({
            x: cx, y: cy, vx: Math.cos(ang) * spd - (mega ? 50 : 0), vy: Math.sin(ang) * spd,
            size: (3 + Math.random() * 5.5) * Math.min(1.25, sc),
            rot: Math.random() * Math.PI * 2, vrot: (Math.random() - 0.5) * 14,
            life: 0.65 + Math.random() * 0.45, hot: mega ? k % 2 === 0 : k % 3 === 0
          });
        }
        const pal = mega ? ['#ffffff','#fff2a6','#ffd166','#ff8b3d','#ff4f5e','#67f0ff'] : ['#ffd166','#ff8b3d','#ff5c72','#d6ccc2'];
        const pCount = mega ? Math.round(24 * sc) : Math.round(14 * sc);
        for (let k = 0; k < pCount; k++) {
          const ang = Math.random() * Math.PI * 2, spd = 48 + Math.random() * (mega ? 260 : 140), cloud = k < (mega ? 7 : 3);
          particles.push({
            x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            r: cloud ? (8 + Math.random() * 11) * sc : 1.5 + Math.random() * 3,
            color: pal[Math.floor(Math.random() * pal.length)],
            life: cloud ? 0.36 + Math.random() * 0.3 : 0.35 + Math.random() * 0.45, maxLife: 0.8, cloud
          });
        }
      }

      function launchMegaSmash() {
        phase = 'smashing';
        ship.recoil = 15; ship.surge = 0;
        screenShake = calm ? 0 : 18;
        flashAlpha = calm ? 0.25 : 0.72;
        flashColor = '#e6fcff';
        hitStop = calm ? 0 : 0.045;
        playMegaSmashFx();
        smashWave = { x: ship.x - 32, y: ship.y, speed: Math.max(820, width * 1.45), thickness: 56, beamAlpha: 1 };
        shockwaves.push(
          { x: ship.x - 32, y: ship.y, r: 10, maxR: 180, alpha: 0.95, w: 7, color: '#67f0ff', speed: 580 },
          { x: ship.x - 32, y: ship.y, r: 7, maxR: 140, alpha: 0.9, w: 5, color: '#ffd166', speed: 450 }
        );
        banner = { text: 'ASTRO SMASH! PATH CLEARED!', color: '#4be3ac', life: 1.6 };
      }

      function triggerImpact(reasonLabel) {
        phase = 'impact';
        screenShake = calm ? 0 : 18;
        flashAlpha = calm ? 0.22 : 0.55;
        flashColor = '#ff4f64';
        ship.hurtTimer = 0.85;
        ship.recoil = 20;
        const ix = ship.x - 14;
        asteroids.forEach(a => { if (a.alive && a.x > ship.x - 100) explodeRock(a, false); });
        shockwaves.push(
          { x: ix, y: ship.y, r: 8, maxR: 118, alpha: 0.95, w: 5.5, color: '#ff5c72', speed: 340 },
          { x: ix, y: ship.y, r: 5, maxR: 84, alpha: 0.85, w: 3.5, color: '#ffd166', speed: 250 }
        );
        for (let k = 0; k < 34; k++) {
          const ang = Math.random() * Math.PI * 2, spd = 65 + Math.random() * 210;
          particles.push({
            x: ix, y: ship.y + (Math.random() - 0.5) * 18, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            r: 1.8 + Math.random() * 4, color: ['#ff5c72','#ff8b3d','#ffd166','#ffffff','#67f0ff'][k % 5],
            life: 0.36 + Math.random() * 0.42, maxLife: 0.78, cloud: k < 8
          });
        }
        banner = { text: hull <= 0 ? 'SHIP LOST!' : reasonLabel, color: '#ff6b7f', life: 1.6 };
        arcadeSound(hull ? 'wrongImpact' : 'novaCrash');
      }

      const cosmosSprites = {};
      ['normal', 'happy', 'think'].forEach(k => {
        if (typeof art !== 'undefined' && art[k]) {
          const im = new Image();
          im.src = art[k];
          cosmosSprites[k] = im;
        }
      });

      function drawCosmosInPorthole(px, py, pr) {
        // Reuses the shared Atlas Cosmosis mascot art inside the rocket porthole
        ctx.save();
        ctx.beginPath();
        ctx.arc(px, py, pr, 0, Math.PI * 2);
        ctx.clip();
        ctx.fillStyle = '#0e2246';
        ctx.fillRect(px - pr, py - pr, pr * 2, pr * 2);

        const mood = (phase === 'smashing' || phase === 'cleared') ? 'happy' : (ship.hurtTimer > 0 || phase === 'impact') ? 'think' : 'normal';
        const sprite = cosmosSprites[mood] || cosmosSprites.normal;
        if (sprite && sprite.complete && sprite.naturalWidth) {
          const sz = pr * 2.15;
          ctx.drawImage(sprite, px - sz * 0.5, py - sz * 0.48, sz, sz);
        }

        // Glass specular glare arc over porthole
        ctx.strokeStyle = 'rgba(186, 247, 255, 0.58)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(px, py, pr * 0.84, Math.PI * 1.12, Math.PI * 1.48);
        ctx.stroke();
        ctx.restore();
      }

      function drawShip(progress, dt) {
        const dx = ship.x + ship.recoil - ship.surge;
        const dy = ship.y + (calm ? 0 : Math.sin(ship.bob) * 3.8);

        if (!calm) {
          const emit = phase === 'charging' || phase === 'cleared' ? 3 : 1;
          for (let k = 0; k < emit; k++) {
            engineParticles.push({
              x: dx + 30, y: dy + (Math.random() - 0.5) * 8,
              vx: 135 + Math.random() * 120 + (phase === 'cleared' ? 115 : 0),
              vy: (Math.random() - 0.5) * 24,
              r: 1.6 + Math.random() * 2.5,
              life: 0.22 + Math.random() * 0.2, maxLife: 0.42,
              color: phase === 'charging' ? '#ffd166' : '#67f0ff'
            });
          }
        }
        for (let k = engineParticles.length - 1; k >= 0; k--) {
          const ep = engineParticles[k];
          ep.x += ep.vx * dt; ep.y += ep.vy * dt; ep.life -= dt;
          if (ep.life <= 0) { engineParticles.splice(k, 1); continue; }
          ctx.save();
          ctx.globalAlpha = Math.max(0, ep.life / ep.maxLife) * 0.72;
          ctx.fillStyle = ep.color;
          ctx.beginPath(); ctx.arc(ep.x, ep.y, ep.r, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }

        ctx.save();
        ctx.translate(dx, dy);
        ctx.rotate(ship.pitch);

        // Deflector shield arc facing left
        const danger = phase === 'active' ? Math.max(0, (progress - 0.45) / 0.55) : 0;
        ctx.beginPath();
        ctx.arc(-8, 0, 42, Math.PI * 0.64, Math.PI * 1.36);
        ctx.strokeStyle = ship.hurtTimer > 0 ? 'rgba(255, 92, 114, 0.92)'
          : phase === 'charging' ? 'rgba(255, 224, 125, 0.85)'
          : danger > 0.35 ? 'rgba(255, 198, 92, ' + (0.35 + danger * 0.45).toFixed(2) + ')'
          : 'rgba(103, 240, 255, 0.34)';
        ctx.lineWidth = ship.hurtTimer > 0 || phase === 'charging' ? 3.5 : 2 + danger * 1.5;
        ctx.stroke();

        // Draw rocket hull facing LEFT
        ctx.save();
        ctx.rotate(-Math.PI / 2);

        const flame = 22 + (calm ? 0 : Math.sin(performance.now() * 0.05) * 6) + (phase === 'charging' || phase === 'cleared' ? 16 : 0);
        const fg = ctx.createLinearGradient(0, 22, 0, 22 + flame);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.35, phase === 'charging' ? '#ffd166' : '#6ef6ff');
        fg.addColorStop(1, 'rgba(103, 240, 255, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.moveTo(-8, 22); ctx.quadraticCurveTo(0, 26 + flame, 8, 22); ctx.closePath(); ctx.fill();

        // Purple side fins
        ctx.fillStyle = '#7c3aed'; ctx.strokeStyle = '#c4b5fd'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(-13, 5); ctx.quadraticCurveTo(-25, 14, -23, 28); ctx.lineTo(-11, 20); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(13, 5); ctx.quadraticCurveTo(25, 14, 23, 28); ctx.lineTo(11, 20); ctx.closePath(); ctx.fill(); ctx.stroke();

        // Silver-white fuselage
        const hg = ctx.createLinearGradient(-15, 0, 15, 0);
        hg.addColorStop(0, '#d7d4ef'); hg.addColorStop(0.45, '#ffffff'); hg.addColorStop(1, '#a7a4cc');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(0, -34);
        ctx.bezierCurveTo(15, -18, 17, 4, 13, 22);
        ctx.lineTo(-13, 22);
        ctx.bezierCurveTo(-17, 4, -15, -18, 0, -34);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#6c5fa8'; ctx.lineWidth = 1.2; ctx.stroke();

        // Violet nose cone
        const ng = ctx.createLinearGradient(-10, -34, 10, -14);
        ng.addColorStop(0, '#b46cff'); ng.addColorStop(1, '#7937d9');
        ctx.fillStyle = ng;
        ctx.beginPath();
        ctx.moveTo(0, -34); ctx.quadraticCurveTo(9, -24, 12, -14); ctx.quadraticCurveTo(0, -17, -12, -14); ctx.quadraticCurveTo(-9, -24, 0, -34);
        ctx.closePath(); ctx.fill();

        // Purple lower trim band
        ctx.fillStyle = '#7c3aed';
        ctx.fillRect(-12, 14, 24, 4.5);

        ctx.restore(); // back to upright ship-local coords so Cosmos in the porthole is upright!

        // Porthole window rim + Cosmos inside the rocket window (slightly forward of centre, x = -2, y = 0)
        const portX = -2, portY = 0, portR = 10.5;
        drawCosmosInPorthole(portX, portY, portR);
        ctx.beginPath();
        ctx.arc(portX, portY, portR, 0, Math.PI * 2);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#9db5e6';
        ctx.stroke();

        ctx.restore();

        // Power-up charge orb at nose
        if (phase === 'charging') {
          const p = Math.min(1, chargeTimer / CHARGE_DUR);
          const nx = dx - 36, ny = dy;
          ctx.save();
          ctx.strokeStyle = 'rgba(103, 240, 255, ' + (0.35 + p * 0.65).toFixed(2) + ')';
          ctx.lineWidth = 2.5 + p * 2;
          ctx.beginPath(); ctx.arc(nx, ny, 48 * (1 - p) + 9, 0, Math.PI * 2); ctx.stroke();
          const orbR = 7 + p * 22;
          const og = ctx.createRadialGradient(nx, ny, 2, nx, ny, orbR);
          og.addColorStop(0, '#ffffff'); og.addColorStop(0.45, '#67f0ff'); og.addColorStop(0.8, '#a86bff'); og.addColorStop(1, 'rgba(168,107,255,0)');
          ctx.fillStyle = og;
          ctx.beginPath(); ctx.arc(nx, ny, orbR, 0, Math.PI * 2); ctx.fill();
          ctx.restore();
        }
      }

      function resize() {
        if (!sceneEl.isConnected) return;
        const r = sceneEl.getBoundingClientRect();
        width = Math.max(300, Math.floor(r.width));
        height = Math.max(165, Math.floor(r.height));
        dpr = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ship.x = shipX(); ship.y = height * 0.5; ship.targetY = height * 0.5;
        if (!stars.length) seedSpace();
        if (!asteroids.length) spawnSwarm();
      }

      function renderFrame(ts) {
        if (!canvas.isConnected) return;
        if (!lastTs) lastTs = ts;
        let dt = Math.min(0.05, (ts - lastTs) / 1000);
        lastTs = ts;
        const paused = document.hidden || AtlasGameFlow.holding() || !!(window.AtlasGameBridge && window.AtlasGameBridge.isPaused());

        if (!paused) {
          if (hitStop > 0) { hitStop = Math.max(0, hitStop - dt); dt *= 0.14; }
          ship.bob += dt * 3.6;
          ship.recoil *= Math.pow(0.05, dt);
          ship.hurtTimer = Math.max(0, ship.hurtTimer - dt);
          ship.y += (ship.targetY - ship.y) * Math.min(1, dt * 7);
          ship.pitch *= Math.pow(0.08, dt);
          screenShake = Math.max(0, screenShake - dt * 36);

          if (phase === 'active' && limit > 0) {
            timeLeft = Math.max(0, timeLeft - dt);
            const whole = Math.ceil(timeLeft);
            if (whole !== lastWhole) {
              lastWhole = whole;
              if ($('timerUi')) {
                $('timerUi').textContent = 'Impact in ' + whole + 's';
                if (whole < 7) $('timerUi').classList.add('timerUrgent');
              }
              if (whole > 0 && whole <= 3) arcadeSound('ballWink');
            }
            if ($('timebar')) $('timebar').style.width = Math.max(0, (100 * timeLeft) / limit).toFixed(1) + '%';

            const prog = Math.max(0, Math.min(1, 1 - timeLeft / limit));
            const ix = impactX();
            asteroids.forEach(a => {
              if (!a.alive) return;
              const p = Math.min(1.06, prog * a.speedFactor);
              a.x = a.startX + (ix - a.startX) * p;
              a.y = a.baseY + (calm ? 0 : Math.sin(ts * 0.0024 + a.wobblePhase) * a.wobbleAmp);
              a.angle += (calm ? 0 : a.spin * dt);
            });
            if (timeLeft <= 0) answer(-1);
          } else if (phase === 'charging') {
            chargeTimer += dt;
            ship.surge = Math.min(14, (chargeTimer / CHARGE_DUR) * 14);
            asteroids.forEach(a => { if (a.alive) { a.angle += a.spin * dt; a.x += 10 * dt; } });
            if (chargeTimer >= CHARGE_DUR) launchMegaSmash();
          } else if (phase === 'smashing' && smashWave) {
            smashWave.x -= smashWave.speed * dt;
            smashWave.beamAlpha = Math.max(0, smashWave.beamAlpha - dt * 1.45);
            asteroids.forEach(a => {
              if (a.alive && a.x >= smashWave.x - a.radius) {
                explodeRock(a, true);
                if (!calm) screenShake = Math.max(screenShake, 15);
              }
            });
            if (smashWave.x < -100) {
              asteroids.forEach(a => { if (a.alive) explodeRock(a, true); });
              smashWave = null;
              phase = 'cleared';
            }
          } else if (phase === 'wrong_seq' && wrongAction) {
            wrongAction.timer += dt;
            if (!wrongAction.hitDone && wrongAction.timer >= 0.14) {
              wrongAction.hitDone = true;
              if ((wrongAction.mode === 'weak_shot' || wrongAction.mode === 'wild_miss') && wrongAction.target && wrongAction.target.alive) {
                explodeRock(wrongAction.target, false);
                if (!calm) screenShake = 7;
              } else if (wrongAction.mode === 'ricochet') {
                for (let k = 0; k < 14; k++) {
                  const ang = Math.random() * Math.PI * 2, spd = 75 + Math.random() * 130;
                  particles.push({ x: wrongAction.x2, y: wrongAction.y2, vx: Math.cos(ang)*spd, vy: Math.sin(ang)*spd, r: 2.2, color: k%2?'#ffd166':'#ffffff', life: 0.38, maxLife: 0.38, cloud: false });
                }
              }
            }
            asteroids.forEach(a => {
              if (!a.alive) return;
              a.x += a.surgeSpeed * dt;
              a.y += (ship.y - a.y) * dt * 1.5;
              a.angle += a.spin * 1.8 * dt;
            });
            if (wrongAction.timer >= wrongAction.duration) {
              const lbl = wrongAction.label;
              wrongAction = null;
              triggerImpact(lbl);
            }
          }
        }

        const prog = Math.max(0, Math.min(1, 1 - timeLeft / limit));
        const flightMult = calm ? 0.25 : phase === 'cleared' ? 2.4 : phase === 'charging' ? 1.85 : phase === 'smashing' ? 3.0 : 1 + prog * 0.65;

        ctx.save();
        if (screenShake > 0.2) ctx.translate((Math.random() - 0.5) * screenShake, (Math.random() - 0.5) * screenShake);

        // Background + parallax nebula + streaming star streaks
        const bg = ctx.createLinearGradient(0, 0, width, height);
        bg.addColorStop(0, '#040815'); bg.addColorStop(0.5, '#080f24'); bg.addColorStop(1, '#0d1530');
        ctx.fillStyle = bg; ctx.fillRect(0, 0, width, height);

        for (let k = 0; k < nebulae.length; k++) {
          const n = nebulae[k];
          if (!paused && !calm) {
            n.x += n.speed * flightMult * dt;
            if (n.x - n.rx > width + 24) { n.x = -n.rx - 16; n.y = height * (0.2 + Math.random() * 0.6); }
          }
          const g = ctx.createRadialGradient(n.x, n.y, 6, n.x, n.y, n.rx);
          g.addColorStop(0, n.color); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(n.x, n.y, n.rx, n.ry, 0, 0, Math.PI * 2); ctx.fill();
        }

        if (phase === 'active' && prog > 0.55) {
          const d = (prog - 0.55) / 0.45;
          const wg = ctx.createRadialGradient(ship.x, ship.y, 12, ship.x, ship.y, 150);
          wg.addColorStop(0, 'rgba(255, 76, 108, ' + (0.24 * d).toFixed(3) + ')');
          wg.addColorStop(1, 'rgba(255, 76, 108, 0)');
          ctx.fillStyle = wg; ctx.fillRect(0, 0, width, height);
        }

        for (let k = 0; k < stars.length; k++) {
          const s = stars[k];
          if (!paused && !calm) {
            s.x += s.speed * flightMult * dt; s.tw += dt * 3;
            if (s.x - s.len > width + 6) { s.x = -10; s.y = Math.random() * height; }
          }
          ctx.save();
          ctx.globalAlpha = s.a * (0.65 + 0.35 * Math.sin(s.tw));
          if (s.len > 0) {
            const sl = s.len * (flightMult > 1.5 ? 1.8 : 1);
            const lg = ctx.createLinearGradient(s.x - sl, s.y, s.x, s.y);
            lg.addColorStop(0, 'rgba(219, 234, 254, 0)'); lg.addColorStop(1, s.tint);
            ctx.strokeStyle = lg; ctx.lineWidth = s.r * 0.9;
            ctx.beginPath(); ctx.moveTo(s.x - sl, s.y); ctx.lineTo(s.x, s.y); ctx.stroke();
          } else {
            ctx.fillStyle = s.tint; ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        }

        // Subtle impact zone line
        const ix = impactX();
        ctx.save();
        ctx.strokeStyle = prog > 0.7 && phase === 'active' ? 'rgba(255, 92, 114, 0.45)' : 'rgba(103, 240, 255, 0.15)';
        ctx.lineWidth = 1.2; ctx.setLineDash([4, 5]);
        ctx.beginPath(); ctx.moveTo(ix, 12); ctx.lineTo(ix, height - 12); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Varied unlabelled meteors
        asteroids.forEach(a => {
          if (!a.alive) return;
          ctx.save();
          const tLen = a.radius * (1.5 + prog * 2.2);
          const tg = ctx.createLinearGradient(a.x - tLen, a.y, a.x, a.y);
          if (prog > 0.62 || phase === 'wrong_seq') {
            tg.addColorStop(0, 'rgba(255,90,54,0)'); tg.addColorStop(0.55, 'rgba(255,148,66,0.24)'); tg.addColorStop(1, 'rgba(255,214,128,0.52)');
          } else {
            tg.addColorStop(0, 'rgba(130,170,235,0)'); tg.addColorStop(0.6, 'rgba(158,184,238,0.16)'); tg.addColorStop(1, 'rgba(255,186,118,0.28)');
          }
          ctx.fillStyle = tg;
          ctx.beginPath(); ctx.moveTo(a.x, a.y - a.radius * 0.65); ctx.lineTo(a.x - tLen, a.y); ctx.lineTo(a.x, a.y + a.radius * 0.65); ctx.closePath(); ctx.fill();

          ctx.translate(a.x, a.y); ctx.rotate(a.angle);
          const rg = ctx.createRadialGradient(-a.radius * 0.32, -a.radius * 0.36, a.radius * 0.1, 0, 0, a.radius * 1.15);
          rg.addColorStop(0, '#b8a898'); rg.addColorStop(0.52, '#796b61'); rg.addColorStop(1, '#3c3737');
          ctx.beginPath();
          a.shape.forEach(([px, py], idx) => { const vx = px * a.radius, vy = py * a.radius; if (idx === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy); });
          ctx.closePath(); ctx.fillStyle = rg; ctx.fill();
          ctx.lineWidth = prog > 0.7 ? 1.8 : 1.3; ctx.strokeStyle = prog > 0.7 ? '#ffb074' : '#a59b91'; ctx.stroke();

          if (a.radius >= 12) {
            ctx.fillStyle = '#514740'; ctx.beginPath();
            ctx.ellipse(-a.radius * 0.25, -a.radius * 0.22, a.radius * 0.22, a.radius * 0.14, -0.25, 0, Math.PI * 2); ctx.fill();
          }
          if (a.radius >= 16) {
            ctx.fillStyle = '#4d453d'; ctx.beginPath();
            ctx.ellipse(a.radius * 0.28, a.radius * 0.25, a.radius * 0.16, a.radius * 0.19, 0.3, 0, Math.PI * 2); ctx.fill();
          }
          ctx.restore();
        });

        // Sweeping Astro Smash mega-nova wave
        if (smashWave) {
          ctx.save();
          if (smashWave.beamAlpha > 0.02) {
            ctx.globalAlpha = smashWave.beamAlpha;
            const bg2 = ctx.createLinearGradient(smashWave.x, 0, ship.x - 28, 0);
            bg2.addColorStop(0, 'rgba(255,255,255,0.92)'); bg2.addColorStop(0.3, 'rgba(103,240,255,0.62)'); bg2.addColorStop(1, 'rgba(168,107,255,0.08)');
            ctx.fillStyle = bg2;
            ctx.fillRect(Math.max(0, smashWave.x), 0, Math.max(0, ship.x - 28 - Math.max(0, smashWave.x)), height);
          }
          const fg2 = ctx.createLinearGradient(smashWave.x - 20, 0, smashWave.x + smashWave.thickness, 0);
          fg2.addColorStop(0, 'rgba(255,255,255,0)'); fg2.addColorStop(0.3, 'rgba(255,255,255,0.96)');
          fg2.addColorStop(0.58, 'rgba(103,240,255,0.86)'); fg2.addColorStop(0.84, 'rgba(255,209,102,0.5)'); fg2.addColorStop(1, 'rgba(168,107,255,0)');
          ctx.fillStyle = fg2;
          ctx.beginPath();
          ctx.moveTo(smashWave.x + smashWave.thickness, 0);
          ctx.quadraticCurveTo(smashWave.x - 28, height * 0.5, smashWave.x + smashWave.thickness, height);
          ctx.lineTo(smashWave.x + smashWave.thickness + 20, height);
          ctx.quadraticCurveTo(smashWave.x + 10, height * 0.5, smashWave.x + smashWave.thickness + 20, 0);
          ctx.closePath(); ctx.fill();
          ctx.restore();
        }

        // Wrong-answer shot visuals
        if (wrongAction) {
          const wt = wrongAction.timer;
          if ((wrongAction.mode === 'weak_shot' || wrongAction.mode === 'wild_miss') && wt < 0.34) {
            const p = Math.min(1, wt / 0.14);
            ctx.save(); ctx.globalAlpha = 1 - wt / 0.34; ctx.lineCap = 'round';
            ctx.strokeStyle = wrongAction.mode === 'weak_shot' ? '#67f0ff' : '#ff9e57';
            ctx.lineWidth = wrongAction.mode === 'weak_shot' ? 3.2 : 2.4;
            if (wrongAction.mode === 'weak_shot') ctx.setLineDash([8, 5]);
            ctx.beginPath(); ctx.moveTo(wrongAction.x1, wrongAction.y1);
            ctx.lineTo(wrongAction.x1 + (wrongAction.x2 - wrongAction.x1) * p, wrongAction.y1 + (wrongAction.y2 - wrongAction.y1) * p);
            ctx.stroke(); ctx.restore();
          } else if (wrongAction.mode === 'ricochet' && wt < 0.42) {
            ctx.save(); ctx.globalAlpha = 1 - wt / 0.42; ctx.lineCap = 'round';
            ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3;
            ctx.beginPath(); ctx.moveTo(wrongAction.x1, wrongAction.y1); ctx.lineTo(wrongAction.x2, wrongAction.y2);
            if (wt > 0.13) {
              const bp = Math.min(1, (wt - 0.13) / 0.16);
              ctx.lineTo(wrongAction.x2 + (wrongAction.bounceX - wrongAction.x2) * bp, wrongAction.y2 + (wrongAction.bounceY - wrongAction.y2) * bp);
            }
            ctx.stroke(); ctx.restore();
          }
        }

        drawShip(prog, dt);

        // Shockwaves, chunks, sparks, flash, banner
        for (let k = shockwaves.length - 1; k >= 0; k--) {
          const sw = shockwaves[k];
          sw.r += sw.speed * dt; sw.alpha = Math.max(0, 1 - sw.r / sw.maxR);
          if (sw.r >= sw.maxR) { shockwaves.splice(k, 1); continue; }
          ctx.save(); ctx.globalAlpha = sw.alpha; ctx.strokeStyle = sw.color; ctx.lineWidth = Math.max(1, sw.w * sw.alpha);
          ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
        }
        for (let k = chunks.length - 1; k >= 0; k--) {
          const c = chunks[k];
          c.x += c.vx * dt; c.y += c.vy * dt; c.vx *= 0.984; c.vy *= 0.984; c.rot += c.vrot * dt; c.life -= dt;
          if (c.life <= 0) { chunks.splice(k, 1); continue; }
          ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, c.life / 0.4));
          ctx.translate(c.x, c.y); ctx.rotate(c.rot);
          ctx.fillStyle = c.hot ? '#ff9e57' : '#7d6f64'; ctx.strokeStyle = c.hot ? '#fff0a8' : '#b8ab9e'; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(-c.size, -c.size * 0.4); ctx.lineTo(0, -c.size); ctx.lineTo(c.size * 0.9, -c.size * 0.2); ctx.lineTo(c.size * 0.4, c.size * 0.85); ctx.lineTo(-c.size * 0.7, c.size * 0.6); ctx.closePath();
          ctx.fill(); ctx.stroke(); ctx.restore();
        }
        for (let k = particles.length - 1; k >= 0; k--) {
          const p = particles[k];
          p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= p.cloud ? 0.93 : 0.96; p.vy *= p.cloud ? 0.93 : 0.96; p.life -= dt;
          if (p.life <= 0) { particles.splice(k, 1); continue; }
          const al = Math.max(0, Math.min(1, p.life / p.maxLife));
          ctx.save(); ctx.globalAlpha = p.cloud ? al * 0.55 : al; ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.cloud ? p.r * (1.2 - al * 0.4) : p.r, 0, Math.PI * 2); ctx.fill(); ctx.restore();
        }
        if (flashAlpha > 0.01) {
          ctx.save(); ctx.globalAlpha = flashAlpha; ctx.fillStyle = flashColor; ctx.fillRect(0, 0, width, height); ctx.restore();
          flashAlpha = Math.max(0, flashAlpha - dt * 2.2);
        }
        if (banner && banner.life > 0) {
          banner.life -= dt;
          ctx.save(); ctx.globalAlpha = Math.max(0, Math.min(1, banner.life / 0.35));
          ctx.font = '800 16px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          const tw = ctx.measureText(banner.text).width + 28, bx = width * 0.43, by = height * 0.5;
          ctx.fillStyle = 'rgba(6, 10, 22, 0.8)';
          ctx.beginPath();
          if (ctx.roundRect) ctx.roundRect(bx - tw / 2, by - 18, tw, 36, 10);
          else ctx.rect(bx - tw / 2, by - 18, tw, 36);
          ctx.fill(); ctx.strokeStyle = banner.color; ctx.lineWidth = 1.6; ctx.stroke();
          ctx.fillStyle = banner.color; ctx.fillText(banner.text, bx, by + 1);
          ctx.restore();
        }
        if (phase === 'active' && timeLeft > 0 && timeLeft <= 3) {
          ctx.save(); ctx.font = '800 46px Inter, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillStyle = 'rgba(255, 92, 114, 0.28)'; ctx.fillText(String(Math.ceil(timeLeft)), width * 0.5, height * 0.5); ctx.restore();
        }

        ctx.restore();
        rafId = requestAnimationFrame(renderFrame);
      }

      function answer(j) {
        if (locked) return;
        locked = true;
        const ok = j >= 0 && normalize(q.answers[j]) === normalize(q.answer);
        if (ok) score++; else hull = Math.max(0, hull - 1);
        if ($('scoreUi')) $('scoreUi').textContent = score + ' cleared';
        if ($('shieldUi')) $('shieldUi').textContent = 'Hull ' + '◆'.repeat(hull) + '◇'.repeat(3 - hull);
        document.querySelectorAll('[data-q]').forEach((b, idx) => {
          b.disabled = true;
          if (normalize(q.answers[idx]) === normalize(q.answer)) b.classList.add('good');
          else if (idx === j) b.classList.add('bad');
        });
        recordResult(id, +ok, 1, q.key);

        let fbHead = 'Astro Smash! Path cleared!';
        if (ok) {
          phase = 'charging';
          chargeTimer = 0;
          ship.targetY = height * 0.5;
          playChargeFx();
          if ($('timerUi')) $('timerUi').textContent = 'Path cleared';
        } else if (j < 0) {
          fbHead = hull ? 'Time expired · hull hit' : 'Ship lost';
          triggerImpact('TIME UP! METEOR IMPACT!');
          if ($('timerUi')) $('timerUi').textContent = 'Impact!';
        } else {
          const mode = WRONG_MODES[wrongCursor12 % WRONG_MODES.length];
          wrongCursor12++;
          fbHead = hull ? mode.fb : 'Ship lost';
          phase = 'wrong_seq';
          const alive = asteroids.filter(a => a.alive);
          const byClosest = [...alive].sort((a, b) => b.x - a.x);
          const smallOrMed = byClosest.filter(a => a.tier !== 'large');
          const giant = byClosest.find(a => a.tier === 'large') || byClosest[0];
          playWrongFx(mode.id);

          if (mode.id === 'weak_shot') {
            const target = smallOrMed[0] || byClosest[0];
            if (target) ship.targetY = target.y;
            wrongAction = { mode: 'weak_shot', timer: 0, duration: 0.85, target, hitDone: false, x1: ship.x - 32, y1: ship.y, x2: target ? target.x : width * 0.4, y2: target ? target.y : height * 0.5, label: mode.banner };
          } else if (mode.id === 'wild_miss') {
            const edge = [...alive].sort((a, b) => Math.abs(b.y - height * 0.5) - Math.abs(a.y - height * 0.5))[0];
            const graze = edge && edge.tier === 'small';
            wrongAction = { mode: 'wild_miss', timer: 0, duration: 0.82, target: graze ? edge : null, hitDone: false, x1: ship.x - 32, y1: ship.y, x2: graze ? edge.x : 14, y2: graze ? edge.y : (ship.y > height * 0.5 ? 18 : height - 18), label: mode.banner };
          } else if (mode.id === 'weapon_jam') {
            ship.recoil = 5;
            for (let k = 0; k < 18; k++) {
              const ang = Math.PI + (Math.random() - 0.5) * 1.3, spd = 38 + Math.random() * 105;
              particles.push({ x: ship.x - 34, y: ship.y, vx: Math.cos(ang)*spd, vy: Math.sin(ang)*spd, r: k < 7 ? 7 : 2.2, color: k < 7 ? '#64748b' : (k%2 ? '#ff9e57' : '#ffd166'), life: 0.65, maxLife: 0.75, cloud: k < 7 });
            }
            wrongAction = { mode: 'weapon_jam', timer: 0, duration: 0.82, label: mode.banner };
          } else {
            const target = giant;
            if (target) ship.targetY = target.y;
            wrongAction = { mode: 'ricochet', timer: 0, duration: 0.85, target, hitDone: false, x1: ship.x - 32, y1: ship.y, x2: target ? target.x + target.radius * 0.7 : width * 0.45, y2: target ? target.y : height * 0.5, bounceX: (target ? target.x : width * 0.45) + 95, bounceY: (target && target.y > height * 0.5) ? 12 : height - 12, label: mode.banner };
          }
          banner = { text: mode.banner, color: '#ffd166', life: 0.82 };
          asteroids.forEach(a => {
            if (a.alive) {
              const dist = Math.max(36, (ship.x - 22) - a.x);
              a.surgeSpeed = dist / (wrongAction.duration * 0.9);
            }
          });
          if ($('timerUi')) $('timerUi').textContent = 'Impact!';
        }

        const feedback = $('feedbackUi');
        feedback.innerHTML = '<div class="feedbackUi"><strong>' + esc(fbHead) +
          '</strong><p>' + esc(q.why) + '</p><button id="nextView" class="primary">' +
          (round + 1 === qs.length || !hull ? 'Mission report' : 'Continue →') + '</button></div>';
        $('nextView').onclick = () => { round++; display(); };
      }

      document.querySelectorAll('[data-q]').forEach(b => { b.onclick = () => answer(+b.dataset.q); });
      const onKey = e => {
        if (locked || !$('sceneUi')) return;
        const map = { '1':0, '2':1, '3':2, '4':3, a:0, b:1, c:2, d:3 };
        const k = String(e.key || '').toLowerCase();
        if (Object.prototype.hasOwnProperty.call(map, k) && map[k] < q.answers.length) {
          answer(map[k]);
        }
      };
      window.addEventListener('keydown', onKey);
      const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
      if (ro) ro.observe(sceneEl);
      resize();
      rafId = requestAnimationFrame(renderFrame);
      arcadeCleanup = () => {
        if (rafId) cancelAnimationFrame(rafId);
        if (ro) ro.disconnect();
        window.removeEventListener('keydown', onKey);
      };
    }
    display();
  };

  function runLightspeedQuiz() {
    const qs = AtlasReplay.universal('speed', quizQuestions('speed'), 12);
    if (!qs.length) return emptyGame('speed');

    let gateIdx = 0, score = 0, ly = 0;
    let warp = 1.0, targetWarp = 1.0, peakWarp = 1.0;
    let coreCharge = 0, overdriveLeft = 0;
    let locked = false, gateLimit = 12, gateTime = 12, elapsed = 0;
    let shake = 0, burst = 0, shipBank = 0, targetBank = 0;
    let callout = null, rings = [], sparks = [], stars = [];
    let rafId = 0, ro = null, nextTimer = 0, lastTs = 0;
    const calm = reduced();
    const letters = ['1', '2', '3', '4', '5', '6'];

    for (let k = 0; k < 150; k++) {
      stars.push({
        x: (Math.random() - 0.5) * 2.2,
        y: (Math.random() - 0.5) * 2.2,
        z: Math.random() * 0.96 + 0.04,
        hue: k % 5 === 0 ? '#67f0ff' : k % 7 === 0 ? '#d8b4fe' : '#e2eeff'
      });
    }

    function cleanup() {
      if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
      if (ro) { ro.disconnect(); ro = null; }
      if (nextTimer) { clearTimeout(nextTimer); nextTimer = 0; }
      window.removeEventListener('keydown', onKey);
    }

    function drawHex(ctx, cx, cy, r, rot) {
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = rot + (Math.PI / 3) * k;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r * 0.72;
        if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
    }

    function drawShip(ctx, cx, cy, H, t) {
      ctx.save();
      ctx.translate(cx, cy + (calm ? 0 : Math.sin(t * 5) * 3));
      ctx.rotate(shipBank * 0.42);
      const sc = Math.min(1.12, Math.max(0.68, H / 250));
      ctx.scale(sc, sc);
      const isOver = overdriveLeft > 0;
      const flameLen = 20 + warp * 7.5 + burst * 24 + (calm ? 0 : Math.sin(t * 42) * 4);
      for (const ox of [-15, 15]) {
        const g = ctx.createLinearGradient(ox, 16, ox, 16 + flameLen);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.35, isOver ? '#ffd166' : '#67f0ff');
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(ox - 5, 16); ctx.lineTo(ox + 5, 16); ctx.lineTo(ox, 16 + flameLen);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = '#1e355e';
      ctx.strokeStyle = isOver ? '#ffd166' : '#67f0ff';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, -28); ctx.lineTo(36, 18); ctx.lineTo(14, 14);
      ctx.lineTo(0, 22); ctx.lineTo(-14, 14); ctx.lineTo(-36, 18);
      ctx.closePath(); ctx.fill(); ctx.stroke();

      const hg = ctx.createLinearGradient(0, -28, 0, 20);
      hg.addColorStop(0, '#eef6ff');
      hg.addColorStop(0.55, '#8ab4f8');
      hg.addColorStop(1, '#314b7a');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.moveTo(0, -30); ctx.lineTo(14, 15); ctx.lineTo(0, 20); ctx.lineTo(-14, 15);
      ctx.closePath(); ctx.fill();

      ctx.fillStyle = isOver ? '#ffd166' : '#67f0ff';
      ctx.beginPath();
      ctx.ellipse(0, -6, 4.5, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    let W = 640, H = 220, dpr = 1;
    let stageEl, cv, ctx, hudGate, hudWarp, hudLy, coreEls, visorImg, visorTitle, visorNote;
    let gateBadge, gateBar, slipTag, qPrompt, ansWrap, fbWrap;

    function updateHud() {
      if (!hudGate) return;
      const isOver = overdriveLeft > 0;
      hudGate.textContent = 'Gate ' + Math.min(gateIdx + 1, qs.length) + '/' + qs.length;
      hudWarp.textContent = (isOver ? 'OVERDRIVE ' : 'WARP ') + warp.toFixed(1) + 'c';
      hudWarp.className = 'lightspeed-pill ' + (isOver ? 'is-overdrive' : 'is-warp');
      hudLy.textContent = ly + ' ly';
      if (stageEl) stageEl.classList.toggle('is-overdrive', isOver);
      coreEls.forEach((el, k) => {
        el.className = isOver ? 'is-over' : (k < coreCharge ? 'is-lit' : '');
      });
    }

    function spawnBurst(color, count, mega) {
      burst = mega ? 1.0 : 0.6;
      rings.push({ r: 16, maxR: Math.max(W, H) * (mega ? 0.62 : 0.44), alpha: 0.95, color, speed: mega ? 520 : 360 });
      if (mega) rings.push({ r: 8, maxR: Math.max(W, H) * 0.48, alpha: 0.85, color: '#ffd166', speed: 420 });
      if (calm) return;
      for (let k = 0; k < count; k++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 110 + Math.random() * (mega ? 340 : 200);
        sparks.push({ x: W * 0.5, y: H * 0.44, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 0.5 + Math.random() * 0.35, color });
      }
    }

    function answer(idx) {
      if (locked || gateIdx >= qs.length) return;
      locked = true;
      const q = qs[gateIdx];
      const ok = idx >= 0 && normalize(q.answers[idx]) === normalize(q.answer);
      const fast = elapsed <= 3.0;
      const wasOver = overdriveLeft > 0;
      const btns = [...ansWrap.querySelectorAll('button')];
      btns.forEach((b, k) => {
        b.disabled = true;
        if (normalize(q.answers[k]) === normalize(q.answer)) b.classList.add('good');
        else if (k === idx) b.classList.add('bad');
        else b.classList.add('is-dim');
      });

      recordResult('speed', +ok, 1, q.key);

      if (ok) {
        score++;
        let gain = Math.round(12 + warp * 8);
        if (wasOver) {
          gain = Math.round(gain * 3);
          overdriveLeft = Math.max(0, overdriveLeft - 1);
          targetWarp = Math.min(6.5, targetWarp + 0.8);
          callout = { text: 'OVERDRIVE JUMP! +' + gain + ' ly', color: '#ffd166', life: 0.95 };
          spawnBurst('#c084fc', 30, true);
        } else if (fast) {
          gain = Math.round(gain * 2);
          targetWarp = Math.min(5.5, targetWarp + 1.0);
          coreCharge++;
          if (coreCharge >= 3) {
            coreCharge = 0;
            overdriveLeft = 2;
            callout = { text: 'LIGHTSPEED OVERDRIVE ENGAGED!', color: '#ffd166', life: 1.15 };
            spawnBurst('#ffd166', 40, true);
          } else {
            callout = { text: 'SLIPSTREAM LOCK! +' + gain + ' ly', color: '#67f0ff', life: 0.9 };
            spawnBurst('#67f0ff', 24, true);
          }
        } else {
          targetWarp = Math.min(4.5, targetWarp + 0.3);
          callout = { text: 'GATE CLEARED +' + gain + ' ly', color: '#5eead4', life: 0.8 };
          spawnBurst('#5eead4', 16, false);
        }
        peakWarp = Math.max(peakWarp, targetWarp);
        ly += gain;
        if (visorImg) visorImg.innerHTML = img('happy', 'small');
        if (visorNote) visorNote.textContent = fast ? 'Blazing speed! Hyperdrive charging!' : 'Clean warp jump!';
        fbWrap.className = 'lightspeed-feedback is-good';
        fbWrap.innerHTML = '<span><strong>' + esc(q.answer) + '</strong> locked in! Auto-jumping to next gate...</span>';
        arcadeSound('novaCorrect');
        updateHud();
        nextTimer = setTimeout(() => {
          nextTimer = 0;
          gateIdx++;
          loadGate();
        }, 650);
      } else {
        targetWarp = Math.max(1.0, targetWarp - 1.2);
        coreCharge = 0;
        overdriveLeft = 0;
        if (!calm) shake = 0.45;
        if (stageEl) {
          stageEl.classList.add('is-hit');
          setTimeout(() => stageEl?.classList.remove('is-hit'), 380);
        }
        callout = { text: idx < 0 ? 'GATE COLLISION!' : 'WARP TURBULENCE!', color: '#fb7185', life: 1.0 };
        spawnBurst('#fb7185', 24, false);
        if (visorImg) visorImg.innerHTML = img('think', 'small');
        if (visorNote) visorNote.textContent = 'Turbulence! Stabilising drive...';
        fbWrap.className = 'lightspeed-feedback is-bad';
        fbWrap.innerHTML = '<span><strong>' + esc(q.answer) + ':</strong> ' + esc(q.why || '') +
          '</span><button class="primary lightspeed-reengage" id="lightspeedNext">' +
          (gateIdx + 1 === qs.length ? 'Mission report' : 'Re-engage Drive →') + '</button>';
        $('lightspeedNext').onclick = () => { gateIdx++; loadGate(); };
        arcadeSound('wrongImpact');
        updateHud();
      }
    }

    function onKey(e) {
      if (!$('lightspeedCanvas')) return;
      if (AtlasGameFlow.holding()) return;
      if (e.key === 'p' || e.key === 'P') { e.preventDefault(); paused = !paused; if (visorNote) visorNote.textContent = paused ? 'Paused (press P to resume)' : 'WARP NAVIGATION'; return; }
      if (!locked && !paused && ['1', '2', '3', '4', '5', '6'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        const b = ansWrap?.children[idx];
        if (b && !b.disabled) { e.preventDefault(); answer(idx); }
      } else if (locked && (e.key === 'Enter' || e.key === ' ')) {
        const nxt = $('lightspeedNext');
        if (nxt) { e.preventDefault(); nxt.click(); }
      }
    }

    function loadGate() {
      if (gateIdx >= qs.length) {
        cleanup();
        return gameEnd('speed', score, qs.length, ly + ' light-years travelled · peak warp ' + peakWarp.toFixed(1) + 'c');
      }
      const q = qs[gateIdx];
      locked = false;
      const _lPace = window.AtlasGameBridge ? window.AtlasGameBridge.getTimerPace() : 1;
      gateLimit = _lPace === 0 ? 9999 : Math.max(7, Math.round((12 - Math.min(4, (warp - 1) * 0.9)) * _lPace));
      gateTime = gateLimit;
      elapsed = 0;
      const isOver = overdriveLeft > 0;

      if (visorImg) visorImg.innerHTML = img(isOver ? 'happy' : 'normal', 'small');
      if (visorTitle) visorTitle.textContent = isOver ? ('LIGHTSPEED OVERDRIVE (' + overdriveLeft + ' LEFT)') : 'WARP NAVIGATION';
      if (visorNote) visorNote.textContent = isOver ? '50/50 active! Chain fast locks!' : 'Answer in 3s for Slipstream Lock';
      if (slipTag) {
        slipTag.textContent = isOver ? '★ OVERDRIVE · 50/50 + 3x LY' : '⚡ SLIPSTREAM WINDOW · 2x LY';
        slipTag.className = 'lightspeed-slip-tag' + (isOver ? ' is-over' : '');
      }

      const previewNote = (poolMode !== 'all' && q.earned) ? '' : '<small class="lightspeed-preview-note">Preview · does not award fragments</small>';
      qPrompt.innerHTML = previewNote + questionMarkup(q.question);

      const wrongIdx = q.answers.map((opt, idx) => normalize(opt) === normalize(q.answer) ? -1 : idx).filter(idx => idx >= 0);
      const phased = new Set();
      if (isOver && wrongIdx.length >= 2) {
        phased.add(wrongIdx[0]);
        phased.add(wrongIdx[wrongIdx.length - 1]);
      }

      ansWrap.innerHTML = q.answers.map((opt, idx) =>
        '<button type="button" class="lightspeed-ans' + (phased.has(idx) ? ' is-phased' : '') + '"' +
        (phased.has(idx) ? ' disabled' : '') + ' data-ls-ans="' + idx + '">' +
        '<b aria-hidden="true">' + (letters[idx] || idx + 1) + '</b><span>' + esc(opt) + '</span></button>'
      ).join('');
      ansWrap.querySelectorAll('[data-ls-ans]').forEach(b => {
        b.onclick = () => answer(+b.dataset.lsAns);
      });

      fbWrap.className = 'lightspeed-feedback';
      fbWrap.innerHTML = '<span>Lock onto the matching term before the Warp Gate closes.</span>';
      updateHud();
    }

    function resize() {
      if (!stageEl || !cv) return;
      const r = stageEl.getBoundingClientRect();
      W = Math.max(220, Math.round(r.width));
      H = Math.max(120, Math.round(r.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function tick(now) {
      if (!cv || !cv.isConnected) { cleanup(); return; }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      const t = now / 1000;
      const paused = document.hidden || AtlasGameFlow.holding();

      warp += (targetWarp - warp) * Math.min(1, dt * 4.5);
      shipBank += (targetBank - shipBank) * Math.min(1, dt * 6);
      if (burst > 0) burst = Math.max(0, burst - dt * 1.9);
      if (shake > 0) shake = Math.max(0, shake - dt * 1.8);

      if (!paused && !locked && gateIdx < qs.length) {
        elapsed += dt;
        gateTime = Math.max(0, gateTime - dt);
        const pct = (gateTime / gateLimit) * 100;
        const inSlip = elapsed <= 3.0;
        const isOver = overdriveLeft > 0;
        const danger = gateTime <= 3.0;
        if (gateBar) {
          gateBar.style.width = pct.toFixed(1) + '%';
          gateBar.className = 'lightspeed-bar-fill ' + (danger ? 'is-danger' : isOver ? 'is-over' : inSlip ? 'is-slip' : '');
        }
        if (gateBadge) {
          gateBadge.className = 'lightspeed-gate-badge ' + (danger ? 'is-danger' : inSlip ? 'is-slip' : '');
          gateBadge.textContent = gateTime.toFixed(1) + 's' + (isOver ? ' · OVERDRIVE' : inSlip ? ' · SLIPSTREAM' : '');
        }
        if (slipTag && !isOver) slipTag.classList.toggle('is-dim', !inSlip);
        if (gateTime <= 0) answer(-1);
      }

      const isOver = overdriveLeft > 0;
      const bg = ctx.createRadialGradient(W * 0.5, H * 0.44, 12, W * 0.5, H * 0.44, Math.max(W, H) * 0.75);
      bg.addColorStop(0, isOver ? '#2c154a' : '#111d42');
      bg.addColorStop(0.55, '#070c22');
      bg.addColorStop(1, '#03050f');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      if (shake > 0 && !calm) {
        ctx.translate((Math.random() - 0.5) * 11 * shake, (Math.random() - 0.5) * 9 * shake);
      }
      const vx = W * 0.5 + shipBank * 36;
      const vy = H * 0.42;
      const speed = ((calm ? 0.14 : 0.34) + warp * (calm ? 0.1 : 0.32) + burst * (calm ? 0.35 : 1.35)) * dt;

      for (const s of stars) {
        const prevZ = s.z;
        s.z -= speed;
        if (s.z <= 0.02) {
          s.x = (Math.random() - 0.5) * 2.2;
          s.y = (Math.random() - 0.5) * 2.2;
          s.z = 1.0;
          continue;
        }
        const x1 = vx + (s.x / s.z) * W * 0.45;
        const y1 = vy + (s.y / s.z) * H * 0.55;
        const x2 = vx + (s.x / prevZ) * W * 0.45;
        const y2 = vy + (s.y / prevZ) * H * 0.55;
        ctx.strokeStyle = isOver ? (s.x > 0 ? '#ffd166' : '#c084fc') : s.hue;
        ctx.globalAlpha = Math.min(1, (1 - s.z) * 1.2);
        ctx.lineWidth = Math.max(1, (1 - s.z) * (2.1 + warp * 0.24));
        ctx.beginPath(); ctx.moveTo(x2, y2); ctx.lineTo(x1, y1); ctx.stroke();
      }
      ctx.globalAlpha = 1;

      const prog = locked ? 0.92 : (1 - gateTime / gateLimit);
      const ease = 0.14 + Math.pow(Math.max(0, prog), 1.85) * 0.86;
      const gateR = ease * Math.min(W * 0.46, H * 0.78);
      const gateColor = gateTime <= 3 && !locked ? '#fb7185' : isOver ? '#ffd166' : (elapsed <= 3 ? '#67f0ff' : '#a78bfa');

      for (let g = 0; g < 2; g++) {
        ctx.save();
        ctx.strokeStyle = gateColor;
        ctx.globalAlpha = g === 0 ? 0.85 : 0.35;
        ctx.lineWidth = g === 0 ? 3 : 1.5;
        ctx.shadowColor = gateColor;
        ctx.shadowBlur = g === 0 ? 16 : 6;
        drawHex(ctx, vx, vy, gateR * (g === 0 ? 1 : 0.72), calm ? 0 : t * (g === 0 ? 0.35 : -0.5));
        ctx.stroke();
        ctx.restore();
      }

      rings = rings.filter(r => r.alpha > 0.03);
      for (const r of rings) {
        r.r += r.speed * dt;
        r.alpha *= Math.pow(0.08, dt);
        ctx.save();
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = 3;
        drawHex(ctx, vx, vy, r.r, t);
        ctx.stroke();
        ctx.restore();
      }

      sparks = sparks.filter(p => p.life > 0);
      for (const p of sparks) {
        p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;

      drawShip(ctx, W * 0.5 + shipBank * 60, H * 0.76, H, t);

      if (callout && callout.life > 0) {
        callout.life -= dt;
        ctx.save();
        ctx.font = '800 ' + Math.round(Math.max(13, Math.min(18, W * 0.025))) + 'px Inter, system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = callout.color;
        ctx.shadowColor = callout.color; ctx.shadowBlur = 12;
        ctx.globalAlpha = Math.min(1, callout.life * 2);
        ctx.fillText(callout.text, W * 0.5, H * 0.3 - (1 - callout.life) * 22);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    }

    if (typeof arcadeCleanup === 'function') { try { arcadeCleanup(); } catch {} }
    shellUi('speed',
      '<div class="lightspeed-shell">' +
        '<div class="hudUi lightspeed-hud">' +
          '<strong id="lsGate">Gate 1/' + qs.length + '</strong>' +
          '<span class="lightspeed-pill is-warp" id="lsWarp">WARP 1.0c</span>' +
          '<span class="lightspeed-pill lightspeed-core" id="lsCore">CORE <span class="lightspeed-core-bars"><i id="lsC0"></i><i id="lsC1"></i><i id="lsC2"></i></span></span>' +
          '<span class="lightspeed-pill" id="lsLy">0 ly</span>' +
        '</div>' +
        '<div class="lightspeed-stage" id="lsStage">' +
          '<canvas id="lightspeedCanvas" aria-label="Lightspeed hyperspace warp tunnel and approaching warp gate"></canvas>' +
          '<div class="lightspeed-visor"><span class="lightspeed-visor-img" id="lsVisorImg">' + img('normal', 'small') + '</span>' +
          '<span class="lightspeed-visor-text"><b id="lsVisorTitle">WARP NAVIGATION</b><span id="lsVisorNote">Answer in 3s for Slipstream Lock</span></span></div>' +
          '<div class="lightspeed-gate-badge is-slip" id="lsGateBadge">12.0s · SLIPSTREAM</div>' +
          '<div class="lightspeed-bar"><div class="lightspeed-bar-fill is-slip" id="lsGateBar"></div></div>' +
        '</div>' +
        '<div class="lightspeed-console">' +
          '<div class="lightspeed-console-head">' +
            '<span class="lightspeed-slip-tag" id="lsSlipTag">⚡ SLIPSTREAM WINDOW · 2x LY</span>' +
          '</div>' +
          '<div class="lightspeed-prompt" id="lsPrompt"></div>' +
          '<div class="lightspeed-answers" id="lsAnswers"></div>' +
          '<div class="lightspeed-feedback" id="lsFeedback" aria-live="polite"></div>' +
        '</div>' +
      '</div>'
    );

    stageEl = $('lsStage');
    cv = $('lightspeedCanvas');
    ctx = cv.getContext('2d');
    hudGate = $('lsGate');
    hudWarp = $('lsWarp');
    hudLy = $('lsLy');
    coreEls = [$('lsC0'), $('lsC1'), $('lsC2')];
    visorImg = $('lsVisorImg');
    visorTitle = $('lsVisorTitle');
    visorNote = $('lsVisorNote');
    gateBadge = $('lsGateBadge');
    gateBar = $('lsGateBar');
    slipTag = $('lsSlipTag');
    qPrompt = $('lsPrompt');
    ansWrap = $('lsAnswers');
    fbWrap = $('lsFeedback');

    stageEl.addEventListener('pointermove', e => {
      const r = stageEl.getBoundingClientRect();
      targetBank = ((e.clientX - r.left) / r.width - 0.5) * 0.5;
    });
    stageEl.addEventListener('pointerleave', () => { targetBank = 0; });

    ro = new ResizeObserver(resize);
    ro.observe(stageEl);
    resize();
    window.addEventListener('keydown', onKey);
    arcadeCleanup = cleanup;
    loadGate();
    lastTs = performance.now();
    rafId = requestAnimationFrame(tick);
  }
  // Embedded into the verified, original CWN document. Each check refers to
  // the evidence in that story. Editorial decisions still own viewer trust.
  function isNews(game) { return game?.id === 'ENVR111:cosmos-world-news'; }
  async function loadNews(game, file, url, signal) {
    if (!isNews(game)) throw new Error('Unsupported pilot');
    const pin = knownPackage5(game.book.systemId)?.files?.['Exclusive/cosmos-world-news.html'];
    if (!pin) throw new Error('Install the official ENVR111 expedition to open Cosmos World News.');
    let bytes;
    if (file) bytes = await file.arrayBuffer();
    else {
      if (location.protocol === 'file:') throw new Error('Connect the extracted Atlas Cosmosis folder to load Cosmos World News offline.');
      const response = await fetch(url, {signal, credentials:'same-origin'});
      if (!response.ok) throw new Error('Unable to read the pilot source');
      bytes = await response.arrayBuffer();
    }
    if (signal.aborted) throw new Error('Mission preparation cancelled');
    if (bytes.byteLength !== pin.size || await AtlasSHA256.digest(bytes) !== pin.sha256)
      throw new Error('The Cosmos World News source failed its integrity check. Reconnect the complete official expedition.');
    const text = new TextDecoder('utf-8', {fatal:true}).decode(bytes);
    if (!text.includes('</body>') || (!text.includes('let round=0,trust=100') && !text.includes('Newsroom') && !text.includes('COSMOS WORLD NEWS') && !text.includes('cwn')))
      throw new Error('The Cosmos World News source has an unsupported format');
    return text;
  }
  function animateShared(element) {
    AtlasGameFlow.travel(element);
  }
  return Object.freeze({isNews, loadNews, animateShared});
})();

;/* Browser-managed copies of verified official expeditions. The base app owns
   the shared runtime. IndexedDB stores file blobs, not decoded course data. */
const figureURLs=[];
function clearFigures(){for(const url of figureURLs.splice(0))URL.revokeObjectURL(url)}
const AtlasLocalPackages = (() => {
  const database = 'atlas-cosmosis-packages', version = 1, store = 'packages';
  let opening, restoring = false, storageError = '';
  const issues = new Map();
  const generations = new Map();
  const listeners = new Set();
  const pendingIds = new Set();
  const priorityQueue = [];
  const inFlight = new Map();
  let opQueue = Promise.resolve();
  let validating = false;
  let activeValidatorPromise = Promise.resolve();
  let deferredFlush = false;
  let pumpTimer = 0;
  let pending = true;
  let resolveReady;
  const ready = new Promise(r => { resolveReady = r; });

  function bumpGen(id) {
    const key = String(id || '');
    const next = (generations.get(key) || 0) + 1;
    generations.set(key, next);
    return next;
  }
  function getGen(id) {
    return generations.get(String(id || '')) || 0;
  }
  function notify() {
    for (const fn of listeners) {
      try { fn(); } catch (err) { console.warn('Package recovery listener failed', err); }
    }
    if (typeof render === 'function' && !active && !customSession && !arcadeOpen && (view === 'home' || view === 'hub' || view === 'supply')) {
      try { render(); } catch {}
    }
  }
  function enqueue(task) {
    const run = opQueue.then(task, task);
    opQueue = run.catch(() => {});
    return run;
  }
  function open() {
    if (!opening) opening = new Promise((resolve, reject) => {
      if (!globalThis.indexedDB) return reject(Error('Browser storage is unavailable'));
      const request = indexedDB.open(database, version);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(store)) {
          request.result.createObjectStore(store, {keyPath:'id'});
        }
      };
      request.onsuccess = () => { const db=request.result; db.onversionchange=()=>{db.close();opening=null}; resolve(db); };
      request.onerror = () => reject(request.error || Error('Cannot open package storage'));
      request.onblocked = () => reject(Error('Package storage is blocked by another Atlas Cosmosis tab'));
    }).catch(error => { opening=null; throw error; });
    return opening;
  }
  async function transaction(mode, operation) {
    const db = await open();
    return new Promise((resolve, reject) => {
      const tx=db.transaction(store,mode), table=tx.objectStore(store);
      let request;
      try { request=operation(table,tx); } catch(error) { tx.abort(); reject(error); return; }
      tx.oncomplete=()=>resolve(request?.result);
      tx.onerror=()=>reject(tx.error || Error('Package storage failed'));
      tx.onabort=()=>reject(tx.error || Error('Package storage was cancelled'));
    });
  }
  function isTransientError(err) {
    const msg = String(err?.message || err || '').toLowerCase();
    const name = String(err?.name || '').toLowerCase();
    return name === 'aborterror' || name === 'transactioninactiveerror' || name === 'invalidstateerror' ||
      /blocked|busy|finish the current scan|mission first|cancelled|temporarily|another atlas cosmosis tab/i.test(msg);
  }
  function makeIssue(record, status, reason) {
    const id = typeof record?.id === 'string' && record.id ? record.id : 'unknown-package';
    const pin = OFFICIAL_PACKAGES[id] || null;
    const isOfficial = Boolean(pin || record?.trustedOfficial);
    const title = pin?.title || pin?.directory || (typeof record?.directory === 'string' && record.directory ? record.directory : id);
    return {
      id,
      directory: pin?.directory || (typeof record?.directory === 'string' ? record.directory : ''),
      title,
      status,
      reason: String(reason || 'Saved expedition could not be verified.'),
      isOfficial,
      expectedSystemId: pin?.id || id,
      expectedEditions: pin?.editions ? pin.editions.map(e => e.id) : null,
      busy: false
    };
  }
  function isPublishBlocked() {
    return Boolean(
      (typeof active !== 'undefined' && active) ||
      (typeof customSession !== 'undefined' && customSession) ||
      (typeof arcadeOpen !== 'undefined' && arcadeOpen) ||
      (typeof scanning5 !== 'undefined' && scanning5)
    );
  }
  async function restoreRecord(record, expectedGen) {
    const id = typeof record?.id === 'string' && record.id ? record.id : '';
    const gen = expectedGen || bumpGen(id || 'unknown-package');
    try {
      if (!record || typeof record !== 'object' || !id) {
        issues.set(id || 'unknown-package', makeIssue(record, 'unreadable', 'Saved package record is missing an expedition identifier.'));
        return 'unreadable';
      }
      const pin = OFFICIAL_PACKAGES[id];
      const directory = pin?.directory || record.directory;
      if (!packagePath5(directory) || directory.includes('/') || !Array.isArray(record.files)) {
        issues.set(id, makeIssue(record, 'unreadable', 'Saved expedition files are malformed or incomplete.'));
        return 'unreadable';
      }
      const approvedRevision=Boolean(pin && Object.hasOwn(APPROVED_OFFICIAL_ZIPS,id) &&
        record.manifest===APPROVED_OFFICIAL_ZIPS[id].manifest);
      if (pin && !record.trustedOfficial && !approvedRevision && record.manifest !== pin.files['Package.json'].sha256) {
        issues.set(id, makeIssue(record, 'update_required', 'This saved copy was built for an older Atlas Cosmosis version. Install the updated edition to continue.'));
        return 'update_required';
      }
      const manifest = record.files.find(pair => Array.isArray(pair) && pair[0] === 'Package.json')?.[1];
      if (!(manifest instanceof Blob) || await AtlasSHA256.digest(await manifest.arrayBuffer()) !== record.manifest) {
        issues.set(id, makeIssue(record, 'unreadable', 'Saved manifest could not be verified. Select a replacement copy or reinstall.'));
        return 'unreadable';
      }
      if (getGen(id) !== gen) return 'superseded';
      const files = [];
      for (const pair of record.files) {
        if (!Array.isArray(pair) || pair.length !== 2 || !packagePath5(pair[0]) || !(pair[1] instanceof Blob)) {
          files.length = 0;
          break;
        }
        const file = new File([pair[1]], pair[0].split('/').pop(), {type: pair[1].type});
        Object.defineProperty(file, 'webkitRelativePath', {value: directory + '/' + pair[0]});
        files.push(file);
      }
      if (!files.length) {
        issues.set(id, makeIssue(record, 'unreadable', 'One or more saved files in this expedition are unreadable.'));
        return 'unreadable';
      }
      if (isPublishBlocked()) return 'deferred';
      restoring = true;
      let ok = false, errMsg = '';
      try {
        ok = await scanRegistry5(files, true, record.trustedOfficial ? {trustedOfficial: true} : null);
        if (!ok) errMsg = scanRegistry5.lastError || 'Saved expedition failed verification.';
      } finally {
        restoring = false;
      }
      if (getGen(id) !== gen) return 'superseded';
      if (ok) {
        issues.delete(id);
        return 'ready';
      }
      if (isTransientError(errMsg)) {
        issues.set(id, makeIssue(record, 'retry_needed', errMsg));
        return 'retry_needed';
      }
      const status = (pin && /missing or unverified|incomplete|older/i.test(errMsg)) ? 'update_required' : 'unreadable';
      issues.set(id, makeIssue(record, status, errMsg));
      return status;
    } catch (error) {
      if (id && getGen(id) !== gen) return 'superseded';
      const status = isTransientError(error) ? 'retry_needed' : 'unreadable';
      issues.set(id || 'unknown-package', makeIssue(record, status, error?.message || 'Saved expedition could not be read.'));
      return status;
    }
  }
  function settleAllIfDone() {
    if (!pendingIds.size && !validating && pending) {
      pending = false;
      if (resolveReady) resolveReady();
      notify();
    }
  }
  function schedulePump(delay = 16) {
    if (pumpTimer || validating) return;
    pumpTimer = setTimeout(() => {
      pumpTimer = 0;
      pumpQueue();
    }, delay);
  }
  async function verifySinglePending(id) {
    const gen = bumpGen(id);
    try {
      const record = await transaction('readonly', table => table.get(id));
      if (getGen(id) !== gen) return {ok: false, status: 'superseded'};
      if (!record) {
        pendingIds.delete(id);
        issues.delete(id);
        return {ok: false, status: 'missing'};
      }
      const status = await restoreRecord(record, gen);
      if (status === 'deferred') {
        deferredFlush = true;
        return {ok: false, status: 'deferred'};
      }
      pendingIds.delete(id);
      return {ok: status === 'ready', status};
    } catch (error) {
      if (getGen(id) !== gen) return {ok: false, status: 'superseded'};
      pendingIds.delete(id);
      const status = isTransientError(error) ? 'retry_needed' : 'unreadable';
      issues.set(id, makeIssue({id}, status, error?.message || 'Saved expedition could not be read.'));
      return {ok: false, status};
    }
  }
  function nextPendingId() {
    while (priorityQueue.length) {
      const next = priorityQueue.shift();
      if (pendingIds.has(next)) return next;
    }
    for (const id of pendingIds) return id;
    return null;
  }
  function pumpQueue() {
    if (validating) return;
    if (!pendingIds.size) {
      deferredFlush = false;
      settleAllIfDone();
      return;
    }
    if (isPublishBlocked()) {
      deferredFlush = true;
      return;
    }
    const id = nextPendingId();
    if (!id) {
      settleAllIfDone();
      return;
    }
    validating = true;
    const run = enqueue(async () => verifySinglePending(id));
    activeValidatorPromise = run.then(() => {}, () => {});
    run.then(res => {
      validating = false;
      const entry = inFlight.get(id);
      if (res.status === 'deferred') {
        if (entry) {
          inFlight.delete(id);
          entry.resolve(res);
        }
        return;
      }
      if (entry) {
        inFlight.delete(id);
        entry.resolve(res);
      }
      notify();
      if (pendingIds.size) schedulePump(16);
      else settleAllIfDone();
    }, err => {
      validating = false;
      pendingIds.delete(id);
      const entry = inFlight.get(id);
      if (entry) {
        inFlight.delete(id);
        entry.resolve({ok: false, status: 'retry_needed', error: err?.message});
      }
      notify();
      if (pendingIds.size) schedulePump(16);
      else settleAllIfDone();
    });
  }
  function flushDeferred() {
    if ((deferredFlush || pendingIds.size) && !validating && !isPublishBlocked()) {
      deferredFlush = false;
      schedulePump(0);
    }
  }
  async function discoverInventory() {
    storageError = '';
    try {
      const keys = await transaction('readonly', table => table.getAllKeys());
      for (const k of keys || []) {
        if (typeof k === 'string' && k) pendingIds.add(k);
      }
    } catch (error) {
      console.warn('Saved expedition storage could not be restored', error);
      storageError = error?.message || 'Saved expedition storage could not be opened.';
      if (location.protocol !== 'file:') tell('Saved expeditions could not be restored. Bundled expeditions remain available.');
    }
    if (pendingIds.size) {
      notify();
      schedulePump(0);
    } else {
      settleAllIfDone();
    }
  }
  async function ensureReady(id) {
    await inventoryReady;
    if (!id) {
      await ready;
      return {ok: !storageError && !issues.size, status: issues.size ? 'issues' : 'ready'};
    }
    const key = String(id);
    if (!pendingIds.has(key) && !inFlight.has(key)) {
      const iss = issues.get(key);
      return {ok: !iss, status: iss ? iss.status : 'ready'};
    }
    if (inFlight.has(key)) return inFlight.get(key).promise;
    if (!validating && isPublishBlocked()) return {ok: false, status: 'deferred'};
    let resolveWait;
    const promise = new Promise(r => { resolveWait = r; });
    inFlight.set(key, {promise, resolve: resolveWait});
    if (!priorityQueue.includes(key)) priorityQueue.unshift(key);
    if (!validating && !isPublishBlocked()) {
      clearTimeout(pumpTimer);
      pumpTimer = 0;
      pumpQueue();
    }
    return promise;
  }
  async function save(groups, replaceAll) {
    return enqueue(async () => {
      try {
        const records = [...groups.values()].map(({p, files}) => ({
          id: p.id, directory: p.directory, manifest: p.files['Package.json'].sha256,
          trustedOfficial: Boolean(p.trustedOfficial), files: [...files]
        }));
        const replaced=new Set(replaceAll?[...pendingIds,...inFlight.keys()]:[]);
        for (const record of records) replaced.add(record.id);
        await transaction('readwrite', table => {
          if (replaceAll) table.clear();
          for (const record of records) table.put(record);
        });
        for (const id of replaced) {
          bumpGen(id);
          pendingIds.delete(id);
          const entry=inFlight.get(id);
          if(entry){
            inFlight.delete(id);
            entry.resolve({ok:false,status:'superseded'});
          }
        }
        settleAllIfDone();
        if (replaceAll) issues.clear();
        storageError = '';
        return records;
      } catch (error) {
        throw Error('Browser storage could not save these expeditions. Check available storage and browser permissions');
      }
    });
  }
  async function uninstall(ids, beforeCommit) {
    const targets = Array.isArray(ids) ? ids : [ids];
    return enqueue(async () => {
      let stagedProfile;
      try {
        await transaction('readwrite', (table, tx) => {
          for (const id of targets.slice(0, -1)) table.delete(id);
          const request = table.delete(targets.at(-1));
          if (beforeCommit) request.onsuccess = () => {
            try { stagedProfile = beforeCommit(); }
            catch { tx.abort(); return; }
            if (!stagedProfile) tx.abort();
          };
          return request;
        });
      } catch (error) {
        if (stagedProfile?.rollback && !stagedProfile.rollback())
          throw Error('The package was kept, but progress could not be restored. Reopen Atlas Cosmosis before trying again.');
        throw error;
      }
      stagedProfile?.finish?.();
      for (const id of targets) {
        bumpGen(id);
        pendingIds.delete(id);
        const entry = inFlight.get(id);
        if (entry) {
          inFlight.delete(id);
          entry.resolve({ok: false, status: 'superseded'});
        }
        issues.delete(id);
      }
      notify();
      settleAllIfDone();
    });
  }
  async function restoreAllNow() {
    storageError = '';
    try {
      const keys = await transaction('readonly', table => table.getAllKeys());
      for (const k of keys || []) {
        if (typeof k !== 'string' || !k) continue;
        const record = await transaction('readonly', table => table.get(k));
        if (record) await restoreRecord(record);
        pendingIds.delete(k);
      }
    } catch (error) {
      console.warn('Saved expedition storage could not be restored', error);
      storageError = error?.message || 'Saved expedition storage could not be opened.';
      if (location.protocol !== 'file:') tell('Saved expeditions could not be restored. Bundled expeditions remain available.');
    } finally {
      notify();
      settleAllIfDone();
    }
  }
  async function retry(id) {
    return enqueue(async () => {
      if (!id) {
        await restoreAllNow();
        return {ok: !storageError && !issues.size, storageError, issues: getIssues()};
      }
      const existing = issues.get(id);
      if (existing) { existing.busy = true; notify(); }
      pendingIds.delete(id);
      const gen = bumpGen(id);
      try {
        const record = await transaction('readonly', table => table.get(id));
        if (getGen(id) !== gen) return {ok: false, status: 'superseded'};
        if (!record) {
          issues.delete(id);
          return {ok: false, status: 'missing'};
        }
        const status = await restoreRecord(record, gen);
        storageError = '';
        return {ok: status === 'ready', status};
      } catch (error) {
        if (getGen(id) === gen) {
          const prev = issues.get(id);
          if (prev) issues.set(id, {...prev, status: 'retry_needed', reason: error?.message || 'Browser storage is temporarily busy.', busy: false});
        }
        return {ok: false, status: 'retry_needed', error: error?.message};
      } finally {
        const cur = issues.get(id);
        if (cur) cur.busy = false;
        notify();
      }
    });
  }
  function clearIssue(id) {
    pendingIds.delete(id);
    if (issues.delete(id)) notify();
  }
  function getIssues() {
    return [...issues.values()].map(x => ({...x}));
  }
  function getPendingIds() {
    return [...pendingIds];
  }
  function getPendingItems() {
    return [...pendingIds].map(id => {
      const pin = OFFICIAL_PACKAGES[id] || null;
      return {
        id,
        title: pin?.title || pin?.directory || id,
        isOfficial: Boolean(pin)
      };
    });
  }
  function getStorageError() {
    return storageError;
  }
  function onChange(fn) {
    if (typeof fn === 'function') listeners.add(fn);
    return () => listeners.delete(fn);
  }
  function waitIdleValidator() {
    return activeValidatorPromise;
  }
  const inventoryReady = new Promise(resolve => {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', resolve, {once: true});
    else resolve();
  }).then(() => enqueue(discoverInventory));

  return Object.freeze({
    save, ready, inventoryReady, ensureReady, uninstall, retry, clearIssue,
    getIssues, getPendingIds, getPendingItems, getStorageError, onChange,
    flushDeferred, waitIdleValidator,
    get pending() { return pending; }
  });
})();

function targetSystemForId(id) {
  if (!id || typeof id !== 'string') return '';
  const raw = id.includes(':') ? id.split(':')[0] : id;
  if (typeof OFFICIAL_PACKAGES === 'object') {
    for (const [k, pin] of Object.entries(OFFICIAL_PACKAGES)) {
      if (k === id || k === raw || (pin?.editions || []).some(e => e.id === id)) return k;
    }
  }
  return raw;
}
function isBookAlreadyReady(id) {
  if (!id || typeof catalog === 'undefined') return false;
  return catalog.some(b => b.id === id || b.systemId === id);
}

// Wait only for the target package (or idle validator) rather than blocking
// verified bundled courses on unrelated background payloads.
const scanFilesBase=scanFiles;
scanFiles=async function(files,opts) {
  await AtlasLocalPackages.inventoryReady;
  await AtlasLocalPackages.waitIdleValidator();
  try {
    return await scanFilesBase(files,opts);
  } finally {
    AtlasLocalPackages.flushDeferred();
  }
};
const openCustomBase=openCustom;
openCustom=function(...args) {
  const first = args[0];
  const candidateId = typeof first === 'string' ? first : (first?.id || first?.systemId || '');
  if (!AtlasLocalPackages.pending || (candidateId && isBookAlreadyReady(candidateId))) {
    return openCustomBase(...args);
  }
  const from=view,scope=active;
  const sysId = targetSystemForId(candidateId);
  const wait = (sysId && AtlasLocalPackages.getPendingIds().includes(sysId))
    ? AtlasLocalPackages.ensureReady(sysId)
    : AtlasLocalPackages.ready;
  tell('Checking saved expedition...');
  wait.then(()=>{if(view===from&&active===scope&&$('modal').hidden)openCustomBase(...args);});
  return true;
};
const launchBase=launch;
launch=function(...args) {
  const targetId = args[0];
  if (!AtlasLocalPackages.pending || isBookAlreadyReady(targetId)) {
    return launchBase(...args);
  }
  const from=view;
  const sysId = targetSystemForId(targetId);
  const wait = (sysId && AtlasLocalPackages.getPendingIds().includes(sysId))
    ? AtlasLocalPackages.ensureReady(sysId)
    : AtlasLocalPackages.ready;
  tell('Checking saved expedition...');
  wait.then(()=>{if(view===from&&!active)launchBase(...args);});
};

// The anatomy viewer has nested scripts and on-demand geometry. Resolve these
// from the verified package when its original folder is no longer present.
(function() {
  function anatomyBase(path){
    if(typeof path==='string'){
      if(path.startsWith('Expeditions/ANAT101/'))return 'Expeditions/ANAT101/';

    }
    for(const dir of ['Expeditions/ANAT101/'])if(sharedFiles.has(dir+'Assets/explorer.html'))return dir;
    return '';
  }
  function courseBridge() {
    if (typeof explorerView!=='function') return;
    const original=explorerView;
    explorerView=function() {
      return original().replace(/src="Assets\/explorer\.html(#hardmode)?"/,(m,hm)=>'src="about:blank" data-local-lab'+(hm?' data-local-lab-hardmode="1"':''));
    };
    const observer=new MutationObserver(()=>{
      const frame=document.querySelector('iframe[data-local-lab]');
      if (!frame || frame.dataset.requestedUi) return;
      frame.dataset.requestedUi='true';
      parent.postMessage({atlasLab:'request',hardmode:frame.dataset.localLabHardmode==='1'},'*');
    });
    observer.observe(document.body,{childList:true,subtree:true});
    window.addEventListener('message',event=>{
      if(event.source!==parent || event.data?.atlasLab!=='response')return;
      const frame=document.querySelector('iframe[data-local-lab]');
      if(!frame)return;
      frame.onload=()=>frame.contentWindow.postMessage({atlasLab:'files',files:event.data.files},'*');
      frame.srcdoc=event.data.html;
    });
  }
  const prepareBase=prepareCourse;
  prepareCourse=function(text,path) {
    let prepared=prepareBase(text,path);
    const base=anatomyBase(path);
    if(base){
      const urls=new Map();
      prepared=prepared.replace(/"src":"(Assets\/Figures\/[^"]+)"/g,(original,name)=>{
        const file=sharedFiles.get(base+name);
        if(!file)return original;
        if(!urls.has(name)){
          const url=URL.createObjectURL(file.slice(0,file.size,name.endsWith('.svg')?'image/svg+xml':'image/webp'));
          urls.set(name,url);figureURLs.push(url)
        }
        return '"src":"'+urls.get(name)+'"'
      })
    }
    if(!base)return prepared;
    return prepared.replace(/<\/body>/i,()=>'<script>('+courseBridge.toString()+')();</script></body>');
  };
  function labFiles() {
    let files=new Map(),urls=new Map();
    window.AtlasLabFiles={
      init(entries){files=new Map(entries);},
      url(path){
        const name=decodeURIComponent(new URL(path,'https://atlas.invalid/Assets/explorer.html').pathname.slice(1));
        const file=files.get(name);
        if(!file)return '';
        if(!urls.has(name))urls.set(name,URL.createObjectURL(file));
        return urls.get(name);
      },
      async read(key,descriptor,context,signal) {
        const file=files.get('Assets/Scientific/'+descriptor.path);
        if(!file||signal?.aborted)throw Error('Scientific resource unavailable');
        const bytes=await file.arrayBuffer();
        if(signal?.aborted||bytes.byteLength!==descriptor.bytes||
          await AtlasSHA256.digest(bytes)!==descriptor.sha256)throw Error('Scientific resource integrity failed');
        return AtlasScientificResources.parseShard(bytes,key,context.dataset);
      }
    };
    window.addEventListener('pagehide',()=>{for(const url of urls.values())URL.revokeObjectURL(url);urls.clear();files.clear();});
  }
  const script=source=>'<script>'+source.replace(/<\/script/gi,'<\\/script')+'</script>';
  async function buildLab(base,hardmode=false) {
    const get=name=>sharedFiles.get(base+name);
    const htmlFile=get('Assets/explorer.html');
    if(!htmlFile)throw Error('Saved anatomy viewer unavailable');
    let html=await htmlFile.text();
    for(const name of ['ScientificHash.js','ScientificInflate.js','ScientificResources.js']) {
      const old='src="../../../Core/'+name+'"';
      html=html.replace(old,()=> 'src="'+esc(pathURL('Core/'+name))+'"');
    }
    for(const [tag,name] of [['Scientific/Index.js','Scientific/Index.js'],['AnatomyLearning.js','AnatomyLearning.js'],['AnatomyViewer.js','AnatomyViewer.js']]) {
      const file=get('Assets/'+name);
      if(!file)throw Error('Saved anatomy component unavailable');
      let source=await file.text();
      if(name==='AnatomyViewer.js') {
        source=source.replace("new URL('Scientific/',location.href).href","'https://atlas.invalid/Scientific/',read:window.AtlasLabFiles.read");
        source=source.replace("script.src='meshes.js'","script.src=window.AtlasLabFiles.url('meshes.js')");
        source=source.replace('${f.src}','${window.AtlasLabFiles.url(f.src)}');
        source="window.addEventListener('atlas-lab-ready',()=>{"+source+"},{once:true});";
        source="window.addEventListener('message',e=>{if(e.source===parent&&e.data?.atlasLab==='files'){AtlasLabFiles.init(e.data.files);window.dispatchEvent(new Event('atlas-lab-ready'))}},{once:true});"+
          '('+labFiles.toString()+')();'+source;
      }
      html=html.replace('<script src="'+tag+'"></script>',()=>script(source));
    }
    const files=[];
    for(const [path,file] of sharedFiles) {
      if(path.startsWith(base+'Assets/Scientific/shards/')||path.startsWith(base+'Assets/Figures/')||
         path===base+'Assets/meshes.js')files.push([path.slice(base.length),file]);
    }
    const hmTag=hardmode?'<script>document.documentElement.dataset.edition="hardmode";<\/script>':'';return {html:html.replace(/<head[^>]*>/i,m=>m+officialGuard+hmTag),files};
  }
  window.addEventListener('message',async event=>{
    if(!active||!sameSystemId(active.systemId,'ANAT101')||event.source!==$('expedition').contentWindow||
       event.data?.atlasLab!=='request')return;
    const expected=active,frame=$('expedition'),base=anatomyBase(active.path);
    try {
      if(!base)throw Error('Saved anatomy viewer unavailable');
      const result=await buildLab(base,!!event.data?.hardmode);
      if(active===expected)frame.contentWindow.postMessage({atlasLab:'response',...result},'*');
    } catch(error) {
      if(active===expected)tell('Anatomy resources could not be opened. Scan the complete ANAT101 package again.');
      console.warn(error);
    }
  });
})();

;/* Host persistence and the sandbox bridge for bounded replay history. */
window.AtlasReplayStore = {
  read: () => AtlasReplay.cleanHistory(state.prefs.replayHistory),
  write: (scope, ids) => {
    state.prefs.replayHistory = AtlasReplay.remember(state.prefs.replayHistory, scope, ids);
    save();
  }
};
window.addEventListener('message', event => {
  if (!customSession || event.source !== customSession.f.contentWindow) return;
  const d = event.data;
  if (d?.atlasMsg !== 'replayRecord' || typeof d.scope !== 'string' ||
      !d.scope.startsWith('x|' + customSession.g.id + '|') || !Array.isArray(d.ids)) return;
  if (d.scope.length > 180 || d.ids.length > 80 || d.ids.some(x=>typeof x!=='string'||!/^[a-z0-9]{1,16}$/.test(x))) return;
  AtlasReplayStore.write(d.scope, d.ids);
});

;/* Shared Arcade transit and readiness-aware mission launch. */
const AtlasGameFlow=(()=>{
  let current=null, serial=0, last=-1;
  const variants=['portal','scanner','warp'];
  function mode(){
    const s=state.prefs.gameTransitions||'auto';
    if(s==='off')return 'off';
    if(s==='reduced')return 'reduced';
    if(s!=='full'&&(state.prefs.motion===false||state.prefs.travelMotion===false||state.prefs.calm))return 'off';
    return s!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches?'reduced':'full';
  }
  function hex(v,f='#65d9ce'){return /^#[0-9a-f]{6}$/i.test(v||'')?v:f}
  function mix(a,b,t){
    const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
    const x=rgb(a),y=rgb(b);return '#'+x.map((v,i)=>Math.round(v*(1-t)+y[i]*t).toString(16).padStart(2,'0')).join('');
  }
  function palette(id){
    const g=typeof getCustomGamesList==='function'?getCustomGamesList().find(x=>x.id===id):null;
    const i=games.findIndex(x=>x[0]===id);
    const primary=hex(g?.book?.appearance?.primary,hex(i>=0?colorsUi[i]:null));
    const accent=hex(g?.book?.appearance?.accent||g?.book?.appearance?.secondary,primary);
    return {primary,accent,light:mix(primary,'#ffffff',.38),dark:mix(primary,'#081525',.82),mid:mix(accent,'#102039',.76)};
  }
  const abortError=()=>new DOMException('Launch cancelled','AbortError');
  function pause(ms,signal){
    return new Promise((resolve,reject)=>{
      if(signal.aborted)return reject(abortError());
      const id=setTimeout(done,Math.max(0,ms));
      function done(){signal.removeEventListener('abort',stop);resolve()}
      function stop(){clearTimeout(id);reject(abortError())}
      signal.addEventListener('abort',stop,{once:true});
    });
  }
  function frame(signal){
    return new Promise((resolve,reject)=>{
      if(signal.aborted)return reject(abortError());
      const finish=()=>{cancelAnimationFrame(id);clearTimeout(timer);signal.removeEventListener('abort',stop);resolve()};
      const id=requestAnimationFrame(finish),timer=setTimeout(finish,300);
      function stop(){cancelAnimationFrame(id);clearTimeout(timer);reject(abortError())}
      signal.addEventListener('abort',stop,{once:true});
    });
  }
  async function painted(signal){await frame(signal);await frame(signal)}
  async function readySurface(signal){
    // Game initialisers select questions and build their first state synchronously.
    // Image decoding and two paint opportunities complete the visible handoff.
    const imgs=[...$('modalbody').querySelectorAll('img')];
    await Promise.all(imgs.map(im=>typeof im.decode==='function'?im.decode().catch(()=>{}):Promise.resolve()));
    await painted(signal);
  }
  function clear(){
    const c=current;if(!c)return;
    current=null;c.abort.abort();clearTimeout(c.timer);
    c.animations.forEach(a=>a.cancel());
    if(c.el?.open&&typeof c.el.close==='function')c.el.close();
    c.el?.remove();
    if(c.focus?.isConnected&&!c.focus.closest('[inert]'))c.focus.focus({preventScroll:true});
  }
  function curtain(c,label,id,stage,preference){
    if(c.el)return;
    const p=palette(id),kind=(last+1+Math.floor(Math.random()*2))%3;last=kind;
    const el=document.createElement('dialog');c.el=el;
    el.className='arcadeFlow arcadeFlow arcadeFlow-'+variants[kind]+' arcadeFlow-'+stage;
    el.setAttribute('aria-label',label+' transition');
    el.style.cssText='position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:16px;box-sizing:border-box;border:0;overflow:hidden;display:grid;place-items:center;color:#f4faff;background:radial-gradient(ellipse at center,'+p.mid+' 0%,'+p.dark+' 62%,#08121f 100%);z-index:2147483647;font-family:system-ui,sans-serif;isolation:isolate;';
    el.style.setProperty('--transition-primary',p.primary);
    el.style.setProperty('--transition-accent',p.light);
    el.innerHTML='<svg aria-hidden="true" viewBox="0 0 1000 700" preserveAspectRatio="xMidYMid slice" fill="none" stroke="'+p.light+'" stroke-width="2.5" style="position:absolute;inset:0;width:100%;height:100%;opacity:.65;pointer-events:none;transform-origin:center">'+AtlasResources8.transition('transition.arcade.'+variants[kind])+'</svg>'+
      '<section style="position:relative;display:grid;justify-items:center;gap:10px;text-align:center;max-width:90vw;padding:20px;background:'+p.dark+'ee;border:1px solid '+p.light+';border-radius:16px;box-shadow:0 0 40px '+p.primary+'55">'+
      '<span aria-hidden="true" style="font-size:calc(42px * var(--ac-scale,1));line-height:1;color:'+p.light+'">◈</span><small style="font:700 calc(12px * var(--ac-scale,1)) ui-monospace,monospace;letter-spacing:.18em;color:'+p.light+'"></small><strong style="font-size:calc(clamp(22px,4vmin,42px) * var(--ac-scale,1));line-height:1.15"></strong><span class="flowStatus" role="status" style="font-size:calc(13px * var(--ac-scale,1))"></span><button type="button" style="background:'+p.dark+';color:#f4faff;border:1px solid '+p.light+';border-radius:8px;padding:9px 15px;font:600 calc(14px * var(--ac-scale,1)) system-ui;cursor:pointer"></button></section>';
    el.querySelector('small').textContent=stage==='travel'?'ARCADE TRANSIT':'MISSION LAUNCH';
    el.querySelector('strong').textContent=label;
    const button=el.querySelector('button');
    button.textContent=stage==='travel'?'Skip transition':'Cancel launch';
    if(stage==='launch'){
      const hint=el.querySelector('.flowStatus');
      if(hint)hint.textContent=matchMedia('(pointer: coarse)').matches?'Tap outside to skip':'Click outside or press Space to skip';
    }
    button.onclick=()=>stage==='travel'?c.finishTravel():c.cancel();
    el.addEventListener('click',e=>{
      if(stage==='launch'&&!e.target.closest('button'))c.skip?.();
    });
    el.addEventListener('cancel',e=>{e.preventDefault();stage==='travel'?c.finishTravel():c.cancel()});
    el.addEventListener('keydown',e=>{
      if(e.key==='Tab'){e.preventDefault();e.stopImmediatePropagation();button.focus()}
      if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stage==='travel'?c.finishTravel():c.cancel()}
      if(stage==='launch'&&e.key===' '){e.preventDefault();e.stopImmediatePropagation();c.skip?.()}
    });
    document.body.append(el);
    try{el.showModal()}catch{el.setAttribute('open','')}
    button.focus({preventScroll:true});
    if(preference==='full'&&typeof el.querySelector('svg').animate==='function'){
      const moves=[
        [{transform:'scale(.65) rotate(-24deg)'},{transform:'scale(1.35) rotate(32deg)'}],
        [{transform:'scale(1.28) translateY(-6%)'},{transform:'scale(1.42) translateY(6%)'}],
        [{transform:'scale(.65)'},{transform:'scale(1.4)'}]
      ];
      try{c.animations.push(el.querySelector('svg').animate(moves[kind],{duration:950,easing:'ease-out',fill:'both'}))}catch{}
    }
  }
  function context(){
    return {id:++serial,abort:new AbortController(),el:null,focus:document.activeElement,animations:[],timer:0};
  }
  async function reveal(c,preference){
    if(!c.skipRequested&&preference==='full'&&c.el&&typeof c.el.animate==='function'){
      // Animation is optional. A browser without a working animation API must
      // still reveal and activate the prepared game.
      try{
        const a=c.el.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-in-out',fill:'both'});
        c.animations.push(a);
        const panel=$('modal').querySelector('.dialog');
        if(panel&&!$('modal').hidden&&typeof panel.animate==='function'){
          try{c.animations.push(panel.animate([{opacity:.65},{opacity:1}],{duration:280,easing:'ease-out'}))}catch{}
        }
        await pause(280,c.abort.signal);
      }catch(err){if(c.abort.signal.aborted)throw err}
    }
    if(current!==c)return;
    clear();
    c.activate?.();
    const target=$('modal').hidden?null:$('modal').querySelector('#closeModal');
    target?.focus({preventScroll:true});
  }
  function prepare(label,id,work){
    clear();const preference=mode(),c=context();c.launch=true;current=c;
    c.skipRequested=false;c.skip=()=>{c.skipRequested=true;c.skipResolve?.()};
    c.cancel=()=>{if(current!==c)return;clear();closeModal()};
    if(preference!=='off')curtain(c,label,id,'launch',preference);
    (async()=>{
      const signal=c.abort.signal;
      let shown=0,late=0;
      try{
        if(c.el){await painted(signal);shown=performance.now()}
        else c.timer=setTimeout(()=>{if(current===c){curtain(c,label,id,'launch','reduced');shown=performance.now()}},150);
        late=setTimeout(()=>{if(current===c&&c.el)c.el.querySelector('.flowStatus').textContent='Still preparing mission…'},5000);
        await work(signal);
        if(signal.aborted)return;
        await readySurface(signal);
        if(!shown&&c.el)shown=performance.now();
        if(preference!=='off'&&shown&&!c.skipRequested){
          await Promise.race([
            pause(1000-(performance.now()-shown),signal),
            new Promise(r=>{c.skipResolve=r})
          ]);
        }
        if(current===c)await reveal(c,preference);
      }catch(err){
        if(signal.aborted||current!==c)return;
        if(!c.el)curtain(c,label,id,'launch','reduced');
        c.el.querySelector('.flowStatus').textContent=err?.message||'Mission could not start.';
        const retry=document.createElement('button');retry.type='button';retry.textContent='Retry briefing';
        retry.onclick=()=>{clear();closeModal();if(games.some(g=>g[0]===id))gameStart(id);else openCustom(id)};
        c.el.querySelector('section').append(retry);
      }finally{clearTimeout(late);clearTimeout(c.timer)}
    })();
  }
  function travel(host,work=null,label=null){
    clear();const preference=mode();
    if(preference==='off'){work?.();return}
    const c=context();current=c;
    c.finishTravel=()=>{if(current!==c)return;clear();work?.()};
    curtain(c,label||(host?.id==='flight'?'Returning to expedition':'Arcade transit'),null,'travel',preference);
    (async()=>{try{await painted(c.abort.signal);c.timer=setTimeout(c.finishTravel,700)}catch{}})();
  }
  const close=closeModal;
  closeModal=function(...args){clear();return close.apply(this,args)};
  $('closeModal').onclick=closeModal;
  window.addEventListener('message',e=>{
    if(!customSession||e.source!==customSession.f.contentWindow||e.data?.atlasMsg!=='missionBegin')return;
    const f=customSession.f,token=e.data.token,id=customSession.g.id;
    if(!Number.isSafeInteger(token)||current)return;
    prepare(customSession.g.title,id,signal=>new Promise((resolve,reject)=>{
      const clean=()=>{window.removeEventListener('message',receive);signal.removeEventListener('abort',cancel)};
      const cancel=()=>{clean();if(f.isConnected)f.contentWindow.postMessage({atlasMsg:'missionCancel',token},'*');reject(abortError())};
      function receive(ev){
        if(ev.source!==f.contentWindow||ev.data?.token!==token)return;
        if(ev.data.atlasMsg==='missionReady'){
          clean();current.activate=()=>{if(f.isConnected)f.contentWindow.postMessage({atlasMsg:'missionActivate',token},'*')};resolve()
        }
        if(ev.data.atlasMsg==='missionFailed'){clean();reject(new Error(ev.data.message||'Mission could not start.'))}
      }
      if(signal.aborted)return cancel();
      window.addEventListener('message',receive);signal.addEventListener('abort',cancel,{once:true});
      if(!f.isConnected){clean();reject(new Error('Mission frame was closed.'));return}
      f.contentWindow.postMessage({atlasMsg:'missionContinue',token},'*');
    }));
  });
  return Object.freeze({prepare,travel,clear,mode,palette,holding:()=>!!current?.launch});
})();

;/* Home from either a universal game or the active exclusive sandbox. */
(()=>{
  const settings=settingsHTML;
  settingsHTML=function(){
    const value=state.prefs.gameTransitions||'auto';
    const options=[['auto','Automatic'],['full','Full motion'],['reduced','Static'],['off','Off']];
    return settings()+'<details class="settingGroup" open><summary>Game transitions</summary><label>Transition style <select id="gameTransitionMode">'+
      options.map(([k,t])=>'<option value="'+k+'"'+(k===value?' selected':'')+'>'+t+'</option>').join('')+
      '</select></label><p>Automatic follows your motion settings. Static shows a short screen without movement.</p></details>';
  };
  document.addEventListener('change',e=>{
    if(e.target.id!=='gameTransitionMode')return;
    if(['auto','full','reduced','off'].includes(e.target.value)){
      state.prefs.gameTransitions=e.target.value;save();
    }
  });
  function home(){
    if(!$('modal').hidden)closeModal();
    if(active){returnFlight();return}
    if(view!=='hub')navigate('hub');
  }
  document.addEventListener('click',e=>{
    if(!e.target.closest('[data-game-home]'))return;
    e.preventDefault();e.stopImmediatePropagation();home();
  },true);
  window.addEventListener('message',e=>{
    if(e.data?.atlasMsg!=='gameHome'||!customSession||e.source!==customSession.f.contentWindow)return;
    home();
  });
})();
