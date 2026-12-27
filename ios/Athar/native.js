// Local, one-way presentation data. Native controls send only fixed action indices.
const bridge=window.webkit?.messageHandlers?.atharUI
const routes=['home','book','prayer','heart','more','settings','folio','group','counter','qibla','library','daily','audio','back']
const trail=[]
function nativeOpen(id){
 let route=routes[id]
 if(!route)return
 if(route==='back'){
  let prev=trail.pop()||['home',0,0]
  ;[screenId,idx,verse]=prev
  render();return
 }
 if(id<5)trail.length=0
 else trail.push([screenId,idx,verse])
 if(route==='folio'){openPaper(currentPage);return}
 if(route==='daily'){
  ;[idx,verse]=pos([0,1,2,6214,3,6150,4][daily()%7]);route='read'
 }else{idx=route==='group'?folder:0;verse=0}
 screenId=route
 if(route==='prayer')calDay=0
 if(route==='book')tab=0
 render()
}
function syncNative(){
 if(!bridge)return
 const id=[0,1,2,6214,3,6150,4][daily()%7]
 const info=[screenId,activePage(),state.en?'en':'ar',document.documentElement.classList.contains('dark')?'dark':'light',
 dateLabel(),label(city),next.name,clock(next.m%1440),t('الصلاة القادمة','Next prayer'),
 t('متابعة القراءة','Resume reading'),label(quran[pos(groupIds[1][currentPage-1])[0]]),t('صفحة ','Page ')+currentPage,
 label(dhikr[folder]),title(3),title(4),title(6),t('آية اليوم','Daily verse'),ayah(id),address(id),
 ...times.filter(x=>x.i!==1).map(x=>x.name+'\n'+clock(x.m)),
 ...t(['اليوم','القرآن','الصلاة','الأذكار','المزيد'],['Today','Quran','Prayer','Adhkar','More']),
 t('أَثَر','Athar'),t('الإعدادات','Settings'),t('تلاوة','Listen'),String(times.filter(x=>x.i!==1).findIndex(x=>x.i===next.i)),
 state.large?'1':'0',t('بعد ','In ')+clock(next.m-minutes)]
 bridge.postMessage(info)
 document.documentElement.classList.add('native')
}
if(bridge){
 const drawPage=render
 render=function(keep){drawPage(keep);syncNative()}
 let origin
 document.addEventListener('touchstart',e=>{
  const x=e.touches[0].clientX
  origin=screenId!=='folio'&&(state.en?x<24:x>innerWidth-24)?x:null
 },{passive:true})
 document.addEventListener('touchend',e=>{
  if(origin!=null&&(e.changedTouches[0].clientX-origin)*(state.en?1:-1)>82)nativeOpen(13)
  origin=null
 },{passive:true})
 syncNative()
}
