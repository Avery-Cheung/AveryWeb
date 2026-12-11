/* Export generated icon artwork to standard browser sizes; no page screenshot scaling. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),{execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),out=path.join(root,'assets/brand');
function ico(frames){
 const head=Buffer.alloc(6+16*frames.length);head.writeUInt16LE(1,2);head.writeUInt16LE(frames.length,4);let offset=head.length;const payload=[];
 frames.forEach(({size,pixels},index)=>{
  const stride=Math.ceil(size/32)*4,bitmap=Buffer.alloc(40+size*size*4+stride*size);
  bitmap.writeUInt32LE(40,0);bitmap.writeInt32LE(size,4);bitmap.writeInt32LE(size*2,8);bitmap.writeUInt16LE(1,12);bitmap.writeUInt16LE(32,14);bitmap.writeUInt32LE(bitmap.length-40,20);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
   const src=(y*size+x)*4,dst=40+((size-1-y)*size+x)*4;
   bitmap[dst]=pixels[src+2];bitmap[dst+1]=pixels[src+1];bitmap[dst+2]=pixels[src];bitmap[dst+3]=pixels[src+3];
   if(pixels[src+3]<128)bitmap[40+size*size*4+(size-1-y)*stride+(x>>3)]|=128>>(x%8);
  }
  const at=6+index*16;head[at]=size;head[at+1]=size;head.writeUInt16LE(1,at+4);head.writeUInt16LE(32,at+6);head.writeUInt32LE(bitmap.length,at+8);head.writeUInt32LE(offset,at+12);offset+=bitmap.length;payload.push(bitmap);
 });return Buffer.concat([head,...payload]);
}
async function buildIcons(){
 fs.mkdirSync(out,{recursive:true});
 const webp=path.join(root,'brand-source/icon-master.webp'),master=fs.existsSync(webp)?webp:path.join(root,'brand-source/icon-master.png');
 if(process.platform!=='win32')throw Error('Icon export uses the Windows image codec. Existing exported icons can be used on any platform.');
 const frames=JSON.parse(execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File',path.join(__dirname,'export-icons.ps1'),'-Master',master,'-Output',out],{cwd:root,encoding:'utf8',windowsHide:true,timeout:60000,maxBuffer:1024*1024}));
 fs.copyFileSync(path.join(out,'icon-180.png'),path.join(out,'apple-touch-icon.png'));
 fs.writeFileSync(path.join(out,'favicon.ico'),ico(frames));fs.copyFileSync(path.join(out,'favicon.ico'),path.join(root,'favicon.ico'));
 const png128=fs.readFileSync(path.join(out,'icon-128.png')).toString('base64');
 fs.writeFileSync(path.join(out,'favicon.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,${png128}"/></svg>`);
 console.log('Exported owner-supplied icon at 16/32/48/64/128/180/192/512 px, without launching a browser.');
}

module.exports={buildIcons};
if(require.main===module)buildIcons().catch(e=>{console.error(e);process.exitCode=1;});
