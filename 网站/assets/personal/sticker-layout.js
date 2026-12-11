/* Geometry-only module: seeded shelf packing with a spatial collision index. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.AveryStickerLayout=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function hash(value){let h=2166136261;for(const c of String(value)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
  function random(seed){let a=hash(seed);return()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
  const intersection=(a,b)=>Math.max(0,Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x))*Math.max(0,Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y));
  function spatialIndex(cell){const buckets=new Map();const keys=box=>{const result=[];for(let y=Math.floor(box.y/cell);y<=Math.floor((box.y+box.height)/cell);y++)for(let x=Math.floor(box.x/cell);x<=Math.floor((box.x+box.width)/cell);x++)result.push(x+':'+y);return result;};return{insert(item){for(const key of keys(item.box)){if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(item);}},query(box){const found=new Set();for(const key of keys(box))for(const item of buckets.get(key)||[])found.add(item);return [...found];}};}
  function layout(images,width,options={}){
    width=Math.max(1,Number(width)||1);
    const settings={seed:String(options.seed??'avery-stickers-01'),maxSize:clamp(Number(options.maxSize)||132,32,240),maxRotation:clamp(Number(options.maxRotation)||0,0,15),maxOverlapRatio:clamp(Number(options.maxOverlapRatio)||0,0,.3),maxTotalOcclusion:clamp(Number(options.maxTotalOcclusion)||0,0,.35),overlapChance:clamp(Number(options.overlapChance)||0,0,1),gap:clamp(Number(options.gap)||0,0,32),padding:clamp(Number(options.padding)||0,0,32),mobileScale:clamp(Number(options.mobileScale)||.72,.4,1)};
    const padding=Math.min(settings.padding,width/8),gap=settings.gap,available=Math.max(1,width-padding*2);
    const size=Math.min(settings.maxSize*(width<600?settings.mobileScale:1),available);
    const ordered=images.filter(i=>i.width>0&&i.height>0).map(i=>({image:i,rank:hash(settings.seed+':order:'+i.id)})).sort((a,b)=>a.rank-b.rank||String(a.image.id).localeCompare(String(b.image.id)));
    const index=spatialIndex(Math.max(40,size*1.5)),items=[];let cursor=padding,rowTop=padding,rowBottom=padding,row=0,last=null;
    for(const {image} of ordered){
      const rng=random(settings.seed+':'+image.id),bounds=image.bounds||[0,0,image.width,image.height];
      const sourceW=Math.max(1,bounds[2]-bounds[0]),sourceH=Math.max(1,bounds[3]-bounds[1]);
      const extent=size*(.66+rng()*.34),angle=(rng()*2-1)*settings.maxRotation,radians=angle*Math.PI/180;
      let scale=Math.min(extent/sourceW,extent/sourceH),w=sourceW*scale,h=sourceH*scale;
      let bw=Math.abs(w*Math.cos(radians))+Math.abs(h*Math.sin(radians)),bh=Math.abs(w*Math.sin(radians))+Math.abs(h*Math.cos(radians));
      const ratio=Math.min(1,available/bw,extent/Math.max(bw,bh));
      w*=ratio;h*=ratio;scale*=ratio;bw*=ratio;bh*=ratio;
      const allowOverlap=rng()<settings.overlapChance&&settings.maxOverlapRatio>0;
      const requested=allowOverlap&&last?Math.min(last.box.width,bw)*settings.maxOverlapRatio*(.4+rng()*.4):0;
      let originX=cursor-(requested?gap+requested:0);
      if(originX+bw>width-padding+.001){row++;rowTop=rowBottom+gap;cursor=padding+rng()*Math.min(12,available-bw);originX=cursor;last=null;}
      const proposedY=Math.max(padding,rowTop+(rng()-.3)*Math.min(18,size*.16));
      let chosen=null;
      function candidate(x,y){
        const box={x,y,width:bw,height:bh};if(x<padding-.001||x+bw>width-padding+.001||y<padding-.001)return null;
        const neighbors=index.query(box),hits=[];let covered=0;
        for(const neighbor of neighbors){const area=intersection(box,neighbor.box);if(area<=.0001)continue;
          if(!allowOverlap||area/Math.min(bw*bh,neighbor.box.width*neighbor.box.height)>settings.maxOverlapRatio+.000001)return null;
          if((neighbor.covered+area)/(neighbor.box.width*neighbor.box.height)>settings.maxTotalOcclusion+.000001)return null;
          covered+=area;hits.push([neighbor,area]);
        }
        if(covered/(bw*bh)>settings.maxTotalOcclusion+.000001)return null;
        return {box,covered,hits};
      }
      const attempts=[[originX,proposedY],[originX,rowTop],[cursor,proposedY],[cursor,rowTop],[cursor+gap,proposedY]];
      for(const [x,y] of attempts){chosen=candidate(x,y);if(chosen)break;}
      if(!chosen){row++;rowTop=rowBottom+gap;cursor=padding;chosen=candidate(cursor,rowTop);}
      // A completely new shelf below every prior item is always collision-free.
      if(!chosen)throw new Error('Cannot fit sticker inside the available width.');
      for(const [neighbor,area] of chosen.hits)neighbor.covered+=area;
      const item={id:image.id,image,angle,width:w,height:h,scale,bounds,box:chosen.box,covered:chosen.covered,row};
      items.push(item);index.insert(item);cursor=item.box.x+bw+gap;rowBottom=Math.max(rowBottom,item.box.y+bh);last=item;
    }
    if(items.length&&options.align==='center'){
      const left=Math.min(...items.map(i=>i.box.x)),right=Math.max(...items.map(i=>i.box.x+i.box.width));
      const offset=(width-(right-left))/2-left;
      for(const item of items)item.box.x+=offset;
    }
    return{width,height:items.length?Math.ceil(rowBottom+padding):0,items,settings};
  }
  return Object.freeze({layout,intersection});
});
