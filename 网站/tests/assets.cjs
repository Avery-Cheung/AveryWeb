'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const root=path.resolve(__dirname,'..');
assert.ok(fs.existsSync(path.join(root,'assets/aero/eco-wallpaper.png')));
for(const filename of ['index.html','style.css','editorial.css','aero.css','visual-assets.css','personal-b.css','personal-polish.css','assets/personal/footer-stickers.css','formlab.html','plug.html','case-layout.css']){
 const source=fs.readFileSync(path.join(root,filename),'utf8');const refs=filename.endsWith('.html')?[...source.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m=>m[1]):[...source.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map(m=>m[1]);
 for(const ref of refs){if(/^(?:https?:|data:|mailto:|#)/.test(ref))continue;assert.ok(fs.existsSync(path.join(root,ref.split(/[?#]/)[0])),filename+': '+ref);}
}
const optimized=JSON.parse(fs.readFileSync(path.join(root,'assets/optimized/images.json'),'utf8'));
for(const item of Object.values(optimized)){
 assert.ok(fs.existsSync(path.join(root,item.original)));
 for(const v of item.variants){assert.ok(fs.existsSync(path.join(root,v.url)));assert.equal(fs.statSync(path.join(root,v.url)).size,v.bytes);assert.ok(v.width<=item.width&&v.height<=item.height);}
}
console.log('PASS: Aero background and every local HTML/CSS resource path.');
