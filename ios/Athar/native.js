'use strict'
// Point-based layout packets for UIKit. Only action IDs return to the local model.
const bridge=window.webkit?.messageHandlers?.atharUI
const surfaces=new Set(['home','cover','dial'])
const trail=[]
let chosenPrayer=-1,viewport,priorRoute,deadline=0,lastTick=''
const eventMap=['home','cover','dial','heart','more','settings','folio','group','counter','qibla','library','daily','audio','back','book','prayer','month','tools','profile','saved','savedVerse','player','playerToggle','playerNext','playerPrev','city','toggleClock','dailyInfo','plan']
function timeText(){
 const n=Math.max(0,deadline-Math.floor(Date.now()/1000))
 return t('بعد ','In ')+clock(Math.floor(n/60))+':'+String(n%60).padStart(2,'0')
}
function follow(target,tabTap=false){
 if(target==='back'){
  const p=trail.pop()
  if(p){priorRoute=null;[screenId,idx,verse,readerMode,focusIndex,tab]=p;render();return}
  target=({read:'book',group:'heart',folio:'cover',book:'cover',prayer:'dial',plans:'more'})[screenId]||'home'
 }else if(tabTap){priorRoute=null;trail.length=0}
 if(target==='folio'){openPaper(currentPage);return}
 if(target==='saved'&&!plan())target='plans'
 if(target==='plan')target=plan()?'khatm':'plans'
 if(target==='savedVerse'||target==='daily'){
  const id=target==='daily'?[0,1,2,6214,3,6150,4][daily()%7]:savedId()
  ;[idx,verse]=pos(id);readerMode=0;target='read'
 }else{idx=target==='group'?folder:0;verse=0}
 if(target==='prayer')calDay=0
 if(target==='book')tab=0
 if(target==='dial')chosenPrayer=-1
 screenId=target;render()
}
window.atharTap=id=>{
 if(id>=30&&id<35){
  if(screenId==='home')follow('dial',true)
  chosenPrayer=chosenPrayer===id-30?-1:id-30
  syncNative();return
 }
 const k=eventMap[id]
 if(k==='toggleClock'){chosenPrayer=-1;syncNative();return}
 if(id>=22&&id<=24){radioCommand(id);return}
 if(k)follow(k,id<5)
}
function sceneLayout([w,h,top,bottom,left,right]){
 const {min,max}=Math
 const dark=document.documentElement.classList.contains('dark'),pad=w>=710,land=pad&&w>h
 const ar=!state.en,scale=state.large?1.12:1
 const name=screenId,home=name==='home',dial=name==='dial',cover=name==='cover'
 const white=0xfff8e8,ivory=0xf9f2e3,green=0x104b3c,pine=0x073a30,deep=0x03281f,brass=0x855921,pale=0xf7d797
 const bg=home?0x083438:cover?deep:dark?0x0e2725:ivory
 const edge=max(14,left+8,right+8,min(w*.043,44)),mid=w/2,uw=w-edge*2
 const ink=dark?white:pine,soft=dark?0x193932:0xfffaef
 const navH=pad?73:66,navY=h-bottom-navH-7,navW=min(uw,600)
 const H=max(h,top+bottom+(land?580:pad?780:560)),end=H-bottom-navH-7,sy=end-top
 const script=ar?'NotoNaskhArabic-Regular':'Georgia'
 const face=['sun.haze.fill','sun.max.fill','sun.min.fill','sunset.fill','moon.stars.fill']
 const surface=[],dock=[]
 let out=surface
 const text=(s,x,y,b,d,z,c=white,f='',timer=0)=>out.push(['text',x-b/2,y,b,d,String(s),z,c,f,+home,timer])
 const pic=(im,x,y,b,d,mode=2,r=0)=>out.push(['image',x,y,b,d,im,mode,r])
 const iconAt=(k,x,y,b,c)=>out.push(['icon',x-b/2,y-b/2,b,b,k,c])
 const rect=(x,y,b,d,c,a=1,r=0,stroke=white,alpha=0,line=0,kind='box')=>out.push([kind,x,y,b,d,c,a,r,stroke,alpha,line])
 const glass=(x,y,b,d,r,a=.31)=>rect(x,y,b,d,0x082723,a,r,white,.51,.8,'glass')
 const tap=(id,x,y,b,d,s)=>out.push(['tap',x,y,b,d,id,s])
 const dot=(x,y,r,c,line=0)=>rect(x-r,y-r,r*2,r*2,c,1,r,white,.93,line)
 function round(id,k,x,y,s,bright=true){
  if(bright)glass(x-22,y-22,44,44,22,.17)
  else rect(x-22,y-22,44,44,soft,.95,22,brass,.29,.8)
  iconAt(k,x,y,21,bright?white:ink);tap(id,x-23,y-23,46,46,s)
 }
 const at=(i,n)=>ar?(n-1)/2-i:i-(n-1)/2
 const series=times.filter(x=>x.i!==1).map(x=>next.m>=1440&&x.i===0?next:x)
 const active=series.findIndex(x=>x.i===next.i)
 const fmt=n=>clock((n+1440)%1440)
 function band(cx,y,width,height,selected){
  const step=(width-12)/5,small=width<350
  if(home)glass(cx-width/2,y,width,height,26,.36)
  else rect(cx-width/2,y,width,height,soft,.95,23,brass,.26,.7)
  series.forEach((p,i)=>{
   const x=cx+at(i,5)*step,on=selected===i,c=home||on?white:ink
   if(on)rect(x-step/2+1,y+5,step-2,height-10,home?white:green,home?.19:1,19,pale,.55,.7)
   iconAt(face[i],x,y+height*.246,small?16:20,home||on?pale:brass)
   text(p.name,x,y+height*.39,step-3,height*.26,(small?12:14)*scale,c)
   text(fmt(p.m),x,y+height*.62,step-3,height*.27,small?14:16,c,'Georgia')
   tap(30+i,x-step/2,y,step,height,p.name+' '+fmt(p.m))
  })
 }
 function count(x,y,b,c){
  const now=new Date()
  deadline=Math.floor(+now/1000)-now.getSeconds()+(next.m-minutes)*60
  lastTick=timeText();text(lastTick,x,y,b,26,16*scale,c,'',1)
 }
 if(home||dial){
  round(5,'slider.horizontal.3',ar?edge+22:w-edge-22,top+31,t('الإعدادات','Settings'),home)
  text(t('أَثَر','Athar'),home?(ar?w-edge-31:edge+31):mid,top+1,75,59,ar?34:23,home?white:ink,script)
 }
 if(home){
  const wide=w/H>.67,iw=wide?max(w,H*1.5):w
  surface.unshift(['image',-(iw-w)*.33,0,iw,H,wide?'horizon.jpg':'lake.jpg',2,0],['box',0,0,w,H,0x001a20,dark?.32:.12,0,0,0,0])
  tap(11,ar?w-edge-63:edge,top+2,64,55,t('آية اليوم','Daily verse'))
  const x=wide?w*.735:mid,z=wide?min(w*.13,138,sy*.198):min(w*.231,sy*.163)
  const y=wide?top+sy*(sy<650?.115:.166):top+max(43,sy*.075),b=wide?w*.47:uw
  text(t('الصلاة القادمة','Next prayer')+'   ·   '+label(city),x,y,b,24,pad?19:15)
  text(next.name,x,y+24,b,z*.55,z*.39,white,script)
  text(fmt(next.m),x,y+22+z*.48,b,z*1.18,z,white,'Baskerville')
  const cy=y+22+z*1.6
  count(x,cy,b,white);tap(2,x-b/2,y,b,cy+24-y,t('ساعة الصلاة','Prayer dial'))
  if(wide&&sy>575)text(dateLabel(),x,cy+36,b,36,19,pale,script)
  const bh=pad?91:H<700?76:84,by=end-bh-(pad?29:16)
  const pw=pad?300:min(236,uw-108),ph=pad?62:51,py=by-ph-(wide?28:16)
  const px=mid-pw/2,resume=t('متابعة القراءة','Resume')
  glass(px,py,pw,ph,ph/2)
  iconAt('book',px+(ar?pw-29:29),py+ph/2,22,white)
  text(resume,mid+(ar?-13:13),py,pw-52,ph,pad?23:18,white,script)
  tap(6,px,py,pw,ph,resume)
  const d=max(pw/2+27,(pad?390:min(uw,334))/2-22)*(ar?1:-1)
  round(7,folder?'moon.stars':'sun.max',mid+d,py+ph/2,label(dhikr[folder]))
  round(8,'circle.dotted',mid-d,py+ph/2,title(3))
  band(mid,by,min(uw,660),bh,active)
 }
 if(dial){
  const i=chosenPrayer>=0?chosenPrayer:active,p=series[i]
  const x=land?w*.731:mid,tx=land?w*.246:mid,other=land?w*.408:min(uw,584)
  const bh=pad?94:79,low=end-16-(pad?103:87),startY=top+61
  const row=land?top+sy*.415:low-bh-12
  const dim=min((land?w*.49:uw)*1.046,land?sy-109:row-startY-10)
  const cy=land?top+sy*.49:(startY+row)/2
  round(16,'calendar',ar?w-edge-22:edge+22,top+31,t('التقويم','Calendar'),false)
  pic('Dial.png',x-dim/2,cy-dim/2,dim,dim,1)
  function point(m){let a=m/720*Math.PI;return [x+dim*.3475*Math.sin(a),cy-dim*.3475*Math.cos(a)]}
  series.forEach((q,j)=>dot(...point(q.m),dim*(i===j?.019:.011),pine,1))
  const [ax,ay]=point(minutes)
  dot(ax,ay,dim*.023,0xe3a32e,1.4);dot(ax-dim*.003,ay-dim*.004,dim*.007,pale)
  iconAt(face[i],x,cy-dim*.216,dim*.069,brass)
  text(p.name,x,cy-dim*.17,dim*.56,dim*.12,dim*.089,pine,script)
  text(fmt(p.m),x,cy-dim*.075,dim*.62,dim*.168,dim*.151,pine,'Baskerville')
  if(i===active)count(x,cy+dim*.098,dim*.53,brass)
  else text(t('العودة للتالية','Show next'),x,cy+dim*.088,dim*.5,dim*.109,15,brass)
  text(label(city),x,cy+dim*.177,dim*.4,dim*.09,dim*.052,pine,script)
  tap(26,x-dim*.3,cy-dim*.26,dim*.6,dim*.52,p.name+' '+fmt(p.m))
  if(land){
   text(label(city),tx,row-128,other,55,35,ink,script)
   text(dateLabel(),tx,row-70,other,42,22,ink)
  }
  band(tx,row,other,bh,i)
  const y=land?row+bh+34:low
  ;[[15,'list.bullet',t('المواقيت','Times')],[9,'location.north.fill',title(4)],[18,'checkmark.circle',t('متابعة','Track')],[17,'moon.stars',t('قيام الليل','Night')]].forEach(([id,s,l],j)=>{
    const dx=other/4,mx=tx+at(j,4)*dx,hs=min(pad?58:50,dx-7)
    rect(mx-hs/2,y,hs,hs,soft,1,hs/2,brass,.4,.7)
    iconAt(s,mx,y+hs/2,hs*.48,ink);text(l,mx,y+hs+3,dx-4,26,14,ink)
    tap(id,mx-dx/2,y,dx,hs+30,l)
  })
 }
 if(cover){
  const id=groupIds[1][currentPage-1],chapter=quran[pos(id)[0]]
  const x=land?w*.735:mid,b=land?w*.415:min(uw,560)
  const y=land?top+sy*.21:end-min(309,max(270,sy*.415))
  const area=land?w*.49:w,side=min(area*.99,land?sy-94:y-top-61)
  const base=land?top+(sy-side)/2+14:top+60+(y-top-60-side)/2
  pic('binding.jpg',(area-side)/2,base,side,side,1,22)
  tap(6,(area-side)/2,base,side,side,t('افتح المصحف','Open Mushaf'))
  if(!land){
   rect(0,y+21,w,H,soft);rect(0,y,w,60,soft,1,27)
   rect(mid-21,y+9,42,3,brass,.34,1.5)
  }else rect(w*.5,0,w*.5,H,soft)
  text(t('القرآن الكريم','Quran'),x,top+5,land?b-98:w-145,50,26,land?ink:white,script)
  round(14,'magnifyingglass',edge+22,top+30,t('البحث والفهرس','Search & index'))
  round(19,'bookmark',w-edge-22,top+30,title(12),!land)
  const ty=land?y+sy*.05:y+16,fh=land?70:pad?61:50
  text(label(chapter),x,ty,b,fh,pad?39:32,ink,script)
  text(t('الصفحة ','Page ')+currentPage+t('   ·   الجزء ','   ·   Juz ')+db.meta[id][1],x,ty+fh-3,b,24,16,dark?white:0x576b5d)
  const ry=ty+fh+(land?48:27),rw=min(336,b*.84)
  rect(x-rw/2,ry,rw,50,green,1,25,pale,.46,1)
  text(t('متابعة القراءة','Resume reading'),x,ry,rw-64,50,21,white,script)
  iconAt('book.fill',x+(ar?1:-1)*(rw/2-29),ry+25,19,pale)
  tap(6,x-rw/2,ry,rw,50,t('متابعة القراءة','Resume reading'))
  const iy=ry+56,iw=b*.32
  ;[[14,t('الفهرس','Index')],[20,t('علامتي','Bookmark')],[28,t('خطة ختمة','Plan')]].forEach(([k,s],j)=>{
   const mx=x+at(j,3)*iw
   text(s,mx,iy,iw,41,15*scale,ink);tap(k,mx-iw/2,iy,iw,41,s)
  })
  const my=land?iy+76:min(end-66,iy+47),mw=min(b,442),lx=x-mw/2
  rect(lx,my,mw,57,dark?0x28433b:0xefe2cb,1,28,brass,.29,.8)
  dot(lx+29,my+28.5,22,green)
  iconAt(airPlaying()?'pause.fill':'play.fill',lx+29,my+28.5,17,white)
  tap(22,lx,my,60,57,t('تشغيل أو إيقاف','Play or pause'))
  text(airFailure?t('تعذّر الاتصال','Unavailable'):address(airId()),x+12,my+3,mw-110,25,15,ink,script)
  for(let j=0;j<34;j++){
   let z=4+Math.abs(Math.sin(.32*j)*Math.cos(1.48*j))*12
   rect(x+12+(j-17)*min(5,(mw-108)/34),my+39-z/2,2.6,z,dark?pale:brass,.9,1.3)
  }
  iconAt('headphones',lx+mw-27,my+28,22,ink)
  tap(21,lx+60,my,mw-60,57,t('مشغّل التلاوة','Recitation player'))
 }
 if(name!=='folio'){
  out=dock
  const bright=home||dial||dark,x=mid-navW/2,step=(navW-12)/5
  if(home)glass(x,0,navW,navH,navH/2)
  else rect(x,0,navW,navH,dial?green:dark?0x153b33:0xfffaf0,1,navH/2,brass,.26,.85)
  const selected=({cover:'book',dial:'prayer',player:'book',group:'heart',focusDhikr:'heart',qibla:'prayer',month:'prayer',tools:'prayer',audio:'book',counter:'heart'})[name]||activePage()
  t(['اليوم','المصحف','الصلاة','الأذكار','المزيد'],['Today','Quran','Prayer','Adhkar','More']).forEach((s,i)=>{
   const cx=mid+at(i,5)*step,on=['home','book','prayer','heart','more'][i]===selected
   const c=bright?white:on?green:0x524c3b
   if(on)rect(cx-step/2+1,5,step-2,navH-10,bright?white:green,bright?.19:.105,(navH-10)/2,bright?white:green,.4,.7)
   iconAt(['house','book','clock','heart','square.grid.2x2'][i]+(on?'.fill':''),cx,navH*.36,22,c)
   text(s,cx,navH*.55,step-2,20,12.3,c)
   tap(i,cx-step/2,0,step,navH,s)
  })
 }
 return ['draw',w,h,name,+(home||dark||cover||name==='player'||name==='folio'),H,surface,dock,bg,+matchMedia('(prefers-reduced-motion: reduce)').matches,navY]
}
function syncNative(){
 if(!bridge||!viewport)return
 document.documentElement.classList.add('native')
 bridge.postMessage(sceneLayout(viewport))
}
window.atharResize=(...args)=>{
 if(args.length!==6||!args.every(Number.isFinite)||args[0]<200||args[1]<240)return
 viewport=args;syncNative()
}
if(bridge){
 const drawPage=render
 render=function(keep){
  if(priorRoute&&priorRoute[0]!==screenId){
   if(screenId==='heart'&&priorRoute[0]==='focusDhikr')trail.length=0
   else if(trail.at(-1)?.[0]===screenId&&screenId!=='read')trail.pop()
   else trail.push(priorRoute)
   if(trail.length>24)trail.shift()
  }
  priorRoute=[screenId,idx,verse,readerMode,focusIndex,tab]
  if(surfaces.has(screenId)){
   if(player){player.pause();player=null}
   if(screenId==='cover'&&!airPlaying()&&!airPending&&airPage!==currentPage){airIndex=-1;airFailure=false}
   refresh()
   const doc=document.documentElement;doc.lang=t('ar','en');doc.dir=t('rtl','ltr')
   doc.classList.toggle('dark',state.theme===2||(!state.theme&&matchMedia('(prefers-color-scheme:dark)').matches))
   doc.dataset.page=screenId;document.querySelector('main').replaceChildren()
  }else{
   drawPage(keep)
   if(trail.length&&screenId!=='player'){
    const h=$('main header'),b=h?.querySelector('button.round:first-child')
    if(b)b.dataset.a='navBack'
    else if(h)h.insertAdjacentHTML('afterbegin',btn('navBack',icon('back'),'round',t('رجوع','Back')))
   }
   addMini()
  }
  syncNative()
 }
 let origin
 document.addEventListener('touchstart',e=>{
  const p=e.touches[0]
  origin=screenId!=='folio'&&(state.en?p.clientX<24:p.clientX>innerWidth-24)?p:null
 },{passive:true})
 document.addEventListener('touchend',e=>{
  if(origin&&Math.abs(e.changedTouches[0].clientY-origin.clientY)<75&&(e.changedTouches[0].clientX-origin.clientX)*(state.en?1:-1)>82)follow('back')
  origin=null
 },{passive:true})
 setInterval(()=>{
  if(!surfaces.has(screenId))return
  if(currentMinute()!==minutes){render(true);return}
  const s=timeText()
  if(screenId!=='cover'&&s!==lastTick){bridge.postMessage(['time',s]);lastTick=s}
 },1000)
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&surfaces.has(screenId))render(true)})
 render()
 bridge.postMessage(['ready'])
}
