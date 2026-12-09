// ══ Feedback annotation mode（dev-only）— 點頁面元素留言、右下角面板彙整、一鍵 Copy for Claude ══
// 配色固定（螢光筆黃 #ffd60a＋深灰面板 #1c1c1e），刻意不套用網站的顏色 — 在任何站上都一眼認得出是標註工具。
// 歷史紀錄存瀏覽器 localStorage（per 瀏覽器、per 網站），不依賴 repo/server；
// Claude 的回覆用 #fbreply=<base64> 連結送回來合併（格式見 SKILL.md）。
(function(){
  const css = `
  .fb-banner{position:fixed;top:0;left:50%;transform:translateX(-50%);z-index:9999;background:#ffd60a;color:#1c1c1e;font-family:ui-monospace,Menlo,monospace;font-size:.75rem;letter-spacing:.08em;padding:.5em 1.4em;border-radius:0 0 10px 10px;display:none}
  body.fb-on .fb-banner{display:block}
  body.fb-on main *:hover, body.fb-on footer *:hover, body.fb-on header *:hover, body.fb-on article *:hover{outline:1.5px dotted #ffd60a;cursor:crosshair}
  .fb-marked{outline:2.5px dashed #ffd60a !important;outline-offset:4px;position:relative}
  .fb-badge{position:absolute;top:-14px;left:-14px;z-index:9998;width:26px;height:26px;border-radius:50%;background:#ffd60a;color:#1c1c1e;font-family:ui-monospace,Menlo,monospace;font-size:.8rem;font-weight:600;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 8px rgba(0,0,0,.5)}
  .fb-panel{position:fixed;bottom:18px;right:18px;z-index:9999;background:#1c1c1e;border:1.5px solid #ffd60a;border-radius:12px;padding:14px 16px;font-family:ui-monospace,Menlo,monospace;font-size:.75rem;color:#f2f2f4;display:none;width:300px;max-width:calc(100vw - 36px)}
  body.fb-on .fb-panel{display:block}
  .fb-list{max-height:40vh;overflow-y:auto;margin-top:10px;display:none}
  .fb-list.has-items{display:block}
  .fb-item{display:flex;gap:8px;align-items:flex-start;padding:7px 0;border-top:1px solid rgba(242,242,244,.12)}
  .fb-item-n{flex:none;width:18px;height:18px;border-radius:50%;background:#ffd60a;color:#1c1c1e;font-size:.65rem;font-weight:600;display:flex;align-items:center;justify-content:center;margin-top:1px}
  .fb-item-body{flex:1;min-width:0}
  .fb-item-where{color:#9a9aa2;font-size:.65rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .fb-item-note{margin-top:2px;word-break:break-word}
  .fb-item-x{flex:none;background:transparent;border:none;color:#9a9aa2;cursor:pointer;font-size:.85rem;padding:0 2px;line-height:1;margin-top:2px}
  .fb-item-x:hover{color:#ffd60a}
  .fb-panel button{font-family:ui-monospace,Menlo,monospace;font-size:.75rem;background:#ffd60a;border:none;border-radius:8px;padding:.55em 1em;cursor:pointer;margin-top:8px;width:100%;font-weight:600;color:#1c1c1e}
  .fb-panel .fb-clear{background:transparent;color:#9a9aa2;border:1px solid rgba(242,242,244,.25);margin-top:6px}
  .fb-panel button.fb-item-x{width:auto;margin-top:2px;padding:0 2px;background:transparent;font-weight:400;font-size:.85rem;border-radius:0;color:#9a9aa2}
  .fb-hist-toggle{margin-top:8px;font-size:.65rem;color:#9a9aa2;cursor:pointer;text-align:center;user-select:none}
  .fb-hist-toggle:hover{color:#ffd60a}
  .fb-hist{display:none;max-height:35vh;overflow-y:auto;margin-top:6px;border-top:1px solid rgba(242,242,244,.12);padding-top:4px;font-size:.7rem}
  .fb-hist.open{display:block}
  .fb-round{padding:6px 0;border-bottom:1px dashed rgba(242,242,244,.12)}
  .fb-round-date{color:#9a9aa2;font-size:.62rem}
  .fb-hist-item{margin:5px 0 5px 2px}
  .fb-hist-where{color:#9a9aa2;font-size:.6rem}
  .fb-hist-note{word-break:break-word}
  .fb-hist-reply{color:#9a9aa2;font-size:.66rem;margin-top:1px;word-break:break-word}
  .fb-hist-reply::before{content:"↳ "}`;

  function init(){
    const style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
    const banner=document.createElement('div');banner.className='fb-banner';
    banner.textContent='FEEDBACK MODE — 點任何元素留言，Esc 離開';
    const panel=document.createElement('div');panel.className='fb-panel';
    panel.innerHTML='<div><b id="fb-count">0</b> 條回饋</div><div class="fb-list" id="fb-list"></div><button id="fb-copy">Copy for Claude 📋</button><button class="fb-clear" id="fb-clear">清空重來</button><div class="fb-hist-toggle" id="fb-hist-toggle">歷史紀錄 ▸</div><div class="fb-hist" id="fb-hist"></div>';
    document.body.appendChild(banner);document.body.appendChild(panel);

    const notes=[];
    const on=()=>document.body.classList.contains('fb-on');
    const toggle=v=>document.body.classList.toggle('fb-on',v);
    // 網址片段 #f / #fb / #feedback 都算數（大小寫不拘）
    const wantFb=()=>/^#(f|fb|feedback)$/i.test(location.hash);
    if(wantFb()||(location.hostname==='localhost'&&location.hash!=='#off'))toggle(true);
    addEventListener('hashchange',()=>{if(wantFb())toggle(true)});
    addEventListener('keydown',e=>{
      if(e.key==='Escape'&&on()){toggle(false)}
      // Ctrl+Shift+F 開關。用 e.code 不用 e.key：按著 Shift 時 e.key 是大寫 'F'。
      // 刻意不用 Cmd — macOS/Chrome 的 Cmd+Shift+F 是全螢幕，搶不贏。
      if(e.code==='KeyF'&&e.ctrlKey&&e.shiftKey&&!e.metaKey&&!e.altKey){
        e.preventDefault();toggle(!on());
      }
    });
    function secOf(el){
      const sec=el.closest('section,header,footer,article,.hero');
      if(sec)return sec.id||sec.className.split(' ')[0]||sec.tagName.toLowerCase();
      // 沒有語意區塊標籤（單頁報告類 HTML）→ 用最近的標題文字當區塊名
      const own=el.closest('h1,h2,h3');
      if(own)return (own.innerText||'').trim().slice(0,14);
      let n=el;
      while(n&&n!==document.body){
        let p=n.previousElementSibling;
        while(p){
          if(/^H[1-3]$/.test(p.tagName))return (p.innerText||'').trim().slice(0,14);
          const inner=p.querySelectorAll?p.querySelectorAll('h1,h2,h3'):[];
          if(inner.length)return (inner[inner.length-1].innerText||'').trim().slice(0,14);
          p=p.previousElementSibling;
        }
        n=n.parentElement;
      }
      return (document.title||'?').slice(0,14);
    }
    function describe(el){
      const txt=(el.innerText||'').trim().replace(/\s+/g,' ').slice(0,60);
      return `[page: ${location.pathname}] [section: ${secOf(el)}] <${el.tagName.toLowerCase()}${el.className&&typeof el.className==='string'?'.'+el.className.split(' ').filter(c=>!c.startsWith('fb-'))[0]:''}> "${txt}"`;
    }
    function render(){
      document.getElementById('fb-count').textContent=notes.length;
      const list=document.getElementById('fb-list');
      list.innerHTML='';list.classList.toggle('has-items',notes.length>0);
      notes.forEach((x,i)=>{
        x.badge.textContent=i+1;
        const item=document.createElement('div');item.className='fb-item';
        const n=document.createElement('span');n.className='fb-item-n';n.textContent=i+1;
        const body=document.createElement('div');body.className='fb-item-body';
        const where=document.createElement('div');where.className='fb-item-where';where.textContent=x.sec;
        const note=document.createElement('div');note.className='fb-item-note';note.textContent=x.note;
        body.appendChild(where);body.appendChild(note);
        const del=document.createElement('button');del.className='fb-item-x';del.textContent='✕';del.title='刪除這條';
        del.onclick=()=>{
          x.badge.remove();x.el.classList.remove('fb-marked');
          notes.splice(i,1);render();
        };
        item.appendChild(n);item.appendChild(body);item.appendChild(del);
        list.appendChild(item);
      });
      document.getElementById('fb-copy').textContent='Copy for Claude 📋';
    }
    document.addEventListener('click',e=>{
      if(!on()||e.target.closest('.fb-panel,.fb-banner'))return;
      e.preventDefault();e.stopPropagation();
      const el=e.target;
      const note=prompt('這裡哪裡不滿意 / 想怎麼改？');
      if(!note)return;
      const b=document.createElement('span');b.className='fb-badge';
      if(getComputedStyle(el).position==='static')el.style.position='relative';
      el.appendChild(b);el.classList.add('fb-marked');
      notes.push({where:describe(el),sec:secOf(el),note,el,badge:b});
      render();
    },true);

    // ── 歷史紀錄：存這個瀏覽器的 localStorage（per 網站 origin），不依賴 repo/server ──
    const LS='fb-history';
    const loadHist=()=>{try{return JSON.parse(localStorage.getItem(LS))||[]}catch(e){return[]}};
    const saveHist=h=>{try{localStorage.setItem(LS,JSON.stringify(h.slice(-30)))}catch(e){}};
    const histToggle=document.getElementById('fb-hist-toggle'),hist=document.getElementById('fb-hist');
    function renderHist(){
      hist.textContent='';
      const rounds=loadHist();
      if(!rounds.length){hist.textContent='（這個瀏覽器還沒有紀錄）';return}
      rounds.slice().reverse().forEach(r=>{
        const d=document.createElement('div');d.className='fb-round';
        const dd=document.createElement('div');dd.className='fb-round-date';dd.textContent=r.ts;
        d.appendChild(dd);
        (r.items||[]).forEach(it=>{
          const w=document.createElement('div');w.className='fb-hist-item';
          if(it.where){const s=document.createElement('div');s.className='fb-hist-where';s.textContent=it.where;w.appendChild(s)}
          if(it.note){const n=document.createElement('div');n.className='fb-hist-note';n.textContent=it.note;w.appendChild(n)}
          if(it.reply){const p=document.createElement('div');p.className='fb-hist-reply';p.textContent=it.reply;w.appendChild(p)}
          d.appendChild(w);
        });
        hist.appendChild(d);
      });
    }
    histToggle.onclick=()=>{
      const open=hist.classList.toggle('open');
      histToggle.textContent=open?'歷史紀錄 ▾':'歷史紀錄 ▸';
      if(open)renderHist();
    };

    let lastSaved='';
    document.getElementById('fb-copy').onclick=()=>{
      if(!notes.length)return;
      const ts=new Date().toLocaleString();
      const txt='網站回饋 ('+ts+'):\n'+notes.map((x,i)=>`${i+1}. ${x.where}\n   → ${x.note}`).join('\n');
      const snap=JSON.stringify(notes.map(x=>[x.sec,x.note]));
      if(snap!==lastSaved){
        lastSaved=snap;
        const h=loadHist();h.push({ts,items:notes.map(x=>({where:x.sec,note:x.note}))});saveHist(h);
      }
      navigator.clipboard.writeText(txt).then(()=>{document.getElementById('fb-copy').textContent='已複製 ✓ 貼給 Claude'});
    };
    document.getElementById('fb-clear').onclick=()=>{
      notes.forEach(x=>{x.badge.remove();x.el.classList.remove('fb-marked')});
      notes.length=0;render();
    };

    // ── Claude 的回覆從 #fbreply=<encodeURIComponent(base64(UTF-8 JSON))> 連結送回來，合併進對應那輪 ──
    function applyFbReply(){
      if(location.hash.indexOf('#fbreply=')!==0)return;
      try{
        const p=JSON.parse(decodeURIComponent(escape(atob(decodeURIComponent(location.hash.slice(9))))));
        const h=loadHist();
        let r=h.find(x=>x.ts===p.ts);
        if(!r){r={ts:p.ts||new Date().toLocaleString(),items:[]};h.push(r)}
        (p.replies||[]).forEach((rep,i)=>{
          if(r.items[i])r.items[i].reply=rep;
          else r.items.push({note:'（原留言不在這個瀏覽器）',reply:rep});
        });
        saveHist(h);
        history.replaceState(null,'',location.pathname+location.search);
        toggle(true);
        hist.classList.add('open');histToggle.textContent='歷史紀錄 ▾';renderHist();
      }catch(e){}
    }
    applyFbReply();
    addEventListener('hashchange',applyFbReply);
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
