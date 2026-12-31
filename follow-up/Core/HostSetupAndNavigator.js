'use strict';
// Audio sliders preview the live host audio; persistence stays with Save/change.
const audioVolumePreview = (() => {
  const pending = new WeakMap(), keyboard = new WeakSet();
  const adjustmentKeys = new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown']);
  function slider(target) {
    if (!(target instanceof HTMLInputElement) || target.type !== 'range') return null;
    const key = target.dataset.pref || (target.matches('.setupLevel input') ? target.dataset.option : '');
    return ['volume','fxVolume'].includes(key) ? {el:target,key} : null;
  }
  function music(value) { radioAction('volume',value,false); }
  function sample(el) {
    if (!pending.has(el)) return;
    const volume = pending.get(el);pending.delete(el);
    const soundOption = el.closest('.setupView')?.querySelector('[data-option="sound"]');
    if (!(soundOption ? soundOption.checked : state.prefs.sound) || volume <= 0) return;
    window.AtlasGameBridge?.sfx('click',{volume:volume/100});
  }
  document.addEventListener('input',e=>{
    const item=slider(e.target);if(!item)return;
    const {el,key}=item,value=Math.max(0,Math.min(100,Number(el.value)));
    if(!Number.isFinite(value))return;
    if(key==='volume')music(value);
    else {state.prefs.fxVolume=value;pending.set(el,value);}
    if(el.nextElementSibling)el.nextElementSibling.textContent=value+'%';
  });
  document.addEventListener('change',e=>{
    const item=slider(e.target);if(item?.key==='fxVolume'&&!keyboard.has(item.el))sample(item.el);
  });
  document.addEventListener('keydown',e=>{
    const item=slider(e.target);if(item?.key==='fxVolume'&&adjustmentKeys.has(e.key))keyboard.add(item.el);
  });
  document.addEventListener('keyup',e=>{
    const item=slider(e.target);
    if(item?.key==='fxVolume'&&adjustmentKeys.has(e.key)&&keyboard.delete(item.el))sample(item.el);
  });
  document.addEventListener('focusout',e=>{
    const item=slider(e.target);if(item?.key==='fxVolume'){keyboard.delete(item.el);sample(item.el);}
  });
  return Object.freeze({music});
})();
/* Core/HostSetupAndNavigator.js - consolidated host-only Setup, Settings, Travel & Cosmic Navigator module (exact original execution order preserved) */

;/* Atlas Cosmosis 3.9 shared settings, onboarding and patch presentation. */
(function () {
  'use strict';
  Object.assign(defaults,AtlasTheme.defaults);
  const oldApply=applyPrefs;
  applyPrefs=function(){oldApply();AtlasTheme.apply(state.prefs)};
  let noticeTimer=0,lastNotice=0;
  function savedNotice(){
    const now=Date.now();
    if(now-lastNotice<900)return;
    lastNotice=now;
    let el=document.getElementById('saveNotice');
    if(!el){
      el=document.createElement('div');el.id='saveNotice';el.className='saveNotice';
      el.setAttribute('role','status');el.setAttribute('aria-live','polite');
      el.setAttribute('aria-label','Progress saved');el.title='Progress saved';
      el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M8.5 13.5 11 16l4.5-5"/></svg><span class="sr-only">Progress saved</span>';
      const dock=document.querySelector('.supplyHostControls:has(> #hostRadioFloat)');
      (dock||document.body).append(el);
    }
    const positionSaveNotice=()=>{
      const pill=document.getElementById('hostRadioFloat');
      const visible=pill&&getComputedStyle(pill).display!=='none'&&getComputedStyle(pill).visibility!=='hidden';
      if(visible){
        const r=pill.getBoundingClientRect();
        if(r.width>0&&r.height>0){
          const isClassic=document.body.classList.contains('traditionalUi')||document.documentElement.dataset.classicUi==='yes';
          if(isClassic){
            el.style.right='14px';
            el.style.top=Math.round(r.bottom+8)+'px';
          }else{
            el.style.right=Math.max(10,Math.round(window.innerWidth-r.left+10))+'px';
            el.style.top=Math.max(8,Math.round(r.top+(r.height-40)/2))+'px';
          }
          return;
        }
      }
      el.style.right='14px';el.style.top=$('flight').hidden?'8px':'calc(env(safe-area-inset-top, 0px) + 64px)';
    };
    positionSaveNotice();
    if(!el._boundResize){
      el._boundResize=true;
      window.addEventListener('resize',()=>{if(el.classList.contains('visible'))positionSaveNotice()},{passive:true});
      window.addEventListener('orientationchange',()=>{if(el.classList.contains('visible'))setTimeout(positionSaveNotice,120)},{passive:true});
    }
    el.classList.add('visible');clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>el.classList.remove('visible'),1600);
  }
  savePulse=savedNotice;
  const prefDescriptions={
    motion:'Movement throughout the app',travelMotion:'Travel and game transitions',
    particles:'Animated stars and energy',autoSpin:'Movement on the star chart',
    darken:'Distinguish unexplored planets',performance:'Reduce visual effects on slower devices',
    sound:'Interface and game sounds',ambientPaused:'Mute the background soundtrack',
    navbarUi:'Show a traditional navigation bar',timer:'Record expedition study time',calm:'Reduce animation and visual intensity',
    fxVolume:'Sound effects',volume:'Background music',narrationVolume:'Read-aloud audio'
  };
  function setting(k){
    const label=k==='navbarUi'?'Traditional navigation bar':typeof prefLabels[k]==='string'?prefLabels[k]:k;
    const v=state.prefs[k];
    const control=typeof defaults[k]==='boolean'
      ?'<input type="checkbox" data-pref="'+k+'" '+(v?'checked':'')+'>'
      :'<input type="range" min="0" max="100" data-pref="'+k+'" value="'+Number(v||0)+'"><small>'+Number(v||0)+'%</small>';
    return '<label class="settingUi"><span><strong>'+esc(label)+'</strong><small>'+esc(prefDescriptions[k]||'')+'</small></span><span class="settingsActions">'+control+'</span></label>';
  }
  function section(name,desc,keys){return '<section class="settingsSectionUi"><h3>'+name+'</h3><p>'+desc+'</p><div class="settingsGrid">'+keys.map(setting).join('')+'</div></section>'}
  settingsHTML=function(){
    const theme=state.prefs.appearanceTheme||'dark';
    return '<div class="settingsPanelUi"><div class="settingsIntroUi">'+img('think','small')+
      '<div><h2>Global settings</h2><p class="muted">Preferences apply across Atlas Cosmosis and connected expeditions.</p></div></div>'+
      '<section class="settingsSectionUi"><h3>Immersive display</h3><p>Use the full screen for exploration when your browser supports it.</p>'+
      '<div class="settingsActions"><button id="fullToggle"'+(document.fullscreenElement?' data-ac-role="secondary" aria-pressed="true"':' class="primary" data-ac-role="primary" aria-pressed="false"')+' '+(!fullscreenSupported()&&!document.fullscreenElement?'disabled':'')+'>'+immersiveLabel()+'</button><small id="immersiveSettingsStatus" role="status"></small></div></section>'+
      '<section class="settingsSectionUi"><h3>Appearance and accessibility</h3><p>Choose a colour scheme and make the interface comfortable to use.</p>'+
      '<div class="settingsGrid"><label class="settingUi"><span><strong>Colour scheme</strong><small>Applies throughout the app</small></span><select class="ac-select" data-theme="appearanceTheme">'+
      [...AtlasTheme.list().map(t=>[t.id,t.name]),['system','System']].map(([v,t])=>'<option value="'+v+'" '+(theme===v?'selected':'')+'>'+esc(t)+'</option>').join('')+
      '</select></label><label class="settingUi"><span><strong>High contrast</strong><small>Stronger boundaries</small></span><input type="checkbox" data-theme="highContrast" '+(state.prefs.highContrast?'checked':'')+'></label>'+
      '<label class="settingUi"><span><strong>Text size</strong><small>Interface scale</small></span><select class="ac-select" data-theme="textScale">'+
      [90,100,110,120,130,140].map(v=>'<option value="'+v+'" '+((state.prefs.textScale||100)===v?'selected':'')+'>'+v+'%</option>').join('')+
      '</select></label></div></section>'+
      section('Motion and performance','Full motion overrides device preferences. Choose Follow device to respect system settings.',['motion','travelMotion','calm','particles','autoSpin','darken','performance'])+
      '<section class="settingsSectionUi"><h3>Navigation and transitions</h3><p>Choose how the app moves between sections and games.</p><div class="settingsGrid">'+
      setting('navbarUi')+'<label class="settingUi"><span><strong>Game transitions</strong><small>Automatic follows motion preferences</small></span><select class="ac-select" id="gameTransitionMode">'+
      [['auto','Automatic'],['full','Full motion'],['reduced','Static'],['off','Off']].map(([v,t])=>'<option value="'+v+'" '+((state.prefs.gameTransitions||'auto')===v?'selected':'')+'>'+t+'</option>').join('')+
      '</select></label></div></section>'+
      section('Sound','Adjust music, effects and narration independently.',['sound','ambientPaused','fxVolume','volume','narrationVolume'])+
      section('Learning','Manage study tracking and the tutorial.',['timer'])+
      '<section class="settingsSectionUi"><h3>Help and tutorial</h3><p>Revisit the walkthrough or open Flight School at any time.</p><div class="settingsActions">'+
      '<button data-openHelpDialog>Search Help</button><button data-tour-ui>Start walkthrough</button><button data-tutorial>Open Flight School</button></div></section>'+
      '<section class="settingsSectionUi"><h3>Data and storage</h3><p>Back up your local progress or reconnect an expedition folder.</p>'+
      '<div class="storageGroup"><p class="storageGroupLabel">Backups</p><div class="settingsActions"><button data-backup3>Export backup</button><button data-action="restore">Import backup</button></div></div>'+
      '<div class="storageGroup"><p class="storageGroupLabel">Solar systems</p><div class="settingsActions"><button data-action="scan">Discover solar systems</button><button data-openCourseManager>Manage solar systems</button></div></div>'+
      '<details class="syncDetails"><summary>Expedition synchronisation</summary>'+catalog.map(b=>'<p><strong>'+esc(b.systemName)+' · '+esc(b.edition)+'</strong><br><small>'+esc(b.path)+'</small></p>').join('')+'</details></section>'+
      '<section class="settingsSectionUi"><h3>Reset preferences</h3><div class="settingsActions"><button data-action="defaults" data-ac-role="danger">Restore default settings</button><button data-reset="all" data-ac-role="danger">Reset progression</button><button data-reset="factory" data-ac-role="danger-solid">Factory reset</button><button data-setup data-ac-role="compact">Review first-run setup</button></div></section></div>';
  };
  document.addEventListener('change',e=>{
    const el=e.target.closest('[data-theme]');if(!el)return;
    const k=el.dataset.theme;
    if(!['appearanceTheme','highContrast','textScale'].includes(k))return;
    state.prefs[k]=el.type==='checkbox'?el.checked:k==='textScale'?Number(el.value):el.value;
    save();applyPrefs();
  });
  let guidePending=false;
  function mountLaunchGuide(){
    if(!guidePending||view!=='home')return;
    document.getElementById('guideExit')?.remove();
    const box=document.createElement('section');box.id='guideExit';box.className='guideUi';
    box.innerHTML='<p class="kicker">Your next step</p><h2>Launch Cosmos Flight School</h2>'+
      '<p>Find the highlighted Flight School expedition below and select Launch expedition. Cosmos will guide you through two planets. Reopen this walkthrough from Settings at any time.</p>'+
      '<div class="settingsActions"><button data-dismissGuide>Dismiss</button><button data-launchGuide class="primary">Launch Flight School →</button></div>';
    $('content').prepend(box);
    document.querySelectorAll('[data-launch^="ATLAS101:"]').forEach(b=>{
      const group=b.closest('details.sys');if(group)group.open=true;
      b.classList.add('guideHighlight');
    });
  }
  const renderView=render;
  render=function(...args){const r=renderView(...args);mountLaunchGuide();return r};
  function showLaunchGuide(){
    if(!$('modal').hidden)closeModal();
    if(active)return;
    guidePending=true;view='home';render();
    document.getElementById('guideExit')?.scrollIntoView({block:'start',behavior:state.prefs.motion?'smooth':'auto'});
  }
  // C10 Subsystem 1: Delegate patch artwork to shared AtlasPatchArt registry (legacy insignia preserved).
  const patchArt=p=>window.AtlasPatchArt?window.AtlasPatchArt.render(p):insignia(p);
  insignia=patchArt;
  function collectionUi(){
    const all=renderAchievementCard(),d=document.createElement('dialog');
    d.className='experienceDialog collectionUi';d.setAttribute('aria-label','Mission patch collection');
    const prev=document.activeElement;
    d.innerHTML='<div class="experienceHead"><h2>Mission patch collection</h2><button data-close-ui aria-label="Close">✕</button></div>'+
      '<div class="collectionFiltersUi"><label>Show<select class="ac-select" data-filter><option value="earned">Earned patches</option><option value="recent">Recently earned</option><option value="locked">Locked patches</option><option value="all">All patches</option></select></label>'+
      '<label>Search<input type="search" data-search placeholder="Patch name or topic"></label></div><div class="patchGridUi" data-grid></div>';
    const draw=()=>{
      const f=d.querySelector('[data-filter]').value,q=d.querySelector('[data-search]').value.toLowerCase().trim();
      const order=state.prefs.earnedPatches||[];
      let list=all.filter(p=>(f==='all'||(f==='locked'?!p.ok:p.ok))&&(!q||(p.name+' '+p.why).toLowerCase().includes(q)));
      if(f==='recent')list.sort((a,b)=>order.lastIndexOf(b.id)-order.lastIndexOf(a.id));
      d.querySelector('[data-grid]').innerHTML=list.length?list.map(p=>
        '<button class="patchCard '+(p.ok?'':'locked')+'" data-detail="'+esc(p.id)+'">'+patchArt(p)+'<strong>'+esc(p.name)+'</strong><small class="patchWhy">'+esc(p.why)+'</small><small>'+(p.ok?'Earned':'Locked')+'</small></button>').join(''):
        '<p class="muted">No matching patches. Try another filter or browse all patches.</p>';
    };
    d.querySelector('[data-close-ui]').onclick=()=>d.close();
    d.querySelector('[data-filter]').onchange=draw;d.querySelector('[data-search]').oninput=draw;
    d.addEventListener('click',e=>{const b=e.target.closest('[data-detail]');if(b){d.close();document.querySelector('[data-collection]')?.focus();patchDetail(b.dataset.detail)}});
    d.addEventListener('close',()=>{d.remove();if(prev?.isConnected)prev.focus()},{once:true});
    document.body.append(d);draw();d.showModal();
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('#skipTutorial')){e.preventDefault();e.stopImmediatePropagation();closeModal();showLaunchGuide();return}
    if(e.target.closest('[data-dismissGuide]')){guidePending=false;document.getElementById('guideExit')?.remove();document.querySelectorAll('.guideHighlight').forEach(b=>b.classList.remove('guideHighlight'));return}
    if(e.target.closest('[data-launchGuide]')){e.preventDefault();e.stopImmediatePropagation();guidePending=false;document.getElementById('guideExit')?.remove();launch('ATLAS101:base:2027');return}
    if(e.target.closest('[data-renderPatchCollectionView]')){e.preventDefault();e.stopImmediatePropagation();collectionUi()}
  },true);
  window.addEventListener('message',e=>{
    if(e.data?.atlasTheme!=='request')return;
    if([...document.querySelectorAll('iframe')].some(f=>f.contentWindow===e.source))
      e.source.postMessage({atlasTheme:'apply',prefs:state.prefs},'*');
  });
  const themedApply=applyPrefs;
  applyPrefs=function(){
    themedApply();
    document.querySelectorAll('iframe').forEach(f=>{
      try{f.contentWindow.postMessage({atlasTheme:'apply',prefs:state.prefs},'*')}catch{}
    });
  };
  applyPrefs();
})();

;/* Shared settings organisation and a walkthrough on the live Atlas screens. */
(function(){
 'use strict';
 const oldSettings=settingsHTML;
 const categories=[
  ['Appearance and accessibility','Colour, contrast and text size','◐',['Appearance and accessibility']],
  ['Motion and performance','Animation, background effects and transitions','✧',['Motion and performance','Navigation and transitions']],
  ['Sound','Music, sound effects and narration','♫',['Sound']],
  ['Learning','Study tracking and preferences','◇',['Learning']],
  ['Help and tutorial','Walkthrough, Flight School and help','?',['Help and tutorial']],
  ['Data and storage','Backups and connected expeditions','▤',['Data and storage','Reset preferences']]

 ];
 const escapeHtmlStrict=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 settingsHTML=function(){
   const tmp=document.createElement('div');tmp.innerHTML=oldSettings();
   const sections=[...tmp.querySelectorAll(':scope > .settingsPanelUi > .settingsSectionUi')];
   const intro=tmp.querySelector('.settingsIntroUi')?.outerHTML.replace('<h2>Global settings</h2>','<h2>Your preferences</h2>')||'';
   const immersive=sections.find(n=>n.querySelector('h3')?.textContent==='Immersive display');
   const effect='<label class="settingUi"><span><strong>Background decoration</strong><small>Stars and drifting asteroids. Automatic turns them off in light mode.</small></span><select class="ac-select" data-theme-ui="backgroundEffects">'+
    [['auto','Automatic'],['on','On'],['off','Off']].map(([v,t])=>'<option value="'+v+'" '+((state.prefs.backgroundEffects||'auto')===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>';
   return '<div class="settingsPanelUi settingsPanelView">'+intro+(immersive?.outerHTML||'')+
    categories.map(([title,desc,icon,names])=>{
      const content=sections.filter(n=>names.includes(n.querySelector('h3')?.textContent)).map(n=>{
        if(title==='Motion and performance'&&n.querySelector('h3')?.textContent==='Motion and performance'){
          const grid=n.querySelector('.settingsGrid');if(grid)grid.insertAdjacentHTML('beforeend',effect);
        }
        return n.outerHTML;
      }).join('');
      return '<details class="settingsCategory" name="settingsCtrl"><summary><span class="categoryIcon" aria-hidden="true">'+icon+'</span><span><strong>'+escapeHtmlStrict(title)+'</strong><small>'+escapeHtmlStrict(desc)+'</small></span></summary><div class="categoryBody">'+content+'</div></details>';
    }).join('')+'</div>';
 };
 document.addEventListener('change',e=>{
   const el=e.target.closest('[data-theme-ui]');if(!el)return;
   state.prefs.backgroundEffects=el.value;save();applyPrefs();
 });
 document.addEventListener('toggle',e=>{
   const el=e.target;if(!el.matches?.('.settingsCategory')||!el.open)return;
   document.querySelectorAll('.settingsCategory[open]').forEach(n=>{if(n!==el)n.open=false});
 },true);
})();

;/* Atlas Cosmosis 3.9.2 - first run, navigation and expedition presentation. */
(()=>{
 'use strict';
 let selected=null,edition={},setupOpen=null,guideSystem=false;
 const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 function shouldShowAccessStep(review){
   if(review)return false;
   if(typeof location!=='undefined'&&location.search&&location.search.includes('previewAccessStep=1'))return true;
   const isOnline=typeof location!=='undefined'&&location.protocol!=='file:';
   const isStandalone=Boolean(window.matchMedia?.('(display-mode: standalone)').matches||window.navigator?.standalone===true);
   const hasLocalData=Boolean(state.prefs.setupUi||state.prefs.tourSeen||state.prefs.onboardingCompleted4||Object.keys(state.books||{}).length);
   return isOnline&&!isStandalone&&!hasLocalData;
 }
 function setup(review=false,forceAccessStep=false){
   if(setupOpen?.open)return;
   const portableURL=window.ATLAS_ZIP_URL||"";
   const showStep1=forceAccessStep||shouldShowAccessStep(review);
   const audioKeys=['volume','fxVolume','narrationVolume'];
   const settingsSnapshot={...state.prefs};
   const previousAudio=Object.fromEntries(audioKeys.map(key=>[key,state.prefs[key]]));
   let audioCommitted=false,cleaned=false;
   const audioNames=['Music volume','Sound effect volume','Narration volume'];
   const levels=audioKeys.map((key,index)=>{
     const stored=state.prefs[key];
     const value=Number.isFinite(stored)?Math.max(0,Math.min(100,stored)):defaults[key];
     return '<label class="setupLevel"><span><strong>'+audioNames[index]+'</strong></span>'+
       '<input type="range" min="0" max="100" data-option="'+key+'" value="'+value+'">'+
       '<output aria-hidden="true">'+value+'%</output></label>';
   }).join('');
   const d=document.createElement('dialog');setupOpen=d;d.className='setupView';
   d.setAttribute('aria-labelledby',showStep1?'setupAccessTitle':'setupTitle');
   const icShield='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="M9.5 12.2l1.8 1.8 3.6-3.8"/></svg>';
   const icNoAcct='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5.5 19a6.5 6.5 0 0 1 13 0"/><path d="M4 4l16 16"/></svg>';
   const icSpark='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z"/></svg>';
   const icBan='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6.2 6.2l11.6 11.6"/></svg>';
   const icGlobe='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18"/><path d="M12 3a13 13 0 0 1 0 18"/><path d="M12 3a13 13 0 0 0 0 18"/></svg>';
   const icZip='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6a2 2 0 0 1 2-2h4.5l2 2H18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6z"/><path d="M12 10v6"/><path d="M9.5 13.5L12 16l2.5-2.5"/></svg>';
   const step1HTML=showStep1?
     '<div class="setupAccessStep" data-setup-step="1">'+
     '<div class="setupHead">'+img('happy','small')+'<div><div class="setupHeadTop"><p class="kicker">Atlas Cosmosis</p><span class="setupStepBadge">Step 1 of 2</span></div><h1 id="setupAccessTitle">Choose how to use Atlas Cosmosis</h1><p>Pick the option that suits you.</p></div></div>'+
     '<div class="setupTrustTop"><div class="setupTrustItems">'+
       '<span class="setupTrustItem">'+icShield+' Data stays on your device</span>'+
       '<span class="setupTrustItem">'+icNoAcct+' No online accounts</span>'+
       '<span class="setupTrustItem">'+icSpark+' Completely free</span>'+
       '<span class="setupTrustItem">'+icBan+' Zero ads</span>'+
     '</div><p class="setupTrustSub">No matter which option you pick, your progress stays privately on this device with no online accounts, no fees, and zero ads.</p></div>'+
     '<div class="setupAccessHero"><div><span class="setupRecPill">Recommended</span><h2>Install as an app</h2><p>Open Atlas Cosmosis from your home screen. Save an offline copy later under Settings → Install &amp; update.</p></div>'+
     '<div class="setupHeroAction"><button type="button" class="primary" data-ac-role="primary" data-access-install>Install app →</button></div></div>'+
     '<div class="setupAccessSecondary">'+
       '<div class="setupAltCard"><div><h3>'+icGlobe+' Access online</h3><p>Keep using Atlas Cosmosis right here in your browser with nothing to install.</p></div><button type="button" data-ac-role="secondary" data-access-online>Continue online →</button></div>'+
       '<div class="setupAltCard"><div><h3>'+icZip+' Download as a ZIP</h3><p>Save a portable offline folder copy on your device to open whenever you like.</p></div><button type="button" data-ac-role="secondary" data-access-zip>'+(portableURL?'Download ZIP ↓':'ZIP availability')+'</button></div>'+
     '</div>'+
     '<p class="setupAccessStatus muted" role="status" hidden></p>'+
     '</div>':'';
   d.innerHTML=step1HTML+
   '<div class="setupExperienceStep" data-setup-step="2"'+(showStep1?' hidden':'')+'>'+
   '<div class="setupHead">'+img('happy','small')+'<div><div class="setupHeadTop"><p class="kicker">Atlas Cosmosis</p>'+(showStep1?'<span class="setupStepBadge">Step 2 of 2</span>':'')+'</div><h1 id="setupTitle">Set up your experience</h1><p>Choose how your first flight looks and sounds.</p></div></div>'+
   '<fieldset class="setupAudioLevels"><legend>Volume</legend>'+levels+'</fieldset>'+
   '<div class="setupChoicesUi"><button class="primary" data-recommended><strong>Recommended settings</strong><small>Immersive mode, full motion and audio. Overrides reduced motion on this device.</small></button>'+
   '<button data-custom-ui><strong>Custom settings</strong><small>Start with everything enabled and switch off what you prefer.</small></button></div>'+
   '<div class="setupOptions" hidden><h2>Custom settings</h2>'+
   '<label><span><strong>Immersive mode</strong><small>Use the whole screen where supported.</small></span><input class="ac-toggle" type="checkbox" data-option="immersive" '+(state.prefs.immersiveView!==false?'checked':'')+'></label>'+
   '<label><span><strong>High contrast</strong><small>Stronger boundaries independent of colour scheme.</small></span><input class="ac-toggle" type="checkbox" data-option="contrast" '+(state.prefs.highContrast?'checked':'')+'></label>'+
   '<label><span><strong>Text size</strong><small>Interface reading scale.</small></span><select class="ac-select" data-option="scale">'+[90,100,110,120,130,140].map(v=>'<option value="'+v+'" '+((state.prefs.textScale||100)===v?'selected':'')+'>'+v+'%</option>').join('')+'</select></label>'+
   '<label><span><strong>OpenDyslexic</strong><small>Use the OpenDyslexic reading font.</small></span><input class="ac-toggle" type="checkbox" data-option="dyslexicFont" '+(state.prefs.dyslexicFont?'checked':'')+'></label>'+
   '<label><span><strong>Appearance &amp; theme</strong><small>Choose your colour scheme.</small></span><select class="ac-select" data-option="theme">'+[...(window.AtlasTheme?AtlasTheme.list().map(t=>[t.id,t.name]):[['dark','Dark'],['light','Light'],['midnight','Midnight']]),['system','Follow device']].map(([v,t])=>'<option value="'+v+'" '+((state.prefs.appearanceTheme||'dark')===v?'selected':'')+'>'+escape(t)+'</option>').join('')+'</select></label>'+
   '<label><span><strong>Animations</strong><small>Full motion overrides the device setting.</small></span><input class="ac-toggle" type="checkbox" data-option="motion" '+(state.prefs.motion!==false?'checked':'')+'></label>'+
   '<label><span><strong>Sound effects</strong><small>Play interface and game sounds.</small></span><input class="ac-toggle" type="checkbox" data-option="sound" '+(state.prefs.sound!==false?'checked':'')+'></label>'+
   '<label><span><strong>Music</strong><small>Play the Cosmic Radio soundtrack.</small></span><input class="ac-toggle" type="checkbox" data-option="music" '+(!state.prefs.ambientPaused?'checked':'')+'></label>'+
   '<button class="primary" data-ac-role="primary" data-save>Save settings</button><button data-ac-role="compact" data-back>Back</button></div>'+
   (showStep1?'<div class="setupStepBackRow"><button type="button" data-ac-role="compact" data-access-back>← Back to access options</button></div>':'')+
   (review?'<button class="setupCancel" data-cancel>Cancel</button>':'')+
   '<p class="muted setupFooterNote">You can change these preferences in Settings at any time.</p></div>';
   document.body.append(d);
   const cleanup=()=>{
     if(cleaned)return;cleaned=true;
     if(!audioCommitted){
       Object.assign(state.prefs,settingsSnapshot);
       applyPrefs();
       if(settingsSnapshot.ambientPaused)stopMusic();else startMusic();
       audioVolumePreview.music(previousAudio.volume);
       if(review)save('prefs');
     }
     d.remove();if(setupOpen===d)setupOpen=null
   };
   const close=()=>{d.close();cleanup()};
   d.addEventListener('close',cleanup,{once:true});
   d.addEventListener('input',e=>{
     if(e.target.matches('.setupLevel input'))e.target.nextElementSibling.value=e.target.value+'%';
     previewCustomSettings(e.target);
   });
   d.addEventListener('change',e=>previewCustomSettings(e.target));
   function previewCustomSettings(target){
     const option=target?.dataset?.option;
     if(!option||!d.querySelector('.setupOptions')||d.querySelector('.setupOptions').hidden)return;
     const checked=target.type==='checkbox'?target.checked:null;
     if(option==='immersive')state.prefs.immersiveView=checked;
     else if(option==='contrast')state.prefs.highContrast=checked;
     else if(option==='scale')state.prefs.textScale=Number(target.value)||100;
     else if(option==='dyslexicFont')state.prefs.dyslexicFont=checked;
     else if(option==='theme')state.prefs.appearanceTheme=target.value||'dark';
     else if(option==='motion'){
       state.prefs.motion=checked;state.prefs.travelMotion=checked;
       state.prefs.motionMode=checked?'full':'off';state.prefs.gameTransitions=checked?'full':'off';
     }else if(option==='sound')state.prefs.sound=checked;
     else if(option==='music')state.prefs.ambientPaused=!checked;
     else if(option==='volume'){state.prefs.volume=Number(target.value)||0;audioVolumePreview.music(state.prefs.volume)}
     else if(option==='fxVolume')state.prefs.fxVolume=Number(target.value)||0;
     else return;
     applyPrefs();
     if(option==='music'||option==='sound'){
       if(state.prefs.ambientPaused)stopMusic();else startMusic();
       if(option==='sound'&&state.prefs.sound)window.AtlasGameBridge?.sfx('click',{volume:(state.prefs.fxVolume||20)/100});
     }
   }
   async function finish(custom){
     const opt=id=>d.querySelector('[data-option="'+id+'"]').checked;
     const val=id=>d.querySelector('[data-option="'+id+'"]')?.value;
     const immersive=custom?opt('immersive'):true;
     if(!custom&&!review)state.prefs={...state.prefs,...defaults};
     for(const key of audioKeys)state.prefs[key]=Number(val(key));
     Object.assign(state.prefs,{
       highContrast:custom?opt('contrast'):false,
       textScale:custom?Number(val('scale')||100):100,
       dyslexicFont:custom?opt('dyslexicFont'):!!state.prefs.dyslexicFont,
       appearanceTheme:custom?(val('theme')||'dark'):'dark',
       motion:custom?opt('motion'):true,travelMotion:custom?opt('motion'):true,
       motionMode:custom&&!opt('motion')?'off':'full',gameTransitions:custom&&!opt('motion')?'off':'full',
       classicUi:false,boring:false,priorBoring:null,calm:false,sound:custom?opt('sound'):true,ambientPaused:custom?!opt('music'):false,
       immersiveView:immersive,tourSeen:true,setupUi:true});
     audioCommitted=true;
     document.documentElement.dataset.motionMode=state.prefs.motionMode;save();applyPrefs();close();
     // Request fullscreen within the trusted click handler.
     const displayReady=immersive ? enterImmersiveExperience()
       : document.fullscreenElement ? document.exitFullscreen().catch(()=>{}) : Promise.resolve();
     if(state.prefs.ambientPaused)stopMusic();else startMusic();
     if(!review&&catalog.some(b=>b.systemId==='ATLAS101')&&!state.prefs.tutorialPrompt){
       // Use the native welcome dialog for focus and background isolation.
       let timeout;
       try{
         await Promise.race([displayReady,new Promise(resolve=>{timeout=setTimeout(resolve,700)})]);
       }finally{clearTimeout(timeout)}
       if(view==='hub'&&$('modal').hidden&&!document.querySelector('dialog[open]')){
         OrbitUi.welcome();
         state.prefs.tutorialPrompt=true;
         save();
       }
     }
   }
   d.addEventListener('cancel',e=>{e.preventDefault();if(review)close()});
   const goStep2=()=>{
     const s1=d.querySelector('[data-setup-step="1"]'),s2=d.querySelector('[data-setup-step="2"]');
     if(s1)s1.hidden=true;
     if(s2)s2.hidden=false;
     d.setAttribute('aria-labelledby','setupTitle');
     d.scrollTop=0;
     d.querySelector('[data-recommended]')?.focus();
   };
   const goStep1=()=>{
     const s1=d.querySelector('[data-setup-step="1"]'),s2=d.querySelector('[data-setup-step="2"]');
     if(s2)s2.hidden=true;
     if(s1)s1.hidden=false;
     d.setAttribute('aria-labelledby','setupAccessTitle');
     d.scrollTop=0;
     d.querySelector('[data-access-install]')?.focus();
   };
   const showAccessStatus=(msg,showContinue=true)=>{
     const el=d.querySelector('.setupAccessStatus');
     if(!el)return;
     el.hidden=false;
     el.innerHTML=escape(msg)+(showContinue?' <button type="button" class="setupContinueInline" data-access-online>Continue to setup →</button>':'');
   };
   d.addEventListener('click',async e=>{
     if(e.target.closest('[data-access-install]')){
       if(window.AtlasInstallApp?.available()){
         const res=await window.AtlasInstallApp.install();
         if(res.installed){goStep2();return}
         showAccessStatus('Install prompt closed. You can install later from your browser menu or Settings.',true);
       }else{
         showAccessStatus('To install on this browser, use your browser menu (Install app, Add to Home Screen, or Add to Dock). You can also continue setup now.',true);
       }
     }else if(e.target.closest('[data-access-online]')){
       goStep2();
     }else if(e.target.closest('[data-access-zip]')){
       const zipUrl=portableURL;
       if(zipUrl){
         const a=document.createElement('a');a.href=zipUrl;a.download='';a.rel='noopener';document.body.append(a);a.click();a.remove();
         goStep2();
       }else{
         showAccessStatus('A portable download is unavailable on this host. Install the app for offline use or continue online.',true);
       }
     }else if(e.target.closest('[data-access-back]')){
       goStep1();
     }else if(e.target.closest('[data-recommended]'))finish(false);
     else if(e.target.closest('[data-custom-ui]')){
       d.querySelector('.setupChoicesUi').hidden=true;d.querySelector('.setupOptions').hidden=false;
       d.querySelector('[data-option]').focus();
     }else if(e.target.closest('[data-back]')){
       d.querySelector('.setupOptions').hidden=true;d.querySelector('.setupChoicesUi').hidden=false;
       d.querySelector('[data-custom-ui]').focus();
     }else if(e.target.closest('[data-save]'))finish(true);
     else if(e.target.closest('[data-cancel]'))close();
   });
   window.AtlasButtons?.refresh(d);
   d.showModal();
 }
 window.AtlasPreviewAccessStep=()=>setup(false,true);
 function openFlightSchool(){OrbitUi.school()}
 offerTour=function(){if(!state.prefs.tourSeen)setup()};
 // Capture review actions ahead of legacy setup handlers.
 window.addEventListener('click',e=>{
   if(e.target.closest('#skipTutorial')){e.preventDefault();e.stopImmediatePropagation();closeModal();openFlightSchool();return}
   if(e.target.closest('[data-setup]')){e.preventDefault();e.stopImmediatePropagation();setup(true)}
 },true);
 // One transition for every Cosmic Navigator destination.
 navigate=function(target){
   if(target==='break')target='hub';
   if(target===view||!['hub','supply','home','repo','arcade','graph','obs','settings'].includes(target))return;
   stopSpeech();
   const change=()=>{view=target;render();window.scrollTo(0,0)};
   if(state.prefs.calm||!state.prefs.motion){change();return}
   warpUi(change);
   const veil=document.querySelector('.warpUi');
   if(veil&&(target==='arcade'||view==='arcade'))veil.classList.add('arcadeUi');
 };
 const oldSettings=settingsHTML;
 settingsHTML=function(){
   const tmp=document.createElement('div');tmp.innerHTML=oldSettings();
   tmp.querySelector('.settingsIntroUi')?.remove();
   tmp.querySelector('.settingsPanelView')?.classList.add('settingsFlow');
   return tmp.innerHTML;
 };
 function help(){
   const topics=[
    ['Getting started','Choose a solar system in Expeditions, select Explore or Deep Dive and launch. Select a world on its star chart to open its lesson.'],
    ['Collecting knowledge','Read Core knowledge, explore the examples and answer the mission question. Correct answers recover fragments. Browse them in Knowledge.'],
    ['Notes and backups','Open Notes inside a lesson to save an observation. Export a backup in Settings → Data and storage before moving devices.'],
    ['Arcade','Select a cabinet to read its briefing, then start the mission. Cosmos may recommend a game at an expedition break once its material has been collected.'],
    ['Constellations','Open Constellations from the Cosmic Navigator. Select a star to inspect its connections.'],
    ['Patches and progress','Visit Observatory to see activity and recent patches. Open the collection to browse earned or locked patches.'],
    ['Settings and accessibility','Use Settings for colour, text size, motion, sound and immersive mode. The walkthrough and Flight School can be reopened there.'],
    ['Travel and motion','Full motion enables flight even when the device requests less motion. Follow device uses the system preference. Reduced skips travel. Off also removes ambient effects. Fragment Rush offers untimed practice.'],
    ['Troubleshooting','If a figure is missing, keep your progress and reinstall the matching official package. Check free browser storage and use the same browser profile. Export a backup before clearing storage.'],
    ['Music and themes','In Supply Station choose Install radio pack and select the ZIP or .atlasradio file. Replacing a pack replaces its credits. Remove it here, or read its credits in Settings. Choose built-in themes in Settings. External themes are reserved for a future release.'],
    ['Installing expeditions','Open Supply Station to add an expedition ZIP or scan the Atlas Cosmosis folder. For a manual download, save the original ZIP to your device first. Select Install expedition and choose the ZIP or .atlasexpedition file. Use a pack matching this release. You can remove installed copies in Settings. Keep each expedition folder intact.']
   ];
   const d=document.createElement('dialog');d.className='helpUi';d.setAttribute('aria-labelledby','helpTitle');
   d.innerHTML='<div class="helpHead"><div><p class="kicker">Cosmos Help</p><h2 id="helpTitle">What would you like to explore?</h2></div><button data-close-view aria-label="Close help">✕</button></div>'+
    '<label>Search topics<input type="search" placeholder="Try notes, patches or fullscreen"></label><div class="helpTopics"></div>'+
    '<button data-tour>Start walkthrough →</button>';
   const list=d.querySelector('.helpTopics'),input=d.querySelector('input');
   function draw(){const q=input.value.trim().toLowerCase(),items=topics.filter(x=>x.join(' ').toLowerCase().includes(q));
    list.innerHTML=items.length?items.map(([a,b])=>'<details><summary>'+escape(a)+'</summary><p>'+escape(b)+'</p></details>').join(''):'<p>No matching topics. Try another search.</p>'}
   input.oninput=draw;d.querySelector('[data-close-view]').onclick=()=>d.close();
   d.querySelector('[data-tour]').onclick=()=>{d.close();const b=document.createElement('button');b.dataset.tourUi='';document.body.append(b);b.click();b.remove()};
   d.addEventListener('close',()=>d.remove(),{once:true});document.body.append(d);draw();d.showModal();
 }
 window.addEventListener('click',e=>{
   if(e.target.closest('[data-openHelpDialog],#helpGlobal')){e.preventDefault();e.stopImmediatePropagation();help()}
 },true);
 window.AtlasExperience=Object.freeze({openFlightSchool});
})();

;'use strict';
function renderOfflineGuide(){return localStorage.getItem('atlas.strictOffline')==='1'}
function installGuide(){
 if(location.protocol==='file:')return '<h3>Portable edition</h3><p>This copy already works offline. Extract the folder and open Atlas.html directly whenever you want to use it, with no installer, terminal or extra software needed.</p><h3>Installed browser app</h3><p>To install Atlas Cosmosis as a browser app, open it from an authorised HTTPS address and choose Install app in your browser menu. The portable copy and an installed browser app keep separate browser storage, so export a backup in Settings before switching between them.</p>';
 return '<p>Save a copy for offline use, then reopen Atlas Cosmosis from this HTTPS address and choose Install app in your browser menu. Keep this address and browser profile to retain your progress, and export a backup before switching devices or copies.</p><button data-offline>Manage offline app</button>';
}
async function isOutsideHostOrigin(raw){
 if(renderOfflineGuide())return tell('Outside links are disabled in strict offline mode.');
 let url;
 try{url=new URL(raw)}catch{return}
 if(url.protocol!=='https:'||url.username||url.password)return;
 await AtlasButtons.confirm({title:'Open external website?',message:'You will connect to '+url.host+'. This website may collect information about your visit.\n'+url.href,accept:'Open website',onAccept:()=>window.open(url.href,'_blank','noopener,noreferrer')});
}
document.addEventListener('change',e=>{
 if(e.target.id==='strictPanel')localStorage.setItem('atlas.strictOffline',e.target.checked?'1':'0');
});
document.addEventListener('click',e=>{
 const link=e.target.closest('a[href]');
 if(link&&/^https?:/.test(link.protocol)&&link.origin!==location.origin){
  e.preventDefault();e.stopImmediatePropagation();if(e.isTrusted)isOutsideHostOrigin(link.href);return;
 }
 const button=e.target.closest('[data-audio]');if(!button)return;
 const action=button.dataset.audio;
 radioAction(action==='toggle'?(radioStateUi().paused?'play':'pause'):action);
 syncQuickRadio();
},true);
const priorSync=syncQuickRadio;
syncQuickRadio=function(){
 priorSync();const track=document.getElementById('trackPanel');
 if(track){
  track.textContent=radioStateUi().track||'Your onboard music library';
  track.closest('.radioPanel').querySelector('[data-audio=toggle]').textContent=radioStateUi().paused?'Play':'Pause';
 }
};
window.addEventListener('message',e=>{
 if(!active||e.source!==$('expedition').contentWindow||typeof e.data?.referencePanel!=='string')return;
 if(!Object.values(active.sources||{}).some(r=>Array.isArray(r)&&r[1]===e.data.referencePanel))return;
 isOutsideHostOrigin(e.data.referencePanel);
});
// Community archives provide JSON data. Only Atlas-owned renderers execute.
function buildLabManifest(markup){
 const match=markup.match(/<script\b[^>]*\bid=["']atlas-manifest-v2["'][^>]*>([\s\S]*?)<\/script>/i);
 if(!match)throw Error('Rebuild this expedition with the current Atlas Cosmosis kit.');
 return JSON.parse(match[1]);
}
function gameData(markup){
 const match=markup.match(/<script>\s*const\s+GAME\s*=\s*([\s\S]+?)\s*;?\s*<\/script>/i);
 if(!match)return ecologyGame(markup);
 const data=JSON.parse(match[1]);
 if(!['newsroom','network','resources','movement','classification','sequence'].includes(data.engineId)||!data.config)throw Error('Unsupported game engine');
 return data;
}
function checkLab(lab){
 if(!lab)return;
 const safeTags=/<\/?(?:article|section|details|summary|h[1-6]|p|em|strong|ul|ol|li|div|span|b|i|sup|sub|code|small|table|tr|td|th|tbody|thead|tfoot|caption)\s*>|<(?:br|hr)\s*\/?\s*>/gi;
 if(typeof lab.html!=='string')throw Error('This custom Lab requires executable or unsupported markup. Use an offline Atlas Cosmosis Lab with text and expandable sections.');
 const stripped=lab.html.replace(safeTags,'');
 if(/<\s*[a-zA-Z\/!?]|javascript\s*:/i.test(stripped))throw Error('This custom Lab requires executable or unsupported markup. Use an offline Atlas Cosmosis Lab with text and expandable sections.');
}
function fillLabTemplate(t,fields){return t.replace(/@@([A-Z]+)@@/g,(_,key)=>fields[key]??'')}
function parseLabJson(data){return JSON.stringify(data).replaceAll('<','\\u003c')}
function renderEdition(markup){
 const data=buildLabManifest(markup);checkLab(data.lab);
 const accent=safeColor(data.signature),hard=data.edition==='hardmode';
 const css=':root[data-system][data-edition]{--expedition-accent:'+(hard?'#e78ea3':accent)+';--heritage-accent:'+accent+';--edition-accent:'+(hard?'#c21842':accent)+'}';
 return fillLabTemplate(screensPanel.edition,{DATA:parseLabJson(data),TITLE:esc(data.title),ID:esc(data.code),LABEL:esc(data.editionLabel),PALETTE:css})
 .replace('data-edition="base"',hard?'data-edition="hardmode"':'data-edition="base"');
}
function renderGame(markup){
 const game=gameData(markup);
 if(game.legacy)return fillLabTemplate(screensPanel[game.legacy],Object.fromEntries(Object.entries(game.values).map(([k,v])=>[k,parseLabJson(v)])));
 return fillLabTemplate(screensPanel.game,{CONFIG:parseLabJson(game),ACCENT:safeColor(customSession?.g?.book?.signature),LOCALE:'en-AU'});
}
// Legacy Ecology games supply only their original lists and scenario values.
function ecologyGame(markup){
 const list=name=>{
  const m=markup.match(new RegExp('const\\s+'+name+'\\s*=\\s*(?:new Set\\()?([\\s\\S]*?)(?:\\))?;\\s*(?:const|let|function)'));
  const rows=m&&JSON.parse(m[1]);
  if(!Array.isArray(rows)||!rows.length)throw Error('Missing offline scenario data.');
  return rows;
 };
 if(/const\s+STORIES\s*=/.test(markup)){
  const stories=list('STORIES').map(s=>({...s,claim:s.copy||s.claim}));
  if(stories.length!==5)throw Error('CWN needs five stories.');
  return {engineId:'newsroom',title:'Cosmos World News · Planet Report',instructions:'Check the evidence and select the line to broadcast. Keep viewer trust above zero.',config:{stories}};
 }
 if(markup.includes('const SEASONS='))return {legacy:'capacity',values:{SEASONS:list('SEASONS')}};
 if(markup.includes('const NODES=')){
  const nodes=list('NODES').map(n=>({id:esc(String(n.id)),name:esc(String(n.name)),role:esc(String(n.role))}));
  return {legacy:'network',values:{NODES:nodes,VALID:list('VALID'),DISTURB:list('DISTURB')}};
 }
 if(!markup.includes('isSafeTree')||!markup.includes('stepHazards'))throw Error('This game requires a current Atlas Cosmosis data template.');
 const checks=[
  ['Canopy','In this reserve, gliders can cross gaps up to 30 m. Which gap is passable?','22 m','42 m','22 m falls within the crossing limit.'],
  ['Shelter','Which route offers cover throughout the crossing?','A continuous tree strip','An open verge','The strip provides cover between both patches.'],
  ['Repair','A road breaks the only route between two patches. What restores the link for a canopy traveller?','A canopy bridge across the break','A larger patch on one side','The bridge reconnects both sides.'],
  ['Detour','A fenced gap is closed. The north track reaches both patches. Which route is connected?','North track','Fenced gap','A route needs an accessible link at each end.'],
  ['Refuge','A traveller can move 40 m between shelters. Where should a refuge go along a 70 m gap?','At 35 m','At 10 m','Halfway leaves two 35 m legs. A 10 m stop leaves a 60 m leg.'],
  ['Monitoring','Which observation shows a marked animal used the corridor end to end?','The same tag recorded at entry then exit','More tracks near the entrance','The tag links both observations to the same animal.'],
  ['Bottleneck','Two routes share one bridge. What happens when it closes?','Both routes break','One route always remains','A shared crossing is a single point of failure.'],
  ['Restoration','Which repair makes the route resilient to one bridge closure?','Build a separate crossing','Widen the path to the same bridge','Independent crossings provide an alternative.'],
  ['Field review','Twelve entries and nine confirmed exits were recorded. What fraction of entries had a confirmed exit?','75%','90%','Nine divided by twelve is three quarters.']
 ];
 const maps=[['S.....G','..#....','.......'],['S.#...G','.......','....#..','.......'],['S..#...G','........','.#...#..','........']];
 const stops=[[[1,0],[3,0],[5,0]],[[1,0],[3,1],[5,0]],[[2,0],[4,1],[6,0]]];
 return {engineId:'movement',title:'Wildlife Corridor',instructions:'Link three habitats. Steer around moving hazards and solve each numbered field check before entering the green exit. Distances are simulated.',config:{maps:maps.map((rows,i)=>({rows,patrols:[[[2,rows.length-1],[3,rows.length-1],[4,rows.length-1],[3,rows.length-1]],...(i?[[[5,1],[6,1]]]:[]),...(i===2?[[[1,1],[1,2]]]:[])],checkpoints:stops[i].map((at,j)=>{
  const [label,prompt,yes,no,why]=checks[i*3+j],answer=[1,0,1,0,0,1,1,0,0][i*3+j];
  return {at,label,prompt,options:answer?[no,yes]:[yes,no],answer,why}
 })}))}};
}

;(()=>{
'use strict';
const deviceUi=matchMedia('(prefers-reduced-motion: reduce)');
const ATLAS_BUILD_VERSION='v4.6.1 (Pre-release)';
const ATLAS_RELEASE_CHANNEL='pre-release';
{const vm=document.getElementById('buildVersionMark');if(vm){const isPublic=ATLAS_RELEASE_CHANNEL==='public';vm.textContent=ATLAS_BUILD_VERSION;vm.hidden=isPublic;if(!isPublic&&/^https?:/i.test(location.protocol)){fetch('Release.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(d&&d.channel==='public')vm.hidden=true;else if(d&&d.build)vm.textContent='v'+String(d.build).replace(/^v/i,'')}).catch(()=>{})}}}
function motionChoice(){const p=state.prefs;return p.motionMode||(p.motion===false?'off':p.calm?'reduced':'full')}
function syncMotion(){
 const p=state.prefs,m=motionChoice(),eff=m==='device'?(deviceUi.matches?'reduced':'full'):m;
 Object.assign(p,{motion:eff==='full',travelMotion:eff==='full',calm:eff!=='full',gameTransitions:eff});
 document.documentElement.dataset.motionMode=eff;
 save();applyPrefs()
}
deviceUi.addEventListener('change',()=>{if(motionChoice()==='device')syncMotion()});
if(state.prefs.setupUi){if(!state.prefs.motionMode&&state.prefs.gameTransitions==='full')state.prefs.motionMode='full';syncMotion()}
else{const m=motionChoice(),eff=m==='device'?(deviceUi.matches?'reduced':'full'):m;document.documentElement.dataset.motionMode=eff}
const dest=[
 ['home','Expeditions','Choose a solar system to explore. Flight School is a good first stop.'],
 ['graph','Constellations','Every knowledge fragment becomes a star. Select a star outside the tour to see how your discoveries connect.'],
 ['repo','Knowledge','Find a fragment here when you want to revisit an idea or revise for a mission.'],
 ['supply','Supply Station','Add expeditions and music packs here. Once installed, you can use them offline.'],
 ['obs','Observatory','Check your progress and discover the mission patches you can earn.'],
 ['arcade','Arcade','Pick a cabinet to see how to play. Some games use knowledge from your expeditions.'],
 ['settings','Settings','Adjust sound, motion and text size, back up your progress or start this tour again.']
];
const mark='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Atlas Cosmosis"><path fill-rule="evenodd" fill="currentColor" d="M14 49L12 10Q12 6 16 8L37 19Q50 15 63 19L84 8Q88 6 88 10L86 37L77 41C67 22 24 23 23 54L23 61L15 64ZM21 78L30 75C46 83 76 78 78 60L88 56C87 86 47 100 21 78ZM20 18L29 23L21 30Z M80 18L71 23L79 30Z"/><path d="M86 32C109 26 97 46 52 62C5 79 -11 77 15 55" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" /><g transform="translate(48 45) scale(11)"><path fill-rule="evenodd" fill="currentColor" d="M0 -1 Q.08 -.09 1 0 Q.08 .09 0 1 Q-.08 .09 -1 0 Q-.08 -.09 0 -1"/></g></svg>',cover={ATLAS101:'school',ANAT101:'anatomy',ENVR111:'environment',HYDR311:'hydrology',ECOL101:'ecology',PLAN121:'planning'};
const hidden=()=>[...new Set((state.prefs.hiddenUi||[]).map(canonicalSystemId))],draw=v=>{view=v;render();scrollTo(0,0)};
function hide(id,value){const cid=canonicalSystemId(id);state.prefs.hiddenUi=[...new Set([...hidden().filter(x=>!sameSystemId(x,cid)),...(value?[cid]:[])])];save()}
let tour=false,seen=new Set(),clicks=0,selected='',mode='base',focusSchool=false,page=0,search='';
function popup(title,text,actions,tourCard=false){
 const el=document.createElement('dialog');el.className='popUi'+(tourCard?' tourView':'');
 el.innerHTML=`<div>${img('normal','small')}<strong>Cosmos</strong></div><h2>${esc(title)}</h2><p>${esc(text)}</p><div class="row"></div>`;
 actions.forEach(([label,fn,opt],i)=>{const button=document.createElement('button');const role=typeof opt==='string'?opt:opt?.role;if(role)button.dataset.acRole=role;else if(!i)button.className='primary';if((typeof opt==='object'&&opt?.fullWidth)||(actions.length>=3&&/^cancel$/i.test(String(label).trim())))button.classList.add('popCancelFull');button.textContent=label;button.onclick=()=>{el.close();el.remove();fn?.()};el.lastElementChild.append(button)});
 const buttons=[...el.lastElementChild.querySelectorAll('button')];
 const cancel=buttons.find(button=>/^cancel$/i.test(button.textContent.trim()));
 if(cancel&&buttons.some(button=>button.dataset.acRole?.startsWith('danger')))cancel.autofocus=true;
 const dismiss=()=>{
  if(cancel)cancel.click();
  else{el.close();el.remove()}
 };
 el.oncancel=e=>{e.preventDefault();dismiss()};
 el.addEventListener('keydown',e=>{
  if(e.key!=='Escape')return;
  e.preventDefault();
  e.stopPropagation();
  dismiss();
 });
 document.body.append(el);window.AtlasButtons?.refresh(el);el.showModal()
}
function school(){
 if(!$('modal').hidden)closeModal();if(removedCards.has('ATLAS101'))changeVisibility6(['ATLAS101'],true);tour=false;selected='';search='';page=0;hide('ATLAS101',false);focusSchool=true;draw('home');document.querySelector('[data-pick="ATLAS101"]')?.focus()
}
function leave(){
 tour=false;draw('hub');
 const f=catalog.find(b=>b.systemId==='ATLAS101'&&b.edition==='base');
 if(f&&earned(f).length<f.total)popup('Ready for Flight School?','I’ll point out the expedition. Select the glowing card when you’re ready for take-off.',[['Show Flight School',school],['Stay home']])
}
function start(){
 if(!$('modal').hidden)closeModal();seen.clear();tour=true;selected='';draw('hub')
}
function visit(id){
 if(!tour){if(id==='settings')settingsModal();else navigate(id);return}
 const [,name,desc]=dest.find(d=>d[0]===id);
 draw(id);popup(name,desc,[['Got it',()=>{seen.add(id);if(seen.size===dest.length)leave();else draw('hub')}],['Exit walkthrough',leave]],true)
}
window.OrbitUi={school,isTour(){return !!tour},start(){if(state.prefs.classicUi){view='hub';render();return}start()},welcome(){if(state.prefs.classicUi){view='hub';render();return}popup('Oh, good! You’re here!','I’m Cosmos. I’ve got a universe of knowledge to explore, and that’s a big job for one cat! Every discovery adds a star to our constellation. Let’s see how much of the sky you can light up. You can replay this tour in Settings.',[['Lead the way, Cosmos',start],['Let me explore',()=>{}]])}};

const AtlasRecoveryUi = (() => {
 const countWords = {2:'Two',3:'Three',4:'Four',5:'Five'};
 function hasProgressFor(systemId) {
  const sid = canonicalSystemId(systemId);
  for (const [k, s] of Object.entries(snapshots || {})) {
   if (!sameSystemId(k.split(':')[0], sid)) continue;
   if ((s?.ids?.length || 0) > 0 || (s?.seen?.length || 0) > 0 || Object.keys(s?.notes || {}).length > 0) return true;
  }
  for (const k of Object.keys(earnedArchive9 || {})) {
   if (sameSystemId(k.split(':')[0], sid) && (earnedArchive9[k]?.pages?.length || 0) > 0) return true;
  }
  for (const r of (records || [])) {
   if (typeof r?.game === 'string' && sameSystemId(r.game.split(':')[0], sid)) return true;
   if (typeof r?.key === 'string' && sameSystemId(r.key.split(':')[0], sid)) return true;
  }
  return false;
 }
 function statusLabel(status) {
  if (status === 'update_required') return 'Update required';
  if (status === 'retry_needed') return 'Retry needed';
  return 'Unreadable copy';
 }
 function render(context) {
  if (typeof AtlasLocalPackages === 'undefined' || !AtlasLocalPackages.getIssues) return '';
  const issues = AtlasLocalPackages.getIssues();
  const pendingItems = AtlasLocalPackages.getPendingItems ? AtlasLocalPackages.getPendingItems() : [];
  const storageErr = AtlasLocalPackages.getStorageError ? AtlasLocalPackages.getStorageError() : '';
  if (!issues.length && !storageErr && !pendingItems.length) return '';
  const parts = [];
  if (pendingItems.length) {
   const names = pendingItems.map(x => esc(x.title)).join(', ');
   const pText = pendingItems.length === 1
    ? `Checking saved expedition: ${names}.`
    : `Checking ${pendingItems.length} saved expeditions: ${names}.`;
   parts.push(`<div class="recoveryPending" role="status"><span class="recoveryBadge recoveryBadge--pending">Checking</span><span>${pText}</span></div>`);
  }
  if (storageErr) {
   parts.push(`<div class="recoverySummary" role="status"><div><strong>Saved expedition storage needs attention.</strong><p>${esc(storageErr)} Bundled expeditions remain available.</p></div><div class="recoveryActions"><button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" data-recovery-retry-all>Retry storage</button></div></div>`);
  }
  if (issues.length > 1) {
   const anyProgress = issues.some(item => hasProgressFor(item.id));
   const lead = (countWords[issues.length] || String(issues.length)) + ' expeditions need attention.';
   const tail = anyProgress ? ' Your saved progress is still here.' : ' Bundled expeditions remain ready to use.';
   parts.push(`<div class="recoverySummary" role="status"><div><strong>${esc(lead + tail)}</strong><p>Repair or replace each affected copy below without losing other courses.</p></div></div>`);
  }
  if (issues.length) {
   parts.push(`<div class="recoveryList">${issues.map(item => {
    const hasProg = hasProgressFor(item.id);
    const progNote = hasProg ? ' Your saved progress is still here.' : '';
    const showSupply = item.isOfficial && context !== 'supply';
    return `<article class="recoveryRow" data-recovery-id="${esc(item.id)}" data-recovery-status="${esc(item.status)}">
     <div class="recoveryMeta">
      <div class="recoveryHead"><strong>${esc(item.title)}</strong><span class="recoveryBadge recoveryBadge--${esc(item.status)}">${esc(statusLabel(item.status))}</span></div>
      <p>${esc(item.reason + progNote)}</p>
     </div>
     <div class="recoveryActions">
      <button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" data-recovery-retry="${esc(item.id)}" ${item.busy ? 'disabled' : ''}>${item.busy ? 'Retrying...' : 'Retry'}</button>
      <button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" data-recovery-replace="${esc(item.id)}" ${item.busy ? 'disabled' : ''}>Select replacement</button>
      ${showSupply ? `<button type="button" class="ac-btn ac-btn--quiet" data-ac-role="quiet" data-recovery-supply="${esc(item.id)}">Open Supply Station</button>` : ''}
      <button type="button" class="ac-btn ac-btn--quiet" data-ac-role="danger" data-recovery-remove="${esc(item.id)}" ${item.busy ? 'disabled' : ''}>Remove copy</button>
     </div>
    </article>`;
   }).join('')}</div>`);
  }
  return `<section class="recoveryPanel" aria-label="Saved expedition recovery">${parts.join('')}</section>`;
 }
 return Object.freeze({render, hasProgressFor});
})();
window.AtlasRecoveryUi = AtlasRecoveryUi;

hubUi=function(){if(typeof AtlasLocalPackages!=='undefined'&&AtlasLocalPackages.flushDeferred)AtlasLocalPackages.flushDeferred();
 if(state.prefs.classicUi){const cn3Colors={ANAT101:['#1fb56f','#4ade98'],ASTR101:['#5358be','#8681d0'],DINO101:['#2a7448','#5bbf87'],ECOL101:['#34d399','#6ee7b7'],ENVR111:['#a5e7c3','#c3f3d9'],GEO101:['#25a3b2','#67d4e0'],HYDR311:['#72cddd','#9be3ef'],INFR237:['#d97136','#e3a36c'],MEDI101:['#7a2e6e','#d692af'],PLAN121:['#f59e0b','#fbbf24'],ATLAS101:['#b54cff','#e2a6ff']};const cn3Tone=(id,b)=>{const k=String(id||'').toUpperCase().replace(/[^A-Z0-9]/g,'');if(cn3Colors[k])return cn3Colors[k];return [safeColor(b?.appearance?.primary||'#5358be'),safeColor(b?.appearance?.accent||'#8681d0')]};const hiddenSet=new Set(hidden());const sysList=(typeof systems==='function'?systems():[]).filter(([id])=>!hiddenSet.has(id));const expRows=sysList.map(([id,bs])=>{const base=bs.find(b=>b.edition==='base')||bs[0];const rec=earned(base).length,tot=base.total||base.pages?.length||0,pct=tot?Math.min(100,Math.round(100*rec/tot)):0;const cov=typeof coverURL==='function'?coverURL(id):'';const status=pct>=100?'Completed':rec>0?'In progress':'Not started';const tone=pct>=100?'done':rec>0?'active':'new';const [c,e]=cn3Tone(id,base);return {id,book:base,name:base.systemName||id,rec,tot,pct,planets:base.planets?.length||0,cov,status,tone,c,e}});const totalRec=expRows.reduce((s,c)=>s+c.rec,0),totalAll=expRows.reduce((s,c)=>s+c.tot,0),overallPct=totalAll?Math.min(100,Math.round(100*totalRec/totalAll)):0;const frags=typeof fragmentsUi==='function'?fragmentsUi().length:totalRec;const rankObj=typeof getExplorerRank==='function'?getExplorerRank(frags):{name:'Explorer'};const resumeRow=(last&&expRows.find(c=>c.book.id===last.id))||expRows.find(c=>c.rec>0&&c.rec<c.tot)||expRows.find(c=>c.rec<c.tot)||expRows[0];const dockItems=[['repo','Knowledge Archive','Fragments, notes & glossary','Assets/Shared/Navigator/knowledge.webp','#38bdf8'],['graph','Constellations','3D concept star map','Assets/Shared/Navigator/constellations.webp','#a855f7'],['obs','Observatory','Milestones & patches','Assets/Shared/Navigator/observatory.webp','#f59e0b'],['arcade','Cosmic Arcade','Cabinets & review games','Assets/Shared/Navigator/arcade.webp','#f472b6'],['supply','Supply Station','Expeditions, music & themes','Assets/Shared/Navigator/supply.webp','#2dd4bf'],['settings','Settings','Display, audio & backups','Assets/Shared/Navigator/expeditions.webp','#94a3b8']];const artFallback=(c)=>`<span class="cn3Fallback" aria-hidden="true">${esc((c.id||'AC').slice(0,8))}</span>`;const heroHtml=resumeRow?`<section class="cn3Hero" aria-labelledby="cn3HeroHead" style="--c:${resumeRow.c};--e:${resumeRow.e}"><div class="cn3HeroArt" aria-hidden="true">${resumeRow.cov?`<img src="${esc(resumeRow.cov)}" alt="">`:artFallback(resumeRow)}</div><div class="cn3HeroBody"><div class="cn3HeroMeta"><span class="cn3Rank">${esc(rankObj.name)}</span><span>${overallPct}% overall mastery</span><span>${totalRec} / ${totalAll} fragments</span></div><h1 id="cn3HeroHead">${resumeRow.rec>0?'Continue ':'Start '}${esc(resumeRow.name)}</h1><p>${resumeRow.planets} ${resumeRow.planets===1?'planet':'planets'} · ${resumeRow.rec} of ${resumeRow.tot} fragments recovered. Pick up right where you left off or jump to any destination below.</p><div class="cn3HeroBar" aria-hidden="true"><span style="width:${resumeRow.pct}%"></span></div><div class="cn3HeroBtns"><button type="button" class="cn3Launch" data-launch="${esc(resumeRow.book.id)}">${resumeRow.rec>0?'Continue Expedition':'Start Expedition'} &rarr;</button><button type="button" class="cn3SubBtn" data-visit="supply">Browse Supply Station</button></div></div></section>`:`<section class="cn3Hero cn3HeroEmpty" aria-labelledby="cn3HeroHead" style="--c:#5358be;--e:#8681d0"><div class="cn3HeroBody"><div class="cn3HeroMeta"><span class="cn3Rank">${esc(rankObj.name)}</span><span>Atlas Cosmosis Classic Home</span></div><h1 id="cn3HeroHead">Welcome to Atlas Cosmosis</h1><p>Install an Expedition from Supply Station to begin your journey across the universe.</p><div class="cn3HeroBtns"><button type="button" class="cn3Launch" data-visit="supply">Open Supply Station &rarr;</button></div></div></section>`;const dockHtml=dockItems.map(([id,name,desc,icon,col])=>`<button type="button" class="cn3DockItem" data-visit="${id}" style="--t:${col}"><span class="cn3DockIcon"><img src="${icon}" alt="" loading="lazy"></span><strong>${esc(name)}</strong><small>${esc(desc)}</small></button>`).join('');const cardsHtml=expRows.length?expRows.map(c=>`<article class="cn3Card" style="--c:${c.c};--e:${c.e}"><div class="cn3Art">${c.cov?`<img src="${esc(c.cov)}" alt="" loading="lazy">`:artFallback(c)}<span class="cn3Badge">${esc(c.id)}</span></div><div class="cn3Copy"><strong>${esc(c.name)}</strong><small>${c.planets} ${c.planets===1?'planet':'planets'} · ${c.rec}/${c.tot} fragments</small><div class="cn3Bar" aria-hidden="true"><span style="width:${c.pct}%"></span></div><div class="cn3Foot"><span>${esc(c.status)}</span><button type="button" class="cn3Go" data-launch="${esc(c.book.id)}">${c.pct>=100?'Review':c.rec>0?'Resume':'Start'} &rarr;</button></div></div></article>`).join(''):'<p class="cn3EmptyMsg">No active Expeditions yet. Open Supply Station to install your first Expedition.</p>';return `<section class="classicHome cn3Home" aria-label="Atlas Cosmosis Classic Home">${heroHtml}<div class="cn3SecHead"><h2>Explore Atlas Cosmosis</h2></div><div class="cn3Dock" role="navigation" aria-label="Atlas Cosmosis destinations">${dockHtml}</div><div class="cn3SecHead"><h2>My Expeditions</h2><button type="button" class="cn3All" data-visit="home">Manage all &rsaquo;</button></div><div class="cn3ExpGrid${expRows.length===1?' cn3Single':''}">${cardsHtml}</div>${typeof AtlasRecoveryUi!=='undefined'?AtlasRecoveryUi.render('home'):''}</section>`;}
 return `<section class="navigatorUi" aria-label="Cosmic Navigator"><div class="markUi">${mark} Atlas Cosmosis</div>
 <div class="orbitsUi"><svg viewBox="0 0 900 550" preserveAspectRatio="none" fill="none" stroke="currentColor" aria-hidden="true"><ellipse cx="450" cy="275" rx="346" ry="207" stroke-dasharray="3 8"/><ellipse cx="450" cy="275" rx="252" ry="130" transform="rotate(-17 450 275)"/><ellipse cx="450" cy="275" rx="183" ry="146" stroke-dasharray="1 6"/></svg>
 <button data-cat-ui aria-label="Cosmos">${img('normal')}</button>
 ${dest.slice(0,6).map(([id,name],i)=>`<button data-visit="${id}" class="${tour&&!seen.has(id)?'tour-unvisited':''}" style="left:${[50,22,78,50,22,78][i]}%;top:${[16,33,68,84,68,33][i]}%" ${tour&&seen.has(id)?'disabled':''}><img decoding="sync" src="Assets/Shared/Navigator/${['expeditions','constellations','knowledge','supply','observatory','arcade'][i]}.webp" alt=""><span>${tour&&seen.has(id)?'✓ ':''}${name}</span></button>`).join('')}</div>
 ${tour?`<div class="tourBar">Pick a destination · ${seen.size}/7 <button data-visit="settings" class="${!seen.has('settings')?'tour-unvisited':''}" ${seen.has('settings')?'disabled':''}>Settings</button><button data-leave>Exit walkthrough</button></div>`:''}</section>`
};
const coversPanel=new Map();
function coverURL(id){
 const info=knownPackage5(id);
 const base='Expeditions/'+info?.directory+'/';
 for(const name of ['Assets/Cover.webp','Assets/cover.webp','Assets/Cover.png','Assets/cover.png','Assets/Cover.svg','Assets/cover.svg','Assets/Cover.jpg','Assets/Cover.jpeg','Cover.webp','cover.webp']){
   const blob=sharedFiles.get(base+name);
   if(!blob)continue;
   const cached=coversPanel.get(id);
   if(cached?.blob===blob)return cached.url;
   if(cached)URL.revokeObjectURL(cached.url);
   const url=URL.createObjectURL(blob.slice(0,blob.size,name.endsWith('.png')?'image/png':name.endsWith('.svg')?'image/svg+xml':/\.jpe?g$/.test(name)?'image/jpeg':'image/webp'));
   coversPanel.set(id,{blob,url});
   return url;
 }
 return 'Assets/Orbit/'+(cover[id]||'school')+'.webp';
}
home=function(){
 let groups=systems().filter(([id])=>!hidden().includes(id));
 if(focusSchool)groups.sort(([a],[b])=>Number(b==='ATLAS101')-Number(a==='ATLAS101'));
 const all=groups.length;
 const current=groups.find(([id])=>id===selected);
 if(current){
  const [id,bs]=current,b=bs.find(x=>x.edition===mode)||bs[0],n=earned(b).length;
  const collected=new Set(earned(b).map(x=>x.id));
  const status=n===+b.total?'Revisit':snap(b).seen?.length?'Resume':'Launch';
  return `<section class="libraryUi briefingSlot">
  <div class="briefTools"><button data-back-ui>← All expeditions</button><button data-manage="${esc(id)}" aria-label="Manage expedition">•••</button></div>
  <article class="missionPanel" style="--edge:${b.edition==='hardmode'?'#ff8596':safeColor(systemColor(b))}">
  <div class="vista"><img src="${coverURL(id)}" alt=""></div>
  <div class="briefCopy"><small>${esc(id)} &nbsp; / &nbsp; ${b.planets.length} planets</small><h1>${esc(b.systemName)}</h1>
  <div class="modesPanel" role="group" aria-label="Edition">${bs.map(x=>`<button data-mode-ui="${esc(x.edition)}" aria-pressed="${x.id===b.id}">${x.edition==='base'?'Explore':'Deep Dive'}</button>`).join('')}</div>
  <div class="fragmentPanel"><span>${n} of ${b.total} fragments</span><strong>${Math.floor(100*n/b.total)}%</strong></div>${bar(n,b.total)}
  <div class="actionsPanel"><button class="primary" data-launch="${esc(b.id)}">${status} expedition →</button><button data-info="${esc(b.id)}">Details</button></div>
  </div></article>
  <h2>Planet overview</h2><div class="planetsPanel">${b.planets.map(p=>{
   const ps=b.pages.filter(x=>String(x.planetId)===String(p.id)),k=ps.filter(x=>collected.has(x.id)).length;
   const dest=ps.find(x=>!collected.has(x.id))||ps[0];
   return `<button data-launch="${esc(b.id)}" data-page="${esc(dest?.id||'')}" style="--planet:${safeColor(p.color)}"><i></i><span>${esc(p.name)}</span><small>${k&&k===ps.length?'✓ ':''}${k}/${ps.length}</small></button>`
  }).join('')}</div></section>`

 }
 groups=groups.filter(([id,bs])=>(id+' '+bs[0].systemName).toLowerCase().includes(search.toLowerCase()));
 page=Math.min(page,Math.max(0,Math.ceil(groups.length/8)-1));
 const et1Colors = {
  ANAT101:['#1fb56f','#4ade98'], ASTR101:['#5358be','#8681d0'], DINO101:['#2a7448','#5bbf87'],
  ECOL101:['#34d399','#6ee7b7'], ENVR111:['#a5e7c3','#c3f3d9'], GEO101:['#25a3b2','#67d4e0'],
  HYDR311:['#72cddd','#9be3ef'], INFR237:['#d97136','#e3a36c'], MEDI101:['#7a2e6e','#d692af'],
  PLAN121:['#f59e0b','#fbbf24'], ATLAS101:['#b54cff','#e2a6ff']
 };
 return `<section class="libraryUi shelfET1"><header class="expBooth et1Header"><div class="et1Brand"><img class="et1BrandIcon" src="Assets/Shared/Navigator/expeditions.webp" alt=""><div><span class="expBoothKicker et1Kicker">ATLAS COSMOSIS &middot; TICKET DESK</span><h1 class="et1Title">Expeditions</h1></div></div><div class="et1HdrActions"><span class="et1CountPill"><strong>${all}</strong> ready</span><button type="button" class="expBoothBtn et1MoreBtn" data-visit="supply">More expeditions &rsaquo;</button></div></header>
 ${focusSchool?'<p class="et1Hint">Select Cosmos Flight School below to begin.</p>':''}
 ${AtlasRecoveryUi.render('home')}
 ${all>6?`<input type="search" aria-label="Search expeditions" placeholder="Find an expedition" id="findUi" class="et1Search" value="${esc(search)}">`:''}
 <div class="shelfUi et1Grid ${all===1?'singleUi':''}">${groups.slice(page*8,page*8+8).map(([id,bs])=>{
 const b=bs.find(x=>x.edition==='base')||bs[0],n=earned(b).length,pct=b.total?Math.min(100,Math.round(100*n/b.total)):0;
 const edLabel=bs.length>1?[...new Set(bs.map(x=>x.edition==='base'?'Explore':'Deep Dive'))].join(' & '):(b.edition==='base'?'Explore':'Deep Dive');
 const key=String(id||'').toUpperCase().split(/[-_\s]/)[0];
 const [c,e]=et1Colors[key]||[safeColor(systemColor(b)),safeColor(systemColor(b))];
 const cta=n>=+b.total?'Revisit':(snap(b).seen?.length||n)?'Resume':(id==='ATLAS101'?'Fly with Cosmos':'Launch');
 return `<button data-complete="${bs.every(x=>earned(x).length>=+x.total)?'both':bs.some(x=>earned(x).length>=+x.total)?'one':'none'}" data-pick="${esc(id)}" class="et1Ticket ${focusSchool&&id==='ATLAS101'?'beaconUi':''}" style="--edge:${e};--ticket:${c};--c:${c};--e:${e}"><span class="coverFade et1Fade" aria-hidden="true"><img src="${coverURL(id)}" alt=""></span><span class="cardCopy et1Body"><small class="et1KickerTxt">${esc(id)} &middot; ${edLabel}${bs.every(x=>earned(x).length>=+x.total)?' &middot; ✦ Complete':bs.some(x=>earned(x).length>=+x.total)?' &middot; ★ One complete':''}</small><strong class="et1Name">${esc(b.systemName)}</strong><span class="et1BarTrack"><span class="et1BarFill" style="width:${pct}%"></span></span><span class="et1Foot"><span class="et1Meta">${b.planets.length} planets &middot; ${n}/${b.total} fragments</span><b class="et1Cta">${cta} &rarr;</b></span></span><span class="ticketStub et1Stub" aria-hidden="true">COSMOS <span>${esc(id)}</span></span></button>`
 }).join('')||'<p>No expeditions to show. Check hidden expeditions in Settings or open the Supply Station.</p>'}</div>
 ${page||(page+1)*8<groups.length?`<div class="row et1Pager">${page?'<button data-prev>Previous</button>':''}${(page+1)*8<groups.length?'<button data-next>Next</button>':''}</div>`:''}</section>`
};
document.addEventListener('input',e=>{if(e.target.id==='findUi'){search=e.target.value;page=0;render();$('findUi').focus()}});
let removingInstalledExpedition=false;
window.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;const v=btn.dataset;
 if(tour&&view==='hub'&&!btn.closest('dialog')&&!('visit'in v||'leaveUi'in v)){e.stopImmediatePropagation();e.preventDefault();if(btn.id==='floatGear')visit('settings');return}
 if('delete'in v){
 const id=canonicalSystemId(v.delete);
 const books=[...availableDeck.values()].filter(b=>sameSystemId(b.systemId,id)&&scannedFiles.has(b.id));
 if(!books.length){tell('This installed copy is no longer available. Reopen Settings to refresh the list.');return}
 if(active){
  popup('Return to Atlas Cosmosis?', 'Your current expedition will close so you can manage installed copies in Settings.', [
   ['Cancel',null,{role:'compact'}],
   ['Return to Data & storage',()=>{
    const reopen=()=>settingsModal(7,undefined,'[data-delete="'+CSS.escape(id)+'"]');
    if(!active){reopen();return}
    window.addEventListener('atlas-flight-ended',reopen,{once:true});
    closeModal();
    returnFlight();
   },{role:'primary'}]
  ]);
  return;
 }
 const remove=async clear=>{
  if(removingInstalledExpedition)return;
  removingInstalledExpedition=true;
  const rawIds=[...new Set(books.map(b=>b.systemId))];
  let resetRejected=false;
  try{
   if(!save()){tell(profileSaveRecoveryMessage('Removal'));return}
   await AtlasLocalPackages.uninstall(rawIds,clear?()=>{
    const prepared=resetDialog(books.map(b=>b.id),true,false,false,true);
    resetRejected=!prepared;
    return prepared;
   }:null);
   for(const rid of new Set([...rawIds,id]))forgetExpeditionCatalogueHash(rid);
  }catch(error){
   if(!resetRejected)tell(error?.message?.startsWith('The package was kept')?error.message:'The installed copy could not be removed. Check browser storage, then try again.');
   return;
  }finally{removingInstalledExpedition=false}
 for(const b of books){scannedFiles.delete(b.id);availableDeck.delete(b.id)}
 for(const rid of [...rawIds,id]){const pkg=knownPackage5(rid);if(pkg)for(const key of sharedFiles.keys())if(key.startsWith('Expeditions/'+pkg.directory+'/'))sharedFiles.delete(key)}
 for(const rid of [...rawIds,id])if(coversPanel.has(rid)){URL.revokeObjectURL(coversPanel.get(rid).url);coversPanel.delete(rid)}
 hide(id,false);filterCatalog();selected='';closeModal();draw('home');tell('Installed copy removed. Files in your folders are unchanged.')
 };
 popup('Remove '+id+' from this browser?','Your fragments stay in Knowledge unless you also reset progress. Bundled files remain on disk.',[['Delete and keep fragments',()=>remove(false),{role:'danger'}],['Also reset progress',()=>popup('Reset both modes?','This also clears earned fragments and results for this expedition. Notes are kept.',[['Cancel',null,{role:'compact'}],['Delete and reset',()=>remove(true),{role:'danger-solid'}]]),{role:'danger-solid'}],['Cancel',null,{role:'compact',fullWidth:true}]])
 }
 else if('visit'in v)visit(v.visit);
 else if('leave'in v||'leaveUi'in v)leave();
 else if('tourUi'in v)start();
 else if('tutorialUi'in v)school();
 else if('catUi'in v){
  clicks++;
  if(clicks===7)openTabby();
  else if(clicks===13){openAurora();clicks=0}
 }
 else if('pick'in v){selected=v.pick;focusSchool=false;mode='base';draw('home');document.querySelector('[data-mode-ui]')?.focus({preventScroll:true})}
 else if('modeUi'in v){mode=v.modeUi;render();document.querySelector('[data-mode-ui][aria-pressed=true]')?.focus()}
 else if('backUi'in v){selected='';draw('home')}
 else if('manage'in v||'managePanel'in v){
 const id=v.manage??v.managePanel;
 const actions=[['Hide expedition',()=>{hide(id,true);selected='';draw('home')}]];
 if(systems().find(([k])=>k===id)?.[1].some(x=>scannedFiles.has(x.id)))actions.push(['Remove from device',()=>{const b=document.createElement('button');b.dataset.delete=id;document.body.append(b);b.click();b.remove()}]);
 popup('Manage '+id,'Hidden expeditions can be restored in Settings under Data and storage.',[...actions,['Cancel']])
 }
 else if('hideUi'in v)popup('Hide this expedition?','Restore it in Settings under Data and storage. Your fragments stay in Knowledge.',[['Hide',()=>{hide(v.hideUi,true);selected='';draw('home')}],['Cancel']]);
 else if('show'in v||'showUi'in v){hide(v.show??v.showUi,false);const row=btn.closest('.storageRow')||btn,list=row.parentElement;row.remove();if(list&&list.classList.contains('storageList')&&!list.children.length)list.outerHTML='<p class="muted">No hidden expeditions.</p>';if(view==='home')render()}
 else if('prev'in v||'prevUi'in v||'next'in v||'nextPanel'in v){page+=('prev'in v||'prevUi'in v)?-1:1;draw('home')}
 else if('recoveryRetryAll'in v){AtlasLocalPackages.retry().then(()=>{document.querySelector('.recoveryPanel, .expBooth h1')?.focus?.()})}
 else if('recoveryRetry'in v){const rid=v.recoveryRetry;AtlasLocalPackages.retry(rid).then(res=>{if(res?.ok){tell(rid+' restored.');document.querySelector('[data-pick="'+rid+'"]')?.focus({preventScroll:true})}else{tell('Retry finished: '+rid+' still needs attention.');document.querySelector('[data-recovery-retry="'+rid+'"]')?.focus({preventScroll:true})}})}
 else if('recoveryReplace'in v){const rid=v.recoveryReplace;const issue=(AtlasLocalPackages.getIssues?.()||[]).find(x=>x.id===rid);AtlasUi.supply({systemId:issue?.expectedSystemId||rid,editions:issue?.expectedEditions||null,title:issue?.title||rid})}
 else if('recoverySupply'in v){visit('supply')}
 else if('recoveryRemove'in v){const rid=v.recoveryRemove;popup('Remove damaged copy of '+rid+'?','This removes the stored package copy from this browser. Your saved fragments and notes are kept.',[['Remove copy',async()=>{try{await AtlasLocalPackages.uninstall(rid);forgetExpeditionCatalogueHash(rid);tell('Stored copy removed. Your saved progress was kept.');document.querySelector('.recoveryPanel, .expBooth h1')?.focus?.()}catch{tell('Stored copy could not be removed.')}},{role:'danger'}],['Cancel',null,{role:'compact'}]])}
 else if('add'in v||'addPanel'in v)AtlasUi.supply();
 else if('removeUi'in v)window.removeRadio();else if('radio'in v||'radioView'in v)window.addRadio();
 else if(v.launch&&selected==='ATLAS101'&&mode==='hardmode'&&!btn.dataset.force&&catalog.some(b=>b.systemId==='ATLAS101'&&b.edition==='base'&&earned(b).length<b.total))popup('First flight?','Cosmos recommends Explore for your first trip. You can still choose Deep Dive.',[['Choose Explore',()=>{mode='base';render()}],['Launch Deep Dive',()=>{btn.dataset.force='yes';btn.click()}],['Cancel']]);
 else return;
 e.stopImmediatePropagation();e.preventDefault()
},true);
function expeditionSettingsTitle(title,id){
 const name=String(title||id);
 const prefix=name.slice(0,id.length);
 if(prefix.toUpperCase()!==id)return name;
 const suffix=name.slice(id.length);
 return /^\s*[·:–—-]/.test(suffix)?suffix.replace(/^\s*[·:–—-]\s*/,'').trim()||id:name;
}
const prevSettings=settingsHTML;
settingsHTML=function(){
 const box=document.createElement('div');box.innerHTML=prevSettings();
 const sections=box.querySelectorAll('.categoryBody');
 if(!sections.length)return box.innerHTML;
 const pick=box.querySelector('[data-pref=motion]');
 if(pick){
 const row=pick.closest('label');
 row.innerHTML='<span><strong>Motion and travel</strong><small>Full motion overrides device preferences.</small></span><select class="ac-select" id="motionMode">'+Object.entries({full:'Full motion',reduced:'Reduced',off:'Off',device:'Follow device'}).map(([v,l])=>'<option value="'+v+'" '+(motionChoice()===v?'selected':'')+'>'+l+'</option>').join('')+'</select>';
 for(const el of box.querySelectorAll('[data-pref=calm],[data-pref=travelMotion],#gameTransitionModePanel'))el.closest('label')?.remove()
 }
 sections[0].insertAdjacentHTML('afterbegin',[['showSchool','Keep Flight School stars after earning five other fragments'],['dyslexicFont','OpenDyslexic'],['monoUi','Black and white'],['classicUi','Classic navigation']].map(([key,label])=>`<label class="settingUi">${label}<input type="checkbox" data-opt="${key}" ${state.prefs[key]?'checked':''}></label>`).join(''));
 const hiddenIds=hidden();
 const hiddenCard='<section class="settingsSectionUi"><h3>Hidden expeditions</h3>'+(hiddenIds.length?'<div class="storageList">'+hiddenIds.map(id=>{const sys=systems().find(([k])=>k===id);const title=sys?.[1]?.[0]?.systemName||id;return '<div class="storageRow"><span><strong>'+esc(title)+'</strong><small>'+esc(id)+'</small></span><button data-show="'+esc(id)+'" data-ac-role="compact">Show</button></div>'}).join('')+'</div>':'<p class="muted">No hidden expeditions.</p>')+'</section>';
 sections[sections.length-1].insertAdjacentHTML('afterbegin',hiddenCard);
 const installed=new Map();
 for(const book of availableDeck.values()){
  const id=canonicalSystemId(book.systemId);
  if(id!=='ATLAS101'&&scannedFiles.has(book.id)&&!installed.has(id))installed.set(id,book);
 }
 const packageNotice=AtlasLocalPackages.getPendingIds().length
  ? '<p role="status">Checking installed copies. Reopen Data &amp; storage if this list is still loading.</p>' : '';
 if(installed.size||packageNotice){
  const installedCard='<section class="settingsSectionUi"><h3>Installed expeditions</h3><p>Remove locally stored copies from this browser. Bundled folder files are unchanged.</p>'+packageNotice+'<div class="storageList">'+[...installed].map(([id,book])=>'<div class="storageRow"><span><strong>'+esc(expeditionSettingsTitle(book.systemName,id))+'</strong><small>'+esc(id)+'</small></span><button data-delete="'+esc(id)+'" data-ac-role="danger">Delete</button></div>').join('')+'</div></section>';
  sections[sections.length-1].insertAdjacentHTML('afterbegin',installedCard);
 }
 box.firstElementChild.insertAdjacentHTML('beforeend',`<details class="settingsCategory"><summary>App installation and updates</summary><div class="categoryBody">${installGuide()}</div></details><label class="settingUi">Strict offline mode · block catalogue, updates and outside links<input type="checkbox" id="strictPanel" ${renderOfflineGuide()?'checked':''}></label>`);
 box.firstElementChild.insertAdjacentHTML('beforeend','<details class="settingsCategory"><summary>Privacy, music credits and contact</summary><div class="categoryBody"><h3>Privacy</h3><p>Atlas Cosmosis works offline. Your local profile, notes and progress stay in this browser. No online account, advertising or personal details are required.</p><h3>Get in touch</h3><p>Put together by DBT. Questions, concerns or course requests? Email atlas.cosmosis@gmail.com.</p><h3>Cosmic Radio</h3>'+radioTracks.map(t=>'<p>'+esc(t.title)+' · '+esc(t.artist)+' · '+esc(t.license||'Local collection')+'<br><small style="overflow-wrap:anywhere">'+esc(t.source||'')+'</small>'+'</p>').join('')+'<p>OpenDyslexic · SIL Open Font Licence 1.1</p></div></details>');
 return syncAdaptiveRadio(box)
};
document.addEventListener('change',e=>{
 if(e.target.id==='motionMode'){state.prefs.motionMode=e.target.value;syncMotion();return}
 const key=e.target.dataset.opt;if(!key)return;
 const p=state.prefs;p[key]=e.target.checked;
 if(key==='classicUi'){
 if(p[key]){p.priorUi={navbarUi:p.navbarUi};p.navbarUi=true}
 else{p.navbarUi=p.priorUi?.navbarUi??false}
 }
 if(key==='boring'){
 if(p[key]){
  p.priorBoring={classicUi:!!p.classicUi,navbarUi:!!p.navbarUi,motionMode:motionChoice()};
  p.classicUi=true;p.navbarUi=true;p.motionMode='off';
 }else{
  p.classicUi=p.priorBoring?.classicUi??false;
  p.navbarUi=p.priorBoring?.navbarUi??false;
  p.motionMode=p.priorBoring?.motionMode??'full';
 }
 const classicBox=document.querySelector('[data-opt="classicUi"]');if(classicBox)classicBox.checked=!!p.classicUi;
 const motionSel=document.getElementById('motionMode');if(motionSel)motionSel.value=p.motionMode;
 syncMotion();if(view==='hub'||view==='graph')render();return;
 }
 save();applyPrefs();if(view==='hub'||view==='graph')render()
});
// Classic and the guided tour use different navigation surfaces.
const baseFinish=finishFlight;
let returningPanel=false,pendingReturn=null;
window.cancelPendingReturn=function(){
 if(!returningPanel||!pendingReturn)return;
 const run=pendingReturn;pendingReturn=null;returningPanel=false;
 document.querySelectorAll('.warpUi').forEach(w=>w.remove());
 run(true);
};
finishFlight=function(){
 if(!active||returningPanel)return;
 returningPanel=true;clearFlightTimers();
 const run=(cancelled=false)=>{
  if(pendingReturn===run)pendingReturn=null;
  returningPanel=false;
  const id=active?.systemId,cid=canonicalSystemId(id);
  const result=baseFinish();selected='';
  if(!cancelled&&id){
   const group=catalog.filter(b=>sameSystemId(b.systemId,cid));
   if(group.length&&group.every(b=>earned(b).length>=b.total)&&!state.prefs['offered'+cid]&&!state.prefs['offered'+id]){state.prefs['offered'+cid]=true;save();popup('Every mode complete!','Hide this expedition? You can bring it back in Settings under Data and storage.',[['Hide expedition',()=>hide(cid,true)],['Keep visible']])}
  }
  return result;
 };
 pendingReturn=run;
 warpUi(()=>{if(pendingReturn===run)run(false)})};
render()

function discoverySpeaker(){
 return '<div class="discoverySpeaker">'+img('normal','small')+'<b>Cosmos</b></div>';
}
function openTabby(){
 const stars=[[85,180],[70,39],[156,92],[247,92],[331,39],[315,180],[246,242],[154,242],[144,145],[253,145],[200,177]];
 const outer=['0-1','1-2','2-3','3-4','4-5','5-6','6-7','0-7'];
 const edgeKey=(a,b)=>a<b?a+'-'+b:b+'-'+a;
 let solved=!!(state.prefs.tabbySolved||state.prefs.patchEvents?.['secret-great-tabby']);
 const edges=[];let picked=null,dragFrom=null,dragMoved=false;
 const d=document.createElement('dialog');d.className='discoveryUi tabby'+(solved?' solved':'');
 d.setAttribute('aria-label','Night sky star tracing');
 d.innerHTML='<svg class="tabbySky" viewBox="0 0 400 300" role="group" aria-label="Star field with eleven stars">'
  +'<path class="tabbyGhost" d="M85 180L70 39L156 92L247 92L331 39L315 180L246 242L154 242Z" fill="none" stroke="#fedc94" stroke-width="2.4" stroke-linejoin="round"'+(solved?'':' hidden')+'/>'
  +'<g class="tabbyCue" aria-hidden="true"'+(solved?' hidden':'')+'><line x1="85" y1="180" x2="70" y2="39" stroke="#fedc94" stroke-width="1.6" stroke-dasharray="4 5" stroke-linecap="round"/><g class="tabbyShip"><path d="M-5 3L0-7L5 3L0 1Z" fill="#fedc94"/></g></g>'
  +'<g class="tabbyLines"></g>'
  +'<line class="tabbyPreview" hidden stroke="#a9e7ff" stroke-width="2" stroke-dasharray="4 4" stroke-linecap="round"/>'
  +'<g class="tabbyStars">'+stars.map(([x,y],i)=>'<g class="tabbyStar" role="button" tabindex="0" data-star="'+i+'" aria-label="Star '+(i+1)+'"><circle class="tabbyHit" cx="'+x+'" cy="'+y+'" r="18" fill="transparent"/><circle class="tabbyDot" cx="'+x+'" cy="'+y+'" r="5.5" fill="#ffffff"/></g>').join('')+'</g>'
  +'</svg>'
  +'<div class="tabbyCard"><div class="tabbyMsg">'+discoverySpeaker()+'<strong class="tabbyTitle"'+(solved?'':' hidden')+'>The Great Tabby</strong><p class="tabbyCopy">'+(solved?"It's beautiful!":'Something about these stars looks familiar… Those two stars up there? Definitely ears!')+'</p><button type="button" data-tabby-hide>Hide message</button></div>'
  +'<div class="tabbyControls"><button type="button" data-tabby-undo disabled>Undo</button><button type="button" data-tabby-clear disabled>Clear</button><button type="button" class="primary" data-tabby-leave>Back to orbit</button></div></div>';
 const svg=d.querySelector('.tabbySky'),linesG=d.querySelector('.tabbyLines'),preview=d.querySelector('.tabbyPreview'),cue=d.querySelector('.tabbyCue'),ghost=d.querySelector('.tabbyGhost');
 const titleEl=d.querySelector('.tabbyTitle'),copyEl=d.querySelector('.tabbyCopy'),msgBox=d.querySelector('.tabbyMsg');
 const undoBtn=d.querySelector('[data-tabby-undo]'),clearBtn=d.querySelector('[data-tabby-clear]'),hideBtn=d.querySelector('[data-tabby-hide]'),leaveBtn=d.querySelector('[data-tabby-leave]');
 const redraw=()=>{
  linesG.innerHTML=edges.map(([a,b])=>'<line x1="'+stars[a][0]+'" y1="'+stars[a][1]+'" x2="'+stars[b][0]+'" y2="'+stars[b][1]+'" stroke="#fedc94" stroke-width="2.4" stroke-linecap="round"/>').join('');
  for(const g of d.querySelectorAll('.tabbyStar')){const idx=+g.dataset.star;g.classList.toggle('picked',idx===picked);g.setAttribute('aria-pressed',idx===picked?'true':'false')}
  undoBtn.disabled=!edges.length;clearBtn.disabled=!edges.length;
  if(edges.length||solved)cue.setAttribute('hidden','');else cue.removeAttribute('hidden');
 };
 const connect=(a,b)=>{
  if(a===b||a==null||b==null)return;
  const k=edgeKey(a,b);
  if(!edges.some(([x,y])=>edgeKey(x,y)===k))edges.push([a,b]);
  redraw();
  const keys=new Set(edges.map(([x,y])=>edgeKey(x,y)));
  if(!solved&&outer.every(r=>keys.has(r))){
   solved=true;state.prefs.tabbySolved=true;save();
   d.classList.add('solved');ghost.removeAttribute('hidden');
   titleEl.hidden=false;copyEl.textContent="It's beautiful!";msgBox.hidden=false;
   window.AtlasPatchAward?.('secret-great-tabby');
  }
 };
 const svgPoint=ev=>{
  const pt=svg.createSVGPoint();pt.x=ev.clientX;pt.y=ev.clientY;
  const ctm=svg.getScreenCTM();return ctm?pt.matrixTransform(ctm.inverse()):{x:0,y:0};
 };
 const nearestStar=pt=>{
  let best=-1,dist=24;
  for(let i=0;i<stars.length;i++){const dd=Math.hypot(stars[i][0]-pt.x,stars[i][1]-pt.y);if(dd<dist){dist=dd;best=i}}
  return best;
 };
 const togglePick=idx=>{
  if(picked===null)picked=idx;
  else if(picked===idx)picked=null;
  else{connect(picked,idx);picked=idx}
  redraw();
 };
 svg.addEventListener('pointerdown',ev=>{
  const star=ev.target.closest('.tabbyStar');if(!star)return;
  ev.preventDefault();dragFrom=+star.dataset.star;dragMoved=false;
  try{svg.setPointerCapture(ev.pointerId)}catch{}
  preview.setAttribute('x1',stars[dragFrom][0]);preview.setAttribute('y1',stars[dragFrom][1]);
  preview.setAttribute('x2',stars[dragFrom][0]);preview.setAttribute('y2',stars[dragFrom][1]);
 });
 svg.addEventListener('pointermove',ev=>{
  if(dragFrom===null)return;
  const pt=svgPoint(ev);
  if(Math.hypot(pt.x-stars[dragFrom][0],pt.y-stars[dragFrom][1])>8)dragMoved=true;
  if(dragMoved){preview.removeAttribute('hidden');preview.setAttribute('x2',pt.x);preview.setAttribute('y2',pt.y)}
 });
 const endDrag=ev=>{
  if(dragFrom===null)return;
  const from=dragFrom,moved=dragMoved;dragFrom=null;dragMoved=false;preview.setAttribute('hidden','');
  if(moved){const hit=nearestStar(svgPoint(ev));if(hit>=0&&hit!==from){connect(from,hit);picked=hit;redraw()}}
  else togglePick(from);
 };
 svg.addEventListener('pointerup',endDrag);
 svg.addEventListener('pointercancel',()=>{dragFrom=null;dragMoved=false;preview.setAttribute('hidden','')});
 svg.addEventListener('keydown',ev=>{
  const star=ev.target.closest('.tabbyStar');
  if(star&&(ev.key==='Enter'||ev.key===' ')){ev.preventDefault();togglePick(+star.dataset.star)}
  else if(ev.key==='Escape'&&picked!==null){ev.preventDefault();ev.stopPropagation();picked=null;redraw()}
 });
 undoBtn.onclick=()=>{edges.pop();picked=edges.length?edges.at(-1)[1]:null;redraw()};
 clearBtn.onclick=()=>{edges.length=0;picked=null;redraw()};
 hideBtn.onclick=()=>{msgBox.hidden=true;leaveBtn.focus()};
 leaveBtn.onclick=()=>d.close();
 d.onclose=()=>d.remove();
 document.body.append(d);d.showModal();redraw();
}
function openAurora(){
 const sky=document.createElement('div');sky.className='rareUi';sky.innerHTML='<div class="auroraUi"></div>';document.body.append(sky);
 const d=document.createElement('dialog');d.className='discoveryUi';
 d.innerHTML='<div>'+discoverySpeaker()+'<strong>Purrora Australis</strong><p>Thirteen taps! The southern lights in my favourite colours.</p><button>Hide message</button></div><button class="primary">Back to orbit</button>';
 d.firstChild.querySelector('button').onclick=()=>{d.firstChild.hidden=true;d.lastChild.focus()};
 d.lastChild.onclick=()=>d.close();d.onclose=()=>{sky.remove();d.remove()};
 document.body.append(d);d.showModal();
 window.AtlasPatchAward?.('secret-purrora-australis');
}
})();

window.addEventListener('message',e=>{
 if(e.data?.dyslexicFontRequest!==true||!state.prefs.dyslexicFont||e.source!==document.getElementById('customFrame')?.contentWindow)return;
 const send=()=>e.source.postMessage({dyslexicFontData:window.readingFonts},'*');
 if(window.readingFonts)return send();
 const script=document.createElement('script');script.src='Assets/Shared/ReadingOverlay.js';script.onload=send;document.head.append(script)
});

;(function(){const r0=window.render;if(typeof r0==='function'){window.render=function(){const res=r0.apply(this,arguments);document.querySelectorAll('.classicNav').forEach(b=>b.setAttribute('aria-current',b.dataset.view===view?'page':'false'));return res};}
/* Centralise data-motion-mode synchronisation inside applyPrefs */
if(typeof applyPrefs==='function'){
 const _prevApplyPrefsMotion=applyPrefs;
 const _devMotion=matchMedia('(prefers-reduced-motion: reduce)');
 applyPrefs=function(){
  const p=state.prefs;
  const m=p.motionMode||(p.motion===false?'off':p.calm?'reduced':'full');
  const eff=m==='device'?(_devMotion.matches?'reduced':'full'):m;
  Object.assign(p,{motion:eff==='full',travelMotion:eff==='full',calm:eff!=='full',gameTransitions:eff});
  document.documentElement.dataset.motionMode=eff;
  document.documentElement.dataset.atlasReduced=eff==='full'?'no':'yes';
  const res=_prevApplyPrefsMotion.apply(this,arguments);
  if(typeof window.syncClassicHeader==='function')window.syncClassicHeader();
  return res;
 };
}
})();

/* Lifecycle hook bridge for future Atlas Cosmosis modules */
(function(){
  if (!window.AtlasHooks) return;
  if (typeof render === 'function') {
    const _r = render;
    render = function(...a){ const res = _r.apply(this, a); window.AtlasHooks.emit('render', { view: typeof view !== 'undefined' ? view : null }); return res; };
  }
  if (typeof applyPrefs === 'function') {
    const _p = applyPrefs;
    applyPrefs = function(...a){ const res = _p.apply(this, a); window.AtlasHooks.emit('applyPrefs', typeof state !== 'undefined' ? state.prefs : null); return res; };
  }
  if (typeof closeModal === 'function') {
    const _m = closeModal;
    closeModal = function(...a){ const res = _m.apply(this, a); window.AtlasHooks.emit('closeModal'); return res; };
  }
})();
