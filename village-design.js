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
  }
  if (sheet) { new MutationObserver(housePreview).observe(sheet,{childList:true,subtree:true}); housePreview(); }
  window.addEventListener('hashchange', () => { if (panel.open) panel.close(); });
})();
