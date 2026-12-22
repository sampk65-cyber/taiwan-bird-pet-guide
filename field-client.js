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
const finchData={
 id:'tw502_oriental_greenfinch',name:'金翅雀',coreNo:502,coreCatalog:true,
 level:1,requiredCorrect:3,speed:90,season:'冬',definitionPending:false,challengeEnabled:true,
 conditions:{
  elevation:['0-500'],family:['雀科'],habitat:['農田','海岸防風林'],diet:['種子果實','昆蟲'],
  predator:['猛禽'],population:['稀少'],disturbance:['中'],residency:['冬候鳥'],activity:['日行性'],
  nestType:['樹枝杯狀巢'],size:['小型(<15cm)','中型(15-35cm)'],feature:['嘴型特殊','金黃色翼斑'],
  eggColor:['白色','帶斑點'],eggCount:['3-5顆'],originStatus:['原生種']
 },
 story:`Oriental Greenfinch
Chloris sinica
雀形目・雀科・綠金翅雀屬
別名：金翅、綠雀、蘆花黃雀

金翅雀停在枝頭時，折起的黑翅上露出一抹金黃。等牠飛起來，這道黃斑就展成一把小扇子，尾羽兩側靠近尾根處也能看到黃色。牠身長約 13 至 16 公分，嘴短厚、呈肉粉色。雄鳥頭部帶橄欖綠，背部褐色，雌鳥的羽色較淡。

冬天到臺灣本島的農田或海岸防風林，可以留意成群飛落的金翅雀。牠們用粗厚的嘴剝開草籽和葵花籽，也吃漿果，偶爾捕食昆蟲。

臺灣本島的金翅雀是稀有冬候鳥，金門、馬祖則有留鳥。挑戰題的遷徙屬性與常見程度以臺灣本島為準。在繁殖地，牠們在樹上築杯狀巢，每窩約 3 至 5 枚卵，卵殼乳白，帶褐色斑點。`
};
const finchAliases=['金翅','綠雀','蘆花黃雀','chloris sinica','carduelis sinica','oriental greenfinch'];
function fieldAliasMatch(b,q,exact=false){
 return b.id===finchData.id && finchAliases.some(a=>exact?a===q:a.includes(q));
}
for(const data of [robinData,finchData]){
 const no=data.coreNo,id=String(no),style=no%2?'watercolor':'oil',name=data.name;
 birds.push(data);
 V53_IMAGE_MANIFEST.push({no,id,name,style,status:'embedded',storagePath:'coreBirdArt/v5.3/'+id+'_'+style+'.webp',maxBytes:512000});
 V55_7500_DATA[id]={name,conditions:data.conditions};
 for(const c of CONDITIONS)for(const option of data.conditions[c.key])if(!c.options.includes(option))c.options.push(option);
}
for(const item of V53_IMAGE_MANIFEST)if(fieldPhotos.includes(item.no))item.status='embedded';
function applyFieldPhotos(){
 for(const b of birds){
  const n=Number(b.coreNo);
  if(!b.coreCatalog||!fieldPhotos.includes(n)||b.name!==(n===502?finchData.name:n===501?robinName:TAIWAN_CORE_500_NAMES[n-1]))continue;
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
  const results=fieldBirds().filter((b,i)=>fieldVisible(b)&&(b.name.trim().toLowerCase()===q||fieldAliasMatch(b,q,true)||(/^\d+$/.test(q)&&Number(b.coreNo||i+1)===Number(q))));
  if(results.length===1){window.__galleryReturnScrollY=window.scrollY;showGalleryDetail(results[0].id)}
 }
 document.getElementById('fieldAll').onchange=()=>setV66GalleryCategory(v66GalleryCategory,false);
 input.addEventListener('compositionstart',()=>{composing=true});
 input.addEventListener('compositionend',()=>{composing=false;renderGalleryQuickGrid()});
 input.addEventListener('input',()=>{if(!composing)renderGalleryQuickGrid()});
 input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing&&!composing&&e.keyCode!==229){e.preventDefault();submit()}});
 document.getElementById('fieldSubmit').onclick=submit;
}
