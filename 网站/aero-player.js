'use strict';
// Local file playback only. Files stay in this browser; nothing is uploaded.
(()=>{
 const audio=document.querySelector('#local-audio'),file=document.querySelector('#audio-file'),play=document.querySelector('#audio-play'),seek=document.querySelector('#audio-seek'),volume=document.querySelector('#audio-volume'),status=document.querySelector('#audio-status'),time=document.querySelector('#audio-time'),label=document.querySelector('#audio-label');
 if(!audio||!file)return;let objectURL=null;
 const clock=n=>{if(!Number.isFinite(n)||n<0)return '00:00';return String(Math.floor(n/60)).padStart(2,'0')+':'+String(Math.floor(n%60)).padStart(2,'0');};
 audio.volume=Number(volume.value);
 function reset(){play.disabled=true;seek.disabled=true;seek.value=0;play.textContent='▶';play.setAttribute('aria-label','播放音乐');time.textContent='00:00';}
 file.addEventListener('change',()=>{const selected=file.files[0];if(!selected)return;if(selected.type&&!selected.type.startsWith('audio/')){status.textContent='请选择音频文件';return;}audio.pause();audio.removeAttribute('src');if(objectURL)URL.revokeObjectURL(objectURL);reset();objectURL=URL.createObjectURL(selected);audio.src=objectURL;label.textContent=selected.name;status.textContent='正在读取本地音乐…';audio.load();});
 audio.addEventListener('loadedmetadata',()=>{play.disabled=false;seek.disabled=!Number.isFinite(audio.duration)||audio.duration<=0;status.textContent='已就绪 · 点击播放';});
 play.addEventListener('click',async()=>{if(audio.paused){try{await audio.play();}catch{status.textContent='无法播放，请选择其他音频';}}else audio.pause();});
 audio.addEventListener('play',()=>{play.textContent='Ⅱ';play.setAttribute('aria-label','暂停音乐');status.textContent='正在播放 · 本地音乐';});
 audio.addEventListener('pause',()=>{play.textContent='▶';play.setAttribute('aria-label','播放音乐');status.textContent='已暂停';});
 audio.addEventListener('timeupdate',()=>{time.textContent=clock(audio.currentTime);if(Number.isFinite(audio.duration)&&audio.duration>0)seek.value=String(audio.currentTime/audio.duration*100);});
 audio.addEventListener('ended',()=>{status.textContent='播放完毕';seek.value='100';});
 audio.addEventListener('error',()=>{reset();status.textContent='此音频无法读取，请换一个文件';});
 seek.addEventListener('input',()=>{if(Number.isFinite(audio.duration)&&audio.duration>0)audio.currentTime=Number(seek.value)/100*audio.duration;});
 volume.addEventListener('input',()=>{audio.volume=Number(volume.value);});
 window.addEventListener('pagehide',event=>{if(!event.persisted&&objectURL)URL.revokeObjectURL(objectURL);});
})();
