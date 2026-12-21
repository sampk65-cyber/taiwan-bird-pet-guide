'use strict';
const {createHash,randomBytes}=require('node:crypto');
const admin=require('firebase-admin');
const hash=x=>createHash('sha256').update(x).digest('hex');
const random=()=>randomBytes(32).toString('hex');
const requireOK=(ok,message='無法驗證身分或案件已失效')=>{if(!ok)throw Object.assign(new Error(message),{public:true})};
const text=(v,max=800)=>{requireOK(typeof v==='string'&&v.trim()&&v.length<=max,'請確認欄位與長度');return v.trim()};
const name=v=>{v=text(v,24).normalize('NFKC').trim();requireOK(v.length<=24&&!/[/\\<>"'&\x00-\x1f]|^__|^\.{1,2}$|^(constructor|prototype)$/i.test(v),'帳號請使用中英文或數字');return v};
const key=id=>hash(id.toLocaleLowerCase('zh-Hant'));
const game=id=>'__game__'+encodeURIComponent(id);
const strong=p=>{requireOK(typeof p==='string'&&p.length>=8&&p.length<=96&&!/^\s*$/.test(p),'密碼請設定 8 至 96 字');return p};
const healthy=p=>p&&!p.systemDocument&&!p.mergedInto&&['pending','approved',undefined].includes(p.accountStatus);
const hiddenEmail=u=>u.email?.endsWith('@players.lanyhbirds.invalid');
const duration=7*86400000;
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','private, no-store');
 if(req.method!=='POST'||!/^application\/json\b/.test(req.headers['content-type']||''))return res.status(405).end();
 try{
  requireOK(process.env.MEMBER_READY==='yes'&&process.env.FIREBASE_SERVICE_ACCOUNT&&process.env.FIREBASE_WEB_API_KEY,'會員服務尚未啟用，請聯絡管理員。');
  if(!admin.apps.length){
   const cred=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
   requireOK(cred.project_id==='lanyhbirds');
   admin.initializeApp({credential:admin.credential.cert(cred)});
  }
  const db=admin.firestore(),auth=admin.auth(),F=admin.firestore.FieldValue,now=Date.now();
  const ref=(c,k)=>db.collection(c).doc(k),read=async r=>(await r.get()).data();
  const priv=k=>ref('memberPrivate',k),profile=u=>priv('user_'+u),alias=id=>priv('id_'+key(id)),player=k=>ref('players',k);
  const ticket=id=>{requireOK(/^[a-f0-9]{64}$/.test(id));return ref('memberThreads',id)};
  const b=req.body,op=text(b.op,32),send=data=>res.json(data);
  const throttle=async(k,n,ms)=>{
   const r=priv('limit_'+hash(k));
   await db.runTransaction(async t=>{let v=(await t.get(r)).data();if(!v||v.end<=now)v={count:0,end:now+ms};
    requireOK(v.count<n,'操作太頻繁，請稍後再試');t.set(r,{...v,count:v.count+1})});
  };
  const ip=req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress||'unknown';
  await throttle('ip:'+ip,180,60000);
  const isAdmin=async u=>{const record=await read(ref('admins',u.uid));return u.customClaims?.admin===true||!!record&&record.active!==false};
  async function member(uid){
   const m=await read(profile(uid));requireOK(m&&!m.mergedInto);
   const p=await read(player(m.doc));requireOK(healthy(p)&&p.ownerUid===uid&&p.accountStatus==='approved','此會員無法使用，請聯絡管理員');
   return m;
  }
  async function verify(uid,password,legacy=false){
   requireOK(typeof password==='string'&&password.length>0&&password.length<=96);
   await throttle('verify:'+uid,15,600000);
   const u=await auth.getUser(uid);requireOK(!u.disabled&&u.email&&!await isAdmin(u));
   const check=async pw=>{
    const r=await fetch('https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key='+encodeURIComponent(process.env.FIREBASE_WEB_API_KEY),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:u.email,password:pw,returnSecureToken:true}),signal:AbortSignal.timeout(9000)});
    return r.ok&&(await r.json()).localId===uid;
   };
   requireOK(await check(legacy&&/^\d{4}$/.test(password)?'LanYH-game-'+password:password),'帳號或密碼不正確');
  }
  async function lookup(id,kind){
   const a=await read(alias(id));
   if(a&&kind!=='game'&&kind!=='bird')return a;
   const doc=kind==='game'?game(id):id,p=await read(player(doc));
   if(!p?.ownerUid||p.mergedInto||p.systemDocument)return null;
   const existing=await read(profile(p.ownerUid));
   if(existing?.doc===doc&&!existing.mergedInto)return existing;
   const u=await auth.getUser(p.ownerUid);
   const expected=kind==='game'?'g-'+hash('game:'+id.toLocaleLowerCase('zh-Hant')):'p-'+key(id);
   if(u.email!==expected+'@players.lanyhbirds.invalid')return null;
   return {uid:u.uid,doc,id,oldGame:kind==='game'};
  }
  async function activate(a,fresh=false){
   const r=player(a.doc),n=alias(a.id),pr=profile(a.uid);
   await db.runTransaction(async t=>{
    const [s,z,v]=await t.getAll(r,n,pr);const p=s.data();
    requireOK(!v.data()?.mergedInto);
    requireOK(!z.exists||z.data().uid===a.uid,'此名稱已有會員，請使用原帳號登入或聯絡管理員');
    if(fresh){const g=await t.get(player(game(a.id)));requireOK(!g.exists&&!s.exists&&!z.exists,'帳號已使用，請登入或改名')}
    else requireOK(healthy(p)&&p.ownerUid===a.uid,'帳號已停用或無法對應');
    const identity={id:a.id,doc:a.doc,uid:a.uid};
    t.set(n,identity);t.set(pr,identity);
    t.set(r,{...(fresh?{createdAt:F.serverTimestamp(),score:0,progress:{}}:{}),id:a.id,ownerUid:a.uid,accountType:'member',accountStatus:'approved',updatedAt:F.serverTimestamp(),setupCode:F.delete(),setupCodeExpiresAt:F.delete(),passwordSet:F.delete(),pin:F.delete()},{merge:true});
   });
  }
  if(['register','login','recover'].includes(op)){
   const id=name(b.id);
   await throttle(op+ip,op==='login'?20:6,600000);
   if(op==='register'){
    requireOK(id.length>=2,'新帳號至少兩個字');
    const password=strong(b.password);
    requireOK(!await read(alias(id))&&!await read(player(id))&&!await read(player(game(id))),'帳號已使用，請登入或改名');
    const u=await auth.createUser({email:'m-'+random().slice(0,48)+'@players.lanyhbirds.invalid',password});
    try{await activate({uid:u.uid,id,doc:id},true)}catch(e){if(!await read(profile(u.uid)))await auth.deleteUser(u.uid);throw e}
    return send({token:await auth.createCustomToken(u.uid)});
   }
   let a=await lookup(id,b.kind);
   if(!a&&(!b.kind||b.kind==='auto'))a=await lookup(id,'game');
   if(a&&a.oldGame&&op==='login'&&typeof b.password==='string'&&b.password.length>=8)a.oldGame=false;
   if(op==='recover'){
    const secret=random(),rid=hash(secret);
    const m=a&&await read(profile(a.uid));
    await ticket(rid).create({id,kind:'reset',uid:a?.uid||null,doc:a?.doc||null,enrolled:!!m,state:'open',until:now+duration,last:now,unread:true,messages:[{role:'member',body:text(b.body),time:now}]});
    return send({secret});
   }
   requireOK(a,'帳號或密碼不正確，舊遊戲帳號請選舊遊戲登入');
   await throttle('login'+key(id),12,600000);
   const validated=await read(player(a.doc));
   requireOK(healthy(validated)&&validated.ownerUid===a.uid,'帳號無法登入，請聯絡管理員');
   await verify(a.uid,b.password,a.oldGame);
   const already=await read(profile(a.uid));
   if(!already){
    const taken=await read(alias(id));
    if(taken&&taken.uid!==a.uid){
     const newName=name(b.newName||id);
     requireOK(key(newName)!==key(id)&&!await read(player(newName))&&!await read(player(game(newName))),'同名會員已存在，請在舊帳號選項填寫新登入名稱');
     a.id=newName;
    }
    if(b.password.length<8||a.oldGame){
     if(!b.newPassword)return send({upgrade:true});
     strong(b.newPassword);
    }
    if(b.password.length<8||a.oldGame)await auth.updateUser(a.uid,{password:b.newPassword});
    await activate(a);
   }else await member(a.uid);
   return send({token:await auth.createCustomToken(a.uid)});
  }
  async function checkEditor(t,m){
   if(!m.editorId)return;
   const cookie=(req.headers.cookie||'').match(/(?:^|; *)__Host-birdeditor=([a-f0-9]{64})(?:;|$)/)?.[1];
   const err='編審登入已失效，請重新登入投稿';
   requireOK(cookie&&op==='photo'&&req.headers.origin==='https://'+req.headers.host,err);
   const [s,a]=await t.getAll(ref('editorSessions',hash(cookie)),ref('editorAccounts',m.editorId));
   const x=s.data(),y=a.data();
   requireOK(x&&y&&x.id===m.editorId&&x.epoch===y.epoch&&x.until>Date.now()&&y.active===true&&!y.must&&y.photoUid===uid&&m.uid===uid,err)
  }
  const guest=!!b.secret;
  let uid,manager=false,me;
  if(!guest){
   const token=await auth.verifyIdToken((req.headers.authorization||'').replace(/^Bearer /,''),true);
   uid=token.uid;const u=await auth.getUser(uid);
   manager=await isAdmin(u);
   if(!manager)me=await member(uid);
   if(me?.editorId)requireOK(op==='photo','請使用編審投稿入口');
   if(op==='me'){requireOK(me);return send({...me,email:hiddenEmail(u)?'':u.email||'',verified:u.emailVerified})}
   if(op==='inbox'||(manager&&op==='unread')){
    requireOK(manager);
    const threads=db.collection('memberThreads');
    const pending=await threads.where('unread','==',true).select('id','agent','last','kind','state','unread','doc').get();
    const visible=d=>!d.data().agent||d.data().agent===uid;
    const fresh=pending.docs.filter(d=>d.data().unread&&visible(d));
    if(op==='unread')return send({ids:fresh.map(d=>d.id)});
    const recent=await threads.orderBy('last','desc').limit(150).get();
    const all=new Map(fresh.map(d=>[d.id,d]));
    for(const d of recent.docs)if(visible(d))all.set(d.id,d);else all.delete(d.id);
    const rows=[...all.values()].map(d=>{const x=d.data();return {rid:d.id,id:x.id,doc:x.doc,kind:x.kind,state:x.state,unread:!!x.unread,last:x.last}});
    return send({rows:rows.sort((a,b)=>Number(b.unread)-Number(a.unread)||b.last-a.last)});
   }
   if(op==='contact'){
    requireOK(manager);const p=await read(player(text(b.doc,200)));requireOK(p?.ownerUid&&!p.mergedInto);
    return send({rid:hash('contact:'+p.ownerUid),id:p.id||b.doc,doc:b.doc});
   }
   if(op==='vote'){
    requireOK(me);
    const birdKey=text(b.key,180),img=text(b.image,250);
    requireOK(!/[\/<>]|^(__proto__|constructor|prototype)$/.test(birdKey)&&/^(primary_|ai_|photo_)/.test(img));
    const r=player(me.doc),total=player('__game__vote_totals__'+encodeURIComponent(birdKey));
    return send(await db.runTransaction(async t=>{
     const [p,v]=await t.getAll(r,total);const d=p.data();
     requireOK(healthy(d)&&d.ownerUid===uid);
     const votes=d.imageVotes||{},old=votes[birdKey]?.imageId,counts=v.data()?.counts||{};
     if(old!==img){
      if(old)counts[old]=Math.max(0,(Number(counts[old])||0)-1);
      counts[img]=(Number(counts[img])||0)+1;
      votes[birdKey]={imageId:img,voterType:'member',voterLabel:me.id,updatedAt:F.serverTimestamp()};
      t.update(r,{imageVotes:votes});t.set(total,{systemDocument:true,birdId:birdKey,counts,updatedAt:F.serverTimestamp()},{merge:true});
     }
     return {counts};
    }));
   }
   if(op==='photo'){
    requireOK(me&&b.data&&/^[a-zA-Z0-9_-]{1,150}$/.test(b.photoId));
    const d=b.data;
    requireOK(['pet','wild'].includes(d.category)&&JSON.stringify(d).length<30000);
    const safe=(s,n)=>{requireOK(typeof s==='string'&&s.length<=n&&!/[<>"]/.test(s),'請使用純文字及全形引號');return s.trim()};
    const wild=d.category==='wild',p={category:d.category,note:safe(d.note||'',2000),conditions:{},completedCount:0,photoStyle:safe(d.photoStyle||'original',40)};
    if(wild){
     p.wildName=p.photoName=safe(text(d.wildName,120),120);p.targetBirdId=d.targetBirdId?safe(d.targetBirdId,160):null;p.imageType='real_photo';
     for(const [k,v] of Object.entries(d.conditions||{})){
      requireOK(/^(elevation|family|habitat|diet|predator|population|disturbance|residency|activity|nestType|size|feature|eggColor|eggCount|originStatus)$/.test(k)&&Array.isArray(v)&&v.length<=100);
      p.conditions[k]=v.map(x=>k==='size'&&['小型(<15cm)','大型(>35cm)'].includes(x)?x:safe(x,120));if(v.length)p.completedCount++;
     }
    }else{
     p.petData={};
     for(const k of ['breed','nickname','sex','diet','age','talent'])p.petData[k]=safe(text(d.petData?.[k],300),300);
     p.photoName=p.petData.nickname;
    }
    p.challengeEligible=p.completedCount>0;
    const dateKey=new Date(now+8*3600000).toISOString().slice(0,10);
    const speciesKey=(wild?'wild:':'pet:')+(wild?p.targetBirdId||p.wildName:p.petData.breed).trim().toLocaleLowerCase('zh-Hant').replace(/\s+/g,' ').slice(0,80);
    const photo=ref('birdfriendPhotos',b.photoId),r=player(me.doc);
    await db.runTransaction(async t=>{
     await checkEditor(t,me);
     const [u,prev]=await t.getAll(r,photo),m=u.data(),old=prev.data();
     requireOK(healthy(m)&&m.ownerUid===uid&&(!prev.exists||old.ownerUid===uid&&old.category===p.category));
     const q=m.dailyPhotoUploadQuota?.dateKey===dateKey?m.dailyPhotoUploadQuota:{dateKey,species:{},reservations:{}};
     q.species=q.species||{};
     requireOK(q.species[speciesKey]||Object.keys(q.species).length+Object.keys(q.reservations||{}).length<10,'今天已投稿 10 種，明天再試。');
     q.species[speciesKey]=true;
     for(const [path,url] of [['storagePath','photoUrl'],['originalStoragePath','originalPhotoUrl']]){
      if(old&&old[path]===d[path]&&old[url]===d[url])continue;
      if(!d[path]&&old&&path==='originalStoragePath')continue;
      requireOK(d[path]?.startsWith('birdfriendPhotos/'+uid+'/')&&typeof d[url]==='string'&&!/[<>"]/.test(d[url]));
      const parsed=new URL(d[url]);
      requireOK(parsed.origin==='https://firebasestorage.googleapis.com'&&decodeURIComponent(parsed.pathname)==='/v0/b/lanyhbirds.firebasestorage.app/o/'+d[path]);
      p[path]=d[path];p[url]=d[url];
     }
     const by=safe(me.editorId?me.id:m.displayName||me.id,80);
     t.update(r,{dailyPhotoUploadQuota:q});
     t.set(photo,{...p,ownerUid:uid,playerId:me.doc,photographer:by,displayName:by,speciesQuotaKey:speciesKey,submissionDateKey:dateKey,status:'pending',pkPublished:false,updatedAt:F.serverTimestamp(),...(old?{reviewedAt:F.delete(),reviewedBy:F.delete(),rejectedAt:F.delete()}:{createdAt:F.serverTimestamp()})},{merge:true});
    });
    return send({ok:true});
   }
   if(op==='merge'){
    requireOK(me&&me.doc===me.id,'請以原投稿帳號登入後合併');
    const g=await lookup(name(b.gameId),'game');requireOK(g&&g.uid!==uid,'找不到可合併的舊遊戲帳號');
    await verify(uid,b.password);await verify(g.uid,b.gamePassword,true);
    const src=player(g.doc),dst=player(me.doc);
    await db.runTransaction(async t=>{
     const [a,z,p]=await t.getAll(src,dst,profile(g.uid));const v=a.data(),w=z.data();
     requireOK(!p.exists&&healthy(v)&&v.ownerUid===g.uid&&healthy(w)&&w.ownerUid===uid,'只支援尚未升級的遊戲帳號');
     const votes={...v.imageVotes,...w.imageVotes};
     const duplicates=Object.keys(v.imageVotes||{}).filter(k=>w.imageVotes?.[k]&&v.imageVotes[k]?.imageId);
     requireOK(duplicates.length<=450,'重複投票過多，需由管理員處理');
     const totals=duplicates.length?await t.getAll(...duplicates.map(k=>player('__game__vote_totals__'+encodeURIComponent(k)))):[];
     totals.forEach((snap,i)=>{if(!snap.exists)return;const counts=snap.data().counts||{},img=v.imageVotes[duplicates[i]].imageId;counts[img]=Math.max(0,(counts[img]||0)-1);t.update(snap.ref,{counts})});
     const progress={...v.progress};for(const [k,val] of Object.entries(w.progress||{}))if(val||!(k in progress))progress[k]=val;
     t.update(dst,{progress,birdsDone:{...v.birdsDone,...w.birdsDone},imageVotes:votes});
     t.update(src,{mergedInto:uid,accountStatus:'disabled'});t.set(profile(g.uid),{mergedInto:uid});
     t.delete(ref('leaderboard',g.uid));
    });
    return send({ok:true});
   }
  }
  requireOK(['unread','thread','post','approve','close','reset'].includes(op));
  let rid,starter;
  if(guest){requireOK(typeof b.secret==='string'&&/^[a-f0-9]{64}$/.test(b.secret));rid=hash(b.secret)}
  else if(manager){
   rid=b.rid;
   if(b.doc){const p=await read(player(text(b.doc,200)));requireOK(p?.ownerUid&&rid===hash('contact:'+p.ownerUid));starter={uid:p.ownerUid,id:p.id||b.doc,doc:b.doc}}
  }else{rid=hash('contact:'+uid);starter=me}
  const r=ticket(rid);
  if(op==='unread'){
   const x=await read(r);
   const allowed=guest?x?.kind==='reset'&&now<x.until&&x.state!=='used':x?.kind==='contact'&&x.uid===uid;
   return send({unread:!!(allowed&&x.memberUnread)});
  }
  if(op==='post')await throttle('post'+rid,20,60000);
  const result=await db.runTransaction(async t=>{
   const snap=await t.get(r);
   requireOK(snap.exists||starter);
   const x=snap.data()||{...starter,kind:'contact',messages:[],last:now,state:'open',unread:false};
   requireOK(manager||(guest?x.kind==='reset'&&now<x.until:x.kind==='contact'&&x.uid===uid));
   if(manager){
    requireOK(!x.agent||x.agent===uid,'此對話已有其他管理員接手');
    if((!x.agent||x.unread)&&snap.exists&&op==='thread'){x.agent=uid;x.unread=false;t.update(r,{agent:uid,unread:false})}
    if(!x.agent&&op!=='thread')x.agent=uid;
   }
   if(!manager&&op==='thread'&&x.memberUnread)t.update(r,{memberUnread:false});
   if(op==='post'){
    requireOK(x.state==='open');
    x.messages=[...x.messages,{role:manager?'admin':'member',body:text(b.body),time:now}].slice(-120);
    x.last=now;if(manager)x.memberUnread=true;else x.unread=true;t.set(r,x);
   }else if(op==='approve'||op==='close'){
    requireOK(manager&&x.kind==='reset'&&['open','ready'].includes(x.state));
    if(op==='approve'){
     requireOK(x.uid&&x.state==='open'&&now<x.until&&x.messages.some(m=>m.role==='admin'),'請先回覆並核實身分，確認帳號存在且案件未過期');
     const p=(await t.get(player(x.doc))).data();
     requireOK(healthy(p)&&p.ownerUid===x.uid);
     x.expires=Math.min(now+900000,x.until);x.state='ready';x.approvedBy=uid;
    }else x.state='closed';
    x.last=now;x.memberUnread=true;t.set(r,x);
   }else if(op==='reset'){
    requireOK(guest&&x.kind==='reset'&&x.state==='ready'&&now<x.expires&&x.uid);
    strong(b.newPassword);
    const p=(await t.get(player(x.doc))).data(),m=(await t.get(profile(x.uid))).data();
    requireOK(healthy(p)&&p.ownerUid===x.uid&&!m?.mergedInto);
    const user=await auth.getUser(x.uid);
    requireOK(!user.disabled&&!await isAdmin(user)&&!Object.keys(user.customClaims||{}).length&&!user.multiFactor?.enrolledFactors?.length&&!user.providerData?.some(p=>p.providerId!=='password'));
    requireOK(m?.doc===x.doc||((await lookup(x.id,x.doc===game(x.id)?'game':'bird'))?.uid===x.uid));
    const lock=priv('reset_'+x.uid),previous=(await t.get(lock)).data();
    requireOK(!previous||previous.at<x.messages[0].time);
    t.set(lock,{at:now});t.update(r,{state:'used',last:now});return {resetUid:x.uid};
   }
   return {id:x.id,kind:x.kind,messages:x.messages,state:x.state,expires:x.expires,canApprove:manager&&!!x.uid&&now<x.until};
  });
  if(result.resetUid){
   await auth.updateUser(result.resetUid,{password:b.newPassword});await auth.revokeRefreshTokens(result.resetUid);
   return send({ok:true});
  }
  return send(result);
 }catch(e){return res.status(e.public?400:503).json({error:e.public?e.message:'服務暫時無法處理，請確認登入狀態或聯絡管理員。'})}
};
