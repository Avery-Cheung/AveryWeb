"""Build project cases from the portfolio's existing documentation and images."""
from pathlib import Path
from bs4 import BeautifulSoup
import copy, json

ROOT=Path(__file__).resolve().parents[1]
home=BeautifulSoup((ROOT/'index.html').read_text('utf-8'),'html.parser')
images=json.loads((ROOT/'assets/optimized/images.json').read_text('utf-8'))
def photo(key,caption):
 data=images[key]
 return f'<figure class="case-photo"><a href="{data["original"]}" target="_blank" rel="noopener noreferrer" aria-label="查看界面原图"><picture><source type="image/webp" srcset="{data["srcset"]}" sizes="(max-width:760px) 85vw, 760px"><img src="{data["original"]}" width="{data["width"]}" height="{data["height"]}" alt="{caption}" loading="lazy" decoding="async"></picture></a><figcaption>{caption} · 点击查看原图。</figcaption></figure>'
def section(id,label,title,body):return f'<section id="{id}"><span class="case-eyebrow">{label}</span><h2>{title}</h2>{body}</section>'
def role(id):return f'<dd data-project="{id}" data-contribution-field="role"></dd>'
def build(filename,title,subtitle,kicker,lead,meta,sections,actions):
 soup=BeautifulSoup('<!doctype html><html lang="zh-CN" data-theme="aero"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body></body></html>','html.parser')
 soup.head.append(copy.copy(home.select_one('meta[http-equiv="Content-Security-Policy"]')))
 soup.head.append(copy.copy(home.select_one('meta[name="referrer"]')))
 tag=soup.new_tag('title');tag.string=BeautifulSoup(title,'html.parser').get_text()+' · Avery / averycheung.me';soup.head.append(tag)
 soup.head.append(soup.new_tag('meta',attrs={'name':'description','content':lead}))
 for css in ['personal-b.css','personal-polish.css','case-layout.css','assets/personal/language.css']:soup.head.append(soup.new_tag('link',rel='stylesheet',href=css))
 for js in ['assets/personal/translations.js','assets/personal/i18n.js','content.js','site-config.js','content-model.js','project-details.js','portfolio-settings.js','case.js']:soup.head.append(soup.new_tag('script',src=js,defer=''))
 soup.body.append(BeautifulSoup('<a class="skip-link" href="#main">跳到正文</a>','html.parser'))
 header=copy.copy(home.select_one('.topbar'))
 for a in header.select('a[href^="#"]'):
  if a['href']!='#contact':a['href']='index.html'+a['href']
 soup.body.append(header)
 toc=''.join(f'<a href="#{id}">{i+1:02d} {label}</a>' for i,(id,label,_) in enumerate(sections))
 content=''.join(html for _,_,html in sections)
 html=f'<div class="case-shell"><main id="main" class="case-document" tabindex="-1"><a class="case-back" href="index.html#works">← 返回作品集</a><header class="case-heading"><span class="section-kicker">{kicker}</span><h1>{title}<span>{subtitle}</span></h1><p class="case-lead">{lead}</p><div class="case-actions">{actions}</div></header><dl class="case-meta">{meta}</dl><div class="case-reading"><nav class="case-toc" aria-label="案例目录">{toc}</nav><div class="case-prose">{content}<div class="case-bottom"><a href="index.html#works">全部作品 →</a><a href="index.html#about">简历与经历 →</a></div></div></div></main></div>'
 soup.body.append(BeautifulSoup(html,'html.parser'));soup.body.append(copy.copy(home.select_one('#contact')));soup.body.append(copy.copy(home.select_one('.site-footer')))
 (ROOT/filename).write_text(str(soup),'utf-8')

form=[]
form.append(('problem','设计问题',section('problem','01 / PROBLEM','内容变化时，排版也应当跟着变化。','<p>固定模板让起步更容易，但标题变长、切换中英文或更换图片比例后，原有构图可能失衡。FormLab 尝试把网格、字体层级、图像处理与视觉节奏变成设计规则，让系统先探索候选，再由人选择和编辑。</p>')))
form.append(('decisions','关键取舍',section('decisions','02 / DECISIONS','生成提供起点，编辑保留判断。','<h3>可编辑图层</h3><p>用户可以在真实画布中调整文字、图片、位置与层级，并继续保存为可编辑项目。</p><h3>简单与专业两种入口</h3><p>简单模式负责文案、风格与候选选择；专业模式承接进一步修改。两种模式围绕同一份设计工作。</p><h3>本地优先</h3><p>设计与素材处理尽量在浏览器或本机完成。初次访问与下载未缓存模型仍需要网络。</p>')))
form.append(('interface','真实界面',section('interface','03 / INTERFACE','从候选方案进入可编辑画布。',photo('formlab-latest','FormLab 简单模式：输入文案与图片，比较不同构图的海报候选。')+'<ol class="experience-flow"><li><strong>输入内容</strong><span>文案、图片与设计方向</span></li><li><strong>比较候选</strong><span>选择适合内容的构图</span></li><li><strong>继续编辑</strong><span>调整图层、视觉与细节</span></li><li><strong>保存与输出</strong><span>可编辑项目或 PNG / JPEG</span></li></ol>')))
form.append(('contribution','个人与 AI 分工',section('contribution','04 / CONTRIBUTION','产品决策、设计要求与人工验收。','<p data-project="formlab" data-contribution-field="action"></p><p data-project="formlab" data-contribution-field="boundary"></p><p>这项实践的重点是把创作需求转化为可以反复生成、比较和修改的产品流程。使用的开源工具和模型保持各自的技术来源。</p>')))
form.append(('outcome','结果与入口',section('outcome','05 / OUTCOME','网页工作台与 Agent 工具包。','<p>项目形成了生成式海报工作台、可编辑画布和独立 Agent 工具包。CLI 与本地 API 复用设计引擎，网页用户可以直接体验。</p><div class="case-actions"><a data-project-url="formlab" href="https://formlab.averycheung.me/" target="_blank" rel="noopener noreferrer">体验 FormLab ↗</a><a href="https://formlab.averycheung.me/downloads/formlab-agent-kit-v0.2.2.zip">Agent 工具包 ↗</a></div>')))
build('formlab.html','<span data-case-title="formlab">FormLab</span>','生成式设计工作台','PROJECT CASE / CREATIVE TOOL','将设计规则、候选探索与人工选择连接为可编辑的海报创作流程。','<div><dt>我的角色</dt>'+role('formlab')+'</div><div><dt>产品形态</dt><dd>网页工作台 · 可编辑画布 · Agent 工具包</dd></div>',form,'<a data-project-url="formlab" href="https://formlab.averycheung.me/" target="_blank" rel="noopener noreferrer">体验工具 ↗</a>')

plug=[]
plug.append(('problem','设计问题',section('problem','01 / PROBLEM','这一步放得下，整桌未必放得下。','<p>排插还有空孔，其他设备却已经无处可插。游戏将日常生活中的空间冲突转化为谜题：插脚需要匹配孔组，外壳之间还要给彼此留下空间。</p>')))
plug.append(('interaction','交互设计',section('interaction','02 / INTERACTION','把脚、壳和方向分别看清。','<ol class="experience-flow"><li><strong>观察</strong><span>点开插头查看插脚面</span></li><li><strong>尝试</strong><span>拖向孔组并观察装配预览</span></li><li><strong>判断</strong><span>检查外壳与桌面物件是否挡位</span></li><li><strong>调整</strong><span>撤销、重排或请求提示</span></li></ol><p>查看插脚的翻面与改变装配方向的旋转承担不同任务。界面通过有效与无效摆放的反馈帮助玩家理解约束。</p>')))
plug.append(('interface','真实界面',section('interface','03 / INTERFACE','桌面物件也是谜题的一部分。',photo('just-one-more-plug','Just One More Plug 实际游戏界面：排插、插头与桌面物件组成空间谜题。')+'<p>玩家既要考虑眼前是否能放下，也要为还没有接通的设备保留后续位置。</p>')))
plug.append(('systems','系统与反馈',section('systems','04 / SYSTEMS','关卡之外，也可以探索解法。','<h3>关卡与自由实验</h3><p>项目包含不同地区的插头与孔组关卡，并提供无尽模式和实验室。实验室允许组合排插与插头，再尝试摆放或请求求解。</p><h3>算法回放</h3><p>回放展示求解器实际探索的选择与回退，可单步、暂停和后退，让局部可行却导致全局死局的摆法变得可以观察。</p><h3>反馈与恢复</h3><p>撤销、重置与提示帮助玩家继续尝试；无效挪动保留旧位置，减少误操作带来的损失。</p>')))
plug.append(('contribution','开发方式',section('contribution','05 / AUTHORSHIP','完全个人项目，AI 辅助开发。','<p data-project="just-one-more-plug" data-contribution-field="action"></p><p data-project="just-one-more-plug" data-contribution-field="boundary"></p><div class="case-actions"><a data-project-url="just-one-more-plug" href="https://plug.averycheung.me/" target="_blank" rel="noopener noreferrer">体验空间解谜 ↗</a></div>')))
build('plug.html','<span data-case-title="just-one-more-plug">Just One More Plug</span>','就差一个插头 · 空间解谜','PROJECT CASE / WEB GAME','将插头与排插的空间关系转化为可尝试、可回退、可观察解法的浏览器谜题。','<div><dt>开发方式</dt>'+role('just-one-more-plug')+'</div><div><dt>设计重点</dt><dd>空间约束 · 物件操作 · 求解反馈</dd></div>',plug,'<a data-project-url="just-one-more-plug" href="https://plug.averycheung.me/" target="_blank" rel="noopener noreferrer">直接体验 ↗</a>')

notes=[]
notes.append(('overview','设计方向',section('overview','01 / DIRECTION','让物件与行为承载故事。','<p>SUNNY 围绕房间探索、旧物和音乐互动展开，尝试把抽象的体验目标转化为可以操作的原型，关注玩家如何发现物件、采取行动，以及从声音和视觉反馈中感受故事。</p>')))
notes.append(('experience','体验路径',section('experience','02 / EXPERIENCE','从发现，到互动，再回到探索。','<p>把物件、动作、反馈和活动流程连成体验路径，关注进入活动、返回场景与继续探索之间的衔接。</p><ol class="experience-flow"><li><strong>发现</strong><span>房间、旧物与操作暗示</span></li><li><strong>互动</strong><span>物件动作与音乐活动</span></li><li><strong>感受</strong><span>声音、画面和操作反馈</span></li><li><strong>继续</strong><span>返回探索，推进体验</span></li></ol><p class="case-caption">体验路径示意。</p>')))
notes.append(('practice','原型实践',section('practice','03 / PRACTICE','把体验感受转化为修改方向。','<p>围绕原创互动体验，整理物件、动作、反馈与流程；使用 Godot 进行场景布局、美术资源、物件层级及交互范围相关的实践。</p><p>试玩时关注引导是否清楚、操作是否衔接、反馈是否足够，在创意、表现与功能规则之间作取舍，借助需求描述和反馈推进修订。</p>')))
notes.append(('collaboration','人机分工',section('collaboration','04 / COLLABORATION','人的体验判断与工具的参与。','<p>这是一项 AI 辅助原型实践。我的主要关注点是创意、体验判断、美术和场景调整；AI 参与代码、测试和导出工作。</p>')))
# The archived prototype is only regenerated when explicitly requested.
if '--include-archived' in __import__('sys').argv:
 build('sunny.html','SUNNY','房间、旧物与音乐互动的原型设计记录','PROTOTYPE NOTES / GODOT','围绕探索、旧物与音乐互动，记录从体验目标到原型调整的设计思路。','<div><dt>项目方向</dt><dd>房间探索 · 旧物 · 音乐互动</dd></div><div><dt>实践侧重</dt><dd>创意、体验判断、美术与场景调整</dd></div>',notes,'<a href="index.html#about">相关实践经历 →</a>')
print('Built FormLab and Plug. SUNNY remains archived by default.')
