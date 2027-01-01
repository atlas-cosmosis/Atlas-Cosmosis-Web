/* Embedded in every exclusive. The parent validates home and exit messages. */
(()=>{
  function send(type){
    if(parent===window)return false;
    parent.postMessage({atlasMsg:type},'*');return true;
  }
  function mount(){
    const head=document.querySelector('body>header');
    if(!head||head.querySelector('[data-game-home]'))return;
    let image=head.querySelector('img[alt="Cosmos"]');
    if(!image){image=document.createElement('img');image.alt='';}
    const button=document.createElement('button');
    button.type='button';button.dataset.gameHome='';button.title='Atlas Cosmosis home';
    button.setAttribute('aria-label','Return to Atlas Cosmosis home');
    button.style.cssText='display:grid;place-items:center;flex:none;width:44px;height:44px;min-width:44px;padding:2px;border:1px solid #52778a;border-radius:50%;background:#132b3a;cursor:pointer;';
    image.style.cssText='width:38px;height:38px;max-width:none;object-fit:contain;border-radius:50%;';
    if(image.parentElement===head)image.replaceWith(button);else head.prepend(button);
    button.append(image);
    button.onclick=()=>{if(!send('gameHome'))history.back()};
    window.addEventListener('message',e=>{
      if(e.source===parent&&e.data?.atlasMsg==='init'&&e.data.homeLogo&&!image.getAttribute('src'))image.src=e.data.homeLogo;
    });
    // Existing game headers may use either exit or exitBtnLegacy.
    document.addEventListener('click',e=>{
      if(!e.target.closest('#exit,#exit27,button[aria-label="Exit game"]'))return;
      if(!send('exitGame'))return;
      e.preventDefault();e.stopImmediatePropagation();
    },true);
    window.addEventListener('keydown',e=>{
      if(e.key!=='Escape'||e.defaultPrevented||document.querySelector('#missionBrief:not([hidden]),dialog.experienceDialog[open]'))return;
      if(!send('exitGame'))return;
      e.preventDefault();e.stopImmediatePropagation();
    },true);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount,{once:true});else mount();
})();
