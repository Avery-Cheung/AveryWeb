'use strict';
// Stable selectors map visual controls to the same elements in every theme.
window.EDITABLE_TARGETS={
 heroName:{selector:'.cover-title',label:'首页主标题',field:'heroName'},
 heroIntro:{selector:'.hero-subtitle',label:'首页介绍',field:'heroIntro'},
 heroDescription:{selector:'.cover-bottom p',label:'首页个人简介',field:'heroDescription'},
 footerHeading:{selector:'.right .widget:first-child h3',label:'页尾个人介绍标题'},
 footerDescription:{selector:'.right .widget:first-child .widget-body > p',label:'页尾个人介绍正文'},
 footerStatus:{selector:'.right .status-line',label:'页尾状态'},
 homeNav:{selector:'nav a[data-view="home"] span',label:'首页导航文字'},
 worksNav:{selector:'nav a[data-view="works"] span',label:'作品集导航文字'},
 notesNav:{selector:'nav a[data-view="notes"] span',label:'随笔导航文字'},
 aboutNav:{selector:'nav a[data-view="about"] span',label:'关于我导航文字'},
 exploreButton:{selector:'.cover .sticker',label:'首页探索作品按钮'},
 allFilter:{selector:'[data-filter="all"]',label:'全部内容筛选按钮'},
 noteFilter:{selector:'[data-filter="note"]',label:'随笔筛选按钮'},
 workFilter:{selector:'[data-filter="work"]',label:'作品筛选按钮'},
 featuredLink:{selector:'.featured-case > a',label:'研究成果链接'},
 aboutHeading:{selector:'#about > h2',label:'关于我标题'}
};
window.applyEditable=function(config){
 const overrides=config?.elements||{};
 const canvas=config?.canvas||{};
 for(const [selector,value] of Object.entries(canvas)){
  if(!/^body(?: > [a-z][a-z0-9-]*:nth-of-type\([1-9][0-9]*\))+$/.test(selector)) continue;
  const node=document.querySelector(selector);
  if(node && typeof value.text==='string' && [...node.children].every(child=>child.tagName==='BR')) node.textContent=value.text;
 }
 for(const [id,target] of Object.entries(window.EDITABLE_TARGETS)){
  const element=document.querySelector(target.selector);const value=overrides[id];
  if(!element||!value||target.field)continue;
  if(typeof value.text==='string') element.textContent=value.text;
 }
};
