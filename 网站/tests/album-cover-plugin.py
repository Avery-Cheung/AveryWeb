"""Offline verification of the project's album cover downloader. No network requests."""
from pathlib import Path
from io import BytesIO
from unittest.mock import patch
import importlib.util, json, tempfile

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('album_plugin',ROOT/'plugins/album-covers/plugin.py');plugin=importlib.util.module_from_spec(spec);spec.loader.exec_module(plugin)
payload=(ROOT/'tests/fixtures/runtime-alpha.png').read_bytes();one='https://music.apple.com/cn/album/test/123';two='https://music.apple.com/cn/album/test/456';remote='https://is1-ssl.mzstatic.com/image/test.jpg'
class Response(BytesIO):
 def __init__(self,data):super().__init__(data);self.url=remote;self.headers={'Content-Type':'image/png','Content-Length':str(len(data))}
class Opener:
 def open(self,*args,**kwargs):return Response(payload)

with tempfile.TemporaryDirectory(prefix='avery-cover-plugin-') as directory:
 base=Path(directory).resolve();assert base.is_relative_to(Path(tempfile.gettempdir()).resolve());site=base/'site';site.mkdir();
 plugin.ROOT=site;plugin.music_pool.ROOT=site;plugin.music_pool.METADATA=site/'assets/personal/music-metadata.json'
 plugin.music_pool.METADATA.parent.mkdir(parents=True)
 (site/'album-cover-config.json').write_text(json.dumps({'outputDirectory':'assets/music/covers'}),'utf-8')
 (site/'music-pool.txt').write_text(one+'\n','utf-8');plugin.music_pool.METADATA.write_text(json.dumps({one:{'artwork':remote}}),'utf-8')
 with patch.object(plugin,'build_opener',return_value=Opener()) as opener:
  result=plugin.sync();assert result['summary']['downloaded']==1;assert opener.call_count==1
  data=json.loads(plugin.music_pool.METADATA.read_text('utf-8'));local=site/data[one]['artwork'];assert local.read_bytes()==payload;assert data[one]['remoteArtwork']==remote
  result=plugin.sync();assert result['summary']['cached']==1;assert opener.call_count==1
 old=plugin.music_pool.METADATA.read_bytes();(site/'music-pool.txt').write_text(one+'\n'+two+'\n','utf-8')
 data[two]={'artwork':remote};plugin.music_pool.METADATA.write_text(json.dumps(data),'utf-8')
 with patch.object(plugin,'download',side_effect=TimeoutError('fixture failure')):
  result=plugin.sync();assert result['summary']=={'downloaded':0,'cached':1,'manual':0,'failed':1,'skipped':0}
  saved=json.loads(plugin.music_pool.METADATA.read_text('utf-8'));assert saved[one]['artwork']==data[one]['artwork'];assert saved[two]['artwork']==remote;assert local.read_bytes()==payload
 try:plugin.download('https://evil.example/cover.png',plugin.config());raise AssertionError('Unexpected third-party request')
 except ValueError:pass
 try:plugin.OfficialRedirects().redirect_request(None,None,302,'',{},'https://evil.example/cover.png');raise AssertionError('Unexpected redirect')
 except ValueError:pass
 before=plugin.signature();(site/'music-pool.txt').write_text(two+'\n','utf-8');assert plugin.signature()!=before
 (site/'album-cover-config.json').write_text(json.dumps({'outputDirectory':'../outside-assets'}),'utf-8')
 try:plugin.config();raise AssertionError('Accepted an external directory')
 except ValueError:pass
print('PASS: real download parser, local image writes, reuse without redownload, failure preservation, redirect/host and directory boundaries, watcher change detection.')
