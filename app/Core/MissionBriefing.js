/* Exclusive briefings pause their game until the host requests a launch. */
(()=>{
  let open=false,launch=null,modal,button,serial=0,pending=null,holdingToken=null;
  const raf=window.requestAnimationFrame.bind(window),caf=window.cancelAnimationFrame.bind(window);
  const st=window.setTimeout.bind(window),ct=window.clearTimeout.bind(window);
  // Some displays suspend animation frames while a modal is being revealed.
  // Allow the launch handshake to finish after a bounded paint opportunity.
  function paintReady(){
    return new Promise(resolve=>{
      let first=0,second=0,done=false;
      const finish=()=>{if(done)return;done=true;ct(timer);caf(first);caf(second);resolve()};
      const timer=st(finish,500);
      first=raf(()=>{second=raf(finish)});
    });
  }
  function send(type,token,message){if(parent!==window)parent.postMessage({atlasMsg:type,token,message},'*')}
  function create(){
    if(modal)return;
    modal=document.createElement('div');modal.id='missionBrief';modal.hidden=true;
    modal.innerHTML='<section role="dialog" aria-modal="true" aria-labelledby="missionBriefTitle" class="missionBriefPanel"><p class="missionBriefKicker">ATLAS COSMOSIS · EXPEDITION EXCLUSIVE</p><h1 id="missionBriefTitle"></h1><div class="missionBriefGrid"><article><h2>Mission</h2><p></p></article><article><h2>Controls & gameplay</h2><p></p></article><article><h2>Success & scoring</h2><p></p></article></div><div class="missionBriefActions"><button id="missionBriefBack">Back to arcade</button><button class="primary" id="missionBriefStart">Start mission →</button></div></section>';
    document.body.append(modal);modal.querySelector('h1').textContent=document.title;
    const cat=document.querySelector('header img');
    if(cat?.src){const im=document.createElement('img');im.className='missionBriefCosmos';im.src=cat.src;im.alt='Cosmos';modal.querySelector('.missionBriefKicker').prepend(im)}
    modal.querySelectorAll('article p').forEach((el,i)=>el.textContent=window.MISSION_BRIEF[i]);
    modal.querySelector('#missionBriefBack').onclick=()=>{
      if(open){hide();return}
      if(window.AtlasClient?.exitGame())return;
      send('exitGame');if(parent===window)history.back();
    };
    modal.querySelector('#missionBriefStart').onclick=()=>{
      const fn=launch;if(!fn){hide();return}
      launch=null;window.dispatchEvent(new Event('atlas-replay-start'));hide();
      Promise.resolve().then(()=>fn()).catch(err=>{
        send('missionFailed',++serial,err?.message||'Mission could not start.');
      });
    };
    button=document.createElement('button');button.id='missionHelpBtn';button.textContent='?';
    button.title='Mission instructions';button.setAttribute('aria-label','Mission instructions');
    button.onclick=()=>show(null);
    const head=document.querySelector('body>header');
    if(head)head.insertBefore(button,head.lastElementChild);else document.body.append(button);
    button.hidden=true;
  }
  function hide(){
    pending=null;if(modal)modal.querySelector('#missionBriefStart').disabled=false;
    modal.hidden=true;open=false;window.AtlasGameBridge?.setPaused(false);document.body.classList.remove('missionBriefPaused');
    button.hidden=false;document.querySelector('main')?.removeAttribute('inert');button.focus();
  }
  function show(fn){
    create();launch=fn;open=!fn;window.AtlasGameBridge?.setPaused(true);modal.hidden=false;
    document.body.classList.add('missionBriefPaused');document.querySelector('main')?.setAttribute('inert','');button.hidden=true;
    modal.querySelector('#missionBriefBack').textContent=open?'Resume game':'Back to arcade';
    modal.querySelector('#missionBriefStart').textContent=open?'Resume mission →':'Start mission →';
    modal.querySelector('#missionBriefStart').focus();
  }
  window.addEventListener('message',e=>{
    if(e.source!==parent)return;
    if(e.data?.atlasMsg==='missionActivate'&&e.data.token===holdingToken){holdingToken=null;window.AtlasGameBridge?.setPaused(false);return}
    if(!pending||e.data?.token!==pending.token)return;
    if(e.data.atlasMsg==='missionContinue'){const go=pending.go;pending=null;go()}
    if(e.data.atlasMsg==='missionCancel'){pending=null;modal.querySelector('#missionBriefStart').disabled=false}
  });
  window.showMissionBrief=show;
  window.addEventListener('keydown',e=>{
    if(modal&&!modal.hidden){e.stopImmediatePropagation();if(e.key==='Escape'&&open)hide()}
  },true);
  window.addEventListener('pagehide',()=>{
    window.AtlasGameBridge?.setPaused(true);
  });
})();
