/* Resolve locally installed Playwright without user-specific paths. No downloads. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),{spawnSync}=require('node:child_process');
function loadPlaywright(){
 if(process.env.AVERY_PLAYWRIGHT_PACKAGE)return require(path.resolve(process.env.AVERY_PLAYWRIGHT_PACKAGE));
 try{return require('playwright');}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}
 const probe=spawnSync(process.env.AVERY_PYTHON||'python',['-c','import pathlib, playwright; print(pathlib.Path(playwright.__file__).parent / "driver" / "package")'],{encoding:'utf8',timeout:5000,windowsHide:true});
 const folder=probe.stdout?.trim();
 if(probe.status===0&&folder&&path.isAbsolute(folder)&&fs.existsSync(path.join(folder,'package.json')))return require(folder);
 throw new Error('Install Playwright with python -m pip install -r requirements-dev.txt, or set AVERY_PLAYWRIGHT_PACKAGE.');
}
const pw=loadPlaywright();
function launchOptions(engine){
 const override=process.env[engine==='chromium'?'AVERY_CHROMIUM':'AVERY_WEBKIT'];
 if(override){if(!fs.existsSync(override))throw new Error('Browser executable does not exist: '+override);return {executablePath:override};}
 if(fs.existsSync(pw[engine].executablePath()))return {};
 // Support existing Windows browser caches when the package came with another tool.
 if(process.platform==='win32'){
  const caches=process.env.PLAYWRIGHT_BROWSERS_PATH?[process.env.PLAYWRIGHT_BROWSERS_PATH]:[path.join(process.env.LOCALAPPDATA||path.join(os.homedir(),'AppData','Local'),'ms-playwright'),path.join(os.homedir(),'AppData','Local','ms-playwright')];
  for(const cache of new Set(caches))if(fs.existsSync(cache)){
   const folders=fs.readdirSync(cache).filter(n=>(engine==='chromium'?/^chromium(?:_headless_shell)?-\d+$/:/^webkit-\d+$/).test(n)).sort((a,b)=>Number(b.split('-').pop())-Number(a.split('-').pop())||Number(b.includes('headless'))-Number(a.includes('headless')));
   for(const folder of folders){const candidates=engine==='webkit'?['Playwright.exe']:['chrome-win/headless_shell.exe','chrome-win64/headless_shell.exe','chrome-win/chrome.exe','chrome-win64/chrome.exe'];for(const suffix of candidates){const executablePath=path.join(cache,folder,suffix);if(fs.existsSync(executablePath))return {executablePath};}}
  }
 }
 throw new Error('Browser missing. Run python -m playwright install chromium webkit, or set AVERY_CHROMIUM / AVERY_WEBKIT.');
}
module.exports={pw,launchOptions};
