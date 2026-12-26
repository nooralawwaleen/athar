// The artwork is drawn locally, with no remote images or personal data lookups.
(() => {
  'use strict';
  const themes = {
    jade: ['#061e24','#10504b','#fff6de','#f6d797','#e8d4ad'],
    ink: ['#09152c','#253c61','#fff7e8','#ffdb96','#d8dfec'],
    sand: ['#eedab6','#fffae9','#123e40','#855123','#63503d']
  };
  function studio(canvas, theme='jade', ar=true, custom) {
    const c=canvas.getContext('2d'), [edge,mid,cream,gold,soft]=custom || themes[theme] || themes.jade;
    const tau=Math.PI*2, serif='Amiri,"Noto Naskh Arabic",Georgia,serif';
    const sans='Tajawal,"Noto Sans Arabic",Arial,sans-serif';
    const font=(n,display)=>'700 '+n+'px '+(display?serif:sans);
    function label(str,y,n,ink=cream,w=838,x=540,display=false,ltr=false) {
      if(str==null||str==='')return;
      c.save();c.direction=ltr||!ar?'ltr':'rtl';c.textBaseline='middle';c.textAlign='center';
      c.font=font(n,display);
      const width=c.measureText(str).width;
      if(width>w)c.font=font(Math.max(32,Math.floor(n*w/width)),display);
      c.fillStyle=ink;c.fillText(str,x,y,w);c.restore();
    }
    function paragraph(str,y,h,n,w,ink=cream,display=true){
      let lines,step;
      const words=String(str||'').trim().split(/\s+/);
      do {
        lines=[];c.font=font(n,display);
        let line='';
        for(const word of words){
          if(line && c.measureText(line+' '+word).width>w){lines.push(line);line='';}
          line+=(line?' ':'')+word;
        }
        if(line)lines.push(line);
        step=n*(display?1.53:1.4);
        if(step*lines.length<=h||n<=20)break;
        n-=2;
      }while(true);
      lines.forEach((line,i)=>label(line,y+(i-(lines.length-1)/2)*step,n,ink,w,540,display));
    }
    function line(x,y,x2,y2,ink=gold,width=2){
      c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.lineWidth=width;c.strokeStyle=ink;c.stroke();
    }
    function seal(x,y,r,ink=gold){
      c.save();c.translate(x,y);c.strokeStyle=ink;c.lineWidth=Math.max(1.6,r*.042);
      for(let j=0;j<8;j++){
        c.rotate(tau/8);c.beginPath();c.moveTo(0,-r);c.lineTo(.27*r,-.46*r);
        c.lineTo(0,-.18*r);c.lineTo(-.27*r,-.46*r);c.closePath();c.stroke();
      }
      c.fillStyle=ink;c.beginPath();c.arc(0,0,.12*r,0,tau);c.fill();c.restore();
    }
    function rule(y,r=22,len=300){
      seal(540,y,r);
      for(const sign of [-1,1]){
        const a=540+sign*(r+18), b=540+sign*len;
        const g=c.createLinearGradient(a,y,b,y);g.addColorStop(0,gold);g.addColorStop(1,'transparent');
        line(a,y,b,y,g,2);
      }
    }
    function ground(){
      const g=c.createRadialGradient(540,664,5,540,780,1140);
      g.addColorStop(0,mid);g.addColorStop(1,edge);c.fillStyle=g;c.fillRect(0,0,1080,1920);
      c.save();
      for(const x of [0,1080])for(const y of [0,1920]){
        c.globalAlpha=.08;
        for(let k=0;k<4;k++){
          c.save();c.translate(x,y);c.rotate(k*tau/64);seal(0,0,202+k*33);c.restore();
        }
      }
      c.restore();
      const foil=c.createLinearGradient(40,80,1040,1840);
      [gold,soft,gold,soft,gold].forEach((s,i)=>foil.addColorStop(i/4,s));
      c.save();c.strokeStyle=foil;c.globalAlpha=.68;c.lineWidth=2;
      c.beginPath();c.moveTo(133,57);c.lineTo(947,57);c.arc(1023,57,76,Math.PI,Math.PI/2,true);
      c.lineTo(1023,1787);c.arc(1023,1863,76,-Math.PI/2,-Math.PI,true);
      c.lineTo(133,1863);c.arc(57,1863,76,0,-Math.PI/2,true);
      c.lineTo(57,133);c.arc(57,57,76,Math.PI/2,0,true);c.closePath();c.stroke();
      c.restore();
      for(const x of [61,1019])for(const y of [61,1859])seal(x,y,39);
    }
    function arch(top,bottom,half,paint){
      function path(delta){
        const a=half+delta,b=bottom+delta,t=top-delta;
        c.beginPath();c.moveTo(540-a,b);c.lineTo(540-a,t+a*.77);
        c.bezierCurveTo(540-a,t+a*.32,540-a*.47,t+a*.25,540,t);
        c.bezierCurveTo(540+a*.47,t+a*.25,540+a,t+a*.32,540+a,t+a*.77);
        c.lineTo(540+a,b);c.closePath();
      }
      c.save();path(0);c.clip();paint();c.restore();
      c.save();c.strokeStyle=gold;c.lineWidth=5;path(0);c.stroke();
      c.globalAlpha=.64;c.lineWidth=2;path(13);c.stroke();c.restore();
    }
    function signature(y=1660){
      rule(y-71,19,260);label('@nooralawwaleen',y,38,soft,650,540,false,true);
    }
    ground();
    return {c,label,paragraph,line,seal,rule,arch,signature,edge,mid,cream,gold,soft};
  }
  window.AtharStoryArt=Object.freeze({studio});
})();
