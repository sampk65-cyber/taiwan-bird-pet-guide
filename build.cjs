const fs=require('node:fs'),vm=require('node:vm');
const {MEMBER_READY,FIREBASE_SERVICE_ACCOUNT,FIREBASE_WEB_API_KEY}=process.env;
const active=MEMBER_READY==='yes';
const full=fs.readFileSync('index.html','utf8');
function section(s,a,b){
 const i=s.indexOf(a),j=s.indexOf(b,i);
 if(i<0||j<0)throw Error('Missing release section '+a);
 return s.slice(i,j);
}
// Render the final home grid in the first response, before network initialization.
function homeGridCSS(){
  const paths={
   account:'M15 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2 M12.5 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M19 7v7 M15.5 10.5h7',
   board:'M5 3h14a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H10l-6 4v-4a3 3 0 0 1-2-3V6a3 3 0 0 1 3-3Z M7 9h10 M7 13h6',
   explain:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
   challenge:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0 M10 8l6 4-6 4Z',
   photo:'M4 6h3l2-3h6l2 3h3a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2Z M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
   on:'M3 9h4l5-5v16l-5-5H3Z M16 8q4 4 0 8 M19 5q7 7 0 14',
   off:'M3 9h4l5-5v16l-5-5H3Z M16 9l6 6 M22 9l-6 6'
  };
  const icon=k=>'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="1.85" stroke-linejoin="round" stroke-linecap="round"><path d="'+paths[k]+'"/></svg>')+'")';
  return `
  body:has(#view-player-portal.active) #homeHero{display:none}
  #birdfriendAuthStatusBadge{max-width:65%;overflow-wrap:anywhere}
  #homeActions{padding:clamp(10px,3.4vw,16px)}
  #homeActions .home-action-label{color:#596555}
  #homeActions #modeSelect{grid-template-columns:repeat(2,minmax(0,1fr));gap:clamp(8px,2.4vw,12px);grid-auto-rows:1fr;container-type:inline-size}
  #modeSelect>button:not(.group-btn){
    display:flex;flex-direction:column;align-items:center;justify-content:center;
    position:relative;box-sizing:border-box;min-width:0;width:100%;min-height:65px;
    padding:8px 4px;text-align:center;margin:0;gap:2px;border-radius:15px;
    font:800 clamp(14px,4.25vw,18px)/1.32 var(--font-sans);letter-spacing:0;text-shadow:none;
    background:var(--tile)!important;color:var(--ink)!important;border:1px solid var(--edge)!important;
    box-shadow:0 2px 4px #2538280a,inset 0 1px #ffffff66;cursor:pointer
  }
  #modeSelect>button:not(.group-btn)::before{
    content:'';position:absolute;left:8px;top:50%;transform:translateY(-50%);width:20px;height:20px;
    background:currentColor;mask:var(--pic) center/contain no-repeat;-webkit-mask:var(--pic) center/contain no-repeat
  }
  #modeSelect .home-action-icon,#modeSelect .home-action-copy small{display:none}
  #modeSelect .home-action-copy{font:inherit;letter-spacing:inherit;text-align:center}
  #modeSelect>button>small{font-size:13px;font-weight:600;max-width:calc(100% - 48px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #modeSelect #mAccount{--tile:linear-gradient(125deg,#c44c1c,#a43311);--ink:white;--edge:#aa3914;--pic:${icon('account')};box-shadow:0 4px 10px #ac41192e}
  #mBoard{--tile:#fff2df;--ink:#834019;--edge:#eac9a0;--pic:${icon('board')}}
  #modeSelect [data-mode=explain]{--tile:#edf4e4;--ink:#345a31;--edge:#cedfc1;--pic:${icon('explain')}}
  #modeSelect .challenge{--tile:#d5eee2;--ink:#105644;--edge:#abd4c1;--pic:${icon('challenge')}}
  #playerPortalBtn{--tile:#e6f2f8;--ink:#1c526b;--edge:#bfdce8;--pic:${icon('photo')}}
  #mainSoundToggle{--tile:#f1eef8;--ink:#534574;--edge:#d8cee9;--pic:${icon('on')}}
  #mainSoundToggle[aria-pressed=false]{--pic:${icon('off')};--tile:#eee;--ink:#51555b;--edge:#d6d7da}
  #modeSelect>button:focus-visible{outline:3px solid #13574d;outline-offset:2px}
  #modeSelect>button:active{transform:scale(.97)}
  @container(max-width:395px){
   #modeSelect>button:not(.group-btn)::before{left:5px;width:16px;height:16px}
   #modeSelect #mAccount:not(:has(small))::before{left:3px;width:14px;height:14px}
  }
  @container(max-width:315px){
   #modeSelect #mAccount:not(:has(small))::before{display:none}
   #modeSelect>button:not(.group-btn){font-size:clamp(14px,5cqi,15px)}
   #modeSelect>button:not(.group-btn)::before{left:3px;width:14px;height:14px}
   #modeSelect>button>small{font-size:12px;max-width:calc(100% - 28px)}
  }
  @container(max-width:255px){
   #modeSelect>button:not(.group-btn)::before{display:none}
   #modeSelect>button>small{max-width:100%}
  }`;
}
async function build(){
 let html=full.replace('birdGuideRememberAdminSession','birdGuideAdminKeep77');
 if(active){
  const c=JSON.parse(FIREBASE_SERVICE_ACCOUNT||'{}');
  if(c.project_id!=='lanyhbirds'||!FIREBASE_WEB_API_KEY||!full.includes(FIREBASE_WEB_API_KEY))throw Error('Check project configuration');
  const admin=require('firebase-admin');
  const app=admin.initializeApp({credential:admin.credential.cert(c)});
  try{
   await admin.firestore().collection('memberPrivate').doc('releaseCheck').get();
   await admin.auth().getUser('releaseReadinessOnly').catch(e=>{if(e.code!=='auth/user-not-found')throw e});
  }finally{await app.delete()}
 }else{
  html=fs.readFileSync('previous.html','utf8');
  const copy=(a,b)=>{const original=section(html,a,b);html=html.replace(original,()=>section(full,a,b))};
  copy('  header.app-header h1 {','  .tabs {');
  copy('<h1 id="heroTitle">','</header>');
  copy('<div class="modal-overlay" id="passwordModalOverlay"','<button class="modal-btn-cancel" id="passwordCancelBtn">');
  copy('async function openSettingsLogin()', '(function initHiddenAdminFiveTap()');
  html=html.replace(' · V7.6</title>',' · V7.7</title>').replace('birdGuideRememberAdminSession','birdGuideAdminKeep77')
   .replace('await fbAuth.setPersistence(firebase.auth.Auth.Persistence.SESSION);','await fbAuth.setPersistence(shouldRemember?"local":"session");')
   .replace('if (fbAuth) {\n    try { await fbAuth.signOut(); } catch (err) { console.error("管理員登出失敗"', 'if (fbAuth && !isSettingsPasswordRemembered()) {\n    try { await fbAuth.signOut(); } catch (err) { console.error("管理員登出失敗"')
   .replace('<div class="view" id="view-admin">','<div class="view" id="view-admin"><div class="bt btRow"><button id="mAdminLogout" class="soft">登出管理員</button></div>')
   .replace('</body>',`<script>
   document.getElementById('mAdminLogout').onclick=async()=>{localStorage.removeItem(SETTINGS_REMEMBER_KEY);localStorage.removeItem(SETTINGS_EMAIL_KEY);await fbAuth.signOut();location.reload()};
   document.getElementById('mAdminPeek').onclick=function(){const p=document.getElementById('settingsPasswordInput');p.type=p.type==='password'?'text':'password';this.textContent=p.type==='text'?'隱藏密碼':'顯示密碼'};
   document.getElementById('mAdminReset').onclick=async()=>{const mail=document.getElementById('settingsEmailInput').value.trim();if(!mail)return alert('請先輸入管理員信箱');try{await fbAuth.sendPasswordResetEmail(mail);alert('若信箱已註冊，請查看密碼重設信。')}catch{alert('請確認信箱或稍後再試。')}};
   </script></body>`);
  if(!html.includes('fbAuth && !isSettingsPasswordRemembered()')||!html.includes('id="playerGrantTab"'))throw Error('Check compatibility build');
 }
 // Keep the embedded guide intact and reuse its existing back navigation.
 const inject=(from,to)=>{
  if(!html.includes(from))throw Error('Missing challenge anchor');
  html=html.replace(from,()=>to);
 };
 const anchor='  function goBackOneLayer() {';
 inject(anchor,fs.readFileSync('challenge-nav.js','utf8')+'\n'+anchor);
 inject('  startMusic();\n\n  requestAnimationFrame', '  if(!document.body.classList.contains("chDock"))startMusic();\n\n  requestAnimationFrame');
 inject('  await primeGameAudio();\n  window.__birdGuideGameLayerEntered = false;', '  primeGameAudio().catch(()=>{});\n  window.scrollTo(0,0);\n  window.__birdGuideGameLayerEntered = false;');
 inject('function stopCaptureGame() {','let captureGeneration=0;\nfunction stopCaptureGame() {\n  captureGeneration++;clearTimeout(birdNext);');
 inject('function startCaptureGame(bird) {\n  stopCaptureGame();','function startCaptureGame(bird) {\n  stopCaptureGame();\n  const generation=captureGeneration;');
 inject('      const box = document.getElementById("viewfinderBox");','      if(generation!==captureGeneration)return;\n      const box = document.getElementById("viewfinderBox");');
 inject('            birdPos = { x: Math.random() * (curBoxW','            if(generation!==captureGeneration)return;\n            birdPos = { x: Math.random() * (curBoxW');
 inject('let GAME_MODE = "explain";','let birdNext,rqNext;\nlet GAME_MODE = "explain";');
 inject('setTimeout(renderQuiz, 700);','birdNext=setTimeout(renderQuiz, 700);');
 inject('setTimeout(renderRqQuestion, 700);','rqNext=setTimeout(renderRqQuestion, 700);');
 inject('function stopRqTimer() {','function stopRqTimer() {\n  clearTimeout(rqNext);');
 if(active){
  // Editor submissions use the dedicated profile created by api/editor.js.
  inject('rows.push({docId:doc.id, ...data})','rows.push({...data, docId:doc.id})');
  inject('return player.accountType==="member"?"共用會員"', `if (player.ownerUid?.startsWith?.("ep_") && player.docId==="__editor_"+player.ownerUid) return "編審會員";
  return player.accountType==="member"?"正式會員"`);
  inject(`<span>共用會員 '+all.filter(p=>p.accountType==="member").length+'</span>`,
    `<span>正式會員 '+all.filter(p=>accountTypeText(p)==="正式會員").length+'</span><span>編審會員 '+all.filter(p=>accountTypeText(p)==="編審會員").length+'</span>`);
  const begin=html.indexOf('async function assertOwnBirdfriendRecord('),end=html.indexOf('document.getElementById("playerPortalSubmit")?.addEventListener',begin);
  if(begin<0||end<begin)throw Error('Missing submission form');
  const scoped=html.slice(begin,end)
   .replace(/async function (assertOwnBirdfriendRecord|deleteBirdfriendOwnPhoto|readBirdfriendGameScore|renderBirdfriendMemberStats|refreshDailyQuotaDisplay|loadBirdfriendMyPhotos)\([^)]*\) *\{/g,s=>s+'\n const {db,fbAuth,fbStorageRef,playerPortalSession}=Member.photoContext();');
  html=html.slice(0,begin)+scoped+html.slice(end);
  inject('const btn = document.getElementById("birdfriendPhotoUploadBtn");\n  const file =', 'const {db,fbAuth,fbStorageRef,playerPortalSession}=Member.photoContext();\n  const btn = document.getElementById("birdfriendPhotoUploadBtn");\n  const file =');
  inject('originalStoragePath,photoStyle:selectedPhotoStyle}});','originalStoragePath,photoStyle:selectedPhotoStyle}},false,fbAuth);');
  inject('async function backToHome() {','async function backToHome() {\n  Member.exitEditorPhoto();');
  inject('await renderBirdfriendMemberStats(rows.length);','if(playerPortalSession!==Member.photoContext().playerPortalSession)return; await renderBirdfriendMemberStats(rows.length);');
  inject('/members.js?v=7.7','/members.js?v=8.1.5');
  inject('</head>','<style id="homeGridCSS">'+homeGridCSS()+'</style><link rel="preload" href="/members.js?v=8.1.5" as="script"></head>');
  inject('<div id="mh"><button id="mAccount">會員登入／註冊</button><button id="mBoard">鳥友留言板</button></div>','');
  inject('id="modeSelect">','id="modeSelect"><button type="button" id="mAccount">會員註冊／登入</button><button type="button" id="mBoard">鳥友留言板<small>（請先註冊）</small></button>');
  inject('>遊戲開始<small>', '>探索挑戰<small>');
  inject('id="mainSoundToggle"><span aria-hidden="true">♪</span>&nbsp; 聲音開</button>',`id="mainSoundToggle" aria-pressed="true">聲音開</button>
  <script>try{if(localStorage.getItem('birdGuideMasterSoundEnabled')==='0'){
    const sound=document.getElementById('mainSoundToggle');sound.textContent='聲音關';sound.setAttribute('aria-pressed','false')
  }}catch{}</script>`);
  inject('btn.textContent = masterSoundEnabled ?', "btn.setAttribute('aria-pressed',String(masterSoundEnabled));btn.textContent = masterSoundEnabled ?");
  inject('class="home-welcome-stage photo-active" id="homeWelcomeStage" aria-hidden="true"', 'class="home-welcome-stage photo-active show" id="homeWelcomeStage" aria-hidden="false"');
  inject('<div id="bird-list-panel">','<div id="bird-list-panel" style="display:none">');
  inject("document.getElementById('playerPortalBtn').onclick=()=>{gallerySubmissionTarget=null;Member.open('photo')};",'');
  inject('每張投稿須經管理員確認才會公開','每張投稿須經編審或管理員確認才會公開');
  inject('<h2 class="portal-title">照片投稿</h2>',`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h2 class="portal-title">照片投稿</h2><button type="button" class="v65-gallery-mode-btn" id="photoMember">會員中心</button><button type="button" class="v65-gallery-mode-btn" id="photoHome">回首頁</button></div>`);
  inject('<div id="birdfriendAuthStatusBar"','<button type="button" class="v65-gallery-mode-btn" id="photoEditor" style="margin-bottom:10px">用編審帳號投稿</button><div id="birdfriendAuthStatusBar"');
  inject("document.getElementById('playerPortalBackBtn').onclick=backPlayerPortalOneLayer;",`document.getElementById('playerPortalBackBtn').onclick=backPlayerPortalOneLayer;
  document.getElementById('photoHome').onclick=backPlayerPortalOneLayer;
  document.getElementById('photoMember').onclick=()=>Member.open('center');`);
  inject('setTimeout(() => document.getElementById("playerUploadPanel")?.scrollIntoView({behavior:"smooth", block:"start"}), 50);','syncBirdfriendCategoryUI();');
  inject('遊戲解說<small>認識鳥類與生態','快速瀏覽<small>搜尋鳥名或編號');
  inject(' const mode=btn.dataset.mode;primeEmbeddedMusic();',` const mode=btn.dataset.mode;
 if(mode==='explain'){
  hideHomeWelcome();window.__birdGuideGameLayerEntered=true;
  v65GalleryMode='quick';
  document.getElementById('galleryQuickSearch').value='';
  showGallery(true);
  document.getElementById('galleryListPanel').scrollIntoView({block:'start'});
  window.birdReady.then(()=>{
   if(fromHomeGallery&&document.getElementById('view-gallery').classList.contains('active'))setV66GalleryCategory(v66GalleryCategory,false);
  });
  return;
 }
 primeEmbeddedMusic();`);
  inject('function showGallery() {',`let fromHomeGallery=false;
function showGallery(home=false) {
  fromHomeGallery=home;
  document.getElementById("galleryBackBtn").textContent=home?"← 返回首頁":"← 返回選單";`);
  inject('document.getElementById("galleryBackBtn").onclick = () => showChallengeMenu();','document.getElementById("galleryBackBtn").onclick = () => fromHomeGallery ? backToHome() : showChallengeMenu();');
  inject('      } else showChallengeMenu();\n      return;\n    }\n    if (active.id === "view-challenge-menu")','      } else document.getElementById("galleryBackBtn").click();\n      return;\n    }\n    if (active.id === "view-challenge-menu")');
  inject('button.onclick = () => showGalleryDetail(bird.id);','button.onclick = () => {window.__galleryReturnScrollY=window.scrollY;showGalleryDetail(bird.id)};');
 }
 if(active){
  inject('    currentAdminUser = credential.user;', "    currentAdminUser = credential.user; window.countBirdVisit?.('login');");
  inject('<script src="/members.js',`<script>
  (()=>{
    const counter=document.getElementById('birdVisits');
    let shown=-1;
    window.countBirdVisit=async event=>{
      try{
        const response=await fetch('/api/traffic',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({event}),cache:'no-store',credentials:'omit',keepalive:true});
        if(!response.ok)return;
        const {total}=await response.json();
        if(!Number.isSafeInteger(total)||total<=shown)return;
        shown=total;
        counter.textContent=String(total).padStart(5,'0');
        counter.setAttribute('aria-label','累計瀏覽與登入 '+total+' 次');
      }catch{}
    };
    const view=()=>window.countBirdVisit('view');
    if(document.prerendering)document.addEventListener('prerenderingchange',view,{once:true});
    else view();
  })();
  </script><script src="/members.js`);
 }
 if(active)html=require('./field-guide.cjs')(html);
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 if(active){
  new vm.Script(fs.readFileSync('editor.js','utf8'));
  if(!html.includes('id="homeWelcomeStage"')||!html.includes('id="mAdminLogout"'))throw Error('Missing editorial anchors');
  html=html.replaceAll('V7.7','V8.1.5').replace('</head>','<link rel="stylesheet" href="/editor.css?v=8.0"></head>')
   .replace('</body>','<script src="/editor.js?v=8.1.2"></script></body>');
 }
 const mark = `<span id="birdVisits" title="累計瀏覽與登入"></span><div class="birdbook"><svg aria-hidden="true" viewBox="0 0 48 36" width="39" height="31"><path fill="currentColor" d="M1 2Q17 4 26 16Q28 8 45 3Q34 11 32 17Q36 15 39 18L47 19L39 21Q33 32 19 29L5 35L14 26L3 27L20 21Q17 13 1 2Z"/><path fill="#dfaa43" d="M7 5Q21 10 25 21Q17 17 7 5Z"/></svg><strong>飛鳥<i>Book</i></strong><span>（非鳥不可）</span></div>`;
 const brandStyle=`<style>
 #homeHero:not(.settings-mode){display:grid;grid-template-columns:minmax(0,1fr);min-height:0;background:#fffdf5}
 #homeHero:not(.settings-mode) .home-hero-content{display:contents}
 #homeHero:not(.settings-mode) .home-hero-overlay{display:none}
 #homeHero:not(.settings-mode) .home-hero-bg{position:static;grid-area:2/1;width:100%;height:auto;aspect-ratio:1100/619;object-fit:contain;transform:none}
 #birdVisits{display:none}
 #homeHero:not(.settings-mode) #birdVisits:not(:empty){display:block;grid-area:2/1;z-index:1;place-self:end start;margin:0 0 2.6% 16%;transform:rotate(10deg);color:rgba(255,242,204,.76);text-shadow:0 1px 2px #36220e99;font:600 clamp(10px,2.8vw,12px)/1 ui-monospace,monospace;letter-spacing:.09em;pointer-events:none}
 .birdbook{grid-area:1/1;display:flex;align-items:center;justify-content:center;color:#12493e;gap:4px;padding:9px 0;line-height:1.15}
 .birdbook svg{width:clamp(29px,9vw,40px);height:auto}
 .birdbook strong{font:900 clamp(21px,6.6vw,31px)/1.18 "Noto Serif TC","Songti TC",serif}
 .birdbook i{color:#90500d;font:italic bold 1.1em/1 Georgia,serif;letter-spacing:-.04em;margin-left:2px}
 .birdbook span{font:800 clamp(12px,3.65vw,16px)/1.3 var(--font-sans);letter-spacing:.05em}
 #homeHero:not(.settings-mode) header.app-header{grid-area:3/1;padding:10px 6px 11px;box-sizing:border-box}
 #homeHero:not(.settings-mode) #heroTitle{font-size:clamp(16px,5vw,22px);line-height:1.35;color:#134b3c;text-shadow:none;margin:0;letter-spacing:.045em}
 #homeHero:not(.settings-mode) header.app-header p{margin:3px auto 0;text-shadow:none;line-height:1.45;letter-spacing:0}
 #homeHero:not(.settings-mode) header.app-header #heroSubtitle{font-size:clamp(9px,2.65vw,11px);letter-spacing:.11em;color:#805728}
 #homeHero:not(.settings-mode) #settingsBtn{position:absolute;right:1px;top:2px;width:40px;height:40px;background:transparent;color:#516b60;font-size:16px}
 #homeHero:not(.settings-mode) header.app-header .copyright-line{font-size:clamp(10px,2.9vw,12px);color:#58665e;border-top:1px solid #e6dfce;width:92%;padding-top:6px;margin-top:7px}
 #homeHero:not(.settings-mode) header.app-header .photo-rights{display:block;background:none;box-shadow:none;padding:0;color:#b01c27;font-size:clamp(12px,3.4vw,14px);font-weight:700}
 .settings-mode .birdbook{display:none}
 </style>`;
 html=html.replace('<header class="app-header">',mark+'<header class="app-header">').replace('</head>',brandStyle+'</head>');
 html=html.replace(/(<p class="photo-rights">[^\n]*?<\/p>)(\s*)(<p id="heroSubtitle">[^\n]*?<\/p>\s*<p class="copyright-line">[^\n]*?<\/p>)/,'$3$2$1');
 if(!/<p class="copyright-line">[^\n]*?<\/p>\s*<p class="photo-rights">/.test(html))throw Error('Check homepage credits order');
 if(!html.includes(mark))throw Error('Missing homepage brand');
 html=html.replace('App designed by Sam pksun.', 'App designed by Sam pksun 2026.');
 if(!html.includes('App designed by Sam pksun 2026.')||!html.includes('攝影者版權所有'))throw Error('Missing notice');
 fs.mkdirSync('dist',{recursive:true});
 fs.writeFileSync('dist/index.html',html);
 if(active){
  fs.copyFileSync('editor.css','dist/editor.css');
  const trackLogin=(file,anchor,code)=>{
   const src=fs.readFileSync(file,'utf8');
   if(src.split(anchor).length!==2)throw Error('Check login hook '+file);
   const result=src.replace(anchor,()=>code);
   new vm.Script(result);
   fs.writeFileSync('dist/'+file,result);
  };
  const memberLogin='const u=(await fbAuth.signInWithCustomToken(data.token)).user;';
  trackLogin('members.js',memberLogin,memberLogin+"window.countBirdVisit?.('login');");
  trackLogin('editor.js',"await start(await api('login',{id,password,keep}))",
   "const result=await api('login',{id,password,keep});window.countBirdVisit?.('login');await start(result)");
 }
 for(const file of ['robots.txt','sitemap.xml','favicon.ico','manifest.json','manifest.webmanifest','assets','images','icons','public','sw.js','service-worker.js'])if(fs.existsSync(file))fs.cpSync(file,'dist/'+file,{recursive:true});
 for(const file of fs.readdirSync('.'))if(/^(google[\w-]+\.html|[\w.-]+\.(png|webp|jpe?g|svg|ico|mp3))$/i.test(file))fs.copyFileSync(file,'dist/'+file);
 fs.writeFileSync('dist/release.json',JSON.stringify({version:active?'8.1.5':'7.7',membership:active?'unified':'legacy',commit:process.env.VERCEL_GIT_COMMIT_SHA?.slice(0,8)}));
}
build().catch(e=>{console.error('Build stopped:',e.code||'check configuration');process.exitCode=1});
