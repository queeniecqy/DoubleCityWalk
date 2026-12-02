/* 左側欄：頁面清單（縮圖、拖曳排序）／ 元件庫 ／ 圖片槽 */
(function(){
  const D = NB.doc, paneP = NB.$('#paneP'), paneB = NB.$('#paneB'), paneI = NB.$('#paneI');
  let dragPid = null;

  /* ---------- 分頁籤 ---------- */
  NB.$$('.tabs button').forEach(b=>b.onclick=()=>{
    NB.$$('.tabs button').forEach(x=>x.classList.toggle('on',x===b));
    NB.$$('.tabpane').forEach(p=>p.classList.toggle('on',p.id===b.dataset.pane));
    if(b.dataset.pane==='paneI') renderSlots();
  });

  /* ---------- 頁面清單 ---------- */
  function thumbOf(pg){
    const c = pg.cloneNode(true);
    NB.$$('[contenteditable]',c).forEach(e=>e.removeAttribute('contenteditable'));
    c.classList.remove('is-cur'); c.removeAttribute('data-pid');
    NB.assets.hydrate(c); return c;
  }
  function renderPages(){
    const cur = NB.stage.cur(); paneP.innerHTML = '';
    D.pages().forEach(pg=>{
      const k = D.kind(pg), it = document.createElement('div');
      it.className = 'pitem'+(pg===cur?' cur':'')+(k!=='inner'?' locked':'');
      it.dataset.pid = pg.dataset.pid; it.draggable = k==='inner';
      it.innerHTML = `<div class="thumb"></div><div class="pmeta"><b>${pg.dataset.label}</b><span>${NB.esc(D.nameOf(pg))}</span></div>`
        + (k==='inner' ? `<div class="pact"><button data-a="dup" title="複製此頁">複製</button><button data-a="del" title="刪除此頁">刪除</button></div>` : '');
      it.querySelector('.thumb').appendChild(thumbOf(pg));
      paneP.appendChild(it);
    });
    if(NB.$('.tabs button.on').dataset.pane==='paneI') renderSlots();
  }
  function refreshThumb(pg){
    const it = paneP.querySelector(`.pitem[data-pid="${pg.dataset.pid}"]`); if(!it) return;
    const th = it.querySelector('.thumb'); th.innerHTML = ''; th.appendChild(thumbOf(pg));
    it.querySelector('.pmeta span').textContent = D.nameOf(pg);
  }
  function refreshMeta(){
    D.pages().forEach(pg=>{ const it = paneP.querySelector(`.pitem[data-pid="${pg.dataset.pid}"]`); if(!it) return;
      it.querySelector('.pmeta b').textContent = pg.dataset.label; it.querySelector('.pmeta span').textContent = D.nameOf(pg); });
  }

  paneP.addEventListener('click',e=>{
    const it = e.target.closest('.pitem'); if(!it) return;
    const pg = D.byPid(it.dataset.pid); if(!pg) return;
    const a = e.target.closest('[data-a]');
    if(a){ a.dataset.a==='dup' ? D.duplicatePage(pg) : D.removePage(pg); return; }
    NB.sel.clear(); NB.stage.setCur(pg,true); NB.stage.goto(pg);
  });

  // 拖曳排序（封面固定第一、封底固定最後）
  const mark = ()=>NB.$$('.pitem.drop-before,.pitem.drop-after',paneP).forEach(i=>i.classList.remove('drop-before','drop-after'));
  paneP.addEventListener('dragstart',e=>{
    const it = e.target.closest('.pitem'); if(!it || !it.draggable){ e.preventDefault(); return; }
    dragPid = it.dataset.pid; e.dataTransfer.setData('text/plain','nb-page:'+dragPid); e.dataTransfer.effectAllowed = 'move';
  });
  paneP.addEventListener('dragover',e=>{
    if(!dragPid) return; const it = e.target.closest('.pitem'); if(!it) return;
    e.preventDefault(); mark();
    const r = it.getBoundingClientRect(), after = e.clientY > r.top+r.height/2;
    const idx = D.pages().indexOf(D.byPid(it.dataset.pid));
    if(idx===0 && !after) return;                                    // 不能放到封面前
    if(it.classList.contains('locked') && D.kind(D.byPid(it.dataset.pid))==='back' && after) return;
    it.classList.add(after?'drop-after':'drop-before');
  });
  paneP.addEventListener('drop',e=>{
    if(!dragPid) return; const it = e.target.closest('.pitem'); if(!it) return; e.preventDefault();
    const r = it.getBoundingClientRect(), after = e.clientY > r.top+r.height/2;
    const idx = D.pages().indexOf(D.byPid(it.dataset.pid)) + (after?1:0);
    D.movePage(dragPid, idx); mark(); dragPid = null;
  });
  paneP.addEventListener('dragend',()=>{ mark(); dragPid = null; });

  /* ---------- 新增頁面選單 ---------- */
  const menu = NB.$('#menuAdd'), bAdd = NB.$('#bAddPage');
  menu.innerHTML = NB.pages.types.map(t=>`<button data-t="${t.key}">${t.name}<small>${t.desc||''}</small></button>`).join('');
  bAdd.onclick = e=>{ e.stopPropagation(); menu.hidden = !menu.hidden; };
  menu.addEventListener('click',e=>{ const b = e.target.closest('[data-t]'); if(!b) return; menu.hidden = true; D.addPage(b.dataset.t); });
  document.addEventListener('click',e=>{ if(!menu.contains(e.target)) menu.hidden = true; });

  /* ---------- 元件庫 ---------- */
  paneB.innerHTML = '<div class="hint">點一下加到目前頁面，或<b>直接拖到頁面上</b>想放的位置。</div>' +
    NB.blocks.groups.map(g=>`<div class="grp">${g}</div><div class="grid">`+
      Object.values(NB.blocks.defs).filter(d=>d.group===g).map(d=>`<button class="pal" draggable="true" data-key="${d.key}"><i>${d.icon}</i>${d.label}</button>`).join('')+`</div>`).join('');
  paneB.addEventListener('click',e=>{ const b = e.target.closest('.pal'); if(b){ const el = D.addBlock(b.dataset.key); if(el) NB.toast('已加到 '+NB.stage.cur().dataset.label+'・拖曳即可移動'); } });
  paneB.addEventListener('dragstart',e=>{ const b = e.target.closest('.pal'); if(!b) return; e.dataTransfer.setData('text/plain','nb-blk:'+b.dataset.key); e.dataTransfer.effectAllowed = 'copy'; });

  /* ---------- 圖片槽：全書所有照片框一覽，點了跳過去、拖檔案進來直接填 ---------- */
  function renderSlots(){
    const rows = [];
    D.pages().forEach(pg=>NB.$$('.photo',pg).forEach((ph,i)=>rows.push({pg,ph})));
    const empty = rows.filter(r=>!r.ph.classList.contains('has-img')).length;
    paneI.innerHTML = `<div class="hint">全書共 ${rows.length} 個照片框，<b>${empty}</b> 個還沒放圖。點一下跳過去；把圖片拖到這裡的格子也能直接填入。</div>` +
      rows.map((r,i)=>{
        const url = NB.assets.src(r.ph), hint = (r.ph.dataset.hint||'').replace(/<br>.*/,'') || (r.ph.closest('.polaroid')?'拍立得':'照片');
        return `<div class="slot" data-i="${i}"><div class="sm" style="${url?`background-image:url(${url})`:''}">${url?'':'＋'}</div><div class="t">${r.pg.dataset.label}・${NB.esc(hint)}<small>${url?'已放入':'空白，點擊跳到此處'}</small></div></div>`;
      }).join('');
    paneI._rows = rows;
  }
  paneI.addEventListener('click',e=>{
    const s = e.target.closest('.slot'); if(!s) return; const r = paneI._rows[+s.dataset.i];
    NB.stage.setCur(r.pg,true); NB.stage.goto(r.pg); NB.sel.selectPhoto(r.ph);
  });
  paneI.addEventListener('dragover',e=>{ const s = e.target.closest('.slot'); if(s && [...e.dataTransfer.types].includes('Files')){ e.preventDefault(); s.classList.add('drop'); } });
  paneI.addEventListener('dragleave',e=>{ const s = e.target.closest('.slot'); if(s) s.classList.remove('drop'); });
  paneI.addEventListener('drop',async e=>{
    const s = e.target.closest('.slot'); if(!s) return; e.preventDefault(); s.classList.remove('drop');
    const f = e.dataTransfer.files[0], r = paneI._rows[+s.dataset.i]; if(f && r){ await NB.intake.fill(r.ph,f); renderSlots(); }
  });

  /* ---------- 事件接線 ---------- */
  NB.on('rebuilt',renderPages);
  NB.on('structure',renderPages);
  NB.on('renumbered',refreshMeta);
  NB.on('changed',list=>{ list.forEach(pg=>pg.isConnected && refreshThumb(pg)); if(NB.$('.tabs button.on').dataset.pane==='paneI') renderSlots(); });
  NB.on('cur',pg=>{ NB.$$('.pitem',paneP).forEach(i=>i.classList.toggle('cur',i.dataset.pid===pg.dataset.pid));
    const it = paneP.querySelector('.pitem.cur'); if(it) it.scrollIntoView({block:'nearest'}); });
})();
