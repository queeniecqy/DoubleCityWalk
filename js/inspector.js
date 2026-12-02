/* 右側檢查面板：依選到的東西，顯示 文字 / 圖片 / 元件 / 頁面 四組控制 */
(function(){
  const root = NB.$('#insp'), S = NB.sel;
  const TEXT_BLOCKS = ['title','kai','hei','sec','head','note','lines'];
  const COLORS = [['#262421','墨黑'],['#14583e','墨綠'],['#1f7a57','綠'],['#b8322a','朱紅'],['#7d766b','灰'],['#8a5a2b','棕'],['#ffffff','白']];

  /* ---------- 小零件 ---------- */
  const row = (label,c)=>`<div class="f"><label>${label}</label><div class="c">${c}</div></div>`;
  const seg = (k,opts,cur)=>`<div class="seg">${opts.map(([v,t])=>`<button data-k="${k}" data-v="${v}" class="${v===cur?'on':''}">${t}</button>`).join('')}</div>`;
  const rng = (k,min,max,step,val,unit)=>`<input type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${val}"><output data-o="${k}" data-u="${unit||''}">${val}${unit||''}</output>`;
  const sect = (title,body,extra='')=>`<div class="sect"><h4>${title}${extra?`<em>${extra}</em>`:''}</h4>${body}</div>`;
  const hex = rgb=>{ const m = rgb.match(/\d+/g); return m ? '#'+m.slice(0,3).map(n=>(+n).toString(16).padStart(2,'0')).join('') : '#262421'; };
  const mmOf = px=>Math.round(px/NB.mm);

  /* ---------- 文字 ---------- */
  function textSect(el){
    const cs = getComputedStyle(el), pt = Math.round(parseFloat(cs.fontSize)*.75*2)/2;
    const f = el.dataset.f || '', col = hex(cs.color), bold = parseInt(cs.fontWeight)>=600, ital = cs.fontStyle==='italic';
    const al = ['center','right'].includes(cs.textAlign) ? cs.textAlign : 'left';
    const lhPx = parseFloat(cs.lineHeight), lh = isNaN(lhPx) ? 1.6 : Math.round(lhPx/parseFloat(cs.fontSize)*20)/20;
    const ls = Math.round(parseFloat(cs.letterSpacing||0)/parseFloat(cs.fontSize)*100)/100 || 0;
    const sample = (el.textContent.trim()||'（空）').slice(0,10);
    return sect('文字', `
      ${row('字體', seg('font',[['kai','楷體'],['wenkai','文楷'],['hei','黑體'],['','預設']], f))}
      ${row('字級', `<div class="stepper"><button data-k="fs" data-v="-0.5">－</button><span data-o="fs">${pt} pt</span><button data-k="fs" data-v="0.5">＋</button></div>
         <button class="btn sm" data-k="fs" data-v="-2">小</button><button class="btn sm" data-k="fs" data-v="2">大</button>`)}
      ${row('顏色', `<div class="swatches">${COLORS.map(([c,n])=>`<button class="sw ${c===col?'on':''}" title="${n}" style="background:${c}" data-k="color" data-v="${c}"></button>`).join('')}<input type="color" value="${col}" data-k="color" title="自訂顏色"></div>`)}
      ${row('樣式', `<div class="seg"><button data-k="bold" class="${bold?'on':''}"><b>粗</b></button><button data-k="ital" class="${ital?'on':''}"><i>斜</i></button></div>${seg('align',[['left','靠左'],['center','置中'],['right','靠右']],al)}`)}
      ${row('行高', rng('lh',1,3,.05,lh))}
      ${row('字距', rng('ls',0,.6,.02,ls,'em'))}
      <button class="btn sm" data-k="tclear">清除這段文字的格式</button>`, '「'+NB.esc(sample)+'」');
  }

  /* ---------- 圖片 ---------- */
  function photoSect(ph){
    const has = ph.classList.contains('has-img'), fit = ph.dataset.fit==='contain' ? 'contain':'cover';
    return sect('圖片', `
      <button class="btn primary bigbtn" data-k="pick">${has?'🖼 更換圖片…':'🖼 選擇圖片…'}</button>
      <div class="hint" style="margin:8px 0 10px">也可以把圖片檔<b>直接拖到框裡</b>，或 <kbd>Ctrl</kbd>+<kbd>V</kbd> 貼上截圖。</div>
      ${has?`
      ${row('顯示', seg('fit',[['cover','填滿裁切'],['contain','完整顯示']],fit))}
      ${row('縮放', rng('zoom',100,300,5,+ph.dataset.z||100,'%'))}
      ${row('水平', rng('ox',0,100,1,+ph.dataset.ox||50,'%'))}
      ${row('垂直', rng('oy',0,100,1,+ph.dataset.oy||50,'%'))}`:''}
      ${row('框高', rng('fh',15,110,1,mmOf(ph.offsetHeight),'mm'))}
      <div class="row2">
        <button class="btn sm ${ph.hasAttribute('data-sepia')?'on':''}" data-k="sepia">老照片濾鏡</button>
        ${has?'<button class="btn sm danger" data-k="pclear">移除圖片</button>':''}
      </div>`);
  }

  /* ---------- 元件 ---------- */
  function blockSect(b){
    const d = NB.blocks.defOf(b), r = Math.round(parseFloat(b.dataset.r||0)), s = Math.round(parseFloat(b.dataset.s||1)*100);
    let size = '';
    if(d.resize==='s') size = row('大小', rng('scl',30,300,5,s,'%'));
    else { size = row('寬度', rng('wid',14,160,1,mmOf(b.offsetWidth),'mm')); if(d.resize==='wh'){ const he = d.hSel ? b.querySelector(d.hSel) : b; size += row('高度', rng('hei',8,200,1,mmOf(he.offsetHeight),'mm')); } }
    const variant = d.variants ? row('外觀', seg('variant',[['plain','純文字'],['quote','引言'],['box','外框'],['note','便箋'],['letter','信紙']], b.dataset.v||'plain')) : '';
    return sect('元件', `
      ${variant}
      ${row('旋轉', rng('rot',-180,180,1,r,'°'))}
      ${size}
      ${row('層級', `<div class="row2" style="flex:1"><button class="btn sm" data-k="front">置頂</button><button class="btn sm" data-k="back">置底</button></div>`)}
      ${row('對齊', `<div class="row2" style="flex:1"><button class="btn sm" data-k="ctrh">水平置中</button><button class="btn sm" data-k="ctrv">垂直置中</button></div>`)}
      <div class="row2"><button class="btn sm" data-k="dup">複製 <kbd>Ctrl D</kbd></button><button class="btn sm danger" data-k="del">刪除 <kbd>Del</kbd></button></div>`, d.label);
  }

  /* ---------- 頁面 ---------- */
  function pageSect(pg){
    if(!pg) return '';
    const inner = NB.doc.kind(pg)==='inner', bg = pg.dataset.bg || 'paper';
    return sect('本頁', `
      <div class="hint" style="margin-bottom:8px">${pg.dataset.label} ・ 頁碼${inner?'會依順序自動編排':'不編號'}</div>
      ${inner?`
      ${row('名稱', `<input type="text" data-k="pname" value="${NB.esc(NB.doc.nameOf(pg))}" placeholder="頁面名稱（只顯示在左側）">`)}
      ${row('底紋', seg('bg',[['paper','舊紙'],['plain','白紙'],['grid','方格'],['ruled','橫線'],['dots','點點']],bg))}
      ${row('頁碼', seg('pno',[['on','顯示'],['off','隱藏']], pg.dataset.pno==='off'?'off':'on'))}
      <div class="row2"><button class="btn sm" data-k="pdup">複製此頁</button><button class="btn sm danger" data-k="pdel">刪除此頁</button></div>`:''}`);
  }

  /* ---------- 繪製 ---------- */
  function render(){
    const pg = NB.stage.cur(), b = S.blk;
    const textEl = S.ed || (b && TEXT_BLOCKS.includes(b.dataset.type) ? b.querySelector('.ed') : null);
    let h = '';
    if(S.multi.length>1){
      root.innerHTML = sect('多選', `<div class="hint" style="margin-bottom:10px">已選取 <b>${S.multi.length}</b> 個元件。拖曳其中一個可整組移動；<kbd>Shift</kbd>+點擊可增減。</div>
        <div class="row2" style="margin-bottom:8px"><button class="btn sm" data-k="mfront">全部置頂</button><button class="btn sm" data-k="mback">全部置底</button></div>
        <div class="row2"><button class="btn sm" data-k="dup">複製</button><button class="btn sm danger" data-k="del">全部刪除 <kbd>Del</kbd></button></div>`, S.multi.length+' 個') + pageSect(pg);
      root._text = null; return;
    }
    if(!S.ph && !textEl && !b) h += `<div class="empty"><b>快速編輯</b><br>・點任何<b>文字</b>直接打字<br>・點<b>照片框</b>放入圖片（或把檔案拖進來）<br>・左側「元件」加入票卡、拍立得、文字框<br>・選到元件後可拖曳、旋轉、縮放<br>・在頁面<b>空白處拖曳</b>可框選多個元件，再按 <kbd>Del</kbd> 一次刪除<br>・<kbd>Ctrl</kbd>+<kbd>A</kbd> 全選本頁元件　<kbd>Ctrl</kbd>+<kbd>Z</kbd> 復原</div>`;
    if(S.ph) h += photoSect(S.ph);
    if(textEl) h += textSect(textEl);
    if(b) h += blockSect(b);
    h += pageSect(pg);
    root.innerHTML = h;
    root._text = textEl;
  }

  /* 拖曳把手時只更新數值，不重繪（重繪會打斷拖曳） */
  function sync(){
    const b = S.blk; if(!b) return;
    const set = (k,v)=>{ const i = root.querySelector(`input[data-k="${k}"]`); if(i){ i.value = v; out(i); } };
    set('rot', Math.round(parseFloat(b.dataset.r||0))); set('scl', Math.round(parseFloat(b.dataset.s||1)*100));
    set('wid', mmOf(b.offsetWidth));
    const d = NB.blocks.defOf(b); if(d.resize==='wh'){ const he = d.hSel ? b.querySelector(d.hSel) : b; set('hei', mmOf(he.offsetHeight)); }
  }
  const out = i=>{ const o = root.querySelector(`output[data-o="${i.dataset.k}"]`); if(o) o.textContent = i.value+(o.dataset.u||''); };

  /* ---------- 套用 ---------- */
  const TEXT_PROPS = ['fontSize','color','fontWeight','fontStyle','textAlign','lineHeight','letterSpacing'];
  async function act(k,v,src,live){
    const b = S.blk, ph = S.ph, el = root._text, pg = NB.stage.cur();
    let touched = (el||b||ph||pg), redraw = !live;

    switch(k){
      /* 文字 */
      case 'font':  v ? el.dataset.f = v : delete el.dataset.f; break;
      case 'fs':    { const cur = parseFloat(getComputedStyle(el).fontSize)*.75; el.style.fontSize = Math.max(3,cur+parseFloat(v)).toFixed(1)+'pt'; break; }
      case 'color': el.style.color = v; redraw = !live; break;
      case 'bold':  el.style.fontWeight = parseInt(getComputedStyle(el).fontWeight)>=600 ? '400' : '700'; break;
      case 'ital':  el.style.fontStyle = getComputedStyle(el).fontStyle==='italic' ? 'normal' : 'italic'; break;
      case 'align': el.style.textAlign = v; break;
      case 'lh':    el.style.lineHeight = v; out(src); break;
      case 'ls':    el.style.letterSpacing = v+'em'; out(src); break;
      case 'tclear':{ TEXT_PROPS.forEach(p=>el.style[p]=''); delete el.dataset.f; break; }

      /* 圖片 */
      case 'pick':  { const f = await NB.assets.pick(); if(f) await NB.intake.fill(ph,f); render(); return; }
      case 'pclear':NB.assets.clear(ph); break;
      case 'fit':   ph.dataset.fit = v; NB.assets.paint(ph); break;
      case 'zoom': case 'ox': case 'oy': ph.dataset[k==='zoom'?'z':k] = v; NB.assets.paint(ph); out(src); break;
      case 'fh':    ph.style.height = v+'mm'; out(src); S.layout(); break;
      case 'sepia': ph.toggleAttribute('data-sepia'); break;

      /* 元件 */
      case 'rot':   b.dataset.r = v; NB.blocks.applyTf(b); S.layout(); out(src); break;
      case 'scl':   b.dataset.s = (v/100).toFixed(2); NB.blocks.applyTf(b); S.layout(); out(src); break;
      case 'wid':   b.style.width = v+'mm'; S.layout(); out(src); break;
      case 'hei':   { const d = NB.blocks.defOf(b); (d.hSel ? b.querySelector(d.hSel) : b).style.height = v+'mm'; S.layout(); out(src); break; }
      case 'variant': b.dataset.v = v; S.layout(); break;
      case 'front': S.layer('front'); return;
      case 'back':  S.layer('back'); return;
      case 'ctrh':  S.center('h'); return;
      case 'ctrv':  S.center('v'); return;
      case 'mfront': S.layerAll('front'); return;
      case 'mback':  S.layerAll('back'); return;
      case 'dup':   S.duplicate(); return;
      case 'del':   S.remove(); return;

      /* 頁面 */
      case 'pname': pg.dataset.name = v; NB.emit('renumbered'); redraw = false; break;
      case 'bg':    v==='paper' ? delete pg.dataset.bg : pg.dataset.bg = v; break;
      case 'pno':   v==='off' ? pg.dataset.pno = 'off' : delete pg.dataset.pno; NB.doc.renumber(); break;
      case 'pdup':  NB.doc.duplicatePage(pg); return;
      case 'pdel':  NB.doc.removePage(pg); return;
      default: return;
    }
    NB.doc.commit(touched);
    if(redraw) render();
  }

  root.addEventListener('click',e=>{
    const t = e.target.closest('[data-k]'); if(!t || t.tagName==='INPUT') return;
    act(t.dataset.k, t.dataset.v, t);
  });
  root.addEventListener('input',e=>{
    const t = e.target; if(!t.dataset.k) return;
    act(t.dataset.k, t.value, t, true);
  });

  NB.inspector = { render, sync };
  ['select','cur','rebuilt','structure'].forEach(ev=>NB.on(ev,render));
})();
