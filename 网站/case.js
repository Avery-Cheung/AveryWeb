'use strict';
const picker=document.querySelector('#theme');
try{const theme=localStorage.getItem('avery-theme');if(window.AveryModel.THEMES.includes(theme))document.documentElement.dataset.theme=theme;}catch{}
picker.value=document.documentElement.dataset.theme;
picker.addEventListener('change',()=>{if(!window.AveryModel.THEMES.includes(picker.value))return;document.documentElement.dataset.theme=picker.value;try{localStorage.setItem('avery-theme',picker.value);}catch{}});
document.querySelector('#year').textContent=new Date().getFullYear();
document.querySelector('[data-view="works"]').setAttribute('aria-current','page');
