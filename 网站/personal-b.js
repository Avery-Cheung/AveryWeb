/* Integration adapter: existing content model and editor remain authoritative. */
(() => {
  'use strict';
  const music=document.querySelector('#music-collection');
  if(music){music.innerHTML=window.AveryMusic.render();window.AveryMusic.mount(music);}
  const images={'gather-to-glow':'assets/projects/gather-to-glow.png','arc-lighter':'assets/projects/arc-lighter.png','abyss':'assets/projects/project-abyss.png'};
  const get=id=>window.AVERY_CONTENT.projects.find(p=>p.id===id&&p.status==='published');
  function refresh(){
    window.AveryPortfolio?.applyProfile();
    const research=get('gather-to-glow'),panel=document.querySelector('#featured-case');
    if(panel){
      panel.hidden=document.documentElement.dataset.view!=='home'||!research;
      if(research){
        panel.querySelector('h3').textContent=research.title;
        panel.querySelector('.publication-label').textContent='研究与发表 / '+(research.subtitle||research.category);
        const detail=window.AveryPortfolio?.details(research.id)||{};
        panel.querySelector('p').textContent=typeof detail.researchSummary==='string'?detail.researchSummary:research.description;
        const anchor=panel.querySelector('a'),url=window.AveryModel.safeURL(research.url);anchor.hidden=!url;if(url)anchor.href=url;
      }
    }
    for(const caption of document.querySelectorAll('[data-project-caption]')){
      const p=get(caption.dataset.projectCaption);if(p)caption.textContent=p.title+' / '+(p.category||'项目影像');
    }
  }
  refresh();window.addEventListener('avery:content-rendered',refresh);
  const popup=document.querySelector('#project-photo-popup'),body=popup.querySelector('.project-photo-popup-body');
  document.addEventListener('click',event=>{
    const button=event.target.closest('[data-project-photo]');if(!button)return;
    const p=get(button.dataset.projectPhoto),source=images[button.dataset.projectPhoto];if(!p||!source)return;
    body.replaceChildren();const title=document.createElement('h2');title.textContent=p.title;
    const image=document.createElement('img');image.src=source;image.alt=p.title+' 项目截图';
    const picture=document.createElement('picture'),asset=window.AVERY_IMAGES?.[source.split('/').pop().replace(/\.[^.]+$/,'')];
    if(asset){const webp=document.createElement('source');webp.type='image/webp';webp.srcset=asset.srcset;webp.sizes='(max-width:760px) 90vw, 740px';picture.append(webp);}picture.append(image);
    const description=document.createElement('p');description.textContent=p.description;
    body.append(title,picture,description);const url=window.AveryModel.safeURL(p.url);
    if(url){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent='查看项目 ↗';body.append(a);}
    popup.showModal();
  });
})();
