/* Export generated icon artwork to standard browser sizes; no page screenshot scaling. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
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
async function buildIcons(browser){
 fs.mkdirSync(out,{recursive:true});const page=await browser.newPage();
 try{
  const data=await page.evaluate(async source=>{
   const image=new Image();image.src=source;await image.decode();
   const probe=document.createElement('canvas');probe.width=image.naturalWidth;probe.height=image.naturalHeight;const ctx=probe.getContext('2d');ctx.drawImage(image,0,0);const rgba=ctx.getImageData(0,0,probe.width,probe.height).data;
   let left=probe.width,top=probe.height,right=0,bottom=0;
   for(let y=0;y<probe.height;y++)for(let x=0;x<probe.width;x++)if(rgba[(y*probe.width+x)*4+3]>8){left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);}
   const w=right-left,h=bottom-top;if(w<1||h<1)throw Error('Icon artwork is empty');
   return [16,32,48,64,128,180,192,512].map(size=>{
    const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const target=canvas.getContext('2d');target.imageSmoothingEnabled=true;target.imageSmoothingQuality='high';
    const scale=size*.9/Math.max(w,h),dw=w*scale,dh=h*scale;target.drawImage(image,left,top,w,h,(size-dw)/2,(size-dh)/2,dw,dh);
    return {size,png:canvas.toDataURL('image/png').split(',')[1],pixels:size<=48?Array.from(target.getImageData(0,0,size,size).data):null};
   });
  },'data:image/png;base64,'+fs.readFileSync(path.join(root,'brand-source/icon-master.png')).toString('base64'));
  for(const item of data)fs.writeFileSync(path.join(out,`icon-${item.size}.png`),Buffer.from(item.png,'base64'));
  fs.copyFileSync(path.join(out,'icon-180.png'),path.join(out,'apple-touch-icon.png'));
  fs.writeFileSync(path.join(out,'favicon.ico'),ico(data.filter(item=>item.size<=48)));
  fs.copyFileSync(path.join(out,'favicon.ico'),path.join(root,'favicon.ico'));
  const png128=fs.readFileSync(path.join(out,'icon-128.png')).toString('base64');
  fs.writeFileSync(path.join(out,'favicon.svg'),`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,${png128}"/></svg>`);
  console.log('Exported transparent icons: 16 / 32 / 48 / 64 / 128 / 180 / 192 / 512 px; ICO 16+32+48.');
 }finally{await page.close();}
}
module.exports={buildIcons};
if(require.main===module){const {pw,launchOptions}=require('./browser-runtime.cjs');(async()=>{const browser=await pw.chromium.launch(launchOptions('chromium'));try{await buildIcons(browser);}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});}
