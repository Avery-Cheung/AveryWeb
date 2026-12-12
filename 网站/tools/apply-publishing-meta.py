"""Apply metadata for the intended domain; this does not configure hosting or DNS."""
from pathlib import Path
from bs4 import BeautifulSoup
import xml.etree.ElementTree as ET
import hashlib

ROOT=Path(__file__).resolve().parents[1]
BASE='https://averycheung.me/'
pages=['index.html','formlab.html','plug.html']
icon_version=hashlib.sha256((ROOT/'assets/brand/icon-32.png').read_bytes()).hexdigest()[:10]
for name in pages:
 p=ROOT/name;s=BeautifulSoup(p.read_text('utf-8'),'html.parser');url=BASE+('' if name=='index.html' else name)
 for node in s.select('meta[property^="og:"],meta[name^="twitter:"],link[rel="canonical"],link[rel="icon"],link[rel="apple-touch-icon"],link[rel="shortcut icon"]'):node.decompose()
 # Version the language catalog and renderers together with the music assets.
 for tag in s.select('script[src],link[rel="stylesheet"]'):
  attribute='src' if tag.name=='script' else 'href';asset=tag.get(attribute,'').split('?')[0]
  if asset in {'assets/personal/music-daily.js','personal-polish.css','assets/personal/language.css',
               'assets/personal/i18n.js','assets/personal/translations.js','assets/personal/footer-stickers.js',
               'app.js','case.js','portfolio-settings.js','personal-b.js'}:
   tag[attribute]=asset+'?v='+hashlib.sha256((ROOT/asset).read_bytes()).hexdigest()[:10]
 for img in s.select('img[data-brand-icon]'):img['src']='assets/brand/icon-192.png?v='+icon_version
 description=s.select_one('meta[name="description"]')['content']
 for prop,value in {'og:title':s.title.get_text(),'og:description':description,'og:type':'website','og:url':url,'og:site_name':'averycheung.me','og:locale':'zh_CN','og:image':BASE+'assets/brand/og-cover.png','og:image:width':'1200','og:image:height':'630','og:image:alt':'Avery 的个人介绍与作品：游戏开发、交互研究和 AI 应用。'}.items():s.head.append(s.new_tag('meta',attrs={'property':prop,'content':value}))
 for key,value in {'twitter:card':'summary_large_image','twitter:title':s.title.get_text(),'twitter:description':description,'twitter:image':BASE+'assets/brand/og-cover.png'}.items():s.head.append(s.new_tag('meta',attrs={'name':key,'content':value}))
 s.head.append(s.new_tag('link',rel='canonical',href=url));s.head.append(s.new_tag('link',rel='icon',type='image/x-icon',href='favicon.ico?v='+icon_version));s.head.append(s.new_tag('link',rel='icon',type='image/png',sizes='32x32',href='assets/brand/icon-32.png?v='+icon_version));s.head.append(s.new_tag('link',rel='icon',type='image/png',sizes='16x16',href='assets/brand/icon-16.png?v='+icon_version));s.head.append(s.new_tag('link',rel='apple-touch-icon',sizes='180x180',href='assets/brand/apple-touch-icon.png?v='+icon_version))
 p.write_text(str(s),'utf-8')
(ROOT/'CNAME').write_text('averycheung.me\n','utf-8')
(ROOT/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: '+BASE+'sitemap.xml\n','utf-8')
ns='http://www.sitemaps.org/schemas/sitemap/0.9';ET.register_namespace('',ns);tree=ET.Element('{'+ns+'}urlset')
for name in pages:
 node=ET.SubElement(tree,'{'+ns+'}url');ET.SubElement(node,'{'+ns+'}loc').text=BASE+('' if name=='index.html' else name)
ET.ElementTree(tree).write(ROOT/'sitemap.xml',encoding='utf-8',xml_declaration=True)
print(f'Updated {len(pages)} public pages and intended-domain metadata; no hosting changes.')
