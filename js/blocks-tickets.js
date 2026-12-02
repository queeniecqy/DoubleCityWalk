NB.blocks.tpl={};
NB.blocks.tpl.rail=`<div class="blk tk-rail" data-r="2"><div class="hole"></div><div class="tr-date ed">115.12.-6</div><div class="tr-co ed">臺灣鐵路局　自強號</div><div class="tr-route"><span class="ed">臺北</span><small>站</small><em>至</em><span class="ed">松山</span><small>站</small></div><div class="tr-note ed">限乘當日當次車有效　票價＿＿元</div><div class="tr-date b ed">115.12.-6</div><div class="tr-stamp ed">南·北札記</div></div>`;
NB.blocks.tpl.tpbus=`<div class="blk tk-tpbus" data-r="-3"><div class="tb-frame"><div class="tb-logo">◎</div><div class="tb-co ed">臺北市聯營公車</div><div class="tb-row"><span class="tb-side ed">當面剪格</span><div class="tb-box ed">普通票</div><span class="tb-side ed">損毀無效</span></div><div class="tb-no ed">No 516417</div><div class="tb-price ed">票價拾伍圓整</div></div><div class="tk-strip"></div></div>`;
NB.blocks.tpl.njrail=`<div class="blk tk-nj" data-r="-3"><div class="nj-in"><div class="nj-stamp ed">1936<br>·<br>12</div><div class="nj-main"><div class="nj-route"><b class="ed">浦口</b><small class="ed">經(津浦)至</small><b class="ed">徐州</b></div><div class="nj-note ed">限乘當日當次車　在4日內到有效</div><div class="nj-foot"><span class="ed">快</span><span class="ed">半</span><span class="nj-no ed">Z 0331</span></div></div><div class="nj-price ed">票價 4.00元</div></div></div>`;
NB.blocks.tpl.polaroid=`<div class="blk polaroid" data-r="-2"><div class="photo" data-hint="拍立得<br>（點擊放入）"></div><div class="cap ed">寫點什麼</div></div>`;
NB.blocks.tpl.note=`<div class="blk note" data-r="-3"><div class="ed">寫下一句話……</div></div>`;

/* 民國南京「江南汽車公司客票」：泛黃淡彩紙、細印刷框、兩側 1–10 剪票欄、直排大字、「一次有效・下車作廢」。
   c＝紙色（c1 米 c2 粉白 c3 紅 c4 綠 c5 藍 c6 藕紫 c7 青）；big＝中間直排大字；code＝下方小碼；no＝流水號 */
NB.blocks.tpl.old=(c,big,code,no,r)=>{
  const col=rev=>[...Array(10)].map((_,i)=>`<span class="punch">${rev?10-i:i+1}</span>`).join('');
  return `<div class="blk tk-old ${c}" data-r="${r}"><div class="to-in"><div class="to-head"><small class="ed">下行</small><b class="ed">京南</b><small class="ed">上行</small></div><div class="to-body"><div class="tk-col l">${col(false)}</div><div class="to-mid"><div class="to-co ed">客公汽江<br>票司車南</div><div class="to-big ed">${big}</div><div class="to-code ed">${code}</div><div class="to-void ed">作下有一<br>廢車效次</div></div><div class="tk-col r">${col(true)}</div></div></div><div class="to-no ed">${no}</div></div>`;
};
NB.blocks.tpl.bus =NB.blocks.tpl.old('c2','南北線','乙29','023261',-4);
NB.blocks.tpl.busb=NB.blocks.tpl.old('c5','第二日','乙76','003381',3);
NB.blocks.tpl.stop=NB.blocks.tpl.old('c1','站名','第1站','023579',-3);
