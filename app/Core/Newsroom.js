/* Shared newsroom presentation. Course files supply their own stories and art. */
(function(root) {
  function install() {
    const game = document.body?.dataset.game;
    if (!['body-in-crisis','cosmos-world-news','flood-forecast'].includes(game)) return;
    if (document.getElementById('atlasNewsroom')) return;
    const css = document.createElement('style');
    css.id = 'atlasNewsroom';
    css.textContent = `
      body:is([data-game="cosmos-world-news"],[data-game="flood-forecast"]) :is(.cwnStudio,.studioUi) {
        border:1px solid var(--cwn-edge,#568fba);border-radius:12px;overflow:hidden;
        background:linear-gradient(135deg,#1b3963,#102747);
      }
      body[data-game="flood-forecast"] .studioUi {background:linear-gradient(135deg,#204944,#122c31);}
      body:is([data-game="cosmos-world-news"],[data-game="flood-forecast"]) :is(.cwnMast,.tickerUi,.cwnLower,.lowerUi) {
        background:#102747;color:#b5e7f7;padding:8px 12px;gap:8px;
      }
      body[data-game="flood-forecast"] :is(.tickerUi,.lowerUi) {background:#122c31;color:#b5eed9;}
      body:is([data-game="cosmos-world-news"],[data-game="flood-forecast"]) :is(.cwnBody,.broadcastBody) {
        align-items:center;gap:clamp(8px,2vmin,20px);padding:clamp(8px,2vmin,18px);
        background:repeating-linear-gradient(90deg,transparent 0 49px,#b4d8ff0b 50px 51px);
      }
      body:is([data-game="cosmos-world-news"],[data-game="flood-forecast"]) :is(.cwnScreen,.weatherScreen) {
        background:#081b2b;border:1px solid #568fba;border-radius:8px;padding:8px;min-width:0;
      }
      body:is([data-game="cosmos-world-news"],[data-game="flood-forecast"]) :is(.cwnPresenter,.presenter) {
        background:radial-gradient(ellipse at center,#80bfdb30,transparent 70%);
      }
      body:is([data-game="cosmos-world-news"],[data-game="flood-forecast"]) :is(.cwnName,.nameplateUi) {
        color:#d5f4ff;text-align:center;font-weight:700;
      }
      body[data-game="flood-forecast"] #breakingText312 {color:#c4e5ef;opacity:1;}
      body[data-game="flood-forecast"].calm #breakingText312 {animation:none;}
      .atlasNewsZoom {font:inherit;cursor:zoom-in;border:1px solid #568fba;border-radius:8px;
        color:#d5f4ff;background:#102747;padding:5px 10px;min-height:36px;}
      #atlasNewsImage37 {width:min(94vw,1050px);max-height:94svh;background:#10232e;color:#e4f4f5;border:1px solid #77a3b3;border-radius:10px;}
      #atlasNewsImage37 svg {display:block;width:100%;max-height:75svh;}
      #atlasNewsImage37::backdrop {background:#000c;}
      @media (orientation:landscape) and (min-width:700px) {
        body[data-game="flood-forecast"] .weatherScreen svg {max-height:clamp(90px,27svh,250px);}
      }
      @media (orientation:landscape) and (min-width:700px) and (max-height:650px) {
        body[data-game="flood-forecast"] .weatherScreen {grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;}
        body[data-game="flood-forecast"] .weatherScreen>svg {grid-column:1/-1;grid-row:2;}
        body[data-game="flood-forecast"] .weatherScreen>.atlasNewsZoom {grid-column:2;grid-row:1;min-height:28px;padding:2px 6px;font-size:calc(12px * var(--ac-scale,1));}
        body[data-game="flood-forecast"] .broadcastBody {padding:7px;gap:8px;}
        body[data-game="flood-forecast"] .breakingUi {padding:5px 8px;}
        body[data-game="flood-forecast"] .forecastQuestion {padding:5px 7px;gap:3px;}
        body[data-game="flood-forecast"] .forecastChoices button {min-height:40px;}
      }
      @media(max-width:520px) {
        body:is([data-game="cosmos-world-news"],[data-game="flood-forecast"]) :is(.cwnBody,.broadcastBody) {
          grid-template-columns:minmax(65px,22%) minmax(0,1fr);gap:6px;padding:6px;
        }
      }
    `;
    document.head.append(css);
    if (game === 'cosmos-world-news') {
      window.atlasRestartNews = () => {
        if (window.parent !== window) parent.postMessage({atlasMsg:'restartGame'}, '*');
        else location.reload();
      };
      installCWNDesk();
    }
    if (game !== 'body-in-crisis') {
      // One delegated listener survives each story redraw. No animation loop.
      document.addEventListener('click', event => {
        const trigger = event.target.closest('[data-atlas-news-zoom]');
        if (!trigger) return;
        const scene = trigger.parentElement.querySelector('svg');
        if (!scene) return;
        let dialog = document.getElementById('atlasNewsImage');
        if (!dialog) {
          dialog = document.createElement('dialog'); dialog.id = 'atlasNewsImage';
          const close = document.createElement('button'); close.textContent = 'Close illustration';
          close.onclick = () => dialog.close(); dialog.append(close); document.body.append(dialog);
        }
        dialog.querySelector('svg')?.remove();
        dialog.prepend(scene.cloneNode(true)); dialog.showModal();
      });
      const decorate = () => {
        const screen = document.querySelector(game === 'cosmos-world-news' ? '.cwnScreen' : '.weatherScreen');
        if (!screen || !screen.querySelector('svg') || screen.querySelector('[data-atlas-news-zoom]')) return;
        const button = document.createElement('button'); button.type = 'button';
        button.className = 'atlasNewsZoom'; button.dataset.atlasNewsZoom = '';
        button.textContent = '⛶ Enlarge evidence'; screen.append(button);
      };
      const main = document.querySelector('main');
      if (main) new MutationObserver(decorate).observe(main,{childList:true,subtree:true});
      decorate();
    }
    function installCWNDesk() {
  if (typeof render !== 'function' || typeof finish !== 'function' ||
      typeof stories === 'undefined') return;
  const checks = {
    'Sydney air alert': ['What did the station actually observe?', 'Fine particles rose while reported emissions stayed steady', 'Emissions definitely doubled', 'All particles came from ozone loss', 'The station measured concentration. An inversion can limit mixing.'],
    'Heatwave risk': ['Which comparison does the model support?', '20% divided by 5% gives four times the likelihood', 'The temperature rose by exactly 75%', 'The event had zero chance without warming', 'The two probabilities describe a model comparison.'],
    'Fish in distress': ['Which observation connects the bloom to low oxygen?', 'Oxygen fell after a bloom in warm, nutrient-rich water', 'The lake had no nutrients', 'Fish supplied all the dissolved oxygen', 'Respiration and decomposition can consume dissolved oxygen.'],
    'A missing mammal': ['What do two unsuccessful surveys establish?', 'The surveys did not detect the species', 'The species is globally extinct', 'Every animal in the woodland was counted', 'Imperfect detection means absence remains uncertain.'],
    'Salt rising': ['Which change followed clearing?', 'Groundwater rose and salt appeared near the surface', 'Trees produced salt from sunlight', 'Groundwater disappeared completely', 'Changes in plant water use can alter recharge and salt movement.'],
    'Same catch, more boats': ['What happened to catch per vessel-day?', 'It fell from 5 to 2.5 tonnes per vessel-day', 'It rose from 20 to 40 tonnes per vessel-day', 'It stayed at 100 tonnes per vessel-day', 'Divide landings by effort. Catchability can also influence the result.'],
    'The canopy promise': ['Which measure describes the outcome for shade?', 'Mapped canopy area declined despite planting', 'The number planted proves canopy increased', 'Sapling purchases measure pedestrian shade directly', 'Activity counts and canopy outcomes measure different things.'],
    'Full silos, empty plates': ['Which constraint is directly described?', 'Some households cannot afford enough food', 'The region has no grain available', 'All households have equal purchasing power', 'Food availability and economic access are different dimensions.'],
    'Cost outside the market': ['Which costs are given per additional unit?', '$20 private cost and $8 uncompensated damage', '$8 private cost and $20 revenue', '$20 total social cost with no damage', 'Add the private marginal cost and external marginal damage.'],
    'A cool morning': ['What evidence does the clip provide?', 'A single cold day', 'A multi-decade global temperature series', 'A complete measurement of global warming', 'Long-term climate statistics are needed to assess a climate trend.'],
    'Changing seawater': ['What happened to the measured pH?', 'It fell from 8.2 to 8.1 and stayed above 7', 'It rose from 8.1 to 8.2', 'It fell below 7', 'A falling pH can indicate acidification while water remains alkaline.'],
    'The dramatic map': ['What complicates the causal interpretation?', 'Hot road surfaces may also affect the leaves', 'The map uses colours', 'The map proves pollution was the sole cause', 'A possible confounder calls for further comparison.'],
    'Rising coastal water': ['Which two changes affect local relative sea level?', 'Ocean rise of 4 mm/year and land subsidence of 3 mm/year', 'Ocean fall of 4 mm/year and land uplift of 3 mm/year', 'A 7 mm/year ocean fall', 'Land subsidence adds to the relative rise.'],
    'Reserve planning': ['What makes one parcel distinctive?', 'It alone contains the rare ecosystem', 'It is necessarily the cheapest parcel', 'Every parcel contains the rare ecosystem', 'Representation depends on which ecosystems are protected.'],
    'Recycling success?': ['How much material was unrecycled?', '50 units initially and 60 units later', '50 units initially and 40 units later', '100 units initially and zero units later', 'Calculate the unrecycled share of each throughput total.']
  };
  const style = document.createElement('style');
  style.textContent = '.evidenceDesk{display:grid;gap:9px;padding:12px;border:1px solid #537b86;border-radius:12px;background:#102535;color:#e4f4f5}.evidenceDesk h2,.evidenceDesk p{margin:0}.evidenceDesk .deskOptions{display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(min(190px,100%),1fr))}.evidenceDesk button{text-align:left;min-height:42px}.evidenceDesk button:focus-visible{outline:3px solid #a6efe0}.evidenceDesk .deskResult{color:#a6efe0}.evidenceDesk .deskResult[data-correct="false"]{color:#ffd0a4}';
  style.textContent += `
    .cwnReport{display:none}
    body[data-game="cosmos-world-news"]:has(>main>.cwnStudio){height:100svh;min-height:0;display:grid;grid-template-rows:auto minmax(0,1fr);overflow:hidden}
    body[data-game="cosmos-world-news"]>main:has(>.cwnStudio){display:grid;grid-template-rows:minmax(0,1fr) auto;align-content:stretch;align-items:stretch;height:100%;min-height:0;gap:8px}
    body[data-game="cosmos-world-news"] .cwnStudio{height:auto;min-height:0;grid-template-rows:auto minmax(0,1fr) auto auto}
    body[data-game="cosmos-world-news"] .cwnBody,body[data-game="cosmos-world-news"] .cwnScreen{min-height:0;min-width:0}
    body[data-game="cosmos-world-news"] .cwnScreen{display:grid;grid-template-rows:auto minmax(0,1fr) auto;align-content:stretch}
    body[data-game="cosmos-world-news"] .cwnScreen>svg{display:block;width:100%;height:100%;min-height:0;max-height:100%;object-fit:contain}
    body[data-game="cosmos-world-news"] .cwnPresenter img{max-height:clamp(44px,15svh,125px);object-fit:contain}
    body[data-game="cosmos-world-news"] .cwnQuestion{min-height:0}
    @media (orientation:landscape) and (min-width:700px) {
      body[data-game="cosmos-world-news"] .cwnBody{display:grid;grid-template-columns:minmax(70px,17%) minmax(0,38%) minmax(0,1fr);align-items:center}
      body[data-game="cosmos-world-news"] .cwnScreen{height:100%}
      .cwnReport{display:grid;gap:clamp(4px,1.1vmin,10px);align-content:center;min-width:0}
      .cwnReport h1,.cwnReport p{margin:0;overflow-wrap:anywhere}
      .cwnReport h1{font-size:calc(clamp(17px,2.6vmin,27px) * var(--ac-scale,1));line-height:1.12}
      .cwnReport p:not(.caption){line-height:1.35}
      .cwnQuestion>.cwnStoryMeta{display:none}
      .cwnQuestion .evidenceDesk{gap:5px;padding:8px}
      .cwnQuestion .deskOptions{grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}
    }
    @media (max-height:600px) and (min-width:700px) and (orientation:landscape) {
      body[data-game="cosmos-world-news"]{font-size:calc(clamp(12px,2.35svh,15px) * var(--ac-scale,1))}
      body[data-game="cosmos-world-news"]>main:has(>.cwnStudio){gap:4px;padding:5px 8px}
      body[data-game="cosmos-world-news"] .cwnBody{padding:5px 8px;gap:8px}
      body[data-game="cosmos-world-news"] .cwnQuestion{padding:6px 8px;gap:4px}
      body[data-game="cosmos-world-news"] :is(.cwnMast,.cwnLower,.cwnBulletin){padding:4px 8px}
      body[data-game="cosmos-world-news"] :is(.evidenceDesk button,.cwnQuestion button,.atlasNewsZoom){min-height:30px;padding:4px 7px}
      body[data-game="cosmos-world-news"] .evidenceDesk h2{font-size:calc(clamp(14px,2.8svh,19px) * var(--ac-scale,1))}
    }
    @media (max-width:599px), (max-height:420px) {
      body[data-game="cosmos-world-news"]:has(>main>.cwnStudio){height:auto;min-height:100svh;display:block;overflow-y:auto}
      body[data-game="cosmos-world-news"]>main:has(>.cwnStudio){height:auto;display:grid;grid-template-rows:auto auto}
      body[data-game="cosmos-world-news"] .cwnScreen>svg{height:120px}
    }
  `;
  document.head.append(style);
  const renderBase = render, finishBase = finish;
  let checkedRound = -1, checked = 0, attempted = 0;
  const planets = {
    'Sydney air alert':'Atmos', 'Heatwave risk':'Thermos', 'Fish in distress':'Hydra',
    'A missing mammal':'Bios', 'Salt rising':'Terra', 'Same catch, more boats':'Hydra',
    'The canopy promise':'Anthropia', 'Full silos, empty plates':'Harvest',
    'Cost outside the market':'Utopia', 'A cool morning':'Thermos', 'Changing seawater':'Hydra',
    'The dramatic map':'Anthropia', 'Rising coastal water':'Hydra',
    'Reserve planning':'Extinction', 'Recycling success?':'Anthropia'
  };
  Object.assign(checks,window.AtlasNewsContent?.checks||{});
  Object.assign(planets,window.AtlasNewsContent?.planets||{});
  render = function(ok) {
    renderBase(ok);
    const q = stories[round], studio = document.querySelector('.cwnStudio');
    const panel = document.querySelector('.cwnQuestion');
    if (studio && panel && q) {
      const planet = planets[q[1]] || 'Cosmos';
      const title = q[1] === 'Sydney air alert' ? 'Air quality alert' : q[1];
      const mast = studio.querySelector('.cwnMast span');
      if (mast) mast.textContent = 'LIVE FROM ' + planet.toUpperCase() + ' · ' + q[0];
      const name = studio.querySelector('.cwnName small');
      if (name) name.textContent = planet + ' correspondent';
      const [caption, heading, scenario] = panel.children;
      if (caption && heading && scenario) {
        caption.textContent = planet + ' · ' + q[0];
        heading.textContent = title;
        scenario.textContent = q[2];
        const report = document.createElement('section');
        report.className = 'cwnReport';
        report.append(caption.cloneNode(true), heading.cloneNode(true), scenario.cloneNode(true));
        studio.querySelector('.cwnBody')?.append(report);
        for (const el of [caption, heading, scenario]) el.classList.add('cwnStoryMeta');
        const screenTitle = studio.querySelector('.cwnScreen .kicker');
        if (screenTitle) screenTitle.textContent = title;
      }
    }
    if (answered || finished) return;
    const item = checks[q?.[1]];
    const choices = document.querySelector('.cwnQuestion .choices');
    if (!item || !choices) return; // An unfamiliar future story keeps its original route.
    choices.hidden = true;
    choices.style.display = 'none';
    const desk = document.createElement('section'); desk.className = 'evidenceDesk';
    const tag = document.createElement('small'); tag.textContent = 'EDITORIAL EVIDENCE DESK · ' + checked + '/' + attempted + ' checks correct';
    const question = document.createElement('h2'); question.textContent = item[0];
    const options = document.createElement('div'); options.className = 'deskOptions';
    const status = document.createElement('p'); status.className = 'deskResult'; status.setAttribute('role','status');
    desk.append(tag, question, options, status);
    choices.before(desk);
    for (const [text, index] of shuffle(item.slice(1,4).map((text,i)=>[text,i]))) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = text;
      button.onclick = () => {
        if (checkedRound === round) return;
        checkedRound = round; attempted++; const correct = index === 0; if (correct) checked++;
        status.dataset.correct = String(correct);
        status.textContent = (correct ? 'Evidence confirmed. ' : 'Review the source. ') + item[4] +
          ' Now choose the broadcast caption.';
        options.remove(); tag.textContent = 'EDITORIAL EVIDENCE DESK · ' + checked + '/' + attempted + ' checks correct';
        choices.hidden = false; choices.style.display = '';
        choices.querySelector('button')?.focus({preventScroll:true});
      };
      options.append(button);
    }
  };
  // The first story is rendered before the shared adapter is installed.
  if (document.querySelector('.cwnStudio') && !answered && !finished) render();
  finish = function(...args) {
    const wasFinished = finished;
    finishBase(...args);
    if (!wasFinished) {
      const summary = document.createElement('p');
      summary.textContent = 'Evidence desk · ' + checked + ' of ' + attempted + ' source checks correct. Viewer trust is based on broadcast decisions.';
      document.querySelector('.arcadeDebrief')?.append(summary);
    }
  };
}
  }
  root.AtlasNewsroom = Object.freeze({install});
  if (document.body?.dataset.game) install();
})(window);
