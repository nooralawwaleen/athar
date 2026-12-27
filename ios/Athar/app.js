'use strict'
const $=s=>document.querySelector(s)
const state=JSON.parse(localStorage.getItem('athar1')||'{}')
const save=()=>localStorage.setItem('athar1',JSON.stringify(state))
const t=(a,b)=>state.en?b:a
const paths={
 home:'M3 10 12 3 21 10V21H15V14H9V21H3Z',
 book:'M12 6Q8 3 2 5V20Q8 18 12 21Q16 18 22 20V5Q16 3 12 6V21',
 heart:'M12 21C-8 8 7-2 12 7C17-2 32 8 12 21Z',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 6v6l4 2',
 settings:'M3 7h5m4 0h9M8 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M3 17h10m4 0h4m-8 0a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
 bead:'M12 18a8 8 0 1 1 .1 0M12 18v4m-3 0 3-4 3 4M9 10h6m-3-3v6',
 back:'M9 5l7 7-7 7', mark:'M6 3h12v18l-6-5-6 5Z',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1'}
function icon(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'" '+(k==='back'&&state.en?'transform="translate(24) scale(-1 1)"':'')+'/></svg>'}
const label=o=>t(o.ar,o.en)
const btn=(a,x,c='',aria='')=>'<button data-a="'+a+'" class="'+c+'" '+(aria?'aria-label="'+aria+'"':'')+'>'+x+'</button>'
const badge=x=>'<span class="badge">'+x+'</span>'
const txt=(x,y='')=>'<span class="grow">'+x+'<small>'+y+'</small></span>'
const list=x=>'<div class="list">'+x+'</div>'
const row=(a,k,x,y,end='‹')=>btn(a,badge(k)+txt(x,y)+'<span class="gold">'+end+'</span>','row')
const option=(key,title,values,sel)=>'<label>'+title+'<select data-k="'+key+'">'+values.map((x,i)=>'<option value="'+i+'" '+(sel===i?'selected':'')+'>'+x+'</option>').join('')+'</select></label>'
let screenId='home',idx=0,verse=0,city,day,minutes,next,times,folder
const clock=m=>[Math.floor(m/60),m%60].map(n=>String(n).padStart(2,'0')).join(':')
function refresh(){
 city=cities[state.city||0]
 const now=new Date()
 const parts=(d,z,cal='gregory')=>Object.fromEntries(new Intl.DateTimeFormat('en-GB',{calendar:cal,timeZone:z,year:'numeric',month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(d).map(p=>[p.type,+p.value]))
 const cur=parts(now,city.tz)
 day=[cur.year,cur.month,cur.day].join('-')
 minutes=cur.hour*60+cur.minute
 function schedule(delta){
  const mid=new Date(Date.UTC(cur.year,cur.month-1,cur.day+delta,12))
  const c=parts(mid,city.tz)
  const method=['auto','uae','ummalqura','mwl','egyptian','karachi'][state.method||0]
  const out=computePrayerTimes({...city,...c,tzOffset:(c.hour-12)*60+c.minute,method:method==='auto'?({'Asia/Dubai':'uae','Asia/Riyadh':'ummalqura','Africa/Cairo':'egyptian'}[city.tz]||'mwl'):method,madhab:state.asr?'hanafi':'shafi',hijriMonth:parts(mid,city.tz,'islamic-umalqura').month})
  return ['fajr','sunrise','dhuhr','asr','maghrib','isha'].map((k,i)=>({i,m:out[k]+1440*delta,name:t(['الفجر','الشروق','الظهر','العصر','المغرب','العشاء'],['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'])[i]}))
 }
 getTimes=schedule;times=schedule(0)
 next=times.find(x=>x.i!==1&&x.m>minutes)||schedule(1)[0]
 folder=minutes<900?0:1
 if(state.day!==day){state.day=day;state.counts={};save()}
}
function dateLabel(){return new Intl.DateTimeFormat(t('ar-SA','en-GB'),{calendar:'islamic-umalqura',weekday:'long',day:'numeric',month:'long',timeZone:city.tz}).format(new Date())}
function header(title,back,sub=''){return '<header>'+(back?btn(back,icon('back'),'round',t('رجوع','Back')):'')+txt('<h1>'+title+'</h1>',sub)+(screenId==='settings'?'':btn('settings',icon('settings'),'round',t('الإعدادات','Settings')))+'</header>'}
function hero(){
 return '<section class="hero"><img class="art" alt="" src="sky.svg"><div><small>'+label(city)+' · '+t('الصلاة القادمة','Next prayer')+'</small><h1>'+next.name+'</h1><span class="time" dir="ltr">'+clock(next.m%1440)+'</span><small>'+t('المتبقي ','In ')+'<bdi>'+clock(next.m-minutes)+'</bdi></small>'+btn(screenId==='home'?'prayer':'settings',screenId==='home'?t('كل المواقيت','Prayer times'):t('تغيير المدينة','Change city'))+'</div></section>'
}
function home(){
 let s=quran[state.sura||0],v=state.verse||0
 const tile=(a,k,x,y)=>btn(a,badge(icon(k))+x+'<small>'+y+'</small>','tile')
 return header(t('أَثَر','Athar'),null,dateLabel())+hero()+'<h2>'+t('وِرد اليوم','Daily reading')+'</h2>'+list(row('read '+(s.id-1)+' '+v,icon('book'),label(s),t('الآية ','Verse ')+(v+1),t(state.sura==null?'ابدأ':'متابعة',state.sura==null?'Read':'Resume')))+'<h2>'+t('لحظات مع أَثَر','Daily essentials')+'</h2><div class="grid">'+tile('group '+folder,'sun',label(dhikr[folder]),progress(folder))+tile('counter','bead',t('المسبحة','Tasbih'),t('العدّاد ','Count ')+(state.bead||0))+'</div>'
}
function prayer(){
 return header(t('مواقيت الصلاة','Prayer times'),null,dateLabel())+hero()+'<h2>'+label(city)+'</h2>'+list(times.map(x=>'<div class="row '+(x.m===next.m?'on':'')+'">'+icon(x.i===1?'sun':'clock')+txt(x.name)+'<b dir="ltr">'+clock(x.m)+'</b></div>').join(''))+'<p class="sub">'+t('المواقيت تقريبية بحسب المدينة المختارة. راجع تقويم مسجدك.','Estimates for the selected city. Check your local mosque timetable.')+'</p>'
}
function norm(s){return s.normalize('NFKD').toLowerCase().replace(/[\u064b-\u065f\u0670\u06d6-\u06edـ]/g,'').replace(/ٱ/g,'ا')}
function suras(query=''){
 const q=norm(query.trim())
 return quran.filter(s=>norm(s.ar+' '+s.en).includes(q)||String(s.id)===q).map(s=>row('read '+(s.id-1),s.id,label(s),s.verses.length+t(' آية',' verses'))).join('')||'<p class="row">'+t('لا توجد نتائج','No results')+'</p>'
}
function book(){
 return header(t('القرآن الكريم','Quran'),null,t('١١٤ سورة · متاح بلا إنترنت','114 surahs · Offline'))+(state.sura!=null?list(row('read '+state.sura+' '+state.verse,icon('mark'),label(quran[state.sura]),t('متابعة من آية ','Resume at verse ')+(state.verse+1))):'')+'<input type="search" id="find" placeholder="'+t('اسم السورة أو رقمها','Surah name or number')+'"><div class="list" id="results">'+suras()+'</div>'
}
function read(){
 const s=quran[idx]
 return header(label(s),'book',s.verses.length+t(' آية',' verses'))+'<p class="sub">'+t('اضغط على العلامة لحفظ موضع القراءة','Tap the bookmark to save your place')+'</p>'+s.verses.map((x,i)=>'<article id="v'+i+'"><div class="flex">'+badge(i+1)+btn('pin '+i,icon('mark')+(state.sura===idx&&state.verse===i?t(' محفوظ',' Saved'):''),'roundMark '+(state.sura===idx&&state.verse===i?'pin':''),t('حفظ الموضع','Bookmark'))+'</div><div class="verse">'+x+'</div></article>').join('')+(idx<113?btn('read '+(idx+1),t('السورة التالية','Next surah'),'primary'):'')
}
function progress(i){
 let sum=0,n=0
 dhikr[i].items.forEach((a,j)=>{sum+=a.n;n+=state.counts[i+'-'+j]||0})
 return '<bdi>'+n+' / '+sum+'</bdi>'
}
function heart(){
 return header(t('الأذكار','Adhkar'),null,dateLabel())+list(dhikr.map((g,i)=>row('group '+i,icon(i<2?'sun':'heart'),label(g),progress(i))).join(''))
}
function group(){
 const g=dhikr[idx]
 return header(label(g),'heart',progress(idx))+g.items.map((a,i)=>{
 const n=state.counts[idx+'-'+i]||0
 return '<article><small>'+ (t(a.tAr,a.tEn)||'')+'</small><div class="verse">'+a.ar+'</div>'+t('','<p>'+a.en+'</p>')+'<small>'+t(a.srcAr,a.srcEn)+'</small><progress value="'+n+'" max="'+a.n+'"></progress><div class="flex">'+btn('count '+i,(n===a.n?'✓ ':t('تكرار ','Count '))+'<bdi>'+n+' / '+a.n+'</bdi>','primary')+btn('undo '+i,'↶','round',t('تراجع','Undo'))+'</div></article>'}).join('')
}
function counter(){return header(t('المسبحة','Tasbih'),'home')+'<section class="center"><h2>'+t('سُبْحَانَ اللَّهِ وَبِحَمْدِهِ','Glory and praise be to Allah')+'</h2>'+btn('add',state.bead||0,'counter')+'<p>'+t('اضغط على الدائرة للتسبيح','Tap the circle to count')+'</p>'+btn('minus',t('تراجع','Undo'))+btn('zero',t('تصفير','Reset'))+'</section>'}
function settings(){
 return header(t('الإعدادات','Settings'),'more')+option('city',t('المدينة','City'),cities.map(label),state.city||0)+option('method',t('طريقة الحساب','Calculation'),[t('تلقائي حسب المدينة','By city'),t('الإمارات','UAE'),t('أم القرى','Umm al-Qura'),t('رابطة العالم الإسلامي','MWL'),t('المصرية','Egyptian'),t('كراتشي','Karachi')],state.method||0)+option('asr',t('العصر','Asr'),[t('ظل واحد','Standard'),t('ظلّان · حنفي','Hanafi')],state.asr||0)+option('theme',t('المظهر','Appearance'),[t('حسب الجهاز','System'),t('نهاري','Light'),t('ليلي','Dark')],state.theme||0)+option('size',t('حجم خط القراءة','Reading size'),[t('عادي','Normal'),t('كبير','Large'),t('كبير جدًا','Extra large')],state.size||0)+option('en','اللغة · Language',['العربية','English'],state.en||0)+'<article><b>أَثَر · 4.0</b><p class="sub">'+t('النص القرآني من AlQuran Cloud بالخط العثماني والتفسير الميسّر وترجمة بيكثال. الأربعون النووية من Hadith API. الأذكار من مكتبة أثر، والمصدر أسفل كل ذكر. إعداداتك وعلامة القراءة تبقى على جهازك.','Quran text from AlQuran Cloud (Uthmani, Muyassar & Pickthall). Nawawi via Hadith API. Adhkar from Athar with individual sources. Preferences and bookmark stay on this device.')+'</p></article>'
}
const views={home,book,heart,prayer,settings,read,group,counter}
function render(keep=false){
 let y=scrollY
 if(player){player.pause();player=null}
 refresh()
 let doc=document.documentElement
 doc.lang=t('ar','en');doc.dir=t('rtl','ltr')
 doc.classList.toggle('dark',state.theme===2||(!state.theme&&matchMedia('(prefers-color-scheme:dark)').matches))
 doc.style.setProperty('--size',[25,30,36][state.size||0]+'px')
 $('main').innerHTML=views[screenId]()
 decorate(doc);if(screenId==="folio")fitPages();draw();const active=activePage()
 $('nav').innerHTML=['home','book','prayer','heart','more'].map((k,i)=>btn(k,icon(k)+t(['اليوم','القرآن','الصلاة','الأذكار','المزيد'],['Today','Quran','Prayer','Adhkar','More'])[i],k===active?'on':'')).join('')
 window.scrollTo(0,keep?y:0)
 if(!keep&&screenId==='read'&&verse)$('#v'+verse)?.scrollIntoView()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return
 const [a,n,v]=b.dataset.a.split(' ')
 if(action4(a,n,b)||paperAction(a,n,b)||handle(a,n,v,b))return; if(views[a]){screenId=a;idx=+n||0;verse=+v||0;render();return}
 if(a==='pin'){state.sura=idx;state.verse=+n}
 if(a==='count'||a==='undo'){
  refresh()
  const k=idx+'-'+n
  state.counts[k]=Math.max(0,Math.min(dhikr[idx].items[n].n,(state.counts[k]||0)+(a==='count'?1:-1)))
 }
 if(a==='add'||a==='minus')state.bead=Math.max(0,(state.bead||0)+(a==='add'?1:-1))
 if(a==='zero'){if(!b.dataset.sure){b.textContent=t('تأكيد التصفير؟','Confirm reset?');b.dataset.sure=1;return}state.bead=0}
 save();render(true)
})
document.addEventListener('input',e=>{if(e.target.id==='find')search(e.target.value)})
document.addEventListener('change',e=>{if(e.target.dataset.k){state[e.target.dataset.k]=+e.target.value;save();render(true)}})
function update(){if(['home','prayer'].includes(screenId)&&minutes!==currentMinute())render(true)}
setInterval(()=>tick(),1000);document.addEventListener('visibilitychange',update)
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',()=>render(true))
