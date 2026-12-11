/* Execute the actual mounted widget and its click handler, offline and without a browser process. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'../assets/personal/music-daily.js'),'utf8');
let now=Date.parse('2026-12-11T04:00:00Z');
class Clock extends Date{static now(){return now;}}
class Button{
 constructor(){this.attributes={};this.events={};this.disabled=false;}
 setAttribute(k,v){this.attributes[k]=v;}addEventListener(k,fn){this.events[k]=fn;}removeEventListener(k){delete this.events[k];}
 click(){return this.disabled?Promise.resolve():this.events.click?.();}
}
const nodes=[],heading={append(button){nodes.push(button);}},container={dataset:{},innerHTML:'',closest(){return {querySelector(){return heading;}};},querySelector(){return null;}};
const storage=new Map(),albums=Array.from({length:3},(_,i)=>({url:`https://music.apple.com/cn/album/test/${i+1}`,title:`Album ${i+1}`,artwork:`assets/music/covers/${i+1}.jpg`}));
const window={LAB_MUSIC:{playlists:albums},location:{protocol:'file:'},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},document:{hidden:false,createElement(){return new Button();},addEventListener(){},removeEventListener(){}},addEventListener(){},removeEventListener(){}};
const context={window,URL,Date:Clock,console,setTimeout:()=>1,clearTimeout(){},AbortController,fetch(){throw Error('Offline integration test must never fetch.');}};
vm.runInNewContext(source,context);const widget=window.AveryMusic.mount(container),button=nodes[0];
(async()=>{
 assert.ok(button&&!button.disabled,'Mounted button must be usable');const initial=container.dataset.musicUrl,seen=[initial];
 for(let i=0;i<2;i++){
  const previous=container.dataset.musicUrl,previousHTML=container.innerHTML;await button.click();
  assert.notEqual(container.dataset.musicUrl,previous,'Click must change the rendered album URL');
  assert.notEqual(container.innerHTML,previousHTML,'Click must change actual cover markup');
  const selected=albums.find(p=>p.url===container.dataset.musicUrl);assert.ok(container.innerHTML.includes(selected.artwork));assert.ok(container.innerHTML.includes(selected.url));seen.push(selected.url);
 }
 assert.equal(new Set(seen).size,3,'Every album should be rendered once in the first cycle');
 const previous=container.dataset.musicUrl;await button.click();assert.notEqual(container.dataset.musicUrl,previous,'New cycle cannot repeat the current album');
 assert.equal(container.dataset.musicMode,'roll');assert.equal(container.dataset.musicDay,'2026-12-11');
 const planned=window.AveryMusic.pick(albums,now).url;
 const second={...container,dataset:{}};const reload=window.AveryMusic.mount(second);assert.equal(second.dataset.musicUrl,planned,'Another mount retains the daily default');reload.destroy();
 now+=86400000;await widget.refresh();assert.equal(container.dataset.musicMode,'daily');assert.equal(container.dataset.musicUrl,window.AveryMusic.pick(albums,now).url,'Midnight clears the manual roll');
 widget.destroy();console.log('PASS: actual button click changes rendered album URL, image and link; no first-cycle repeats; daily state stays isolated and resets across days.');
})().catch(e=>{console.error(e);process.exitCode=1;});
