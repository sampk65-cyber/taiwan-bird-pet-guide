// This fragment runs inside initFloatingBackIsland, sharing its one-level navigation.
document.addEventListener('DOMContentLoaded',function challengeDock(){
 const el=id=>document.getElementById(id);
 const dock=document.createElement('nav');
 dock.id='challengeDock';
 dock.setAttribute('aria-label','探索挑戰操作');
 dock.hidden=true;
 dock.innerHTML=`
 <button type="button" id="chPrevious"><svg viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>上一頁</button>
 <button type="button" id="chHome"><svg viewBox="0 0 24 24"><path d="M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9"/></svg>回首頁</button>
 <button type="button" id="chMusic"><svg viewBox="0 0 24 24"><path d="M9 17V6l11-3v12M9 17a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0M20 15a3.5 3 0 1 1-7 0 3.5 3 0 1 1 7 0"/></svg><span>音樂開</span></button>`;
 dock.querySelectorAll('svg').forEach(n=>n.setAttribute('aria-hidden','true'));
 document.body.append(dock);
 const style=document.createElement('style');
 style.textContent=`
 #challengeDock:not([hidden]){position:fixed;bottom:calc(8px + env(safe-area-inset-bottom,0px));left:50%;transform:translateX(-50%);width:min(448px,calc(100% - 20px));display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;padding:6px;border-radius:21px;background:#fffdf6f7;box-shadow:0 4px 22px #18362e33;border:1px solid #cbd9cb;z-index:100;box-sizing:border-box}
 #challengeDock button{display:flex;min-height:44px;align-items:center;justify-content:center;gap:5px;border-radius:15px;cursor:pointer;font:800 clamp(13px,3.8vw,16px)/1.2 var(--font-sans);padding:5px 1px;color:#174e40;background:#e7f2e9;border:1px solid #cde1d4;touch-action:manipulation}
 #challengeDock svg{width:18px;stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
 #challengeDock #chHome{color:white;background:#16594d;border-color:#16594d}
 #challengeDock #chMusic{color:#814319;background:#ffedd3;border-color:#f1d4a7}
 #challengeDock #chMusic[aria-pressed=false]{color:#545d63;background:#edf0f1;border-color:#d4dbdd}
 #challengeDock button:active{transform:scale(.96)}
 body.chDock #floatingBackIsland,body.chDock #challengeMenuBackBtn,body.chDock #backBtn{display:none!important}
 body.chDock .wrap{padding-bottom:calc(94px + env(safe-area-inset-bottom,0px))}
 body.chDock .capture-panel.fullscreen{padding-bottom:calc(80px + env(safe-area-inset-bottom,0px));overflow-y:auto}
 body.chDock .capture-panel.fullscreen .viewfinder-box{min-height:105px}
 @media(max-height:430px){body.chDock .capture-panel.fullscreen{justify-content:flex-start;padding-top:6px}body.chDock .capture-panel.fullscreen .capture-hint{margin-bottom:4px}}
 `;
 document.head.append(style);
 const music=el('chMusic'),track=el('embeddedWelcomeMusic');
 const pref='birdChallengeMusic8';
 let inside=false,wanted=false,attempt=0;
 function paint(){
  const playing=wanted&&!track.paused;
  music.setAttribute('aria-pressed',String(playing));
  music.querySelector('span').textContent=playing?'音樂開':'音樂關';
 }
 function play(){
  const id=++attempt;
  if(!wanted){track.pause();paint();return}
  track.loop=true;track.volume=0.10;
  track.play().catch(()=>{if(id===attempt&&inside){wanted=false;paint()}});
  paint()
 }
 for(const event of ['play','pause'])track.addEventListener(event,()=>{if(inside)paint()});
 music.onclick=()=>{
  wanted=track.paused;
  localStorage.setItem(pref,wanted?'1':'0');
  play()
 };
 const active=id=>el(id).classList.contains('active');
 function sync(){
  const show=active('view-challenge-menu')||active('view-gallery')||active('view-random-quiz')||
    (active('view-game')&&GAME_MODE==='challenge'&&window.__birdGuideGameLayerEntered===true);
  if(show!==inside){
   inside=show;document.body.classList.toggle('chDock',show);
   if(show){
    wanted=masterSoundEnabled&&localStorage.getItem(pref)!=='0';
    play()
   }else{
    ++attempt;
    if(!masterSoundEnabled||!el('homeWelcomeStage').classList.contains('show'))track.pause()
   }
  }
  dock.hidden=!show||['v59BirdPkModal','passwordModalOverlay','leaderboardModalOverlay'].some(id=>el(id).style.display!=='none');
 }
 const observer=new MutationObserver(sync);
 document.querySelectorAll('.view,#leaderboardModalOverlay,#passwordModalOverlay,#v59BirdPkModal').forEach(n=>observer.observe(n,{attributes:true,attributeFilter:['class','style']}));
 sync();
 function unfinished(){
  return document.body.classList.contains('challenge-running')&&
   !(active('view-game')&&currentAnswered[currentBirdId+'_captured']===true)
 }
 el('chPrevious').onclick=()=>{
  if(active('view-game')&&el('capturePanel').classList.contains('fullscreen')){
   const bird=findAnyBirdById(currentBirdId);
   if(bird&&availableConditionsForBird(bird).some(c=>currentAnswered[bird.id]?.[c.key]===undefined)&&currentAnswered[bird.id+'_wantCapture']){
    delete currentAnswered[bird.id+'_wantCapture'];renderQuiz();return
   }
  }
  if(active('view-game')&&el('quiz-panel').style.display!=='none'&&!unfinished()){el('backBtn').click();return}
  goBackOneLayer()
 };
 el('chHome').onclick=()=>{
  if(unfinished()&&!confirm('確定結束本次挑戰並回首頁？已儲存的成績會保留。'))return;
  backToHome()
 };
},{once:true});
