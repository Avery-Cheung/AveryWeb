"""Exercise the real save handler in an isolated directory, including optional fields."""
from pathlib import Path
from io import BytesIO
import copy, importlib.util, json, tempfile

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('portfolio_editor',ROOT/'editor-server.py')
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
results=[]
with tempfile.TemporaryDirectory(prefix='avery-editor-') as folder:
 temporary=Path(folder).resolve();assert temporary.is_relative_to(Path(tempfile.gettempdir()).resolve());module.ROOT=temporary
 def save(data,origin='http://127.0.0.1:8765'):
  raw=json.dumps(data).encode('utf-8');handler=module.Editor.__new__(module.Editor);handler.path='/save';handler.headers={'Origin':origin,'Content-Length':str(len(raw))};handler.rfile=BytesIO(raw);handler.wfile=BytesIO();codes=[];handler.send_response=lambda code:codes.append(code);handler.end_headers=lambda:None;handler.send_error=lambda code,*args:codes.append(code);handler.do_POST();return codes[0]
 def check(name,condition):
  results.append({'name':name,'pass':bool(condition)})
  if not condition:raise AssertionError(name)
 base={'heroName':'Avery test','heroIntro':'Intro','heroDescription':'Description','aboutIntro':'About','columns':1,'width':'normal','projects':{},'elements':{},'canvas':{}}
 check('legacy configuration saves',save(base)==200)
 data=copy.deepcopy(base);data['profile']={'email':'audit@example.com','githubUser':'avery-cheung','educationTitle':'CS','educationInstitution':'CUHK-Shenzhen','experienceTitle':'Game development','experienceSummary':'Tools','selectedProjects':['formlab','abyss']};data['projects']={'formlab':{'role':'Product','action':'Design','result':'Editable posters','boundary':'AI-assisted','playURL':'https://example.com/play','researchSummary':'Research'}};data['elements']={'heroIntro':{'fontSize':16}}
 check('new profile and project fields save',save(data)==200)
 saved=(temporary/'site-config.js').read_text('utf-8');parsed=json.loads(saved.removeprefix('window.SITE_CONFIG = ').strip().removesuffix(';'))
 check('saved content roundtrips exactly',parsed==data)
 check('editable styles are written','font-size: 16px' in (temporary/'editable.css').read_text('utf-8'))
 bad=copy.deepcopy(data);bad['profile']['email']='mail@example.com\nBcc:other@example.com';check('invalid email rejected',save(bad)==400)
 bad=copy.deepcopy(data);bad['profile']['selectedProjects']=[];check('empty selection rejected',save(bad)==400)
 bad=copy.deepcopy(data);bad['profile']['selectedProjects']=['formlab','formlab'];check('duplicate selection rejected',save(bad)==400)
 for url in ['javascript:alert(1)','https://','https://user:pass@example.com','http://example.com']:
  bad=copy.deepcopy(data);bad['projects']['formlab']['playURL']=url;check('unsafe play URL rejected: '+url,save(bad)==400)
 check('unrelated origin rejected',save(data,'https://example.com')==403)
 check('rejections preserve saved config',(temporary/'site-config.js').read_text('utf-8')==saved)
output={'passed':len(results),'results':results}
(ROOT.parent/'design-lab').mkdir(exist_ok=True)
(ROOT.parent/'design-lab/editor-completion-save.json').write_text(json.dumps(output,ensure_ascii=False,indent=2),'utf-8')
print(json.dumps(output,ensure_ascii=False))
