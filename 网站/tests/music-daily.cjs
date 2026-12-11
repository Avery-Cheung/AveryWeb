'use strict';
const assert=require('node:assert/strict'),music=require('../assets/personal/music-daily.js');
const make=n=>Array.from({length:n},(_,i)=>({url:`https://music.apple.com/cn/album/test/${i+1}`}));
const before=Date.parse('2026-12-11T15:59:59.999Z'),after=before+1;
assert.equal(music.dayLabel(music.dayNumber(before)),'2026-12-11');
assert.equal(music.dayLabel(music.dayNumber(after)),'2026-12-12');
assert.equal(music.validURL('https://music.apple.com/cn/album/test/1?i=2&at=tracking'),'https://music.apple.com/cn/album/test/1');
assert.equal(music.validURL('https://music.apple.com/cn/album/test/1/'),'https://music.apple.com/cn/album/test/1');
assert.equal(music.artworkURL('assets/music/covers/我的 封面.webp'),'assets/music/covers/我的 封面.webp');
for(const url of ['javascript:alert(1)','https://evil.test/cn/album/test/1','https://user:pass@music.apple.com/cn/album/test/1','https://music.apple.com/artist/person/1','https://music.apple.com:3000/cn/album/test/1'])assert.equal(music.validURL(url),null);
assert.equal(music.artworkURL('https://evil.test/cover.png'),null);
assert.equal(music.artworkURL('assets/../private/cover.png'),null);
assert.equal(music.artworkURL('https://is1-ssl.mzstatic.com/image/thumb/test/300x300.jpg'),'https://is1-ssl.mzstatic.com/image/thumb/test/300x300.jpg');
const pool=music.parse('\uFEFF# comment\n\nhttps://music.apple.com/cn/album/test/1 | My album | assets/brand/apple-touch-icon.png\nhttps://music.apple.com/cn/album/test/1?at=duplicate\nhttps://music.apple.com/cn/playlist/mix/pl.u-test\nnot-a-url\n');
assert.equal(pool.length,2);assert.equal(pool[0].title,'My album');assert.equal(pool[1].kind,'歌单');
for(const n of [2,3,4,7,13]){
 const list=make(n);let previous=null;
 for(let day=0;day<1200;day++){
  const now=after+day*86400000,entry=music.pick(list,now);
  assert.notEqual(entry.url,previous,`Adjacent repeat for ${n} items at day ${day}`);
  assert.equal(music.pick([...list].reverse(),now+3600000).url,entry.url,'Same day and reordered pool must be stable');previous=entry.url;
 }
}
assert.equal(music.pick([],after),null);assert.equal(music.pick(make(1),before).url,music.pick(make(1),after).url);
globalThis.LAB_MUSIC={playlists:[{url:make(1)[0].url,title:'<img src=x onerror=alert(1)>',artwork:'assets/brand/apple-touch-icon.png'}]};
assert.ok(music.render().includes('&lt;img'));assert.ok(!music.render().includes('<img src=x'));
console.log('PASS: Beijing midnight, validation, parsing, title escaping and 6,000 adjacent-day comparisons.');

for(const n of [2,3,13]){
 const list=make(n);let current=list[0].url,seen=[current],cycle=[current];
 for(let i=0;i<n-1;i++){const result=music.rollRemaining(list,current,seen,()=>.73);assert.notEqual(result.entry.url,current);current=result.entry.url;seen=result.seen;cycle.push(current);}
 assert.equal(new Set(cycle).size,n,'No duplicate before exhausting a roll cycle');
 const next=music.rollRemaining(list,current,seen,()=>0);assert.notEqual(next.entry.url,current,'New cycle skips the current album');assert.equal(next.seen.length,2);
}
assert.equal(music.rollRemaining([],null).entry,null);
assert.equal(music.rollRemaining(make(1),make(1)[0].url).entry.url,make(1)[0].url);
console.log('PASS: roll visits all remaining albums once, restarts without immediate repeats, and handles empty/single pools.');
