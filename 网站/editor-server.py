from http.server import SimpleHTTPRequestHandler, HTTPServer
from pathlib import Path
import json, webbrowser, re
ROOT=Path(__file__).resolve().parent
SELECTORS={'heroName':'.cover-title','heroIntro':'.hero-subtitle','heroDescription':'.cover-bottom p','footerHeading':'.right .widget:first-child h3','footerDescription':'.right .widget:first-child .widget-body > p','footerStatus':'.right .status-line','homeNav':'nav a[data-view="home"]','worksNav':'nav a[data-view="works"]','notesNav':'nav a[data-view="notes"]','aboutNav':'nav a[data-view="about"]','exploreButton':'.cover .sticker','allFilter':'[data-filter="all"]','noteFilter':'[data-filter="note"]','workFilter':'[data-filter="work"]','featuredLink':'.featured-case > a','aboutHeading':'#about > h2'}
class Editor(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(ROOT),**kwargs)
 def do_POST(self):
  if self.path!='/save' or self.headers.get('Origin')!='http://127.0.0.1:8765': self.send_error(403); return
  try:
   size=int(self.headers.get('Content-Length','0'))
   if size<1 or size>200000: raise ValueError()
   data=json.loads(self.rfile.read(size))
   if not isinstance(data,dict) or data.get('columns') not in (1,2,3) or data.get('width') not in ('narrow','normal','wide') or not isinstance(data.get('projects'),dict): raise ValueError()
   for k in ('heroName','heroIntro','heroDescription','aboutIntro'):
    if not isinstance(data.get(k),str) or len(data[k])>5000: raise ValueError()
   for k,v in data['projects'].items():
    if not isinstance(k,str) or not isinstance(v,dict): raise ValueError()
    for f in ('title','subtitle','description','url'):
     if not isinstance(v.get(f,''),str) or len(v.get(f,''))>5000: raise ValueError()
    url=v.get('url','')
    if url and (not url.startswith('https://') or '@' in url.split('/')[2]): raise ValueError()
   elements=data.get('elements',{})
   if not isinstance(elements,dict) or any(k not in SELECTORS or not isinstance(v,dict) for k,v in elements.items()): raise ValueError()
   rules=[]
   for key,value in elements.items():
    if any(k not in ('text','fontSize','padding') for k in value): raise ValueError()
    if 'text' in value and (not isinstance(value['text'],str) or len(value['text'])>1000): raise ValueError()
    declarations=[]
    if 'fontSize' in value:
     if type(value['fontSize']) is not int or not 10<=value['fontSize']<=56: raise ValueError()
     declarations.append('font-size: '+str(value['fontSize'])+'px !important')
    if 'padding' in value:
     if type(value['padding']) is not int or not 0<=value['padding']<=48: raise ValueError()
     declarations.append('padding-inline: '+str(value['padding'])+'px !important')
    if declarations: rules.append(SELECTORS[key]+' {'+'; '.join(declarations)+'}')
   canvas=data.get('canvas',{})
   if not isinstance(canvas,dict) or len(canvas)>500: raise ValueError()
   for selector,value in canvas.items():
    if not isinstance(selector,str) or len(selector)>1000 or not re.fullmatch(r'body(?: > [a-z][a-z0-9-]*:nth-of-type\([1-9][0-9]*\))+',selector) or not isinstance(value,dict): raise ValueError()
    if any(k not in ('text','x','y','width','height') for k in value): raise ValueError()
    if 'text' in value and (not isinstance(value['text'],str) or len(value['text'])>5000): raise ValueError()
    for key in ('x','y','width','height'):
     if key in value and (type(value[key]) is not int or not (-2000<=value[key]<=2000) or key in ('width','height') and value[key]<24): raise ValueError()
    declarations=[]
    if 'x' in value or 'y' in value: declarations.append('translate: '+str(value.get('x',0))+'px '+str(value.get('y',0))+'px !important')
    if 'width' in value: declarations.extend(['width: '+str(value['width'])+'px !important','max-width: 100% !important'])
    if 'height' in value: declarations.append('height: '+str(value['height'])+'px !important')
    if declarations: rules.append(selector+' {'+'; '.join(declarations)+'}')
   css=ROOT/'editable.tmp'; css.write_text('\n'.join(rules)+'\n',encoding='utf-8'); css.replace(ROOT/'editable.css')
   tmp=ROOT/'site-config.tmp'; tmp.write_text('window.SITE_CONFIG = '+json.dumps(data,ensure_ascii=False,indent=2)+';\n',encoding='utf-8'); tmp.replace(ROOT/'site-config.js')
   self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
  except (ValueError,TypeError,KeyError): self.send_error(400,'Invalid data')
 def end_headers(self):
  self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); super().end_headers()
if __name__=='__main__':
 server=HTTPServer(('127.0.0.1',8765),Editor); print('编辑器 http://127.0.0.1:8765/editor.html',flush=True); webbrowser.open('http://127.0.0.1:8765/editor.html'); server.serve_forever()
