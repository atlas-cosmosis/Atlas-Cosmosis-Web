/* Cosmos Flight School uses a focused game invitation at each planet. */
(function () {
  'use strict';
  if(typeof DATA==='undefined'||DATA.systemId!=='ATLAS101')return;
  sourceList=function(){return '<p>Atlas Cosmosis · Flight School guide</p><p>Use the lesson, star chart and controls shown in this expedition to review the workflow.</p>'};
  const missions=[
    ['flight-news','Cosmos World News: Junior Anchor','Check the evidence and earn promotion to anchor.'],
    ['orbit-navigator','Constellation Builder','Connect related knowledge stars on the map.'],
    ['fragment-run','Fragment Rush','Steer through debris and collect the matching knowledge gates.'],
    ['flight-news','Cosmos World News: Junior Anchor','Return to the studio for your final audition.']
  ];
  const oldJourney=journeyUi;
  journeyUi=function(final=false){
    if(final)return oldJourney(final);
    const [id,title,description]=missions[Math.floor(idx/2)];
    return '<section class="flightInvite" aria-labelledby="inviteTitle">'+
      '<img src="../../Assets/Shared/Navigator/arcade.webp" width="104" height="104" alt=""><p class="kicker">Cosmos · Flight School</p><h1 id="inviteTitle">Fancy an Arcade break?</h1>'+
      '<p>Cosmos has a quick challenge for you.</p><h2>'+esc(title)+'</h2><p>'+esc(description)+'</p>'+
      '<p class="muted">Play a round or pass. Either way, your journey continues.</p>'+
      '<div class="row"><button class="primary" data-flightPlay>Play mission →</button>'+
      '<button data-flightPass>Pass</button></div></section>';
  };
  nextJourney=function(){
    if(idx%2===0||!S.ids.includes(pages[idx].id)){
      if(idx+1<pages.length)go('lesson',idx+1,true);else finishRoute();
      return;
    }
    go('midpoint',idx,false);
  };
  document.addEventListener('click',e=>{
    if(e.target.closest('[data-flightPass]')){
      e.preventDefault();e.stopImmediatePropagation();
      const mission=missions[Math.floor(idx/2)];
      S.exclusiveRuns=[...(S.exclusiveRuns||[]),{id:'pass-'+Date.now(),game:'ATLAS101:'+mission[0],time:Date.now(),planetId:String(pages[idx].planetId),source:'break',outcome:'passed',won:null,correct:0,total:0}].slice(-500);save();
      if(idx+1<pages.length)go('lesson',idx+1,true);else finishRoute();
    }
    if(e.target.closest('[data-flightPlay]')){
      e.preventDefault();e.stopImmediatePropagation();
      if(parent===window){
        // Save the next location before leaving a standalone edition.
        const game=DATA.customGames.find(g=>g.id===missions[Math.floor(idx/2)][0]);
        if(!game)return;
        if(idx+1<pages.length)go('lesson',idx+1,false);else finishRoute();
        location.href=game.entry+'?autostart=1';return;
      }
      const mission=missions[Math.floor(idx/2)],next=pages[idx+1];
      parent.postMessage({atlasMsg:'breakOpen',game:'ATLAS101:'+mission[0],
        planetId:Number(pages[idx].planetId),resumePage:next?.id||null,atEnd:!next},'*');
    }
  },true);
})();
