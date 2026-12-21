'use strict';
const Member=(()=>{
 const $=id=>document.getElementById(id), dialog=$('memberDialog'),body=$('mBody'),status=t=>$('mStatus').textContent=t;
 const dayMs=86400000,taipeiOffset=8*3600000;
 const localDay=ms=>Math.floor((ms+taipeiOffset)/dayMs);
 function joinedAt(value,user){
  let t=value?.toMillis?.()??(value?.seconds!=null?value.seconds*1000:value);
  if(typeof t==='string')t=Date.parse(t);
  if(!Number.isFinite(t)||t<=0)t=Date.parse(user?.metadata?.creationTime);
  return Number.isFinite(t)&&t>0?t:null;
 }
 function dayText(){
  if(!session?.joined)return '';
  return 'Day'+Math.max(1,localDay(Date.now())-localDay(session.joined)+1);
 }
 function identity(tag,id){
  const line=label(tag,'','memberIdentity');
  line.append(label('span',id,'memberName'));
  if(dayText())line.append(label('span',' · '+dayText(),'memberDay'));
  return line;
 }
 let midnightTimer;
 function updateDays(){
  clearTimeout(midnightTimer);
  if(!hasDOM||!session?.joined)return;
  const text=' · '+dayText();
  for(const el of document.querySelectorAll('.memberIdentity .memberDay'))el.textContent=text;
  midnightTimer=setTimeout(updateDays,dayMs-((Date.now()+taipeiOffset)%dayMs)+50);
 }
 function homeMember(id){
  const account=$('mAccount'),board=$('mBoard');
  account.textContent=id?'會員中心':'會員註冊／登入';
  if(id)account.append(identity('small',id));
  board.textContent='鳥友留言板';
  if(!id)board.append(label('small','（請先註冊）'));
 }
 function layoutHome(){
  const grid=$('modeSelect'),sound=$('mainSoundToggle');
  homeMember();
  if(!grid?.prepend)return;
  const challenge=grid.querySelector('[data-mode="challenge"] .home-action-copy');
  if(challenge)challenge.firstChild.textContent='探索挑戰';
  grid.prepend($('mAccount'),$('mBoard'));
  $('mh').remove();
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
  const sync=()=>sound.setAttribute('aria-pressed',String(sound.textContent.includes('開')));
  sync();
  new MutationObserver(sync).observe(sound,{childList:true,characterData:true,subtree:true});
  const css=document.createElement('style');
  css.textContent=`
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
  document.head.append(css);
 }
 const keep='bird77remember',caseKey='bird77case',lastName='bird77name';
 for(const k of ['birdGuideChallengeSessionV4','birdGuideRememberChallengeLogin','birdGuidePendingPlayerIdV4'])localStorage.removeItem(k);
 let intent='center',session=null,busy=false;
 const authReady=new Promise(resolve=>{if(!fbAuth)return resolve();const off=fbAuth.onAuthStateChanged(()=>{resolve();off()})});
 const tip=e=>e.code?'無法完成，請檢查連線、信箱格式或稍後重試。':e.message;
 const label=(tag,s,cls='')=>{let n=document.createElement(tag);n.textContent=s;n.className=cls;return n};
 layoutHome();
 function button(box,s,fn,soft=true){
  const n=label('button',s,soft?'soft':'');n.type='button';n.onclick=()=>run(fn);box.append(n);return n;
 }
 async function run(fn){
  if(busy)return;busy=true;status('');
  const submit=body.querySelector('button[type=submit]');if(submit)submit.disabled=true;
  try{await fn()}catch(e){if(dialog.open)status(tip(e));else alert(tip(e))}
  finally{if(submit)submit.disabled=false;busy=false}
 }
 // Only request unread flags. Opening the actual thread marks it read.
 let seq=0,seenAs='',unreadIds=[],memberNew=false,guestNew=false,chatFocus=null;
 const hasDOM=!!document.head;
 function badge(n,on){
  if(!n||!hasDOM)return;
  n.classList.toggle('newBirdMail',on);
  const prev=n.querySelector('.birdMailText');
  if(on&&!prev)n.append(label('small','有新留言','birdMailText'));
  if(!on)prev?.remove();
 }
 function paint(){
  if(!hasDOM)return;
  const staff=unreadIds.length>0,show=memberNew||(!session&&guestNew);
  badge($('mInboxBtn'),staff);
  const home=$('mBoard');
  if(show)home.querySelector('small:not(.birdMailText)')?.remove();
  badge(home,show);
  if(!show&&!session&&!home.querySelector('small'))home.append(label('small','（請先註冊）'));
  badge($('mCenterMail'),memberNew);badge($('mLocalCase'),guestNew);
  badge($('mRecoveryMail'),guestNew);badge($('mInboxRefresh'),staff);
  if(chatFocus){
   const on=unreadHere(chatFocus);
   badge($('mUpdateThread'),on);badge($('mInboxBack'),staff);
   if($('mReadNow'))$('mReadNow').hidden=!on;
  }
  for(const n of document.querySelectorAll('#mInbox [data-thread]'))badge(n,unreadIds.includes(n.dataset.thread));
 }
 function context(){
  const uid=fbAuth?.currentUser?.uid;
  if(uid&&currentAdminUser?.uid===uid&&settingsUnlocked)return 'a'+uid;
  if(uid&&session?.uid===uid)return 'm'+uid;
  return ''
 }
 function unreadHere(args){
  return args.rid?unreadIds.includes(args.rid):args.secret?guestNew:memberNew;
 }
 function markDisplayed(args){
  ++seq;
  if(args.rid)unreadIds=unreadIds.filter(id=>id!==args.rid);
  else if(args.secret)guestNew=false;
  else memberNew=false;
  paint();
 }
 async function poll(){
  if(!hasDOM||document.hidden)return;
  const key=context(),secret=localStorage.getItem(caseKey),stamp=++seq;
  if(seenAs!==key){seenAs=key;unreadIds=[];memberNew=guestNew=false;paint()}
  const staff=key.startsWith('a');
  const [u,g]=await Promise.all([
   key?api('unread').catch(()=>null):{},
   secret&&!staff?api('unread',{secret},true).catch(()=>null):{}
  ]);
  if(seq!==stamp||key!==context()||secret!==localStorage.getItem(caseKey))return;
  if(u){unreadIds=u.ids||[];memberNew=!!u.unread}
  if(g)guestNew=!!g.unread;
  paint();
  // Only follow new messages while the reader is at the end of this conversation.
  const talk=$('mtalk');
  if(!busy&&dialog.open&&chatFocus&&unreadHere(chatFocus)&&talk&&document.hasFocus()
    &&!document.hidden&&talk.scrollHeight-talk.clientHeight-talk.scrollTop<=8
    &&!$('mNote')?.value&&$('mNote')!==document.activeElement&&!$('mNew')){
   await run(()=>chat(chatFocus,'',true));
  }
 }
 if(hasDOM){
  const css=label('style',`
   .memberIdentity{display:flex;align-items:baseline;justify-content:center;min-width:0}
   .memberIdentity .memberName{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
   .memberIdentity .memberDay{flex:none;white-space:pre;font-variant-numeric:tabular-nums}
   #memberDialog .memberIdentity{justify-content:flex-start}
   #memberDialog .memberDay{color:#22644e;font-size:.86em}
   #modeSelect #mBoard.newBirdMail,#mInboxBtn.newBirdMail,#memberDialog button.newBirdMail,#memberDialog #mReadNow{
    background:#b4232c!important;color:#fff!important;border-color:#991925!important;
    box-shadow:0 2px 7px #93102130;--ink:white;--tile:#b4232c;--edge:#991925}
   #mBoard.newBirdMail::before{color:white}
   .newBirdMail .birdMailText{display:block;color:#fff!important;font:800 13px/1.45 var(--font-sans);letter-spacing:.06em}
   #memberDialog #mReadNow{margin:6px 0;width:100%;min-height:40px}
   #memberDialog #mReadNow[hidden]{display:none!important}
  `);document.head.append(css);
  for(const id of ['mBoard','mInboxBtn'])$(id).setAttribute('aria-live','polite');
  new MutationObserver(()=>poll()).observe($('homeHero'),{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',()=>{updateDays();poll()});
  window.addEventListener('pageshow',()=>{updateDays();poll()});
  window.addEventListener('storage',e=>{if(e.key===caseKey)poll()});
  setInterval(poll,25000);
  window.birdReady.then(()=>poll());
 }
 async function api(op,data={},publicCall=false,auth=fbAuth){
  const headers={'Content-Type':'application/json'};
  if(!publicCall){if(!auth.currentUser)throw Error('請先登入');headers.Authorization='Bearer '+await auth.currentUser.getIdToken()}
  const r=await fetch('/api/member',{method:'POST',headers,body:JSON.stringify({op,...data}),cache:'no-store'});
  const result=await r.json().catch(()=>({error:'會員服務尚未部署或連線失敗'}));
  if(!r.ok||result.error)throw Error(result.error||'請稍後重試');
  return result;
 }
 function page(title,html=''){
  chatFocus=null;$('mTitle').textContent=title;body.innerHTML=html;status('');
  if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 }
 function form(submit,fn){
  const f=body.querySelector('form'),btn=label('button',submit);btn.type='submit';f.append(btn);
  f.onsubmit=e=>{e.preventDefault();return run(fn)};
 }
 const row=box=>{const el=label('div','','btRow');box.append(el);return el};
 const field=(id,title,type='text',auto='off',required=true)=>'<label>'+title+'<input id="'+id+'" type="'+type+'" maxlength="'+(type==='password'?96:type==='email'?254:24)+'" autocomplete="'+auto+'" '+(required?'required':'')+'></label>';
 const pair=()=>field('mNew','新密碼（至少 8 字）','password','new-password')+field('mRepeat','再次輸入新密碼','password','new-password');
 function newPassword(){const p=$('mNew').value;if(p.length<8||p!==$('mRepeat').value)throw Error('兩次密碼須一致且至少 8 字');return p}
 const legacy='<details><summary>舊帳號或同名帳號</summary><label>原帳號來源<select id="mKind"><option value="auto">自動判別</option><option value="bird">原照片投稿</option><option value="game">原遊戲</option></select></label>'+field('mRename','同名時改用新登入名稱（選填）','text','off',false)+'</details>';
 function forget(){
  if($('view-player-portal').classList.contains('active'))backPlayerPortalOneLayer();
  resetBirdfriendUploadForm();
  $('birdfriendAuthStatusBadge').textContent='未登入';
  session=null;playerPortalSession=null;currentPlayerId=null;currentAnswered={};totalScore=0;
  v59PkCache.clear();updateChallengeAccountBar();homeMember();updateDays();poll();
  $('playerUploadPanel').style.display='none';$('playerProfileFields').style.display='none';
  $('birdfriendMyPhotos')?.replaceChildren();
 }
 async function restore(force=false){
  await authReady;const u=fbAuth?.currentUser;
  if(session&&u?.uid!==session.uid)forget();
  if(!u||localStorage.getItem('bird77uid')!==u.uid&&session?.uid!==u.uid&&sessionStorage.getItem('bird77uid')!==u.uid)return null;
  const m=await api('me');if(m.uid!==fbAuth.currentUser?.uid)throw Error('帳號已切換，請重試');
  const fresh=session?.uid!==u.uid||force;
  const snap=await db.collection('players').doc(m.doc).get({source:'server'}),d=snap.data();
  if(fbAuth.currentUser?.uid!==u.uid)throw Error('帳號已切換，請重試');
  if(!d||d.ownerUid!==u.uid||d.accountStatus!=='approved')throw Error('會員資料尚未就緒');
  session={...m,joined:joinedAt(d.createdAt,u)};currentPlayerId=m.id;playerPortalSession={uid:u.uid,id:m.doc};
  if(fresh){
   currentAnswered=d.progress||{};
   for(const [id,v] of Object.entries(d.birdsDone||{}))if(v){currentAnswered[id+'_done']=true;currentAnswered[id+'_captured']=true}
   recalculateTotalScore();updateChallengeAccountBar();
  }
  homeMember(m.id);updateDays();paint();if(fresh)poll();return d;
 }
 let editorPhoto=null;
 function photoContext(){return editorPhoto||{db,fbAuth,fbStorageRef,playerPortalSession}}
 function exitEditorPhoto(){
  const old=editorPhoto;if(!old)return;
  editorPhoto=null;
  old.fbAuth.signOut().catch(()=>{}).finally(()=>old.app.delete().catch(()=>{}));
  resetBirdfriendUploadForm();
  $('birdfriendMyPhotos').replaceChildren();
  $('playerUploadPanel').style.display='none';
  $('photoMember').hidden=false;
  $('photoEditor').hidden=false;
  setBirdfriendAuthState(false);
 }
 async function openEditorPhoto(link){
  const app=firebase.initializeApp(FIREBASE_CONFIG,'submission-'+Date.now());
  try{
   const auth=app.auth();
   await auth.setPersistence('none');
   const {user}=await auth.signInWithCustomToken(link.token);
   if(user.uid!==link.uid)throw Error('請重新登入編審');
   const store=app.firestore(),storage=app.storage().ref();
   const p=(await store.collection('players').doc(link.doc).get({source:'server'})).data();
   if(p?.ownerUid!==user.uid||p.accountStatus!=='approved')throw Error('無法開啟編審投稿');
   exitEditorPhoto();
   editorPhoto={app,db:store,fbAuth:auth,fbStorageRef:storage,playerPortalSession:{uid:user.uid,id:link.doc}};
   hideHomeWelcome();stopCaptureGame();stopRqTimer();setChallengeInteractionLock(false);window.__birdGuideGameLayerEntered=true;
   document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
   $('view-player-portal').classList.add('active');
   resetBirdfriendUploadForm();
   $('playerUploadPanel').style.display='block';
   $('playerProfileFields').style.display=$('playerPortalSubmit').style.display='none';
   $('photoMember').hidden=$('photoEditor').hidden=true;
   setBirdfriendAuthState(true);
   $('birdfriendAuthStatusBadge').textContent='編審投稿 · '+link.name;
   setPlayerPortalStatus('照片將以「'+link.name+'」署名，由其他編審或管理員審核。','ok');
   $('birdfriendMyPhotos').replaceChildren();
   if(gallerySubmissionTarget)applyGallerySubmissionTarget();else syncBirdfriendCategoryUI();
   loadBirdfriendMyPhotos();$('view-player-portal').scrollIntoView({block:'start'});
  }catch(e){if(editorPhoto?.app===app)exitEditorPhoto();else await app.delete().catch(()=>{});throw e}
 }
 function photoEntry(){
  gallerySubmissionTarget=null;
  return enter('photo');
 }
 $('playerPortalBtn').onclick=()=>run(photoEntry);
 async function enter(where){
  intent=where;
  let d;
  if(where==='photo'){
   page('照片投稿','<p role="status">正在確認會員資料…</p>');
   let timer;
   try{
    d=await Promise.race([restore(),new Promise((_,reject)=>{
     timer=setTimeout(()=>reject(Error('讀取逾時，請確認網路後再試。')),15000);
    })]);
   }catch(e){
    button(row(body),'重新載入',()=>enter('photo'));
    throw e;
   }finally{clearTimeout(timer)}
  }else d=await restore();
  if(!d){if(where==='board')return boardStart();return login(false)}
  if(where==='board')return chat({});
  if(where==='center')return center();
  dialog.close();
  if(where==='game'){showChallengeMenu();return}
  hideHomeWelcome();stopCaptureGame();stopRqTimer();setChallengeInteractionLock(false);window.__birdGuideGameLayerEntered=true;
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  $('view-player-portal').classList.add('active');
  exitEditorPhoto();showPlayerProfile(session.doc,d,fbAuth.currentUser);
  $('birdfriendAuthStatusBadge').textContent='已登入 · '+session.id;
  $('view-player-portal').scrollIntoView({block:'start'});
 }
 function login(reg){
  page(reg?'建立鳥友帳號':intent==='photo'?'照片投稿 · 會員登入':'鳥友登入',(intent==='photo'?'<p>登入或完成註冊後，將直接開啟照片投稿。</p>':'')+'<p>一次登入，遊戲、照片投稿與留言板都能使用。</p><form>'+field('mUser','會員帳號','text','username')+(reg?pair()+field('mMail','找回密碼用信箱（選填）','email','email',false)+'<p>註冊完成即可使用。點選信中連結後才會綁定信箱，也可使用留言板找回。</p>':field('mPass','密碼','password','current-password')+legacy+'<div id="mUpgrade"></div>')+'<label><input type="checkbox" id="mPeek">顯示密碼</label><label><input id="mRemember" type="checkbox">維持登入</label></form>');
  if(!reg&&intent==='photo'){
   const ed=button(body,'用編審帳號投稿',()=>{dialog.close();window.editorSubmit()});
   ed.id='editorPhotoLogin';
   if(body.querySelector('form')?.before)body.querySelector('form').before(ed);
  }
  $('mUser').value=reg?'':localStorage.getItem(lastName)||'';
  $('mRemember').checked=localStorage.getItem(keep)!=='no';
  $('mPeek').onchange=()=>body.querySelectorAll('#mNew,#mRepeat,#mPass').forEach(i=>i.type=$('mPeek').checked?'text':'password');
  form(reg?'註冊並繼續':'登入',async()=>{
   const id=$('mUser').value.trim(),remember=$('mRemember').checked,mail=$('mMail')?.value.trim();
   const args=reg?{id,password:newPassword()}:{id,password:$('mPass').value,kind:$('mKind').value,newName:$('mRename').value.trim(),newPassword:$('mNew')?newPassword():undefined};
   if(fbAuth.currentUser&&!session&&!confirm('將切換目前登入身分。確定切換？'))return;
   status('處理中…');
   const data=await api(reg?'register':'login',args,true);
   if(data.upgrade){$('mUpgrade').innerHTML='<p>首次整合，請設定日後共用的密碼。</p>'+pair();$('mNew').focus();status('');return}
   await fbAuth.setPersistence(remember?'local':'session');
   const u=(await fbAuth.signInWithCustomToken(data.token)).user;
   localStorage.removeItem('bird77uid');sessionStorage.removeItem('bird77uid');
   (remember?localStorage:sessionStorage).setItem('bird77uid',u.uid);
   localStorage.setItem(keep,remember?'yes':'no');if(remember)localStorage.setItem(lastName,args.newName||id);else localStorage.removeItem(lastName);
   if(mail){try{await u.verifyBeforeUpdateEmail(mail);alert('已寄出綁定信，請到信箱確認。現在就能投稿。')}catch{alert('帳號已建立，綁定信未寄出。可稍後從會員中心重試。')}}
   await enter(intent);
  });
  const nav=row(body);button(nav,reg?'已有帳號，登入':'立即註冊',()=>login(!reg));button(nav,'重拾密碼',recovery);
 }
 function center(){
  page('會員中心');body.append(identity('h3',session.id),label('p',session.email?'找回信箱　'+session.email:'尚未綁定找回信箱'));
  const n=row(body);button(n,'探索挑戰',()=>enter('game'),false);button(n,'照片投稿',photoEntry,false);
  button(n,'鳥友留言板',()=>chat({})).id='mCenterMail';button(n,'重拾密碼',recovery).id='mRecoveryMail';paint();
  button(n,'綁定信箱',()=>{page('綁定找回信箱','<form>'+field('mMail','電子信箱','email','email')+'</form>');form('寄出確認信',async()=>{await fbAuth.currentUser.verifyBeforeUpdateEmail($('mMail').value.trim());status('請至信箱點選確認連結。若已登入很久，請重新登入後再試。')})});
  button(n,'合併舊遊戲成績',()=>{page('合併舊遊戲成績','<p>限尚未升級的舊遊戲帳號。保留目前帳號與照片，合併答題紀錄，同一鳥種只留目前會員的投票。合併後舊遊戲帳號停止使用。</p><form>'+field('mPass','目前會員密碼','password')+field('mGame','原遊戲 ID')+field('mOld','原遊戲密碼','password')+'</form>');
   form('驗證兩組帳密並合併',async()=>{if(!confirm('確認將舊遊戲成績併入目前會員？'))return;await api('merge',{password:$('mPass').value,gameId:$('mGame').value.trim(),gamePassword:$('mOld').value});await restore(true);saveProgress();center();status('合併完成')})});
  button(n,'登出',async()=>{await fbAuth.signOut();forget();dialog.close();location.reload()});
 }
 function boardStart(){
  page('鳥友留言板','<p>這裡是你和管理員的私人對話。忘記密碼也可以提出協助請求。</p>');
  const n=row(body);button(n,'登入並留言',()=>{intent='board';login(false)},false);button(n,'重拾密碼',recovery);
  resume(n);
 }
 function resume(n){const secret=localStorage.getItem(caseKey);if(secret){button(n,'查看本機找回案件',()=>chat({secret})).id='mLocalCase';paint()}}
 function recovery(){
  page('重拾密碼','<p>選擇找回方式。管理員不會索取舊密碼、驗證碼或新密碼。</p>');
  const nav=row(body);
  button(nav,'Email 通知',()=>{page('Email 通知','<form>'+field('mMail','已綁定的電子信箱','email','email')+'</form>');
   form('寄出重設連結',async()=>{await emailReset($('mMail').value.trim());status('若信箱已綁定，請查看收件匣與垃圾郵件。')})},false);
  resume(nav);
  button(nav,'留言給管理員',()=>{
   if(localStorage.getItem(caseKey)&&!confirm('新案件會取代本機舊案件的查看入口，確定繼續？'))return;
   page('一對一找回協助','<p>請說明狀況，勿留下密碼或證件。案件保留 7 天，請用本機同一瀏覽器查看回覆，期間請勿清除網站資料。</p><form>'+field('mUser','原會員帳號')+legacy+'<label>給管理員的留言<textarea id="mNote" required maxlength="800"></textarea></label></form>');
   $('mRename').parentElement.remove();
   form('送出私人留言',async()=>{const {secret}=await api('recover',{id:$('mUser').value.trim(),kind:$('mKind').value,body:$('mNote').value},true);localStorage.setItem(caseKey,secret);await chat({secret})});
  });
 }
 async function emailReset(email){
  try{await fbAuth.sendPasswordResetEmail(email)}catch(e){if(!['auth/user-not-found','auth/invalid-email'].includes(e.code))throw e}
 }
 async function chat(args,draft='',follow=false){
  const guest=!!args.secret,staff=!!args.rid,request=(op,d={})=>api(op,{...args,...d},guest);
  const x=await request('thread');
  if(follow){
   if(chatFocus!==args||!dialog.open)return;
   draft=$('mNote')?.value||'';
  }
  page(x.kind==='reset'?'重拾密碼 · 私人案件':'鳥友留言板 · 一對一','<h3 id="mWho"></h3><div id="mtalk"></div>');
  $('mWho').textContent=x.id;
  chatFocus=args;
  const refresh=()=>chat(args,$('mNote')?.value||'');
  const readNow=button(body,'有新留言 · 點此查看',refresh);readNow.id='mReadNow';readNow.hidden=true;
  if(hasDOM)$('mWho').after(readNow);
  if(!x.messages.length)$('mtalk').append(label('p','請在下方留言，由你與接手的管理員私下聯繫。'));
  for(const m of x.messages){
   const mine=(m.role==='admin')===staff;
   const a=label('section','',mine?'mine':'');a.append(label('small',(m.role==='admin'?'管理員':x.kind==='reset'?'申請人':'鳥友')+' · '+new Date(m.time).toLocaleString('zh-TW')),document.createTextNode(m.body));$('mtalk').append(a);
  }
  $('mtalk').scrollTop=$('mtalk').scrollHeight;
  if(x.state==='open'){
   body.insertAdjacentHTML('beforeend','<form><label>留言給'+(staff?'對方':'管理員')+'<textarea rows="2" required maxlength="800" id="mNote" placeholder="請勿傳送密碼或驗證碼"></textarea></label></form>');
   if(draft)$('mNote').value=draft;
   form('送出留言',async()=>{await request('post',{body:$('mNote').value});await chat(args)});
  }else if(x.state==='ready'&&x.expires>Date.now()){
   body.append(label('p','已核對身分，可在 '+new Date(x.expires).toLocaleTimeString('zh-TW')+' 前重設一次。'));
   if(guest){body.insertAdjacentHTML('beforeend','<form>'+pair()+'</form>');form('更新我的密碼',async()=>{await request('reset',{newPassword:newPassword()});localStorage.removeItem(caseKey);if(session){await fbAuth.signOut();forget()}intent='center';login(false);status('已更新，請用新密碼登入')})}
  }else body.append(label('p',x.state==='used'?'已完成重設':'案件已結束或逾時，請重新提出。'));
  const nav=row(body);button(nav,'更新對話',refresh).id='mUpdateThread';
  if(!staff&&!guest)button(nav,'重拾密碼',recovery).id='mRecoveryMail';
  if(staff){
   button(nav,'返回留言列表',inbox).id='mInboxBack';
   if(x.kind==='reset'&&['open','ready'].includes(x.state)){
    body.append(label('p','請先回覆申請人。必須經原有可信聯絡方式獨立核對身分，不能只憑帳號或對話確認。'));
    if(x.canApprove&&x.state==='open'&&x.messages.some(m=>m.role==='admin'))button(nav,'已核實，開放重設',async()=>{if(confirm('已透過原有可信管道確認本人？此裝置將可在 15 分鐘內重設密碼一次。')){await request('approve');await chat(args)}},false);
    button(nav,'結案／撤銷',async()=>{if(confirm('確定結案？')){await request('close');await inbox()}});
   }
  }
  markDisplayed(args);
 }
 async function inbox(){
  if(!await requireAdminSession())return;
  const {rows}=await api('inbox');page('鳥友留言板','<p>一般留言與重拾密碼分開處理，未讀優先，另列最近 150 筆。開啟案件後由你專人接手。</p><div id="mInbox"></div>');
  if(!rows.length)$('mInbox').textContent='還沒有留言';
  seq++;unreadIds=rows.filter(x=>x.unread).map(x=>x.rid);
  for(const x of rows){const item=button($('mInbox'),(x.kind==='reset'?'重拾密碼':'會員對話')+' · '+x.id+' · '+({closed:'結案',used:'完成',ready:'可重設',open:'對話中'}[x.state])+'\n'+new Date(x.last).toLocaleString('zh-TW'),()=>chat({rid:x.rid}),true);if(hasDOM)item.dataset.thread=x.rid}
  button(row(body),'重新整理',inbox).id='mInboxRefresh';paint();
 }
 $('mClose').onclick=()=>{if(!busy)dialog.close()};
 dialog.oncancel=e=>{if(busy)e.preventDefault()};
 dialog.onclose=()=>{if(!dialog.open){chatFocus=null;body.replaceChildren();status('');poll()}};
 $('mBoard').onclick=()=>run(()=>enter('board'));$('mAccount').onclick=()=>run(()=>enter('center'));
 $('mInboxBtn').onclick=()=>run(inbox);
 $('mAdminLogout').onclick=async()=>{localStorage.removeItem(SETTINGS_REMEMBER_KEY);localStorage.removeItem(SETTINGS_EMAIL_KEY);settingsUnlocked=false;await fbAuth.signOut();location.reload()};
 $('mAdminPeek').onclick=()=>{const p=$('settingsPasswordInput');p.type=p.type==='password'?'text':'password';$('mAdminPeek').textContent=p.type==='text'?'隱藏密碼':'顯示密碼'};
 $('mAdminReset').onclick=()=>run(async()=>{const mail=$('settingsEmailInput').value.trim();if(!mail)return alert('請先填入管理員信箱');await emailReset(mail);alert('若信箱已註冊，請查收重設信。')});
 $('switchChallengeAccountBtn').onclick=()=>run(()=>enter('center'));
 fbAuth?.onAuthStateChanged(u=>{if(session&&u?.uid!==session.uid){forget();if(dialog.open)dialog.close()}if(currentAdminUser&&u?.uid!==currentAdminUser.uid&&settingsUnlocked){settingsUnlocked=false;currentAdminUser=null;location.reload()}});
 window.birdReady.then(()=>restore()).catch(()=>{if(!session)homeMember()});
 return {api,photoContext,openEditorPhoto,exitEditorPhoto,open:where=>run(()=>enter(where)),contact:doc=>run(async()=>{if(await requireAdminSession())await chat(await api('contact',{doc}))})};
})();
