/* Course-side optional Arcade invitations. */
function AtlasBreakClient(){
 if(parent===window||typeof DATA==='undefined'||typeof render!=='function')return;
 let request=0,card=null,current=null;
 const style=document.createElement('style');
 style.textContent=`
 .breakRecommend{border:1px solid #6485a2;border-radius:14px;padding:14px;background:var(--ac-panel,#192b40);color:var(--ac-text,#e8f4fb)}
 .breakRecommend[hidden]{display:none!important}.breakRecommend h3,.breakRecommend p{margin:0 0 8px}
 .breakRest{position:absolute;top:14px;right:14px;z-index:3;width:min(360px,46vw);text-align:left}
 .breakRest .row{display:flex;gap:6px;flex-wrap:wrap}
 @media(orientation:portrait){.breakRest{top:auto;bottom:68px;left:12px;right:12px;width:auto}}`;
 document.head.append(style);
 const send=(type,data={})=>parent.postMessage({atlasMsg:type,...data},'*');
 function decorate(){
   card?.remove();card=null;current=null;
   if(DATA.systemId==='ATLAS101'||view!=='midpoint')return;
   const anchor=document.querySelector('.journeyActions');
   if(!anchor)return;
   card=document.createElement('section');card.className='panel breakRecommend';
   card.setAttribute('aria-label','Cosmos recommends');card.hidden=true;
   anchor.before(card);
   send('breakRequest',{planetId:String(pages[idx]?.planetId??0),request:++request,stage:view,ids:[...S.ids]});
 }
 function draw(d){
   if(!card?.isConnected||d.request!==request)return;
   if(!d.game){card.hidden=true;return}
   current=d.game;card.hidden=false;
   const label=document.createElement('p');label.className='kicker';label.textContent='Cosmos recommends · Arcade break';
   const title=document.createElement('h3');title.textContent=d.title;
   const desc=document.createElement('p');desc.textContent=d.description;
   const go=document.createElement('button');go.className='primary';go.textContent='Play this game →';
   go.onclick=()=>{
     const n=pages[idx+1]?.id||null;
     send('breakOpen',{game:current,planetId:String(pages[idx]?.planetId??0),resumePage:n,atEnd:!n,ids:[...S.ids]});
   };
   const pass=document.createElement('button');pass.textContent='Pass';
   pass.onclick=()=>{S.exclusiveRuns=[...(S.exclusiveRuns||[]),{id:'pass-'+Date.now(),game:current,time:Date.now(),planetId:String(pages[idx].planetId),source:'break',outcome:'passed',won:null,correct:0,total:0}].slice(-500);save();goToNext()};
   function goToNext(){if(idx+1<pages.length)window.go('lesson',idx+1,true);else finishRoute()}
   card.replaceChildren(label,title,desc,go,pass);
 }
 const base=render;render=function(...args){const r=base(...args);decorate();return r};
 window.addEventListener('message',e=>{
   if(e.source!==parent||!e.data)return;
   if(e.data.atlasMsg==='breakSuggestion')draw(e.data);
   if(e.data.atlasMsg==='breakContinue'&&e.data.atEnd)goToSummary();
   if(e.data.atlasMsg==='breakResult'&&e.data.bookId===DATA.id){
     const r=e.data.result;if(!r||typeof r.id!=='string'||![true,false,null].includes(r.won))return;
     const runs=Array.isArray(S.exclusiveRuns)?S.exclusiveRuns:[];
     if(!runs.some(x=>x.id===r.id)){S.exclusiveRuns=[...runs,r].slice(-500);save()}
   }
 });
 function goToSummary(){finishRoute()}
 decorate();
}
if(typeof DATA!=='undefined'&&parent!==window)AtlasBreakClient();
