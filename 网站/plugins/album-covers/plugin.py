"""Project plugin: watch the album link pool and keep verified covers locally.

No browser automation, private account, token, audio, third-party proxy or telemetry.
"""
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from PIL import Image
import argparse, hashlib, json, sys, time

ROOT=Path(__file__).resolve().parents[2]
sys.path.insert(0,str(ROOT/'tools'))
import music_pool

def config():
 data=json.loads((ROOT/'album-cover-config.json').read_text('utf-8'))
 directory=(ROOT/data.get('outputDirectory','assets/music/covers')).resolve()
 if not directory.is_relative_to((ROOT/'assets').resolve()):raise ValueError('Cover directory must stay inside site assets.')
 return {'directory':directory,'workers':max(1,min(4,int(data.get('workers',2)))),
         'timeout':max(1,min(20,float(data.get('timeoutSeconds',6)))),
         'maxBytes':max(65536,min(16777216,int(data.get('maxDownloadBytes',8388608)))),
         'poll':max(.5,min(10,float(data.get('pollSeconds',1)))),
         'retry':max(30,min(3600,float(data.get('retrySeconds',300))))}

def local_file(value):
 if not isinstance(value,str) or not value.startswith('assets/') or '\\' in value or '?' in value or '#' in value:return None
 path=(ROOT/value).resolve()
 if path.suffix.lower() not in {'.png','.jpg','.jpeg','.webp','.avif'}:return None
 return path if path.is_relative_to((ROOT/'assets').resolve()) and path.is_file() and path.stat().st_size>0 else None

class OfficialRedirects(HTTPRedirectHandler):
 def redirect_request(self,request,fp,code,msg,headers,newurl):
  if not music_pool.apple_artwork(newurl):raise ValueError('Cover redirected outside the official artwork CDN.')
  return super().redirect_request(request,fp,code,msg,headers,newurl)

def download(url,cfg):
 if not music_pool.apple_artwork(url):raise ValueError('Only official HTTPS Apple artwork URLs can be downloaded.')
 request=Request(url,headers={'User-Agent':'AveryWebsiteCoverPlugin/1.0','Accept':'image/*'})
 with build_opener(OfficialRedirects()).open(request,timeout=cfg['timeout']) as response:
  if not music_pool.apple_artwork(response.url):raise ValueError('Unexpected artwork response URL.')
  if not response.headers.get('Content-Type','').split(';')[0].startswith('image/'):raise ValueError('Artwork response is not an image.')
  size=response.headers.get('Content-Length')
  if size and int(size)>cfg['maxBytes']:raise ValueError('Artwork exceeds the download size limit.')
  data=response.read(cfg['maxBytes']+1)
 if len(data)>cfg['maxBytes']:raise ValueError('Artwork exceeds the download size limit.')
 with Image.open(BytesIO(data)) as image:
  if min(image.size)<16 or image.width*image.height>16000000:raise ValueError('Unexpected cover dimensions.')
  extension={'JPEG':'.jpg','PNG':'.png','WEBP':'.webp','AVIF':'.avif'}.get(image.format)
  if not extension:raise ValueError('Unsupported cover image format.')
  image.verify()
 return data,extension

def atomic(path,data):
 path.parent.mkdir(parents=True,exist_ok=True)
 temporary=path.with_name(path.name+'.tmp');temporary.write_bytes(data);temporary.replace(path)

def process(entry,old,cfg,refresh=False):
 url=entry['url'];record=dict(old) if isinstance(old,dict) else {}
 if '/album/' not in url:return {'url':url,'status':'skipped','reason':'Only album links are handled.'},None
 manual=local_file(entry.get('artwork'))
 if manual:return {'url':url,'status':'manual','file':manual.relative_to(ROOT).as_posix()},None
 existing=local_file(record.get('artwork'))
 if existing and not refresh:return {'url':url,'status':'cached','file':existing.relative_to(ROOT).as_posix()},None
 try:
  remote=entry.get('artwork') if music_pool.apple_artwork(entry.get('artwork','')) else record.get('remoteArtwork') or record.get('artwork')
  if not music_pool.apple_artwork(remote or ''):
   _,resolved,error=music_pool.public_metadata(entry)
   if not resolved:raise ValueError(error or 'No artwork found for this album ID.')
   record.update(resolved);remote=record['artwork']
  data,extension=download(remote,cfg)
  album_id=url.rstrip('/').split('/')[-1];digest=hashlib.sha256(data).hexdigest()
  target=cfg['directory']/(album_id+'-'+digest[:12]+extension)
  if not target.exists():atomic(target,data)
  record.update({'artwork':target.relative_to(ROOT).as_posix(),'remoteArtwork':remote,'coverBytes':len(data),'coverSha256':digest,'source':record.get('source') or url})
  return {'url':url,'status':'downloaded','file':record['artwork'],'bytes':len(data)},record
 except Exception as error:
  return {'url':url,'status':'failed','reason':type(error).__name__+': '+str(error)[:240]},None

def sync(refresh=False):
 cfg=config();pool=music_pool.read_pool()
 try:metadata=json.loads(music_pool.METADATA.read_text('utf-8'))
 except (OSError,ValueError):metadata={}
 if not isinstance(metadata,dict):metadata={}
 cfg['directory'].mkdir(parents=True,exist_ok=True)
 updates={};results=[]
 def job(entry):return process(entry,metadata.get(entry['url']),cfg,refresh)
 with ThreadPoolExecutor(max_workers=cfg['workers']) as executor:
  for result,record in executor.map(job,pool):
   results.append(result)
   if record:updates[result['url']]=record
   print(json.dumps(result,ensure_ascii=False),flush=True)
 # Merge against the latest file to avoid losing unrelated owner edits during a download.
 if updates:
  try:latest=json.loads(music_pool.METADATA.read_text('utf-8'))
  except (OSError,ValueError):latest={}
  if not isinstance(latest,dict):latest={}
  for url,record in updates.items():latest[url]={**latest.get(url,{}),**record}
  atomic(music_pool.METADATA,(json.dumps(latest,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
 music_pool.generate()
 summary={name:sum(r['status']==name for r in results) for name in ['downloaded','cached','manual','failed','skipped']}
 report={'summary':summary,'results':results}
 state=ROOT.parent/'design-lab/album-cover-plugin-results.json';atomic(state,(json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode('utf-8'))
 return report

def signature():
 return tuple(hashlib.sha256((ROOT/name).read_bytes()).hexdigest() for name in ['music-pool.txt','album-cover-config.json'])

def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--watch',action='store_true');parser.add_argument('--refresh',action='store_true');parser.add_argument('--check',action='store_true',help='Read config and cache status only; no network.');args=parser.parse_args()
 if args.check:
  cfg=config();pool=music_pool.read_pool();metadata=json.loads(music_pool.METADATA.read_text('utf-8'))
  print(json.dumps({'albums':sum('/album/' in p['url'] for p in pool),'localCovers':sum(bool(local_file(metadata.get(p['url'],{}).get('artwork'))) for p in pool),'output':str(cfg['directory'])},ensure_ascii=False));return 0
 previous=None;retry=0;report=None
 while True:
  current=signature()
  if current!=previous or time.monotonic()>=retry:
   report=sync(args.refresh);previous=current;retry=time.monotonic()+config()['retry'] if report['summary']['failed'] else float('inf')
   print(json.dumps({'summary':report['summary']},ensure_ascii=False),flush=True)
  if not args.watch:return 1 if report['summary']['failed'] else 0
  time.sleep(config()['poll'])

if __name__=='__main__':
 try:raise SystemExit(main())
 except KeyboardInterrupt:print('Album cover watcher stopped.')
