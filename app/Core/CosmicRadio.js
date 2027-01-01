// Radio: local manifest and scanned media only, no network streaming. Audio files can be added via a folder scan.
defaults.radioStation='all';if(!['all','space','lofi'].includes(state.prefs.radioStation))state.prefs.radioStation='all';state.prefs.radioMigration=true;
let radioTracks=Array.isArray(window.ATLAS_RADIO_TRACKS)?window.ATLAS_RADIO_TRACKS.filter(x=>typeof x.path==='string'&&/^Assets\/Music\//.test(x.path)&&!x.path.includes('..')):[],radioBlobs=new Map(),radioBag=[],radioCurrent=null,radioAudio=null,radioNextUi=null,radioFade=0,radioDucked=false,radioFailed=new Set(),radioUnlocked=false,radioStatus='';
let mutedPanel=new Set(),shufflePanel=localStorage.getItem('shufflePanel')!=='off',repeatPanel=localStorage.getItem('repeatPanel')==='on',pastPanel=[],forced;
try{mutedPanel=new Set(JSON.parse(localStorage.getItem('mutedPanel')||'[]'))}catch{}
function setPack(id,on){
 if(on)mutedPanel.delete(id);else mutedPanel.add(id);
 localStorage.setItem('mutedPanel',JSON.stringify([...mutedPanel]));
 radioBag=[];cancelRadioFade();
 if(radioCurrent&&!allowedRadio(radioCurrent))advanceRadio();else startMusic()
}
function allowedRadio(t){return !mutedPanel.has(t.packId||'base')&& !/outer[ _-]+space[ _-]+loop|persistence/i.test(t.title||t.path)&&!radioFailed.has(t.path)}
let radioIntroPending=state.prefs.radioIntroPlayed8!==true;const radioTrack8=new WeakMap(),radioPlaying8=new WeakSet(),radioRetry8=new WeakSet(),radioSource8=new WeakMap(),radioRetired8=new Set();
function radioTrackKey(t){return String(t?.title||'').trim().toLowerCase()+'|'+String(t?.artist||'').trim().toLowerCase()}
function radioPool(){const seen=new Set();return radioTracks.filter(t=>{if(!allowedRadio(t))return false;const k=radioTrackKey(t);if(k==='|'||!seen.has(k)){seen.add(k);return true}return false})}
function radioPick(){const pool=radioPool();if(!pool.length)return;if(forced){const t=pool.find(t=>t.path===forced);forced=null;if(t)return t}const allowed=new Map(pool.map(t=>[t.path,t]));radioBag=radioBag.filter(p=>allowed.has(p));if(radioIntroPending&&state.prefs.radioIntroPlayed8!==true){radioIntroPending=false;const intro=pool.find(t=>t.title==='Space (Orchestral)');if(intro){radioBag=shuffle(pool.filter(t=>t!==intro).map(t=>t.path));return intro}}if(!shufflePanel)return pool[(pool.findIndex(t=>t.path===radioCurrent?.path)+1)%pool.length];if(!radioBag.length)radioBag=shuffle(pool.map(t=>t.path));if(radioBag.length>1&&radioBag.at(-1)===radioCurrent?.path)[radioBag[0],radioBag[radioBag.length-1]]=[radioBag[radioBag.length-1],radioBag[0]];return allowed.get(radioBag.pop())}
function radioPlayCtl(a){if(!a||!a.paused||!mayRadio())return;if(radioPlaying8.has(a)){radioRetry8.add(a);return}radioPlaying8.add(a);let play;try{play=a.play()}catch(e){play=Promise.reject(e)}Promise.resolve(play).then(()=>{if(a!==radioAudio||!mayRadio())a.pause();else{if(state.prefs.radioIntroPlayed8!==true){state.prefs.radioIntroPlayed8=true;radioIntroPending=false;save()}if(radioStatus){radioStatus='';radioUI()}}}).catch(()=>{if(a===radioAudio&&mayRadio()){radioStatus='Tap to start music';radioUI()}}).finally(()=>{radioPlaying8.delete(a);const retry=radioRetry8.delete(a);if(retry&&a===radioAudio&&a.paused&&mayRadio())radioPlayCtl(a)})}
function radioVol(){return Math.max(0,Math.min(1,state.prefs.volume/100))*(radioDucked?.24:1)}function radioUI(){let el=$('radioNow'),artist=$('radioArtist'),play=$('radioPlay');if(el)el.textContent=radioStatus||(radioCurrent?radioCurrent.title:radioPool().length?'Ready · '+radioPool().length+' tracks':'No music installed · add the Cosmic Radio pack or scan music files');if(artist)artist.textContent=radioCurrent?.artist||'Local offline library';if(play){let paused=state.prefs.ambientPaused;play.innerHTML=platformIcon(paused?'play':'pause');play.setAttribute('aria-label',paused?'Play music':'Pause music');play.title=play.getAttribute('aria-label')}let quick=document.querySelector('[data-audio=music]');if(quick){quick.setAttribute('aria-pressed',String(state.prefs.ambientPaused));quick.innerHTML=audioShortcutLabel('music',state.prefs.ambientPaused)}const sPanel=$('song');if(sPanel)sPanel.textContent=radioStateUi().track||'Onboard music';const aPanel=document.querySelector('.tune .radioArt');if(aPanel&&typeof RadioArt==='object')aPanel.outerHTML=RadioArt.art(radioCurrent?.artwork,radioCurrent?.packId);syncQuickRadio()}
function disposeRadio(a){if(!a)return;a.onended=a.onerror=a.ontimeupdate=null;a.pause();a.removeAttribute('src');a.load();const src=radioSource8.get(a);if(radioRetired8.delete(src))URL.revokeObjectURL(src);radioSource8.delete(a)}
function cancelRadioFade(requeue=false){clearInterval(radioFade);radioFade=0;const n=radioNextUi;radioNextUi=null;if(n){if(requeue){const t=radioTrack8.get(n);if(t&&allowedRadio(t)&&!radioBag.includes(t.path))radioBag.push(t.path)}disposeRadio(n)}if(radioAudio)radioAudio.volume=radioVol()}
function promoteRadio(a,n,next){if(radioAudio!==a||radioNextUi!==n)return;clearInterval(radioFade);radioFade=0;radioNextUi=null;radioAudio=n;rememberRadioPack();radioCurrent=next||radioCurrent;musicCtx=n;n.volume=radioVol();n.ontimeupdate=radioTimeUpdate;disposeRadio(a);radioUI()}
function audioUi(t){const a=new Audio();radioTrack8.set(a,t);a.loop=repeatPanel;a.preload='auto';const src=radioBlobs.get(t.path)||pathURL(t.path);radioSource8.set(a,src);a.src=src;a.volume=radioVol();a.onended=()=>{if(a!==radioAudio)return;if(radioNextUi){const n=radioNextUi;promoteRadio(a,n,radioTrack8.get(n))}else advanceRadio()};a.onerror=()=>{if(a!==radioAudio&&a!==radioNextUi)return;radioFailed.add(t.path);radioBag=radioBag.filter(p=>p!==t.path);if(a===radioAudio){radioAudio=null;disposeRadio(a);advanceRadio()}else if(a===radioNextUi)cancelRadioFade()};return a}
function mayRadio(){return radioUnlocked&&!state.prefs.ambientPaused&&!document.hidden&&(!document.body.classList.contains('playingUi')||gameAudioPolicy!=='pause')}
function radioTimeUpdate(){if(repeatPanel)return;const a=radioAudio;if(!a||radioNextUi||!mayRadio()||!Number.isFinite(a.duration)||a.duration-a.currentTime>3||a.duration<6)return;if(radioPool().length<2)return;const next=radioPick();if(!next||next.path===radioCurrent?.path)return;const n=radioNextUi=audioUi(next);n.volume=0;n.play().then(()=>{if(radioNextUi!==n||radioAudio!==a)return;const start=performance.now();radioFade=setInterval(()=>{if(radioNextUi!==n||radioAudio!==a)return;const f=Math.min(1,(performance.now()-start)/3000);a.volume=radioVol()*(1-f);n.volume=radioVol()*f;if(f>=1)promoteRadio(a,n,next)},80)}).catch(()=>{if(radioNextUi===n)cancelRadioFade(true);else if(radioAudio===n){radioStatus='Tap to start music';radioUI()}})}
function rememberRadioPack(){if(radioCurrent){pastPanel.push(radioCurrent.path);if(pastPanel.length>40)pastPanel.shift()}}
function advanceRadio(){rememberRadioPack();cancelRadioFade();const old=radioAudio;radioAudio=null;musicCtx=null;disposeRadio(old);const t=radioPick();if(!t){radioCurrent=null;radioStatus='No playable tracks. Install or scan local music.';radioUI();return}radioCurrent=t;const a=radioAudio=audioUi(t);a.ontimeupdate=radioTimeUpdate;radioStatus='';radioPlayCtl(a);musicCtx=mayRadio()?a:null;radioUI()}
stopMusic=function(){cancelRadioFade(true);radioAudio?.pause();musicCtx=null};
startMusic=function(){if(!mayRadio())return;if(!radioAudio){if(radioPool().length)advanceRadio();else radioUI()}else{if(!radioNextUi&&!radioFade)radioAudio.volume=radioVol();radioPlayCtl(radioAudio);musicCtx=radioAudio}};
for(let e of ['pointerdown','keydown'])document.addEventListener(e,()=>{radioUnlocked=true;startMusic()},{capture:true});
const speechStop=stopSpeech;stopSpeech=function(){speechStop();radioDucked=false;if(radioAudio&&!radioFade)radioAudio.volume=radioVol()};const speechSay=say;say=function(...args){speechSay(...args);radioDucked=true;if(radioAudio&&!radioFade)radioAudio.volume=radioVol()};
const radioBuiltIn8=radioTracks.slice();
function registerScannedRadio(files){
 const list=[...files],marker=list.find(f=>f.name.toLowerCase()==='atlas.html');if(!marker)return;
 const root=marker.webkitRelativePath.split('/').slice(0,-1).join('/')+'/';
 const arr=list.filter(f=>f.webkitRelativePath.startsWith(root+'Assets/Music/')&&/\.(ogg|opus|mp3|wav|m4a|flac|webm)$/i.test(f.name));
 const nextTracks=radioBuiltIn8.slice(),nextBlobs=new Map();
 try{for(const f of arr){const path=f.webkitRelativePath.slice(root.length);if(path.includes('..')||nextBlobs.has(path))continue;const url=URL.createObjectURL(f);nextBlobs.set(path,url);if(!nextTracks.some(t=>t.path===path))nextTracks.push({path,title:f.name.replace(/\.[^.]+$/,''),artist:'Local collection',station:/\/lo-fi\//i.test(path)?'lofi':'space'})}}catch(e){for(const u of nextBlobs.values())URL.revokeObjectURL(u);throw e}
 // A root scan is a new snapshot of scanned music; built-in tracks remain available via their local paths.
 const activePath=radioCurrent?.path,wasFailed=radioFailed.size>0;cancelRadioFade(true);
 const liveSource=radioAudio&&radioSource8.get(radioAudio);for(const u of radioBlobs.values()){if(u===liveSource)radioRetired8.add(u);else URL.revokeObjectURL(u)}
 radioBlobs=nextBlobs;radioTracks=nextTracks;radioFailed.clear();
 const valid=new Set(radioPool().map(t=>t.path));radioBag=radioBag.filter(p=>valid.has(p));
 if(wasFailed)radioBag=[];
 if(activePath&&!nextTracks.some(t=>t.path===activePath)){advanceRadio()}else radioUI();startMusic();
}

const settingsUi=settingsHTML;settingsHTML=function(){return settingsUi().replace('</details><details class="settingGroup"><summary>Learning',`<div class="radioUi"><h3>Cosmic Radio</h3><p id="radioNow">${esc(radioCurrent?radioCurrent.title:radioPool().length?radioPool().length+' local tracks':'No music installed. Add the Cosmic Radio pack or scan local tracks.')}</p><small id="radioArtist">${esc(radioCurrent?.artist||'Local offline library')}</small><label>Station <select id="radioStation"><option value="all" ${state.prefs.radioStation==='all'?'selected':''}>Cosmic Mix</option><option value="space" ${state.prefs.radioStation==='space'?'selected':''}>Deep Space</option><option value="lofi" ${state.prefs.radioStation==='lofi'?'selected':''}>Lo-fi Orbit</option></select></label><div class="row radioActions"><button id="radioPlay" title="Play / pause" aria-label="${state.prefs.ambientPaused?'Play music':'Pause music'}">${platformIcon(state.prefs.ambientPaused?'play':'pause')}</button><button id="radioSkip" title="Next track" aria-label="Next track">${platformIcon('skip')}</button></div><small>Offline library · One-time Space (Orchestral) introduction · shuffled station</small><p><a href="Assets/Music/Music_Credits.txt" target="_blank">Music credits & installation</a></p></div></details><details class="settingGroup"><summary>Learning`)};
document.addEventListener('change',e=>{if(e.target.id==='radioStation'){selectRadioStation(e.target.value);save()}if(e.target.dataset.pref==='volume'&&radioAudio)radioAudio.volume=radioVol()});document.addEventListener('click',e=>{if(e.target.closest('#radioSkip')){radioUnlocked=true;advanceRadio()}if(e.target.closest('#radioPlay')){state.prefs.ambientPaused=!state.prefs.ambientPaused;save();state.prefs.ambientPaused?stopMusic():startMusic();let box=document.querySelector('[data-pref="ambientPaused"]');if(box)box.checked=state.prefs.ambientPaused;radioUI()}});


function radioStateUi(){return {paused:!!state.prefs.ambientPaused,volume:state.prefs.volume,track:radioCurrent?.title||'',status:radioStatus||''}}
function syncQuickRadio(){const data=radioStateUi();window.AtlasQuickRadio?.sync(data);if(active)$('expedition').contentWindow.postMessage({atlasMsg:'radioState',radioState:data},'*');}
function radioAction(action,volume,commit=true){
 if(action==='status'){syncQuickRadio();return;}
 if(action==='volume'){if(!Number.isFinite(volume))return;state.prefs.volume=Math.round(Math.max(0,Math.min(100,volume)));if(radioAudio&&!radioFade)radioAudio.volume=radioVol();if(commit)save();}
 else if(action==='next'){radioUnlocked=true;advanceRadio();}
 else if(action==='play'||action==='pause'){state.prefs.ambientPaused=action==='pause';radioUnlocked=true;state.prefs.ambientPaused?stopMusic():startMusic();save();applyPrefs();}
 else return;
 document.querySelectorAll('[data-pref="ambientPaused"]').forEach(el=>el.checked=state.prefs.ambientPaused);document.querySelectorAll('[data-pref="volume"]').forEach(el=>{el.value=state.prefs.volume;if(el.nextElementSibling)el.nextElementSibling.textContent=state.prefs.volume+'%'});radioUI();
}
function mountHostRadio(container){return AtlasQuickRadio.mount(container,radioAction,radioStateUi());}
const hostRadioFloat=document.createElement('div');hostRadioFloat.id='hostRadioFloat';document.body.append(hostRadioFloat);mountHostRadio(hostRadioFloat);
const hostTop=document.querySelector('.top');if(hostTop){const audio=document.createElement('div');audio.className='hostTopAudio';hostTop.append(audio);mountHostRadio(audio)}
// A navigation or full modal transition must never leave an orphaned top-layer popup.
const radioRender=render;render=function(){AtlasQuickRadio.close();return radioRender()};
const radioLaunch=launch;launch=function(...args){AtlasQuickRadio.close();return radioLaunch(...args)};
const radioModal=modalShell;modalShell=function(...args){AtlasQuickRadio.close();return radioModal(...args)};

function selectRadioStation(station){if(!['all','space','lofi'].includes(station)||station===state.prefs.radioStation)return false;state.prefs.radioStation=station;radioIntroPending=false;radioBag=[];advanceRadio();return true}

// Resume on browser return, including when focus is inside an expedition frame.
window.addEventListener('pageshow',ambientUi);window.addEventListener('focus',ambientUi);
