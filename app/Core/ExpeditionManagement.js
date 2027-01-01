/* 3.3 - progression, solar system management, guided tour and review deck. */
let removedCards=new Set(profileRemoved4),availableDeck=new Map(catalog.map(b=>[b.id,b]));
function filterCatalog(){catalog=[...availableDeck.values()].filter(b=>!removedCards.has(b.systemId));profileRemoved4=[...removedCards];if(selectedSystem!=='all'&&!knowledgeBooks9().some(b=>b.systemId===selectedSystem))selectedSystem='all'}
filterCatalog();
archiveReady9=true;
try{validateArchive9(earnedArchive9,snapshots)}catch(e){archiveReady9=false;tell('Saved knowledge archive could not be read. Export a backup before making changes.');}
// scanRegistry5 owns atomic registry publication; no post-scan catalogue merge.
// Validate the complete import envelope before any snapshot or preference is written.
// Older HTML attributes lost their case and produced null list entries.
function repairDeckLists(prefs){
 if(!prefs||typeof prefs!=='object')return;
 for(const k of ['deckBooksList','deckExcludedList']){
  const a=prefs[k];
  if(!Array.isArray(a)||!a.includes(null))continue;
  const valid=a.filter(x=>x!==null);
  if(k==='deckBooksList'&&!valid.length)delete prefs[k];
  else prefs[k]=valid;
 }
}
repairDeckLists(state.prefs);
function migrateLegacyDrCosmos442(profile) {
 if (!profile || typeof profile !== 'object') return {changed: false, profile};
 const OLD_GAME = 'ANAT101:biodefence', NEW_GAME = 'ANAT101:dr-cosmos';
 const OLD_PATCH = 'ANAT101-clearUi-biodefence', NEW_PATCH = 'ANAT101-clearUi-dr-cosmos';
 let changed = false;

 if (profile.arcadeScores && typeof profile.arcadeScores === 'object' && Object.hasOwn(profile.arcadeScores, OLD_GAME)) {
  const oldVal = profile.arcadeScores[OLD_GAME];
  if (Number.isFinite(oldVal) && oldVal >= 0) {
   const curVal = Number.isFinite(profile.arcadeScores[NEW_GAME]) ? profile.arcadeScores[NEW_GAME] : 0;
   profile.arcadeScores[NEW_GAME] = Math.max(curVal, oldVal);
  }
  delete profile.arcadeScores[OLD_GAME];
  changed = true;
 }

 if (profile.snapshots && typeof profile.snapshots === 'object') {
  for (const snap of Object.values(profile.snapshots)) {
   if (snap && snap.arcadeScores && typeof snap.arcadeScores === 'object' && Object.hasOwn(snap.arcadeScores, OLD_GAME)) {
    const oldVal = snap.arcadeScores[OLD_GAME];
    if (Number.isFinite(oldVal) && oldVal >= 0) {
     const curVal = Number.isFinite(snap.arcadeScores[NEW_GAME]) ? snap.arcadeScores[NEW_GAME] : 0;
     snap.arcadeScores[NEW_GAME] = Math.max(curVal, oldVal);
    }
    delete snap.arcadeScores[OLD_GAME];
    changed = true;
   }
  }
 }

 if (Array.isArray(profile.records)) {
  for (let i = 0; i < profile.records.length; i++) {
   const r = profile.records[i];
   if (r && r.game === OLD_GAME) {
    profile.records[i] = {...r, game: NEW_GAME};
    changed = true;
   }
  }
 }

 if (profile.prefs && typeof profile.prefs === 'object') {
  if (Array.isArray(profile.prefs.earnedPatches) && profile.prefs.earnedPatches.includes(OLD_PATCH)) {
   const next = [];
   const seen = new Set();
   for (const pid of profile.prefs.earnedPatches) {
    const mapped = pid === OLD_PATCH ? NEW_PATCH : pid;
    if (!seen.has(mapped)) { seen.add(mapped); next.push(mapped); }
   }
   profile.prefs.earnedPatches = next;
   changed = true;
  }
  if (profile.prefs.patchEvents && typeof profile.prefs.patchEvents === 'object' && Object.hasOwn(profile.prefs.patchEvents, OLD_PATCH)) {
   const oldEv = profile.prefs.patchEvents[OLD_PATCH];
   const curEv = profile.prefs.patchEvents[NEW_PATCH];
   if (!curEv) profile.prefs.patchEvents[NEW_PATCH] = oldEv;
   else if (oldEv && Number.isFinite(oldEv.at) && (!Number.isFinite(curEv.at) || oldEv.at < curEv.at)) {
    profile.prefs.patchEvents[NEW_PATCH] = {...curEv, at: oldEv.at};
   }
   delete profile.prefs.patchEvents[OLD_PATCH];
   changed = true;
  }
  if (profile.prefs.patchDefinitions && typeof profile.prefs.patchDefinitions === 'object' && Object.hasOwn(profile.prefs.patchDefinitions, OLD_PATCH)) {
   delete profile.prefs.patchDefinitions[OLD_PATCH];
   changed = true;
  }
  if (profile.prefs.replayHistory && typeof profile.prefs.replayHistory === 'object') {
   for (const key of Object.keys(profile.prefs.replayHistory)) {
    const m = /^x\|ANAT101:biodefence\|(base|hard)$/.exec(key);
    if (!m) continue;
    const targetKey = 'x|' + NEW_GAME + '|' + m[1];
    const oldArr = Array.isArray(profile.prefs.replayHistory[key]) ? profile.prefs.replayHistory[key] : [];
    const curArr = Array.isArray(profile.prefs.replayHistory[targetKey]) ? profile.prefs.replayHistory[targetKey] : [];
    profile.prefs.replayHistory[targetKey] = [...new Set([...curArr, ...oldArr])];
    delete profile.prefs.replayHistory[key];
    changed = true;
   }
  }
 }
 return {changed, profile};
}
(function runStartupDrCosmosMigration442() {
 try {
  const before = JSON.parse(JSON.stringify(profileData4()));
  const staged = JSON.parse(JSON.stringify(before));
  const res = migrateLegacyDrCosmos442(staged);
  if (!res.changed) return;
  snapshots = staged.snapshots;
  state.prefs = staged.prefs;
  state.arcadeScores = staged.arcadeScores;
  records = staged.records;
  if (!save()) {
   snapshots = before.snapshots;
   state.prefs = before.prefs;
   state.arcadeScores = before.arcadeScores;
   records = before.records;
  }
 } catch (err) {
  console.warn('Startup Dr Cosmos migration skipped', err);
 }
})();

function validateBackup(o){
 const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x), strings=x=>Array.isArray(x)&&x.every(v=>typeof v==='string'), numeric=x=>Number.isFinite(x), own=(x,k)=>Object.hasOwn(x,k);
 const fail=k=>{throw Error('Backup not imported: invalid '+k+'. Existing data has been kept.')};
 const map=(x,k,test)=>{if(!object(x)||Object.entries(x).some(([id,v])=>['__proto__','constructor','prototype'].includes(id)||!test(v,id)))fail(k)};
 function snapshot(x){if(!object(x)||typeof x.id!=='string'||!x.id||['__proto__','constructor','prototype'].includes(x.id)||!strings(x.ids)||!numeric(x.updatedAt))return false;
  for(const k of ['seen','missed','midpoints'])if(own(x,k)&&x[k]!=null&&!Array.isArray(x[k]))return false;
  if(own(x,'seen')&&x.seen!=null&&!strings(x.seen))return false;
  for(const k of ['seconds','studySeconds'])if(own(x,k)&&x[k]!=null&&(!numeric(x[k])||x[k]<0))return false;
  for(const k of ['notes','diagnostics','arcadeScores','attempts','diag'])if(own(x,k)&&x[k]!=null&&!object(x[k]))return false;
  if(x.notes&&Object.values(x.notes).some(v=>typeof v!=='string'))return false;
  return true;
 }
 if(!object(o)||typeof o.format!=='string')fail('file format');
 if(o.format==='atlas-cosmosis-v2-backup'||o.format==='atlas-cosmosis-root-backup-v1'){
  if(!['snapshots','prefs','bookmarks','arcadeScores','records','reviews','log','layouts','last','removedSystems'].some(k=>own(o,k)))fail('empty profile');
  if(own(o,'snapshots'))map(o.snapshots,'expedition snapshots',(v,id)=>snapshot(v)&&v.id===id);if(own(o,'earnedArchive9'))validateArchive9(o.earnedArchive9,o.snapshots||{});
  if(own(o,'prefs')){if(!object(o.prefs))fail('preferences');if(own(o.prefs,'replayHistory')&&!object(o.prefs.replayHistory))fail('replay history');for(const [k,v] of Object.entries(defaults))if(own(o.prefs,k)&&(typeof o.prefs[k]!==typeof v||(typeof v==='number'&&!numeric(o.prefs[k]))))fail('preference '+k);
   for(const k of ['earnedPatches','deckExcludedList','deckBooksList'])if(own(o.prefs,k)&&o.prefs[k]!=null&&!strings(o.prefs[k]))fail('preference '+k);
   for(const k of ['activitySeconds','reviewPanel','arcadeWarnBanner','gameWarnBanner'])if(own(o.prefs,k)&&o.prefs[k]!=null&&!object(o.prefs[k]))fail('preference '+k);
  }
  if(own(o,'bookmarks')&&(!Array.isArray(o.bookmarks)||o.bookmarks.some(v=>typeof v!=='string'&&!object(v))))fail('bookmarks');
  if(own(o,'arcadeScores'))map(o.arcadeScores,'Arcade scores',v=>numeric(v)&&v>=0);
  if(own(o,'records')&&(!Array.isArray(o.records)||o.records.some(v=>!object(v)||typeof v.id!=='string'||!numeric(v.time)||!numeric(v.correct)||!numeric(v.total))))fail('review records');
  if(own(o,'reviews'))map(o.reviews,'reviews',v=>object(v)&&numeric(v.correct)&&numeric(v.total));
  if(own(o,'log')&&(!Array.isArray(o.log)||o.log.some(v=>!object(v)||typeof v.id!=='string'||!numeric(v.time))))fail('activity log');
  if(own(o,'layouts'))map(o.layouts,'constellation layouts',v=>object(v)&&Object.values(v).every(a=>object(a)&&numeric(a.x)&&numeric(a.y)&&numeric(a.z)));
  if(own(o,'removedSystems')&&!strings(o.removedSystems))fail('removed solar systems');
  if(own(o,'last')&&o.last!==null&&(!object(o.last)||typeof o.last.id!=='string'))fail('resume location');
 }else if(o.format.startsWith('atlas-cosmosis-progress')){if(!snapshot(o))fail('expedition progress')}
 else if(o.format==='atlas-cosmosis-knowledge-export'){if(!object(o.course)||typeof o.course.id!=='string'||!Array.isArray(o.fragments)||o.fragments.some(v=>!object(v)||typeof(v.localPageId||v.id)!=='string'))fail('knowledge export')}
 else fail('file format');
}
let importingNotice=false;const restoreBeforeAction=restoreFile;
restoreFile=function(o){
 if(o?.prefs){o={...o,prefs:{...o.prefs}};repairDeckLists(o.prefs)}validateBackup(o);
 const stagedBackup=JSON.parse(JSON.stringify(o));
 migrateLegacyDrCosmos442(stagedBackup);
 o=stagedBackup;
 const before=JSON.parse(JSON.stringify(profileData4())),oldSuppression=suppressAwards,oldCatalog=catalog,oldRemoved=removedCards,oldArchiveDirty=archiveDirty9;
 importingNotice=true;suppressAwards=true;profileBatch4=true;
 try{
  restoreBeforeAction(o);
  migrateLegacyDrCosmos442({snapshots,prefs:state.prefs,arcadeScores:state.arcadeScores,records});
  if(o.earnedArchive9){const merged={...earnedArchive9};for(const [id,b] of Object.entries(o.earnedArchive9)){if(availableDeck.has(id))continue;const old=merged[id],preferOld=!!old&&(before.snapshots[id]?.updatedAt||0)>(o.snapshots[id]?.updatedAt||0),incoming=new Map(b.pages.map(p=>[p.id,p]));for(const p of old?.pages||[])if(preferOld||!incoming.has(p.id))incoming.set(p.id,p);const ids=new Set(snapshots[id]?.ids||[]);const ps=[...incoming.values()].filter(p=>ids.has(p.id)||ids.has(b.systemId+':'+p.id));if(ps.length){const full={...b,planets:[...new Map([...(old?.planets||[]),...b.planets].map(p=>[p.id,p])).values()],sources:{...old?.sources,...b.sources},bank:[...new Map([...(old?.bank||[]),...b.bank].map(q=>[JSON.stringify([q.pageId,q.term,q.meaning]),q])).values()]};merged[id]=archiveProjection9(full,ps)}}earnedArchive9=merged;archiveDirty9=true;}
  if(Array.isArray(o.removedSystems)){removedCards=new Set(o.removedSystems);profileRemoved4=[...removedCards];catalog=[...availableDeck.values()].filter(b=>!removedCards.has(b.systemId))}
  if(o.last&&availableDeck.has(o.last.id))last=o.last;
  checkPatches();profileBatch4=false;
  if(!save())throw Error('Backup not imported: browser storage could not commit. Existing data has been kept.');
 }catch(err){
  earnedArchive9=before.earnedArchive9;archiveDirty9=oldArchiveDirty;snapshots=before.snapshots;bookmarks=before.bookmarks;state.prefs=before.prefs;state.arcadeScores=before.arcadeScores;records=before.records;reviews=before.reviews;last=before.last;log=before.log;layouts=before.layouts;profileRemoved4=before.removedSystems;removedCards=oldRemoved;catalog=oldCatalog;throw err;
 }finally{profileBatch4=false;importingNotice=false;suppressAwards=oldSuppression}
 if(selectedSystem!=='all'&&!knowledgeBooks9().some(b=>b.systemId===selectedSystem))selectedSystem='all';applyPrefs();render();tell('Backup imported. Newer expedition snapshots retained.');checkPatches();
};
const acceptResetFlow=accept;accept=function(s){let old=snapshots[s?.id];if(!importingNotice&&old?.atlasResetEpoch&&(s?.atlasResetEpoch||0)<old.atlasResetEpoch)return false;if(importingNotice&&old?.atlasResetEpoch&&s?.id)s={...s,updatedAt:Math.max(Date.now(),old.updatedAt||0),atlasResetEpoch:old.atlasResetEpoch};return acceptResetFlow(s)};
function exportBackupSnapshot(){syncArchive9();exportData('Atlas-Cosmosis-backup.json',{format:'atlas-cosmosis-root-backup-v1',snapshots,earnedArchive9,bookmarks,prefs:state.prefs,arcadeScores:state.arcadeScores,records,reviews,log,layouts,last,removedSystems:[...removedCards]})}
function profileSaveRecoveryMessage(action){
 const reason=profileStore4.lastReason;
 if(reason==='conflict')return action+' failed. Atlas Cosmosis was updated in another window. Close other Atlas windows and reopen this one before retrying.';
 if(reason==='blocked')return action+' failed. Atlas Cosmosis could not read the saved profile. Export a backup before troubleshooting storage.';
 return action+' failed. Browser storage may be full or unavailable. Check storage and permissions, then retry.';
}
function resetDialog(ids,keepNotes=false,all=false,factory=false,staged=false){
 if(active){tell('Return to Atlas Cosmosis before resetting.');return}
 if(all)ids=[...new Set([...ids,...Object.keys(snapshots),...Object.keys(earnedArchive9)])];const before=JSON.parse(JSON.stringify(profileData4())),oldRemoved=new Set(removedCards),oldCatalog=catalog,oldArchiveDirty=archiveDirty9,oldQueue=patchQueue,oldMotion=document.documentElement.dataset.motionMode;patchQueue=[];let now=Date.now(),set=new Set(ids),matches=k=>typeof k==='string'&&ids.some(id=>k===id||k.startsWith(id+'|'));
 for(const id of ids){let b=availableDeck.get(id),notes=keepNotes?(snapshots[id]?.notes||{}):{};snapshots[id]={format:'atlas-cosmosis-progress-v2',id,ids:[],seen:[],notes,missed:[],last:0,page:null,seconds:0,diagnostics:{},midpoints:[],landed:null,updatedAt:now,atlasResetEpoch:now};}
 log=log.filter(x=>!set.has(x.id));records=records.filter(x=>!matches(x.key));reviews=Object.fromEntries(Object.entries(reviews).filter(([k])=>!matches(k)));bookmarks=bookmarks.filter(x=>!matches(typeof x==='string'?x:x.key||x.id));if(all)layouts={};else for(const k of Object.keys(layouts))if(ids.some(id=>k.endsWith('|'+id)))delete layouts[k];
 if(last&&set.has(last.id))last=null;
 if(all){records=[];reviews={};bookmarks=[];log=[];state.arcadeScores={};for(const k of ['replayHistory','earnedPatches','activitySeconds','firstDay','reviewPanel','deckExcludedList','deckBooksList','deckModeToggle','arcadeWarnBanner','gameWarnBanner'])delete state.prefs[k];state.prefs.firstDay=now;patchQueue=[];document.querySelectorAll('.awardBadge').forEach(x=>x.remove());celebrating=false}
 else {state.prefs.replayHistory=Object.fromEntries(Object.entries(AtlasReplay.cleanHistory(state.prefs.replayHistory)).filter(([scope])=>!ids.some(id=>{
   const book=availableDeck.get(id),system=book?.systemId||id.split(':')[0],edition=(book?.edition||id.split(':')[1])==='hardmode'?'hard':'base',parts=scope.split('|');
   return (parts[0]==='x'&&parts[1]?.startsWith(system+':')&&parts[2]===edition)||
     (parts[0]==='u'&&[id,system,'all'].includes(parts[2]));
 })));let unlocked=new Set(renderAchievementCard().filter(a=>a.ok).map(a=>a.id));state.prefs.earnedPatches=(state.prefs.earnedPatches||[]).filter(k=>unlocked.has(k));state.prefs.reviewPanel=Object.fromEntries(Object.entries(state.prefs.reviewPanel||{}).filter(([k])=>!matches(k)));state.prefs.deckExcludedList=(state.prefs.deckExcludedList||[]).filter(k=>!matches(k));for(const k of Object.keys(state.arcadeScores))if(ids.some(id=>k===id||k.startsWith(id+'|')))delete state.arcadeScores[k]}
 if(factory){state.prefs={...defaults,firstDay:now,radioStation:'all'};document.documentElement.dataset.motionMode='full';removedCards.clear();filterCatalog()}
 const restoreBefore=()=>{
  ({earnedArchive9,snapshots,bookmarks,records,reviews,last,log,layouts}=before);
  state.prefs=before.prefs;
  state.arcadeScores=before.arcadeScores;
  profileRemoved4=before.removedSystems;
  removedCards=oldRemoved;
  catalog=oldCatalog;
  archiveDirty9=oldArchiveDirty;
  patchQueue=oldQueue;
  if(factory){
   if(oldMotion===undefined)delete document.documentElement.dataset.motionMode;
   else document.documentElement.dataset.motionMode=oldMotion;
   applyPrefs();
  }
 };
 if(!save()){
  const message=profileSaveRecoveryMessage(staged?'Removal and reset':'Reset');
  restoreBefore();
  tell(message+' Existing data has been kept.');
  return false;
 }
 const clearLegacyProgress=()=>{
  for(const id of ids){
   const book=availableDeck.get(id);
   try{
    if(book?.saveKey)localStorage.removeItem(book.saveKey);
    localStorage.removeItem('atlas-cosmosis-central:'+id);
   }catch{}
  }
 };
 if(staged)return {
  rollback(){restoreBefore();return save()},
  finish:clearLegacyProgress
 };
 clearLegacyProgress();
 if(factory){applyPrefs();stopMusic();radioBag=[];disposeRadio(radioAudio);radioAudio=null;radioCurrent=null;radioIntroPending=true;radioUnlocked=false;immersiveDismissed=false;immersiveFailure="";syncImmersiveExperience()}closeModal();view='hub';render();tell(factory?'Factory reset complete.':'Progress reset complete.');if(factory)offerTour();return true;
}
function openResetFlow(kind,id){if(active){tell('Return to Atlas Cosmosis before managing progress.');return}
 const fromSettings=document.querySelector('.prefsPanel');
 if(fromSettings){
   const activePane=fromSettings.querySelector('[data-pane]:not([hidden])')?.dataset.pane||'6';
   const savedScroll=$('modalbody')?.scrollTop||0;
   const triggerSel=kind==='factory'?'[data-reset="factory"]':kind==='all'?'[data-reset="all"]':'[data-cat="'+activePane+'"]';
   window.__atlasModalReturn91=()=>settingsModal(activePane,savedScroll,triggerSel);
 }
 const all=kind==='all'||kind==='factory',factory=kind==='factory',remove=kind==='remove',ids=all?[...availableDeck.keys()]:remove?[...availableDeck.values()].filter(b=>b.systemId===id).map(b=>b.id):[id];
 modalShell(remove?'Remove solar system':factory?'Factory reset':'Reset progression',`<p>${remove?'Remove this solar system from your catalogue and Arcade. Its files will remain on your device. You can restore it later.':factory?'Clear all learning progress, notes, settings and tour history.':'Clear learning progress for '+(all?'all solar systems.':'this edition.')}</p><button class="textAction" id="exportBackupSnapshot">⇩ Export backup first</button>${remove?'<label class="row"><input type="checkbox" id="purgeActionBtn"> Also delete this system’s progress and notes</label>':!factory?'<label class="row"><input type="checkbox" id="keepNotesToggle"> Retain existing notes</label>':''}<label class="confirmReset"><input id="confirmDialog" type="checkbox"> I understand that deleted data cannot be recovered without a backup.</label><div class="row resetActions"><button id="cancelFlowBtn" data-ac-role="compact">Cancel</button><button id="confirmActionBtn" disabled class="dangerTone" data-ac-role="${factory?'danger-solid':remove?'danger':'danger-solid'}">${remove?'Remove system':'Reset data'}</button></div>`);
 $('exportBackupSnapshot').onclick=exportBackupSnapshot;$('cancelFlowBtn').onclick=closeModal;$('confirmDialog').onchange=()=>{$('confirmActionBtn').disabled=!$('confirmDialog').checked};$('confirmActionBtn').onclick=()=>{window.__atlasModalReturn91=null;if(remove){let purge=$('purgeActionBtn').checked;if(purge&&!resetDialog(ids,false))return;removedCards.add(id);filterCatalog();save();closeModal();view='home';render();tell('Solar system removed. Restore it in Settings.')}else resetDialog(ids,!!$('keepNotesToggle')?.checked,all,factory)};
}
function actionRow(label,attrs,icon='›',danger=false){return `<button class="compactActionBtn${danger?' dangerActionBtn':''}" ${attrs}><span aria-hidden="true">${icon}</span><span>${label}</span><span aria-hidden="true">${platformIcon('chevron')}</span></button>`}
// Step 6: visibility is non-destructive; keep controls and focus mounted.
function visibilityIcon6(show){return `<svg class="platformIcon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0"/>${show?'':'<path d="M3 3 21 21"/>'}</svg>`}
function refreshVisibility6(){const panel=$('management6');if(!panel)return;const buttons=[...panel.querySelectorAll('[data-visibility6]')];let count=0;for(const button of buttons){const show=!removedCards.has(button.dataset.visibility6);count+=+show;button.innerHTML=visibilityIcon6(show);button.setAttribute('aria-pressed',String(show));button.title=show?'Hide expedition':'Show expedition';button.closest('.systemManage3').querySelector('.visibilityState6').textContent=(show?'Visible':'Hidden')+' · '+(button.dataset.archived9==='true'?'Archived':'Installed')}$('visibilityCount6').textContent=`${count} of ${buttons.length} visible`;$('showAll6').disabled=count===buttons.length;$('hideAll6').disabled=count===0;}
function changeVisibility6(ids,show){if(active)return;const before=new Set(removedCards),oldCatalog=catalog,oldSelection=selectedSystem,oldProfile=profileRemoved4;for(const id of ids){if(![...availableDeck.values(),...archivedBooks9(true)].some(b=>b.systemId===id))continue;if(show)removedCards.delete(id);else removedCards.add(id)}if(before.size===removedCards.size&&[...before].every(id=>removedCards.has(id)))return;filterCatalog();if(!save()){removedCards=before;catalog=oldCatalog;selectedSystem=oldSelection;profileRemoved4=oldProfile;return}render();refreshVisibility6()}
function openCourseManager(){if(active){tell('Return to Atlas Cosmosis before managing solar systems.');return}let groups=new Map();for(const b of [...availableDeck.values(),...archivedBooks9(true)]){if(!groups.has(b.systemId))groups.set(b.systemId,[]);groups.get(b.systemId).push(b)}
 modalShell('Manage expeditions',`<div class="managementAction" id="management6"><div class="visibilityToolbar6"><small id="visibilityCount6" role="status"></small><div class="visibilityActions6"><button id="showAll6">Show all</button><button id="hideAll6">Hide all</button></div></div>${[...groups].map(([id,bs])=>`<section class="systemManage3"><div class="row spread"><div><strong>${esc(bs[0].systemName)}</strong><small>${esc(id)} · <span class="visibilityState6"></span></small></div><button class="iconActionBtn visibilityToggle6" data-visibility6="${esc(id)}" data-archived9="${bs.every(b=>b.archived9)}" aria-label="Visibility of ${esc(bs[0].systemName)}"></button></div>${bs.map(b=>`<div class="editionManage3"><span>${esc((b.editionLabel||b.edition)+(b.archived9?' · Archived':''))}</span><small>${earned(b).length}/${b.total} fragments</small><button class="iconActionBtn" data-reset="${esc(b.id)}" title="Reset edition" aria-label="Reset ${esc(b.editionLabel||b.edition)}">↻</button></div>`).join('')}</section>`).join('')}<p class="muted">Hiding an expedition keeps its files, notes and progress. To uninstall local files, close Atlas Cosmosis, move or delete its folder in Expeditions, then reopen Atlas Cosmosis and use Discover solar systems to rescan the Atlas Cosmosis folder. Earned core knowledge remains under Archived, and you can show or hide it here. Export a backup first.</p><button class="compactActionBtn" id="manageBack3">← Back to settings</button></div>`);$('manageBack3').onclick=()=>modalShell('Settings',settingsHTML());for(const b of $('management6').querySelectorAll('[data-visibility6]'))b.onclick=()=>changeVisibility6([b.dataset.visibility6],removedCards.has(b.dataset.visibility6));$('showAll6').onclick=()=>changeVisibility6([...groups.keys()],true);$('hideAll6').onclick=()=>changeVisibility6([...groups.keys()],false);refreshVisibility6()
}
const settingsBeforeAction=settingsHTML;
settingsHTML=function(){
 const t=document.createElement('template');t.innerHTML=settingsBeforeAction();const root=t.content;
 const groups=[...root.querySelectorAll('details.settingGroup')],group=name=>groups.find(d=>d.querySelector(':scope > summary')?.textContent.trim()===name);
 const sync=group('Synchronisation'),data=group('Data and backups'),live=group('Live connection');live?.remove();sync?.remove();
 const quick=document.createElement('div');quick.className='quickSettings';quick.innerHTML=`<section class="immersiveSettings" aria-label="Immersive experience"><div><strong>Immersive experience</strong><p class="muted">Recommended for distraction-free exploration, cinematic travel and interactive learning.</p></div><button class="immersiveAction${document.fullscreenElement?'':' primary'}" id="fullToggle" aria-pressed="${!!document.fullscreenElement}">${immersiveLabel()}</button><small id="immersiveSettingsStatus" role="status"></small></section><div class="audioQuick"><button data-audio="music" aria-pressed="${state.prefs.ambientPaused}" title="Toggle music">${audioShortcutLabel('music',state.prefs.ambientPaused)}</button><button data-audio="fx" aria-pressed="${!state.prefs.fxVolume}" title="Toggle sound effects">${audioShortcutLabel('fx',!state.prefs.fxVolume)}</button><button data-audio="voice" aria-pressed="${!state.prefs.narrationVolume}" title="Toggle narration">${audioShortcutLabel('voice',!state.prefs.narrationVolume)}</button></div>`;
 const intro=root.firstElementChild;intro.classList.add('settingsIntro');intro.querySelector('div').innerHTML='<strong>Your universe, your way.</strong><p class="muted">Personalise your Atlas Cosmosis experience. Compatible expeditions share preferences.</p>';intro.after(quick);quick.querySelector('#fullToggle').disabled=!fullscreenSupported()&&!document.fullscreenElement;quick.querySelector('#immersiveSettingsStatus').textContent=!fullscreenSupported()&&!document.fullscreenElement?'Fullscreen is unavailable in this browser.':immersiveFailure;
 const section=(title,body)=>`<div class="settingsSection"><h3>${title}</h3>${body}</div>`;
 if(data){data.innerHTML='<summary>Data &amp; storage</summary>'+section('Backup &amp; restore',actionRow('Export backup','data-backup3',platformIcon('download'))+actionRow('Restore backup','data-action="restore"',platformIcon('upload')))+section('Solar systems',actionRow('Discover solar systems','data-action="scan"',platformIcon('orbit'))+actionRow('Manage solar systems','data-openCourseManager',platformIcon('layers')));if(sync)data.append(sync);data.insertAdjacentHTML('beforeend',section('Reset options',actionRow('Restore default preferences','data-action="defaults"',platformIcon('settings'))+actionRow('Reset all progression','data-reset="all"',platformIcon('reset'),true)+actionRow('Factory reset','data-reset="factory"',platformIcon('warning'),true)));}
 if(data&&active){data.innerHTML='<summary>Data &amp; storage</summary>'+section('Backup',actionRow('Export backup','data-backup3',platformIcon('download')))+'<p class="muted">Return to Atlas Cosmosis to manage expeditions, restore backups or reset progress.</p>';}
 const symbols={'Appearance':'palette','Navigation':'compass','Sound':'headphones','Learning':'book','Accessibility':'access','Data & storage':'database','Synchronisation':'sync','Help & guided tour':'help'};
 root.querySelectorAll('details.settingGroup > summary').forEach(el=>{const name=el.textContent.trim();if(symbols[name])el.innerHTML=platformIcon(symbols[name])+`<span>${esc(name)}</span>`+platformIcon('chevron')});
 const wrapper=document.createElement('div');wrapper.className='settingsPanel';wrapper.append(root);return wrapper.outerHTML;
};
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;if(b.hasAttribute('data-backup3'))exportBackupSnapshot();if(b.hasAttribute('data-openCourseManager'))openCourseManager();if(b.dataset.reset)openResetFlow(['all','factory'].includes(b.dataset.reset)?b.dataset.reset:'edition',b.dataset.reset);if(b.dataset.remove)openResetFlow('remove',b.dataset.remove);if(b.dataset.restore){removedCards.delete(b.dataset.restore);filterCatalog();save();openCourseManager();tell('Solar system restored.')}if(b.hasAttribute('data-studyDeck'))deckManager()});
/* Non-modal guide. Let users inspect the live screen, no opaque overlay. */
let guidedTourPanel=null;
function endGuide(){guidedTourPanel?.remove();guidedTourPanel=null;document.querySelectorAll('.guidedTourTarget').forEach(x=>x.classList.remove('guidedTourTarget'));state.prefs.tourSeen=true;save();if(!active){view=tourPrev;render()}}
guidedTour=function(i=0){if(i>=explorerGuide.length)return endGuide();if(active){tell('Return to Atlas Cosmosis to replay the orientation.');return}tourStep=i;if(!$('modal').hidden)closeModal();guidedTourPanel?.remove();document.querySelectorAll('.guidedTourTarget').forEach(x=>x.classList.remove('guidedTourTarget'));let [title,body,target]=explorerGuide[i];view=target;render();window.scrollTo(0,0);let selectors=['.hubOrbit','.sys','.sysbody','.graphwrap,.graphControls','.cabinetGrid','.heat','.sectionlinks,.repoTabs','.settingGroup'];let el=document.querySelector(selectors[i]);if(i===2){let d=document.querySelector('.sys');if(d)d.open=true;el=d?.querySelector('.sysbody')}el?.classList.add('guidedTourTarget');let panel=document.createElement('aside');panel.className='guidedTourPanel';panel.innerHTML=`<div class="row spread"><small>EXPLORER ORIENTATION · ${i+1}/${explorerGuide.length}</small><button id="guideSkipBtn" aria-label="Skip tour">×</button></div><div class="row">${img('happy','small')}<div><strong>${esc(title)}</strong><p>${esc(body)}</p></div></div><div class="row spread"><button id="guideBackBtn" ${i?'':'disabled'}>Back</button><button id="guideNextBtn" class="primary">${i+1===explorerGuide.length?'Finish':'Continue'}</button></div>`;document.body.append(panel);guidedTourPanel=panel;let rect=el?.getBoundingClientRect();if(rect&&rect.bottom>innerHeight*.65&&rect.top>innerHeight*.3)panel.classList.add('guidedTourTop');$('guideSkipBtn').onclick=endGuide;$('guideBackBtn').onclick=()=>guidedTour(i-1);$('guideNextBtn').onclick=()=>guidedTour(i+1)};
/* A per-term deck, independent of game scoring and fragment awards. */
const getCourseDeckKey=t=>t.pageId+'|'+normalize(t.term);
function allDeck(scoped=false){let oldSystem=selectedSystem,oldPool=poolMode,oldScope=gameScope;try{if(!knowledgeBooks9().length)return [];if(!scoped){selectedSystem='all';poolMode='all';return knowledgeBooks9().flatMap(b=>{gameScope={bookId:b.id,planet:null,revision:false};return validatedTerms()})}return validatedTerms()}finally{selectedSystem=oldSystem;poolMode=oldPool;gameScope=oldScope}}
function eligibleDeck(scoped=false){let choices=state.prefs.deckBooksList,selected=Array.isArray(choices)?new Set(choices):null,excluded=new Set(state.prefs.deckExcludedList||[]),mode=state.prefs.deckModeToggle||'auto';return allDeck(scoped).filter(t=>(scoped||!selected||selected.has(t.skill))&&!excluded.has(getCourseDeckKey(t))&&(mode!=='collected'||t.earned))}
function deckManager(){
 const scopedBook=sharedScope?.kind==='arcade'?catalog.find(b=>b.id===sharedScope.bookId):active;const books=scopedBook?[scopedBook]:knowledgeBooks9();const all=allDeck().filter(t=>!scopedBook||t.skill===scopedBook.id),groups=new Map();let chosen=scopedBook?[scopedBook.id]:(state.prefs.deckBooksList??knowledgeBooks9().map(b=>b.id)),limit=40;
 for(let b of books){if(!groups.has(b.systemId))groups.set(b.systemId,[]);groups.get(b.systemId).push(b)}
 modalShell('Fragment Recall · Review deck',`<div class="deckOverview3" id="deckStats3"></div><details class="deckSection3"><summary>${scopedBook?"Current expedition":"Solar systems &amp; editions"}</summary>${[...groups].map(([id,bs])=>`<div class="deckGroup3"><strong>${esc(id)} · ${esc(bs[0].systemName)}</strong>${bs.map(b=>`<label><input type="checkbox" data-deck-book-item="${esc(b.id)}" ${chosen.includes(b.id)?'checked':''} ${scopedBook?'disabled':''}> ${esc((b.editionLabel||b.edition)+archivedLabel9(b))}</label>`).join('')}</div>`).join('')}<label>Knowledge source <select id="deckModeToggle"><option value="auto">Collected first</option><option value="collected">Collected only</option><option value="all">All available</option></select></label></details><details class="deckSection3" id="deckBrowse3"><summary>Browse and edit terms</summary><div class="row"><input id="deckSearchInput" type="search" placeholder="Find a term"><button class="iconActionBtn" id="deckRestoreBtn" title="Restore all excluded terms" aria-label="Restore all excluded terms">↻</button></div><div id="deckCardList"></div><button class="compactActionBtn" id="deckMoreBtn">Show more terms</button></details><button id="deckPlayBtn" class="primary">Start review</button>`);
 $('deckModeToggle').value=state.prefs.deckModeToggle||'auto';
 function refresh(){let excluded=new Set(state.prefs.deckExcludedList||[]),review=state.prefs.reviewPanel||{},mode=$('deckModeToggle').value,eligible=all.filter(t=>chosen.includes(t.skill)&&!excluded.has(getCourseDeckKey(t))&&(mode!=='collected'||t.earned));let due=eligible.filter(t=>!(review[getCourseDeckKey(t)]?.due>Date.now())).length;let mastered=eligible.filter(t=>(review[getCourseDeckKey(t)]?.level||0)>=3).length;$('deckStats3').innerHTML=`<div><strong>${due}</strong><small>Due</small></div><div><strong>${mastered}</strong><small>Mastered</small></div><div><strong>${eligible.length}</strong><small>In deck</small></div>`;$('deckPlayBtn').disabled=!eligible.length;if(!$('deckBrowse3').open)return;let q=$('deckSearchInput').value.toLowerCase(),filtered=all.filter(t=>chosen.includes(t.skill)&&(t.term+' '+t.meaning).toLowerCase().includes(q));$('deckCardList').innerHTML=`<small>${filtered.length} matching · ${excluded.size} excluded</small>`+filtered.slice(0,limit).map(t=>`<div class="deckTermLabel"><label><input type="checkbox" data-deck-term-item="${esc(getCourseDeckKey(t))}" ${excluded.has(getCourseDeckKey(t))?'':'checked'}><span><strong>${esc(t.term)}</strong><small>${esc(t.meaning)}</small></span></label><button class="iconActionBtn" title="Reset review schedule" aria-label="Reset review for ${esc(t.term)}" data-deck-due-count="${esc(getCourseDeckKey(t))}">↻</button></div>`).join('');$('deckMoreBtn').hidden=filtered.length<=limit;document.querySelectorAll('[data-deck-term-item]').forEach(b=>b.onchange=()=>{let x=new Set(state.prefs.deckExcludedList||[]);if(b.checked)x.delete(b.dataset.deckTermItem);else x.add(b.dataset.deckTermItem);state.prefs.deckExcludedList=[...x];save();refresh()});document.querySelectorAll('[data-deck-due-count]').forEach(b=>b.onclick=()=>{delete (state.prefs.reviewPanel||{})[b.dataset.deckDueCount];save();refresh()})}
 document.querySelectorAll('[data-deck-book-item]').forEach(b=>b.onchange=()=>{chosen=[...document.querySelectorAll('[data-deck-book-item]:checked')].map(x=>x.dataset.deckBookItem);state.prefs.deckBooksList=chosen;save();refresh()});$('deckModeToggle').onchange=()=>{state.prefs.deckModeToggle=$('deckModeToggle').value;save();refresh()};$('deckBrowse3').ontoggle=refresh;$('deckSearchInput').oninput=()=>{limit=40;refresh()};$('deckMoreBtn').onclick=()=>{limit+=40;refresh()};$('deckRestoreBtn').onclick=()=>{const keys=new Set(all.map(getCourseDeckKey));state.prefs.deckExcludedList=scopedBook?(state.prefs.deckExcludedList||[]).filter(k=>!keys.has(k)):[];save();refresh()};$('deckPlayBtn').onclick=()=>{if(scopedBook){if(scopeRestore)scopeRestore();scopedGame('recall',{systemId:scopedBook.systemId,bookId:scopedBook.id,planet:sharedScope?.planet||null,pool:poolMode})}else gameStart('recall')};refresh()
}
flashUi=function(){let scoped=!!active||!!sharedScope,store=state.prefs.reviewPanel??={},now=Date.now(),all=eligibleDeck(scoped).filter(t=>poolMode!=='earned'||t.earned),mode=state.prefs.deckModeToggle||'auto',due=all.filter(t=>!(store[getCourseDeckKey(t)]?.due>now)),ordered=shuffle(due);if(mode==='auto')ordered.sort((a,b)=>Number(!a.earned)-Number(!b.earned));let queue=ordered.slice(0,20),initial=queue.length,seen=0,known=0,skipped=0,repeated=new Map();if(!queue.length){shellUi('recall',`<div class="resultUi"><h2>No cards due</h2><p>You've reviewed the selected deck. Manage terms or reset a review schedule to practise again.</p><button data-studyDeck>Manage deck</button><button data-view="arcade">Back to Arcade</button></div>`);return}function next(){let t=queue.shift();if(!t||seen>=60){gameEnd('recall',known,Math.max(known,seen-skipped),`${skipped} skipped · review schedule saved`);return}let k=getCourseDeckKey(t);shellUi('recall',`<div class="hudUi"><strong>${queue.length+1} cards remaining · ${known} remembered</strong><small>${t.earned?'Collected':'Preview'}</small></div><div class="flashSpace"><button class="flashCard" id="flipUi" aria-label="Reveal definition" aria-expanded="false"><span class="flashInner"><span class="flashFace front"><span class="flashGem">◇</span><small>KNOWLEDGE FRAGMENT</small><strong>${esc(t.term)}</strong><small>Tap to reveal meaning</small></span><span class="flashFace back" aria-hidden="true"><span class="flashGem">✦</span><strong>${esc(t.term)}</strong><span class="definition">${esc(t.meaning)}</span><small>Tap to flip back</small></span></span></button></div><div class="flashRate ratingChoice" id="rating"><button data-rating-choice="again">↻ Remind me again<small>Repeat soon</small></button><button data-rating-choice="got">✓ Got it!<small>Review later</small></button><button data-rating-choice="skip">» Skip<small>No change</small></button></div><div class="row"><button data-studyDeck>Manage deck</button><small>Rate before or after revealing.</small></div>`);let flip=$('flipUi');flip.onclick=()=>{let open=flip.classList.toggle('flipped');flip.setAttribute('aria-expanded',String(open));flip.setAttribute('aria-label',open?t.term+'. '+t.meaning+'. Show term':'Reveal definition for '+t.term);flip.querySelector('.front').setAttribute('aria-hidden',String(open));flip.querySelector('.back').setAttribute('aria-hidden',String(!open));$('rating').classList.toggle('revealedCard',open)};let rated=false;document.querySelectorAll('[data-rating-choice]').forEach(b=>b.onclick=()=>{if(rated)return;let a=b.dataset.ratingChoice;if(!['skip','again','got'].includes(a))return;rated=true;seen++;if(a==='skip')skipped++;else if(a==='again'){let n=(repeated.get(k)||0)+1;repeated.set(k,n);store[k]={level:0,due:Date.now()+600000};if(n<3)queue.splice(Math.min(4,queue.length),0,t);recordResult('recall',0,1,k)}else{let level=Math.min(5,(store[k]?.level||0)+1);store[k]={level,due:Date.now()+[0,1,3,7,14,30][level]*86400000};known++;recordResult('recall',1,1,k)}save();next()})}next()};
const arcadeBeforeAction=arcade;arcade=function(){let h=arcadeBeforeAction(),n=sharedScope?earned(catalog.find(b=>b.id===sharedScope.bookId)||{id:'',pages:[]}).length:allFragments().length;return h.replace('<section class="arcadeKnowledge"',`<div class="arcadeIntroPanel">${n<10?'<p>Some games use collected knowledge. Explore a few lessons first, or play in preview mode.</p>':'<p>Practise your recovered knowledge in the Arcade.</p>'}<button data-studyDeck class="deckActionBtn">${platformIcon('layers')}<span>Manage decks</span></button></div><section class="arcadeKnowledge"`)};
const startBeforeAction=gameStart;
const gameInstructions3={lost:'Listen to the corrupted transmission. Recover the damaged term; hints are available.',nova:'Rotate the hyperlane tunnel clockwise or counterclockwise to align with the matching term gate. Every gate speeds up the run, and every 3 correct answers trigger a Hyperdrive Warp.',recall:'Reveal a definition or rate your recall directly. Remind me again repeats a card; Got it schedules a later review; Skip leaves it unchanged.',error:'Inspect the circuit and identify the incorrect statement to repair it.',connect:'Match a term with its definition to form a stellar connection.',courier:'Steer your spacecraft through the marked flight lanes to the term that matches the cargo definition. Asteroid collisions damage your hull; three hits destroy the ship. Watch and listen for the launch countdown.',defence:'Choose the correct answer to destroy incoming threats. Incorrect answers and timeouts cost shield strength.',speed:'Answer before time runs out to accelerate through hyperspace.',memory:'Match each concept to its definition.',ball:'Move the paddle to break knowledge crystals. Each crystal reveals its definition. Keep the ball in play.',challenge:'Complete a series of mixed-topic questions and review the mission report.'};
let launchToken3=0;
const arcadeControlsHint={
 lost:{keys:['Type','Enter'],hint:'Type the missing term or reveal a hint'},
 nova:{keys:['←','→','Tap lanes'],hint:'Steer between gates before impact'},
 recall:{keys:['Space','Tap card'],hint:'Flip to reveal and rate your recall'},
 error:{keys:['1-4','Tap'],hint:'Select the faulty statement to repair the circuit'},
 connect:{keys:['Tap pairs'],hint:'Match each concept with its definition'},
 courier:{keys:['←','→','Tap lanes'],hint:'Weave past asteroids into the matching lane'},
 defence:{keys:['1-4','Tap'],hint:'Destroy incoming threats with the right answer'},
 speed:{keys:['1-4','Tap'],hint:'Answer quickly to boost through hyperspace'},
 memory:{keys:['Tap tiles'],hint:'Flip matching concept and definition pairs'},
 ball:{keys:['←','→','Drag'],hint:'Bounce the comet to break crystals and dodge the falling hazards'},
 challenge:{keys:['1-4','Tap'],hint:'Complete mixed-topic questions for a mission report'}
};
gameStart=function(id){let g=games.find(x=>x[0]===id);if(!g)return;let scope={...gameScope},system=selectedSystem,pool=poolMode;
 const cfg=typeof getArcadePoolConfig==='function'?getArcadePoolConfig():null;
 const effPool=cfg?.configured?(cfg.scope||'auto'):pool;
 const ctrl=arcadeControlsHint[id]||{keys:['Tap','Keys'],hint:'Use keyboard or touch controls'};
 const isRecall=id==='recall';
 const recallRow=isRecall?`<div class="briefRecallBar"><div class="briefRecallInfo"><strong>Review deck settings</strong><small>Choose expeditions, terms and review order for Fragment Recall.</small></div><button type="button" class="ac-btn ac-btn--compact" data-ac-role="compact" id="briefManageDeck">Manage deck</button></div>`:'';
 modalShell(g[1],`<div class="arcadeBriefCard"><div class="arcadeBriefHeroSlot" id="arcadeBriefHeroSlot"></div><div class="arcadeBriefBody"><p class="arcadeBriefCopy">${esc(gameInstructions3[id]||g[3])}</p><div class="arcadeBriefControls"><strong>Controls</strong><span class="arcadeBriefKeys">${ctrl.keys.map(k=>`<kbd class="arcadeKbd">${esc(k)}</kbd>`).join('')}</span><span class="arcadeBriefHint">${esc(ctrl.hint)}</span></div>${recallRow}<div class="arcadeBriefFoot"><span class="arcadeBriefNote">${isRecall?'Spaced repetition deck':'Uses active Arcade question sources'}</span><div class="arcadeBriefActions"><button type="button" id="briefBack3" class="ac-btn ac-btn--compact" data-ac-role="compact">Cancel</button><button type="button" id="briefStart3" class="primary ac-btn ac-btn--primary" data-ac-role="primary">Start mission</button></div></div></div></div>`);
 if($('briefManageDeck'))$('briefManageDeck').onclick=()=>{closeModal();deckManager()};
 $('briefBack3').onclick=closeModal;$('briefStart3').onclick=()=>{const token=++launchToken3;modalShell('Preparing '+g[1],`<div class="launchPrep3" role="status"><div class="loaderOrbit"></div><strong>Preparing mission</strong><small>Aligning knowledge and game controls…</small><button id="cancelPrep3" class="compactActionBtn">Cancel</button></div>`);$('cancelPrep3').onclick=()=>{launchToken3++;closeModal()};AtlasGameFlow.prepare(g[1],id,()=>{if(token!==launchToken3||$('modal').hidden||!$('cancelPrep3'))return;gameScope=scope;selectedSystem=system;poolMode=effPool;let previousRestore=scopeRestore;if(!previousRestore)scopeRestore=()=>{poolMode=pool;scopeRestore=null};startBeforeAction(id)})};
};
/* Fit the actual viewport: measure after HUD creation and reserve the control rows. */
render();
// Solar system management is available in Settings only.
// render();

// Quick audio controls share persisted preferences with the ordinary settings.
document.addEventListener('click',e=>{const b=e.target.closest('[data-audio]');if(!b)return;let k=b.dataset.audio;if(k==='music'){state.prefs.ambientPaused=!state.prefs.ambientPaused;state.prefs.ambientPaused?stopMusic():startMusic()}else{let prop=k==='fx'?'fxVolume':'narrationVolume',saved=prop+'BeforeMute';if(state.prefs[prop]){state.prefs[saved]=state.prefs[prop];state.prefs[prop]=0}else state.prefs[prop]=state.prefs[saved]||80;if(k==='voice'&&!state.prefs[prop])stopSpeech()}applyPrefs();save();if(k==='music')radioUI();let off=k==='music'?state.prefs.ambientPaused:!state.prefs[k==='fx'?'fxVolume':'narrationVolume'];b.setAttribute('aria-pressed',String(off));b.innerHTML=audioShortcutLabel(k,off);let p=k==='music'?'ambientPaused':k==='fx'?'fxVolume':'narrationVolume';document.querySelectorAll('[data-pref="'+p+'"]').forEach(el=>{if(el.type==='checkbox')el.checked=state.prefs[p];else{el.value=state.prefs[p];if(el.nextElementSibling)el.nextElementSibling.textContent=state.prefs[p]+'%'}})});

// Step 8: native disclosure semantics; only deliberate expansion requests scroll.
let revealRequest8=0;
function revealPanel8(panel){
 if(!panel?.isConnected||!panel.open||view!=='home'||active||!$('modal').hidden)return false;
 const topControls=[document.querySelector('.top'),$('floatCosmos'),$('hostRadioFloat')];
 const top=Math.max(12,...topControls.filter(e=>e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>{let r=e.getBoundingClientRect();return r.top>=-1&&r.top<100?r.bottom+10:12}));
 const r=panel.getBoundingClientRect();if(r.top>=top-1&&r.bottom<=innerHeight-12)return false;
 const y=Math.max(0,window.scrollY+r.top-top);if(Math.abs(y-window.scrollY)<2)return false;
 window.scrollTo({top:y,behavior:state.prefs.motion?'smooth':'instant'});return true;
}
document.addEventListener('click',e=>{const summary=e.target.closest?.('details.sys > summary');if(!summary||view!=='home')return;const panel=summary.parentElement,request=++revealRequest8;if(panel.open)return;requestAnimationFrame(()=>{if(request===revealRequest8&&panel.open)revealPanel8(panel)})},true);
document.addEventListener('toggle',e=>{if(e.target.id!=='observatoryDetails8'||!e.target.isConnected)return;const open=e.target.open;if((state.prefs.obsDetails8===true)===open)return;state.prefs.obsDetails8=open;save()},true);

// Capture previously earned pages while the corresponding official edition is still available.
if(syncArchive9()&&archiveReady9)save();
;
/* User-initiated fullscreen. The reminder occupies a top bar outside play. */
let immersiveDismissed=false,immersivePending=false,immersiveFailure='';
const immersivePrompt=document.createElement('aside');
immersivePrompt.id='immersiveReminder';immersivePrompt.hidden=true;
immersivePrompt.setAttribute('aria-label','Immersive mode reminder');
immersivePrompt.innerHTML=`<span class="immersiveBarLabel">Immersive mode paused</span><button id="resumeImmersive">${platformIcon('expand')} <span>Resume immersive mode</span></button><button id="dismissImmersiveReminder" aria-label="Dismiss immersive reminder" title="Dismiss reminder">✕</button><small id="immersiveReminderStatus" role="status"></small>`;
document.body.prepend(immersivePrompt);
function isStandalonePwa(){return typeof window.AtlasInstallApp?.isStandalone==='function'?window.AtlasInstallApp.isStandalone():Boolean(window.matchMedia?.('(display-mode: standalone)').matches||window.navigator?.standalone===true)}
function fullscreenSupported(){return document.fullscreenEnabled!==false&&typeof document.documentElement.requestFullscreen==='function'}
function syncImmersiveExperience(){
 const full=!!document.fullscreenElement,capable=fullscreenSupported(),b=$('fullToggle'),status=$('immersiveSettingsStatus');
 if(b){b.innerHTML=full?immersiveLabel():!capable?'Fullscreen unavailable':state.prefs.immersiveView?'Resume immersive mode':'Enter immersive mode';b.classList.toggle('primary',!full);b.classList.toggle('ac-btn--primary',!full);b.dataset.acRole=full?'secondary':'primary';b.disabled=!capable&&!full;b.setAttribute('aria-pressed',String(full))}
 if(status)status.textContent=!capable&&!full?'Fullscreen is unavailable in this browser.':immersiveFailure;
 const obscured=!!(document.querySelector('#flight:not([hidden]),#modal:not([hidden]),dialog[open]')||document.body.classList.contains('playingUi'));
 const inStandalone=isStandalonePwa();const show=!inStandalone&&state.prefs.immersiveView&&(state.prefs.setupUi||state.prefs.tourSeen||state.prefs.onboardingCompleted4)&&!full&&!immersiveDismissed&&!document.hidden&&capable;
 immersivePrompt.hidden=!show;
 $('immersiveReminderStatus').textContent=immersiveFailure;
 $('resumeImmersive').disabled=immersivePending;
 const barH=show&&!obscured?(immersivePrompt.offsetHeight||54):0;
 document.documentElement.style.setProperty('--immersive-bar-height',barH+'px');
 if(show&&!obscured&&!immersivePrompt.offsetHeight)requestAnimationFrame(()=>{if(!immersivePrompt.hidden&&immersivePrompt.offsetHeight)document.documentElement.style.setProperty('--immersive-bar-height',immersivePrompt.offsetHeight+'px')});
 $('resumeImmersive').setAttribute('aria-label','Resume immersive mode');
}
async function enterImmersiveExperience(opts){
 const userInitiated=!!(opts&&opts.userInitiated);
 state.prefs.immersiveView=true;immersiveDismissed=false;immersiveFailure='';save();
 if(document.fullscreenElement===document.documentElement){syncImmersiveExperience();return}
 if(immersivePending)return;
 if(!fullscreenSupported()){syncImmersiveExperience();return}
 immersivePending=true;syncImmersiveExperience();
 try{await document.documentElement.requestFullscreen()}
 catch(e){if(userInitiated)immersiveFailure='Fullscreen could not start. Try again using this button.'}
 finally{immersivePending=false;syncImmersiveExperience()}
}
async function toggleImmersiveExperience(){
 if(!document.fullscreenElement)return enterImmersiveExperience({userInitiated:true});
 state.prefs.immersiveView=false;immersiveDismissed=true;immersiveFailure='';save();
 try{await document.exitFullscreen()}
 catch(e){state.prefs.immersiveView=true;immersiveDismissed=false;save();immersiveFailure='Fullscreen could not close.'}
 syncImmersiveExperience();
}
$('resumeImmersive').onclick=()=>enterImmersiveExperience({userInitiated:true});
$('dismissImmersiveReminder').onclick=()=>{immersiveDismissed=true;syncImmersiveExperience()};
document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement){immersiveDismissed=false;immersiveFailure=''}syncImmersiveExperience()});
document.addEventListener('pointerdown',()=>{
 if(!isStandalonePwa()||immersiveDismissed||immersivePending||document.fullscreenElement||!fullscreenSupported())return;
 immersivePending=true;
 Promise.resolve().then(()=>document.documentElement.requestFullscreen()).catch(()=>{}).finally(()=>{immersivePending=false;syncImmersiveExperience()});
},{capture:true,passive:true});
document.addEventListener('visibilitychange',syncImmersiveExperience);
window.addEventListener('pageshow',syncImmersiveExperience);
window.addEventListener('focus',syncImmersiveExperience);
if(typeof ResizeObserver!=='undefined')new ResizeObserver(()=>{
 if(!immersivePrompt.hidden&&immersivePrompt.offsetHeight)document.documentElement.style.setProperty('--immersive-bar-height',immersivePrompt.offsetHeight+'px');
}).observe(immersivePrompt);
syncImmersiveExperience();

function syncImmersiveOnReturn(){requestAnimationFrame(syncImmersiveExperience)}
window.addEventListener('pageshow',syncImmersiveOnReturn);
window.addEventListener('focus',syncImmersiveOnReturn);
document.addEventListener('close',syncImmersiveOnReturn,true);
if(typeof MutationObserver!=='undefined')new MutationObserver(syncImmersiveOnReturn).observe(document.body,{childList:true,attributes:true,attributeFilter:['class']});
