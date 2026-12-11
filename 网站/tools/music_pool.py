"""Read the editable link list; generate file-preview fallback and optional public metadata.

The live web page reads music-pool.txt directly. No account credentials are used.
"""
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit
from urllib.request import Request, urlopen
from concurrent.futures import ThreadPoolExecutor
import argparse, json, re
from bs4 import BeautifulSoup

ROOT=Path(__file__).resolve().parents[1]
METADATA=ROOT/'assets/personal/music-metadata.json'

def canonical(value):
 try:
  u=urlsplit(value)
  if u.scheme!='https' or u.hostname!='music.apple.com' or u.username or u.password or u.port not in (None,443):return None
  if not re.fullmatch(r'/(?:[a-z]{2}/)?(?:playlist/(?:[^/]+/)?pl\.[a-z0-9.-]+|album/(?:[^/]+/)?\d+)/?',u.path,re.I):return None
  return urlunsplit(('https','music.apple.com',u.path.rstrip('/'),'',''))
 except ValueError:return None

def read_pool():
 result={}
 for line in (ROOT/'music-pool.txt').read_text('utf-8-sig').splitlines():
  if not line.strip() or line.lstrip().startswith('#'):continue
  parts=[s.strip() for s in line.split('|')];url=canonical(parts[0])
  if not url or url in result:continue
  result[url]={'url':url,'title':parts[1][:160] if len(parts)>1 else '','artwork':parts[2] if len(parts)>2 else ''}
  if len(result)>=500:break
 return [result[k] for k in sorted(result)]

def apple_artwork(value):
 try:
  u=urlsplit(value)
  return bool(u.scheme=='https' and not u.username and not u.password and u.port in (None,443) and u.hostname and (u.hostname=='mzstatic.com' or u.hostname.endswith('.mzstatic.com')))
 except ValueError:return False

def public_metadata(entry):
 url=entry['url'];errors=[]
 # Album ID lookup is exact. No search-by-name matching or credentials are used.
 if '/album/' in url:
  parts=urlsplit(url).path.strip('/').split('/');album_id=parts[-1];country=parts[0] if len(parts[0])==2 else 'us'
  try:
   request=Request('https://itunes.apple.com/lookup?id='+album_id+'&country='+country+'&entity=album',headers={'User-Agent':'AveryWebsiteMetadata/1.0'})
   with urlopen(request,timeout=5) as response:data=json.loads(response.read(1024*1024))
   for album in data.get('results',[]):
    if str(album.get('collectionId'))==album_id and album.get('collectionName') and apple_artwork(album.get('artworkUrl100','')):
     return url,{'title':album['collectionName'][:160],'artist':str(album.get('artistName',''))[:160],'artwork':album['artworkUrl100'],'source':url},None
  except Exception as error:errors.append(type(error).__name__)
 try:
  request=Request(url,headers={'User-Agent':'Mozilla/5.0','Accept-Language':'zh-CN,zh;q=0.9,en;q=0.7'})
  with urlopen(request,timeout=6) as response:
   if urlsplit(response.url).hostname!='music.apple.com':raise ValueError('Unexpected redirect')
   html=response.read(2*1024*1024).decode('utf-8',errors='replace')
  soup=BeautifulSoup(html,'html.parser');title=soup.select_one('meta[property="og:title"]');art=soup.select_one('meta[property="og:image"]')
  if not title or not title.get('content') or not art or not apple_artwork(art.get('content','')):raise ValueError('Usable public title/artwork unavailable')
  return url,{'title':title['content'][:160],'artwork':art['content'],'source':url},None
 except Exception as error:
  return url,None,'; '.join(errors+[type(error).__name__+': '+str(error)[:160]])

def write_if_changed(path,value):
 path.parent.mkdir(parents=True,exist_ok=True)
 if not path.exists() or path.read_text('utf-8')!=value:path.write_text(value,'utf-8')

def generate(refresh=False):
 pool=read_pool()
 try:old=json.loads(METADATA.read_text('utf-8'))
 except (OSError,ValueError):old={}
 metadata={p['url']:old[p['url']] for p in pool if isinstance(old,dict) and isinstance(old.get(p['url']),dict)}
 failures=[]
 if refresh:
  with ThreadPoolExecutor(max_workers=2) as executor:
   for url,data,error in executor.map(public_metadata,pool):
    if data:metadata[url]=data
    if error:failures.append({'url':url,'reason':error})
 fallback=[]
 for p in pool:
  data=metadata.get(p['url'],{})
  fallback.append({**p,'title':p['title'] or data.get('title',''),'artwork':p['artwork'] or data.get('artwork',''),'artist':data.get('artist','')})
 write_if_changed(ROOT/'assets/personal/music-playlists.js','// Generated from music-pool.txt. Edit the TXT, not this file.\nwindow.LAB_MUSIC='+json.dumps({'playlists':fallback},ensure_ascii=False,indent=2)+';\n')
 write_if_changed(METADATA,json.dumps(metadata,ensure_ascii=False,indent=2)+'\n')
 return {'pool':len(pool),'metadata':len(metadata),'failures':failures}

if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--refresh-metadata',action='store_true');args=parser.parse_args()
 print(json.dumps(generate(args.refresh_metadata),ensure_ascii=False))
