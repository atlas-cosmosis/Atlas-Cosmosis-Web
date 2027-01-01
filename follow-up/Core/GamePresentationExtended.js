/* Shared by the compiler and the host's compatibility adapter. */
function AtlasGamePresentation() {
  if (document.getElementById('gamePresentation')) return;
  const style=document.createElement('style');
  style.id='gamePresentation';
  style.textContent=`
  #newsStage{display:grid;grid-template-columns:minmax(50px,26%) minmax(0,1fr);align-items:center;gap:8px;padding:8px;border:1px solid var(--line);border-radius:12px;background:var(--bg);min-width:0}
  #newsStage .anchorPanelAlt{display:grid;justify-items:center;gap:3px;text-align:center;color:var(--muted);font-size:.75rem;font-weight:700}
  #newsStage .anchorPanelAlt img{width:min(100%,110px);aspect-ratio:1;object-fit:contain}
  #newsStage .reportPanel{min-width:0;border:1px solid var(--line);border-radius:8px;overflow:hidden}
  #newsStage .reportPanel img{display:block;width:100%;height:clamp(48px,13svh,125px);object-fit:contain;background:var(--panel)}
  #newsStage .reportPanel small{display:block;padding:4px 6px}
  #play:has(#newsStage) > .sceneArt{display:none!important}
  #scene .newsDesk{margin-top:0}
  .checkpointPanel{border-left:4px solid var(--accent);padding:10px;background:var(--bg);border-radius:8px}
  .cell.checkpointTile{border:2px solid var(--accent);color:var(--accent)}
  @media(orientation:landscape) and (min-width:700px){
    body:has(>main>section){height:100svh;display:grid;grid-template-rows:auto minmax(0,1fr);min-height:0}
    body>main{width:100%;max-width:1440px;min-height:0;padding:clamp(6px,1.3svh,14px) clamp(10px,2vw,24px);gap:6px;overflow:auto;align-content:start}
    header{padding:5px 14px;gap:8px;position:relative;min-height:40px}
    header img{width:34px;height:34px}
    main>section{padding:clamp(7px,1.4svh,16px);min-width:0}
    #play:not([hidden]){display:grid;grid-template-columns:minmax(0,25%) minmax(0,1fr);column-gap:clamp(9px,1.4vw,20px);row-gap:5px;align-content:start}
    #play > .mast,#play > #status{grid-column:1/-1;margin:0}
    #play > #newsStage,#play > .sceneArt{grid-column:1;grid-row:3/6;align-self:start}
    #play > #scene{grid-row:3}
    #play > #scene,#play > #feedback,#play > #controls{grid-column:2;min-width:0}
    #play > .sceneArt{height:clamp(60px,20svh,160px);margin:0}
    #newsStage{grid-template-columns:1fr;gap:5px;padding:6px}
    #newsStage .anchorPanelAlt img{width:clamp(44px,11svh,96px)}
    #newsStage .reportPanel img{height:clamp(42px,10svh,90px)}
    .mast{padding:4px 9px;min-height:0;gap:8px}
    .mast b{font-size:1.2rem}.live{padding:2px 7px}
    #scene h2{font-size:clamp(1.05rem,3.4svh,1.55rem);margin:0 0 4px;line-height:1.2}
    #scene p,#scene small,#feedback{line-height:1.32;margin:0 0 4px}
    #scene .newsDesk,#scene .newsEvidence,#scene .evidence{padding:clamp(6px,1.1svh,12px);margin:3px 0}
    #scene .choices,.choices{grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:5px 0}
    button{min-height:36px;padding:5px 9px;line-height:1.25}
    #scene .board{width:min(100%,calc(46svh * var(--boardRatio,1.3)));gap:2px;margin:3px auto}
    #scene .cell{border-radius:3px;min-width:0;min-height:0}
    #scene .dpad{grid-template-columns:repeat(3,46px);gap:3px}
    #scene .dpad button{min-height:44px;padding:2px}
    #feedback:not(:empty){margin:3px 0;min-height:0}
    #controls{gap:5px}
    #brief .sceneArt{height:clamp(55px,17svh,145px)}
  }
  #play:has(#newsStage){border-color:#457d96;background:linear-gradient(150deg,#172d48,#111b30);color:#f2f8ff;--bg:#111c31;--panel:#1d324b;--ink:#f2f8ff;--muted:#c0d5e3;--accent:#89edea}
  #play #mast{background:linear-gradient(105deg,#114a62,#11182e);border-radius:9px;letter-spacing:.03em}
  #mast b{color:#fff;letter-spacing:-.06em;padding:1px 12px;border-right:2px solid #70eeef;font-size:1.45rem}
  #play .live{background:#b71b44;padding:4px 12px;border-radius:6px}
  #play #newsStage{padding:0;overflow:hidden;border-color:#478fa0;background:radial-gradient(ellipse at top,#205a78,#101832 71%)}
  #play .anchorPanelAlt{padding-top:8px}
  #play .anchorPanelAlt span{width:100%;padding:5px;text-align:center;background:#167581;color:white;letter-spacing:.05em}
  #play .reportPanel{border:0;border-radius:0}
  #play .reportPanel img{object-fit:contain;background:#0c1425}
  #play .reportPanel small{display:block;text-align:center;color:#abdfeb}
  #play .newsDesk button{background:#203b59;color:#fff;border-color:#5593ad}
  #play .newsDesk button:hover{background:#285471}
  #play:has(#newsStage) .bar i{background:linear-gradient(90deg,#43bbbd,#a7ffe7)}
  @media(orientation:landscape) and (min-width:700px) and (max-height:660px){
    #play #newsStage{align-self:start}
    #newsStage .anchorPanelAlt img{width:clamp(64px,15vh,96px)}
    #play .reportPanel img{height:clamp(65px,15vh,100px)}
    #scene .newsDesk .choices{margin-bottom:0}
    #play:has(.board) #scene{display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px}
    #play:has(.board) #scene p{grid-column:1/-1}
    #play #scene .board{width:min(100%,calc(49svh * var(--boardRatio,1.3)))}
    #play #scene .dpad{margin:0}
  }
  `;
  document.head.append(style);
  const play=document.getElementById('play');
  if(!play)return;
  let logo='',lastStory='';
  function decorate(){
    const status=play.querySelector('#status')?.textContent||'';
    if(play.hidden)lastStory='';
    if(!play.hidden&&/^Story \d+ \//.test(status)&&status!==lastStory){
      lastStory=status;window.AtlasClient?.sound('news');
    }
    if(!play.querySelector('#mast:not([hidden])')||play.querySelector('#newsStage'))return;
    const stage=document.createElement('aside');stage.id='newsStage';stage.setAttribute('aria-label','Cosmos news studio');
    const anchor=document.createElement('div');anchor.className='anchorPanelAlt';
    const portrait=document.createElement('img');portrait.alt='Cosmos, news anchor';portrait.hidden=!logo;if(logo)portrait.src=logo;
    const name=document.createElement('span');name.textContent='COSMOS · ANCHOR';anchor.append(portrait,name);
    const report=document.createElement('div');report.className='reportPanel';
    const art=play.querySelector('.sceneArt');
    if(art?.src){const img=art.cloneNode();img.hidden=false;img.className='';report.append(img)}
    const caption=document.createElement('small');caption.textContent='Field report';report.append(caption);
    stage.append(anchor,report);play.querySelector('#mast').after(stage);
  }
  function updateLogo(event){
    if(event.source!==parent||!event.data?.homeLogo)return;
    logo=event.data.homeLogo;
    const img=play.querySelector('#newsStage .anchorPanelAlt img');
    if(img){img.src=logo;img.hidden=false}
  }
  window.addEventListener('message',updateLogo);
  new MutationObserver(decorate).observe(play,{childList:true,subtree:true,attributes:true,attributeFilter:['hidden']});
  decorate();
}
