"""Create a self-contained, reviewable static release. Never pushes or deploys."""
from pathlib import Path
from urllib.parse import urlsplit, unquote
from collections import deque
from datetime import datetime
import hashlib, json, re, shutil, zipfile
from bs4 import BeautifulSoup
from music_pool import generate as generate_music_pool, read_pool
generate_music_pool()

ROOT=Path(__file__).resolve().parents[1]
RELEASES=ROOT.parent/'design-lab'/'releases'
RELEASES.mkdir(parents=True,exist_ok=True)
stamp=datetime.now().strftime('%Y%m%d')
existing=[int(m.group(1)) for folder in RELEASES.iterdir() if folder.is_dir() and (m:=re.fullmatch(r'review-'+stamp+r'-(\d+)',folder.name))]
number=max(existing,default=0)+1
OUT=RELEASES/f'review-{stamp}-{number:02d}'
queue=deque(['index.html','formlab.html','plug.html','sketchbook.html','CNAME','robots.txt','sitemap.xml','music-pool.txt'])
seen=set()
def enqueue(value,base):
 value=value.strip()
 if not value or value.startswith(('data:','mailto:','#','javascript:')):return
 parsed=urlsplit(value)
 if parsed.scheme or parsed.netloc:
  if parsed.hostname!='averycheung.me':return
  relative=unquote(parsed.path).lstrip('/') or 'index.html'
 else:relative=unquote(parsed.path)
 if not relative:return
 path=(ROOT/relative if value.startswith('/') or parsed.netloc else base/relative).resolve()
 if not path.is_relative_to(ROOT.resolve()):raise ValueError('Reference outside site: '+value)
 if path.is_dir():path=path/'index.html'
 if path==ROOT/'sunny.html':raise ValueError('SUNNY is archived and excluded from publication')
 if not path.exists():raise FileNotFoundError(f'{base}: {value}')
 queue.append(path.relative_to(ROOT).as_posix())
# These resources are selected dynamically from editable text/JSON, not HTML attributes.
metadata=json.loads((ROOT/'assets/personal/music-metadata.json').read_text('utf-8'))
music_items=read_pool()+[v for v in metadata.values() if isinstance(v,dict)]
for item in music_items:
 artwork=item.get('artwork','')
 if isinstance(artwork,str) and re.fullmatch(r'assets/(?!.*(?:\.\.|[\\?#\x00-\x1f]))[^\r\n]+\.(?:png|jpe?g|webp|avif|gif)',artwork,re.I):enqueue(artwork,ROOT)
while queue:
 name=queue.popleft()
 if name in seen:continue
 source=ROOT/name
 if not source.is_file():raise FileNotFoundError(name)
 seen.add(name)
 if source.suffix.lower() not in {'.html','.css','.js'}:continue
 text=source.read_text('utf-8');base=source.parent
 if source.suffix=='.html':
  soup=BeautifulSoup(text,'html.parser')
  for node in soup.select('[src],[href],[srcset]'):
   for attr in ['src','href']:
    if node.has_attr(attr):enqueue(node[attr],base)
   if node.has_attr('srcset'):
    for item in node['srcset'].split(','):enqueue(item.strip().split()[0],base)
  for node in soup.select('meta[property="og:image"],meta[name="twitter:image"]'):enqueue(node['content'],base)
 elif source.suffix=='.css':
  for value in re.findall(r'url\([\s\'\"]*([^\)\'\"]+)',text):enqueue(value,base)
 else:
  # Runtime image maps and sticker manifests contain explicit assets/ URLs.
  for value in re.findall(r'[\'\"](assets/[^\'\"\r\n]+)[\'\"]',text):
   if value.endswith('/') or any(c in value for c in ['<','>','+']) or (ROOT/unquote(urlsplit(value).path)).is_dir():continue
   if re.search(r'\s\d+w(?:,|$)',value):
    for item in value.split(','):enqueue(item.strip().split()[0],ROOT)
   else:enqueue(value,ROOT)
for name in seen:
 if name.startswith(('tools/','tests/')) or Path(name).name in {'editor.html','editor.js','editor-server.py','README.md'}:raise ValueError('Nonpublic file included: '+name)
OUT.mkdir()
for name in seen:
 target=OUT/name;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(ROOT/name,target)
files={name:{'bytes':(OUT/name).stat().st_size,'sha256':hashlib.sha256((OUT/name).read_bytes()).hexdigest()} for name in sorted(seen)}
receipt={'source':'网站/','directory':str(OUT),'entry':'index.html','intendedURL':'https://averycheung.me/','deployed':False,'files':files}
receipt_path=RELEASES/(OUT.name+'.json');receipt_path.write_text(json.dumps(receipt,ensure_ascii=False,indent=2),'utf-8')
archive=RELEASES/(OUT.name+'.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as bundle:
 for name in sorted(seen):bundle.write(OUT/name,name)
latest=ROOT.parent/'design-lab'/'release-latest.json';latest.write_text(json.dumps({'directory':str(OUT),'archive':str(archive),'receipt':str(receipt_path)},ensure_ascii=False,indent=2),'utf-8')
print(json.dumps({'directory':str(OUT),'fileCount':len(files),'bytes':sum(v['bytes'] for v in files.values()),'archive':str(archive)},ensure_ascii=False))
