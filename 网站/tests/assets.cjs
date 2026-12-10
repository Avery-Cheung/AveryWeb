'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');const root=path.resolve(__dirname,'..');
for(const name of ['y2k','underground','formal','light','dark']){
 const file=path.join(root,'assets/themes',name+'-scene.png');const b=fs.readFileSync(file);assert.equal(b.subarray(1,4).toString(),'PNG');assert.ok(b.readUInt32BE(16)>=1024);assert.ok(b.readUInt32BE(20)>=768);assert.ok(b.length>100000);
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');assert.ok(html.includes('class="theme-hero-image theme-image-'+name+'"'));assert.ok(html.includes('assets/themes/'+name+'-scene.png'));
 const css=fs.readFileSync(path.join(root,'visual-assets.css'),'utf8');assert.ok(css.includes('[data-theme="'+name+'"] .theme-image-'+name));
}
for(const filename of ['index.html','style.css','editorial.css','aero.css','themes.css','visual-assets.css']){
 const source=fs.readFileSync(path.join(root,filename),'utf8');const refs=filename.endsWith('.html')?[...source.matchAll(/(?:src|href)="([^"#]+)"/g)].map(m=>m[1]):[...source.matchAll(/url\(['"]?([^'")]+)['"]?\)/g)].map(m=>m[1]);
 for(const ref of refs){if(/^(?:https?:|data:|#)/.test(ref))continue;assert.ok(fs.existsSync(path.join(root,ref.split('?')[0])),filename+': '+ref);}
}
console.log('PASS: five full-resolution PNG images, theme image wiring, and every local HTML/CSS resource path.');
