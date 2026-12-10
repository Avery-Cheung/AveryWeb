'use strict';
const $=id=>document.getElementById(id);
const original=structuredClone(window.AVERY_CONTENT.projects);
const defaults={heroName:'Avery',heroIntro:'游戏开发、交互研究与 AI 应用',heroDescription:'香港中文大学（深圳）计算机科学本科。\n探索游戏、互动叙事与 AI 驱动的数字体验。',aboutIntro:'',columns:2,width:'normal',projects:{}};
let config={...defaults,...window.SITE_CONFIG,projects:{...(window.SITE_CONFIG?.projects||{})}};
let dirty=false;
const frame=$('preview');
function preview(){
 frame.contentWindow.postMessage({type:'avery-preview',config,theme:$('theme').value},location.origin);
 applyPreviewStyles();
}
function applyPreviewStyles(){
 try{
  const sheet=[...frame.contentDocument.styleSheets].find(s=>s.href&&s.href.endsWith('/editable.css'));
  if(!sheet)return;
  while(sheet.cssRules.length)sheet.deleteRule(0);
  for(const [id,value] of Object.entries(config.elements||{})){
   const target=window.EDITABLE_TARGETS[id];if(!target)continue;
   const selector=id.endsWith('Nav')?target.selector.replace(' span',''):target.selector;
   const rules=[];if(Number.isInteger(value.fontSize))rules.push('font-size:'+value.fontSize+'px!important');
   if(Number.isInteger(value.padding))rules.push('padding-inline:'+value.padding+'px!important');
   if(rules.length)sheet.insertRule(selector+'{'+rules.join(';')+'}',sheet.cssRules.length);
  }
  for(const [selector,value] of Object.entries(config.canvas||{})){
   const rules=[];
   if(Number.isInteger(value.x)||Number.isInteger(value.y))rules.push('translate:'+(value.x||0)+'px '+(value.y||0)+'px!important');
   if(Number.isInteger(value.width))rules.push('width:'+value.width+'px!important','max-width:100%!important');
   if(Number.isInteger(value.height))rules.push('height:'+value.height+'px!important');
   if(rules.length)sheet.insertRule(selector+'{'+rules.join(';')+'}',sheet.cssRules.length);
  }
 }catch{}
}
function changed(){dirty=true;$('status').textContent='有未保存的修改';preview();}
for(const key of ['heroName','heroIntro','heroDescription','aboutIntro']){$(key).value=config[key]||'';$(key).addEventListener('input',()=>{config[key]=$(key).value;changed();});}
for(const project of original){const option=document.createElement('option');option.value=project.id;option.textContent=project.title;$('projectSelect').append(option);}
const fields={projectTitle:'title',projectSubtitle:'subtitle',projectDescription:'description',projectUrl:'url'};
function showProject(){const id=$('projectSelect').value;const item=original.find(p=>p.id===id);const values={...item,...config.projects[id]};for(const [input,key] of Object.entries(fields))$(input).value=values[key]||'';}
$('projectSelect').addEventListener('change',showProject);showProject();
for(const [input,key] of Object.entries(fields))$(input).addEventListener('input',()=>{const id=$('projectSelect').value;config.projects[id]={...(config.projects[id]||{}),[key]:$(input).value};changed();});
$('columns').value=String(config.columns);$('width').value=config.width;
$('columns').addEventListener('change',()=>{config.columns=Number($('columns').value);changed();});$('width').addEventListener('change',()=>{config.width=$('width').value;changed();});
document.querySelectorAll('[data-panel]').forEach(button=>button.addEventListener('click',()=>{window.dispatchEvent(new Event('editor-panel-change')); document.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));for(const name of ['home','projects','direct','layout'])$('panel-'+name).hidden=name!==button.dataset.panel;if(button.dataset.panel==='direct')directValues();if(button.dataset.panel==='projects'){$('page').value='works';frame.src='index.html#works';}else if(button.dataset.panel==='home'){$('page').value='home';frame.src='index.html#home';}preview();}));
$('page').addEventListener('change',()=>{frame.src='index.html#'+$('page').value;preview();});$('theme').addEventListener('change',preview);frame.addEventListener('load',()=>{preview();installDirectEditing();});
$('device').addEventListener('click',()=>{const phone=frame.classList.toggle('phone');$('device').setAttribute('aria-pressed',String(phone));$('device').textContent=phone?'桌面预览':'手机预览';});
$('save').addEventListener('click',async()=>{if(!$('projectUrl').checkValidity()||($('projectUrl').value&&!$('projectUrl').value.startsWith('https://'))){$('status').textContent='作品链接需要使用 HTTPS';$('projectUrl').focus();return;}try{const response=await fetch('/save',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(config)});if(!response.ok)throw new Error();dirty=false;$('status').textContent='已保存，刷新网站即可查看';}catch{$('status').textContent='保存失败，请检查作品链接并确认编辑器仍在运行';}});
window.addEventListener('beforeunload',event=>{if(dirty){event.preventDefault();event.returnValue='';}});
$('status').textContent='准备就绪';

config.elements=config.elements||{};
const elementSelect=$('elementSelect');
for(const [id,target] of Object.entries(window.EDITABLE_TARGETS)){const option=document.createElement('option');option.value=id;option.textContent=target.label;elementSelect.append(option);}
function currentTarget(){
 const node=window.editorBridge?.getSelected();
 if(!node || !node.isConnected || !frame.contentDocument || node.ownerDocument!==frame.contentDocument) return null;
 const entry=Object.entries(window.EDITABLE_TARGETS).find(([,target])=>frame.contentDocument.querySelector(target.selector)===node);
 if(!entry)return null;
 const [id,target]=entry;
 const simpleText=target.field || [...node.children].every(child=>child.tagName==='BR');
 return {id,target,node,simpleText};
}
function directValues(){
 const selected=currentTarget();
 for(const id of ['elementText','elementFont','elementPadding','resetElement']) $(id).disabled=!selected;
 if(!selected){$('elementText').value='';$('fontValue').textContent='';$('paddingValue').textContent='';return;}
 const {id,target,node,simpleText}=selected;
 const saved=config.elements[id]||{};
 $('elementText').disabled=!simpleText;
 $('elementText').value=simpleText?(target.field?config[target.field]:(typeof saved.text==='string'?saved.text:node.innerText||node.textContent)) : '';
 const computed=frame.contentWindow.getComputedStyle(node);
 $('elementFont').value=Math.max(10,Math.min(56,Math.round(parseFloat(computed.fontSize)||16)));
 $('elementPadding').value=Math.max(0,Math.min(48,Math.round(parseFloat(computed.paddingLeft)||0)));
 $('fontValue').textContent=$('elementFont').value+' px';$('paddingValue').textContent=$('elementPadding').value+' px';
}
function writeSelected(field,value){
 const selected=currentTarget();if(!selected)return;
 const {id,target,simpleText}=selected;
 if(field==='text'&&!simpleText)return;
 if(field==='text'&&target.field){config[target.field]=value;$(target.field).value=value;}
 else {config.elements[id]={...(config.elements[id]||{}),[field]:value};}
 changed();
}
$('elementText').addEventListener('input',()=>writeSelected('text',$('elementText').value));
$('elementFont').addEventListener('input',()=>{writeSelected('fontSize',Number($('elementFont').value));$('fontValue').textContent=$('elementFont').value+' px';});
$('elementPadding').addEventListener('input',()=>{writeSelected('padding',Number($('elementPadding').value));$('paddingValue').textContent=$('elementPadding').value+' px';});
$('resetElement').addEventListener('click',()=>{const selected=currentTarget();if(!selected)return;delete config.elements[selected.id];changed();frame.src='index.html#'+$('page').value;});
function installDirectEditing(){directValues();}
window.editorBridge={getConfig:()=>config,changed,frame,onSelection:directValues};
