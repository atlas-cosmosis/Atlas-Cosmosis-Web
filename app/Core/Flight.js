let landingUi;
let lastStunt='none';
function preparedLesson(){
 const cache=landingUi;landingUi=null;
 return cache?.page===idx&&cache.earned===S.ids.includes(pages[idx].id)?cache.html:lesson()
}
const lessonImageCache=new Map();
function warmLessonImage(url){
 if(!url||url.startsWith('#'))return null;
 let image=lessonImageCache.get(url);
 if(image){lessonImageCache.delete(url);lessonImageCache.set(url,image);return image}
 image=new Image();image.src=url;
 lessonImageCache.set(url,image);
 image.decode().catch(()=>{if(lessonImageCache.get(url)===image)lessonImageCache.delete(url)});
 while(lessonImageCache.size>12)lessonImageCache.delete(lessonImageCache.keys().next().value);
 return image;
}
function prepareUi(page){
 const prev=idx;
 try{
   idx=page;
   const html=lesson(),tpl=document.createElement('template');tpl.innerHTML=html;
   const warm=[...tpl.content.querySelectorAll('img,image')].map(n=>{
     return warmLessonImage(n.getAttribute('src')||n.getAttribute('href')||'')
   }).filter(Boolean);
   landingUi={page,html,warm,earned:S.ids.includes(pages[idx].id)};
 }catch{landingUi=null}finally{idx=prev}
}
function finishRoute(){
 if(transition)return;
 const done=()=>go('expedition',idx,false);
 if(!travelAllowed())return done();
 transition=true;cinematicFlight(null,done)
}
function pickStunt(){
 // Subtle variety: ~40% of planet-to-planet flights trigger a stunt, never repeating back-to-back
 if(Math.random()>0.40){lastStunt='none';return 'none'}
 const pool=['arc','loop','roll','flip'].filter(s=>s!==lastStunt);
 const chosen=pool[Math.floor(Math.random()*pool.length)];
 lastStunt=chosen;
 return chosen;
}
function cinematicFlight(dest,arrive,arrivalOnly=false){
 const home=dest===null, next=home?0:+pages[dest].planetId, old=Number(S.landed??pages[idx].planetId);
 if(!travelAllowed()){transition=false;arrive();return}
 if($('dialog')?.open)$('dialog').close();
 const deepArrival=!home&&Boolean(arrivalOnly);
 const stunt=(!home&&!deepArrival)?pickStunt():'none';
 const node=document.createElement('dialog'),name=home?'Mission log':planetNames[next];
 const quick=deepArrival||(!home&&S.seen.includes(pages[dest].id));
 const time=deepArrival?3600:home?5800:quick?3250:6650;
 node.id='transferUi';node.setAttribute('aria-label','Flight to '+name);
 node.dataset.mode=deepArrival?'deep-arrival':home?'mission-log-warp':stunt;
 const colour=home?'#bf8aff':planetColours[next];
 node.style.cssText='position:fixed;inset:0;box-sizing:border-box;margin:0;padding:0;width:100%;height:100%;max-width:none;max-height:none;border:0;border-radius:0;overflow:hidden;background:radial-gradient(ellipse at 65% 56%,#412463,transparent 55%),linear-gradient(#070f23,#171439);color:white';
 const lucky=++travelCount%4===0;
 const inward=!home&&!deepArrival&&next<old,variant=(next+travelCount)%4;
 const worlds=[
 '<ellipse rx="110" ry="21" transform="rotate(-23)" stroke="'+colour+'" stroke-width="5" opacity=".65" fill="none"/>',
 '<g clip-path="url(#discView)" fill="none" stroke="#fff" opacity=".4" transform="rotate(14)"><path d="M-80 -33Q0 4 80 -33M-80 13Q0 46 80 13" stroke-width="13"/><path d="M-80 0Q0 27 80 0" stroke-width="4"/></g>',
 '<g fill="#100b28" opacity=".24"><circle cx="-25" cy="-17" r="19"/><circle cx="16" cy="26" r="13"/><circle cx="34" cy="-24" r="8"/></g><circle cx="90" cy="-39" r="16" fill="url(#moon)"/>',
 '<g clip-path="url(#discView)" fill="#ecffff" opacity=".52"><path d="M-68-37Q-15-64 1-39T72-45V-78H-68ZM-75 45Q-20 60 7 43T74 49V78H-75Z"/></g>'
 ];
 const warpRays=home?Array.from({length:20},(_,i)=>{
  const a=(i/20)*Math.PI*2;
  const x1=(Math.cos(a)*70).toFixed(1),y1=(Math.sin(a)*70).toFixed(1);
  const x2=(Math.cos(a)*460).toFixed(1),y2=(Math.sin(a)*460).toFixed(1);
  const c=i%3===0?'#ffe29a':i%3===1?'#c9a6ff':'#8ceeff';
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${1.6+(i%3)}" stroke-linecap="round" opacity=".78"/>`;
 }).join(''):'';
 const startSoil=deepArrival?colour:planetColours[old];
 node.innerHTML=`<svg style="width:100%;height:100%;position:absolute;inset:0" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
 <defs><linearGradient id="soilUi" x2="0" y2="1"><stop id="rimUi" stop-color="${startSoil}"/><stop offset=".64" stop-color="#171331"/></linearGradient><radialGradient id="moon" cx=".3" cy=".25" r=".73"><stop stop-color="#fff"/><stop offset=".36" stop-color="${colour}"/><stop offset="1" stop-color="#140e35"/></radialGradient><radialGradient id="warpGlow" cx=".5" cy=".5" r=".5"><stop stop-color="#fff6d6" stop-opacity=".95"/><stop offset=".45" stop-color="#bf8aff" stop-opacity=".45"/><stop offset="1" stop-color="#070f23" stop-opacity="0"/></radialGradient></defs>
 ${starfield(1000,600,150)}
 <g id="dustUi">${Array.from({length:56},(_,n)=>`<path d="M${n*127%1200} ${(n*231.3)%600}h${n%17+2}" stroke="#acdfff" opacity=".6"/>`).join('')}</g>
 <g id="warpBurstUi" transform="translate(500 280)" opacity="0"><circle r="240" fill="url(#warpGlow)"/>${warpRays}</g>
 <clipPath id="discView"><circle r="70"/></clipPath><g id="moonBodyUi"><circle r="70" fill="url(#moon)" stroke="${colour}"/>${worlds[variant]}</g>
 <g id="groundUi"><path d="M0 458Q530 339 1000 458V720H0Z" fill="url(#soilUi)" stroke="#dffbff" stroke-width="3"/><path d="M0 545L260 434L344 477L600 445L710 480L845 419L1000 577V720H0" fill="#242045" opacity=".44"/><ellipse cx="500" cy="419" rx="93" ry="11" fill="#10112f" opacity=".5"/></g>
 <g id="surpriseUi">${home?Array.from({length:Math.max(8,Math.min(S.ids.length||12,30))},(_,i)=>`<path d="M0-10L7 0L0 10L-7 0Z" fill="#fcdb8c" stroke="white" transform="rotate(${i*137}) translate(0 ${80+i*4.5})"/>`).join(''):lucky?'<path d="M0 0l142 -32" stroke="#e0faff" stroke-width="4"/><circle r="7" fill="#fff"/>':''}</g>
 <g id="shipUi"><g id="fireUi"><path d="M-10 31Q-9 56 0 85Q10 54 10 31" fill="#64dfff"/><path d="M-6 32L0 66L6 32" fill="white"/></g>${shipUi}<image id="pilotUi" href="${typeof art!=='undefined'?art.normal:fallbackArt.normal}" x="-10" y="-19" width="20" height="20"/></g>
 <g id="crewUi">${cosmosSuit(true)}</g></svg>
 <div style="position:absolute;top:6%;width:100%;text-align:center;text-shadow:0 2px 6px #040519"><strong style="color:#a8f5ff;letter-spacing:.16em;font-size:.84em" id="phaseUi"></strong><div style="font-size:clamp(1.3rem,4vw,2.4rem);font-weight:750;color:white">${esc(name)}</div></div>
 <button style="position:absolute;bottom:5%;right:5%;color:white;background:#192440;border:1px solid #bfcdff">Skip flight →</button><div id="lineUi" style="position:absolute;bottom:0;width:100%;height:4px;transform-origin:left;background:#bafaff"></div>`;
 const notifyHost=flying=>{if(parent!==window)parent.postMessage({atlasMsg:'transferUi',flying},'*')};
 document.body.append(node);if(inward)node.querySelector("svg").style.transform="scaleX(-1)";node.dataset.direction=inward?"inward":"outward";node.dataset.world=variant;node.showModal();notifyHost(true);
 let raf,done=false,elapsed=0,last,launch=false,touch=false,prep;
 const _cache=Object.create(null);const el=id=>_cache[id]||(_cache[id]=node.querySelector('#'+id+'Ui'));['ground','moonBody','dust','warpBurst','surprise','ship','fire','pilot','crew'].forEach(k=>{const g=el(k);if(g){g.style.willChange='transform,opacity';g.setAttribute('shape-rendering','optimizeSpeed')}});
 const move=(id,x,y,r=0,s=1,sx=null)=>el(id).setAttribute('transform',sx===null?`translate(${x} ${y}) rotate(${r}) scale(${s})`:`translate(${x} ${y}) rotate(${r}) scale(${sx} ${s})`);
 function finish(){if(done)return;done=true;cancelAnimationFrame(raf);cancelAnimationFrame(prep);motionMedia.removeEventListener('change',finish);node.close();node.remove();transition=false;try{arrive()}finally{landingUi=null;notifyHost(false)}}
 node.querySelector('button').onclick=finish;node.oncancel=finish;motionMedia.addEventListener('change',finish);
 if(!home)prep=requestAnimationFrame(()=>{if(!done)prepareUi(dest)});
 else prep=requestAnimationFrame(()=>{if(!done)document.fonts?.load('700 1.5rem '+getComputedStyle(document.body).fontFamily).catch(()=>{})});
 const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>x*x*(3-2*x);
 function frame(now){
  if(done)return;
  elapsed+=Math.min(85,now-(last??now));last=now;
  const t=elapsed/time;if(t>=1||!travelAllowed())return finish();
  el('line').style.transform='scaleX('+t+')';

  if(deepArrival){
   // Deep-space arrival: skip boarding & lift-off, descend from space onto the planet
   const approach=clamp(t/.38),down=clamp((t-.38)/.40),out=clamp((t-.78)/.20);
   const stage=t<.38?'DEEP SPACE APPROACH':t<.78?'LANDING':'TOUCHDOWN';
   if(el('phase').textContent!==stage)el('phase').textContent=stage;
   if(approach>0&&!launch){launch=true;AtlasClient.sound('rocketLaunch')}
   if(down===1&&!touch){touch=true;AtlasClient.sound('rocketLand')}
   const eApp=ease(approach),eDown=ease(down);
   move('ground',0,350*(1-eDown));
   move('moonBody',760-140*eApp,210+20*eApp,0,0.45+0.42*eApp*(1-eDown*0.7));
   move('dust',-220*eApp,0);el('dust').style.opacity=1-eDown;
   move('surprise',1120-1280*eApp,90+240*eApp,0);el('surprise').style.opacity=Math.sin(approach*Math.PI);
   const sx=140+360*eApp;
   const sy=110+145*eApp+96*eDown;
   const sr=(1-eDown)*(52-24*eApp);
   const sc=0.95+0.90*eDown;
   move('ship',sx,sy,sr,sc);
   el('fire').style.opacity=down<1?1:0;
   el('fire').setAttribute('transform','translate(0 31) scale(1 '+(.8+.14*Math.sin(now/38))+') translate(0 -31)');
   el('pilot').setAttribute('transform','rotate('+(-sr)+' 0 -9)');
   el('pilot').style.opacity=out<0.05?1:0;
   const q=out?1-out:1;
   move('crew',500-(1-q)*135,400-67*Math.sin(q*Math.PI)-50*q,8*Math.sin(q*13),.82-.57*q);
   el('crew').style.opacity=out>0?clamp((1-q)*7):0;
   raf=requestAnimationFrame(frame);return;
  }

  if(home){
   // Special final-planet -> Mission Log victory warp into deep space (no landing)
   const walk=clamp(t/.20),up=clamp((t-.20)/.28),warp=clamp((t-.48)/.52);
   const stage=t<.20?'BOARDING':t<.48?'VICTORY LIFT-OFF':'WARP TO MISSION LOG';
   if(el('phase').textContent!==stage)el('phase').textContent=stage;
   if(up>0&&!launch){launch=true;AtlasClient.sound('rocketLaunch')}
   const eUp=ease(up),eWarp=ease(warp);
   move('ground',0,420*eUp*eUp);
   move('moonBody',790-260*eWarp,230-70*eUp,0,0.65+0.25*eUp);
   el('moonBody').style.opacity=clamp(1-eWarp*1.3);
   move('dust',-340*eWarp,-120*eWarp);el('dust').style.opacity=clamp(eUp+eWarp);
   el('warpBurst').style.opacity=clamp(eWarp*1.35);
   el('warpBurst').setAttribute('transform',`translate(500 280) rotate(${warp*72}) scale(${0.4+eWarp*1.75})`);
   move('surprise',500,280,t*240,0.65+eWarp*1.35);
   el('surprise').style.opacity=clamp(eUp*0.7+Math.sin(warp*Math.PI));
   // Rocket blasts upward and streaks off toward the golden starburst
   const shipY=351-120*eUp-390*(warp*warp);
   const shipX=500+Math.sin(warp*Math.PI*2)*24;
   const shipScale=Math.max(0.25,1.85-0.75*eUp-0.85*eWarp);
   const shipRot=Math.sin(warp*Math.PI)*18;
   move('ship',shipX,shipY,shipRot,shipScale);
   el('fire').style.opacity=up>0?1:0;
   el('fire').setAttribute('transform','translate(0 31) scale('+(1+0.45*eWarp)+' '+(0.95+1.1*eWarp+0.18*Math.sin(now/28))+') translate(0 -31)');
   el('pilot').setAttribute('transform','rotate('+(-shipRot)+' 0 -9)');
   el('pilot').style.opacity=walk===1?1:0;
   move('crew',500-(1-walk)*135,400-67*Math.sin(walk*Math.PI)-50*walk,8*Math.sin(walk*13),.82-.57*walk);
   el('crew').style.opacity=clamp((1-walk)*7);
   raf=requestAnimationFrame(frame);return;
  }

  // Standard planet-to-planet flight with subtle ~40% non-repeating stunts
  const walk=clamp(t/.17),up=clamp((t-.18)/.23),cruise=clamp((t-.41)/.21),down=clamp((t-.62)/.22),out=clamp((t-.84)/.135),bank=ease(up)-ease(down);
  const stage=t<.17?'BOARDING':t<.41?'LIFT-OFF':t<.62?'IN TRANSIT':t<.84?'APPROACH':'TOUCHDOWN';
  if(el('phase').textContent!==stage)el('phase').textContent=stage;
  if(up&&!launch){launch=true;AtlasClient.sound('rocketLaunch')}
  if(down===1&&!touch){touch=true;AtlasClient.sound('rocketLand')}
  move('ground',0,350*(up*up-(1-(1-down)**2)));if(cruise)el('rim').setAttribute('stop-color',colour);
  move('moonBody',805-580*ease(cruise),235-(48+variant*10)*bank,0,.55+(.61+variant*.07)*bank);
  move('dust',-200*cruise,0);el('dust').style.opacity=bank;
  move('surprise',1150-1300*cruise,85+300*cruise,0);el('surprise').style.opacity=Math.sin(cruise*Math.PI);

  let shipX=500+Math.sin(2*Math.PI*cruise-Math.PI)*(-35-variant*5);
  let shipY=351-86*bank+(10+variant*7)*Math.sin(cruise*Math.PI);
  let shipR=86*bank;
  let shipS=1.85-.62*bank;
  let shipSX=null;

  if(stunt==='arc'&&cruise>0&&cruise<1){
   shipY-=58*Math.sin(cruise*Math.PI*2);
   shipR+=18*Math.cos(cruise*Math.PI*2);
  }else if(stunt==='loop'&&cruise>0&&cruise<1){
   const a=cruise*Math.PI*2;
   shipX+=62*Math.sin(a);
   shipY-=62*(1-Math.cos(a));
   shipR-=cruise*360;
  }else if(stunt==='roll'&&cruise>0&&cruise<1){
   const rollSpin=Math.cos(cruise*Math.PI*2);
   shipSX=shipS*(0.32+0.68*Math.abs(rollSpin))*(rollSpin<0?-1:1);
   shipY-=18*Math.sin(cruise*Math.PI);
  }

  move('ship',shipX,shipY,shipR,shipS,shipSX);
  el('fire').style.opacity=up>0&&down<1?1:0;el('fire').setAttribute('transform','translate(0 31) scale(1 '+(.8+.14*Math.sin(now/38))+') translate(0 -31)');
  el('pilot').setAttribute('transform','rotate('+(-shipR)+' 0 -9)');el('pilot').style.opacity=walk===1&&!out?1:0;
  const q=out?1-out:walk;
  const crewRot=(stunt==='flip'&&!out&&walk>0&&walk<1)?(walk*360):(8*Math.sin(q*13));
  const crewArc=(stunt==='flip'&&!out)?95:67;
  move('crew',500-(1-q)*135,400-crewArc*Math.sin(q*Math.PI)-50*q,crewRot,.82-.57*q);
  el('crew').style.opacity=clamp((1-q)*7);
  raf=requestAnimationFrame(frame)
 }
 frame(performance.now())
}
// The host owns the return veil, including the progress flush on older editions.
document.addEventListener('DOMContentLoaded',()=>{
 if(parent===window)return;
 if(typeof returnAtlas==='function')returnAtlas=function(){
  save();stop();if(!AtlasClient.returnToAtlas())location.href='../../Atlas.html'
 };
 document.addEventListener('click',e=>{
  if(e.target.closest('.quickRadioTrigger')){e.preventDefault();e.stopImmediatePropagation();parent.postMessage({miniRadio:true},'*')}
 },true)
},{once:true});
