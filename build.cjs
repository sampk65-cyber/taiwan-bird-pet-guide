const fs=require('node:fs'),vm=require('node:vm');
const {MEMBER_READY,FIREBASE_SERVICE_ACCOUNT,FIREBASE_WEB_API_KEY}=process.env;
const active=MEMBER_READY==='yes';
const full=fs.readFileSync('index.html','utf8');
function section(s,a,b){
 const i=s.indexOf(a),j=s.indexOf(b,i);
 if(i<0||j<0)throw Error('Missing release section '+a);
 return s.slice(i,j);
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
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 if(active){
  new vm.Script(fs.readFileSync('editor.js','utf8'));
  if(!html.includes('id="homeWelcomeStage"')||!html.includes('id="mAdminLogout"'))throw Error('Missing editorial anchors');
  html=html.replaceAll('V7.7','V8.0').replace('</head>','<link rel="stylesheet" href="/editor.css?v=8.0"></head>')
   .replace('</body>','<script src="/editor.js?v=8.0"></script></body>');
 }
 const mark = `<div class="birdbook"><svg aria-hidden="true" viewBox="0 0 48 36" width="39" height="31"><path fill="currentColor" d="M1 2Q17 4 26 16Q28 8 45 3Q34 11 32 17Q36 15 39 18L47 19L39 21Q33 32 19 29L5 35L14 26L3 27L20 21Q17 13 1 2Z"/><path fill="#dfaa43" d="M7 5Q21 10 25 21Q17 17 7 5Z"/></svg><strong>飛鳥<i>Book</i></strong><span>（非鳥不可）</span></div>`;
 const brandStyle=`<style>
 .home-hero:not(.settings-mode) .home-hero-content{background:linear-gradient(#fffdf1f2,rgba(255,253,241,.86) 39px,transparent 78px)}
 .birdbook{position:absolute;top:13px;left:0;width:100%;display:flex;align-items:center;justify-content:center;color:#12493e;gap:4px;line-height:1.15;pointer-events:none;text-shadow:0 1px 4px #fffef4}
 .birdbook strong{font:900 clamp(25px,7.6vw,35px)/1.18 "Noto Serif TC","Songti TC",serif}
 .birdbook i{color:#90500d;font:italic bold 1.1em/1 Georgia,serif;letter-spacing:-.04em;margin-left:2px}
 .birdbook span{font:800 clamp(14px,4vw,18px)/1.3 var(--font-sans);letter-spacing:.05em}
 .settings-mode .birdbook{display:none}
 </style>`;
 html=html.replace('<header class="app-header">',mark+'<header class="app-header">').replace('</head>',brandStyle+'</head>');
 if(!html.includes(mark))throw Error('Missing homepage brand');
 html=html.replace('App designed by Sam pksun.', 'App designed by Sam pksun 2026.');
 if(!html.includes('App designed by Sam pksun 2026.')||!html.includes('攝影者版權所有'))throw Error('Missing notice');
 fs.mkdirSync('dist',{recursive:true});
 fs.writeFileSync('dist/index.html',html);
 if(active)for(const file of ['members.js','editor.js','editor.css'])fs.copyFileSync(file,'dist/'+file);
 for(const file of ['robots.txt','sitemap.xml','favicon.ico','manifest.json','manifest.webmanifest','assets','images','icons','public','sw.js','service-worker.js'])if(fs.existsSync(file))fs.cpSync(file,'dist/'+file,{recursive:true});
 for(const file of fs.readdirSync('.'))if(/^(google[\w-]+\.html|[\w.-]+\.(png|webp|jpe?g|svg|ico|mp3))$/i.test(file))fs.copyFileSync(file,'dist/'+file);
 fs.writeFileSync('dist/release.json',JSON.stringify({version:active?'8.0':'7.7',membership:active?'unified':'legacy',commit:process.env.VERCEL_GIT_COMMIT_SHA?.slice(0,8)}));
}
build().catch(e=>{console.error('Build stopped:',e.code||'check configuration');process.exitCode=1});
