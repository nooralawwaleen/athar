// World routes use the existing Play hub. Progress and currency are device-only.
(()=>{
'use strict';
const $=s=>document.querySelector(s),A=window.AtharAdventures;
if(!A||!$('#play')||$('#aw'))return;
const root=document.createElement('section');
root.id='aw';root.dir='rtl';root.lang='ar';root.hidden=true;$('#play').prepend(root);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const base='#/play/world/',key='athar.world.2';
const read=k=>{try{return JSON.parse(localStorage.getItem(k))||{};}catch{return {};}};
const fresh=()=>({wins:{},items:{},balance:0,wall:false,floor:false,palms:0,week:{},...read(key)});
let s=fresh(),failed=false,notice='',page='',part='',run={},weather='auto',rain=false;
const store=()=>{try{localStorage.setItem(key,JSON.stringify(s));failed=false;}catch{failed=true;}};
const games=['محقّق التاريخ','مين الشخصية؟','رتّب الزمن','الهروب من المكتبة','خريطة الكنز','ابنِ حضارتك'];
const cities=['بغداد','دمشق','قرطبة','القاهرة','القدس','المدينة المنورة'];
const slugs=['baghdad','damascus','cordoba','cairo','jerusalem','medina'];
const symbols=['✦','❖','✿','✶','✧','☾'];
const adv=A.adventures,done=i=>A.isDone(adv[i].id);
const stampCount=()=>cities.filter((_,i)=>s.wins['city'+i]).length+adv.filter((_,i)=>done(i)).length;
const won=()=>games.filter((_,i)=>s.wins['game'+i]).length;
const score=()=>stampCount()+won()+s.palms+tasks.filter(t=>s.wins[t[0]]).length;
const ranks=['زائر','مستكشف','دليل القافلة','حافظ الأختام','رحّالة أَثَر'];
const rank=()=>Math.min(4,Math.floor(score()/5));
const shop=[['rug','بساط قرطبي',10,'عادي'],['sofa','مجلس زمردي',20,'نادر'],['table','طاولة الناسخ',15,'عادي'],['plant','نخلة داخلية',20,'نادر'],['wall','جدار فيروزي',15,'عادي'],['floor','بلاط أخضر',15,'عادي']];
const tasks=[['scribe','الورّاق','أخرج المفتاح من المكتبة','game/3',()=>s.wins.game3],['trader','التاجر','اجمع ختمين من مدينتين','map',()=>cities.filter((_,i)=>s.wins['city'+i]).length>=2],['farmer','البستاني','اغرس ثلاث نخلات','garden',()=>s.palms===3]];
function calendar(){
 const d=new Date(),date=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
 const week=Math.floor((date+3)/7);
 return {date,week,season:['القوافل','المخطوطات','الحدائق','المنائر'][Math.floor(week/4)%4]};
}
function gain(id,value){
 if(s.wins[id])return false;
 s.wins[id]=true;s.balance+=value;notice='حصلت على '+value+' درهمًا في عالم أَثَر';store();return true;
}
const route=(id,title,cls='')=>`<a href="${base+id}" class="${cls}">${title}</a>`;
const act=(id,title,cls='',off=false)=>`<button type="button" data-do="${id}" class="${cls}" ${off?'disabled':''}>${title}</button>`;
const exit=(url,title)=>`<a href="#/${url}">${title} ↗</a>`;
const external=(url,title)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${title} ↗</a>`;
const grid=(...cells)=>'<div class="aw-grid">'+cells.join('')+'</div>';
const line=(...cells)=>'<div class="aw-line">'+cells.join('')+'</div>';
const card=(title,body)=>`<article><h3>${title}</h3>${body}</article>`;
const sub=text=>'<p>'+text+'</p>';
const night=()=>weather==='auto'?new Date().getHours()<6||new Date().getHours()>=18:weather==='night';
const scene=(mode,city=0,extra={})=>window.AtharScene(mode,{...extra,city,night:night(),rain,wall:s.wall,floor:s.floor,owned:s.items,garden:s.palms});
const tabs=[['era','عصر الحضارات'],['district','الحارة'],['map','الخريطة'],['room','بيتي'],['games','الألعاب'],['episodes','الحلقات'],['passport','جوازي'],['rewards','المكافآت']];
const era=window.createAtharEra({root,base,route,act,exit,grid,line,card,sub,esc,scene,cities,adv,done,calendar,games,
 state:()=>s,sync,store,render,stampCount,won,message:t=>notice=t});
function district(){
 const population=window.AtharEraBridge.population();
 return era.banner()+`<div class="aw-stage">${scene('market',0,{population})}${route('shop','السوق','aw-hot shop')}${route('archive','المكتبة','aw-hot archive')}${route('room','البيت','aw-hot house')}${s.wins.hidden?'':act('hidden','<span aria-label="نجمة السوق" data-symbol="✦"></span>','aw-hot secret')}</div>`+
 line(act('weather','الوقت · '+({auto:'تلقائي',day:'نهار',night:'ليل'})[weather]),act('rain',rain?'أوقف المطر':'شغّل المطر'),exit('village','القرية'))+
 (population?sub('عمران السوق يتّسع مع عدد البيوت · '+population+' بيتًا في خريطة الجهاز'):'')+card('أهل الحارة',grid(...tasks.map(([id,n,t,to,test])=>s.wins[id]?route(to,n+' ✓<small>'+t+'</small>'):test()?act('task:'+id,n+' · استلم ١٥ درهمًا','gold'):route(to,n+'<small>'+t+'</small>'))))+
 grid(route('map','سافر إلى مدينة','primary'),route('rewards','صندوق اليوم','gold'),route('episodes','حلقات نور الأولين'),route('garden','حديقة النخيل'));
}
function market(){
 return scene('market',0,{population:window.AtharEraBridge.population()})+sub('المشتريات دائمة لهذا الجهاز. تقدر تخفي القطعة وتعرضها مجددًا من بيتك.')+grid(...shop.map(([id,name,cost,rarity])=>
 s.items[id]!=null?route('room',name+' ✓<small>في بيتك</small>'):act('buy:'+id,name+'<small>'+rarity+' · '+cost+' درهم</small>','',s.balance<cost)))+
 line(route('room','ادخل البيت','primary'),route('rewards','اجمع دراهم'),route('district','ارجع للحارة'));
}
function room(){
 const books=(window.ATHAR_DATA?.books||[]).filter(b=>read('athar').bookProgress?.[b.id]==='done');
 return scene('room')+line(route('era/gallery','معرضي'),route('shop','سوق الأثاث','gold'),route('garden','حديقتي'),exit('my-house','تطوّر البيت'))+
 card('رتّب مجلسك',grid(...shop.filter(([id])=>s.items[id]!=null).map(([id,n])=>act('place:'+id,(s.items[id]?'إخفاء ':'عرض ')+n)),route('shop','＋ أضف قطعة')))+
 card('رفّ الكتب المكتملة · '+books.length,line(...books.map(b=>exit('library/'+b.id,esc(b.title))),exit('library','مكتبتي')))+
 card('خزانة إنجازاتي',sub(ranks[rank()]+' · '+stampCount()+' ختمًا · '+won()+' ألعاب مكتملة')+line(route('passport','اعرض الجواز'),route('rewards','مقتنياتي')));
}
function garden(){
 return scene('garden')+card('بستانك · '+s.palms+'/3',sub('الفسيلة الأولى هدية. كل فسيلة بعدها تحتاج خمسة دراهم.')+line(act('plant',s.palms===3?'اكتمل البستان':'اغرس فسيلة','primary',s.palms===3),route('district','قابل البستاني'),route('room','ارجع للبيت')));
}
function map(){
 const xy=[[84,25],[61,21],[14,20],[36,67],[53,46],[76,78]];
 return sub('خريطة رمزية للرحلات. افتح المدينة لجمع ختمها.')+`<div class="aw-map"><svg viewBox="0 0 600 360" preserveAspectRatio="none" aria-hidden="true"><path fill="#eacf92" d="M0 0H600V360H432L388 290 370 210 303 179 320 127 273 80 170 66 158 93 100 134 23 128 0 74ZM0 199L125 164 176 203 260 194 333 206 399 360H0Z"/><path d="M84 72Q170 280 216 241L318 166 366 76 504 90 456 281" fill="none" stroke="#915431" stroke-width="4" stroke-dasharray="9 9"/></svg>${cities.map((c,i)=>`<a href="${base}city/${i}" style="left:${xy[i][0]}%;top:${xy[i][1]}%">${s.wins['city'+i]?'✓ ':''}${c}</a>`).join('')}</div>`+
 line(route('passport','جواز السفر','primary'),exit('atlas','الأطلس المفصّل'),stampCount()>=3?route('vault','الخزانة السرّية','gold'):'<small>الخزانة تفتح بعد ٣ أختام</small>');
}
function city(i){
 const record=window.ATLAS_CITIES.find(c=>c.slug===slugs[i])?.ar;
 const details=record?sub(esc(record.tag))+sub(esc(record.timeline[0].join(' · ')))+exit('atlas/'+slugs[i],'اقرأ القصة والمصادر'):sub('مسجد قباء · روى ابن عمر رضي الله عنهما أن النبي ﷺ كان يزور مسجد قباء كل سبت، ماشيًا أو راكبًا.')+external('https://sunnah.com/bukhari/20/5','صحيح البخاري ١١٩٣');
 const quests=['تتبّع المخطوطات','استكشف السوق','حديقة الأندلس','رتّب سجلات المدن','رحلة عمر إلى القدس','رحلة سلمان'];
 return scene('city',i)+card(symbols[i]+' '+cities[i]+' · خُتم الجواز ✓',details)+line(route(['archive','shop','garden','game/2','episode/3','episode/0'][i],quests[i],'primary'),route('map','المدن'),route('passport','جوازي'));
}
function passport(){
 return `<div class="aw-pass"><small>نــور الأوّلــيــن　✦　أَثَــر</small><h3>${esc(s.name||'رحّالة أَثَر')}</h3>${ranks[rank()]} · ${stampCount()}/${cities.length+adv.length} ختمًا<div class="aw-seals">${cities.map((c,i)=>route('city/'+i,'<b data-symbol="'+symbols[i]+'"></b>'+c,s.wins['city'+i]?'sealed':'')).join('')}</div></div>`+
 line('<input maxlength="24" id="awName" placeholder="اسم مستعار" aria-label="اسم الجواز" value="'+esc(s.name)+'">',act('name','حفظ الاسم'))+
 line(act('download','احفظ صورة الجواز','primary'),act('share','مشاركة الصورة'),stampCount()>=3?route('vault','افتح الخزانة','gold'):route('map','اجمع ٣ أختام للخزانة'))+
 sub('الصورة تشمل اسم الجواز والأختام. اختر إنستغرام من قائمة المشاركة إذا كان متاحًا.')+
 card('أختام المغامرات',grid(...adv.map((a,i)=>route('episode/'+i,(done(i)?'✓ ':'○ ')+esc(a.titleAr.split(':')[0])))));
}
async function picture(share){
 const c=document.createElement('canvas');c.width=1080;c.height=1920;
 const {c:g,label,seal,rule,signature,gold,cream,soft}=AtharStoryArt.studio(c,'ink');
 label('أَثَر   ·   نور الأولين',220,42,gold);
 label('جواز الرحّالة',368,122,cream,860,540,true);
 label(s.name||'رحّالة أَثَر',502,64,gold);
 label(ranks[rank()]+'   ·   '+stampCount()+' من '+(cities.length+adv.length)+' ختمًا',594,42,soft);
 rule(674,22,375);
 cities.forEach((n,i)=>{
   const x=832-i%3*292,y=862+Math.floor(i/3)*282,active=s.wins['city'+i];
   const ink=active?gold:'#a5b9cc';
   g.save();g.translate(x,y);
   g.beginPath();g.arc(0,0,120,0,Math.PI*2);
   g.fillStyle=active?'#a572374a':'#0611264d';g.fill();
   g.strokeStyle=ink;g.lineWidth=3;g.stroke();
   g.setLineDash(active?[3,7]:[12,10]);g.beginPath();g.arc(0,0,108,0,Math.PI*2);g.stroke();
   g.restore();
   if(active)seal(x,y-33,44,gold);
   else label(symbols[i],y-33,51,ink,120,x);
   label(n,y+42,36,active?cream:ink,194,x);
 });
 label('أختام المغامرات',1360,58,gold,840,540,true);
 adv.forEach((a,i)=>{
   const x=827-i%3*286,y=1456+Math.floor(i/3)*76;
   label((done(i)?'✓  ':'○  ')+a.titleAr.split(':')[0],y,34,done(i)?gold:'#bfcede',258,x);
 });
 signature(1740);
 const blob=await new Promise(r=>c.toBlob(r,'image/png'));
 const file=new File([blob],'athar-passport.png',{type:'image/png'});
 if(share&&navigator.canShare?.({files:[file]})){
   try{await navigator.share({files:[file]});return;}catch(e){if(e.name==='AbortError')return;}
 }
 const a=document.createElement('a');a.download=file.name;a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
function rewards(){
 const {date,week,season}=calendar(),days=Object.keys(s.week).length,opened=s.last===date;
 const skills=[['قارئ الخرائط',cities.filter((_,i)=>s.wins['city'+i]).length,3,'map'],['خبير الألغاز',won(),3,'games'],['راوي القصص',adv.filter((_,i)=>done(i)).length,3,'episodes']];
 const challenge=[4,3,5,2][Math.floor(week/4)%4];
 return card('موسم '+season+' · المستوى '+(rank()+1),sub(ranks[rank()]+' · '+score()+' نقطة رحلة')+
 `<progress max="20" value="${Math.min(score(),20)}"></progress>`+
 sub('نقطة لكل ختم ولعبة ومهمّة ونخلة. يرتفع لقبك كل خمس نقاط حتى المستوى الخامس.')+
 line(act('daily',opened?'فتحت صندوق اليوم ✓':'افتح صندوق اليوم · ١٠','gold',opened),route('shop','السوق')))+
 card('لعبة الموسم · '+games[challenge],sub('يتغيّر الموسم كل أربعة أسابيع. أكمل لعبة الموسم لتحصل على ٢٠ درهمًا إضافية لمرة واحدة.')+route('game/'+challenge,s.seasonClaim===Math.floor(week/4)?'استلمت مكافأة الموسم ✓':'العب الآن','primary'))+
 card('تحدّي الأسبوع · '+days+'/3',sub('أنهِ ثلاث ألعاب مختلفة هذا الأسبوع. يبدأ أسبوع جديد يوم الاثنين.')+line(route('games','اختر لعبة'),act('weekly',s.claim===week?'استلمت المكافأة ✓':'استلم ٣٠ درهمًا','primary',days<3||s.claim===week)))+
 card('شجرة المهارات',grid(...skills.map(([n,k,max,to])=>route(to,n+'<small>'+Math.min(k,max)+'/'+max+(k>=max?' ✓':'')+'</small>')))+sub('أكمل الفروع الثلاثة لتحصل على وسام الرحّالة الذهبي.')+(skills.every(([,k,m])=>k>=m)?'<strong>✦ وسام الرحّالة الذهبي · أسطوري</strong>':''))+
 card('المقتنيات والأسرار',grid(...shop.filter(([id])=>s.items[id]!=null).map(([id,n,,r])=>route('room',n+'<small>'+r+'</small>')),route('district',s.wins.hidden?'نجمة السوق · نادرة':'سرّ في الحارة'),route(stampCount()>=3?'vault':'map',s.wins.vault?'مفتاح الخزانة · أسطوري':'سرّ الأختام الثلاثة')));
}
function storyRoute(a){
 const order=a.steps.find(step=>step.type==='order');
 const stops=order?order.order.map(j=>order.items[j]):({
   'ibn-awf':['المدينة','السوق','التجارة'],
   salahuddin:['صفورية','الطريق إلى الماء','حطّين'],
   'waq-waq':['رواية البحّارة','صوت الثمار','فحص الرواية'],
   nasnas:['كتاب العجائب','وصف النسناس','فحص الرواية'],
   'giant-fish':['السفينة','الجزيرة المزعومة','ظهر السمكة'],
   'women-island':['رواية البحّارة','الجزيرة المروية','فحص القرائن']
 })[a.id];
 if(!stops)return '';
 return '<ol class="aw-route" aria-label="مسار القصة">'+stops.map(n=>'<li>'+esc(n)+'</li>').join('')+'</ol>';
}
function episode(i){
 const a=adv[i],test=a.steps.find(t=>t.type==='choice'),target=[5,null,5,4,null][i];
 const tour=target!=null?route('city/'+target,'محطة '+cities[target]):route('map','خريطة العالم');
 return card(esc(a.titleAr),sub(esc(a.goalAr))+storyRoute(a)+sub(esc(a.sourceAr))+
 (a.marvel?sub('هذه حكاية تراثية، ولا تثبت وجود المخلوق أو الجزيرة.'):'')+
 line(external(a.watch||'https://www.youtube.com/@nooralawwaleen',a.watch?'شاهد الحلقة':'قناة نور الأولين'),tour))+
 (test?card(esc(test.q),run.pass?sub('✓ '+esc(test.explain)):grid(...test.options.map((_,k)=>(k+i+1)%test.options.length).map(k=>act('quiz:'+k,esc(test.options[k]))))):'')+
 card(done(i)?'ختم المغامرة مكتمل ✓':'أكمل المغامرة للحصول على الختم',line(exit('adventure/'+a.id,'ابدأ المغامرة'),route('passport','الجواز'),route('episodes','الحلقات')));
}
function startGame(){
 run={step:0,path:[],keys:[],tile:0,stock:4,built:[],found:false};
}
const puzzles=[
 ['تقول البطاقة إن بغداد بُنيت على النيل. أي نهر تذكره بطاقة الأطلس؟',['الفرات','دجلة','النيل'],1],
 ['في رسالة من الأندلس إشارة إلى المكتبة العظمى. أي مدينة تقصد؟',['قرطبة','دمشق','القاهرة'],0],
 ['نُسبت حكاية الواق واق إلى وثيقة جغرافية حديثة. ما الوصف الأدق؟',['حقيقة مثبتة','خريطة معاصرة','حكاية تراثية'],2]
];
const clues=[['رحل من فارس واقترح حفر الخندق','سلمان الفارسي','عمر بن الخطاب','عبد الرحمن بن عوف'],['نُقلت السفن فوق البر في حصاره للقسطنطينية','محمد الفاتح','صلاح الدين','سلمان الفارسي'],['ارتبط اسمه بمعركة حطّين','صلاح الدين','محمد الفاتح','عمر بن الخطاب']];
const order=['دخول المسلمين دمشق','دخول المسلمين قرطبة','تأسيس بغداد'];
const builds=[['بئر',2,[]],['مزرعة',2,[0]],['سوق',3,[1]],['مدرسة',3,[2]],['بستان زينة',2,[0]]];
function game(i){
 const {step,path,keys,tile,stock,built}=run;
 if(run.finish)return card('أنجزت اللعبة ✓',sub(['اعتمدنا على أطلس أَثَر ومصادر حكاية الواق واق.','إجابات من مغامرات نور الأولين.','دمشق ٦٣٥م، قرطبة ٧١١م، بغداد ٧٦٢م وفق تسلسل الأطلس.','انفتح الباب بمفتاح المكتبة.','وجدت صندوق القافلة.','افتتحت المدرسة بعد تأمين ماء وغذاء وسوق.'][i])+line(act('again','العب مجددًا'),route('rewards','مكافآتي','gold'),route('games','كل الألعاب')));
 let body='';
 if(i===0){const [q,options]=puzzles[step];body=sub(q)+grid(...options.map((n,k)=>act('answer:'+k,n)));}
 if(i===1){const c=clues[step];body=sub(c[0])+grid(...[2,1,3].map(k=>{const n=1+(k+step-1)%3;return act('answer:'+n,c[n]);}));}
 if(i===2)body=sub('المس الأحداث من الأقدم للأحدث')+sub(path.map(j=>order[j]).join(' ← '))+grid(...[2,0,1].map(k=>act('order:'+k,order[k],'',path.includes(k))));
 if(i===3)body=scene('archive')+sub('فتّش عن الأرقام ثم أدخلها بترتيب الرفّ، فالمصباح، فالطاولة.')+
 grid(...['الرفّ','المصباح','الطاولة'].map((n,k)=>act('key:'+k,n+(keys.includes(k)?' · '+[7,2,4][k]:''))))+
 sub('القفل　'+(path.join('  ')||'— — —'))+line(...[2,4,7].map(n=>act('lock:'+n,n,'',keys.length<3)));
 if(i===4)body=sub('ابدأ من الراية. خطوتان شرقًا، خطوتان جنوبًا، ثم خطوة غربًا. تجنّب الصخور.')+
 '<div class="aw-board" dir="ltr">'+Array.from({length:16},(_,j)=>act('move:'+j,j===tile?'<span data-symbol="⚑" aria-label="موقعك"></span>':([5,7,12].includes(j)?'▲':'·'),j===tile?'gold':'',![1,4].includes(Math.abs(j-tile))||(Math.abs(j-tile)===1&&Math.floor(j/4)!==Math.floor(tile/4))||[5,7,12].includes(j))).join('')+'</div>';
 if(i===5)body='<div class="aw-build">'+built.map(k=>'<span>'+builds[k][0]+'</span>').join('')+'</div>'+sub('أسّس مدرسة بموارد محدودة. المزرعة تنتج ٤ موارد، والسوق ينتج ٣. انتبه لتكلفة الزينة.')+
 sub('الموارد المتبقية · '+stock)+grid(...builds.map(([n,c,deps],k)=>act('build:'+k,n+(built.includes(k)?' ✓':' · '+c)+'<small>'+(deps.length?'تحتاج '+builds[deps[0]][0]:'ابدأ هنا')+'</small>','',built.includes(k)||stock<c||deps.some(d=>!built.includes(d)))));
 return card(games[i]+(i<2?' · '+(step+1)+'/3':''),body+line(act('again','ابدأ من جديد'),route('games','كل الألعاب')));
}
function finish(i){
 run.finish=true;s.week[i]=true;era.record('game'+i,'فوز · '+games[i]);
 if(!gain('game'+i,15))notice='سجّلنا إكمال اللعبة لهذا الأسبوع. دراهم اللعبة لأول فوز فقط.';
 const season=Math.floor(calendar().week/4);
 if(i===[4,3,5,2][season%4]&&s.seasonClaim!==season){
   s.seasonClaim=season;s.balance+=20;notice+=' · +٢٠ لموسم '+calendar().season;
 }
 store();
}
function play(i,op,n){
 const retry='جرّب مرة ثانية';
 if(run.finish)return;
 switch(op){
 case 'answer':
   if(n!==(i===0?puzzles[run.step][2]:1)){notice=retry;break;}
   if(++run.step===3)finish(i);break;
 case 'order':
   if(n!==run.path.length){notice='هذا الحدث جاء لاحقًا. '+retry;break;}
   run.path.push(n);if(run.path.length===3)finish(i);break;
 case 'key':if(!run.keys.includes(n))run.keys.push(n);break;
 case 'lock':
   run.path.push(n);if(run.path.length===3){if(run.path.join('')==='724')finish(i);else{run.path=[];notice=retry;}}break;
 case 'move':run.tile=n;if(n===9)finish(i);break;
 case 'build':run.stock+=[0,4,3,0,0][n]-builds[n][1];run.built.push(n);if(n===3)finish(i);break;
 }
}
function content(){
 const i=Number(part);
 switch(page){
 case 'map':return map();
 case 'city':return city(i);
 case 'room':return room();
 case 'shop':return market();
 case 'garden':return garden();
 case 'archive':return scene('archive')+card('دار المخطوطات',line(route('game/3','الهروب من المكتبة','primary'),exit('library','الكتب'),route('district','الحارة')));
 case 'vault':return stampCount()<3?card('الخزانة مغلقة',route('map','اجمع ثلاثة أختام')):scene('vault')+card('خزانة الرحّالة',line(act('vault',s.wins.vault?'حصلت على المفتاح الأسطوري ✓':'افتح الصندوق · ٣٠ درهمًا','gold',s.wins.vault),route('passport','جوازي')));
 case 'passport':return passport();
 case 'episodes':return card('نور الأولين · من الحلقة إلى المغامرة',sub('لكل قصة اختبار ومغامرة. رمز ✓ يعني أنك حصلت على ختمها.')+grid(...adv.map((a,k)=>route('episode/'+k,(done(k)?'✓ ':'')+esc(a.titleAr.split(':')[0])+'<small>'+(a.watch?'رابط الحلقة':'رابط القناة')+'</small>'))));
 case 'episode':return episode(i);
 case 'games':return line(exit('games/battle','تحدٍّ مباشر'),route('era/friends','مع الأصدقاء'))+card('ست ألعاب قصيرة',sub('١٥ درهمًا عند أول فوز بكل لعبة.')+grid(...games.map((n,k)=>route('game/'+k,(s.wins['game'+k]?'✓ ':'')+n))))+line(exit('games','ساحة الألعاب الأصلية'),route('rewards','التحدّي الأسبوعي'));
 case 'game':return game(i);
 case 'era':return era.view(part);
 case 'rewards':return era.banner()+rewards();
 default:return district();
 }
}
function sync(){
 if(!failed)s=fresh();
 const {week}=calendar();
 if(s.period!==week){s.period=week;s.week={};}
}
function render(){
 const parent=({game:'games',episode:'episodes',city:'map',archive:'district',shop:'district',garden:'room',vault:'passport'})[page]||page;
 const title=tabs.find(([id])=>id===parent)?.[1]||'الحارة';
 const body=content();
 const offset=root.querySelector('nav')?.scrollLeft||0;
 root.innerHTML=`<header class="aw-head"><div><small>عــالــم أَثَــر</small><h2>${title}</h2></div>${route('rewards',s.balance+' درهم','aw-money')}${exit('play','خروج')}</header>
 <nav aria-label="أقسام العالم">${tabs.map(([id,n])=>route(id,n,id===parent?'primary':'')).join('')}</nav>
 <div class="aw-body">${body}</div><footer>التقدم محفوظ على هذا الجهاز · دراهم افتراضية خاصة بالعالم</footer>
 <div role="status" class="aw-toast" ${!notice&&!failed?'hidden':''}>${failed?'تعذّر الحفظ. التغييرات متاحة مؤقتًا فقط.':esc(notice)}</div>`;
 root.querySelector('nav').scrollLeft=offset;
 clearTimeout(render.timer);if(!failed)render.timer=setTimeout(()=>{const node=$('#aw .aw-toast');if(node)node.hidden=true;},3000);
 notice='';
 era.mounted(page,part);
}
root.onclick=async e=>{
 const b=e.target.closest('button[data-do]');if(!b||b.disabled)return;
 sync();
 const [op,k]=b.dataset.do.split(':'),n=Number(k),i=Number(part),{date,week}=calendar();
 if(op==='era'){await era.press(b.dataset.do.split(':').slice(1),b);return;}
 const item=shop.find(([id])=>id===k);
 switch(op){
 case 'weather':weather=({auto:'night',night:'day',day:'auto'})[weather];break;
 case 'rain':rain=!rain;break;
 case 'hidden':gain('hidden',10);break;
 case 'vault':if(stampCount()>=3)gain('vault',30);break;
 case 'daily':if(s.last!==date){s.last=date;s.balance+=10;notice='صندوق اليوم · +١٠ دراهم';store();}break;
 case 'weekly':if(s.claim!==week&&Object.keys(s.week).length>=3){s.claim=week;s.balance+=30;notice='مكافأة الأسبوع · +٣٠ درهمًا';store();}break;
 case 'task':if(tasks.find(t=>t[0]===k)?.[4]())gain(k,15);break;
 case 'buy':
   if(item&&s.items[k]==null&&s.balance>=item[2]){
     s.balance-=item[2];s.items[k]=true;era.record('decor','اقتناء '+item[1]);if(k==='wall'||k==='floor')s[k]=true;
     notice='وضعت '+item[1]+' في بيتك';store();
   }break;
 case 'place':if(item&&s.items[k]!=null){s.items[k]=!s.items[k];if(k==='wall'||k==='floor')s[k]=s.items[k];store();}break;
 case 'plant':
   if(s.palms<3){if(s.palms&&s.balance<5)notice='تحتاج خمسة دراهم. جرّب صندوق اليوم.';else{if(s.palms)s.balance-=5;s.palms++;era.record('plant','غرس نخلة');store();}}break;
 case 'quiz':
   run.pass=adv[i].steps.find(t=>t.type==='choice').answer===n;
   if(!run.pass)notice='جرّب إجابة ثانية';break;
 case 'name':s.name=$('#awName').value.trim().slice(0,24);store();notice='حُفظ الاسم';break;
 case 'download':case 'share':try{await picture(op==='share');return;}catch{notice='تعذّر إنشاء الصورة على هذا الجهاز';}break;
 case 'again':startGame();break;
 default:if(page==='game')play(i,op,n);
 }
 render();
 const focus=[...root.querySelectorAll('[data-do]')].find(x=>x.dataset.do===b.dataset.do&&!x.disabled);
 focus?.focus({preventScroll:true});
};
const entryLabels=['Age of Civilizations · Choose a career','Explore Athar','My career and friends','Travel map','World games','My passport'];
const entries=[];
function localizeEntries(){
 const en=document.documentElement.lang==='en';
 entries.forEach((entry,i)=>{if(!entry)return;const [a,txt]=entry;a.dir=en?'ltr':'rtl';a.querySelector('.aw-caption').textContent=en?entryLabels[i]:txt;a.querySelector('strong').textContent=en?'→':'←';});
}
const linkIn=(selector,id,txt,where='afterend')=>{
 const host=$(selector);
 if(!host){entries.push(null);return;}
 host.insertAdjacentHTML(where,`<a class="aw-entry" href="${base+id}" dir="rtl"><b>✦</b><span class="aw-caption">${txt}</span><strong>←</strong></a>`);
 entries.push([where==="beforeend"?host.lastElementChild:host.nextElementSibling,txt]);
};
linkIn('#home .home-hubs','era','عصر الحضارات · اختر مهنتك وابدأ رحلتك');
linkIn('#play > .sub','district','ادخل عالم أَثَر');
linkIn('#village .village-simple-head','era','عصر الحضارات · مهنتي وأصدقائي','beforeend');
linkIn('#atlas > h2','map','خريطة الرحلات');
linkIn('#games > h2','games','ألعاب عالم أَثَر');
linkIn('#profileCard','passport','جواز سفري');
localizeEntries();
new MutationObserver(localizeEntries).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
// Small pen-and-ink vignettes leave the existing translated titles intact.
const outlines={
 learn:'M7 15Q27 8 42 20Q56 8 77 15V59Q57 53 42 64Q26 53 7 59ZM42 20V64M15 25L32 28M15 35L32 38M52 28L68 24M52 38L68 34',
 play:'M42 5L73 22V56L42 73L11 56V22ZM11 22L42 40L73 22M42 40V73M28 17L59 30M25 48L28 50M56 44L59 42M56 56L59 54',
 worship:'M54 7A32 32 0 1 0 74 55A31 31 0 0 1 54 7ZM62 16V36M52 26H72'
};
for(const [id,d] of Object.entries(outlines)){
 const title=$('#'+id+' > h2');if(!title)continue;
 const wrap=document.createElement('div');wrap.className='aw-hub';
 title.before(wrap);wrap.append(title);
 wrap.insertAdjacentHTML('beforeend','<svg aria-hidden="true" viewBox="0 0 86 80"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>');
}
function openRoute(){
 const h=location.hash,active=h.startsWith(base);
 era.enter(h);
 root.hidden=!active;$('#play').classList.toggle('aw-open',active);
 if(!active){
   const atlas=slugs.indexOf(h.slice('#/atlas/'.length));
   if(h.startsWith('#/atlas/')&&atlas>=0&&atlas<5){sync();era.record('city'+atlas,'زيارة '+cities[atlas]);gain('city'+atlas,5);notice='';}
   root.replaceChildren();
   return;
 }
 [page,part]=h.slice(base.length).split('/');
 const limit=({game:games.length,episode:adv.length,city:cities.length})[page];
 if(typeof limit==='number'&&(!/^\d$/.test(part)||Number(part)>=limit))page='district';
 sync();notice='';startGame();
 if(page==='city'){era.record('city'+part,'زيارة '+cities[Number(part)]);gain('city'+part,5);}
 render();
 root.querySelector('nav .primary')?.scrollIntoView({block:'nearest',inline:'center'});
 window.scrollTo({top:0,behavior:'instant'});
}
addEventListener('hashchange',openRoute);
addEventListener('pageshow',e=>{if(e.persisted)openRoute();});
addEventListener('storage',e=>{if(e.key===key&&!root.hidden){sync();if(!era.recording())render();}});
openRoute();
$('#awLoad')?.remove();
})();
