// A fictional, device-only adventure. No account, currency or village progression writes.
(() => {
  const head=document.querySelector('#village .village-simple-head');
  if(!head||document.getElementById('lanternGame'))return;
  const start=document.createElement('button'),box=document.createElement('dialog');
  start.type='button';start.id='lanternStart';start.setAttribute('aria-haspopup','dialog');
  box.id='lanternGame';box.setAttribute('aria-labelledby','lanternTitle');
  head.append(start);document.body.append(box);
  const key='athar.lantern.v1';
  let en=false,local=true,state={done:0,lit:false},page='intro',n=0,trial=[],hint=false,msg='';
  const t=(ar,eng)=>en?eng:ar;
  const ids=['baghdad','damascus','cairo','cordoba','jerusalem'];
  const names=()=>t(['بغداد','دمشق','القاهرة','قرطبة','القدس'],['Baghdad','Damascus','Cairo','Córdoba','Jerusalem']);
  const seals=['✦','☾','❖','✿','☀'];
  const mark=i=>'<i class="mark" role="img" aria-label="'+t(['نجمة','هلال','معيّن','زهرة','شمس'],['Star','Crescent','Diamond','Flower','Sun'])[i]+'" data-symbol="'+seals[i]+'"></i>';
  const sequences=[[2,0,1],[],[0,1,3],[1,1,1,1,1],[1,3,0,2]];
  const lights=[0,1,0,1,0];
  const same=(a,b)=>a.join(',')===b.join(',');
  const valid=x=>x&&Number.isInteger(x.done)&&x.done>=0&&x.done<=5;
  function read(){
    try{const a=JSON.parse(localStorage.getItem(key));if(valid(a))state={done:a.done,lit:a.done===5&&a.lit===true};}
    catch{local=false;}
  }
  function save(){
    try{const old=JSON.parse(localStorage.getItem(key));if(valid(old)&&old.done>state.done)state=old;
      localStorage.setItem(key,JSON.stringify(state));}catch{local=false;}
    label();
  }
  const lamp='<g stroke="#f9d487" stroke-width="2.5" stroke-linejoin="round"><path d="M27 4v9M19 15h16l10 14H9zM9 29l6 32h24l6-32M14 61l13 10 13-10" fill="#163d42"/><path d="M19 32h16l-3 25H22z" fill="#ffdf74"/><path d="M27 37q-9 14 0 16 9-2 0-16" fill="#fffce0"/></g>';
  function label(){
    en=document.documentElement.lang.startsWith('en');
    start.innerHTML='<svg viewBox="0 0 54 76" aria-hidden="true">'+lamp+'</svg><span><strong>'+t('سرّ الفانوس','The lost lantern')+'</strong><small>'+t('أختام الرحلة','Journey seals')+' · '+state.done+'/5</small></span><b>'+ (state.done===5?t('جائزتي','Reward'):state.done?t('أكمل','Resume'):t('ابدأ','Start'))+'</b>';
    document.body.classList.toggle('lantern-lit',state.lit);
  }
  function art(k){
    const colors=[['#172445','#94543f'],['#0c3340','#4f9981'],['#322544','#cd7545'],['#201d48','#99639a'],['#0d3041','#dfac56']];
    const [a,b]=colors[k];
    let points='',city='';
    for(let i=0;i<44;i++)points+='<circle cx="'+(i*157%540)+'" cy="'+(i*i*11%116)+'" r="'+(.6+i%3*.35)+'"/>';
    for(let j=0;j<19;j++){
      const x=j*32-20,h=25+(j*17+k*21)%43;
      city+='<path d="M'+x+' 173v-'+h+'h34v'+h+'" fill="#102b36"/><path d="M'+(x+8)+' '+(183-h)+'h5v9h-5z" fill="#e5b16a"/>';
      if((j+k)%4===0)city+='<path d="M'+x+' '+(173-h)+'q17-42 34 0" fill="#143743"/>';
    }
    const landmark=[
      '<path d="M55 164V76h114v88M44 76h135M60 68q50-70 100 0" fill="#133c43" stroke="#ecbb73" stroke-width="4"/><path d="M79 164v-41q30-60 60 0v41" fill="#e7a84a"/>',
      '<path d="M35 162Q85 120 63 65M71 83Q24 42 8 84M70 80q29-65 72-29M73 82q-5-63-36-61M70 80q63-32 76 15" stroke="#103735" stroke-width="13" fill="none"/><ellipse cx="393" cy="151" rx="81" ry="13" fill="#49a6a0"/>',
      '<path d="M54 164V77h22V44l11-23 11 23v32h18v88M47 80h78M66 56h42" stroke="#dcad6c" stroke-width="3" fill="#163a48"/><path d="M80 65h12v21H80z" fill="#ffdf92"/>',
      '<path d="M8 169V95Q8 59 46 59T84 95V169M84 169V95Q84 59 122 59T160 95V169" stroke="#ffe5b2" stroke-width="14" fill="none"/><path d="M8 169V95Q8 59 46 59T84 95V169M84 169V95Q84 59 122 59T160 95V169" stroke="#ae4533" stroke-width="14" stroke-dasharray="11 11" fill="none"/>',
      '<path fill="#186971" d="M41 164v-60h114v60"/><path d="M39 104Q48 45 98 43Q148 45 157 104Z" fill="#efbf54"/><path stroke="#ffe59f" stroke-width="4" d="M98 44V24M38 108h120M52 124h92"/>'
    ];
    return '<svg viewBox="0 0 540 178" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="lanSky" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient><radialGradient id="lanHalo"><stop stop-color="#ffcf59" stop-opacity=".82"/><stop offset="1" stop-color="#ffc259" stop-opacity="0"/></radialGradient></defs><rect width="540" height="178" fill="url(#lanSky)"/><g fill="#ffe3a2">'+points+'</g><circle cx="398" cy="55" r="24" fill="#fff0bb"/><g opacity=".79">'+city+'</g>'+landmark[k]+'<path d="M0 161Q83 146 157 163T316 162T540 158V180H0" fill="#0b282f"/><circle class="l-glow" cx="270" cy="102" r="96" fill="url(#lanHalo)"/><path d="M270 0v28" stroke="#ffe3a6" stroke-width="2"/><g transform="translate(223 20) scale(1.74)">'+lamp+'</g></svg>';
  }
  const button=(id,txt,css='',attrs='')=>'<button type="button" data-l="'+id+'" class="'+css+'" '+attrs+'>'+txt+'</button>';
  const row=html=>'<div class="l-flex">'+html+'</div>';
  function roadmap(){
    return '<div class="l-road">'+names().map((city,i)=>button('go'+i,'<span>'+(i<state.done?mark(i):i+1)+'</span>'+city,i<state.done?'got':'',i>state.done?'disabled':i===n?'aria-current="step"':'')).join('')+'</div>';
  }
  const stories=()=>t([
    'انطفأ فانوس القرية. وجد أمين المكتبة ثلاث قصاصات، وعلى ظهرها وصفة لصنع فتيل جديد. رتّبها من البداية.',
    'بقيت زجاجة الفانوس مغبرّة. عند السقّاء جرّتان تسعان ٥ و٣ لترات. اترك ٤ لترات بالضبط في الكبيرة لغسل زجاج الفوانيس.',
    'على باب الصائغ ثلاث بوصلات. الأولى تشير للشمال، والثانية تتجه ربع دورة مع عقارب الساعة بعدها، والثالثة نصف دورة بعد الثانية. اضبطها بالضغط.',
    'في الرواق خمسة مصابيح. كل ضغطة تقلب حالة المصباح وجارَيه المباشرين. أنرها كلها ليفتح الباب.',
    'أمامك أربعة مواضع على قاعدة الفانوس. اضغط أختام المدن بهذا الترتيب من الذاكرة أو استعن بشريط الرحلة.'
  ],[
    'The village lantern went dark. Put the three scraps of the wick maker’s recipe in the right order.',
    'The glass is dusty. Use the 5 and 3 litre jars to leave exactly 4 litres in the large one.',
    'The first compass must point north, the second a clockwise quarter turn from it, the third a half turn from the second. Tap to rotate.',
    'Light all five lamps. Tapping a lamp toggles it and its immediate neighbours.',
    'Fit the four city seals into the base in the order shown below. Use the journey strip if you need it.'
  ])[n];
  const hints=()=>t(['ابدأ بالقطن، واترك الزيت للنهاية.','املأ الكبيرة وصبّ في الصغيرة، ثم أفرغ الصغيرة وانقل إليها ما بقي. املأ الكبيرة مرة أخرى وصبّ منها.','من اليمين إلى اليسار، شمال ثم شرق ثم غرب.','من البداية اضغط الثاني ثم الثالث ثم الرابع.','الهلال، الزهرة، النجمة، المعيّن.'],['Start with cotton and finish with oil.','Fill the large jar, pour into the small one, empty the small one, transfer what remains, refill the large jar and pour again.','Left to right, north, east, west.','From the initial state tap 2, 3 and 4.','Crescent, flower, star, diamond.'])[n];
  function reset(){
    trial=[[],[0,0],[2,3,1],lights.slice(),[]][n];msg='';hint=false;
  }
  function puzzle(){
    if(n===0||n===4){
      const choices=n===0?t(['افْتِل الخيط','اغمر الفتيل بالزيت','اجمع القطن'],['Twist the thread','Dip the wick in oil','Gather cotton']):[0,1,2,3].map(mark);
      const prompt=n===4?'<b>'+sequences[4].map(i=>names()[i]).join(' · ')+'</b>':'';
      return prompt+'<div class="l-slab">'+(trial.length?trial.map(i=>choices[i]).join(en?' → ':' ← '):t('اختر بالترتيب','Choose in order'))+'</div>'+row(choices.map((c,i)=>button('pick'+i,c,trial.includes(i)?'chosen':'',trial.includes(i)?'disabled':'')).join(''));
    }
    if(n===1)return row(trial.map((v,i)=>'<div class="l-meter" style="display:grid;place-items:center"><i style="height:'+100*v/[5,3][i]+'%"></i><b dir="ltr">'+v+' / '+[5,3][i]+' L</b></div>').join(''))+row([t('املأ الكبيرة','Fill 5 L'),t('صبّ في الصغيرة','Pour into 3 L'),t('أفرغ الصغيرة','Empty 3 L')].map((s,i)=>button('pick'+i,s)).join(''));
    if(n===2)return row(trial.map((v,i)=>button('pick'+i,'<span class="l-turn">'+['↑','→','↓','←'][v]+'</span> '+(i+1),'','aria-label="'+(i+1)+' '+t(['شمال','شرق','جنوب','غرب'],['North','East','South','West'])[v]+'"')).join(''))+button('verify',t('جرّب المفتاح','Test the key'),'l-main');
    return row(trial.map((v,i)=>button('pick'+i,(v?'✦':'○')+' '+(i+1),v?'l-lit':'l-dark','aria-pressed="'+!!v+'"')).join(''));
  }
  function card(){
    const c=box.querySelector('canvas'),g=c.getContext('2d');
    const grad=g.createLinearGradient(0,0,0,960);grad.addColorStop(0,'#0b2439');grad.addColorStop(1,'#13554d');
    g.fillStyle=grad;g.fillRect(0,0,800,960);
    g.fillStyle='#e7bf78';
    for(let k=0;k<95;k++){g.beginPath();g.arc((k*239)%800,(k*k*13)%345,k%3+1,0,7);g.fill();}
    g.strokeStyle='#f5d490';g.lineWidth=3;
    [26,38].forEach(m=>g.strokeRect(m,m,800-2*m,960-2*m));
    g.save();g.translate(400,207);g.rotate(Math.PI/8);
    for(let i=0;i<8;i++){g.rotate(Math.PI/8);g.strokeRect(-83,-83,166,166);}g.restore();
    g.textAlign='center';g.direction=en?'ltr':'rtl';
    const line=(txt,y,size,color='#fff1ca')=>{g.font='bold '+size+'px serif';g.fillStyle=color;g.fillText(txt,400,y,684);};
    line('✦',238,87,'#ffdc83');line(t('حارس الفانوس','Lantern Keeper'),425,73);
    line(t('ختمتُ أحياء قرية أَثَر الخمسة','I collected all five seals of Athar'),516,34);
    g.direction='ltr';line((en?seals:seals.slice().reverse()).join('    '),642,55,'#ffdc83');g.direction=en?'ltr':'rtl';
    line(names().join(' · '),710,30);
    line(t('سرّ الفانوس  ·  نور الأولين','The lost lantern  ·  Noor al-Awwaleen'),844,32,'#ffdc83');
    g.direction='ltr';line('@nooralawwaleen',894,24);
  }
  function render(preserve=false){
    const top=box.scrollTop,focus=document.activeElement?.dataset?.l;
    const city=names()[n];
    let title,html;
    if(page==='intro'){
      title=t('سرّ الفانوس','The lost lantern');
      html='<p>'+t('قبل أن يطلع الفجر، اختفى نور الفانوس من ساحة القرية. في كل حي ختم، ولن يعود النور حتى تجمع الخمسة.','Before dawn, the lantern in the village square went out. Collect one seal from each district to restore its light.')+'</p>'+
        button('play',t('ابدأ من ','Begin in ')+city,'l-main');
    }else if(page==='play'){
      title=city+' · '+t(['سرّ الفتيل','جرّتا السقّاء','بوصلة الصائغ','رواق المصابيح','القفل الأخير'],['The wick','Water jars','The compasses','Hall of lights','The final lock'])[n];
      html='<p>'+stories()+'</p>'+puzzle()+'<div class="l-result" role="status">'+msg+'</div>'+
        row(button('hint',hint?t('أخفِ التلميح','Hide hint'):t('تلميح','Hint'))+button('reset',t('من جديد','Reset'))+button('visit',t('زر الحي','Visit district')))+
        (hint?'<p>'+hints()+'</p>':'');
    }else if(page==='won'){
      title=mark(n)+' '+t('ختم ','Seal of ')+city;
      html='<p>'+t(['صنعت الفتيل. خذه إلى السقّاء في دمشق.','صار الزجاج صافيًا. ينتظرك صائغ القاهرة.','دلّتك البوصلة على رواق قرطبة.','انفتح الرواق. احتفظ برموز الأختام للقفل الأخير.','عاد النور إلى الساحة. اكتملت أختام الرحلة الخمسة.'],['The wick is ready. Find the water carrier in Damascus.','The glass is clear. Meet the smith in Cairo.','The compass points towards Córdoba.','The hall is open. Remember your four seals.','Light returns to the square. You have all five seals.'])[n]+'</p>'+
        button('next',n===4?t('استلم بطاقة الإنجاز','Claim your card'):t('تابع إلى ','Continue to ')+names()[n+1],'l-main')+
        row(button('visit',t('زر حي ','Explore ')+city));
    }else{
      title=t('حارس الفانوس','Lantern Keeper');
      html='<canvas class="l-card" width="800" height="960" role="img" aria-label="'+title+'"></canvas>'+
        button('download',t('احفظ البطاقة كصورة','Save card as PNG'),'l-main')+
        row(button('theme',state.lit?t('استعد المظهر الأصلي','Restore theme'):t('فعّل زينة الفانوس','Light up the header'))+button('again',t('أعد اللعب','Replay')))+
        '<div role="status" class="l-result">'+msg+'</div>';
    }
    box.innerHTML='<div class="l-sky">'+button('close','×','l-close','aria-label="'+t('إغلاق','Close')+'"')+(page==='prize'?'':art(n))+'</div><div class="l-body">'+roadmap()+
      '<h2 id="lanternTitle">'+title+'</h2>'+html+'<small class="l-meta">'+t('مغامرة خيالية · ','Fictional quest · ')+(local?t('تُحفظ الأختام على هذا الجهاز','Seals saved on this device'):t('الحفظ متاح لهذه الجلسة فقط','Session only'))+'</small></div>';
    if(page==='prize'){card();const canvas=box.querySelector('canvas');const img=new Image();img.className='l-card';img.alt=title;img.src=canvas.toDataURL('image/png');canvas.replaceWith(img);}
    if(preserve&&focus)Array.from(box.querySelectorAll('button')).find(b=>b.dataset.l===focus&&!b.disabled)?.focus({preventScroll:true});
    box.scrollTop=preserve?top:0;
  }
  function play(i){n=i;page='play';reset();render();}
  function success(){
    if(n===state.done){state.done++;if(state.done===5)state.lit=true;save();}
    msg='';page='won';render();
  }
  function pick(i){
    msg='';
    if(n===1){
      const before=trial.join();
      if(i===0)trial[0]=5;
      if(i===1){const transfer=Math.min(trial[0],3-trial[1]);trial[0]-=transfer;trial[1]+=transfer;}
      if(i===2)trial[1]=0;
      if(before===trial.join())msg=t('لم يتغيّر الماء، جرّب حركة ثانية.','No change. Try another move.');
      if(trial[0]===4)return success();
    }else if(n===2)trial[i]=(trial[i]+1)%4;
    else if(n===3){
      for(let j=Math.max(i-1,0);j<=Math.min(4,i+1);j++)trial[j]=1-trial[j];
      if(same(trial,sequences[n]))return success();
    }else{
      if(i!==sequences[n][trial.length])msg=t('جرّب اختيارًا آخر. احتفظت بخطواتك الصحيحة.','Try another. Correct steps kept.');
      else trial.push(i);
      if(same(trial,sequences[n]))return success();
    }
    render(true);
  }
  start.onclick=()=>{
    read();label();n=Math.min(4,state.done);page=state.done===5?'prize':state.done?'play':'intro';reset();
    render();box.showModal();
  };
  box.addEventListener('click',e=>{
    const action=e.target.closest('[data-l]')?.dataset.l;
    if(!action)return;
    if(action==='close')return box.close();
    if(action.startsWith('go'))return play(+action.slice(2));
    if(action==='play')return play(n);
    if(action==='again')return play(0);
    if(action==='next'){
      if(n<4)return play(n+1);
      page='prize';render();return;
    }
    if(action==='reset'){reset();render(true);return;}
    if(action==='hint'){hint=!hint;render(true);box.querySelector('.l-meta').scrollIntoView({block:'nearest'});return;}
    if(action.startsWith('pick'))return pick(+action.slice(4));
    if(action==='verify'){
      if(same(trial,sequences[2]))return success();
      msg=t('راجع اتجاه كل سهم.','Check each direction.');render(true);return;
    }
    if(action==='visit'){
      const target=document.querySelector('#villageLandmarks [data-quarter="'+ids[n]+'"]');
      if(!target){msg=t('الخريطة قيد التحميل.','Map is loading.');render(true);return;}
      box.close();target.click();document.getElementById('villageMapWrap').scrollIntoView({block:'center'});return;
    }
    if(action==='theme'){state.lit=!state.lit;save();msg=t('تم تحديث واجهة القرية.','Village header updated.');render(true);return;}
    if(action==='download'){
      const a=document.createElement('a');a.href=box.querySelector('img').src;a.download='Athar-Lantern.png';a.click();
      msg=t('على الجوال يمكنك أيضًا الضغط مطوّلًا على الصورة.','On mobile you can also hold the image.');render(true);
    }
  });
  addEventListener('hashchange',()=>{if(box.open)box.close();});
  addEventListener('storage',e=>{if(e.key===key){read();label();}});
  new MutationObserver(()=>{label();if(box.open)render();}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  read();label();
})();
