from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROME'),args=['--no-sandbox'])
 a=b.new_page(offline=True)
 errors=[]
 a.on('pageerror',lambda e:errors.append(str(e)))
 a.add_init_script('window.webkit={messageHandlers:{atharUI:{postMessage:obj=>window.snap=obj}}}')
 a.goto(Path('Athar/index.html').resolve().as_uri())
 print(errors,a.evaluate('window.snap'))
 for i,r in enumerate(['home','book','prayer','heart','more','settings','folio','group','counter','qibla','library','read','audio','home']):
  a.evaluate('i=>nativeOpen(i)',i)
  if i==13:break
  assert a.evaluate('snap.length===35&&snap.every(x=>typeof x==="string")')
  assert a.evaluate('snap[0]')==r,(r,a.evaluate('snap[0]'))
 a.evaluate('nativeOpen(0);nativeOpen(5);nativeOpen(13)')
 assert a.evaluate('snap[0]')=='home'
 a.evaluate('state.en=1;state.theme=2;render()')
 assert a.evaluate('snap[2]+snap[3]')=='endark'
 print('verse lengths',a.evaluate('[0,1,2,6214,3,6150,4].map(n=>ayah(n).length)'))
 print(errors);assert not errors
