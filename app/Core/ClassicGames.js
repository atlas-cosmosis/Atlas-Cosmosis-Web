/* Arcade presentation: explicit outcome events, no gameplay state or extra audio engine.
   Generated into exclusive documents by Build_Exclusive_Layouts.py. */
const ArcadeFeedback = (() => {
  const targets = Object.freeze({
    lost: ['.radioScreen', '#transFeedback21 .radioAnswer'],
    nova: ['.gameStage', '#novaScore'],
    recall: ['.hudUi', '.flashGem'],
    error: ['.chipHolder', '#errorFeedback21 .compactFeedback', '#integrity23'],
    courier: ['.courierDest', '#courierFeedback23'],
    defence: ['.gameScene', '#feedback21 .feedbackUi'],
    speed: ['.gameScene', '#feedback21 .feedbackUi'],
    memory: ['#matchMsg21', '.matrixTile.matched:last-of-type'],
    ball: ['#breakerInfo', '#breakerScore'],
    challenge: ['.missionSegments', '.missionExplanation'],
    'body-in-crisis': ['.cwnLower', '.notice'],
    microcosmos: ['.microPortalLabel[data-result]', '#microNote'],
    'neural-override': ['.scene', '.notice'],
    'dr-cosmos': ['.scene', '#bioNotice'],
    'skeleton-assembly': ['.boneWorkspace', '.notice'],
    'cosmos-world-news': ['.cwnLower', 'section .good, section .bad'],
    'atmospheric-control': ['#skyview', '#metrics'],
    'gaia-protocol': ['svg.scene', 'main>section>p:first-child'],
    'harvest-2100': ['svg.scene', 'main>section>p:first-child'],
    'last-habitat': ['.tiles', 'main>section>p:first-child'],
    'flood-forecast': ['.weatherScreen', '.forecastQuestion .notice, .forecastQuestion .good, .forecastQuestion .bad'],
    'catchment-commander': ['.scene', '.notice'],
    'coastal-commander': ['.scene', '.notice'],
    'echoes-of-earth': ['.scene', '.notice'],
    'water-odyssey': ['.scene', '.notice'],
    'carbon-corridor': ['canvas', '.hud'],
    'trophic-pulse': ['canvas', '.hud'],
    'greenwash-detector': ['.desk', '.stamp'],
    'offset-syndicate': ['.market', '.news'],
    'cosmos-ecology-news': ['#deskPanel', '.ticker'],
    'corridor-run': ['#cv', '.topbar'],
    'canopy-web': ['#cv', '#statusMsg'],
    'field-audit': ['#desk', '#fb'],
    'reserve-ledger': ['#marketPanel', '#newsBanner']
  });
  const visualModes = Object.freeze({lost:'signal',error:'signal',nova:'flight',speed:'flight',courier:'flight',defence:'impact',ball:'impact',recall:'discovery',memory:'discovery',challenge:'signal','body-in-crisis':'signal','cosmos-world-news':'signal','flood-forecast':'signal',microcosmos:'flight','neural-override':'signal','dr-cosmos':'impact','skeleton-assembly':'discovery','atmospheric-control':'environment','gaia-protocol':'environment','harvest-2100':'environment','last-habitat':'environment','catchment-commander':'environment','coastal-commander':'environment','echoes-of-earth':'discovery','water-odyssey':'environment','carbon-corridor':'flight','trophic-pulse':'environment','greenwash-detector':'signal','offset-syndicate':'discovery','cosmos-ecology-news':'signal','corridor-run':'flight','canopy-web':'environment','field-audit':'signal','reserve-ledger':'discovery'});
  const active = new WeakMap();
  const previous = new WeakMap();
  function clear(root) {
    if (!root) return;
    for (const el of previous.get(root) || []) { active.get(el)?.cancel(); delete el.dataset.arcadeOutcome; delete el.dataset.arcadeMode; }
    previous.delete(root);
  }
  function show(root, game, kind, reduced=false) {
    if (!root || !targets[game]) return;
    // Let the existing renderer commit feedback before decorating it.
    queueMicrotask(() => {
      if (!root.isConnected || root.closest('[hidden]')) return;
      clear(root);
      const result = root.querySelector('.resultUi,.missionReport,.bigResult,.board.result,.arcadeDebrief');
      const selectors = result ? [] : targets[game];
      const elements = result ? [result] : [...new Set(selectors.map(s => root.querySelector(s)).filter(Boolean))];
      previous.set(root, elements);
      const color = kind === 'good' ? '#9cebd2' : kind === 'bad' ? '#efa7b5' : '#a9d9f4';
      for (const el of elements) {
        el.dataset.arcadeOutcome = kind; el.dataset.arcadeMode = visualModes[game];
        if (reduced || document.body.classList.contains('calm') || state.prefs.gameTransitions!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches || !el.animate) continue;
        // Inset pulse: no transform, text shift, hitbox change or layout allocation.
        // A single finite animation per target, replacing any preceding cue.
        const mode = visualModes[game];
        const frames = kind === 'good' && (mode === 'signal' || mode === 'discovery')
          ? [{outline: '2px solid transparent', outlineOffset: '-2px', filter:'brightness(1)'},
             {outline: `3px solid ${color}`, outlineOffset: '-3px', filter:'brightness(1.16)', offset:.20},
             {outline: `1px solid ${color}`, outlineOffset: '-1px', filter:'brightness(1.04)', offset:.64},
             {outline: '2px solid transparent', outlineOffset: '-2px', filter:'brightness(1)'}]
          : [{outline: '2px solid transparent', outlineOffset: '-2px'},
             {outline: `3px solid ${color}`, outlineOffset: '-3px', offset:.22},
             {outline: '2px solid transparent', outlineOffset: '-2px'}];
        const animation = el.animate(frames, {duration: kind === 'good' ? 740 : 420, easing:'ease-out'});
        active.set(el, animation);
      }
    });
  }
  return Object.freeze({show,clear});
})();
;
function recordArcade(key,n){state.arcadeScores??={};state.arcadeScores[key]=Math.max(state.arcadeScores[key]||0,n);save()}
function gameShell(title,html,checkpoint){
 modalShell(title,html,false);const d=$('modal').querySelector('.dialog');d.classList.add('arcade','flightArcade');arcadeOpen=true;const head=d.querySelector('.dialoghead');const back=document.createElement('button');back.id='arcadeBack';back.textContent='← Arcade';back.onclick=()=>showBreak(checkpoint);head.prepend(back);head.querySelector('h2').classList.add('centerGameTitle');const controls=d.querySelector('.arcadecontrols'),hud=d.querySelector('.arcadehud');if(controls&&hud){controls.append(hud);d.classList.add('compactGame13');if(title==='Nova Run')d.classList.add('novaDeck13')}
}
function gameHUD(key){return `<div class="arcadehud"><strong id="${key}Score">Score 0</strong><span id="${key}Lives">3 lives · Level 1</span><span id="${key}Best">Best ${state.arcadeScores?.[key]||0}</span><span class="missionMeter"><span id="${key}MeterLabel">${key==='breaker'?'Sectors':'Power cells'}</span><progress id="${key}Meter" max="${key==='breaker'?7:3}" value="0"></progress></span></div>`}
function paintGameStars(ctx,W,H){window.AtlasCanvasKit.paintStars(ctx,W,H)}
function releaseGameBackdrop(ctx){window.AtlasCanvasKit.releaseBackdrop(ctx)}
function gameStars(ctx,W,H){window.AtlasCanvasKit.drawStars(ctx,W,H)}
function wrapGameText(ctx,text,maxWidth){return window.AtlasCanvasKit.wrapText(ctx,text,maxWidth)}
function drawBurst(ctx,particles,dt){return window.AtlasCanvasKit.drawBurst(ctx,particles,dt)}
function burstAt(x,y,c){return window.AtlasCanvasKit.burstAt(x,y,c)}
function arcadeFrame(cv,renderFrame,onHide,extraCleanup){arcadeCleanup=window.AtlasCanvasKit.loop(cv,renderFrame,onHide,extraCleanup)}

function gameOverlay(field,buttonId,label){const wrap=field.parentElement.classList.contains('gameStage')?field.parentElement:document.createElement('div');wrap.className='gameStage';if(field.parentElement!==wrap){field.before(wrap);wrap.append(field)}const overlay=document.createElement('div');overlay.className='gameOverlay';overlay.innerHTML=`<div class="gameCenter"><div class="gamePrompt"></div><button class="primary gameStart">${label}</button></div>`;wrap.append(overlay);const btn=overlay.querySelector('button');btn.onclick=()=>$(buttonId).click();return {wrap,overlay,btn,prompt:overlay.querySelector('.gamePrompt'),show(text,message=''){overlay.hidden=false;btn.hidden=false;btn.textContent=text;this.prompt.textContent=message},hide(){overlay.hidden=true},message(text){overlay.hidden=false;btn.hidden=true;this.prompt.textContent=text}}}
function arcadeSound(kind){if(window.AtlasGameBridge)window.AtlasGameBridge.sfx(kind)}

// Measure the actual game field, not the window or its temporary opening geometry.
function nativeField(field, resize){return window.AtlasCanvasKit.observeField(field, resize)}
function orbitBreaker(checkpoint,initialDifficulty='normal'){
 const terms=chapterTerms(),all=terms.all,preferred=AtlasReplay.universal('ball',all,Math.min(8,all.length));if(!all.length){gameShell('Comet Break','<p>Visit a learning page to unlock vocabulary.</p>',checkpoint);return}let used=new Set(),deck=[];
 gameShell('Comet Break',`${gameHUD('breaker')}<div id="breakerInfo" class="arcadequestion stableInfo" aria-live="polite"></div><canvas id="breakerCanvas" class="arcadecanvas" width="720" height="340" aria-label="Comet Break vocabulary breaker"></canvas><div class="arcadecontrols"><button id="moveL">◀ Left</button><button id="launch" class="primary">Launch comet</button><button id="moveR">Right ▶</button><button id="breakerReset">Reset</button></div>`,checkpoint);
 const cv=$('breakerCanvas');const ballInfo=$('breakerInfo');ballInfo.classList.add('ballClue','fixedClue3');ballInfo.textContent='Break a crystal to reveal its definition.';const ctx=cv.getContext('2d');let W=720,H=340,PW=112,PY=314,R=11,PH=12,portrait=false,travelScale=1,dpr=1;const ballLogo=new Image();ballLogo.src=LOGO.match(/href="([^"]+)"/)[1];
 let paddle=(W-PW)/2,paddleVel=0,paddleFlash=0,paddleFlashX=W/2,x=W/2,y=PY-R-1,vx=110,vy=-190,lives=3,score=0,level=1,streak=0,bricks=[],hazards=[],paddleShrunk=false,basePW=112,particles=[],shards=[],rings=[],wallSparks=[],trail=[],ballHalo=0,ballHaloColor='#ff9a3c',playing=false,docked=true,ended=false,won=false,dir=0,started=false,intro=0,elapsed=0,difficulty=initialDifficulty;
 const starHash=n=>{const v=Math.sin(n)*43758.5453123;return v-Math.floor(v)};const stars=Array.from({length:72},(_,i)=>({rx:starHash(i*127.1+19.37),ry:starHash(i*269.5+47.83),r:.65+starHash(i*71.3+5.1)*1.45,spd:3.5+starHash(i*43.7+11.9)*10,phase:starHash(i*97.2+3.3)*Math.PI*2,sparkle:i%9===0,tint:i%7===0?'#83d4de':(i%11===0?'#c4a5ff':'#f2f7ff')}));
 const overlay=gameOverlay(cv,"launch","Launch comet");const difficultyPick=document.createElement("select");difficultyPick.id="ballDifficulty";difficultyPick.setAttribute("aria-label","Comet Break difficulty");difficultyPick.innerHTML="<option value=normal>Normal</option><option value=hard>Hard · +25% speed</option>";overlay.overlay.querySelector(".gameCenter").prepend(difficultyPick);const happy=document.createElement("img");happy.className="ballHappy";happy.alt="Happy Cosmos";happy.src=art.happy;overlay.overlay.querySelector(".gameCenter").prepend(happy);overlay.wrap.after(ballInfo);overlay.wrap.classList.add('nativeField');ballInfo.hidden=false;difficultyPick.value=difficulty;difficultyPick.onchange=()=>{difficulty=difficultyPick.value;hud()};
 function reducedFx(){return state.prefs.motion===false||!!state.prefs.calm}
 function bestKey(){return difficulty==="hard"?"breakerHard":"breaker"}
 function speedFactor(){return travelScale*(difficulty==="hard"?1.25*1.1**(level-1):1)}
 function pulseClue(color){ballInfo.style.setProperty('--ball-accent',color||'#83d4de');ballInfo.classList.remove('ball-clue-pulse','ball-clue-sweep');void ballInfo.offsetWidth;ballInfo.classList.add('ball-clue-pulse');if(!reducedFx())ballInfo.classList.add('ball-clue-sweep')}
 function warpWave(){ballInfo.classList.add("clueIdle3");ballInfo.classList.remove('ball-clue-pulse','ball-clue-sweep');ballInfo.style.setProperty('--ball-accent','#83d4de');ballInfo.textContent='Break a crystal to reveal its definition.';started=true;docked=false;playing=false;intro=1.8;trail=[];overlay.hide();difficultyPick.hidden=true;happy.hidden=true;arcadeSound('ballWarp');vx=(100+level*8)*speedFactor();vy=(-185-level*7)*speedFactor();$("launch").textContent="Pause"}
 function makeBricks(){bricks=[];let rows=level+1,columns=4,total=rows*columns;let fresh=shuffle((level===1?preferred:all).filter(q=>!used.has(q.term)));if(!fresh.length)fresh=shuffle(all.filter(q=>!used.has(q.term)));let added=fresh.slice(0,level===1?Math.min(4,fresh.length):Math.min(2,fresh.length));added.forEach(q=>used.add(q.term));deck=shuffle([...deck,...added]);if(!deck.length)deck=shuffle(all).slice(0,1);let picks=[...added];while(picks.length<total){let round=shuffle(deck);picks.push(...round.slice(0,total-picks.length))}picks=shuffle(picks);bricks=picks.map((q,i)=>({q,on:true,hazard:false,glintPhase:(Math.floor(i/columns)*1.35+(i%columns)*.85),c:['#bda4f4','#83d4de','#f4ca85','#a4ddb5'][(Math.floor(i/columns)+i%columns)%4]}));const hzCount=Math.min(6,level,bricks.length);shuffle(bricks.map((_,i)=>i)).slice(0,hzCount).forEach(idx=>{bricks[idx].hazard=true});hazards=[];paddleShrunk=false;applyPaddleWidth();placeBricks()}
 function placeBricks(){const cols=(portrait&&W<540)?3:4,rows=Math.max(1,Math.ceil(bricks.length/cols)),gap=Math.max(5,Math.min(12,W*.012)),margin=Math.max(10,Math.min(26,W*.022)),top=Math.max(12,H*.032),maxGridH=H*(portrait?.48:.44),rh=Math.min(maxGridH/rows,portrait?Math.max(38,H*.105):Math.max(32,H*.115)),w=(W-2*margin-(cols-1)*gap)/cols;for(let i=0;i<bricks.length;i++){const row=Math.floor(i/cols),col=i%cols,inRow=row===rows-1?(bricks.length-row*cols):cols,rowOffset=inRow<cols?((cols-inRow)*(w+gap))/2:0;Object.assign(bricks[i],{x:margin+rowOffset+col*(w+gap),y:top+row*rh,w,h:Math.max(18,rh-gap*.65)})}let bottom=Math.max(top,...bricks.map(b=>b.y+b.h));travelScale=Math.max(.58,(PY-R*2-bottom)/220)}
 function resizeCourt(w,h){let oldW=W,oldH=H,oldScale=travelScale,oldPW=PW,oldPY=PY;W=w;H=h;portrait=(h>w*1.04)||(innerHeight>innerWidth&&w<640);R=portrait?Math.min(18,Math.max(11,W*.032)):Math.min(14,Math.max(9,Math.min(W,H)*.028));const minPW=portrait?48:64;const roundScale=Math.max(0.68,1-(level-1)*0.045);basePW=Math.max(minPW,(portrait?Math.min(W*.34,Math.max(76,W*.26)):Math.min(W*.22,Math.max(92,W*.15)))*roundScale);PW=paddleShrunk?Math.max(minPW,Math.round(basePW*0.5)):basePW;PH=portrait?Math.max(13,Math.min(16,H*.024)):Math.max(11,Math.min(14,H*.028));PY=H-PH-Math.max(10,H*.028);dpr=Math.min(window.devicePixelRatio||1,2);cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);placeBricks();paddle=Math.max(6,Math.min(W-PW-6,(paddle+oldPW/2)/oldW*W-PW/2));x=Math.max(R+6,Math.min(W-R-6,x/oldW*W));y=Math.max(R+6,Math.min(PY-R,y/Math.max(1,oldPY)*PY));if(docked){x=paddle+PW/2;y=PY-R-1}for(const hz of hazards){
   hz.x*=W/Math.max(1,oldW);hz.y*=PY/Math.max(1,oldPY);
   hz.vy=Math.max(58,H*.18);hz.r=Math.max(9,R*.82)
  }vx*=travelScale/oldScale;vy*=travelScale/oldScale;particles=[];shards=[];rings=[];wallSparks=[];trail=[];cv.dataset.orientation=portrait?'portrait':'landscape';cv.dataset.ballRadius=R;cv.dataset.paddleWidth=PW;cv.dataset.blockHeight=bricks[0]?.h||0;cv.dataset.travelScale=travelScale;draw(0)}
 function applyPaddleWidth(){const minPW=portrait?48:64,roundScale=Math.max(0.68,1-(level-1)*0.045);basePW=Math.max(minPW,(portrait?Math.min(W*.34,Math.max(76,W*.26)):Math.min(W*.22,Math.max(92,W*.15)))*roundScale);const cx=paddle+PW/2;PW=paddleShrunk?Math.max(minPW,Math.round(basePW*0.5)):basePW;paddle=Math.max(6,Math.min(W-PW-6,cx-PW/2))}
 function ready(){docked=true;playing=false;trail=[];x=paddle+PW/2;y=PY-R-1;vx=(100+level*8)*speedFactor();vy=(-185-level*7)*speedFactor();$('launch').textContent=started?'Resume':'Launch comet';overlay.show(started?'Resume':'Launch comet','');ballInfo.classList.add("clueIdle3")}
 function hud(){$('breakerScore').textContent='Score '+score;$('breakerLives').textContent=lives+' lives · Level '+level;$('breakerBest').textContent='Best '+(state.arcadeScores?.[bestKey()]||0);const m=$('breakerMeter');if(m){m.value=level-1;m.setAttribute('aria-label','Sectors cleared')}}
 function spawnWallSpark(sx,sy,nx,ny){wallSparks.push({x:sx,y:sy,nx,ny,life:1});if(reducedFx())return;for(let i=0;i<5;i++){const a=Math.atan2(ny,nx)+(Math.random()-.5)*1.4,sp=55+Math.random()*90;shards.push({x:sx,y:sy,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,size:2.2+Math.random()*1.8,rot:0,vrot:0,life:.7,c:'#83d4de',diamond:false})}}
 function hexPath(bx,by,bw,bh,cut){ctx.beginPath();ctx.moveTo(bx+cut,by);ctx.lineTo(bx+bw-cut,by);ctx.lineTo(bx+bw,by+bh*.5);ctx.lineTo(bx+bw-cut,by+bh);ctx.lineTo(bx+cut,by+bh);ctx.lineTo(bx,by+bh*.5);ctx.closePath()}
 function draw(dt){
  const rf=reducedFx();
  ctx.setTransform(dpr,0,0,dpr,0,0);
  // 1. Deep-space nebula + drifting twinkling stars + luminous rails
  const bg=ctx.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#070c1b');bg.addColorStop(.55,'#0d1633');bg.addColorStop(1,'#060b18');ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
  const nebR=Math.max(W,H)*.38;
  const neb1=ctx.createRadialGradient(W*.22,H*.26,10,W*.22,H*.26,nebR);neb1.addColorStop(0,'rgba(148,108,248,0.22)');neb1.addColorStop(1,'rgba(148,108,248,0)');ctx.fillStyle=neb1;ctx.fillRect(0,0,W,H);
  const neb2=ctx.createRadialGradient(W*.78,H*.24,10,W*.78,H*.24,nebR*.92);neb2.addColorStop(0,'rgba(88,212,226,0.16)');neb2.addColorStop(1,'rgba(88,212,226,0)');ctx.fillStyle=neb2;ctx.fillRect(0,0,W,H);
  for(let i=0;i<stars.length;i++){const s=stars[i];if(!rf){s.ry+=(s.spd*dt)/Math.max(200,H);if(s.ry>1.02){s.ry=-.02;s.rx=starHash(i*127.1+elapsed*13.7)}}const sx=s.rx*W,sy=s.ry*H,tw=rf?.58:.32+.62*(.5+.5*Math.sin(elapsed*2.2+s.phase));ctx.globalAlpha=tw;ctx.fillStyle=s.tint;if(s.sparkle){const arm=s.r*2.6;ctx.beginPath();ctx.moveTo(sx,sy-arm);ctx.lineTo(sx+s.r*.45,sy-s.r*.45);ctx.lineTo(sx+arm,sy);ctx.lineTo(sx+s.r*.45,sy+s.r*.45);ctx.lineTo(sx,sy+arm);ctx.lineTo(sx-s.r*.45,sy+s.r*.45);ctx.lineTo(sx-arm,sy);ctx.lineTo(sx-s.r*.45,sy-s.r*.45);ctx.closePath();ctx.fill()}else{ctx.beginPath();ctx.arc(sx,sy,s.r,0,Math.PI*2);ctx.fill()}}ctx.globalAlpha=1;
  ctx.save();const railGrad=ctx.createLinearGradient(0,0,W,0);railGrad.addColorStop(0,'rgba(131,212,222,0.58)');railGrad.addColorStop(.5,'rgba(189,164,244,0.44)');railGrad.addColorStop(1,'rgba(131,212,222,0.58)');ctx.strokeStyle=railGrad;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(4,H-10);ctx.lineTo(4,12);ctx.quadraticCurveTo(4,4,12,4);ctx.lineTo(W-12,4);ctx.quadraticCurveTo(W-4,4,W-4,12);ctx.lineTo(W-4,H-10);ctx.stroke();for(const [nx,ny] of [[8,8],[W-8,8],[4,H-14],[W-4,H-14]]){ctx.fillStyle='#83d4de';ctx.beginPath();ctx.arc(nx,ny,2.4,0,Math.PI*2);ctx.fill()}ctx.restore();
  for(let i=wallSparks.length-1;i>=0;i--){const ws=wallSparks[i];ws.life-=dt*3.4;if(ws.life<=0){wallSparks.splice(i,1);continue}ctx.save();ctx.globalAlpha=ws.life;ctx.strokeStyle='#8ef2ff';ctx.lineWidth=2.4;const rad=8+(1-ws.life)*24,ang=Math.atan2(ws.ny,ws.nx);ctx.beginPath();ctx.arc(ws.x,ws.y,rad,ang-.9,ang+.9);ctx.stroke();ctx.restore()}
  // 4. Faceted hexagonal crystals with inner bevel, sheen glint, and readable pill label
  for(const b of bricks){if(!b.on)continue;const cut=Math.min(11,Math.max(6,b.h*.28));ctx.save();if(b.hazard&&!rf){const hp=0.45+0.45*Math.sin(elapsed*6.2+b.glintPhase);ctx.save();ctx.shadowColor='#ff4d4d';ctx.shadowBlur=10+hp*12;ctx.strokeStyle=`rgba(255,95,72,${0.55+hp*0.4})`;ctx.lineWidth=2.6;hexPath(b.x-2,b.y-2,b.w+4,b.h+4,cut+1);ctx.stroke();ctx.restore()}else if(b.hazard){ctx.save();ctx.strokeStyle='#ff6b4a';ctx.lineWidth=2.4;hexPath(b.x-2,b.y-2,b.w+4,b.h+4,cut+1);ctx.stroke();ctx.restore()}hexPath(b.x,b.y,b.w,b.h,cut);const g=ctx.createLinearGradient(b.x,b.y,b.x,b.y+b.h);g.addColorStop(0,b.hazard?'#ff865e':b.c);g.addColorStop(1,'rgba(18,28,56,0.92)');ctx.fillStyle=g;ctx.fill();ctx.save();ctx.clip();hexPath(b.x+3,b.y+3,b.w-6,b.h-6,Math.max(4,cut-2));ctx.fillStyle='rgba(9,15,34,0.42)';ctx.fill();ctx.fillStyle='rgba(255,255,255,0.22)';ctx.fillRect(b.x+cut,b.y+1,b.w-cut*2,2.5);if(!rf){const sweep=((elapsed*.42+b.glintPhase)%4.1);if(sweep<1.1){const gx=b.x-22+(sweep/1.1)*(b.w+44),sh=ctx.createLinearGradient(gx-16,b.y,gx+16,b.y+b.h);sh.addColorStop(0,'rgba(255,255,255,0)');sh.addColorStop(.5,'rgba(255,255,255,0.26)');sh.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=sh;ctx.fillRect(b.x,b.y,b.w,b.h)}}ctx.restore();hexPath(b.x,b.y,b.w,b.h,cut);ctx.strokeStyle=b.c;ctx.lineWidth=1.35;ctx.stroke();const fSize=Math.max(10,Math.min(15,b.h*.44));ctx.font=`700 ${fSize}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';let labelKey=ctx.font+'|'+Math.round(b.w)+'|'+b.q.term;if(b.labelKey!==labelKey){b.labelKey=labelKey;b.labelLines=wrapGameText(ctx,b.q.term,b.w-cut*2-6).slice(0,2)}let lines=b.labelLines;const maxLW=Math.max(...lines.map(l=>ctx.measureText(l).width));const pillW=Math.min(b.w-cut*1.7,maxLW+16),pillH=Math.min(b.h-8,lines.length*(fSize+2)+6),pillX=b.x+(b.w-pillW)/2,pillY=b.y+(b.h-pillH)/2;ctx.fillStyle='rgba(6,11,25,0.74)';ctx.beginPath();ctx.roundRect(pillX,pillY,pillW,pillH,6);ctx.fill();ctx.fillStyle='#f4f8ff';lines.forEach((line,i)=>ctx.fillText(line,b.x+b.w/2,b.y+b.h/2+(i-(lines.length-1)/2)*Math.min(14,b.h*.38)+.5,b.w-cut*2-8));ctx.restore()}
  // Shatter rings + diamond shards + existing burst particles
  for(let i=rings.length-1;i>=0;i--){const rg=rings[i];rg.life-=dt*2.8;if(rg.life<=0){rings.splice(i,1);continue}ctx.save();ctx.globalAlpha=rg.life*.8;ctx.strokeStyle=rg.c;ctx.lineWidth=2.2;ctx.beginPath();ctx.arc(rg.x,rg.y,rg.r+(1-rg.life)*(rg.maxR-rg.r),0,Math.PI*2);ctx.stroke();ctx.restore()}
  for(let i=shards.length-1;i>=0;i--){const s=shards[i];s.life-=dt*1.9;if(s.life<=0){shards.splice(i,1);continue}s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=120*dt;s.rot+=s.vrot*dt;ctx.save();ctx.globalAlpha=Math.max(0,s.life);ctx.translate(s.x,s.y);ctx.rotate(s.rot);ctx.fillStyle=s.c;if(s.diamond){ctx.beginPath();ctx.moveTo(0,-s.size);ctx.lineTo(s.size*.7,0);ctx.lineTo(0,s.size);ctx.lineTo(-s.size*.7,0);ctx.closePath();ctx.fill()}else{ctx.beginPath();ctx.arc(0,0,s.size*.55,0,Math.PI*2);ctx.fill()}ctx.restore()}
  particles=drawBurst(ctx,particles,dt);
  // 3. Energy deflector paddle with end-cap nodes, side thrusters, and bounce ripple
  ctx.save();
  if(!rf&&Math.abs(paddleVel)>28){const mr=paddleVel>0,fl=Math.min(24,10+Math.abs(paddleVel)*.025),fx=mr?paddle-2:paddle+PW+2,fd=mr?-1:1,tg=ctx.createLinearGradient(fx,PY+PH/2,fx+fd*fl,PY+PH/2);tg.addColorStop(0,'rgba(131,212,222,0.85)');tg.addColorStop(.5,'rgba(189,164,244,0.45)');tg.addColorStop(1,'rgba(131,212,222,0)');ctx.fillStyle=tg;ctx.beginPath();ctx.moveTo(fx,PY+2.5);ctx.lineTo(fx+fd*fl,PY+PH/2);ctx.lineTo(fx,PY+PH-2.5);ctx.closePath();ctx.fill()}
  const hull=ctx.createLinearGradient(paddle,PY,paddle,PY+PH);hull.addColorStop(0,'#24355e');hull.addColorStop(.55,'#14203d');hull.addColorStop(1,'#0b1226');ctx.fillStyle=hull;ctx.strokeStyle='rgba(131,212,222,0.65)';ctx.lineWidth=1.25;ctx.beginPath();ctx.roundRect(paddle,PY,PW,PH,PH/2);ctx.fill();ctx.stroke();
  ctx.shadowColor='#6effd8';ctx.shadowBlur=12;const core=ctx.createLinearGradient(paddle+10,PY,paddle+PW-10,PY);core.addColorStop(0,'#83d4de');core.addColorStop(.5,'#b7ffea');core.addColorStop(1,'#83d4de');ctx.fillStyle=core;ctx.beginPath();ctx.roundRect(paddle+11,PY+2,PW-22,Math.max(3,PH*.28),2);ctx.fill();ctx.shadowBlur=0;
  for(const cx of [paddle+6,paddle+PW-6]){ctx.fillStyle='#b7ffea';ctx.beginPath();ctx.arc(cx,PY+PH/2,2.4,0,Math.PI*2);ctx.fill()}
  if(paddleFlash>0){paddleFlash=Math.max(0,paddleFlash-dt*3.6);const span=12+(1-paddleFlash)*(PW*.72);ctx.save();ctx.globalAlpha=paddleFlash;ctx.strokeStyle='#b7ffea';ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(Math.max(paddle+4,paddleFlashX-span),PY+1.5);ctx.lineTo(Math.min(paddle+PW-4,paddleFlashX+span),PY+1.5);ctx.stroke();ctx.restore()}
  ctx.restore();
  // 2. Comet trail + impact halo + Cosmos orb
  if(!rf&&trail.length>1){const warm=streak>=4;for(let i=0;i<trail.length;i++){const pt=trail[i],ratio=(i+1)/trail.length,tr=R*(.24+.68*ratio);ctx.save();ctx.globalAlpha=ratio*.34;const g=ctx.createRadialGradient(pt.x,pt.y,1,pt.x,pt.y,tr);g.addColorStop(0,warm?'#f4ca85':'#9fe1cf');g.addColorStop(.55,warm?'rgba(189,164,244,0.45)':'rgba(131,212,222,0.45)');g.addColorStop(1,'rgba(131,212,222,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(pt.x,pt.y,tr,0,Math.PI*2);ctx.fill();ctx.restore()}}
  if(ballHalo>0){ballHalo=Math.max(0,ballHalo-dt*4.2);ctx.save();ctx.globalAlpha=ballHalo*.85;ctx.strokeStyle=ballHaloColor;ctx.lineWidth=2.4;ctx.beginPath();ctx.arc(x,y,R+(1-ballHalo)*15,0,Math.PI*2);ctx.stroke();ctx.restore()}
  {
  const ang=Math.atan2(vy,vx);
  ctx.save();ctx.translate(x,y);ctx.rotate(ang);
  if(!rf){
   const flick=0.88+0.14*Math.sin(elapsed*42);
   const tailLen=R*(2.8*flick);
   const tg=ctx.createLinearGradient(-R*0.2,0,-tailLen,0);
   tg.addColorStop(0,'rgba(255,244,180,0.95)');
   tg.addColorStop(0.38,'rgba(255,140,36,0.82)');
   tg.addColorStop(1,'rgba(220,40,20,0)');
   ctx.fillStyle=tg;ctx.beginPath();ctx.moveTo(0,-R*0.86);ctx.quadraticCurveTo(-tailLen*0.55,-R*0.52,-tailLen,0);ctx.quadraticCurveTo(-tailLen*0.55,R*0.52,0,R*0.86);ctx.closePath();ctx.fill();
  }
  ctx.shadowColor='#ff7b29';ctx.shadowBlur=16;
  const mg=ctx.createRadialGradient(-R*0.25,-R*0.25,R*0.15,0,0,R);
  mg.addColorStop(0,'#fff3b0');mg.addColorStop(0.45,'#ff8c24');mg.addColorStop(0.85,'#7a2b1c');mg.addColorStop(1,'#3a1412');
  ctx.fillStyle=mg;ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.fill();
  ctx.shadowBlur=0;ctx.fillStyle='rgba(48,14,12,0.55)';
  ctx.beginPath();ctx.arc(R*0.24,-R*0.28,R*0.22,0,Math.PI*2);ctx.fill();
  ctx.beginPath();ctx.arc(-R*0.28,R*0.22,R*0.18,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#ffd166';ctx.lineWidth=1.4;ctx.beginPath();ctx.arc(0,0,R,0,Math.PI*2);ctx.stroke();
  ctx.restore();
 }
 for(const hz of hazards){
  ctx.save();ctx.translate(hz.x,hz.y);if(!rf)ctx.rotate(elapsed*2.6);
  ctx.shadowColor='#ff3b3b';ctx.shadowBlur=12;
  ctx.fillStyle='#ff5436';ctx.beginPath();
  for(let k=0;k<8;k++){const a=(k*Math.PI)/4,rOut=hz.r*1.28,rIn=hz.r*0.72;if(k===0)ctx.moveTo(Math.cos(a)*rOut,Math.sin(a)*rOut);else ctx.lineTo(Math.cos(a)*rOut,Math.sin(a)*rOut);ctx.lineTo(Math.cos(a+Math.PI/8)*rIn,Math.sin(a+Math.PI/8)*rIn)}
  ctx.closePath();ctx.fill();
  ctx.fillStyle='#2a060b';ctx.beginPath();ctx.arc(0,0,hz.r*0.52,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#ffbe55';ctx.beginPath();ctx.arc(0,0,hz.r*0.24,0,Math.PI*2);ctx.fill();
  ctx.restore();
 }
  // 5. Wave intro with expanding warp rings + radial streaks behind classic Cosmos wink
  if(intro>0){ctx.fillStyle='#0b1329d9';ctx.fillRect(0,0,W,H);let age=1.8-intro,t=Math.min(1,Math.max(0,age/1.8)),alpha=Math.min(1,age/.35,intro/.35),size=Math.min(Math.min(W,H)*.48,146),icx=W/2,icy=H*.43;ctx.save();ctx.globalAlpha=alpha;if(!rf){ctx.save();ctx.translate(icx,icy);for(let i=0;i<16;i++){const ang=(Math.PI*2*i)/16+t*.45,inn=size*.42+t*32,out=inn+40+(i%3)*24;ctx.strokeStyle=i%2===0?'rgba(131,212,222,0.25)':'rgba(189,164,244,0.22)';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(Math.cos(ang)*inn,Math.sin(ang)*inn);ctx.lineTo(Math.cos(ang)*out,Math.sin(ang)*out);ctx.stroke()}ctx.restore()}for(let k=0;k<3;k++){const p=(t*1.4+k*.33)%1,wr=size*.38+p*Math.min(W,H)*.34;ctx.save();ctx.globalAlpha=alpha*(1-p)*.55;ctx.strokeStyle=k===1?'#bda4f4':'#83d4de';ctx.lineWidth=2;ctx.beginPath();ctx.arc(icx,icy,wr,0,Math.PI*2);ctx.stroke();ctx.restore()}ctx.translate(icx,icy);let scale=.18+.82*Math.min(1,age/.42,intro/.38);ctx.scale(scale,scale);ctx.shadowColor='#75e4e2';ctx.shadowBlur=30;ctx.strokeStyle='#a6f1e4';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(0,0,size*.57,size*.57,0,0,Math.PI*2);ctx.stroke();ctx.shadowBlur=0;if(ballLogo.complete&&ballLogo.naturalWidth){ctx.drawImage(ballLogo,-size/2,-size/2,size,size);if(age>.65&&age<.98){ctx.fillStyle='#aa896d';ctx.beginPath();ctx.ellipse(-size*.117,-size*.043,size*.049,size*.043,-.13,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#2c252b';ctx.lineWidth=size*.018;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(-size*.158,-size*.044);ctx.quadraticCurveTo(-size*.119,-size*.013,-size*.074,-size*.041);ctx.stroke()}}ctx.font='900 34px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.shadowColor='#86d5ff';ctx.shadowBlur=13;ctx.fillStyle='#f2f8ff';ctx.fillText('WAVE '+level,0,size*.75);ctx.restore()}
 }
 function hit(b){b.on=false;streak++;score+=10;hud();arcadeSound('ballPop');ArcadeFeedback.show($('modalbody'),'ball','good',reducedFx());ballInfo.classList.remove("clueIdle3");$('breakerInfo').innerHTML=`<strong>${esc(b.q.term)}</strong> · ${esc(b.q.meaning)}`;pulseClue(b.c);ballHalo=1;ballHaloColor=b.c;const bcx=b.x+b.w/2,bcy=b.y+b.h/2;rings.push({x:bcx,y:bcy,r:8,maxR:Math.min(58,b.w*.42),life:1,c:b.c});const sc=reducedFx()?4:12;for(let i=0;i<sc;i++){const a=(Math.PI*2*i)/sc+(Math.random()-.5)*.35,sp=60+Math.random()*135;shards.push({x:bcx+(Math.random()-.5)*16,y:bcy+(Math.random()-.5)*8,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,size:3+Math.random()*3.8,rot:Math.random()*Math.PI,vrot:(Math.random()-.5)*9,life:1,c:b.c,diamond:i%2===0})}if(b.hazard){hazards.push({x:bcx,y:bcy,vy:Math.max(58,H*0.18),r:Math.max(9,R*0.82)})}particles.push(...burstAt(bcx,bcy,b.hazard?'#ff6b4a':b.c))}
 function update(dt){
  elapsed+=dt;
  const prevPaddle=paddle;
  if(intro>0){let before=intro;intro=Math.max(0,intro-dt);if(before>1.15&&intro<=1.15)arcadeSound('ballWink');if(!intro){playing=true;overlay.hide();ballInfo.hidden=false}paddleVel=0;return}
  if(dir)paddle=Math.max(6,Math.min(W-PW-6,paddle+dir*W*.62*dt));
  paddleVel=dt>0?(paddle-prevPaddle)/dt:0;
  if(docked){x=paddle+PW/2;y=PY-R-1}
  if(!playing)return;
  if(!reducedFx()){const maxTrail=Math.min(18,9+streak);trail.push({x,y});if(trail.length>maxTrail)trail.shift()}else{trail=[]}
  let n=Math.max(1,Math.ceil(Math.hypot(vx,vy)*dt/3));
  for(let j=0;j<n&&playing;j++){let step=dt/n,ox=x,oy=y;x+=vx*step;y+=vy*step;if(x<R+5){x=R+5;vx=Math.abs(vx);spawnWallSpark(5,y,1,0)}if(x>W-R-5){x=W-R-5;vx=-Math.abs(vx);spawnWallSpark(W-5,y,-1,0)}if(y<R+5){y=R+5;vy=Math.abs(vy);spawnWallSpark(x,5,0,1)}if(vy>0&&oy+R<=PY&&y+R>=PY&&x>=paddle-R&&x<=paddle+PW+R){y=PY-R;let angle=Math.max(-1,Math.min(1,(x-paddle-PW/2)/(PW/2)))*1.03;let speed=Math.min(345*speedFactor(),Math.max(220*speedFactor(),Math.hypot(vx,vy)+3));vx=Math.sin(angle)*speed;vy=-Math.cos(angle)*speed;if(Math.abs(vx)<35*travelScale)vx=(vx<0?-35:35)*travelScale;paddleFlash=1;paddleFlashX=x;ballHalo=1;ballHaloColor='#9fe1cf'}for(const b of bricks){if(!b.on||x+R<b.x||x-R>b.x+b.w||y+R<b.y||y-R>b.y+b.h)continue;if(oy-R>=b.y+b.h){y=b.y+b.h+R+.1;vy=Math.abs(vy)}else if(oy+R<=b.y){y=b.y-R-.1;vy=-Math.abs(vy)}else if(ox+R<=b.x){x=b.x-R-.1;vx=-Math.abs(vx)}else if(ox-R>=b.x+b.w){x=b.x+b.w+R+.1;vx=Math.abs(vx)}else{y=vy<0?b.y+b.h+R+.1:b.y-R-.1;vy=-vy}hit(b);if(bricks.every(z=>!z.on)){if(level>=7){playing=false;ended=true;won=true;ballInfo.classList.add("clueIdle3");overlay.show('Play again','Sector cleared');recordArcade(bestKey(),score);playFX('collect')}else{level++;makeBricks();ready();warpWave();hud()}}break}if(y>H+R){lives--;streak=0;paddleShrunk=false;hazards=[];applyPaddleWidth();hud();if(lives<=0){playing=false;ended=true;ballInfo.classList.add("clueIdle3");overlay.show('Play again','Out of lives');recordArcade(bestKey(),score)}else ready()}}
  for(let hi=hazards.length-1;hi>=0;hi--){
   const hz=hazards[hi];hz.y+=hz.vy*dt;
   if(hz.y-hz.r>H+16){hazards.splice(hi,1);continue}
   if((hz.x-clamp(hz.x,paddle,paddle+PW))**2+(hz.y-clamp(hz.y,PY,PY+PH))**2<=hz.r**2){
    hazards.splice(hi,1);arcadeSound('wrongImpact');
    if(!paddleShrunk){
     paddleShrunk=true;applyPaddleWidth();paddleFlash=1;paddleFlashX=hz.x;
     ballInfo.classList.remove("clueIdle3");
     ballInfo.innerHTML='<strong>Hazard hit!</strong> Paddle reduced. Next orb costs a life.';
     pulseClue('#ff5f48');
    }else{
     lives--;streak=0;paddleShrunk=false;hazards=[];applyPaddleWidth();hud();
     if(lives<=0){playing=false;ended=true;ballInfo.classList.add("clueIdle3");overlay.show('Play again','Out of lives');recordArcade(bestKey(),score)}
     else{ballInfo.innerHTML='<strong>Life lost!</strong> Paddle restored for next launch.';ready()}
    }
    break;
   }
  }
 }
 function key(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();dir=e.key==='ArrowLeft'?-1:1}}function up(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight')dir=0}document.addEventListener('keydown',key);document.addEventListener('keyup',up);function place(e){let r=cv.getBoundingClientRect();paddle=Math.max(6,Math.min(W-PW-6,(e.clientX-r.left)*W/r.width-PW/2))}cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);place(e)};cv.onpointermove=e=>{if(e.buttons||e.pointerType==='touch')place(e)};for(const [id,d] of [['moveL',-1],['moveR',1]]){let b=$(id);b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);dir=d};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>dir=0}$('launch').onclick=()=>{if(ended){orbitBreaker(checkpoint,difficulty);return}if(intro>0)return;if(!started){warpWave();return}playing=!playing;if(playing){docked=false;overlay.hide();ballInfo.hidden=false}else{ballInfo.classList.add("clueIdle3");overlay.show('Resume')};$('launch').textContent=playing?'Pause':'Resume'};$('breakerReset').onclick=()=>orbitBreaker(checkpoint,difficulty);makeBricks();const stopResize=nativeField(cv,resizeCourt);ready();hud();draw(0);arcadeFrame(cv,dt=>{update(dt);draw(dt)},()=>{playing=false;dir=0;if(!ended&&intro===0){$('launch').textContent=started?'Resume':'Launch comet';overlay.show(started?'Resume':'Launch comet','');ballInfo.classList.add("clueIdle3")}},()=>{stopResize();document.removeEventListener('keydown',key);document.removeEventListener('keyup',up)})
}
function cosmicCargo(checkpoint){
 const all=chapterTerms().all,pool=AtlasReplay.universal('nova',all,Math.min(40,all.length));if(pool.length<3){gameShell('Nova Run','<p>Explore more pages to unlock at least three terms.</p>',checkpoint);return}
 gameShell('Nova Run',`${gameHUD('nova')}<div id="novaInfo" class="arcadequestion stableInfo" aria-live="polite">Time for a power up, and knowledge is power! Rotate the hyperlane into the matching term gate. Every gate speeds up the run, and 3 correct answers trigger a Hyperdrive Warp!</div><canvas id="novaCanvas" class="arcadecanvas" width="900" height="380" aria-label="First-person rotational hyperlane"></canvas><div class="arcadecontrols"><button id="novaLeft">↺ Left</button><button id="novaStart" class="primary">Start the Nova Run</button><button id="novaRight">Right ↻</button><button id="novaReset">Reset</button></div>`,checkpoint);
 const cv=$('novaCanvas');const ctx=cv.getContext('2d');let W=900,H=380;
 const LANE_STEP_RAD=46*Math.PI/180;
 let lane=1,tunnelAngle=0,score=0,lives=3,level=1,playing=false,ended=false,gate=0,z=0,elapsed=0,target,options=[],deck=[],particles=[],smallBlasts=[],warpSparks=[],lastGateRects=[],shakeAge=0,crashAge=-1,boost=0,power=0,correct=0,warpSurge=0,hitPulse=0,bannerText='',bannerSub='',bannerColor='#8fe8f0',bannerAlpha=0;
 const overlay=gameOverlay(cv,"novaStart","Start the Nova Run");overlay.wrap.classList.add("nativeField");const clue=$("novaInfo");overlay.wrap.append(clue);clue.classList.add("novaClue");overlay.prompt.textContent=clue.textContent;clue.hidden=true;
 let stars=Array.from({length:150},()=>({angle:Math.random()*Math.PI*2,radius:.1+Math.random()*.9,z:Math.random()*.95+.05,hue:Math.random()<.45?'#8fe8f0':(Math.random()<.72?'#c79dff':'#ffffff')}));
 function hud(){$('novaScore').textContent='Score '+score;$('novaLives').textContent=lives+' lives · Level '+level;$('novaBest').textContent='Best '+(state.arcadeScores?.nova||0);const m=$('novaMeter');if(m){m.value=boost>0?3:(correct%3);m.setAttribute('aria-label','Power cells toward next warp')}}
 function triggerSmallBlast(x,y){
  smallBlasts.push({x,y,age:0,max:.55});
  shakeAge=.32;hitPulse=1;
  particles.push(...burstAt(x,y,'#ff6b8b'),...burstAt(x,y,'#ffbe6b'));
 }
 function triggerGameLoss(x,y){
  playing=false;ended=true;recordArcade('nova',score);crashAge=0;shakeAge=.85;hitPulse=1;options=[];clue.hidden=true;
  particles.push(...Array.from({length:18},()=>burstAt(x+(Math.random()-.5)*W*.22,y+(Math.random()-.5)*H*.18,['#ffe4ad','#ff9864','#ff684e','#f8cf80'][Math.floor(Math.random()*4)])).flat());
  arcadeSound('novaCrash');
  setTimeout(()=>{if(cv.isConnected)overlay.show('Play again','You ran out of power on the Nova Run.')},1200);
 }
 function spawnWarpSparks(count){
  for(let i=0;i<count;i++){
   const a=Math.random()*Math.PI*2;
   warpSparks.push({a,r:24+Math.random()*65,spd:460+Math.random()*540,len:36+Math.random()*68,col:i%3===0?'#72f0b8':(i%2?'#8fe8f0':'#c79dff'),alpha:1});
  }
 }
 function nextGate(){if(!deck.length)deck=shuffle(pool);target=deck.pop();options=shuffle([target,...shuffle(pool.filter(q=>q.term!==target.term)).slice(0,2)]);z=.04;clue.hidden=false;clue.innerHTML=`<strong>${esc(target.meaning)}</strong>`}
 function steer(d){if(!playing||boost>0)return;lane=Math.max(0,Math.min(2,lane+d))}
 const key=e=>{if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();steer(e.key==='ArrowLeft'?-1:1)}};document.addEventListener('keydown',key);$('novaLeft').onclick=()=>steer(-1);$('novaRight').onclick=()=>steer(1);
 cv.onpointerdown=e=>{
  if(!playing||boost>0)return;
  const r=cv.getBoundingClientRect();
  const mx=(e.clientX-r.left)*(W/r.width),my=(e.clientY-r.top)*(H/r.height);
  for(const gr of lastGateRects){
   if(mx>=gr.x-gr.w/2&&mx<=gr.x+gr.w/2&&my>=gr.y-gr.h/2&&my<=gr.y+gr.h/2){lane=gr.lane;return}
  }
  const rel=(e.clientX-r.left)/r.width;
  lane=rel<.34?0:(rel>.66?2:1);
 };
 function draw(dt){
  const reducedFx=state.prefs.calm||!state.prefs.motion;
  const cx=W*.5,cy=H*.5;
  const speedDisplay=1+gate*.14+power*.12;
  const fovZoom=1+(reducedFx?0:warpSurge*.09);
  const shX=(!reducedFx&&shakeAge>0)?(Math.random()-.5)*Math.min(14,shakeAge*24):0;
  const shY=(!reducedFx&&shakeAge>0)?(Math.random()-.5)*Math.min(10,shakeAge*18):0;

  // 1. Deep space nebula backdrop
  const bg=ctx.createRadialGradient(cx,cy,12,cx,cy,W*.72);
  bg.addColorStop(0,warpSurge>.2?'#3a2788':'#241a58');
  bg.addColorStop(.4,'#0f163b');
  bg.addColorStop(1,'#030611');
  ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);

  // 2. Rotated hyperlane tunnel (pure CW / CCW Z-axis rotation around dead-centre)
  ctx.save();
  ctx.translate(cx+shX,cy+shY);
  ctx.scale(fovZoom,fovZoom);
  ctx.rotate(tunnelAngle);

  // Speed-reactive radial star streaks
  const streakBoost=1+(speedDisplay-1)*1.25+warpSurge*5.5;
  const starSpeed=(.45+gate*.065+power*.08)+(boost>0?2.2:0);
  for(const s of stars){
   if(playing&&!reducedFx){
    s.z+=dt*starSpeed;
    if(s.z>1){s.z=.02;s.angle=Math.random()*Math.PI*2;s.radius=.1+Math.random()*.9}
   }
   const d1=Math.pow(s.z,1.85)*W*.68*s.radius;
   const d0=Math.max(2,d1-(8+32*s.z)*streakBoost*.48);
   ctx.strokeStyle=s.hue;ctx.globalAlpha=Math.min(.95,s.z*.92);
   ctx.lineWidth=1+s.z*(1.6+warpSurge*2.2);
   ctx.beginPath();ctx.moveTo(Math.cos(s.angle)*d0,Math.sin(s.angle)*d0);ctx.lineTo(Math.cos(s.angle)*d1,Math.sin(s.angle)*d1);ctx.stroke();
  }
  ctx.globalAlpha=1;

  // 12 radial cylindrical tunnel ribs
  for(let r=0;r<12;r++){
   const a=(r/12)*Math.PI*2+Math.PI/2;
   const isGuide=(r===0||r===1||r===11);
   const grad=ctx.createLinearGradient(0,0,Math.cos(a)*W*.62,Math.sin(a)*W*.62);
   grad.addColorStop(0,'rgba(143,232,240,.02)');
   grad.addColorStop(1,isGuide?'rgba(143,232,240,.48)':'rgba(182,140,255,.16)');
   ctx.strokeStyle=grad;ctx.lineWidth=isGuide?2.1:1;
   ctx.beginPath();ctx.moveTo(Math.cos(a)*16,Math.sin(a)*16);ctx.lineTo(Math.cos(a)*W*.62,Math.sin(a)*W*.62);ctx.stroke();
  }

  // Concentric rushing octagonal hyperlane warp rings
  for(let i=0;i<8;i++){
   const rz=((i/8)+(elapsed*(.34+gate*.045)+(boost>0?elapsed*1.1:0)))%1;
   const ease=Math.pow(rz,2.2);
   const rad=16+ease*W*.56;
   ctx.strokeStyle=warpSurge>.25?`rgba(143,232,240,${ease*.62})`:`rgba(182,140,255,${ease*.34})`;
   ctx.lineWidth=1+ease*(2+warpSurge*2.6);
   ctx.beginPath();
   for(let k=0;k<8;k++){
    const a=(k/8)*Math.PI*2+Math.PI/8;
    const px=Math.cos(a)*rad,py=Math.sin(a)*rad;
    if(k===0)ctx.moveTo(px,py);else ctx.lineTo(px,py);
   }
   ctx.closePath();ctx.stroke();
  }

  // 3 Glowing Hyperlane Warp Gates (zero extra obstacles!)
  lastGateRects=[];
  if(options.length&&boost<=0){
   const easeG=Math.pow(Math.max(.04,z),1.65);
   const ringRadius=32+easeG*H*.56;
   const palette=[
    {stroke:'#c79dff',glow:'rgba(182,140,255,.88)',fill:'rgba(66,30,130,.8)'},
    {stroke:'#8fe8f0',glow:'rgba(143,232,240,.9)',fill:'rgba(16,84,114,.82)'},
    {stroke:'#ffbe6b',glow:'rgba(255,190,107,.88)',fill:'rgba(116,66,18,.8)'}
   ];
   for(let l=0;l<3;l++){
    const laneAngle=Math.PI/2+(1-l)*LANE_STEP_RAD;
    const gx=Math.cos(laneAngle)*ringRadius;
    const gy=Math.sin(laneAngle)*ringRadius*.74;
    const gw=Math.max(76,Math.min(265,W*.31)*easeG);
    const gh=Math.max(32,Math.min(108,H*.29)*easeG);
    const sx=cx+(gx*Math.cos(tunnelAngle)-gy*Math.sin(tunnelAngle))*fovZoom;
    const sy=cy+(gx*Math.sin(tunnelAngle)+gy*Math.cos(tunnelAngle))*fovZoom;
    lastGateRects.push({lane:l,x:sx,y:sy,w:gw*fovZoom,h:gh*fovZoom});
    const c=palette[l],locked=l===lane;

    ctx.save();
    ctx.translate(gx,gy);
    ctx.rotate(-tunnelAngle);
    ctx.shadowColor=c.glow;ctx.shadowBlur=locked?28:14;
    const bev=gw*.16;
    ctx.fillStyle=c.fill;ctx.strokeStyle=c.stroke;ctx.lineWidth=locked?3.6:2;
    ctx.beginPath();
    ctx.moveTo(-gw/2+bev,-gh/2);ctx.lineTo(gw/2-bev,-gh/2);ctx.lineTo(gw/2,0);
    ctx.lineTo(gw/2-bev,gh/2);ctx.lineTo(-gw/2+bev,gh/2);ctx.lineTo(-gw/2,0);
    ctx.closePath();ctx.fill();ctx.stroke();

    // Inner plasma ring
    ctx.shadowBlur=0;ctx.strokeStyle=locked?'rgba(255,255,255,.8)':'rgba(255,255,255,.32)';ctx.lineWidth=locked?1.8:1;
    const pad=Math.max(4,8*easeG);
    ctx.beginPath();
    ctx.moveTo(-gw/2+bev+pad*.6,-gh/2+pad);ctx.lineTo(gw/2-bev-pad*.6,-gh/2+pad);ctx.lineTo(gw/2-pad,0);
    ctx.lineTo(gw/2-bev-pad*.6,gh/2-pad);ctx.lineTo(-gw/2+bev+pad*.6,gh/2-pad);ctx.lineTo(-gw/2+pad,0);
    ctx.closePath();ctx.stroke();

    // Crisp upright label
    ctx.fillStyle='#ffffff';
    const fs=Math.max(11,Math.round(20*easeG));
    ctx.font=`800 ${fs}px system-ui,sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';
    const lines=wrapGameText(ctx,options[l].term,gw*.84);
    lines.forEach((ln,j)=>ctx.fillText(ln,0,(j-(lines.length-1)/2)*(fs+2),gw*.84));
    ctx.restore();
   }
  }

  // Epic radial warp streaks
  warpSparks=warpSparks.filter(sp=>{
   sp.r+=sp.spd*dt;sp.alpha-=dt*1.9;
   if(sp.alpha<=.03)return false;
   ctx.strokeStyle=sp.col;ctx.globalAlpha=sp.alpha;ctx.lineWidth=2.6;
   ctx.beginPath();ctx.moveTo(Math.cos(sp.a)*sp.r,Math.sin(sp.a)*sp.r);ctx.lineTo(Math.cos(sp.a)*(sp.r+sp.len),Math.sin(sp.a)*(sp.r+sp.len));ctx.stroke();
   return true;
  });
  ctx.globalAlpha=1;
  ctx.restore();

  // Particles & blasts in screen space
  particles=drawBurst(ctx,particles,dt);
  smallBlasts=smallBlasts.filter(b=>{
   b.age+=dt;if(b.age>=b.max)return false;
   const f=b.age/b.max,r=Math.max(10,Math.min(W,H)*(.06+f*.24));
   const g=ctx.createRadialGradient(b.x,b.y,0,b.x,b.y,r);
   g.addColorStop(0,`rgba(255,244,200,${.92*(1-f)})`);g.addColorStop(.45,`rgba(255,110,120,${.72*(1-f)})`);g.addColorStop(1,'rgba(200,50,70,0)');
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(b.x,b.y,r,0,Math.PI*2);ctx.fill();
   ctx.save();ctx.globalAlpha=1-f;ctx.strokeStyle='#ffd494';ctx.lineWidth=3.5*(1-f)+1;ctx.beginPath();ctx.arc(b.x,b.y,r*.92,0,Math.PI*2);ctx.stroke();ctx.restore();
   return true;
  });
  if(crashAge>=0&&crashAge<1.45){
   crashAge+=dt;const f=Math.min(1,crashAge/1.45);
   const glow=ctx.createRadialGradient(W/2,H*.55,0,W/2,H*.55,Math.max(16,Math.min(W,H)*(.22+f*1.18)));
   glow.addColorStop(0,`rgba(255,240,185,${.9*(1-f)})`);glow.addColorStop(.32,`rgba(255,133,64,${.64*(1-f)})`);glow.addColorStop(.7,`rgba(210,54,48,${.32*(1-f)})`);glow.addColorStop(1,'rgba(180,50,40,0)');
   ctx.fillStyle=glow;ctx.fillRect(0,0,W,H);
   ctx.save();ctx.globalAlpha=1-f;ctx.strokeStyle='#ffd39a';ctx.lineWidth=9*(1-f)+2;
   for(let j=0;j<4;j++){ctx.beginPath();ctx.arc(W/2,H*.55,Math.max(1,(crashAge+j*.11)*Math.max(W,H)*.78),0,Math.PI*2);ctx.stroke()}
   ctx.restore();
  }

  // 3. First-person cockpit canopy struts & bottom console lip
  ctx.save();
  ctx.strokeStyle='rgba(143,232,240,.28)';ctx.lineWidth=1.8;ctx.fillStyle='rgba(7,12,28,.86)';
  ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,H-Math.min(92,H*.24));ctx.lineTo(W*.08,H-Math.min(36,H*.1));ctx.lineTo(W*.22,H);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(W,H);ctx.lineTo(W,H-Math.min(92,H*.24));ctx.lineTo(W*.92,H-Math.min(36,H*.1));ctx.lineTo(W*.78,H);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='rgba(10,17,38,.92)';
  ctx.beginPath();ctx.moveTo(W*.25,H);ctx.lineTo(W*.30,H-28);ctx.lineTo(W*.70,H-28);ctx.lineTo(W*.75,H);ctx.closePath();ctx.fill();ctx.stroke();
  for(let l=0;l<3;l++){
   const px=W*.5+(l-1)*44,py=H-14;
   ctx.fillStyle=l===lane?'#8fe8f0':'rgba(158,179,209,.28)';
   ctx.beginPath();ctx.roundRect(px-15,py-3.5,30,7,3.5);ctx.fill();
  }
  // Centre 6 o'clock lock brackets
  ctx.strokeStyle='rgba(143,232,240,.52)';ctx.lineWidth=2;
  const rx=W*.5,ry=H*.78;
  ctx.beginPath();ctx.moveTo(rx-18,ry-8);ctx.lineTo(rx-25,ry);ctx.lineTo(rx-18,ry+8);ctx.moveTo(rx+18,ry-8);ctx.lineTo(rx+25,ry);ctx.lineTo(rx+18,ry+8);ctx.stroke();
  ctx.restore();

  // Warp & shield hit edge vignettes
  if(warpSurge>.03){
   const wg=ctx.createRadialGradient(W/2,H/2,H*.16,W/2,H/2,W*.66);
   wg.addColorStop(0,'rgba(143,232,240,0)');wg.addColorStop(1,`rgba(143,232,240,${warpSurge*.38})`);
   ctx.fillStyle=wg;ctx.fillRect(0,0,W,H);
  }
  if(hitPulse>.03){
   const hg=ctx.createRadialGradient(W/2,H/2,H*.2,W/2,H/2,W*.66);
   hg.addColorStop(0,'rgba(255,80,120,0)');hg.addColorStop(1,`rgba(255,80,120,${hitPulse*.52})`);
   ctx.fillStyle=hg;ctx.fillRect(0,0,W,H);
  }
  if(bannerAlpha>.04){
   ctx.save();ctx.globalAlpha=Math.min(1,bannerAlpha);ctx.fillStyle=bannerColor;ctx.textAlign='center';
   ctx.font=`900 ${Math.max(18,Math.round(Math.min(28,W*.03)))}px system-ui,sans-serif`;
   ctx.shadowColor=bannerColor;ctx.shadowBlur=16;
   const by=boost>0?H*.44:H*.24;
   ctx.fillText(bannerText,W/2,by);
   if(bannerSub){ctx.shadowBlur=0;ctx.fillStyle='#eef6ff';ctx.font='700 13px system-ui,sans-serif';ctx.fillText(bannerSub,W/2,by+24)}
   ctx.restore();
  }
 }
 function update(dt){
  const desiredAngle=(lane-1)*LANE_STEP_RAD;
  tunnelAngle+=(desiredAngle-tunnelAngle)*Math.min(1,dt*10);
  if(shakeAge>0)shakeAge=Math.max(0,shakeAge-dt);
  hitPulse=Math.max(0,hitPulse-dt*2.4);
  bannerAlpha=Math.max(0,bannerAlpha-dt*(boost>0?.35:1.15));
  if(!playing)return;
  elapsed+=dt;
  if(boost>0){
   boost=Math.max(0,boost-dt);
   warpSurge=Math.max(warpSurge,boost>.35?.96:(boost/.35)*.96);
   if(Math.random()<dt*22)spawnWarpSparks(2);
   if(!boost){warpSurge=.25;hud();nextGate()}
   return;
  }
  warpSurge=Math.max(0,warpSurge-dt*1.8);
  // Every gate (right or wrong) speeds up the run!
  const gateSpeed=Math.min(1.65,.19+gate*.022+elapsed*.0025)*Math.pow(1.07,power);
  z+=dt*.86*gateSpeed;
  if(z>=1){
   const ok=options[lane]?.term===target.term;
   gate++;
   if(ok){
    score+=20;correct++;arcadeSound('novaCorrect');
    ArcadeFeedback.show($('modalbody'),'nova','good',state.prefs.motion===false||state.prefs.calm);
    particles.push(...burstAt(W/2,H*.76,'#72f0b8'));
    if(correct%3===0){
     power++;level=1+power;score+=50;
     lane=1;boost=1.45;warpSurge=1;options=[];clue.hidden=true;
     bannerText='POWER UP · HYPERDRIVE ENGAGED';bannerSub='+50 POWER BONUS · LEVEL '+level;bannerColor='#8fe8f0';bannerAlpha=1.35;
     spawnWarpSparks(44);arcadeSound('novaWarp');arcadeSound('novaBoost');hud();return;
    }else{
     warpSurge=.42;bannerText=`POWER CELL ${correct%3}/3`;bannerSub='';bannerColor='#72f0b8';bannerAlpha=1;
    }
   }else{
    lives--;triggerSmallBlast(W/2,H*.76);arcadeSound('novaPop');
    bannerText='SHIELD HIT · SPEEDING UP';bannerSub='';bannerColor='#ff6b8b';bannerAlpha=1;
   }
   level=1+power;hud();
   if(lives<=0){triggerGameLoss(W/2,H*.76);return}
   nextGate();
  }
 }
 $('novaStart').onclick=()=>{if(ended){if(crashAge>=1.1)cosmicCargo(checkpoint);return}if(!target)nextGate();playing=!playing;if(playing){overlay.hide();clue.hidden=boost>0}else{clue.hidden=true;overlay.show('Resume')}$('novaStart').textContent=playing?'Pause':'Resume'};$('novaReset').onclick=()=>cosmicCargo(checkpoint);const onNovaKey=e=>{if(!cv.isConnected){window.removeEventListener('keydown',onNovaKey);return}if(e.key==='p'||e.key==='P'){e.preventDefault();$('novaStart')?.click()}};window.addEventListener('keydown',onNovaKey);const stopResize=nativeField(cv,(w,h)=>{W=cv.width=w;H=cv.height=h;particles=[];draw(0)});hud();draw(0);arcadeFrame(cv,dt=>{const _np=window.AtlasGameBridge?window.AtlasGameBridge.getTimerPace():1;const _sdt=_np===1.5?dt*0.67:dt;update(_sdt);draw(_sdt)},()=>{if(playing){playing=false;clue.hidden=true;overlay.show('Resume');$('novaStart').textContent='Resume'}},()=>{stopResize();document.removeEventListener('keydown',key)})
}