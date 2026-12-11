/* A self-contained personal-web section. All storage stays in this browser. */
(() => {
  'use strict';
  const page=document.body.dataset.page,main=document.querySelector('#explorations-host');
  if(page==='hub'){
    const list=document.querySelector('.hub-side .link-list');
    if(list){const a=document.createElement('a');a.href='backyard.html';a.textContent='07 · 探索与收藏 / NEW';list.append(a);}
  }
  if(!['authentic','personal','wonderland','garden'].includes(page))return;
  let projects=(window.AVERY_CONTENT?.projects||[]).filter(p=>p.status==='published');
  const get=id=>projects.find(p=>p.id===id);
  const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pictures={'abyss':'project-abyss.png','arc-lighter':'arc-lighter.png','gather-to-glow':'gather-to-glow.png','rain':'chill-in-rain.png'};
  const image=id=>'assets/projects/'+pictures[id];
  const external=p=>{const url=window.AveryModel.safeURL(p?.url);return url?safe(url):'#';};
  const section=document.createElement('section');section.id='explorations';section.className='garden';section.setAttribute('aria-labelledby','garden-heading');
  section.innerHTML=`<div class="garden-gate"><span aria-hidden="true">✧ ─── ✧ ─── ✧</span><a href="#garden-heading">更多项目与兴趣 ↓</a><span aria-hidden="true">✧ ─── ✧ ─── ✧</span></div>
  <div class="garden-shell"><header class="garden-header"><p>AVERY / EXPLORATIONS & COLLECTIONS</p><h2 id="garden-heading" tabindex="-1">探索<span>与</span>收藏<span class="garden-star" aria-hidden="true">✧</span></h2><div>项目实践、<span class="garden-ink-green">个人兴趣</span>与持续进行的探索。</div><nav aria-label="探索与收藏导航"><a href="#garden-note">项目选录</a><span>✿</span><a href="#garden-music">音乐兴趣</a><span>✿</span><a href="#garden-footprints">访问留言</a><span>✿</span><button type="button" data-garden-secret>浏览项目 ↗</button></nav></header>
  <div class="garden-canvas">
    <figure class="garden-object garden-photo-one" data-origin="A · 独立尺寸与坐标 / B · 相框与图片注释"><button data-garden-photo="gather-to-glow" aria-label="放大 Gather to Glow 截图"><img src="${image('gather-to-glow')}" alt="Gather to Glow 项目截图"></button><figcaption>项目影像 01 / Gather to Glow<br><span>亲子共玩研究游戏。</span></figcaption></figure>
    <p class="garden-object garden-side-scribble">thoughts grow<br>in strange directions ↘</p>
    <article class="garden-note" id="garden-note" data-origin="B · 稳定正文、外围贴纸与小字强调"><span class="garden-sticker garden-note-globe" aria-hidden="true"><img src="assets/aero/globe.svg" alt=""></span><span class="garden-sticker garden-note-spark" aria-hidden="true">✧<small>still curious</small></span><header><span>项目与兴趣记录</span><span>2026.12</span></header><h3>持续<span class="garden-ink-blue">探索</span>，<br>连接技术与创意。</h3><p>关注游戏开发、<span class="garden-ink-green">交互设计</span>与音乐。<br>这里收录相关项目与个人兴趣。</p><div class="garden-divider" aria-hidden="true">· · · ♬ · · ·</div><h4>相关项目</h4><p><a href="${external(get('abyss'))}" data-extra-project="abyss" target="_blank" rel="noopener noreferrer">Project <span class="garden-ink-blue">ABYSS</span> ↗</a><br><small data-extra-description="abyss">${safe(get('abyss')?.description)}</small></p><p><a href="${external(get('rain'))}" data-extra-project="rain" target="_blank" rel="noopener noreferrer">Chill in <span class="garden-ink-green">Rain</span> ↗</a><br><small data-extra-description="rain">${safe(get('rain')?.description)}</small></p><p class="garden-note-bottom">创作记录持续补充。<span aria-hidden="true">_</span><br><small>更多内容随项目进展更新。</small></p></article>
    <a class="garden-object garden-link-plaque" href="${external(get('abyss'))}" data-extra-project="abyss" target="_blank" rel="noopener noreferrer" data-origin="A · 图片和文字各自成为入口"><span>交互叙事实验</span><strong>ENTER<br><em>ABYSS</em></strong><small>查看项目 / EXPLORE ↗</small></a>
    <section class="garden-object garden-music" id="garden-music" aria-label="Apple Music 歌单分享" data-origin="B · 个人兴趣 / C · 拟物化材质">${window.AveryMusic.renderGarden()}</section>
    <figure class="garden-object garden-photo-two" data-origin="A · 不等大图片、错位与局部重叠 / B · 相片边注"><button data-garden-photo="arc-lighter" aria-label="放大 ArcLighter 截图"><img src="${image('arc-lighter')}" alt="ArcLighter 项目截图"></button><figcaption>ArcLighter / Ludum Dare 59<br><span>EXPLORE · EXTEND · ESCAPE</span></figcaption></figure>
    <div class="garden-object garden-badges" data-origin="A · 散落的小型链接 / B · 收藏与装饰性文字"><a href="${external(get('rain'))}" data-extra-project="rain" target="_blank" rel="noopener noreferrer" class="garden-rain-badge">☂ CHILL IN RAIN</a><span class="garden-web-badge">PERSONAL WEB<br><b>ALWAYS GROWING</b></span><button type="button" class="garden-envelope" data-garden-secret aria-label="查看项目摘要"><span aria-hidden="true">✉</span> 项目摘要</button></div>
    <p class="garden-object garden-bottom-scribble">探索更多项目。<span aria-hidden="true">↗</span></p>
  </div>
  <section class="garden-footprints" id="garden-footprints" aria-labelledby="garden-guest-title"><header><h3 id="garden-guest-title">访问留言 <span aria-hidden="true">✧</span></h3><small>留言仅保存在当前浏览器 · 不会公开发送</small></header><form class="garden-guest-form"><label>称呼<input name="visitor" maxlength="24" placeholder="过路人" autocomplete="off"></label><label class="garden-message-label">留言<input name="message" maxlength="140" required placeholder="写下你的想法…" autocomplete="off"></label><button class="glossy" type="submit">保存留言</button></form><p class="garden-guest-status" role="status"></p><ol class="garden-guest-list"></ol></section>
  <footer class="garden-bottom"><span>Projects · Interests · Explorations</span><a href="#main">↑ 回到上面</a></footer></div>`;
  main.append(section);
  if(page!=='garden'){
    const shortcuts=document.querySelector('.sub-nav,.reopen-bar');
    if(shortcuts){const a=document.createElement('a');a.className='glossy small';a.href='#explorations';a.textContent='探索与收藏 ↓';shortcuts.append(a);}
  }
  const dialog=document.createElement('dialog');dialog.className='garden-dialog';dialog.setAttribute('aria-label','项目与收藏窗口');dialog.innerHTML='<form method="dialog"><button aria-label="关闭项目窗口">×</button></form><div class="garden-dialog-body"></div>';document.body.append(dialog);
  const open=(project,photo=false)=>{
    if(!project)return;
    const body=dialog.querySelector('.garden-dialog-body');body.replaceChildren();
    const title=document.createElement('h2');title.textContent=project.title;body.append(title);
    if(photo){const img=document.createElement('img');img.src=image(project.id);img.alt=project.title+' 项目截图';body.append(img);}
    else{const tag=document.createElement('small');tag.textContent='项目摘要';body.append(tag);}
    const p=document.createElement('p');p.textContent=project.description;body.append(p);
    if(/^https:\/\//.test(project.url)){const a=document.createElement('a');a.href=project.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='进入 '+project.title+' ↗';body.append(a);}
    dialog.showModal();
  };
  let next=0;
  section.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b)return;
    if(b.dataset.gardenPhoto)open(get(b.dataset.gardenPhoto),true);
    if(b.hasAttribute('data-garden-secret')){open(projects[next%projects.length]);next++;}

  });
  const key='avery-backyard-footprints-v1',list=section.querySelector('.garden-guest-list'),status=section.querySelector('.garden-guest-status');
  let entries=[];try{const saved=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(saved))entries=saved.filter(x=>typeof x?.message==='string').slice(-30).map(x=>({name:String(x.name||'过路人').slice(0,24),message:x.message.slice(0,140),date:String(x.date||'').slice(0,16)}));}catch{}
  const render=()=>{list.replaceChildren();if(!entries.length){const item=document.createElement('li');item.className='garden-no-footprints';item.textContent='暂无本地留言。';list.append(item);return;}for(const entry of [...entries].reverse()){const item=document.createElement('li'),name=document.createElement('strong'),message=document.createElement('p'),date=document.createElement('small');name.textContent=entry.name;message.textContent=entry.message;date.textContent=entry.date;item.append(name,date,message);list.append(item);}};
  render();
  section.querySelector('form').addEventListener('submit',event=>{
    event.preventDefault();const form=event.currentTarget;const name=form.elements.visitor.value.trim()||'过路人',message=form.elements.message.value.trim();if(!message){status.textContent='请输入留言内容。';form.elements.message.focus();return;}
    const entry={name:name.slice(0,24),message:message.slice(0,140),date:new Date().toLocaleDateString('zh-CN',{timeZone:'Asia/Shanghai'})};entries.push(entry);entries=entries.slice(-30);
    try{localStorage.setItem(key,JSON.stringify(entries));status.textContent='留言已保存在当前浏览器。';}catch{status.textContent='留言已显示；当前浏览器无法保存，刷新后会消失。';}
    form.elements.message.value='';render();
  });
  window.addEventListener('avery:content-rendered',()=>{
    projects=(window.AVERY_CONTENT?.projects||[]).filter(p=>p.status==='published');
    for(const a of section.querySelectorAll('[data-extra-project]'))a.href=window.AveryModel.safeURL(get(a.dataset.extraProject)?.url)||'#';
    for(const node of section.querySelectorAll('[data-extra-description]'))node.textContent=get(node.dataset.extraDescription)?.description||'';
    const photo=get('gather-to-glow');if(photo)section.querySelector('.garden-photo-one figcaption').firstChild.textContent='项目影像 01 / '+photo.title;
  });

})();
