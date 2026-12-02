/* 選取與直接操作：點選、拖曳、旋轉、縮放、鍵盤微調。
   座標原則：畫布用 transform:scale(Z) 縮放，所以螢幕位移 ÷ Z 才是頁面內的像素。 */
(function(){
  const book = NB.$('#book'), pagesEl = NB.$('#pages'), box = NB.$('#sel');
  const marq = NB.$('#marq');
  const S = NB.sel = { blk:null, ed:null, ph:null, multi:[] };
  let drag = null;
  S.targets = ()=> S.multi.length>1 ? S.multi.slice() : (S.blk ? [S.blk] : []);

  /* ---------- 選取狀態 ---------- */
  function set(n, silent){
    S.blk = n.blk||null; S.ed = n.ed||null; S.ph = n.ph||null; S.multi = n.multi||[];
    NB.$$('.photo.is-sel').forEach(p=>p.classList.remove('is-sel'));
    NB.$$('.blk.is-multi').forEach(b=>b.classList.remove('is-multi'));
    S.multi.forEach(b=>b.classList.add('is-multi'));
    if(S.ph) S.ph.classList.add('is-sel');
    layout();
    if(!silent) NB.emit('select');
  }
  S.clear = silent=>set({},silent);
  S.selectBlk = el=>set({blk:el});
  S.selectPhoto = ph=>set({blk:ph.closest('.blk'), ph});

  /* ---------- 選取框跟隨 ---------- */
  function layout(){
    const b = S.blk;
    if(!b || !b.isConnected || !NB.S.editing){ box.hidden = true; return; }
    const pg = b.closest('.page'), d = NB.blocks.defOf(b);
    const r = parseFloat(b.dataset.r||0), s = parseFloat(b.dataset.s||1);
    const w = b.offsetWidth*s, h = b.offsetHeight*s;
    const cx = pg.offsetLeft + b.offsetLeft + b.offsetWidth/2, cy = pg.offsetTop + b.offsetTop + b.offsetHeight/2;
    box.style.left = (cx-w/2)+'px'; box.style.top = (cy-h/2)+'px';
    box.style.width = w+'px'; box.style.height = h+'px';
    box.style.transform = 'rotate('+r+'deg)';
    box.dataset.mode = d.resize || 's';
    box.querySelector('.tag span').textContent = d.label || '元件';
    box.hidden = false;
  }
  S.layout = layout;
  NB.on('zoomed',layout); NB.on('rebuilt',()=>set({},true)); NB.on('structure',layout);

  /* ---------- 小工具 ---------- */
  const pct = (b,prop,total)=>{ const v = parseFloat(b.style[prop]); return isNaN(v) ? (prop==='left'?b.offsetLeft:b.offsetTop)/total*100 : v; };
  const hOf = b=>{ const d = NB.blocks.defOf(b); return d.hSel ? b.querySelector(d.hSel) : b; };
  const rad = d=>d*Math.PI/180;
  const Zm = ()=>NB.S.zoom;

  /* ---------- 點下去 ---------- */
  pagesEl.addEventListener('pointerdown',e=>{
    if(!NB.S.editing || e.button!==0) return;
    const t = e.target, pg = t.closest('.page'); if(!pg) return;
    NB.stage.setCur(pg);
    const blk = t.closest('.blk'), ed = t.closest('.ed'), ph = t.closest('.photo'), punch = t.closest('.punch');

    // Shift / Ctrl + 點擊：加入或移出多選
    if(blk && (e.shiftKey || e.ctrlKey || e.metaKey)){
      const cur = S.multi.length>1 ? S.multi.slice() : (S.blk ? [S.blk] : []);
      const i = cur.indexOf(blk); i>=0 ? cur.splice(i,1) : cur.push(blk);
      cur.length>1 ? set({multi:cur}) : set({blk:cur[0]});
      e.preventDefault(); return;
    }
    // 已多選時，按住其中任一個拖曳 → 整組一起移動
    if(blk && S.multi.length>1 && S.multi.includes(blk) && !ed && !punch){
      drag = {type:'gmove', x:e.clientX, y:e.clientY, moved:false,
        items:S.multi.map(b=>{ const p=b.closest('.page'); return {b, W:p.offsetWidth, H:p.offsetHeight, l:pct(b,'left',p.offsetWidth), t:pct(b,'top',p.offsetHeight)}; })};
      e.preventDefault(); return;
    }
    set({blk, ed, ph});
    // 在空白處按下去 → 框選
    if(!blk && !ed && !ph && !punch){ drag = {type:'marq', x:e.clientX, y:e.clientY, moved:false, hits:[]}; e.preventDefault(); return; }
    if(blk && !ed && !punch){
      const W = pg.offsetWidth, H = pg.offsetHeight;
      drag = {type:'move', blk, x:e.clientX, y:e.clientY, l:pct(blk,'left',W), t:pct(blk,'top',H), W, H, moved:false, tapPhoto: ph && !ph.classList.contains('has-img') ? ph : null};
      e.preventDefault();
    } else if(ph && !blk){
      drag = {type:'tap', moved:false, x:e.clientX, y:e.clientY, tapPhoto: ph.classList.contains('has-img') ? null : ph};
    }
  });
  // 在空白處（頁面外）點一下 → 取消選取
  NB.$('#view').addEventListener('pointerdown',e=>{
    if(e.target.closest('.page') || e.target.closest('#sel')) return;
    set({});
  });
  pagesEl.addEventListener('focusin',e=>{
    const ed = e.target.closest && e.target.closest('.ed');
    if(ed && ed!==S.ed){ S.ed = ed; S.blk = ed.closest('.blk') || S.blk; layout(); NB.emit('select'); }
  });
  pagesEl.addEventListener('dblclick',e=>{
    const ph = e.target.closest('.photo'); if(ph && NB.S.editing) NB.intake.pickFor(ph);
  });

  /* ---------- 選取框上的把手 ---------- */
  box.addEventListener('pointerdown',e=>{
    const q = e.target.closest('[data-q]');
    if(q && S.blk){                                         // 選取框上的快捷按鈕：複製 / 刪除
      e.preventDefault(); e.stopPropagation();
      if(document.activeElement && document.activeElement.blur) document.activeElement.blur();
      q.dataset.q==='del' ? S.remove() : S.duplicate(); return;
    }
    const h = e.target.closest('[data-h]'); if(!h || !S.blk) return;
    if(document.activeElement && document.activeElement.isContentEditable) document.activeElement.blur();   // 讓 Del 鍵作用在元件而不是文字
    const b = S.blk, d = NB.blocks.defOf(b), pg = b.closest('.page');
    const rc = box.getBoundingClientRect(), cx = rc.left+rc.width/2, cy = rc.top+rc.height/2;
    const base = {type:h.dataset.h, blk:b, x:e.clientX, y:e.clientY, cx, cy, moved:false, W:pg.offsetWidth, H:pg.offsetHeight,
      r:parseFloat(b.dataset.r||0), s:parseFloat(b.dataset.s||1), w:b.offsetWidth, hEl:hOf(b), l:pct(b,'left',pg.offsetWidth), t:pct(b,'top',pg.offsetHeight)};
    base.h = base.hEl ? base.hEl.offsetHeight : 0;
    base.d0 = Math.hypot(e.clientX-cx, e.clientY-cy);
    drag = base; e.preventDefault(); e.stopPropagation();
  });

  /* ---------- 拖曳過程 ---------- */
  window.addEventListener('pointermove',e=>{
    if(!drag) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if(!drag.moved && Math.abs(dx)+Math.abs(dy)<4) return;
    drag.moved = true;
    const b = drag.blk, Z = Zm();

    if(drag.type==='marq'){
      const x1 = Math.min(drag.x,e.clientX), x2 = Math.max(drag.x,e.clientX), y1 = Math.min(drag.y,e.clientY), y2 = Math.max(drag.y,e.clientY);
      const br = book.getBoundingClientRect();
      marq.style.left = (x1-br.left)/Z+'px'; marq.style.top = (y1-br.top)/Z+'px';
      marq.style.width = (x2-x1)/Z+'px'; marq.style.height = (y2-y1)/Z+'px'; marq.hidden = false;
      drag.hits = NB.$$('#pages .blk').filter(k=>{ const r = k.getBoundingClientRect(); return r.right>x1 && r.left<x2 && r.bottom>y1 && r.top<y2; });
      NB.$$('.blk.is-multi').forEach(k=>k.classList.toggle('is-multi',drag.hits.includes(k)));
      drag.hits.forEach(k=>k.classList.add('is-multi'));
      return;
    }
    if(drag.type==='gmove'){
      drag.items.forEach(it=>{
        it.b.style.left = (it.l + dx/Z/it.W*100).toFixed(2)+'%'; it.b.style.top = (it.t + dy/Z/it.H*100).toFixed(2)+'%';
      });
      return;
    }

    if(drag.type==='move' || drag.type==='tag'){
      let l = drag.l + dx/Z/drag.W*100, t = drag.t + dy/Z/drag.H*100;
      if(!e.altKey){                                    // 吸附：頁面水平 / 垂直中心
        const cw = b.offsetWidth/drag.W*100, ch = b.offsetHeight/drag.H*100;
        if(Math.abs(l+cw/2-50)<1.2) l = 50-cw/2;
        if(Math.abs(t+ch/2-50)<1.2) t = 50-ch/2;
      }
      b.style.left = NB.clamp(l,-40,130).toFixed(2)+'%'; b.style.top = NB.clamp(t,-40,130).toFixed(2)+'%';
    }
    else if(drag.type==='rot'){
      let a = Math.atan2(e.clientY-drag.cy, e.clientX-drag.cx)*180/Math.PI + 90;
      if(a>180) a-=360;
      if(e.shiftKey) a = Math.round(a/15)*15; else if(Math.abs(a)<4) a = 0;
      b.dataset.r = a.toFixed(1); NB.blocks.applyTf(b);
    }
    else if(drag.type==='e' || drag.type==='se'){
      const d = NB.blocks.defOf(b), c = Math.cos(rad(drag.r)), sn = Math.sin(rad(drag.r));
      if(drag.type==='se' && d.resize==='s'){
        const dist = Math.hypot(e.clientX-drag.cx, e.clientY-drag.cy);
        b.dataset.s = NB.clamp(drag.s*dist/drag.d0,.3,3.5).toFixed(2); NB.blocks.applyTf(b);
      } else {
        const lx = (dx*c + dy*sn)/Z/drag.s, ly = (-dx*sn + dy*c)/Z/drag.s;   // 沿方塊自己座標軸的位移
        const w = Math.max(14*NB.mm, drag.w+lx);
        b.style.width = (w/NB.mm).toFixed(1)+'mm';
        let dH = 0;
        if(drag.type==='se' && d.resize==='wh' && drag.hEl){
          const h = Math.max(8*NB.mm, drag.h+ly); drag.hEl.style.height = (h/NB.mm).toFixed(1)+'mm'; dH = h-drag.h;
        }
        // 旋轉後以左上角為錨點：補償中心點位移，避免畫面漂移
        const dW = w-drag.w, sx = (dW/2)*(c-1) - (dH/2)*sn, sy = (dW/2)*sn + (dH/2)*(c-1);
        b.style.left = (drag.l + sx/drag.W*100).toFixed(2)+'%'; b.style.top = (drag.t + sy/drag.H*100).toFixed(2)+'%';
      }
    }
    layout(); NB.inspector && NB.inspector.sync();
  });
  window.addEventListener('pointerup',()=>{
    if(!drag) return; const d = drag; drag = null;
    if(d.type==='marq'){
      marq.hidden = true;
      d.hits.length>1 ? set({multi:d.hits}) : d.hits.length===1 ? set({blk:d.hits[0]}) : set({});
      if(d.hits.length>1) NB.toast('已框選 '+d.hits.length+' 個元件：Del 刪除，拖曳可整組移動');
      return;
    }
    if(d.type==='gmove'){ if(d.moved) d.items.forEach(i=>NB.doc.commit(i.b)); return; }
    if(d.moved){ if(d.blk) NB.doc.commit(d.blk); }
    else if(d.tapPhoto){ NB.intake.pickFor(d.tapPhoto); }     // 點一下空的照片框 → 直接選檔
  });

  /* ---------- 元件操作（檢查面板與鍵盤共用） ---------- */
  S.remove = ()=>{
    const list = S.targets(); if(!list.length) return;
    const pgs = new Set(list.map(b=>b.closest('.page')));
    list.forEach(b=>b.remove()); set({}); pgs.forEach(p=>NB.doc.commit(p));
    NB.toast('已刪除 '+list.length+' 個元件（Ctrl+Z 可復原）');
  };
  S.duplicate = ()=>{
    const list = S.targets(); if(!list.length) return; const clones = [];
    list.forEach(b=>{
      const pg = b.closest('.page'), c = b.cloneNode(true);
      NB.$$('[contenteditable]',c).forEach(x=>x.removeAttribute('contenteditable'));
      c.classList.remove('is-multi');
      c.style.left = (parseFloat(b.style.left)+3)+'%'; c.style.top = (parseFloat(b.style.top)+2.5)+'%';
      if(!c.classList.contains('layer-bottom')) c.style.zIndex = NB.doc.maxZ(pg)+1;
      b.after(c); NB.doc.prepare(c); clones.push(c); NB.doc.commit(pg);
    });
    clones.length>1 ? set({multi:clones}) : set({blk:clones[0]});
  };
  S.layerAll = dir=>{
    S.targets().forEach(b=>{ const pg = b.closest('.page'); b.classList.remove('layer-bottom');
      if(dir==='front') b.style.zIndex = NB.doc.maxZ(pg)+1; else { b.classList.add('layer-bottom'); b.style.zIndex=''; } NB.doc.commit(pg); });
  };
  S.selectAll = ()=>{
    const pg = NB.stage.cur(); if(!pg) return;
    const list = NB.$$('.blk',pg); list.length>1 ? set({multi:list}) : set(list.length?{blk:list[0]}:{});
    NB.toast('已選取本頁 '+list.length+' 個元件');
  };
  S.layer = dir=>{
    const b = S.blk; if(!b) return; const pg = b.closest('.page'); b.classList.remove('layer-bottom');
    if(dir==='front') b.style.zIndex = NB.doc.maxZ(pg)+1; else { b.classList.add('layer-bottom'); b.style.zIndex=''; }
    layout(); NB.doc.commit(pg); NB.emit('select');
  };
  S.center = axis=>{
    const b = S.blk; if(!b) return; const pg = b.closest('.page');
    if(axis==='h') b.style.left = (50 - b.offsetWidth/pg.offsetWidth*50).toFixed(2)+'%';
    else b.style.top = (50 - b.offsetHeight/pg.offsetHeight*50).toFixed(2)+'%';
    layout(); NB.doc.commit(pg);
  };

  /* ---------- 鍵盤 ---------- */
  document.addEventListener('keydown',e=>{
    const a = document.activeElement, typing = a && (a.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName));
    const mod = e.ctrlKey || e.metaKey;
    if(e.key==='Escape'){
      // 正在文字框裡打字：Esc 只退出打字、保留元件選取（接著按 Del 就能刪元件）；再按一次才取消選取
      if(a && a.isContentEditable && S.blk){ a.blur(); S.ed = null; NB.emit('select'); return; }
      if(a && a.blur) a.blur(); set({}); return;
    }
    if(mod && !typing && e.key.toLowerCase()==='z'){ e.preventDefault(); e.shiftKey ? NB.doc.redo() : NB.doc.undo(); return; }
    if(mod && !typing && e.key.toLowerCase()==='y'){ e.preventDefault(); NB.doc.redo(); return; }
    if(typing) return;
    if(mod && e.key.toLowerCase()==='a'){ e.preventDefault(); S.selectAll(); return; }
    const list = S.targets(); if(!list.length) return;
    if(e.key==='Delete' || e.key==='Backspace'){ e.preventDefault(); S.remove(); }
    else if(mod && e.key.toLowerCase()==='d'){ e.preventDefault(); S.duplicate(); }
    else if(e.key.startsWith('Arrow')){
      e.preventDefault(); const st = e.shiftKey ? 2 : .35;
      list.forEach(b=>{
        const l = parseFloat(b.style.left), t = parseFloat(b.style.top);
        if(e.key==='ArrowLeft')  b.style.left = (l-st).toFixed(2)+'%';
        if(e.key==='ArrowRight') b.style.left = (l+st).toFixed(2)+'%';
        if(e.key==='ArrowUp')    b.style.top  = (t-st).toFixed(2)+'%';
        if(e.key==='ArrowDown')  b.style.top  = (t+st).toFixed(2)+'%';
        NB.doc.commit(b);
      });
      layout();
    }
  });
})();
