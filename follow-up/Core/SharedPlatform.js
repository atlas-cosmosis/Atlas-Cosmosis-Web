/* Deferred classic-script loader for heavy community/renderer assets (~918 KiB).
   Keeps Core/CommunityRuntime.js and Core/ExpeditionRenderers.js off the startup critical path
   while preserving classic-script global bindings, offline shell caching, and file:// support. */
window.AtlasDeferredRuntime = (() => {
  const inflight = new Map();
  const status = { community: 'idle', renderers: 'idle' };
  let loadCount = 0;

  function loadClassicScript(src, key, isReady) {
    if (isReady()) {
      status[key] = 'ready';
      return Promise.resolve(true);
    }
    if (inflight.has(src)) return inflight.get(src);
    status[key] = 'loading';
    const promise = new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.async = false;
      el.onload = () => {
        loadCount++;
        if (isReady()) {
          status[key] = 'ready';
          resolve(true);
        } else {
          inflight.delete(src);
          status[key] = 'failed';
          reject(Error('Deferred runtime did not initialise: ' + src));
        }
      };
      el.onerror = () => {
        el.remove();
        inflight.delete(src);
        status[key] = 'failed';
        reject(Error('Could not load deferred runtime: ' + src));
      };
      document.head.append(el);
    });
    inflight.set(src, promise);
    return promise;
  }

  function ensureCommunityRuntime() {
    return loadClassicScript('Core/CommunityRuntime.js', 'community', () => typeof communityRuntime === 'object' && communityRuntime !== null);
  }
  function ensureRenderers() {
    return loadClassicScript('Core/ExpeditionRenderers.js', 'renderers', () => typeof screensPanel === 'object' && screensPanel !== null);
  }
  async function ensureAll() {
    await ensureCommunityRuntime();
    await ensureRenderers();
    return true;
  }
  function isLoaded() {
    return typeof communityRuntime === 'object' && typeof screensPanel === 'object';
  }
  function getStatus() {
    return { ...status, loaded: isLoaded(), loadCount };
  }
  return Object.freeze({ ensureCommunityRuntime, ensureRenderers, ensureAll, isLoaded, getStatus });
})();

/* Atlas 2.5 host API. Course code communicates with the host by postMessage; no duplicate audio engines. */
const PLATFORM='4.1.0', BRIDGE_RUNTIME='3.9.9';
const sharedFiles=new Map();let customSession=null;
const customPreviewURLs=new Map();function resolveCustomPreview(b,pv){if(typeof pv!=='string'||!pv)return null;if(/^data:image\/(webp|png|jpeg|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(pv)&&pv.length<250000)return pv;if(safeAssetPath(pv)&&/\.(webp|png|jpe?g|svg)$/i.test(pv)){let full=pv.startsWith('Expeditions/')?pv:b.path.split('/').slice(0,-1).concat(pv.split('/')).join('/');if(safeAssetPath(full)){const localFile=sharedFiles.get(full);if(localFile){let cached=customPreviewURLs.get(full);if(!cached){cached=URL.createObjectURL(localFile);customPreviewURLs.set(full,cached)}return cached}return pathURL(full)}}return null}
const refreshedCabinetPreviews = Object.freeze({"ENVR111:carbon-corridor": "Assets/Arcade/current/carbon-corridor.webp", "HYDR311:basin-run": "Assets/Arcade/current/basin-run.webp"});
function getCustomGamesList(){let list=[];for(const b of [...catalog].sort((a,b)=>Number(b.id===active?.id)-Number(a.id===active?.id))){for(const g of Array.isArray(b.customGames)?b.customGames:[]){if(!g||typeof g!=='object'||!/^[a-z0-9][a-z0-9-]{0,60}$/i.test(g.id||'')||typeof g.title!=='string'||!safePath(g.entry))continue;let path=b.path.split('/').slice(0,-1).concat(g.entry.split('/')).join('/');if(!safePath(path))continue;let id=b.systemId+':'+g.id;if(!list.some(x=>x.id===id))list.push({id,title:g.title,description:String(g.description||''),path,book:b,soundtrack:g.soundtrack===true,preview:refreshedCabinetPreviews[id]||resolveCustomPreview(b,g.preview)})}}return list}
const arcadeCustomBase=arcade;arcade=function(){let h=arcadeCustomBase(),gs=getCustomGamesList(),i=h.indexOf('<div class="cabinetGrid">'),j=h.indexOf('</section>',i);if(i>=0&&j>=0)h=h.slice(0,i)+`<div class="cabinetGrid">${sharedCabinets()}</div>`+h.slice(j);if(!gs.length)return h;let systems=[...new Set(gs.map(g=>canonicalSystemId(g.book.systemId)))];return h+systems.map(id=>`<section class="panel customArcade"><h2>${esc(id)} Expedition Exclusives</h2><div class="cabinetGrid">${gs.filter(g=>sameSystemId(g.book.systemId,id)).map(g=>`<button class="cabinet" data-custom="${esc(g.id)}" style="--neon:${safeColor(g.book.appearance?.primary)}"><strong>${esc(g.title)}</strong><div class="cabinetScreen">${g.preview?`<img class="cabinetCapture" src="${g.preview}" alt="Gameplay preview">`:'<span style="font-size:calc(40px * var(--ac-scale,1))">✦</span>'}</div><div class="cabinetControls"><i></i><i></i><i></i></div><small>${esc(g.description)}</small><span class="start">PRESS START</span></button>`).join('')}</div></section>`).join('')};
function openCustom(id){if(typeof canPlay==='function'&&!canPlay(id)){tell(gameLimitMessage(id));return false}let g=getCustomGamesList().find(x=>x.id===id);if(!g)return false;gameAudioPolicy=g.soundtrack?'pause':'keep';gameTransition++;try{modalShell(g.title,`<div class="hudUi"><strong>${esc(g.book.systemName)}</strong><span>EXPEDITION EXCLUSIVE</span></div><iframe class="customGameFrame" id="customFrame" title="${esc(g.title)}" sandbox="allow-scripts allow-same-origin"></iframe><div class="exclusiveLoadingMask" id="exclusiveLoadingMask"><div class="loaderOrbit"></div><strong>Preparing mission…</strong></div>`);playingUi()}finally{gameTransition--}let f=$('customFrame');$('modal').classList.add('customOnly');customSession={g,f};if(g.soundtrack)stopMusic();else startMusic();let file=localResources5.file(g.path),dispatched=false,loadTimer=0,failed=false,pilotAbort=AtlasArcade.isNews(g)?new AbortController():null,gameMediaURLs=[],flowDone=null;if(typeof AtlasGameFlow==='object'&&AtlasGameFlow.mode()!=='off'){AtlasGameFlow.prepare(g.title,g.id,sig=>new Promise(res=>{flowDone=res;const ft=setTimeout(res,3500);sig.addEventListener('abort',()=>{clearTimeout(ft);res()},{once:true})}))}function loadFailed(reason){flowDone?.();flowDone=null;if(customSession?.f!==f||failed)return;let box=$('exclusiveLoadingMask');if(!box)return;failed=true;clearTimeout(loadTimer);clearInterval(readyPoll);pilotAbort?.abort();box.innerHTML='<strong>Mission preparation is taking longer than expected.</strong><small>Try again. If the game still cannot open, check for the latest expedition in Supply Station.</small><div class="row"><button id="retryExclusive3">Retry</button><button id="cancelExclusive3">Back to Arcade</button></div>';$('retryExclusive3').onclick=()=>{closeModal();openCustom(id)};if(typeof reason==='string')box.querySelector('strong').textContent=reason;$('cancelExclusive3').onclick=closeModal}let readyDone=false,readyPoll=0;function finishLoad(){if(readyDone||!dispatched||failed||customSession?.f!==f)return;let doc=null;try{doc=f.contentDocument}catch{}if(!doc||doc.URL==='about:blank')return;readyDone=true;clearTimeout(loadTimer);clearInterval(readyPoll);$('exclusiveLoadingMask')?.remove();f.contentWindow.postMessage({atlasMsg:'init',homeLogo:art.normal,version:BRIDGE_RUNTIME,appVersion:PLATFORM,prefs:{...state.prefs},systemId:g.book.systemId,bookId:g.book.id,edition:g.book.edition,appearance:g.book.appearance,autoStartGame:!!(sharedScope?.breakView&&g.book.systemId==='ATLAS101')},'*');flowDone?.();flowDone=null}f.onload=finishLoad;readyPoll=setInterval(()=>{if(readyDone||failed||customSession?.f!==f){clearInterval(readyPoll);return}if(!dispatched)return;try{const d=f.contentDocument;if(d&&d.URL!=='about:blank'&&(d.readyState==='complete'||(d.readyState==='interactive'&&d.body&&d.body.childElementCount>0)))finishLoad()}catch{}},250);f.onerror=loadFailed;const prepare=()=>{if(customSession?.f!==f||!f.isConnected)return;loadTimer=setTimeout(loadFailed,15000);if(pilotAbort&&!knownPackage5(g.book.systemId)?.community&&(file||location.protocol!=='file:')){AtlasArcade.loadNews(g,file,pathURL(g.path),pilotAbort.signal).then(t=>localMedia(t,g.path,gameMediaURLs)).then(async t=>{if(f.isConnected&&customSession?.f===f&&!failed&&!pilotAbort.signal.aborted){dispatched=true;f.srcdoc=prepareCommunityDocument5(t,g.path).replace(/<head(?:\s[^>]*)?>/i,m=>m+'<base href="'+esc(pathURL(g.path))+'">')}}).catch(err=>{if(!pilotAbort.signal.aborted)loadFailed(err.message||'Unable to prepare Cosmos World News')})}else if(file)file.text().then(t=>localMedia(t,g.path,gameMediaURLs)).then(async t=>{if(knownPackage5(g.book.systemId)?.community)await window.AtlasDeferredRuntime.ensureRenderers();if(f.isConnected&&customSession?.f===f&&!failed){dispatched=true;f.srcdoc=prepareCommunityDocument5(t,g.path).replace(/<head(?:\s[^>]*)?>/i,m=>m+'<base href="'+esc(pathURL(g.path))+'">')}}).catch(loadFailed);else{dispatched=true;f.src=pathURL(g.path)}};const prepareTimer=setTimeout(prepare,0);arcadeCleanup=()=>{clearTimeout(prepareTimer);clearTimeout(loadTimer);clearInterval(readyPoll);pilotAbort?.abort();for(const u of gameMediaURLs)URL.revokeObjectURL(u);gameMediaURLs.length=0;customSession=null;f.onload=null;f.onerror=null;f.src='about:blank'};return true}
function hostSettings(p){if(!p||typeof p!=='object')return;for(let k of Object.keys(defaults)){if(k==='radioStation'||!(k in p)||typeof p[k]!==typeof defaults[k])continue;if(typeof p[k]==='number'){if(Number.isFinite(p[k]))state.prefs[k]=Math.max(0,Math.min(100,p[k]))}else state.prefs[k]=p[k]}selectRadioStation(p.radioStation);save();applyPrefs();if(!state.prefs.ambientPaused)startMusic()}
function scopedGame(id,opts={}){if(typeof canPlay==='function'&&!canPlay(id)){tell(gameLimitMessage(id));return false}if(!games.some(g=>g[0]===id))return false;const old={selectedSystem,poolMode,gameScope,arcadePool:state.prefs.arcadePool?{...state.prefs.arcadePool}:null};selectedSystem=opts.systemId||'all';if(opts.systemId&&opts.systemId!=='all'){state.prefs.arcadePool={...(state.prefs.arcadePool||{}),generalEnabled:false,expeditionsEnabled:true};}poolMode=opts.pool==='all'?'all':'auto';gameScope={planet:opts.planet!=null?String(opts.planet):null,revision:opts.revision===true,bookId:opts.bookId||null};gameStart(id);/* scope remains for next rounds; restore on explicit game exit */ scopeRestore=()=>{selectedSystem=old.selectedSystem;poolMode=old.poolMode;gameScope=old.gameScope;if(old.arcadePool!==undefined)state.prefs.arcadePool=old.arcadePool;scopeRestore=null};return true}
let scopeRestore=null;const closeShared=closeModal;closeModal=function(){let restore=scopeRestore;if(restore)restore();closeShared();$('modal').classList.remove('customOnly');gameAudioPolicy='keep';customSession=null;if(typeof syncImmersiveExperience==='function')syncImmersiveExperience();if(active&&!state.prefs.ambientPaused)startMusic()};$('closeModal').onclick=closeModal;
document.addEventListener('click',e=>{let b=e.target.closest('[data-custom]');if(b)openCustom(b.dataset.custom)});
// Accept requests only from the currently mounted expedition or custom game iframe.
window.addEventListener('message',e=>{let custom=customSession&&e.source===customSession.f.contentWindow,course=active&&e.source===$('expedition').contentWindow;if(!custom&&!course)return;let d=e.data;if(!d||typeof d.atlasMsg!=='string')return;let reply=(kind,payload={})=>e.source.postMessage({atlasMsg:kind,requestId:d.requestId,...payload},'*');let b=custom?customSession.g.book:active;switch(d.atlasMsg){case 'hello':if(course){connected=true;$('linkStatus').textContent='Shared core connected';let revSeq=launchSeq;flightTimers.push(setTimeout(()=>{if(revSeq===launchSeq&&active&&connected)$('flight').classList.add('readyUi')},1800))}reply('init',{homeLogo:art.normal,version:BRIDGE_RUNTIME,appVersion:PLATFORM,prior:snapshots[b.id]||null,prefs:{...state.prefs},systemId:b.systemId,bookId:b.id,edition:b.edition,games:games.map(([id,title])=>({id,title})),customGames:getCustomGamesList().filter(g=>sameSystemId(g.book.systemId,b.systemId)).map(({id,title})=>({id,title})),radio:radioCurrent?.title||null,radioState:radioStateUi(),cabinets:sharedCabinets()});break;case 'progress':if(course&&d.snapshot?.id===b.id&&accept(d.snapshot)){if(lastProfileSaveOK)reply('progressSaved')}break;case 'return':if(course)returnFlight();break;case 'exitGame':case 'exit':if(custom)closeModal();break;case 'restartGame':if(custom&&customSession.g.id==='ENVR111:cosmos-world-news'){let {f,g}=customSession;if(f.hasAttribute('srcdoc'))f.srcdoc=f.srcdoc;else f.src=pathURL(g.path)}break;case 'settings':hostSettings(d.prefs);reply('settings',{prefs:{...state.prefs}});break;case 'openSettings':if(course){settingsModal();}break;case 'play':if(course&&$('modal').hidden){let opts=d.scope||{};reply('playResult',{ok:scopedGame(d.game,{systemId:b.systemId,bookId:b.id,planet:opts.planet,pool:opts.pool,revision:opts.revision})})}break;case 'custom':if(course&&$('modal').hidden&&getCustomGamesList().some(g=>g.id===d.game&&sameSystemId(g.book.systemId,b.systemId)))reply('playResult',{ok:openCustom(d.game)});break;case 'sound':if(['novaCorrect','wrongImpact','ballHit','wall','novaGate'].includes(d.effect))arcadeSound(d.effect);else if(['rocketLaunch','rocketLand','rain','storm','news','signalOK','signalFail','scan','collect','warp'].includes(d.effect))playCabinetEffect(d.effect);break;case 'narrate':if(typeof d.text==='string'&&d.text.length<4000)say(d.text,()=>reply('narrationEnded'));break;case 'stopNarration':stopSpeech();break;case 'report':if(custom&&Number.isFinite(d.correct)&&Number.isFinite(d.total)&&d.total>0&&d.total<=10000&&d.correct>=0&&d.correct<=d.total){let key=typeof d.fragment==='string'&&b.pages.some(p=>p.id===d.fragment)?b.id+'|'+d.fragment:null;recordResult(customSession.g.id,d.correct,d.total,key);recordArcade(customSession.g.id,d.correct);reply('reported')}break;case 'radio':radioAction(d.action,d.volume,d.commit!==false);reply('radio',{track:radioCurrent?.title||null,volume:state.prefs.volume});break}});
// Broadcast shared preferences to connected modern clients, regardless of browser file origin.
const applyShared=applyPrefs;applyPrefs=function(){applyShared();if(active)$('expedition').contentWindow.postMessage({atlasMsg:'settings',prefs:{...state.prefs}},'*');if(customSession?.f.isConnected)customSession.f.contentWindow.postMessage({atlasMsg:'settings',prefs:{...state.prefs}},'*');syncQuickRadio()};
// Step 5: authoritative package scan, staged before publication.
// SHA-256 fallback for file origins without SubtleCrypto. Inputs are exact file bytes.
function sha256Fallback5(buf){return AtlasSHA256.fallback(buf)}

// Only the local adapter is implemented. A durable PWA adapter is a later gate.
const localResources5=Object.freeze({file(path,editionId){return editionId?scannedFiles.get(editionId)||sharedFiles.get(path):sharedFiles.get(path)},url(path){if(!packagePath5(path))throw Error('Unsafe resource path');return pathURL(path)}});
let scanBusy5=false;
const communityPackages5=new Map();
const trustedOfficialPackages5=new Map();
const packageInventory5=()=>[...Object.values(OFFICIAL_PACKAGES),...trustedOfficialPackages5.values(),...communityPackages5.values()];
const knownPackage5=id=>{if(trustedOfficialPackages5.has(id))return trustedOfficialPackages5.get(id);if(communityPackages5.has(id))return communityPackages5.get(id);if(Object.hasOwn(OFFICIAL_PACKAGES,id))return OFFICIAL_PACKAGES[id];for(const a of (typeof systemAliasIds==='function'?systemAliasIds(id):[id])){if(a===id)continue;if(trustedOfficialPackages5.has(a))return trustedOfficialPackages5.get(a);if(communityPackages5.has(a))return communityPackages5.get(a);if(Object.hasOwn(OFFICIAL_PACKAGES,a)&&typeof catalog!=='undefined'&&catalog.some(b=>b.systemId===a))return OFFICIAL_PACKAGES[a]}return undefined};
const communityPolicy5=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data: blob:; form-action 'none'; object-src 'none'; worker-src 'none'; frame-src 'self'">`;
async function officialDescriptor5(dir,entries){
  const file=entries.get('Package.json');
  if(!file||file.size>1024*1024)throw Error('Missing or oversized Package.json in '+dir);
  const m=JSON.parse(await file.text());
  const id=m.id;
  if(typeof id!=='string'||!/^[A-Z][A-Z0-9_-]{1,31}$/.test(id)||m.directory!==dir)
    throw Error('Use a valid official course ID and matching package directory');
  const current=m.schemaVersion===2 && m.format==='atlas-expedition-2' &&
    m.kind==='official' && dir===id && typeof m.version==='string' && /^\d+\.\d+\.\d+$/.test(m.version);
  if(!current)
    throw Error('Unsupported official expedition package version or schema.');
  if(!m.files||Array.isArray(m.files)||Object.keys(m.files).length!==entries.size-1)
    throw Error('Package.json must list every file except itself');
  const inventory=Object.create(null);
  for(const [path,meta] of Object.entries(m.files)){
    const actual=entries.get(path);
    if(!packagePath5(path)||path==='Package.json'||!actual||meta?.size!==actual.size||
       typeof meta.sha256!=='string'||!/^[a-f0-9]{64}$/.test(meta.sha256))
      throw Error('Invalid package inventory entry: '+path);
    inventory[path]={size:meta.size,sha256:meta.sha256};
  }
  if(!Array.isArray(m.editions)||!m.editions.length||m.editions.length>2)throw Error('Declare one or two editions');
  const used=new Set();
  const editions=m.editions.map(e=>{
    if(typeof e.id!=='string'||!e.id.startsWith(id+':')||!/^[A-Za-z0-9:_-]{3,100}$/.test(e.id)||
       used.has(e.id)||!safePath(e.entry)||!entries.has(e.entry)||!packagePath5(e.index)||
       !e.index.endsWith('.js')||!entries.has(e.index)||!Number.isInteger(e.lessons)||e.lessons<1||e.lessons>=20000)
      throw Error('Invalid edition metadata or missing edition files');
    used.add(e.id);return {id:e.id,entry:e.entry,index:e.index,lessons:e.lessons};
  });
  inventory['Package.json']={size:file.size,sha256:await AtlasSHA256.digest(await file.arrayBuffer())};
  return {id,directory:dir,version:m.version,editions,files:inventory,community:false,trustedOfficial:true};
}
async function communityDescriptor5(dir,entries){
  const file=entries.get('Package.json');
  if(!file||file.size>1024*1024)throw Error('Missing or oversized Package.json in '+dir);
  const m=JSON.parse(await file.text());
  const id=m.id;
  if(typeof id!=='string'||!/^[A-Z][A-Z0-9_-]{1,31}$/.test(id)||m.directory!==dir||
     Object.hasOwn(OFFICIAL_PACKAGES,id)||packageInventory5().some(p=>p.directory.toLowerCase()===dir.toLowerCase()&&p.id!==id))
    throw Error('Use a unique course ID and matching package directory');
  const current=m.schemaVersion===2 && ['community','official'].includes(m.kind) && m.format==='atlas-expedition-2' &&
    /^\d+\.\d+\.\d+$/.test(m.version) && /^[A-Z][A-Z0-9]{1,31}$/.test(id) && dir===id;
  if(typeof m.version!=='string'||!current)
    throw Error('Unsupported expedition package version or schema. Use a compatible Atlas Cosmosis expedition package.');
  if(Array.isArray(m.editions)){
    const modes=new Set();
    for(const e of m.editions){
      const mode=e?.id?.split(':')[1];
      if(!['base','hardmode'].includes(mode)||modes.has(mode)||!(e.id===id+':'+mode+':v1'||e.id.startsWith(id+':'+mode+':'))||
         e.entry!==(mode==='base'?'Expedition.html':'Hardmode.html')||e.index!=='Knowledge-'+mode+'.js')
        throw Error('Inconsistent or duplicate edition in '+dir);
      modes.add(mode);
    }
  }
  if(!m.files||Array.isArray(m.files)||Object.keys(m.files).length!==entries.size-1)
    throw Error('Package.json must list every file except itself');
  const inventory=Object.create(null);
  for(const [path,meta] of Object.entries(m.files)){
    const actual=entries.get(path);
    if(!packagePath5(path)||path==='Package.json'||!actual||meta?.size!==actual.size||
       typeof meta.sha256!=='string'||!/^[a-f0-9]{64}$/.test(meta.sha256))
      throw Error('Invalid package inventory entry: '+path);
    inventory[path]={size:meta.size,sha256:meta.sha256};
  }
  if(!Array.isArray(m.editions)||!m.editions.length||m.editions.length>2)throw Error('Declare one or two editions');
  const used=new Set();
  const editions=m.editions.map(e=>{
    if(typeof e.id!=='string'||!e.id.startsWith(id+':')||!/^[A-Za-z0-9:_-]{3,100}$/.test(e.id)||
       used.has(e.id)||!safePath(e.entry)||!entries.has(e.entry)||!packagePath5(e.index)||
       !e.index.endsWith('.js')||!entries.has(e.index)||!Number.isInteger(e.lessons)||e.lessons<1||e.lessons>=20000)
      throw Error('Invalid edition metadata or missing edition files');
    used.add(e.id);return {id:e.id,entry:e.entry,index:e.index,lessons:e.lessons};
  });
  inventory['Package.json']={size:file.size,sha256:await AtlasSHA256.digest(await file.arrayBuffer())};
  return {id,directory:dir,version:m.version,editions,files:inventory,community:true};
}
function isolatePackageHTML5(html){
  if(!/<head>/i.test(html))throw Error('Missing expedition document header.');
  return html.replace(/<head>/i,m=>m+communityPolicy5);
}
function packagePath5(s){return typeof s==='string'&&s.length<2000&&!/[\\:\u0000-\u001f]/.test(s)&&!s.split('/').some(x=>!x||x==='.'||x==='..')}
// A manually replaced course cannot retain the previous catalogue checksum.
function forgetExpeditionCatalogueHash(code){
 try{
  const prefix='atlasPanel.pack.',keys=[];
  for(let i=0;i<localStorage.length;i++){
   const key=localStorage.key(i);if(!key?.startsWith(prefix))continue;
   const id=key.slice(prefix.length);
   const mapped=localStorage.getItem('atlasPanelAlt.code.'+id)||id.replaceAll('-','').toUpperCase();
   if(mapped===code||(id==='beacon-drift'&&code==='BEACON'))keys.push(key);
  }
  keys.forEach(key=>localStorage.removeItem(key));
 }catch{}
}
async function scanRegistry5(files, restoring=false, opts=null){
 if(scanBusy5||active||customSession||arcadeOpen){const msg='Return to Atlas Cosmosis and finish the current scan or mission first.';scanRegistry5.lastError=msg;if(!restoring)tell(msg);return false}scanBusy5=true;let committed=false;
 scanRegistry5.lastError='';
 const replaceTarget=opts&&opts.replaceTarget&&typeof opts.replaceTarget==='object'?opts.replaceTarget:null;
 try{
  const list=[...files],roots=list.filter(f=>f.name.toLowerCase()==='atlas.html');if(!list.length||roots.length>1)throw Error('Choose one Atlas Cosmosis or expedition folder');
  const root=roots[0],top=list[0].webkitRelativePath.split('/')[0],prefix=root?root.webkitRelativePath.slice(0,-root.name.length):top+'/';
  if(!prefix||list.some(f=>!f.webkitRelativePath.startsWith(prefix)))throw Error('Mixed folder selection');
  if(replaceTarget&&root)throw Error('Select a single replacement expedition for '+replaceTarget.systemId+', not the full Atlas Cosmosis folder');
  // Merge the selected folder with the current library, including packages outside the folder.
  const groups=new Map(),nextAssets=new Map(sharedFiles),nextBooks=new Map(availableDeck),nextFiles=new Map(scannedFiles);
  const byDirectory=new Map(),seen=new Set();
  for(const f of list){const rel=f.webkitRelativePath.slice(prefix.length);if(rel.split('/').some(x=>x==='.DS_Store'||x==='Thumbs.db'||x==='desktop.ini'||x.startsWith('._')))continue;if(root&&rel.startsWith('Solar systems/'))throw Error('This is an older Atlas Cosmosis folder. Select the current Expeditions installation');if(!packagePath5(rel)||seen.has(rel.toLowerCase()))throw Error('Unsafe or duplicate file path: '+rel);seen.add(rel.toLowerCase());let path=root?rel:'Expeditions/'+(top==='Expeditions'?'':top+'/')+rel;
   if(!path.startsWith('Expeditions/')){if(root)nextAssets.set(path,f);continue}
   let [,dir,...rest]=path.split('/');if(!rest.length)throw Error('Missing expedition file path');
   if(!byDirectory.has(dir))byDirectory.set(dir,new Map());
   byDirectory.get(dir).set(rest.join('/'),f);
  }
  for(const [dir,entries] of byDirectory){
    const official=Object.values(OFFICIAL_PACKAGES).find(p=>p.directory===dir);
    const expectedManifest=Object.hasOwn(APPROVED_OFFICIAL_ZIPS,dir)?APPROVED_OFFICIAL_ZIPS[dir].manifest:null;
    const manifest=entries.get('Package.json');
    const approvedRevision=Boolean(expectedManifest && manifest && manifest.size<=1024*1024 &&
      await AtlasSHA256.digest(await manifest.arrayBuffer())===expectedManifest);
    const p=opts?.trustedOfficial===true||approvedRevision
      ? await officialDescriptor5(dir,entries) : (official||await communityDescriptor5(dir,entries));
    if(groups.has(p.id))throw Error('Duplicate expedition ID: '+p.id);
    if(p.community&&knownPackage5(p.id)&&knownPackage5(p.id).directory!==dir)throw Error('Existing expedition directory differs');
    groups.set(p.id,{p,files:entries});
  }
  if(!groups.size)throw Error('No compatible expedition package found');
  if(replaceTarget){
   if(groups.size!==1)throw Error('Select exactly one replacement expedition for '+replaceTarget.systemId);
   const only=[...groups.values()][0].p;
   if(!sameSystemId(only.id,replaceTarget.systemId))throw Error('Selected package ('+only.id+') does not match '+replaceTarget.systemId+'. Existing saved copy and progress were kept');
   if(Array.isArray(replaceTarget.editions)&&replaceTarget.editions.length){
    const supplied=new Set((only.editions||[]).map(e=>e.id));
    if(!replaceTarget.editions.every(eid=>supplied.has(eid)))throw Error('Replacement package for '+replaceTarget.systemId+' is missing required editions');
   }
  }
  if(!restoring)tell('Checking course files…');let count=0;
  for(const {p,files:map} of groups.values()){
   const expected=Object.entries(p.files);if(map.size!==expected.length)throw Error('Incomplete or unexpected files in '+p.directory);
   for(const [name,meta] of expected){const f=map.get(name);if(!f||f.size!==meta.size)throw Error('Missing or unverified package file: '+p.directory+'/'+name)}
   for(const [name,meta] of expected){
    const file=map.get(name),bytes=await file.arrayBuffer();
    if(bytes.byteLength!==meta.size||await AtlasSHA256.digest(bytes)!==meta.sha256)throw Error('Missing or unverified package file: '+p.directory+'/'+name);
    // Selected files can retain disk references. Store the verified bytes in
    // detached blobs so moving the source folder cannot break the installation.
    if(!restoring)map.set(name,new Blob([bytes],{type:file.type}));
   }
   if(p.community){
    for(const edition of p.editions){
     const doc=await map.get(edition.entry).text(),data=buildLabManifest(doc);
     checkLab(data.lab);
     for(const g of data.customGames||[]){
      if(!safePath(g.entry)||!map.has(g.entry)||!g.entry.startsWith('Exclusive/'))throw Error('Missing game document');
      gameData(await map.get(g.entry).text());
     }
    }
   }
   // No imported executable code is read or launched until all package files have matched the app-pinned inventory.
   const base='Expeditions/'+p.directory+'/';for(const k of [...nextAssets.keys()])if(k.startsWith(base))nextAssets.delete(k);for(const [name,f] of map)nextAssets.set(base+name,f);
   for(const b of [...nextBooks.values()])if(b.systemId===p.id){nextBooks.delete(b.id);nextFiles.delete(b.id)}
   for(const e of p.editions){const f=map.get(e.entry),b=parseBook(await f.text(),base+e.entry);if(p.community&&(!b?.bridge||!['base','hardmode'].includes(b.edition)||
      e.id.split(':')[1]!==b.edition||!b.pages.every(v=>typeof v.term==='string'&&typeof v.meaning==='string'&&
      typeof v.task==='string'&&Array.isArray(v.options)&&v.options.every(x=>typeof x==='string')&&
      Number.isInteger(v.answer)&&v.answer>=0&&v.answer<v.options.length)||
      (b.customGames||[]).some(g=>!safePath(g.entry)||!map.has(g.entry))))
       throw Error('Invalid lesson data or missing exclusive game files in '+e.entry);
     if(!b||b.id!==e.id||b.systemId!==p.id||b.total!==e.lessons||nextBooks.has(b.id))throw Error('Duplicate or invalid edition ID');nextBooks.set(b.id,b);nextFiles.set(b.id,f);count++}
  }
  const additions=[...groups.values()].map(x=>x.p).filter(p=>p.community&&
    p.files['Package.json'].sha256!==knownPackage5(p.id)?.files['Package.json'].sha256);
  if(!restoring&&additions.length&&!await AtlasButtons.confirm({title:'Install community expeditions?',message:'Install '+additions.map(p=>p.id+' · '+nextBooks.get(p.editions[0].id).systemName+' · '+p.editions.reduce((sum,e)=>sum+e.lessons,0)+' fragments').join(', ')+'. Atlas Cosmosis uses its built-in lesson and game engines. Install packs from sources you trust.',accept:'Install'})){scanRegistry5.lastError='Installation cancelled. Existing expeditions were kept.';return false}
  // No mutation prior to the single registry publication. File references remain session-local.
  if(active||customSession||arcadeOpen)throw Error('An expedition or game opened during validation');
  const ordered=new Map([...new Set([...Object.keys(OFFICIAL_PACKAGES),...nextBooks.keys()])].filter(id=>nextBooks.has(id)).map(id=>[id,nextBooks.get(id)]));
  if(archiveReady9&&(syncArchive9()||archiveDirty9)&&!save())throw Error('Could not preserve earned knowledge; export a backup before removing expeditions');
  if(!restoring) {
   const saved=await AtlasLocalPackages.save(groups,false);
   // Use the detached copies immediately, including before the next reload.
   for(const record of saved){const pin=groups.get(record.id).p,copies=new Map(record.files),base='Expeditions/'+pin.directory+'/';
    for(const [name,file] of copies)nextAssets.set(base+name,file);
    for(const edition of pin.editions)nextFiles.set(edition.id,copies.get(edition.entry));
   }
  }
  // IndexedDB is authoritative. A derived startup list must never invalidate a committed install.
  try{write(K+'-registry5',{schema:1,ids:[...ordered.keys()]})}catch{console.warn('Startup list unavailable. Installed packages remain in IndexedDB.')}
  for(const {p} of groups.values()){
   if(p.trustedOfficial){
    if(!restoring&&p.files['Package.json'].sha256!==knownPackage5(p.id)?.files['Package.json'].sha256)
     forgetExpeditionCatalogueHash(p.id);
    communityPackages5.delete(p.id);
    trustedOfficialPackages5.set(p.id,p);
   }else if(p.community){
    if(!restoring&&p.files['Package.json'].sha256!==knownPackage5(p.id)?.files['Package.json'].sha256)
     forgetExpeditionCatalogueHash(p.id);
    communityPackages5.set(p.id,p);
   }
  }
  availableDeck=ordered;scannedFiles=nextFiles;sharedFiles.clear();for(const [k,f] of nextAssets)sharedFiles.set(k,f);
  committed=true;filterCatalog();try{localStorage.removeItem(K+'-catalog')}catch{}
  if(typeof AtlasLocalPackages!=='undefined'&&AtlasLocalPackages.clearIssue){
   for(const {p} of groups.values())if(catalog.some(b=>sameSystemId(b.systemId,p.id)))AtlasLocalPackages.clearIssue(p.id);
  }
  if(root)try{registerScannedRadio(list)}catch(e){console.warn('Local radio registration failed',e)}
  render();if(!restoring)tell(root?`${catalog.length} expedition(s) found in ${systems().length} solar system(s).`:`${count} expedition${count===1?'':'s'} registered.`);return true;
 }catch(e){if(committed){tell('Registry updated, but the interface could not refresh. Reopen Atlas Cosmosis.');console.error(e);return true}scanRegistry5.lastError=e.message;if(!restoring)tell('Scan rejected: '+e.message+'. No catalogue changes made.');return false}finally{scanBusy5=false}
}
discoverUi=function(){modalShell('Discover more solar systems',`<div class="row">${img('normal','small')}<div><h3>Scan your Expeditions folder</h3><p>Place each extracted official expedition inside Atlas Cosmosis → Expeditions. Choose the Expeditions folder once and Atlas will verify and register the supported expeditions inside it. You can also select one complete expedition folder if needed.</p></div></div><button class="primary" id="scanUi">Choose Expeditions folder →</button>`);$('scanUi').onclick=()=>{closeModal();$('folder').click()}};
scan=function(){if(!$('modal').hidden)closeModal();discoverUi()};
document.addEventListener('change',e=>{if(e.target.id==='radioStation')applyPrefs()});document.addEventListener('click',e=>{if(e.target.id==='radioPlay')applyPrefs()});
const playingShared=playingUi;playingUi=function(){playingShared();if(active)$('expedition').contentWindow.postMessage({atlasMsg:'gameState',playing:true},'*')};const endShared=endPlaying;endPlaying=function(){endShared();if(active)$('expedition').contentWindow.postMessage({atlasMsg:'gameState',playing:false},'*')};
window.AtlasCosmosis=Object.freeze({version:PLATFORM,games:()=>games.map(([id,title])=>({id,title})),getSettings:()=>({...state.prefs}),setSettings:hostSettings,play:scopedGame,customGames:()=>getCustomGamesList().map(({id,title})=>({id,title})),getArtwork:()=>({...art})});
if($('brandLogo'))$('brandLogo').src=art.normal;render();warpUi(()=>{},true);

const LEGACY_RUNTIME_ALIASES={
  'Assets/Shared/ShipUi.js':'Assets/Shared/Ship.js',
  'Assets/Shared/ThemeUi.css':'Assets/Shared/Theme.css',
  'Assets/Shared/ThemeUi.js':'Assets/Shared/Theme.js',
  'Core/BreakClientUi.js':'Core/BreakClient.js',
  'Core/ExclusiveHomeUi.js':'Core/ExclusiveHome.js',
  'Core/ExpeditionPolishUi.js':'Core/ExpeditionPolish.js',
  'Core/FlightUi.js':'Core/Flight.js',
  'Core/FlightSchoolUi.js':'Core/FlightSchool.js',
  'Core/NewsContentUi.js':'Core/NewsContent.js',
  'Core/NewsroomUi.js':'Core/Newsroom.js'
};
function rewriteLegacyRuntimePaths(html){
  // Earlier official packages can still be installed when the host updates.
  // The canonical theme includes the styles from the retired stylesheet.
  const oldThemeLink = /<link\b[^>]*\bhref=(["'])(?:\.\.\/){2,3}Assets\/Shared\/Polish(?:Ui)?\.css\1[^>]*>/gi;
  const sharedThemeLink = /<link\b[^>]*\bhref=(["'])(?:\.\.\/){2,3}Assets\/Shared\/Theme(?:Ui)?\.css\1/i;
  html = html.replace(oldThemeLink, sharedThemeLink.test(html) ? '' : tag =>
    tag.replace(/Polish(?:Ui)?\.css/i, 'Theme.css'));
  return html.replace(/((?:\.\.\/){2,3})(Assets\/Shared\/(?:ShipUi\.js|ThemeUi\.(?:css|js))|Core\/(?:BreakClientUi|ExclusiveHomeUi|ExpeditionPolishUi|FlightUi|FlightSchoolUi|NewsContentUi|NewsroomUi)\.js)/g,(_,pfx,name)=>pfx+(LEGACY_RUNTIME_ALIASES[name]||name));
}
function prepareCommunityDocument5(html,path){
  html=rewriteLegacyRuntimePaths(html);
  const directory=path.split('/')[1];
  if(![...communityPackages5.values()].some(p=>p.directory===directory)){
   if(!Object.values(OFFICIAL_PACKAGES).some(p=>p.directory===directory)&&![...trustedOfficialPackages5.values()].some(p=>p.directory===directory))throw Error('Unknown expedition');
   let out=html.replace(/<head(?:\s[^>]*)?>/i,m=>m+officialGuard);
   if(/\/Exclusive\//i.test(path)&&/^[A-Z0-9]+$/i.test(directory)){
     out=out.replace(/<head(?:\s[^>]*)?>/i,m=>m+'<script>document.documentElement.dataset.atlasSystemId='+JSON.stringify(directory)+';<\/script>');
   }
   if(/\/Exclusive\//i.test(path)&&window.AtlasExpeditionArt30){
     out=out.replace(/<script\s+src=(["'])(?:\.\.\/){2,3}Assets\/CosmosArtwork\.js\1[^>]*><\/script>/gi,'<script>const art=(window.parent&&window.parent.AtlasExpeditionArt30)||(window.parent&&window.parent.art)||{};window.AtlasExpeditionArt30=art;<\/script>');
   }

   if(!/\/Exclusive\//i.test(path)){
     const fCss='<style data-atlas-footer-dots>footer .footmid .dots{overflow:visible!important;max-height:none!important;padding:4px 6px}footer .dots button.active{outline:none!important}footer .dots button.active:focus-visible{outline:2px solid var(--expedition-accent,var(--accent,#9de0e8))!important;outline-offset:2px}</style>';
     const bCss=((!out.includes('--ac-btn-bg')&&!out.includes('Buttons.css')&&communityRuntime['Core/Buttons.css'])?'<style data-atlas-buttons-css="9.1">'+communityRuntime['Core/Buttons.css']+'</style>':'')+fCss;
     const bJs=(!out.includes('Shared button presentation')&&!out.includes('Buttons.js')&&communityRuntime['Core/Buttons.js'])?'<script data-atlas-buttons-js="9.1">'+communityRuntime['Core/Buttons.js'].replace(/<\/script/gi,'<\\/script')+'<\/script>':'';
     if(bCss)out=out.replace(/<\/head>/i,()=>bCss+'</head>');
     const hubSrc=new URL('Assets/Shared/ExpeditionHub.js',location.href).href;
     out=out.replace(/<script[^>]*src=["'][^"']*Assets\/Shared\/ExpeditionHub\.js["'][^>]*><\/script>/gi,'')
       .replace(/<\/head>/i,()=>'<script defer src="'+esc(hubSrc)+'"></script></head>');
     if(bJs)out=out.replace(/<\/body>/i,()=>bJs+'</body>');
   }
   return out;
  }
  if(path.split('/')[2]==='Exclusive')html=renderGame(html);
  // Community frames have an opaque origin. Their media bridge resolves
  // package paths from local storage without using host-owned blob URLs.
  const withRuntime=html.replace(/<script\s+src=(["'])(?:\.\.\/){2,3}([^"']+)\1[^>]*><\/script>/gi,(tag,quote,name)=>{
    const source=name==='Core/ExpeditionClient.js'?clientSource:name==='Assets/CosmosArtwork.js'?(typeof art!=='undefined'?'const art='+JSON.stringify(art)+';':''):Object.hasOwn(communityRuntime,name)&&communityRuntime[name];
    return source&&name.endsWith('.js')?'<script>'+source.replace(/<\/script/gi,'<\\/script')+'</script>':tag;
  }).replace(/<link\s+rel=(["'])stylesheet\1\s+href=(["'])(?:\.\.\/){2,3}([^"']+)\2[^>]*>/gi,(tag,rel,quote,name)=>{
    const source=Object.hasOwn(communityRuntime,name)&&communityRuntime[name];
    return source&&name.endsWith('.css')?'<style>'+source+'</style>':tag;
  });
  return polishCommunity(isolatePackageHTML5(adapt(withRuntime,path)),path);
}



const lazyMediaCache=new Map();
function resolvePackageMedia5(sourcePath,reference){
 if(typeof sourcePath!=='string'||typeof reference!=='string'||reference.length>1999||/[\\:\u0000-\u001f]/.test(reference)||/^(?:[a-z][a-z0-9+.-]*:|\/)/i.test(reference))return null;
 const source=sourcePath.split('/');
 if(source[0]!=='Expeditions'||source.length<3)return null;
 const root=source.slice(0,2),stack=source.slice(0,-1);
 for(const part of reference.split('/')){
  if(!part)return null;
  if(part==='.')continue;
  if(part==='..'){
   if(stack.length<=root.length)return null;
   stack.pop();
  }else stack.push(part);
 }
 const full=stack.join('/'),rootPrefix=root.join('/')+'/';
 return full.startsWith(rootPrefix)&&packagePath5(full)?full:null;
}
function packageMediaFile5(sourcePath,reference){
 const full=resolvePackageMedia5(sourcePath,reference);
 if(!full)return null;
 if(sourcePath.split('/')[1]==='GEO101'&&full==='Expeditions/GEO101/Assets/Figures/world_map.webp')
  return sharedFiles.get('Assets/Shared/world-map.webp')||sharedFiles.get(full)||null;
 return sharedFiles.get(full)||null;
}
window.addEventListener('message',e=>{
 const req=e.data&&e.data.atlasMedia;
 if(typeof req!=='string')return;
 const custom=customSession&&e.source===customSession.f.contentWindow;
 const course=active&&e.source===$('expedition')?.contentWindow;
 if(!custom&&!course)return;
 const srcPath=custom?customSession.g.path:active.path;
 const full=resolvePackageMedia5(srcPath,req);
 if(!full)return;
 const ext=req.split('.').at(-1).toLowerCase();
 const mime={png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',ogg:'audio/ogg',mp3:'audio/mpeg',wav:'audio/wav'}[ext];
 if(!mime)return;
 const file=packageMediaFile5(srcPath,req);
 if(!file)return;
 const cached=lazyMediaCache.get(full);
 if(cached?.file===file){e.source.postMessage({atlasMedia:req,dataUrl:cached.dataUrl},'*');return}
 const fr=new FileReader();
 fr.onload=()=>{
  const dataUrl=String(fr.result||'');
  if(!dataUrl||sharedFiles.get(full)!==file)return;
  if(lazyMediaCache.size>120)lazyMediaCache.clear();
  lazyMediaCache.set(full,{file,dataUrl});
  try{e.source.postMessage({atlasMedia:req,dataUrl},'*')}catch{}
 };
 fr.readAsDataURL(file.slice(0,file.size,mime));
});

/* 395 import compatibility */
/* C10 Subsystem 1: Shared navigator asset lookup and configurable destination registry. */
const NAV_DESTINATIONS10=Object.freeze([
 {id:'system',label:'Solar system',asset:'Assets/Shared/Navigator/system.webp'},
 {id:'mission',label:'Mission log',asset:'Assets/Shared/Navigator/mission.webp'},
 {id:'arcade',label:'Arcade',asset:'Assets/Shared/Navigator/arcade.webp'},
 {id:'knowledge',label:'Knowledge',asset:'Assets/Shared/Navigator/knowledge.webp'},
 {id:'constellations',label:'Constellations',asset:'Assets/Shared/Navigator/constellations.webp'},
 {id:'lab',label:'Lab',asset:'Assets/Shared/Navigator/lab.webp'},
 {id:'supply',label:'Supply Station',asset:'Assets/Shared/Navigator/supply.webp'}
]);
function navIcons(){
 return Object.fromEntries(NAV_DESTINATIONS10.flatMap(({id,asset})=>
  communityRuntime[asset]?[[id,communityRuntime[asset]]]:[]));
}
window.AtlasNavigatorAssets=Object.freeze({
 destinations:NAV_DESTINATIONS10,
 icons:navIcons,
 assetFor:id=>NAV_DESTINATIONS10.find(d=>d.id===id)?.asset||''
});
function adapt(markup,path){
 const isGame=/\/Exclusive\//i.test(path);
 const legacy=isGame&&markup.includes('ecoExitGame')&&markup.includes('missionBriefStart');
 if(!isGame){
   // Only the four-fragment variant of the legacy two-fragment template.
   if(markup.includes('Math.floor(idx/4)*2+j')&&markup.includes('idx%4'))
     markup=markup.replaceAll('Math.floor(idx/4)*2+j','pages.findIndex(x=>x.planetId===pages[idx].planetId)+j');
   if(markup.includes('--edition-accent:#e78ea3')&&markup.includes('data-edition="base"'))
     markup=markup.replace(/:root(\[data-system="[^"]+"\])?\[data-edition="base"\](?=\{--(?:edition-accent:#e78ea3|expedition-accent:#e9a0ad))/g,':root$1[data-edition="hardmode"]');
 }
 const css="html body .orbitsUi button span,html body .home-orbit button[data-go]{white-space:nowrap!important;overflow-wrap:normal!important;word-break:normal!important;hyphens:none!important;width:max-content!important;max-width:none!important}\nhtml body .home-orbit button[data-go]{font-size:clamp(11px,2.85vw,.91rem);padding-inline:0}\n@media(max-width:520px){html body .home-orbit button[data-go=graph]{left:16%!important}html body .home-orbit button[data-go=expedition]{left:84%!important}html body .orbitsUi button span{font-size:clamp(10px,3vw,14px)!important}}\n\nhtml[data-atlas-scheme=light][data-system]{--bg:var(--ac-bg);--panel:var(--ac-panel);--surface-raised:var(--ac-raised);--ink:var(--ac-text);--muted:var(--ac-muted);--line:var(--ac-line);--on-accent:white}\n"+(legacy?"\nheader{position:sticky;top:0;z-index:5}header .exitBtn{white-space:nowrap}html[data-edition=hardmode]{--c:#ff98ae;--bg:#190f15;--panel:#2b1a23;--raised:#3b2430;--line:#975469;--muted:#e4c8d3}\nhtml[data-edition=hardmode] body{background:radial-gradient(ellipse at top left,#471929,var(--bg) 65%)}\nhtml[data-atlas-scheme=light][data-system]{--bg:#f2f6f3;--panel:white;--raised:#e6efe9;--line:#70947e;--c:#186536;--good:#155931;--bad:#a81c32}\nhtml[data-atlas-scheme=light][data-edition=hardmode]{--c:#9e173b;--raised:#f9e8ef;--line:#99637b}\nhtml[data-atlas-scheme=light] body{background:var(--bg)!important}html[data-atlas-scheme=light] button.primary{color:white;background:var(--c)}\nhtml[data-atlas-contrast=high] button{border:2px solid currentColor}\n.cwnMast{display:flex;align-items:center;justify-content:space-between;background:#0c2035;color:white;padding:6px 12px;border-radius:8px;font:700 .83rem monospace;letter-spacing:.06em}.cwnMast b{font:bold italic 1.5rem system-ui;color:#a2ffff}.cwnMast i{background:#b01641;padding:4px 9px;border-radius:4px}.cwnStudio{display:grid;grid-template-columns:minmax(90px,20%) 1fr;align-items:center;background:repeating-linear-gradient(90deg,#ffffff06 0 1px,transparent 1px 48px),linear-gradient(125deg,#143852,#0c3432);border-radius:12px;padding:12px;gap:12px}\n.cwnHost{text-align:center;color:#cef6ff;font:bold .8rem monospace}.cwnHost img{display:block;width:min(100%,140px);margin:auto}.cwnHost b{display:block;border:1px solid #74bfcf;padding:.4rem;background:#112037}\n@media(max-width:560px){.cwnStudio{grid-template-columns:1fr}.cwnHost{display:none}header small{display:none}header h1{font-size:.95rem}.cwnMast{font-size:.68rem}}\n@media(max-height:650px){header{padding:4px 10px}main,.panel{padding:8px;gap:6px}.wire{padding:8px}.cwnStudio{padding:6px}.cwnHost img{width:86px}}\n":'');
 const needsFont=!markup.includes('font-family:AtlasDyslexic');
 const readerCSS=`
 html[data-readerPanel-dys=yes] body,html[data-readerPanel-dys=yes] body *{font-family:AtlasDyslexicPanel,AtlasDyslexic,system-ui,sans-serif!important;letter-spacing:normal!important}
 html[data-readerPanel-dys=yes] :is(p,li,button,summary){line-height:1.6!important}
 html[data-readerPanel-mono=yes]{filter:grayscale(1)}
 html[data-readerPanel-classic=yes]:not([data-readerPanel-mono=yes]){filter:saturate(.4)}
 html[data-readerPanel-calm=yes] *,html[data-readerPanel-calm=yes] *::before,html[data-readerPanel-calm=yes] *::after{animation-duration:.01ms!important;transition-duration:.01ms!important;scroll-behavior:auto!important}
 `;
 const runtime='<'+'script>('+installLocalMedia.toString()+')('+isGame+','+legacy+','+needsFont+')</'+'script>';
 const buttonCSS=(!isGame&&!markup.includes('--ac-btn-bg')&&!markup.includes('Buttons.css')&&communityRuntime['Core/Buttons.css']?'<style data-atlas-buttons-css="9.1">'+communityRuntime['Core/Buttons.css']+'</style>':'');
 const buttonJS=(!isGame&&!markup.includes('Shared button presentation')&&!markup.includes('Buttons.js')&&communityRuntime['Core/Buttons.js']?'<script data-atlas-buttons-js="9.1">'+communityRuntime['Core/Buttons.js'].replace(/<\/script/gi,'<\\/script')+'<\/script>':'');
 const iconScript=(!isGame?'<script>window.__atlasNavIcons='+JSON.stringify(navIcons())+';<\/script>':'');
 const polishScript=(!isGame&&!markup.includes('enhanceHome')&&communityRuntime['Core/ExpeditionPolish.js']?'<script>'+communityRuntime['Core/ExpeditionPolish.js'].replace(/<\/script/gi,'<\\/script')+'<\/script>':'');
 const hubScript=(!isGame?'<script>'+communityRuntime['Assets/Shared/ExpeditionHub.js'].replace(/<\/script/gi,'<\\/script')+'<\/script>':'');
 const preAttrs=` data-classic="${state.prefs.classicUi?'yes':'no'}" data-boring="${state.prefs.boring?'yes':'no'}" data-dys="${state.prefs.dyslexicFont?'yes':'no'}" data-mono="${state.prefs.monoUi?'yes':'no'}" data-atlas-scheme="${document.documentElement.dataset.atlasScheme||'dark'}" data-atlas-contrast="${document.documentElement.dataset.atlasContrast||'normal'}" data-motion-mode="${document.documentElement.dataset.motionMode||'full'}" data-prefs-synced="yes"`;
 const stampedMarkup=markup.replace(/<html([^>]*)>/i,(m,a)=>a.includes('data-classic')?m:`<html${a}${preAttrs}>`);
 return stampedMarkup.replace(/<\/head>/i,()=>buttonCSS+'<style>'+css+readerCSS+'html[data-atlas-scheme=light] :is(.choice.ok,.choice.no,.fb.good,.fb.bad){color:#132b24;background:#fff}</style></head>').replace(/<\/body>/i,()=>iconScript+polishScript+runtime+buttonJS+hubScript+'</body>');
}
function installLocalMedia(game,legacy,needsFont){
 const h=document.documentElement;
 let fontRequested=false;
 const mediaCache=new Map(),mediaWait=new Map();
 function resolveMediaEl(el){
  const raw=el.getAttribute('data-atlas-rel')||el.getAttribute('src')||'';
  if(!raw||/^(?:data:|blob:|https?:|file:|\/)/i.test(raw))return;
  if(!/\.(?:webp|png|jpe?g|gif|svg|ogg|mp3|wav)$/i.test(raw))return;
  el.setAttribute('data-atlas-rel',raw);
  if(mediaCache.has(raw)){
   const url=mediaCache.get(raw);
   if(el.getAttribute('src')!==url)el.src=url;
   return;
  }
  if(!mediaWait.has(raw)){mediaWait.set(raw,new Set());try{parent.postMessage({atlasMedia:raw},'*')}catch{}}
  mediaWait.get(raw).add(el);
 }
 function scanMedia(root){
  if(!root||!root.querySelectorAll)return;
  const selector='img[src],img[data-atlas-rel],audio[src],source[src]';
  if(root.matches&&root.matches(selector))resolveMediaEl(root);
  root.querySelectorAll(selector).forEach(resolveMediaEl);
 }
 addEventListener('message',e=>{
  if(e.source!==parent||!e.data||typeof e.data.atlasMedia!=='string'||typeof e.data.dataUrl!=='string')return;
  const k=e.data.atlasMedia,u=e.data.dataUrl;
  mediaCache.set(k,u);
  const wait=mediaWait.get(k);
  if(wait){wait.forEach(el=>{el.src=u});mediaWait.delete(k)}
 });
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes')resolveMediaEl(m.target);else m.addedNodes.forEach(scanMedia)}}).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
 if(document.readyState==='loading')addEventListener('DOMContentLoaded',()=>scanMedia(document.body),{once:true});
 else scanMedia(document.body);
 addEventListener('message',e=>{
  if(e.source!==parent||!e.data)return;
  const d=e.data,p=d.prefs;
  if(d.readingPanel&&typeof d.readingPanel==='string'&&/^[A-Za-z0-9+/=]{100,500000}$/.test(d.readingPanel)){
   const style=document.createElement('style');
   style.textContent='@font-face{font-family:AtlasDyslexicPanel;src:url(data:font/woff2;base64,'+d.readingPanel+') format("woff2");font-display:swap}';
   document.head.append(style)
  }
  if(!p||!['init','settings'].includes(d.atlasMsg))return;
  h.dataset.reader399Dys=p.dyslexicFont?'yes':'no';h.dataset.reader399Mono=p.monoUi?'yes':'no';
  h.dataset.reader399Classic=p.classicUi?'yes':'no';h.dataset.reader399Calm=(p.motion===false||p.calm||p.classicUi)?'yes':'no';h.dataset.motionMode=p.motionMode||(p.motion===false?'off':p.calm?'reduced':'full');
  if(needsFont&&p.dyslexicFont&&!fontRequested){fontRequested=true;parent.postMessage({fontRequest:true},'*')}
 });
 const data=document.getElementById('atlas-manifest-v2');
 let palette={};
 if(data)try{palette=JSON.parse(data.textContent).appearance||{}}catch{}
 function tint(){
   const light=h.dataset.atlasScheme==='light',deep=h.dataset.edition==='hardmode';
   const base=deep?'#ff97ae':palette.primary;
   if(!/^#[0-9a-f]{6}$/i.test(base))return;
   const ink=light?'color-mix(in srgb,'+base+' 45%,black)':base;
   for(const key of ['--expedition-accent','--edition-accent','--heritage-accent','--ac-accent',...(legacy?['--c']:[])])h.style.setProperty(key,ink,'important');
 }
 if(!game){tint();new MutationObserver(tint).observe(h,{attributes:true,attributeFilter:['data-atlas-scheme','data-atlas-theme']})}
 if(legacy&&!document.getElementById('anchorPanel')){
  const logo=document.createElement('img');logo.id='anchorPanel';logo.alt='Cosmos';logo.width=logo.height=48;logo.hidden=true;document.querySelector('header')?.prepend(logo);
  const wire=document.querySelector('.wire');
  if(wire&&document.querySelector('#trustBar')&&!document.querySelector('.cwnStudio')){
    const wrap=document.createElement('div');wrap.innerHTML='<div class="cwnMast"><b>CWN</b> PLANET REPORT <i>● LIVE</i></div><div class="cwnStudio"><div class="cwnHost"><img id="deskCosmos" alt="Cosmos"><b>COSMOS</b></div></div>';wire.before(wrap);wrap.lastElementChild.append(wire);
  }
 }
 if(game){
   document.addEventListener('click',e=>{if(e.target.closest('.exitBtn,[data-atlas-exit]')){e.stopImmediatePropagation();e.preventDefault();parent.postMessage({atlasMsg:'exitGame'},'*')}},true);
   addEventListener('message',e=>{
    if(e.source!==parent||!e.data)return;
    const d=e.data;
    if(d.atlasMsg==='init'){
      palette=d.appearance||{};h.dataset.edition=d.edition||'base';
      if(d.homeLogo)for(const el of document.querySelectorAll('#anchorPanel,#deskCosmos')){el.src=d.homeLogo;el.hidden=false}
    }
    if(d.prefs&&(d.atlasMsg==='init'||d.atlasMsg==='settings'||d.atlasTheme)){
      const p=d.prefs;
      h.dataset.atlasScheme=p.appearanceTheme==='system'?(matchMedia('(prefers-color-scheme:light)').matches?'light':'dark'):(p.appearanceTheme||'dark');
      h.dataset.atlasContrast=p.highContrast?'high':'normal';h.style.setProperty('--ac-scale',String((p.textScale||100)/100));tint();
    }
   });
 }
}

/* Offline media 395 */
async function localMedia(html,path,bucket=figureURLs){
 const dir=path.split('/')[1];
 if([...communityPackages5.values()].some(p=>p.directory===dir))return html;
 const official=Object.values(OFFICIAL_PACKAGES).some(p=>p.directory===dir)||[...trustedOfficialPackages5.values()].some(p=>p.directory===dir);
 if(official){
  const prefix=path.slice(0,path.lastIndexOf('/')+1);
  const scripts=[...html.matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"'<>\n]{1,1999})["'][^>]*>\s*<\/script>/gi)];
  for(const [tag,name] of scripts){
   if(!packagePath5(name)||!name.toLowerCase().endsWith('.js'))continue;
   const file=sharedFiles.get(prefix+name);if(!file)continue;
   const code=(await file.text()).replace(/<\/script/gi,'<\\/script');
   html=html.replace(tag,()=>'<script>'+code+'<\/script>');
  }
 }
 const media={png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',svg:'image/svg+xml',ogg:'audio/ogg',mp3:'audio/mpeg',wav:'audio/wav'};
 // NewsroomKit turns each story's image field into an img after launch.
 const newsroom=/\/Exclusive\//i.test(path)&&html.includes('/Assets/Shared/NewsroomKit.js');
 const refs=newsroom
  ? /(\b(?:src|poster)\s*=\s*["']|"(?:src|poster|image)"\s*:\s*")([^"'<>\n]{1,1999})(["'])/gi
  : /(\b(?:src|poster)\s*=\s*["']|"(?:src|poster)"\s*:\s*")([^"'<>\n]{1,1999})(["'])/gi;
 const urls=new Map();
 for(const [,start,name] of html.matchAll(refs)){
  const drArt=official&&path==='Expeditions/ANAT101/Exclusive/dr-cosmos.html'&&name==='../Assets/Figures/dr-cosmos-ashamed.webp';
  if(urls.has(name))continue;
  const ext=name.split('.').pop().toLowerCase();
  if(!Object.hasOwn(media,ext))continue;
  const file=drArt?sharedFiles.get("Expeditions/ANAT101/Assets/Figures/dr-cosmos-ashamed.webp"):packageMediaFile5(path,name);if(!file)continue;
  const url=URL.createObjectURL(file.slice(0,file.size,media[ext]));
  urls.set(name,url);bucket.push(url);
 }
 return html.replace(refs,(m,a,b,c)=>urls.has(b)?a+urls.get(b)+c:m);
}

/* 3.9.9 revision 5: repair the known literal header and apply shared game
   presentation to verified community packages at display time. Stored files
   and package hashes remain unchanged. */
function polishCommunity(markup,path) {
  if (/\/Exclusive\//i.test(path)) {
    if (markup.includes('const GAME=') && markup.includes('id="play"') &&
        typeof AtlasGamePresentation==='function') {
      const script='<script>('+AtlasGamePresentation.toString()+')();<\/script>';
      return markup.replace(/<\/body>/i,()=>script+'</body>');
    }
    return markup;
  }
  if(markup.includes('function system()') && markup.includes('orbitElapsed') && markup.includes('58+i*24'))
    markup=markup.replaceAll('58+i*24','(DATA.planets.length===1?150:70+i*230/(DATA.planets.length-1))');
  const manifest=markup.match(/<script\b[^>]*id=["']atlas-manifest-v2["'][^>]*>([\s\S]*?)<\/script>/i);
  if(manifest){
    try{
      const data=JSON.parse(manifest[1]);
      if(typeof data.title==='string' && typeof data.code==='string'){
        const header='<small>SOLAR SYSTEM '+esc(data.code)+' · '+esc(String(data.editionLabel||data.edition||'').toUpperCase())+'</small><strong>'+esc(data.title)+'</strong>';
        markup=markup.replace(/(<div class="brand">)\s*<small>[^<]*\$\{[^<]*<\/small>\s*<strong>[^<]*\$\{[^<]*<\/strong>(<\/div>)/i,(_,a,b)=>a+header+b);
      }
    }catch{}
  }
  const css='<style>.dots button.active,.journeyGems button.active{outline:none!important;box-shadow:none!important;border-color:transparent!important;filter:drop-shadow(0 0 5px var(--expedition-accent,#b99cff))}.dots button.active:focus-visible,.journeyGems button.active:focus-visible{outline:2px solid var(--expedition-accent,#b99cff)!important;outline-offset:2px}</style>';
  const narrowReader=`<style data-atlas-compact-reader>
    @media (max-width:420px) {
      html,body {overflow-x:clip}
      body > header:has(> .brand):has(> .headLeft) {
        grid-template-columns:minmax(0,1fr) auto;
        grid-template-rows:auto auto;
      }
      header > .headLeft {grid-area:1 / 1;min-width:0}
      header > :is(.headerAudio,#settings) {grid-area:1 / 2}
      header > .brand {grid-area:2 / 1 / 3 / -1;text-wrap:balance}
      #main {min-width:0;max-width:100%}
      body.home-view > #main {overflow-x:clip}
      html body.home-view #main .home.homeOrb {width:100%;min-width:0;max-width:100%;grid-template-columns:minmax(0,1fr)}
      html body.home-view #main .home-orbit {
        display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;
        width:100%;min-width:0;max-width:100%;margin-inline:0;
        height:auto;min-height:0;max-height:none;aspect-ratio:auto;
      }
      html body.home-view #main .home-orbit::before {display:none}
      html body.home-view #main .home-orbit > img {
        grid-column:1/-1;justify-self:center;max-width:96px;height:auto;
      }
      html body.home-view #main .home-orbit button[data-go] {
        position:static!important;inset:auto!important;transform:none!important;translate:none!important;
        transition-property:background-color,border-color,color,box-shadow!important;
        width:100%!important;min-width:0;max-width:100%!important;min-height:44px;
        white-space:normal!important;
      }
      html body.home-view #main .home-orbit button[data-go] small {white-space:normal}
      body.home-view .meteor {display:none}
    }
  </style>`;
  return markup.replace(/<\/head>/i,()=>css+narrowReader+'</head>');
}

// Supply the locally bundled reader font to older verified course frames on request.
let readerFontLoad;
window.addEventListener('message',async e=>{
 if(e.data?.fontRequest!==true||!state.prefs.dyslexicFont||
   !(active&&e.source===$('expedition').contentWindow)&&e.source!==customSession?.f.contentWindow)return;
 if(!window.readingFonts){
  readerFontLoad ||= new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src='Assets/Shared/ReadingOverlay.js';
   script.onload=resolve;script.onerror=reject;document.head.append(script)
  });
  try{await readerFontLoad}catch{return}
 }
 if(window.readingFonts?.[0])e.source.postMessage({readingPanel:window.readingFonts[0]},'*')
});

const officialGuard="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; connect-src 'none'; object-src 'none'; form-action 'none'; script-src 'self' file: blob: 'unsafe-inline'; style-src 'self' file: blob: 'unsafe-inline'; img-src 'self' file: blob: data:; font-src 'self' file: data: blob:; media-src 'self' file: data: blob:; frame-src 'self' file: blob:\"><script>document.addEventListener('click',e=>{\nconst link=e.target.closest('a[href]');if(!link||!/^https?:/.test(link.protocol))return;\ne.preventDefault();e.stopImmediatePropagation();\nif(e.isTrusted&&link.protocol==='https:')parent.postMessage({referencePanel:link.getAttribute('href')},'*')\n},true)</script>";

window.addEventListener('message',e=>{if(e.data?.atlasBreak&&e.data.type==='exit'&&customSession)closeModal()});
