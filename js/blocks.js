/* 元件目錄：每一種可加到頁面上的東西都在這裡登記一次。
   resize：'s' = 拖角落等比縮放；'w' = 只調寬度（高度隨內容）；'wh' = 寬與高都可調（hSel 指定哪個子元素吃高度）
   layer ：'bottom' 表示放在最底層（例如留念區底框） */
(function(){
  const T = NB.blocks.tpl, D = NB.blocks.defs;
  const reg = d => { D[d.key] = d; };

  /* ---------- 票卡 ---------- */
  reg({key:'stop',    group:'票卡', label:'上車票・站名', icon:'🚏', resize:'s', html:T.stop});
  reg({key:'bus',     group:'票卡', label:'巴士票・粉', icon:'🎫', resize:'s', html:T.bus});
  reg({key:'busb',    group:'票卡', label:'巴士票・藍', icon:'🎟', resize:'s', html:T.busb});
  reg({key:'rail',    group:'票卡', label:'臺鐵車票',   icon:'🚆', resize:'s', html:T.rail});
  reg({key:'tpbus',   group:'票卡', label:'臺北公車票', icon:'🚌', resize:'s', html:T.tpbus});
  reg({key:'njrail',  group:'票卡', label:'南京舊火車票',icon:'🚂', resize:'s', html:T.njrail});

  /* ---------- 相片 ---------- */
  reg({key:'polaroid',group:'相片', label:'拍立得', icon:'📷', resize:'s', html:T.polaroid});
  reg({key:'photo',   group:'相片', label:'相片框', icon:'🖼', resize:'wh', hSel:'.photo', hExtra:'5mm',
       html:`<div class="blk blk-photo" style="width:62mm"><figure class="pf"><div class="photo" data-hint="點擊或拖入照片"></div><figcaption class="ed">圖說文字</figcaption></figure></div>`});
  reg({key:'note',    group:'相片', label:'便條紙', icon:'🗒', resize:'s', html:T.note});

  /* ---------- 文字 ---------- */
  reg({key:'title', group:'文字', label:'標題欄', icon:'Ｔ', resize:'w', pos:[9.5,6],
       html:`<div class="blk blk-title" style="width:124mm"><div class="t-row"><i class="t-mark">■</i><div class="ed t-main">標題文字</div></div><div class="ed t-sub">副標題・地點・說明</div></div>`});
  reg({key:'kai', group:'文字', label:'楷體文字框', icon:'楷', resize:'w', variants:true,
       html:`<div class="blk blk-kai" data-v="plain" style="width:92mm"><div class="ed">楷體文字框：點這裡直接輸入。適合寫故事、心情、旁白。</div></div>`});
  reg({key:'hei', group:'文字', label:'黑體文字框', icon:'黑', resize:'w', variants:true,
       html:`<div class="blk blk-hei" data-v="plain" style="width:92mm"><div class="ed">黑體文字框：點這裡直接輸入。適合寫介紹、資料、說明。</div></div>`});
  reg({key:'sec', group:'文字', label:'小節標', icon:'■', resize:'w',
       html:`<div class="blk blk-sec" style="width:60mm"><h3 class="sec ed">小節標題</h3></div>`});
  reg({key:'head', group:'文字', label:'頁眉', icon:'═', resize:'w', pos:[9.5,4.5],
       html:`<div class="blk blk-head" style="width:125mm"><div class="pg-head"><span class="bn ed">南·北札記</span><span class="pg-stamp ed">第 ＿ 站</span></div></div>`});

  /* ---------- 裝飾 / 書寫 ---------- */
  reg({key:'lines', group:'書寫', label:'書寫線', icon:'≡', resize:'wh', hSel:null,
       html:`<div class="blk blk-lines" style="width:110mm;height:40mm"><div class="ed wl"></div></div>`});
  reg({key:'zone', group:'書寫', label:'留念區', icon:'⬚', resize:'wh', layer:'bottom',
       html:`<div class="blk blk-zone" style="width:120mm;height:60mm"><span class="zone-l ed">留念區｜貼上車票、拍立得</span></div>`});
  reg({key:'stamp', group:'書寫', label:'蓋章圈', icon:'◎', resize:'s',
       html:`<div class="blk blk-stamp" style="width:24mm"><div class="stp"><span class="ed">蓋章處</span><small>蓋章處</small></div></div>`});
  reg({key:'tape', group:'書寫', label:'膠帶', icon:'▭', resize:'w',
       html:`<div class="blk blk-tape" style="width:26mm" data-r="-8"></div>`});

  /* ---------- API ---------- */
  NB.blocks.groups = ['票卡','相片','文字','書寫'];

  /** 建立一個元件節點（尚未放進頁面）。opts: {left,top (百分比), z} */
  NB.blocks.create = function(key,opts={}){
    const d = D[key]; if(!d) throw new Error('未知元件 '+key);
    const el = NB.html(d.html);
    el.classList.add('blk'); el.dataset.type = key;
    const pos = d.pos || [28,38];
    el.style.left = (opts.left ?? pos[0]) + '%';
    el.style.top  = (opts.top  ?? pos[1]) + '%';
    if(d.layer==='bottom') el.classList.add('layer-bottom');
    else el.style.zIndex = opts.z || 10;
    if(el.dataset.r === undefined) el.dataset.r = 0;
    NB.blocks.applyTf(el);
    return el;
  };

  NB.blocks.defOf = el => el.dataset.type==='flow'
    ? {key:'flow', label:el.dataset.name||'內容', resize:'wh', hSel:null}      // 由原頁面內容轉成的元件
    : (D[el.dataset.type] || {key:'?',label:'元件',resize:'s'});

  NB.blocks.applyTf = function(el){
    const r = parseFloat(el.dataset.r||0), s = parseFloat(el.dataset.s||1);
    el.style.transform = (r||s!==1) ? `rotate(${r}deg) scale(${s})` : '';
  };
})();
