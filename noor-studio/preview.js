const $=id=>document.getElementById(id);
const types=['seed','water','grow','dawn','moon','sun','wall','gates','center'];
let P={placement:'top',shots:[]},ends=[];
const c=$('scene'),g=c.getContext('2d',{willReadFrequently:true}),pi=Math.PI,sin=Math.sin,cos=Math.cos;
function rect(x,y,w,h,f){g.fillStyle=f;g.fillRect(x,y,w,h)}
function ellipse(x,y,a,b,f){g.beginPath();g.ellipse(x,y,a,b,0,0,2*pi);g.fillStyle=f;g.fill()}
function path(d,f){g.fillStyle=f;g.fill(new Path2D(d))}
function glow(x,y,r,col){let a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,col);a.addColorStop(1,'#ffbf5000');rect(x-r,y-r,r*2,r*2,a)}
const navy='#081c34';
function stroke(d,color,w){g.strokeStyle=color;g.lineWidth=w;g.stroke(new Path2D(d))}
function ring(r,col,w,end=1){g.beginPath();g.arc(0,0,r,-pi/2,2*pi*end-pi/2);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
function smooth(v){v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)}
function title(s,y,size,color,arab){g.save();g.textAlign='center';g.direction=arab?'rtl':'ltr';g.font='bold '+size+'px '+(arab?'Amiri':'sans-serif');g.lineWidth=8;g.lineJoin='round';g.strokeStyle=navy;g.strokeText(s,540,y,950);g.fillStyle=color;g.fillText(s,540,y,950);g.restore()}

function draw(v){
let j=ends.findIndex(x=>x>v);if(j<0)j=ends.length-1;let item=P.shots[j],m=types.indexOf(item.motion),i=m%3,u=1-(ends[j]-v)/item.seconds,e=smooth(u),p=i+u,t=p*3,kind=['Seed','Duha','Baghdad'][Math.floor(m/3)],gold=P.color;
let day=kind==='Duha'?1-smooth((p-.7)/.4)+smooth((p-1.96)/.7):0;
let sky=g.createLinearGradient(0,0,0,1780);sky.addColorStop(0,'#051633');sky.addColorStop(.45,'#13416a');sky.addColorStop(1,'#5c8291');rect(0,0,1080,1920,sky);
for(let n=1;n<145;n++)ellipse(n*376.31%1080,n*n*.854%1420,1+n%3,1+n%3,'rgba(255,241,188,'+(.47+.32*sin(t*1.6+n))+')');
if(kind==='Duha'){
let b=g.createLinearGradient(0,0,0,1240);b.addColorStop(0,'#08203a');b.addColorStop(.45,'#367892');b.addColorStop(.86,'#f4a261');b.addColorStop(1,'#ffe09d');g.globalAlpha=day;rect(0,0,1080,1450,b);g.globalAlpha=1;
let x=320+p*138,y=1080-338*(i===0?e:i===1?1-e:e);g.save();g.globalAlpha=day;glow(x,y,521,'#ffe78dee');ellipse(x,y,128,128,'#ffedb0');g.globalAlpha=1-day;glow(764,675,234,'#bceaff77');ellipse(764,675,85,85,'#fff5c8');ellipse(732,650,85,85,'#19476c');g.restore();
for(let k=0;k<4;k++){let d='M-20 1600';for(let j=-20;j<1120;j+=12){let v=j+20*k*p;d+='L'+j+' '+(963+k*87+102*sin(v*.006+3*k)+32*cos(.014*v)+12*sin(v*.032))}path(d+'L1120 1600Z',['#547783','#365970','#1e4156','#0c3048'][k])}
let lake=g.createLinearGradient(0,1280,0,1850);lake.addColorStop(0,'#306678');lake.addColorStop(1,navy);rect(0,1280,1080,640,lake);
for(let j=0;j<84;j++){let a=sin(4*j+t)*j*.6;rect(x+a-35,1284+j*5,18+70*(1+cos(j*7+t)),2+j%3,day>.5?'#ffdc8880':'#9acfff66')}
for(let j=0;j<5;j++){let bx=114+j*74+t*39,by=797-53*sin(j+u);stroke('M'+bx+' '+by+'q12 '+(-12-9*cos(t*3+j))+' 24 0q12 '+(-12-9*cos(t*3+j))+' 24 0',navy,5)}
path('M0 1410Q260 1570 502 1640Q828 1650 1080 1380V1920H0Z','#06182d');
for(let k=0;k<7;k++){let a=[44,98,162,859,937,993,1058][k],h=178+92*cos(k*3);for(let z=0;z<4;z++){let y=1510-h+z*h*.26,w=35+z*14;path('M'+a+' '+y+'l'+w+' '+h*.42+'h-'+w*2+'Z','#06182d')}}

}else if(kind==='Seed'){
glow(540,1000,690,'#ffbb5266');ellipse(540,1010,305,305,'#ffd990');ellipse(540,1010,284,284,'#ffca73');
for(let j=0;j<3;j++){path('M0 '+(900+j*124)+'Q220 '+(800+j*214)+' 555 '+(1120+j*60)+'T1080 '+(875+j*162)+'V1800H0Z',['#659791','#276f73','#135163'][j])}
path('M0 1284Q364 1150 535 1308Q684 1170 1080 1250V1920H0Z','#694137');
path('M0 1452Q255 1302 551 1470T1080 1409V1920H0Z','#422736');
for(let j=0;j<180;j++)ellipse((j*157)%1080,1320+(j*j*3.24)%560,2+j%12,5,j%2?'#b2784a':'#342338');
g.save();g.translate(540,667+632*smooth(p*1.43));g.rotate(.6+p*2);ellipse(0,0,43,68,'#9c4c2a');ellipse(-6,1,35,59,'#c77839');stroke('M0 -55 Q-15 14 6 52','#ffdc91',6);g.restore();
let mound=smooth((p-.72)*4);ellipse(540,1310,221*mound,80*mound,'#694137');ellipse(540,1272,169*smooth(p-1),44,'#3b2b37');
if(i===1){for(let j=0;j<12;j++){let q=u*1.5-j*.045;if(q>0&&q<.95){let a=462+168*(.5+.5*sin(j*7));g.save();g.translate(a,510+821*q*q);path('M0 -39Q-33 15 0 18Q33 15 0 -39','#8bddeb');g.restore()}}}
if(i===2){g.save();g.translate(540,1280);g.scale(e,e);stroke('M0 0Q-35 -182 19 -397','#1b6350',28);for(let s of [-1,1]){g.save();g.translate(s===1?11:-9,s===1?-370:-241);g.scale(s*smooth(u*1.9),smooth(u*1.9));g.rotate(.35*(1-e)+.04*sin(t*3));path('M0 0Q6 -185 252 -158Q201 42 0 0',s===1?'#2e9764':'#3a804e');stroke('M0 0Q96 -91 215 -142','#adcf61',8);for(let j=1;j<5;j++)stroke('M'+j*36+' '+(-j*27)+'l16 -47','#92c65f',4);g.restore()}g.restore()}

}else{
g.save();g.translate(540,1030);g.rotate(-.1+p*.036);
for(let j=0;j<26;j++){let a=j*42-540;rect(a,-595,1,1190,'#83c8c92a');rect(-560,a,1120,1,'#83c8c92a')}
stroke('M460 -645 Q318 -451 492 -206 T448 275 Q352 423 565 622','#3999ac',60);
ellipse(0,0,389,389,'#0c3144');ring(403,gold,5,smooth(p*1.4));ring(376,'#d29b60',17,smooth(p*1.17));ring(352,'#ffdf99',6,smooth(p));
for(let j=0;j<64;j++){g.save();g.rotate(j*pi/32);g.globalAlpha=smooth((p-j/88)*6);rect(-8,-398,16,27,'#f1c48d');g.restore()}
for(let j=0;j<4;j++){g.save();g.rotate(j*pi/2+pi/4);for(let k=0;k<12;k++){g.save();g.rotate(.13*k+.07);g.globalAlpha=smooth((p-.68-k*.02)*4);for(let r=0;r<4;r++)rect(-10,-332+r*42,18+r,27,'#568886');g.restore()}
let f=smooth((p-1-j*.19)*5);g.globalAlpha=f;rect(-14,-392,28,303,'#fbd28d');rect(-34,-420,68,59,'#835438');rect(-18,-417,36,52,'#ffdf92');glow(0,-389,95,'#ffd370a0');g.restore()}
ring(146,'#76b5ab',6);let z=smooth(p-1.85);g.scale(z,z);glow(0,0,150,'#ffc877ac');rect(-74,-74,148,148,'#e5ad66');rect(-56,-56,112,112,navy);ellipse(0,0,42,42,'#71b58f');ring(43,gold,4);g.restore();

}
let rtl=/[\u0600-\u06ff]/.test(item.text);
title(item.text,P.placement==='top'?330:1520,rtl?88:62,gold,rtl);
title(P.handle,1690,39,'#fff4dd',/[\u0600-\u06ff]/.test(P.handle));
return j}
