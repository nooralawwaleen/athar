// Interactive scenery for the fictional market district. Logical stage 760 × 320.
window.AtharScene = function(mode,opts={}){
  const {night,rain,wall,floor,owned={},garden=0,city=0}=opts;
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const group=(x,y,body,s=1,cl='')=>`<g transform="translate(${x} ${y}) scale(${s})"><g class="${cl}">${body}</g></g>`;
  const path=(d,c)=>`<path d="${d}" fill="${c}"/>`;
  const rect=(x,y,w,h,c,r=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
  const gold='#ffcf70',ink='#163742',mint='#51ae9c',cream='#ffe6af',brick='#ad5032',wood='#783d2c';
  function palm(x,y,s){
    return group(x,y,path('M-9 0Q5-55 -3-97L5-97Q14-65 10 0Z',wood)+many(6,i=>`<g transform="translate(0 -95) rotate(${i*49-120})">${path('M0 0Q-5-44 34-56Q14-39 0 0',i%2?'#39795a':'#155d50')}</g>`)+dot(0,-94,7,'#d58c30'),s);
  }
  const arch=(x,y,c,s=1)=>group(x,y,path('M-25 0V-42Q-25-62 0-75Q25-62 25-42V0Z',c),s);
  const lamp=rect(-1,-60,2,60,wood)+dot(0,11,30,'url(#awGlow)')+path('M-12 5L0-4 12 5 9 24 0 30 -9 24Z',ink)+rect(-6,6,12,16,gold,3);
  const house=(x,y,s,tone,dome=false)=>group(x,y,
    (dome?dot(0,-83,43,tone)+rect(-2,-142,4,18,gold)+dot(0,-143,4,gold):many(6,i=>rect(i*20-59,-100,12,20,tone)))+
    rect(-60,-90,120,90,tone)+path('M30-90H60V0H30Z','#4c1b2033')+rect(-64,-92,128,6,cream)+arch(0,0,ink,.83)+[-39,39].map(i=>arch(i,-34,night?gold:wood,.38)).join(''),s);
  const sky=rect(0,0,760,320,'url(#awSky)')+(night?many(50,i=>dot(i*83%760,i*137%106,1+i%2,cream)):'')+dot(592,63,39,night?'#fff4d8':cream)+
    path('M0 109L80 42 167 113 260 73 390 146 530 106 670 54 760 125V220H0Z',night?'#334963':'#ce8c64')+
    path('M0 87L155 141 315 100 450 148 560 109 760 164V230H0Z',night?'#203753':'#b56c53');
  const camel=path('M0 0Q3-29 15-13L24-9 31-30 42-28 41-22 36-21 31 2H28L31 22H26L21 2H9L5 22H1L3 1Z','#7e432c')+rect(5,-13,16,14,brick)+rect(6,-6,14,3,gold);
  const walker=(coat)=>dot(0,0,11,'#af633e')+path('M-13 0Q-14-17 9-12L14-2Z',cream)+path('M-9 9H8L15 41H-15Z',coat)+rect(-10,19,20,4,gold)+rect(-8,41,6,5,wood)+rect(3,41,6,5,wood);
  const stall=(x,c)=>group(x,225,rect(-53,-61,6,60,wood)+rect(47,-61,6,60,wood)+many(8,i=>rect(i*15-60,-76,16,26,i%2?cream:c,6))+rect(-56,-22,112,24,wood)+rect(-60,-25,120,6,gold)+many(9,i=>dot(i*11-44,-30,6,i%3?'#e17f2b':mint)));
  const books=many(4,j=>rect(0,j*34,130,7,wood)+(j===3?'':many(12,i=>rect(i*10+5,9+j*34+(i*j%7),8,25-(i*j%7),[brick,mint,gold,'#f3d49b',ink][(i+j)%5],1))));
  let scene=sky+many(15,i=>house(i*55,180,.5+(i*5%7)/12,i%2?'#ce8252':'#eeb76f',i%4===0))+
    rect(0,175,760,150,'#d99858')+path('M247 175H434L687 320H76Z','#efbd77')+many(70,i=>rect(i*53%760,184+i*31%136,5+i%19,3,'#b66a4155',2));
  if(mode==='room'||mode==='archive'||mode==='vault'){
    scene=rect(0,0,760,228,mode==='vault'?'#17334d':wall?'#18665f':'#b86d47')+
      many(15,i=>group(i*55,8,path('M0 0L22 27 0 55 -22 27Z','#ffffff12')))+
      rect(0,211,760,110,floor?'#307672':'#965233')+many(12,i=>path(`M${i*69} 211l${(i-6)*17} 109h3L${i*69+2} 211Z`,'#542b223d'))+
      many(4,i=>rect(0,211+i*28,760,2,'#351d2940'))+arch(380,190,gold,2.48)+arch(380,190,'url(#awSky)',2.32)+dot(402,108,27,cream)+house(382,190,.47,brick,true)+palm(340,189,.47)+rect(315,185,130,9,wood)+
      group(72,86,books,1.25)+group(532,86,books,1.25)+group(252,65,lamp,1.35)+group(509,65,lamp,1.35);
    if(owned.rug||mode!=='room')scene+=path('M207 236H553L642 306H118Z',brick)+path('M220 243H540L602 296H158Z',gold)+path('M225 248H535L582 291H178Z',ink)+many(7,i=>group(250+43*i,270,path('M-18 0L0-16 18 0 0 16Z',i%2?mint:gold)));
    if(owned.sofa)scene+=rect(35,165,220,75,'#184941',18)+many(3,i=>rect(48+66*i,174,60,41,i===1?gold:mint,9))+rect(32,212,226,22,'#338279',7);
    if(owned.table||mode!=='room')scene+=rect(460,241,9,38,wood)+rect(568,241,9,38,wood)+rect(446,230,145,16,wood,8)+rect(470,218,64,12,cream,4)+group(561,199,lamp);
    if(owned.plant)scene+=palm(687,241,.92)+rect(667,215,40,41,brick,8);
    if(mode==='vault')scene+=group(365,236,rect(-54,-58,108,70,gold,12)+rect(-52,-30,104,40,wood)+rect(-9,-38,18,24,gold)+dot(0,-25,4,ink));
  }else{
    if(mode==='city'){
      const tower=(x,c)=>rect(x-12,54,24,142,cream)+rect(x-16,64,32,10,c)+rect(x-9,34,18,20,c)+path('M'+(x-12)+' 34l12-27 12 27Z',gold);
      const arcade=(x,y,n,c)=>group(x,y,rect(-37,-91,n*74,91,c)+rect(-40,-97,n*74+6,8,gold)+many(n,j=>arch(74*j,0,cream,1.24)+arch(74*j,0,ink)+group(74*j,-73,lamp,.64)));
      const fountain=group(380,258,path('M-99 0L-67-22H67L99 0 67 22H-67Z',cream)+rect(-77,-10,154,21,'#368991',11)+rect(-8,-41,16,40,cream)+rect(-32,-41,64,9,gold,5)+group(0,-41,path('M-25 0Q-10-47 0-14Q12-47 25 0Q11-29 0 0Q-13-29-25 0',mint),1,'aw-bob'));
      if(city===0)scene+=tower(235,ink)+tower(525,ink)+house(380,202,1.33,'#126670',true)+arcade(232,211,5,'#225062')+fountain;
      if(city===1)scene+=arcade(232,167,5,wood)+stall(252,brick)+stall(508,mint)+palm(143,205,.9)+palm(607,210,1.1)+fountain;
      if(city===2)scene+=rect(0,211,760,109,'#328898')+many(24,j=>rect(j*99%760,218+j*23%99,39,3,'#ffffff52'))+arcade(158,191,7,brick)+rect(94,191,572,47,cream)+many(8,j=>arch(133+j*70,239,'#21677b',.55));
      if(city===3)scene+=tower(204,brick)+tower(556,brick)+house(380,222,1.72,'#c27540')+house(249,215,1.03,wood)+house(511,215,1.03,wood)+arch(380,222,cream,1.54)+arch(380,222,ink,1.39);
      if(city===4)scene+=dot(380,122,89,'#ecaa3e')+dot(370,115,77,gold)+rect(378,15,4,26,wood)+dot(380,15,6,gold)+path('M222 200V135L282 111H478L538 135V200L478 222H282Z','#327a90')+arcade(306,222,3,'#236176')+many(2,i=>arch(252+256*i,194,cream,.72));
      if(city===5)scene+=tower(496,mint)+house(350,201,1.27,'#137054',true)+arcade(232,219,5,'#f1bd7e')+many(4,i=>palm([120,194,562,632][i],237,1+i%2*.36));
      if(opts.job!=null){
        const n=opts.level||0;
        scene+=rect(124,282,512,10,wood,4)+many(3,i=>group(i*158+220,282,
          i<n?house(0,0,.75,[brick,ink,wood,mint,'#864e40','#685080'][opts.job],i===1):
          rect(-53,-13,106,13,cream)+many(2,j=>rect(j*96-50,-86,5,84,wood))+path('M-50-86L50-22V-16L-50-80ZM-50-16L50-80V-86L-50-22Z',wood)));
      }
    }else if(mode==='garden'){
      scene+=rect(0,190,760,130,'#58874d')+many(3,i=>group(i*190+190,252,rect(-66,-15,132,40,'#834d2b',18)+ (i<garden?palm(0,0,1.2):path('M0 0Q-41-40 0-18Q30-39 0 0',mint))));
    }else{
      scene+=many(Math.min(12,Math.ceil((opts.population||0)/5)),i=>house(94+i*52,143,.46,i%2?cream:brick,i%3===0));
      scene+=house(139,211,1.26,'#d98751',true)+house(609,216,1.2,'#d68758')+stall(207,brick)+stall(558,mint)+group(279,198,lamp)+group(490,198,lamp)+
        group(320,198,group(0,0,walker(ink),1,'aw-bob')+group(85,8,walker(brick),.85),'1','aw-walk')+
        group(65,270,many(3,i=>group(i*68,0,camel,1.32)),1,'aw-caravan')+
        group(620,274,rect(0,-13,30,14,cream,6)+dot(28,-11,8,wood)+rect(3,0,4,8,wood)+rect(22,0,4,8,wood),1,'aw-bob');
    }
    scene+=palm(42,251,1.5)+palm(707,241,1.32)+group(118,38,many(4,i=>group(42*i,i%2*13,path('M0 0Q9-2 14 6Q21-3 30 0Q20 2 14 11Q8 3 0 0',ink))),1,'aw-birds');
    if(night)scene+=rect(0,0,760,320,'#04204066')+many(5,i=>dot(135+i*120,192,47,'url(#awGlow)'));
    if(rain)scene+=group(0,-50,many(110,i=>path(`M${i*47%785} ${i*127%380}l-7 23h2l7-23`,'#e4faff99')),1,'aw-rain');
  }
  return `<svg viewBox="0 0 760 320" aria-hidden="true"><defs><linearGradient id="awSky" x2="0" y2="1"><stop stop-color="${night?'#102345':'#56a3ad'}"/><stop offset=".57" stop-color="${night?'#664761':'#ffda91'}"/></linearGradient><radialGradient id="awGlow"><stop stop-color="#ffdf57"/><stop offset="1" stop-color="#ffce5100"/></radialGradient></defs>${scene}</svg>`;
};
