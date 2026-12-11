"""Verify dynamically selected local covers are included without changing the owner's pool."""
from pathlib import Path
import json, shutil, subprocess, sys, tempfile

ROOT=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory(prefix='avery-music-release-') as directory:
 base=Path(directory).resolve()
 assert base.is_relative_to(Path(tempfile.gettempdir()).resolve()) and base.name.startswith('avery-music-release-')
 site=base/'site';shutil.copytree(ROOT,site,ignore=shutil.ignore_patterns('__pycache__','node_modules'))
 covers=site/'assets/music/covers';covers.mkdir(parents=True,exist_ok=True)
 for name in ['我的 封面.png','metadata-only.png']:shutil.copyfile(site/'assets/brand/apple-touch-icon.png',covers/name)
 one='https://music.apple.com/cn/album/test/1';two='https://music.apple.com/cn/playlist/test/pl.u-test'
 (site/'music-pool.txt').write_text(one+' | Test | assets/music/covers/我的 封面.png\n'+two+'\n','utf-8')
 (site/'assets/personal/music-metadata.json').write_text(json.dumps({two:{'artwork':'assets/music/covers/metadata-only.png'}}),'utf-8')
 completed=subprocess.run([sys.executable,str(site/'tools/build-release.py')],capture_output=True,text=True,encoding='utf-8',timeout=45)
 assert completed.returncode==0,completed.stderr
 latest=json.loads((base/'design-lab/release-latest.json').read_text('utf-8'));release=Path(latest['directory'])
 for name in ['music-pool.txt','assets/music/covers/我的 封面.png','assets/music/covers/metadata-only.png','assets/personal/music-metadata.json','assets/personal/music-daily.js']:
  assert (release/name).is_file(),name
 assert not (release/'tests').exists()
 assert not (release/'sunny.html').exists()
print('PASS: TXT, both dynamically referenced covers and music runtime included; tests and SUNNY excluded.')
