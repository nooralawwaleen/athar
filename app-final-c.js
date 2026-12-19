/* ATHAR FINAL C — app mode only, loaded last by app-gate.js.
   Home C / Learn A / Mushaf natural Madinah + recitation + hifz
   listening (hidden ayahs) / Worship C / Profile A.
   Audio: per-ayah streaming via AlQuran Cloud -> cdn.islamic.network
   (same source as audio-internal.js). URLs cached; audio itself is
   NOT offline. Hifz: Web Speech ar-SA when available + manual. */
(function () {
  "use strict";
  if (!window.__ATHAR_APP_MODE) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function esc(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){
    return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];});}
  function lsGet(k,f){try{var v=localStorage.getItem(k);return v==null?f:JSON.parse(v);}catch(e){return f;}}
  function lsSet(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}

  /* ---------- HOME C ---------- */
  var TILES=[["#/quran","القرآن","تلاوة وتفسير"],["#/adhkar","الأذكار","حصن المسلم"],
             ["#/qibla","القبلة","اتجاه دقيق للكعبة"],["#/library","المكتبة","مقالات ومحاضرات"]];
  function home(){
    var wrap=$("#homeD"); if(!wrap) return;
    if(!$(".fc-greet",wrap)){
      var g=document.createElement("div"); g.className="fc-greet";
      g.innerHTML="<h1>السلام عليكم</h1><p>نسأل الله أن يبارك يومك</p>";
      var date=$(".hd-date-row",wrap);
      wrap.insertBefore(g,date||wrap.firstChild);
      var card=$(".hd-prayer-card",wrap), ring=$(".hd-ring",wrap);
      if(card&&ring){
        var c=document.createElement("span"); c.className="fc-count";
        c.innerHTML='<b dir="ltr">--:--:--</b><span class="fc-units"><span>ثانية</span><span>دقيقة</span><span>ساعة</span></span><small class="fc-until"></small>';
        card.insertBefore(c,ring);
        var mosque=$(".hd-mosque",card); if(mosque) ring.appendChild(mosque);
      }
      $$(".hd-tile",wrap).forEach(function(t,i){
        if(!TILES[i])return; t.href=TILES[i][0];
        var st=t.querySelector("strong"), sm=t.querySelector("small");
        if(st)st.textContent=TILES[i][1]; if(sm)sm.textContent=TILES[i][2];
      });
    }
    /* city pill stays in header actions (rebuild layer); moving it into
       the date text every second inflated the date row on device. */
    var remain=$(".hd-remain",wrap), big=$(".fc-count b",wrap),
        name=$(".hd-prayer-name",wrap), until=$(".fc-until",wrap);
    if(remain&&big&&big.textContent!==remain.textContent) big.textContent=remain.textContent;
    if(name&&until) until.textContent="متبقّي على "+name.textContent.replace(/^صلاة\s*/,"");
  }

  /* ---------- LEARN A: chips + list ---------- */
  var CATS=["الكل","قرآن","حديث","سيرة","فقه","قصص"];
  function learn(){
    var sec=$("#learn"); if(!sec||!sec.offsetParent&&location.hash.indexOf("#/learn")!==0) {}
    if(location.hash.indexOf("#/learn")!==0) return;
    $$(".ho-group-grid,.hpa-group-grid,.hub-tiles",sec).forEach(function(g){g.classList.add("fc-list");});
    if($(".fc-chips",sec)) return;
    var tiles=$$(".home-tile,.hub-tile",sec); if(!tiles.length) return;
    tiles.forEach(function(t){
      if(t.querySelector(".fc-prog"))return;
      var txt=document.createElement("span"); txt.className="fc-tile-txt";
      var st=t.querySelector("strong"), sm=t.querySelector("small");
      if(st)txt.appendChild(st); if(sm)txt.appendChild(sm); t.appendChild(txt);
      var done=0; try{done=parseInt(localStorage.getItem("athar-progress-"+(t.getAttribute("href")||""))||"0",10)||0;}catch(e){}
      if(done>0){var p=document.createElement("div"); p.className="fc-prog";
        p.innerHTML="<i style='width:"+Math.min(100,done)+"%'></i>"; txt.appendChild(p);}
    });
    var bar=document.createElement("div"); bar.className="fc-chips";
    bar.innerHTML=CATS.map(function(c,i){
      return '<button type="button" class="fc-chip'+(i===0?" on":"")+'" data-cat="'+c+'">'+c+"</button>";}).join("");
    var anchor=$(".hub-search,.search-box,.path-banner,.hpa-banner",sec);
    if(!anchor){var inp=$("input[type=search],input[type=text]",sec);
      anchor=inp;while(anchor&&anchor.parentNode&&anchor.parentNode!==sec)anchor=anchor.parentNode;}
    if(anchor&&anchor.parentNode) anchor.parentNode.insertBefore(bar,anchor);
    else sec.insertBefore(bar,sec.firstChild);
    /* duplicate 7-day path: banner + tile — keep banner only */
    if(/مسار\s*7\s*أيام/.test(sec.textContent))
      tiles.forEach(function(t){if(/مسار\s*7\s*أيام/.test(t.textContent)&&
        t.closest(".hub-tiles,.ho-group-grid,.hpa-group-grid"))t.style.display="none";});
    /* stale query carried over from search page */
    $$("input[type=search],input[type=text]",sec).forEach(function(inp){
      if(inp.value){inp.value="";inp.dispatchEvent(new Event("input",{bubbles:true}));}});
    bar.addEventListener("click",function(e){
      var b=e.target.closest(".fc-chip"); if(!b)return;
      $$(".fc-chip",bar).forEach(function(x){x.classList.toggle("on",x===b);});
      var cat=b.dataset.cat;
      tiles.forEach(function(t){
        t.style.display=(cat==="الكل"||t.textContent.indexOf(cat)>-1)?"":"none";});
    });
  }

  /* ---------- WORSHIP C: wird checklist ---------- */
  var WIRD=[["أذكار الصباح","#/adhkar"],["ورد القرآن","#/quran"],
            ["أذكار المساء","#/adhkar"],["التسبيح","#/tasbih"],["دعاء اليوم","#/duas"]];
  function worship(){
    if(location.hash.indexOf("#/worship")!==0) return;
    var sec=$("#worship"); if(!sec) return;
    $$(".ho-group-grid,.hpa-group-grid,.hub-tiles",sec).forEach(function(g){g.classList.add("fc-list");});
    $$(".home-tile,.hub-tile",sec).forEach(function(t){
      if(t.querySelector(".fc-tile-txt"))return;
      var txt=document.createElement("span");txt.className="fc-tile-txt";
      var st=t.querySelector("strong"),sm=t.querySelector("small");
      if(st)txt.appendChild(st); if(sm)txt.appendChild(sm); t.appendChild(txt);});
    if($(".fc-wird",sec)) return;
    var today=new Date().toISOString().slice(0,10);
    var state=lsGet("athar-fc-wird",{}); if(state.date!==today)state={date:today,done:{}};
    var box=document.createElement("div"); box.className="fc-wird";
    function paint(){
      var n=WIRD.filter(function(w,i){return state.done[i];}).length;
      box.innerHTML="<h3>وردك اليوم</h3><small>"+n+" من "+WIRD.length+" أتممتها</small>"+
        '<div class="fc-prog"><i style="width:'+(n/WIRD.length*100)+'%"></i></div>'+
        WIRD.map(function(w,i){
          return '<a class="fc-wird-row'+(state.done[i]?" done":"")+'" href="'+w[1]+'" data-i="'+i+'">'+
            '<span class="fc-check" role="checkbox" aria-checked="'+!!state.done[i]+'">'+(state.done[i]?"✓":"")+"</span>"+
            '<span class="fc-wird-t">'+w[0]+"</span><small>›</small></a>";}).join("");
    }
    paint();
    box.addEventListener("click",function(e){
      var chk=e.target.closest(".fc-check"); if(!chk)return;
      e.preventDefault(); e.stopPropagation();
      var i=chk.closest(".fc-wird-row").dataset.i;
      state.done[i]=!state.done[i]; lsSet("athar-fc-wird",state); paint();
    });
    var nav=$(".hub-tiles",sec);
    if(nav) sec.insertBefore(box,nav); else sec.appendChild(box);
  }

  /* ---------- PROFILE A: edit beside name ---------- */
  function profile(){
    if(location.hash.indexOf("#/profile")!==0) return;
    var edit=$$("button,a").filter(function(b){return /تعديل/.test(b.textContent)&&b.offsetParent;})[0];
    var head=$(".pd-head,.pd-header,.pd-top");
    if(edit&&head&&edit.parentNode!==head){edit.style.marginInlineStart="14px";head.appendChild(edit);}
  }

  /* ---------- MUSHAF: natural page + format modes ---------- */
  var RECITERS=[["ar.alafasy","مشاري العفاسي"],["ar.husary","محمود خليل الحصري"],
    ["ar.minshawi","محمد صديق المنشاوي"],["ar.abdulbasitmurattal","عبد الباسط (مرتل)"]];
  var P={audio:new Audio(),surah:0,ayah:0,urls:null,repeat:0,repeatLeft:0,
         reciter:lsGet("athar-fc-reciter","ar.alafasy"),playing:false};
  P.audio.preload="auto";
  var mode=lsGet("athar-fc-mushaf-mode","mushaf"); /* mushaf|text|trans */
  var PG={surah:0,page:0,pages:[]}; /* Madinah pagination by ayah data-page */
  var fontScale=lsGet("athar-fc-font",1);

  function surahOf(){var m=(location.hash||"").match(/#\/quran\/(\d+)/);return m?+m[1]:0;}
  function ayahEls(){return $$(".paf-flow .qr-ayah");}
  function surahName(){
    var h=$(".paf-band-mid h3"); return h?h.textContent.replace(/[ۡ۠ۖۗۘۙۚۛۜ]/g,"").trim():"القرآن";
  }
  function mushafChrome(){
    var page=$(".paf-page"); if(!page||surahOf()===0) return;
    var h=$(".paf-band-mid h3");
    if(h&&/[ۡ۠]/.test(h.textContent)) h.textContent=h.textContent.replace(/[ۡ۠ۖۗۘۙۚۛۜ]/g,"");
    if(!$(".fc-mtop",page)){
      var meta=($(".paf-surah-meta")||{}).textContent||"";
      var juz=(meta.match(/الجزء\s*(\d+)/)||[])[1]||"";
      var pg=(meta.match(/صفحة\s*([\d–-]+)/)||[])[1]||"";
      var top=document.createElement("div"); top.className="fc-mtop";
      top.innerHTML="<span>"+esc(surahName().replace(/^سُورَةُ\s*/,""))+"</span>"+
        "<span>"+(juz?"جزء "+juz+" ":"")+(pg?"· صفحة "+pg.split("–")[0]:"")+"</span>";
      page.insertBefore(top,page.firstChild);
      if(surahOf()!==1&&surahOf()!==9){
        var bas=document.createElement("div"); bas.className="fc-basmala";
        bas.textContent="بِسْمِ اللَّهِ الرَّحْمَنِ الرَّحِيمِ";
        var band=$(".paf-band",page); if(band) band.after(bas);
      }
      var num=document.createElement("div"); num.className="fc-pagenum";
      num.textContent=pg?pg.split("–")[0]:""; page.appendChild(num);
    }
    if(surahOf()===1||surahOf()===9){var oldBas=$(".fc-basmala",page);if(oldBas)oldBas.remove();}
    stripBasmala();
    applyMode();
    paginate();
  }
  function paginate(){
    var page=$(".paf-page"); if(!page||!surahOf())return;
    var els=ayahEls(); if(!els.length)return;
    var pages=[]; els.forEach(function(el){var n=+el.getAttribute("data-page");
      if(n&&pages.indexOf(n)<0)pages.push(n);});
    pages.sort(function(a,b){return a-b;});
    PG.pages=pages;
    if(PG.surah!==surahOf()||pages.indexOf(PG.page)<0){PG.surah=surahOf();PG.page=pages[0];}
    var spread=window.matchMedia("(min-width:900px) and (orientation:landscape)").matches?2:1;
    var idx=pages.indexOf(PG.page);
    if(spread===2&&idx%2===1)idx--; /* keep stable spreads */
    var visible=pages.slice(idx,idx+spread);
    var paged=(mode==="mushaf"&&!document.body.classList.contains("fc-hifz")&&pages.length>spread);
    els.forEach(function(el){
      el.classList.toggle("fc-page-hidden",
        paged&&visible.indexOf(+el.getAttribute("data-page"))<0);});
    var first=visible[0]===pages[0];
    var band=$(".paf-band",page), bas=$(".fc-basmala",page);
    if(band)band.style.display=(mode==="mushaf"&&(!paged||first))?"":"none";
    if(bas)bas.style.display=(mode==="mushaf"&&(!paged||first))?"":"none";
    var num=$(".fc-pagenum",page);
    if(num)num.textContent=paged?visible.join(" – "):(pages[0]||"");
    var topMeta=$(".fc-mtop span:last-child",page);
    if(topMeta&&paged)topMeta.textContent="صفحة "+visible.join(" – ");
    var nav=$(".fc-pagenav",page);
    if(!nav){nav=document.createElement("div");nav.className="fc-pagenav";
      nav.innerHTML='<button type="button" data-pg="prev">الصفحة السابقة</button>'+
        '<span class="fc-pglabel"></span>'+
        '<button type="button" data-pg="next">الصفحة التالية</button>';
      page.appendChild(nav);
      nav.addEventListener("click",function(e){
        var b=e.target.closest("[data-pg]");if(!b)return;
        var sp=window.matchMedia("(min-width:900px) and (orientation:landscape)").matches?2:1;
        var i=PG.pages.indexOf(PG.page)+(b.dataset.pg==="next"?sp:-sp);
        i=Math.max(0,Math.min(PG.pages.length-1,i));PG.page=PG.pages[i];paginate();
        var main=$("main");if(main)main.scrollTop=0;
      });}
    nav.style.display=paged?"":"none";
    var lab=$(".fc-pglabel",nav);
    if(lab)lab.textContent="صفحة "+visible.join(" – ")+" من "+pages[pages.length-1];
    var prev=$('[data-pg="prev"]',nav),next=$('[data-pg="next"]',nav);
    if(prev)prev.disabled=idx<=0;
    if(next)next.disabled=idx+spread>=pages.length;
  }

  function stripBasmala(){
    var first=$(".paf-flow .qr-ayah .qr-ayah-text");
    if(!first||surahOf()===1||surahOf()===9||first.dataset.fcStripped)return;
    var tn=[];var wk=document.createTreeWalker(first,NodeFilter.SHOW_TEXT);
    while(wk.nextNode())tn.push(wk.currentNode);
    var joined=tn.map(function(n){return n.textContent;}).join("");
    var plain=joined.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g,"").replace(/ٱ/g,"ا");
    if(plain.indexOf("بسم الله الرحمن الرحيم")!==0)return;
    first.dataset.fcStripped="1";
    var left=4;
    tn.forEach(function(n){
      if(left<=0)return;
      var parts=n.textContent.split(/(\s+)/),out=[];
      parts.forEach(function(part){
        if(left>0&&part.trim()){left--;return;}
        if(left>0&&/^\s+$/.test(part))return;
        out.push(part);});
      n.textContent=out.join("");
    });
  }
  function applyMode(){
    var flow=$(".paf-flow"); if(!flow)return;
    flow.style.columnCount=""; flow.style.columnFill="";
    flow.style.setProperty("--fc-font-scale",fontScale);
    document.body.classList.toggle("fc-mushaf-mode",mode==="mushaf");
    document.body.classList.toggle("fc-mode-text",mode==="text");
    document.body.classList.toggle("fc-mode-trans",mode==="trans");
    if(mode==="trans") loadTranslation(); else removeTranslation();
    paginate();
  }
  function removeTranslation(){$$(".fc-trans").forEach(function(e){e.remove();});}
  var transBusy=0,transFailed={};
  function loadTranslation(){
    if($(".fc-trans")||transBusy)return;
    var s=surahOf(); if(!s)return;
    if(transFailed[s]&&Date.now()-transFailed[s]<600000)return;
    var key="athar-fc-trans-"+s, cached=lsGet(key,null);
    function show(list){
      ayahEls().forEach(function(el,i){
        if(!list[i]||el.querySelector(".fc-trans"))return;
        var d=document.createElement("div"); d.className="fc-trans";
        d.style.cssText="direction:ltr;text-align:left;font-family:-apple-system,sans-serif;"+
          "font-size:15px;line-height:1.7;color:#44506a;margin:4px 0 14px;display:block";
        d.textContent=list[i]; el.appendChild(d);
      });
    }
    if(cached){show(cached);return;}
    transBusy=s;
    fetch("https://api.alquran.cloud/v1/surah/"+s+"/en.sahih")
      .then(function(r){return r.json();})
      .then(function(j){
        var list=(j.data.ayahs||[]).map(function(a){return a.text;});
        lsSet(key,list); show(list);
      }).catch(function(){
        transFailed[s]=Date.now();
        var flow=$(".paf-flow");
        if(flow&&!$(".fc-trans-err",flow)){var e=document.createElement("div");
          e.className="fc-trans-err";
          e.textContent="تعذّر تحميل الترجمة — تحقق من الإنترنت ثم أعد اختيار وضع الترجمة";
          flow.insertBefore(e,flow.firstChild);}
      }).then(function(){transBusy=0;});
  }
  /* format sheet — exactly his screenshot */
  function formatSheet(){
    closeSheet();
    var ov=document.createElement("div"); ov.className="fc-sheet-ov";
    ov.style.cssText="position:fixed;inset:0;z-index:500;background:rgba(10,16,30,.35);"+
      "display:flex;align-items:flex-end;justify-content:center";
    var opts=[["mushaf","مصحف","المصحف المدني ١٤٠٥"],
              ["text","نص قرآني","قابل لتغيير الحجم"],
              ["trans","ترجمة / نقل صوتي بالحروف اللاتينية",""]];
    ov.innerHTML='<div style="background:#fff;width:min(560px,100%);border-radius:22px 22px 0 0;'+
      'padding:14px 22px calc(22px + env(safe-area-inset-bottom));direction:rtl">'+
      '<div style="width:44px;height:5px;border-radius:3px;background:#d5dae3;margin:0 auto 14px"></div>'+
      '<h3 style="margin:0 0 4px;font-size:20px">تنسيق المصحف</h3>'+
      '<p style="margin:0 0 14px;color:#6b7890">وضع القراءة</p>'+
      opts.map(function(o){
        return '<button type="button" class="fc-mode" data-mode="'+o[0]+'" style="display:flex;'+
          'align-items:center;gap:14px;width:100%;text-align:right;background:none;border:0;'+
          'border-top:1px solid #eef1f6;padding:16px 2px;font:inherit;cursor:pointer;min-height:60px">'+
          '<span style="width:26px;height:26px;border-radius:50%;flex:0 0 auto;display:grid;place-items:center;'+
          'border:2px solid '+(mode===o[0]?"#14264c":"#c6cdd9")+'">'+
          (mode===o[0]?'<span style="width:14px;height:14px;border-radius:50%;background:#14264c"></span>':"")+"</span>"+
          '<span><b style="display:block;font-size:17px;color:#14264c">'+o[1]+"</b>"+
          (o[2]?'<small style="color:#6b7890">'+o[2]+"</small>":"")+"</span></button>";
      }).join("")+
      '<div style="display:flex;align-items:center;gap:12px;border-top:1px solid #eef1f6;padding:16px 2px">'+
      '<span style="flex:1"><b style="display:block;font-size:17px;color:#14264c">تنسيق المصحف وخطه</b>'+
      '<small style="color:#6b7890">حجم خط النص القرآني</small></span>'+
      '<button type="button" class="fc-pbtn" data-font="-">A−</button>'+
      '<button type="button" class="fc-pbtn" data-font="+">A+</button></div></div>';
    document.body.appendChild(ov);
    ov.addEventListener("click",function(e){
      if(e.target===ov){closeSheet();return;}
      var m=e.target.closest(".fc-mode");
      if(m){mode=m.dataset.mode;lsSet("athar-fc-mushaf-mode",mode);applyMode();formatSheet();return;}
      var f=e.target.closest("[data-font]");
      if(f){fontScale=Math.min(1.6,Math.max(.7,fontScale+(f.dataset.font==="+"?.1:-.1)));
        lsSet("athar-fc-font",fontScale);applyMode();}
    });
  }
  function closeSheet(){var o=$(".fc-sheet-ov");if(o)o.remove();}

  /* ---------- recitation player ---------- */
  function playerEl(){
    var p=$(".fc-player"); if(p)return p;
    p=document.createElement("div"); p.className="fc-player hide";
    p.innerHTML=
      '<button type="button" class="fc-pbtn" data-act="hifz" aria-label="سمّع لي"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>'+
      '<button type="button" class="fc-pbtn" data-act="format" aria-label="تنسيق المصحف">Aa</button>'+
      '<select class="fc-reciter" aria-label="القارئ">'+
        RECITERS.map(function(r){return '<option value="'+r[0]+'"'+
          (r[0]===P.reciter?" selected":"")+">"+r[1]+"</option>";}).join("")+"</select>"+
      '<span class="fc-pinfo"><b class="fc-ptitle">القرآن المرتل</b>'+
      '<span class="fc-pbar"><i></i></span></span>'+
      '<button type="button" class="fc-pbtn" data-act="repeat" aria-label="تكرار للحفظ">↻</button>'+
      '<button type="button" class="fc-pbtn" data-act="next" aria-label="الآية التالية">‹</button>'+
      '<button type="button" class="fc-pbtn main" data-act="play" aria-label="تشغيل">▶</button>'+
      '<button type="button" class="fc-pbtn" data-act="prev" aria-label="الآية السابقة">›</button>';
    document.body.appendChild(p);
    p.addEventListener("click",function(e){
      var b=e.target.closest("[data-act]"); if(!b)return;
      var a=b.dataset.act;
      if(a==="play") togglePlay();
      else if(a==="next") playAyah(P.surah||surahOf(),(P.ayah||1)+1);
      else if(a==="prev") playAyah(P.surah||surahOf(),Math.max(1,(P.ayah||1)-1));
      else if(a==="repeat"){P.repeat=P.repeat===0?3:P.repeat===3?5:0;
        b.classList.toggle("on",P.repeat>0); b.textContent=P.repeat?"↻"+P.repeat:"↻";
        P.repeatLeft=P.repeat;}
      else if(a==="format") formatSheet();
      else if(a==="hifz") toggleHifz();
    });
    $(".fc-reciter",p).addEventListener("change",function(e){
      P.reciter=e.target.value; lsSet("athar-fc-reciter",P.reciter); P.urls=null;
      if(P.playing) playAyah(P.surah,P.ayah);
    });
    return p;
  }
  function loadUrls(s){
    var key="athar-listen-audio-"+P.reciter+"-"+s, cached=lsGet(key,null);
    if(cached&&cached.ayahs) return Promise.resolve(cached.ayahs.map(function(a){return a.audio;}));
    return fetch("https://api.alquran.cloud/v1/surah/"+s+"/"+P.reciter)
      .then(function(r){return r.json();})
      .then(function(j){
        var ayahs=j.data.ayahs.map(function(a){return {n:a.numberInSurah,audio:a.audio};});
        lsSet(key,{ayahs:ayahs});
        return ayahs.map(function(a){return a.audio;});
      });
  }
  function highlight(s,a,scroll){
    $$(".qr-ayah.fc-playing").forEach(function(e){e.classList.remove("fc-playing");});
    var el=$("#qr-ayah-"+s+"-"+a);
    if(el){var pg=+el.getAttribute("data-page");
      if(pg&&PG.pages.indexOf(pg)>=0&&el.classList.contains("fc-page-hidden")){
        PG.page=pg;paginate();}
      el.classList.add("fc-playing");
      if(scroll)el.scrollIntoView({block:"center",behavior:"smooth"});}
    var t=$(".fc-ptitle"); if(t)t.textContent=surahName()+" · آية "+a;
  }
  function playAyah(s,a){
    if(!s)return;
    var total=ayahEls().length;
    if(a>total){ if(s<114){location.hash="#/quran/"+(s+1);
      setTimeout(function(){playAyah(s+1,1);},900);} return; }
    if(a<1)a=1;
    P.surah=s;P.ayah=a;
    playerEl().classList.remove("hide");
    document.body.classList.add("fc-player-on");
    highlight(s,a,true);
    loadUrls(s).then(function(urls){
      P.urls=urls; var url=urls[a-1];
      if(!url)throw new Error("no audio");
      if(P.audio.src!==url)P.audio.src=url;
      return P.audio.play();
    }).then(function(){P.playing=true;paintPlay();})
    .catch(function(){
      var t=$(".fc-ptitle"); if(t)t.textContent="تعذّر البث — تحقق من الإنترنت";
      P.playing=false;paintPlay();
    });
  }
  function togglePlay(){
    if(P.playing){P.audio.pause();P.playing=false;paintPlay();return;}
    if(P.surah&&P.audio.src){P.audio.play();P.playing=true;paintPlay();return;}
    playAyah(surahOf(),1);
  }
  function paintPlay(){
    var b=$('.fc-player [data-act="play"]');
    if(b)b.textContent=P.playing?"❚❚":"▶";
  }
  P.audio.addEventListener("timeupdate",function(){
    var bar=$(".fc-pbar i");
    if(bar&&P.audio.duration)bar.style.width=(P.audio.currentTime/P.audio.duration*100)+"%";
  });
  P.audio.addEventListener("ended",function(){
    if(P.repeat>0&&P.repeatLeft>1){P.repeatLeft--;P.audio.currentTime=0;P.audio.play();return;}
    P.repeatLeft=P.repeat;
    playAyah(P.surah,P.ayah+1); /* auto-advance ayah/page */
  });
  /* tap ayah = play from it (mushaf only); tap page = hide/show pill */
  document.addEventListener("click",function(e){
    if(document.body.classList.contains("fc-hifz"))return;
    var ay=e.target.closest&&e.target.closest(".paf-flow .qr-ayah");
    if(ay&&surahOf()){e.preventDefault();e.stopPropagation();
      playAyah(+ay.dataset.s||surahOf(),+ay.dataset.a||1);return;}
    if(e.target.closest&&e.target.closest(".paf-page")&&!e.target.closest("a,button,select")){
      var pp=playerEl(); pp.classList.toggle("hide");
      document.body.classList.toggle("fc-player-on",!pp.classList.contains("hide"));
    }
  },true);

  /* ---------- HIFZ listening: hidden ayahs, exact screenshot ---------- */
  var H={on:false,words:[],idx:0,mistakes:0,rec:null,listening:false,lastFinal:""};
  function norm(w){
    return w.replace(/[ً-ٰٟۖ-ۭ]/g,"").replace(/[إأآٱ]/g,"ا")
      .replace(/ى/g,"ي").replace(/ة/g,"ه").replace(/ؤ/g,"و").replace(/ئ/g,"ي")
      .replace(/[^؀-ۿ]/g,"");
  }
  function wrapWords(){
    if($(".fc-word"))return;
    ayahEls().forEach(function(el){
      var t=$(".qr-ayah-text",el); if(!t)return;
      $$("*",t).forEach(function(n){if(n.classList.contains("qr-ayah-mark"))n.dataset.keep=1;});
      var walker=document.createTreeWalker(t,NodeFilter.SHOW_TEXT),nodes=[];
      while(walker.nextNode())nodes.push(walker.currentNode);
      nodes.forEach(function(n){
        if(n.parentNode.closest(".qr-ayah-mark"))return;
        var frag=document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function(part){
          if(!part)return;
          if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(part));return;}
          var sp=document.createElement("span");sp.className="fc-word";
          sp.textContent=part;frag.appendChild(sp);
        });
        n.parentNode.replaceChild(frag,n);
      });
    });
  }
  function collectWords(){
    H.words=$$(".paf-flow .fc-word").filter(function(w){return norm(w.textContent);});
    H.idx=0;H.mistakes=0;
    H.words.forEach(function(w){w.classList.remove("revealed","current","mistake","peek");});
    markCurrent();
  }
  function markCurrent(){
    H.words.forEach(function(w,i){w.classList.toggle("current",i===H.idx);});
    var cur=H.words[H.idx];
    if(cur)cur.scrollIntoView({block:"center",behavior:"smooth"});
    var st=$(".fc-hstatus");
    if(st){
      if(H.idx>=H.words.length)st.textContent="أتممت السورة ما شاء الله";
      else{
        var ay=cur?cur.closest(".qr-ayah"):null;
        var inAyah=ay?$$(".fc-word",ay).filter(function(w){return norm(w.textContent);}):[];
        var pos=inAyah.indexOf(cur)+1;
        st.textContent="الآية "+(ay?ay.dataset.a:"")+" · كلمة "+pos+" من "+inAyah.length+
          (H.mistakes?" · أخطاء: "+H.mistakes:"");
      }
    }
  }
  function reveal(n,mistake){
    for(var i=0;i<(n||1)&&H.idx<H.words.length;i++){
      var w=H.words[H.idx++];
      w.classList.add("revealed"); if(mistake)w.classList.add("mistake");
    }
    markCurrent();
  }
  function lev(a,b){
    var m=[];for(var i=0;i<=b.length;i++)m[i]=[i];
    for(var j=0;j<=a.length;j++)m[0][j]=j;
    for(i=1;i<=b.length;i++)for(j=1;j<=a.length;j++)
      m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+(a[j-1]===b[i-1]?0:1));
    return m[b.length][a.length];
  }
  function matchTranscript(text,final){
    var heard=text.split(/\s+/).map(norm).filter(Boolean);
    heard.forEach(function(hw){
      if(H.idx>=H.words.length)return;
      var exp=norm(H.words[H.idx].textContent);
      if(hw===exp||lev(hw,exp)<=1||exp.indexOf(hw)===0&&hw.length>=3){reveal(1);}
      else if(final&&hw.length>2){
        /* gentle: look ahead 2 words — skipped word = mistake */
        var n1=H.words[H.idx+1]?norm(H.words[H.idx+1].textContent):"";
        if(hw===n1){reveal(1,true);reveal(1);}
      }
    });
  }
  function hifzChrome(){
    if($(".fc-hbar"))return;
    var top=document.createElement("div"); top.className="fc-htop";
    top.innerHTML='<button type="button" class="fc-hbtn" data-h="menu" aria-label="القائمة">☰</button>'+
      '<span class="fc-hbox"><span class="fc-hmeta"></span><span aria-hidden="true">⚑</span></span>'+
       '<button type="button" class="fc-hbtn" data-h="search" aria-label="بحث"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg></button>'+
       '<button type="button" class="fc-hbtn" data-h="format" aria-label="الإعدادات"><svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/></svg></button>';
    document.body.appendChild(top);
    var bar=document.createElement("div"); bar.className="fc-hbar";
    bar.innerHTML=
      '<div class="fc-hleft">'+
      '<button type="button" class="fc-hpill" data-h="mistakes">أخطاء</button>'+
      '<button type="button" class="fc-hpill" data-h="exit" aria-label="المصحف"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M12 6c-1.8-1.4-4.2-2-7-2v14c2.8 0 5.2.6 7 2 1.8-1.4 4.2-2 7-2V4c-2.8 0-5.2.6-7 2zM12 6v14"/></svg></button>'+
      '<span class="fc-hpill on" style="gap:4px;padding:4px">'+
        '<button type="button" class="fc-hbtn" data-h="hide" aria-label="إخفاء الآيات"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 3l18 18M10 5.5A9 9 0 0 1 21 12a13 13 0 0 1-3 3.7M6 7A12 12 0 0 0 3 12a9 9 0 0 0 12 6"/></svg></button>'+
        '<button type="button" class="fc-hbtn" data-h="reveal" aria-label="اكشف كلمة">‹</button>'+
        '<button type="button" class="fc-hbtn" data-h="reveal5" aria-label="اكشف خمس كلمات">≪</button>'+
      "</span></div>"+
      '<span class="fc-hlabel">الآيات المخفية: مفعّل</span>'+
      '<span class="fc-hstatus"></span>'+
      '<button type="button" class="fc-mic" data-h="mic" aria-label="ابدأ التسميع"><svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" stroke="none"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button>';
    document.body.appendChild(bar);
    function onH(e){
      var b=e.target.closest("[data-h]"); if(!b)return;
      var a=b.dataset.h;
      if(a==="mic") toggleListen();
      else if(a==="reveal") reveal(1);
      else if(a==="reveal5") reveal(5);
      else if(a==="hide"||a==="exit") toggleHifz(false);
      else if(a==="format") formatSheet();
      else if(a==="search") location.hash="#/quran";
      else if(a==="menu") location.hash="#/quran";
      else if(a==="mistakes"){
        var st=$(".fc-hstatus");
        if(st)st.textContent=H.mistakes?("أخطاء مسجلة: "+H.mistakes+" — الكلمات الحمراء"):"لا أخطاء مسجلة بعد";
      }
    }
    bar.addEventListener("click",onH); top.addEventListener("click",onH);
  }
  function toggleHifz(force){
    var on=typeof force==="boolean"?force:!H.on;
    if(on&&!surahOf())return;
    H.on=on;
    if(on){wrapWords();collectWords();hifzChrome();
      var meta=$(".fc-hmeta");
      var m=($(".paf-surah-meta")||{}).textContent||"";
      var juz=(m.match(/الجزء\s*(\d+)/)||[])[1]||"",pg=(m.match(/صفحة\s*([\d–-]+)/)||[])[1]||"";
      if(meta)meta.textContent=surahName()+"  صفحة "+(pg?pg.split("–")[0]:"")+" | جزء "+juz+" | حزب "+(juz?(+juz*2-1):"");
      P.audio.pause();P.playing=false;paintPlay();
    } else stopListen();
    document.body.classList.toggle("fc-hifz",on);
    if(on&&!(window.SpeechRecognition||window.webkitSpeechRecognition)){
      var st=$(".fc-hstatus");
      if(st)st.textContent="التعرف الصوتي غير متاح في هذه النسخة — اكشف بالأسهم ‹";
      var mic=$(".fc-mic"); if(mic){mic.classList.add("fc-mic-off");
        mic.setAttribute("aria-label","التعرف الصوتي غير متاح في هذه النسخة");}
    }
    paginate();
  }
  function toggleListen(){
    if(H.listening){stopListen();return;}
    var SR=window.SpeechRecognition||window.webkitSpeechRecognition;
    var st=$(".fc-hstatus");
    if(!SR){
      if(st)st.textContent="التعرف الصوتي غير متاح هنا — اكشف بالأسهم ‹";
      return;
    }
    var rec=new SR(); H.rec=rec;
    rec.lang="ar-SA"; rec.continuous=true; rec.interimResults=true;
    rec.onresult=function(e){
      for(var i=e.resultIndex;i<e.results.length;i++){
        var txt=e.results[i][0].transcript;
        if(e.results[i].isFinal){matchTranscript(txt,true);}
        else matchTranscript(txt,false);
      }
    };
    rec.onerror=function(ev){
      var st2=$(".fc-hstatus");
      if(st2)st2.textContent=ev.error==="not-allowed"?
        "اسمح بالميكروفون من الإعدادات":"توقف الاستماع — اضغط الميكروفون مجددًا";
      stopListen();
    };
    rec.onend=function(){ if(H.listening){try{rec.start();}catch(e){}} };
    try{rec.start();H.listening=true;
      $(".fc-mic").classList.add("listening");
      if(st)st.textContent="أستمع إليك… اقرأ";
    }catch(e){ if(st)st.textContent="تعذّر بدء الميكروفون"; }
  }
  function stopListen(){
    H.listening=false;
    if(H.rec){try{H.rec.onend=null;H.rec.stop();}catch(e){} H.rec=null;}
    var mic=$(".fc-mic"); if(mic)mic.classList.remove("listening");
  }
  /* tap hidden word = peek hint */
  document.addEventListener("click",function(e){
    if(!document.body.classList.contains("fc-hifz"))return;
    var w=e.target.closest&&e.target.closest(".fc-word:not(.revealed)");
    if(w){w.classList.add("peek");setTimeout(function(){w.classList.remove("peek");},1600);}
  },true);

  /* ---------- apply loop ---------- */
  var timer=null;
  function forceLight(){
    var r=document.documentElement;
    if(r.getAttribute("data-theme")!=="light")r.setAttribute("data-theme","light");
    r.style.colorScheme="light";
    if(document.body)document.body.classList.remove("dark");
    $$(".athar-theme-btn,.athar-theme-btn-top,.athar-theme-btn-fixed")
      .forEach(function(b){b.remove();});
  }
  function apply(){
    forceLight();
    home(); learn(); worship(); profile();
    if(surahOf()){mushafChrome();playerEl();}
    var p=$(".fc-player");
    if(p&&!surahOf())p.classList.add("hide");
    document.body.classList.toggle("fc-player-on",
      !!(p&&surahOf()&&!p.classList.contains("hide")));
    if(H.on&&!surahOf())toggleHifz(false);
  }
  function schedule(){if(timer)return;timer=setTimeout(function(){timer=null;apply();},150);}
  new MutationObserver(schedule).observe(document.documentElement,{childList:true,subtree:true});
  window.addEventListener("hashchange",schedule);
  window.addEventListener("resize",schedule);
  setInterval(home,1000);
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",apply);
  else apply();

  /* DEVICE QA: splash hides only after app first paint; sheets close
     on navigation; no service worker may control the app bundle. */
  requestAnimationFrame(function(){requestAnimationFrame(function(){
    try{var sp=window.Capacitor&&window.Capacitor.Plugins&&
      window.Capacitor.Plugins.SplashScreen;
      if(sp&&sp.hide)sp.hide();}catch(e){}
  });});
  window.addEventListener("hashchange",function(){
    $$(".pd-sheet-wrap.open,.an-sheet-wrap.open,.fc-sheet-wrap.open").forEach(function(w){
      w.classList.remove("open"); w.style.display="none";});
    $$(".pd-backdrop,.an-backdrop").forEach(function(b){b.style.display="none";});
  });
  try{if(navigator.serviceWorker&&navigator.serviceWorker.getRegistrations)
    navigator.serviceWorker.getRegistrations().then(function(rs){
      rs.forEach(function(r){r.unregister();});});}catch(e){}
  try{var vm=document.querySelector('meta[name="viewport"]');
    if(vm)vm.content="width=device-width, initial-scale=1, viewport-fit=cover";}catch(e){}
  window.__ATHAR_FC={playAyah:playAyah,toggleHifz:toggleHifz,reveal:reveal,
    formatSheet:formatSheet,highlight:highlight,state:function(){
      return {surah:P.surah,ayah:P.ayah,playing:P.playing,hifz:H.on,
              idx:H.idx,words:H.words.length,mistakes:H.mistakes,mode:mode};}};
})();
