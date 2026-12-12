/* Daily Apple Music links. No player, sign-in, library token or third-party proxy. */
(() => {
  'use strict';
  const root=typeof window==='undefined'?globalThis:window,DAY=86400000,OFFSET=8*3600000;
  const HISTORY='avery-music-history-v1',POOL='avery-music-pool-v1',ART_CACHE='avery-music-artwork-v1';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function validURL(value){
    try{const u=new URL(value);if(u.protocol!=='https:'||u.hostname!=='music.apple.com'||u.port||u.username||u.password)return null;
      if(!/^\/(?:[a-z]{2}\/)?(?:playlist\/(?:[^/]+\/)?pl\.[a-z0-9.-]+|album\/(?:[^/]+\/)?\d+)\/?$/i.test(u.pathname))return null;
      u.hash='';u.search='';u.pathname=u.pathname.replace(/\/$/,'');return u.href;
    }catch{return null;}
  }
  function artworkURL(value){
    if(typeof value!=='string'||!value.trim())return null;
    if(/^assets\/(?!.*(?:\.\.|[\\?#\x00-\x1f]))[^\r\n]+\.(?:png|jpe?g|webp|avif|gif)$/i.test(value))return value;
    try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/(^|\.)mzstatic\.com$/i.test(u.hostname)?u.href:null;}catch{return null;}
  }
  function normalize(list){
    const unique=new Map();
    for(const item of Array.isArray(list)?list:[]){const value=typeof item==='string'?{url:item}:item,url=validURL(value?.url);if(!url||unique.has(url))continue;
      unique.set(url,{url,kind:url.includes('/playlist/')?'歌单':'专辑',title:typeof value.title==='string'?value.title.trim().slice(0,160):'',artwork:artworkURL(value.artwork),artist:typeof value.artist==='string'?value.artist.trim().slice(0,160):''});
      if(unique.size>=500)break;
    }
    return [...unique.values()].sort((a,b)=>a.url.localeCompare(b.url,'en'));
  }
  function parse(text){return normalize(String(text).replace(/^\uFEFF/,'').split(/\r?\n/).filter(l=>l.trim()&&!l.trim().startsWith('#')).map(line=>{const [url,title='',artwork='']=line.split('|').map(s=>s.trim());return {url,title,artwork};}));}
  function hash(s){let n=2166136261;for(let i=0;i<s.length;i++){n^=s.charCodeAt(i);n=Math.imul(n,16777619);}return n>>>0;}
  function shuffle(list,seed){const out=[...list];let state=hash(seed)||0x9e3779b9;for(let i=out.length-1;i>0;i--){state^=state<<13;state^=state>>>17;state^=state<<5;const j=(state>>>0)%(i+1);[out[i],out[j]]=[out[j],out[i]];}return out;}
  const dayNumber=(now=Date.now())=>Math.floor((now+OFFSET)/DAY);
  const dayLabel=day=>new Date(day*DAY).toISOString().slice(0,10);
  const fingerprint=list=>list.map(p=>p.url).join('\n');
  function pick(list,now=Date.now()){
    const pool=normalize(list),n=pool.length;if(!n)return null;const day=dayNumber(now),seed=fingerprint(pool);
    if(n<3)return shuffle(pool,seed)[((day%n)+n)%n];
    const block=Math.floor(day/n),order=shuffle(pool,seed+'|'+block),previous=shuffle(pool,seed+'|'+(block-1));
    // Swapping the first two never alters the preceding block's final item.
    if(order[0].url===previous[n-1].url)[order[0],order[1]]=[order[1],order[0]];
    return order[((day%n)+n)%n];
  }
  function rollRemaining(list,current,seen=[],random=Math.random){
    const pool=normalize(list),valid=new Set(pool.map(p=>p.url)),used=new Set(seen.filter(url=>valid.has(url)));if(current)used.add(current);
    let remaining=pool.filter(p=>!used.has(p.url));
    if(!remaining.length){used.clear();if(current)used.add(current);remaining=pool.filter(p=>p.url!==current);}
    if(!remaining.length)return {entry:pool.find(p=>p.url===current)||pool[0]||null,seen:[...used]};
    const number=Number(random()),index=Math.max(0,Math.min(remaining.length-1,Math.floor((Number.isFinite(number)?number:0)*remaining.length))),entry=remaining[index];used.add(entry.url);
    return {entry,seen:[...used]};
  }
  function read(key,fallback){try{return JSON.parse(root.localStorage.getItem(key))??fallback;}catch{return fallback;}}
  function write(key,value){try{root.localStorage.setItem(key,JSON.stringify(value));}catch{}}
  async function albumArtwork(entry){
    if(entry?.kind!=='专辑')return null;
    const raw=read(ART_CACHE,{}),cache=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{},cached=cache[entry.url];
    if(cached&&artworkURL(cached.artwork)&&Date.now()-cached.checkedAt<7*DAY)return cached;
    const parts=new URL(entry.url).pathname.split('/').filter(Boolean),id=parts.at(-1),country=/^[a-z]{2}$/i.test(parts[0])?parts[0]:'us';
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),4000);
    try{
      const response=await fetch('https://itunes.apple.com/lookup?id='+encodeURIComponent(id)+'&country='+encodeURIComponent(country)+'&entity=album',{credentials:'omit',signal:controller.signal});
      if(!response.ok)return null;const body=await response.json();
      const record=Array.isArray(body.results)?body.results.find(item=>String(item.collectionId)===id&&item.collectionName&&artworkURL(item.artworkUrl600||item.artworkUrl100)):null;
      if(!record)return null;
      const result={title:String(record.collectionName).slice(0,160),artist:String(record.artistName||'').slice(0,160),artwork:artworkURL(record.artworkUrl600||record.artworkUrl100),checkedAt:Date.now()};
      cache[entry.url]=result;write(ART_CACHE,Object.fromEntries(Object.entries(cache).sort((a,b)=>(b[1]?.checkedAt||0)-(a[1]?.checkedAt||0)).slice(0,64)));return result;
    }catch{return null;}finally{clearTimeout(timeout);}
  }
  function choose(list,now=Date.now()){
    const pool=normalize(list),day=dayNumber(now),id=fingerprint(pool),raw=read(HISTORY,{}),history=raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{};
    let entry=pick(pool,now);if(!entry)return null;
    if(history[day]?.pool===id){entry=pool.find(p=>p.url===history[day].url)||entry;}
    else if(pool.length>1&&entry.url===history[day-1]?.url){entry=pool.find(p=>p.url!==history[day-1].url);}
    const kept={};for(const key of [day-1,day,day+1])if(history[key])kept[key]=history[key];kept[day]={url:entry.url,pool:id};write(HISTORY,kept);return entry;
  }
  const fallback=()=>normalize(root.LAB_MUSIC?.playlists||[]);
  const t=root.AveryI18n?.t || ((source,params)=>source.replace('{title}',()=>params?.title??''));
  function markup(entry,now=Date.now()){
    const title=entry?.title||('Apple Music '+t(entry?.kind||'分享')),artwork=artworkURL(entry?.artwork),label=dayLabel(dayNumber(now));
    return `<section class="daily-listening" aria-label="${esc(t('今日在听'))}">${entry&&artwork?`<figure class="daily-music-cover"><a class="music-cover-link" href="${esc(entry.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(t('在 Apple Music 打开{title}',{title}))}"><img class="music-artwork" src="${esc(artwork)}" alt="${esc(t('{title}封面',{title}))}" decoding="async" referrerpolicy="no-referrer"/></a></figure>`:''}<time class="daily-music-date" datetime="${label}">${label}</time></section>`;
  }
  const render=()=>markup(pick(fallback()));
  function mount(container){
    const saved=read(POOL,null);
    let pool=normalize(Array.isArray(saved)?saved:fallback()),metadata={},timer=0,busy=false,stopped=false,shownDay=null,manualUrl=null,rollBusy=false,sessionDay=dayNumber(),seen=new Set();
    const heading=container.closest('.site-music')?.querySelector('h2'),rollButton=root.document.createElement('button');
    rollButton.type='button';rollButton.className='music-roll';
    rollButton.innerHTML='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4" fill="none" stroke="currentColor" stroke-width="1.5"/><g fill="currentColor"><circle cx="8" cy="8" r="1.3"/><circle cx="16" cy="8" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="8" cy="16" r="1.3"/><circle cx="16" cy="16" r="1.3"/></g></svg>';
    heading?.append(rollButton);
    function currentEntry(){
      const day=dayNumber();if(day!==sessionDay){manualUrl=null;seen.clear();sessionDay=day;}
      const daily=choose(pool),manual=pool.find(p=>p.url===manualUrl);if(manualUrl&&!manual)manualUrl=null;
      const entry=manual||daily;if(entry)seen.add(entry.url);return entry;
    }
    async function ensureArtwork(entry){
      if(entry&&!entry.artwork&&!artworkURL(metadata[entry.url]?.artwork)&&/^https?:$/.test(root.location.protocol)){
        const found=await albumArtwork(entry);if(found&&!stopped)metadata[entry.url]=found;
      }
    }
    async function roll(){
      if(stopped||busy||rollBusy||pool.length<2)return;
      const current=currentEntry(),result=rollRemaining(pool,current?.url,[...seen]);if(!result.entry)return;
      manualUrl=result.entry.url;seen=new Set(result.seen);rollBusy=true;paint();
      try{await ensureArtwork(result.entry);}finally{rollBusy=false;paint();}
    }
    rollButton.addEventListener('click',roll);
    function paint(){
      if(stopped)return;const now=Date.now(),entry=currentEntry(),meta=entry&&metadata[entry.url];
      rollButton.title=t('随机换一张专辑');rollButton.setAttribute('aria-label',rollButton.title);
      container.innerHTML=markup(entry?{...entry,title:entry.title||(typeof meta?.title==='string'?meta.title:''),artist:entry.artist||(typeof meta?.artist==='string'?meta.artist:''),artwork:entry.artwork||artworkURL(meta?.artwork)}:null,now);
      rollButton.disabled=pool.length<2||busy||rollBusy;rollButton.setAttribute('aria-busy',String(rollBusy));
      container.dataset.musicDay=dayLabel(dayNumber(now));container.dataset.musicUrl=entry?.url||'';container.dataset.musicCount=String(pool.length);container.dataset.musicMode=manualUrl?'roll':'daily';container.dataset.rollSeen=String(seen.size);shownDay=dayNumber(now);
      const image=container.querySelector('.music-artwork');container.dataset.artworkState=image?'loading':'unavailable';if(image){image.addEventListener('load',()=>{image.parentElement.classList.add('has-artwork');container.dataset.artworkState='ready';},{once:true});image.addEventListener('error',()=>{image.closest('figure').hidden=true;container.dataset.artworkState='unavailable';},{once:true});if(image.complete&&image.naturalWidth){image.parentElement.classList.add('has-artwork');container.dataset.artworkState='ready';}}
      clearTimeout(timer);timer=setTimeout(refresh,Math.max(100,(shownDay+1)*DAY-OFFSET-Date.now()+100));
    }
    async function refresh(){
      if(stopped||busy)return;busy=true;rollButton.disabled=true;if(shownDay!==dayNumber())paint();
      try{
        if(/^https?:$/.test(root.location.protocol)){
          const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),8000);
          try{const results=await Promise.allSettled([fetch('music-pool.txt',{cache:'no-store',signal:controller.signal}).then(r=>{if(!r.ok)throw Error('Music pool unavailable');return r.text();}),fetch('assets/personal/music-metadata.json',{cache:'no-cache',signal:controller.signal}).then(r=>r.ok?r.json():{})]);
            if(results[0].status==='fulfilled'&&results[0].value.length<=524288){pool=parse(results[0].value);write(POOL,pool);container.dataset.musicSource='txt';}
            if(results[1].status==='fulfilled'&&results[1].value&&typeof results[1].value==='object'&&!Array.isArray(results[1].value))metadata=results[1].value;
          }finally{clearTimeout(timeout);}
          await ensureArtwork(currentEntry());
        }else container.dataset.musicSource='file-fallback';
      }catch{}finally{busy=false;paint();}
    }
    function wake(){if(!root.document.hidden&&shownDay!==dayNumber())refresh();}
    function destroy(event){if(event?.persisted)return;stopped=true;rollButton.removeEventListener('click',roll);clearTimeout(timer);root.document.removeEventListener('visibilitychange',wake);root.removeEventListener('avery:language-changed',paint);root.removeEventListener('pageshow',wake);root.removeEventListener('pagehide',destroy);}
    root.document.addEventListener('visibilitychange',wake);root.addEventListener('avery:language-changed',paint);root.addEventListener('pageshow',wake);root.addEventListener('pagehide',destroy);paint();refresh();return {refresh,roll,destroy};
  }
  const renderGarden=()=>render();
  const api=Object.freeze({render,renderGarden,mount,parse,normalize,pick,rollRemaining,dayNumber,dayLabel,validURL,artworkURL});
  root.AveryMusic=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})();
