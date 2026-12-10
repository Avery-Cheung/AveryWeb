(function(root){
 'use strict';
 const THEMES=Object.freeze(['aero','underground','formal','y2k','light','dark']);
 const text=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
 function safeURL(value){try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:null;}catch{return null;}}
 function normalizeContent(data){
  if(!data||data.schemaVersion!==1)throw new Error('Unsupported content schema');
  const seen=new Set();const out=[];
  for(const [key,type] of [['projects','work'],['notes','note']]){
   if(!Array.isArray(data[key]))throw new Error('Content collection must be an array');
   for(const raw of data[key]){
    if(!raw||typeof raw!=='object'||raw.status!=='published')continue;
    const id=text(raw.id,80),title=text(raw.title,160);
    if(!/^[a-z0-9][a-z0-9-]*$/.test(id)||!title||seen.has(id))continue;
    const url=safeURL(raw.url);if(type==='work'&&!url)continue;
    seen.add(id);
    const tags=Object.freeze([...new Set((Array.isArray(raw.tags)?raw.tags:[]).filter(t=>typeof t==='string').map(t=>text(t,40)).filter(Boolean))].slice(0,12));
    const body=Object.freeze((Array.isArray(raw.body)?raw.body:[]).filter(t=>typeof t==='string').slice(0,300).map(t=>text(t,20000)));
    const date=text(raw.date,10);const validDate=/^\d{4}-\d{2}-\d{2}$/.test(date)&&!Number.isNaN(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?date:'';
    const p={id,type,title,url,subtitle:text(raw.subtitle),description:text(raw.description,2000),category:text(raw.category,40)||(type==='work'?'数字作品':'随笔'),tags,body,date:validDate,featured:raw.featured===true,art:['abyss','rog','rain'].includes(raw.art)?raw.art:'abyss'};
    p.searchText=[p.title,p.description,p.category,...tags,...body].join(' ').toLocaleLowerCase();out.push(Object.freeze(p));
   }
  }
  return Object.freeze(out.sort((a,b)=>Number(b.featured)-Number(a.featured)||b.date.localeCompare(a.date)));
 }
 const api=Object.freeze({THEMES,safeURL,normalizeContent});
 if(typeof module==='object'&&module.exports)module.exports=api;else root.AveryModel=api;
})(typeof window==='object'?window:globalThis);
