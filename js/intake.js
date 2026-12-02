/* 素材進場：選檔、拖入圖片、貼上圖片、從元件庫拖元件到頁面 */
(function(){
  const pagesEl = NB.$('#pages');
  const hasFiles = e=>[...(e.dataTransfer?.types||[])].includes('Files');
  const posIn = (pg,e)=>{ const r = pg.getBoundingClientRect(); return {left:(e.clientX-r.left)/r.width*100, top:(e.clientY-r.top)/r.height*100}; };

  async function fill(photo,file){
    if(await NB.assets.setFile(photo,file)){ NB.doc.commit(photo); NB.sel.selectPhoto(photo); }
  }

  NB.intake = {
    async pickFor(photo){ const f = await NB.assets.pick(); if(f) fill(photo,f); },
    fill,
  };

  /* 拖進來的圖片：落在照片框 → 填入；落在頁面空白處 → 自動建立相片框 */
  let hot = null;
  const unhot = ()=>{ if(hot){ hot.classList.remove('drop'); hot = null; } };
  pagesEl.addEventListener('dragover',e=>{
    if(hasFiles(e)){
      e.preventDefault(); const ph = e.target.closest('.photo');
      if(ph!==hot){ unhot(); if(ph){ ph.classList.add('drop'); hot = ph; } }
    } else if([...(e.dataTransfer?.types||[])].includes('text/plain')){ e.preventDefault(); }
  });
  pagesEl.addEventListener('dragleave',e=>{ if(!pagesEl.contains(e.relatedTarget)) unhot(); });
  pagesEl.addEventListener('drop',async e=>{
    unhot();
    const pg = e.target.closest('.page'); if(!pg) return;
    const txt = e.dataTransfer.getData('text/plain') || '';
    if(txt.startsWith('nb-blk:')){                                // 從元件庫拖來
      e.preventDefault(); NB.doc.addBlock(txt.slice(7), pg, {...posIn(pg,e), center:true}); return;
    }
    if(!hasFiles(e)) return;
    e.preventDefault();
    const files = [...e.dataTransfer.files].filter(f=>/^image\//.test(f.type)); if(!files.length) return;
    const ph = e.target.closest('.photo');
    if(ph){ fill(ph,files[0]); return; }
    let p = posIn(pg,e);
    for(const f of files){                                         // 多張圖 → 依序建立相片框
      const b = NB.doc.addBlock('photo', pg, {...p, center:true});
      await fill(b.querySelector('.photo'), f); p = {left:p.left+4, top:p.top+4};
    }
  });

  /* Ctrl+V 貼上圖片：有選中照片框就填進去，否則在目前頁建立相片框 */
  document.addEventListener('paste',async e=>{
    const item = [...(e.clipboardData?.items||[])].find(i=>i.kind==='file' && /^image\//.test(i.type)); if(!item) return;
    e.preventDefault(); const f = item.getAsFile();
    if(NB.sel.ph) return fill(NB.sel.ph,f);
    const b = NB.doc.addBlock('photo'); if(b) fill(b.querySelector('.photo'),f);
  });
})();
