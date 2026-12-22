const fs=require('fs');
module.exports=function(html){
 function change(anchor,value){
  if(!html.includes(anchor))throw Error('Missing field guide anchor '+anchor);
  html=html.replace(anchor,()=>value);
 }
 const photos=[3,5,...Array.from({length:142},(_,i)=>359+i),501,502,503];
 for(const n of photos)fs.accessSync("images/ai81/"+String(n).padStart(3,"0")+"_"+(n%2?"watercolor":"oil")+".webp");
 const marker='function getV57QuestionSweepProgress(){';
 change(marker,'const fieldPhotos='+JSON.stringify(photos).replaceAll('<','\\u003c')+';\n'+fs.readFileSync('field-client.js','utf8')+'\n'+marker);
 change('if (aiUrlRepairs.length)', 'applyFieldPhotos();\n    if (aiUrlRepairs.length)');
 change('return getGalleryBirds().filter(bird => v66GalleryCategory === "pet" ? bird.category === "pet" : bird.category !== "pet");','return fieldBirds();');
 change('<div class="v65-gallery-search" id="galleryQuickSearchWrap">','<div class="field-options" id="fieldOptions"><label><input id="fieldAll" type="checkbox"> 顯示全部鳥種</label><small id="fieldCount" aria-live="polite"></small></div><div class="v65-gallery-search" id="galleryQuickSearchWrap">');
 change('id="galleryQuickSearch"','id="galleryQuickSearch" enterkeyhint="search"');
 change('<button id="galleryQuickClear"','<button type="button" id="fieldSubmit">搜尋</button><button id="galleryQuickClear"');
 change('.v65-gallery-search.show{display:grid}',`
 .field-options{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin:12px 0;color:#225949}
 .field-options label{display:flex;align-items:center;font-weight:700;gap:5px;font-size:14px}
 .field-options input{accent-color:#16614d;width:18px;height:18px;margin:0}
 .v65-gallery-search.show{display:grid;grid-template-columns:minmax(0,1fr) auto auto}
 #galleryQuickSearch{font-size:16px;padding:6px}
 #fieldSubmit,#galleryQuickClear{font-size:14px;padding:6px 10px;min-height:44px}
 #fieldSubmit{background:#14594a;color:white}
 .field-missing{color:#953916;font-size:12px;font-weight:bold;display:block}
 .field-source{font-size:14px;line-height:1.8;color:#535a50;white-space:normal;overflow-wrap:anywhere;margin-top:10px}
 .field-source a{color:#17614f;text-decoration:underline}
 #galleryBirdStory{white-space:pre-line}
 `);
 change('|| no.includes(keyword);','|| fieldAliasMatch(bird,keyword) || no.includes(keyword);');
 change('const matches = galleryBirds.filter((bird, index) => {','const matches = galleryBirds.filter((bird, index) => {\n    if(!fieldVisible(bird))return false;');
 change('empty.textContent = "找不到符合的鳥類";','empty.textContent = fieldHiddenMatch(keyword) ? "此鳥種尚缺照片，請勾選「顯示全部鳥種」。" : "找不到符合的鳥類";');
 change('button.append(number, name);','button.append(number, name); if(!bird.photoUrl)fieldMissing(button);');
 change('galleryBirds.forEach((b, i) => {','galleryBirds.forEach((b, i) => {\n    if(!fieldVisible(b))return;');
 change('<img src="${v63DisplayPhotoUrl(b,b.photoUrl)}" alt="${b.name}"','<img loading="lazy" src="${v63DisplayPhotoUrl(b,b.photoUrl)}" alt="${b.name}"');
 change('No. ${String(i + 1).padStart(3, "0")}</div>\n      <div class="thumb">${thumbInner}', 'No. ${String(b.coreNo || i + 1).padStart(3, "0")}</div>\n      <div class="thumb">${thumbInner}');
 change('tile.onclick = () => {\n      // V7.2','if(!b.photoUrl)fieldMissing(tile);\n    tile.onclick = () => {\n      // V7.2');
 change('document.getElementById("galleryBirdStory").textContent = bird.story || "(尚未填寫解說文字)";','fieldDescription(bird);');
 change('document.getElementById("galleryQuickSearch").addEventListener("input", renderGalleryQuickGrid);','bindFieldSearch();');
 change('no>=1&&no<=500','no>=1&&no<=503');
 change('const webp=await v53CompressToWebp(raw,512,90000);',`
  const signature=new Uint8Array(await raw.slice(0,12).arrayBuffer());
  let webp;
  if(raw.size<=512000&&String.fromCharCode(...signature.slice(0,4))==='RIFF'&&String.fromCharCode(...signature.slice(8))==='WEBP'){
    const pic=await v53BlobToBitmap(raw);
    if(Math.max(pic.width,pic.height)<=1600)webp=raw.slice(0,raw.size,'image/webp');
    pic.close?.();
  }
  if(!webp)webp=await v53CompressToWebp(raw,1024,360000);`);
 change('壓成 512px WebP（目標 ≤90KB）','保留 1600px、500KB 以內的 WebP 原圖，其他圖片轉為最長邊 1024px 以內的 WebP');
 change('const V53_AI_IMPORT_CHECKPOINT_KEY = "birdGuideV53AiImportCheckpoint";','let V53_AI_IMPORT_CHECKPOINT_KEY = "birdGuideV53AiImportCheckpoint";');
 change('const zip=await JSZip.loadAsync(file);','const zip=await JSZip.loadAsync(file); V53_AI_IMPORT_CHECKPOINT_KEY="birdGuideV81:"+[file.name,file.size,file.lastModified].join(":");');
 change('const total=packageIds.length || 500;', 'const total=packageIds.length || 503;');
 change('0 / 500</span>','0 / 503</span>');
 change('366–500 進階鳥庫','366–503 進階鳥庫');

 return html.replaceAll('001～500','001～503').replaceAll('<img src="${v63DisplayPhotoUrl(b,b.photoUrl)}"','<img loading="lazy" src="${v63DisplayPhotoUrl(b,b.photoUrl)}"').replaceAll('.filter(b=>b.coreCatalog).slice(0,500)', '.filter(b=>b.coreCatalog).slice(0,503)')
 .replaceAll('500 種鳥類關鍵字','503 種鳥類關鍵字').replaceAll('核心名單 500 種','核心名單 503 種').replaceAll('/500 種已人工','/503 種已人工')
 .replace('totalBirds:500','totalBirds:503').replace("imageTotal:500","imageTotal:503").replaceAll(/([:/])7500\b/g,(_,prefix)=>prefix+'7545');
};
