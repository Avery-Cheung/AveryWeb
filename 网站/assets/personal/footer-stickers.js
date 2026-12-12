(() => {
  'use strict';
  const page=document.body.dataset.page,main=document.querySelector('#main');
  if(page==='hub'){
    const list=document.querySelector('.hub-side .link-list');
    if(list){const a=document.createElement('a');a.href='sticker-lab.html';a.textContent='08 · 自动贴纸排版';list.append(a);}
  }
  const manifest=()=>window.AVERY_STICKERS||{settings:{},images:[],warnings:[]};
  const demo=page==='stickers';
  if(!demo&&!(manifest().settings.enabledPages||['personal']).includes(page))return;
  const section=document.createElement('section');section.className='footer-stickers';section.dataset.ready='false';
  function translateLabel(){section.setAttribute('aria-label',window.AveryI18n?.t('图像收藏')||'图像收藏');}
  translateLabel();
  window.addEventListener('avery:language-changed',translateLabel);
  section.innerHTML='<div class="sticker-strip-label"><span>IMAGE COLLECTION</span><span aria-hidden="true">✧</span></div><div class="sticker-field" aria-hidden="true"></div>';
  const field=section.querySelector('.sticker-field'),nodes=new Map();let assets=[],overrides={},fingerprint='',frame=0,lastWidth=0,refreshing=false;
  let status=null,count=null,refreshButton=null;
  if(demo){
    const intro=document.createElement('div');intro.className='page-heading';intro.innerHTML='<p class="kicker">STICKER LAYOUT / AUTOMATIC COLLECTION</p><h1>自动贴纸排版</h1><p>按图片比例控制大小，在完整展示和轻微遮挡之间自动安排位置。配置目录后，添加、替换或移除图片即可更新清单。</p>';main.append(intro);
    const controls=document.createElement('section');controls.className='sticker-lab-controls';controls.setAttribute('aria-label','贴纸排版参数');
    controls.innerHTML='<p class="sticker-source"></p><div class="sticker-sliders"><label>最大尺寸 <output>132px</output><input type="range" min="60" max="200" step="4" data-option="maxSize" aria-label="贴纸最大尺寸"></label><label>旋转角度 <output>8°</output><input type="range" min="0" max="15" step="1" data-option="maxRotation" aria-label="最大旋转角度"></label><label>单次重叠上限 <output>18%</output><input type="range" min="0" max="25" step="1" data-option="maxOverlapRatio" aria-label="单次重叠比例上限"></label></div><div class="button-row"><button class="glossy" data-sticker-shuffle>换一组排列</button><button class="glossy" data-sticker-refresh>刷新素材清单</button><button class="glossy" data-sticker-reset>还原配置</button><a class="glossy" href="prototype-b.html#sticker-collection">查看原型 B 底部</a></div><p class="sticker-lab-status" role="status"></p><p class="tiny muted">目录里的 PNG / JPG / JPEG / GIF / WebP / AVIF / BMP / ICO / SVG 会自动纳入清单。素材始终保持原比例，GIF 保留动画。详见 <a href="STICKERS.md">使用说明</a>。</p>';
    main.append(controls,section);status=controls.querySelector('.sticker-lab-status');count=controls.querySelector('.sticker-source');refreshButton=controls.querySelector('[data-sticker-refresh]');
    controls.addEventListener('input',e=>{const key=e.target.dataset.option;if(!key)return;const v=Number(e.target.value);overrides[key]=key==='maxOverlapRatio'?v/100:v;updateOutputs();schedule();});
    controls.querySelector('[data-sticker-shuffle]').addEventListener('click',()=>{overrides.seed=Date.now()+':'+Math.random();schedule();});
    refreshButton.addEventListener('click',refresh);
    controls.querySelector('[data-sticker-reset]').addEventListener('click',()=>{overrides={};syncControls();schedule();});
    function updateOutputs(){for(const input of controls.querySelectorAll('[data-option]'))input.previousElementSibling.value=input.value+({maxSize:'px',maxRotation:'°',maxOverlapRatio:'%'}[input.dataset.option]);}
    function syncControls(){const cfg={...manifest().settings,...overrides};for(const input of controls.querySelectorAll('[data-option]')){const key=input.dataset.option;input.value=key==='maxOverlapRatio'?Number(cfg[key]??.18)*100:Number(cfg[key]??(key==='maxSize'?132:8));}updateOutputs();}
    section.syncControls=syncControls;syncControls();
  }else{
    document.body.append(section);
    const nav=document.querySelector('.sub-nav');
    if(nav){const a=document.createElement('a');a.className='glossy small';a.href='#sticker-collection';a.textContent='图像收藏 ↓';nav.append(a);}
  }
  section.id='sticker-collection';
  const observer='IntersectionObserver' in window?new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){const node=entry.target;observer.unobserve(node);if(node.loadImage)node.loadImage();}},{rootMargin:'450px'}):null;
  function setStatus(extra=''){
    if(!demo)return;const failed=assets.filter(a=>a.failed).length;
    count.textContent='素材目录：'+(manifest().sourceDirectory||'未配置')+' · '+assets.length+' 张图片';
    status.textContent=extra||(!assets.length?'目录为空。加入图片后运行构建，或启动文件监听，再刷新素材清单。':`已排版 ${assets.length-failed} 张图片${failed?'；'+failed+' 张无法解码，已跳过':''}。`);
  }
  function hydrate(){
    const data=manifest();if(data.fingerprint===fingerprint&&fingerprint)return;
    fingerprint=data.fingerprint||'';section.hidden=false;assets=(data.images||[]).map(a=>({...a,width:a.width||128,height:a.height||128,bounds:a.bounds||null,metadataKnown:!!a.width&&!!a.height,failed:false}));
    const ids=new Set(assets.map(a=>a.id));
    for(const [id,node] of nodes)if(!ids.has(id)){observer?.unobserve(node);node.loadToken=null;node.prepared?.release();node.previousRelease?.();node.remove();nodes.delete(id);}
    for(const asset of assets){
      let node=nodes.get(asset.id);if(!node){node=document.createElement('span');node.className='footer-sticker';node.dataset.stickerId=asset.id;const crop=document.createElement('span');crop.className='sticker-image-box';const img=document.createElement('img');img.alt='';img.draggable=false;img.decoding='async';crop.append(img);node.append(crop);field.append(node);nodes.set(asset.id,node);}
      const img=node.querySelector('img'),source=asset.url+(asset.url.includes('?')?'&':'?')+'v='+(asset.version||'1');
      node.asset=asset;
      const config={...manifest().settings,...overrides},imageKey=window.AveryStickerImages?window.AveryStickerImages.key(asset,source,window.AveryStickerImages.options(config)):source;
      img.onload=()=>{
        img.dataset.imageReady='true';node.dataset.imageState='ready';node.previousRelease?.();node.previousRelease=null;
        const current=node.asset,prepared=node.prepared;
        if(!current.metadataKnown){current.width=prepared?.sourceWidth||img.naturalWidth;current.height=prepared?.sourceHeight||img.naturalHeight;current.bounds=prepared?.sourceBounds||null;current.metadataKnown=true;}
        schedule();updateImageMetrics();
      };
      img.onerror=()=>{node.asset.failed=true;node.hidden=true;node.dataset.imageState='failed';node.prepared?.release();node.previousRelease?.();node.previousRelease=null;setStatus();schedule();updateImageMetrics();};
      node.loadImage=()=>{
        if(img.dataset.loadedSource===imageKey){if(img.complete&&img.naturalWidth&&node.dataset.imageState==='ready')img.onload();return;}
        img.dataset.loadedSource=imageKey;delete img.dataset.imageReady;node.dataset.imageState='processing';
        const token={};node.loadToken=token;
        const preparation=window.AveryStickerImages?window.AveryStickerImages.prepare(asset,source,config):Promise.resolve({url:source,compressed:false,mode:'original',release(){}});
        preparation.then(result=>{
          if(node.loadToken!==token||!node.isConnected){result.release();return;}
          const previous=node.prepared;node.previousRelease?.();node.previousRelease=previous?.release;node.prepared=result;
          node.dataset.imageMode=result.mode;node.dataset.cacheHit=String(result.cacheHit||false);node.dataset.sourceBytes=String(result.sourceBytes||0);node.dataset.outputBytes=String(result.bytes||0);
          schedule();
          if(img.getAttribute('src')===result.url&&img.complete){img.onload();}else img.src=result.url;
        }).catch(()=>{if(node.loadToken===token){node.prepared?.release();node.prepared=null;node.dataset.imageMode='original';img.src=source;}});
      };
      node.hidden=false;
      if(observer)observer.observe(node);else node.loadImage();
    }
    section.syncControls?.();setStatus();schedule();
  }
  function schedule(){if(frame)return;frame=requestAnimationFrame(()=>{frame=0;arrange();});}
  function arrange(){
    const width=field.clientWidth;if(width<1)return;
    const options={...manifest().settings,...overrides};
    const result=window.AveryStickerLayout.layout(assets.filter(a=>!a.failed),width,options);
    field.style.height=result.height+'px';section.hidden=!demo&&!result.items.length;
    result.items.forEach((item,i)=>{
      const node=nodes.get(item.id),img=node.querySelector('img'),crop=node.firstElementChild;
      node.style.left=(item.box.x+(item.box.width-item.width)/2)+'px';node.style.top=(item.box.y+(item.box.height-item.height)/2)+'px';node.style.width=item.width+'px';node.style.height=item.height+'px';node.style.transform=`rotate(${item.angle}deg)`;node.style.zIndex=String(i+1);
      crop.style.width=item.width+'px';crop.style.height=item.height+'px';const trimmed=node.prepared?.compressed;img.style.width=(trimmed?item.width:item.image.width*item.scale)+'px';img.style.height=(trimmed?item.height:item.image.height*item.scale)+'px';img.style.left=(trimmed?0:-item.bounds[0]*item.scale)+'px';img.style.top=(trimmed?0:-item.bounds[1]*item.scale)+'px';node.dataset.angle=String(item.angle);
    });
    section.dataset.ready='true';section.dataset.count=String(result.items.length);lastWidth=width;
    section.dispatchEvent(new CustomEvent('stickers:layout',{detail:{count:result.items.length,height:result.height}}));
  }
  function updateImageMetrics(){
    const all=[...nodes.values()];section.dataset.compressed=String(all.filter(n=>n.prepared?.compressed&&n.dataset.imageState==='ready').length);section.dataset.cacheHits=String(all.filter(n=>n.prepared?.cacheHit).length);
  }
  window.addEventListener('pagehide',event=>{if(event.persisted)return;for(const node of nodes.values()){node.loadToken=null;node.prepared?.release();node.previousRelease?.();}});
  function refresh(){
    if(refreshing)return;refreshing=true;if(refreshButton)refreshButton.disabled=true;
    const script=document.createElement('script');script.src='assets/stickers.generated.js?v='+Date.now();
    const done=()=>{refreshing=false;if(refreshButton)refreshButton.disabled=false;script.remove();};
    script.onload=()=>{hydrate();setStatus();done();};script.onerror=()=>{setStatus('未能读取素材清单。请先运行构建或文件监听。');done();};document.head.append(script);
  }
  window.addEventListener('avery:stickers-ready',hydrate);
  window.addEventListener('focus',refresh);
  if('ResizeObserver' in window)new ResizeObserver(entries=>{if(Math.abs(entries[0].contentRect.width-lastWidth)>1)schedule();}).observe(field);else window.addEventListener('resize',schedule);
  hydrate();
})();
