/* 儲存層：IndexedDB（頁面內容 + 圖片檔案），容量遠大於 localStorage */
(function(){
  let dbp;
  function open(){
    return dbp || (dbp = new Promise((res,rej)=>{
      const r = indexedDB.open('nanbei-notes',1);
      r.onupgradeneeded = ()=>{ const d=r.result; d.createObjectStore('kv'); d.createObjectStore('assets',{keyPath:'id'}); };
      r.onsuccess = ()=>res(r.result);
      r.onerror = ()=>rej(r.error);
    }));
  }
  async function tx(store,mode,fn){
    const d = await open();
    return new Promise((res,rej)=>{
      const t = d.transaction(store,mode), rq = fn(t.objectStore(store));
      t.oncomplete = ()=>res(rq && rq.result);
      t.onerror = ()=>rej(t.error);
      t.onabort = ()=>rej(t.error);
    });
  }
  NB.db = {
    get:   (s,k)=>tx(s,'readonly', o=>o.get(k)),
    getAll:(s)  =>tx(s,'readonly', o=>o.getAll()),
    put:   (s,v,k)=>tx(s,'readwrite',o=>k===undefined?o.put(v):o.put(v,k)),
    remove:(s,k)=>tx(s,'readwrite',o=>o.delete(k)),
    empty: (s)  =>tx(s,'readwrite',o=>o.clear()),
  };

  // 文件存取：只存「頁面清單」，圖片另存 assets
  NB.CONTENT_VER = 4;     // 內容版本：1 = 最初版，2 = 台北來信初版，3 = 加上票券與對照卡，4 = 票券改成民國舊車票樣式。版本變了，舊存檔會另存一份、改載新版
  NB.store = {
    async load(){ try{ const d = await NB.db.get('kv','doc'); return d && d.pages && d.pages.length ? d : null; }catch(e){ console.warn('讀取失敗',e); return null; } },
    async keepOld(doc){ try{ await NB.db.put('kv',doc,'doc-v'+(doc.v||1)); }catch(e){ console.warn('舊版備存失敗',e); } },
    async loadOld(){ try{ for(let v=NB.CONTENT_VER-1; v>=1; v--){ const d = await NB.db.get('kv','doc-v'+v); if(d && d.pages && d.pages.length) return d; } }catch(e){} return null; },
    async save(pages){
      try{ await NB.db.put('kv',{v:NB.CONTENT_VER,saved:Date.now(),pages},'doc'); return true; }
      catch(e){ console.warn('儲存失敗',e); return false; }
    },
    async wipe(){ try{ await NB.db.empty('kv'); await NB.db.empty('assets'); }catch(e){} },
  };
})();
