/* Runtime raster processing. Originals are fetched once per version, never overwritten. */
(() => {
  'use strict';
  const VERSION='runtime-1',DB_NAME='avery-sticker-images',STORE='images';
  const memory=new Map(),pending=new Map(),queue=[];let active=0,database=null;
  const counters={fetches:0,encoded:0,cacheHits:0,memoryHits:0,skipped:0,failures:0,sourceBytes:0,encodedBytes:0};
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function options(raw={}){
    const c=raw.compression||{},maxSide=clamp(Number(c.maxSide)||512,64,1024),displaySize=clamp(Number(raw.maxSize)||132,32,240);
    return {enabled:c.enabled!==false,quality:clamp(Number(c.quality)||.86,.5,.98),maxSide,maxBytes:clamp(Number(c.maxBytes)||98304,4096,1048576),side:Math.ceil(Math.min(maxSide,displaySize*Math.min(3,Math.max(2,window.devicePixelRatio||1)))),maxEntries:clamp(Number(c.cacheEntries)||128,8,512),cacheBytes:clamp(Number(c.cacheBytes)||33554432,1048576,134217728)};
  }
  function key(asset,source,opts){return [VERSION,opts.enabled?'on':'off',new URL(source,location.href).href,asset.version||'1',opts.side,opts.quality,opts.maxBytes].join('|');}
  function original(source,mode,reason=''){counters.skipped++;return {url:source,compressed:false,mode,cacheHit:false,reason,release(){}};}
  function openDB(){
    if(database)return database;
    database=new Promise(resolve=>{
      let idb;try{idb=window.indexedDB;}catch{resolve(null);return;}if(!idb){resolve(null);return;}
      let request,settled=false;const finish=db=>{if(!settled){settled=true;resolve(db);}};
      const timer=setTimeout(()=>finish(null),1500);
      try{request=idb.open(DB_NAME,1);}catch{clearTimeout(timer);finish(null);return;}
      request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains(STORE))request.result.createObjectStore(STORE,{keyPath:'key'});};
      request.onsuccess=()=>{clearTimeout(timer);if(settled){request.result.close();return;}request.result.onversionchange=()=>{request.result.close();database=null;};finish(request.result);};
      request.onerror=()=>{clearTimeout(timer);finish(null);};request.onblocked=()=>{clearTimeout(timer);finish(null);};
    });return database;
  }
  async function cacheGet(cacheKey){
    const db=await openDB();if(!db)return null;
    return new Promise(resolve=>{try{const request=db.transaction(STORE).objectStore(STORE).get(cacheKey);request.onsuccess=()=>{const v=request.result;if(!v||!(v.width>0&&v.height>0)){resolve(null);return;}const {data,mime,...meta}=v;const blob=v.blob instanceof Blob?v.blob:data instanceof ArrayBuffer&&['image/webp','image/png'].includes(mime)?new Blob([data],{type:mime}):null;resolve(blob&&['image/webp','image/png'].includes(blob.type)?{...meta,blob}:null);};request.onerror=()=>resolve(null);}catch{resolve(null);}});
  }
  async function cachePut(record,opts){
    const db=await openDB();if(!db)return;
    let binary;try{binary=await record.blob.arrayBuffer();}catch{return;}const {blob,...meta}=record;const stored={...meta,data:binary,mime:blob.type,lastUsed:Date.now()};
    await new Promise(resolve=>{try{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(stored);tx.oncomplete=resolve;tx.onerror=()=>resolve();tx.onabort=()=>resolve();}catch{resolve();}});
    await new Promise(resolve=>{
      try{const tx=db.transaction(STORE,'readwrite'),store=tx.objectStore(STORE),request=store.getAll();request.onsuccess=()=>{const list=request.result.sort((a,b)=>b.lastUsed-a.lastUsed);let size=0;list.forEach((item,i)=>{size+=item.bytes||item.data?.byteLength||item.blob?.size||0;if(i>=opts.maxEntries||size>opts.cacheBytes)store.delete(item.key);});};tx.oncomplete=resolve;tx.onerror=()=>resolve();tx.onabort=()=>resolve();}catch{resolve();}
    });
  }
  function remember(cacheKey,record,opts){memory.delete(cacheKey);memory.set(cacheKey,record);let bytes=0;for(const item of memory.values())bytes+=item.blob.size;while(memory.size>opts.maxEntries||bytes>opts.cacheBytes){const first=memory.keys().next().value;if(first===undefined)break;bytes-=memory.get(first).blob.size;memory.delete(first);}}
  function lease(record,cacheHit,mode){
    const url=URL.createObjectURL(record.blob);let released=false;
    return {...record,url,compressed:true,mode,cacheHit,release(){if(!released){released=true;URL.revokeObjectURL(url);}}};
  }
  function drain(){while(active<2&&queue.length){const task=queue.shift();active++;task.run().then(task.resolve,task.reject).finally(()=>{active--;drain();});}}
  function limited(run){return new Promise((resolve,reject)=>{queue.push({run,resolve,reject});drain();});}
  async function animated(blob){
    const bytes=new Uint8Array(await blob.slice(0,64).arrayBuffer()),word=(start,count)=>String.fromCharCode(...bytes.slice(start,start+count));
    if(word(0,3)==='GIF')return true;
    if(word(0,4)==='RIFF'&&word(8,4)==='WEBP'&&word(12,4)==='VP8X')return !!(bytes[20]&2);
    if(word(4,4)==='ftyp'&&word(8,56).includes('avis'))return true;
    if(bytes[0]===137&&word(1,3)==='PNG'){
      let offset=8;
      for(let i=0;i<256&&offset+8<=blob.size;i++){
        const head=new Uint8Array(await blob.slice(offset,offset+8).arrayBuffer()),type=String.fromCharCode(...head.slice(4,8)),length=new DataView(head.buffer).getUint32(0);
        if(type==='acTL')return true;if(type==='IDAT'||type==='IEND')return false;if(offset+12+length>blob.size)return false;offset+=12+length;
      }
      // An unusual PNG header is safer to preserve than to flatten.
      return true;
    }
    return false;
  }
  async function decode(blob){
    if(window.createImageBitmap){try{const bitmap=await createImageBitmap(blob,{imageOrientation:'from-image'});return {image:bitmap,width:bitmap.width,height:bitmap.height,close:()=>bitmap.close()};}catch{}}
    const url=URL.createObjectURL(blob),image=new Image();image.decoding='async';
    try{await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=url;});return {image,width:image.naturalWidth,height:image.naturalHeight,close:()=>URL.revokeObjectURL(url)};}catch(error){URL.revokeObjectURL(url);throw error;}
  }
  function boundsFor(asset,decoded){
    if(asset.width===decoded.width&&asset.height===decoded.height&&Array.isArray(asset.bounds)&&asset.bounds.length===4&&asset.bounds.every(Number.isFinite)){
      const b=asset.bounds;return [clamp(b[0],0,decoded.width-1),clamp(b[1],0,decoded.height-1),clamp(b[2],1,decoded.width),clamp(b[3],1,decoded.height)];
    }
    const scale=Math.min(1,1024/Math.max(decoded.width,decoded.height)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.ceil(decoded.width*scale));canvas.height=Math.max(1,Math.ceil(decoded.height*scale));
    const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(decoded.image,0,0,canvas.width,canvas.height);const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let left=canvas.width,top=canvas.height,right=-1,bottom=-1;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++)if(pixels[(y*canvas.width+x)*4+3]){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x);bottom=Math.max(bottom,y);}
    const result=right<0?[0,0,decoded.width,decoded.height]:[Math.max(0,Math.floor((left-1)/scale)),Math.max(0,Math.floor((top-1)/scale)),Math.min(decoded.width,Math.ceil((right+2)/scale)),Math.min(decoded.height,Math.ceil((bottom+2)/scale))];canvas.width=canvas.height=1;return result;
  }
  async function encode(canvas,quality){const attempt=type=>new Promise((resolve,reject)=>{try{canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('Encoding unavailable')),type,quality);}catch(error){reject(error);}});try{return await attempt('image/webp');}catch{return attempt('image/png');}}
  async function process(asset,source,opts,cacheKey){
    const response=await fetch(source,{credentials:'same-origin',cache:'force-cache'});if(!response.ok)throw new Error('Source unavailable');
    const blob=await response.blob();counters.fetches++;counters.sourceBytes+=blob.size;
    if(blob.type==='image/svg+xml'||await animated(blob))return null;
    const decoded=await decode(blob);let canvas;
    try{
      const bounds=boundsFor(asset,decoded),w=Math.max(1,bounds[2]-bounds[0]),h=Math.max(1,bounds[3]-bounds[1]);let factor=Math.min(1,opts.side/Math.max(w,h)),quality=opts.quality;
      canvas=document.createElement('canvas');let output;
      for(let attempt=0;attempt<6;attempt++){
        canvas.width=Math.max(1,Math.round(w*factor));canvas.height=Math.max(1,Math.round(h*factor));const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas unavailable');ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';ctx.drawImage(decoded.image,bounds[0],bounds[1],w,h,0,0,canvas.width,canvas.height);output=await encode(canvas,quality);
        if(output.size<=opts.maxBytes||Math.max(canvas.width,canvas.height)<=96)break;
        if(output.type==='image/webp'&&quality>.65)quality=Math.max(.65,quality-.1);else factor*=.8;
      }
      if(output.size>blob.size&&['image/png','image/webp'].includes(blob.type)&&bounds[0]===0&&bounds[1]===0&&bounds[2]===decoded.width&&bounds[3]===decoded.height&&canvas.width===decoded.width&&canvas.height===decoded.height)output=blob;
      const record={key:cacheKey,blob:output,width:canvas.width,height:canvas.height,sourceWidth:decoded.width,sourceHeight:decoded.height,sourceBounds:bounds,sourceBytes:blob.size,bytes:output.size};
      counters.encoded++;counters.encodedBytes+=output.size;remember(cacheKey,record,opts);await cachePut(record,opts);return record;
    }finally{decoded.close();if(canvas)canvas.width=canvas.height=1;}
  }
  async function prepare(asset,source,raw={}){
    const opts=options(raw),url=new URL(source,location.href);
    if(!opts.enabled)return original(source,'disabled');
    if(location.protocol==='file:')return original(source,'file-preview','HTTP origin is required for canvas processing and persistent cache.');
    if(url.origin!==location.origin)return original(source,'original','Only same-origin assets are processed.');
    if(/\.svg$/i.test(url.pathname))return original(source,'vector');
    if(/\.gif$/i.test(url.pathname)||Number(asset.frames)>1)return original(source,'animated');
    const cacheKey=key(asset,source,opts);
    try{
      if(memory.has(cacheKey)){counters.memoryHits++;return lease(memory.get(cacheKey),true,'memory');}
      const cached=await cacheGet(cacheKey);if(cached){counters.cacheHits++;remember(cacheKey,cached,opts);return lease(cached,true,'cache');}
      if(!pending.has(cacheKey)){const task=limited(()=>process(asset,source,opts,cacheKey));pending.set(cacheKey,task);task.finally(()=>pending.delete(cacheKey)).catch(()=>{});}
      const record=await pending.get(cacheKey);return record?lease(record,false,record.blob.type==='image/webp'?'webp':'png'):original(source,'animated');
    }catch(error){counters.failures++;return original(source,'original',String(error?.message||error));}
  }
  async function clearCache(){memory.clear();const db=await openDB();if(db)await new Promise(resolve=>{try{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).clear();tx.oncomplete=resolve;tx.onerror=()=>resolve();tx.onabort=()=>resolve();}catch{resolve();}});}
  window.AveryStickerImages=Object.freeze({prepare,options,key,clearCache,stats:()=>({...counters,queued:queue.length,active,memoryEntries:memory.size})});
})();
