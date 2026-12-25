// Mirror the live rail so translations and camera actions stay with the village engine.
(() => {
  const panel = document.getElementById('vPlaces');
  const rail = document.getElementById('villageLandmarks');
  const map = document.getElementById('villageMapWrap');
  const grid = panel.querySelector('.v-grid');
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
        map.scrollIntoView({block:'center',behavior:'instant'});
        target.click();
      };
      grid.append(button);
    }
  }
  document.getElementById('placesOpen').onclick = () => {
    populate();
    panel.showModal();
  };
  const observer = new MutationObserver(populate);
  panel.addEventListener('close', () => observer.disconnect());
  document.getElementById('placesOpen').addEventListener('click', () =>
    observer.observe(rail, {childList:true}));
  window.addEventListener('hashchange', () => { if (panel.open) panel.close(); });
})();
