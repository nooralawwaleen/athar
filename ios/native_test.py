"""Exercise UIKit packet generation with an offline test bridge."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROME'),args=['--no-sandbox','--disable-gpu'])
    page=browser.new_page(offline=True,viewport={'width':393,'height':852})
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:180]))
    page.add_init_script("""window.webkit={messageHandlers:{atharUI:{postMessage:obj=>{
        if(obj[0]==="draw")window.snap=obj
        if(obj[0]==="time")window.timer=obj[1]
    }}}}""")
    page.goto(Path('Athar/index.html').resolve().as_uri())
    ev=page.evaluate
    def until(expr):
        for _ in range(70):
            if ev(expr):return
            page.wait_for_timeout(100)
        raise AssertionError((expr,errors))
    def size(w,h,t,b):
        page.set_viewport_size({'width':w,'height':h})
        ev('a=>atharResize(...a)',[w,h,t,b,0,0])
    def tap(tag,dest):
        ev('id=>atharTap(id)',tag)
        assert ev('snap[3]')==dest,(dest,ev('snap[3]'),errors)
    def button(action):
        page.locator('[data-a="'+action+'"]').first.click()
    for w,h,t,b in [(320,568,20,0),(375,667,20,0),(834,1194,24,20),(1194,834,28,20),(393,852,56,34)]:
        size(w,h,t,b)
        for language in [1,0]:
            ev('n=>{state.en=n;state.theme=n?2:1;state.large=n}',language)
            for tag,name in enumerate(['home','cover','dial','heart','more']):
                tap(tag,name)
                assert ev("""()=>{
                    const ok=a=>a.length>=7&&a.slice(1,5).every(Number.isFinite)&&a[3]>0&&a[4]>0
                    const ids=snap[7].filter(a=>a[0]==='tap').map(a=>a[5])
                    return snap.length===11&&ids.join('')==='01234'&&snap[6].concat(snap[7]).every(ok)
                        &&(surfaces.has(screenId)===!!snap[6].length)
                }"""),(w,h,name)
                if name=='cover':
                    assert ev("""()=>{
                        const t=n=>snap[6].find(a=>a[0]==='tap'&&a[5]===n)
                        return t(20)[2]+t(20)[4]<=t(22)[2]&&t(22)[2]+t(22)[4]<=snap[10]+snap[5]-snap[2]
                    }"""),w
    print('5 sizes x 2 languages x 5 tabs OK')
    tap(0,'home')
    until("window.timer && window.timer.includes(':')")
    tap(31,'dial')
    for i in range(5):
        tap(26,'dial')
        tap(30+i,'dial')
        assert ev('chosenPrayer')==i
    tap(26,'dial')
    assert ev('chosenPrayer')==-1
    tap(15,'prayer')
    button('navBack')
    assert ev('snap[3]')=='dial'
    tap(5,'settings')
    page.select_option('[data-k=city]','8')
    button('navBack')
    assert ev("city.id==='riyadh'&&screenId==='dial'")
    tap(1,'cover')
    tap(14,'book')
    page.fill('#find','البقرة')
    button('read 1')
    button('pin 2')
    button('navBack')
    assert ev("screenId==='book'")
    button('navBack')
    assert ev("screenId==='cover'")
    tap(6,'folio')
    ev('openPaper(144)')
    button('flip 1')
    assert ev("currentPage===145&&document.querySelectorAll('.paperleaf').length===1")
    size(1194,834,24,20)
    until("document.querySelectorAll('.paperleaf').length===2")
    assert ev("firstLeaf()===144&&document.querySelectorAll('#leaves [data-id]').length===groupIds[1][145]-groupIds[1][143]")
    button('navBack')
    assert ev("screenId==='cover'")
    tap(21,'player')
    assert ev("airId()===groupIds[1][144]")
    page.select_option('[data-k=voice]','1')
    assert '192/ar.abdulbasitmurattal/' in ev("audioURL(0)")
    button('airToggle')
    until('airFailure&&!airPending')
    button('airClose')
    assert ev("screenId==='cover'")
    size(393,852,56,34)
    tap(3,'heart')
    page.locator('[data-a^="session "]').first.click()
    assert ev("screenId==='focusDhikr'")
    button('tapDhikr')
    key=ev("idx+'-'+focusIndex")
    assert ev('k=>state.counts[k]',key)==1
    button('undoDhikr')
    assert ev('k=>state.counts[k]',key)==0
    button('tapDhikr')
    button('nextDhikr')
    assert ev('focusIndex')==1
    page.reload()
    size(393,852,56,34)
    tap(0,'home')
    tap(6,'folio')
    assert ev("k=>currentPage===145&&state.counts[k]===1&&state.sura===1&&state.verse===2&&state.voice===1&&city.id==='riyadh'",key)
    assert not errors,errors
    print('Navigation, clock, search, reader, spread, offline audio error, dhikr and reload OK')
    browser.close()
