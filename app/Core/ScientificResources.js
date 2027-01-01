/* Atlas scientific resources. Packaged local scripts are trusted application code.
   Hosted shards are verified as bytes and parsed as data without execution. */
(function (root) {
  'use strict';
  const fieldNames = ['v', 'n', 'f', 'sv', 'sf'];
  const callbacks = new WeakMap();
  const validId = s => typeof s === 'string' && /^[A-Za-z0-9_-]{1,100}$/.test(s);
  const validHash = s => typeof s === 'string' && /^[a-f0-9]{64}$/.test(s);
  const fail = message => { throw new Error(message); };
  const abortError = () => Object.assign(new Error('Scientific resource request cancelled'), {name:'AbortError'});
  function checkAbort(signal) { if (signal?.aborted) throw abortError(); }
  function withAbort(promise, signal) {
    if (!signal) return promise;
    if (signal.aborted) return Promise.reject(abortError());
    return new Promise((resolve, reject) => {
      const abort = () => { cleanup(); reject(abortError()); };
      const cleanup = () => signal.removeEventListener('abort', abort);
      signal.addEventListener('abort', abort, {once:true});
      promise.then(value => { cleanup(); resolve(value); }, error => { cleanup(); reject(error); });
    });
  }
  function unpack(value, expected, inflater = root.pako?.Inflate) {
    if (!Number.isSafeInteger(expected) || expected < 1 || expected > 0x7fffffff) fail('Invalid field size');
    let encoded, compressed = false;
    if (typeof value === 'string') encoded = value;
    else if (Array.isArray(value) && value.length === 2 && Number.isSafeInteger(value[0]) && Math.abs(value[0]) === expected) {
      encoded = value[1]; compressed = value[0] < 0;
    } else fail('Invalid packed field');
    if (typeof encoded !== 'string' || (encoded.length%4 || !/^[A-Za-z0-9+/]*={0,2}$/.test(encoded))) fail('Invalid base64');
    const str = root.atob(encoded), input = new Uint8Array(str.length);
    for (let i=0; i<str.length; i++) input[i]=str.charCodeAt(i);
    if (!compressed) {
      if (input.byteLength !== expected) fail('Field length mismatch');
      return input.buffer;
    }
    if (!inflater) fail('Scientific inflater unavailable');
    const out = new Uint8Array(expected), stream = new inflater({chunkSize:16384});
    let offset = 0;
    stream.onData = chunk => {
      if (offset + chunk.length > expected) fail('Inflated field exceeds declared size');
      out.set(chunk, offset); offset += chunk.length;
    };
    stream.push(input, true);
    if (stream.err || !stream.ended || offset !== expected) fail('Invalid compressed field');
    return out.buffer;
  }
  async function hash(bytes) {
    if (!root.AtlasSHA256) fail('Scientific SHA-256 is unavailable');
    return root.AtlasSHA256.digest(bytes);
  }
  function validateIndex(index, legacy=false) {
    if (!index || index.schema !== 1 || !validId(index.dataset) || !Array.isArray(index.records) || !index.resources) fail('Invalid scientific index');
    const resources = new Map(), records = new Map();
    for (const [id, r] of Object.entries(index.resources)) {
      if (!validId(id) || !r || (!legacy && (r.path !== 'shards/'+id+'.js' || !Number.isSafeInteger(r.bytes) || r.bytes < 1 || !validHash(r.sha256)))) fail('Invalid resource descriptor');
      resources.set(id, r);
    }
    for (const m of index.records) {
      if (!m || !validId(m.id) || records.has(m.id) || typeof m.name !== 'string' || typeof m.group !== 'string' ||
          !Array.isArray(m.center) || m.center.length !== 3 || !m.center.every(Number.isFinite) ||
          !Number.isSafeInteger(m.count) || m.count < 3 || m.count % 3 || !resources.has(m.resource) ||
          !['u16','u32'].includes(m.indexType) || !m.fields || (!legacy&&!validHash(m.geometrySha256))) fail('Invalid scientific record');
      for (const k of ['v','n','f']) if (!m.fields[k]) fail('Missing scientific field');
      for (const [k, f] of Object.entries(m.fields)) {
        if (!fieldNames.includes(k) || !f || !Number.isSafeInteger(f.bytes) || f.bytes < 1 || f.bytes > 0x7fffffff || (!legacy && !validHash(f.sha256))) fail('Invalid scientific field descriptor');
      }
      if (m.fields.v.bytes%6 || m.fields.n.bytes !== m.fields.v.bytes/2 ||
          m.fields.f.bytes !== m.count*(m.indexType==='u32'?4:2) ||
          !!m.fields.sv !== !!m.fields.sf || (m.fields.sv && (m.fields.sv.bytes%6 || m.fields.sf.bytes%6))) fail('Inconsistent scientific field sizes');
      records.set(m.id,m);
    }
    return {resources,records};
  }
  function parseShard(bytes, key, dataset) {
    const text = new TextDecoder('utf-8', {fatal:true}).decode(bytes);
    const prefix = 'AtlasScientificRegister('+JSON.stringify(key)+',';
    if (!text.startsWith(prefix) || !text.endsWith(');\n')) fail('Invalid scientific shard envelope');
    const data = JSON.parse(text.slice(prefix.length,-3));
    if (data.schema !== 1 || data.dataset !== dataset || !Array.isArray(data.records)) fail('Invalid scientific shard');
    return data;
  }
  root.AtlasScientificRegister = (key, payload) => {
    const callback = callbacks.get(root.document?.currentScript);
    if (!callback || callback.key !== key || callback.registered) fail('Unexpected scientific registration');
    callback.registered=true;
    if (callback.cancelled) return;
    callback.payload = payload;
  };
  function classicRead(url, key, signal) {
    return new Promise((resolve, reject) => {
      checkAbort(signal);
      const script = root.document.createElement('script'), entry = {key, payload:null,cancelled:false,registered:false};
      callbacks.set(script, entry);
      const cleanup = () => {
        signal?.removeEventListener('abort', abort); callbacks.delete(script);
        script.onload = script.onerror = null; script.remove();
      };
      // Removing a script does not reliably prevent execution. Keep its
      // registration until load/error, even after its consumer cancels.
      const abort = () => { entry.cancelled=true;entry.payload=null;reject(abortError()); };
      script.onload = () => {
        const payload=entry.payload;cleanup();
        if (!entry.cancelled) payload ? resolve(payload) : reject(new Error('Scientific script did not register'));
      };
      script.onerror = () => { cleanup();if (!entry.cancelled) reject(new Error('Could not load scientific script')); };
      signal?.addEventListener('abort', abort, {once:true});
      script.src = url.href; root.document.head.append(script);
    });
  }
  async function readBytes(response, expected, signal) {
    if (!response.ok) fail('Scientific resource HTTP '+response.status);
    const length = response.headers.get('content-length');
    if (length !== null && Number(length) !== expected) fail('Scientific resource size mismatch');
    if (!response.body?.getReader) {
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength !== expected) fail('Scientific resource size mismatch');
      return bytes;
    }
    const reader = response.body.getReader(), bytes = new Uint8Array(expected);
    let offset=0;
    try {
      while (true) {
        checkAbort(signal);
        const {done,value} = await reader.read();
        if (done) break;
        if (offset+value.length > expected) fail('Scientific resource exceeds declared size');
        bytes.set(value,offset); offset+=value.length;
      }
    } finally { if (offset!==expected) await reader.cancel().catch(()=>{}); }
    if (offset !== expected) fail('Scientific resource size mismatch');
    return bytes.buffer;
  }
  async function browserRead(key, descriptor, context, signal) {
    const base = new URL(context.baseURL), url = new URL(descriptor.path,base);
    if (url.protocol !== base.protocol || url.origin !== base.origin || !url.href.startsWith(base.href)) fail('Invalid scientific resource location');
    if (url.protocol === 'file:') return classicRead(url,key,signal);
    if (!['http:','https:'].includes(url.protocol)) fail('Unsupported scientific resource origin');
    const response = await root.fetch(url.href,{signal,cache:'no-store',credentials:'same-origin',redirect:'error'});
    const bytes = await readBytes(response,descriptor.bytes,signal);
    if (await hash(bytes) !== descriptor.sha256) fail('Scientific resource SHA-256 mismatch');
    checkAbort(signal);
    return parseShard(bytes,key,context.dataset);
  }
  function typed(name, buffer, meta) {
    if (name==='v' || name==='sv') {
      if (buffer.byteLength%6) fail('Invalid vertex field');
      return new Int16Array(buffer);
    }
    if (name==='n') return new Int8Array(buffer);
    const use32 = name==='f' && meta.indexType==='u32';
    if (buffer.byteLength%(use32?12:6)) fail('Invalid triangle field');
    return use32 ? new Uint32Array(buffer) : new Uint16Array(buffer);
  }
  function validateArrays(meta, arrays) {
    const vertices=arrays.v.length/3;
    if (arrays.n.length!==arrays.v.length || arrays.f.length!==meta.count) fail('Scientific geometry shape mismatch');
    for (const i of arrays.f) if (i>=vertices) fail('Scientific triangle index out of range');
    if (arrays.sv && arrays.sf) for (const i of arrays.sf) if (i>=arrays.sv.length/3) fail('Software triangle index out of range');
  }
  function create(index, options={}) {
    const {resources,records}=validateIndex(index,!!options.legacy);
    const loads=new Map(), read=options.read || browserRead;
    let closed=false, requests=0, decodedFields=0;
    const context={baseURL:options.baseURL,dataset:index.dataset};
    function release(key,entry) {
      if (--entry.refs!==0) return;
      if (loads.get(key)===entry) loads.delete(key);
      entry.controller.abort(); entry.decoded.clear();
    }
    function retain(key) {
      let entry=loads.get(key);
      if (!entry) {
        const controller=new AbortController();
        entry={refs:0,controller,decoded:new Map(),promise:null};
        loads.set(key,entry); requests++;
        entry.promise=Promise.resolve().then(()=>{
          checkAbort(controller.signal);
          return read(key,resources.get(key),context,controller.signal);
        }).then(payload=>{
          checkAbort(controller.signal);
          if (!payload || payload.schema!==1 || payload.dataset!==index.dataset || !Array.isArray(payload.records)) fail('Scientific shard schema mismatch');
          const map=new Map();
          for (const r of payload.records) {
            const meta=records.get(r?.id);
            if (!meta || meta.resource!==key || map.has(r.id)) fail('Unexpected scientific structure');
            for (const field of Object.keys(meta.fields)) if (!(field in r)) fail('Missing packed scientific field');
            map.set(r.id,r);
          }
          const expected=index.records.filter(m=>m.resource===key).length;
          if (map.size!==expected) fail('Incomplete scientific shard');
          return map;
        });
      }
      entry.refs++; return entry;
    }
    async function acquire(id,{signal,software=false}={}) {
      if (closed) fail('Scientific provider is closed');
      checkAbort(signal);
      const meta=records.get(id); if (!meta) fail('Unknown scientific structure');
      const entry=retain(meta.resource);
      let released=false;
      const done=()=>{ if (!released) {released=true; release(meta.resource,entry);} };
      try {
        const packed=(await withAbort(entry.promise,signal)).get(id);
        checkAbort(signal);checkAbort(entry.controller.signal);
        let fields=entry.decoded.get(id);
        if (!fields) {fields=new Map();entry.decoded.set(id,fields);}
        const fieldJob=name=>{
          if (!fields.has(name)) {
            const job=(async()=>{
              const spec=meta.fields[name], bytes=unpack(packed[name],spec.bytes,options.inflater || root.pako?.Inflate);
              if (!options.legacy && await hash(bytes)!==spec.sha256) fail('Scientific field SHA-256 mismatch');
              decodedFields++; return typed(name,bytes,meta);
            })();
            fields.set(name,job); job.catch(()=>{ if (fields.get(name)===job) fields.delete(name); });
          }
          return fields.get(name);
        };
        if (!fields.has('geometry')) {
          const job=(async()=>{
            const names=['v','n','f'];
            const parts=names.map(k=>unpack(packed[k],meta.fields[k].bytes,options.inflater || root.pako?.Inflate));
            if (!options.legacy) {
              // One digest covers the ordered vertex, normal and index bytes.
              const joined=new Uint8Array(parts.reduce((n,p)=>n+p.byteLength,0));
              let offset=0;for(const part of parts){joined.set(new Uint8Array(part),offset);offset+=part.byteLength}
              if (await hash(joined.buffer)!==meta.geometrySha256) fail('Scientific geometry SHA-256 mismatch');
            }
            decodedFields+=3;
            return Object.fromEntries(names.map((k,i)=>[k,typed(k,parts[i],meta)]));
          })();
          fields.set('geometry',job);job.catch(()=>{if(fields.get('geometry')===job)fields.delete('geometry')});
        }
        const preview=software&&meta.fields.sv?['sv','sf']:[];
        const [geometry,...values]=await withAbort(Promise.all([fields.get('geometry'),...preview.map(fieldJob)]),signal);
        checkAbort(signal);checkAbort(entry.controller.signal);
        const arrays={...geometry,...Object.fromEntries(preview.map((name,i)=>[name,values[i]]))};
        validateArrays(meta,arrays);
        return {meta,arrays,release:done};
      } catch (error) { done(); throw error; }
    }
    function close() {
      closed=true;
      for (const entry of loads.values()) {entry.controller.abort();entry.decoded.clear();}
      loads.clear();
    }
    function stats() {
      return {closed,requests,decodedFields,activeResources:loads.size,leases:Array.from(loads.values()).reduce((n,e)=>n+e.refs,0)};
    }
    return {acquire,close,stats,records:index.records};
  }
  function legacyProvider(meshes) {
    const packed=new Map(meshes.map(m=>[m.id,m]));
    const length=value=>typeof value==='string' ? Math.floor(value.length*3/4)-(value.endsWith('==')?2:value.endsWith('=')?1:0) : Math.abs(value[0]);
    const records=meshes.map(m=>({id:m.id,name:m.name,group:m.group,center:m.center,count:m.count,resource:'legacy',indexType:'u16',
      fields:Object.fromEntries(fieldNames.filter(k=>m[k]!==undefined).map(k=>[k,{bytes:length(m[k])}]))}));
    const index={schema:1,dataset:'chey-anatomy',records,resources:{legacy:{}}};
    return create(index,{legacy:true,read:async()=>({schema:1,dataset:index.dataset,records:Array.from(packed.values())})});
  }
  function splitIndexed(vertices,normals,indices,maxVertices=65536) {
    if (!Number.isInteger(maxVertices) || maxVertices<3 || maxVertices>65536 || vertices.length%3 ||
        normals.length!==vertices.length || indices.length%3) fail('Invalid indexed geometry');
    const count=vertices.length/3, chunks=[];
    let map=new Map(), v=[], n=[], f=[];
    function flush() {
      if (!f.length) return;
      chunks.push({vertices:new Int16Array(v),normals:new Int8Array(n),indices:new Uint16Array(f)});
      map=new Map();v=[];n=[];f=[];
    }
    for (let t=0;t<indices.length;t+=3) {
      const tri=[indices[t],indices[t+1],indices[t+2]];
      if (tri.some(i=>!Number.isInteger(i)||i<0||i>=count)) fail('Invalid indexed geometry');
      const missing=new Set(tri.filter(i=>!map.has(i))).size;
      if (map.size+missing>maxVertices) flush();
      for (const i of tri) {
        let j=map.get(i);
        if (j===undefined) {
          j=map.size;map.set(i,j);
          v.push(vertices[i*3],vertices[i*3+1],vertices[i*3+2]);
          n.push(normals[i*3],normals[i*3+1],normals[i*3+2]);
        }
        f.push(j);
      }
    }
    flush(); return chunks;
  }
  root.AtlasScientificResources={create,legacyProvider,splitIndexed,unpack,validateIndex,parseShard};
  if (typeof module!=='undefined' && module.exports) module.exports=root.AtlasScientificResources;
})(globalThis);
