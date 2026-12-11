'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
class Control{constructor(){this.events={};this.value='0';this.files=[];}addEventListener(k,fn){this.events[k]=fn;}setAttribute(k,v){this[k]=v;}removeAttribute(k){delete this[k];}}
const nodes={};const get=k=>nodes[k]||(nodes[k]=new Control());
const audio=get('#local-audio');audio.pause=function(){this.paused=true;};audio.play=async function(){this.paused=false;};audio.load=()=>{};get('#audio-volume').value='0.65';let revoked=0;
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../aero-player.js'),'utf8'),{document:{querySelector:get},window:{addEventListener(){}},URL:{createObjectURL:()=> 'blob:local-test',revokeObjectURL:()=>revoked++},Number,String,Math});
assert.equal(audio.volume,.65);
const file=get('#audio-file');file.files=[{name:'track.mp3',type:'audio/mpeg'}];file.events.change();assert.equal(audio.src,'blob:local-test');assert.equal(get('#audio-label').textContent,'track.mp3');assert.equal(get('#audio-play').disabled,true);
audio.duration=120;audio.events.loadedmetadata();assert.equal(get('#audio-play').disabled,false);assert.equal(get('#audio-seek').disabled,false);get('#audio-seek').value='25';get('#audio-seek').events.input();assert.equal(audio.currentTime,30);audio.events.timeupdate();assert.equal(get('#audio-time').textContent,'00:30');
get('#audio-volume').value='.2';get('#audio-volume').events.input();assert.equal(audio.volume,.2);
file.events.change();assert.equal(revoked,1);audio.events.error();assert.equal(get('#audio-play').disabled,true);
file.files=[{name:'bad.html',type:'text/html'}];file.events.change();assert.match(get('#audio-status').textContent,/音频/);
console.log('PASS: local audio selection, metadata, seeking, volume, URL cleanup and invalid-file handling.');
