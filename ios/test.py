from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME',None),args=['--no-sandbox','--disable-gpu'])
 a=b.new_page(viewport={'width':390,'height':844},offline=True)
 a.on('pageerror',lambda e:print('ERR',str(e)[:100]))
 a.set_default_timeout(1500)
 a.goto(Path('Athar/index.html').resolve().as_uri())
 a.screenshot(path='/tmp/athhome.png')
 def tap(q):a.locator('[data-a="'+q+'"]').first.click()
 def setv(k,n):a.select_option('[data-k='+k+']',str(n))
 print(a.locator('body').inner_text()[:170])
 tap('book');a.fill('#find','البقرة');tap('read 1');tap('pin 2')
 tap('heart');tap('group 0');tap('count 0');tap('home');tap('counter');tap('add')
 tap('settings');setv('city',8);setv('theme',2);setv('size',2);setv('en',1)
 a.reload();print(a.locator('body').inner_text()[:240])
 assert a.evaluate('state.sura===1&&state.verse===2&&state.counts["0-0"]===1&&state.bead===1&&city.id==="riyadh"')
 tap('read 1 2');assert a.evaluate('scrollY>0')
 tap('settings');setv('en',0)
 for w in [320,430]:
  a.set_viewport_size({'width':w,'height':780})
  for q in ['home','prayer','book','read 0','heart','group 2','settings']:
   tap(q)
   if a.evaluate('document.documentElement.scrollWidth')>w:print('overflow',w,q)
 print(a.evaluate('''()=>{for(let i=0;i<cities.length;i++){state.city=i;refresh();if(times[2].m<660||times[2].m>850||times.some((x,j)=>!Number.isFinite(x.m)||x.m<0||x.m>=1440||(j>0&&x.m<=times[j-1].m)))return i}return "OK"}'''))
