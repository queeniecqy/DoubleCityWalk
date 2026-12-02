/* 啟動與頂列按鈕接線 */
(async function(){
  const D = NB.doc, $ = NB.$;

  await NB.assets.init();
  let saved = await NB.store.load(), upgraded = false;
  if(saved && (saved.v||1) < NB.CONTENT_VER){ await NB.store.keepOld(saved); saved = null; upgraded = true; }   // 舊版存檔另存一份，改載新版內容
  D.build(saved ? saved.pages : (NB.pages.snapshot || NB.pages.defs.map(d=>({pid:d.pid, html:d.html}))));
  D.setEditing(true);
  const first = D.pages()[1] || D.pages()[0];
  NB.stage.setCur(first,true);
  NB.stage.zoom(Math.min(1, ($('#view').clientWidth-24)/$('#book').offsetWidth));
  // 等字體載入後再量版面，把所有內容轉成元件（舊存檔也會自動轉換）
  await Promise.race([document.fonts.ready, new Promise(r=>setTimeout(r,2500))]);
  const converted = D.freezeAll();
  NB.emit('structure');
  D.pushHistory(D.serialize());
  if(!saved || converted) D.flush();
  setTimeout(()=>NB.stage.goto(first,false),0);
  if(upgraded) setTimeout(()=>NB.toast('已換成「台北來信」新版內容。舊版內容留著，可從右上「備份」選單取回'),600);

  /* 頂列 */
  const bUndo = $('#bUndo'), bRedo = $('#bRedo'), bPrev = $('#bPreview');
  const hist = ()=>{ bUndo.disabled = !D.canUndo(); bRedo.disabled = !D.canRedo(); };
  NB.on('history',hist); NB.on('rebuilt',hist); hist();
  bUndo.onclick = ()=>D.undo(); bRedo.onclick = ()=>D.redo();

  bPrev.onclick = ()=>{ D.setEditing(!NB.S.editing); };
  NB.on('mode',v=>{ bPrev.textContent = v ? '👁 預覽' : '✎ 回到編輯'; bPrev.classList.toggle('on',!v); });

  $('#bZoomIn').onclick  = ()=>NB.stage.zoom(NB.S.zoom+.1);
  $('#bZoomOut').onclick = ()=>NB.stage.zoom(NB.S.zoom-.1);
  $('#bFit').onclick     = ()=>NB.stage.fit();
  $('#bSpread').onclick  = e=>{ NB.stage.spread(!NB.S.spread); e.currentTarget.classList.toggle('on',NB.S.spread); setTimeout(()=>{ NB.stage.fit(); NB.stage.goto(NB.stage.cur(),false); },30); };
  $('#bPDF').onclick     = ()=>NB.exportPDF.open();

  const more = $('#menuMore');
  $('#bMore').onclick = e=>{ e.stopPropagation(); more.hidden = !more.hidden; };
  document.addEventListener('click',e=>{ if(!more.contains(e.target)) more.hidden = true; });
  more.addEventListener('click',e=>{
    const b = e.target.closest('[data-a]'); if(!b) return; more.hidden = true;
    ({backup:NB.backup.backup, restore:NB.backup.pickBackup, old:NB.backup.restoreOld, reset:NB.backup.reset})[b.dataset.a]();
  });

  // 離開前確保已存檔
  window.addEventListener('beforeunload',()=>{ D.flush(); });
  window.NB_ready = true;
})();
