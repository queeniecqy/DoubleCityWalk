/* 最後一頁：寄往另一座城市（明信片＋留念區） */
(function(){
  const K = NB.kit;
  NB.pages.register({pid:'end', name:'寄往另一座城市', html:K.page('寄往另一座城市',[
    K.head('後篇｜寄往另一座城市','終點站'),
    K.title('寄往另一座城市','七封信都讀完了'),
    K.kai('誰先走遠，就寫信給對方；留在原地的人，就替對方保管所有的信。現在，輪到你寫了。',14,38,123,'quote'),
    K.flow('明信片','div','postcard',14,56,123,
      `<div class="pc-l"><div class="wl-t ed" style="margin-top:1mm">寫給＿＿＿的一段話：</div><div class="wl ed" style="min-height:46mm"></div></div>
       <div class="pc-div"></div>
       <div><div class="pc-stamp ed">貼郵票<br>或<br>蓋紀念章</div>
       <div class="pc-addr"><div class="ed">寄往：另一座城市</div><div class="ed"></div><div class="ed"></div></div></div>`),
    K.zone('留念區｜貼上車票、拍立得',14,135,123,62),
    K.ticket('bus',20,142,{r:-6}),
    K.ticket('njrail',48,150,{r:-4}),
    K.polaroid({x:96,y:142,r:5,s:.85,cap:'旅程最後一張'}),
  ])});
})();
