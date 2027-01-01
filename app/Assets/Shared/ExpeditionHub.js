/* Shared expedition home: bundled, official, and community editions. */
(() => {
  'use strict';
  if (window.AtlasExpeditionHub) return;
  const scriptURL = document.currentScript?.src;
  const icons = {system:'system',arcade:'arcade',expedition:'mission',knowledge:'knowledge',graph:'constellations',lab:'lab',explorer:'lab'};
  const style = document.createElement('style');
  style.dataset.atlasExpeditionHub = '';
  style.textContent = `
    html:has(body.home-view .atlasSharedHome), body.home-view:has(.atlasSharedHome) { height:100svh; min-height:0; overflow:hidden; }
    body.home-view:has(.atlasSharedHome) { display:flex; flex-direction:column; }
    body.home-view:has(.atlasSharedHome)>header,body.home-view:has(.atlasSharedHome)>nav { flex:none; }
    html body.home-view:has(.atlasSharedHome)>main { flex:1 1 0; width:100%; min-height:0; overflow:hidden; padding:clamp(4px,1svh,12px) clamp(8px,2vw,20px); display:flex; }
    html body.home-view>main>.home.atlasSharedHome { display:grid; grid-template-columns:minmax(0,1fr); grid-template-rows:minmax(0,1fr) auto; width:100%; height:100%; min-height:0; padding:0; gap:clamp(6px,1.5svh,14px); align-items:center; justify-items:center; }
    html body .atlasSharedHome>.atlas-expedition-intro { display:none; }
    html body .atlasSharedHome .home-orbit { --hub-icon:clamp(46px,min(10vw,13.2svh),76px); position:relative!important; display:grid; place-items:center; width:min(94vw,760px); height:100%; max-height:450px; min-height:clamp(180px,56svh,430px)!important; aspect-ratio:auto; margin:0 auto; padding:0; overflow:visible; }
    html body .atlasSharedHome .home-orbit:before { content:''; position:absolute; inset:13% 11%; border:1px dashed var(--line,#557587); border-radius:50%; transform:none; opacity:.75; pointer-events:none; }
    html body .atlasSharedHome .home-orbit>img { width:clamp(75px,min(17vw,23.5svh),143px)!important; height:clamp(75px,min(17vw,23.5svh),143px)!important; max-width:143px!important; max-height:143px!important; aspect-ratio:1; object-fit:contain; z-index:1; }
    html body .atlasSharedHome .home-orbit button[data-go] { position:absolute!important; transform:translate(-50%,-50%)!important; width:max-content!important; max-width:none; min-width:0; min-height:44px; display:grid; justify-items:center; align-items:center; gap:4px; padding:2px 4px; margin:0; border:0!important; background:transparent!important; box-shadow:none!important; z-index:2; white-space:nowrap; }
    html body .atlasSharedHome .home-orbit button[data-go]::before,html body .atlasSharedHome .home-orbit button[data-go]::after { display:none; }
    html body .atlasSharedHome .home-orbit button[data-go] i { display:grid; place-items:center; width:var(--hub-icon)!important; height:var(--hub-icon)!important; aspect-ratio:1; background:none!important; border:0!important; box-shadow:none!important; }
    html body .atlasSharedHome .home-orbit button[data-go] img.navArtE { width:100%; height:100%; object-fit:contain; }
    html body .atlasSharedHome .home-orbit button[data-go] small { display:inline-block; font-size:clamp(.76rem,1.45vw,.94rem); font-weight:650; line-height:1.15; white-space:nowrap; padding:.18em .62em; border-radius:999px; background:color-mix(in srgb,var(--panel,#112737) 88%,transparent); border:1px solid var(--line,#557587); color:var(--ink,#eef5ff); box-shadow:0 2px 10px #0004; }
    html body .atlasSharedHome .home-orbit button[data-go=system] i { margin-bottom:calc(var(--hub-icon) * -.2); }
    html body .atlasSharedHome .home-orbit button[data-go=system] { left:50%!important; top:14%!important; }
    html body .atlasSharedHome .home-orbit button[data-go=graph] { left:17%!important; top:38%!important; }
    html body .atlasSharedHome .home-orbit button[data-go=arcade] { left:83%!important; top:38%!important; }
    html body .atlasSharedHome .home-orbit button[data-go=knowledge] { left:28%!important; top:84%!important; }
    html body .atlasSharedHome .home-orbit button[data-go=expedition] { left:72%!important; top:84%!important; }
    html body .atlasSharedHome .home-orbit[data-hub-lab=yes] button[data-go=graph] { top:30%!important; }
    html body .atlasSharedHome .home-orbit[data-hub-lab=yes] button[data-go=arcade] { top:30%!important; }
    html body .atlasSharedHome .home-orbit[data-hub-lab=yes] button[data-go=knowledge] { left:17%!important; top:72%!important; }
    html body .atlasSharedHome .home-orbit[data-hub-lab=yes] button[data-go=expedition] { left:83%!important; top:72%!important; }
    html body .atlasSharedHome .home-orbit button[data-orbit-slot=lab] { left:50%!important; top:88%!important; }
    html body .atlasSharedHome .homeFoot { display:flex; flex-direction:column; align-items:center; gap:6px; width:min(100%,560px); z-index:3; }
    html body .atlasSharedHome .homeFoot button.primary { min-width:min(280px,78vw); min-height:44px; padding:.55rem 1.2rem; font-size:clamp(.92rem,1.6vw,1.02rem); }
    html body .atlasSharedHome .homeMeta { display:flex; align-items:center; justify-content:center; flex-wrap:wrap; gap:8px 12px; width:100%; }
    html body .atlasSharedHome .homeCount { font-size:.84rem; color:var(--muted); }
    @media(orientation:portrait) { html body .atlasSharedHome .home-orbit { width:min(96vw,680px); height:min(59svh,560px); min-height:0!important; max-height:none; aspect-ratio:1.55; --hub-icon:clamp(42px,8vw,60px); } html body .atlasSharedHome .home-orbit>img { width:clamp(58px,13vw,92px)!important; height:clamp(58px,13vw,92px)!important; max-width:92px!important; max-height:92px!important; aspect-ratio:1; object-fit:contain; } html body .atlasSharedHome .home-orbit button[data-go] small { font-size:clamp(.72rem,3.1vw,.86rem); padding:.16em .52em; } }
    @media(orientation:landscape) and (max-height:460px) { html body .atlasSharedHome .home-orbit { --hub-icon:clamp(28px,9.5svh,40px); min-height:clamp(150px,45svh,220px)!important; } html body .atlasSharedHome .home-orbit>img { width:clamp(42px,14svh,62px)!important; max-width:62px!important; } html body .atlasSharedHome .home-orbit button[data-go] small { font-size:.7rem; } html body .atlasSharedHome .home-orbit button[data-orbit-slot=lab] { top:91%!important; } html body .atlasSharedHome .homeFoot { flex-direction:row; flex-wrap:wrap; justify-content:center; gap:4px 12px; } html body .atlasSharedHome .homeMeta { width:auto; } }
  `;
  document.head.append(style);
  let pending = false;
  function refresh() {
    pending = false;
    const home = document.querySelector('main>section.home');
    const orbit = home?.querySelector('.home-orbit');
    if (!orbit || home.classList.contains('atlasSharedHome')) return;
    home.classList.add('homeOrb','atlasSharedHome');
    const buttons = [...orbit.querySelectorAll(':scope>button[data-go]')];
    let hasLab = false;
    for (const button of buttons) {
      const action = button.dataset.go;
      const lab = action==='lab'||action==='explorer'||button.dataset.orbitSlot==='lab'||!Object.hasOwn(icons,action);
      if(lab){button.dataset.orbitSlot='lab';hasLab=true;}
      const key = lab?'lab':icons[action];
      const label = action==='system'?'Solar system':button.textContent.trim();
      const src = window.__atlasNavIcons?.[key] || (scriptURL?new URL('Navigator/'+key+'.webp',scriptURL).href:button.querySelector('img')?.src);
      const box=document.createElement('i');box.className='navArtWrap';
      const image=document.createElement('img');image.className='navArtE';image.alt='';if(src)image.src=src;
      box.append(image);
      const caption=document.createElement('small');caption.textContent=label;
      button.replaceChildren(box,caption);
    }
    orbit.dataset.hubLab=hasLab?'yes':'no';
    orbit.classList.remove('compactView','classicView');
    for(const el of [...home.children])if(el.tagName==='DIV'&&el!==orbit&&!el.classList.contains('homeFoot'))el.remove();
    if(!home.querySelector('.homeFoot')){
      const foot=document.createElement('div');foot.className='homeFoot';
      const cta=home.querySelector(':scope>button.primary');if(cta)foot.append(cta);
      const progress=home.querySelector(':scope>small');if(progress){const meta=document.createElement('div');meta.className='homeMeta';progress.classList.add('homeCount');meta.append(progress);foot.append(meta);}
      home.append(foot);
    }
    requestAnimationFrame(fit);
  }
  function fit(){
    const orbit=document.querySelector('.atlasSharedHome .home-orbit');if(!orbit)return;
    orbit.style.zoom='';
    const rect=orbit.getBoundingClientRect();
    if(!rect.width||!rect.height)return;
    const nodes=[...orbit.querySelectorAll(':scope>button,:scope>img')];
    const boxes=nodes.map(el=>el.getBoundingClientRect());
    const scale=Math.min(1,...boxes.map(b=>Math.min(rect.width/(b.width+2*Math.abs((b.left+b.width/2)-(rect.left+rect.width/2))+8),rect.height/(b.height+2*Math.abs((b.top+b.height/2)-(rect.top+rect.height/2))+8))));
    // Keep all destinations inside the available orbit without hiding overflow.
    if(scale<1)orbit.style.zoom=String(Math.max(.1,scale));
  }
  function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh);}}
  function init(){const main=document.getElementById('main');if(!main)return;new MutationObserver(schedule).observe(main,{childList:true,subtree:true});new ResizeObserver(fit).observe(main);refresh();}
  window.AtlasExpeditionHub=Object.freeze({refresh:schedule});
  window.addEventListener('resize',fit,{passive:true});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
