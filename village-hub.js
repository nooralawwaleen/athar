// Keep the live canvas and all ownership / search handlers in place.
(()=>{
'use strict';
const $=s=>document.querySelector(s),v=$('#village'),map=$('#villageMapWrap'),rail=$('#villageLandmarks');
if(!v||!map||!rail||$('#vhPanel'))return;
const en=()=>document.documentElement.lang==='en',t=(a,b)=>en()?b:a;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const icons={
 search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
 frame:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 pin:'M5 21V4h14v17l-7-5z',map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15',
 route:'M6 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm12 14a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM9 5h8a3.5 3.5 0 0 1 0 7H7a3.5 3.5 0 0 0 0 7h8',
 home:'M2 11l10-9 10 9M5 9v12h14V9M10 21v-7h4v7',
 gear:'M3 7h6m5 0h7M3 17h11m5 0h2M14 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0zm5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0z',
 center:'M12 1v6m0 10v6M1 12h6m10 0h6M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0',
 point:'M12 22S4 14 4 10a8 8 0 1 1 16 0c0 4-8 12-8 12zM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
function icon(key){const n=el('span','vh-icon');n.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[key]+'"/></svg>';return n;}
function btn(text,fn,key,cl=''){
 const b=el('button',cl,text);b.type='button';b.onclick=fn;if(key)b.prepend(icon(key));return b;
}
const storage='athar.village.navigator.1';
let state={};
try{state=JSON.parse(localStorage.getItem(storage))||{};}catch{}
const pins=new Set(Array.isArray(state.pins)?state.pins.filter(x=>typeof x==='string').slice(0,8):[]);
const trails=[
 ['درب المعرفة','Knowledge walk',['mosque','books','library']],
 ['يوم في السوق','Market day',['well','plaza','souq','caravan']],
 ['جولة المدن','City tour',['quarter:baghdad','quarter:damascus','quarter:cordoba','quarter:cairo','quarter:jerusalem']]
];
const steps=trails.map(([, ,stops],i)=>Math.min(stops.length,Math.max(0,Number(state.steps?.[i])||0)));
let labels=['smart','all','off'].includes(state.labels)?state.labels:'smart';
const canvas=$('#villageCanvas');canvas.dataset.labels=labels;
let tab='places',filter='all',term='',current='',signature='',warning=false;
const hub=el('div','vh-layout'),side=el('section','vh-side'),tabs=el('nav','vh-tabs'),panel=el('div','vh-panel'),status=el('p','vh-status'),dock=el('div','vh-dock');
side.id='vhPanel';status.setAttribute('role','status');
const stack=el('div','vh-stack'),searchMsg=$('#villageSearchMsg');
map.before(hub);hub.append(stack,side);stack.append(map,dock,searchMsg);side.append(tabs,panel,status);
const activities=el('div','vh-activities');
const links=[$('#lanternStart'),$('#village .aw-entry')].filter(Boolean);
activities.append(...links);hub.after(activities);
const growth=el('div','vh-growth');activities.after(growth);
function placeGrowth(){const stage=$('#avGrowthStage');if(stage&&stage.parentNode!==growth)growth.append(stage);}
placeGrowth();new MutationObserver(placeGrowth).observe($('#village .village-simple-pills'),{childList:true});
const targets=new Map();
function collect(){
 targets.clear();
 for(const n of v.querySelectorAll('#villageLandmarks [data-quarter],#villageLandmarks [data-landmark],#villageGuideMenu [data-guide]')){
   const id=n.dataset.quarter?'quarter:'+n.dataset.quarter:n.dataset.landmark||n.dataset.guide;
   if(!id||targets.has(id))continue;
   const raw=[...n.childNodes].filter(c=>c.nodeType===3).map(c=>c.textContent).join('').trim()||n.textContent.trim();
   const title=id.startsWith('quarter:')?t('مدينة ','City · ')+raw:id.startsWith('district:')?t('مساكن · ','Homes · ')+raw:raw;
   targets.set(id,{n,title,group:id.startsWith('quarter:')?'city':id.startsWith('district:')?'area':'landmark'});
 }
 const sig=JSON.stringify([...targets].map(([id,o])=>[id,o.title,o.n.disabled]));
 if(sig!==signature){signature=sig;if(tab==='places')showList();else if(tab==='trails')draw();}
}
function say(msg){status.textContent=msg;}
function save(){
 try{localStorage.setItem(storage,JSON.stringify({pins:[...pins],steps,labels}));}
 catch{warning=true;say(t('الحفظ متاح لهذه الجلسة فقط','Session only'));}
}
function center(){map.scrollIntoView({block:'center',behavior:'instant'});}
function fly(id){
 const target=targets.get(id);
 if(!target?.n.isConnected||target.n.disabled){say(t('المكان غير متاح الآن','Place unavailable'));return false;}
 if($('#villageTour')?.getAttribute('aria-pressed')==='true')$('#villageTour').click();
 if($('#avExploreSheet')?.classList.contains('av-open'))$('#avExploreBtn').click();
 document.body.classList.remove('av-search-open');
 current=id;center();target.n.click();say(target.title);window.AtharEra?.visit(id);
 if(tab==='places')showList();return true;
}
const norm=s=>s.toLowerCase().replace(/[أإآ]/g,'ا').replace(/ة/g,'ه').replace(/ى/g,'ي').replace(/[\u064b-\u065fـ]/g,'').trim();
let results,filters;
function showList(){
 if(!results||tab!=='places')return;
 results.replaceChildren();
 for(const [id,{title,group,n}] of targets){
   if(filter==='pins'?!pins.has(id):filter!=='all'&&group!==filter)continue;
   if(term&&!norm(title+' '+id).includes(norm(term)))continue;
   const row=el('div','vh-place'),go=btn(title,()=>fly(id),group==='area'?'home':'point','vh-go');
   go.disabled=n.disabled;if(id===current)go.setAttribute('aria-current','location');
   const keep=btn('',()=>{
     if(pins.has(id))pins.delete(id);
     else if(pins.size<8)pins.add(id);
     else{say(t('أزل وجهة قبل إضافة التاسعة','Unpin a place first'));return;}
     save();if(!warning)say(t('المحفوظة على الجهاز · ','Saved on device · ')+pins.size+'/8');
     showList();
     [...results.querySelectorAll('.vh-keep')].find(x=>x.dataset.id===id)?.focus({preventScroll:true});
   },'pin','vh-keep');
   keep.dataset.id=id;keep.setAttribute('aria-pressed',pins.has(id));keep.setAttribute('aria-label',t('حفظ ','Save ')+title);
   row.append(go,keep);results.append(row);
 }
 if(!results.childElementCount)results.append(el('p','',term?t('لا توجد نتائج ضمن هذا التصنيف','No matching places'):filter==='pins'?t('احفظ وجهاتك من علامة الحفظ بجوار الاسم.','Bookmark places to see them here.'):t('بانتظار معالم القرية…','Waiting for village destinations…')));
}
function drawPlaces(){
 const field=el('input');field.type='search';field.placeholder=t('ابحث عن حيّ أو معلم','Find a district or landmark');field.setAttribute('aria-label',field.placeholder);field.value=term;
 field.onfocus=()=>{if(innerWidth<921)side.scrollIntoView({block:'start',behavior:'instant'});};
 field.oninput=()=>{term=field.value;showList();results.scrollTop=0;};
 field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('.vh-go')?.click();};
 filters=el('div','vh-filters');results=el('div','vh-results');
 for(const [key,ar,eng] of [['all','الكل','All'],['city','المدن','Cities'],['area','الأحياء','Areas'],['landmark','المعالم','Sites'],['pins','المحفوظة','Saved']]){
   const button=btn(t(ar,eng),()=>{filter=key;for(const b of filters.children)b.setAttribute('aria-pressed',b===button);showList();results.scrollTop=0;});
   button.setAttribute('aria-pressed',key===filter);filters.append(button);
 }
 panel.append(field,filters,results);showList();
}
function drawTrails(){
 trails.forEach(([ar,eng,ids],i)=>{
   const box=el('article','vh-trail'),k=steps[i],complete=k>=ids.length;
   const bar=el('progress');bar.max=ids.length;bar.value=k;bar.setAttribute('aria-label',t(ar,eng));
   const name=el('strong','',t(ar,eng)+' · '+k+'/'+ids.length);
   const next=btn(complete?t('إعادة المسار','Restart'):t('اذهب إلى ','Go to ')+(targets.get(ids[k])?.title||'…'),()=>{
     if(complete)steps[i]=0;else if(fly(ids[k]))steps[i]++;
     save();draw();
   });
   box.append(name,bar,next);panel.append(box);
 });
 panel.append(el('small','',t('يُحفظ ترتيب المحطات المفتوحة على هذا الجهاز.','Stops opened are saved on this device.')));
}
function settings(){
 const sky=el('div','vh-options');
 for(const [mode,ar,english] of [['clear','صافٍ','Clear'],['rain','مطر','Rain'],['mist','ضباب','Mist'],['auto','متغيّر','Auto']]){
   const b=btn(t(ar,english),()=>{window.AtharEra?.weather(mode);draw();});
   b.setAttribute('aria-pressed',(map.dataset.sky||'clear')===mode);sky.append(b);
 }
 panel.append(el('strong','',t('الطقس','Weather')),sky);
 const modes=el('div','vh-options'),light=el('div','vh-options'),tools=el('div','vh-options');
 for(const [key,ar,eng] of [['smart','تلقائي','Smart'],['all','الكل','All'],['off','إخفاء','Hide']]){
  const b=btn(t(ar,eng),()=>{labels=key;canvas.dataset.labels=labels;save();draw();});
  b.setAttribute('aria-pressed',labels===key);modes.append(b);
 }
 for(const [key,ar,eng] of [['auto','تلقائي','Auto'],['day','نهار','Day'],['sunset','غروب','Dusk'],['night','ليل','Night']]){
  const orig=$('#villageTourPanel [data-dn-mode="'+key+'"]');
  const b=btn(t(ar,eng),()=>{orig?.click();draw();});
  b.setAttribute('aria-pressed',orig?.getAttribute('aria-pressed')==='true');light.append(b);
 }
 for(const [id,ar,eng] of [['villageTour','الجولة التلقائية','Auto tour'],['avExploreBtn','اختيار 2D / 3D','2D / 3D'],['villageClipBtn','وضع التصوير','Capture mode'],['villageHelpBtn','طريقة اللعب','Help']]){
   const target=$('#'+id);
   const b=btn(id==='villageTour'&&target?.getAttribute('aria-pressed')==='true'?t('إيقاف الجولة','Stop tour'):t(ar,eng),()=>{
     if(id==='villageClipBtn')document.body.classList.remove('av-search-open');center();target?.click();if(id==='avExploreBtn')$('#avExploreSheet .av-mode-row')?.scrollIntoView({block:'nearest'});draw();
   });
   b.disabled=!target;tools.append(b);
 }
 panel.append(el('strong','',t('إضاءة القرية','Village light')),light,el('strong','',t('تسميات الخريطة الثنائية','2D map labels')),modes,tools);
}
function drawNature(){
 const hunt=el('a','cv-hunt',t('لغز الكنز اليومي','Daily treasure'));hunt.href='#/play/world/era/hunt';panel.append(hunt);
 const list=el('div','vh-nature');
 for(const [id,ar,eng,art] of [
  ['river','جسر النهر','River bridge','<path fill="#258883" d="M0 36h100v28H0z"/><path stroke="#76482b" stroke-width="7" fill="none" d="M0 46Q50 9 100 46"/><path stroke="#fff1be" d="M18 49h21m9 7h33"/>'],
  ['wadi','الوادي الغربي','Western valley','<path fill="#ac5e35" d="M0 8L53 64H0M100 5L58 64h42"/><path fill="#da8950" d="M0 8L20 64H0M100 5L90 64h10"/>'],
  ['fields','مزارع جنوب القاهرة','Cairo farmlands','<path fill="#65854a" d="M0 34h100v30H0z"/><path stroke="#ddbf65" stroke-width="5" d="M0 64l39-30M35 64l12-30M65 64L53 34M100 64L61 34"/>']
 ]){
   const title=t(ar,eng),b=btn(title,()=>{
     const evt=new CustomEvent('athar:landscape',{detail:id,cancelable:true});
     if(document.dispatchEvent(evt)){say(t('الخريطة قيد التحميل، حاول مجددًا','Map loading, try again'));return;}
     document.body.classList.remove('av-search-open');center();say(title);window.AtharEra?.visit(id);
     for(const c of list.children)c.setAttribute('aria-pressed',c===b);
   },null,'vh-stop');
   const artbox=el('span','vh-art');
   artbox.innerHTML='<svg aria-hidden="true" viewBox="0 0 100 64"><path fill="#ffe1a4" d="M0 0h100v64H0z"/><circle fill="#eea343" cx="56" cy="16" r="10"/><path fill="#ad9363" d="M0 42L28 18L48 35L77 21L100 45v19H0z"/><path fill="#f5c97b" d="M0 42Q50 28 100 42v22H0z"/>'+art+'</svg>';
   b.prepend(artbox);b.append(icon('point'));list.append(b);
 }
 panel.append(list);
}
function draw(){
 tabs.replaceChildren();panel.replaceChildren();say(warning?t('الحفظ مؤقت','Session only'):'');
 for(const [id,ar,eng,key] of [['places','الوجهات','Places','map'],['nature','الطبيعة','Nature','point'],['trails','مسارات','Trails','route'],['tools','الأدوات','Tools','gear']]){
  const b=btn(t(ar,eng),()=>{tab=id;draw();tabs.querySelector('[aria-pressed=true]').focus({preventScroll:true});},key);
  b.setAttribute('aria-pressed',id===tab);tabs.append(b);
 }
 if(tab==='places')drawPlaces();else if(tab==='nature')drawNature();else if(tab==='trails')drawTrails();else settings();
}
function translate(){
 tabs.setAttribute('aria-label',t('دليل القرية','Village navigation'));
 dock.replaceChildren();
 const search=btn(t('بحث عن بيت','Find house'),()=>{
   const on=document.body.classList.toggle('av-search-open');
   search.setAttribute('aria-expanded',on);center();if(on)$('#villageSearchInput').focus({preventScroll:true});
 },'search');
 search.setAttribute('aria-expanded',document.body.classList.contains('av-search-open'));
 dock.append(search,btn(t('نظرة عامة','Overview'),()=>{center();$('#villageCenter').click();},'center'),
 btn(t('ملء الشاشة','Fullscreen'),()=>$('#villageFullscreen').click(),'frame'));
 for(const [id,ar,eng] of [['villageZoomIn','تكبير','Zoom in'],['villageZoomOut','تصغير','Zoom out'],['vhPlaza','الساحة','Plaza']]){
  const b=$('#'+id);b.title=t(ar,eng);b.setAttribute('aria-label',b.title);
 }
 $('#vhPlaza').replaceChildren(icon('center'));
 draw();
}
const close=btn('×',()=>$('#villageFullscreen').click(),null,'vh-exit');
close.setAttribute('aria-label','إغلاق الشاشة الكاملة / Exit fullscreen');map.append(close);
const jump=btn('',()=>{tab='places';filter='all';term='';draw();panel.querySelector('input').focus({preventScroll:true});side.scrollIntoView({block:'start'});},'map','vh-jump');
jump.setAttribute('aria-label','الوجهات / Destinations');$('.v-actions').append(jump);

function jumpTitle(){jump.replaceChildren(icon('map'),t('الوجهات','Places'));}
new MutationObserver(()=>{translate();jumpTitle();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
const destinationsObserver=new MutationObserver(collect);
for(const source of [rail,$('#villageGuideMenu')])destinationsObserver.observe(source,{childList:true,subtree:true});
new MutationObserver(()=>dock.firstChild?.setAttribute('aria-expanded',document.body.classList.contains('av-search-open'))).observe(document.body,{attributes:true,attributeFilter:['class']});
$('#villageSearchForm').addEventListener('submit',()=>document.body.classList.remove('av-search-open'));
$('#villageSearchInput').addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('av-search-open');});
addEventListener('hashchange',()=>{document.body.classList.remove('av-search-open');if(location.hash.startsWith('#/village')){collect();draw();}});
collect();translate();jumpTitle();v.classList.add('vh-ready');
})();
