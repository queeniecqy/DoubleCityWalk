/* 頁面積木：用「元件」拼出一頁。座標單位是 mm（頁面 148×210），每個函式回傳一段 HTML。
   用這些積木拼出來的頁面一開始就是元件（data-free），載入後每個東西都能選取、拖曳、縮放、刪除。 */
(function(){
  const W = 148, H = 210, B = NB.blocks;

  const put = (el,x,y,w,o={})=>{
    el.style.left = (x/W*100).toFixed(2)+'%'; el.style.top = (y/H*100).toFixed(2)+'%';
    if(w) el.style.width = w+'mm';
    if(o.r!==undefined) el.dataset.r = o.r;
    if(o.s) el.dataset.s = o.s;
    if(o.z) el.style.zIndex = o.z;
    B.applyTf(el); return el.outerHTML;
  };
  const q = (el,sel)=>el.querySelector(sel);
  const cap = (text,cr)=>text + (cr ? `<span class="cr">圖：${cr}</span>` : '');

  /* 由原本流式排版的元素（表格、任務框…）做成的元件 */
  const flow = (name,tag,cls,x,y,w,inner,o)=>{
    const el = document.createElement(tag);
    el.className = cls+' blk blk-flow'; el.dataset.type = 'flow'; el.dataset.name = name;
    el.style.cssText = 'position:absolute;margin:0;right:auto;bottom:auto;z-index:10';
    el.innerHTML = inner; if(o && o.css) el.style.cssText += ';'+o.css; return put(el,x,y,w,o);
  };

  const K = NB.kit = {
    W, H, put, flow, cap,

    page: (name,items)=>`<section class="page inner" data-free="1" data-name="${name}">${items.join('')}<div class="pno"></div></section>`,

    head(left,stamp,x=14,y=9.5,w=124){
      const el = B.create('head'); q(el,'.bn').innerHTML = left; q(el,'.pg-stamp').innerHTML = stamp; return put(el,x,y,w);
    },
    title(main,sub,x=14,y=19.5,w=124){
      const el = B.create('title'); q(el,'.t-main').innerHTML = main; q(el,'.t-sub').innerHTML = sub; return put(el,x,y,w);
    },
    letter(o){
      const el = B.create('kai'); el.dataset.v = 'letter';
      q(el,'.ed').innerHTML = '親愛的：<br>'+o.paras.join('<br>')+`<span class="lt-sig">—— ${o.sign}</span>`;
      return put(el,o.x,o.y,o.w);
    },
    kai(html,x,y,w,v='plain'){ const el = B.create('kai'); el.dataset.v = v; q(el,'.ed').innerHTML = html; return put(el,x,y,w); },
    hei(html,x,y,w,v='plain'){ const el = B.create('hei'); el.dataset.v = v; q(el,'.ed').innerHTML = html; return put(el,x,y,w); },
    sec(text,x,y,w=60){ const el = B.create('sec'); q(el,'.sec').innerHTML = text; return put(el,x,y,w); },

    /* 相片框：src 是隨手札附帶的預設圖（img/ 資料夾）；沒有 src 就是空框，等你自己放 */
    photo(o){
      const el = B.create('photo'), ph = q(el,'.photo');
      if(o.src) ph.dataset.src = o.src;
      ph.dataset.hint = o.hint || '點擊或拖入照片';
      ph.style.height = (o.h||34)+'mm';
      if(o.ox) ph.dataset.ox = o.ox; if(o.oy) ph.dataset.oy = o.oy;
      q(el,'figcaption').innerHTML = cap(o.cap||'圖說文字',o.cr);
      return put(el,o.x,o.y,o.w||60);
    },
    polaroid(o){
      const el = B.create('polaroid'), ph = q(el,'.photo');
      if(o.src) ph.dataset.src = o.src;
      ph.dataset.hint = o.hint || '拍立得<br>（你的打卡照）';
      q(el,'.cap').innerHTML = cap(o.cap||'寫點什麼',o.cr);
      return put(el,o.x,o.y,o.w,{r:o.r ?? -2, s:o.s});
    },
    stamp(label,x,y,w=24){ const el = B.create('stamp'); q(el,'.stp .ed').innerHTML = label; return put(el,x,y,w); },
    lines(x,y,w,h){ const el = B.create('lines'); el.style.height = h+'mm'; return put(el,x,y,w); },
    zone(text,x,y,w,h){ const el = B.create('zone'); q(el,'.zone-l').innerHTML = text; el.style.height = h+'mm'; return put(el,x,y,w); },
    ticket(key,x,y,o={}){ const el = B.create(key); return put(el,x,y,o.w,{r:o.r,s:o.s}); },

    /* 兩地對照表：rows = [[項目, 南京, 臺北], …]，最後一列固定是「相似」 */
    compare(x,y,w,head,rows,same){
      const tr = r=>`<tr><td class="k ed">${r[0]}</td><td class="ed">${r[1]}</td><td class="ed">${r[2]}</td></tr>`;
      return flow('同與異表格','table','tbl',x,y,w,
        `<tr><th style="width:11mm"></th><th class="ed">南京・${head[0]}</th><th class="ed">臺北・${head[1]}</th></tr>`+rows.map(tr).join('')+
        `<tr><td class="k ed">相似</td><td class="ed" colspan="2">${same}</td></tr>`,{css:'table-layout:fixed'});
    },
    task(x,y,w,text){ return flow('手札任務','div','task',x,y,w,`<b>手札任務</b><span class="ed">${text}</span>`); },
    note(text,x,y,w,cls='footnote'){ return flow('註腳','div',cls,x,y,w,`<span class="ed">${text}</span>`,{}); },

    /* ===== 一站一頁：信件＋兩地照片＋對照表＋任務＋拍立得 ===== */
    site(s){
      const L = s.layout || {};
      return K.page(s.name,[
        K.head(`第${s.cn}封｜${s.day}`,`寄自：${s.from}`),
        K.title(`${s.nj} ↔ ${s.tp}`,`${s.njSub}　／　${s.tpSub}`),
        K.letter({x:14,y:L.ly||39.5,w:L.lw||76,paras:s.letter,sign:s.sign}),
        ...(L.noPol ? [] : [K.polaroid({...s.pol,x:L.px||94,y:L.py||38,r:L.pr ?? 3,s:L.ps})]),
        K.photo({...s.pNJ,x:14,y:L.phy||102,w:60,h:L.phh||31}),
        K.photo({...s.pTP,x:77,y:L.phy||102,w:60,h:L.phh||31}),
        K.compare(14,L.ty||144,123,[s.nj,s.tp],s.rows,s.same),
        K.task(14,L.ky||186,123,s.task),
      ]);
    },
  };

  /* 新增頁面用的空白「信件對照頁」 */
  K.blankSite = ()=>K.site({
    name:'信件對照頁', cn:'＿', day:'D＿', from:'＿＿＿', nj:'南京地點', tp:'臺北地點', njSub:'南京・＿＿區', tpSub:'臺北・＿＿區', sign:'台北來信',
    letter:['（把這一封信的內容貼在這裡）'],
    pol:{cap:'南京・打卡照'},
    pNJ:{hint:'南京<br>（點擊放入照片）',cap:'南京・＿＿＿'}, pTP:{hint:'臺北<br>（點擊放入照片）',cap:'臺北・＿＿＿'},
    rows:[['來歷','（南京）','（臺北）'],['今貌','（南京）','（臺北）']], same:'（兩地相似的地方）', task:'（寫下這一站的任務）',
  });
})();
