const robinName='鵲鴝';
const robinData={
 id:'tw501_magpie_robin',name:robinName,coreNo:501,coreCatalog:true,
 level:1,requiredCorrect:3,speed:90,season:'春',definitionPending:false,challengeEnabled:true,
 conditions:{
  elevation:['0-500'],family:['鶲科'],habitat:['公園綠地','校園','農村'],diet:['昆蟲','小型動物'],
  predator:['猛禽'],population:['普遍'],disturbance:['低'],residency:['留鳥'],activity:['日行性'],
  nestType:['樹洞','建築物孔隙'],size:['中型(15-35cm)'],feature:['尾羽特殊','白色翼斑'],
  eggColor:['綠色','帶斑點'],eggCount:['3-6顆'],originStatus:['金門、馬祖原生，臺灣本島引入']
 },
 story:'Oriental Magpie-Robin\nCopsychus saularis（Linnaeus, 1758）\n雀形目・鶲科・鵲鴝屬\n\n先看翅膀，再看尾巴。鵲鴝停在枝頭時，翅膀上有一道醒目的白斑，長尾常向上翹起。雄鳥的頭、背和胸呈有光澤的藍黑色，腹部雪白。雌鳥頭背偏灰褐，胸色也較淡。\n\n在校園、公園和村落，常能聽到牠從屋頂或樹梢唱出多變的樂句。覓食時牠會跳到地面，找昆蟲、蜘蛛和蚯蚓。\n\n金門、馬祖有自然分布，臺灣本島則有引入後建立的族群。下列普遍程度與繁殖紀錄以金門為例。當地多在 5 至 7 月於樹洞、牆孔或屋頂縫隙築巢，每窩約 3 至 6 枚卵，綠色的蛋殼上散布斑點。親鳥會合力驅趕靠近巢穴的動物。觀察時請保持距離。'
};
birds.push(robinData);
V53_IMAGE_MANIFEST.push({no:501,id:'501',name:robinName,style:'watercolor',status:'embedded',storagePath:'coreBirdArt/v5.3/501_watercolor.webp',maxBytes:512000});
for(const item of V53_IMAGE_MANIFEST)if(fieldPhotos.includes(item.no))item.status='embedded';
V55_7500_DATA['501']={name:robinName,conditions:robinData.conditions};
for(const c of CONDITIONS)for(const option of robinData.conditions[c.key])if(!c.options.includes(option))c.options.push(option);
function applyFieldPhotos(){
 for(const b of birds){
  const n=Number(b.coreNo);
  if(!b.coreCatalog||!fieldPhotos.includes(n)||b.name!==(n===501?robinName:TAIWAN_CORE_500_NAMES[n-1]))continue;
  if(n===5){
   // Preserve the old public link, with a fresh cache key for the supplied photograph.
   const asset='/images/ai81/005_watercolor.webp',url=asset+'?v=real-20261222';
   if(b.photoUrl&&b.photoUrl!==asset&&b.photoUrl!==url)continue;
   Object.assign(b,{photoUrl:url,originalPhotoUrl:url,challengePhotoUrl:url,
    aiPhotoUrl:'',aiStyle:'',aiGenerated:false,imageType:'real_photo',photoStyle:'original',
    photoTransform:{x:0,y:0,scale:1},photographer:'站方提供'});
   continue;
  }
  const style=n%2?'watercolor':'oil';
  const url='/images/ai81/'+String(n).padStart(3,'0')+'_'+style+'.webp';
  if(!b.aiPhotoUrl)b.aiPhotoUrl=url;
  if(b.photoUrl&&b.photoUrl!==url)continue;
  Object.assign(b,{photoUrl:url,originalPhotoUrl:url,challengePhotoUrl:url,imageType:'ai_'+style,aiGenerated:true,photoStyle:style,aiStyle:style,photographer:n%2?'AI 水彩示意圖':'AI 油畫示意圖'});
 }
}
applyFieldPhotos();
function fieldBirds(){
 const all=getGalleryBirds(),pet=v66GalleryCategory==='pet';
 document.getElementById('fieldOptions').hidden=pet;
 document.getElementById('fieldOptions').style.display=pet?'none':'flex';
 if(pet)return all.filter(b=>b.category==='pet');
 const unique=new Map();
 for(const b of all){
  if(b.category==='pet')continue;
  const key=normalizeCoreBirdName(b.name)||b.id,old=unique.get(key);
  if(!old||(!old.photoUrl&&b.photoUrl)||(!!old.photoUrl===!!b.photoUrl&&b.coreCatalog&&!old.coreCatalog))unique.set(key,b);
 }
 const list=Array.from(unique.values());
 const count=list.filter(b=>b.photoUrl).length;
 document.getElementById('fieldCount').textContent='有圖 '+count+' / '+list.length+' 種';
 return list;
}
function fieldVisible(b){return !!b.photoUrl||v66GalleryCategory==='pet'||document.getElementById('fieldAll').checked}
function fieldHiddenMatch(q){
 return fieldBirds().some((b,i)=>!fieldVisible(b)&&(b.name.includes(q)||String(b.coreNo||i+1).padStart(3,'0').includes(q)));
}
function fieldMissing(target){
 const msg=document.createElement('small');msg.className='field-missing';msg.textContent='尚缺照片・歡迎投稿';target.append(msg);
}
function fieldDescription(b){
 const el=document.getElementById('galleryBirdStory');
 el.textContent=/^V5\.3 核心鳥種骨架/.test(b.story||'')?'':b.story||'';
 if(!b.photoUrl){
  const action=document.createElement('button');action.type='button';action.className='field-missing';
  action.textContent='尚缺照片・歡迎投稿';action.onclick=()=>openGalleryBirdSubmission(b);el.append(action);
 }
 if(b.imageType!=='real_photo'&&String(b.photoUrl||'').startsWith('/images/ai81/')){
  const note=document.createElement('div');note.className='field-source';
  note.textContent=b.coreNo===430?'AI 生成示意圖・「百靈」為通稱，確切物種待確認。':'AI 生成示意圖・羽色與細節可能和實鳥有差異。';
  el.append(note);
 }
}
function bindFieldSearch(){
 const input=document.getElementById('galleryQuickSearch');
 let composing=false;
 function submit(){
  if(composing)return;
  const q=input.value.trim().normalize('NFKC').toLowerCase();input.value=q;
  input.blur();renderGalleryQuickGrid();
  if(!q)return;
  const results=fieldBirds().filter((b,i)=>fieldVisible(b)&&(b.name.trim().toLowerCase()===q||(/^\d+$/.test(q)&&Number(b.coreNo||i+1)===Number(q))));
  if(results.length===1){window.__galleryReturnScrollY=window.scrollY;showGalleryDetail(results[0].id)}
 }
 document.getElementById('fieldAll').onchange=()=>setV66GalleryCategory(v66GalleryCategory,false);
 input.addEventListener('compositionstart',()=>{composing=true});
 input.addEventListener('compositionend',()=>{composing=false;renderGalleryQuickGrid()});
 input.addEventListener('input',()=>{if(!composing)renderGalleryQuickGrid()});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!composing&&e.keyCode!==229){e.preventDefault();submit()}});
 document.getElementById('fieldSubmit').onclick=submit;
}
