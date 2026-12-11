"""Index a project-owned image folder. Generated JS also works with file:// pages."""
from pathlib import Path
from urllib.parse import quote
import argparse, hashlib, json, math, re, time
import xml.etree.ElementTree as ET
from functools import lru_cache
from PIL import Image,ImageOps,UnidentifiedImageError

ROOT=Path(__file__).resolve().parents[1]
PROJECT=ROOT.parent.resolve()
EXTENSIONS={'.png','.jpg','.jpeg','.gif','.webp','.avif','.bmp','.ico','.svg'}

def inside_project(path):
    resolved=path.resolve()
    if not resolved.is_relative_to(PROJECT):
        raise ValueError('Sticker folder and files must stay inside this project.')
    return resolved

def dimensions(path):
    if path.suffix.lower()=='.svg':
        svg=ET.parse(path).getroot()
        if svg.tag.rsplit('}',1)[-1]!='svg':raise ValueError('Not an SVG root')
        view=[float(x) for x in re.split(r'[ ,]+',svg.get('viewBox','').strip()) if x]
        def number(value):
            match=re.fullmatch(r'([\d.]+)(?:px)?',value or '')
            return float(match[1]) if match else None
        w=number(svg.get('width'));h=number(svg.get('height'))
        if len(view)==4 and view[2]>0 and view[3]>0:w=w or view[2];h=h or view[3]
        if not w or not h: return None,None,None,1
        return w,h,[0,0,w,h],1
    with Image.open(path) as image:
        w,h=image.size;frames=getattr(image,'n_frames',1);bounds=None
        if image.getexif().get(274,1) in [5,6,7,8]:w,h=h,w
        # Union all ordinary animation frames. For long animations keep the full
        # canvas rather than sampling and accidentally cropping unseen frames.
        if frames>120:return w,h,[0,0,w,h],frames
        for index in range(frames):
            image.seek(index)
            bbox=ImageOps.exif_transpose(image).convert('RGBA').getchannel('A').getbbox()
            if bbox:
                bounds=list(bbox) if bounds is None else [min(bounds[0],bbox[0]),min(bounds[1],bbox[1]),max(bounds[2],bbox[2]),max(bounds[3],bbox[3])]
        return w,h,bounds or [0,0,w,h],frames

def scan(config,root=ROOT):
    directory=inside_project(root/config.get('sourceDirectory','assets/stickers'))
    if not directory.is_dir():raise ValueError('Configured sticker folder does not exist: '+str(directory))
    files=directory.rglob('*') if config.get('recursive',True) else directory.iterdir()
    entries=[];warnings=[];fingerprint=[]
    for path in sorted(files,key=lambda p:p.relative_to(directory).as_posix().casefold()):
        if not path.is_file() or path.suffix.lower() not in EXTENSIONS:continue
        try:inside_project(path)
        except ValueError:
            warnings.append({'file':path.name,'reason':'Symlink target is outside the project.'});continue
        relative=path.relative_to(directory).as_posix();stat=path.stat()
        w=h=bounds=None;frames=1
        try:w,h,bounds,frames=cached_dimensions(str(path.resolve()),stat.st_size,stat.st_mtime_ns)
        except (OSError,EOFError,ValueError,ET.ParseError,UnidentifiedImageError,Image.DecompressionBombError) as error:
            warnings.append({'file':relative,'reason':'Metadata unavailable; browser will validate this image.','type':type(error).__name__})
        if w is not None and (not math.isfinite(w) or not math.isfinite(h) or w<=0 or h<=0):w=h=bounds=None
        url=quote(Path(__import__('os').path.relpath(path,root)).as_posix(),safe='/')
        entries.append({'id':hashlib.sha256(relative.encode('utf8')).hexdigest()[:16],'version':hashlib.sha256(f'{stat.st_size}:{stat.st_mtime_ns}'.encode()).hexdigest()[:12],'name':path.stem,'file':relative,'bytes':stat.st_size,'url':url,'width':w,'height':h,'bounds':bounds,'frames':frames})
        fingerprint.append([relative,stat.st_size,stat.st_mtime_ns])
    digest=hashlib.sha256(json.dumps([config,fingerprint],sort_keys=True).encode()).hexdigest()[:20]
    return {'schemaVersion':1,'fingerprint':digest,'sourceDirectory':config.get('sourceDirectory','assets/stickers'),'settings':config,'images':entries,'warnings':warnings}

@lru_cache(maxsize=2048)
def cached_dimensions(path,size,modified):
    return dimensions(Path(path))

def generate(config_path=None):
    path=Path(config_path) if config_path else ROOT/'sticker-config.json'
    config=json.loads(path.read_text(encoding='utf8'))
    manifest=scan(config)
    output=ROOT/'assets/stickers.generated.json'
    previous=None
    if output.exists():
        try:previous=json.loads(output.read_text(encoding='utf8'))
        except (OSError,ValueError):pass
    if previous==manifest:return manifest,False
    text=json.dumps(manifest,ensure_ascii=False,indent=2)
    # Replace each complete file atomically; never leave half-written JS for a
    # browser that refreshes while the watcher is updating the manifest.
    for target,body in [(output,text),(ROOT/'assets/stickers.generated.js','window.AVERY_STICKERS='+text+';\nwindow.dispatchEvent(new Event("avery:stickers-ready"));\n')]:
        temp=target.with_suffix(target.suffix+'.tmp');temp.write_text(body,encoding='utf8');temp.replace(target)
    return manifest,True

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--watch',action='store_true');parser.add_argument('--config');args=parser.parse_args()
    last_error=None;first=True
    while True:
        try:
            result,changed=generate(args.config)
            if changed or not args.watch or first:print(f'Stickers: {len(result["images"])} images, {len(result["warnings"])} metadata warnings.',flush=True)
            first=False
            last_error=None
        except (OSError,ValueError) as error:
            if not args.watch:raise
            if str(error)!=last_error:print('Sticker scan: '+str(error),flush=True);last_error=str(error)
        if not args.watch:break
        time.sleep(1)

if __name__=='__main__':
    try:main()
    except KeyboardInterrupt:print('Sticker watcher stopped.')
