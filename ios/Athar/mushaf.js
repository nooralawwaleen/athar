'use strict'
const arabic=n=>String(n).replace(/\d/g,d=>'٠١٢٣٤٥٦٧٨٩'[d])
let currentPage=state.paperPage||1
const spread=()=>innerWidth>=900&&innerWidth>innerHeight&&innerHeight>=500
const firstLeaf=()=>spread()?currentPage-currentPage%2:currentPage
function paperLink(){
 return btn('folio '+currentPage,icon('book')+'　'+t('المصحف الكامل · صفحة ','Mushaf · Page ')+currentPage,'primary openpaper')
}
function openPaper(n){
 currentPage=Math.min(604,Math.max(1,n));state.paperPage=currentPage;save()
 screenId='folio';render()
}
function leaf(p){
 if(p<1||p>604)return '<div class="coverpage"><div>❖<br>القرآن الكريم<br>❖</div></div>'
 let a=groupIds[1][p-1],end=groupIds[1][p]??6236,body=''
 for(let id=a;id<end;id++){
  const [s,v]=pos(id)
  if(v===0)body+='<div class="titleband">✧　'+quran[s].ar+'　✧</div>'
  body+='<span data-id="'+id+'">'+ayah(id)+'<span class="num"> ﴿'+arabic(v+1)+'﴾</span></span> '
 }
 return '<section class="paperleaf"><div class="foliohead">'+quran[pos(a)[0]].ar+'<span>الجزء '+arabic(db.meta[a][1])+'</span></div><div class="ink"><div>'+body+'</div></div><div class="pageNo">ـ　'+arabic(p)+'　ـ</div></section>'
}
views.folio=()=>{
 let f=firstLeaf()
 return '<div id="reader" class="paper'+(state.stock||0)+'"><div class="controls">'+(window.webkit?.messageHandlers?.atharUI?btn('navBack',icon('back'),'',t('رجوع','Back')):'')+btn('book',t('الفهرس','Index'))+btn('stock',t('لون الورق','Paper'))+btn('hideUI',t('خلوة','Focus'))+'</div><div id="leaves" dir="rtl">'+leaf(f)+(spread()?leaf(f+1):'')+'</div><div class="controls">'+btn('flip -1',t('→ السابقة','Previous'))+'<small>'+t('المس آية لفتح أدواتها','Tap a verse for tools')+'</small>'+btn('flip 1',t('التالية ←','Next'))+'</div></div>'
}
function fitPages(){
 for(const el of document.querySelectorAll('.ink')){
  let lo=6,hi=Math.min(el.clientWidth/12,el.clientHeight/14)
  const child=el.firstElementChild
  for(let i=0;i<10;i++){
   let size=(lo+hi)/2
   child.style.fontSize=size+'px'
   if(child.scrollHeight<=el.clientHeight-3&&child.scrollWidth<=el.clientWidth+1)lo=size
   else hi=size
  }
  child.style.fontSize=lo+'px'
 }
}
function flip(step){openPaper(firstLeaf()+step*(spread()?2:1))}
function paperAction(a,n,b){
 if(a==='folio')openPaper(+n)
 else if(a==='flip')flip(+n)
 else if(a==='stock'){state.stock=((state.stock||0)+1)%6;save();$('#reader').className='paper'+state.stock}
 else if(a==='hideUI'){$('#reader').classList.toggle('focus');fitPages()}
 else return false
 return true
}
let down
document.addEventListener('touchstart',e=>{down=e.touches.length===1&&e.target.closest('#leaves')?e.touches[0]:null},{passive:true})
document.addEventListener('touchend',e=>{
 if(!down||screenId!=='folio')return
 const x=e.changedTouches[0].clientX-down.clientX,y=e.changedTouches[0].clientY-down.clientY
 down=null
 if(Math.abs(x)>45&&Math.abs(x)>Math.abs(y)*1.5){if(e.cancelable)e.preventDefault();flip(x>0?1:-1)}
},{passive:false})
document.addEventListener('click',e=>{
 if(!e.target.closest('#leaves'))return
 let el=e.target.closest('[data-id]')
 if($('#reader').classList.contains('focus')||!el){paperAction('hideUI');return}
 let id=+el.dataset.id;state.paperPage=currentPage=db.meta[id][0];save()
 ;[idx,verse]=pos(id);screenId='read';readerMode=0;render()
})
document.addEventListener('keydown',e=>{if(screenId==='folio'&&['ArrowLeft','ArrowRight'].includes(e.key))flip(e.key==='ArrowLeft'?1:-1)})
let pending
window.addEventListener('resize',()=>{if(screenId==='folio'){clearTimeout(pending);pending=setTimeout(()=>{if(screenId==='folio')render()},100)}})
document.fonts.load('24px AtharNaskh').then(fitPages)
const oldVerse=views.read
views.read=()=>oldVerse().replace('</header>','</header>'+btn('folio '+db.meta[start[idx]+verse][0],t('عرض الصفحة كاملة','View full page'),'primary'))
const morning=views.home
views.home=()=>{
 const html=morning()
 const div=document.createElement('div');div.innerHTML=html
 const area=div.querySelector('.dashboard'),strip=area.querySelector('.strip')
 const resume=area.querySelector('.list .row')
 if(resume&&state.paperPage){resume.dataset.a='folio '+currentPage;resume.querySelector('.grow').innerHTML=address(groupIds[1][currentPage-1])+'<small>'+t('متابعة المصحف · صفحة ','Resume · Page ')+currentPage+'</small>'}
 if(area.querySelector(".grid"))area.firstElementChild.append(area.querySelector(".grid"))
 area.before(area.querySelector('.hero'),strip)
 return div.innerHTML
}
render()
