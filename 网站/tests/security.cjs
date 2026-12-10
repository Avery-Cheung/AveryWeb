'use strict';
const assert=require('node:assert/strict');const fs=require('node:fs');const vm=require('node:vm');const path=require('node:path');
const root=path.join(__dirname,'..');const {safeURL,normalizeContent,THEMES}=require('../content-model.js');
for(const url of ['javascript:alert(1)','data:text/html,test','http://example.com','https://user:secret@example.com','//example.com','file:///secret'])assert.equal(safeURL(url),null);
assert.equal(safeURL('https://example.com/work'),'https://example.com/work');
const base={id:'example',title:'Example',status:'published',url:'https://example.com',tags:['one','one',null],body:['Text',{}],date:'2026-02-31'};
const list=normalizeContent({schemaVersion:1,projects:[base,{...base},{...base,id:'draft',status:'draft'},{...base,id:'bad',url:'javascript:alert(1)'},null],notes:[]});assert.equal(list.length,1);assert.deepEqual(list[0].tags,['one']);assert.deepEqual(list[0].body,['Text']);assert.equal(list[0].date,'');assert.ok(Object.isFrozen(list)&&Object.isFrozen(list[0])&&Object.isFrozen(list[0].tags));
assert.throws(()=>normalizeContent({schemaVersion:2}));assert.throws(()=>normalizeContent({schemaVersion:1,projects:{},notes:[]}));
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.textContent='';this.value='';this.dataset={};this.events={};this.attributes={};this.classList={add(){},toggle(){},contains(){return false;}};}
 append(...children){this.children.push(...children);}replaceChildren(...children){this.children=children;}setAttribute(k,v){this.attributes[k]=v;}removeAttribute(k){delete this.attributes[k];}addEventListener(k,v){this.events[k]=v;}
 set innerHTML(_){throw new Error('Unsafe HTML sink used');}
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');const script=fs.readFileSync(path.join(root,'app.js'),'utf8');const contentSource=fs.readFileSync(path.join(root,'content.js'),'utf8');
for(const theme of THEMES){
 const elements={};const get=k=>elements[k]||(elements[k]=new Element());let saved=theme;const window={AveryModel:require('../content-model.js'),addEventListener(){}};vm.runInNewContext(contentSource,{window});
 // Content markup must be rendered as text, including hostile input.
 window.AVERY_CONTENT.notes.push({id:'hostile-note',status:'published',title:'<img src=x onerror=alert(1)>',description:'<script>alert(1)</script>',body:['<svg onload=alert(1)>'],tags:[],date:'2026-10-24'});
 const document={documentElement:{dataset:{theme:'aero'}},querySelector:get,querySelectorAll:()=>[],createElement:t=>new Element(t),createDocumentFragment:()=>new Element('fragment'),createTextNode:t=>({textContent:t})};
 vm.runInNewContext(script,{window,document,localStorage:{getItem:()=>saved,setItem:(k,v)=>saved=v},location:{protocol:'file:',hash:'#home'},Date,console});
 assert.equal(document.documentElement.dataset.theme,theme);assert.equal(get('#theme').value,theme);get('#theme').value='formal';get('#theme').events.change();assert.equal(saved,'formal');
 get('#search').value='ROG1';get('#search').events.input();const cards=get('#feed').children[0].children;assert.equal(cards.length,1);assert.equal(cards[0].children[1].textContent,'System Purge');
 get('#search').value='hostile';get('#search').events.input(); // search searches text, not IDs
 get('#search').value='<img';get('#search').events.input();const note=get('#feed').children[0].children[0];assert.equal(note.children[1].textContent,'<img src=x onerror=alert(1)>');
}
assert.ok(!/innerHTML|insertAdjacentHTML|eval\(/.test(script));assert.ok(script.includes("frame.setAttribute('sandbox','allow-scripts')"));assert.ok(script.includes('event.source!==frame.contentWindow'));assert.ok(!script.includes('allow-same-origin'));
for(const filename of ['index.html','sketchbook.html']){const s=fs.readFileSync(path.join(root,filename),'utf8');assert.ok(s.includes('Content-Security-Policy'));assert.ok(!/<script(?![^>]*src=)[^>]*>/i.test(s));assert.ok(!/\sstyle=|\sonclick=/i.test(s));}
assert.ok(!html.includes('unsafe-inline'));assert.ok(html.indexOf('content-model.js')<html.indexOf('app.js'));
const stats=fs.readFileSync(path.join(root,'stats.html'),'utf8');const inline=stats.match(/<script>([\s\S]*?)<\/script>/)[1];const hash=require('node:crypto').createHash('sha256').update(inline).digest('base64');assert.ok(stats.includes('sha256-'+hash));
console.log('PASS: URL validation, malformed content, duplicates, dates, immutable model, six themes, search, hostile text rendering, CSP and sandbox isolation.');
