// Local navigation tools. Only public destinations in the catalogue can be stored.
(() => {
  'use strict';
  const $=s=>document.querySelector(s);
  const home=$('#home .home-hubs');
  if(!home || $('#acSpace'))return;
  const en=()=>document.documentElement.lang==='en';
  const tr=(ar,eng)=>en()?eng:ar;
  const el=(tag,cls,txt)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(txt!=null)x.textContent=txt;return x;};
  const btn=(text,fn,cls='')=>{const x=el('button',cls,text);x.type='button';x.onclick=fn;return x;};
  const link=(route,label,cls='')=>{const a=el('a',cls,label);a.href='#/'+route;return a;};
  const paths={
    gear:'M4 6h4m4 0h8M4 18h8m4 0h4M4 12h10m4 0h2M12 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0M18 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0M16 18a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    find:'M17 17l5 5M19 10.5A8.5 8.5 0 1 1 2 10.5a8.5 8.5 0 1 1 17 0',
    mark:'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5Z',
    clock:'M12 6v6l4 2M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0',
    grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    list:'M4 5h16M4 12h16M4 19h16',
    compass:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M16 8l-2.5 5.5L8 16l2.5-5.5Z'
  };
  function icon(k){const s=el('span','ac-ic');s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+paths[k]+'"/></svg>';return s;}
  const catalogue=[
    ["play/world/district","عالم أثر","Athar World"],["play/world/passport","جواز السفر","Passport"],["play/world/episodes","حلقات نور الأولين","Episodes"],["play/world/room","داخل البيت","Interior"],["play/world/map","خريطة الرحلات","Travel map"],["play/world/games","ألعاب العالم","World games"],
    ['learn','تعلّم','Learn'],['play','العب','Play'],['worship','عبادة','Worship'],['village','قرية أَثَر','Village'],
    ['adventures','المغامرات','Adventures'],['my-house','بيتي','My house'],['profile','ملفي','Profile'],
    ['investigations','التحقيقات','Investigations'],['atlas','أطلس المدن','Atlas'],['library','المكتبة','Library'],
    ['path','مسار سبعة أيام','Seven-day path'],['verify','تحقق من الروايات','Verify'],['hadith','الأحاديث','Hadith'],
    ['lessons','دروس قصيرة','Short lessons'],['stories','قصص الأنبياء والصحابة','Stories'],['kids','للصغار','Kids'],
    ['search','البحث','Search'],['review','المراجعة','Review'],['audio-lessons','الدروس الصوتية','Audio lessons'],
    ['packs','حزم المحتوى','Offline packs'],['search-all','البحث الشامل','Full search'],['favorites','المفضلة','Favorites'],
    ['games','الألعاب','Games'],['games/speed','تحدي الدقيقة','Speed challenge'],['games/battle','معركة الأصدقاء','Friend battle'],
    ['leaders','المتصدرون','Leaderboard'],['quran','القرآن الكريم','Quran'],['prayer','مواقيت الصلاة','Prayer times'],
    ['adhkar','أذكار الصباح والمساء','Daily adhkar'],['adhkar-plus','الأذكار والأدعية','Supplications'],
    ['hijri','التقويم الهجري','Hijri calendar'],['tools','أدوات العبادة','Tools'],['ramadan','رمضان','Ramadan'],
    ['names','أسماء الله الحسنى','Names of Allah'],['dua-poster','بطاقة دعاء','Dua card'],['tasbih','المسبحة','Tasbih'],
    ['hifz-quiz','اختبار الحفظ','Memorization quiz'],['worship-year','تقويم العبادات','Worship calendar'],
    ['qibla','القبلة','Qibla'],['stats','إحصائياتي','Stats'],['mosque','المساجد','Mosques'],['sadaqah','الصدقة','Charity'],
    ['fajr40','تحدي الفجر','Fajr challenge'],['listen','الاستماع','Listen'],['smart-notify','التنبيهات','Notifications'],
    ['settings','الإعدادات','Settings'],['whats-new','ما الجديد','What’s new'],
    ['atlas/baghdad','بغداد','Baghdad'],['atlas/damascus','دمشق','Damascus'],['atlas/cairo','القاهرة','Cairo'],
    ['atlas/cordoba','قرطبة','Córdoba'],['atlas/jerusalem','القدس','Jerusalem'],

  ];
  for(const [type,prefix] of [['books','library'],['investigations','investigations']]){
    for(const item of window.ATHAR_DATA?.[type]||[]){
      if(!/^[a-z0-9_-]+$/i.test(item.id))continue;
      const alt=window.ATHAR_DATA_EN?.[type]?.find(x=>x.id===item.id);
      catalogue.push([prefix+'/'+item.id,item.title,alt?.title||item.title]);
    }
  }
  for(const item of window.AtharAdventures?.adventures||[]){
    if(/^[a-z0-9_-]+$/i.test(item.id))catalogue.push(['adventure/'+item.id,'مغامرة · '+item.titleAr,'Adventure · '+item.titleEn]);
  }
  const byId=new Map(catalogue.map(a=>[a[0],a]));
  const name=id=>byId.get(id)?.[en()?2:1]||id;
  const key='athar.compass.1';
  function read(k){try{return JSON.parse(localStorage.getItem(k)||'{}')||{};}catch{return {};}}
  const state=read(key);
  const clean=(arr,max)=>Array.isArray(arr)?[...new Set(arr.filter(id=>byId.has(id)))].slice(0,max):[];
  let pins=clean(state.pins,6),recent=clean(state.recent,5),historyOn=state.historyOn!==false,list=!!state.list;
  let storageOK=true;
  function save(){try{localStorage.setItem(key,JSON.stringify({pins,recent,historyOn,list}));}catch{storageOK=false;}}
  const space=el('section','ac ac-space');space.id='acSpace';home.after(space);
  const bar=el('div','ac ac-bar');home.before(bar);
  const dialog=el('dialog','ac');dialog.id='acFinder';dialog.setAttribute('aria-labelledby','acTitle');document.body.append(dialog);
  const stats=el('section','ac ac-stats');$('#profileCard')?.before(stats);
  const guides=['library','investigations','atlas','path','verify','leaders','profile'].map(id=>{
    const host=$('#'+id+' > .sub')||$('#'+id+' > h2');
    const nav=el('div','ac ac-guide');host?.after(nav);return nav;
  });
  const journey=el('div','ac ac-journey');
  $('#learn .hub-tiles')?.before(journey);
  function showJourney(){
    const cases=window.ATHAR_DATA?.investigations||[],done=read('athar').done||{};
    const pending=cases.filter(c=>!done[c.id]);
    if(!cases.length)return;
    const label=el('strong','',tr('رحلة التحقيقات','Investigation journey')+' · '+(cases.length-pending.length)+'/'+cases.length);
    const line=el('div','ac-steps');
    for(const c of cases){
      const id='investigations/'+c.id;
      const step=link(id,(done[c.id]?'✓ ':'')+name(id),done[c.id]?'is-done':'');
      if(c===pending[0])step.setAttribute('aria-current','step');
      line.append(step);
    }
    const head=el('div','ac-line');
    head.append(label,pending.length?link('investigations/'+pending[0].id,tr('افتح الملف التالي','Next case')):link('review',tr('راجع ما تعلمت','Review')));
    journey.replaceChildren(head,line);
  }
  let dailyTarget;
  $('#worship .hub-tiles')?.addEventListener('click',e=>{
    const a=e.target.closest('a[href="#/home"]');
    if(!a||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
    dailyTarget=a.querySelector('[data-i18n="wird_h"]')?'#wirdDetails':'#benefitSection';
  });
  let filter='all',query='',tab='pins';
  function normal(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670ـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').trim();}
  function finder(next='all'){
    filter=next;query='';
    const h=el('h2','',tr('دليل أَثَر','Athar directory'));h.id='acTitle';
    const top=el('div','ac-line'),close=btn('×',()=>dialog.close(),'ac-close');close.setAttribute('aria-label',tr('إغلاق','Close'));top.append(h,close);
    const input=el('input');input.type='search';input.placeholder=tr('ابحث عن قسم، كتاب أو تحقيق…','Find a section, book or investigation…');
    input.setAttribute('aria-label',input.placeholder);
    const tabs=el('div','ac-tabs'),results=el('div','ac-results'),note=el('div','ac-note');note.setAttribute('role','status');
    const foot=el('div','ac-line');
    const all=link('search-all',tr('البحث الشامل في المحتوى','Search all content'));
    const manage=btn('',()=>{historyOn=!historyOn;if(!historyOn)recent=[];save();refresh();render();});
    foot.append(all,manage);
    function refresh(){
      const q=normal(query);
      manage.textContent=historyOn?tr('مسح السجل وإيقافه','Clear & pause history'):tr('تشغيل السجل','Enable history');
      const ids=(filter==='pins'?pins:filter==='recent'?recent:[...byId.keys()]).filter(id=>normal(byId.get(id).join(' ')).includes(q));
      note.textContent=storageOK?tr('المثبّتة على جهازك','Pinned on this device')+'  '+pins.length+'/6':tr('الحفظ متاح لهذه الجلسة فقط','Session storage only');
      results.replaceChildren();
      for(const i of tabs.children)i.setAttribute('aria-pressed',i.dataset.group===filter);
      if(!ids.length)results.append(el('p','',q?tr('ما لقينا نتيجة. جرّب البحث الشامل.','No results. Try full search.'):filter==='recent'?tr('لا توجد زيارات محفوظة.','No saved visits.'):tr('اضغط علامة الحفظ بجانب أي قسم لتثبيته هنا.','Use the bookmark by a destination to pin it.')));
      ids.forEach(id=>{
        const line=el('div','ac-item'),a=link(id,name(id));
        const mark=btn('',()=>{
          if(pins.includes(id))pins=pins.filter(k=>k!==id);
          else if(pins.length<6)pins.push(id);
          else{note.textContent=tr('وصلت إلى ٦ اختصارات. ألغِ تثبيت واحد لإضافة غيره.','Six pins reached. Unpin one to add another.');return;}
          save();render();const y=results.scrollTop;refresh();results.scrollTop=y;
          results.querySelector('[data-pin="'+id+'"]')?.focus({preventScroll:true});
        },'ac-pin');
        mark.dataset.pin=id;mark.append(icon('mark'));mark.setAttribute('aria-pressed',pins.includes(id));
        mark.setAttribute('aria-label',tr('تثبيت ','Pin ')+name(id));
        line.append(a,mark);results.append(line);
      });
    }
    for(const [k,title] of [['all',tr('الكل','All')],['pins',tr('المثبّتة','Pinned')],['recent',tr('الأخيرة','Recent')]]){
      const b=btn(title,()=>{filter=k;refresh();results.scrollTop=0;});b.dataset.group=k;tabs.append(b);
    }
    input.oninput=()=>{query=input.value;refresh();results.scrollTop=0;};
    input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)results.querySelector('a')?.click();};
    dialog.replaceChildren(top,input,tabs,note,results,foot);refresh();dialog.showModal();input.focus();
  }
  dialog.onclick=e=>{if(e.target.closest('a'))dialog.close();};
  function render(){
    const find=btn(tr('ابحث في أَثَر','Explore Athar'),()=>finder(),'ac-find');
    find.prepend(icon('find'));
    const manage=btn(tr('خصّص','Customize'),()=>finder(pins.length?'pins':'all'),'ac-edit');manage.prepend(icon('mark'));
    const settings=link('settings','','ac-options');
    settings.title=tr('الإعدادات','Settings');settings.setAttribute('aria-label',settings.title);
    settings.append(icon('gear'));bar.replaceChildren(find,manage,settings);
    const top=el('div','ac-line'),tabs=el('div','ac-tabs');
    [['pins',tr('اختصاراتي','Shortcuts')],['recent',tr('آخر زيارة','Recent')],['week',tr('أسبوعي','My week')]].forEach(([k,label])=>{
      const button=btn(label,()=>{tab=k;render();},'');
      button.setAttribute('aria-pressed',tab===k);tabs.append(button);
    });
    top.append(tabs);space.replaceChildren(top);
    if(tab==='week')space.append(week());
    else{
      const row=el('div','ac-pills');
      const links=tab==='recent'?recent:pins.length?pins:['investigations','atlas','adventures','quran','adhkar'];
      links.forEach(id=>row.append(link(id,name(id))));
      if(!links.length)row.append(el('p','',historyOn?tr('ستظهر هنا آخر خمسة أقسام زرتها.','Your last five destinations will appear here.'):tr('السجل متوقف على هذا الجهاز.','History is paused on this device.')));
      space.append(row);
      const opt=btn(tab==='pins'?(pins.length?tr('تعديل اختصاراتي','Edit shortcuts'):tr('ثبّت اختصاراتك بدل المقترحات','Replace suggestions with your pins')):tr('إدارة السجل المحلي','Manage history'),()=>finder(tab==='pins'?'all':'recent'),'ac-opt');
      space.append(opt);
    }
    stats.replaceChildren(week());
    showJourney();
    for(const nav of guides){
      const quick=btn(tr('دليل أَثَر','Directory'),()=>finder());quick.prepend(icon('compass'));
      nav.replaceChildren(quick);
    }
    for(const update of hubs)update();
  }
  function week(){
    const data=read('athar'),days=el('div','ac-days');let count=0;
    for(let i=-6;i<=0;i++){
      const d=new Date();d.setDate(d.getDate()+i);
      const id=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
      const active=!!data.days?.[id];if(active)count++;
      const day=el('span',active?'ac-active':'',d.toLocaleDateString(en()?'en':'ar',{weekday:'short'}));
      day.append(el('b','',active?'✓':d.getDate()));days.append(day);
    }
    const card=el('div','ac-week');
    card.append(el('strong','',tr('أيام النشاط خلال آخر أسبوع','Active days in the past week')+' · '+count+'/7'),days,
      el('small','',tr('حسب النشاط المحفوظ على جهازك','Based on activity saved on this device')));
    return card;
  }
  const groups={
    learn:[['قراءة','Reading','library hadith stories lessons audio-lessons kids'],['استكشاف','Explore','atlas path investigations review verify'],['أدوات','Tools','search search-all favorites packs']],
    worship:[['يومي','Daily','prayer adhkar adhkar-plus tasbih home fajr40'],['القرآن','Quran','quran listen hifz-quiz'],['مواسم','Calendar','hijri ramadan worship-year'],['المزيد','More','tools names dua-poster kids qibla stats mosque sadaqah smart-notify']],
    play:[['تحديات','Challenges','games games/speed games/battle leaders'],['عالم أَثَر','Athar world','village adventures my-house']]
  };
  const hubs=[];
  for(const id of Object.keys(groups)){
    const grid=$('#'+id+' .hub-tiles');if(!grid)continue;
    const toolbar=el('div','ac ac-tools'),categories=el('div','ac-tabs'),controls=el('div','ac-actions');
    toolbar.append(categories,controls);grid.before(toolbar);
    let active=-1;
    if(id==='play'){
      for(const route of ['adventures','my-house']){
        if(grid.querySelector('[href="#/'+route+'"]'))continue;
        const a=link(route,'','home-tile ac-added');
        const pic=el('span','home-tile-ic');pic.append(icon(route==='adventures'?'compass':'mark'));
        a.append(pic,el('strong'),el('small'));grid.append(a);
      }
    }
    const apply=()=>{
      grid.classList.toggle('ac-list',list);
      for(const a of grid.querySelectorAll('a.home-tile')){
        const route=a.hash.slice(2);
        a.classList.toggle('ac-hide',active>=0&&!groups[id][active][2].split(' ').includes(route));
        if(a.classList.contains('ac-added')){
          a.querySelector('strong').textContent=name(route);
          a.querySelector('small').textContent=route==='adventures'?tr('قصص وألغاز تفاعلية','Interactive stories'):tr('التطوّر والمقتنيات','Growth and collection');
        }
      }
      [...categories.children].forEach((b,i)=>b.setAttribute('aria-pressed',i===active+1));
    };
    function refresh(){
      controls.replaceChildren();categories.replaceChildren();
      const toggle=btn('',()=>{list=!list;save();hubs.forEach(update=>update());});
      toggle.append(icon(list?'grid':'list'));toggle.setAttribute('aria-label',list?tr('عرض الشبكة','Grid view'):tr('عرض القائمة','List view'));
      const open=btn('',()=>finder());open.append(icon('find'));open.setAttribute('aria-label',tr('بحث سريع','Quick search'));
      controls.append(open,toggle);
      [[ 'الكل','All'],...groups[id]].forEach(([ar,eng],i)=>{
        categories.append(btn(tr(ar,eng),()=>{active=i-1;apply();}));
      });
      apply();
    }
    new MutationObserver(apply).observe(grid,{childList:true});
    hubs.push(refresh);
  }
  function onRoute(){
    const id=location.hash.slice(2);
    if(historyOn&&byId.has(id)&&!['settings','profile','smart-notify','stats','favorites'].includes(id)){
      recent=[id,...recent.filter(k=>k!==id)].slice(0,5);save();
    }
    if(dailyTarget&&id==='home'){
      const target=$(dailyTarget);
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        if(!target||location.hash!=='#/home')return;
        for(let node=target;node;node=node.parentElement)if(node.tagName==='DETAILS')node.open=true;
        target.scrollIntoView({block:'center'});
      }));
    }
    dailyTarget=null;
    if(dialog.open)dialog.close();
    render();
  }
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){
      e.preventDefault();finder();
    }
  });
  addEventListener('hashchange',onRoute);
  addEventListener('pageshow',render);
  new MutationObserver(render).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  onRoute();
})();
