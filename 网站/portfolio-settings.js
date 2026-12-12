/* Optional extensions to SITE_CONFIG; the original content schema stays at v1. */
(() => {
  'use strict';
  const defaults=Object.freeze({
    email:'124090252@link.cuhk.edu.cn', githubUser:'avery-cheung',
    educationTitle:'计算机科学本科', educationInstitution:'香港中文大学（深圳）',
    experienceTitle:'游戏客户端实践', experienceSummary:'Unreal Engine · 漫画式分镜系统与工具链',
    selectedProjects:Object.freeze(['formlab','arc-lighter','abyss'])
  });
  const fields=['role','action','result','boundary','playURL','researchSummary'];
  function settings(config=window.SITE_CONFIG){
    const raw=config?.profile||{},out={...defaults,selectedProjects:[...defaults.selectedProjects]};
    for(const key of ['educationTitle','educationInstitution','experienceTitle','experienceSummary'])if(typeof raw[key]==='string')out[key]=raw[key].slice(0,1000);
    if(typeof raw.email==='string'&&(raw.email===''||/^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(raw.email)))out.email=raw.email;
    if(typeof raw.githubUser==='string'&&/^[A-Za-z0-9-]{1,39}$/.test(raw.githubUser))out.githubUser=raw.githubUser;
    if(Array.isArray(raw.selectedProjects)&&raw.selectedProjects.length>=1&&raw.selectedProjects.length<=4){
      const ids=[...new Set(raw.selectedProjects.filter(id=>typeof id==='string'&&/^[a-z0-9][a-z0-9-]*$/.test(id)))];
      if(ids.length===raw.selectedProjects.length)out.selectedProjects=ids;
    }
    return out;
  }
  function details(id,config=window.SITE_CONFIG){
    const out={...(window.AVERY_PROJECT_DETAILS?.[id]||{})},edits=config?.projects?.[id];
    for(const key of fields)if(typeof edits?.[key]==='string')out[key]=edits[key].slice(0,5000);
    return out;
  }
  function applyProfile(doc=document,config=window.SITE_CONFIG){
    const profile=settings(config);
    const t=window.AveryI18n?.t || (source=>source);
    for(const node of doc.querySelectorAll('[data-profile-text]')){
      const value=profile[node.dataset.profileText];if(typeof value==='string')node.textContent=t(value);
    }
    for(const a of doc.querySelectorAll('[data-public-email]')){
      a.hidden=!profile.email;a.href=profile.email?'mailto:'+profile.email:'';
      a.textContent=t(a.dataset.shortLabel||profile.email);
      a.setAttribute('aria-label',window.AveryI18n?t('发送邮件至 {email}',{email:profile.email}):'发送邮件至 '+profile.email);
    }
    for(const a of doc.querySelectorAll('[data-public-github]')){
      a.href='https://github.com/'+profile.githubUser;
      a.textContent=a.dataset.shortLabel||(a.dataset.accountOnly?'@'+profile.githubUser+' ↗':'GitHub · '+profile.githubUser+' ↗');
    }
  }
  window.AveryPortfolio=Object.freeze({defaults,settings,details,applyProfile});
})();
