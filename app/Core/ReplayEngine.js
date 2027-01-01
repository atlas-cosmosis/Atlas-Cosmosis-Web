/* Shared, bounded replay selection for the host and sandboxed game documents. */
(function(root) {
  'use strict';
  const memory = Object.create(null);
  let remote = false, editionName = 'base';
  const norm = x => String(x ?? '').trim().toLowerCase().replace(/\s+/g,' ');
  function hash(x) {
    let h=2166136261;
    for(const c of norm(x)) {h^=c.codePointAt(0);h=Math.imul(h,16777619)}
    return (h>>>0).toString(36);
  }
  function shuffle(input,random=Math.random) {
    const a=[...input];
    for(let i=a.length-1;i>0;i--) {const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  function cleanHistory(value) {
    const out=Object.create(null);
    if(!value||typeof value!=='object')return out;
    for(const [scope,runs] of Object.entries(value).slice(-64)) {
      if(!/^[a-zA-Z0-9:|._-]{1,180}$/.test(scope)||!Array.isArray(runs))continue;
      const valid=runs.slice(-2).filter(Array.isArray).map(r=>[...new Set(r.filter(x=>typeof x==='string'&&/^[a-z0-9]{1,16}$/.test(x)))].slice(0,80));
      if(valid.length)out[scope]=valid;
    }
    return out;
  }
  function remember(history,scope,ids) {
    const h=cleanHistory(history);
    if(!/^[a-zA-Z0-9:|._-]{1,180}$/.test(scope))return h;
    const clean=[...new Set(ids.filter(x=>typeof x==='string'&&/^[a-z0-9]{1,16}$/.test(x)))].slice(0,80);
    const previous=h[scope]||[];delete h[scope];h[scope]=[...previous.slice(-1),clean];
    return cleanHistory(h);
  }
  // Within each priority band, prefer unseen items, then older items, then recent items.
  // Duplicate identities are excluded even when the pool is small.
  function choose(items,n,history=[],key=x=>String(x),priority=()=>0,random=Math.random,group=null) {
    const recent=Array.isArray(history)?history:[],sets=recent.map(r=>new Set(r));
    const seen=new Set(),rows=[];
    for(const item of shuffle(items,random)) {
      const id=hash(key(item));if(seen.has(id))continue;seen.add(id);
      let age=0;for(let i=0;i<sets.length;i++)if(sets[i].has(id))age=i+1;
      rows.push({item,id,age,priority:Number(priority(item))||0});
    }
    rows.sort((a,b)=>a.priority-b.priority||a.age-b.age);
    if(group){
      const balanced=[];
      for(let i=0;i<rows.length;){
        let end=i+1;while(end<rows.length&&rows[end].priority===rows[i].priority&&rows[end].age===rows[i].age)end++;
        const groups=new Map();
        for(const row of rows.slice(i,end)){const k=group(row.item);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(row)}
        while(groups.size){for(const [k,items] of groups){balanced.push(items.shift());if(!items.length)groups.delete(k)}}
        i=end;
      }
      return balanced.slice(0,Math.max(0,n));
    }
    return rows.slice(0,Math.max(0,n));
  }
  function select(scope,items,n,key,priority,group) {
    const history=root.AtlasReplayStore?.read?.()||memory;
    const rows=choose(items,n,history[scope]||[],key,priority,Math.random,group);
    if(rows.length) {
      const ids=rows.map(r=>r.id);
      if(root.AtlasReplayStore?.write)root.AtlasReplayStore.write(scope,ids);
      else {memory[scope]=[...(memory[scope]||[]).slice(-1),ids];
        if(remote)parent.postMessage({atlasMsg:'replayRecord',scope,ids},'*');}
    }
    return rows.map(r=>r.item);
  }
  root.addEventListener('message',e=>{
    if(e.source!==parent||parent===root||e.data?.atlasMsg!=='init')return;
    remote=true;editionName=String(e.data.edition||'').toLowerCase().includes('hard')?'hard':'base';Object.assign(memory,cleanHistory(e.data.prefs?.replayHistory));
  });
  function universal(id,items,n,key=x=>x.question||((x.term||'')+'|'+(x.meaning||''))) {
    const scope=['u',id,gameScope.bookId||selectedSystem,hash(gameScope.planet||'all'),poolMode].join('|');
    return select(scope,items,n,key,x=>poolMode==='all'?0:x.earned?0:1);
  }
  root.AtlasReplay=Object.freeze({shuffle,hash,cleanHistory,remember,choose,select,universal,edition:()=>editionName});
})(window);
