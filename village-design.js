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
    const targets = [...rail.querySelectorAll('button[data-landmark]'),
      document.getElementById('villageTour')];
    for (const target of targets) {
      if (!target) continue;
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = target.textContent;
      button.disabled = target.disabled;
      button.onclick = () => {
        panel.close();
        map.scrollIntoView({block:'center',behavior:'instant'});
        target.click();
      };
      grid.append(button);
    }
  }
  open.onclick = () => {
    populate();
    panel.showModal();
  };
  const observer = new MutationObserver(populate);
  panel.addEventListener('close', () => observer.disconnect());
  open.addEventListener('click', () =>
    observer.observe(rail, {childList:true}));
  window.addEventListener('hashchange', () => { if (panel.open) panel.close(); });
})();
