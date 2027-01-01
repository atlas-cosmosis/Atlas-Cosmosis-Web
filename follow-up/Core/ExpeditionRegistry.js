/* Atlas 3.0 shared-view and compatibility layer. No course-specific teaching here. */
let sharedScope=null;
const clientSource="// Cosmic Radio quick controls: UI only. Playback belongs to the host engine.\n(function(){\n const icons={music:'M9 18V5l11-3v13M9 18a3 3 0 1 1-3-3h3M20 15a3 3 0 1 1-3-3h3',play:'M7 4l13 8-13 8z',pause:'M9 4v16M15 4v16',next:'M5 4l12 8-12 8zM19 4v16',volume:'M3 9h4l5-4v14l-5-4H3zM16 9a4 4 0 0 1 0 6m2-9a8 8 0 0 1 0 12',mute:'M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6'};\n const radioEmblem='<svg class=\"radioEmblem\" viewBox=\"0 0 116 96\" aria-hidden=\"true\" focusable=\"false\"><path fill-rule=\"evenodd\" fill=\"currentColor\" stroke=\"none\" d=\"M14 49L12 10Q12 6 16 8L37 19Q50 15 63 19L84 8Q88 6 88 10L86 37L77 41C67 22 24 23 23 54L23 61L15 64ZM21 78L30 75C46 83 76 78 78 60L88 56C87 86 47 100 21 78ZM20 18L29 23L21 30Z M80 18L71 23L79 30Z\"/><path d=\"M88 36C87 44 72 52 52 60C5 79 -11 77 15 55M96 25Q106 37 97 48M103 17Q119 36 106 55\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5.5\" stroke-linecap=\"round\"/><path fill=\"currentColor\" stroke=\"none\" d=\"M45 49V31L62 27V34L50 37V49Q51 53 56 54Q46 56 44 65Q43 56 32 55Q42 53 45 49Z\"/></svg>';\n const icon=name=>name==='music'?radioEmblem:`<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"${icons[name]}\"/></svg>`;\n const opened=()=>document.querySelectorAll('.quickRadioPanel:popover-open');\n function position(panel){const trigger=panel.parentElement?.querySelector('.quickRadioTrigger');if(!trigger?.getClientRects().length){if(panel.matches(':popover-open'))panel.hidePopover();return}const r=trigger.getBoundingClientRect(),width=Math.min(250,innerWidth-16);panel.style.left=Math.max(8,Math.min(innerWidth-width-8,r.right-width))+'px';panel.style.top=(r.bottom+4)+'px';panel.style.maxHeight=Math.max(0,innerHeight-r.bottom-12)+'px';}\n window.addEventListener('resize',()=>opened().forEach(position));document.addEventListener('scroll',()=>opened().forEach(position),{capture:true,passive:true});\n function close(){opened().forEach(p=>p.hidePopover())}\n window.addEventListener('keydown',e=>{if(e.key!=='Escape')return;const panel=document.querySelector('.quickRadioPanel:popover-open');if(!panel)return;e.preventDefault();e.stopImmediatePropagation();panel.hidePopover();panel.parentElement?.querySelector('.quickRadioTrigger')?.focus()},{capture:true});\n let savedUntil=0,saveTimer=0;\n function saved(){\n  if(window.AtlasClient?.getState().connected)return;\n  const now=performance.now();if(now<savedUntil-550)return;\n  let el=document.getElementById('saveNotice');\n  if(!el){el=document.createElement('div');el.id='saveNotice';el.className='saveNotice';el.setAttribute('role','status');el.setAttribute('aria-label','Progress saved');el.title='Progress saved';el.innerHTML='<svg viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.1\" stroke-linecap=\"round\" stroke-linejoin=\"round\" aria-hidden=\"true\"><path d=\"M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z\"/><path d=\"M8.5 13.5 11 16l4.5-5\"/></svg><span class=\"sr-only\">Progress saved</span>';document.body.append(el)}\n  savedUntil=now+1450;el.classList.add('visible');clearTimeout(saveTimer);\n  saveTimer=setTimeout(()=>el.classList.remove('visible'),1450);\n }\n function mount(container,send,initial={}){const cue=document.createElement('span');cue.className='saveCue'+(savedUntil>performance.now()?' is-saved':'');cue.setAttribute('role','status');cue.setAttribute('aria-label','Progress saved');cue.setAttribute('aria-hidden',String(savedUntil<=performance.now()));cue.innerHTML='<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\" focusable=\"false\"><path d=\"M12 2.5 21 8v8l-9 5.5L3 16V8z\"/><path d=\"m7.5 12 3 3 6-6\"/></svg>';const root=document.createElement('div');root.className='quickRadio';root.innerHTML=`<button type=\"button\" class=\"quickRadioTrigger\" aria-label=\"Cosmic Radio quick controls\" title=\"Cosmic Radio\" aria-expanded=\"false\">${icon('music')}</button><div class=\"quickRadioPanel\" popover=\"auto\" role=\"group\" aria-label=\"Cosmic Radio\"><div class=\"radioControls\"><button type=\"button\" class=\"radioControl radioToggle\" aria-label=\"Play music\">${icon('play')}</button><button type=\"button\" class=\"radioControl radioNext\" aria-label=\"Next track\" title=\"Next track\">${icon('next')}</button><span class=\"radioVolumeIcon\">${icon('volume')}</span><input type=\"range\" min=\"0\" max=\"100\" step=\"1\" aria-label=\"Music volume\"></div><small class=\"radioTrack\"></small></div>`;container.append(root);\n const trigger=root.querySelector('.quickRadioTrigger'),panel=root.querySelector('.quickRadioPanel'),toggle=root.querySelector('.radioToggle'),volume=root.querySelector('input'),track=root.querySelector('.radioTrack'),volIcon=root.querySelector('.radioVolumeIcon');let current={paused:true,volume:20,track:'',...initial};\n const sync=data=>{current={...current,...data};const title=current.paused?'Play music':'Pause music';if(toggle.getAttribute('aria-label')!==title){toggle.setAttribute('aria-label',title);toggle.title=title;toggle.innerHTML=icon(current.paused?'play':'pause')}if(+volume.value!==+current.volume)volume.value=current.volume;const v=+current.volume;volume.title=v+'%';volume.setAttribute('aria-valuetext',v+'%');volIcon.innerHTML=icon(v?'volume':'mute');track.textContent=current.status||current.track||'Cosmic Radio';track.title=track.textContent;};root.syncRadio=sync;sync(initial);\n trigger.popoverTargetElement=panel;panel.addEventListener('toggle',()=>trigger.setAttribute('aria-expanded',String(panel.matches(':popover-open'))));panel.addEventListener('beforetoggle',e=>{trigger.setAttribute('aria-expanded',String(e.newState==='open'));if(e.newState==='open'){position(panel);send('status')}});toggle.addEventListener('click',()=>send(current.paused?'play':'pause'));root.querySelector('.radioNext').addEventListener('click',()=>send('next'));volume.addEventListener('input',()=>send('volume',+volume.value,false));volume.addEventListener('change',()=>send('volume',+volume.value,true));return root;}\n window.AtlasQuickRadio=Object.freeze({mount,close,saved,sync:data=>document.querySelectorAll('.quickRadio').forEach(el=>el.syncRadio?.(data))});\n})();\n/* Include from a solar system using ../../Core/ExpeditionClient.js. Parent owns shared music/games. */\n(function(){if(document.getElementById(\"expedition\"))return;let state={connected:false,prefs:{},games:[],customGames:[]},seq=0,listeners=new Set();const send=(type,payload={})=>{if(window.parent===window)return false;parent.postMessage({atlasMsg:type,requestId:++seq,...payload},'*');return true};window.addEventListener('message',e=>{if(e.source!==parent||!e.data?.atlasMsg)return;let d=e.data;if(d.atlasMsg==='init'){state={...state,...d,connected:true}}else if(d.atlasMsg==='settings')state.prefs={...state.prefs,...d.prefs};else if(d.atlasMsg==='gameState')state.gameActive=!!d.playing;else if(d.atlasMsg==='radioState'){state.radioState=d.radioState;state.prefs={...state.prefs,ambientPaused:d.radioState.paused,volume:d.radioState.volume};}for(let l of listeners)l(d,state)});// Expanded copies must not share SVG definition IDs with the inline scientific figure.\nfunction scopeVisual(markup){const t=document.createElement('template');t.innerHTML=markup;const ids=new Map();for(const el of t.content.querySelectorAll('[id]')){const old=el.id,next=old==='scene'?'sceneExpanded':'expanded6-'+old;ids.set(old,next);el.id=next}for(const el of t.content.querySelectorAll('*'))for(const a of [...el.attributes]){let value=a.value.replace(/url\\(\\s*#([^\\s)]+)\\s*\\)/g,(m,id)=>ids.has(id)?`url(#${ids.get(id)})`:m);if((a.localName==='href')&&value.startsWith('#')&&ids.has(value.slice(1)))value='#'+ids.get(value.slice(1));if(a.name==='aria-labelledby'||a.name==='aria-describedby')value=value.split(/\\s+/).map(id=>ids.get(id)||id).join(' ');if(value!==a.value)el.setAttributeNS(a.namespaceURI,a.name,value)}return t.innerHTML}\n// Measure the actual footer, including enlarged text and wrapped controls, once per size change.\nfunction observeLessonFooter(){const footer=document.querySelector('footer');if(!footer||typeof ResizeObserver!=='function')return;let last=-1;const resize=()=>{const height=Math.ceil(footer.getBoundingClientRect().height);if(height!==last){last=height;document.documentElement.style.setProperty('--lesson-footer-height',height+'px')}};new ResizeObserver(resize).observe(footer);resize()}\nif(document.readyState==='loading')document.addEventListener('DOMContentLoaded',observeLessonFooter,{once:true});else observeLessonFooter();\nwindow.AtlasClient=Object.freeze({scopeVisual,saveProgress:snapshot=>send('progress',{snapshot}),returnToAtlas:()=>send('return'),openView:view=>send('openViewUi',{view}),exitGame:()=>send('exitGame'),getState:()=>({...state,prefs:{...state.prefs}}),onUpdate:fn=>{listeners.add(fn);return()=>listeners.delete(fn)},connect:()=>send('hello'),play:(game,scope={})=>send('play',{game,scope}),custom:game=>send('custom',{game}),settings:prefs=>send('settings',{prefs}),openSettings:()=>send('openSettings'),narrate:text=>send('narrate',{text}),stopNarration:()=>send('stopNarration'),sound:effect=>send('sound',{effect}),radio:(action,volume,commit)=>send('radio',{action,volume,commit}),report:(correct,total,fragment,won)=>send('report',{correct,total,fragment,won})});\nfunction mountCourseRadio(){const settings=document.getElementById('settings');if(!settings)return;const wrap=document.createElement('div');wrap.className='headerAudio';settings.before(wrap);const control=AtlasQuickRadio.mount(wrap,(action,volume,commit)=>window.AtlasClient.radio(action,volume,commit),state.radioState||{});wrap.append(settings);control.hidden=!state.connected;window.AtlasClient.onUpdate((d,s)=>{control.hidden=!s.connected;if(s.radioState)control.syncRadio(s.radioState);if(d.atlasMsg==='sharedView'||d.atlasMsg==='gameState')AtlasQuickRadio.close()});}\nif(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mountCourseRadio,{once:true});else mountCourseRadio();send('hello')})();\n";
function prepareCourse(t,path){
 if(knownPackage5(path.split('/')[1])?.community)t=renderEdition(t);

 let base='<base href="'+esc(pathURL(path))+'">';
 t=t.replace(/<head(?:\s[^>]*)?>/i,m=>m+base);
 // srcdoc fallback uses one host copy; direct files use relative shared scripts.
 let artScript='<script>window.AtlasExpeditionArt='+JSON.stringify(art).replace(/<\//g,'<\\/')+';<\/script>';
 let clientScript='<script>'+clientSource.replace(/<\/script/gi,'<\\/script')+'<\/script>';
 t=t.replace(/<script src="\.\.\/\.\.\/Assets\/CosmosArtwork\.js"><\/script>/,()=>artScript)
    .replace(/<script src="\.\.\/\.\.\/Core\/ExpeditionClient\.js"><\/script>/,()=>clientScript);
 if(window.AtlasNotebook)t=t.replace(/<script src="\.\.\/\.\.\/Core\/Notebook\.js"><\/script>/,()=>'<script>('+window.AtlasNotebook.toString()+')();<\/script>');
 return prepareCommunityDocument5(t,path);
}
const parseUi=parseBook;
function compactCardSummary(b){
 if(!b)return b;
 let keep=new Set(['id','title','sub','body','term','meaning','task','options','answer','why','planetId','tags','summary','newTerms','canonicalId','relationships','relations','deepSourceIds','source']);
 b.pages=b.pages.map(p=>{let x=Object.fromEntries(Object.entries(p).filter(([k])=>keep.has(k)));if(String(x.body||'').length>600)x.body=x.summary||x.meaning||String(x.body).slice(0,600);return x});
 return b;
}
parseBook=function(s,path){return compactCardSummary(parseUi(s,path))};
const fragmentsUi=allFragments;allFragments=function(only=true){let f=fragmentsUi(only);return sharedScope?.kind==='graph'&&view==='graph'?f.filter(x=>x.b.id===sharedScope.bookId):f};
const graphPageUi=graphPage;graphPage=function(){let h=graphPageUi();if(sharedScope?.kind==='graph'){h=h.replace('Collected universe','Collected knowledge').replace('Undiscovered universe','Preview all');h=h.replace('<option value="systems"','<option hidden value="systems"').replace('<option value="inter"','<option hidden value="inter"')}return h};
const capabilities={
 ball:[300,430],nova:[300,430],lost:[300,420],error:[300,420],recall:[300,380],defence:[330,450],speed:[300,420],courier:[360,520],memory:[300,420],connect:[360,520],challenge:[300,420],
 'skeleton-assembly':[500,560],'microcosmos':[340,520],'neural-override':[360,540],'dr-cosmos':[520,360],
 'body-in-crisis':[300,420],'pollinator-rush':[360,420],'cosmos-ecology-news':[300,420],'dino-roam':[500,560],
 'cwn-space-desk':[360,420],'space-run':[360,420],'orbit-builder':[360,420],'moon-lab':[360,420],
 'catchment-commander':[500,560],'coastal-commander':[500,560],'echoes-of-earth':[360,540],'water-odyssey':[360,520],
 'gaia-protocol':[500,560],'atmospheric-control':[420,540],'harvest-2100':[500,560],'last-habitat':[420,540]
};
const gameOrientations={'dr-cosmos':'landscape','dino-roam':'landscape','pollinator-rush':'landscape','body-in-crisis':'portrait','cosmos-ecology-news':'portrait'};
function canPlay(id){
 let key=String(id).split(':').pop(),[w,h]=capabilities[key]||[300,420],vw=innerWidth,vh=innerHeight,orientation=gameOrientations[key];
 if(orientation&&vw<=1024&&((orientation==='landscape'&&vh>vw)||(orientation==='portrait'&&vw>vh)))return false;
 if(vw>vh&&vh<Math.min(h,420))return false;
 return (vw>=w&&vh>=h)||(vw>=Math.max(600,h)&&vh>=Math.min(w,420));
}
function gameLimitMessage(id){
 let key=String(id).split(':').pop(),orientation=gameOrientations[key],vw=innerWidth,vh=innerHeight;
 if(orientation&&vw<=1024&&orientation==='landscape'&&vh>vw)return 'Rotate to landscape for a better playing area.';
 if(orientation&&vw<=1024&&orientation==='portrait'&&vw>vh)return 'Rotate to portrait for a better playing area.';
 return 'Requires a larger playing area · play on a tablet or computer';
}
function decorateCabinets(){
 if(view!=='arcade')return;
 let list=document.querySelectorAll('#content .cabinet');
 for(let b of list){let id=b.dataset.game||b.dataset.custom;if(!id)continue;let ok=canPlay(id);b.disabled=!ok;b.classList.toggle('deviceLimited',!ok);b.querySelector('.deviceNote')?.remove();if(!ok){let p=document.createElement('span');p.className='deviceNote';p.textContent=gameLimitMessage(id);b.append(p);b.title=p.textContent}else b.removeAttribute('title')}
}
let cabinetResizeTimer=0;
window.addEventListener('resize',()=>{
 if(cabinetResizeTimer)clearTimeout(cabinetResizeTimer);
 cabinetResizeTimer=setTimeout(()=>{cabinetResizeTimer=0;if(view==='arcade')decorateCabinets()},120);
},{passive:true});

const renderUi=render;render=function(){
 renderUi();document.body.classList.toggle('sharedCourse',!!sharedScope);if($('floatCosmos'))$('floatCosmos').hidden=!!sharedScope||(view==='hub');
 document.querySelector('#sharedCourseBar')?.remove();
 if(sharedScope){
  const book=catalog.find(x=>x.id===sharedScope.bookId);
  let bar=document.createElement('div');bar.id='sharedCourseBar';bar.innerHTML=`<button id="backShared" aria-label="Return to expedition"><img src="${art.normal}" alt=""></button><div><small>SOLAR SYSTEM ${esc(canonicalSystemId(book?.systemId||''))}</small><strong>${esc(book?.systemName||'')}${book?.edition==='hardmode'?' · Hardmode':''}</strong></div><button id="settingsShared" aria-label="Settings" title="Settings">${platformIcon('settings')}</button>`;
  bar.style.borderBottomColor=safeColor(book?.appearance?.primary);document.body.append(bar);bar.querySelector('#backShared').onclick=()=>closeSharedView();bar.querySelector('#settingsShared').onclick=settingsModal;const audioWrap=document.createElement('div');audioWrap.className='sharedHeaderAudio';const gear=bar.querySelector('#settingsShared');gear.before(audioWrap);mountHostRadio(audioWrap);audioWrap.append(gear);
  if(view==='arcade'){
   let scope=sharedScope,sect=[...document.querySelectorAll('#content .customArcade')];
   for(let el of sect){if(sameSystemId(el.querySelector('[data-custom]')?.dataset.custom.split(':')[0],book?.systemId)){let target=document.querySelector('#content .hero');if(target)target.after(el);else document.querySelector('#content').prepend(el)}else el.remove()}
   selectedSystem=canonicalSystemId(book.systemId);
   let pool=$('arcPool');if(pool){pool.closest('.knowledgeField').before(Object.assign(document.createElement('label'),{className:'knowledgeField',htmlFor:'arcPlanet',innerHTML:`<span>Planet</span><span class="knowledgeSelect">${platformIcon('orbit')}<select id="arcPlanet" aria-label="Planet"><option value="">All planets</option>${book.planets.map(p=>`<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></span>`}));$('arcPlanet').value=scope.planet||'';$('arcPlanet').onchange=e=>scope.planet=e.target.value}
  }
 }
 decorateCabinets();
};
function openSharedView(kind){
 if(!active||!['arcade','graph'].includes(kind))return;
 if(sharedScope)closeSharedView();
 sharedScope={kind,bookId:active.id,planet:'',previousView:view,system:selectedSystem,pool:poolMode,graphMode,graphScope};
 $('expedition').contentWindow.postMessage({atlasMsg:'sharedView',open:true},'*');$('flight').hidden=true;
 if(kind==='graph'){graphMode='universe';graphScope='earned'}else{selectedSystem=canonicalSystemId(active.systemId);poolMode='auto'}
 view=kind;render();window.scrollTo(0,0);if(kind==='arcade')AtlasArcade.animateShared($('content'));
}
function closeSharedView(page){
 if(!sharedScope)return;
 let prior=sharedScope;sharedScope=null;graphCleanup();graphCleanup=()=>{};selectedSystem=prior.system;poolMode=prior.pool;graphMode=prior.graphMode;graphScope=prior.graphScope;view=prior.previousView||'hub';render();
 if(active){$('flight').hidden=false;$('expedition').contentWindow.postMessage({atlasMsg:'sharedView',open:false,page},'*');if(prior.kind==='arcade')AtlasArcade.animateShared($('flight'))}
}
const launchUi=launch;launch=function(id,page){
 if(sharedScope&&active?.id===id){closeSharedView(page);return}
 if(sharedScope)closeSharedView();
 return launchUi(id,page);
};
const finishFlightUi=finishFlight;finishFlight=function(){if(sharedScope)closeSharedView();return finishFlightUi()};
window.addEventListener('message',e=>{if(active&&e.source===$('expedition').contentWindow&&e.data?.atlasMsg==='openViewUi')openSharedView(e.data.view)});
document.addEventListener('click',e=>{
 let b=e.target.closest('[data-game],[data-custom]');if(!b)return;let id=b.dataset.game||b.dataset.custom;
 if(!canPlay(id)){e.preventDefault();e.stopImmediatePropagation();tell(gameLimitMessage(id));return}
 if(sharedScope?.kind==='arcade'&&b.dataset.game){e.preventDefault();e.stopImmediatePropagation();let book=catalog.find(x=>x.id===sharedScope.bookId);if(book)scopedGame(id,{systemId:book.systemId,bookId:book.id,planet:sharedScope.planet||null,pool:poolMode});}
},true);
window.addEventListener('resize',decorateCabinets);
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&sharedScope&&$('modal').hidden&&!document.querySelector('.graphwrap.pseudoFull'))closeSharedView()});
// Generated per-edition indexes are distribution inputs, not a core dependency.
const startupIndexes5=window.ATLAS_EDITION_INDEX||[];
const savedRegistry5=read(K+'-registry5',null);
catalog=startupIndexes5.filter(b=>!Array.isArray(savedRegistry5?.ids)||savedRegistry5.ids.includes(b.id));
startupIndexes5.length=0;delete window.ATLAS_EDITION_INDEX;
render();

document.addEventListener('visibilitychange',()=>document.body.classList.toggle('atlasHidden',document.hidden));
