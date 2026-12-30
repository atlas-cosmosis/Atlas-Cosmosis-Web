(() => {
  'use strict';
  const assets = new URL('Navigator/', document.currentScript.src);
  const icons = {system:'system', arcade:'arcade', expedition:'mission', knowledge:'knowledge',
    graph:'constellations', lab:'lab', explorer:'lab'};
  const positions = {system:'1 / 1 / 2 / 4', arcade:'2 / 3', expedition:'3 / 3', knowledge:'3 / 1',
    graph:'2 / 1', lab:'3 / 2', explorer:'3 / 2'};
  const style = document.createElement('style');
  style.textContent = `
    html body.home-view > main > .home.homeOrb:has(.atlas-expedition-orbit) {
      display:grid; grid-template-columns:minmax(0,1fr);
      grid-template-rows:auto auto auto;
      grid-template-areas:"intro" "orbit" "foot";
      width:min(100%,1000px); height:auto; min-height:min-content;
      margin-inline:auto; gap:clamp(8px,1.5vh,20px);
      justify-items:center; align-content:safe center; padding:12px;
    }
    .atlas-expedition-intro { grid-area:intro; }
    .atlas-expedition-orbit { grid-area:orbit; }
    .atlas-expedition-orbit ~ .homeFoot { grid-area:foot; }
    .home:has(.atlas-expedition-orbit) .homeCount { white-space:normal; text-align:center; }
    .atlas-expedition-intro { min-width:0; max-width:56ch; text-align:center; }
    .atlas-expedition-intro h1 { position:static; margin:.25em 0; line-height:1.15; }
    .atlas-expedition-intro p { margin:.35em 0; }
    .atlas-expedition-orbit ~ .homeFoot { min-width:0; width:100%; }
    html body header #courseHome.atlasGateway #homeArt {
      display:inline-flex; width:24px; height:24px; flex:none; align-items:center;
    }
    html body header #courseHome.atlasGateway #homeArt > :is(img,svg) {
      width:100%; height:100%; object-fit:contain;
    }
    .atlas-expedition-orbit {
      isolation:isolate; position:relative; inset:auto; overflow:visible; display:grid; align-items:center; justify-items:center;
      grid-template-columns:repeat(3,minmax(0,1fr)); grid-template-rows:auto auto auto;
      width:min(100%,550px); min-width:0; height:auto; background:transparent; border:0; gap:clamp(5px,1.4vw,16px); padding:7px 3px;
    }
    .atlas-expedition-orbit::before {
      content:''; position:absolute; inset:15% 9% 13%; border-radius:50%;
      border:1px dashed var(--expedition-accent,var(--ac-line,#83a7bd)); opacity:.46;
      transform:rotate(-12deg); pointer-events:none; z-index:-1;
    }
    .atlas-expedition-orbit > .atlas-orbit-cosmos {
      grid-area:2 / 2; width:clamp(56px,min(18vw,15dvh),128px); max-width:100%; height:auto; object-fit:contain;
    }
    html body .atlas-expedition-orbit > button[data-go] {
      position:static; inset:auto; transform:none; min-height:44px; min-width:44px; max-width:100%;
      display:grid; justify-items:center; align-content:center; gap:3px; padding:2px; background:none!important;
      border:0!important; box-shadow:none!important; white-space:normal!important; text-align:center;
    }
    .atlas-expedition-orbit button::before,.atlas-expedition-orbit button::after { display:none!important; }
    .atlas-expedition-orbit .atlas-orbit-icon {
      width:clamp(34px,min(14vw,10dvh),76px); height:auto; aspect-ratio:1; object-fit:contain;
      filter:drop-shadow(0 3px 8px #667fd54a);
    }
    .atlas-expedition-orbit .atlas-orbit-label {
      font-size:clamp(.7rem,2.8vw,.9rem); line-height:1.2; padding:.25em .48em;
      border-radius:12px; border:1px solid var(--ac-line,var(--line,#557587));
      background:var(--ac-panel,var(--panel,#162641)); color:var(--ac-text,var(--ink,#eef5ff));
      overflow-wrap:anywhere;
    }
    html body header #courseHome.atlasGateway {
      display:inline-flex; justify-content:center; align-items:center; gap:6px; width:auto; min-width:44px;
    }
    html body header #courseHome.atlasGateway[hidden] { display:none!important; }
    html body header #courseHome.atlasGateway::after { content:none; display:none; }
    @media (min-width:620px) and (orientation:landscape) {
      html body.home-view > main > .home.homeOrb:has(.atlas-expedition-orbit) {
        grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);
        grid-template-rows:auto auto;
        grid-template-areas:"orbit intro" "orbit foot";
        align-items:center; column-gap:clamp(12px,4vw,40px); padding-inline:12px;
      }
    }
    @media (max-width:440px) {
      .atlas-expedition-orbit:has([data-go=lab],[data-go=explorer]) { column-gap:2px; }
    }`;
  document.head.append(style);

  function refresh() {
    const orbit = document.querySelector('.home .home-orbit');
    if (!orbit) return;
    const buttons = [...orbit.querySelectorAll(':scope > button[data-go]')];
    if (!buttons.some(button => button.dataset.go === 'system')) return;
    if (buttons.some(button => !Object.hasOwn(icons,button.dataset.go))) return;
    const hub = document.createElement('nav');
    hub.className = 'atlas-expedition-orbit';
    hub.setAttribute('aria-label','Expedition navigation');
    const cosmos = orbit.querySelector(':scope > img, :scope > :is(picture,span,div) img');
    if (cosmos) {
      cosmos.classList.add('atlas-orbit-cosmos');
      hub.append(cosmos);
    }
    for (const button of buttons) {
      const action = button.dataset.go;
      const label = action === 'system' ? 'Solar system' : button.textContent.trim();
      const icon = document.createElement('img');
      icon.alt = '';
      icon.className = 'atlas-orbit-icon';
      // Optional artwork override is a relative shared Navigator filename.
      const custom = button.dataset.orbitIcon;
      const file = /^[a-z0-9-]+\.webp$/i.test(custom || '') ? custom : icons[action]+'.webp';
      icon.src = new URL(file,assets).href;
      const caption = document.createElement('span');
      caption.className = 'atlas-orbit-label';
      caption.textContent = label;
      button.style.cssText = '';
      button.style.gridArea = positions[action];
      button.replaceChildren(icon,caption);
      hub.append(button);
    }
    orbit.replaceWith(hub);
  }
  const main = document.querySelector('#main');
  if (!main) return;
  new MutationObserver(refresh).observe(main,{childList:true,subtree:true});
  refresh();
})();
