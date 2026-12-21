'use strict';
const admin=require('firebase-admin');
const {randomBytes,createHash,scrypt,timingSafeEqual}=require('node:crypto');
const {promisify}=require('node:util');
const {check,plain,pathOK,view,inspect,decide}=require('../lib/content8');
const rand=()=>randomBytes(32).toString('hex');
const hash=x=>createHash('sha256').update(x).digest('hex');
const derive=async(p,s)=>(await promisify(scrypt)(p,s,32,{N:32768,r:8,p:3,maxmem:67108864})).toString('hex');
async function password(p){
 check(typeof p==='string'&&p.trim().length>=10&&p.length<=96,'密碼需為 10 至 96 字');
 const salt=rand();return {salt,digest:await derive(p,salt),epoch:rand()}
}
const cookie='__Host-birdeditor';
const valid=(u,s)=>u?.active===true&&s?.epoch===u.epoch&&s.until>Date.now();
module.exports=async(req,res)=>{
 res.setHeader('Cache-Control','no-store');
 if(req.method!=='POST'||!/^application\/json\b/i.test(req.headers['content-type']||''))return res.status(405).end();
 try{
  check(process.env.MEMBER_READY==='yes'&&req.headers.origin==='https://'+req.headers.host);
  if(!admin.apps.length){
   const cred=JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
   check(cred.project_id==='lanyhbirds');admin.initializeApp({credential:admin.credential.cert(cred)})
  }
  const db=admin.firestore(),F=admin.firestore.FieldValue,b=req.body,op=b.op;
  const ref=(c,id)=>id===undefined?db.collection(c).doc():db.collection(c).doc(id);
  const send=v=>res.json(v),time=()=>F.serverTimestamp();
  const setCookie=(val,age)=>res.setHeader('Set-Cookie',cookie+'='+val+'; Path=/; HttpOnly; Secure; SameSite=Strict'+(age==null?'':'; Max-Age='+age));
  const key=(req.headers.cookie||'').match(/(?:^|; *)__Host-birdeditor=([a-f0-9]{64})(?:;|$)/)?.[1];
  const sr=ref('editorSessions',hash(key||'-'));
  const user=id=>ref('editorAccounts',id);
  const account=x=>{const id=plain(x,100).trim().toLowerCase();check(/^[a-z0-9][a-z0-9._-]{2,31}$/.test(id),'帳號限 3 至 32 個英數字，可含 . _ -');return id};
  if(op==='logout'){if(key)await sr.delete();setCookie('',0);return send({ok:true})}
  // V8.0 accounts created before the password reason was recorded.
  async function canSkip(a,id){
   if(a.must!==true)return false;
   if(a.passwordReason!==undefined)return a.passwordReason==='initial';
   const log=await db.collection('editorAdminLog').where('id','==',id).get();
   const actions=log.docs.map(d=>d.data()).filter(x=>x.id===id);
   return actions.some(x=>x.act==='create')&&!actions.some(x=>x.act==='reset')
  }
  const info=async(a,id)=>({name:a.name,must:a.must,canSkip:await canSkip(a,id)});
  if(op==='login'){
   const id=account(b.id);
   const ip=req.headers['x-vercel-forwarded-for']||req.socket.remoteAddress||'unknown';
   await db.runTransaction(async t=>{
    const rs=['ip'+ip,'id'+id].map(x=>ref('editorLimits',hash(x)));
    const snaps=await t.getAll(...rs);
    snaps.forEach((s,i)=>{
     let d=s.data();if(!d||d.until<Date.now())d={until:Date.now()+600000,n:0};
     check(d.n<(i?12:45),'嘗試過多，請稍後再試');t.set(rs[i],{...d,n:d.n+1})
    })
   });
   const a=(await user(id).get()).data();
   check(typeof b.password==='string'&&b.password.length<=96);
   const digest=await derive(b.password,a?.salt||rand());
   check(a?.active===true&&timingSafeEqual(Buffer.from(a.digest),Buffer.from(digest)),'帳號、密碼錯誤或已停用');
   const k=rand(),ttl=b.keep?604800:28800;
   await ref('editorSessions',hash(k)).create({id,epoch:a.epoch,until:Date.now()+ttl*1000});
   if(key)await sr.delete();
   setCookie(k,b.keep?ttl:null);
   return send(await info(a,id))
  }
  const manager=['accounts','manage','adminHistory','finalOpen','finalSave'].includes(op);
  if(manager){
   const token=await admin.auth().verifyIdToken((req.headers.authorization||'').replace(/^Bearer /,''),true);
   const ar=ref('admins',token.uid);check((await ar.get()).data()?.active===true,'需有效的後台管理員資格');
   if(op==='finalOpen'||op==='finalSave'){
    check(pathOK(b.cursor));
    return send(await db.runTransaction(async t=>{
     const h=(await t.get(ref('editorHistory',b.cursor))).data();
     check(h&&pathOK(h.target)&&['birdfriendPhotos','birds'].includes(h.collection)&&h.decision==='publish','此紀錄無法修正');
     const r=ref(h.collection,h.target),s=await t.get(r),d=s.data(),post=h.collection==='birdfriendPhotos';
     check(d&&(!post||d.status==='approved'),'資料已下架或不存在');
     const fields=view(d,post),version=s.updateTime.seconds+'.'+s.updateTime.nanoseconds;
     if(op==='finalOpen')return {fields,version,pet:d.category==='pet',image:plain(d.photoUrl,3000)};
     check(version===b.version&&(await t.get(ar)).data()?.active===true,'已變更，請重新讀取');
     const withdraw=b.withdraw===true;check(!withdraw||post);
     const changes=withdraw?{}:b.changes;
     check(withdraw||Object.keys(changes).length,'尚未修改');
     const {patch,clean}=require('../lib/content8');
     const delta=withdraw?{status:'rejected',pkPublished:false,rejectedAt:time(),reviewedBy:token.uid,reviewedAt:time()}:patch(d,post,changes,fields);
     const after={...fields};for(const [k,v] of Object.entries(changes))after[k]=clean(k,v);
     t.set(r,{...delta,updatedAt:time()},{merge:true});
     t.set(ref('editorHistory'),{actor:'管理員',uid:token.uid,at:time(),kind:'final',title:fields.name,target:h.target,collection:h.collection,decision:withdraw?'withdraw':'publish',before:fields,after,version,note:plain(b.note,500)});
     return {ok:true}
    }))
   }
   if(op==='accounts'){
    const rows=(await db.collection('editorAccounts').get()).docs.map(s=>{
     const {name,active,must,passwordReason}=s.data();return {id:s.id,name,active,must,passwordReason}
    });return send({rows})
   }
   if(op==='manage'){
    const id=account(b.id),r=user(id),act=b.action;
    check(['create','reset','disable','enable'].includes(act));
    const cred=['create','reset'].includes(act)?await password(b.password):null;
    await db.runTransaction(async t=>{
     const [a,m]=await t.getAll(r,ar);check(m.data()?.active===true);
     check(act==='create'?!a.exists:a.exists,'帳號已存在或找不到指定帳號');
     if(a.data()?.photoUid&&['reset','disable'].includes(act)){
     const link=ref('players','__editor_'+a.data().photoUid);
     const p=(await t.get(link)).data();
     if(p?.ownerUid===a.data().photoUid&&p.accountStatus==='approved')t.update(link,{accountStatus:'editorPaused'});
    }
    const name=act==='create'?plain(b.name,40).trim():a.data().name;check(name,'請輸入編審姓名');
     if(act==='create')t.create(r,{...cred,name,active:true,must:true,passwordReason:'initial'});
     else if(act==='reset')t.update(r,{...cred,must:true,passwordReason:'reset'});
     else t.update(r,{active:act==='enable',epoch:rand()});
     t.set(ref('editorAdminLog'),{at:time(),actor:token.uid,act,id})
    });return send({ok:true})
   }
  }
  let actor,ur;
  const guard=async t=>{
   const [s,u]=await t.getAll(sr,ur);
   check(valid(u.data(),s.data())&&s.data().id===ur.id,'登入已失效');
   return u.data()
  };
  if(!manager){
   if(!key&&op==='me')return send({login:true});
   const s=key&&(await sr.get()).data();ur=s&&user(s.id);
   const a=ur&&(await ur.get()).data();
   if(!valid(a,s)){setCookie('',0);return res.status(401).json({error:'請重新登入'})}
   actor={uid:'editor:'+s.id,name:a.name,photoUid:a.photoUid};
   if(op==='me')return send(await info(a,s.id));
   if(op==='skipInitial'){
    check(await canSkip(a,s.id),'此帳號需要更換密碼');
    await db.runTransaction(async t=>{
     const live=await guard(t);
     check(live.epoch===a.epoch&&live.must===true&&live.passwordReason===a.passwordReason,'登入狀態已變更，請重新開啟編審');
     t.update(ur,{must:false,passwordReason:'deferred'});
     t.set(ref('editorAdminLog'),{at:time(),actor:actor.uid,act:'skipInitial',id:s.id})
    });
    return send({ok:true})
   }
   if(op==='password'){
    check(typeof b.old==='string'&&b.old.length<=96&&b.old!==b.password&&await derive(b.old,a.salt)===a.digest,'請確認原密碼，新密碼需不同');
    const cred=await password(b.password);
    await db.runTransaction(async t=>{await guard(t);t.update(ur,{...cred,must:false,passwordReason:'personal'});t.delete(sr)});
    setCookie('',0);return send({ok:true})
   }
   check(!a.must,'請先更換初始密碼');
  }
  if(op==='photoToken'){
   const link=await db.runTransaction(async t=>{
    const a=await guard(t);check(!a.must,'請先完成編審登入');
    const uid=a.photoUid||'ep_'+rand(),doc='__editor_'+uid;
    const r=ref('players',doc),pr=ref('memberPrivate','user_'+uid);
    const [p,m,ad]=await t.getAll(r,pr,ref('admins',uid));
    check(!ad.exists&&/^[a-f0-9]{64}$/.test(uid.slice(3))&&uid.startsWith('ep_'));
    const name=a.name.replace(/[<>"]/g,'').trim();check(name,'請聯絡管理員確認署名');
    if(!a.photoUid){
     check(!p.exists&&!m.exists);
     t.create(pr,{uid,doc,id:name,editorId:ur.id});
     t.create(r,{ownerUid:uid,id:name,displayName:name,accountType:'member',accountStatus:'approved',createdAt:time(),updatedAt:time(),score:0,progress:{}});
     t.update(ur,{photoUid:uid})
    }else{
     check(m.data()?.editorId===ur.id&&m.data().doc===doc&&p.data()?.ownerUid===uid&&
      ['approved','editorPaused'].includes(p.data().accountStatus)&&!p.data().mergedInto,'投稿帳號停用，請聯絡管理員');
     if(p.data().accountStatus==='editorPaused')t.update(r,{accountStatus:'approved',updatedAt:time()})
    }
    return {uid,doc,name}
   });
   return send({...link,token:await admin.auth().createCustomToken(link.uid)})
  }
  if(op==='history'||op==='adminHistory'){
   let q=db.collection('editorHistory').orderBy('at','desc').orderBy(admin.firestore.FieldPath.documentId(),'desc');
   if(b.cursor){check(pathOK(b.cursor));const last=await ref('editorHistory',b.cursor).get();check(last.exists);q=q.startAfter(last)}
   const docs=(await q.limit(21).get()).docs;
   return send({more:docs.length>20,rows:docs.slice(0,20).map(s=>{
    const {at,actor,uid,title,kind,decision,note,before,after,field,suggested,original,target,collection}=s.data();
    return {cursor:s.id,at:at.toMillis(),actor,uid,title,kind,decision,note,before,after,field,suggested,original,target,collection}
   })})
  }
  if(op==='queue'){
   check(['photo','fix'].includes(b.kind));const fix=b.kind==='fix';
   let q=db.collection(fix?'birdCorrections':'birdfriendPhotos').where('status','==','pending').orderBy(admin.firestore.FieldPath.documentId());
   if(b.cursor){check(pathOK(b.cursor));q=q.startAfter(b.cursor)}
   const docs=(await q.limit(31).get()).docs;
   return send({more:docs.length>30,rows:docs.slice(0,30).map(s=>{
    const d=s.data();return {id:s.id,own:!fix&&!!actor.photoUid&&d.ownerUid===actor.photoUid,at:d.createdAt?.toMillis?.()||0,title:fix?plain(d.before,45)||plain(d.target,45):view(d,true).name,
    field:fix?plain(d.field,90):'',author:plain(fix?d.author:d.photographer||d.displayName,80),pet:d.category==='pet'}
   })})
  }
  if(op==='detail')return send((await inspect(r=>r.get(),ref,b.kind,b.id)).info);
  if(op==='decide')return send(await db.runTransaction(async t=>{
   const a=await guard(t);check(!a.must);
   if(a.photoUid&&b.kind==='photo'){
    check(pathOK(b.id));const item=(await t.get(ref('birdfriendPhotos',b.id))).data();
    check(item?.ownerUid!==a.photoUid,'自己的投稿請交由其他編審或管理員審核')
   }
   return decide(t,ref,b,actor,F)
  }));
  check(false)
 }catch(e){return res.status(e.safe?400:503).json({error:e.safe?e.message:'操作未完成，請確認身分與網路後重試。'})}
};
