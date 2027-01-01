/* Shared appearance preferences for Atlas Cosmosis, expeditions and games. */
(function () {
  'use strict';
  const scriptURL=document.currentScript?.src;
  if(scriptURL){
    const link=document.createElement('link');link.rel='stylesheet';
    link.href=new URL('OrbitLayout.css',scriptURL).href;document.head.append(link);
  }
  const defaults=Object.freeze({appearanceTheme:'dark',highContrast:false,textScale:100});
  const names=Object.freeze(['bg','panel','raised','text','muted','line','accent','focus']);
  const themes=new Map([
    ['dark',{name:'Dark',scheme:'dark',description:'Deep space navy with cool cyan accents.',tokens:['#0b1424','#142137','#1c2d45','#edf6fc','#b7cadb','#435b73','#99e2df','#ffe08a']}],
    ['light',{name:'Light',scheme:'light',description:'Crisp daylight surfaces with teal highlights.',tokens:['#eef3f8','#ffffff','#e2ebf4','#15263a','#40566d','#8295a9','#00696e','#853900']}],
    ['midnight',{name:'Midnight',scheme:'dark',description:'Deeper slate contrast for low-light study.',tokens:['#070b14','#101a2b','#19263b','#f5f8ff','#c2d2e7','#556b85','#a9e5ff','#ffe08a']}]
  ]);
  const media=window.matchMedia('(prefers-color-scheme: light)');
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefs={motion:true,...defaults},last='',syncedFromHost=(parent===window);
  try{const raw=localStorage.getItem('atlas-cosmosis-v');if(raw){const parsed=JSON.parse(raw);if(parsed&&parsed.prefs&&typeof parsed.prefs==='object'){prefs={...prefs,...parsed.prefs};syncedFromHost=true}}}catch{}
  try{const qs=new URLSearchParams(location.search||'');if(qs.has('classicUi')){prefs.classicUi=qs.get('classicUi')==='1';prefs.boring=qs.get('boring')==='1';prefs.dyslexicFont=qs.get('dyslexicFont')==='1';prefs.monoUi=qs.get('monoUi')==='1';if(qs.get('appearanceTheme'))prefs.appearanceTheme=qs.get('appearanceTheme');prefs.highContrast=qs.get('highContrast')==='1';if(qs.get('motionMode'))prefs.motionMode=qs.get('motionMode');syncedFromHost=true}}catch{}
  function luminance(hex){
    const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255)
      .map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
    return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
  }
  function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
  function apply(value={}) {
    prefs={...prefs,...value};
    const ds=document.documentElement.dataset;
    ds.dyslexicFont=prefs.dyslexicFont?'yes':'no';ds.monoUi=prefs.monoUi?'yes':'no';ds.dys=prefs.dyslexicFont?'yes':'no';ds.mono=prefs.monoUi?'yes':'no';ds.classicUi=prefs.classicUi?'yes':'no';ds.boring=prefs.boring?'yes':'no';
    const requested=prefs.appearanceTheme;
    const theme=requested==='system'?(media.matches?'light':'dark'):themes.has(requested)?requested:'dark';
    const flightPalette=document.documentElement.dataset.system==='ATLAS101'&&document.documentElement.dataset.edition!=='hardmode';
    const raw=themes.get(theme);
    const flightTokens=raw.scheme==='light'
      ?['#f5edff','#fffaff','#eee0f8','#251333','#593b6c','#a68bb8','#7035a0','#653094']
      :['#1b102a','#302044','#402858','#f8f0ff','#ddc9ec','#74518e','#d7b0ff','#ffe08a'];
    const entry=flightPalette?{...raw,tokens:flightTokens}:raw,scale=Math.max(90,Math.min(140,Number(prefs.textScale)||100))/100;
    const forceFull=prefs.motionMode==='full'||(prefs.motion===true&&!prefs.calm&&prefs.motionMode!=='device'&&prefs.motionMode!=='reduced'&&prefs.motionMode!=='off');
    const quiet=prefs.motion===false||!!prefs.calm||prefs.motionMode==='off'||prefs.motionMode==='reduced'||(!forceFull&&reduced.matches);
    const effects=prefs.backgroundEffects==='on'||(prefs.backgroundEffects!=='off'&&entry.scheme!=='light');
    const key=JSON.stringify([theme,entry.tokens,entry.ribbon,entry.sky,!!prefs.highContrast,quiet,prefs.motionMode||'',scale,effects]);
    if(key===last)return;
    last=key;
    const root=document.documentElement;
    root.dataset.atlasTheme=theme;
    root.toggleAttribute('data-custom-sky',!!entry.sky);
    root.dataset.sky=entry.sky||'classic';
    root.style.setProperty('--spectrum','linear-gradient(98deg,'+(entry.ribbon||entry.tokens.slice(6)).join(',')+')');
    root.style.setProperty('--glow1',entry.ribbon?.[0]||entry.tokens[6]);
    root.style.setProperty('--glow2',entry.ribbon?.at(-1)||entry.tokens[7]);
    root.style.setProperty('--button-ink',contrast('#ffffff',entry.tokens[6])>contrast('#090b16',entry.tokens[6])?'#fff':'#090b16');root.dataset.atlasScheme=entry.scheme;
    root.dataset.atlasContrast=prefs.highContrast?'high':'normal';
    root.dataset.atlasReduced=quiet?'yes':'no';
    root.dataset.atlasEffects=effects?'on':'off';
    root.style.colorScheme=entry.scheme;
    names.forEach((name,i)=>root.style.setProperty('--ac-'+name,entry.tokens[i]));
    const accHex=entry.tokens[6];
    if(accHex&&/^#[0-9a-f]{6}$/i.test(accHex)){
      const btnInk=contrast(accHex,'#ffffff')>=contrast(accHex,'#0b172a')?'#ffffff':'#0b172a';
      root.style.setProperty('--button-ink',btnInk);
      root.style.setProperty('--ac-btn-primary-ink',btnInk);
    }
    root.style.setProperty('--ac-scale',String(scale));
  }
  // A future theme package may supply data only. Reject incomplete or unreadable palettes.
  function registerTheme(manifest){
    if(!manifest||typeof manifest.id!=='string'||manifest.version!==1||!/^[a-z][a-z0-9-]{2,40}$/.test(manifest.id||'')||
       ['dark','light','system','midnight'].includes(manifest.id)||themes.has(manifest.id)||
       typeof manifest.name!=='string'||!manifest.name.trim()||manifest.name.length>60||
       !['dark','light'].includes(manifest.scheme)||!Array.isArray(manifest.tokens)||
       manifest.tokens.length!==names.length||manifest.tokens.some(t=>typeof t!=='string'||!/^#[0-9a-f]{6}$/i.test(t))||
       contrast(manifest.tokens[3],manifest.tokens[0])<4.5||
       contrast(manifest.tokens[3],manifest.tokens[1])<4.5||
       contrast(manifest.tokens[4],manifest.tokens[1])<4.5)return false;
    const desc=typeof manifest.description==='string'&&!/[<>]/.test(manifest.description)?manifest.description.trim().slice(0,140):'';
    themes.set(manifest.id,{name:manifest.name.trim(),scheme:manifest.scheme,description:desc,tokens:manifest.tokens.slice(),
      sky:['neon','binary','drift','prism','black','chart','moss','tidal'].includes(manifest.sky)?manifest.sky:manifest.id==='event-horizon'?'black':'nebula',
      ribbon:Array.isArray(manifest.ribbon)&&manifest.ribbon.length>=2&&manifest.ribbon.length<=6&&manifest.ribbon.every(x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x))?manifest.ribbon.slice():null});
    return true;
  }
  function list(){return [...themes].map(([id,t])=>({id,name:t.name,scheme:t.scheme,description:t.description||''}))}
  media.addEventListener?.('change',()=>apply());
  reduced.addEventListener?.('change',()=>apply());
  function unregisterTheme(id){return !['dark','light','midnight','system'].includes(id)&&themes.delete(id)}
  /* C10 Subsystem 3: Consolidated motion policy across OS, host and embedded expeditions. */
  function isMotionReduced(overridePrefs){
    const p=overridePrefs||prefs||{};
    const root=document.documentElement;
    if(p.motion===false||p.calm)return true;
    if(p.motionMode==='off'||p.motionMode==='reduced')return true;
    if(root.dataset.motionMode==='off'||root.dataset.motionMode==='reduced')return true;
    if(root.dataset.atlasReduced==='yes'||root.dataset.reader399Calm==='yes')return true;
    if(document.body?.classList.contains('no-motion'))return true;
    if(p.motionMode==='full'||root.dataset.motionMode==='full'||root.dataset.atlasReduced==='no')return false;
    return !!reduced.matches;
  }
  window.AtlasMotionPolicy=Object.freeze({isReduced:isMotionReduced});
  window.AtlasTheme=Object.freeze({palette:id=>themes.get(id)?.tokens.slice(),apply,registerTheme,unregisterTheme,list,defaults,names});
  if(syncedFromHost)document.documentElement.dataset.prefsSynced='yes';
  apply();
  if(window.AtlasClient){
    apply(window.AtlasClient.getState().prefs);
    window.AtlasClient.onUpdate((message,state)=>{
      if(['init','settings'].includes(message.atlasMsg))apply(state.prefs);
    });
  }
  window.addEventListener('message',e=>{
    if(e.source!==parent)return;
    if(e.data?.atlasTheme||e.data?.atlasMsg==='init'){document.documentElement.dataset.prefsSynced='yes';apply(e.data.prefs);}
    if(e.data?.atlasMsg==='init'&&e.data.autoStartGame){
      const start=document.getElementById('missionBriefStart');
      if(start&&!start.disabled&&!start.closest('[hidden]'))start.click();
    }
  });
  if(parent===window&&new URLSearchParams(location.search||'').get('autostart')==='1'){
    const start=document.getElementById('missionBriefStart');
    if(start&&!start.disabled&&!start.closest('[hidden]'))start.click();
  }
  if(parent!==window)parent.postMessage({atlasTheme:'request'},'*');
})();
