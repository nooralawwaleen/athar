// Local identity and opt-in portable cards. The public reader never loads app state.
(()=>{
'use strict';
const $=x=>document.querySelector(x);
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const roles=['طالب علم','باحث','مؤرخ','حكيم','علّامة'];
const badges=['المستكشف','الباحث','الحكيم','الرحّالة','المؤسس','الأسطوري'];
const colors=['#187369','#8b4042','#314e84','#83548a','#99552b'];
const cloth=['#fff1ce','#85c5be','#ebb459','#d4b3e4'];
const cities=['بغداد','دمشق','قرطبة','القاهرة','القدس','المدينة المنورة'];
const pick=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
const clean=x=>typeof x==='string'?x.replace(/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/g,'').slice(0,28):'';
const text=(x,y,str,size,color='#fff3d1',width=850)=>`<text x="${x}" y="${y}" direction="rtl" text-anchor="middle" fill="${color}" font-family="Tajawal,Arial,sans-serif" font-size="${Math.min(size,width/Math.max(1,String(str).length)*1.7)}" font-weight="bold">${esc(str)}</text>`;
function avatar(p){
 const robe=colors[pick(p.robe,4)],veil=cloth[pick(p.veil,3)],rank=pick(p.rank,4);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">
 <circle cx="100" cy="100" r="98" fill="#e9be73"/><circle cx="100" cy="100" r="91" fill="#173b40" stroke="#fff0bb" stroke-width="3"/>
 <path d="M31 154Q41 115 100 115T169 154Q100 224 31 154" fill="${robe}" stroke="#152e34" stroke-width="4"/>
 <path d="M68 125L100 151L132 125M100 151V185" fill="none" stroke="#edc682" stroke-width="5"/>
 <path d="M47 83Q40 22 100 22T153 83L${p.female?'164 134Q100 172 36 134':'146 101H54'}Z" fill="${veil}" stroke="#182a32" stroke-width="4"/>
 <rect x="58" y="49" width="84" height="82" rx="38" fill="#d99967" stroke="#3e302b" stroke-width="3"/>
 ${p.female?`<path d="M51 101Q45 38 100 37T149 101Q138 81 100 55Q84 75 51 101" fill="${veil}"/>`:`<path d="M57 94Q99 139 143 94Q139 139 100 141T57 94" fill="#3c2924"/><path d="M44 78Q32 27 99 20T155 78Q105 64 44 78" fill="${veil}" stroke="#2e302e" stroke-width="4"/><path d="M50 55L137 33M70 74L151 48" stroke="#a37c57" stroke-width="4"/>`}
 <g fill="#302724"><circle cx="82" cy="88" r="5"/><circle cx="118" cy="88" r="5"/></g>
 <path d="M92 107Q100 114 108 107" fill="none" stroke="#703730" stroke-width="3" stroke-linecap="round"/>
 ${p.glasses?'<g fill="none" stroke="#503a23" stroke-width="3"><circle cx="82" cy="88" r="13"/><circle cx="118" cy="88" r="13"/><path d="M95 87h10"/></g>':''}
 ${Array.from({length:rank+1},(_,i)=>`<circle cx="${100+12*i-rank*6}" cy="165" r="4" fill="#ffe4a0"/>`).join('')}
 </svg>`;
}
function house(stage){
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 280 142"><ellipse cx="140" cy="126" rx="124" ry="11" fill="#162e342b"/>
 <path fill="#b36740" d="M26 127V63H254V127Z"/><path fill="#e9b471" d="M21 56H259V68H21Z"/>
 ${stage>3?'<path d="M73 60Q77 -6 140 8Q204 -6 207 60" fill="#227970"/>':''}
 <path d="M75 127V45H205V127" fill="#efc184"/><path d="M69 40H211V50H69Z" fill="#915137"/>
 <path fill="#245455" d="M118 127V94Q118 59 140 59T162 94V127"/>
 ${[52,95,185,228].map(x=>`<rect x="${x-9}" y="81" width="18" height="28" rx="8" fill="#613928"/><circle cx="${x}" cy="93" r="6" fill="#ffe395"/>`).join('')}</svg>`;
}
function poster(d){
 const earned=badges.filter((_,i)=>d.medals?.[i]===true);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920">
 <rect width="1080" height="1920" fill="${d.blue?'#172d4a':'#0c3c39'}"/>
 <g fill="none" stroke="#dabb7a" stroke-width="5"><rect x="42" y="42" width="996" height="1836" rx="65"/><rect x="60" y="60" width="960" height="1800" rx="55"/>
 <path d="M180 730V492Q180 310 540 196Q900 310 900 492V730" opacity=".45"/></g>
 ${text(540,165,'أَثَر',86,'#efc77c')}<g transform="translate(327 270) scale(2.13)">${avatar(d).replace('<svg ','<svg width="200" height="200" ')}</g>
 ${text(540,790,clean(d.name)||'رحّالة أَثَر',75)}
 ${text(540,883,roles[pick(d.rank,4)]+'  ·  المستوى '+pick(d.lv,10),50,'#efc77c')}
 ${d.stats?text(540,1015,pick(d.xp,99999999)+' نقطة   ·   '+pick(d.cities,6)+' مدن   ·   '+pick(d.books,9999)+' كتب',43):''}
 ${earned.length?text(540,1130,earned.slice(0,3).join('  ·  '),49,'#efc77c')+text(540,1202,earned.slice(3).join('  ·  '),49,'#efc77c'):''}
 ${pick(d.stage,10)?'<g transform="translate(288 1250) scale(1.8)">'+house(d.stage).replace('<svg ','<svg width="280" height="142" ')+'</g>'+text(540,1590,'بيتي  ·  المرحلة '+d.stage,46):'<g fill="#185751" stroke="#ddb975" stroke-width="4"><path d="M115 1560V1460H218V1400H300V1460H370V1560ZM710 1560V1460H780V1400H862V1460H965V1560Z"/><path d="M350 1560V1420Q350 1330 540 1245Q730 1330 730 1420V1560Z"/><path d="M470 1560V1460Q470 1350 540 1350T610 1460V1560Z" fill="#0b3436"/></g>'+text(540,1480,'✦',80,'#eecd87')}
 ${text(540,1755,'نور الأولين',50,'#efc77c')+text(540,1820,'@nooralawwaleen',34)}</svg>`;
}
if($('#sharedCard')){
 const show=()=>{
  try{
    if(location.hash.length>2400)throw Error();
    const data=JSON.parse(decodeURIComponent(location.hash.slice(1)));
    if(data?.v!==1||typeof data.name!=='string')throw Error();
    $('#sharedCard').innerHTML=poster(data);
  }catch{$('#sharedCard').textContent='رابط البطاقة غير مكتمل.';}
 };
 addEventListener('hashchange',show);show();return;
}
const host=$('#profile'),old=$('#profileCard'),village=$('#profileVillage');
if(!host||!old||!window.atharIdentity)return;
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{};}catch{return {};}};
const ui=document.createElement('div');ui.id='identity';ui.dir='rtl';ui.lang='ar';host.prepend(ui);
const classic=document.createElement('details');classic.className='id-old';
classic.innerHTML='<summary>إعدادات الصورة والحساب</summary>';old.before(classic);classic.append(old);
const titles=['هويتي','إنجازاتي','بيتي','مقتنياتي','إحصائياتي'];
const link=(href,title)=>`<a href="#/${href}">${esc(title)}</a>`;
const button=(cmd,title,on=false)=>`<button type="button" data-iddo="${cmd}" aria-pressed="${on}">${esc(title)}</button>`;
const section=(title,body)=>`<article><h3>${title}</h3>${body}</article>`;
const grid=items=>'<div class="id-grid">'+items.join('')+'</div>';
const tile=(name,val)=>`<div><b>${esc(val)}</b><small>${esc(name)}</small></div>`;
let tab=0,editing=false,sharing=false,failed=false,d,p,world,stats,medals,profile,rank;
function compute(){
 d=window.atharIdentity();p=d.read();
 if(!p.code){p={code:crypto.getRandomValues(new Uint32Array(1))[0].toString(36).toUpperCase(),female:d.gender==='female'};save();}
 const main=read('athar');world=read('athar.world.2');
 const wins=world.wins||{}, adv=window.AtharAdventures;
 stats={cities:cities.filter((_,i)=>wins['city'+i]).length,
 books:(window.ATHAR_DATA?.books||[]).filter(b=>main.bookProgress?.[b.id]==='done').length,
 cases:(window.ATHAR_DATA?.investigations||[]).filter(a=>main.done?.[a.id]).length,
 adventures:adv?adv.adventures.filter(a=>adv.isDone(a.id)).length:0,
 visits:Array.isArray(read('athar.visitJournal.v1'))?new Set(read('athar.visitJournal.v1')).size:0};
 medals=[stats.cities>=5,stats.cases>=3,stats.books>=10,stats.cities===6,d.verified];
 medals.push(medals.every(Boolean));rank=Math.min(4,Math.floor((d.level.num-1)/2));
 profile={v:1,name:clean(p.name)||clean(d.name)||'رحّالة أَثَر',lv:d.level.num,rank,robe:pick(p.robe,4),veil:pick(p.veil,3),female:!!p.female,glasses:!!p.glasses&&(stats.cases>0||rank>0),blue:!!p.blue&&stats.cities>=3};
}
function save(){try{d.save(p);failed=false;}catch{failed=true;}}
function options(){
 const swatches=(k,arr)=>arr.map((c,i)=>`<button type="button" aria-label="${k==='veil'?'غطاء الرأس':'الرداء'} ${i+1}" aria-pressed="${profile[k]===i}" data-iddo="${k}-${i}" style="--sw:${c}"><i></i></button>`).join('');
 return section('تخصيص هويتي',`<label>الاسم المستعار <input id="idAlias" maxlength="28" value="${esc(p.name)}" placeholder="اختر اسمًا"></label>${button('alias','حفظ الاسم')}
 <div class="id-actions">${button('male','عمامة',!p.female)+button('female','حجاب',!!p.female)}</div>
 <p>لون الرداء</p>${swatches('robe',colors)}<p>غطاء الرأس</p>${swatches('veil',cloth)}
 <div class="id-actions">${stats.cases||rank?button('glasses','نظارة',profile.glasses):'<small>تفتح النظارة بعد تحقيق واحد أو المستوى ٣</small>'}
 ${stats.cities>=3?button('blue','غلاف ليلي',profile.blue):'<small>يفتح الغلاف الليلي بعد زيارة ٣ مدن</small>'}</div>
 <small>التخصيص خاص ببطاقة هذا الجهاز.</small>`);
}
function shareUI(){
 return section('مشاركة هويتي',`<p>تظهر الشخصية واللقب والمستوى. اختر ما تضيفه إلى الصورة والرابط.</p>
 ${[['name','الاسم الظاهر'],['stats','النقاط والمدن والكتب'],['medals','الأوسمة'],['stage','رسم البيت ومرحلته']].map(([k,v])=>`<label><input type="checkbox" id="id-${k}"> ${v}</label>`).join('')}
 <p>كل من يملك الرابط يقدر يشوف هذه النسخة. ما تتحدث تلقائيًا ولا يمكن سحب النسخ المرسلة.</p>
 <div class="id-actions">${button('copy','نسخ الرابط')+button('png','حفظ ستوري')+button('send','مشاركة الصورة')}</div>
 <output id="idOut" role="status"></output>`);
}
function body(){
 if(tab===0)return (editing?options():'')+(sharing?shareUI():'')+
 section('مسار الشخصية','<div class="id-road">'+roles.map((r,i)=>`<span class="${rank>=i?'reached':''}"><b>${i*2+1}</b>${r}</span>`).join('')+'</div><small>كل مستويين تضيف علامة ذهبية لزيّ الشخصية.</small>')+missions();
 if(tab===1)return section('معرض الأوسمة · '+medals.filter(Boolean).length+'/6',grid(['زيارة ٥ مدن','٣ تحقيقات مكتملة','إكمال ١٠ كتب','زيارة المدن الست','ربط بيت بحساب موثّق الملكية','جمع الأوسمة الخمسة'].map((rule,i)=>`<div class="id-medal ${medals[i]?'won':''}"><b>${medals[i]?'✓':'◇'}</b>${badges[i]}<small>${rule}</small></div>`)))+passport();
 if(tab===2)return section('بيتي في القرية',d.house?`${d.stage?'<div class="id-home"><canvas width="720" height="360" aria-label="رسم بيتي"></canvas></div>':''}${d.activity?'<small>أيام المشاركة · '+esc(d.activity.days)+'</small>':''}<p>${esc(d.house)} · ${esc(d.district||'الحي قيد التحميل')} ${d.stage?' · المرحلة '+d.stage+'/10':''}</p><div class="id-actions">${link('village/'+encodeURIComponent(d.house),'زيارة بيتي')+link('play/world/room','ترتيب المجلس')+link('my-house','تخصيص البيت')}</div>`:`<p>ما عندك بيت مرتبط هنا بعد.</p>${link('village','اذهب إلى القرية')}`);
 if(tab===3){
 const items=[['rug','بساط قرطبي',10],['sofa','مجلس زمردي',20],['table','طاولة الناسخ',15],['plant','نخلة داخلية',20],['wall','جدار فيروزي',15],['floor','بلاط أخضر',15]];
 return section('خزينة المقتنيات',grid([tile('دراهم العالم',world.balance||0),tile('عملات المغامرات',window.AtharAdventures?.coins()||0),...items.map(([k,n,c])=>tile(n,world.items?.[k]!=null?'مملوك':c+' درهم')),tile('نجمة السوق النادرة',world.wins?.hidden?'مملوكة':'اكتشف سر الحارة'),tile('المفتاح الأسطوري',world.wins?.vault?'مملوك':'افتح الخزانة')])+'<div class="id-actions">'+link('play/world/shop','السوق')+link('play/world/room','رتّب المجلس')+link('my-house','مقتنيات المغامرات')+'</div>');
 }
 return section('نشاطي',grid([tile('أيام متتالية',d.streak),tile('نقاط الخبرة',d.xp),tile('كتب مكتملة',stats.books),tile('تحقيقات',stats.cases),tile('مدن',stats.cities),tile('مغامرات',stats.adventures),tile('بيوت سجّلت زيارتها',stats.visits)]))+missions();
}
function passport(){
 const xy=[[83,22],[60,24],[12,17],[36,65],[51,45],[76,78]];
 return section('جواز السفر · '+stats.cities+'/6','<div class="id-map">'+cities.map((n,i)=>`<a style="left:${xy[i][0]}%;top:${xy[i][1]}%" class="${world.wins?.['city'+i]?'visited':''}" href="#/play/world/city/${i}">${world.wins?.['city'+i]?'✓ ':''}${n}</a>`).join('')+'</div><small>خريطة رمزية. افتح المدن المتبقية لجمع الأختام.</small>'+link('play/world/passport','الجواز ومشاركة الأختام'));
}
function missions(){
 const now=new Date(),date=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000,week=Math.floor((date+3)/7);
 const total=world.period===week?Object.keys(world.week||{}).length:0;
 return section('مهماتي',grid([tile('صندوق اليوم',world.last===date?'تم الاستلام':'١٠ دراهم'),tile('ألعاب الأسبوع',Math.min(3,total)+'/3')])+'<div class="id-actions">'+link('play/world/rewards','الموسم والمكافآت')+link('play/world/games','ابدأ تحدّيًا')+link('play/world/district','مهمات الحارة')+'</div>');
}
function render(){
 if(!location.hash.startsWith('#/profile')||document.documentElement.lang==='en'){host.classList.remove('id-on');ui.hidden=true;classic.open=true;village.hidden=false;
 classic.firstChild.textContent=document.documentElement.lang==='en'?'Profile settings':'إعدادات الصورة والحساب';
 return;}
 const typed=editing?$('#idAlias')?.value:null;
 compute();ui.hidden=false;if(!host.classList.contains('id-on'))classic.open=false;
 host.classList.add('id-on');village.hidden=tab!==2;
 const level=d.level,joined=d.joined?new Date(d.joined).toLocaleDateString('ar-EG'):'';
 const area=['ansar','souq','bir','nakhil','baghdad'].indexOf(d.area);
 ui.innerHTML=`<div class="id-banner ${profile.blue?'night':''}" style="--pos:${area<0?50:area*25}%">
 <div class="id-main"><div class="id-portrait">${avatar(profile)}</div><div><small>${esc(d.district||'أَثَر')} ${esc(d.country)}</small><h2>${esc(profile.name)}</h2><b>${roles[rank]} · المستوى ${level.num}</b></div></div>
 <div class="id-line"><span>${d.xp} XP</span><span>${level.next?(level.next[0]-d.xp)+' نقطة للتالي':'أعلى مستوى'}</span></div>
 <progress max="${level.next?level.next[0]-level.floor:1}" value="${level.next?d.xp-level.floor:1}"></progress>
 <small>رقم البطاقة المحلية ${esc(p.code)} ${joined?' · انضممت '+esc(joined):''}</small>
 <div class="id-actions">${button('edit','تخصيص الشخصية',editing)+button('share','مشاركة هويتي',sharing)}</div></div>
 <nav aria-label="أقسام هويتي">${titles.map((n,i)=>button('tab-'+i,n,tab===i)).join('')}</nav>
 ${failed?'<p>تعذّر حفظ التخصيص على الجهاز.</p>':''}${body()}`;
 if(tab===2)d.renderHouse($('#identity canvas'));
 if(typed!=null&&$('#idAlias'))$('#idAlias').value=typed;
}
async function share(op){
 const check=k=>$('#id-'+k).checked;
 const card={...profile,name:check('name')?profile.name:'رحّالة أَثَر'};
 if(check('stats'))Object.assign(card,{stats:true,xp:d.xp,books:stats.books,cities:stats.cities});
 if(check('medals'))card.medals=medals;
 if(check('stage'))card.stage=d.stage;
 const out=$('#idOut');
 if(op==='copy'){
  const url=new URL('card.html',location.href);url.hash=encodeURIComponent(JSON.stringify(card));
  try{await navigator.clipboard.writeText(url.href);out.textContent='تم نسخ الرابط';}
  catch{out.innerHTML='<input readonly aria-label="رابط البطاقة">';out.firstChild.value=url.href;out.firstChild.select();}
  return;
 }
 const img=new Image(),url=URL.createObjectURL(new Blob([poster(card)],{type:'image/svg+xml'}));
 try{
  img.src=url;await img.decode();
  const c=document.createElement('canvas');c.width=1080;c.height=1920;c.getContext('2d').drawImage(img,0,0);
  const blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'));
  const file=new File([blob],'athar-identity.png',{type:'image/png'});
  if(op==='send'&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file]});return;}catch(e){if(e.name==='AbortError')return;}
  }
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }catch{out.textContent='تعذّر إنشاء الصورة.';}finally{URL.revokeObjectURL(url);}
}
ui.onclick=e=>{
 const b=e.target.closest('[data-iddo]');if(!b)return;
 const [k,val]=b.dataset.iddo.split('-');
 if(['copy','send','png'].includes(k)){share(k);return;}
 if(k==='tab'){tab=Number(val);editing=sharing=false;}
 else if(k==='edit'||k==='share'){tab=0;editing=k==='edit'&&!editing;sharing=k==='share'&&!sharing;}
 else{
  if(k==='alias')p.name=clean($('#idAlias').value).trim();
  if(k==='female'||k==='male')p.female=k==='female';
  if(['robe','veil'].includes(k))p[k]=Number(val);
  if(['glasses','blue'].includes(k))p[k]=!p[k];
  save();
 }
 render();
 if((k==='share'&&sharing)||(k==='edit'&&editing))ui.querySelector('article').scrollIntoView({block:'start',behavior:'instant'});
 ui.querySelector('[data-iddo="'+b.dataset.iddo+'"]')?.focus({preventScroll:true});
};
new MutationObserver(()=>{
 if(d && window.atharIdentity().read().code!==p.code){editing=sharing=false;tab=0;}
 if(!editing&&!sharing)render();
}).observe(old,{childList:true});
new MutationObserver(()=>{if(!editing&&!sharing)render();}).observe(village,{childList:true});
addEventListener('hashchange',()=>{editing=sharing=false;render();});
new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
render();
})();
