// Keep the world ledger in one place. Invitations carry only game choices or cosmetic progress.
window.createAtharEra=function(api){
'use strict';
const {root,base,route,act,exit,grid,line,card,sub,esc,scene,cities,adv,done,calendar,games,state,sync,store,render,message,stampCount,won}=api;
const bridge=window.AtharEraBridge;
const key='athar.world.2',url=base+'era/',go=(p,n,c)=>route('era/'+p,n,c),button=(p,n,c,off)=>act('era:'+p,n,c,off);
const day=()=>calendar().date,month=()=>new Date().getFullYear()*12+new Date().getMonth();
const week=()=>calendar().week, read=()=>{try{return JSON.parse(localStorage.getItem(key))?.era||{};}catch{return {}}};
const data=()=>state().era??={};
const ledger=()=>data().log??=[];
const count=(k)=>ledger().filter(ev=>ev[0]===month()&&ev[2].startsWith(k)).length;
const roles=[
 ['قائد','دار الراية','حامل اللواء',0,'#aa5436','M18 78V16Q40 3 56 18T87 15V54Q69 69 54 54T18 54'],
 ['عالِم','دار الحكمة','أمين المخطوطات',3,'#186e66','M50 27Q29 11 9 19V69Q26 62 50 79Q71 63 91 69V19Q71 11 50 27V79'],
 ['رحّالة','خان القوافل','دليل الدروب',4,'#32688c','M50 9V19M50 81V91M9 50H19M81 50H91M50 15A35 35 0 1 0 50 85A35 35 0 1 0 50 15M65 30L55 56L35 70L44 43Z'],
 ['تاجر','سوق الحرير','شيخ السوق',1,'#885629','M12 47L23 19H77L88 47Q78 62 63 47Q50 62 37 47Q22 62 12 47M22 57V81H78V57M45 81V62H58V81'],
 ['معماري','دار العمران','مهندس المدن',5,'#8f4c56','M13 80H87V34H69V21H59V34H41V21H31V34H13ZM38 80V59Q50 39 62 59V80'],
 ['مؤرّخ','ديوان التاريخ','راوي العصور',2,'#555080','M29 63L64 12L86 8L82 34L42 71L29 63L17 83M36 82H84M35 59L68 26']
];
const relics=['إسطرلاب نحاسي','خاتم الديوان','بوصلة بحريّة','مفتاح قرطبة','محبرة خزفية','خريطة قافلة'];
const weekly=adv.filter(a=>!a.marvel&&a.steps.some(q=>q.type==='choice'));
const frameColors=['#85dcff','#69d7a0','#ffca60','#ed936d'];
const seasonOf=m=>Math.floor(((m+1)%12)/3);
const seasons=['شتاء المخطوطات','ربيع البساتين','صيف القوافل','خريف المنائر'];
const gifts=['فانوس','غصن زيتون','وردة شامية','مخطوطة'];
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),n=>n.toString(16).padStart(2,'0')).join('');
const relicPaths=[
 'M50 18V8M50 19A34 34 0 1 0 51 19ZM22 53H78M50 23V84M27 76L73 30M34 53Q50 20 66 53',
 'M32 42C2 95 97 95 68 42M26 22L50 11 74 22V42L50 53 26 42ZM41 31H59',
 roles[2][5],
 'M36 45A16 16 0 1 1 48 35L85 71 75 82 65 72 57 80 49 72 57 64Z',
 'M21 49H65L78 76 66 86H21L10 76ZM28 47V38H57V47M43 65L73 17 89 10 86 28 66 38',
 'M12 24L36 12 64 25 88 13V74L64 86 36 73 12 85ZM36 12V73M64 25V86M20 53L46 36 57 57 80 42'
];
const icon=(i,relic=false)=>'<svg class="cv-symbol" aria-hidden="true" viewBox="0 0 100 100"><circle cx="50" cy="50" r="49" fill="'+roles[i][4]+'"/><path d="'+(relic?relicPaths[i]:roles[i][5])+'" fill="none" stroke="#ffe2a1" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/></svg>';
const progress=(n,max)=>'<progress aria-label="التقدم" max="'+max+'" value="'+Math.min(n,max)+'"></progress>';
const selected=()=>Number.isInteger(data().job)?data().job:null;
const career=i=>data().jobs?.[i]||0;
function record(kind,label){
 const list=ledger(),today=day();
 if(!list.some(e=>e[1]===today&&e[2]===kind)){
   list.unshift([month(),today,kind,label]);data().log=list.filter(e=>e[0]>=month()-11).slice(0,1200);
 }
 store();
}
const today=k=>ledger().some(e=>e[1]===day()&&e[2]===k);
function reward(k,n,label){
 if(state().wins[k])return;
 state().wins[k]=true;state().balance+=n;
 message(label+' · +'+n+' درهم');record('reward-'+k,label);
}
function banner(){
 const i=selected();
 return '<div class="cv-banner"><small>عالم أَثَر</small><h2>عصر الحضارات</h2>'+
 go(i==null?'jobs':'today',i==null?'اختر مهنتك ←':roles[i][0]+' · مهام اليوم ←','gold')+'</div>';
}
const menu=[
 ['jobs','المهن','ستة مسارات'],['today','مهام اليوم','مكافآت ومواسم'],['hunt','الكنز المخفي','دليل جديد كل يوم'],
 ['event','حكاية الأسبوع','تحدٍّ من الحلقات'],['friends','مع الأصدقاء','هدايا وتحديات'],['kingdom','مملكة الأصدقاء','ابنوا حيًّا معًا'],
 ['gallery','معرضي','ألقاب ومقتنيات'],['history','سجل الرحلة','حصاد الشهر'],['reel','قبل وبعد','فيديو بيتك'],['persona','لو عشت قديمًا','اكتشف مهنتك']
];
function liveEntrance(){
 if(!window.atharLivingPreview)return "";
 const h=bridge.home();
 return h?'<a class="primary" href="open-world.html?house='+encodeURIComponent(h.name)+'">ادخل العالم المفتوح · تجريبي</a>':exit("village","العالم المفتوح · اربط بيتك أولًا");
}
const hub=()=>banner()+liveEntrance()+grid(...menu.map(([p,n,d])=>go(p,n+'<small>'+d+'</small>')))+line(route('shop','سوق الأثاث'),route('room','مجلسي'),route('garden','حديقتي'),exit('village','قريتي'));
function jobs(){
 const i=selected();
 return (i==null?liveEntrance()+sub('اختر مهنتك الأولى. تقدر تغيّرها وترجع لتقدّمك في أي وقت.'):work())+
 '<div class="cv-jobs">'+roles.map(([n,b,t,q,col],j)=>'<article style="--tone:'+col+'">'+icon(j)+'<h3>'+n+'</h3><small>'+b+' · '+career(j)+'/3</small>'+button('job:'+j,j===i?'مهنتك الحالية':'اختر المهنة',j===i?'primary':'',j===i)+'</article>').join('')+'</div>';
}
function work(){
 const i=selected();if(i==null)return go('jobs','اختر مهنتك','gold');
 const [role,building,title,game]=roles[i],n=career(i);
 const city=[4,0,2,1,3,5][i],ep=[4,0,5,2,1,3][i];
 const challenge=[['زر '+cities[city],'city/'+city,state().wins['city'+city]],['اربح في '+games[game],'game/'+game,state().wins['game'+game]],['أكمل مغامرة '+adv[ep].titleAr.split(':')[0],'adventure/'+adv[ep].id,done(ep)]][n];
 return card(building+' · '+role,scene('city',city,{job:i,level:n})+progress(n,3)+liveEntrance()+
 (challenge?sub('المهمة '+(n+1)+' من ٣ · '+challenge[0])+line(challenge[2]?button('promote','استلم '+(10+n*10)+' درهمًا','gold'):n===2?exit(challenge[1],'ابدأ المغامرة'):route(challenge[1],'ابدأ المهمة','primary'),go('jobs','المهن')):
 sub('اكتمل بناء '+building+' وفتحت لقب «'+title+'».')+go('gallery','اعرض لقبك','primary')));
}
function tasks(){
 const d=day(),i=d%6,j=(d+2)%6;
 return [['زيارة '+cities[i],'city/'+i,today('city'+i)],['الفوز في '+games[j],'game/'+j,today('game'+j)],['اكتشاف كنز اليوم','era/hunt',today('find')]];
}
function daily(){
 const m=month(),a=seasons[Math.floor(((m+1)%12)/3)],n=count('reward-daily');
 return card(a+' · موسم الشهر',sub('اجمع ثلاث مكافآت يومية خلال الشهر لفتح إطار '+a+'.')+progress(n,3)+
 button('season',state().wins['month'+m]?'حصلت على إطار الموسم':'استلم الإطار و٣٠ درهمًا','gold',n<3||state().wins['month'+m]))+
 tasks().map(([label,path,ok],i)=>{const id='daily'+day()+'-'+i,v=5+(day()+i)%4*5;return card(label,state().wins[id]?sub('استلمت '+v+' درهمًا ✓'):ok?button('claim:'+i,'استلم '+v+' درهمًا','gold'):route(path,'ابدأ · '+v+' درهمًا','primary'))}).join('')+work();
}
let eventStep=0,wrong=false,roundWeek=-1;
function eventPage(){
 if(roundWeek!==week()){eventStep=0;roundWeek=week();wrong=false;}
 const a=weekly[week()%weekly.length],qs=a.steps.filter(q=>q.type==='choice'),q=qs[eventStep];
 return card('مغامرة الأسبوع',sub(esc(a.titleAr))+progress(eventStep,qs.length)+
 (q?sub(esc(q.q))+grid(...q.options.map((s,i)=>button('answer:'+i,esc(s))))+(wrong?sub('حاول من جديد'):''):
 sub('أكملت التحدّي ✓')+button('restart','أعد اللعب'))+
 sub(esc(a.sourceAr||''))+exit('adventure/'+a.id,'المغامرة كاملة'))+sub(state().wins['event'+week()]?'استلمت مكافأة الأسبوع':'المكافأة ٢٥ درهمًا وتذكار من المعرض');
}
const clues=[['river','اسمع خرير الماء تحت ألواح الخشب.'],['wadi','ابحث بين الصخور غرب القرية.'],['fields','اتبع سنابل القمح جنوب القاهرة.']];
function hunt(){
 return card('أثر الكنز',scene('garden')+(today('find')?sub('وجدت كنز اليوم ✓')+go('today','مهام اليوم'):sub(clues[day()%3][1])+sub('افتح تبويب الطبيعة في القرية واختر الوجهة، ثم المس الصندوق إذا ظهر.')+exit('village','ابحث في القرية')));
}
function visit(id){
 document.querySelector('.cv-chest')?.remove();sync();
 if(today('find')||id!==clues[day()%3][0])return;
 const el=document.createElement('button');
 el.className='cv-chest';el.textContent='افتح الكنز';el.type='button';
 el.onclick=()=>{sync();if(id!==clues[day()%3][0]||today('find')){el.remove();return;}
   record('find','اكتشاف الكنز');reward('treasure'+day(),15,'كنز القرية');el.disabled=true;el.textContent='١٥ درهمًا ✓';setTimeout(()=>el.remove(),2400);};
 document.querySelector('#villageMapWrap')?.append(el);
}
function historyPage(){
 const stamp=new Date().toLocaleDateString('ar',{month:'long',year:'numeric'});
 return card('حصاد '+stamp,sub('منذ تفعيل عصر الحضارات · تُحسب كل مهمة مرة في اليوم.')+
 grid(...[['زيارات مدن','city'],['ألعاب ناجحة','game'],['مكافآت','reward'],['كنوز','find']].map(([n,k])=>'<div><b>'+count(k)+'</b> '+n+'</div>'))+
 button('summary','حفظ ملخّص الشهر','primary'))+
 card('سجل الرحلة',ledger().length?'<ol class="cv-log">'+ledger().slice(0,60).map(e=>'<li>'+esc(e[3])+'<small>'+new Date(e[1]*864e5).toLocaleDateString('ar',{timeZone:'UTC'})+'</small></li>').join('')+'</ol>':sub('ابدأ برحلة أو مهمة ليظهر سجلّك هنا.'));
}
function gallery(){
 const frames=Object.keys(state().wins).filter(k=>/^month\d+$/.test(k)).map(k=>Number(k.slice(5)));
 return card('الألقاب النادرة',grid(...roles.map(([n,b,t],i)=>career(i)===3?button('title:'+i,t,data().title===i?'gold':''):go('jobs',t+'<small>'+n+' · '+career(i)+'/3</small>'))))+
 card('إطارات المواسم · '+frames.length,frames.length?line(...frames.map(m=>button('frame:'+m,seasons[seasonOf(m)]+' · '+(m%12+1)+'/'+Math.floor(m/12),data().frame===m?'gold':'')),button('frame:0','بدون إطار')):go('today','افتح إطار الشهر'))+
 card('تذكارات تاريخية',grid(...relics.map((n,i)=>'<div>'+icon(i,true)+(data().relics?.includes(i)?n:'يُفتح في تحدّي الأسبوع')+'</div>')))+
 card('هدايا الجيران',sub((data().gifts||[]).map(i=>gifts[i]).join(' · ')||'تصل الهدايا عبر روابط يرسلها جيرانك.'))+line(route('room','أثاث البيت'),route('shop','السوق'));
}
function download(file){
 const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function summary(){
 const c=document.createElement('canvas');c.width=1080;c.height=1920;
 const a=AtharStoryArt.studio(c,'ink');a.label('أَثَر   ·   نور الأولين',236,48,a.gold);
 a.label('حصاد رحلتي',448,126,a.cream,840,540,true);
 a.label(new Date().toLocaleDateString('ar',{month:'long',year:'numeric'}),585,58,a.gold);
 a.rule(715);['زيارات المدن','ألعاب ناجحة','مكافآت','كنوز'].forEach((title,i)=>{
 const x=i%2?320:760,y=910+Math.floor(i/2)*334;
 a.label(count(['city','game','reward','find'][i]),y,132,a.gold,375,x);a.label(title,y+115,48,a.cream,374,x);
 });a.signature();c.toBlob(b=>{if(b)download(new File([b],'Athar-month.png',{type:b.type}));});
}
const quiz=[
 ['لو عشت في مدينة قديمة، وين بتقضي صباحك؟',['القلعة','المكتبة','الميناء','السوق','ورشة البناء','دار السجلات']],
 ['أي مقتنى تختاره؟',['راية','كتاب','بوصلة','ميزان','فرجار','مخطوطة']],
 ['لو وصلت قافلة لمدينتك، وش تسوي؟',['أحرس البوابة','أترجم رسالة','أدلّهم على الطريق','أشتري منهم','أجهّز منزلهم','أدوّن أخبارهم']]
];
let answers=[],current='',choiceKey='';
function questionnaire(part){
 const guess=/^guess-[0-5]{3}$/.test(part),solo=part==='persona',q=quiz[answers.length];
 if(q)return card((guess?'من يعرفني أكثر؟':solo?'لو عشت قديمًا':'اكتب تحدّيك')+' · '+(answers.length+1)+'/3',progress(answers.length,3)+
 sub(guess?'توقّع اختيار صاحبك لكل سؤال.':solo?'اختياراتك تكشف مهنتك.':'أجب عن نفسك ثم أرسل التحدّي لأصحابك.')+sub(q[0])+grid(...q[1].map((s,i)=>button('pick:'+i,s))));
 const i=answers.find(n=>answers.filter(x=>x===n).length>1)??answers[2];
 const matches=answers.filter((n,i)=>n===Number(part[6+i])).length;
 return card(guess?'تطابق '+matches+' من ٣':solo?'مهنتك الأقرب · '+roles[i][0]:'تحدّيك جاهز',
 (guess?go('create','أرسل تحدّيك أنت'):solo?icon(i)+sub('مقرّك '+roles[i][1]+' · لقبك '+roles[i][2])+line(button('job:'+i,'اعتمد المهنة','gold'),button('sharejob','شارك النتيجة')):sub('الرابط يحتوي اختياراتك الثلاثة فقط.')+button('invitequiz','انسخ رابط التحدّي','gold'))+line(button('reset','أعد الاختبار')));
}
const validUser=n=>/^[a-z0-9_.]{1,30}$/i.test(n);
function gift(name){
 if(!validUser(name))return hub();
 return card('هدية إلى @'+esc(name),sub('اختر تذكارًا رمزيًا وانسخ الرابط وأرسله لصاحب البيت. يُستلم من جهاز مرتبط بالبيت ولا ينتقل أي رصيد.')+
 grid(...gifts.map((n,i)=>button('give:'+i,n)))+line(exit('village/'+name,'زر البيت')));
}
function receive(name,i){
 const mine=bridge.home()?.name;
 return card('هدية إلى @'+esc(name),icon(i)+sub(gifts[i])+(name===mine?
 (data().gifts?.includes(i)?go('gallery','موجودة في المعرض'):button('receive','استلم الهدية','gold')):sub('افتح الرابط من جهاز مرتبط بالبيت المستلم.')+exit('village','اذهب للقرية')));
}
function friends(){
 const home=bridge.home();
 return card('العب مع أصحابك',grid(exit('games/battle','مواجهة مباشرة'),go('create','من يعرفني أكثر؟'),go('kingdom','مملكة الأصدقاء'),go('persona','لو عشت قديمًا')))+
 card('مين جاري؟',sub('ابحث عن اسم صاحبك لزيارة بيته. اختر تذكارًا وأرسل له الرابط من بطاقة البيت.')+
 line('<input id="cvUser" dir="ltr" placeholder="@username" maxlength="31" aria-label="اسم صاحب البيت">',button('visit','زيارة'))+
 (home?line(button('neighbour','بطاقة مين جاري؟','gold'),button('houseLink','نسخ دعوة بيتي')):exit('village','ابنِ بيتك')))+
 card('هويّتي العامة',sub('من الملف الشخصي اختر «مشاركة هويتي»، وحدّد التفاصيل التي تبي تظهر للي معه الرابط. الرابط يعرض نسخة ثابتة.')+exit('profile','خيارات المشاركة'));
}
async function copy(text){
 try{await navigator.clipboard.writeText(text);message('نُسخ الرابط');}
 catch{window.prompt('انسخ النص للمشاركة',text);}
}
const absolute=p=>new URL(p,location.href).href;
const projects=['البوابة','البئر','دار الحكمة','السوق','الحديقة','المنارة'];
let room='',channel=null,local=null,connected=false,roomState='',busTimer;
function mask(){return (data().rooms?.[room]||0)&63;}
function roomArt(bits){
 const builds=projects.map((name,i)=>{
 const x=70+i%3*240,y=98+Math.floor(i/3)*157;
 return '<g transform="translate('+x+' '+y+')" opacity="'+((bits>>i)&1?1:.29)+'">'+
 ['<path d="M0 0V-68H116V0H82V-30Q58-79 34-30V0Z"/>','<path d="M4 0V-22H110V0ZM18-22V-65H26V-22M90-22V-65H98V-22M-2-65L58-87 118-65Z"/>','<path d="M0 0V-46H116V0ZM20-50Q24-86 58-93Q94-84 96-50Z"/><path d="M45 0V-18Q57-51 71-18V0Z" fill="#114345"/>','<path d="M0 0V-16H116V0ZM8-16V-56H15V-16M100-16V-56H107V-16M-5-55L9-80H107L120-55Z"/>','<path d="M4 0H114V-9H4ZM54-8V-54H62V-8"/><circle cx="58" cy="-52" r="30" fill="#87ce84"/>','<path d="M25 0L39-68H80L95 0ZM33-69L57-95 85-69Z"/>'][i]+
 '<text x="57" y="35" text-anchor="middle" font-size="22" font-family="sans-serif">'+name+'</text></g>';
 }).join('');
 return '<svg viewBox="0 0 740 320" fill="#ffd88b" role="img" aria-label="معالم الحي"><rect width="740" height="320" fill="#0b3a40"/><path d="M0 156H740M243 0V320M491 0V320" stroke="#47736a" stroke-width="12"/>'+builds+'</svg>';
}
function kingdom(){
 return card('مملكة الأصدقاء',scene('city',0)+sub('ابنوا ستة معالم في حي واحد. كل لاعب يقدر يضيف معلمًا كل يوم. شاركوا أحدث رابط لحفظ التقدم إذا دخلتم بأوقات مختلفة.')+
 sub('أي شخص لديه الرابط يستطيع البناء. التزامن عند اتصالكم معًا، بلا أسماء أو دردشة.')+
 line(button('new','أسّس حيًّا','gold'),...Object.keys(data().rooms||{}).filter(id=>/^[a-f0-9]{24}$/.test(id)).slice(-6).map(id=>go('room-'+id+'-0','حي '+id.slice(0,5)))));
}
function board(){
 const bits=mask(),n=projects.filter((_,i)=>bits>>i&1).length;
 return card('حيّ '+room.slice(0,5)+' · '+n+'/6',roomArt(bits)+'<small role="status" id="cvLive">'+roomState+'</small>'+
 sub(n===6?'اكتمل حيّكم!':data().lastBuild?.[room]===day()?'بنيت اليوم. شارك الرابط مع صاحبك ليكمل.':'اختر معلمًا واحدًا اليوم.')+
 grid(...projects.map((s,i)=>button('build:'+i,(bits>>i&1?'✓ ':'')+s,'',Boolean(bits>>i&1)||data().lastBuild?.[room]===day())))+
 line(button('roomlink','انسخ رابط الحي وتقدّمه','gold'),go('kingdom','أحيائي')));
}
function broadcast(hello=false){
 const payload={bits:mask(),hello};
 local?.postMessage(payload);
 if(connected)channel?.send({type:'broadcast',event:'build',payload}).catch(()=>{});
}
function leave(){
 clearTimeout(busTimer);
 if(channel)bridge.release(channel);
 local?.close();local=null;channel=null;room='';connected=false;
}
function join(id,bits){
 if(room===id){
   if((mask()|bits)!==mask()){data().rooms[id]=mask()|bits;store();broadcast();}
   return;
 }
 leave();room=id;
 const rooms=data().rooms??={};rooms[id]=mask()|bits;store();
 const status=s=>{if(room!==id)return;roomState=s;const el=root.querySelector('#cvLive');if(el)el.textContent=s;};
 status('تقدّم محلي · أرسل رابط الحي لمشاركة آخر بناء');
 function onPacket(packet){
   if(room!==id||!Number.isInteger(packet?.bits)||packet.bits<0||packet.bits>63)return;
   sync();const combined=mask()|packet.bits;
   if(combined!==mask()){(data().rooms??={})[room]=combined;store();render();}
   if(packet.hello&&!busTimer)busTimer=setTimeout(()=>{busTimer=null;if(room===id)broadcast();},160);
 }
 busTimer=null;
 if(window.BroadcastChannel){local=new BroadcastChannel('athar-build-'+id);local.onmessage=e=>onPacket(e.data);broadcast(true);}
 try{
   channel=bridge.channel(id);
   channel?.on('broadcast',{event:'build'},e=>onPacket(e.payload)).subscribe(s=>{
     if(room!==id)return;
     connected=s==='SUBSCRIBED';
     status(connected?'متصل · التحديث مباشر بين الحاضرين':'تزامن محلي · أرسل أحدث رابط لأصحابك');
     if(connected)broadcast(true);
   });
 }catch{status('أرسل أحدث رابط لأصحابك');}
}
function weather(mode){
 const wrap=document.querySelector('#villageMapWrap');if(!wrap)return;
 const v=['clear','mist','rain','auto'].includes(mode)?mode:'clear';
 wrap.dataset.sky=v;wrap.dataset.atmosphere=v==='auto'?['clear','rain','mist','clear'][(day()+new Date().getHours())%4]:v;
 try{localStorage.setItem('athar.sky',v);}catch{}
}
try{weather(localStorage.getItem('athar.sky')||'auto');}catch{}
function profile(){
 const d=read(),i=d.title??d.job;
 return '<article class="cv-profile"><h3>'+(roles[i]?roles[i][d.title!=null?2:0]:'عصر الحضارات')+'</h3><div class="id-actions">'+go('jobs','مهنتي')+go('history','سجل الرحلة')+go('gallery','المعرض')+go('friends','الأصدقاء')+'</div></article>';
}
window.AtharEra={profile,visit,weather,framed:()=>read().frame?frameColors[seasonOf(read().frame)]:'',title:()=>{const d=read();return roles[d.title]?.[2]||roles[d.job]?.[0]||'';}};
let clipUrl='',producing=false;
function film(){
 const home=bridge.home();
 if(!home)return card('قبل وبعد',sub('اربط بيتك أولًا لتصوير مراحل تطوّره.')+exit('village','القرية'));
 return card('من الخيمة إلى بيتك',sub('فيديو صامت عمودي مدته ٦ ثوانٍ يعرض اسم البيت ومراحله حتى المستوى الحالي. أبقِ الصفحة مفتوحة أثناء التسجيل.')+
 '<canvas id="cvMovie" width="720" height="1280"></canvas><p id="cvFilmMsg" role="status"></p>'+
 line(button('record','أنشئ الفيديو','primary',producing),button('neighbour','بطاقة ثابتة')));
}
function paint(c,h,t){
 const ctx=c.getContext('2d'),stage=Math.min(h.stage,1+Math.floor(t/4.4*h.stage));
 ctx.save();ctx.scale(2/3,2/3);
 const kit=AtharStoryArt.studio(c);
 kit.label('بيتي في أَثَر',315,105,kit.gold,830,540,true);kit.label('@'+h.name,510,62,kit.cream,820,540,false,true);
 ctx.fillStyle='#ecd09c';ctx.beginPath();ctx.ellipse(540,1235,439,117,0,0,Math.PI*2);ctx.fill();
 ctx.save();ctx.translate(540,1210);const z=(stage<=5?2:1.53)+Math.sin(t*6)*.04;ctx.scale(z,z);
 bridge.paint(ctx,h.name,stage);ctx.restore();
 kit.label('المستوى '+stage+' من 10',1480,65);kit.signature();ctx.restore();
}
function recordFilm(b){
 const h=bridge.home(),c=root.querySelector('#cvMovie'),status=root.querySelector('#cvFilmMsg');
 if(!c||!h||producing)return;
 let stream;
 try{
   if(!window.MediaRecorder||!c.captureStream)throw Error();
   stream=c.captureStream(24);
   const type=['video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
   const rec=new MediaRecorder(stream,type?{mimeType:type}:{}),parts=[];
   const end=()=>{producing=false;b.disabled=false;stream.getTracks().forEach(t=>t.stop());};
   rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};
   rec.onstop=()=>{
     end();if(!c.isConnected||!parts.length)return;
     if(clipUrl)URL.revokeObjectURL(clipUrl);
     const file=new Blob(parts,{type:rec.mimeType});clipUrl=URL.createObjectURL(file);
     const a=document.createElement('a');a.href=clipUrl;a.download='Athar-home.'+(rec.mimeType.includes('mp4')?'mp4':'webm');a.textContent='حفظ الفيديو';a.className='gold';status.replaceChildren(a);
   };
   rec.onerror=()=>{end();status.textContent='تعذّر التسجيل، جرّب البطاقة الثابتة';};
   rec.start();producing=true;b.disabled=true;status.textContent='جارٍ التسجيل…';
   const start=performance.now();function tick(now){
     if(rec.state==='inactive')return;
     if(!c.isConnected){rec.stop();return;}
     const t=(now-start)/1000;paint(c,h,t);
     if(t>=6)rec.stop();else requestAnimationFrame(tick);
   }requestAnimationFrame(tick);
 }catch{stream?.getTracks().forEach(t=>t.stop());status.textContent='هذا المتصفّح لا يدعم التسجيل. استخدم البطاقة الثابتة.';}
}
function view(part=''){
 current=part;let body;
 const invite=/^room-([a-f0-9]{24})-(\d{1,2})$/.exec(part),giftMatch=/^take-([a-z0-9_.]{1,30})-([0-3])$/.exec(part);
 if(invite&&Number(invite[2])<64){join(invite[1],Number(invite[2]));body=board();}
 else if(giftMatch)body=receive(giftMatch[1],+giftMatch[2]);
 else if(part.startsWith('gift-'))body=gift(part.slice(5));
 else if(['create','persona'].includes(part)||/^guess-[0-5]{3}$/.test(part)){
   if(choiceKey!==part){choiceKey=part;answers=[];}
   body=questionnaire(part);
 }else{
   const pages=new Map(Object.entries({jobs,today:daily,event:eventPage,hunt,history:historyPage,gallery,friends,kingdom,reel:film}));
   body=(pages.get(part)||hub)();
 }
 return '<section class="cv-body">'+(part?line(go('','كل الحضارات'),go('today','مهماتي'),go('friends','الأصدقاء')):'')+body+'</section>';
}
async function press([cmd,k],b){
 const n=Number(k),d=data(),i=selected(),home=bridge.home();
 switch(cmd){
 case 'job':
   if(!roles[n])return;
   d.job=n;record('job'+n,'اختيار مهنة '+roles[n][0]);
   if(current!=='jobs'){location.hash=url+'jobs';return;}break;
 case 'promote':{
   if(i==null||career(i)>=3)return;
   const step=career(i);
   if(![state().wins['city'+[4,0,2,1,3,5][i]],state().wins['game'+roles[i][3]],done([4,0,5,2,1,3][i])][step])return;
   (d.jobs??={})[i]=step+1;
   if(step===2)d.title=i;
   reward('career'+i+'-'+step,10*(step+1),'ترقية · '+roles[i][0]);break;
 }
 case 'title':if(career(n)===3){d.title=n;store();message('اعتمدت لقب '+roles[n][2]);}break;
 case 'claim':if(tasks()[n]?.[2])reward('daily'+day()+'-'+n,5+(day()+n)%4*5,'مهمة اليوم');break;
 case 'season':if(count('reward-daily')>=3){d.frame=month();reward('month'+month(),30,'إطار الموسم');}break;
 case 'frame':if(!n||state().wins['month'+n]){d.frame=n;store();}break;
 case 'answer':{
   if(roundWeek!==week()){render();return;}
   const qs=weekly[week()%weekly.length].steps.filter(q=>q.type==='choice');
   if(!qs[eventStep])return;
   wrong=qs[eventStep].answer!==n;
   if(!wrong&&++eventStep===qs.length){
     d.relics??=[];if(!d.relics.includes(week()%6))d.relics.push(week()%6);
     reward('event'+week(),25,'تحدّي الأسبوع');store();
   }break;
 }
 case 'restart':eventStep=0;wrong=false;break;
 case 'summary':summary();return;
 case 'pick':if(answers.length<3&&roles[n])answers.push(n);break;
 case 'reset':answers=[];break;
 case 'invitequiz':await copy(absolute(url+'guess-'+answers.join('')));break;
 case 'sharejob':await copy('لو عشت قديمًا كنت '+roles[answers.find(v=>answers.filter(x=>x===v).length>1)??answers[2]][0]+'، وأنت؟ '+absolute(url+'persona'));break;
 case 'new':location.hash=url+'room-'+token()+'-0';return;
 case 'roomlink':await copy(absolute(url+'room-'+room+'-'+mask()));break;
 case 'build':
   if(!room||!projects[n]||mask()>>n&1||d.lastBuild?.[room]===day())return;
   (d.rooms??={})[room]=mask()|1<<n;(d.lastBuild??={})[room]=day();
   record('build'+room,'بناء '+projects[n]);broadcast();break;
 case 'give':if(gifts[n]&&validUser(current.slice(5)))await copy(absolute(url+'take-'+current.slice(5)+'-'+n));break;
 case 'receive':{
   const [,name,idx]=current.split('-');if(!home||home.name!==name||!gifts[idx])return;
   d.gifts??=[];if(!d.gifts.includes(+idx)){d.gifts.push(+idx);record('gift'+idx,'هدية · '+gifts[idx]);}break;
 }
 case 'visit':{
   const name=root.querySelector('#cvUser').value.trim().replace(/^@/,'').toLowerCase();
   if(validUser(name)){location.hash='#/village/'+name;return;}
   message('اكتب اسم المستخدم بالحروف الإنجليزية');break;
 }
 case 'neighbour':if(home){
   const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1920;
   const ctx=canvas.getContext('2d'),art=AtharStoryArt.studio(canvas,'ink');
   art.label('مين جاري؟',420,134,art.gold,865,540,true);
   art.label('@'+home.name,598,66,art.cream,840,540,false,true);
   ctx.fillStyle='#deb880';ctx.beginPath();ctx.ellipse(540,1200,386,105,0,0,Math.PI*2);ctx.fill();
   ctx.save();ctx.translate(540,1190);ctx.scale(1.6,1.6);bridge.paint(ctx,home.name,home.stage);ctx.restore();
   art.label('دوّر على بيتي في قرية أَثَر',1460,56,art.cream);art.signature();
   canvas.toBlob(blob=>{if(blob)download(new File([blob],'Athar-neighbour.png',{type:blob.type}));});
 }return;
 case 'houseLink':if(home)await copy(absolute('#/village/'+encodeURIComponent(home.name)));break;
 case 'record':recordFilm(b);return;
 default:return;
 }
 render();
}
function enter(h){
 if(!h.startsWith(url+'room-'+room+'-'))leave();
 if(!h.startsWith(url+choiceKey)){choiceKey='';answers=[];}
 if(h!==url+'reel'&&clipUrl){URL.revokeObjectURL(clipUrl);clipUrl='';}
 if(!h.startsWith('#/village'))document.querySelector('.cv-chest')?.remove();
 else if(document.querySelector('#villageMapWrap')?.dataset.sky==='auto')weather('auto');
}
let refreshed=false;
function mounted(page,part){
 if(!refreshed&&(page==='district'||page==='era')){
   refreshed=true;
   bridge.refresh().then(()=>{if(location.hash===base+'district'||location.hash===url+'reel'&&!producing)render();}).catch(()=>{});
 }
 if(page==='era'&&part==='reel'){
   const h=bridge.home(),c=root.querySelector('#cvMovie');if(c&&h)paint(c,h,5);
 }
}
addEventListener('athar:adventure-complete',e=>{
 const a=adv.find(a=>a.id===e.detail?.id);if(a){sync();record('story'+a.id,'إكمال '+a.titleAr.split(':')[0]);}
});
return {view,press,enter,mounted,banner,record,recording:()=>producing};
};
