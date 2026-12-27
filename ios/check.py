from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox','--disable-gpu'])
 a=b.new_page(viewport={'width':1024,'height':768},offline=True)
 errors=[]
 a.on('pageerror',lambda e:errors.append(str(e)[:150]))
 a.set_default_timeout(2500)
 a.goto(Path('Athar/index.html').resolve().as_uri())
 def tap(q):a.locator('[data-a="'+q+'"]').first.click()
 a.wait_for_timeout(700);a.screenshot(path='/tmp/tb.png')
 print(a.evaluate('groupIds.map(a=>a.length)'))
 assert a.evaluate('groupIds.map(a=>a.length)')==[30,604,60]
 for tier in range(3):
  a.evaluate('tier=>{state.demo=tier;save();render()}',tier)
  print(a.evaluate('''()=>{let okay=0;for(let i=0;i<24;i++){let k=features[i][0];screenId='more';render();document.querySelector('main [data-a="'+k+'"]').click();if(screenId===(need(i)>plan()?'plans':k))okay++;else throw Error(k+' '+screenId)}return okay}'''))
 tap('book');a.fill('#find','الحمد لله رب');print(a.locator('#results h2').inner_text())
 tap('read 0 1');tap('reading 1');tap('reading 2');tap('fav 1');tap('note 1');a.fill('textarea','hello <b>');tap('storeNote 1');tap('card 1')
 assert a.locator('#poster').evaluate('e=>e.src.length>4000')
 a.reload();assert a.evaluate('state.notes[1]==="hello <b>"&&state.favs[1]')
 for w,h in [(320,720),(390,850),(768,1024),(1180,820)]:
  a.set_viewport_size({'width':w,'height':h})
  print(w,a.evaluate('''()=>{let over=[];for(let en of [0,1]){state.en=en;for(let k of Object.keys(views)){screenId=k;idx=0;verse=0;render();if(document.documentElement.scrollWidth>innerWidth)over.push(k)}}return over}'''))
 print(errors[:4]);assert not errors
