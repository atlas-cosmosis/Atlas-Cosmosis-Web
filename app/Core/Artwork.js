/* Pack authors choose a local composition and two colours. No image URLs or markup. */
const RadioArt=(()=>{
 const colours=['#172553','#73e5eb'];
 const presets=new Map([['lo-fi-starter',['dusk','#472450','#fa996f']],['deep-space-starter',['orbit','#15255c','#529dff']],['low-orbit',['horizon','#332045','#f3c869']]]);
 function read(spec,id){
  if(spec?.version===1&&spec.emblem==='cosmic-radio'&&['orbit','dusk','horizon'].includes(spec.layout)&&[spec.base,spec.light].every(themeHexColour)){
   const {layout,base,light}=spec;return {version:1,emblem:'cosmic-radio',layout,base,light}
  }
  const [layout,base,light]=presets.get(id)||['orbit',...colours];
  return {version:1,emblem:'cosmic-radio',layout,base,light}
 }
 function art(spec,id){
  const a=read(spec,id);
  return `<span class="radioArt ${a.layout}" style="--night:${a.base};--beam:${a.light}" aria-hidden="true"><img src="Assets/Shared/radio.svg" alt=""></span>`
 }
 return {read,art}
})();
function themeHexColour(x){return typeof x==='string'&&/^#[a-f\d]{6}$/i.test(x)}
const themeSkies=new Set(['neon','binary','drift','prism','black','chart','moss','tidal','nebula']);
const themePresets=new Map([
 ['bi-nary-star',{tokens:['#0e102b','#1c163d','#291e52','#f7f2ff','#d1c1e8','#7d4b94','#f55ca8','#6ea8ff'],ribbon:['#d60270','#9b4f96','#0038a8'],sky:'binary'}],
 ['event-horizon',{tokens:['#000000','#080a0f','#11151f','#f0f4ff','#a9b6cc','#2e3a4d','#7dd3fc','#fbbf24'],ribbon:['#1e293b','#7dd3fc','#818cf8'],sky:'black'}],
 ['mossy-moonbase',{tokens:['#0a1714','#122620','#1b362e','#eef7f2','#b2cfc2','#3f6b5c','#6ee7b7','#fde047'],ribbon:['#2d6a4f','#6ee7b7','#fde047'],sky:'moss'}],
 ['pan-galactic-drift',{tokens:['#0b1526','#13233d','#1c3254','#f4fbff','#b8d4e8','#2e7da8','#ff5ca8','#ffd84d'],ribbon:['#ff218c','#ffd800','#21b1ff'],sky:'drift'}],
 ['prism-nebula',{tokens:['#110f1d','#1c1930','#282342','#fbf8ff','#c9c2df','#62568a','#5ce1e6','#ffd166'],ribbon:['#e40303','#ff8c00','#ffed00','#008026','#24408e','#732982'],sky:'prism'}],
 ['solar-parchment',{tokens:['#fbf6ec','#fffdf8','#f2e8d5','#231b12','#5c4b37','#b89f80','#b54f06','#1d4ed8'],ribbon:['#b54f06','#e09f3e','#1d4ed8'],sky:'chart'}],
 ['synthwave-supernova',{tokens:['#080416','#130b2b','#1e1342','#f3f7ff','#b7c3eb','#5b3296','#00f5d4','#ff2e97'],ribbon:['#ff2e97','#9d4edd','#00f5d4'],sky:'neon'}],
 ['tidal-night',{tokens:['#101829','#142137','#1c2d45','#edf6fc','#b7cadb','#435b73','#99e2df','#ffe08a'],ribbon:['#437be0','#78e3cc','#ffe08a'],sky:'tidal'}]
]);
const themeFallback=Object.freeze({tokens:['#11192b','#1a253d','#253452','#eef4fb','#b4c4d8','#4b607a','#7fa6c9','#d4e3f2'],ribbon:['#4b607a','#7fa6c9','#d4e3f2'],sky:'nebula'});
function themeSpec(t,id){
 const c=t?.tokens;
 if(Array.isArray(c)&&c.length===8&&c.every(themeHexColour)){
  const r=Array.isArray(t.ribbon)&&t.ribbon.length>=2&&t.ribbon.length<=6&&t.ribbon.every(themeHexColour)?t.ribbon:c.slice(6);
  const sky=typeof t.sky==='string'&&themeSkies.has(t.sky)?t.sky:id==='event-horizon'?'black':id==='solar-parchment'?'chart':'nebula';
  return {tokens:c,ribbon:r,sky};
 }
 return (typeof id==='string'&&themePresets.get(id))||themeFallback;
}
function renderArtworkTile(t,id){
 const spec=themeSpec(t,id),c=spec.tokens,r=spec.ribbon;
 return `<span aria-hidden="true" class="skySample" data-sky-preview="${spec.sky}" style="--night:${c[0]};--beam:${c[6]};--dot:${c[7]};--ring:${c[5]};--stripe:linear-gradient(90deg,${r.join(',')})"><i></i><b></b><em></em></span>`
}
