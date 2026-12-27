// Resume only validated internal routes. Do not persist search terms, invite codes or account URLs.
(()=>{
'use strict'
const el=(tag,cls,txt)=>{const e=document.createElement(tag);e.className=cls;if(txt)e.textContent=txt;return e}
const t=(ar,en)=>document.documentElement.lang==='en'?en:ar
const read=(k)=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}}
const routes={village:['قرية أَثَر','Village'],learn:['التعلّم','Learn'],play:['اللعب','Play'],investigations:['التحقيقات','Investigations'],games:['الألعاب','Games'],library:['المكتبة','Books'],atlas:['الأطلس','Atlas'],path:['مسارك','Path'],verify:['التحقّق','Verify'],worship:['العبادة','Worship'],adhkar:['الأذكار','Adhkar'],'play/world/era':['الحضارات','Civilizations'],'play/world':['العالم','World']}
const hero=document.querySelector('#home .hero'),profile=document.getElementById('profile')
if(!hero||!profile)return
const bar=el('div','az-bar'),resume=el('a','az-resume')
bar.append(resume);hero.after(bar)
const passport=el('article','az-pass')
profile.prepend(passport)
const cities=[['بغداد','Baghdad'],['دمشق','Damascus'],['قرطبة','Cordoba'],['القاهرة','Cairo'],['القدس','Jerusalem'],['المدينة المنوّرة','Medina'],['سمرقند','Samarkand']]
function stats(){
 const world=read('athar.world.2'),saved=read('athar')
 return {marks:cities.map((n,i)=>[t(...n),!!world.wins?.['city'+i]]),books:Object.values(saved.bookProgress||{}).filter(k=>k==='done').length,cases:Object.values(saved.done||{}).filter(Boolean).length}
}
function update(){
 const page=location.hash.replace(/^#\//,'').replace(/\/$/,'')
 let last=read('athar.route.1').key
 const key=Object.keys(routes).sort((a,b)=>b.length-a.length).find(k=>page===k||page.startsWith(k+'/'))
 if(key){try{localStorage.setItem('athar.route.1',JSON.stringify({key}))}catch{}last=key}
 if(!Object.hasOwn(routes,last))last='village'
 resume.href='#/'+last
 resume.textContent=t('أكمل رحلتك','Resume')+'  ·  '+t(...routes[last])+'  '+t('←','→')
 if(page!=='profile')return
 const {marks,books,cases}=stats()
 const n=marks.filter(m=>m[1]).length
 const top=el('div','az-pass-head'),link=el('a','',t('استكشف القرية ←','Explore village →'));link.href='#/village'
 top.append(el('h2','',t('جواز رحلاتي','My passport')),link)
 const list=el('div','az-stamps')
 for(const [city,seen] of marks){
  const tag=el('span',seen?'earned':'',(seen?'✦ ':'')+city)
  tag.setAttribute('aria-label',city+(seen?t(' · تمت الزيارة',' visited'):t(' · لم تُزر',' not visited')))
  list.append(tag)
 }
 const s=el('strong','',n+' / 7 '+t('مدن','cities')+'　·　'+books+' '+t('كتب','books')+'　·　'+cases+' '+t('تحقيقات','cases'))
 const share=el('button','',t('بطاقة الرحلة','Trip card'))
 share.type='button';share.onclick=()=>makeCard(marks,n,books,cases)
 passport.replaceChildren(top,s,list,share)
}
async function makeCard(marks,n,books,cases){
 const c=el('canvas','');c.width=1080;c.height=1920
 const g=c.getContext('2d'),grad=g.createLinearGradient(0,0,880,1800)
 grad.addColorStop(0,'#174b43');grad.addColorStop(1,'#051f21');g.fillStyle=grad;g.fillRect(0,0,1080,1920)
 g.strokeStyle='#d9bb77';g.lineWidth=3;g.strokeRect(54,54,972,1812);g.lineWidth=1;g.strokeRect(67,67,946,1786)
 g.textAlign='center';g.textBaseline='middle';g.direction=t('rtl','ltr')
 function line(txt,y,size,col='#f6e3b2',x=540){g.fillStyle=col;g.font='bold '+size+'px Tajawal, sans-serif';g.fillText(txt,x,y)}
 line('✦   أَثَر   ✦',208,68);line(t('جواز رحلاتي','My passport'),360,86,'#fff6df')
 line(n+' / 7',535,114);line(t('مدن اكتشفتها','cities explored'),650,43)
 marks.forEach(([name,ok],i)=>{
   const x=i===6?540:540+(1-i%3)*294,y=840+Math.floor(i/3)*252
   g.strokeStyle=ok?'#edc977':'#708582';g.setLineDash(ok?[]:[7,9]);g.lineWidth=4;g.beginPath();g.arc(x,y,113,0,Math.PI*2);g.stroke()
   line(ok?'✦':'·',y-36,55,ok?'#ebc775':'#adc7bd',x);line(name,y+22,28,ok?'#fff6df':'#adc7bd',x)
 })
 line(books+' '+t('كتب','books')+'  ·  '+cases+' '+t('تحقيقات','cases'),1570,50,'#fff6df')
 line('@nooralawwaleen',1740,39)
 const blob=await new Promise(r=>c.toBlob(r,'image/png'))
 if(!blob)return
 const file=new File([blob],'Athar-Passport.png',{type:'image/png'})
 try{if(navigator.canShare?.({files:[file]})){await navigator.share({files:[file]});return}}catch(e){if(e.name==='AbortError')return}
 const a=el('a','');a.href=URL.createObjectURL(file);a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
for(const name of ['pageshow','hashchange','storage','focus'])window.addEventListener(name,update)
update()
})()
