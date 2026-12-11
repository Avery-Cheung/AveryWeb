'use strict';
const {THEMES,normalizeContent}=window.AveryModel;
function applySiteConfig(config) {
 if(!config || typeof config !== 'object') return;
 const name=document.querySelector('.cover-title');
 if(typeof config.heroName==='string') name.firstChild.textContent=config.heroName;
 if(typeof config.heroIntro==='string') document.querySelector('.hero-subtitle').textContent=config.heroIntro;
 if(typeof config.heroDescription==='string') document.querySelector('.cover-bottom p').textContent=config.heroDescription;
 if(config.aboutIntro && typeof config.aboutIntro==='string') document.querySelector('#about > p').textContent=config.aboutIntro;
 document.documentElement.dataset.columns=String([1,2,3].includes(config.columns)?config.columns:1);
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
// Theme registry remains extensible; obsolete saved themes fall back to Aero.
try{const saved=localStorage.getItem('avery-theme');document.documentElement.dataset.theme=THEMES.includes(saved)?saved:'aero';}catch{document.documentElement.dataset.theme='aero';}
let filter='all';
const feed=document.querySelector('#feed');
function element(tag,className,text){const el=document.createElement(tag);if(className)el.className=className;if(text!==undefined)el.textContent=text;return el;}
function link(className,label,url){const el=element('a',className,label);el.href=url;el.target='_blank';el.rel='noopener noreferrer';return el;}
const covers = {
  'just-one-more-plug': ['assets/projects/just-one-more-plug.jpg', 1440, 900],
  'formlab': ['assets/projects/formlab-latest.webp', 1792, 1227],
  'abyss': ['assets/projects/project-abyss.png', 1298, 1152],
  'gather-to-glow': ['assets/projects/gather-to-glow.png', 500, 286],
  'in-crowd': ['assets/projects/in-crowd.png', 335, 266],
  'arc-lighter': ['assets/projects/arc-lighter.png', 948, 533],
  'uncollected': ['assets/projects/uncollected.png', 2551, 1401],
  'rog1': ['assets/projects/system-purge.png', 2038, 1163],
  'rain': ['assets/projects/chill-in-rain.png', 1065, 945],
};
const defaultHomeSelection=['formlab','arc-lighter','abyss'];
const casePages={'formlab':'formlab.html','just-one-more-plug':'plug.html'};
function projectDetails(p){return window.AveryPortfolio?.details(p.id)||window.AVERY_PROJECT_DETAILS?.[p.id]||{};}
function projectImage(id,source,width,height,index=0){
 const picture=element('picture','responsive-image');
 const asset=window.AVERY_IMAGES?.[source.split('/').pop().replace(/\.[^.]+$/,'')];
 if(asset){const webp=element('source');webp.type='image/webp';webp.srcset=asset.srcset;webp.sizes=index%3===0?'(max-width:760px) 85vw, 680px':'(max-width:760px) 80vw, 220px';picture.append(webp);}
 const img=element('img','project-image');img.src=source;img.width=width;img.height=height;img.alt='';img.loading='lazy';img.decoding='async';picture.append(img);return picture;
}
function card(p,index=0){
 const article=element('article','post '+(p.type==='work'?'project-card':'journal-card'));article.dataset.projectId=p.id;const top=element('div','post-top');const avatar=element('span','small-avatar','↗');avatar.setAttribute('aria-hidden','true');top.append(avatar);
 if(p.date){const date=element('time','post-date',p.date);date.dateTime=p.date;top.append(date);}
 top.append(element('span','badge',p.category));
 const heading=document.documentElement.dataset.view==='home'?'h3':'h2';
 const title=element(heading,'post-title',p.title);if(p.subtitle)title.append(element('span','post-subtitle',p.subtitle));article.append(top,title,element('p','',p.description));
 const contribution=projectDetails(p);
 if(typeof contribution.role==='string'&&contribution.role.trim()){
  const role=element('p','project-role');role.append(element('strong','','我的角色'),document.createTextNode(contribution.role));article.append(role);
  const detail=element('details','contribution-details');detail.append(element('summary','','贡献与实现'));
  const list=element('dl');for(const [key,label] of [['action','我做了什么'],['result','项目成果'],['boundary','协作分工']])if(typeof contribution[key]==='string'&&contribution[key].trim()){const row=element('div');row.append(element('dt','',label),element('dd','',contribution[key]));list.append(row);}detail.append(list);article.append(detail);
 }
 if(p.type==='work'){
  const art=link('art '+p.art,'',p.url);
  art.setAttribute('aria-label','查看 '+p.title);
  if(Object.hasOwn(covers,p.id)){
   const [src,width,height]=covers[p.id];
   art.classList.add('has-project-image');
   art.append(projectImage(p.id,src,width,height,index));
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
 const bottom=element('div','post-bottom');bottom.append(element('span','',p.tags.map(t=>'# '+t).join('　')));
 const actions=element('div','project-actions');
 if(casePages[p.id]){const study=element('a','','项目案例 →');study.href=casePages[p.id];actions.append(study);}
 const play=window.AveryModel.safeURL(contribution.playURL);if(play&&play!==p.url)actions.append(link('','直接试玩 ↗',play));
 actions.append(p.url?link('',typeof contribution.linkLabel==='string'?contribution.linkLabel:'打开作品 ↗',p.url):element('span','','✎ 记录于此'));bottom.append(actions);article.append(bottom);return article;
}
function render(){
 const query=document.querySelector('#search').value.trim().toLocaleLowerCase();const matches=posts.filter(p=>(filter==='all'||p.type===filter)&&[p.searchText,...Object.values(projectDetails(p)).filter(v=>typeof v==='string')].join(' ').toLocaleLowerCase().includes(query));
 const selected=document.documentElement.dataset.view==='home'&&!query&&filter==='all';
 const selection=window.AveryPortfolio?.settings().selectedProjects||defaultHomeSelection;
 const items=selected?selection.map(id=>matches.find(p=>p.id===id)).filter(Boolean):matches;
 document.querySelector('#clear-search').hidden=!query;
 document.querySelector('#search-status').textContent=query?'找到 '+items.length+' 项结果':'';
 document.querySelector('#feed-context').textContent=query?'搜索结果 · '+items.length+' 项':selected?'精选项目 · '+items.length+' 项':'作品与记录 · '+items.length+' 项';
 document.querySelector('#all-work-count').textContent=String(posts.filter(p=>p.type==='work').length);
 document.querySelector('.tabs').hidden=!posts.some(p=>p.type==='note');
 document.querySelector('#notes-link').hidden=!posts.some(p=>p.type==='note');
 const fragment=document.createDocumentFragment();items.forEach((p,i)=>fragment.append(card(p,i)));
 if(!items.length){const empty=element('section','post empty');empty.append(element('div','empty-icon',query?'⌕':'✎'),element('h3','',query?'还没有找到相关内容':'第一篇随笔，还在路上。'),element('p','',query?'换个关键词，或者看看其他分类。':'这里会留下生活碎片、灵感和创作过程。'));fragment.append(empty);}feed.replaceChildren(fragment);
 if(window.applyEditable) window.applyEditable(window.SITE_CONFIG);
 document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',b.dataset.filter===filter);b.setAttribute('aria-pressed',String(b.dataset.filter===filter));});
 if(typeof window.dispatchEvent==='function')window.dispatchEvent(new CustomEvent('avery:content-rendered'));
}
function route(event){
 const raw=location.hash.slice(1);
 const extra=['sticker-collection','contact'];
 if(extra.includes(raw)&&document.documentElement.dataset.view){window.requestAnimationFrame(()=>document.getElementById(raw)?.scrollIntoView({block:'start',behavior:'instant'}));return;}
 if(raw==='main' && document.documentElement.dataset.view)return;
 const view=['notes','works','about','home'].includes(raw)?raw:'about';
 if(document.documentElement.dataset.view&&document.documentElement.dataset.view!==view)document.querySelector('#search').value='';
 document.documentElement.dataset.view=view;
 filter=view==='notes'?'note':view==='works'?'work':'all';
 const about=view==='about';
 document.querySelector('.cover').hidden=view!=='home';
 document.querySelector('#featured-case').hidden=view!=='home';
 document.querySelector('#experience-summary').hidden=view!=='home';
 document.querySelector('#view-all').hidden=view!=='home';
 document.querySelector('#about').hidden=!about;
 feed.hidden=about;
 document.querySelector('.feed-head').hidden=about;
 const title=document.querySelector('#section-title');
 title.textContent={home:'精选作品',works:'作品集',notes:'随笔',about:'简历与经历'}[view];
 document.querySelector('#home-collection-title').hidden=view!=='home';
 title.hidden=view==='home';
 document.querySelectorAll('a[data-view]').forEach(a=>{
  const active=a.dataset.view===view;
  a.classList.toggle('active',active);
  if(active)a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 });
 render();
 if(extra.includes(raw)){window.requestAnimationFrame(()=>document.getElementById(raw)?.scrollIntoView({block:'start',behavior:'instant'}));return;}
 if(event && typeof window.scrollTo==='function'){
  if(view!=='home')title.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
 }
}
document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{if(['all','note','work'].includes(b.dataset.filter)){filter=b.dataset.filter;render();}}));document.querySelector('#search').addEventListener('input',render);document.querySelector('.skip-link').addEventListener('click',event=>{
 event.preventDefault();
 document.querySelector('#main').focus();
});
document.querySelector('#clear-search').addEventListener('click',()=>{document.querySelector('#search').value='';render();document.querySelector('#search').focus();});
document.querySelectorAll('a[data-view]').forEach(a=>a.addEventListener('click',()=>{if(a.dataset.view===document.documentElement.dataset.view){document.querySelector('#search').value='';route();}}));
window.addEventListener('hashchange',route);route();
window.addEventListener('message', event=>{
 if(event.origin!==location.origin || event.source!==window.parent || !event.data || event.data.type!=='avery-preview') return;
 window.AVERY_CONTENT=JSON.parse(JSON.stringify(originalContent));
 window.SITE_CONFIG=event.data.config;
 applySiteConfig(event.data.config);
 try{posts=normalizeContent(window.AVERY_CONTENT);}catch{return;}
 if(THEMES.includes(event.data.theme)) document.documentElement.dataset.theme=event.data.theme;
 render();
});
