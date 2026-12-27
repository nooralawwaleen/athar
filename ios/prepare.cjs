const fs=require('fs'),vm=require('vm')
const file=x=>fs.readFileSync(x,'utf8')
const save=(n,x)=>fs.writeFileSync('ios/Athar/'+n+'.json',JSON.stringify(x))
function list(f,n){let a=file(f).split('var '+n+' = ')[1].split('\n  ];')[0];return vm.runInNewContext(a+']')}
let d=list('app.js','ADHKAR'),more=list('adhkar-plus.js','CATS')
let groups=['morning','evening'].map((id,i)=>({id,ar:i?'أذكار المساء':'أذكار الصباح',en:i?'Evening':'Morning',items:d.filter(a=>a.when===id||a.when==='both').map(a=>({...a,n:a.count}))})).concat(more)
for(let g of groups){console.log(g.id,g.items.length);for(let a of g.items)if(!a.n||!a.ar||!a.en||!a.srcAr||!a.srcEn||!a.id)throw Error(a.id)}
save('dhikr',groups)
let cities=list('prayer.js','CITIES')
cities.push({id:'jeddah',ar:'جدة',en:'Jeddah',lat:21.54,lng:39.17,tz:'Asia/Riyadh'},{id:'unaizah',ar:'عنيزة',en:'Unaizah',lat:26.084,lng:43.99,tz:'Asia/Riyadh'},{id:'doha',ar:'الدوحة',en:'Doha',lat:25.29,lng:51.53,tz:'Asia/Qatar'},{id:'kuwait',ar:'الكويت',en:'Kuwait',lat:29.37,lng:47.98,tz:'Asia/Kuwait'})
save('cities',cities)
let p=file('prayer.js')
fs.writeFileSync('ios/Athar/sun.js',p.slice(p.indexOf('var METHODS'),p.indexOf('function fmtMinutes')))
let q=JSON.parse(file(process.argv[2])).data
if(q.edition.identifier!=='quran-uthmani'||q.surahs.length!==114||q.surahs.flatMap(s=>s.ayahs).length!==6236)throw Error('Edition')
save('quran',q.surahs.map(s=>({id:s.number,ar:s.name,en:s.englishName,verses:s.ayahs.map(a=>a.text)})))
