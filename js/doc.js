/* 文件模型：頁面順序、自動編頁、儲存、復原/重做。
   原則：DOM 就是資料；存檔時把每一頁清理後的 HTML 存起來。 */
(function(){
  const host = NB.$('#pages');
  let dirty = new Set(), timer = null, hist = [], hi = -1;
  const HIST_MAX = 80;

  const D = NB.doc = {
    host,
    pages: ()=>NB.$$('#pages > .page'),
    byPid: pid=>NB.$('#pages > .page[data-pid="'+pid+'"]'),
    kind: pg=>pg.classList.contains('cover')?'cover':pg.classList.contains('back')?'back':'inner',

    /* ---------- 建立 / 還原 ---------- */
    build(list){
      host.innerHTML = '';
      list.forEach(d=>{
        const el = NB.html(d.html); el.dataset.pid = d.pid;
        host.appendChild(el); D.prepare(el);
      });
      D.renumber();
      NB.emit('rebuilt');
    },

    /* 每一頁載入 / 新增時都要整理一次：補齊圖片層、剪票孔、可編輯狀態 */
    prepare(root){
      NB.assets.hydrate(root);
      NB.$$('.tk-col',root).forEach(col=>{ if(col.children.length) return; const rev=col.classList.contains('r'); for(let i=1;i<=10;i++){ const s=document.createElement('span'); s.className='punch'; s.textContent=rev?11-i:i; col.appendChild(s);} });
      NB.$$('.tk-strip',root).forEach(st=>{ if(st.children.length) return; for(let i=1;i<=8;i++){ const s=document.createElement('span'); s.className='punch'; s.textContent=i; st.appendChild(s);} });
      NB.$$('.blk',root).forEach(NB.blocks.applyTf);
      if(root.classList && root.classList.contains('blk')) NB.blocks.applyTf(root);
      D.applyEditable(root);
    },
    applyEditable(root){
      const on = NB.S.editing;
      const els = NB.$$('.ed',root); if(root.classList && root.classList.contains('ed')) els.push(root);
      els.forEach(el=>{ if(on) el.setAttribute('contenteditable','true'); else el.removeAttribute('contenteditable'); });
    },
    setEditing(v){
      NB.S.editing = v;
      document.body.classList.toggle('editing',v); document.body.classList.toggle('preview',!v);
      if(!v) NB.sel.clear();
      D.applyEditable(host); NB.emit('mode',v);
    },

    /* ---------- 「全部都是元件」：把流式排版的內容量好位置，轉成可自由擺放的元件 ---------- */
    NAMES: [['pg-head','頁眉'],['st-title','標題'],['st-sub','副標'],['story','故事文字'],['tbl','表格'],['intro','介紹文字'],
            ['field','填寫欄'],['wl-t','提示文字'],['wl','書寫線'],['zone','留念區'],['postcard','明信片'],['stp','蓋章圈'],
            ['pf','照片框'],['cmp-h','欄標題'],['cmp-r','昔／今'],['task','任務框'],['sec','小節標'],['footnote','註腳'],
            ['cv-top','封面頂列'],['label','封面標籤'],['cv-foot','封面底字'],['band','黃色書帶'],['bk-seal','封底印章'],
            ['bk-name','封底書名'],['bk-box','乘車須知'],['bk-pub','出版資訊'],['bk-bar','條碼']],
    freeze(pg){
      if(pg.dataset.free) return false;
      const W = pg.offsetWidth, H = pg.offsetHeight, units = [], boxes = [];
      [...pg.children].forEach(c=>{
        if(c.matches('.pno,.blk,.stitch,button,script,style')) return;
        if(c.matches('.cmp,.intro-grid,.stamps')){                 // 容器：拆成裡面的獨立項目
          [...c.children].forEach(k=>{ if(k.children.length || k.textContent.trim()) units.push(k); });
          boxes.push(c);
        } else units.push(c);
      });
      const info = units.map(u=>({u, l:u.offsetLeft, t:u.offsetTop, w:u.offsetWidth, h:u.offsetHeight, abs:getComputedStyle(u).position==='absolute'}));
      const pno = pg.querySelector(':scope > .pno');
      info.forEach(i=>{
        const u = i.u, hit = D.NAMES.find(n=>u.classList.contains(n[0]));
        pno ? pno.before(u) : pg.appendChild(u);
        u.classList.add('blk','blk-flow'); u.dataset.type = 'flow'; u.dataset.name = hit ? hit[1] : '內容';
        Object.assign(u.style,{position:'absolute',margin:'0',right:'auto',bottom:'auto',
          left:(i.l/W*100).toFixed(2)+'%', top:(i.t/H*100).toFixed(2)+'%', width:((i.w + (i.abs ? 3 : 0))/NB.mm).toFixed(1)+'mm'});   // 原本「依內容縮放寬度」的項目多留一點餘裕，避免字被擠到換行
        if(i.abs) u.style.height = (i.h/NB.mm).toFixed(1)+'mm';
        if(u.matches('.zone,.label,.band')) u.classList.add('layer-bottom'); else u.style.zIndex = 10;
      });
      boxes.forEach(b=>b.remove());
      pg.dataset.free = '1';
      return true;
    },
    freezeAll(){ let n = false; D.pages().forEach(pg=>{ if(D.freeze(pg)) n = true; }); return n; },

    /* ---------- 自動編頁 ---------- */
    renumber(){
      let n = 0;
      D.pages().forEach(pg=>{
        const k = D.kind(pg);
        if(k==='cover') pg.dataset.label='封面';
        else if(k==='back') pg.dataset.label='封底';
        else {
          n++; pg.dataset.label = 'P'+n; pg.classList.toggle('even', n%2===0);
          let pno = pg.querySelector(':scope > .pno');
          if(!pno){ pno = document.createElement('div'); pno.className='pno'; pg.appendChild(pno); }
          pno.textContent = pg.dataset.pno==='off' ? '' : '— '+n+' —';
        }
      });
      NB.emit('renumbered');
    },
    nameOf(pg){
      if(pg.dataset.name) return pg.dataset.name;
      if(pg.classList.contains('cover')) return '書名・綠色書皮';
      if(pg.classList.contains('back')) return '乘車須知・版權';
      const t = pg.querySelector('.st-title, .t-main, .sec'); return t ? t.textContent.trim().slice(0,14) : '未命名';
    },

    /* ---------- 序列化 ---------- */
    clean(pg){
      const c = pg.cloneNode(true);
      NB.$$('[contenteditable]',c).forEach(e=>e.removeAttribute('contenteditable'));
      NB.$$('.photo img',c).forEach(i=>{ i.removeAttribute('src'); i.removeAttribute('style'); });
      NB.$$('.is-sel,.drop,.is-multi',c).forEach(e=>e.classList.remove('is-sel','drop','is-multi'));
      c.classList.remove('is-cur'); c.removeAttribute('contenteditable');
      return c.outerHTML;
    },
    serialize(){ return D.pages().map(pg=>({pid:pg.dataset.pid, html:D.clean(pg)})); },

    /* ---------- 儲存與歷史 ---------- */
    commit(el){
      const pg = el && (el.classList && el.classList.contains('page') ? el : el.closest && el.closest('.page'));
      if(pg) dirty.add(pg);
      clearTimeout(timer); timer = setTimeout(D.flush,350);
      NB.status('編輯中…');
    },
    async flush(){
      clearTimeout(timer); timer = null;
      const list = D.serialize();
      D.pushHistory(list);
      const ok = await NB.store.save(list);
      const d = [...dirty]; dirty = new Set();
      const t = new Date();
      NB.status(ok ? '✓ 已儲存 '+String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0') : '⚠ 無法儲存，請按「備份」', !ok);
      NB.emit('changed',d);
    },
    pushHistory(list){
      const s = JSON.stringify(list);
      if(hist[hi]===s) return;
      hist.length = hi+1; hist.push(s);
      if(hist.length>HIST_MAX) hist.shift();
      hi = hist.length-1; NB.emit('history');
    },
    canUndo: ()=>hi>0 || !!timer,
    canRedo: ()=>hi<hist.length-1,
    async undo(){ if(timer) await D.flush(); if(hi>0){ hi--; await D.restore(); NB.toast('↶ 已復原'); } else NB.toast('沒有更早的紀錄了'); },
    async redo(){ if(hi<hist.length-1){ hi++; await D.restore(); NB.toast('↷ 已重做'); } else NB.toast('沒有可重做的步驟'); },
    async restore(){
      const keepCur = NB.stage.cur() && NB.stage.cur().dataset.pid, top = NB.$('#view').scrollTop;
      NB.sel.clear(true);
      D.build(JSON.parse(hist[hi]));
      NB.$('#view').scrollTop = top;
      const pg = keepCur && D.byPid(keepCur); if(pg) NB.stage.setCur(pg,true);
      await NB.store.save(D.serialize()); NB.emit('history'); NB.emit('structure');
    },

    /* ---------- 頁面操作 ---------- */
    async addPage(typeKey, after){
      const t = NB.pages.types.find(x=>x.key===typeKey); if(!t) return;
      const el = NB.html(typeof t.html==='function' ? t.html() : t.html);
      el.dataset.pid = NB.uid('p'); if(!el.dataset.name) el.dataset.name = t.name;
      const cur = after || NB.stage.cur(), pgs = D.pages();
      const back = pgs.find(p=>D.kind(p)==='back');
      if(cur && D.kind(cur)!=='back') cur.after(el); else if(back) back.before(el); else host.appendChild(el);
      D.prepare(el); D.freeze(el); D.renumber(); await D.flush();
      NB.emit('structure'); NB.stage.setCur(el,true); NB.stage.goto(el); NB.sel.clear();
      NB.toast('已新增「'+t.name+'」');
    },
    async duplicatePage(pg){
      if(D.kind(pg)!=='inner') return;
      const el = NB.html(D.clean(pg)); el.dataset.pid = NB.uid('p');
      pg.after(el); D.prepare(el); D.renumber(); await D.flush();
      NB.emit('structure'); NB.stage.setCur(el,true); NB.stage.goto(el);
    },
    async removePage(pg){
      if(D.kind(pg)!=='inner') return;
      if(D.pages().filter(p=>D.kind(p)==='inner').length<=1){ NB.toast('至少要留一頁內頁'); return; }
      if(!confirm('確定刪除「'+pg.dataset.label+'・'+D.nameOf(pg)+'」？\n（可用 Ctrl+Z 復原）')) return;
      const next = pg.nextElementSibling && D.kind(pg.nextElementSibling)!=='back' ? pg.nextElementSibling : pg.previousElementSibling;
      NB.sel.clear(true); pg.remove(); D.renumber(); await D.flush();
      NB.emit('structure'); if(next) NB.stage.setCur(next,true);
    },
    async movePage(pid, targetIndex){
      const pg = D.byPid(pid); if(!pg || D.kind(pg)!=='inner') return;
      const all = D.pages(), from = all.indexOf(pg), rest = all.filter(p=>p!==pg);
      let t = targetIndex>from ? targetIndex-1 : targetIndex;
      t = NB.clamp(t,1,rest.length-1);                    // 封面永遠第一、封底永遠最後
      rest.splice(t,0,pg); rest.forEach(p=>host.appendChild(p));
      D.renumber(); await D.flush(); NB.emit('structure');
    },

    /* ---------- 元件操作 ---------- */
    maxZ(pg){ return NB.$$('.blk',pg).reduce((m,b)=>Math.max(m,parseInt(b.style.zIndex)||0),10); },
    addBlock(key, pg, opts={}){
      pg = pg || NB.stage.cur() || D.pages()[1]; if(!pg) return null;
      const def = NB.blocks.defs[key], n = NB.$$('.blk',pg).length % 6;
      const base = def.pos || [28,38];
      const el = NB.blocks.create(key,{ left:opts.left ?? base[0]+n*2.5, top:opts.top ?? base[1]+n*2.5, z:D.maxZ(pg)+1 });
      const pno = pg.querySelector(':scope > .pno');
      pno ? pno.before(el) : pg.appendChild(el);
      D.prepare(el);
      if(opts.center){                                   // 以放開位置為中心
        const W = pg.offsetWidth, H = pg.offsetHeight;
        el.style.left = NB.clamp(opts.left - el.offsetWidth/W*50, -10, 95).toFixed(2)+'%';
        el.style.top  = NB.clamp(opts.top  - el.offsetHeight/H*50, -10, 95).toFixed(2)+'%';
      }
      if(!NB.S.editing) D.setEditing(true);
      NB.stage.setCur(pg,true); NB.sel.selectBlk(el);
      D.commit(pg); return el;
    },
  };

  /* ---------- 文字輸入相關行為 ---------- */
  host.addEventListener('input',e=>{
    if(!e.target.closest('.ed')) return;
    D.commit(e.target); NB.sel.layout();
  });
  host.addEventListener('keydown',e=>{
    if(e.key==='Enter' && e.target.closest && e.target.closest('.ed')){ e.preventDefault(); document.execCommand('insertLineBreak'); }
  });
  host.addEventListener('paste',e=>{
    if(!e.target.closest('.ed')) return;
    const cd = e.clipboardData || window.clipboardData;
    if([...cd.items||[]].some(i=>i.kind==='file')) return;      // 圖片貼上交給 intake.js
    e.preventDefault(); document.execCommand('insertText',false,cd.getData('text'));
  });
  // 剪票孔：編輯與預覽模式下都能點
  host.addEventListener('click',e=>{
    const pu = e.target.closest('.punch'); if(!pu) return;
    pu.classList.toggle('punched'); D.commit(pu);
  });
})();
