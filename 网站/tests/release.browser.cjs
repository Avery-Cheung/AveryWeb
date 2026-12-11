const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const {pw,launchOptions}=require('../tools/browser-runtime.cjs');
const project=path.resolve(__dirname,'../..'),latest=JSON.parse(fs.readFileSync(path.join(project,'design-lab/release-latest.json'),'utf8')),root=latest.directory;
if(!fs.existsSync(root))throw new Error('Build the local release first: python tools/build-release.py');
const stickerCount=JSON.parse(fs.readFileSync(path.join(root,'assets/stickers.generated.json'),'utf8')).images.length;
const receipt=JSON.parse(fs.readFileSync(latest.receipt,'utf8')),results=[],errors=[],missing=[];
fs.mkdirSync(path.join(project,'design-lab/screenshots'),{recursive:true});
const check=(name,pass,detail='')=>{results.push({name,pass:!!pass,detail});if(!pass)console.log('FAIL',name,detail);};
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.gif':'image/gif','.avif':'image/avif'};
(async()=>{
 check('Release entry is the current personal homepage',fs.readFileSync(path.join(root,'index.html'),'utf8').includes('averycheung.me'));
 check('Release excludes editor, tools, tests and private material',Object.keys(receipt.files).every(name=>!name.startsWith('tools/')&&!name.startsWith('tests/')&&!/editor|README|履历/.test(name)));
 check('Release file hashes match the receipt',Object.entries(receipt.files).every(([name,data])=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,name))).digest('hex')===data.sha256));
 check('SUNNY is excluded from the published files and sitemap',!fs.existsSync(path.join(root,'sunny.html'))&&!fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').includes('sunny'));
 const png=fs.readFileSync(path.join(root,'assets/brand/og-cover.png'));check('Sharing cover has exact dimensions',png.readUInt32BE(16)===1200&&png.readUInt32BE(20)===630);
 const versions={};
 for(const engine of ['chromium','webkit']){
  const options=launchOptions(engine);
  const browser=await pw[engine].launch({...options,timeout:15000});versions[engine]=browser.version();
  try{for(const width of [1440,390]){
   const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce',isMobile:width<700,hasTouch:width<700,deviceScaleFactor:width<700?2:1});
   await context.route('**/*',async route=>{const u=new URL(route.request().url());if(u.protocol==='blob:'){await route.continue();return;}const file=path.resolve(root,'.'+decodeURIComponent(u.pathname));if(u.origin!=='http://127.0.0.1:8765'){await route.abort();return;}if(!file.startsWith(root+path.sep)||!fs.existsSync(file)){missing.push(u.pathname);await route.fulfill({status:404,body:'404'});return;}await route.fulfill({contentType:mime[path.extname(file)]||'application/octet-stream',body:fs.readFileSync(file)});});
   const page=await context.newPage();page.on('pageerror',e=>errors.push(engine+': '+e.message));page.on('console',m=>{if(m.type()==='error'&&/Content Security|Refused to/i.test(m.text()))errors.push(engine+': '+page.url()+': '+m.text());});
   for(const file of ['index.html','formlab.html','plug.html','sketchbook.html']){
    await page.goto('http://127.0.0.1:8765/'+file);await page.waitForTimeout(80);
    check(`${engine} ${width} ${file}: no overflow`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(file!=='sketchbook.html')check(`${engine} ${width} ${file}: metadata and identity`,await page.locator('.brand').innerText()==='averycheung.me'&&await page.locator('link[rel=canonical]').count()===1);
    if(file==='index.html'){
     check(`${engine} ${width}: resume is the default landing page`,await page.locator('#about').isVisible());await page.goto('http://127.0.0.1:8765/index.html#home');await page.waitForSelector('#feed .project-card');check(`${engine} ${width}: selected projects`,await page.locator('#feed .project-card').count()===3);
     await page.locator('#search').fill('no-project');await page.locator('a[data-view=works]').click();await page.waitForFunction(()=>document.documentElement.dataset.view==='works');check(`${engine} ${width}: search resets on navigation`,await page.locator('#feed .project-card').count()===9&&await page.locator('#search').inputValue()==='');
     await page.evaluate(()=>location.hash='home');await page.waitForFunction(()=>document.documentElement.dataset.view==='home');
     if(width>700){await page.locator('[data-project-photo]').first().click();check(`${engine}: native photo dialog`,await page.locator('#project-photo-popup').evaluate(n=>n.open));await page.keyboard.press('Escape');}
     await page.locator('.header-links a[href="#contact"]').click();await page.waitForTimeout(100);check(`${engine} ${width}: contact is reachable`,await page.locator('#contact').evaluate(n=>{const r=n.getBoundingClientRect();return r.top<innerHeight&&r.bottom>0}));
     await page.locator('.footer-stickers').scrollIntoViewIfNeeded();await page.waitForFunction(count=>Number(document.querySelector('.footer-stickers')?.dataset.count)===count,stickerCount);check(`${engine} ${width}: sticker layout`,await page.locator('.footer-sticker').count()===stickerCount);
     await page.waitForFunction(()=>[...document.querySelectorAll('.footer-sticker')].every(n=>n.dataset.imageState==='ready'),null,{timeout:120000});check(`${engine} ${width}: runtime sticker images finish processing`,await page.locator('.footer-sticker').evaluateAll(nodes=>nodes.every(n=>['webp','png','cache','memory','vector','animated'].includes(n.dataset.imageMode))));
    }
    if(file==='formlab.html'&&width<700){if(engine==='chromium')await page.screenshot({path:path.join(project,`design-lab/screenshots/release-formlab-${engine}-390.png`),caret:'initial'});await page.locator('.case-photo img').scrollIntoViewIfNeeded();await page.locator('.case-photo img').evaluate(i=>i.decode());check(`${engine}: case image loads WebP`,await page.locator('.case-photo img').evaluate(i=>i.currentSrc.endsWith('.webp')&&i.naturalWidth>0));}
   }
   await context.close();
  }}finally{await browser.close();}
 }
 check('Release requests have no missing local resources',missing.length===0,missing.join(','));check('Release has no JS or CSP errors',errors.length===0,errors.join(';'));
 const output={directory:root,versions,results,missing,errors};fs.writeFileSync(path.join(project,'design-lab/release-test-results.json'),JSON.stringify(output,null,2));console.log(JSON.stringify({pass:results.filter(r=>r.pass).length,total:results.length,versions,failures:results.filter(r=>!r.pass),missing,errors},null,2));if(results.some(r=>!r.pass))process.exitCode=1;
})().catch(e=>{console.error(e);process.exitCode=1});
