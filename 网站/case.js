'use strict';
try{const theme=localStorage.getItem('avery-theme');document.documentElement.dataset.theme=window.AveryModel.THEMES.includes(theme)?theme:'aero';}catch{document.documentElement.dataset.theme='aero';}
document.querySelector('[data-view="works"]')?.setAttribute('aria-current','page');
function caseProject(id){const p=window.AVERY_CONTENT?.projects.find(item=>item.id===id&&item.status==='published');return p?{...p,...window.SITE_CONFIG?.projects?.[id]}:null;}
function renderCase(){
 const {t}=window.AveryI18n;
 window.AveryPortfolio?.applyProfile();
 for(const node of document.querySelectorAll('[data-case-title]')){
  const p=caseProject(node.dataset.caseTitle);
  if(p)node.textContent=t(p.title);
 }
 for(const node of document.querySelectorAll('[data-contribution-field]')){
  const detail=window.AveryPortfolio?.details(node.dataset.project);
  const value=detail?.[node.dataset.contributionField];
  if(typeof value==='string')node.textContent=t(value);
 }
}
renderCase();
window.addEventListener('avery:language-changed',renderCase);
for(const a of document.querySelectorAll('[data-project-url]')){const p=caseProject(a.dataset.projectUrl),url=window.AveryModel.safeURL(p?.url);a.hidden=!url;if(url)a.href=url;}
document.querySelector('.skip-link')?.addEventListener('click',event=>{event.preventDefault();document.querySelector('#main').focus();});
