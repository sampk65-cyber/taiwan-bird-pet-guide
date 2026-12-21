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
 for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 if(active){
  new vm.Script(fs.readFileSync('editor.js','utf8'));
  if(!html.includes('id="homeWelcomeStage"')||!html.includes('id="mAdminLogout"'))throw Error('Missing editorial anchors');
  html=html.replaceAll('V7.7','V8.0').replace('</head>','<link rel="stylesheet" href="/editor.css?v=8.0"></head>')
   .replace('</body>','<script src="/editor.js?v=8.0"></script></body>');
 }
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
