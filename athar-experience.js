(function(){
'use strict';
const en=()=>document.documentElement.lang==='en';
const tr=(a,b)=>en()?b:a;
function el(tag,txt){const n=document.createElement(tag);if(txt)n.textContent=txt;return n;}
function render(){
const j=document.querySelector('[data-ax="journey"]');
if(j){j.replaceChildren(el('h3',tr('رحلتك اليوم','Your journey today')));const links=el('div');links.className='ax-links';for(const [route,a,b] of [['investigations','ابدأ تحقيقًا','Start an investigation'],['games','اختبر معلوماتك','Test your knowledge'],['adhkar','أذكارك','Your adhkar'],['atlas','استكشف مدينة','Explore a city']]){const link=el('a',tr(a,b));link.href='#/'+route;links.append(link);}j.append(links);}
const p=document.querySelector('[data-ax="progress"]');
if(p){p.replaceChildren(el('h3',tr('ذكريات رحلتك على هذا الجهاز','Your journey on this device')));for(const [key,a,b] of [['athar.dailySouvenirs.v1','التذكارات','Souvenirs'],['athar.manuscriptsRead.v1','المخطوطات المقروءة','Manuscripts read']]){let count=0;try{const v=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(v))count=v.length;}catch(e){}p.append(el('p',tr(a,b)+': '+count));}p.append(el('small',tr('لا تشمل هذه الأرقام إنجازات حسابك.','These counts do not include account achievements.')));}
const a=document.querySelector('[data-ax="atlas"]');if(!a)return;
a.replaceChildren(el('h3',tr('مستكشف المدن','City explorer')),el('small',tr('خريطة إحداثيات تخطيطية، وليست حدودًا تاريخية.','Schematic coordinate map, not historical borders.')));
const cities=(window.ATLAS_CITIES||[]).filter(c=>Number.isFinite(c.lat)&&Number.isFinite(c.lon)&&c.ar&&c.en);
const input=el('input');input.type='search';input.placeholder=tr('ابحث عن مدينة','Search cities');input.setAttribute('aria-label',input.placeholder);
const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 600 260');svg.setAttribute('role','group');svg.setAttribute('aria-label',tr('مواقع المدن','City locations'));
const detail=el('p');detail.setAttribute('aria-live','polite');const links=el('div');links.className='ax-links';
function draw(){svg.replaceChildren();links.replaceChildren();detail.textContent='';const q=input.value.trim().toLowerCase();const filtered=cities.filter(c=>(c.ar.name+' '+c.en.name).toLowerCase().includes(q));for(const c of filtered){const L=en()?c.en:c.ar;const show=()=>{detail.textContent=L.name+' — '+L.tag;};const b=el('button',L.name);b.type='button';b.onclick=show;links.append(b);const g=document.createElementNS(ns,'g');g.setAttribute('tabindex','0');g.setAttribute('role','button');g.setAttribute('aria-label',L.name);const dot=document.createElementNS(ns,'circle');dot.setAttribute('cx',String(15+(c.lon+180)/360*570));dot.setAttribute('cy',String(15+(90-c.lat)/180*230));dot.setAttribute('r','6');const title=document.createElementNS(ns,'title');title.textContent=L.name;g.append(dot,title);g.addEventListener('click',show);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();show();}});svg.append(g);}if(!filtered.length)detail.textContent=tr('لا توجد نتائج','No results');}
input.addEventListener('input',draw);a.append(input,svg,links,detail);draw();
}
function init(){render();window.addEventListener('hashchange',render);new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
