let english=false, chosen=0, progress=.82, running=false, loop, epoch;
const samples=[['كل خير يبدأ ببذرة','Good starts with a seed'],['بعد الليل يطلع الفجر','Dawn follows the night'],['أبواب بغداد الأربعة','Four gates of Baghdad']];
const all=s=>[...document.querySelectorAll(s)];
const words=all('[data-en]');words.forEach(e=>e.dataset.ar=e.textContent);
function update(){
  P.handle=$('handle').value;
  P.shots=[{motion:['grow','sun','gates'][chosen],seconds:+$('length').value,text:$('caption').value}];
  ends=[P.shots[0].seconds];
  $('duration').textContent=ends[0]+' s';
  $('scrub').value=progress;
  draw(progress*ends[0]);
}
function play(on){
  cancelAnimationFrame(loop);running=on;$('play').textContent=on?'Ⅱ':'▶';
  if(on){epoch=performance.now()-progress*ends[0]*1000;loop=requestAnimationFrame(frame)}
}
function frame(now){progress=((now-epoch)/(ends[0]*1000))%1;update();loop=requestAnimationFrame(frame)}
function choose(n){
  chosen=n;progress=.82;
  all('.choices button').forEach((e,i)=>e.setAttribute('aria-pressed',n===i));
  $('caption').value=samples[n][+english];update();play(running);
}
all('.choices button').forEach((e,i)=>e.onclick=()=>choose(i));
function color(e){all('.swatches button').forEach(x=>x.setAttribute('aria-pressed',x===e));P.color=e.style.getPropertyValue('--c');update()}
all('.swatches button').forEach(e=>e.onclick=()=>color(e));
$('language').onclick=()=>{
 const isExample=$('caption').value===samples[chosen][+english];english=!english;
 document.documentElement.lang=english?'en':'ar';document.documentElement.dir=english?'ltr':'rtl';
 words.forEach(e=>e.textContent=e.dataset[english?'en':'ar']);
 $('language').textContent=english?'العربية':'English';$('language').lang=english?'ar':'en';
 if(isExample)$('caption').value=samples[chosen][+english];update();
};
$('menu').onclick=()=>$('menu').setAttribute('aria-expanded',$('nav').classList.toggle('open'));
$('nav').onclick=()=>{$('nav').classList.remove('open');$('menu').setAttribute('aria-expanded','false')};
$('handle').oninput=$('caption').oninput=update;
$('length').oninput=()=>{update();play(running)};
$('scrub').oninput=()=>{play(false);progress=+$('scrub').value;update()};
$('play').onclick=()=>play(!running);
$('reset').onclick=()=>{$('length').value=4;$('handle').value='';color(all('.swatches button')[0]);choose(0)};
$('save').onclick=async()=>{play(false);await document.fonts.ready;update();const a=document.createElement('a');a.download='Noor-frame.png';a.href=c.toDataURL();a.click()};
color(all('.swatches button')[0]);choose(0);
document.fonts.load('bold 88px Amiri').then(update);
