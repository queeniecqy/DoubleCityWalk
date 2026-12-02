/* 畫布：縮放、對頁檢視、目前頁追蹤 */
(function(){
  const view = NB.$('#view'), sizer = NB.$('#sizer'), book = NB.$('#book');
  let Z = 1, curPg = null;

  function size(){
    sizer.style.width  = book.offsetWidth*Z+'px';
    sizer.style.height = book.offsetHeight*Z+'px';
    book.style.transform = 'scale('+Z+')';
    book.style.setProperty('--inv',1/Z);
    NB.$('#zoomval').textContent = Math.round(Z*100)+'%';
    NB.emit('zoomed');
  }
  new ResizeObserver(size).observe(book);

  NB.stage = {
    cur: ()=>curPg,
    zoom(z){ Z = NB.clamp(z,.25,2.5); NB.S.zoom = Z; size(); },
    fit(){ NB.stage.zoom((view.clientWidth-24)/book.offsetWidth); },
    setCur(pg,force){
      if(!pg || (pg===curPg && !force)) return;
      curPg = pg;
      NB.$$('.page.is-cur').forEach(p=>p.classList.remove('is-cur')); pg.classList.add('is-cur');
      NB.emit('cur',pg);
    },
    goto(pg,smooth=true){
      const top = pg.offsetTop*Z - Math.max(20,(view.clientHeight-pg.offsetHeight*Z)/2);
      view.scrollTo({top, behavior: smooth?'smooth':'auto'});
    },
    spread(on){ book.classList.toggle('spread',on); NB.S.spread = on; },
    /* 目前頁 = 中心離視窗中線最近的那一頁（只在使用者捲動時更新） */
    observe(){ NB.stage.track(); },
    track(){
      const mid = view.scrollTop + view.clientHeight/2;
      let best = null, bd = Infinity;
      NB.doc.pages().forEach(p=>{ const d = Math.abs((p.offsetTop+p.offsetHeight/2)*Z - mid); if(d<bd){ bd = d; best = p; } });
      if(best) NB.stage.setCur(best);
    },
  };
  let raf = 0;
  view.addEventListener('scroll',()=>{ if(raf) return; raf = requestAnimationFrame(()=>{ raf = 0; NB.stage.track(); }); });

  view.addEventListener('wheel',e=>{
    if(!e.ctrlKey) return; e.preventDefault();
    NB.stage.zoom(Z*(e.deltaY<0?1.08:1/1.08));
  },{passive:false});
  NB.on('rebuilt',()=>NB.stage.observe());
})();
