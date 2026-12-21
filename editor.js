'use strict';
(()=>{
 const el=(tag,txt='',cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=txt;return n};
 const add=(parent,tag,txt,cls)=>{const n=el(tag,txt,cls);parent.append(n);return n};
 const gate=add(document.getElementById('homeWelcomeStage'),'button','編審');gate.id='edGate';gate.type='button';
 gate.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 21 16 8M6 18v-6l9-9a4.25 4.25 0 0 1 6 6l-4 4h-4l2 2-3 3Z"/></svg>');
 const manage=el('button','編審管理');manage.type='button';document.getElementById('mAdminLogout').before(manage);
 const dialog=add(document.body,'dialog');dialog.id='ed8';dialog.setAttribute('aria-labelledby','edTitle');
 const head=add(dialog,'header'),brand=add(head,'div');
 add(brand,'small','鳥類圖鑑  /  V8.0');
 const title=add(brand,'h2');title.id='edTitle';
 const nav=add(dialog,'nav'),body=add(dialog,'section'),msg=add(dialog,'output');msg.setAttribute('aria-live','polite');
 const line=(p=body)=>add(p,'div','','line'),note=(t,p=body)=>add(p,'p',t,'info');
 const labels={name:'名稱',story:'解說內容','petData.breed':'品種','petData.sex':'性別','petData.age':'年齡','petData.diet':'食性','petData.talent':'特殊才華'};
 for(const c of CONDITIONS)labels['conditions.'+c.key]=c.label;
 let submitting=false;
 let adminMode=false,name='',busy=false,dirty=false,refresh=false;
 const canLeave=()=>!dirty||confirm('修改尚未儲存，確定離開？');
 async function run(fn){
  if(busy)return;
  busy=true;msg.textContent='處理中…';dialog.setAttribute('aria-busy','true');
  try{await fn();if(msg.textContent==='處理中…')msg.textContent=''}
  catch(e){msg.textContent=e.message||'連線失敗，請重試'}
  finally{busy=false;dialog.removeAttribute('aria-busy')}
 }
 function button(p,t,fn,cls=''){
  const n=add(p,'button',t,cls);n.type='button';n.onclick=()=>run(fn);return n
 }
 function field(p,t,type='text',value='',max=96){
  const l=add(p,'label',t),n=add(l,type==='area'?'textarea':'input');
  if(type!=='area')n.type=type;else n.rows=4;
  n.value=value;n.maxLength=max;n.autocomplete=type==='password'?'new-password':'off';return n
 }
 function tick(p,t,checked=false){
  const l=add(p,'label'),n=add(l,'input');n.type='checkbox';n.checked=checked;l.append(' '+t);return n
 }
 async function api(op,extra={}){
  const headers={'Content-Type':'application/json'};
  if(adminMode){
   if(!settingsUnlocked||!currentAdminUser||currentAdminUser.uid!==fbAuth.currentUser?.uid)throw Error('請重新登入管理員');
   headers.Authorization='Bearer '+await fbAuth.currentUser.getIdToken()
  }
  const r=await fetch('/api/editor',{method:'POST',headers,body:JSON.stringify({op,...extra}),signal:AbortSignal.timeout(24000)});
  const data=await r.json();
  if(r.status===401&&!adminMode)login();
  if(!r.ok)throw Error(data.error||'服務未就緒');return data
 }
 function screen(t,tab=''){
  title.textContent=t;dirty=false;nav.replaceChildren();body.replaceChildren();dialog.scrollTop=0;
  const tabs=adminMode?[['accounts','編審帳號',accounts],['history','編審紀錄',history]]:
   [['photo','待審投稿',()=>queue('photo')],['fix','修改建議',()=>queue('fix')],['history','編審紀錄',history],['profile','個人設定',profile]];
  if(tab)for(const [key,label,fn] of tabs)button(nav,label,()=>canLeave()&&fn(),key===tab?'':'light')
 }
 function open(isAdmin){
  adminMode=isAdmin;name='';screen(isAdmin?'編審管理':'編審工作台');dialog.showModal()
 }
 function close(){if(busy||!canLeave())return;dialog.close()}
 button(head,'關閉',()=>{},'light').onclick=close;
 dialog.oncancel=e=>{e.preventDefault();close()};
 dialog.onclose=()=>{
  body.replaceChildren();nav.replaceChildren();dirty=false;
  if(refresh){refresh=false;Promise.all([loadBirdsFromFirestore(),loadCommunityBirdsFromFirestore()]).then(()=>{
   if(settingsUnlocked){renderAdminList();loadSubmissionModeration()}
  }).catch(()=>{})}
 };
 async function submitPhoto(){
  const link=await api('photoToken');
  await Member.openEditorPhoto(link);submitting=false;dialog.close()
 }
 globalThis.editorSubmit=()=>run(async()=>{submitting=true;open(false);await start(await api('me'))});
 document.getElementById('photoEditor')?.addEventListener('click',()=>{if(canSwitch())globalThis.editorSubmit()});
 function canSwitch(){
  if(document.getElementById('birdfriendPhotoUploadBtn')?.disabled)return false;
  return !document.getElementById('birdfriendPhotoFile')?.files?.length||confirm('切換編審投稿將清除正在填寫的資料，確定切換？')
 }
 gate.onclick=()=>run(async()=>{submitting=false;open(false);await start(await api('me'))});
 manage.onclick=()=>run(async()=>{if(await requireAdminSession()){open(true);await accounts()}});
 async function start(d){
  if(d.login)return login();name=d.name;
  if(d.must)return profile(true,d.canSkip);if(submitting)return submitPhoto();await queue('photo')
 }
 function login(){
  screen(submitting?'編審登入 · 照片投稿':'編審登入');add(body,'p','使用管理員建立的編審帳號，無須另行註冊。');
  const id=field(body,'編審帳號','text','',32),pw=field(body,'密碼','password');
  id.autocomplete='username';pw.autocomplete='current-password';
  const keep=tick(body,'維持登入 7 天（限私人裝置）');
  const go=()=>startLogin(id.value,pw.value,keep.checked);
  async function startLogin(id,password,keep){await start(await api('login',{id,password,keep}))}
  button(body,submitting?'登入並投稿':'登入編審工作台',go);pw.onkeydown=e=>{if(e.key==='Enter')run(go)};id.focus()
 }
 function profile(must=false,canSkip=false){
  screen('個人設定',must?'':'profile');add(body,'h3',name);
  if(must&&canSkip){
   note('首次登入可沿用初始密碼。日後可到「個人設定」更改。');
   button(body,submitting?'暫時略過，進入投稿':'暫時略過，進入編審',async()=>{
    await api('skipInitial');if(submitting)return submitPhoto();await queue('photo')
   });
   add(body,'h3','或現在更改密碼');
  }else if(must)note('管理員重設密碼後，請先更換密碼。');
  const old=field(body,'目前密碼','password'),p=field(body,'新密碼（至少 10 字）','password'),c=field(body,'確認新密碼','password');
  old.autocomplete='current-password';
  button(body,'更新密碼',async()=>{
   if(!p.value||p.value!==c.value)throw Error('兩次新密碼需一致');
   await api('password',{old:old.value,password:p.value});login();note('密碼已更新，請使用新密碼登入。')
  });
  button(body,'登出編審',async()=>{await api('logout');login()},'light')
 }
 const when=t=>t?new Date(t).toLocaleString('zh-TW',{timeZone:'Asia/Taipei',hour12:false}):'';
 function pair(p,a,b,label='建議'){
  const box=add(p,'div','','pair');add(box,'p','原文\n'+(a||'未填'));add(box,'p',label+'\n'+(b||'未填'))
 }
 async function queue(kind,cursor=''){
  const fix=kind==='fix',title=fix?'修改建議':'待審投稿';
  screen(title,kind);const d=await api('queue',{kind,cursor});
  add(body,'p',name+' ・ '+(d.rows.length?'本頁 '+d.rows.length+' 件':'目前沒有待處理案件'));
  if(!fix)button(body,'我要投稿',submitPhoto,'light');
  for(const r of d.rows){
   const a=add(body,'article');
   add(a,'h3',(fix?labels[r.field]||'修正':r.pet?'寵鳥':'野鳥')+' ｜ '+(r.title||'未命名').slice(0,55));
   add(a,'p',[r.author||'未署名',when(r.at)].filter(Boolean).join(' · '));
   if(r.own){add(a,'p','本人投稿，待其他編審或管理員審核');continue}
   button(a,'開啟審查',async()=>detail(await api('detail',{id:r.id,kind})))
  }
  pages(cursor,d,cur=>queue(kind,cur))
 }
 function pages(cursor,d,fn){
  const row=line();button(row,cursor?'回第一頁':'重新整理',()=>fn(''),'light');
  if(d.more)button(row,'下一頁',()=>fn(d.rows.at(-1).cursor||d.rows.at(-1).id))
 }
 function detail(i){
  const final=adminMode,fix=i.kind==='fix',back=()=>final?history():queue(i.kind);
  screen(final?'管理員最終修正':fix?'審閱修改建議':'審閱投稿',final?'history':i.kind);
  button(body,'‹ 返回清單',()=>canLeave()&&back(),'light');
  add(body,'h3',i.fields.name||'未命名');
  if(i.author)add(body,'p',(fix?'建議者':'攝影者')+' · '+i.author);
  if(/^https:\/\/firebasestorage\.googleapis\.com\//.test(i.image)){
   const img=add(body,'img');img.alt='審查照片';img.src=i.image;img.referrerPolicy='no-referrer'
  }else if(!fix&&!final)note('無法預覽此照片，請交由管理員確認。');
  if(fix){
   add(body,'h3',labels[i.field]||'欄位已失效');pair(body,i.before,i.after);
   add(body,'p','建議原因 ｜ '+i.reason);
   if(!i.ok)note('原文已變更、欄位無效或已下架，禁止覆寫。現有內容為 '+(i.fields[i.field]||'空白'))
  }else if(!i.pet)add(body,'p','多項答案請用頓號「、」分隔。原攝影者署名會保留。');
  const inputs={};
  if(!fix||i.ok)for(const [k,v] of Object.entries(i.fields)){
   if(fix&&k!==i.field)continue;
   const caption=k==='name'?(i.pet?'小名':'鳥名'):labels[k];
   const n=field(body,fix?'核定內容（可修改）':caption,k==='story'||fix?'area':'text',fix?i.after:v,k==='story'?2000:k==='name'?120:300);
   n.oninput=()=>dirty=true;inputs[k]=n
  }
  const memo=field(body,'審查備註（內部紀錄）','area','',500);memo.rows=2;memo.oninput=()=>dirty=true;
  async function save(yes){
   const changes={};
   if(yes)for(const [k,n] of Object.entries(inputs))if(fix||n.value!==n.defaultReviewValue)changes[k]=n.value;
   const act=final?(yes?'儲存最終修正':'撤回已公布投稿'):yes?'核准並立即公布':fix?'不採用建議':'退回投稿';
   if(!confirm('確定'+act+'？'+(!yes&&dirty?'未公布的內容修改將捨棄。':'')))return;
   const payload={version:i.version,note:memo.value,changes};
   if(final)await api('finalSave',{...payload,cursor:i.cursor,withdraw:!yes});
   else await api('decide',{...payload,id:i.id,kind:i.kind,decision:yes?'publish':'reject'});
   refresh=true;dirty=false;await back();msg.textContent='已完成 · '+act
  }
  for(const n of Object.values(inputs))n.defaultReviewValue=n.value;
  const row=line();
  if(!final||i.collection==='birdfriendPhotos')button(row,final?'撤回公布':fix?'不採用':'退回投稿',()=>save(false),'red');
  if(final||i.ok&&(fix||i.image.startsWith('https://firebasestorage.googleapis.com/')))button(row,final?'儲存最終修正':'核准並立即公布',()=>save(true))
 }
 async function history(cursor=''){
  screen('編審紀錄','history');
  const d=await api(adminMode?'adminHistory':'history',{cursor});
  if(!d.rows.length)add(body,'p','尚無編審紀錄。');
  for(const h of d.rows){
   const a=add(body,'article');
   add(a,'h3',h.title+' · '+(h.decision==='withdraw'?'撤回':h.decision==='publish'?'已公布':'未採用'));
   add(a,'p',({photo:'投稿',fix:'修正建議',final:'最終修正'})[h.kind]+' ｜ '+h.actor+' · '+when(h.at));
   if(h.note)add(a,'p',h.note);
   const box=add(a,'details');add(box,'summary','檢視修改前後');
   if(h.field){add(box,'p',labels[h.field]||'原建議');pair(box,h.original,h.suggested)}
   for(const [k,v] of Object.entries(h.before))if(v||h.after[k]){
    add(box,'h3',labels[k]||k);if(v===h.after[k])add(box,'p',v);else pair(box,v,h.after[k],'公布內容')
   }
   if(adminMode&&h.decision==='publish')button(a,'修正目前公布內容',async()=>detail({...await api('finalOpen',{cursor:h.cursor}),cursor:h.cursor,collection:h.collection}),'light')
  }
  pages(cursor,d,history)
 }
 async function accounts(){
  screen('編審管理','accounts');
  button(body,'＋ 建立編審帳號',()=>accountForm());
  const d=await api('accounts');
  if(!d.rows.length)add(body,'p','尚未建立編審帳號。');
  for(const a of d.rows){
   const box=add(body,'article');add(box,'h3',a.name+' · '+a.id);
   add(box,'p',!a.active?'已停用':a.must?(a.passwordReason==='reset'?'待更換重設密碼':'待完成首次登入'):a.passwordReason==='deferred'?'使用中 · 沿用初始密碼':'使用中');
   const row=line(box);button(row,'重設密碼',()=>accountForm(a),'light');
   button(row,a.active?'停用':'恢復',async()=>{
    if(!confirm('確定'+(a.active?'停用':'恢復')+' '+a.name+'？舊登入將失效。'))return;
    await api('manage',{action:a.active?'disable':'enable',id:a.id});await accounts()
   },a.active?'red':'')
  }
 }
 function accountForm(a){
  screen(a?'重設編審密碼':'建立編審帳號','accounts');
  const user=a?null:field(body,'帳號（3–32 個英數字，可含 . _ -）','text','',32);
  const nick=a?null:field(body,'編審姓名或暱稱','text','',40);
  if(a)add(body,'h3',a.name+' · '+a.id);
  const pw=field(body,'初始密碼（至少 10 字）','password'),repeat=field(body,'確認初始密碼','password');
  note(a?'重設後原登入立即失效，下次登入須更換密碼。':'請私下交付初始密碼。首次登入可選擇稍後更改。');
  button(body,a?'確認重設':'建立帳號',async()=>{
   if(!pw.value||pw.value!==repeat.value)throw Error('兩次密碼需一致');
   if(a&&!confirm('確定重設 '+a.id+' 的密碼？'))return;
   await api('manage',{action:a?'reset':'create',id:a?a.id:user.value,name:nick?.value,password:pw.value});await accounts()
  });button(body,'取消',accounts,'light')
 }
})();
