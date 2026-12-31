/* Core/HostExperienceAndBreaks.js - consolidated host-only Experience, Help, Observatory & Break module (exact original execution order preserved) */

;/* Atlas 3.8.5. Shared navigation, onboarding, Help and explorer collections. */
(() => {
  const builtin = games.map(([id,title]) => ({
    id:'playUi-'+id, name:title+' · First Flight', why:'Play '+title+' for the first time.',
    icon:'rocket', color:'#96d9e9', shape:games.findIndex(g=>g[0]===id)%3, game:id
  }));
  const validColor = c => /^#[0-9a-f]{6}$/i.test(c||'') ? c : '#bba0ec';
  const events = () => state.prefs.patchEvents ||= {};
  const definitions = () => state.prefs.patchDefinitions ||= {};
  function syncDefinitions() {
    const defs=definitions();
    for(const g of getCustomGamesList()) {
      const name=successNames[g.id]||g.title+' · Complete';
      const id=g.book.systemId+'-clearUi-'+g.id.split(':').pop();
      defs[id]={id,name,why:'Successfully complete '+g.title+'.',icon:'flag',
        color:validColor(g.book.appearance?.primary),shape:2,game:g.id,condition:'complete',
        system:g.book.systemId,edition:null};
    }
    for(const [system,game,name,icon,color] of [
      ['ANAT101','body-in-crisis','Clinical Correspondent','heart','#e991a8'],
      ['ENVR111','cosmos-world-news','Earth News Laureate','leaf','#8fdbab'],
      ['HYDR311','cosmos-weather','Forecast Ace','water','#82ccef'],
      ['ECOL101','cosmos-ecology-news','Ecology Desk Laureate','leaf','#34d399'],
      ['PLAN121','cwn-civic-desk','Civic Desk Laureate','star','#f59e0b']
    ]) {
      const id=system+'-patchUi-perfect';
      defs[id]={id,name:name+' · Perfect',why:'Complete '+game.split('-').join(' ')+' with a perfect score.',
        icon,color,shape:1,game:system+':'+game,condition:'perfect',system,edition:null};
    }
    for(const b of catalog) for(const p of (Array.isArray(b.customPatches)?b.customPatches:[])) {
      if(!p || !/^[a-z0-9][a-z0-9-]{0,60}$/i.test(p.id||'') ||
         !['perfect','complete','event'].includes(p.condition) || typeof p.game!=='string') continue;
      const game=b.systemId+':'+p.game;
      if(!(b.customGames||[]).some(g=>g.id===p.game)) continue;
      const id=b.systemId+'-patchUi-'+p.id+(p.editionSpecific?'-'+b.edition:'');
      const shape=Number.isInteger(Number(p.shape))?(Number(p.shape)%3+3)%3:1;
      const iconSvg=typeof p.iconSvg==='string'&&p.iconSvg.length<=2400?p.iconSvg:'';
      defs[id]={id,name:String(p.name||p.id).slice(0,100),why:String(p.why||'Complete the mission.').slice(0,250),
        icon:Object.hasOwn(constellationSymbols,p.icon)?p.icon:'star',iconSvg,color:validColor(p.color),shape,
        game,condition:p.condition,patchKey:p.id,system:b.systemId,edition:p.editionSpecific?b.edition:null};
    }
    return defs;
  }
  function mark(id) {
    if(events()[id]) return;
    events()[id]=Date.now();
    checkPatches({});
  }
  const successNames={
    'ANAT101:body-in-crisis':'Clinical Correspondent',
    'ANAT101:microcosmos':'Circulation Navigator',
    'ANAT101:skeleton-assembly':'Skeletal Architect',
    'ANAT101:neural-override':'Neural Pathways',
    'ANAT101:dr-cosmos':'Surgical Precision',
    'ENVR111:carbon-corridor':'Carbon Steward',
    'ENVR111:trophic-pulse':'Trophic Balancer',
    'ENVR111:greenwash-detector':'Greenwash Auditor',
    'ENVR111:offset-syndicate':'Offset Analyst',
    'ENVR111:cosmos-world-news':'Earth News Correspondent',
    'HYDR311:catchment-commander':'Catchment Commander',
    'HYDR311:basin-run':'Basin Navigator',
    'HYDR311:coastal-commander':'Coastal Steward',
    'HYDR311:cosmos-weather':'Weather Correspondent',
    'HYDR311:dig-deep':'Subsurface Explorer',
    'ECOL101:cosmos-ecology-news':'Ecology Desk Correspondent',
    'ECOL101:pollinator-rush':'Pollinator Guardian',
    'ECOL101:canopy-web':'Canopy Connector',
    'ECOL101:field-audit':'Field Auditor',
    'PLAN121:cwn-civic-desk':'Civic News Correspondent',
    'PLAN121:da-desk-audit':'DA Assessment Officer',
    'PLAN121:transit-rush':'Transit Corridor Pilot',
    'PLAN121:cosmos-town-planner':'Chief Town Planner',
    'ATLAS101:flight-news':'Flight Desk Correspondent',
    'ATLAS101:orbit-navigator':'Constellation Builder',
    'ATLAS101:fragment-run':'Fragment Pilot',
  };
  const secretPatches=[
    {id:'booped-the-snoot',name:'Booped the Snoot',why:'Boop Cosmos four times inside an expedition.',icon:'nose',color:'#f2a5c7',shape:1,secret:true},
    {id:'secret-great-tabby',name:'The Great Tabby',why:'Trace The Great Tabby in the seven-tap sky.',icon:'tabby',color:'#fedc94',shape:1,secret:true},
    {id:'secret-purrora-australis',name:'Purrora Australis',why:'Witness Purrora Australis in the thirteen-tap sky.',icon:'aurora',color:'#7ee8c9',shape:2,secret:true}
  ];
  const achievementBase=renderAchievementCard;
  renderAchievementCard=function() {
    const a=achievementBase(),e=events(),tutorial=knowledgeBooks9().filter(b=>b.systemId==='ATLAS101');
    const complete=tutorial.some(b=>earned(b).length>=b.total) || !!e.tutorial;
    if(complete)e.tutorial= e.tutorial||Date.now();
    return [...a,...builtin.map(p=>({...p,ok:!!e[p.id]})),
      {id:'tutorial-patch',name:'Cosmos Cadet',why:'Complete either edition of the Cosmos Flight School tutorial.',icon:'flag',color:'#f2c37d',shape:0,ok:complete},
      ...Object.values(syncDefinitions()).filter(p=>p&&typeof p.id==='string').map(p=>({...p,ok:!!e[p.id]})),
      ...secretPatches.filter(p=>!!e[p.id]).map(p=>({...p,ok:true}))];
  };
  const recordResultBase=recordResult;
  recordResult=function(game,...args) {
    if(builtin.some(p=>p.game===game)) mark('playUi-'+game);
    return recordResultBase(game,...args);
  };
  const recordArcadeBase=recordArcade;
  recordArcade=function(game,...args) {
    if(builtin.some(p=>p.game===game)) mark('playUi-'+game);
    return recordArcadeBase(game,...args);
  };
  // A trusted, current exclusive session reports its completed score through the host.
  window.addEventListener('message',e=>{
    const d=e.data,s=customSession;
    const canonGame=g=>typeof canonicalSystemId==='function'&&g&&g.includes(':')?canonicalSystemId(g.split(':')[0])+':'+g.split(':').slice(1).join(':'):g;
    if(s && e.source===s.f.contentWindow && d?.atlasMsg==='patchEvent' && typeof d.patchId==='string') {
      for(const p of Object.values(syncDefinitions())) {
        if(p.condition==='event' && (p.game===s.g.id||canonGame(p.game)===canonGame(s.g.id)) &&
           (p.patchKey===d.patchId || p.id===d.patchId) && (!p.edition || p.edition===s.g.book.edition)) {
          mark(p.id);
        }
      }
      return;
    }
    if(!s || e.source!==s.f.contentWindow || d?.atlasMsg!=='report' ||
       !Number.isInteger(d.correct)||!Number.isInteger(d.total)||d.won!==true||d.total<=0||d.total>10000||
       d.correct<0||d.correct>d.total) return;
    for(const p of Object.values(syncDefinitions())) if((p.game===s.g.id||canonGame(p.game)===canonGame(s.g.id)) &&
      (!p.edition || p.edition===s.g.book.edition) &&
      (p.condition==='complete' || (p.condition==='perfect' && d.correct===d.total))) mark(p.id);
  });
  const acceptBase=accept;
  accept=function(s) {
    const result=acceptBase(s);
    if(result && s?.id?.startsWith('ATLAS101:') && earned(knowledgeBooks9().find(b=>b.id===s.id)||{id:s.id,pages:[]}).length>=(knowledgeBooks9().find(b=>b.id===s.id)?.total||Infinity)) {
      if(!events().tutorial) { events().tutorial=Date.now(); checkPatches({}); }
    }
    return result;
  };
  // Shared section warp, using the Arcade's neon palette in either direction.
  const navBase=navigate;
  let sectionWarp=null;
  navigate=function(v) {
    if(v==='break')v='hub';
    window.cancelSectionWarp=()=>{
      if(!sectionWarp)return;
      clearTimeout(sectionWarp.changeTimer);clearTimeout(sectionWarp.finishTimer);
      sectionWarp.element.remove();sectionWarp=null;
    };
    if(sectionWarp) {
      if(sectionWarp.target===v)return;
      window.cancelSectionWarp();
    }
    window.cancelActiveWarp?.();
    if(view!=='arcade' && v!=='arcade')return navBase(v);
    if(v===view || !['hub','home','repo','arcade','graph','obs','settings'].includes(v))return;
    if(sectionWarp)return;
    stopSpeech();
    const change=()=>{view=v;render();window.scrollTo(0,0)};
    if(!state.prefs.motion||!state.prefs.travelMotion||state.prefs.calm||
       state.prefs.gameTransitions!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches||
       state.prefs.gameTransitions==='off'||state.prefs.gameTransitions==='reduced') {change();return}
    const e=document.createElement('div');e.className='warpUi warpNeon';e.setAttribute('aria-hidden','true');
    e.innerHTML=Array.from({length:75},(_,i)=>`<i style="--a:${i*137.508}deg;--r:${10+i%8*6}vmin;--delay:${(i%7)*-45}ms;--neon:${['#ff68ca','#b977ff','#69bfff'][i%3]}"></i>`).join('');
    document.body.append(e);
    const task={element:e,target:v,changeTimer:0,finishTimer:0};sectionWarp=task;
    task.changeTimer=setTimeout(change,330);
    task.finishTimer=setTimeout(()=>{e.remove();if(sectionWarp===task)sectionWarp=null},820);
  };
  function showDialog(title,html,cls='') {
    const old=document.activeElement,d=document.createElement('dialog');
    d.className='experienceDialog '+cls;
    d.innerHTML=`<div class="experienceHead"><h2>${esc(title)}</h2><button type="button" data-close aria-label="Close">✕</button></div>${html}`;
    d.addEventListener('keydown',e=>{if(e.key==='Escape')e.stopPropagation()});
    document.body.append(d);d.querySelector('[data-close]').onclick=()=>d.close();
    d.addEventListener('close',()=>{d.remove();if(old?.isConnected)old.focus()},{once:true});
    window.AtlasButtons?.refresh(d);d.showModal();return d;
  }
  function openArcadePoolDialog(isFirstTime=false) {
    const cfg=typeof getArcadePoolConfig==='function'?getArcadePoolConfig():{configured:false,generalEnabled:true,topics:['Space','Animals','Earth','Random things'],expeditionsEnabled:true,selectedSystems:[],scope:'auto',milestoneSeen:false};
    const allTopics=['Space','Animals','Earth','Random things'];
    const sysEntries=knowledgeSystems9().filter(([id])=>!sameSystemId(id,'ATLAS101'));
    const selTopics=new Set(cfg.topics);
    const selSystems=new Set(cfg.selectedSystems);
    let genOn=cfg.generalEnabled,expOn=cfg.expeditionsEnabled,scopeVal=cfg.scope||'auto';
    const d=showDialog(isFirstTime?'Welcome to Cosmos Arcade':'Choose question sources',`
      <div class="arcadePoolDialog">
        <div class="arcadePoolPresenter">
          ${img('happy','small')}
          <div>
            ${isFirstTime?'<span class="poolBadge">First-Time Setup</span>':''}
            <p>${isFirstTime?'Choose what knowledge powers your universal Arcade games. You can mix General Knowledge with your own expeditions anytime.':'Choose which topics and expeditions power your universal Arcade games.'}</p>
          </div>
        </div>
        <div class="arcadePoolCard">
          <label class="arcadePoolToggleRow">
            <span><strong>General Knowledge</strong><small>Fun built-in trivia ready offline</small></span>
            <input type="checkbox" class="ac-toggle" id="poolGenToggle" ${genOn?'checked':''}>
          </label>
          <div class="poolChipRow" id="poolTopicChips">
            ${allTopics.map(t=>`<button type="button" class="poolChip" data-topic="${esc(t)}" aria-pressed="${selTopics.has(t)}">${esc(t)}</button>`).join('')}
          </div>
        </div>
        <div class="arcadePoolCard">
          <label class="arcadePoolToggleRow">
            <span><strong>Your Expeditions</strong><small>Questions drawn from your installed solar systems</small></span>
            <input type="checkbox" class="ac-toggle" id="poolExpToggle" ${expOn?'checked':''}>
          </label>
          <div class="poolChipRow" id="poolSysChips">
            ${sysEntries.length?sysEntries.map(([id,bs])=>{
              const c=bs.reduce((n,b)=>n+earned(b).length,0),tot=bs.reduce((n,b)=>n+b.total,0);
              const activeChip=selSystems.size===0||selSystems.has(id);
              return `<button type="button" class="poolChip" data-sysid="${esc(id)}" aria-pressed="${activeChip}">${esc(bs[0].systemName)} <small>${c}/${tot}</small></button>`;
            }).join(''):'<small class="muted">No expeditions installed yet. Visit Supply Station to add one.</small>'}
          </div>
          <label class="poolScopeRow">
            <span><strong>Knowledge scope</strong><small>How expedition questions are selected</small></span>
            <select class="ac-select" id="poolScopeSelect">
              <option value="auto" ${scopeVal==='auto'?'selected':''}>Collected + preview supplement</option>
              <option value="earned" ${scopeVal==='earned'?'selected':''}>Collected knowledge only</option>
              <option value="all" ${scopeVal==='all'?'selected':''}>All installed knowledge</option>
            </select>
          </label>
        </div>
        <p class="poolError muted" id="poolErr" hidden>Enable at least one knowledge source to continue.</p>
        <div class="arcadePoolActions">
          <button type="button" class="primary ac-btn ac-btn--primary" data-ac-role="primary" id="poolSaveBtn">${isFirstTime?'Save and enter Arcade':'Save question sources'}</button>
        </div>
      </div>`,'poolDialog');
    window.AtlasButtons?.refresh(d);
    const genChk=d.querySelector('#poolGenToggle'),expChk=d.querySelector('#poolExpToggle'),scopeSel=d.querySelector('#poolScopeSelect'),err=d.querySelector('#poolErr');
    const syncDisabled=()=>{
      d.querySelector('#poolTopicChips').classList.toggle('is-dim',!genChk.checked);
      d.querySelector('#poolSysChips').classList.toggle('is-dim',!expChk.checked);
      scopeSel.disabled=!expChk.checked;
    };
    syncDisabled();
    genChk.onchange=syncDisabled;expChk.onchange=syncDisabled;
    d.querySelectorAll('[data-topic]').forEach(btn=>{
      btn.onclick=()=>{
        const t=btn.dataset.topic;
        if(selTopics.has(t)){if(selTopics.size>1)selTopics.delete(t)}else selTopics.add(t);
        btn.setAttribute('aria-pressed',String(selTopics.has(t)));
      };
    });
    const sysBtns=[...d.querySelectorAll('[data-sysid]')];
    sysBtns.forEach(btn=>{
      btn.onclick=()=>{
        const next=btn.getAttribute('aria-pressed')!=='true';
        btn.setAttribute('aria-pressed',String(next));
      };
    });
    d.querySelector('#poolSaveBtn').onclick=()=>{
      const gOn=genChk.checked,eOn=expChk.checked;
      if(!gOn&&!eOn){err.hidden=false;return}
      const pickedSys=sysBtns.filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.sysid);
      const allSelected=pickedSys.length===sysBtns.length;
      state.prefs.arcadePool={
        configured:true,
        generalEnabled:gOn,
        topics:[...selTopics],
        expeditionsEnabled:eOn,
        selectedSystems:allSelected?[]:pickedSys,
        scope:scopeSel.value,
        milestoneSeen:!!cfg.milestoneSeen
      };
      poolMode=scopeSel.value;
      selectedSystem=(pickedSys.length===1)?pickedSys[0]:'all';
      save();
      d.close();
      if(view==='arcade')updatePoolSummary();
    };
  }
  function updatePoolSummary() {
    const bar=document.querySelector('#arcadePoolBar');if(!bar)return;
    const cfg=typeof getArcadePoolConfig==='function'?getArcadePoolConfig():null;
    const realExps=knowledgeSystems9().filter(([id])=>!sameSystemId(id,'ATLAS101'));
    const activeExps=cfg?.expeditionsEnabled
      ?(cfg.selectedSystems.length
          ?realExps.filter(([id])=>cfg.selectedSystems.some(s=>sameSystemId(s,id)))
          :realExps)
      :[];
    const sources=[];
    if(cfg?.generalEnabled)sources.push('General Knowledge');
    for(const [,bs] of activeExps)sources.push(bs[0]?.systemName||bs[0]?.systemId||'Expedition');
    const summaryEl=bar.querySelector('.arcadePoolSummary');
    const dotEl=bar.querySelector('.arcadePoolDot');
    const btnEl=bar.querySelector('#arcadePoolBtn');
    const scopedExp=(typeof sharedScope!=='undefined'&&sharedScope?.kind==='arcade')?catalog.find(b=>b.id===sharedScope.bookId):null;
    if(scopedExp){
      const expLabel=(canonicalSystemId(scopedExp.systemId)+' · '+(scopedExp.systemName||'')).replace(/ · $/,'');
      if(summaryEl){summaryEl.textContent=expLabel;summaryEl.title='Scoped to '+expLabel;}
      if(dotEl)dotEl.classList.remove('is-empty');
      if(btnEl)btnEl.hidden=true;
      return;
    }
    if(btnEl)btnEl.hidden=false;
    if(summaryEl){
      if(sources.length===0){summaryEl.textContent='None active';summaryEl.title='No question sources active';}
      else if(sources.length===1){summaryEl.textContent=sources[0];summaryEl.title=sources[0];}
      else{summaryEl.textContent=sources.length+' active';summaryEl.title=sources.join(', ');}
    }
    if(dotEl)dotEl.classList.toggle('is-empty',sources.length===0);
  }
  function checkArcadeMilestone() {
    const cfg=typeof getArcadePoolConfig==='function'?getArcadePoolConfig():null;
    if(!cfg||!cfg.configured||cfg.milestoneSeen||!cfg.generalEnabled)return;
    const realFrags=allFragments().filter(f=>f.b.systemId!=='ATLAS101').length;
    if(realFrags<8)return;
    state.prefs.arcadePool={...cfg,milestoneSeen:true};
    save();
    const d=showDialog('Cosmos check-in',`
      <div class="arcadePoolDialog">
        <div class="arcadePoolPresenter">
          ${img('happy','small')}
          <div>
            <p>You have collected <strong>${realFrags} fragments</strong> across your expeditions! Would you like to focus Arcade games on your own expeditions now, or keep General Knowledge mixed in?</p>
          </div>
        </div>
        <div class="arcadePoolActions">
          <button type="button" class="primary ac-btn ac-btn--primary" data-ac-role="primary" id="msFocusExp">Focus on my expeditions</button>
          <button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" id="msKeepBoth">Keep both</button>
          <button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" id="msCustom">Customise sources</button>
        </div>
      </div>`,'poolDialog');
    window.AtlasButtons?.refresh(d);
    d.querySelector('#msFocusExp').onclick=()=>{
      state.prefs.arcadePool={...getArcadePoolConfig(),generalEnabled:false,expeditionsEnabled:true,milestoneSeen:true};
      save();d.close();updatePoolSummary();
    };
    d.querySelector('#msKeepBoth').onclick=()=>d.close();
    d.querySelector('#msCustom').onclick=()=>{d.close();openArcadePoolDialog(false)};
  }
  function compactArcade() {
    const k=document.querySelector('#content .arcadeKnowledge');if(!k||document.querySelector('#arcadePoolBar'))return;
    const bar=document.createElement('div');bar.id='arcadePoolBar';bar.className='arcadePoolBar';
    bar.innerHTML='<div class="arcadePoolInfo"><span class="arcadePoolDot" aria-hidden="true"></span><span class="arcadePoolLabel">Question sources</span><span class="arcadePoolSep" aria-hidden="true">·</span><span class="arcadePoolSummary">General Knowledge</span></div><button type="button" id="arcadePoolBtn" class="arcadePoolBtn">Customise <span aria-hidden="true">›</span></button>';
    const marquee=document.querySelector('#content .arcadeMarquee');
    if(marquee)marquee.append(bar);else k.before(bar);k.hidden=true;k.classList.add('poolParked');
    bar.querySelector('#arcadePoolBtn').onclick=()=>openArcadePoolDialog(false);
    updatePoolSummary();
    document.querySelectorAll('#content [data-studyDeck]').forEach(b=>b.remove());
    document.querySelectorAll('#content .arcadeIntroPanel').forEach(b=>b.remove());
    for(const section of document.querySelectorAll('#content .customArcade, #content .exclusiveDeck')) {
      const g=getCustomGamesList().find(g=>section.querySelector(`[data-custom="${g.id}"]`));
      if(g) {section.style.setProperty('--expPrimary',validColor(g.book.appearance?.primary));
        section.style.setProperty('--expSecondary',validColor(g.book.appearance?.secondary));section.classList.add('expPalette')}
    }
    const cfg=typeof getArcadePoolConfig==='function'?getArcadePoolConfig():null;
    if(typeof sharedScope!=='undefined'&&sharedScope?.kind==='arcade')return;
    if(cfg&&!cfg.configured&&!document.querySelector('dialog.poolDialog')){
      requestAnimationFrame(()=>{if(view==='arcade'&&!document.querySelector('dialog[open]'))openArcadePoolDialog(true)});
    }else{
      requestAnimationFrame(()=>{if(view==='arcade'&&!document.querySelector('dialog[open]'))checkArcadeMilestone()});
    }
  }
  const renderBase=render;
  render=function(...args) {
    renderBase(...args);
    if(view==='arcade')compactArcade();
    if(view==='home') {
      const h=document.querySelector('#content .expeditionPageTitle');
      if(h&&!document.querySelector('#supplyButton')) {
        const b=document.createElement('button');b.id='supplyButton';b.textContent='◇ Supply Station';
        b.onclick=()=>supplyUi();h.append(b);
      }
    }
  };
  // Record first play on an actual interactive game action, including zero-score games.
  for(const type of ['pointerdown','keydown','click']) document.addEventListener(type,e=>{
    if(!document.body.classList.contains('playingUi') || !$('modal')?.contains(e.target))return;
    if(type==='keydown'&&['Tab','Escape','Shift','Control','Alt','Meta'].includes(e.key))return;
    if(!e.target.closest('button,canvas,input,select,[tabindex]'))return;
    if(e.target.closest('#closeModal,.dialoghead,#briefStart3,#arcadeBack,.fullscreenUi'))return;
    const id=$('modal').querySelector('.dialog')?.dataset.playUi;
    if(id&&builtin.some(p=>p.game===id))mark('playUi-'+id);
  },true);
  const gameShellBase=gameShell;
  gameShell=function(title,...args) {
    const r=gameShellBase(title,...args),id={'Comet Break':'ball','Nova Run':'nova'}[title];
    if(id)$('modal').querySelector('.dialog').dataset.playUi=id;
    return r;
  };
  const shellBase=shellUi;
  shellUi=function(id,...args) {
    const r=shellBase(id,...args);
    $('modal').querySelector('.dialog').dataset.playUi=id;
    return r;
  };
  function patchDetail(id) {
    const p=renderAchievementCard().find(a=>a.id===id);if(!p)return;
    showDialog(p.name,`<div class="patchDetail">${insignia(p)}<p>${esc(p.why)}</p><small>${p.ok?'Earned':'Locked'}</small></div>`);
  }
  function renderPatchCollectionView() {
    const all=renderAchievementCard(),d=showDialog('Mission patch collection',
      `<div class="collectionFilters"><label>Status <select class="ac-select" id="patchStatus"><option value="all">All patches</option><option value="earned">Earned</option><option value="locked">Locked</option></select></label><label>Collection <select class="ac-select" id="patchSystem"><option value="all">All collections</option><option value="arcade">Arcade</option><option value="tutorial">Tutorial</option>${knowledgeSystems9().map(([id,bs])=>`<option value="${esc(id)}">${esc(bs[0].systemName)}</option>`).join('')}</select></label></div><div id="patchList" class="patchGrid"></div>`);
    const draw=()=>{
      const s=d.querySelector('#patchStatus').value,c=d.querySelector('#patchSystem').value;
      const list=all.filter(p=>(s==='all'||(s==='earned')===!!p.ok)&&
        (c==='all'||(c==='arcade'&&p.id.startsWith('playUi-'))||
          (c==='tutorial'&&p.id==='tutorial-patch')||p.system===c||p.id.startsWith(c+'-')));
      const box=d.querySelector('#patchList');
      box.innerHTML=list.length?list.map(p=>`<button class="patchTile ${p.ok?'':'lockedUi'}" data-patch="${esc(p.id)}">${insignia(p)}<strong>${esc(p.name)}</strong><small class="patchWhy">${esc(p.why)}</small><small>${p.ok?'Earned':'Locked'}</small></button>`).join(''):'<p class="muted">No patches match this filter yet.</p>';
    };
    d.querySelectorAll('select').forEach(s=>s.onchange=draw);
    d.addEventListener('click',e=>{const b=e.target.closest('[data-patch]');if(b){d.close();patchDetail(b.dataset.patch)}});draw();
  }
  function obsO1Color(book) {
    const map = {
      ANAT101: ['#1fb56f', '#4ade98'],
      ASTR101: ['#5358be', '#8681d0'],
      DINO101: ['#2a7448', '#5bbf87'],
      ECOL101: ['#34d399', '#6ee7b7'],
      ENVR111: ['#a5e7c3', '#c3f3d9'],
      GEO101:  ['#25a3b2', '#67d4e0'],
      HYDR311: ['#72cddd', '#9be3ef'],
      INFR237: ['#d97136', '#e3a36c'],
      MEDI101: ['#7a2e6e', '#d692af'],
      PLAN121: ['#f59e0b', '#fbbf24'],
      ATLAS101:['#b54cff', '#e2a6ff']
    };
    const key = String(book?.id || book?.code || book?.systemId || '').toUpperCase().split(/[-_\s]/)[0];
    if (map[key]) return map[key];
    const base = validColor(book?.appearance?.primary || systemColor(book) || '#8eeae4');
    return [base, base];
  }
  observatory=function() {
    const fs=allFragments(),books=knowledgeBooks9(),rank=getExplorerRank(fs.length),all=renderAchievementCard();
    const byId=new Map(all.map(p=>[p.id,p])),earnedIds=state.prefs.earnedPatches||[];
    const recent=[...earnedIds].reverse().map(id=>byId.get(id)).filter(p=>p?.ok).slice(0,3);
    const earnedCount=all.filter(p=>p.ok).length;
    const correct=records.reduce((n,r)=>n+r.correct,0),total=records.reduce((n,r)=>n+r.total,0);
    const activeDaySet=new Set([...log.map(l=>currentActivityDay(l.time)),...records.map(r=>currentActivityDay(r.time))]);
    let streak=0;
    for(let i=0;i<366;i++){const d=new Date();d.setDate(d.getDate()-i);if(activeDaySet.has(d.toDateString()))streak++;else if(i>0)break}
    const gameNames=Object.fromEntries((typeof games!=='undefined'?games:[]).map(g=>[g[0],g[1]]));
    const scoreMap={...(state.arcadeScores||{})};
    for(const b of books)for(const [k,v] of Object.entries(snap(b).arcadeScores||{}))scoreMap[k]=Math.max(Number(v)||0,Number(scoreMap[k])||0);
    const scoreEntries=Object.entries(scoreMap).filter(([,v])=>Number(v)>0).sort((a,b)=>b[1]-a[1]);
    const bestEntry=scoreEntries[0];
    const bestLabel=bestEntry?`${bestEntry[1]} (${gameNames[bestEntry[0]]||bestEntry[0]})`:'No score yet';
    const favBook=[...books].filter(b=>(snap(b).seconds||0)>0).sort((a,b)=>(snap(b).seconds||0)-(snap(a).seconds||0))[0];
    const rankPct=rank.next?Math.min(100,Math.max(0,Math.round(100*(fs.length-rank.start)/Math.max(1,rank.next[0]-rank.start)))):100;
    const toGo=rank.next?Math.max(0,rank.next[0]-fs.length):0;
    const metrics=[
      ['Time exploring',fmt(totalSeconds()),'#8eeae4'],
      ['Fragments',String(fs.length),'#b996ff'],
      ['Solar systems',String(new Set(fs.map(f=>f.b.systemId)).size),'#67d4e0'],
      ['Arcade accuracy',total?Math.round(100*correct/total)+'%':'Not measured','#fbbf24']
    ];
    const recentHTML=earnedCount>=1?`<section class="obsPanel obsPatchesPanel o1GlassPanel">
      <div class="experienceHead"><div><div class="kicker">Mission collection</div><h3>Recent patches</h3></div><div class="row"><span class="obsCountPill">${earnedCount} of ${all.length} earned</span><button class="ac-btn ac-btn--compact" data-ac-role="compact" data-renderPatchCollectionView>View collection</button></div></div>
      <div class="obsPatchShowcase">
        ${recent[0]?`<button type="button" class="obsPatchHero" data-patch="${esc(recent[0].id)}">
          <span class="obsPatchBadgeWrap">${insignia(recent[0])}</span>
          <span class="obsPatchHeroMeta"><span class="obsLatestTag">Latest patch</span><strong>${esc(recent[0].name)}</strong><small>${esc(recent[0].why)}</small></span>
        </button>`:''}
        ${recent.length>1?`<div class="obsPatchSubRow">${recent.slice(1).map(p=>`<button type="button" class="obsPatchMini" data-patch="${esc(p.id)}">${insignia(p)}<span><strong>${esc(p.name)}</strong><small>${esc(p.why)}</small></span></button>`).join('')}</div>`:''}
      </div>
    </section>`:'';
    const activityHTML=activeDaySet.size>=5?`<section class="obsPanel o1GlassPanel"><h3>Expedition activity</h3><div class="heat" role="list" aria-label="Daily activity">${Array.from({length:activityDays()},(_,i)=>{
      const d=new Date();d.setDate(d.getDate()-activityDays()+1+i);
      const c=log.filter(l=>currentActivityDay(l.time)===d.toDateString()).length+records.filter(r=>currentActivityDay(r.time)===d.toDateString()).length;
      return `<i role="listitem" title="${esc(d.toDateString())}: ${c} events" style="background:${['rgba(38,52,86,0.72)','#2d5574','#3d8794','#74c5b0','#b7f0ca'][Math.min(4,c)]}"></i>`
    }).join('')}</div></section>`:'';
    const worldsCount=new Set(fs.map(f=>f.b.systemId+'|'+f.planet?.name)).size;
    const connCount=graphData('universe','earned').edges.length;
    const termsCount=uniq(fs.flatMap(f=>f.p.newTerms?.length?f.p.newTerms.map(x=>x[0]):[f.p.term]).filter(Boolean)).length;
    const completedExp=books.filter(b=>earned(b).length>=b.total).length;
    const masteredCount=Object.values(reviews).filter(r=>r.correct>=3&&r.correct/r.total>=.8).length;
    const breaksCount=books.reduce((n,b)=>n+(snap(b).breaks?.length||0),0);
    const sysCardsHTML=systems().map(([id,bs])=>{
      const n=bs.reduce((a,b)=>a+earned(b).length,0),t=bs.reduce((a,b)=>a+b.total,0),pct=t?Math.round(100*n/t):0;
      const sec=bs.reduce((a,b)=>a+(snap(b).seconds||0),0);
      const [c,e]=obsO1Color(bs[0]);
      return `<article class="obsSysCard o1SysCard" style="--systemUi:${c};--c:${c};--e:${e}">
        <div class="obsSysHead o1SysHead"><strong>${esc(bs[0].systemName)}</strong><span class="obsSysPct o1SysPct">${pct}%</span></div>
        <div class="o1BarTrack"><div class="o1BarFill" style="width:${pct}%;--c:${c};--e:${e}"></div></div>
        <div class="o1SysFoot"><span>${n}/${t} fragment${t===1?'':'s'}</span><span>${fmt(sec)}</span></div>
      </article>`;
    }).join('');
    return `<section class="obsUi obsO1">
      <header class="o1Header">
        <div class="o1Brand">
          <img class="o1BrandIcon" src="Assets/Shared/Navigator/observatory.webp" alt="">
          <div>
            <div class="o1Kicker">Atlas Cosmosis &middot; The Observatory</div>
            <h1 class="o1Title">Observatory</h1>
          </div>
        </div>
        <span class="o1RankChip">✦ ${esc(rank.name)} &middot; ${fs.length} fragment${fs.length===1?'':'s'}</span>
      </header>
      <section class="obsHero o1Passport">
        <div class="o1PassMain">
          <div class="o1PassTop">
            <h2>${esc(rank.name)}</h2>
            <small>${fs.length} fragment${fs.length===1?'':'s'} recovered</small>
          </div>
          <div class="o1BarTrack"><div class="o1BarFill" style="width:${rankPct}%;--c:#8eeae4;--e:#b996ff"></div></div>
          <div class="o1PassNext">${rank.next?`Next rank: ${esc(rank.next[1])} at ${rank.next[0]} fragment${rank.next[0]===1?'':'s'} (${toGo} to go)`:'Highest explorer rank reached'}</div>
        </div>
        <button type="button" class="o1PassStub" data-renderPatchCollectionView title="View mission patches">
          <span>EXPLORER RANK</span>
          <strong>${rankPct}%</strong>
          <small>${earnedCount} patch${earnedCount===1?'':'es'} earned</small>
        </button>
      </section>
      <div class="obsMetrics obsMetricsGrid o1Metrics">
        ${metrics.map(([n,v,acc])=>`<div class="obsMetricTile o1Tile" style="--acc:${acc};--tile-accent:${acc}"><strong class="obsMetricVal">${esc(v)}</strong><small>${esc(n)}</small></div>`).join('')}
      </div>
      <div class="o1SecTitle">Solar system progress</div>
      <section class="systemsUi obsSystemsGrid o1SysGrid">${sysCardsHTML}</section>
      ${recentHTML}
      ${activityHTML}
      <details class="obsPanel obsStatsDetails o1Details">
        <summary class="o1DetailsSummary">
          <span class="o1DetailsLeft">&#9656; Detailed statistics &amp; Arcade high scores</span>
          <span class="o1DetailsRight">Worlds &middot; Streak &middot; Patches</span>
        </summary>
        <div class="o1DetailsBody">
          <div class="obsHighlightsGrid">
            <div class="obsHighlight"><small>Worlds discovered</small><strong>${worldsCount}</strong></div>
            <div class="obsHighlight"><small>Cosmic connections</small><strong>${connCount}</strong></div>
            <div class="obsHighlight"><small>Technical terms</small><strong>${termsCount}</strong></div>
            <div class="obsHighlight"><small>Expeditions completed</small><strong>${completedExp}</strong></div>
          </div>
          <div class="obsStatsCols">
            <div class="obsStatGroup">
              <h4>Exploration</h4>
              <dl>
                <div><dt>Study activity streak</dt><dd>${esc(countLabel8(streak,'day'))}</dd></div>
                <div><dt>Breaks recorded</dt><dd>${breaksCount}</dd></div>
                <div><dt>Favourite solar system</dt><dd>${esc(favBook?favBook.systemName:'None yet')}</dd></div>
                <div><dt>Explorer rank</dt><dd>${esc(rank.name)}</dd></div>
              </dl>
            </div>
            <div class="obsStatGroup">
              <h4>Arcade</h4>
              <dl>
                <div><dt>Arcade answers</dt><dd>${total}</dd></div>
                <div><dt>Concepts mastered</dt><dd>${masteredCount}</dd></div>
                <div><dt>Best Arcade score</dt><dd>${esc(bestLabel)}</dd></div>
              </dl>
            </div>
          </div>
          <div class="obsScoreStrip">
            <h4>Arcade high scores by game</h4>
            <div class="obsScorePills">${scoreEntries.length?scoreEntries.map(([id,val])=>`<span class="obsScorePill"><span>${esc(gameNames[id]||id)}</span><strong>${val}</strong></span>`).join(''):'<small class="muted">Play a game in the Arcade to record your first high score.</small>'}</div>
          </div>
        </div>
      </details>
    </section>`;
  };
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-renderPatchCollectionView],[data-patch]');
    if(!b||b.closest('dialog'))return;
    if(b.hasAttribute('data-renderPatchCollectionView'))renderPatchCollectionView();else patchDetail(b.dataset.patch);
  });
  // Read only the ZIP directory and the pinned files. The normal scanner verifies
  // every file against the official package hashes before publishing it.
  window.radioZip=async file=>(await zipPackages(file,true))[0];
  window.unpackExpedition=async (file,opts=null)=>zipPackages(file,false,opts);
  async function zipPackages(file,radio=false,opts=null) {
    const trustedOfficial=!radio&&opts?.trustedOfficial===true;
    if(file.size>256*1024*1024)throw Error('ZIP exceeds the 256 MB import limit.');
    const read=async(a,b)=>new Uint8Array(await file.slice(a,b).arrayBuffer());
    const tail=await read(Math.max(0,file.size-65557),file.size);
    const tv=new DataView(tail.buffer);let end=-1;
    for(let i=tail.length-22;i>=0;i--)if(tv.getUint32(i,true)===0x06054b50&&i+22+tv.getUint16(i+20,true)===tail.length){end=i;break}
    if(end<0)throw Error('ZIP directory could not be read.');
    const count=tv.getUint16(end+10,true),size=tv.getUint32(end+12,true),offset=tv.getUint32(end+16,true);
    if(tv.getUint16(end+4,true)||tv.getUint16(end+6,true)||count>3000||size>8*1024*1024||offset+size>file.size)
      throw Error('Unsupported ZIP directory.');
    const bytes=await read(offset,offset+size),v=new DataView(bytes.buffer),dec=new TextDecoder('utf-8',{fatal:true});
    let pos=0,total=0;const entries=[],seen=new Set(),pins=Object.values(OFFICIAL_PACKAGES);
    const unclassified=[];
    for(let i=0;i<count;i++) {
      if(pos+46>size||v.getUint32(pos,true)!==0x02014b50)throw Error('Invalid ZIP entry.');
      const flags=v.getUint16(pos+8,true),method=v.getUint16(pos+10,true),packed=v.getUint32(pos+20,true),
        unpacked=v.getUint32(pos+24,true),nl=v.getUint16(pos+28,true),el=v.getUint16(pos+30,true),
        cl=v.getUint16(pos+32,true),at=v.getUint32(pos+42,true);
      if(pos+46+nl+el+cl>size)throw Error('Invalid ZIP entry length.');
      const name=dec.decode(bytes.slice(pos+46,pos+46+nl));pos+=46+nl+el+cl;
      if(name.includes('\\')||name.startsWith('/')||name.split('/').some(x=>x==='..'||x==='.')||name.includes(':'))
        throw Error('Unsafe ZIP path.');
      if(name.endsWith('/'))continue;
      const parts=name.split('/'),pin=pins.find(p=>parts.includes(p.directory));
      if(radio){
        if(!/^(?:[^/]+\/)*[^/]+[.]atlasradio$/i.test(name)||name.includes('__MACOSX/')||parts.at(-1).startsWith('._'))continue;
        if(entries.length||unpacked>100000000||(flags&1)||![0,8].includes(method))throw Error('Invalid radio archive');
        entries.push({rel:name,at,packed,unpacked,method});continue;
      }
      if(!pin||trustedOfficial){
        unclassified.push({name,parts,at,packed,unpacked,method,flags});
        continue;
      }
      const ix=parts.indexOf(pin.directory),rel=parts.slice(ix+1).join('/');
      const expected=pin.files[rel],key=pin.directory+'/'+rel;
      if(!expected||seen.has(key.toLowerCase())||expected.size!==unpacked||(flags&1)||![0,8].includes(method))
        throw Error('Unexpected, duplicate or invalid package file: '+key);
      seen.add(key.toLowerCase());total+=unpacked;
      if(total>256*1024*1024||at+30+packed>file.size)throw Error('ZIP contents exceed the import limit.');
      entries.push({pin,rel,at,packed,unpacked,method});
    }
    if(!radio){
      const roots=unclassified.filter(e=>e.parts.length>=2&&e.parts.at(-1)==='Package.json')
        .map(e=>e.parts.slice(0,-1).join('/')+'/');
      for(const item of unclassified){
        const candidates=roots.filter(r=>item.name.startsWith(r));
        if(!candidates.length)continue;
        if(candidates.length!==1||(item.flags&1)||![0,8].includes(item.method))throw Error('Invalid or nested community package');
        const prefix=candidates[0],directory=prefix.slice(0,-1).split('/').at(-1);
        const rel=item.name.slice(prefix.length),key=(directory+'/'+rel).toLowerCase();
        if(!packagePath5(rel)||seen.has(key))throw Error('Unsafe or duplicate package file: '+key);
        total+=item.unpacked;if(total>256*1024*1024||item.at+30+item.packed>file.size)
          throw Error('ZIP contents exceed the import limit.');
        seen.add(key);entries.push({...item,rel,directory});
      }
    }
    if(!entries.length)throw Error('No supported expedition packages found.');
    if(!radio)for(const pin of new Set(entries.filter(e=>e.pin).map(e=>e.pin))) {
      if(entries.filter(e=>e.pin===pin).length!==Object.keys(pin.files).length)
        throw Error('Incomplete expedition: '+pin.directory);
    }
    const files=[];
    for(const e of entries) {
      const h=await read(e.at,e.at+30),hv=new DataView(h.buffer);
      if(h.length!==30||hv.getUint32(0,true)!==0x04034b50)throw Error('Invalid ZIP file header.');
      const start=e.at+30+hv.getUint16(26,true)+hv.getUint16(28,true);
      if(start+e.packed>offset)throw Error('Invalid ZIP data range.');
      const compressed=await read(start,start+e.packed);let data=compressed;
      if(e.method===8) {
        const infl=new pako.Inflate({raw:true,chunkSize:65536});let n=0,chunks=[];
        infl.onData=c=>{n+=c.length;if(n>e.unpacked)throw Error('ZIP expansion exceeds declared size.');chunks.push(c)};
        infl.push(compressed,true);if(infl.err||n!==e.unpacked)throw Error('ZIP decompression failed.');
        data=new Uint8Array(n);let at=0;for(const c of chunks){data.set(c,at);at+=c.length}
      }
      if(data.length!==e.unpacked)throw Error('ZIP file size mismatch.');
      const f=new File([data],e.rel.split('/').pop());
      if(!radio)Object.defineProperty(f,'webkitRelativePath',{value:'Expeditions/'+(e.pin?.directory||e.directory)+'/'+e.rel});
      files.push(f);
    }
    return files;
  }
  function supplyUi(replaceTarget=null) {
    const target=replaceTarget&&typeof replaceTarget==='object'&&replaceTarget.systemId?replaceTarget:null;
    const title=target?'Replace '+target.systemId:'Supply Station';
    const heading=target?'Select replacement for '+(target.title||target.systemId):'Expedition supplies';
    const body=target?'Choose a replacement folder, ZIP or .atlasexpedition file for '+target.systemId+'. Other expeditions and your saved progress will stay untouched.':'Install a compatible expedition from a folder, ZIP or .atlasexpedition file. Your progress stays on this device.';
    const d=showDialog(title,`<div class="supplyUi">${img('normal','small')}<div><h3>${esc(heading)}</h3><p>${esc(body)}</p></div></div>
      <div class="row"><button id="folderSupply">Choose folder</button><button id="zipSupply">Choose expedition file</button></div>
      <input type="file" accept=".zip,.atlasexpedition,application/zip" id="zipInput" hidden>
      <input type="file" webkitdirectory multiple id="targetFolderInput" hidden>
      ${target?'':'<hr><h3>Profile backups</h3><p>Export your progress and settings before moving devices. Restore a backup to recover them.</p><div class="row"><button id="exportSupply">Export backup</button><button id="restoreSupply">Import backup</button></div>'}
      <p id="supplyStatus" role="status"></p>`);
    const scanOpts=target?{replaceTarget:{systemId:target.systemId,editions:target.editions||null}}:null;
    d.querySelector('#folderSupply').onclick=()=>{
      if(target)d.querySelector('#targetFolderInput').click();
      else{d.close();$('folder').click()}
    };
    d.querySelector('#targetFolderInput').onchange=async e=>{
      const files=e.target.files;if(!files||!files.length)return;
      const status=d.querySelector('#supplyStatus');status.textContent='Checking replacement files...';
      try{
        await AtlasLocalPackages.inventoryReady;
        if(!await scanFiles(files,scanOpts))throw Error(scanRegistry5.lastError||'Replacement cancelled. Existing expeditions were kept.');
        status.textContent='Replacement installed.';
        setTimeout(()=>{d.close();document.querySelector('[data-pick="'+target.systemId+'"]')?.focus({preventScroll:true})},250);
      }catch(err){status.textContent=err.message||'Replacement failed. Existing expeditions were kept.'}
      e.target.value='';
    };
    d.querySelector('#zipSupply').onclick=()=>d.querySelector('#zipInput').click();
    d.querySelector('#zipInput').onchange=async e=>{
      const file=e.target.files[0];if(!file)return;
      const status=d.querySelector('#supplyStatus');status.textContent='Checking expedition files...';
      try {
        // Only accept an alternate official inventory for a known archive's exact bytes.
        const candidates=Object.values(APPROVED_OFFICIAL_ZIPS).filter(pkg=>pkg.size===file.size);
        let importOptions=scanOpts;
        if(candidates.length){
          const digest=await AtlasSHA256.digest(await file.arrayBuffer());
          if(candidates.some(pkg=>pkg.sha256===digest))importOptions={...scanOpts,trustedOfficial:true};
        }
        const files=await zipPackages(file,false,importOptions);
        if(!importOptions?.trustedOfficial && files.some(entry =>
          Object.hasOwn(APPROVED_OFFICIAL_ZIPS,entry.webkitRelativePath.split('/')[1])))
          throw Error('This archive differs from the current official download. Use the exact ZIP from Supply Station.');
        await AtlasLocalPackages.inventoryReady;
        if(!await scanFiles(files,importOptions))throw Error(scanRegistry5.lastError||'Installation cancelled. Existing expeditions were kept.');
        status.textContent=target?'Replacement installed.':'Expedition installed.';
        if(target)setTimeout(()=>{d.close();document.querySelector('[data-pick="'+target.systemId+'"]')?.focus({preventScroll:true})},250);
      }catch(err){status.textContent=err.message||'ZIP import failed.'}
      e.target.value='';
    };
    if(!target){
      d.querySelector('#exportSupply').onclick=()=>{d.close();exportData('Atlas_Cosmosis_3_progress.json',{format:'atlas-cosmosis-v2-backup',...profileData4()})};
      d.querySelector('#restoreSupply').onclick=()=>{d.close();$('restore').click()};
    }
  }
  discoverUi=function(){supplyUi()};
  const topicsUi=[
    ['Getting started','Choose recommended settings or adjust motion, sound and immersive mode. The optional flight tutorial covers lessons, notes, fragments and Arcade.'],
    ['Expeditions','Open a solar system from Home, choose Base or Hardmode, and select any planet. Progress is saved on this device.'],
    ['Arcade','Select a cabinet to read its briefing, then Play to launch. Question pool controls are in the lobby. Fragment Recall has its own deck manager.'],
    ['Patches','Earn patches by playing each universal game, completing the tutorial and meeting expedition game goals. Open the Observatory collection to filter patches.'],
    ['Supplies and restore','Install a complete expedition folder or ZIP from Supply Station. Use Settings → Data and backups to export or restore your profile. Keep a separate backup.'],
    ['Accessibility','Motion, travel, sound and fullscreen can be adjusted in Settings. Reduced motion follows your preferences and the device setting.'],
    ['Notes and knowledge','Open the floating notebook tab in a lesson to write notes. Complete the lesson question to recover its fragment.']
  ];
  function openHelpDialog() {
    const d=showDialog('Cosmos Help',`<label class="helpSearch">Search help <input type="search" placeholder="Search topics" id="helpSearch"></label><div id="helpTopicsUi"></div><button id="setupAgain">Review setup</button>`);
    const draw=()=>{const q=d.querySelector('input').value.toLowerCase().trim(),items=topicsUi.filter(([a,b])=>(a+' '+b).toLowerCase().includes(q));
      d.querySelector('#helpTopics').innerHTML=items.length?items.map(([a,b])=>`<details><summary>${esc(a)}</summary><p>${esc(b)}</p></details>`).join(''):'<p>No matching topics.</p>'};
    d.querySelector('input').oninput=draw;d.querySelector('#setupAgain').onclick=()=>{d.close();setupUi()};draw();
  }
  function setupUi() {
    modalShell('Flight settings',`<div class="setupUi">${img('happy','small')}<h2>Set up Atlas Cosmosis</h2><p>Use the recommended settings or choose your own.</p>
    <div class="row"><button class="primary" id="recommendedUi">Use recommended settings</button><button id="manualUi">Custom settings</button></div>
    <div id="manualPanel" hidden><label><input type="checkbox" id="setupMotion"> Enable motion and travel</label>
    <label><input type="checkbox" id="setupSound"> Sound effects</label><label><input type="checkbox" id="setupMusic"> Ambient music</label>
    <label><input type="checkbox" id="immersiveView"> Immersive fullscreen</label><button class="primary" id="saveSetup">Save settings</button></div>
    <button id="welcomeSkip">Keep current settings</button></div>`);
    const finish=(recommended,custom)=>{
      if(recommended){state.prefs.motion=true;state.prefs.travelMotion=true;state.prefs.calm=false;state.prefs.sound=true;state.prefs.ambientPaused=true;}
      if(custom){state.prefs.motion=$('setupMotion').checked;state.prefs.travelMotion=state.prefs.motion;state.prefs.sound=$('setupSound').checked;state.prefs.ambientPaused=!$('setupMusic').checked;
        if($('immersiveView').checked && fullscreenSupported()) {state.prefs.immersiveView=true;document.documentElement.requestFullscreen().catch(()=>{})}}
      state.prefs.tourSeen=true;state.prefs.setupUi=true;save();applyPrefs();closeModal();
      if(custom&&!state.prefs.ambientPaused)startMusic();
      if(catalog.some(b=>b.systemId==='ATLAS101')&&!state.prefs.tutorialPrompt) {
        state.prefs.tutorialPrompt=true;save();
        modalShell('Welcome aboard',`<div class="setupUi">${img('happy','small')}<h2>Take the flight tutorial?</h2><p>Explore two planets in about 5 to 10 minutes. You can return any time.</p><div class="row"><button id="skipTutorial">Explore independently</button><button class="primary" id="startTutorial">Open tutorial</button></div></div>`);
        $('skipTutorial').onclick=()=>closeModal();
        $('startTutorial').onclick=()=>{closeModal();launch('ATLAS101:base:2027')};
      }
    };
    $('recommendedUi').onclick=()=>finish(true,false);
    $('manualUi').onclick=()=>{$('manualPanel').hidden=false;$('setupMotion').checked=state.prefs.motion!==false&&state.prefs.travelMotion!==false;
      $('setupSound').checked=!!state.prefs.sound;$('setupMusic').checked=!state.prefs.ambientPaused;$('immersiveView').checked=!!state.prefs.immersiveView};
    $('saveSetup').onclick=()=>finish(false,true);$('welcomeSkip').onclick=()=>finish(false,false);
  }
  offerTour=function(){if(!state.prefs.tourSeen)setupUi()};
  const settingsBase=settingsHTML;
  settingsHTML=function(){return `<section class="obsPanel"><div class="experienceHead"><h3>Help and onboarding</h3><button data-openHelpDialog>Search Help</button></div><div class="row"><button data-setup>Review setup</button><button data-tutorial>Open tutorial</button><button data-restoreTutorial>Keep or hide tutorial</button></div></section>`+settingsBase()};
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-openHelpDialog],#helpGlobal'))openHelpDialog();
    if(e.target.closest('[data-setup]'))setupUi();
    if(e.target.closest('[data-tutorial]'))launch('ATLAS101:base:2027');
    if(e.target.closest('[data-restoreTutorial]')) {
      const hidden=removedCards.has('ATLAS101');
      const d=showDialog('Tutorial expedition',`<p>${hidden?'Show the tutorial in Home.':'Hide the tutorial from Home. Your progress and patches will be kept.'}</p><button id="visibilityTutorial">${hidden?'Show tutorial':'Hide tutorial'}</button>`);
      d.querySelector('button#visibilityTutorial').onclick=()=>{changeVisibility6(['ATLAS101'],hidden);d.close()};
    }
  });
  if(!$('helpGlobal')) {
    const b=document.createElement('button');b.id='helpGlobal';b.type='button';b.textContent='?';b.title='Cosmos Help';b.setAttribute('aria-label','Cosmos Help');
    document.body.append(b);
  }
  window.AtlasPatchAward=mark;
  window.AtlasUi={help:openHelpDialog,setup:setupUi,collection:renderPatchCollectionView,supply:supplyUi};
})();

if(typeof prepareCourse==='function'&&typeof AtlasBreakClient==='function') {
  const prepareBreak=prepareCourse;
  prepareCourse=function(...args) {
    const html=prepareBreak(...args),tag='<script src="../../Core/BreakClient.js"></script>';
    return html.replace(tag,()=>'<script>('+AtlasBreakClient.toString()+')();<\/script>');
  };
}

;/* Conservative eligibility for suggested expedition games. Shared by host and tests. */
const AtlasBreakPolicy=(()=>{
  // Planet numbers are the topics used by each game's authored missions.
  const topics=Object.freeze({
    'ANAT101:body-in-crisis':[0,1,2,3,4,5,6,7,8,9,10,11],
    'ANAT101:microcosmos':[6,7,8,9], 'ANAT101:skeleton-assembly':[0,1,2],
    'ANAT101:neural-override':[3], 'ANAT101:dr-cosmos':[10],
    'ENVR111:carbon-corridor':[0,1,2,3,4], 'ENVR111:trophic-pulse':[4,5,6],
    'ENVR111:greenwash-detector':[6,7,8], 'ENVR111:offset-syndicate':[8,9,10,11],
    'ENVR111:cosmos-world-news':[0,1,2,3,4,5,6,7,8,9,10,11],
    'HYDR311:catchment-commander':[0,1,2,3,4,5], 'HYDR311:basin-run':[0,2,3,6],
    'HYDR311:coastal-commander':[6,7,9], 'HYDR311:cosmos-weather':[0,1,2,3],
    'HYDR311:dig-deep':[4,5,7,8],
    'ECOL101:cosmos-ecology-news':[0,1,2,3,4,5,6,7], 'ECOL101:pollinator-rush':[1,2,3],
    'ECOL101:canopy-web':[3,4,5], 'ECOL101:field-audit':[5,6,7],
    'PLAN121:cwn-civic-desk':[0,1,2,3,4,5,6,7,8,9], 'PLAN121:da-desk-audit':[3,4,5],
    'PLAN121:transit-rush':[6,7,8], 'PLAN121:cosmos-town-planner':[0,6,7,8,9]
  });
  function eligible(book,ids,game,declared){
    const entry=book?.customGames?.find(g=>game===book.systemId+':'+g.id);
    if(entry&&Object.hasOwn(entry,'requiredFragmentIds')){
      const refs=entry.requiredFragmentIds,have=new Set(Array.isArray(ids)?ids:[]);
      if(!book||!Array.isArray(refs)||!refs.length||!game.startsWith(book.systemId+':'))return false;
      const valid=new Set((book.pages||[]).map(p=>p.id));
      return refs.every(id=>typeof id==='string'&&valid.has(id)&&(have.has(id)||have.has(book.systemId+':'+id)));
    }
    const required=topics[game]||(Array.isArray(declared)&&declared.length?declared:null);
    if(!book||!required||!game.startsWith(book.systemId+':')||!Array.isArray(ids))return false;
    const have=new Set(ids),pages=book.pages||[];
    // Every lesson in each required topic must have been recovered in this edition.
    return required.every(n=>{
      if(!/^(0|[1-9]\d*)$/.test(String(n)))return false;
      const group=pages.filter(p=>String(p.planetId)===String(n));
      return group.length>0&&group.every(p=>have.has(p.id)||have.has(book.systemId+':'+p.id));
    });
  }
  function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0}
  const seed=(()=>{try{const key='AtlasBreakSeed';let v=localStorage.getItem(key);if(!v){v=String(Math.random());localStorage.setItem(key,v)}return v}catch{return '0'}})();
  function choose(book,ids,planet,games,runs=[]){
    if(!Number.isInteger(planet)||planet<0||planet%2!==hash(book.id+'|break|'+seed)%2)return null;
    const candidates=games.filter(g=>eligible(book,ids,g.id,g.requiredPlanetIds));
    const uses=id=>runs.filter(r=>r.game===id&&r.source==='break').length;
    return candidates.sort((a,b)=>uses(a.id)-uses(b.id)||
      hash(book.id+'|'+planet+'|'+a.id)-hash(book.id+'|'+planet+'|'+b.id))[0]||null;
  }
  return Object.freeze({eligible,choose,topics});
})();
if(typeof module!=='undefined'&&module.exports)module.exports=AtlasBreakPolicy;

;/* Recommended breaks use recovered material from the current edition only. */
(()=>{
 let pending=null,returnTimer=0,holdAwards=false,awardTimer=0;
 const celebrateBase=celebrate;
 celebrate=function(...args){if(!holdAwards)return celebrateBase(...args)};
 const source=()=>$('expedition')?.contentWindow;
 const runs=()=>Array.isArray(snap(active).exclusiveRuns)?snap(active).exclusiveRuns:[];
 function requirements(g){
   return g?.book?.customGames?.find(x=>g.id===g.book.systemId+':'+x.id)?.requiredPlanetIds;
 }
 function idsFrom(d){
   const valid=new Set(active.pages.map(p=>p.id));
   return [...new Set((Array.isArray(d.ids)?d.ids:[]).filter(id=>valid.has(id)))];
 }
 function suggestion(d){
   if(!active||active.systemId==='ATLAS101'||d.stage!=='midpoint')return;
   const planet=Number(d.planetId),ids=idsFrom(d);
   const choices=getCustomGamesList().filter(g=>g.book.systemId===active.systemId)
     .map(g=>({...g,requiredPlanetIds:requirements(g)}));
   const g=AtlasBreakPolicy.choose(active,ids,planet,choices,runs());
   source().postMessage({atlasMsg:'breakSuggestion',request:d.request,
     game:g?.id||null,title:g?.title||'',description:g?.description||''},'*');
 }
 function receipt(scope,session,result){
   if(!active||!source())return;
   source().postMessage({atlasMsg:'breakResult',bookId:active.id,result},'*');
 }
 function resultFor(scope,session,won,correct=0,total=0){
   return {id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),
     game:session.g.id,won,correct,total,time:Date.now(),planetId:scope.planetId,
     source:'break',outcome:won===null?'exited':won?'won':'lost'};
 }
 window.addEventListener('message',e=>{
   const d=e.data;if(!d||typeof d.atlasMsg!=='string')return;
   if(active&&e.source===source()){
     if(d.atlasMsg==='transferUi'){
       clearTimeout(awardTimer);
       holdAwards=true;
       awardTimer=setTimeout(()=>{holdAwards=false;celebrate()},d.flying?30000:350);
       return
     }
     if(d.atlasMsg==='breakRequest'){suggestion(d);return}
     if(d.atlasMsg==='breakOpen'&&typeof d.game==='string'){
       const g=getCustomGamesList().find(g=>g.id===d.game&&g.book.systemId===active.systemId);
       if(!g||!Number.isInteger(Number(d.planetId))||sharedScope||customSession)return;
       if(active.systemId!=='ATLAS101'&&!AtlasBreakPolicy.eligible(active,idsFrom(d),g.id,requirements(g)))return;
       if(!canPlay(g.id)){tell(gameLimitMessage(g.id));return}
       const page=typeof d.resumePage==='string'&&active.pages.some(p=>p.id===d.resumePage)?d.resumePage:null;
       sharedScope={kind:'arcade',bookId:active.id,planet:'',previousView:view,
         system:selectedSystem,pool:poolMode,graphMode,graphScope,
         breakView:{game:g.id,planetId:String(d.planetId),resumePage:page,atEnd:!page&&d.atEnd===true}};
       source().postMessage({atlasMsg:'sharedView',open:true},'*');
       $('flight').hidden=true;selectedSystem=active.systemId;poolMode='auto';
       if(!openCustom(g.id))closeSharedView(page);
       else {
         const frame=customSession.f;
         frame.addEventListener('load',()=>frame.contentWindow.postMessage({atlasMsg:'autoStartRun'},'*'),{once:true});
       }
     }
     return;
   }
   const session=customSession;
   if(session&&e.source===session.f.contentWindow&&d.atlasMsg==='restartGame'&&
      session.g.id==='ATLAS101:flight-news'){
     if(pending){returnToBreak();return}
     const f=session.f;if(f.hasAttribute('srcdoc'))f.srcdoc=f.srcdoc;else f.src=pathURL(session.g.path);
     return;
   }
   if(d.atlasMsg!=='report'||!session||e.source!==session.f.contentWindow||
      typeof d.won!=='boolean'||!Number.isInteger(d.correct)||!Number.isInteger(d.total)||
      d.total<1||d.total>10000||d.correct<0||d.correct>d.total)return;
   if(!active||!sharedScope?.breakView||session.g.book.systemId!==active.systemId||pending)return;
   pending={session,result:resultFor(sharedScope.breakView,session,d.won,d.correct,d.total)};
   receipt(sharedScope.breakView,session,pending.result);
   session.f.contentWindow.postMessage({atlasMsg:'breakComplete'},'*');
   const b=document.createElement('button');b.type='button';b.id='returnBreak';
   b.textContent=(d.won?'Mission passed':'Mission ended')+' · Continue expedition →';
   b.onclick=returnToBreak;$('modal').append(b);
   returnTimer=setTimeout(returnToBreak,2400);
 });
 function returnToBreak(){clearTimeout(returnTimer);returnTimer=0;if(pending&&customSession===pending.session)closeModal()}
 const closeBase=closeModal;
 closeModal=function(...args){
   clearTimeout(returnTimer);returnTimer=0;
   const scope=sharedScope?.breakView,session=customSession;
   if(scope&&session&&!pending)receipt(scope,session,resultFor(scope,session,null));
   pending=null;$('returnBreak')?.remove();
   if(!scope)return closeBase(...args);
   holdAwards=true;clearTimeout(awardTimer);
   try{
     const r=closeBase(...args);
     if(sharedScope?.breakView)closeSharedView(scope.resumePage);
     if(scope.atEnd&&active)source().postMessage({atlasMsg:'breakContinue',atEnd:true},'*');
     return r;
   }finally{
     const delay=850;
     awardTimer=setTimeout(()=>{holdAwards=false;celebrate()},delay);
   }
 };
 $('closeModal').onclick=closeModal;
})();

;/* 3.8.5.1 first-run, toolbar and section transit corrections. */
(()=>{
  const toolbar=$('hostRadioFloat'),help=$('helpGlobal');
  if(toolbar&&help){
    const gear=document.createElement('button');gear.id='settingsTop';gear.type='button';
    gear.title='Settings';gear.setAttribute('aria-label','Global settings');gear.innerHTML=platformIcon('settings');
    gear.onclick=()=>settingsModal();toolbar.append(gear);
    help.classList.add('inToolbar');help.title='Cosmos Help';toolbar.append(help);
  }
  let transit=null;
  const motionMode=()=>!state.prefs.motion||!state.prefs.travelMotion||state.prefs.calm?'off':
    state.prefs.gameTransitions!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches?'static':'full';
  function commit(target){stopSpeech();view=target;render();window.scrollTo(0,0)}
  function transitTo(target){
    if(transit){if(transit.target===target)return;transit.finish(false)}
    const mode=motionMode();
    if(mode==='off'){commit(target);return}
    const d=document.createElement('dialog');d.className='sectionTransit'+(mode==='static'?' staticView':'');
    d.setAttribute('aria-label',target==='arcade'?'Entering Arcade':'Returning from Arcade');
    const colors=['#ff78d1','#bd8aff','#7cc9ff'];
    const rays=Array.from({length:88},(_,i)=>{
      const a=i*137.508*Math.PI/180,r=75+(i%9)*17,x=500+Math.cos(a)*r,y=300+Math.sin(a)*r;
      const x2=500+Math.cos(a)*(r+55),y2=300+Math.sin(a)*(r+55);
      return '<path class="transitRay" style="--delay:'+(-(i%7)*30)+'ms" d="M'+x.toFixed(1)+' '+y.toFixed(1)+'L'+x2.toFixed(1)+' '+y2.toFixed(1)+'" stroke="'+colors[i%3]+'" stroke-width="'+(2+i%3)+'" stroke-linecap="round"/>';
    }).join('');
    const rings=[95,145,205].map((r,i)=>'<ellipse class="transitRing" style="--delay:'+(-i*130)+'ms" cx="500" cy="300" rx="'+r+'" ry="'+r*.60+'" fill="none" stroke="'+colors[i]+'" stroke-width="3"/>').join('');
    const title=target==='arcade'?'ARCADE':({hub:'COSMIC NAVIGATOR',home:'EXPEDITIONS',repo:'KNOWLEDGE',graph:'CONSTELLATIONS',obs:'OBSERVATORY',settings:'SETTINGS'}[target]||'ATLAS COSMOSIS');
    d.innerHTML='<svg class="transitArt" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+rays+rings+'</svg><div class="transitCore"><small>ATLAS COSMOSIS · SECTION TRANSIT</small><strong>'+title+'</strong><button type="button">Skip transition</button></div>';
    document.body.append(d);
    const t={target,done:false,swap:0,end:0,finish(shouldCommit=true){
      if(t.done)return;t.done=true;clearTimeout(t.swap);clearTimeout(t.end);
      if(shouldCommit&&view!==target)commit(target);
      if(d.open)d.close();d.remove();if(transit===t)transit=null;
    }};
    transit=t;
    d.querySelector('button').onclick=()=>t.finish();
    d.addEventListener('cancel',e=>{e.preventDefault();t.finish()});
    try{d.showModal()}catch{d.setAttribute('open','')}
    t.swap=setTimeout(()=>{if(!t.done&&view!==target)commit(target)},mode==='full'?570:180);
    t.end=setTimeout(()=>t.finish(),mode==='full'?1100:360);
  }
  const oldNavigate=navigate;
  navigate=function(target){
    if(target==='break')target='hub';
    if(!active && (view==='arcade'||target==='arcade') && view!==target &&
       ['hub','home','repo','arcade','graph','obs','settings'].includes(target)){
      transitTo(target);return;
    }
    return oldNavigate(target);
  };
  // Handle the actual navigation controls before legacy click handlers can bypass transit.
  document.addEventListener('click',e=>{
    const b=e.target.closest('button[data-view]');if(!b||active||!$('modal').hidden)return;
    const dest=b.dataset.view;
    if((dest==='arcade'||view==='arcade')&&dest!==view){
      e.preventDefault();e.stopImmediatePropagation();navigate(dest);
    }
  },true);
  function initCorrectionFlow(){
    if(document.querySelector('.setupDialog[open]'))return;
    const d=document.createElement('dialog');d.className='setupDialog';d.setAttribute('aria-labelledby','setupTitleUi');
    d.innerHTML='<div class="setupHero">'+img('happy','small')+'<div><div class="setupKicker">Atlas Cosmosis · First flight</div><h1 id="setupTitleUi">Set up Atlas Cosmosis</h1><p>Choose a ready-to-explore experience or customise your flight controls.</p></div></div>'+
      '<div class="setupBody"><div><div class="setupKicker">01 · Launch profile</div><h2>Choose your experience</h2></div>'+
      '<div class="setupChoices"><button class="primary" id="recommendedUi"><b>Use recommended settings</b><small>Immersive display, motion, music and sound.</small></button><button id="manualUi"><b>Custom settings</b><small>Choose display, movement and audio.</small></button></div>'+
      '<div id="manualPanel" class="setupOptionsUi" hidden><label><input type="checkbox" id="immersiveView"> Immersive fullscreen</label><label><input type="checkbox" id="setupMotion"> Motion and travel</label><label><input type="checkbox" id="setupSound"> Sound effects</label><label><input type="checkbox" id="setupMusic"> Ambient music</label><button class="primary" id="saveSetup">Save custom settings</button></div>'+
      '<div class="setupFoot"><small>Settings can be changed at any time.</small><button id="welcomeSkip">Close setup</button></div></div>';
    document.body.append(d);
    const dismiss=()=>{d.close();d.remove()};
    d.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
    function finish(recommended){
      if(recommended){
        state.prefs={...state.prefs,...defaults,tourSeen:true,setupUi:true,immersiveView:true};
      }else{
        const checked=id=>d.querySelector('#'+id).checked;
        Object.assign(state.prefs,{motion:checked('setupMotion'),travelMotion:checked('setupMotion'),
          sound:checked('setupSound'),ambientPaused:!checked('setupMusic'),immersiveView:checked('immersiveView'),tourSeen:true,setupUi:true});
      }
      save();applyPrefs();dismiss();
      if(state.prefs.immersiveView)enterImmersiveExperience();
      if(!state.prefs.ambientPaused)startMusic();else stopMusic();
      if(catalog.some(b=>b.systemId==='ATLAS101')&&!state.prefs.tutorialPrompt){
        state.prefs.tutorialPrompt=true;save();
        modalShell('Welcome aboard','<div class="setupBody"><div class="setupKicker">Flight School</div><h2>Explore the tutorial?</h2><p>Land on two planets and practise Atlas Cosmosis controls. You can return at any time.</p><div class="setupChoices"><button id="skipTutorial">Explore independently</button><button class="primary" id="startTutorial">Open tutorial →</button></div></div>');
        $('skipTutorial').onclick=()=>closeModal();
        $('startTutorial').onclick=()=>{closeModal();launch('ATLAS101:base:2027')};
      }
    }
    d.querySelector('#recommendedUi').onclick=()=>finish(true);
    d.querySelector('#manualUi').onclick=()=>{
      d.querySelector('#manualPanel').hidden=false;
      for(const [id,value] of Object.entries({immersiveView:state.prefs.immersiveView,setupMotion:state.prefs.motion&&state.prefs.travelMotion,setupSound:state.prefs.sound,setupMusic:!state.prefs.ambientPaused}))
        d.querySelector('#'+id).checked=!!value;
    };
    d.querySelector('#saveSetup').onclick=()=>finish(false);
    d.querySelector('#welcomeSkip').onclick=()=>{state.prefs.tourSeen=true;save();dismiss()};
    d.showModal();
  }
  offerTour=function(){if(!state.prefs.tourSeen)initCorrectionFlow()};
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-setup]')){e.preventDefault();e.stopImmediatePropagation();initCorrectionFlow()}
  },true);
  if(window.AtlasUi)window.AtlasUi.setup=initCorrectionFlow;
})();
