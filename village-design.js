// Mirror the live rail so translations and camera actions stay with the village engine.
(() => {
  const panel = document.getElementById('vPlaces');
  const rail = document.getElementById('villageLandmarks');
  const map = document.getElementById('villageMapWrap');
  if (!panel || !rail || !map) return;
  const grid = panel.querySelector('.v-grid');
  const open = document.getElementById('placesOpen');
  if (!grid || !open) return;
  const english = () => document.documentElement.lang.startsWith('en');
  const shortcuts = document.createElement('nav');
  shortcuts.className = 'v-shortcuts';
  const actions = [
    ['⌂','بيتي','My house','villagePrimaryBtn'],
    ['⌖','وسط القرية','Village center','villageCenter'],
    ['⌕','بحث','Search','villageSearchInput'],
    ['◇','استكشف','Explore','placesOpen']
  ];
  for (const [symbol,ar,en,id] of actions) {
    const b = document.createElement('button'); b.type='button';
    const icon = document.createElement('span'); icon.textContent=symbol; icon.setAttribute('aria-hidden','true');
    const label=document.createElement('span'); label.dataset.ar=ar; label.dataset.en=en;
    b.append(icon,label); b.addEventListener('click',()=>{const target=document.getElementById(id); if(!target)return; if(id==='villageSearchInput'){target.scrollIntoView({block:'center'});target.focus();}else target.click();});
    shortcuts.append(b);
  }
  function translate(){shortcuts.setAttribute('aria-label',english()?'Village shortcuts':'اختصارات القرية');for(const label of shortcuts.querySelectorAll('[data-ar]'))label.textContent=english()?label.dataset.en:label.dataset.ar;}
  map.before(shortcuts); translate();
  // Daily knowledge challenge: local-only, never grants account currency.
  const daily = document.createElement('section');
  daily.className = 'v-daily';
  // Keep the village map first; learning activities live in a collapsible hub below it.
  const journeyDrawer=document.createElement('details');
  journeyDrawer.className='v-journey-drawer';
  const journeyHeading=document.createElement('summary');
  journeyDrawer.append(journeyHeading,daily);
  map.after(journeyDrawer);
  function translateDrawer(){journeyHeading.textContent=english()?'My Athar journey — activities and collection':'رحلتي في أَثَر — الأنشطة والمقتنيات';}
  translateDrawer();
  new MutationObserver(translateDrawer).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  const questions = [
    ['أين تأسس بيت الحكمة العباسي؟','Where was the Abbasid House of Wisdom established?',['بغداد','دمشق','القاهرة'],['Baghdad','Damascus','Cairo'],0],
    ['ما المدينة التي كانت عاصمة الدولة الأموية؟','Which city was the Umayyad capital?',['المدينة','دمشق','بغداد'],['Medina','Damascus','Baghdad'],1],
    ['من ألّف كتاب المقدمة؟','Who wrote the Muqaddimah?',['ابن سينا','البيروني','ابن خلدون'],['Ibn Sina','Al-Biruni','Ibn Khaldun'],2],
    ['في أي مدينة يقع الجامع الأزهر؟','In which city is Al-Azhar Mosque?',['القاهرة','قرطبة','بغداد'],['Cairo','Cordoba','Baghdad'],0],
    ['بماذا اشتهر ابن بطوطة؟','What was Ibn Battuta famous for?',['الطب','الرحلات','الفلك'],['Medicine','Travel','Astronomy'],1],
    ['في أي مدينة يقع قصر الحمراء؟','Where is the Alhambra?',['إشبيلية','القاهرة','غرناطة'],['Seville','Cairo','Granada'],2],
    ['ما اسم العالم المعروف بكتاب الجبر والمقابلة؟','Who wrote the famous book on algebra?',['الخوارزمي','ابن بطوطة','ابن خلدون'],['Al-Khwarizmi','Ibn Battuta','Ibn Khaldun'],0]
  ];
  let volatileDay = '';
  let activeJourney = 'daily';
  function renderDaily() {
    const en = english();
    const day = new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dubai',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const parts = new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Dubai',weekday:'short'}).format(new Date());
    const q = questions[['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].indexOf(parts)] || questions[0];
    const key = 'athar.dailyKnowledge.v1';
    let done = volatileDay === day;
    try { done = done || localStorage.getItem(key) === day; } catch(e) {}
    daily.replaceChildren();
    const h = document.createElement('h3'); h.textContent = en?'Daily knowledge quest':'رحلة المعرفة اليومية';
    const p = document.createElement('p'); p.textContent = q[en?1:0];
    const status = document.createElement('p'); status.setAttribute('role','status');
    status.textContent = done ? (en?'Completed today!':'أكملت تحدي اليوم!') : (en?'Choose the correct answer.':'اختر الإجابة الصحيحة.');
    const choices = document.createElement('div'); choices.className='v-daily-choices';
    q[en?3:2].forEach((label,i)=>{
      const b=document.createElement('button'); b.type='button'; b.textContent=label; b.disabled=done;
      b.onclick=()=>{
        if(i!==q[4]) {status.textContent=en?'Try again.':'حاول مرة أخرى.';return;}
        volatileDay=day; try{localStorage.setItem(key,day);}catch(e){}
        renderDaily();
      };
      choices.append(b);
    });
    const note=document.createElement('small');note.textContent=en?'Progress is saved on this device only.':'يُحفظ الإنجاز على هذا الجهاز فقط.';
    const treasure = document.createElement('div');
    treasure.className = 'v-daily-treasure';
    const rewards = [
      ['ختم الرحالة','Traveler seal'],['مخطوطة بغداد','Baghdad manuscript'],
      ['فانوس دمشق','Damascus lantern'],['ريشة المؤرخ','Historian quill'],
      ['زخرفة القاهرة','Cairo ornament'],['بوصلة الرحالة','Traveler compass'],
      ['بلاطة الأندلس','Andalusian tile']
    ];
    const rewardIndex = questions.indexOf(q);
    const rewardKey = 'athar.dailySouvenirs.v1';
    let collected = [];
    try { const raw = JSON.parse(localStorage.getItem(rewardKey) || '[]');
      if(Array.isArray(raw)) collected = raw.filter(n=>Number.isInteger(n)&&n>=0&&n<rewards.length);
    } catch(e) {}
    const claim = document.createElement('button'); claim.type='button';
    claim.disabled = !done || collected.includes(rewardIndex);
    claim.textContent = collected.includes(rewardIndex) ? (en?'Souvenir collected':'تم جمع التذكار') : (en?'Open treasure chest':'افتح صندوق الكنوز');
    claim.onclick = () => {
      if(!done || collected.includes(rewardIndex)) return;
      try { localStorage.setItem(rewardKey,JSON.stringify([...new Set([...collected,rewardIndex])])); }
      catch(e) { status.textContent=en?'Storage unavailable.':'تعذر حفظ التذكار على الجهاز.';return; }
      renderDaily();
    };
    const collection = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent=(en?'My souvenirs':'مقتنياتي')+' ('+new Set(collected).size+'/'+rewards.length+')';
    collection.append(summary);
    const items=document.createElement('ul');
    rewards.forEach((reward,i)=>{const li=document.createElement('li');li.textContent=(collected.includes(i)?'✓ ':'◇ ')+reward[en?1:0];items.append(li);});
    collection.append(items); treasure.append(claim,collection);
    const library=document.createElement('details');library.className='v-wisdom';
    const libraryTitle=document.createElement('summary');libraryTitle.textContent=en?'House of Wisdom — my library':'بيت الحكمة — مكتبتي';
    library.append(libraryTitle);
    const manuscripts=[
      ['بيت الحكمة','House of Wisdom','ازدهرت حركة الترجمة والبحث في بغداد في العصر العباسي.','Translation and scholarship flourished in Abbasid Baghdad.'],
      ['دمشق الأموية','Umayyad Damascus','كانت دمشق عاصمة الدولة الأموية بين عامي 661 و750م.','Damascus was the Umayyad capital from 661 to 750 CE.'],
      ['ابن خلدون','Ibn Khaldun','تناولت المقدمة العمران البشري وأحوال المجتمعات والدول.','The Muqaddimah examined human society and the rise and fall of states.'],
      ['الجامع الأزهر','Al-Azhar','أُسس الجامع الأزهر في القاهرة في العصر الفاطمي.','Al-Azhar Mosque was founded in Cairo during the Fatimid period.'],
      ['ابن بطوطة','Ibn Battuta','دوّن أخبار رحلاته الواسعة في كتاب يعرف بالرحلة.','His extensive travels were recorded in a work known as the Rihla.'],
      ['قصر الحمراء','Alhambra','يضم قصر الحمراء في غرناطة عمارة وزخارف من العصر النصري.','The Alhambra in Granada preserves Nasrid architecture and decoration.'],
      ['الخوارزمي','Al-Khwarizmi','أسهم كتابه في الجبر والمقابلة في تطور علم الجبر.','His treatise on algebra contributed to the development of the discipline.']
    ];
    const readKey='athar.manuscriptsRead.v1';
    let read=[];
    try{const raw=JSON.parse(localStorage.getItem(readKey)||'[]');if(Array.isArray(raw))read=raw.filter(n=>Number.isInteger(n)&&n>=0&&n<manuscripts.length);}catch(e){}
    const count=document.createElement('p');
    const updateCount=()=>{count.textContent=(en?'Read manuscripts: ':'المخطوطات المقروءة: ')+new Set(read).size+'/'+manuscripts.length;};
    updateCount();library.append(count);
    manuscripts.forEach((m,i)=>{
      const entry=document.createElement('details');entry.className='v-manuscript';
      const heading=document.createElement('summary');heading.textContent=(read.includes(i)?'✓ ':'◇ ')+m[en?1:0];
      const body=document.createElement('p');body.textContent=m[en?3:2];
      const mark=document.createElement('button');mark.type='button';mark.disabled=read.includes(i);
      mark.textContent=mark.disabled?(en?'Read':'تمت القراءة'):(en?'Mark as read':'تمت القراءة');
      mark.onclick=()=>{if(read.includes(i))return;const next=[...read,i];try{localStorage.setItem(readKey,JSON.stringify(next));}catch(e){status.textContent=en?'Storage unavailable.':'تعذر حفظ القراءة على الجهاز.';return;}read=next;heading.textContent='✓ '+m[en?1:0];mark.disabled=true;updateCount();};
      entry.append(heading,body,mark);library.append(entry);
    });
    treasure.append(library);
    const career=document.createElement('details');career.className='v-wisdom v-career';
    const careerTitle=document.createElement('summary');careerTitle.textContent=en?'Choose your historical profession':'اختر مهنتك التاريخية';
    career.append(careerTitle);
    const professions=[
      ['traveler','الرحالة','Traveler','استكشف المدن وتعرّف على طرق الرحلات.','Explore cities and learn about travel routes.'],
      ['merchant','التاجر','Merchant','تعرّف على الأسواق وطرق التجارة القديمة.','Discover historical markets and trade routes.'],
      ['scribe','الورّاق','Scribe','اقرأ المخطوطات وتعرّف على صناعة الكتب.','Read manuscripts and discover bookmaking.'],
      ['historian','المؤرخ','Historian','اجمع المعرفة عن الدول والشخصيات التاريخية.','Collect knowledge about historical states and figures.']
    ];
    const careerKey='athar.profession.v1';
    let selected='';try{selected=localStorage.getItem(careerKey)||'';}catch(e){}
    const current=document.createElement('p');current.setAttribute('role','status');
    const cards=document.createElement('div');cards.className='v-career-grid';
    const buttons=[];
    function updateCareer(){
      const p=professions.find(p=>p[0]===selected);
      current.textContent=p?(en?'Your title: ':'لقبك: ')+p[en?2:1]:(en?'Choose a role to begin.':'اختر دورك لتبدأ.');
      buttons.forEach(([id,button])=>{button.setAttribute('aria-pressed',String(id===selected));button.textContent=id===selected?(en?'Selected':'مهنتك الحالية'):(en?'Choose':'اختيار');});
    }
    professions.forEach(p=>{
      const card=document.createElement('article');card.className='v-manuscript';
      const title=document.createElement('strong');title.textContent=p[en?2:1];
      const desc=document.createElement('p');desc.textContent=p[en?4:3];
      const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',(en?'Choose ':'اختيار ')+p[en?2:1]);
      button.onclick=()=>{try{localStorage.setItem(careerKey,p[0]);}catch(e){current.textContent=en?'Storage unavailable.':'تعذر الحفظ على الجهاز.';return;}selected=p[0];updateCareer();};
      buttons.push([p[0],button]);card.append(title,desc,button);cards.append(card);
    });
    const careerNote=document.createElement('small');careerNote.textContent=en?'Personal title only; no account bonuses or currency.':'لقب شخصي فقط، دون مكافآت للحساب أو عملة.';
    career.append(current,cards,careerNote);updateCareer();treasure.append(career);
    const atlas=document.createElement('details');atlas.className='v-wisdom v-atlas';
    const atlasTitle=document.createElement('summary');atlasTitle.textContent=en?'Historical journeys':'الرحلات التاريخية';atlas.append(atlasTitle);
    const cities=[
      ['baghdad','بغداد','Baghdad',72,38,'أسسها الخليفة المنصور سنة 762م، وأصبحت مركزًا للعلم والتجارة.','Founded by Caliph al-Mansur in 762 CE, Baghdad became a center of scholarship and trade.'],
      ['damascus','دمشق','Damascus',57,37,'كانت عاصمة الدولة الأموية ومركزًا مهمًا للتجارة والعمران.','The Umayyad capital was an important center of trade and architecture.'],
      ['cairo','القاهرة','Cairo',48,60,'أسس الفاطميون القاهرة سنة 969م، وازدهرت فيها المؤسسات العلمية.','Founded by the Fatimids in 969 CE, Cairo became a center of learning.'],
      ['granada','غرناطة','Granada',12,32,'كانت عاصمة بني نصر، ومن أبرز معالمها قصر الحمراء.','The Nasrid capital is renowned for the Alhambra.'],
      ['constantinople','القسطنطينية','Constantinople',48,15,'فتحها السلطان محمد الثاني سنة 1453م، وهي إسطنبول اليوم.','Conquered by Sultan Mehmed II in 1453 CE, it is now Istanbul.']
    ];
    const travelKey='athar.cityExploration.v1';let explored=[];
    try{const raw=JSON.parse(localStorage.getItem(travelKey)||'[]');if(Array.isArray(raw))explored=raw.filter(id=>cities.some(c=>c[0]===id));}catch(e){}
    const mapArt=document.createElement('div');mapArt.className='v-atlas-map';
    const detail=document.createElement('article');detail.className='v-manuscript';
    const countTravel=document.createElement('p');countTravel.setAttribute('role','status');
    const updateTravel=()=>{countTravel.textContent=(en?'Cities explored: ':'المدن المستكشفة: ')+new Set(explored).size+'/'+cities.length;};
    const pins=[];
    function showCity(c){
      detail.replaceChildren();pins.forEach(([id,p])=>p.setAttribute('aria-pressed',String(id===c[0])));
      const h=document.createElement('h4');h.textContent=c[en?2:1];
      const p=document.createElement('p');p.textContent=c[en?6:5];
      const mark=document.createElement('button');mark.type='button';mark.disabled=explored.includes(c[0]);mark.textContent=mark.disabled?(en?'Explored':'تم الاستكشاف'):(en?'Complete exploration':'أكمل الاستكشاف');
      mark.onclick=()=>{if(explored.includes(c[0]))return;const next=[...explored,c[0]];try{localStorage.setItem(travelKey,JSON.stringify(next));}catch(e){countTravel.textContent=en?'Storage unavailable.':'تعذر الحفظ على الجهاز.';return;}explored=next;updateTravel();showCity(c);};
      detail.append(h,p,mark);
    }
    cities.forEach(c=>{const pin=document.createElement('button');pin.type='button';pin.textContent=c[en?2:1];pin.style.left=c[3]+'%';pin.style.top=c[4]+'%';pin.onclick=()=>showCity(c);pins.push([c[0],pin]);mapArt.append(pin);});
    const atlasNote=document.createElement('small');atlasNote.textContent=en?'Illustrative map, not to scale. Exploration is saved on this device.':'خريطة تخطيطية غير مقيّسة؛ يُحفظ الاستكشاف على هذا الجهاز.';
    atlas.append(countTravel,mapArt,detail,atlasNote);updateTravel();showCity(cities[0]);treasure.append(atlas);
    const projects=document.createElement('details');projects.className='v-wisdom v-projects';
    const projectTitle=document.createElement('summary');projectTitle.textContent=en?'Village projects — practice mode':'مشاريع القرية — وضع تجريبي';projects.append(projectTitle);
    const projectNote=document.createElement('p');projectNote.textContent=en?'Practice contributing knowledge to village projects. Progress is personal, not shared with residents.':'تدرّب على المساهمة بالمعرفة في مشاريع القرية. التقدم شخصي وليس مشتركًا مع السكان.';projects.append(projectNote);
    const projectKey='athar.practiceProjects.v1';
    let progress={};try{const raw=JSON.parse(localStorage.getItem(projectKey)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))progress=raw;}catch(e){}
    const plans=[['library','مكتبة القرية','Village library',3],['well','بئر القرية','Village well',3],['garden','حديقة القرية','Village garden',3]];
    const projectGrid=document.createElement('div');projectGrid.className='v-career-grid';
    plans.forEach(([id,ar,eng,goal])=>{
      const card=document.createElement('article');card.className='v-manuscript';
      const name=document.createElement('strong');name.textContent=en?eng:ar;
      const bar=document.createElement('progress');bar.max=goal;bar.setAttribute('aria-label',name.textContent);
      const label=document.createElement('p');label.setAttribute('role','status');
      const button=document.createElement('button');button.type='button';
      function refresh(){const n=Math.min(goal,Math.max(0,Number(progress[id]?.count)||0));bar.value=n;label.textContent=n+'/'+goal;button.disabled=!done||n>=goal||progress[id]?.day===day;button.textContent=n>=goal?(en?'Practice project completed':'اكتمل المشروع التجريبي'):progress[id]?.day===day?(en?'Contributed today':'ساهمت اليوم'):(en?'Contribute daily knowledge':'ساهم بمعرفة اليوم');}
      button.onclick=()=>{if(button.disabled)return;const next={...progress,[id]:{count:bar.value+1,day}};try{localStorage.setItem(projectKey,JSON.stringify(next));}catch(e){label.textContent=en?'Storage unavailable.':'تعذر الحفظ على الجهاز.';return;}progress=next;refresh();};
      card.append(name,bar,label,button);projectGrid.append(card);refresh();
    });
    projects.append(projectGrid);treasure.append(projects);
    const hubTitle=document.createElement('h3');hubTitle.textContent=en?'My Athar journey':'رحلتي في أَثَر';
    const navigation=document.createElement('nav');navigation.className='v-journey-nav';navigation.setAttribute('aria-label',hubTitle.textContent);
    const sections=[
      ['daily','تحدي اليوم','Daily quest',[h,p,choices,status,claim]],
      ['collection','مقتنياتي','Collection',[collection]],
      ['library','بيت الحكمة','Library',[library]],
      ['career','مهنتي','Profession',[career]],
      ['atlas','الرحلات','Journeys',[atlas]],
      ['projects','المشاريع','Projects',[projects]]
    ];
    const panels=[];
    function activate(id){activeJourney=id;panels.forEach(([key,button,content])=>{button.setAttribute('aria-pressed',String(key===id));content.hidden=key!==id;});}
    const hub=document.createElement('div');hub.className='v-journey-panels';
    sections.forEach(([id,ar,eng,nodes])=>{
      const button=document.createElement('button');button.type='button';button.textContent=en?eng:ar;button.onclick=()=>activate(id);navigation.append(button);
      const content=document.createElement('section');content.className='v-journey-panel';content.setAttribute('aria-label',button.textContent);content.append(...nodes);
      nodes.forEach(node=>{if(node.tagName==='DETAILS')node.open=true;});
      panels.push([id,button,content]);hub.append(content);
    });
    daily.append(hubTitle,navigation,hub,note);activate(activeJourney);
  }
  renderDaily();
  new MutationObserver(renderDaily).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
  window.addEventListener('hashchange',renderDaily);
  window.addEventListener('focus',renderDaily);

  new MutationObserver(translate).observe(document.documentElement,{attributes:true,attributeFilter:['lang','dir']});
  function populate() {
    grid.replaceChildren();
    const targets = [...rail.querySelectorAll('button[data-quarter],button[data-landmark]'),
      document.getElementById('villageTour')];
    for (const target of targets) {
      if (!target) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = target.textContent;
      button.disabled = target.disabled;
      button.onclick = () => {
        panel.close();
        map.scrollIntoView({block:'center',behavior:'auto'});
        target.click();
      };
      grid.append(button);
    }
  }
  open.onclick = () => {
    populate();
    if (!panel.open) panel.showModal();
  };
  const observer = new MutationObserver(populate);
  panel.addEventListener('close', () => observer.disconnect());
  open.addEventListener('click', () =>
    observer.observe(rail, {childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['disabled']}));
  // Preview only: the existing owner-only save flow remains authoritative.
  const sheet = document.getElementById('villageSheet');
  function housePreview() {
    const editor = sheet && sheet.querySelector('.house-customize');
    if (!editor || editor.querySelector('.v-house-preview')) return;
    const fields = editor.querySelector('.house-style-grid');
    if (!fields) return;
    const preview = document.createElement('div');
    preview.className = 'v-house-preview';
    const title = document.createElement('strong');
    const art = document.createElement('div');
    art.className = 'v-house-art';
    art.setAttribute('aria-hidden','true');
    art.innerHTML = '<div class="v-house-sun"></div><div class="v-house-roof"></div><div class="v-house-wall"><i></i><b></b><i></i></div><div class="v-house-tree"><i></i></div>';
    const note = document.createElement('small');
    preview.append(title,art,note); fields.before(preview);
    const walls = {sand:'#f0dcb0',cream:'#f9efd6',rose:'#e8a184',olive:'#c4c79b',clay:'#e0aa72'};
    const doors = {brown:'#5e3a1e',teal:'#174f4a',olive:'#4c5e28',maroon:'#6e2434'};
    function refresh() {
      const value = id => editor.querySelector('#'+id)?.value;
      title.textContent = english() ? 'Your design preview' : 'معاينة تصميم بيتك';
      note.textContent = english() ? 'Illustrative preview — changes apply after saving. Actual shape depends on your house level.' : 'معاينة تقريبية — تُطبّق التعديلات بعد الحفظ، والشكل الفعلي حسب مستوى بيتك.';
      art.style.setProperty('--house-wall',walls[value('hsWall')] || walls.sand);
      art.style.setProperty('--house-door',doors[value('hsDoor')] || doors.brown);
      art.dataset.roof = value('hsRoof') || 'dome';
      art.dataset.tree = value('hsTree') || 'palm';
    }
    fields.addEventListener('change',refresh); refresh();
    // Personal room mock-up; local decoration preferences, not shared house state.
    const room = document.createElement('details'); room.className='v-room';
    const roomTitle=document.createElement('summary'); roomTitle.textContent=english()?'Enter your room':'ادخل غرفتك';
    const scene=document.createElement('div'); scene.className='v-room-scene'; scene.setAttribute('aria-hidden','true');
    scene.innerHTML='<div class="v-room-arch"></div><div class="v-room-shelf">▤ ▥ ▤</div><div class="v-room-lantern"></div><div class="v-room-rug"></div><div class="v-room-cushions"></div><div class="v-room-table"></div>';
    const controls=document.createElement('div'); controls.className='v-room-controls';
    const noteRoom=document.createElement('small'); noteRoom.textContent=english()?'Room preview — decorations are saved on this device, not your account.':'معاينة الغرفة — الزينة محفوظة على هذا الجهاز، وليست على حسابك.';
    const roomKey='athar.roomDecor.v1';
    let decor={};
    try {const raw=JSON.parse(localStorage.getItem(roomKey)||'{}');if(raw&&typeof raw==='object'&&!Array.isArray(raw))decor=raw;}catch(e){}
    const options=[
      ['rug','السجادة','Rug',[['red','أحمر','Red'],['teal','أخضر','Teal'],['gold','ذهبي','Gold']]],
      ['lamp','الفانوس','Lantern',[['on','مضاء','Lit'],['off','مطفأ','Unlit']]],
      ['shelf','المخطوطات','Manuscripts',[['show','عرض','Show'],['hide','إخفاء','Hide']]],
      ['seating','المجلس','Seating',[['teal','أخضر','Teal'],['red','أحمر','Red'],['sand','رملي','Sand']]],
      ['table','الطاولة','Table',[['show','عرض','Show'],['hide','إخفاء','Hide']]]
    ];
    options.forEach(([key,ar,en,values])=>{
      const label=document.createElement('label'); label.textContent=english()?en:ar;
      const select=document.createElement('select');
      values.forEach(([value,a,e])=>{const opt=document.createElement('option');opt.value=value;opt.textContent=english()?e:a;select.append(opt);});
      select.value=values.some(v=>v[0]===decor[key])?decor[key]:values[0][0];
      scene.dataset[key]=select.value;
      select.onchange=()=>{scene.dataset[key]=select.value;decor[key]=select.value;try{localStorage.setItem(roomKey,JSON.stringify(decor));}catch(e){noteRoom.textContent=english()?'Unable to save on this device.':'تعذر الحفظ على هذا الجهاز.';}};
      label.append(select);controls.append(label);
    });
    const explore=document.createElement('button'); explore.type='button'; explore.textContent=english()?'Explore room in perspective':'تجوّل داخل الغرفة';
    const view=document.createElement('div'); view.className='v-room-perspective'; view.hidden=true;
    const stage=document.createElement('div'); stage.className='v-room-stage';
    stage.innerHTML='<div class="v-room-back">✦</div><div class="v-room-left"></div><div class="v-room-right"></div><div class="v-room-floor"></div><div class="v-room-seat"></div>';
    const nav=document.createElement('div'); nav.className='v-room-controls';
    let angle=0;
    for(const [delta,ar,en] of [[-15,'يسار','Left'],[0,'الوسط','Center'],[15,'يمين','Right']]){
      const btn=document.createElement('button');btn.type='button';btn.textContent=english()?en:ar;
      btn.onclick=()=>{angle=delta===0?0:Math.max(-45,Math.min(45,angle+delta));stage.style.setProperty('--room-angle',angle+'deg');};nav.append(btn);
    }
    view.append(stage,nav);explore.setAttribute('aria-expanded','false');
    explore.onclick=()=>{view.hidden=!view.hidden;explore.setAttribute('aria-expanded',String(!view.hidden));};
    const catalog=document.createElement('details');catalog.className='v-room-catalog';
    const catalogTitle=document.createElement('summary');catalogTitle.textContent=english()?'Furniture collection — free':'معرض الأثاث — مجاني';
    catalog.append(catalogTitle);
    for(const [key,value,ar,en] of [['rug','gold','سجادة ذهبية','Golden rug'],['seating','sand','مجلس رملي','Sand seating'],['lamp','on','فانوس مضاء','Lit lantern'],['table','show','طاولة خشبية','Wooden table']]){
      const btn=document.createElement('button');btn.type='button';btn.textContent=english()?en:ar;
      btn.onclick=()=>{const index=options.findIndex(o=>o[0]===key);const select=controls.querySelectorAll('select')[index];if(select){select.value=value;select.dispatchEvent(new Event('change',{bubbles:true}));}};
      catalog.append(btn);
    }
    room.append(roomTitle,scene,controls,explore,view,catalog,noteRoom);preview.after(room);
  }
  if (sheet) { new MutationObserver(housePreview).observe(sheet,{childList:true,subtree:true}); housePreview(); }
  // Private visit journal: no messages or gifts are sent to other accounts.
  function neighborJournal(){
    if(!sheet || !sheet.classList.contains('house-sheet') || sheet.classList.contains('hidden'))return;
    const head=sheet.querySelector('.house-head');
    const user=head?.querySelector('.house-user');
    if(!user || sheet.querySelector('.v-neighbor-journal'))return;
    const name=user.textContent.trim().replace(/^@/,'');
    if(!name)return;
    const en=english(),key='athar.visitJournal.v1';
    const box=document.createElement('section');box.className='v-neighbor-journal';
    const title=document.createElement('strong');title.textContent=en?'Village visit journal':'سجل زيارات القرية';
    const btn=document.createElement('button');btn.type='button';
    const status=document.createElement('small');status.setAttribute('role','status');
    let visits=[];try{const raw=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(raw))visits=raw.filter(v=>typeof v==='string').slice(0,200);}catch(e){}
    function refresh(){btn.disabled=visits.includes(name);btn.textContent=btn.disabled?(en?'Visit recorded':'تم تسجيل الزيارة'):(en?'Record this visit':'سجّل هذه الزيارة');status.textContent=(en?'Houses recorded on this device: ':'البيوت المسجلة على هذا الجهاز: ')+visits.length;}
    btn.onclick=()=>{if(visits.includes(name))return;const next=[name,...visits].slice(0,200);try{localStorage.setItem(key,JSON.stringify(next));}catch(e){status.textContent=en?'Storage unavailable.':'تعذر الحفظ على الجهاز.';return;}visits=next;refresh();};
    const note=document.createElement('small');note.textContent=en?'Private journal; no notification is sent to the owner.':'سجل خاص بك؛ لا يُرسل إشعار لصاحب البيت.';
    box.append(title,btn,status,note);head.after(box);refresh();
  }
  if(sheet){new MutationObserver(neighborJournal).observe(sheet,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});neighborJournal();}
  window.addEventListener('hashchange', () => { if (panel.open) panel.close(); });
})();
