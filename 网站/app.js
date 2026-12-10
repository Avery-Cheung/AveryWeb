'use strict';
const {THEMES,normalizeContent}=window.AveryModel;
function applySiteConfig(config) {
 if(!config || typeof config !== 'object') return;
 const name=document.querySelector('.cover-title');
 if(typeof config.heroName==='string') name.firstChild.textContent=config.heroName;
 if(typeof config.heroIntro==='string') document.querySelector('.hero-subtitle').textContent=config.heroIntro;
 if(typeof config.heroDescription==='string') document.querySelector('.cover-bottom p').textContent=config.heroDescription;
 if(config.aboutIntro && typeof config.aboutIntro==='string') document.querySelector('#about > p').textContent=config.aboutIntro;
 document.documentElement.dataset.columns=String([1,2,3].includes(config.columns)?config.columns:2);
 document.documentElement.dataset.layoutWidth=['narrow','normal','wide'].includes(config.width)?config.width:'normal';
 const edits=config.projects && typeof config.projects==='object'?config.projects:{};
 for(const project of window.AVERY_CONTENT.projects){
  const values=edits[project.id];
  if(!values || typeof values!=='object') continue;
  for(const key of ['title','subtitle','description','url']) if(typeof values[key]==='string') project[key]=values[key];
 }
}
const originalContent=JSON.parse(JSON.stringify(window.AVERY_CONTENT));
applySiteConfig(window.SITE_CONFIG);
let posts=[];
try{posts=normalizeContent(window.AVERY_CONTENT);}catch(error){console.error('内容格式错误',error);}
const themeSelect=document.querySelector('#theme');
try{const saved=localStorage.getItem('avery-theme');if(THEMES.includes(saved))document.documentElement.dataset.theme=saved;}catch{}
themeSelect.value=document.documentElement.dataset.theme;
themeSelect.addEventListener('change',()=>{if(!THEMES.includes(themeSelect.value))return;document.documentElement.dataset.theme=themeSelect.value;try{localStorage.setItem('avery-theme',themeSelect.value);}catch{}});
let filter='all';
const feed=document.querySelector('#feed');
function element(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
function link(className,label,url){const el=element('a',className,label);el.href=url;el.target='_blank';el.rel='noopener noreferrer';return el;}
const covers = {
  'just-one-more-plug': ['assets/projects/just-one-more-plug.jpg', 1440, 900],
  'formlab': ['assets/projects/formlab.jpg', 1440, 1000],
  'abyss': ['assets/projects/project-abyss.png', 1298, 1152],
  'gather-to-glow': ['assets/projects/gather-to-glow.png', 500, 286],
  'in-crowd': ['assets/projects/in-crowd.png', 335, 266],
  'arc-lighter': ['assets/projects/arc-lighter.png', 948, 533],
  'uncollected': ['assets/projects/uncollected.png', 2551, 1401],
  'rog1': ['assets/projects/system-purge.png', 2038, 1163],
  'rain': ['assets/projects/chill-in-rain.png', 1065, 945],
};
function card(p){
 const article=element('article','post '+(p.type==='work'?'project-card':'journal-card'));const top=element('div','post-top');const avatar=element('span','small-avatar','↗');avatar.setAttribute('aria-hidden','true');top.append(avatar);
 if(p.date){const date=element('time','post-date',p.date);date.dateTime=p.date;top.append(date);}
 top.append(element('span','badge',p.category));
 const heading=document.documentElement.dataset.view==='home'?'h3':'h2';
 const title=element(heading,'post-title',p.title);if(p.subtitle)title.append(element('span','post-subtitle',p.subtitle));article.append(top,title,element('p','',p.description));
 if(p.type==='work'){
  const art=link('art '+p.art,'',p.url);
  art.setAttribute('aria-label','查看 '+p.title);
  if(Object.hasOwn(covers,p.id)){
   const [src,width,height]=covers[p.id];
   art.classList.add('has-project-image');
   const img=element('img','project-image');
   img.src=src;
   img.width=width;
   img.height=height;
   img.alt='';
   img.loading='lazy';
   img.decoding='async';
   art.append(img);
  }else art.append(element('span','art-name',p.title));
  article.append(art);
 }
 if(p.id==='arc-lighter'){
  const result=element('div','project-results');
  const summary=element('p','project-result');summary.append(element('strong','','全球 Jam 组综合第 74 名 · 前 8.2%'),document.createTextNode('　|　4.10 / 5 综合评分'));result.append(summary);
  const details=element('details','ranking-details');details.append(element('summary','','查看全部评选排名'));
  const rows=[['综合 Overall','74','前 8.2%'],['主题 Theme','113','前 12.8%'],['美术 Graphics','119','前 12.4%'],['音频 Audio','115','前 17.3%'],['氛围 Mood','194','前 20.0%'],['趣味性 Fun','258','前 29.4%'],['创新性 Innovation','313','前 36.6%'],['幽默感 Humor','无排名','—']];
  const list=element('dl','ranking-list');rows.forEach(([name,rank,percent])=>{const row=element('div');row.append(element('dt','',name),element('dd','',rank==='无排名'?rank:'第 '+rank+' 名 · '+percent));list.append(row);});
  details.append(list,element('p','ranking-note','排名和百分位由作者提供；百分位以各项目具有有效排名的 Jam 组作品为基数。'));result.append(details);
  const credit=element('p','ranking-note');credit.append(document.createTextNode('综合评分来源：'),link('','LdDB 作品页 ↗','https://ldj.am/59/arc-lighter'));result.append(credit);article.append(result);
 }
 if(p.body.length){const body=element('div','note-body');p.body.forEach(paragraph=>body.append(element('p','',paragraph)));article.append(body);}
 const bottom=element('div','post-bottom');bottom.append(element('span','',p.tags.map(t=>'# '+t).join('　')));bottom.append(p.url?link('','打开作品 ↗',p.url):element('span','','✎ 记录于此'));article.append(bottom);return article;
}
function render(){
 const query=document.querySelector('#search').value.trim().toLocaleLowerCase();const items=posts.filter(p=>(filter==='all'||p.type===filter)&&p.searchText.includes(query));
 document.querySelector('#search-status').textContent=query?'找到 '+items.length+' 项结果':'';
 const fragment=document.createDocumentFragment();items.forEach(p=>fragment.append(card(p)));
 if(!items.length){const empty=element('section','post empty');empty.append(element('div','empty-icon',query?'⌕':'✎'),element('h3','',query?'还没有找到相关内容':'第一篇随笔，还在路上。'),element('p','',query?'换个关键词，或者看看其他分类。':'这里会留下生活碎片、灵感和创作过程。'));fragment.append(empty);}feed.replaceChildren(fragment);
 if(window.applyEditable) window.applyEditable(window.SITE_CONFIG);
 document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter===filter);b.setAttribute('aria-pressed',String(b.dataset.filter===filter));});
}
function route(event){
 const raw=location.hash.slice(1);
 if(raw==='main' && document.documentElement.dataset.view)return;
 const view=['notes','works','about'].includes(raw)?raw:'home';
 document.documentElement.dataset.view=view;
 filter=view==='notes'?'note':view==='works'?'work':'all';
 const about=view==='about';
 document.querySelector('.cover').hidden=view!=='home';
 document.querySelector('#featured-case').hidden=view!=='home';
 document.querySelector('#about').hidden=!about;
 feed.hidden=about;
 document.querySelector('.feed-head').hidden=about;
 const title=document.querySelector('#section-title');
 title.textContent={home:'精选作品',works:'作品集',notes:'随笔',about:'关于我'}[view];
 document.querySelector('#home-collection-title').hidden=view!=='home';
 title.hidden=view==='home';
 document.querySelectorAll('[data-view]').forEach(a=>{
  const active=a.dataset.view===view;
  a.classList.toggle('active',active);
  if(active)a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
 render();
 if(event && typeof window.scrollTo==='function'){
  if(view!=='home')title.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
 }
}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{if(['all','note','work'].includes(b.dataset.filter)){filter=b.dataset.filter;render();}}));document.querySelector('#search').addEventListener('input',render);document.querySelector('.skip-link').addEventListener('click',event=>{
 event.preventDefault();
 document.querySelector('#main').focus();
});
window.addEventListener('hashchange',route);document.querySelector('#year').textContent=new Date().getFullYear();route();
// Third-party code runs in an opaque-origin sandbox, never in the main page.
if(location.protocol==='https:'&&!['localhost','127.0.0.1'].includes(location.hostname)){
 const frame=document.createElement('iframe');frame.hidden=true;frame.title='访客统计隔离环境';frame.setAttribute('sandbox','allow-scripts');frame.referrerPolicy='strict-origin-when-cross-origin';
 const message=document.querySelector('#stats-note');message.textContent='统计加载中…';
 let finished=false;let timer;
 function cleanup(){window.removeEventListener('message',receive);clearTimeout(timer);frame.remove();}
 function receive(event){if(event.source!==frame.contentWindow||event.origin!=='null'||finished)return;const data=event.data;if(!data||data.type!=='avery:stats')return;
 if(!Number.isSafeInteger(data.pv)||!Number.isSafeInteger(data.uv)||data.pv<0||data.uv<0)return;
 document.querySelector('#busuanzi_value_site_pv').textContent=data.pv.toLocaleString();document.querySelector('#busuanzi_value_site_uv').textContent=data.uv.toLocaleString();message.textContent='谢谢你来过这个小宇宙';finished=true;cleanup();}
 window.addEventListener('message',receive);frame.src='stats.html';document.body.append(frame);
 timer=setTimeout(()=>{if(!finished){message.textContent='统计暂时不可用';finished=true;cleanup();}},12000);
}

window.addEventListener('message', event=>{
 if(event.origin!==location.origin || event.source!==window.parent || !event.data || event.data.type!=='avery-preview') return;
 window.AVERY_CONTENT=JSON.parse(JSON.stringify(originalContent));
 window.SITE_CONFIG=event.data.config;
 applySiteConfig(event.data.config);
 try{posts=normalizeContent(window.AVERY_CONTENT);}catch{return;}
 if(THEMES.includes(event.data.theme)) document.documentElement.dataset.theme=event.data.theme;
 render();
});
