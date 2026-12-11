(() => {
  'use strict';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const validURL=value=>{try{const u=new URL(value);return u.protocol==='https:'&&u.hostname==='music.apple.com'&&!u.username&&!u.password&&u.pathname.includes('/playlist/')?u.href:null;}catch{return null;}};
  const playlists=()=>{const list=window.LAB_MUSIC?.playlists;return(Array.isArray(list)?list:[]).filter(p=>typeof p?.title==='string'&&validURL(p.url));};
  const links=()=>{const list=playlists();return list.length?'<div class="music-share-links">'+list.map(p=>`<a href="${esc(validURL(p.url))}" target="_blank" rel="noopener noreferrer"><strong>${esc(p.title)}</strong><small>在 Apple Music 中查看 ↗</small></a>`).join('')+'</div>':'<p class="music-share-empty">Apple Music 歌单链接待添加。</p>';};
  const render=()=>`<section class="player music-share" aria-label="Apple Music 歌单分享"><p class="player-title">AVERY / MUSIC SELECTIONS</p><div class="player-core"><div class="player-disc" aria-hidden="true"></div><div class="lcd"><small>APPLE MUSIC</small><strong>音乐收藏</strong><small>Rock · Jazz · Classical</small></div></div>${links()}</section>`;
  const renderGarden=()=>{const p=playlists()[0],content='<span aria-hidden="true"></span><small>AVERY’S<br>MUSIC SELECTIONS</small>';return(p?`<a class="garden-cd" href="${esc(validURL(p.url))}" target="_blank" rel="noopener noreferrer" aria-label="在 Apple Music 打开 ${esc(p.title)}">${content}</a>`:`<div class="garden-cd" aria-hidden="true">${content}</div>`)+`<h3>音乐收藏 ♬</h3><p>Rock / Jazz / Classical</p>${links()}`;};
  window.AveryMusic=Object.freeze({render,renderGarden});
})();
