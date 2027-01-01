/* Atlas shared library v1. Native DOM/SVG/CSS. No runtime downloads or preloading. */
const AtlasAssets7=Object.freeze({version:1,character(expression='normal'){return typeof art!=='undefined'?(art[expression]||art.normal):null},background(ctx,w,h){gameStars(ctx,w,h)},releaseBackground(ctx){releaseGameBackdrop(ctx)},sound(kind){arcadeSound(kind)},
  // Shared inline vector, used by future games without external fetches.
  shipMarkup:'<g class="ship" transform="translate(320 65)"><path d="M-10 31L0 59L10 31" fill="#81f9ff"/>'+shipUi+'</g>'});
const AtlasEffects=Object.freeze({version:1,play(container,kind,options={}){
 if(!container?.isConnected)return null;
 const presets={impact:{count:7,size:35,duration:380},'object-destroy':{count:14,size:75,duration:620},'ship-destroy':{count:24,size:118,duration:850}};
 const p=presets[kind];if(!p)return null;const r=container.getBoundingClientRect(),a=options.anchor?.getBoundingClientRect();if(!r.width||!r.height)return null;
 const el=document.createElement('span');el.className='atlasEffect';el.dataset.effect=kind;el.setAttribute('aria-hidden','true');
 const reduced=options.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;const size=Math.max(12,Math.min(180,Number(options.size)||p.size));
 el.style.left=((a?a.left+a.width/2:r.left+r.width/2)-r.left)/r.width*100+'%';el.style.top=((a?a.top+a.height/2:r.top+r.height/2)-r.top)/r.height*100+'%';
 el.style.setProperty('--fx-size',size+'px');el.style.setProperty('--fx-time',(reduced?100:p.duration)+'ms');el.style.setProperty('--fx-colour',options.colour&&CSS.supports('color',options.colour)?options.colour:'#ffac62');
 const count=reduced?0:p.count;for(let i=0;i<count;i++){const particle=document.createElement('i'),angle=i*2.399963;particle.style.setProperty('--dx',(Math.cos(angle)*(0.36+i%3*.12)*size).toFixed(2)+'px');particle.style.setProperty('--dy',(Math.sin(angle)*(0.36+i%3*.12)*size).toFixed(2)+'px');el.append(particle)}
 if(reduced)el.classList.add('atlasEffectReduced7');container.classList.add('atlasEffectHost7');container.append(el);const dispose=()=>{clearTimeout(expiry);el.remove()};const expiry=setTimeout(dispose,(reduced?100:p.duration)+80);el.addEventListener('animationend',e=>{if(e.target===el)dispose()});el.addEventListener('animationcancel',e=>{if(e.target===el)dispose()});return el;
}});

// Versioned local asset descriptors; resolving an ID never starts playback or fetches.
const AtlasResources8=(()=>{
 const voiceIDs=['3','2','1','launch','success','fail'];
 const transitionArt=kind=>{
  if(kind==='portal')return '<g><circle cx="500" cy="350" r="180" stroke-dasharray="52 14 8 14"/><circle cx="500" cy="350" r="248" stroke-dasharray="4 12"/><circle cx="500" cy="350" r="305" stroke-dasharray="110 30"/></g>';
  if(kind==='scanner')return '<g opacity=".28">'+Array.from({length:21},(_,i)=>'<path d="M'+i*50+' 0V700"/>').join('')+Array.from({length:15},(_,i)=>'<path d="M0 '+i*50+'H1000"/>').join('')+'</g><g><path d="M0 350H1000" stroke-width="6"/><path d="M0 338H1000M0 362H1000" opacity=".5"/></g>';
  if(kind==='warp')return '<g>'+Array.from({length:72},(_,i)=>{let a=i*2.399963,x=Math.cos(a),y=Math.sin(a),r=130+i%6*25;return '<path d="M'+(500+x*r).toFixed(1)+' '+(350+y*r).toFixed(1)+'L'+(500+x*(r+100)).toFixed(1)+' '+(350+y*(r+100)).toFixed(1)+'"/>'}).join('')+'</g>';
  return null;
 };
 const entries=[...voiceIDs.map(k=>({id:'voice.courier.'+k,kind:'audio',path:'Assets/Sounds/courier-'+k+'.ogg',version:1})),...['normal','happy','think'].map(k=>({id:'character.cosmos.'+k,kind:'character',expression:k,version:1})),{id:'vehicle.ship.standard',kind:'vector',version:1},{id:'background.starfield.standard',kind:'canvas',version:1},...['impact','object-destroy','ship-destroy'].map(k=>({id:'effect.'+k,kind:'effect',preset:k,version:1})),...['portal','scanner','warp'].map(k=>({id:'transition.arcade.'+k,kind:'transition',variant:k,version:2}))];
 const records=Object.freeze(Object.fromEntries(entries.map(r=>[r.id,Object.freeze(r)]))),leases=new WeakMap();
 const soundIDs=Object.freeze(['ballWink','ballWarp','ballPop','wrongImpact','novaCorrect','novaPop','novaCrash','novaWarp','novaBoost','signalGlitch']);
 return Object.freeze({version:1,describe:id=>Object.hasOwn(records,id)?records[id]:null,list:()=>Object.values(records),soundIDs,
 transition(id){const r=records[id];return r?.kind==='transition'?transitionArt(r.variant):null},
 character(id){const r=records[id];return r?.kind==='character'?AtlasAssets7.character(r.expression):null},
 vector(id){return id==='vehicle.ship.standard'?AtlasAssets7.shipMarkup:null},
 drawBackground(id,ctx,w,h){if(id!=='background.starfield.standard')return false;AtlasAssets7.background(ctx,w,h);return true},
 releaseBackground(ctx){AtlasAssets7.releaseBackground(ctx)},
 effect(id,container,options){const r=records[id];return r?.kind==='effect'?AtlasEffects.play(container,r.preset,options):null},
 playSound(id){if(!soundIDs.includes(id))return false;AtlasAssets7.sound(id);return true},
 audio(id){const record=records[id];if(record?.kind!=='audio')return null;const a=new Audio(),file=typeof localResources5!=='undefined'?localResources5.file(record.path):null;if(file){const url=URL.createObjectURL(file);leases.set(a,url);a.src=url}else a.src=pathURL(record.path);a.preload='auto';return a},
 disposeAudio(a){if(!a)return;a.pause();a.onended=a.onerror=a.ontimeupdate=null;a.removeAttribute('src');a.load();const url=leases.get(a);if(url){URL.revokeObjectURL(url);leases.delete(a)}}});
})();
