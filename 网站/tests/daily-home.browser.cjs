const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {pw,launchOptions}=require('../tools/browser-runtime.cjs');
const root=path.resolve(__dirname,'..'),lab=path.resolve(root,'../design-lab'),checks=[],errors=[];
fs.mkdirSync(path.join(lab,'screenshots'),{recursive:true});
const check=(name,pass,detail='')=>{checks.push({name,pass:!!pass,detail});if(!pass)console.log('FAIL',name,detail);};
const fixture=['https://music.apple.com/cn/album/test/1 | Alpha','https://music.apple.com/cn/album/test/2 | Beta','https://music.apple.com/cn/playlist/test/pl.u-test | Mix'].join('\n');
const metadata=Object.fromEntries(fixture.split('\n').map(line=>[line.split(' | ')[0],{artwork:'assets/brand/apple-touch-icon.png'}]));
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.json':'application/json','.txt':'text/plain; charset=utf-8'};
(async()=>{
 for(const engine of ['chromium','webkit']){
  const browser=await pw[engine].launch(launchOptions(engine));
  try{
   const context=await browser.newContext({viewport:{width:1440,height:950},timezoneId:'America/New_York'});let pool=fixture,artData=metadata,lookupCalls=0,wrongAlbum=false;
   await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.protocol==='blob:'){await route.continue();return;}if(u.origin==='https://itunes.apple.com'){lookupCalls++;await route.fulfill({headers:{'access-control-allow-origin':'*'},json:{results:[{collectionId:wrongAlbum?'999':u.searchParams.get('id'),collectionName:'Lookup Album',artistName:'Test Artist',artworkUrl100:'https://is1-ssl.mzstatic.com/test-cover.jpg'}]}});return;}if(u.hostname==='is1-ssl.mzstatic.com'){await route.fulfill({contentType:'image/png',body:fs.readFileSync(path.join(root,'assets/brand/apple-touch-icon.png'))});return;}if(u.origin!=='http://127.0.0.1:8765'){await route.abort();return;}
    if(u.pathname==='/music-pool.txt'){await route.fulfill({contentType:mime['.txt'],body:pool});return;}
    if(u.pathname==='/assets/personal/music-metadata.json'){await route.fulfill({json:artData});return;}
    const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){await route.fulfill({status:404,body:'404'});return;}await route.fulfill({contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});
   });
   const page=await context.newPage();page.on('pageerror',e=>errors.push(engine+': '+e.message));page.on('console',m=>{if(m.type()==='error'&&/Content Security|Refused to/i.test(m.text()))errors.push(engine+': '+m.text());});
   await page.clock.install({time:new Date('2026-12-11T15:59:30Z')});
   await page.goto('http://127.0.0.1:8765/index.html');await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.musicSource==='txt');await page.waitForSelector('.music-cover-link.has-artwork');
   check(`${engine}: resume is the default page`,await page.locator('#about').isVisible()&&await page.evaluate(()=>document.documentElement.dataset.view==='about'));
   check(`${engine}: resume precedes works in navigation`,await page.locator('.header-links a').first().innerText()==='简历与经历');
   check(`${engine}: today module reads TXT and has artwork without audio`,await page.locator('.site-music h2').innerText()==='今日在听'&&await page.locator('#music-collection').getAttribute('data-music-count')==='3'&&await page.locator('.music-cover-link').evaluate(n=>n.classList.contains('has-artwork'))&&await page.locator('audio,iframe').count()===0);
   check(`${engine}: only heading and date remain as visible text`,(await page.locator('.site-music').innerText()).replace(/\s+/g,' ').trim()==='今日在听 2026-12-11');
   const first=await page.locator('#music-collection').getAttribute('data-music-url');
   const rolled=[first];for(let i=0;i<2;i++){await page.locator('.music-roll').click();await page.waitForFunction(previous=>document.querySelector('#music-collection').dataset.musicUrl!==previous,rolled.at(-1));rolled.push(await page.locator('#music-collection').getAttribute('data-music-url'));}
   check(`${engine}: roll visits all three albums before repeating`,new Set(rolled).size===3);
   await page.locator('.music-roll').click();await page.waitForFunction(previous=>document.querySelector('#music-collection').dataset.musicUrl!==previous,rolled.at(-1));
   check(`${engine}: roll preserves the date and resets the remaining bag`,await page.locator('#music-collection time').innerText()==='2026-12-11'&&await page.locator('#music-collection').getAttribute('data-roll-seen')==='2');

   await page.clock.runFor(31200);await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.musicDay==='2026-12-12');
   const second=await page.locator('#music-collection').getAttribute('data-music-url');check(`${engine}: Beijing midnight changes the item despite browser timezone`,first!==second);
   await page.reload();await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.musicSource==='txt');check(`${engine}: reload keeps today's item`,await page.locator('#music-collection').getAttribute('data-music-url')===second);
   await page.clock.setSystemTime(new Date('2026-12-20T16:01:00Z'));await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.musicDay==='2026-12-21');check(`${engine}: returning from sleep catches up`,await page.locator('#music-collection time').innerText()==='2026-12-21');
   for(const width of [1440,390,320]){await page.setViewportSize({width,height:950});check(`${engine}: resume and music fit ${width}px`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));if(engine==='chromium'&&width!==320)await page.screenshot({path:path.join(lab,`screenshots/resume-daily-${width}.png`)});}
   await page.locator('a[data-view=works]').click();await page.waitForFunction(()=>document.documentElement.dataset.view==='works');
   const card=page.locator('[data-project-id=formlab]');check(`${engine}: FormLab uses new domain and screenshot`,await card.locator('.art').getAttribute('href')==='https://formlab.averycheung.me/'&&await card.locator('img').getAttribute('src')==='assets/projects/formlab-latest.webp');
   await page.locator('.brand').click();await page.waitForFunction(()=>document.documentElement.dataset.view==='about');check(`${engine}: brand returns to the default resume`,await page.locator('#about').isVisible());
   pool='# intentionally empty';await page.reload();await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.musicSource==='txt');check(`${engine}: empty TXT does not revive a removed playlist`,await page.locator('#music-collection a').count()===0);
   pool='https://music.apple.com/cn/album/test/501\nhttps://music.apple.com/cn/album/test/502';artData={};
   await page.reload();await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.artworkState==='ready');
   check(`${engine}: missing album cover is resolved by exact ID`,lookupCalls===1&&await page.locator('.music-artwork').getAttribute('src')==='https://is1-ssl.mzstatic.com/test-cover.jpg');
   const callsBefore=lookupCalls;await page.reload();await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.artworkState==='ready');
   check(`${engine}: artwork lookup is cached`,lookupCalls===callsBefore);
   pool='https://music.apple.com/cn/album/test/503';wrongAlbum=true;await page.reload();await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.musicCount==='1');await page.waitForTimeout(100);
   check(`${engine}: a different album ID never supplies the cover`,await page.locator('.music-artwork').count()===0&&(await page.locator('.site-music').innerText()).replace(/\s+/g,' ').trim()==='今日在听 2026-12-21');

   await context.close();
  }finally{await browser.close();}
 }
 const browser=await pw.chromium.launch(launchOptions('chromium'));try{const page=await browser.newPage();await page.route('https://**/*',r=>r.abort());await page.goto(pathToFileURL(path.join(root,'index.html')).href,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>document.querySelector('#music-collection').dataset.musicSource==='file-fallback');check('Direct HTML opening retains resume and generated link fallback',await page.locator('#about').isVisible()&&await page.locator('#music-collection time').count()===1);}finally{await browser.close();}
 check('No JS or CSP errors',errors.length===0,errors.join(';'));
 fs.writeFileSync(path.join(lab,'daily-home-tests.json'),JSON.stringify({checks,errors},null,2));console.log(JSON.stringify({pass:checks.filter(c=>c.pass).length,total:checks.length,failures:checks.filter(c=>!c.pass),errors},null,2));if(checks.some(c=>!c.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
