/* 新增頁面時可選的頁型。html 可以是字串，也可以是函式（用元件拼出一頁） */
(function(){
  const blk = (key,opts)=>NB.blocks.create(key,opts).outerHTML;
  const blankHead = (name)=>`<section class="page inner" data-name="${name}">`;

  NB.pages.addType({ key:'letter', name:'信件對照頁', desc:'一封信＋南京／臺北照片＋同與異對照表＋任務',
    html:()=>NB.kit.blankSite() });

  NB.pages.addType({ key:'blank', name:'空白頁', desc:'什麼都沒有，自己從「元件」拖東西上來',
    html:()=>`${blankHead('空白頁')}<div class="pno"></div></section>` });

  NB.pages.addType({ key:'textphoto', name:'圖文頁', desc:'標題＋楷體文字＋相片框，常用版型',
    html:()=>`${blankHead('圖文頁')}
      ${blk('head')}
      ${blk('title',{left:9.5,top:10})}
      ${blk('kai',{left:9.5,top:21})}
      ${blk('photo',{left:9.5,top:46})}
      ${blk('hei',{left:9.5,top:84})}
      <div class="pno"></div></section>` });

  NB.pages.addType({ key:'memory', name:'留念頁', desc:'留念區（貼票卡、拍立得）＋書寫線',
    html:()=>`${blankHead('留念頁')}
      ${blk('title',{left:9.5,top:6})}
      ${blk('zone',{left:9.5,top:20})}
      ${blk('lines',{left:9.5,top:78})}
      <div class="pno"></div></section>` });
})();
