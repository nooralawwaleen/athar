'use strict'
let getTimes,tab=0,calDay=0,hidden=false,readerMode=0,query='',answer=-1,player,paid=0
paths.prayer=paths.clock
paths.more='M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
paths.star='M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z'
paths.arrow='M3 21 12 2l9 19-9-5z'
paths.play='M6 3l14 9-14 9z'
paths.check='M4 13l5 5L20 6'
paths.lock='M5 10H19V21H5ZM8 10V7a4 4 0 0 1 8 0v3'
const trial=!window.webkit?.messageHandlers?.atharStore
const plan=()=>trial?(state.demo||0):paid
const names=()=>[t('مجاني','Free'),t('بلس','Plus'),t('برو','Pro')]
const features=[
 ['book','book','القرآن والبحث','Quran & search'],['prayer','clock','الصلاة والتقويم','Prayer & calendar'],['heart','heart','الأذكار','Adhkar'],['counter','bead','المسبحة','Tasbih'],['qibla','arrow','اتجاه القبلة','Qibla'],['duas','heart','الدعاء والأسماء','Duas & Names'],['library','book','مكتبة أَثَر','Library'],['hadith','book','الأربعون النووية','Nawawi'],['tools','more','مواقيت الليل والصيام','Night & fasting'],['profile','check','متابعة يومية','Daily tracker'],['meaning','book','التفسير والترجمة','Verse meanings'],['audio','play','تلاوة آية','Recitation'],
 ['saved','mark','محفوظاتي وملاحظاتي','Saved & notes'],['khatm','book','خطة ختمة','Reading plan'],['self','heart','أدعيتي الخاصة','Personal duas'],['styles','settings','ثيمات وتخصيص','Themes & layout'],['review','check','اختبار الحفظ','Memorization'],['games','star','تحدي المعرفة','Quiz'],
 ['art','star','استوديو البطاقات','Card studio'],['quiet','sun','سكينة وخلوة','Focus'],['guide','clock','رفيقي اليومي','Daily companion'],['garden','star','غرس العلم','Learning garden'],['atlas','arrow','أطلس القصص','Story atlas'],['loop','play','تكرار التلاوة','Audio loops']]
const need=i=>i<12?0:i<18?1:2
const title=i=>features[i][state.en?3:2]
const feat=i=>row(features[i][0],icon(features[i][1]),title(i),'',plan()<need(i)?icon('lock')+' '+names()[need(i)]:'‹')
const box=(x,y='')=>'<article>'+x+(y?'<small>'+y+'</small>':'')+'</article>'
const head=i=>header(title(i),'more',names()[need(i)])
const chips=(a,k,sel)=>'<div class="chips">'+a.map((x,i)=>btn(k+' '+i,x,i===sel?'on':'')).join('')+'</div>'
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const daily=()=>Math.floor(Date.UTC(...day.split('-').map((x,i)=>i===1?x-1:+x))/86400000)
const start=quran.map((_,i)=>quran.slice(0,i).reduce((m,x)=>m+x.verses.length,0))
function pos(id){let i=start.findLastIndex(x=>x<=id);return [i,id-start[i]]}
function address(id){const [i,j]=pos(id);return label(quran[i])+' · '+(j+1)}
function ayah(id){const [i,j]=pos(id);return quran[i].verses[j]}
function jump(id){return 'read '+pos(id).join(' ')}
const savedId=()=>start[state.sura||0]+(state.verse||0)
const currentMinute=()=>{let d=new Date().toLocaleTimeString('en-GB',{timeZone:city.tz,hourCycle:'h23'}).split(':');return +d[0]*60+(+d[1])}
function tick(){
 if(!['home','prayer'].includes(screenId))return
 update()
 if($('#ticker'))$('#ticker').textContent=clock(Math.floor(((next.m-minutes)*60-new Date().getSeconds())/60))+':'+String(59-(new Date().getSeconds()+59)%60).padStart(2,'0')
}
function activePage(){return ['home','heart','prayer','book'].includes(screenId)?screenId:({group:'heart',read:'book',saved:'book',qibla:'prayer'})[screenId]||'more'}
function decorate(doc){
 doc.dataset.style=plan()>0?state.palette||0:0
 doc.dataset.page=screenId
 doc.dataset.phase=minutes<times[1].m||minutes>=times[5].m?'night':minutes<times[2].m?'dawn':minutes<times[4].m-60?'sun':'dusk'
 doc.classList.toggle('large',!!state.large)
}
function more(){
 return header(t('المزيد','More'),null,t('أدواتك في مكان واحد','Your tools'))+list(row('plans',icon('star'),t('باقات أَثَر','Athar plans'),trial?t('معاينة بدون دفع','Preview • no payment'):'StoreKit',names()[plan()]))+[0,1,2].map(n=>'<h2>'+names()[n]+'</h2><div class="catalog">'+features.map((_,i)=>n===need(i)?feat(i):'').join('')+'</div>').join('')
}
function plans(){
 return header(t('باقات أَثَر','Athar plans'),'more')+box(trial?t('معاينة تجريبية على جهازك. التبديل لا ينشئ اشتراكًا ولا يخصم أي مبلغ.','Local preview only. No subscription or charges.') :t('تدار الاشتراكات عبر حساب Apple.','Subscriptions managed by Apple.'))+'<div class="plans">'+names().map((x,i)=>'<article class="'+(i===plan()?'chosen':'')+'"><h1>'+x+' · '+[50,75,100][i]+'%</h1><small>'+[12,18,24][i]+' / 24</small><progress max="24" value="'+[12,18,24][i]+'"></progress><p>'+(i?t('كل ما سبق مع ','Previous features plus '):'')+features.map((f,j)=>need(j)===i?title(j):'').filter(Boolean).join(' · ')+'</p>'+ (plan()===i?'<b>'+t('الباقة الحالية','Current')+'</b>':trial?btn('tier '+i,t('معاينة ','Preview ')+x,'primary'):i?btn('buy '+i,esc(prices[i]||t('غير متاح حاليًا','Unavailable')),'primary'):'')+'</article>').join('')+'</div>'+(trial?'':btn('restore',t('استعادة المشتريات','Restore purchases')))+'<p id="status"></p>'
}
function banner(){
 
 return '<section class="hero"><img class="art" alt="" src="sky.svg"><div><small>'+label(city)+' · '+t('الصلاة القادمة','Next prayer')+'</small><h1>'+next.name+'</h1><span class="time" dir="ltr">'+clock(next.m%1440)+'</span><small>'+t('بعد ','In ')+'<bdi id="ticker">'+clock(next.m-minutes)+'</bdi></small>'+btn(screenId==='home'?'prayer':'settings',screenId==='home'?t('المواقيت','All times'):t('تغيير المدينة','Change city'))+'</div></section>'
}
function dashboard(){
 let id=savedId(),b=db.benefits[daily()%db.benefits.length],a=[0,103,296,6214,623,6150,6178][daily()%7]
 let cards=[list(row(jump(id),icon('book'),address(id),t('ورد القراءة','Resume reading'),t('اقرأ','Read'))),'<div class="grid">'+[2,3,4,6].map(i=>btn(i===2?'group '+folder:features[i][0],badge(icon(features[i][1]))+(i===2?label(dhikr[folder]):title(i))+'<small>'+(i===2?progress(folder):i===3?(state.bead||0):'')+'</small>','tile')).join('')+'</div>',box('<small>'+t('آية اليوم','Today’s verse')+'</small><p class="verse">'+ayah(a)+'</p>'+btn(jump(a),address(a),'gold')),box('<small>'+t('من مكتبة أَثَر','From Athar')+'</small><p class="verse">'+b.text+'</p>',b.source)]
 let order=plan()&&state.order?[2,0,1,3]:[0,1,2,3]
 return header(t('أَثَر','Athar'),null,dateLabel())+'<div class="dashboard"><section>'+banner()+'<div class="strip">'+times.filter(x=>x.i!==1).map(x=>btn('prayer',x.name+'<small dir="ltr">'+clock(x.m)+'</small>',x.m===next.m?'on':'')).join('')+'</div>'+cards[order[0]]+'</section><section>'+order.slice(1).map(i=>plan()&&state['hide'+i]?'':cards[i]).join('')+'</section></div>'
}
function prayerPage(){
 const [y,m,k]=day.split('-').map(Number)
 const date=new Date(Date.UTC(y,m-1,k+calDay,12))
 let rows=getTimes(calDay)
 return header(t('الصلاة','Prayer'),null,dateLabel())+'<div class="dashboard"><section>'+banner()+list(feat(4)+feat(8)+feat(9))+'</section><section><div class="flex">'+btn('date -1','−','round')+btn('today',date.toLocaleDateString(t('ar-EG','en-GB'),{month:'long',day:'numeric',weekday:'long',timeZone:'UTC'}))+btn('date 1','+','round')+'</div>'+list(rows.map(x=>'<div class="row '+(!calDay&&x.m===next.m?'on':'')+'">'+icon(x.i===1?'sun':'clock')+txt(x.name)+'<b dir="ltr">'+clock(x.m)+'</b></div>').join(''))+'<small>'+t('مواقيت تقريبية بحسب المدينة. اضغط التاريخ للعودة لليوم.','Estimated city times. Tap date for today.')+'</small>'+btn('month',t('جدول ٣٠ يومًا','30 day timetable'),'primary')+'</section></div>'
}
function month(){return header(label(city),'prayer')+'<div class="table">'+Array.from({length:30},(_,i)=>{let [y,m,k]=day.split('-').map(Number);return '<div class="row"><b>'+new Date(Date.UTC(y,m-1,k+i)).toISOString().slice(5,10)+'</b>'+getTimes(i).filter(x=>x.i!==1).map(x=>'<small>'+x.name+'<br>'+clock(x.m)+'</small>').join('')+'</div>'}).join('')+'</div>'}
function qibla(){
 const rad=Math.PI/180,lon=(39.8262-city.lng)*rad,lat=city.lat*rad
 let bearing=(Math.atan2(Math.sin(lon),Math.cos(lat)*Math.tan(21.4225*rad)-Math.sin(lat)*Math.cos(lon))/rad+360)%360
 return head(4)+box('<div class="center">'+label(city)+'<div class="dial"><b>N</b><span style="transform:rotate('+bearing+'deg)">'+icon('arrow')+'</span></div><h1>'+bearing.toFixed(1)+'°</h1></div>',t('من مركز المدينة باتجاه عقارب الساعة من الشمال الحقيقي. وجّه أعلى الجهاز للشمال يدويًا. ليست بوصلة حية.','City-center bearing clockwise from true north. Align north manually. No sensor tracking.'))+btn('settings',t('تغيير المدينة','City'),'primary')
}
function tools(){
 const dawn=getTimes(1)[0].m+1440
 return head(8)+box(label(city)+' · '+dateLabel())+list([['بداية الثلث الأخير','Last third',Math.round(dawn-(dawn-times[4].m)/3)%1440],['فجر الغد','Tomorrow’s Fajr',dawn%1440],['مغرب اليوم','Sunset',times[4].m]].map(([x,y,z])=>row('prayer',icon('clock'),t(x,y),'',clock(z))).join(''))
}
const normal=x=>norm(x).replace(/[^ء-ي0-9a-z]/g,'')
const index=db.meta.map((_,i)=>normal(ayah(i)))
function search(q){
 query=q;let term=normal(q),ids=[]
 if(term.length>=2)index.forEach((x,i)=>{if(x.includes(term))ids.push(i)})
 $('#results').innerHTML=suras(q)+(ids.length?'<h2>'+t('الآيات','Verses')+' · '+ids.length+'</h2>'+ids.slice(0,100).map(i=>row(jump(i),icon('book'),address(i),ayah(i).slice(0,90))).join(''):'')
}
const groupIds=[1,0,2].map((k,n)=>db.meta.map((x,i)=>i&&x[k]===db.meta[i-1][k]?-1:i).filter(i=>i>=0&& (n!==2||(db.meta[i][2]-1)%4===0)))
function libraryBook(){
 const labels=t(['السور','الأجزاء','الصفحات','الأحزاب'],['Surahs','Juz','Pages','Hizb'])
 return header(t('القرآن الكريم','Quran'),null,t('بحث في السور والآيات','Search surahs and verses'))+list(row(jump(savedId()),icon('mark'),address(savedId()),t('متابعة','Read')))+chips(labels,'tab',tab)+(tab===2?'<div class="flex"><input id="page" type="number" min="1" max="604" placeholder="1 – 604">'+btn('goPage',t('انتقال','Go'))+'</div>':'')+(tab?list(groupIds[tab-1].map((i,j)=>row(jump(i),j+1,address(i),labels[tab])).join('')):'<input id="find" type="search" placeholder="'+t('ابحث باسم السورة أو بكلمات الآية','Surah or Arabic verse')+'"><div class="list" id="results">'+suras()+'</div>')
}
function verseView(){
 const s=quran[idx]
 return header(label(s),'book',s.verses.length+t(' آية',' verses'))+chips(t(['النص','التفسير','English','مراجعة'],['Text','Tafsir','English','Review']),'reading',readerMode)+s.verses.map((x,i)=>{
 let id=start[idx]+i,m=db.meta[id],mark=state.sura===idx&&state.verse===i
 return '<article id="v'+i+'"><div class="flex">'+badge(i+1)+'<small>'+t('ص ','p. ')+m[0]+t(' · جزء ',' · Juz ')+m[1]+'</small>'+btn('pin '+i,icon('mark')+(mark?' ✓':''),mark?'pin':'',t('علامة','Bookmark'))+'</div>'+(readerMode===3?'<details><summary>'+t('إظهار الآية','Reveal')+'</summary>':'')+'<div class="verse">'+x+'</div>'+(readerMode===3?'</details>':readerMode===1?'<p dir="rtl">'+db.taf[id]+'</p><small>التفسير الميسّر</small>':readerMode===2?'<p dir="ltr">'+db.eng[id]+'</p><small>Pickthall</small>':'')+'<div class="actions">'+btn('listen '+id,icon('play'),'',t('استماع','Listen'))+btn('fav '+id,icon('star')+(state.favs?.[id]?' ✓':''),'gold',t('حفظ','Save'))+btn('note '+id,t('تدوين','Note'))+btn('card '+id,t('بطاقة','Card'))+'</div><div id="audio'+id+'"></div>'+(plan()&&state.notes?.[id]?box(esc(state.notes[id])):'')+'</article>'}).join('')+(idx<113?btn('read '+(idx+1),t('السورة التالية','Next surah'),'primary'):'')
}
const reciters=['ar.alafasy','ar.abdulbasitmurattal','ar.husary']
function listen(id,loop=false){
 if(player){player.pause();player.remove()}
 let el=$('#audio'+id);if(!el)return
 player=new Audio();player.controls=true;player.loop=loop;player.src='https://cdn.islamic.network/quran/audio/128/'+reciters[state.voice||0]+'/'+(id+1)+'.mp3'
 el.replaceChildren(player)
 player.onerror=()=>el.textContent=t('تعذّر التشغيل. تحقق من الإنترنت أو غيّر القارئ.','Audio unavailable. Check your connection or change reciter.')
 player.play().catch(()=>{})
}
function readings(){return head(screenId==='loop'?23:11)+option('voice',t('القارئ','Reciter'),['مشاري العفاسي','عبد الباسط عبد الصمد','محمود خليل الحصري'],state.voice||0)+box(address(savedId())+'<p class="verse">'+ayah(savedId())+'</p><div id="audio'+savedId()+'"></div>',t('الآية المحفوظة · يحتاج إنترنت','Bookmarked verse · Online'))+btn('playback',t('تشغيل','Play'),'primary')+btn('book',t('اختيار علامة جديدة','Change bookmark'))}
function saved(){let ids=[...new Set([...Object.keys(state.favs||{}),...Object.keys(state.notes||{})])]
 return head(12)+(ids.length?list(ids.map(i=>row(jump(+i),icon('mark'),address(+i),esc(state.notes?.[i]||ayah(+i).slice(0,80)))).join('')):box(t('اضغط النجمة بجانب الآية.','Star a verse to save it.')))}
function khatm(){
 let days=[7,15,30,60][state.duration||0],elapsed=Math.min(days,Math.max(1,daily()-(state.began??daily())+1)),end=Math.ceil(elapsed*604/days)
 return head(13)+option('duration',t('المدة بالأيام','Days'),[7,15,30,60],state.duration||0)+box(t('هدف اليوم حتى الصفحة ','Read through page ')+end+'<progress value="'+db.meta[savedId()][0]+'" max="604"></progress>',t('حسب آخر علامة قراءة','Based on bookmark'))+btn(jump(savedId()),t('متابعة القراءة','Continue'),'primary')+btn('begin',state.began?t('إعادة البدء من اليوم','Restart today'):t('ابدأ اليوم','Start today'))
}
function profile(){
 return head(9)+box(dateLabel(),t('متابعة شخصية على هذا الجهاز','Private to this device'))+list(times.filter(x=>x.i!==1).map(x=>row('done '+x.i,icon(state.checks?.[day]?.[x.i]?'check':'clock'),x.name,clock(x.m),state.checks?.[day]?.[x.i]?'✓':'○')).join(''))+box(t('أذكار الصباح ','Morning ')+progress(0)+'<br>'+t('أذكار المساء ','Evening ')+progress(1))+btn('plans',names()[plan()],'primary')
}
function duas(){return head(5)+db.duas.map(a=>box('<b>'+t(a.tAr,a.tEn)+'</b><p class="verse">'+a.ar+'</p>',t(a.srcAr,a.srcEn))).join('')+'<h2>'+t('الأسماء الحسنى','Names')+'</h2>'+list(db.names.map(([i,x,y,z])=>'<div class="row">'+badge(i)+txt(x,y+' · '+z)+'</div>').join(''))}
function library(){return head(6)+list(row('claims',icon('book'),t('تحقّق من الروايات','Story checks')))+db.library.map(x=>box('<h2>'+x.title+'</h2><p>'+x.body+'</p>',x.source)).join('')+'<h2>'+t('فوائد','Reflections')+'</h2>'+db.benefits.map(x=>box('<b>'+x.text+'</b><p>'+x.meaning+'</p>',x.source)).join('')}
function hadith(){return head(7)+db.naw.map((x,i)=>box('<details><summary>'+(i+1)+' · '+x.slice(0,65)+'…</summary><p class="verse">'+x+'</p></details>','الأربعون النووية · '+(i+1))).join('')}
function selfPage(){return head(14)+'<textarea maxlength="800" id="own" placeholder="'+t('اكتب دعاءك','Write here')+'"></textarea>'+btn('write',t('إضافة','Add'),'primary')+(state.personal||[]).map((x,i)=>box(esc(x)+btn('delete '+i,t('حذف','Delete')))).join('')}
function styles(){return head(15)+option('palette',t('اللون','Palette'),t(['زمرد','بحر','بنفسج','تمر','ورد','زيتون'],['Emerald','Ocean','Violet','Date','Rose','Olive']),state.palette||0)+option('order',t('أول بطاقة','First card'),[t('ورد','Reading'),t('آية','Verse')],state.order||0)+[1,3].map(i=>option('hide'+i,i===1?t('اختصارات','Shortcuts'):t('فائدة','Reflection'),[t('إظهار','Show'),t('إخفاء','Hide')],state['hide'+i]||0)).join('')}
function review(){return head(16)+box(address(savedId()),t('اختر سورة من المصحف ثم وضع المراجعة','Select Review in any surah'))+btn('test',t('تسميع ذاتي','Self test'),'primary')}
function games(){
 let id=(state.round||0)%db.quiz.length,q=db.quiz[id]
 return head(17)+box(q.q)+list(q.options.map((x,i)=>row('answer '+i,i+1,x,'',answer<0?'':q.answer===i?'✓':answer===i?'×':'')).join(''))+(answer<0?'':box(q.source)+btn('nextQ',t('التالي','Next'),'primary'))
}
function garden(){
 let n=Object.keys(state.learned||{}).length
 return head(21)+box('<div class="orchard">'+('🌳 '.repeat(n)||'🌱')+'</div>'+n+' / '+db.quiz.length,t('لك شجرة لكل سؤال مختلف تجيب عنه بشكل صحيح.','Grow a tree for each distinct question solved.'))+btn('games',title(17),'primary')
}
function atlas(){
 const data=[['مكة','21.42,39.82',0],['المدينة','24.47,39.61',1],['بغداد','33.31,44.36',3],['بدر','23.78,38.79',4]]
 return head(22)+data.map(([city,coords,i])=>box('<h2>'+city+'</h2><bdi>'+coords+'</bdi><p>'+db.library[i].body+'</p>',db.library[i].source)).join('')
}
function guide(){
 const steps=['group '+folder,jump(savedId()),'duas','hadith','library']
 return head(20)+option('span',t('الوقت بالدقائق','Minutes'),[1,5,10,20,30],state.span||0)+list(steps.slice(0,1+(state.span||0)).map((k,i)=>row(k,i+1,title([2,0,5,7,6][i]))).join(''))
}
function quiet(){return head(19)+'<section class="peace">'+box('<p class="verse">'+ayah(savedId())+'</p>',address(savedId()))+'<div id="audio'+savedId()+'"></div>'+btn('playback',t('استماع','Listen'),'primary')+'</section>'}
let artId
function art(){
 let id=artId??savedId()
 return head(18)+option('design',t('القالب','Template'),[t('ليلي','Night'),t('زمرد','Emerald'),t('ورق','Paper')],state.design||0)+'<img id="poster" alt="Athar"><p>'+t('اضغط مطولًا على الصورة للحفظ أو التقط صورة للشاشة.','Long press or take a screenshot.')+'</p>'+btn('book',title(0))
}
function draw(){
 let el=$('#poster');if(!el)return
 let id=artId??savedId(),c=document.createElement('canvas'),x=c.getContext('2d'),style=state.design||0
 c.width=1080;c.height=1920
 let g=x.createLinearGradient(0,0,650,1920)
 g.addColorStop(0,['#0d2038','#124f45','#fff7df'][style]);g.addColorStop(1,['#19142b','#052c30','#ead4a1'][style])
 x.fillStyle=g;x.fillRect(0,0,1080,1920);x.fillStyle=style===2?'#86662b':'#edd591';x.textAlign='center';x.direction='rtl';x.font='bold 80px serif';x.fillText('أَثَر',540,210)
 let size=80,lines
 do{lines=[''];x.font=size+'px serif';for(let w of ayah(id).split(' ')){let j=lines.length-1;if(x.measureText(lines[j]+' '+w).width>910)lines.push(w);else lines[j]+=' '+w}if(lines.length*size*1.8<1280)break;size-=2}while(size>=16)
 x.fillStyle=style===2?'#173934':'#fffae8'
 lines.forEach((l,i)=>x.fillText(l.trim(),540,980+(i-(lines.length-1)/2)*size*1.8,940))
 x.font='46px serif';x.fillText(address(id),540,1700);el.src=c.toDataURL()
}
let prices={}
function applyStore(tier,offers){
 paid=tier;prices=offers
 if(need(features.findIndex(f=>f[0]===screenId))>plan())screenId='plans'
 if(!plan()&&readerMode===3)readerMode=0
 render(true)
}
function handle(a,n,v,b){
 const i=features.findIndex(f=>f[0]===a)
 const lock=need(i)>plan()||(['fav','note'].includes(a)||a==='reading'&&n==='3')&&!plan()||a==='card'&&plan()<2
 if(lock){screenId='plans';render();return true}
 if(a==='buy'||a==='restore'){if(!trial&&(a==="restore"||prices[n]))window.webkit.messageHandlers.atharStore.postMessage(a==='buy'?Number(n):0);return true}
 if(extraActions(a,n,b))return true
 if(a==='tier'&&trial){state.demo=+n;readerMode=0}
 else if(a==='date')calDay+=+n
 else if(a==='today')calDay=0
 else if(a==='tab')tab=+n
 else if(a==='reading')readerMode=+n
 else if(a==='test'){readerMode=3;screenId='read';idx=state.sura||0;verse=state.verse||0}
 else if(a==='fav'){state.favs??={};if(state.favs[n])delete state.favs[n];else state.favs[n]=1}
 else if(a==='note'){const area=document.createElement('textarea');area.value=state.notes?.[n]||'';area.maxLength=1200;let host=$('#audio'+n);host.innerHTML=btn('storeNote '+n,t('حفظ','Save'),'primary');host.prepend(area);area.focus();return true}
 else if(a==='storeNote'){state.notes??={};const text=$('#audio'+n+' textarea').value.trim();if(text)state.notes[n]=text;else delete state.notes[n]}
 else if(a==='listen'||a==='playback'){listen(a==='listen'?+n:savedId(),screenId==='loop');return true}
 else if(a==='card'){artId=+n;screenId='art'}
 else if(a==='begin')state.began=daily()
 else if(a==='done'){state.checks??={};state.checks[day]??={};state.checks[day][n]=!state.checks[day][n]}
 else if(a==='write'){state.personal??=[];let x=$('#own').value.trim();if(x)state.personal.push(x)}
 else if(a==='delete'){if(!b.dataset.confirm){b.dataset.confirm=1;b.textContent=t('تأكيد؟','Confirm?');return true}state.personal.splice(+n,1)}
 else if(a==='answer'){if(answer>=0)return true;answer=+n;let j=(state.round||0)%db.quiz.length;if(db.quiz[j].answer===answer){state.learned??={};state.learned[j]=1}}
 else if(a==='nextQ'){answer=-1;state.round=(state.round||0)+1}
 else{
  if(a==='art')artId=undefined
  if(a==='book')tab=0
  if(a==='prayer')calDay=0
  return false
 }
 save();render(!['card','test','tab','reading','tier'].includes(a));return true
}
function claims(){return header(t('تحقّق من الروايات','Story checks'),'library')+db.claims.map(x=>box('<details><summary>'+x.claim+'</summary>'+x.explain+'</details>',x.source)).join('')}
function extraActions(a,n,b){
 if(a==='hide'){state.hideTranslation=!state.hideTranslation;save();render(true);return true}
 if(a==='resetBead'){if(!b.dataset.sure){b.textContent=t('تأكيد؟','Confirm?');b.dataset.sure=1;return true}state.bead=0;save();render();return true}
 if(a==='goPage'){let p=+$('#page').value;if(p>0&&p<=604&&Number.isInteger(p)){[idx,verse]=pos(groupIds[1][p-1]);screenId='read';render()}return true}
 return false
}
const originalSettings=settings
Object.assign(views,{claims,home:dashboard,more,plans,prayer:prayerPage,month,tools,qibla,profile,library,hadith,duas,book:libraryBook,read:verseView,meaning:()=>header(title(10),'more')+box(t('افتح أي سورة واختر التفسير أو English.','Open a surah and select Tafsir or English.'))+btn(jump(savedId()),address(savedId()),'primary'),audio:readings,loop:readings,saved,khatm,self:selfPage,styles,review,games,garden,quiet,art,guide,atlas,settings:()=>originalSettings()+option('large',t('تكبير الواجهة','Larger interface'),[t('عادي','Normal'),t('كبير','Large')],state.large||0)+btn('plans',t('الباقات','Plans'),'primary')})
render()
if(!trial)window.webkit.messageHandlers.atharStore.postMessage(-1)
