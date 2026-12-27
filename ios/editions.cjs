const fs=require('fs'),vm=require('vm')
global.window={};require('../data.js')
let {library,benefits,quiz,speed,claims}=window.ATHAR_DATA
const raw=k=>JSON.parse(fs.readFileSync(process.argv[2]+'/'+k))
const names=fs.readFileSync('../names-duas.js','utf8')
const get=k=>vm.runInNewContext(names.split('var '+k+' = ')[1].split('\n  ];')[0]+']')
const verses=(k,id)=>{
 let a=raw(k).data,v=a.surahs.flatMap(s=>s.ayahs)
 if(a.edition.identifier!==id||v.length!==6236||!v.every((x,i)=>x.number===i+1&&x.text))throw Error(k)
 return v
}
let meta=verses('athq','quran-uthmani').map(x=>[x.page,x.juz,x.hizbQuarter])
let taf=verses('muya','ar.muyassar').map(x=>x.text)
let eng=verses('pick','en.pickthall').map(x=>x.text)
let naw=raw('nawa').hadiths.map(h=>h.text)
let content={meta,taf,eng,naw,names:get('NAMES'),duas:get('DUAS'),library,benefits,quiz:[...quiz,...speed],claims}
console.log(content.names.length,content.duas.length,content.quiz[0],content.naw[0].slice(0,60))
fs.writeFileSync('Athar/editions.js','const db='+JSON.stringify(content))
