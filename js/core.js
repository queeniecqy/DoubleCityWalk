/* 核心：全域命名空間 NB、事件匯流排、小工具 */
(function(){
  const NB = window.NB = {
    pages:  { defs:[], types:[], register(d){ this.defs.push(d); }, addType(t){ this.types.push(t); } },
    blocks: { defs:{}, tpl:{} },
    S: { zoom:1, editing:true, spread:false },   // 全域狀態
  };

  const L = {};
  NB.on   = (e,f)=>{ (L[e]||(L[e]=[])).push(f); };
  NB.emit = (e,...a)=>{ (L[e]||[]).forEach(f=>f(...a)); };

  NB.$  = (s,r=document)=>r.querySelector(s);
  NB.$$ = (s,r=document)=>[...r.querySelectorAll(s)];
  NB.uid = (p='x')=>p+Math.random().toString(36).slice(2,9);
  NB.clamp = (v,a,b)=>Math.min(b,Math.max(a,v));
  NB.mm = 96/25.4;                                  // 1mm = 3.7795px
  NB.html = s=>{ const t=document.createElement('template'); t.innerHTML=s.trim(); return t.content.firstElementChild; };
  NB.esc = s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  let tt; NB.toast = (msg,ms=2200)=>{ const t=NB.$('#toast'); t.textContent=msg; t.classList.add('on'); clearTimeout(tt); tt=setTimeout(()=>t.classList.remove('on'),ms); };
  let st; NB.status = (msg,warn)=>{ const s=NB.$('#status'); s.textContent=msg; s.classList.toggle('warn',!!warn); clearTimeout(st); if(!warn) st=setTimeout(()=>s.textContent='',4000); };
})();
