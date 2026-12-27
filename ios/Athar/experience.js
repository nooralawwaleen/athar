'use strict'
const air=new Audio()
air.preload='none'
let airIndex=-1,airFailure=false,airPending=false,airPage=0,airSource='',airRepeat=false,autoRead=true
const speakers=['مشاري راشد العفاسي','عبد الباسط عبد الصمد','محمود خليل الحصري']
function audioURL(id){
 const voice=state.voice||0
 return 'https://cdn.islamic.network/quran/audio/'+(voice===1?192:128)+'/'+reciters[voice]+'/'+(id+1)+'.mp3'
}
function airId(){return airIndex>=0?airIndex:groupIds[1][currentPage-1]}
function airPlaying(){return !air.paused&&!air.ended&&!airFailure}
function airStatus(){
 const play=$('#toggleAudio')
 if(play)play.innerHTML=icon(airPlaying()?'pause':'play')
 const status=$('#radioStatus')
 if(status)status.textContent=airFailure?t('تعذّر الاتصال. تحقق من الإنترنت ثم اضغط التشغيل للمحاولة مجددًا.','Check your connection and tap play to retry.'):airPending?t('جارٍ الاتصال…','Connecting…'):t('التلاوة عبر الإنترنت','Online recitation')
 if(screenId==='cover')syncNative()
 const holder=$('#airMini')
 if(holder){holder.hidden=!(airPlaying()||airPending);holder.innerHTML=btn('airFull',icon('play')+' '+address(airId()))+btn('airToggle',icon(airPlaying()?'pause':'play'),'',t('تحكم','Playback'))}
}
function airClock(){
 const el=$('#seekAudio')
 if(!el)return
 const fmt=v=>Math.floor(v/60)+':'+String(Math.floor(v%60)).padStart(2,'0')
 const end=Number.isFinite(air.duration)?air.duration:0
 el.value=end?Math.round(air.currentTime/end*1000):0
 $('#nowAir').textContent=fmt(air.currentTime);$('#endAir').textContent=fmt(end)
}
function airRefresh(){
 if(screenId==='player'){
  $('#airAddress').textContent=address(airId())
  $('#airVerse').textContent=ayah(airId())
  $('#airVerse').scrollTop=0;airClock()
 }
 airStatus()
}
function pauseAir(){air.pause();airPending=false;airStatus()}
function startAir(id){
 if(id<0||id>=6236)return
 if(player){player.pause();player=null}
 airIndex=id;airPage=currentPage
 const src=audioURL(id)
 if(airSource!==src||airFailure){airSource=src;air.src=src}
 airFailure=false;airPending=true;air.loop=airRepeat&&plan()===2
 air.play().catch(e=>{if(src===airSource&&e.name!=='AbortError'){airPending=false;airFailure=true;airStatus()}})
 airRefresh()
}
function radioCommand(n){
 if(n===22){if(airPlaying()||airPending)pauseAir();else startAir(airId())}
 else startAir(airId()+(n===23?1:-1))
}
air.addEventListener('playing',()=>{airFailure=false;airPending=false;airStatus()})
air.addEventListener('pause',airStatus)
air.addEventListener('error',()=>{airFailure=true;airPending=false;airStatus()})
air.addEventListener('timeupdate',airClock)
air.addEventListener('ended',()=>{
 if(autoRead&&airIndex<6235&&pos(airIndex+1)[0]===pos(airIndex)[0])startAir(airIndex+1)
 else airStatus()
})
paths.pause='M8 5v14M16 5v14'
paths.fast='M4 5l12 7-12 7zM19 5v14'
paths.rewind='M20 5L8 12l12 7zM5 5v14'
paths.chev='M5 9l7 7 7-7'
views.player=()=>'<header>'+btn('airClose',icon('chev'),'round',t('رجوع','Back'))+t('مشغّل التلاوة','Recitation')+btn('airRead',icon('book'),'round',t('قراءة','Read'))+'</header><div class="music"><section class="record"><img src="binding.jpg" alt=""><div class="voice">'+option('voice',t('القارئ','Reciter'),speakers,state.voice||0)+'</div></section><section><h2 id="airAddress">'+address(airId())+'</h2><div class="verse" id="airVerse">'+ayah(airId())+'</div><input id="seekAudio" dir="ltr" type="range" min="0" max="1000" value="0" aria-label="Seek"><div dir="ltr" class="flex"><small id="nowAir">0:00</small><small id="endAir">0:00</small></div><div class="transport" dir="ltr">'+btn('airPrev',icon('rewind'),'',t('السابقة','Previous'))+'<button id="toggleAudio" data-a="airToggle" aria-label="'+t('تشغيل أو إيقاف','Play or pause')+'">'+icon(airPlaying()?'pause':'play')+'</button>'+btn('airNext',icon('fast'),'',t('التالية','Next'))+'</div><div class="modes">'+btn('airAuto',t('متابعة السورة','Continuous'),autoRead?'on':'')+btn('airLoop',(plan()===2?'':icon('lock'))+t('تكرار الآية','Repeat'),airRepeat?'on':'')+'</div><small id="radioStatus"></small></section></div>'
document.addEventListener('input',e=>{
 if(e.target.id==='seekAudio'&&Number.isFinite(air.duration))air.currentTime=air.duration*e.target.value/1000
})
document.addEventListener('change',e=>{
 if(e.target.dataset.k==='voice'){
  if(airPlaying())startAir(airId())
  else{air.removeAttribute('src');airSource='';airFailure=false;airStatus()}
 }
})
let focusIndex=0
views.focusDhikr=()=>{
 const g=dhikr[idx],a=g.items[focusIndex],count=state.counts[idx+'-'+focusIndex]||0
 return header(label(g),'group '+idx,(focusIndex+1)+' / '+g.items.length)+'<div class="ribbons">'+g.items.map((m,i)=>'<i class="'+(i===focusIndex?'selected':state.counts[idx+'-'+i]===m.n?'complete':'')+'"></i>').join('')+'</div><section class="session"><div class="verse">'+a.ar+'</div>'+t('','<p>'+a.en+'</p>')+'<small>'+t(a.srcAr,a.srcEn)+'</small><div class="countFace" style="--filled:'+count*360/a.n+'deg">'+btn('tapDhikr','<b>'+count+'</b><small>'+t('من ','of ')+a.n+'</small>')+'</div><div class="flex">'+btn('prevDhikr',t('السابق','Previous'))+btn('undoDhikr',t('تراجع','Undo'))+btn('nextDhikr',focusIndex+1<g.items.length?t('التالي','Next'):t('إنهاء','Finish'),'gold')+'</div></section>'
}
const classicGroup=views.group,classicHeart=views.heart
views.group=()=>classicGroup().replace('</header>','</header>'+btn('oneDhikr',t('ذكر واحد في كل مرة','One at a time'),'primary'))
views.heart=()=>classicHeart().replace('</header>','</header><div class="dhikrHero">'+btn('session '+folder,label(dhikr[folder])+'<small>'+progress(folder)+'</small>')+btn('counter',icon('bead')+' '+t('المسبحة','Tasbih'))+'</div>')
function action4(a,n,b){
 switch(a){
  case 'navBack':case 'airClose':follow('back');return true
  case 'airToggle':radioCommand(22);return true
  case 'airNext':radioCommand(23);return true
  case 'airPrev':radioCommand(24);return true
  case 'airFull':follow('player');return true
  case 'airRead':{
   const id=airId();[idx,verse]=pos(id);state.paperPage=currentPage=db.meta[id][0]
   save();readerMode=0;screenId='read';render();return true
  }
  case 'airAuto':autoRead=!autoRead;break
  case 'airLoop':
   if(plan()!==2){follow('plans');return true}
   airRepeat=!airRepeat;air.loop=airRepeat;break
  case 'oneDhikr':case 'session':{
   if(a==='session')idx=+n
   focusIndex=Math.max(0,dhikr[idx].items.findIndex((entry,i)=>(state.counts[idx+'-'+i]||0)<entry.n))
   screenId='focusDhikr';break
  }
  case 'tapDhikr':case 'undoDhikr':{
   refresh()
   const k=idx+'-'+focusIndex,entry=dhikr[idx].items[focusIndex]
   if(a==='tapDhikr'&&state.counts[k]===entry.n)return action4('nextDhikr')
   state.counts[k]=Math.min(entry.n,Math.max(0,(state.counts[k]||0)+(a==='tapDhikr'?1:-1)))
   save()
   const x=$('.countFace')
   x.style.setProperty('--filled',state.counts[k]*360/entry.n+'deg')
   x.querySelector('b').textContent=state.counts[k]
   x.classList.toggle('finished',state.counts[k]===entry.n)
   return true
  }
  case 'nextDhikr':
   if(focusIndex+1===dhikr[idx].items.length)screenId='heart'
   else focusIndex++
   break
  case 'prevDhikr':focusIndex=Math.max(0,focusIndex-1);break
  case 'listen':
   if(screenId==='read'&&bridge){follow('player');startAir(+n);return true}
   pauseAir();return false
  case 'playback':pauseAir();return false
  default:return false
 }
 render();return true
}
function addMini(){
 if(screenId==='player'){airRefresh();return}
 if(screenId==='folio'||surfaces.has(screenId))return
 const holder=document.createElement('aside');holder.id='airMini';$('main').append(holder)
 airStatus()
}
