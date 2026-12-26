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
      const palette=['#398e83','#cc7044','#a83d32','#4d889f','#c99444','#ddbb80'];
      scene+=house(370,209,1.38,palette[city],city!==1)+house(235,210,.82,'#f2bd80')+house(507,209,.92,'#f4bf87',true);
      if(city===1){scene+=stall(272,brick)+stall(480,mint);}
      if(city===2)scene+=path('M327 219H413L505 320H235Z','#55adc4');
      if(city===4||city===5)scene+=rect(253,36,19,163,cream)+dot(262,36,10,gold);
    }else if(mode==='garden'){
      scene+=rect(0,190,760,130,'#58874d')+many(3,i=>group(i*190+190,252,rect(-66,-15,132,40,'#834d2b',18)+ (i<garden?palm(0,0,1.2):path('M0 0Q-41-40 0-18Q30-39 0 0',mint))));
    }else{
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
