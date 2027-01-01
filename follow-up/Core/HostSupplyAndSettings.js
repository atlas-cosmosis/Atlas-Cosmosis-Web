'use strict';
/* Core/HostSupplyAndSettings.js - consolidated host-only Radio Packs, Theme Packs, Supply Station, Offline & Adaptive Settings module (exact original execution order preserved) */

;(()=>{
 const open=()=>new Promise((ok,no)=>{const r=indexedDB.open('AtlasRadio',1);r.onupgradeneeded=()=>r.result.createObjectStore('packs');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
 async function storage(change){
  const db=await open();
  try{return await new Promise((ok,no)=>{
   const tx=db.transaction('packs',change?'readwrite':'readonly'),table=tx.objectStore('packs');
   if(change)change(table);
   const req=table.getAll();
   tx.oncomplete=()=>ok(req.result.flatMap(p=>Array.isArray(p)?p.length?[{id:'extra',name:p[0].title,tracks:p}]:[]:[p]));
   tx.onabort=()=>no(tx.error)
  })}finally{db.close()}
 }
 function forgetRadioCatalogueHash(id){
  if(!id)return;
  try{localStorage.removeItem('atlasPanel.pack.'+id)}catch{}
 }
 const urls=new Map();
 function mount(packs){
  window.radioPacks=packs;
  cancelRadioFade();
  for(const [key,url] of urls){radioBlobs.delete(key);if(radioCurrent?.path===key)radioRetired8.add(url);else URL.revokeObjectURL(url)}
  urls.clear();radioTracks=radioTracks.filter(t=>!t.packUi);
  const seenKeys=new Set(radioTracks.map(radioTrackKey));
  for(const pack of packs)for(const [i,t] of pack.tracks.entries()){
   const key=radioTrackKey(t);
   if(key!=='|'&&seenKeys.has(key))continue;
   seenKeys.add(key);
   const path='radioView/'+pack.id+'/'+i,url=URL.createObjectURL(t.file);
   urls.set(path,url);radioBlobs.set(path,url);radioFailed.delete(path);
   radioTracks.push({title:t.title,artist:t.artist,license:t.license,source:t.source,station:t.station||'lofi',packUi:true,packId:pack.id,packName:pack.name,artwork:pack.artwork,path})
  }
  radioBag=[];radioUI()
 }
 const scan=registerScannedRadio;registerScannedRadio=function(files){const extra=radioTracks.filter(t=>t.packUi);for(const key of urls.keys())radioBlobs.delete(key);scan(files);const seenKeys=new Set(radioTracks.map(radioTrackKey));for(const t of extra){const k=radioTrackKey(t);if(k!=='|'&&seenKeys.has(k))continue;seenKeys.add(k);const u=urls.get(t.path);if(u)radioBlobs.set(t.path,u);radioTracks.push(t)}};
 window.radioPacks=[];
 const ready=window.radioReadyPanel=storage().then(mount).catch(()=>{});
 window.removeRadio=async id=>{
  await ready;const p=radioPacks.find(t=>t.id===id);if(!p||!await AtlasButtons.confirm({title:'Remove radio pack',message:'Remove '+p.name+' and its tracks from this device?',accept:'Remove pack',danger:true}))return;
  try{mount(await storage(t=>t.delete(id)));forgetRadioCatalogueHash(id);if(radioCurrent?.packId===id)advanceRadio();if(view==='supply')render();return true}
  catch{tell('Radio pack removal failed.')}
 };
 async function installRadio(file,item,report){
 try{
 if(!file||file.size>100000000)throw Error();
 if(report){report('Extracting radio pack');await new Promise(resolve=>setTimeout(resolve,40));}
 const rawFile=(await file.slice(0,2).text())==='PK'?await radioZip(file):file;const obj=JSON.parse(await rawFile.text());
 if(obj.format!=='atlas-radio-1'||!Array.isArray(obj.tracks)||!obj.tracks.length||obj.tracks.length>50)throw Error();
 const tracks=obj.tracks.map(({title,artist,license,source,data,station})=>{
 if(![title,artist,license,source].every(x=>typeof x==='string'&&x.trim()&&x.length<500&&!/[<>]/.test(x)))throw Error();
 const raw=atob(data);if(!raw.startsWith('OggS'))throw Error();
 const bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return {title,artist,license,source,station:station==="space"?"space":"lofi",file:new Blob([bytes],{type:'audio/ogg'})}
 });
 await ready;
 const contributors=[...new Set(tracks.map(t=>t.artist))].join(', ');
 const summary=tracks.length+' track'+(tracks.length===1?'':'s')+' by '+contributors;
 const name=String(item?.title||obj.name||tracks[0].title).slice(0,90);
 const id=String(item?.id||obj.id||name.toLowerCase().replace(/[^a-z0-9]+/g,'-'));
 if(!/^[a-z0-9-]{1,90}$/.test(id)||id==='base')throw Error();
 const old=radioPacks.find(p=>p.id===id||p.name===name);
 if(!report&&!await AtlasButtons.confirm({title:old?'Update radio pack?':'Install radio pack?',message:name+' · '+summary,accept:old?'Update':'Install'}))return false;
 if(report){report('Installing radio pack');await new Promise(resolve=>setTimeout(resolve,40));}
 mount(await storage(t=>{if(old&&old.id!==id)t.delete(old.id);t.put({id,name,tracks,artwork:RadioArt.read(obj.artwork,id),hash:item?.sha256},id)}));
 // A local replacement has no verified catalogue hash. Online installs
 // record the verified hash after this function succeeds.
 forgetRadioCatalogueHash(id);if(old&&old.id!==id)forgetRadioCatalogueHash(old.id);
 if(!old)setPack(id,true);
 if(view==='supply')render();return true
 }catch{tell('Cannot install this radio pack. Check the file and available storage.');return false}
 }
 window.installRadio=installRadio;
 window.addRadio=()=>{
  const picker=document.createElement('input');picker.type='file';picker.accept='.atlasradio,.zip,application/zip';
  picker.onchange=()=>installRadio(picker.files[0]);picker.click()
 };
})();

;/* Propagate validated local theme colours to isolated course and game frames. */
function AtlasThemePack(){
 function apply(p){
  const t=p?.themePack;
  const valid=t&&p.appearanceTheme===t.id&&['dark','light'].includes(t.scheme)&&
    Array.isArray(t.tokens)&&t.tokens.length===8&&t.tokens.every(x=>/^#[0-9a-f]{6}$/i.test(x));
  const h=document.documentElement,vars=['--bg','--panel','--surface-raised','--ink','--muted','--line'];
  if(!valid){for(const k of vars)h.style.removeProperty(k);for(const k of ['--accent','--ac-focus','--ac-accent'])h.style.removeProperty(k);return}
  vars.forEach((k,i)=>h.style.setProperty(k,t.tokens[i],'important'));
  h.style.setProperty('--ac-focus',t.tokens[7],'important');
  h.style.setProperty('--ac-accent',t.tokens[6],'important');
  if(document.getElementById('play'))h.style.setProperty('--accent',t.tokens[6],'important');
  h.dataset.readerLight=t.scheme==='light'?'yes':'no';
  h.dataset.atlasScheme=t.scheme;h.dataset.light=t.scheme==='light'?'yes':'no';h.style.colorScheme=t.scheme;
 }
 window.addEventListener('message',e=>{
  if(e.source!==parent||!e.data?.prefs)return;
  if(['init','settings'].includes(e.data.atlasMsg)||e.data.atlasTheme)
   queueMicrotask(()=>apply(e.data.prefs));
 });
}

;/* User-initiated static catalogue downloads and a validated local theme collection. */
(()=>{
'use strict';
const base='https://atlas-cosmosis.github.io/Supply-Station/';
const key='atlas-cosmosis-themePanel', limits={expedition:256*1024*1024,music:100000000,theme:32768};
const shelfKey='atlas.themes.v1',library=new Map();
const themeDescriptions={
 'dark':'Deep space navy with cool cyan accents.',
 'light':'Crisp daylight surfaces with teal highlights.',
 'midnight':'Deeper slate contrast for low-light study.',
 'system':'Matches your device light or dark mode.',
 'tidal-night':'An evening by the ocean.',
 'synthwave-supernova':'Retro arcade after dark.',
 'bi-nary-star':'Bi Pride · paired stars.',
 'pan-galactic-drift':'Pan Pride · drifting starlight.',
 'prism-nebula':'LGBTQ+ Pride · spectrum trails.',
 'event-horizon':'True black for OLED and AMOLED displays.',
 'solar-parchment':'A sunlit star chart.',
 'mossy-moonbase':'A quiet forest canopy.'
};
const catIcons={
 '':'<svg class="catIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>',
 'expedition':'<svg class="catIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 6.5L7 16l2.5-6.5z"/></svg>',
 'music':'<svg class="radioEmblem" viewBox="0 0 116 96" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="8.5" stroke-linejoin="round" d="M23 41V17L43 32C47 30 53 30 58 32L78 17V41C85 50 86 64 78 73C67 86 35 86 24 73C16 64 17 50 23 41Z"/><path fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" d="M10 64C35 76 74 52 94 28"/><path fill="currentColor" d="M51 39V63A8.5 6.5 0 1 1 44 58V44L66 37V44L51 49Z"/><path fill="none" stroke="currentColor" stroke-width="6.5" stroke-linecap="round" d="M97 34C106 43 106 58 97 67M87 42C93 48 93 56 87 62"/></svg>',
 'theme':'<svg class="catIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3a9 9 0 1 0 0 18h1.5a2.5 2.5 0 0 0 0-5H12a2 2 0 0 1-2-2 2 2 0 0 1 2-2h6.5A6.5 6.5 0 0 0 12 3z"/><circle cx="7.5" cy="10.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="10.5" cy="7.5" r="1.2" fill="currentColor" stroke="none"/><circle cx="14.5" cy="7.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
 'misc':'<svg class="catIcon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5 12 12l8-4.5M12 12v9"/></svg>'
};
let busy=false;
function persist(){
 localStorage.setItem(shelfKey,JSON.stringify([...library.values()]));
}
function register(t){
 if(!t||t.format!=='atlas-theme-1'||!AtlasTheme.registerTheme(t.theme))throw Error('Invalid theme or insufficient text contrast.');
 library.set(t.theme.id,t)
}
function reconcileTheme(){
 const id=state.prefs.appearanceTheme||'dark';
 const valid=id==='system'||AtlasTheme.list().some(x=>x.id===id);
 if(!valid){
  state.prefs.appearanceTheme='dark';
  state.prefs.themePack=null;
  try{localStorage.removeItem(key)}catch{}
 }else{
  const pack=library.get(id);
  state.prefs.themePack=pack?.theme||null;
 }
}
const baseApplyPrefs=applyPrefs;
applyPrefs=function(){reconcileTheme();return baseApplyPrefs()};
function selectTheme(id,commit=true){
 const prev=state.prefs.appearanceTheme||'dark';
 const pack=library.get(id);
 state.prefs.appearanceTheme=id;
 state.prefs.themePack=pack?.theme||null;
 if(commit){
  if(prev!==id)state.prefs.themeChanged=true;
  save();
  try{if(pack)localStorage.setItem(key,JSON.stringify(pack));else localStorage.removeItem(key)}catch{}
 }
 applyPrefs();
 if(commit&&prev!==id&&typeof checkPatches==='function')checkPatches();
}
try{
 const shelf=JSON.parse(localStorage.getItem(shelfKey)||'null');
 const old=localStorage.getItem(key);
 const source=Array.isArray(shelf)?shelf:old?[JSON.parse(old)]:[];
 for(const t of source)try{register(t)}catch{}
 if(!shelf&&library.size)persist();
 reconcileTheme();applyPrefs()
}catch(e){console.warn('Could not restore theme collection',e)}
function themeDesc(t,pack){
 const raw=pack?.theme?.description||t.description||themeDescriptions[t.id]||'';
 return typeof raw==='string'&&!/[<>]/.test(raw)?raw.trim().slice(0,140):'';
}
function refreshThemes(){
 const pane=document.querySelector('#themeShelf');
 if(!pane)return;
 const body=$('modalbody'),scrollY=body?body.scrollTop:0;
 const selected=state.prefs.appearanceTheme||'dark';
 const entries=[...AtlasTheme.list(),{id:'system',name:'Follow device',description:themeDescriptions.system}];
 const cards=custom=>entries.filter(t=>library.has(t.id)===custom).map(t=>{
  const active=t.id===selected,pack=library.get(t.id);
  const palette=pack?.theme||{tokens:AtlasTheme.palette(t.id==='system'?(matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'):t.id)};
  const desc=themeDesc(t,pack);
  return `<div class="themeEntry${active?' isActive':''}">
   <button type="button" class="themeCard" data-look="${esc(t.id)}" aria-pressed="${active}">
    ${renderArtworkTile(palette,t.id)}
    <span class="themeMeta"><strong>${esc(t.name)}</strong>${desc?'<small class="themeDesc">'+esc(desc)+'</small>':''}</span>
   </button>
   <div class="themeActions">
    ${active?'<span class="themeState">✓ Active</span>':'<button type="button" data-ac-role="compact" data-look="'+esc(t.id)+'">Preview</button><button type="button" class="primary" data-ac-role="primary" data-apply="'+esc(t.id)+'">Apply</button>'}
    ${custom?'<button type="button" class="discard" data-discard="'+esc(t.id)+'" aria-label="Remove '+esc(t.name)+'">Remove</button>':''}
   </div>
  </div>`
 }).join('');
 const downloaded=cards(true);
 pane.innerHTML='<div class="shelfHead"><h3>Themes</h3><button type="button" class="primary" data-ac-role="primary" data-browse-supplies data-themes>Get themes ↗</button></div><h4>Built in</h4><div class="themeGrid">'+cards(false)+'</div><h4>Downloaded · '+library.size+'</h4>'+(downloaded?'<div class="themeGrid">'+downloaded+'</div>':'<p class="muted">No downloaded themes yet. Get themes from Supply Station or install a .atlastheme file from this device.</p>')+'<div class="shelfFoot"><button type="button" data-theme-install>Install from device</button></div><div class="boringModeRow"><label class="settingUi"><span><strong>Boring adult mode</strong></span><input class="ac-toggle" type="checkbox" data-opt="boring" '+(state.prefs.boring?'checked':'')+'></label></div>';
 if(body&&scrollY)body.scrollTop=scrollY;
}
window.refreshThemes=refreshThemes;
function preview(id){
 const prior=state.prefs.appearanceTheme||'dark';
 if(prior===id)return;
 const name=AtlasTheme.list().find(x=>x.id===id)?.name||'Follow device';
 const modal=$('modal');modal.hidden=true;
 AtlasTheme.apply({...state.prefs,appearanceTheme:id});
 const dialog=document.createElement('dialog');dialog.className='themePreview';
 dialog.setAttribute('aria-label','Preview '+name);
 dialog.innerHTML='<strong>'+esc(name)+'</strong><button type="button" value="cancel">Cancel</button><button type="button" class="primary" value="apply">Apply</button>';
 document.body.append(dialog);
 dialog.onclick=e=>{const btn=e.target.closest('button');if(btn)dialog.close(btn.value)};
 dialog.onclose=()=>{
  if(dialog.returnValue==='apply')selectTheme(id);else applyPrefs();
  dialog.remove();modal.hidden=false;refreshThemes();
  document.querySelector('[data-look="'+id+'"]')?.focus({preventScroll:true})
 };
 dialog.showModal()
}
async function installTheme(file,item){
 if(!file||file.size>limits.theme)throw Error('Theme file is too large.');
 const buf=await file.arrayBuffer();
 const t=JSON.parse(new TextDecoder().decode(buf));
 if(!t?.theme||t.format!=='atlas-theme-1'||(item&&t.theme.id!==item.id))throw Error('Unsupported theme format.');
 const id=t.theme.id, prior=library.get(id);
 if(prior)AtlasTheme.unregisterTheme(id);
 try{register(t);persist()}catch(e){
  if(library.get(id)===t){library.delete(id);AtlasTheme.unregisterTheme(id)}
  if(prior)try{register(prior)}catch{}
  throw e
 }
 try{
  if(typeof AtlasSHA256==='object'&&typeof AtlasSHA256.digest==='function'){
   localStorage.setItem('atlasPanel.pack.'+id,await AtlasSHA256.digest(buf));
  }else if(!item){
   localStorage.removeItem('atlasPanel.pack.'+id);
  }
 }catch{}
 selectTheme(id);refreshThemes();tell('Theme installed and selected.');if(view==='supply')render();return true
}
function chooseTheme(){
 const input=document.createElement('input');input.type='file';input.accept='.atlastheme,.json,application/json';
 input.onchange=()=>installTheme(input.files[0]).catch(e=>tell(e.message));input.click()
}
async function removeTheme(id){
 const prior=library.get(id);if(!prior||!await AtlasButtons.confirm({title:'Remove theme',message:'Remove '+prior.theme.name+' from this device?',accept:'Remove theme',danger:true}))return;
 library.delete(id);
 try{persist()}catch{library.set(id,prior);tell('Could not update saved themes.');return}
 AtlasTheme.unregisterTheme(id);
 try{
  const cur=JSON.parse(localStorage.getItem(key)||'null');if(cur?.theme?.id===id)localStorage.removeItem(key);
  localStorage.removeItem('atlasPanel.pack.'+id);
 }catch{}
 if(state.prefs.appearanceTheme===id)selectTheme('dark');
 refreshThemes();tell('Theme removed.')
}
const kinds={expedition:['Expeditions','expeditions'],music:['Cosmic Radio','radio'],theme:['Themes','themes']};
const SUPPLY_HOME_MARK='<span class="supplyBackArrow" aria-hidden="true">←</span><svg class="atlasHomeLogo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path fill-rule="evenodd" fill="currentColor" d="M14 49L12 10Q12 6 16 8L37 19Q50 15 63 19L84 8Q88 6 88 10L86 37L77 41C67 22 24 23 23 54L23 61L15 64ZM21 78L30 75C46 83 76 78 78 60L88 56C87 86 47 100 21 78ZM20 18L29 23L21 30Z M80 18L71 23L79 30Z"/><path d="M86 32C109 26 97 46 52 62C5 79 -11 77 15 55" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><g transform="translate(48 45) scale(11)"><path fill-rule="evenodd" fill="currentColor" d="M0 -1 Q.08 -.09 1 0 Q.08 .09 0 1 Q-.08 .09 -1 0 Q-.08 -.09 0 -1"/></g></svg>';
const SUPPLY_LEVELS=[
 {id:'7+',label:'7+',tone:'l7',color:'#9af5ce'},
 {id:'13+',label:'13+',tone:'l13',color:'#b7d2ff'},
 {id:'Uni prep',label:'Uni prep',tone:'uniprep',color:'#ffe7a6'},
 {id:'1st year uni',label:'1st year uni',tone:'uni1',color:'#e1d0ff'},
 {id:'Uni',label:'Uni',tone:'uni',color:'#ffc6bc'}
];
const SUPPLY_SUBJECTS=['Planning','Environment & Water','Space & Earth','Health & Biology','Media & Society'];
const EXPEDITION_COLOR_MAP={
 ANAT101:{ticket:'#1fb56f',edge:'#4ade98'},
 ASTR101:{ticket:'#5358be',edge:'#8681d0'},
 DINO101:{ticket:'#2a7448',edge:'#5bbf87'},
 ECOL101:{ticket:'#34d399',edge:'#6ee7b7'},
 ENVR111:{ticket:'#a5e7c3',edge:'#c3f3d9'},
 GEO101:{ticket:'#25a3b2',edge:'#67d4e0'},
 HYDR311:{ticket:'#72cddd',edge:'#9be3ef'},
 INFR237:{ticket:'#d97136',edge:'#e3a36c'},
 MEDI101:{ticket:'#7a2e6e',edge:'#d692af'},
 PLAN121:{ticket:'#f59e0b',edge:'#fbbf24'},
 ATLAS101:{ticket:'#b54cff',edge:'#e2a6ff'}
};
const EXPEDITION_LEVEL_MAP={
 astr101:'7+',dino101:'7+',geo101:'7+',
 medi101:'13+',
 ecol101:'Uni prep',
 plan121:'1st year uni',anat101:'1st year uni',envr111:'1st year uni',
 infr237:'Uni',hydr311:'Uni'
};
const EXPEDITION_SUBJECT_MAP={
 plan121:['Planning'],
 infr237:['Planning','Environment & Water'],
 ecol101:['Environment & Water'],
 envr111:['Environment & Water'],
 hydr311:['Environment & Water'],
 astr101:['Space & Earth'],
 dino101:['Space & Earth'],
 geo101:['Space & Earth'],
 anat101:['Health & Biology'],
 medi101:['Media & Society']
};
function supplyCodeOf(i){
 return (i.id||'').replace(/[^a-z0-9]/gi,'').toUpperCase();
}
function supplyColorsOf(i){
 const code=supplyCodeOf(i);
 if(i.type==='expedition'&&Object.hasOwn(EXPEDITION_COLOR_MAP,code))return EXPEDITION_COLOR_MAP[code];
 if(i.type==='music')return {ticket:'#5b4bb7',edge:'#b8a8ff'};
 if(i.type==='theme')return {ticket:'#2f6f8f',edge:'#99e2df'};
 const pal=[['#f59e0b','#fbbf24'],['#25a3b2','#67d4e0'],['#34d399','#6ee7b7'],['#5358be','#8681d0'],['#d97136','#e3a36c'],['#7a2e6e','#d692af']];
 let h=0;for(const ch of code)h=((h*31)+ch.charCodeAt(0))>>>0;
 const pick=pal[h%pal.length];
 return {ticket:pick[0],edge:pick[1]};
}
function supplyLevelOf(i){
 if(i.type!=='expedition')return '';
 const id=(i.id||'').toLowerCase();
 if(Object.hasOwn(EXPEDITION_LEVEL_MAP,id))return EXPEDITION_LEVEL_MAP[id];
 const aud=String(i.audience||'').toLowerCase();
 if(/\b7\+/.test(aud))return '7+';
 if(/\b13\+/.test(aud))return '13+';
 if(/prep|bridge|foundation/.test(aud))return 'Uni prep';
 if(/first year|1st year/.test(aud))return '1st year uni';
 if(/uni|tertiary|advanced|undergrad/.test(aud))return 'Uni';
 return '1st year uni';
}
function supplySubjectsOf(i){
 if(i.type!=='expedition')return [];
 const id=(i.id||'').toLowerCase();
 if(Object.hasOwn(EXPEDITION_SUBJECT_MAP,id))return EXPEDITION_SUBJECT_MAP[id];
 const txt=((Array.isArray(i.themes)?i.themes.join(' '):'')+' '+i.title+' '+(i.summary||i.description||'')).toLowerCase();
 const out=[];
 if(/plan|urban|cit(y|ies)|transport|infrastructure|civic/.test(txt))out.push('Planning');
 if(/ecolog|environ|water|climate|hydro|catchment|coast|stormwater|sustain|biodiv/.test(txt))out.push('Environment & Water');
 if(/space|planet|solar|astron|dino|fossil|geograph|earth|map|culture/.test(txt))out.push('Space & Earth');
 if(/anatom|physiol|body|health|biolog|medic/.test(txt))out.push('Health & Biology');
 if(/media|news|literacy|society|communicat/.test(txt))out.push('Media & Society');
 return out.length?out:['Space & Earth'];
}
function supplyStubCount(kind,fallback){
 try{
  const raw=JSON.parse(localStorage.getItem('atlas.supply.counts.v1')||'null');
  const n=raw&&Number.isSafeInteger(raw[kind])&&raw[kind]>0?raw[kind]:0;
  if(n)return n+(n===1?' PACK':' PACKS');
 }catch{}
 return fallback;
}
window.suppliesUi=()=>`<section class="libraryUi depot supplyDepot supplyLandingL3C">
 <header class="supplyOpenHead">
  <div class="supplyOpenTitle">
   <img src="Assets/Shared/Navigator/supply.webp" alt="">
   <div>
    <small class="kicker">ATLAS COSMOSIS · SUPPLY STATION</small>
    <h1>Supply Station</h1>
   </div>
  </div>
  <div class="supplyOpenActions">
   <button type="button" class="primary ac-btn ac-btn--primary" data-ac-role="primary" data-browse-supplies>Browse all online supplies ↗</button>
   <button type="button" class="ac-btn ac-btn--compact supplyHeadZip" data-ac-role="compact" data-add>Install .zip</button>
  </div>
 </header>
 <div class="supplyPassGrid" aria-label="Available supply types">
  <button type="button" class="supplyPassCard supplyPassFlag" data-browse-supplies data-expeditions style="--ticket:#25a3b2;--edge:#67d4e0">
   <span class="supplyPassArtWrap"><span class="supplyPassArt"><img src="Assets/Shared/Navigator/expeditions.webp" alt=""></span></span>
   <span class="supplyPassBody">
    <span class="supplyPassLevels" aria-hidden="true"><span>7+</span><span>13+</span><span>Uni prep</span><span>1st year uni</span><span>Uni</span></span>
    <strong>Expeditions</strong>
    <small>Filter boarding-pass expeditions by level or subject area. Everything stays offline on this device.</small>
   </span>
   <span class="supplyPassStub"><b>COSMOS</b><em class="supplyStubCount">${supplyStubCount('expedition','PASSES')}</em><span class="supplyStubBtn">Browse ↗</span></span>
  </button>
  <button type="button" class="supplyPassCard supplyPackCard" data-browse-supplies data-music style="--ticket:#6d47b8;--edge:#c5a8ff">
   <span class="supplyPassArtWrap"><span class="supplyPassArt"><img src="Assets/Shared/radio.svg" alt=""></span></span>
   <span class="supplyPassBody">
    <strong>Cosmic Radio</strong>
    <small>Offline study soundtracks and ambient packs.</small>
    <span class="supplyPackAction">Browse ↗</span>
   </span>
  </button>
  <button type="button" class="supplyPassCard supplyPackCard" data-browse-supplies data-themes style="--ticket:#d97136;--edge:#fbbf24">
   <span class="supplyPassArtWrap"><span class="supplyPassArt"><img src="Assets/Shared/themes.svg" alt=""></span></span>
   <span class="supplyPassBody">
    <strong>Themes</strong>
    <small>Fresh cosmic skies and colour palettes.</small>
    <span class="supplyPackAction">Browse ↗</span>
   </span>
  </button>
 </div>
 <div class="supplyUtilityBar">
  <div class="supplyUtilityLeft">
   <span class="supplyUtilityLabel">Install from device</span>
   <button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" data-add>Expedition (.zip)</button>
   <button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" data-radio>Radio pack</button>
   <button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" data-theme-install>Theme</button>
  </div>
  <div class="supplyUtilityRight">${location.protocol==="file:"?'<details><summary>Installing Atlas Cosmosis on this device</summary>'+installGuide()+'</details>':'<button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" data-offline>Manage offline app</button>'}</div>
 </div>
 ${typeof AtlasRecoveryUi!=='undefined'?AtlasRecoveryUi.render('supply'):''}
</section>`;
function dialog(){
 const d=document.createElement('dialog');d.className='catalogPanel supplyTicketDialog';d.setAttribute('aria-label','Online supplies');
 d.innerHTML=`<header class="supplyCatHeader">
  <button type="button" class="supplyCloseBtn" aria-label="Close" title="Return to Supply Station">${SUPPLY_HOME_MARK}</button>
  <div class="supplyHeadTitle">
   <img src="Assets/Shared/Navigator/supply.webp" alt="">
   <div><small class="kicker">ATLAS COSMOSIS · SUPPLY STATION</small><h2>Supply Station</h2></div>
  </div>
  <input type="search" aria-label="Search supplies" placeholder="Search expeditions, codes, or subjects...">
 </header>
 <div class="supplyHeaderTools">
  <nav class="supplyKindNav" aria-label="Supply type">${[['','All'],['expedition','Expeditions'],['music','Cosmic Radio'],['theme','Themes']].map(([k,v])=>'<button type="button" data-kind="'+k+'"><span>'+v+'</span></button>').join('')}</nav>
  <div class="supplyToolsRight">
   <nav class="supplyModeNav" aria-label="Availability">${['Latest','Available','Updates','Installed'].map(x=>'<button type="button" data-mode="'+x+'">'+x+(x==='Updates'?'<span class="supplyModeBadge" hidden></span>':'')+'</button>').join('')}</nav>
   <button type="button" class="supplyZipBtn" data-add>Install .zip</button>
  </div>
 </div>
 <div class="supplyFilterDeck" aria-label="Filter expeditions">
  <div class="supplyAgeStrip" role="group" aria-label="Filter by level"></div>
  <div class="supplySubjectRow" role="group" aria-label="Filter by subject"></div>
 </div>
 <div class="supplyInstallProgress" hidden><strong role="status"></strong><progress aria-label="Download progress"></progress><small></small></div>
 <p role="status">Loading catalogue…</p><div class="supplyUpdateNotice" role="status" aria-live="polite" hidden></div><div class="packsPanel supplyTicketGrid"></div>`;
 const zipAction=d.querySelector('.supplyZipBtn');
 if(zipAction)d.querySelector('.supplyCatHeader')?.append(zipAction);
 const list=d.lastElementChild,status=d.querySelector(':scope > p[role="status"]');
 d.querySelector('header button').onclick=()=>{if(!busy)d.close()};
 d.addEventListener('cancel',event=>{if(busy)event.preventDefault()});
 document.body.append(d);d.onclose=()=>d.remove();d.showModal();return {d,status,list}
}
function validItem(i){
 return i&&Object.hasOwn(limits,i.type)&&/^[a-z0-9][a-z0-9-]{2,63}$/.test(i.id)&&
  (!Object.hasOwn(i,'official')||typeof i.official==='boolean')&&
  typeof i.title==='string'&&typeof i.description==='string'&&typeof i.version==='string'&&
  /^packages\/(expeditions|music|themes)\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(i.file)&&
  i.file.startsWith('packages/'+({expedition:'expeditions',music:'music',theme:'themes'}[i.type])+'/')&&
  Number.isSafeInteger(i.bytes)&&i.bytes>0&&i.bytes<=limits[i.type]&&/^[a-f0-9]{64}$/.test(i.sha256)&&
  (!Object.hasOwn(i,'parts')||Array.isArray(i.parts)&&i.parts.length>1&&i.parts.length<=32&&
   i.parts.every(p=>p&&typeof p.file==='string'&&/^packages\/expeditions\/parts\/[A-Za-z0-9][A-Za-z0-9._-]*$/.test(p.file)&&
    Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=8*1024*1024&&/^[a-f0-9]{64}$/.test(p.sha256))&&
   i.parts.reduce((n,p)=>n+p.bytes,0)===i.bytes)
}

function confirmSupply(item,size,action,unverified){
 const dialog=document.createElement('dialog');
 dialog.className='supplyInstallConfirm';
 dialog.setAttribute('aria-labelledby','supplyInstallTitle');
 const requirement=item.description.match(/(?:^|\s)Requires ([^.]+(?:\.\d+)*[^.]*)(?:\.|$)/i);
 const contents=(item.id==='anat101'
   ? 'Twelve anatomical systems, 120 Explore and 120 Deep Dive lessons, interactive BodyParts3D models and five exclusive games.'
   : item.description.replace(/\s*Requires Atlas Cosmosis[^]*$/i,'').trim());
 dialog.innerHTML=`<form method="dialog">
   <h2 id="supplyInstallTitle">${esc(action+' '+item.title)}?</h2>
   <div class="supplyConfirmDetails" tabindex="0" aria-label="Download details">
   <dl><dt>Download</dt><dd>${esc(size)} · v${esc(item.version)}</dd>
   <dt>Contents</dt><dd>${esc(contents)}</dd>
   ${requirement?`<dt>Requires</dt><dd>${esc(requirement[1])}</dd>`:''}</dl>
   ${item.id==='anat101'?'<p class="supplyContentNote"><strong>Content note</strong> This expedition includes educational anatomical nudity in diagrams and 3D models.</p>':''}
   ${unverified?'<p>The installed version could not be confirmed. The existing copy is kept if verification fails.</p>':''}
   </div><div class="row supplyConfirmActions"><button value="cancel" autofocus>Cancel</button><button class="primary" value="accept">${esc(action)}</button></div>
 </form>`;
 document.body.append(dialog);
 return new Promise(resolve=>{
  dialog.addEventListener('close',()=>{const accepted=dialog.returnValue==='accept';dialog.remove();resolve(accepted)},{once:true});
  dialog.showModal();
 });
}
function supplyProgress(status,item){
 const panel=status.previousElementSibling;
 const stage=panel.querySelector('strong'), progress=panel.querySelector('progress'), detail=panel.querySelector('small');
 panel.hidden=false;
 return (name,bytes)=>{
  if(stage.textContent!==name)stage.textContent=name;
  if(bytes===undefined)progress.removeAttribute('value');
  else progress.value=bytes;
  progress.max=item.bytes;
  detail.textContent=bytes===undefined?item.title:
    Math.floor(bytes/item.bytes*100)+'% · '+(bytes/1e6).toFixed(1)+' / '+(item.bytes/1e6).toFixed(1)+' MB';
 };
}
const paintSupplyStage=()=>new Promise(resolve=>setTimeout(resolve,40));

async function download(i,report){
 if(!validItem(i))throw Error('Invalid catalogue entry.');
 const chunks=[];let bytes=0;
 const sources=i.parts||[{file:i.file,bytes:i.bytes,sha256:i.sha256}];
 for(let index=0;index<sources.length;index++){
  const part=sources[index];
  const response=await fetch(new URL(part.file+'?v='+part.sha256.slice(0,12),base),{credentials:'omit',redirect:'error'});
  if(!response.ok||!response.body)throw Error((i.parts?'Download part '+(index+1)+' failed.':'Download failed.'));
  // Bound and verify each decoded stream before retaining it for assembly.
  const reader=response.body.getReader(),piece=[];let partBytes=0;
  while(true){const {done,value}=await reader.read();if(done)break;partBytes+=value.length;
   if(partBytes>part.bytes){await reader.cancel();throw Error('Download part exceeds expected size.')}piece.push(value)}
  if(partBytes!==part.bytes)throw Error(i.parts?'Download part is incomplete.':'Download is incomplete.');
  const partBlob=new Blob(piece);
  if(await AtlasSHA256.digest(await partBlob.arrayBuffer())!==part.sha256)throw Error(i.parts?'Download part checksum failed.':'Download checksum failed.');
  chunks.push(partBlob);bytes+=partBytes;report('Downloading',bytes);
 }
 if(bytes!==i.bytes)throw Error('Download is incomplete.');
 const blob=new Blob(chunks);
 report('Verifying download');
 await paintSupplyStage();
 if(await AtlasSHA256.digest(await blob.arrayBuffer())!==i.sha256)throw Error('Download checksum failed.');
 return new File([blob],i.file.split('/').pop())
}
async function install(i,status){
 if(busy||renderOfflineGuide())return false;
 busy=true;
 const dialog=status.closest('dialog');
 const buttons=dialog.querySelectorAll('article button,header button,header input,nav button,.supplyFilterDeck button,.supplyZipBtn');
 buttons.forEach(x=>x.disabled=true);
 const report=supplyProgress(status,i);
 status.textContent='';
 try{
  report('Downloading',0);
  const file=await download(i,report);
  if(i.type==='expedition'){
   const known=Object.hasOwn(APPROVED_OFFICIAL_ZIPS,i.id.toUpperCase());
   const trustOpts=i.official===true||(!Object.hasOwn(i,'official')&&known)?{trustedOfficial:true}:null;
   report('Extracting expedition');
   await paintSupplyStage();
   const files=await window.unpackExpedition(file,trustOpts);
   await AtlasLocalPackages.inventoryReady;
   report('Installing expedition');
   await paintSupplyStage();
   if(!await scanFiles(files,trustOpts))throw Error(scanRegistry5.lastError||'Installation cancelled.');
   state.prefs.expeditionDownloaded=true;save();
   if(typeof checkPatches==='function')checkPatches();
  }else if(i.type==='music'){
   if(!await window.installRadio(file,i,report))throw Error('Music installation cancelled or failed.');
   state.prefs.radioPackDownloaded=true;save();
   if(typeof checkPatches==='function')checkPatches();
  }else{
   report('Installing theme');
   await paintSupplyStage();
   if(!await installTheme(file,i))throw Error('Installation cancelled.');
  }
  status.textContent=i.title+' installed.';
  return true;
 }catch(e){
  status.textContent=e.message||'Installation failed. Existing supplies were kept.';
  return false;
 }finally{
  status.previousElementSibling.hidden=true;
  busy=false;
  buttons.forEach(x=>x.disabled=!!x.dataset.finished);
 }
}
function packStatus(i,exists){
 if(!exists)return {state:'available',update:false,unverified:false};
 const old=localStorage.getItem('atlasPanel.pack.'+i.id);
 if(old){
  if(old===i.sha256)return {state:'current',update:false,unverified:false};
  return {state:'update',update:true,unverified:false};
 }
 // Legacy or manually installed pack without a recorded catalogue hash.
 if(i.type==='theme'){
  const local=library.get(i.id)?.theme,pv=i.preview;
  if(local&&pv){
   const sameTokens=Array.isArray(pv.tokens)&&JSON.stringify(local.tokens)===JSON.stringify(pv.tokens);
   const sameSky=(local.sky||null)===(pv.sky||null);
   const sameRibbon=JSON.stringify(local.ribbon||null)===JSON.stringify(pv.ribbon||null);
   if(!sameTokens||!sameSky||!sameRibbon)return {state:'update',update:true,unverified:false};
  }
 }
 if(i.type==='music'){
  const local=radioPacks.find(p=>p.id===i.id||p.name===i.title);
  if(local&&i.preview&&JSON.stringify(local.artwork||null)!==JSON.stringify(i.preview))return {state:'update',update:true,unverified:false};
 }
 return {state:'unverified',update:false,unverified:true};
}
async function browse(category=""){
 if(renderOfflineGuide())return tell('Strict offline mode is on. Change it in Settings to connect.');
 if(!await AtlasButtons.confirm({title:'Connect to Supply Station?',message:'Atlas Cosmosis will retrieve the online catalogue from atlas-cosmosis.github.io. Your notes and progress stay on this device.',accept:'Connect'}))return;
 const {d,status,list}=dialog();
 try{
  const response=await fetch(base+'catalog.json?release=400c7',{credentials:'omit',cache:'no-cache',redirect:'error'});
  if(!response.ok)throw Error();const data=await response.json();
  if(data.schemaVersion!==1||!Array.isArray(data.items))throw Error();
  const items=data.items.filter(validItem);status.textContent=items.length?items.length+' supplies available.':'No supplies have been published yet.';try{localStorage.setItem('atlas.supply.counts.v1',JSON.stringify({expedition:items.filter(i=>i.type==='expedition').length,music:items.filter(i=>i.type==='music').length,theme:items.filter(i=>i.type==='theme').length}));if(view==='supply')document.querySelectorAll('.supplyPassCard').forEach(c=>{const em=c.querySelector('.supplyStubCount');if(!em)return;if(c.hasAttribute('data-expeditions'))em.textContent=supplyStubCount('expedition','PASSES');else if(c.hasAttribute('data-music'))em.textContent=supplyStubCount('music','PACKS');else if(c.hasAttribute('data-themes'))em.textContent=supplyStubCount('theme','SKINS');});}catch{}
 const expeditionCovers={astr101:'astr101',dino101:'dino101',geo101:'geo101',engt237:'engt237',infr237:'engt237',anat101:'anatomy',ecol101:'ecology',envr111:'environment',hydr311:'hydrology',plan121:'planning'};
  const kindWords={expedition:'expedition',music:'cosmic radio music',theme:'theme',misc:'miscellaneous'};
  const indexed=items.map(i=>{
   const level=supplyLevelOf(i),subjects=supplySubjectsOf(i),code=supplyCodeOf(i);
   return {i,level,subjects,code,stamp:Date.parse(i.updated||i.published)||0,hay:(code+' '+i.title+' '+i.description+' '+level+' '+subjects.join(' ')+' '+(Array.isArray(i.themes)?i.themes.join(' '):'')+' '+(kindWords[i.type]||i.type)).toLowerCase()};
  });
  const byTitle=[...indexed].sort((a,b)=>a.i.title.localeCompare(b.i.title,'en')||a.i.id.localeCompare(b.i.id));
  const byLatest=[...indexed].sort((a,b)=>(b.stamp-a.stamp)||a.i.title.localeCompare(b.i.title,'en')||a.i.id.localeCompare(b.i.id));
  const kindButtons=[...d.querySelectorAll('[data-kind]')],modeButtons=[...d.querySelectorAll('[data-mode]')],searchInput=d.querySelector('input');
  const filterDeck=d.querySelector('.supplyFilterDeck'),ageStrip=d.querySelector('.supplyAgeStrip'),subjectRow=d.querySelector('.supplySubjectRow');
  const updateNotice=d.querySelector('.supplyUpdateNotice'),updateTab=d.querySelector('[data-mode="Updates"]'),updateBadge=updateTab?.querySelector('.supplyModeBadge');
  await radioReadyPanel;
  let kind=category,mode=category?'Available':'Latest',activeLevel='',activeSubject='';
  function matches(i){
   if(i.type==='theme')return library.has(i.id);
   if(i.type==='music')return radioPacks.some(p=>p.id===i.id||p.name===i.title);
   const code=localStorage.getItem('atlasPanelAlt.code.'+i.id)||i.id.replaceAll('-','').toUpperCase();
   return catalog.some(b=>b.systemId===code||b.systemName===i.title||i.id==='beacon-drift'&&b.systemId==='BEACON')
  }
  const updatesAvailable=indexed.reduce((total,{i})=>total+(matches(i)&&packStatus(i,true).update?1:0),0);
  if(updateBadge){updateBadge.textContent=String(updatesAvailable);updateBadge.hidden=updatesAvailable===0;updateTab.setAttribute('aria-label',updatesAvailable?`Updates, ${updatesAvailable} available`:'Updates')}
  if(updateNotice&&updatesAvailable){
   updateNotice.hidden=false;
   updateNotice.innerHTML=`<strong>${updatesAvailable} update${updatesAvailable===1?'':'s'} available</strong><span>New versions are ready for installed supplies.</span><button type="button" data-review-updates>Review updates</button>`;
  }
  function renderFilters(){
   const showExpedFilters=!kind||kind==='expedition';
   filterDeck.hidden=!showExpedFilters;
   if(!showExpedFilters)return;
   const expedItems=indexed.filter(x=>x.i.type==='expedition');
   ageStrip.innerHTML=SUPPLY_LEVELS.map(lv=>{
    const count=expedItems.filter(x=>x.level===lv.id&&(!activeSubject||x.subjects.includes(activeSubject))).length;
    const pressed=activeLevel===lv.id;
    return `<button type="button" class="supplyAgeTile${pressed?' isActive':''}" data-level="${esc(lv.id)}" aria-pressed="${pressed}"><strong style="color:${lv.color}">${esc(lv.label)}</strong><small>${count} expedition${count===1?'':'s'}</small></button>`;
   }).join('');
   const allSubjPressed=!activeSubject;
   subjectRow.innerHTML=`<button type="button" class="supplySubjPill${allSubjPressed?' isActive':''}" data-subject="" aria-pressed="${allSubjPressed}">All subjects</button>`+SUPPLY_SUBJECTS.map(s=>{
    const count=expedItems.filter(x=>x.subjects.includes(s)&&(!activeLevel||x.level===activeLevel)).length;
    const pressed=activeSubject===s;
    return `<button type="button" class="supplySubjPill${pressed?' isActive':''}" data-subject="${esc(s)}" aria-pressed="${pressed}">${esc(s)} <span class="supplyCnt">${count}</span></button>`;
   }).join('');
  }
  function draw(message){
   const scrollY=list.scrollTop;
   kindButtons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===kind));
   modeButtons.forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
   renderFilters();
   const term=searchInput.value.trim().toLowerCase();
   const ordered=mode==='Latest'?byLatest:byTitle;
   const frag=document.createDocumentFragment();
   for(const {i,level,subjects,code,hay} of ordered){
    if((kind&&i.type!==kind)||(term&&!hay.includes(term)))continue;
    if(activeLevel&&(i.type!=='expedition'||level!==activeLevel))continue;
    if(activeSubject&&(i.type!=='expedition'||!subjects.includes(activeSubject)))continue;
    const exists=matches(i),key='atlasPanel.pack.'+i.id,st=packStatus(i,exists);
    const actionable=st.update||st.unverified;
    if(mode==='Installed'?!exists:mode==='Updates'?!actionable:exists)continue;

    const colors=supplyColorsOf(i);
    const row=document.createElement('article');
    row.className='supplyTicketCard';
    row.dataset.kind=i.type;row.dataset.id=i.id;row.dataset.code=code;
    row.style.setProperty('--ticket',colors.ticket);
    row.style.setProperty('--edge',colors.edge);

    const artWrap=document.createElement('div');
    artWrap.className='supplyTicketArtWrap';
    const artFrame=document.createElement('div');
    artFrame.className='supplyTicketArt';
    if(i.type==='music')artFrame.innerHTML=RadioArt.art(i.preview,i.id);
    else if(i.type==='theme')artFrame.innerHTML=renderArtworkTile(i.preview,i.id);
    else{
     const image=new Image();image.alt='';
     const cover=typeof i.cover==='string'&&/^assets\/covers\/[A-Za-z0-9_-]+\.(webp|png|jpe?g)$/i.test(i.cover)?new URL(i.cover,base).href:null;
     const fallback=Object.hasOwn(expeditionCovers,i.id)?'Assets/Orbit/'+expeditionCovers[i.id]+'.webp':i.id==='beacon-drift'?'Assets/Shared/beacon.svg':'Assets/Shared/Navigator/expeditions.webp';
     image.addEventListener('error',()=>{if(image.getAttribute('src')!==fallback)image.src=fallback},{once:true});
     image.src=cover||fallback;artFrame.append(image);
    }
    artWrap.append(artFrame);

    const body=document.createElement('div');
    body.className='supplyTicketBody';
    const tags=document.createElement('div');
    tags.className='supplyTicketTags';
    if(i.type==='expedition'){
     const lvInfo=SUPPLY_LEVELS.find(x=>x.id===level)||SUPPLY_LEVELS[3];
     const lvBadge=document.createElement('span');
     lvBadge.className='supplyLvlBadge lvl-'+lvInfo.tone;
     lvBadge.textContent=level;
     tags.append(lvBadge);
     for(const s of subjects){
      const sp=document.createElement('span');
      sp.className='supplySubjTag';
      sp.textContent=s;
      tags.append(sp);
     }
    }else{
     const kBadge=document.createElement('span');
     kBadge.className='supplySubjTag';
     kBadge.textContent=i.type==='music'?'Cosmic Radio':'Theme';
     tags.append(kBadge);
    }

    const title=document.createElement('h3');
    title.textContent=i.type==='expedition'?i.title.replace(/^Solar System\s+/i,''):i.title;
    const p=document.createElement('p');
    p.textContent=typeof i.summary==='string'&&i.summary.trim()?i.summary:i.description;

    const foot=document.createElement('div');
    foot.className='supplyTicketFoot';
    const meta=document.createElement('small');
    const sizeText=i.bytes<1000?i.bytes+' B':i.bytes<1e6?Math.ceil(i.bytes/1000)+' KB':(i.bytes/1e6).toFixed(1)+' MB';
    const worldText=i.type==='expedition'&&Number.isFinite(i.worlds)?i.worlds+' worlds · ':'';
    meta.textContent=worldText+'v'+i.version+' · '+sizeText+(st.unverified?' · Unverified':'');

    const button=document.createElement('button');
    button.type='button';
    button.className='supplyActionBtn';
    button.textContent='Install';
    if(exists){
     if(st.update){button.textContent='Update ready';button.classList.add('isUpdate');button.disabled=false}
     else if(st.unverified){button.textContent='Reinstall / update';button.classList.add('isUpdate');button.disabled=false}
     else{button.textContent='Installed ✓';button.classList.add('isInstalled');button.disabled=true;button.dataset.finished='yes'}
    }
    button.onclick=async()=>{if(busy)return;
     const action=st.unverified?'Reinstall':st.update?'Update':'Install';
     if(!await confirmSupply(i,sizeText,action,st.unverified))return;
     const previous=new Set(catalog.map(b=>b.systemId));
     if(await install(i,status)){
      if(i.type==='expedition'){
       const added=catalog.find(b=>!previous.has(b.systemId));if(added)localStorage.setItem('atlasPanelAlt.code.'+i.id,added.systemId)
      }
      localStorage.setItem(key,i.sha256);document.querySelector('.playerPanel')?.refresh();draw(status.textContent)
     }
    };
    foot.append(meta,button);
    body.append(tags,title,p,foot);

    const stub=document.createElement('div');
    stub.className='ticketStub supplyTicketStub';
    stub.setAttribute('aria-hidden','true');
    const stubBrand=document.createElement('b');
    stubBrand.textContent=i.type==='expedition'?'COSMOS':i.type==='music'?'RADIO':'THEME';
    const stubCode=document.createElement('span');
    stubCode.textContent=i.type==='expedition'?code:i.version;
    stub.append(stubBrand,stubCode);

    row.append(artWrap,body,stub);
    frag.append(row);
   }
   list.replaceChildren(frag);
   list.scrollTop=scrollY;
   status.textContent=message||(list.children.length?'':mode==='Updates'?'No updates available.':mode==='Installed'?'No installed supplies in this category.':'No matching supplies.')
  }
  d.querySelector('input').oninput=()=>draw();
  d.addEventListener('click',e=>{
   const btn=e.target.closest('button');if(!btn||busy)return;
   const x=btn.dataset;
   if('kind'in x){kind=x.kind;if(kind&&kind!=='expedition'){activeLevel='';activeSubject=''}d.querySelector('input').value='';list.scrollTop=0;draw()}
   else if('reviewUpdates'in x){kind='';mode='Updates';activeLevel='';activeSubject='';d.querySelector('input').value='';list.scrollTop=0;draw()}
   else if('mode'in x){mode=x.mode;list.scrollTop=0;draw()}
   else if('level'in x){activeLevel=activeLevel===x.level?'':x.level;list.scrollTop=0;draw()}
   else if('subject'in x){activeSubject=activeSubject===x.subject?'':x.subject;list.scrollTop=0;draw()}
  });
  draw();
 }catch{status.textContent='Could not load online supplies. You can still install a local file.'}
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if('browseSupplies' in b.dataset)browse('expeditions'in b.dataset?'expedition':'music'in b.dataset?'music':'themes'in b.dataset?'theme':'');
 else if('themeInstall' in b.dataset)chooseTheme();
 else if(b.dataset.discard)removeTheme(b.dataset.discard);
 else if(b.dataset.apply){selectTheme(b.dataset.apply);refreshThemes();tell('Theme applied.')}
 else if(b.dataset.look)preview(b.dataset.look)
});
})();

// All mounted community and official documents receive the same validated
// theme values. Package bytes and their integrity records remain untouched.
if(typeof prepareCommunityDocument5==='function'){
 const basePrepare=prepareCommunityDocument5;
 prepareCommunityDocument5=function(markup,path){
  const result=basePrepare(markup,path);
  const tag='<script>('+AtlasThemePack.toString()+')();<\/script>';
  return result.replace(/<\/body>/i,()=>tag+'</body>')
 };
}

;(()=>{
 if(location.protocol==='file:')return;
 const link=document.createElement('link');link.rel='manifest';link.href='./manifest.webmanifest';document.head.append(link);
 let prompt;
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});
 window.AtlasInstallApp={
  available:()=>Boolean(prompt),
  isStandalone:()=>Boolean(window.matchMedia?.('(display-mode: standalone)').matches||window.navigator?.standalone===true),
  install:async()=>{
   if(!prompt)return {installed:false,reason:'unavailable'};
   const deferred=prompt;prompt=null;
   try{
    await deferred.prompt();
    const res=await deferred.userChoice;
    return {installed:res?.outcome==='accepted',outcome:res?.outcome||'dismissed'};
   }catch(err){return {installed:false,reason:'error'}}
  }
 };
 function ask(worker,action,build,status){
  return new Promise((resolve,reject)=>{
   if(!worker){reject(Error('Offline setup is starting. Reopen Atlas Cosmosis and try again.'));return}
   const channel=new MessageChannel();
   let timer;
   const watchdog=()=>{
    clearTimeout(timer);
    timer=setTimeout(()=>{
     channel.port1.close();
     reject(Error('The offline app stopped responding. Reopen Atlas Cosmosis and check again.'));
    },90000);
   };
   channel.port1.onmessage=({data})=>{
    if(data.progress){
     watchdog();
     status.textContent='Verified '+data.progress+' of '+data.total+' files';
     return;
    }
    clearTimeout(timer);
    channel.port1.close();
    if(data.error)reject(Error(data.error));else resolve(data.build);
   };
   watchdog();
   try{worker.postMessage({action,build},[channel.port2])}
   catch(error){clearTimeout(timer);channel.port1.close();reject(error)}
  });
 }
 document.addEventListener('click',async e=>{
  if(!e.target.closest('[data-offline]'))return;
  const d=document.createElement('dialog');d.className='popUi';
  d.innerHTML='<h2>Offline app</h2><p role="status">Checking this device…</p><p>Keep a backup of your progress. Clearing browser data removes offline content.</p><div class="row"><button class="primary" disabled>Check for updates</button><button>Close</button></div>';
  document.body.append(d);d.onclose=()=>d.remove();d.showModal();
  const status=d.querySelector('p'),[action,close]=d.querySelectorAll('button');
  close.onclick=()=>d.close();
  try{
   if(!navigator.serviceWorker||!isSecureContext)throw Error('Offline setup needs a supported browser and HTTPS or localhost.');
   if(renderOfflineGuide())throw Error('Strict offline mode is on. Turn it off in Settings to check for updates.');
   const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
   await navigator.serviceWorker.ready;
   const worker=reg.active;
   const current=await ask(worker,'status',null,status);
   status.textContent=current?'Offline copy saved on this device.':'No complete offline copy found. Save the app to install or repair it.';
   if(!current)action.textContent='Check download size';
   if(prompt&&current){
    const button=document.createElement('button');button.textContent='Install Atlas Cosmosis';button.onclick=()=>{prompt.prompt();prompt=null;button.remove()};close.before(button);
   }
   action.disabled=false;
   let next;
   const backup=document.createElement('button');
   backup.type='button';
   backup.textContent='Export backup';
   backup.onclick=()=>exportBackupSnapshot();
   backup.hidden=true;
   close.before(backup);
   function saveBeforeContinuing(){
    if(save()) {
     backup.hidden=true;
     return true;
    }
    backup.hidden=false;
    status.textContent=profileStore4.lastReason==='conflict'
     ? 'Another tab saved a newer profile. Export a backup of your work in this tab before reopening Atlas Cosmosis.'
     : 'Your progress could not be saved. Export a backup or free browser storage, then try again.';
    return false;
   }
   action.onclick=async()=>{
    action.disabled=true;
    try{
     if(renderOfflineGuide())throw Error('Strict offline mode is on.');
     if(!next){
      const r=await fetch('./shell.json',{cache:'no-store'});
      if(!r.ok)throw Error('App inventory unavailable.');
      const m=await r.json();
      if(m.build===current){status.textContent='Your offline copy is up to date.';return}
      const entries=Object.values(m.files||{});
      if(!/^[a-f0-9]{16}$/.test(m.build)||!entries.length||
         entries.some(entry=>!Array.isArray(entry)||!Number.isSafeInteger(entry[0])||entry[0]<0))
       throw Error('The app download inventory is invalid.');
      const bytes=entries.reduce((total,[size])=>total+size,0);
      next=m.build;
      status.textContent=(bytes/1e6).toFixed(1)+' MB to download. Close other Atlas Cosmosis tabs first.';
      action.textContent=current?'Download update':'Save offline';
     }else{
      if(!saveBeforeContinuing())return;
      status.textContent='Downloading…';
      await ask(worker,'install',next,status);
      status.textContent='Ready offline. Reopen Atlas Cosmosis to use the saved version. Use your browser’s Install or Add to Home Screen option to add an icon.';
      action.textContent='Reopen Atlas Cosmosis';
      action.onclick=()=>{if(saveBeforeContinuing())location.reload()};
     }
    }catch(err){status.textContent='Could not complete the request. '+err.message+' Check your connection and free storage.';next=null;action.textContent='Try again'}
    finally{action.disabled=false}
   };
  }catch(err){status.textContent=err.message;action.hidden=true}
 });
})();

;'use strict';
function syncAdaptiveRadio(box){
 const pick=x=>box.querySelector(x),groups=[...box.querySelectorAll('.categoryBody')];
 const names=['Display & access','Motion','Sound','Learning','Help & tutorial','Data & storage','Install & update','Privacy & credits'];
 const icons=['M3 4h18v13H3z M8 21h8M12 17v4','M2 7h9a3 3 0 1 0-3-3M4 12h15a3 3 0 1 0-3-3M2 17h10a3 3 0 1 1-3 3','M3 9h4l6-5v16l-6-5H3z M16 9q3 3 0 6M19 5q6 7 0 14','M3 5q6-2 9 1 3-3 9-1v15q-5-2-9 0-4-2-9 0zM12 6v14','M12 2a10 10 0 1 0 .01 0M9 9a3 3 0 1 1 4 3l-1 2M12 17v.2','M3 5h18v15H3zM3 10h18M8 15h8','M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6','M12 2l9 4q0 12-9 16Q3 18 3 6zM8 12l3 3 5-6'];
 const immersive=pick('#fullToggle').closest('.settingsActions');
 groups[0].prepend(immersive);
 groups[6].append(pick('#strictPanel').closest('label'));
 groups[3].append(pick('[data-opt=showSchool]').closest('label'));
 const access=document.createElement('div'),themes=document.createElement('div');
 const appearance=pick('[data-theme=appearanceTheme]').closest('.settingsSectionUi');
 appearance.querySelector('h3').textContent='Accessibility';
 appearance.querySelector('p')?.remove();
 pick('[data-theme=appearanceTheme]').closest('label').remove();
 access.append(appearance,pick('[data-opt=dyslexicFont]').closest('label'),pick('[data-opt=monoUi]').closest('label'));
 themes.innerHTML='<div id="themeShelf"></div>';
 groups[0].insertAdjacentHTML('afterbegin','<h3>Display</h3>');
 groups[0].insertAdjacentHTML('beforeend','<button class="tune" data-player>'+RadioArt.art(radioCurrent?.artwork,radioCurrent?.packId)+'<span>Cosmic Radio<small id="song">'+esc(radioStateUi().track||'Onboard music')+'</small></span><b>Open player ›</b></button>');
 groups[2].insertAdjacentHTML('afterbegin','<button data-player>Open Cosmic Radio</button>');
 names[0]='Display';names.splice(1,0,'Themes','Accessibility');
 icons.splice(1,0,'M3 12a9 9 0 1 1 18 0a5 5 0 0 1-5 5h-2q-2 0-1 2t-2 2a9 9 0 0 1-8-9M7 11h1m2-4h1m3 1h1m1 4h1','M12 3v2M3 7l9 2 9-2M12 9v5l-5 7m5-7 5 7');
 groups.splice(1,0,themes,access);
 return '<div class="prefsPanel">'+
 '<aside>'+groups.map((g,i)=>'<button data-cat="'+i+'" aria-pressed="'+(!i)+'"><svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[i]+'"/></svg>'+names[i]+'</button>').join('')+'</aside>'+
 '<div class="detailPanel">'+
 groups.map((g,i)=>'<section data-pane="'+i+'" '+(i?'hidden':'')+'><button class="backPanel">‹ All settings</button>'+g.innerHTML+'</section>').join('')+'</div></div>'
}
settingsModal=function(paneIdx,scrollTop,focusSelector){
 modalShell('Settings',settingsHTML());syncImmersiveExperience();refreshThemes();
 const panel=document.querySelector('.prefsPanel');
 if(panel&&paneIdx!=null){
  const idx=String(paneIdx);
  panel.classList.add('insidePanel');
  if(typeof syncSettingsCloseBtn==='function')syncSettingsCloseBtn(panel);
  panel.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==idx);
  panel.querySelectorAll('[data-cat]').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.cat===idx)));
  if(idx==='1')refreshThemes();
 }
 $("modalbody").scrollTop=typeof scrollTop==='number'?scrollTop:0;
 if(focusSelector){
  const restore=()=>{const el=document.querySelector(focusSelector);if(el&&!el.closest('[hidden]'))el.focus({preventScroll:true});if(typeof scrollTop==='number')$("modalbody").scrollTop=scrollTop};
  restore();requestAnimationFrame(()=>requestAnimationFrame(restore));
 }
};
const formatRadioClock=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0');
function playerPanel(){
 if(document.querySelector('.playerPanel'))return;
 AtlasQuickRadio.close();
 const d=document.createElement('dialog');d.className='playerPanel';d.setAttribute('aria-label','Cosmic Radio');
 d.innerHTML=`<header><h2>Cosmic Radio</h2><button class="ac-btn ac-btn--compact" data-ac-role="compact" data-act="close">Close</button></header>
 <div class="deckPanel"><div class="mixPanel"><div class="wordPanel">ATLAS COSMOSIS</div>
 <button type="button" class="coverPanel coverBtnPanel" data-act="visualiser" aria-label="Expand full-screen visualiser" title="Expand visualiser"><span class="coverArtSlot"></span><span class="expandIcon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></span></button>
 <h2 id="titlePanel"></h2><div id="artistPanel"></div><small id="albumPanel"></small>
 <input type="range" aria-label="Track position" id="seekPanel" step=".1" min="0" value="0"><div class="timesPanel"><span></span><span></span></div>
 <div class="playSlot"><button aria-label="Previous track" data-act="prev">|◀︎</button><button data-act="-30" aria-label="Back 30 seconds">−30</button><button data-act="toggle"></button><button data-act="30" aria-label="Forward 30 seconds">+30</button><button aria-label="Next track" data-act="next">▶︎|</button></div>
 <div class="volumePanel"><button class="ac-btn ac-btn--compact" data-ac-role="compact" data-act="mute">Mute</button><input aria-label="Volume" type="range" id="volPanel" min="0" max="100" value="${state.prefs.volume}"><output>${state.prefs.volume}%</output></div>
 </div><div>
 <div class="row"><button class="ac-btn ac-btn--compact" data-ac-role="compact" data-act="shuffle">Shuffle</button><button class="ac-btn ac-btn--compact" data-ac-role="compact" data-act="repeat">Repeat track</button><button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" data-browse-supplies data-music>Get more radio packs ↗</button></div>
 <h3>Radio packs</h3><div id="packsPanelAlt"></div><small>Turn a pack off to skip its songs without deleting it.</small>
 <details><summary>Tracks and credits</summary><div id="queuePanel"></div></details>
 </div></div>
 <div class="radioVizOverlay" aria-hidden="true" role="region" aria-label="Cosmic Radio full-screen visualiser">
  <canvas class="radioVizCanvas"></canvas>
  <div class="radioVizCenter"><div class="radioVizLogoBox"><img src="Assets/Shared/radio.svg" alt="Cosmic Radio"></div></div>
  <div class="radioVizCorner"><strong>Atlas Cosmosis</strong><span class="radioVizTrackLine"></span></div>
  <button type="button" class="radioVizMinBtn" data-act="minimiseViz"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14h6v6M20 10h-6V4M14 10l7-7M10 14l-7 7"/></svg>Minimise</button>
 </div>`;
 document.body.append(d);window.AtlasButtons?.refresh(d);d.showModal();
 let last,volume=state.prefs.volume||65,vizOpen=false,vizAnimating=false,vizRaf=0,vizTheme={base:'#172553',light:'#73e5eb'},vizMeteor=null,vizNextMeteorAt=0;
 const vizOverlay=d.querySelector('.radioVizOverlay'),vizCanvas=d.querySelector('.radioVizCanvas'),vizTrackLine=d.querySelector('.radioVizTrackLine'),coverBtn=d.querySelector('.coverBtnPanel');
 const vizStars=Array.from({length:86},(_,i)=>{
  const s1=Math.sin(i*12.9898+78.233)*43758.5453,s2=Math.sin(i*39.346+11.135)*24634.6345,s3=Math.sin(i*73.156+45.812)*19283.4123;
  return {x:s1-Math.floor(s1),y:s2-Math.floor(s2),r:i%13===0?1.65:i%5===0?1.15:0.55+(s3-Math.floor(s3))*0.5,tw:0.6+((i*37)%100)/40,ph:i*1.17,glint:i%12===0};
 });
 const vizColorProbe=document.createElement('canvas').getContext('2d');
 function parseCssRgb(val,fallback){
  if(!val||!vizColorProbe)return fallback;
  try{
   vizColorProbe.fillStyle='#000000';vizColorProbe.fillStyle=val.trim();
   const c=vizColorProbe.fillStyle;
   if(c.startsWith('#')&&c.length===7){const n=parseInt(c.slice(1),16);return [(n>>16)&255,(n>>8)&255,n&255]}
   const m=c.match(/\d+/g);if(m&&m.length>=3)return [+m[0],+m[1],+m[2]];
  }catch{}
  return fallback;
 }
 function mixRgb(a,b,t){return [Math.round(a[0]+(b[0]-a[0])*t),Math.round(a[1]+(b[1]-a[1])*t),Math.round(a[2]+(b[2]-a[2])*t)]}
 function shiftHueRgb(rgb,deg){
  let r=rgb[0]/255,g=rgb[1]/255,b=rgb[2]/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;
  let h=0,s=max?d/max:0,v=max;
  if(d){h=(max===r?((g-b)/d+(g<b?6:0)):max===g?((b-r)/d+2):((r-g)/d+4))/6}
  h=(h+deg/360+1)%1;s=Math.min(1,Math.max(0.45,s));v=Math.min(1,Math.max(0.72,v));
  const i=Math.floor(h*6),f=h*6-i,p=v*(1-s),q=v*(1-f*s),t=v*(1-(1-f)*s);
  const m=[[v,t,p],[q,v,p],[p,v,t],[p,q,v],[t,p,v],[v,p,q]][i%6];
  return [Math.round(m[0]*255),Math.round(m[1]*255),Math.round(m[2]*255)];
 }
 let vizBlendPal=null;
 function getThemeVizColors(){
  const cs=getComputedStyle(document.documentElement);
  const rawBg=parseCssRgb(cs.getPropertyValue('--ac-bg')||cs.getPropertyValue('--bg'),[11,20,36]);
  const accent=parseCssRgb(cs.getPropertyValue('--ac-accent')||cs.getPropertyValue('--a'),[153,226,223]);
  const albumBase=parseCssRgb(vizTheme.base,rawBg);
  const albumLight=parseCssRgb(vizTheme.light,accent);
  const skyTop=mixRgb(albumBase,[4,7,16],0.74);
  const skyMid=mixRgb(albumBase,[7,12,26],0.54);
  const skyLow=mixRgb(albumBase,[5,9,20],0.66);
  const baseGlow=mixRgb(albumBase,[210,224,245],0.34);
  const lum=c=>0.2126*c[0]+0.7152*c[1]+0.0722*c[2];
  const meteorLight=lum(albumLight)>=lum(albumBase)?albumLight:albumBase;
  const ribbon1=mixRgb(albumLight,accent,0.14);
  const ribbon2=mixRgb(shiftHueRgb(albumLight,24),baseGlow,0.32);
  const ribbon3=mixRgb(shiftHueRgb(albumLight,-22),baseGlow,0.42);
  return {skyTop,skyMid,skyLow,ribbon1,ribbon2,ribbon3,meteorLight};
 }
 let vizLastFrame=0;
 function lerpRgb(a,b,f){return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f]}
 function roundRgb(c){return [Math.round(c[0]),Math.round(c[1]),Math.round(c[2])]}
 function stepVizPalette(target,now,reduced){
  if(!vizBlendPal||reduced){vizBlendPal=target;vizLastFrame=now;return target}
  const dt=vizLastFrame?Math.min(100,Math.max(0,now-vizLastFrame)):16.6;
  vizLastFrame=now;
  const f=1-Math.exp(-dt/750);
  vizBlendPal={
   skyTop:lerpRgb(vizBlendPal.skyTop,target.skyTop,f),
   skyMid:lerpRgb(vizBlendPal.skyMid,target.skyMid,f),
   skyLow:lerpRgb(vizBlendPal.skyLow,target.skyLow,f),
   ribbon1:lerpRgb(vizBlendPal.ribbon1,target.ribbon1,f),
   ribbon2:lerpRgb(vizBlendPal.ribbon2,target.ribbon2,f),
   ribbon3:lerpRgb(vizBlendPal.ribbon3,target.ribbon3,f),
   meteorLight:lerpRgb(vizBlendPal.meteorLight||target.meteorLight,target.meteorLight,f)
  };
  return {
   skyTop:roundRgb(vizBlendPal.skyTop),
   skyMid:roundRgb(vizBlendPal.skyMid),
   skyLow:roundRgb(vizBlendPal.skyLow),
   ribbon1:roundRgb(vizBlendPal.ribbon1),
   ribbon2:roundRgb(vizBlendPal.ribbon2),
   ribbon3:roundRgb(vizBlendPal.ribbon3),
   meteorLight:roundRgb(vizBlendPal.meteorLight)
  };
 }
 function drawVizFrame(now){
  const ctx=vizCanvas.getContext('2d');if(!ctx)return;
  const dpr=Math.min(window.devicePixelRatio||1,state.prefs.performance?1:1.5);
  const w=window.innerWidth,h=window.innerHeight;
  if(vizCanvas.width!==Math.round(w*dpr)||vizCanvas.height!==Math.round(h*dpr)){
   vizCanvas.width=Math.round(w*dpr);vizCanvas.height=Math.round(h*dpr);
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);
  const reduced=window.AtlasMotionPolicy?window.AtlasMotionPolicy.isReduced(state.prefs):(!state.prefs.motion||document.documentElement.dataset.motionMode==='off'||(document.documentElement.dataset.motionMode!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches));
  const playing=!!(radioAudio&&!radioAudio.paused);
  const t=reduced?2.4:(now*0.00038*(playing?1:0.28));
  const pal=stepVizPalette(getThemeVizColors(),now,reduced);
  const bgGrad=ctx.createLinearGradient(0,0,0,h);
  bgGrad.addColorStop(0,`rgb(${pal.skyTop[0]},${pal.skyTop[1]},${pal.skyTop[2]})`);
  bgGrad.addColorStop(0.58,`rgb(${pal.skyMid[0]},${pal.skyMid[1]},${pal.skyMid[2]})`);
  bgGrad.addColorStop(1,`rgb(${pal.skyLow[0]},${pal.skyLow[1]},${pal.skyLow[2]})`);
  ctx.fillStyle=bgGrad;ctx.fillRect(0,0,w,h);
  for(const s of vizStars){
   const sx=s.x*w,sy=s.y*h;
   const tw=0.22+0.68*(0.5+0.5*Math.sin(t*2.6*s.tw+s.ph));
   ctx.fillStyle=`rgba(235,244,255,${tw.toFixed(3)})`;
   ctx.beginPath();ctx.arc(sx,sy,s.r,0,Math.PI*2);ctx.fill();
   if(s.glint&&tw>0.58){
    const len=s.r*4.0*tw;
    ctx.strokeStyle=`rgba(${pal.ribbon1[0]},${pal.ribbon1[1]},${pal.ribbon1[2]},${(tw*0.36).toFixed(3)})`;
    ctx.lineWidth=0.8;ctx.beginPath();
    ctx.moveTo(sx-len,sy);ctx.lineTo(sx+len,sy);ctx.moveTo(sx,sy-len);ctx.lineTo(sx,sy+len);ctx.stroke();
   }
  }
  ctx.save();ctx.globalCompositeOperation='screen';
  const curtains=[
   {baseY:0.38,amp:0.08,freq:1.12,speed:0.78,lift:0.30,c1:pal.ribbon1,c2:pal.ribbon2,alpha:0.28,glows:4,fadeRate:0.55,fadePhase:0.0},
   {baseY:0.55,amp:0.088,freq:0.92,speed:-0.62,lift:0.34,c1:pal.ribbon2,c2:pal.ribbon3,alpha:0.23,glows:4,fadeRate:0.46,fadePhase:2.1},
   {baseY:0.71,amp:0.064,freq:1.28,speed:0.48,lift:0.25,c1:pal.ribbon3,c2:pal.ribbon1,alpha:0.18,glows:3,fadeRate:0.62,fadePhase:4.2}
  ];
  const steps=36;
  for(let ci=0;ci<curtains.length;ci++){
   const c=curtains[ci];
   const breath=reduced?0.82:(0.42+0.58*(0.5+0.5*Math.sin(t*c.fadeRate+c.fadePhase)));
   const effAlpha=c.alpha*breath;
   const pts=[],topPts=[];
   for(let k=0;k<=steps;k++){
    const u=k/steps,px=(-0.08+u*1.16)*w;
    const wave=Math.sin(u*Math.PI*2*c.freq+t*c.speed+ci*1.9)*c.amp*h+Math.cos(u*Math.PI*2.7-t*c.speed*0.65+ci)*c.amp*0.38*h;
    const tilt=(u-0.5)*h*(ci%2?-0.13:0.15);
    const py=c.baseY*h+wave+tilt;
    const edgeTaper=Math.sin(u*Math.PI);
    const liftH=c.lift*h*(0.55+0.45*edgeTaper)*(0.74+0.26*Math.sin(u*Math.PI*3.0+t*0.85+ci*1.4));
    pts.push([px,py]);
    topPts.push([px,py-liftH]);
   }
   const minY=Math.min(...topPts.map(p=>p[1]));
   const maxY=Math.max(...pts.map(p=>p[1]))+h*0.05;
   const grad=ctx.createLinearGradient(0,maxY,0,minY);
   grad.addColorStop(0,'rgba(0,0,0,0)');
   grad.addColorStop(0.18,`rgba(${c.c1[0]},${c.c1[1]},${c.c1[2]},${effAlpha.toFixed(3)})`);
   grad.addColorStop(0.56,`rgba(${c.c2[0]},${c.c2[1]},${c.c2[2]},${(effAlpha*0.48).toFixed(3)})`);
   grad.addColorStop(1,'rgba(0,0,0,0)');
   ctx.beginPath();
   ctx.moveTo(pts[0][0],pts[0][1]+h*0.03);
   for(let k=0;k<pts.length-1;k++){
    const mx=(pts[k][0]+pts[k+1][0])*0.5,my=(pts[k][1]+pts[k+1][1])*0.5;
    ctx.quadraticCurveTo(pts[k][0],pts[k][1],mx,my);
   }
   ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
   ctx.lineTo(topPts[topPts.length-1][0],topPts[topPts.length-1][1]);
   for(let k=topPts.length-1;k>0;k--){
    const mx=(topPts[k][0]+topPts[k-1][0])*0.5,my=(topPts[k][1]+topPts[k-1][1])*0.5;
    ctx.quadraticCurveTo(topPts[k][0],topPts[k][1],mx,my);
   }
   ctx.lineTo(topPts[0][0],topPts[0][1]);
   ctx.closePath();ctx.fillStyle=grad;ctx.fill();
   // Soft fading crest that dissolves cleanly toward left and right edges
   ctx.save();
   const crestGrad=ctx.createLinearGradient(0,0,w,0);
   crestGrad.addColorStop(0,'rgba(0,0,0,0)');
   crestGrad.addColorStop(0.18,`rgba(${c.c1[0]},${c.c1[1]},${c.c1[2]},${(effAlpha*0.38).toFixed(3)})`);
   crestGrad.addColorStop(0.82,`rgba(${c.c1[0]},${c.c1[1]},${c.c1[2]},${(effAlpha*0.38).toFixed(3)})`);
   crestGrad.addColorStop(1,'rgba(0,0,0,0)');
   ctx.strokeStyle=crestGrad;
   ctx.lineWidth=2.2;ctx.lineCap='round';ctx.beginPath();
   ctx.moveTo(pts[0][0],pts[0][1]);
   for(let k=0;k<pts.length-1;k++){
    const mx=(pts[k][0]+pts[k+1][0])*0.5,my=(pts[k][1]+pts[k+1][1])*0.5;
    ctx.quadraticCurveTo(pts[k][0],pts[k][1],mx,my);
   }
   ctx.lineTo(pts[pts.length-1][0],pts[pts.length-1][1]);
   ctx.stroke();
   ctx.restore();
   // Gentle radial aurora blooms that fade with each curtain's breath
   for(let g=0;g<c.glows;g++){
    const idx=Math.max(3,Math.min(steps-3,Math.round(((g+0.5)/c.glows)*steps)));
    const [gx,gy]=pts[idx];
    const pulse=0.4+0.6*(0.5+0.5*Math.sin(t*1.05+g*2.1+ci*1.7));
    const rad=Math.max(w,h)*(0.13+0.06*pulse);
    const bloom=ctx.createRadialGradient(gx,gy-rad*0.28,0,gx,gy-rad*0.28,rad);
    bloom.addColorStop(0,`rgba(${c.c1[0]},${c.c1[1]},${c.c1[2]},${(effAlpha*0.28*pulse).toFixed(3)})`);
    bloom.addColorStop(0.5,`rgba(${c.c2[0]},${c.c2[1]},${c.c2[2]},${(effAlpha*0.12*pulse).toFixed(3)})`);
    bloom.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=bloom;ctx.beginPath();ctx.arc(gx,gy-rad*0.28,rad,0,Math.PI*2);ctx.fill();
   }
  }
  ctx.restore();
  // Occasional shooting star / meteorite tinted with the lightest colour of the active album theme
  if(!reduced){
   if(!vizNextMeteorAt)vizNextMeteorAt=now+6000+Math.random()*6000;
   if(!vizMeteor&&now>=vizNextMeteorAt){
    const goRight=Math.random()<0.62;
    const angle=(18+Math.random()*16)*Math.PI/180;
    const dist=Math.max(w,h)*(0.26+Math.random()*0.14);
    const sx=goRight?(w*(0.10+Math.random()*0.44)):(w*(0.46+Math.random()*0.44));
    const sy=h*(0.08+Math.random()*0.34);
    const dx=Math.cos(angle)*dist*(goRight?1:-1);
    const dy=Math.sin(angle)*dist;
    vizMeteor={start:now,dur:900+Math.random()*450,sx,sy,dx,dy,tail:Math.min(180,Math.max(84,dist*0.36))};
   }
   if(vizMeteor){
    const p=(now-vizMeteor.start)/vizMeteor.dur;
    if(p>=1){
     vizMeteor=null;
     vizNextMeteorAt=now+14000+Math.random()*12000;
    }else if(p>=0){
     const e=1-Math.pow(1-p,2.15);
     const alpha=Math.sin(p*Math.PI);
     const hx=vizMeteor.sx+vizMeteor.dx*e;
     const hy=vizMeteor.sy+vizMeteor.dy*e;
     const len=Math.hypot(vizMeteor.dx,vizMeteor.dy)||1;
     const ux=vizMeteor.dx/len,uy=vizMeteor.dy/len;
     const tailLen=vizMeteor.tail*(0.45+0.55*Math.sin(p*Math.PI));
     const tx=hx-ux*tailLen,ty=hy-uy*tailLen;
     const mc=pal.meteorLight||pal.ribbon1;
     const headTint=mixRgb(mc,[255,255,255],0.42);
     ctx.save();ctx.globalCompositeOperation='screen';
     const haloGrad=ctx.createLinearGradient(tx,ty,hx,hy);
     haloGrad.addColorStop(0,'rgba(0,0,0,0)');
     haloGrad.addColorStop(0.55,`rgba(${mc[0]},${mc[1]},${mc[2]},${(0.16*alpha).toFixed(3)})`);
     haloGrad.addColorStop(1,`rgba(${mc[0]},${mc[1]},${mc[2]},${(0.38*alpha).toFixed(3)})`);
     ctx.strokeStyle=haloGrad;ctx.lineWidth=5.5;ctx.lineCap='round';
     ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(hx,hy);ctx.stroke();
     const coreGrad=ctx.createLinearGradient(tx,ty,hx,hy);
     coreGrad.addColorStop(0,'rgba(0,0,0,0)');
     coreGrad.addColorStop(0.65,`rgba(${mc[0]},${mc[1]},${mc[2]},${(0.60*alpha).toFixed(3)})`);
     coreGrad.addColorStop(1,`rgba(${headTint[0]},${headTint[1]},${headTint[2]},${(0.96*alpha).toFixed(3)})`);
     ctx.strokeStyle=coreGrad;ctx.lineWidth=2.0;ctx.lineCap='round';
     ctx.beginPath();ctx.moveTo(tx,ty);ctx.lineTo(hx,hy);ctx.stroke();
     const bloom=ctx.createRadialGradient(hx,hy,0,hx,hy,10);
     bloom.addColorStop(0,`rgba(${headTint[0]},${headTint[1]},${headTint[2]},${(0.88*alpha).toFixed(3)})`);
     bloom.addColorStop(0.45,`rgba(${mc[0]},${mc[1]},${mc[2]},${(0.42*alpha).toFixed(3)})`);
     bloom.addColorStop(1,'rgba(0,0,0,0)');
     ctx.fillStyle=bloom;ctx.beginPath();ctx.arc(hx,hy,10,0,Math.PI*2);ctx.fill();
     ctx.restore();
    }
   }
  }
  // Subtle edge vignette so ribbons fade smoothly into the outer sky
  const vig=ctx.createRadialGradient(w*0.5,h*0.5,Math.min(w,h)*0.28,w*0.5,h*0.5,Math.max(w,h)*0.78);
  vig.addColorStop(0,'rgba(0,0,0,0)');
  vig.addColorStop(1,`rgba(${pal.skyTop[0]},${pal.skyTop[1]},${pal.skyTop[2]},0.52)`);
  ctx.fillStyle=vig;ctx.fillRect(0,0,w,h);
 }
 function startVizLoop(){
  cancelAnimationFrame(vizRaf);
  const reduced=window.AtlasMotionPolicy?window.AtlasMotionPolicy.isReduced(state.prefs):(!state.prefs.motion||document.documentElement.dataset.motionMode==='off'||(document.documentElement.dataset.motionMode!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches));
  drawVizFrame(performance.now());
  if(reduced)return;
  const loop=now=>{if(!vizOpen)return;drawVizFrame(now);vizRaf=requestAnimationFrame(loop)};
  vizRaf=requestAnimationFrame(loop);
 }
 function coverClipInset(){
  const rect=coverBtn.getBoundingClientRect(),vw=window.innerWidth,vh=window.innerHeight;
  const top=Math.max(0,Math.round(rect.top));
  const right=Math.max(0,Math.round(vw-rect.right));
  const bottom=Math.max(0,Math.round(vh-rect.bottom));
  const left=Math.max(0,Math.round(rect.left));
  return `inset(${top}px ${right}px ${bottom}px ${left}px round 16px)`;
 }
 function setVizScrollLock(locked){
  d.classList.toggle('viz-open',locked);
  document.documentElement.classList.toggle('viz-lock',locked);
  document.body.classList.toggle('viz-lock',locked);
 }
 function openViz(){
  if(vizOpen||vizAnimating)return;
  vizAnimating=true;vizOpen=true;vizMeteor=null;vizNextMeteorAt=0;
  setVizScrollLock(true);
  const reduced=window.AtlasMotionPolicy?window.AtlasMotionPolicy.isReduced(state.prefs):(!state.prefs.motion||document.documentElement.dataset.motionMode==='off'||(document.documentElement.dataset.motionMode!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches));
  vizOverlay.setAttribute('aria-hidden','false');
  vizOverlay.classList.add('is-open');
  startVizLoop();
  if(reduced){
   vizOverlay.style.transition='none';vizOverlay.style.clipPath='inset(0px 0px 0px 0px round 0px)';vizOverlay.style.opacity='1';
   vizOverlay.classList.add('is-settled');vizAnimating=false;
   d.querySelector('.radioVizMinBtn')?.focus({preventScroll:true});return;
  }
  vizOverlay.style.transition='none';
  vizOverlay.style.clipPath=coverClipInset();
  vizOverlay.style.opacity='0.25';
  void vizOverlay.offsetWidth;
  requestAnimationFrame(()=>{
   vizOverlay.style.transition='clip-path 0.50s cubic-bezier(0.22,1,0.36,1), opacity 0.26s ease';
   vizOverlay.style.clipPath='inset(0px 0px 0px 0px round 0px)';
   vizOverlay.style.opacity='1';
   vizOverlay.classList.add('is-settled');
   let finished=false;
   const onEnd=e=>{if(e&&e.propertyName!=='clip-path')return;if(finished)return;finished=true;vizOverlay.removeEventListener('transitionend',onEnd);vizAnimating=false;d.querySelector('.radioVizMinBtn')?.focus({preventScroll:true})};
   vizOverlay.addEventListener('transitionend',onEnd);
   setTimeout(onEnd,540);
  });
 }
 function closeViz(){
  if(!vizOpen||vizAnimating)return;
  vizAnimating=true;
  vizOverlay.classList.remove('is-settled');
  const reduced=window.AtlasMotionPolicy?window.AtlasMotionPolicy.isReduced(state.prefs):(!state.prefs.motion||document.documentElement.dataset.motionMode==='off'||(document.documentElement.dataset.motionMode!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches));
  let finished=false;
  const done=e=>{
   if(e&&e.propertyName!=='clip-path')return;
   if(finished)return;finished=true;
   vizOverlay.removeEventListener('transitionend',done);
   vizOverlay.classList.remove('is-open');vizOverlay.setAttribute('aria-hidden','true');
   vizOverlay.style.transition='none';vizOverlay.style.clipPath='';vizOverlay.style.opacity='';
   cancelAnimationFrame(vizRaf);vizOpen=false;vizAnimating=false;vizMeteor=null;vizNextMeteorAt=0;
   setVizScrollLock(false);
   coverBtn?.focus({preventScroll:true});
  };
  if(reduced){done();return}
  vizOverlay.style.transition='clip-path 0.44s cubic-bezier(0.4,0,0.2,1), opacity 0.24s ease 0.18s';
  vizOverlay.style.clipPath=coverClipInset();
  vizOverlay.style.opacity='0';
  vizOverlay.addEventListener('transitionend',done);
  setTimeout(done,480);
 }
 d.addEventListener('cancel',e=>{if(vizOpen){e.preventDefault();closeViz()}});
 function tick(){
  const t=radioCurrent,a=radioAudio,dur=Number.isFinite(a?.duration)?a.duration:t?.duration||0,pos=a?.currentTime||0;
  if(last!==t||!d.dataset.cover){
   last=t;$('titlePanel').textContent=t?.title||'Choose a pack';
   $('artistPanel').textContent=t?.artist?t.artist:'';
   $('albumPanel').textContent=t?.packName||'Atlas Cosmosis';
   if(vizTrackLine)vizTrackLine.textContent=t?.title?(t.artist?`${t.title} · ${t.artist}`:t.title):'Cosmic Radio';
   d.dataset.cover=t?.packId||'base';
   d.querySelector('.coverArtSlot').innerHTML=RadioArt.art(t?.artwork,t?.packId);
   const art=RadioArt.read(t?.artwork,t?.packId);
   vizTheme={base:art.base||'#172553',light:art.light||'#73e5eb'};
   d.style.setProperty('--night',art.base);d.style.setProperty('--beam',art.light);
   const shortcut=document.querySelector('.tune .radioArt');if(shortcut)shortcut.outerHTML=RadioArt.art(art)
  }
  const seek=$('seekPanel');seek.disabled=!dur;seek.max=dur;seek.value=pos;
  seek.nextElementSibling.firstChild.textContent=formatRadioClock(pos);seek.nextElementSibling.lastChild.textContent=formatRadioClock(dur);
  const playing=!!(a&&!a.paused);
  const btn=d.querySelector('[data-act=toggle]');btn.textContent=playing?'Ⅱ':'▶︎';btn.setAttribute('aria-label',playing?'Pause':'Play');
  if(coverBtn){coverBtn.classList.toggle('is-playing',playing);coverBtn.disabled=!playing;coverBtn.title=playing?'Expand visualiser':'';}
  d.querySelector('[data-act=mute]').textContent=state.prefs.volume?'Mute':'Unmute';
  d.querySelector('[data-act=repeat]').setAttribute('aria-pressed',repeatPanel);
  d.querySelector('[data-act=shuffle]').setAttribute('aria-pressed',shufflePanel);
 }
 function library(){
  $('packsPanelAlt').innerHTML=[{id:'base',name:'Atlas Cosmosis',tracks:radioTracks.filter(t=>!t.packUi)},...radioPacks].map(p=>`<div><label>${RadioArt.art(p.artwork,p.id)}<span>${esc(p.name)}<small>${p.tracks.length} track${p.tracks.length===1?'':'s'}</small></span><input class="ac-toggle" type="checkbox" data-pack="${esc(p.id)}" ${mutedPanel.has(p.id)?'':'checked'}></label>${p.id!=='base'?'<button class="ac-btn ac-btn--danger" data-ac-role="danger" data-remove-pack="'+esc(p.id)+'">Remove</button>':''}</div>`).join('');
  $('queuePanel').innerHTML=radioTracks.map((t,i)=>'<button data-track="'+i+'" '+(allowedRadio(t)?'':'disabled')+'>'+esc(t.title)+'</button><small>'+esc([t.artist,t.license,t.source].filter(Boolean).join(' · '))+'</small>').join('');
  window.AtlasButtons?.refresh(d);
  tick()
 }
 d.refresh=library;library();radioReadyPanel.then(()=>{if(d.open)library()});
 const timer=setInterval(tick,400);d.onclose=()=>{clearInterval(timer);cancelAnimationFrame(vizRaf);vizOpen=false;vizMeteor=null;vizNextMeteorAt=0;setVizScrollLock(false);d.remove();if($('song'))$('song').textContent=radioStateUi().track||'Onboard music'};
 $('seekPanel').oninput=e=>{cancelRadioFade(true);if(radioAudio)radioAudio.currentTime=+e.target.value;tick()};
 $('volPanel').oninput=e=>{radioAction('volume',+e.target.value,false);e.target.nextElementSibling.textContent=state.prefs.volume+'%';tick()};
 $('volPanel').onchange=()=>save();
 d.onchange=e=>{if(e.target.dataset.pack){setPack(e.target.dataset.pack,e.target.checked);library()}};
 d.onclick=async e=>{
  const x=e.target.closest('button')?.dataset;if(!x)return;const k=x.act;
  if(k==='visualiser'){if(radioAudio&&!radioAudio.paused)openViz();return}
  if(k==='minimiseViz'){closeViz();return}
  if(k==='close'){d.close();return}
  if(k==='mute'){if(state.prefs.volume)volume=state.prefs.volume;$('volPanel').value=state.prefs.volume?0:volume;$('volPanel').dispatchEvent(new Event('input'));save()}
  if(k==='toggle')radioAction(radioAudio&&!radioAudio.paused?'pause':'play');
  if(k==='shuffle'){shufflePanel=!shufflePanel;localStorage.setItem('shufflePanel',shufflePanel?'on':'off');radioBag=[];cancelRadioFade()}
  if(k==='repeat'){repeatPanel=!repeatPanel;localStorage.setItem('repeatPanel',repeatPanel?'on':'off');cancelRadioFade(true);if(radioAudio)radioAudio.loop=repeatPanel}
  if(k==='prev'||k==='next'||x.track!=null){
   if(k==='prev'){let pool=radioPool();forced=pastPanel.pop()||pool.at(pool.findIndex(t=>t.path===radioCurrent?.path)-1)?.path}
   if(x.track!=null)forced=radioTracks[x.track].path;
   radioIntroPending=false;advanceRadio();if(k==='prev')pastPanel.pop();radioAction('play')
  }
  if(Math.abs(+k)===30&&radioAudio){cancelRadioFade(true);radioAudio.currentTime=Math.min(+$('seekPanel').max,Math.max(0,radioAudio.currentTime+Number(k)))}
  if(x.removePack&&await removeRadio(x.removePack))library();
  tick()
 }
}
function closeMiniRadio(){
 const m=document.getElementById('miniRadioPlayer');if(m)m.remove();
 document.querySelectorAll('.quickRadioTrigger').forEach(button=>{
  button.setAttribute('aria-expanded','false');button.removeAttribute('aria-controls')
 });
}
function syncMiniRadio(){
 const m=document.getElementById('miniRadioPlayer');if(!m)return;
 const s=radioStateUi(),t=radioCurrent,art=RadioArt.read(t?.artwork,t?.packId);
 const playing=!!(radioAudio&&!radioAudio.paused);
 m.classList.toggle('is-playing',playing);
 m.style.setProperty('--mini-base',art.base||'#16243d');
 m.style.setProperty('--mini-beam',art.light||'#85e9da');
 const artSlot=m.querySelector('.miniRadioDisc');
 if(artSlot&&m.dataset.artKey!==(t?.packId||'base')+'|'+(t?.title||'')){
  m.dataset.artKey=(t?.packId||'base')+'|'+(t?.title||'');
  artSlot.innerHTML=RadioArt.art(t?.artwork,t?.packId);
 }
 const title=m.querySelector('.miniRadioTitle');
 if(title)title.textContent=s.track||t?.title||'Onboard music';
 const tog=m.querySelector('[data-mini-act="toggle"]');
 if(tog){tog.innerHTML=playing?'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4.5" height="15" rx="1.2"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1.2"/></svg>':'<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.86-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg>';tog.setAttribute('aria-label',playing?'Pause radio':'Play radio');tog.title=playing?'Pause':'Play'}
 const vol=m.querySelector('.miniRadioVol');
 if(vol&&document.activeElement!==vol)vol.value=String(state.prefs.volume);
}
function positionMiniRadio(m){
 const pill=document.getElementById('hostRadioFloat');
 const visible=pill&&getComputedStyle(pill).display!=='none';
 if(visible){
  const r=pill.getBoundingClientRect();
  if(r.width>0&&r.height>0){
   m.style.top=Math.round(r.bottom+8)+'px';
   m.style.right=Math.max(10,Math.round(window.innerWidth-r.right))+'px';
   return;
  }
 }
 m.style.top='58px';m.style.right='14px';
}
function toggleMiniRadio(){
 const existing=document.getElementById('miniRadioPlayer');
 if(existing){closeMiniRadio();return;}
 const m=document.createElement('div');
 m.id='miniRadioPlayer';m.className='miniRadioBar';
 m.setAttribute('role','region');m.setAttribute('aria-label','Mini radio player');
 m.innerHTML=`<div class="miniRadioWash" aria-hidden="true"></div>
  <div class="miniRadioDisc" aria-hidden="true"></div>
  <button type="button" class="miniRadioBtn miniRadioPlay" data-mini-act="toggle" aria-label="Play radio"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.14v13.72a1 1 0 0 0 1.52.85l10.86-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14z"/></svg></button>
  <button type="button" class="miniRadioBtn" data-mini-act="next" aria-label="Next track" title="Next track"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 5.8v12.4a.9.9 0 0 0 1.4.75l8.8-6.2a.9.9 0 0 0 0-1.5L6.4 5.05A.9.9 0 0 0 5 5.8z"/><rect x="16.8" y="5" width="2.6" height="14" rx="1"/></svg></button>
  <span class="miniRadioTitle"></span>
  <input type="range" class="miniRadioVol" min="0" max="100" value="${state.prefs.volume}" aria-label="Radio volume">
  <button type="button" class="miniRadioBtn miniRadioExpand" data-mini-act="expand" aria-label="Open full radio player" title="Open full player"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 3 21 3 21 9"/><polyline points="9 21 3 21 3 15"/><line x1="21" y1="3" x2="14" y2="10"/><line x1="3" y1="21" x2="10" y2="14"/></svg></button>`;
 document.body.append(m);
 document.querySelectorAll('.quickRadioTrigger').forEach(button=>{
  button.setAttribute('aria-expanded','true');button.setAttribute('aria-controls','miniRadioPlayer')
 });
 positionMiniRadio(m);
 syncMiniRadio();
 const vol=m.querySelector('.miniRadioVol');
 vol.addEventListener('input',e=>{radioAction('volume',+e.target.value,false);syncMiniRadio()});
 vol.addEventListener('change',()=>save());
 m.addEventListener('click',e=>{
  const act=e.target.closest('button')?.dataset.miniAct;if(!act)return;
  if(act==='toggle'){radioAction(radioAudio&&!radioAudio.paused?'pause':'play');syncMiniRadio()}
  else if(act==='next'){radioAction('next');radioAction('play');syncMiniRadio()}
  else if(act==='expand'){closeMiniRadio();playerPanel()}
 });
}
if(typeof syncQuickRadio==='function'){
 const _baseSyncMini=syncQuickRadio;
 syncQuickRadio=function(){_baseSyncMini();syncMiniRadio()};
}
window.addEventListener('resize',()=>{const m=document.getElementById('miniRadioPlayer');if(m)positionMiniRadio(m)},{passive:true});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMiniRadio()});
document.addEventListener('click',e=>{
 const mini=document.getElementById('miniRadioPlayer');
 if(mini&&!e.target.closest('#miniRadioPlayer')&&!e.target.closest('.quickRadioTrigger'))closeMiniRadio();
 const b=e.target.closest('button');if(!b)return;
 if(b.matches('[data-player]')){e.stopImmediatePropagation();e.preventDefault();closeMiniRadio();playerPanel();return}
 if(b.matches('.quickRadioTrigger')){e.stopImmediatePropagation();e.preventDefault();toggleMiniRadio();return}
 const panel=b.closest('.prefsPanel');if(!panel)return;
 const scrollBox=panel.closest('.ac-overlay-body')||$('modalbody');
 if(b.matches('.backPanel')){if(scrollBox)scrollBox.scrollTop=0;panel.classList.remove('insidePanel')}syncSettingsCloseBtn(panel);
 if(b.dataset.cat!=null){
  panel.classList.add('insidePanel');
  syncSettingsCloseBtn(panel);
  panel.querySelectorAll('[data-pane]').forEach(p=>p.hidden=p.dataset.pane!==b.dataset.cat);
  panel.querySelectorAll('[data-cat]').forEach(c=>c.setAttribute('aria-pressed',String(c===b)));
  if(scrollBox)scrollBox.scrollTop=0;panel.querySelector('.detailPanel').scrollTop=0;if(b.dataset.cat==='1')refreshThemes()
 }
},true);
window.addEventListener('message',e=>{
 if(active&&e.source===$('expedition').contentWindow){if(e.data?.miniRadio===true)toggleMiniRadio();else if(e.data?.playerPanel===true){closeMiniRadio();playerPanel()}}
});


function syncSettingsCloseBtn(panel){
 const closeBtn=$('closeModal');
 if(!closeBtn)return;
 const narrow=window.matchMedia('(max-width:760px)').matches;
 const inside=!!(panel&&panel.classList.contains('insidePanel'));
 if(narrow&&inside){
  closeBtn.textContent='‹ Back to settings';
  closeBtn.setAttribute('aria-label','Back to settings');
  closeBtn.onclick=()=>{panel.classList.remove('insidePanel');syncSettingsCloseBtn(panel)};
 }else{
  closeBtn.textContent='× Close';
  closeBtn.setAttribute('aria-label','Close');
  closeBtn.onclick=closeModal;
 }
}
