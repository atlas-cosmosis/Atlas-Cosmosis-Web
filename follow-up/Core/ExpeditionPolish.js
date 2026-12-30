/* Completed expeditions retain a visual mission record and a clear way home. */
(function(){
 'use strict';
 // Shared idempotent Split Orbit button assets for bundled, official, and legacy expeditions.
 (function ensureSharedButtons91(){
   if(document.getElementById('expedition'))return;
   const src=document.currentScript?.src;
   if(src){
     if(!document.querySelector('link[href*="Buttons.css"],style[data-atlas-buttons-css]')){
       const link=document.createElement('link');
       link.rel='stylesheet';link.href=new URL('Buttons.css',src).href;
       link.setAttribute('data-atlas-buttons-css','9.1');
       document.head.append(link);
     }
     if(!window.AtlasButtons&&!document.querySelector('script[src*="Buttons.js"],script[data-atlas-buttons-js]')){
       const script=document.createElement('script');
       script.src=new URL('Buttons.js',src).href;
       script.setAttribute('data-atlas-buttons-js','9.1');
       document.head.append(script);
     }
   }
 })();
 if(typeof expedition!=='function'||typeof S==='undefined')return;
 const original=expedition;
 expedition=function(){
   const total=pages.length,recovered=new Set(S.ids).size;
   if(recovered<total){
     const html=original();
     return typeof html==='string'?html.replace(/<button[^>]*data-lesson[^>]*>[^<]*Resume[^<]*<\/button>/i,'<button data-go="home">← Expedition home</button>'):html;
   }
   const cards=DATA.planets.map((p,i)=>`
     <article class="missionPlanet">
       <div class="missionPlanetHead">${disc(i)}<div>
         <p class="kicker">Planet ${i+1} · Explored</p><h3>${esc(p.name)}</h3>
       </div></div>
       <p>${esc(p.description)}</p>
       <div class="missionPlanetProgress">${bar(count(i),pages.filter(x=>+x.planetId===i).length)}<small>${count(i)} / ${pages.filter(x=>+x.planetId===i).length} fragments recovered</small></div>
       <div class="missionActions">
         <button data-lesson="${pages.findIndex(x=>+x.planetId===i)}">Revisit lessons</button>
         <button data-diag="${i}">Diagnostic</button>
       </div>
     </article>`).join('');
   return `<div class="missionComplete">
     <section class="missionHero">
       <div class="missionArt">${cosmosImg('happy')}</div>
       <div class="missionCopy">
         <p class="kicker">Mission log · Expedition complete</p>
         <h1>All fragments recovered</h1>
         <p>${recovered} / ${total} fragments · ${S.seen.length} lessons explored</p>
         ${bar(recovered,total)}
       </div>
       <button class="primary" data-home>Back to Home</button>
     </section>
     <section aria-label="Explored planets">
       <div class="missionSection"><p class="kicker">Exploration record</p><h2>Your planets</h2></div>
       <div class="missionCards">${cards}</div>
     </section>
     <section class="missionReview">
       <div><p class="kicker">Collection and revision</p><h2>Keep exploring</h2>
       <p>Your recovered fragments remain available in Knowledge.</p></div>
       <div class="missionActions">
         <button data-go="knowledge">Open Knowledge</button>
         <button data-diag="all">Expedition diagnostic</button>
         ${S.missed.length?'<button data-revision>Revise missed concepts</button>':''}
       </div>
     </section>
   </div>`;
 };
 window.addEventListener('message',e=>{
   if(e.source!==parent||e.data?.atlasGuide!=='notes')return;
   view='lesson';idx=0;render();document.getElementById('notesTab')?.click();
 });
 document.addEventListener('click',e=>{
   if(e.target.closest('[data-home]')){e.preventDefault();e.stopImmediatePropagation();returnAtlas()}
 },true);

 /* Candidate 8: unified 5-destination and 6-destination (Lab) expedition home navigator. */
 const navKey={system:'system',expedition:'mission',arcade:'arcade',knowledge:'knowledge',graph:'constellations',lab:'lab'};
 function navIconSrc(key){
   if(window.__atlasNavIcons?.[key])return window.__atlasNavIcons[key];
   if(typeof navigatorArtE==='object'&&navigatorArtE?.[key])return navigatorArtE[key];
   const afterExp=location.pathname.split(/\/Expeditions\//i)[1]||'';
   const rel=afterExp?(afterExp.split('/').length>=3?'../../../':'../../'):((location.pathname.match(/\//g)||[]).length>=3?'../../../':'../../');
   return rel+'Assets/Shared/Navigator/'+key+'.webp';
 }
 function canonicalBrand(){
   document.querySelectorAll('header .brand small, main h1, main h2').forEach(el=>{
     if(/\bCHEY\b/.test(el.textContent))el.textContent=el.textContent.replace(/\bCHEY\b/g,'ANAT101');
   });
 }
 function updateHomeCompact(){
   const classic=document.documentElement.dataset.classicUi==='yes';
   const nav=document.getElementById('nav');
   if(nav&&classic)nav.hidden=false;
   const orbit=document.querySelector('.home.homeOrb .home-orbit');
   if(!orbit)return;
   const scale=parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--ac-scale'))||1;
   const rootPx=parseFloat(getComputedStyle(document.documentElement).fontSize)||16;
   const compact=scale>=1.2||rootPx>=19.5||window.innerWidth<350||window.innerHeight<310;
   orbit.classList.toggle('classicView',classic);
   orbit.classList.toggle('compactView',compact||classic);
 }
 const atlasHomeMark='<svg class="atlasHomeMark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><path fill-rule="evenodd" fill="currentColor" d="M14 49L12 10Q12 6 16 8L37 19Q50 15 63 19L84 8Q88 6 88 10L86 37L77 41C67 22 24 23 23 54L23 61L15 64ZM21 78L30 75C46 83 76 78 78 60L88 56C87 86 47 100 21 78ZM20 18L29 23L21 30Z M80 18L71 23L79 30Z"/><path d="M86 32C109 26 97 46 52 62C5 79 -11 77 15 55" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/><g transform="translate(48 45) scale(11)"><path fill-rule="evenodd" fill="currentColor" d="M0 -1 Q.08 -.09 1 0 Q.08 .09 0 1 Q-.08 .09 -1 0 Q-.08 -.09 0 -1"/></g></svg>';
 let savedCosmosArt='',visualReadySent=false;
 function syncCourseHomeIcon(){
   const btn=document.getElementById('courseHome'),slot=document.getElementById('homeArt');
   if(!btn||!slot)return;
   if(!savedCosmosArt){
     if(typeof cosmosImg==='function')savedCosmosArt=cosmosImg();
     else if(slot.innerHTML&&!slot.querySelector('.atlasHomeMark'))savedCosmosArt=slot.innerHTML;
   }
   document.querySelectorAll('main .section-title').forEach(head=>{
     const kicker=head.querySelector('.kicker')?.textContent?.trim().toLowerCase()||'';
     if(kicker!=='mission log')return;
     const btn=head.querySelector('button');
     if(btn&&/resume/i.test(btn.textContent||'')){
       btn.textContent='← Expedition home';
       btn.removeAttribute('data-lesson');
       btn.setAttribute('data-go','home');
       btn.classList.remove('primary','ac-btn--primary');
       btn.dataset.acRole='secondary';
     }
   });
   const onHome=!!document.querySelector('main > section.home')||document.body.classList.contains('home-view');
   if(onHome){
     if(!slot.querySelector('.atlasHomeMark'))slot.innerHTML=atlasHomeMark;
     btn.setAttribute('aria-label','Back to Atlas Cosmosis');
     btn.title='Back to Atlas Cosmosis';
   }else{
     if(savedCosmosArt&&slot.querySelector('.atlasHomeMark'))slot.innerHTML=savedCosmosArt;
     else if(!slot.innerHTML&&savedCosmosArt)slot.innerHTML=savedCosmosArt;
     btn.setAttribute('aria-label','Solar system home');
     btn.title='Solar system home';
   }
 }
 let prefsWaitTimer=0;
 function notifyVisualReady(force){
   if(visualReadySent||window.parent===window)return;
   if(!force&&document.documentElement.dataset.prefsSynced!=='yes'){
     if(!prefsWaitTimer)prefsWaitTimer=setTimeout(()=>{prefsWaitTimer=0;updateHomeCompact();notifyVisualReady(true)},1500);
     return;
   }
   if(prefsWaitTimer){clearTimeout(prefsWaitTimer);prefsWaitTimer=0;}
   visualReadySent=true;
   const imgs=[...document.querySelectorAll('.home-orbit img, .atlas-expedition-orbit img, #homeArt img, #homeArt26 img')];
   const waits=imgs.map(im=>im.complete?(typeof im.decode==='function'?im.decode().catch(()=>{}):Promise.resolve()):new Promise(res=>{im.addEventListener('load',()=>typeof im.decode==='function'?im.decode().catch(()=>{}).finally(res):res(),{once:true});im.addEventListener('error',res,{once:true})}));
   const done=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{try{parent.postMessage({atlas2:'visualReady'},'*')}catch{}}));
   Promise.race([Promise.all(waits),new Promise(res=>setTimeout(res,500))]).then(done);
 }
 let homeWaitTimer=0;
 function enhanceHome(){
   canonicalBrand();
   syncCourseHomeIcon();
   const homeEl=document.querySelector('main > section.home');
   if(!homeEl){
     const mainEl=document.querySelector('main');
     if(mainEl&&mainEl.children.length&&!mainEl.querySelector('section.home')){notifyVisualReady();}
     else if(!homeWaitTimer){homeWaitTimer=setTimeout(()=>notifyVisualReady(),900);}
     return;
   }
   const orbit=homeEl.querySelector('.home-orbit, .atlas-expedition-orbit');
   if(!orbit){
     if(!homeWaitTimer){homeWaitTimer=setTimeout(()=>notifyVisualReady(),900);}
     return;
   }
   if(homeWaitTimer){clearTimeout(homeWaitTimer);homeWaitTimer=0;}
   homeEl.classList.add('homeOrb');
   const btns=orbit.classList.contains('home-orbit')?[...orbit.querySelectorAll('button[data-go]')]:[];
   orbit.dataset.destCount=String(btns.length>=6?6:5);
   for(const btn of btns){
     const go=btn.getAttribute('data-go')||'';
     const isKnown=Object.prototype.hasOwnProperty.call(navKey,go);
     const isLab=go==='lab'||!isKnown;
     const key=isKnown?navKey[go]:'lab';
     if(isLab)btn.dataset.orbitSlot='lab';
     if(key){
       let iconBox=btn.querySelector('i');
       if(!iconBox){iconBox=document.createElement('i');btn.prepend(iconBox)}
       const src=navIconSrc(key);
       const image=iconBox.querySelector('img.navArtE');
       if(!image||image.getAttribute('src')!==src||iconBox.children.length!==1){
         const art=document.createElement('img');art.className='navArtE';art.alt='';art.src=src;
         iconBox.replaceChildren(art);
       }
       iconBox.classList.add('navArtWrap');
       for(const child of [...btn.children])if(child!==iconBox&&child.matches('svg,img,i'))child.remove();
     }
     const sm=btn.querySelector('small');
     if(sm&&go==='system'&&/^Solar system\s+ANAT101$/i.test(sm.textContent.trim()))sm.textContent='Solar system';
     else if(!sm&&go==='system'){
       for(const n of btn.childNodes)if(n.nodeType===3&&/^Solar system\s+ANAT101$/i.test(n.textContent.trim()))n.textContent='Solar system';
     }
   }
   if(!homeEl.querySelector('.homeFoot')){
     const infoDiv=[...homeEl.children].find(el=>el.tagName==='DIV'&&!el.matches('.home-orbit, .atlas-expedition-orbit, .homeFoot'));
     const cta=homeEl.querySelector(':scope > button.primary')||homeEl.querySelector('button.primary[data-lesson]');
     const progressSmall=[...homeEl.children].find(el=>el.tagName==='SMALL');
     if(infoDiv){
       infoDiv.classList.add('atlas-expedition-intro');
       homeEl.prepend(infoDiv);
     }
     const foot=document.createElement('div');
     foot.className='homeFoot';
     if(cta)foot.append(cta);
     const meta=document.createElement('div');
     meta.className='homeMeta';
     const rec=Array.isArray(S?.ids)?new Set(S.ids).size:0;
     const tot=Array.isArray(pages)?pages.length:0;
     const pct=tot?Math.min(100,Math.round(100*rec/tot)):0;
     const barEl=document.createElement('div');
     barEl.className='meter homeMeter';
     barEl.setAttribute('aria-hidden','true');
     barEl.innerHTML='<b style="width:'+pct+'%"></b>';
     meta.append(barEl);
     if(progressSmall){
       progressSmall.classList.add('homeCount');
       meta.append(progressSmall);
     }
     foot.append(meta);
     homeEl.append(foot);
   }
   const foot=homeEl.querySelector('.homeFoot');
   const launch=foot?.querySelector('button[data-lesson]');
   if(launch){
     const visited=Array.isArray(S.seen)&&S.seen.length>0;
     const label=visited?'Continue expedition →':'Begin expedition →';
     if(launch.textContent.trim()!==label)launch.textContent=label;
     const hint=foot.querySelector('.homeGuidance');
     if(hint)hint.remove();
   }
   updateHomeCompact();
   syncCourseHomeIcon();
   notifyVisualReady();
 }
 const mainElUi=document.getElementById('main');
 if(mainElUi){
   new MutationObserver(()=>enhanceHome()).observe(mainElUi,{childList:true});
 }
 if(document.body){
   new MutationObserver(()=>syncCourseHomeIcon()).observe(document.body,{attributes:true,attributeFilter:['class']});
 }
 window.addEventListener('resize',updateHomeCompact,{passive:true});
 new MutationObserver(()=>{updateHomeCompact();if(document.documentElement.dataset.prefsSynced==='yes'&&!visualReadySent)enhanceHome();}).observe(document.documentElement,{attributes:true,attributeFilter:['style','data-c-scale','data-atlas-scheme','data-classic','data-prefs-synced']});
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',enhanceHome,{once:true});
 else enhanceHome();

})();
