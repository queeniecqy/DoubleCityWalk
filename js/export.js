/* 匯出：PDF（瀏覽器列印引擎，向量文字、字體完整）、備份 / 還原專案、重置 */
(function(){
  const D = NB.doc;
  const dlg = NB.$('#dlgPdf');

  /* ---------- PDF ---------- */
  function preparePrint(scope){
    const pgs = D.pages();
    const keep = scope==='inner' ? pgs.filter(p=>D.kind(p)==='inner') : scope==='cur' ? [NB.stage.cur()] : pgs;
    pgs.forEach(p=>{ p.classList.toggle('print-skip',!keep.includes(p)); p.classList.remove('print-last'); });
    keep[keep.length-1].classList.add('print-last');
  }
  function cleanupPrint(){ D.pages().forEach(p=>p.classList.remove('print-skip','print-last')); }
  let prepared = false;
  window.addEventListener('beforeprint',()=>{ if(!prepared) preparePrint('all'); });   // 直接按 Ctrl+P 也能正確分頁
  window.addEventListener('afterprint',()=>{ prepared = false; cleanupPrint(); });

  NB.exportPDF = {
    open(){ NB.$('input[name=scope][value=cur]').parentNode.lastChild.textContent = ' 只匯出目前這一頁（'+(NB.stage.cur()?.dataset.label||'')+'）'; dlg.showModal(); },
    async run(){
      const scope = NB.$('input[name=scope]:checked').value;
      dlg.close(); NB.sel.clear(); NB.$$('.ed:focus').forEach(e=>e.blur());
      preparePrint(scope); prepared = true;
      await document.fonts.ready;
      await Promise.all(NB.$$('#pages img[src]').map(i=>i.decode ? i.decode().catch(()=>{}) : 0));
      setTimeout(()=>window.print(),80);
    },
  };
  NB.$('#pdfGo').onclick = ()=>NB.exportPDF.run();
  NB.$('#pdfCancel').onclick = ()=>dlg.close();

  /* ---------- 備份 / 還原 ---------- */
  async function backup(){
    NB.status('打包中…');
    await D.flush();
    const pages = D.serialize(), used = new Set(), assets = {};
    pages.forEach(p=>[...p.html.matchAll(/data-asset="([^"]+)"/g)].forEach(m=>used.add(m[1])));
    for(const id of used){ const u = await NB.assets.toDataURL(id); if(u) assets[id] = u; }
    const blob = new Blob([JSON.stringify({app:'nanbei-notes',v:1,pages,assets})],{type:'application/json'});
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = '南北札記_備份_'+new Date().toISOString().slice(0,10)+'.json'; a.click();
    NB.toast('✓ 已下載備份檔（含所有圖片）');
  }
  async function restore(file){
    try{
      const data = JSON.parse(await file.text());
      if(data.app!=='nanbei-notes' || !Array.isArray(data.pages)) throw new Error('格式不符');
      if(!confirm('載入備份會取代目前的內容，確定嗎？')) return;
      for(const [id,u] of Object.entries(data.assets||{})) await NB.assets.importDataURL(id,u);
      D.build(data.pages); D.freezeAll(); await D.flush(); NB.emit('structure');
      NB.stage.setCur(D.pages()[1]||D.pages()[0],true); NB.toast('✓ 已載入備份');
    }catch(e){ alert('這個檔案無法載入：'+e.message); }
  }
  function pickBackup(){ const i = document.createElement('input'); i.type='file'; i.accept='.json,application/json'; i.onchange=()=>i.files[0] && restore(i.files[0]); i.click(); }
  async function restoreOld(){
    const old = await NB.store.loadOld();
    if(!old){ NB.toast('沒有找到舊版內容'); return; }
    if(!confirm('用「換版前」的舊內容取代目前內容？\n（目前的內容會被覆蓋，建議先按「下載備份檔」）')) return;
    D.build(old.pages); D.freezeAll(); await D.flush(); NB.emit('structure');
    NB.stage.setCur(D.pages()[1]||D.pages()[0],true); NB.toast('✓ 已取回舊版內容');
  }
  async function reset(){
    if(!confirm('清除所有修改與圖片，回到最初的版本？\n（建議先按「備份」留一份）')) return;
    await NB.store.wipe(); location.reload();
  }
  NB.backup = {backup, pickBackup, restoreOld, reset};
})();
