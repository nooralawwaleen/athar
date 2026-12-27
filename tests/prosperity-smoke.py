# pip install playwright && playwright install chromium
# python tests/prosperity-smoke.py   (CHROME may point to a local Chromium)
# Local tabs only. Exercise input and game state without rasterizing WebGL frames.
import os
from pathlib import Path
os.chdir(Path(__file__).resolve().parents[1])
from playwright.sync_api import sync_playwright
import sys,time
p=sync_playwright().start()
b=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist'])
ctx=b.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,service_workers='block')
from pathlib import Path
from urllib.parse import urlsplit
def route(r):
 u=urlsplit(r.request.url);f=Path(u.path.strip("/") or "index.html")
 if u.hostname!="127.0.0.1" or ".." in f.parts:return r.abort()
 if f.name=="open-world.html":return r.fulfill(content_type="text/html",body=f.read_text().replace('finalizeStatic();\n/* Atlas cities build','window.Q={switchMode,liveConsent,liveSwitch,liveOn:()=>liveOn,invitations,signalPlus,sendWave,roomData,prosperTick,runMenu,runTick,liveJobs,liveStatus,updateRooms,loft:()=>loftActive,openSettings,closePanel,livingMenu,cats,lifeCities,passportPlus,marketPlus,socialPlus,state,pPos,liveRead,livePeers,travelTo,liveCity,scene,life,applySaveData,makeSaveData,prosperMenu,interiorPlus,learningPlus,movePlus,roomVisit,portPlus,farmPlus,festivalPlus,plus,extraUpdate,liveTick,liveSwitch,lifeExams,play:()=>state.started=true};\n'+'finalizeStatic();\n/* Atlas cities build').replace("renderer.render(scene,camera);","void 0;"))
 if u.hostname=="127.0.0.1" and f.is_file(): r.fulfill(path=f)
 else:r.abort()
ctx.route("**/*",route)
def load():
 a=ctx.new_page();a.set_default_timeout(8000)
 a.on('pageerror',lambda e:print('ERROR',str(e)[:180],e.stack[:200]))
 a.goto('http://127.0.0.1:8642/open-world.html?house=testhome',wait_until='domcontentloaded')
 for _ in range(150):
  if a.evaluate('!!window.Q||document.querySelector("#errBox").innerText.length>0'):break
  a.wait_for_timeout(250)
 print('ready',a.evaluate('[!!window.Q,document.querySelector("#errBox").innerText,document.body.innerText.slice(-140)]'))
 return a
a=load()
ev=a.evaluate
print(ev('Q.lifeCities.length'))
ev("Q.openSettings()")
def swipe(w,h,rot=False):
 a.set_viewport_size({'width':w,'height':h});a.wait_for_timeout(300)
 ev('window.__fitStage();document.querySelector("#panelCard").scrollTop=0')
 x,y=ev("""()=>{let r=document.querySelector('#panelCard').getBoundingClientRect();return [r.x+r.width*(window.__stageRotated?.23:.56),r.y+r.height*(window.__stageRotated?.6:.77)]}""")
 c=ctx.new_cdp_session(a)
 for i in range(9):
  c.send('Input.dispatchTouchEvent',{'type':'touchStart' if not i else 'touchMove','touchPoints':[{'x':x+(i*18 if rot else 0),'y':y-(0 if rot else i*18)}]})
 c.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});a.wait_for_timeout(360)
 assert ev("document.querySelector('#panelCard').scrollTop")>0,(w,h)
 print('swipe' ,w,h,ev('''()=>{let e=document.querySelector('#panelCard');return [e.scrollTop,e.clientHeight,e.scrollHeight,window.__stageRotated]}'''))
swipe(844,390);swipe(1194,834);swipe(390,844,True);swipe(834,1194,True)

ev("Q.closePanel()")
other=load()
for pg in [a,other]:
 pg.evaluate("Q.play();Q.pPos.set(0,0,20);Q.liveSwitch();Q.liveTick(.016)")
for _ in range(22):
 for pg in [a,other]:pg.evaluate('Q.liveTick(.25)')
 if all(pg.evaluate('Q.livePeers.size') for pg in (a,other)):break
 a.wait_for_timeout(250)
print('peers',ev('Q.livePeers.size'),other.evaluate('Q.livePeers.size'))
assert ev('Q.livePeers.size') and other.evaluate('Q.livePeers.size')
ev('Q.sendWave(1);Q.liveTick(.25)')
a.wait_for_timeout(950)
print('wave',other.evaluate("!!Array.from(Q.livePeers.values())[0]?.mark"))
for pg in [a,other]:
 print('cats',pg.evaluate("Q.extraUpdate(.016);Q.cats.map(c=>[c.group.position.x.toFixed(1),c.group.position.z.toFixed(1)])"))
ev('Q.roomData();Q.plus().rooms[2]=[];Q.roomVisit(2);Q.prosperTick(.05)')
print('upper',ev('[Q.loft(),Q.pPos.y]'))
assert ev('Q.loft()&&Q.pPos.y>8')
ev('Q.roomVisit(0)')
print('ground',ev('[Q.loft(),Q.pPos.y]'))
for pg in [a,other]:pg.evaluate("Q.switchMode('room','ABCD');Q.pPos.set(0,0,20);Q.extraUpdate(.02);Q.liveSwitch();Q.liveTick(.1)")
for _ in range(13):
 for pg in [a,other]:pg.evaluate("Q.liveTick(.1)")
 a.wait_for_timeout(350)
print('room',ev('Q.livePeers.size'),other.evaluate('Q.livePeers.size'))
ev("Q.invitations();document.querySelector('#panelOpts button').click();Q.liveTick(.08)")
a.wait_for_timeout(950)
print("invite",other.evaluate("Array.from(Q.livePeers.values()).map(v=>v.p.visit)"))
assert other.evaluate("Array.from(Q.livePeers.values()).some(v=>Array.isArray(v.p.visit))")
other.evaluate("Q.invitations();document.querySelector('#panelOpts button:nth-child(3)').click();Q.liveTick(.1)")
for _ in range(6):
 for pg in [a,other]:pg.evaluate("Q.prosperTick(.1);Q.liveTick(.1)")
 a.wait_for_timeout(250)
print('gifts',ev('Q.plus().invite'),other.evaluate('Q.plus().invite'))

assert ev('Q.plus().invite') and other.evaluate('Q.plus().invite')
b.close();p.stop()
