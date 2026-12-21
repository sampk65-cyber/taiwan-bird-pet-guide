'use strict';
const base=require('./base8.json');
const wild='elevation family habitat diet predator population disturbance residency activity nestType size feature eggColor eggCount originStatus'.split(' ').map(k=>'conditions.'+k);
const pet=['breed','sex','diet','age','talent'].map(k=>'petData.'+k);
function check(ok,msg='此操作不允許'){if(!ok)throw Object.assign(new Error(msg),{safe:true})}
function pathOK(x){return typeof x==='string' && /^[^/\x00-\x1f]{1,300}$/.test(x)&&!['.','..','__proto__','constructor','prototype'].includes(x)&&!/^__.*__$/.test(x)}
const rev=s=>s.exists?s.updateTime.seconds+'.'+s.updateTime.nanoseconds:'none';
const plain=(s,n=300)=>typeof s==='string'?s.slice(0,n):'';
function clean(k,s){
 check(typeof s==='string'&&s.trim()&&s.length<=(k==='story'?2000:k==='name'?120:300),'請填寫完整內容，名稱限 120 字，解說限 2000 字，其他限 300 字');
 if(k.startsWith('conditions.')){
  const a=[...new Set(s.split(/[、,，\n]/).map(x=>x.trim()).filter(Boolean))];
  check(a.length&&a.length<=30&&a.every(x=>x.length<=60&&(k==='conditions.size'&&['小型(<15cm)','大型(>35cm)'].includes(x)||!/[<>"'&\x00-\x1f]/.test(x))),'答案請用頓號分開，請避免特殊符號');
  return a.join('、');
 }
 check(!/[<>"'&\x00-\x08]/.test(s),'特殊符號請改用全形');return s.trim()
}
function view(d,post){
 const p=d.petData||{},isp=post&&d.category==='pet',fields={};
 fields.name=plain(post?(isp?p.nickname||p.breed:d.wildName||d.photoName):d.name);
 fields.story=plain(post?d.note|| (isp?[p.breed,p.sex,p.age,p.talent].filter(Boolean).join(' · '):''):d.story,20000);
 for(const k of isp?pet:wild){
  const [a,b]=k.split('.'),v=d[a]?.[b];fields[k]=Array.isArray(v)?v.join('、'):plain(v,20000)
 }
 return fields
}
function patch(d,post,changes,fields){
 const out={},isPet=post&&d.category==='pet';
 for(const [k,raw] of Object.entries(changes)){
  check(Object.hasOwn(fields,k),'欄位無效');
  const v=clean(k,raw);
  if(k==='name'){
   if(!post)out.name=v;
   else{
    out.photoName=v;
    if(isPet)out.petData={...d.petData,...out.petData,nickname:v};
    else {out.wildName=v;if(v!==fields.name)out.targetBirdId=null}
   }
  }else if(k==='story')out[post?'note':'story']=v;
  else if(k.startsWith('petData.'))out.petData={...d.petData,...out.petData,[k.split('.')[1]]:v};
  else out.conditions={...d.conditions,...out.conditions,[k.split('.')[1]]:v.split('、')};
 }
 if(post&&out.conditions){
  out.completedCount=wild.filter(k=>out.conditions[k.slice(11)]?.length).length;
  out.challengeEligible=out.completedCount>0;
 }
 return out
}
async function inspect(get,ref,kind,id){
 check(['photo','fix'].includes(kind)&&pathOK(id));
 const item=ref(kind==='photo'?'birdfriendPhotos':'birdCorrections',id);
 const s=await get(item),v=s.data();
 check(v?.status==='pending','案件已處理或不存在，請重新整理');
 const fix=kind==='fix',post=!fix||v.kind==='birdfriendPhotos';
 const valid=fix&&['birds','birdfriendPhotos'].includes(v.kind)&&pathOK(v.target);
 const target=fix?(valid?ref(v.kind,v.target):null):item;
 const ts=target===item?s:target?await get(target):null;
 const seed=valid&&!post&&Object.hasOwn(base,v.target)?base[v.target]:null;
 const d={...seed,...ts?.data()},fields=view(d,post);
 const ok=!fix||!!(valid&&(ts?.exists||seed)&&(!post||d.status==='approved')&&Object.hasOwn(fields,v.field)&&fields[v.field]===v.before);
 const info={kind,id,version:rev(s)+'/'+(ts?rev(ts):'-'),ok,fields,pet:post&&d.category==='pet',
  image:plain(d.photoUrl||d.aiPhotoUrl,3000),author:plain(fix?v.author:d.photographer||d.displayName,100),
  ...(fix?{field:plain(v.field),before:plain(v.before,20000),after:plain(v.after,2000),reason:plain(v.reason,800)}:{})};
 return {info,item,target,post,d}
}
async function decide(t,ref,b,actor,F){
 const {info:i,item,target,post,d}=await inspect(r=>t.get(r),ref,b.kind,b.id);
 check(i.version===b.version,'內容已變更，請重新開啟案件');
 const fix=i.kind==='fix',yes=b.decision==='publish';
 check(yes||b.decision==='reject');
 const now=F.serverTimestamp(),review={reviewedBy:actor.uid,reviewedAt:now};
 const changes=yes?b.changes:{};
 check(changes&&typeof changes==='object'&&!Array.isArray(changes));
 if(yes){
  check(i.ok,'原文已變更或下架，不能覆蓋');
  if(fix)check(Object.keys(changes).length===1&&Object.hasOwn(changes,i.field)&&clean(i.field,changes[i.field])!==i.before,'請核對修改欄位及內容');
  const delta=patch(d,post,changes,i.fields);
  if(!fix)check(d.photoUrl&&(delta.photoName||i.fields.name),'投稿缺少照片或名稱');
  t.set(target,{...delta,updatedAt:now,...(fix?{}:{...review,status:'approved',pkPublished:true,rejectedAt:F.delete()})},{merge:true})
 }
 if(fix||!yes)t.update(item,{...review,status:yes?'accepted':'rejected',...(!fix?{pkPublished:false,rejectedAt:now}:{})});
 const after={...i.fields};
 for(const [k,v] of Object.entries(changes))after[k]=clean(k,v);
 t.set(ref('editorHistory'),{at:now,actor:actor.name,uid:actor.uid,id:i.id,kind:i.kind,title:i.fields.name||'原資料已移除',decision:b.decision,version:i.version,
  target:target?.id||'',collection:post?'birdfriendPhotos':'birds',before:i.fields,after,
  note:plain(b.note,500),field:i.field||'',suggested:i.after||'',original:i.before||''});
 return {ok:true}
}
module.exports={patch,clean,check,plain,pathOK,view,inspect,decide};
