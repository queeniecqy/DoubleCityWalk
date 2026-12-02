/* 圖片資產：檔案壓縮後存進 IndexedDB，頁面 HTML 只記 data-asset="id"，所以頁面資料很輕、復原很快 */
(function(){
  const map = new Map();                       // id → {blob,url}
  const put = (id,blob)=>map.set(id,{blob,url:URL.createObjectURL(blob)});

  async function compress(file,max=1800){
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max/Math.max(bmp.width,bmp.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width*k); cv.height = Math.round(bmp.height*k);
    const ctx = cv.getContext('2d'); ctx.fillStyle='#fff'; ctx.fillRect(0,0,cv.width,cv.height); ctx.drawImage(bmp,0,0,cv.width,cv.height);
    return new Promise(r=>cv.toBlob(r,'image/jpeg',.88));
  }
  const blobToDataURL = b=>new Promise(r=>{ const f=new FileReader(); f.onload=()=>r(f.result); f.readAsDataURL(b); });

  NB.assets = {
    async init(){ try{ (await NB.db.getAll('assets')).forEach(r=>put(r.id,r.blob)); }catch(e){ console.warn(e); } },
    url: id=>map.get(id)?.url,
    /* 照片框要顯示的圖：使用者自己放的（data-asset，存在瀏覽器）優先，否則用隨手札附帶的預設圖（data-src，img/ 資料夾） */
    src: p=>NB.assets.url(p.dataset.asset) || p.dataset.src || '',
    ids: ()=>[...map.keys()],
    async add(file){
      const blob = await compress(file), id = NB.uid('img');
      put(id,blob);
      try{ await NB.db.put('assets',{id,blob}); }catch(e){ NB.status('⚠ 圖片無法寫入瀏覽器儲存',true); }
      return id;
    },
    async importDataURL(id,dataURL){ const blob = await (await fetch(dataURL)).blob(); put(id,blob); await NB.db.put('assets',{id,blob}); },
    async toDataURL(id){ const a=map.get(id); return a ? blobToDataURL(a.blob) : null; },

    /* 照片框：補齊 <img> 與提示字，套用 data-asset 與裁切參數 */
    hydrate(root){ NB.$$('.photo',root).forEach(p=>NB.assets.paint(p)); },
    paint(p){
      let img = p.querySelector('img');
      if(!img){ img = document.createElement('img'); img.alt=''; p.insertAdjacentElement('afterbegin',img); }
      if(!p.querySelector('.ph-hint')) p.insertAdjacentHTML('beforeend','<span class="ph-hint">'+(p.dataset.hint||'點擊或拖入照片')+'</span>');
      const url = NB.assets.src(p);
      if(url){ img.src = url; p.classList.add('has-img'); } else { img.removeAttribute('src'); p.classList.remove('has-img'); }
      img.style.objectFit = p.dataset.fit==='contain' ? 'contain' : 'cover';
      img.style.objectPosition = (p.dataset.ox||50)+'% '+(p.dataset.oy||50)+'%';
      img.style.transform = p.dataset.z && p.dataset.z!=='100' ? 'scale('+(p.dataset.z/100)+')' : '';
    },
    async setFile(photo,file){
      if(!file || !/^image\//.test(file.type)) { NB.toast('這不是圖片檔'); return false; }
      NB.status('處理圖片中…');
      photo.dataset.asset = await NB.assets.add(file);
      ['z','ox','oy'].forEach(k=>delete photo.dataset[k]);
      NB.assets.paint(photo); NB.status(''); return true;
    },
    clear(photo){ delete photo.dataset.asset; delete photo.dataset.src; NB.assets.paint(photo); },
    pick(){ return new Promise(res=>{ const i=document.createElement('input'); i.type='file'; i.accept='image/*'; i.onchange=()=>res(i.files[0]||null); i.click(); }); },
  };
})();
