(() => {
'use strict';
const $ = id => document.getElementById(id);
const root = $('aiImageCatalog');
if (!root) return;
const cfg = window.JIMPORT_CONFIG;
if (!cfg || !window.supabase) {
  $('aiCampaignStatus').textContent = 'No se cargó Supabase. Comprueba config.js.';
  return;
}
const db = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
const BUCKET = 'jimport-ai-campaigns';
const SITE = location.origin;
const state = {
  products: [], campaigns: [], legacyQueue: new Map(), items: [], activeProduct: null, activeCampaign: null,
  imageBlob: null, imageObjectUrl: null, imageDirty: false, metaDirty: false, busy: false,
  selectedItems: new Set(), photoChoices: new Map(), prompt: '', uploadedSlides: [], resetSelection:new Map(), fbPhotoLogs:new Map()
};
const statusNames = {
  pending:'Pendiente', generated:'Imagen generada', approved:'Aprobado',
  partially_published:'Publicado parcialmente', published:'Publicado',
  archived:'Archivado', not_started:'Sin publicar', ready:'Listo para publicar',
  publishing:'Publicando', failed:'Error', uncertain:'Por confirmar'
};
function parseCSV(text) {
  const rows=[]; let row=[], value='', quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted&&text[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}
    else if(c===','&&!quoted){row.push(value);value='';}
    else if((c==='\n'||c==='\r')&&!quoted){if(c==='\r'&&text[i+1]==='\n')i++;row.push(value);if(row.some(Boolean))rows.push(row);row=[];value='';}
    else value+=c;
  }
  if(value||row.length){row.push(value);rows.push(row);}
  const headers=rows.shift()||[];
  if(headers[0])headers[0]=headers[0].replace(/^\uFEFF/,'');
  return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]||''])));
}
const clean = s => String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ')
  .replace(/(?:US\$|USD\s*\$?|\$\s*)\s*\d+(?:[.,]\d{1,2})?(?:\s*USD)?/gi,' ')
  .replace(/\s+/g,' ').trim().slice(0,1500);
const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const campaignUrl = id => SITE+'/social-campaign.html?id='+encodeURIComponent(id);
const productById = id => state.products.find(p=>p.id===id);
const isVideoPath=path=>/\.mp4$/i.test(path||'');
const isPrimaryVideo=()=>state.imageBlob?.type==='video/mp4';
const imageUrl = path => db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
function productState(p) {
  const c=state.campaigns.find(x=>x.product_id===p.id&&x.status!=='archived');
  if(c)return c.status;
  const legacy=state.legacyQueue.get(p.id);
  if(!legacy)return 'pending';
  if(legacy.facebook_status==='published'&&legacy.instagram_status==='published')return 'published';
  if(legacy.facebook_status==='published'||legacy.instagram_status==='published')return 'partially_published';
  if(legacy.approved_at)return 'approved';
  return 'pending';
}
function channelLabel(v) {
  const names={not_started:'Sin publicar',pending:'Pendiente',ready:'Aprobado · pendiente',publishing:'Publicando',published:'Publicado',failed:'Error',uncertain:'Verificar antes de reintentar',review:'Revisar',skipped:'Omitido'};
  return names[v]||v||'Sin publicar';
}
function statusClass(v) {
  if(v==='published')return 'ai-status-published';
  if(v==='uncertain')return 'ai-status-uncertain';
  if(v==='failed')return 'ai-status-failed';
  return '';
}
function setMessage(msg, error=false) {
  $('aiCampaignStatus').textContent=msg;
  $('aiCampaignStatus').style.color=error?'#ffb2b2':'var(--accent)';
}
function revokePreview() {
  if(state.imageObjectUrl){URL.revokeObjectURL(state.imageObjectUrl);state.imageObjectUrl=null;}
}
function setPreview(blob,composed=false) {
  revokePreview();
  state.composedKey=composed?compositionKey():null;
  state.imageBlob=blob||null;
  state.imageDirty=!!blob;
  const preview=$('aiCampaignPreview');
  const video=$('aiCampaignVideoPreview');
  preview.removeAttribute('src');preview.hidden=true;video.pause();video.removeAttribute('src');video.hidden=true;
  if(blob){state.imageObjectUrl=URL.createObjectURL(blob);const media=isPrimaryVideo()?video:preview;media.src=state.imageObjectUrl;media.hidden=false;$('aiCampaignImageState').textContent=(isPrimaryVideo()?'Video principal':'Imagen principal')+' cargado. Revisa que corresponda al producto seleccionado.';}
  else {$('aiCampaignImageState').textContent='Todavía no has importado una imagen o video principal.';}
  updateButtons();
  renderPublicationPreview();
}

let animationJob=null, animatedResult=null;
function compositionKey(){return JSON.stringify([state.activeProduct?.id,selectedProductItems().map(p=>[p.id,chosenPhoto(p)])]);}
function isComposed(){return !!state.composedKey&&state.composedKey===compositionKey();}
function savedComposition(c){return /\.(jpg|mp4)$/i.test(c?.image_path||'');}
function animationSignature(){return JSON.stringify([state.activeProduct?.id,state.imageObjectUrl,selectedProductItems().map(p=>[p.id,chosenPhoto(p)]),$('aiAnimatedSpeed').value,$('aiAnimatedDuration').value]);}
function animatedButtons(){
 const ready=!!state.imageBlob&&selectedProductItems().length>0&&!state.busy&&!state.composedKey;
 $('aiAnimatedPreview').disabled=!ready||!!animationJob;
 $('aiAnimatedExport').disabled=!ready||!!animationJob;
 $('aiAnimatedStop').disabled=!animationJob;
 $('aiAnimatedUse').disabled=!ready||!!animationJob||!animatedResult||animatedResult.signature!==animationSignature();
}
async function animatedImage(url){
 const entry=prepareImage(url);await entry.promise;if(!entry.blob)throw entry.error||Error('No se pudo cargar una fotografía.');
 return createImageBitmap(entry.blob);
}
function fitAnimated(ctx,img,x,y,w,h){
 const iw=img.videoWidth||img.width,ih=img.videoHeight||img.height;if(!iw||!ih)return;
 const ratio=Math.min(w/iw,h/ih);ctx.drawImage(img,x+(w-iw*ratio)/2,y+(h-ih*ratio)/2,iw*ratio,ih*ratio);
}
async function runAnimated(exporting,download=true){
 if(animationJob||!state.imageBlob||!selectedProductItems().length)return null;
 if(state.composedKey){$('aiAnimatedStatus').textContent='Esta publicidad ya contiene el carrusel. Importa la portada original para volver a componerla.';return null;}
 const signature=animationSignature(),job={cancel:false,frame:0,media:null,stream:null,recorder:null,images:[]};animationJob=job;updateButtons();
 const status=$('aiAnimatedStatus'),canvas=$('aiAnimatedCanvas'),ctx=canvas.getContext('2d');
 const duration=Math.min(59,Number($('aiAnimatedDuration').value)),speed=Number($('aiAnimatedSpeed').value);
 const source=state.imageBlob,products=selectedProductItems().map(p=>({title:p.title,url:chosenPhoto(p)}));
 let objectUrl=null;
 try{
  status.textContent='Preparando portada, logo y fotografías…';
  let mime='';
  if(exporting){
   if(!window.MediaRecorder||!canvas.captureStream)throw Error('Este navegador no admite exportación de video. Usa Chrome o Edge actualizado.');
   mime=['video/mp4;codecs=avc1.420034','video/mp4;codecs=avc1','video/mp4'].find(x=>MediaRecorder.isTypeSupported(x));
   if(!mime)throw Error('Este navegador no admite grabación MP4. Prueba Chrome o Edge actualizado; no se generará un archivo incompatible.');
  }
  const logo=await animatedImage(logoUrl);job.images.push(logo);
  for(const p of products){if(job.cancel)return;const img=await animatedImage(p.url);job.images.push(img);p.image=img;}
  let cover;
  if(source.type==='video/mp4'){
   objectUrl=URL.createObjectURL(source);cover=document.createElement('video');job.media=cover;cover.muted=true;cover.loop=true;cover.playsInline=true;cover.preload='auto';
   await new Promise((resolve,reject)=>{cover.onloadeddata=resolve;cover.onerror=()=>reject(Error('No se pudo abrir el video principal.'));cover.src=objectUrl;});
  }else{cover=await createImageBitmap(source);job.images.push(cover);}
  if(job.cancel)return;
  canvas.hidden=false;
  function draw(t){
   ctx.fillStyle='#101321';ctx.fillRect(0,0,1080,1350);
   ctx.fillStyle='#fff';ctx.fillRect(0,0,1080,90);fitAnimated(ctx,logo,30,10,220,70);
   ctx.fillStyle='#831a80';ctx.font='bold 30px Arial';ctx.textAlign='right';ctx.fillText('TECNOLOGÍA PREMIUM',1040,58);
   ctx.fillStyle='#090d16';ctx.fillRect(0,90,1080,900);fitAnimated(ctx,cover,0,90,1080,900);
   ctx.fillStyle='#fff';ctx.textAlign='left';ctx.font='bold 30px Arial';ctx.fillText('DESCUBRE MÁS PRODUCTOS',32,1035);
   const step=230,cycle=products.length*step,offset=(t*speed)%cycle;
   ctx.save();ctx.beginPath();ctx.rect(0,1050,1080,230);ctx.clip();
   for(let x=-offset,i=0;x<1080;x+=step,i++){const p=products[i%products.length];ctx.fillStyle='#fff';ctx.fillRect(x+5,1055,220,220);fitAnimated(ctx,p.image,x+11,1061,208,208);}
   ctx.restore();ctx.fillStyle='#831a80';ctx.fillRect(0,1280,1080,70);ctx.fillStyle='#fff';ctx.font='bold 30px Arial';ctx.textAlign='center';ctx.fillText('Descubre más en JIMPORT Ecuador · enlace en publicación',540,1324);
  }
  draw(0);
  if(job.media)await job.media.play();
  let resultPromise;
  if(exporting){
   job.stream=canvas.captureStream(30);const recorder=new MediaRecorder(job.stream,{mimeType:mime,videoBitsPerSecond:4500000});job.recorder=recorder;
   resultPromise=new Promise((resolve,reject)=>{const chunks=[];recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data);};recorder.onerror=()=>reject(Error('No se pudo grabar el MP4.'));recorder.onstop=()=>resolve(new Blob(chunks,{type:'video/mp4'}));});recorder.start(500);
  }
  const start=performance.now();
  await new Promise(resolve=>{function tick(now){if(job.cancel||signature!==animationSignature()||document.hidden){job.cancel=true;resolve();return;}const elapsed=(now-start)/1000;draw(elapsed);status.textContent=(exporting?'Generando MP4 ':'Reproduciendo vista previa ')+Math.min(duration,Math.floor(elapsed))+' / '+duration+' s';if(elapsed>=duration){resolve();return;}job.frame=requestAnimationFrame(tick);}job.frame=requestAnimationFrame(tick);});
  if(job.recorder&&job.recorder.state!=='inactive')job.recorder.stop();
  if(resultPromise){const blob=await resultPromise;if(!job.cancel){if(!blob.size||blob.size>50*1024*1024)throw Error('El archivo está vacío o supera los 50 MB. Reduce la duración.');animatedResult={blob,signature};if(download){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='JIMPORT-coleccion-animada.mp4';a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);}status.textContent='MP4 generado correctamente.';return blob;}}
  else if(!job.cancel)status.textContent='Vista previa terminada. Pulsa Descargar MP4 para generar el video.';
 }catch(e){status.textContent='No se pudo completar: '+e.message;return null;}
 finally{cancelAnimationFrame(job.frame);if(job.recorder&&job.recorder.state!=='inactive')job.recorder.stop();job.stream?.getTracks().forEach(t=>t.stop());job.media?.pause();if(objectUrl)URL.revokeObjectURL(objectUrl);job.images.forEach(i=>i.close());if(job.cancel)status.textContent='Animación detenida. No se publicó nada.';animationJob=null;updateButtons();}
}
$('aiAnimatedPreview').onclick=()=>runAnimated(false);
$('aiAnimatedExport').onclick=()=>runAnimated(true);
$('aiAnimatedStop').onclick=()=>{if(animationJob)animationJob.cancel=true;};
$('aiAnimatedUse').onclick=async()=>{if(!animatedResult||animatedResult.signature!==animationSignature()||animationJob)return;const blob=animatedResult.blob;setPreview(blob,true);$('aiCampaignNoPrice').checked=false;setMessage('Colección animada lista para guardar.');animatedResult=null;animatedButtons();};
for(const id of ['aiAnimatedSpeed','aiAnimatedDuration'])$(id).onchange=animatedButtons;

let collectionMode='organic';
function approvedCollection(){const c=state.activeCampaign;return c&&['approved','partially_published','published'].includes(c.status)&&!state.imageDirty&&!state.metaDirty?c:null;}
function collectionData(){const c=approvedCollection();if(!c)return null;return {brand:'JIMPORT Ecuador',campaign_id:c.id,format:'collection',objective:'traffic',cta:'SHOP_NOW',destination:campaignUrl(c.id),caption:withBusinessFooter($('aiCampaignCaption').value.trim()),cover:{type:isVideoPath(c.image_path)?'video':'image',url:imageUrl(c.image_path)},products:state.items.map(x=>({id:x.product_id,title:x.title_snapshot,image:x.image_url,url:x.product_url})),budget:null,activation:'manual'};}
function renderCollectionMode(){
 const cover=$('aiCollectionCover');if(!cover)return;
 const ads=collectionMode==='ads',c=approvedCollection(),data=collectionData();
 $('aiModeOrganic').setAttribute('aria-pressed',String(!ads));$('aiModeAds').setAttribute('aria-pressed',String(ads));
 $('aiOrganicPanel').hidden=ads;$('aiAdsPanel').hidden=!ads;
 $('aiModeHint').textContent=ads?'Prepara un anuncio de colección para Meta sin activarlo ni gastar.':'Publicación gratuita de las fotos del producto en un carrusel tradicional.';
 const url=state.imageObjectUrl||'',key=url+'|'+isPrimaryVideo();
 if(cover.dataset.key!==key){cover.dataset.key=key;cover.replaceChildren();if(url){const media=document.createElement(isPrimaryVideo()?'video':'img');media.src=url;if(isPrimaryVideo()){media.controls=true;media.muted=true;media.playsInline=true;media.preload='metadata';}else media.alt='Publicidad principal';cover.append(media);}else cover.textContent='Importa una imagen o video principal';}
 const strip=$('aiCollectionStrip');strip.replaceChildren();if(!selectedProductItems().length)strip.textContent='Selecciona los productos que aparecerán debajo.';for(const p of selectedProductItems().slice(0,8)){const a=document.createElement('a');a.href=p.link;a.target='_blank';a.rel='noopener';a.title=p.title;const img=document.createElement('img');img.src=chosenPhoto(p);img.alt=p.title;a.setAttribute('aria-label','Ver '+p.title);a.append(img);strip.append(a);}
 $('aiCollectionCTA').href=state.activeProduct?.link||'/';
 $('aiCollectionCopy').textContent=$('aiCampaignCaption').value.trim().slice(0,300);
 $('aiAdsCopy').disabled=!data||state.busy;$('aiAdsExport').disabled=!data||state.busy;
 const assets=$('aiAdsAssets');assets.replaceChildren();if(data){const list=[{title:'Abrir archivo principal',url:data.cover.url},...data.products.map(p=>({title:'Foto · '+p.title,url:p.image}))];for(const item of list){const a=document.createElement('a');a.href=item.url;a.target='_blank';a.rel='noopener';a.textContent=item.title+' ↗';assets.append(a);}const note=document.createElement('p');note.className='muted';note.textContent=data.products.length<4?'Para una colección de catálogo, selecciona al menos cuatro productos si Meta lo exige.':'Materiales preparados para configurar tu colección en Meta.';assets.append(note);}
}
$('aiModeOrganic').onclick=()=>{collectionMode='organic';renderCollectionMode();};
$('aiModeAds').onclick=()=>{collectionMode='ads';renderCollectionMode();};
$('aiAdsCopy').onclick=async()=>{const d=collectionData();if(!d)return;try{await navigator.clipboard.writeText(d.caption+'\\n\\nCompra aquí: '+d.destination);$('aiAdsStatus').textContent='Texto y enlace copiados.';}catch{$('aiAdsStatus').textContent='No se pudo copiar. Descarga la ficha de anuncio.';}};
$('aiAdsExport').onclick=()=>{const d=collectionData();if(!d)return;const blob=new Blob([JSON.stringify(d,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='JIMPORT-coleccion-'+d.campaign_id+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('aiAdsStatus').textContent='Ficha descargada. No se creó ni activó ningún anuncio.';};

async function facebookPhotoJob(id){const hex=(await sha256(new Blob(['jimport:facebook-photos:'+id]))).slice(0,32);return hex.replace(/^(........)(....)(....)(....)(............)$/,'$1-$2-$3-$4-$5');}
function fbPhotosStatus(c){const log=state.fbPhotoLogs.get(c?.id);return log?.status==='pending'?(Date.now()-new Date(log.created_at).getTime()>900000?'uncertain':'publishing'):log?.status||'not_started';}
async function loadFacebookPhotoLog(c){if(!c||!isVideoPath(c.image_path))return;try{const {data,error}=await db.from('jimport_marketing_posts').select('status,external_id,created_at').eq('job',await facebookPhotoJob(c.id)).eq('platform','Facebook').maybeSingle();if(error)throw error;state.fbPhotoLogs.set(c.id,data);}catch{state.fbPhotoLogs.set(c.id,{status:'uncertain'});}}
function updateButtons() {
  renderMarketplace();
  proButtons();
  animatedButtons();
  renderCaptionPreview();
  renderCollectionMode();
  renderPublicationPreview();
  const hasProduct=!!state.activeProduct,hasImage=!!state.imageBlob,c=state.activeCampaign;
  const disable=(id,value)=>{const el=$(id);if(el)el.disabled=!!value;};
  disable('aiCampaignGenerate',!hasProduct||state.busy);
  disable('aiCampaignCopyProductImage',!hasProduct||state.busy);
  disable('aiCampaignCopyPrompt',!hasProduct||state.busy);
  disable('aiCarouselUpload',!hasProduct||state.busy);
  disable('aiPrimaryVideoUpload',!hasProduct||state.busy);
  disable('aiCampaignChoose',!hasProduct||state.busy);
  disable('aiCampaignClear',!hasImage||state.busy);
  disable('aiCampaignStartOver',!hasProduct||state.busy);
  disable('aiCampaignSave',!!animationJob||!hasProduct||(!hasCustomCover()&&!selectedCatalogPhotos().length)||state.busy||(!state.imageDirty&&!state.metaDirty&&savedComposition(c)));
  disable('aiCampaignApprove',!savedComposition(c)||!selectedProductItems().length||!c||c.status!=='generated'||state.busy||!hasImage||state.imageDirty||state.metaDirty||!$('aiCampaignNoPrice').checked);
  
  disable('aiCampaignPublishFB',!savedComposition(c)||!c||!['approved','partially_published'].includes(c.status)||c.facebook_status==='published'||c.facebook_status==='publishing'||c.facebook_status==='uncertain'||!hasImage||state.imageDirty||state.metaDirty||state.busy);
  const fbButton=$('aiCampaignPublishFB');if(fbButton){fbButton.textContent=isPrimaryVideo()?'Publicar video en Facebook':'Publicar carrusel de fotos en Facebook';}
  const photoButton=$('aiCampaignPublishFBPhotos'),photoState=$('aiCampaignFacebookPhotosState'),video=isPrimaryVideo(),ps=fbPhotosStatus(c);
  photoButton.hidden=!video;photoState.parentElement.hidden=!video;
  photoState.textContent=channelLabel(ps);photoState.className='badge '+statusClass(ps);
  disable('aiCampaignPublishFBPhotos',!video||!c||!['approved','partially_published','published'].includes(c.status)||!state.fbPhotoLogs.has(c.id)||!['not_started','failed'].includes(ps)||!selectedCatalogPhotos().length||state.busy||state.imageDirty||state.metaDirty);
  disable('aiCampaignPublishIG',!savedComposition(c)||!c||!['approved','partially_published'].includes(c.status)||c.instagram_status==='published'||c.instagram_status==='publishing'||c.instagram_status==='uncertain'||!hasImage||state.imageDirty||state.metaDirty||state.busy);
  const link=c&&['approved','partially_published','published'].includes(c.status)?(state.items.find(x=>x.product_id===c.product_id)?.product_url||state.activeProduct?.link||SITE+'/?producto='+encodeURIComponent(c.product_id)):'';
  const publicLink=$('aiCampaignPublicLink'),openLink=$('aiCampaignOpenLink');
  if(publicLink)publicLink.value=link;
  if(openLink){openLink.hidden=!link;if(link)openLink.href=link;else openLink.removeAttribute('href');}
  const fb=$('aiCampaignFacebookState'),ig=$('aiCampaignInstagramState');
  if(fb){fb.textContent=channelLabel(c?.facebook_status);fb.className='badge '+statusClass(c?.facebook_status);}
  if(ig){ig.textContent=channelLabel(c?.instagram_status);ig.className='badge '+statusClass(c?.instagram_status);}
  const recover=$('aiCampaignRecoverIG');recover.hidden=c?.instagram_status!=='uncertain';recover.disabled=state.busy;
  const errorBox=$('aiCampaignLastError');
  if(errorBox){const detail=String(c?.last_error||'').trim();errorBox.textContent=detail?'Detalle del último intento: '+detail:'';errorBox.hidden=!detail;}
}
function updateCounts() {
  proDashboard();
  const counts={pending:0,generated:0,approved:0,published:0};
  for(const p of state.products){
    const s=productState(p);
    if(s==='pending')counts.pending++;
    else if(s==='generated')counts.generated++;
    else if(s==='approved')counts.approved++;
    else if(['published','partially_published'].includes(s))counts.published++;
  }
  const labels=[['Pendientes',counts.pending],['Generados',counts.generated],['Aprobados',counts.approved],['Publicados',counts.published]];
  const box=$('aiCampaignCounts');box.replaceChildren();
  for(const [label,value] of labels){const tile=document.createElement('div');tile.className='progress-tile';const n=document.createElement('strong');n.textContent=value;const small=document.createElement('small');small.textContent=label;tile.append(n,small);box.append(tile);}
}
function renderProductList() {
  const box=$('aiCampaignProductList');box.replaceChildren();
  const q=$('aiCampaignSearch').value.toLocaleLowerCase('es');
  const filter=$('aiCampaignFilter').value;
  const visible=state.products.filter(p=>{
    const s=productState(p);
    const text=(p.title+' '+p.brand+' '+p.product_type).toLocaleLowerCase('es');
    return (!q||text.includes(q))&&(filter==='all'||(filter==='published'?['published','partially_published'].includes(s):filter==='approved'?s==='approved':s===filter));
  });
  if(!visible.length){const p=document.createElement('p');p.className='muted';p.textContent='No hay productos en esta lista.';box.append(p);return;}
  for(const product of visible){
    const campaign=state.campaigns.find(c=>c.product_id===product.id&&c.status!=='archived');
    const legacy=state.legacyQueue.get(product.id);
    const row=document.createElement('button');row.type='button';row.className='ai-campaign-product'+(state.activeProduct?.id===product.id?' active':'');row.style.width='100%';row.style.textAlign='left';
    const img=document.createElement('img');img.src=product.image_link;img.alt=product.title;img.loading='lazy';
    const info=document.createElement('span');info.style.flex='1';info.style.minWidth='0';
    const name=document.createElement('strong');name.textContent=product.title;
    const detail=document.createElement('small');detail.textContent=(product.brand||'JIMPORT')+' · '+statusNames[productState(product)];
    const networks=document.createElement('small');networks.textContent=campaign?'FB: '+channelLabel(campaign.facebook_status)+' · IG: '+channelLabel(campaign.instagram_status):legacy?'FB: '+channelLabel(legacy.facebook_status)+' · IG: '+channelLabel(legacy.instagram_status):'Aún sin flyer';
    info.append(name,detail,networks);row.append(img,info);
    row.onclick=()=>selectProduct(product.id);
    box.append(row);
  }
}
function fillProductSelectors() {
  const select=$('aiCampaignProduct');const old=state.activeProduct?.id;
  select.replaceChildren(...state.products.map(p=>new Option(p.title,p.id)));
  if(old&&state.products.some(p=>p.id===old))select.value=old;
  else if(state.products.length)select.value=state.products[0].id;
  renderCarouselOptions();
}
function photoOptions(p){return [...new Set([p.image_link,...String(p.additional_image_link||'').split(',').map(x=>x.trim())].filter(x=>/^https:\/\//i.test(x||'')))];}
function chosenPhoto(p){return state.photoChoices.get(p.id)||p.image_link;}
function renderPrimaryPhoto(){const picker=$('aiPrimaryPhoto');if(!picker)return;picker.replaceChildren();const p=state.activeProduct;picker.disabled=!p||state.busy;if(!p)return;const options=photoOptions(p);if(!options.includes(chosenPhoto(p)))options.push(chosenPhoto(p));options.forEach((url,i)=>picker.add(new Option(i===0?'Foto principal':'Foto '+(i+1),url)));picker.value=chosenPhoto(p);picker.onchange=()=>{state.photoChoices.set(p.id,picker.value);state.metaDirty=true;renderSelectedCarousel();syncPrompt();updateButtons();};}
function selectedProductItems(){return state.activeProduct?[state.activeProduct]:[];}
function catalogPhotos(p){return photoOptions(p);}
const PHOTO_SELECTION_MARK='\n[JIMPORT_CAROUSEL_PHOTOS]';
function selectedCatalogPhotos(p=state.activeProduct){const all=p?catalogPhotos(p):[];return state.photoSelection===null||state.photoSelection===undefined?all:all.filter(url=>state.photoSelection.has(url));}
function hasCustomCover(){return !!state.imageBlob&&(state.imageDirty||!/-catalog-/.test(state.activeCampaign?.image_path||''));}
function restorePhotoSelection(){const row=state.items.find(x=>x.product_id===state.activeProduct?.id);const raw=String(row?.description_snapshot||'');const pos=raw.lastIndexOf(PHOTO_SELECTION_MARK);if(pos<0)return null;try{const urls=JSON.parse(raw.slice(pos+PHOTO_SELECTION_MARK.length));return Array.isArray(urls)?new Set(urls.filter(x=>typeof x==='string')):null;}catch{return null;}}
function renderCarouselOptions(){renderSelectedCarousel();}
function renderSelectedCarousel(){
 const box=$('aiCarouselPreview');if(!box)return;box.replaceChildren();renderPrimaryPhoto();
 const p=state.activeProduct,photos=p?catalogPhotos(p):[];
 for(const [index,url] of photos.entries()){const img=document.createElement('img');img.src=url;img.alt='Foto '+(index+1)+' de '+p.title;img.loading='lazy';img.style.cssText='width:86px;height:86px;object-fit:contain;background:white;border-radius:8px;flex:none';box.append(img);}
 $('aiCarouselSelectedCount').textContent=photos.length+' fotos del producto';
 renderUploadedSlides();renderPublicationPreview();
}
function getCarouselSlides({forPublish=false,campaign=null,items=null}={}){
 const p=state.activeProduct;if(!p)return [];
 const photos=selectedCatalogPhotos(p),custom=hasCustomCover(),slides=[];
 if(custom){slides.push({type:isPrimaryVideo()?'video':'image',url:forPublish&&campaign?imageUrl(campaign.image_path):state.imageObjectUrl,label:'Publicidad principal',primary:true});}
 for(const [index,url] of photos.entries()){
  const savedFirst=forPublish&&campaign&&!custom&&index===0;
  slides.push({type:'image',url:savedFirst?imageUrl(campaign.image_path):url,label:'Foto '+(catalogPhotos(p).indexOf(url)+1)+' · '+p.title,primary:savedFirst});
 }
 return slides.filter((x,i,a)=>a.findIndex(y=>y.url===x.url)===i);
}
function renderPublicationPreview(){
 const box=$('aiCarouselPublicationPreview');if(!box)return;box.replaceChildren();
 const p=state.activeProduct,all=p?catalogPhotos(p):[],chosen=selectedCatalogPhotos(p),custom=hasCustomCover(),limit=10-(custom?1:0),visible=chosen.slice(0,limit);
 const total=visible.length+(custom?1:0);
 $('aiCarouselPreviewCount').textContent=total+' / 10';
 $('aiCarouselSlideCount').textContent=total+' diapositivas previstas';
 $('aiCarouselPreviewNote').textContent=chosen.length>limit?'Hay más fotos seleccionadas que espacios disponibles. Solo se publicarán las primeras '+limit+' fotos del catálogo.':'Marca las fotos que quieres publicar. Las desmarcadas no se enviarán.';
 if(!p){box.textContent='Selecciona un producto para preparar la vista previa.';return;}
 if(custom){const card=document.createElement('div');card.className='ai-publication-slide';const media=document.createElement(isPrimaryVideo()?'video':'img');media.src=state.imageObjectUrl;if(isPrimaryVideo())media.controls=true;else media.alt='Publicidad principal';const label=document.createElement('strong');label.textContent='1 · Flyer o video principal';card.append(media,label);box.append(card);}
 for(const [index,url] of all.entries()){
  const included=chosen.includes(url),position=visible.indexOf(url),card=document.createElement('div');card.className='ai-publication-slide';card.style.opacity=included?'1':'.58';
  const label=document.createElement('label');label.style.cssText='display:flex;align-items:center;gap:8px;cursor:pointer;font-weight:700;margin:0';
  const check=document.createElement('input');check.type='checkbox';check.checked=included;check.disabled=state.busy;check.style.cssText='width:20px;height:20px;accent-color:#97f4d9;margin:0';check.setAttribute('aria-label','Incluir foto '+(index+1));
  check.onchange=()=>{const next=new Set(selectedCatalogPhotos(p));if(check.checked){if(next.size>=limit){check.checked=false;setMessage('Máximo '+limit+' fotos del catálogo con la portada actual.',true);return;}next.add(url);}else next.delete(url);state.photoSelection=next;state.metaDirty=true;$('aiCampaignNoPrice').checked=false;renderPublicationPreview();updateButtons();};
  label.append(check,document.createTextNode(included?(position>=0?'✓ Publicar · '+(position+1+(custom?1:0)):'Fuera del límite'):'No publicar'));
  const img=document.createElement('img');img.src=url;img.alt='Foto '+(index+1)+' de '+p.title;img.loading='lazy';
  const title=document.createElement('strong');title.textContent='Foto '+(index+1);card.append(img,title,label);box.append(card);
 }
}
function renderUploadedSlides() {
  const box=$('aiCarouselUploads');if(!box)return;box.replaceChildren();
  if(!state.uploadedSlides.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='Todavía no has añadido contenido propio.';box.append(empty);return;}
  state.uploadedSlides.forEach((slide,index)=>{
    const card=document.createElement('div');card.className='ai-upload-slide';
    let media;
    if(slide.type==='video'){media=document.createElement('video');media.src=slide.previewUrl||slide.url;media.controls=true;media.muted=true;media.playsInline=true;media.preload='metadata';}
    else{media=document.createElement('img');media.src=slide.previewUrl||slide.url;media.alt=slide.name;media.loading='lazy';}
    const name=document.createElement('strong');name.textContent=(index+1)+'. '+slide.name;
    const type=document.createElement('small');type.textContent=slide.type==='video'?'Video MP4':'Imagen';
    const actions=document.createElement('div');actions.className='actions';
    const up=document.createElement('button');up.type='button';up.textContent='↑';up.title='Mover antes';up.disabled=index===0;up.onclick=()=>moveUploadedSlide(slide.id,-1);
    const down=document.createElement('button');down.type='button';down.textContent='↓';down.title='Mover después';down.disabled=index===state.uploadedSlides.length-1;down.onclick=()=>moveUploadedSlide(slide.id,1);
    const remove=document.createElement('button');remove.type='button';remove.textContent='Quitar';remove.onclick=()=>removeUploadedSlide(slide.id);
    actions.append(up,down,remove);card.append(media,name,type,actions);box.append(card);
  });
}
function moveUploadedSlide(id,delta) {
  const index=state.uploadedSlides.findIndex(x=>x.id===id),next=index+delta;
  if(index<0||next<0||next>=state.uploadedSlides.length)return;
  [state.uploadedSlides[index],state.uploadedSlides[next]]=[state.uploadedSlides[next],state.uploadedSlides[index]];
  state.metaDirty=true;renderUploadedSlides();renderPublicationPreview();updateButtons();
}
function removeUploadedSlide(id) {
  const index=state.uploadedSlides.findIndex(x=>x.id===id);if(index<0)return;
  const slide=state.uploadedSlides[index];if(slide.previewUrl?.startsWith('blob:'))URL.revokeObjectURL(slide.previewUrl);
  state.uploadedSlides.splice(index,1);state.metaDirty=true;
  renderUploadedSlides();renderPublicationPreview();updateButtons();
}
async function getVideoDuration(file) {
  const url=URL.createObjectURL(file);
  try{return await new Promise((resolve,reject)=>{const video=document.createElement('video');video.preload='metadata';const timer=setTimeout(()=>reject(Error('Tiempo de lectura agotado. Prueba otro navegador o un MP4 H.264.')),15000);video.onloadedmetadata=()=>{clearTimeout(timer);resolve(video.duration);};video.onerror=()=>{clearTimeout(timer);reject(Error('No se pudo leer el video. El navegador puede no admitir su códec; prueba MP4 H.264.'));};video.src=url;});}
  finally{URL.revokeObjectURL(url);}
}
async function handleCarouselMediaFiles(files) {
  if(!files?.length||state.busy)return;
  for(const file of [...files]){
    const current=getCarouselSlides({includeExtras:false}).length;
    if(current>=10){setMessage('El carrusel ya tiene 10 diapositivas. Quita una para añadir más contenido.',true);break;}
    if(['image/jpeg','image/png','image/webp'].includes(file.type)){
      if(file.size>20*1024*1024){setMessage('La imagen '+file.name+' supera el límite de 20 MB.',true);continue;}
      const previewUrl=URL.createObjectURL(file);
      state.uploadedSlides.push({id:crypto.randomUUID(),file,type:'image',name:file.name,previewUrl,url:null,path:null});
    }else if(file.type==='video/mp4'){
      if(file.size>50*1024*1024){setMessage('El video '+file.name+' supera el límite de 50 MB.',true);continue;}
      try{
        const duration=await getVideoDuration(file);
        if(duration<3||duration>60){setMessage('El video '+file.name+' debe durar entre 3 y 60 segundos para el carrusel de Instagram.',true);continue;}
      }catch(e){setMessage(e.message,true);continue;}
      const previewUrl=URL.createObjectURL(file);
      state.uploadedSlides.push({id:crypto.randomUUID(),file,type:'video',name:file.name,previewUrl,url:null,path:null});
    }else{
      setMessage('Formato no admitido: '+file.name+'. Usa JPG, PNG, WebP o MP4.',true);
    }
    state.metaDirty=true;
  }
  renderUploadedSlides();renderPublicationPreview();updateButtons();
  if(state.uploadedSlides.length)setMessage('Contenido añadido. Guarda los cambios para almacenarlo y preparar el carrusel.');
}
async function loadUploadedSlides(campaignId) {
  const prefix='social-carousel/'+campaignId+'/uploads';
  const {data,error}=await db.storage.from(BUCKET).list(prefix,{limit:100});
  if(error)throw error;
  state.uploadedSlides=(data||[]).filter(x=>x.name).sort((a,b)=>a.name.localeCompare(b.name)).map(file=>{
    const path=prefix+'/'+file.name,video=/\.mp4$/i.test(file.name);
    return {id:path,file:null,type:video?'video':'image',name:file.name.replace(/^\d+-/,'').replace(/-[a-f0-9]{12}\.(jpg|mp4)$/i,''),path,url:db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl,previewUrl:db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl};
  });
  renderUploadedSlides();renderPublicationPreview();
}
async function saveUploadedSlides(campaignId) {
  const prefix='social-carousel/'+campaignId+'/uploads';
  const {data:existing,error:listError}=await db.storage.from(BUCKET).list(prefix,{limit:100});
  if(listError)throw listError;
  const saved=[];
  for(let index=0;index<state.uploadedSlides.length;index++){
    const slide=state.uploadedSlides[index];
    if(!slide.file&&slide.path){saved.push(slide);continue;}
    const blob=slide.type==='image'?await normalizeImage(slide.file):slide.file;
    const hash=await sha256(blob),ext=slide.type==='video'?'mp4':'jpg';
    const safeName=String(slide.name||'archivo').replace(/[^a-zA-Z0-9._-]+/g,'-').slice(0,55);
    const path=prefix+'/'+String(index+1).padStart(2,'0')+'-'+safeName+'-'+hash.slice(0,12)+'.'+ext;
    const contentType=slide.type==='video'?'video/mp4':'image/jpeg';
    const {error}=await db.storage.from(BUCKET).upload(path,blob,{contentType,upsert:true});
    if(error)throw error;
    const url=db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
    if(slide.previewUrl?.startsWith('blob:'))URL.revokeObjectURL(slide.previewUrl);
    saved.push({...slide,file:null,path,url,previewUrl:url});
  }
  const keep=new Set(saved.map(x=>x.path));
  const stale=(existing||[]).filter(x=>x.name).map(x=>prefix+'/'+x.name).filter(path=>!keep.has(path));
  if(stale.length){const {error}=await db.storage.from(BUCKET).remove(stale);if(error)throw error;}
  state.uploadedSlides=saved;renderUploadedSlides();renderPublicationPreview();
}
function moveCarouselItem(id,delta) {
  const ids=[...state.selectedItems];
  const index=ids.indexOf(id),next=index+delta;
  if(index<0||next<0||next>=ids.length)return;
  [ids[index],ids[next]]=[ids[next],ids[index]];
  state.selectedItems=new Set(ids);
  state.metaDirty=true;renderCarouselOptions();syncPrompt();updateButtons();
}
function buildPrompt() {
  return state.activeProduct?'Genera un flayer para instagram y facebook que sea profesional y que uses mi logo original y que sea llamativo para los clientes recuerda debe ser llamativo y atractivo usando un enganche para que revisen el producto.':'';
}
function syncPrompt() {
  state.prompt=buildPrompt();
  const field=$('aiCampaignPrompt');if(field)field.value=state.prompt;
  const button=$('aiCampaignGenerate');if(button)button.disabled=!state.activeProduct||state.busy;
  prepareClipboardImages();
}
const copyTimers=new Map();
function copyFeedback(id,kind,message){
  const button=$(id),status=$('aiCopyStatus');if(!button)return;
  if(!button.dataset.originalLabel)button.dataset.originalLabel=button.textContent;
  clearTimeout(copyTimers.get(id));
  button.classList.toggle('ai-copy-success',kind==='success');
  button.classList.toggle('ai-copy-error',kind==='error');
  button.textContent=kind==='success'?'✓ '+message:kind==='error'?'✕ '+message:'Copiando…';
  if(status){status.textContent=kind==='pending'?'Preparando imagen…':kind==='success'?message+' · listo para pegar con Ctrl + V.':message+' · no se copió al portapapeles.';status.dataset.kind=kind;}
  if(kind!=='pending')copyTimers.set(id,setTimeout(()=>{button.textContent=button.dataset.originalLabel;button.classList.remove('ai-copy-success','ai-copy-error');},3500));
}
async function copyPromptOnly() {
  syncPrompt();if(!state.prompt)return;
  const id='aiCampaignCopyPrompt';
  try{await navigator.clipboard.writeText(state.prompt);copyFeedback(id,'success','Instrucciones copiadas');}
  catch{const field=$('aiCampaignPrompt');field.hidden=false;field.removeAttribute('aria-hidden');field.focus();field.select();copyFeedback(id,'error','No se pudo copiar');}
}
const logoUrl=new URL('/assets/logo-jimport.png',location.origin).href;
const clipboardImages=new Map();
async function loadClipboardImage(url){
  const img=new Image();
  img.crossOrigin='anonymous';
  await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=()=>reject(Error('No se pudo cargar la imagen original.'));img.src=url;});
  return img;
}
async function imagePng(url){
  let img;
  try{img=await loadClipboardImage(url);}catch(error){
    if(new URL(url,location.origin).origin===location.origin)throw error;
    const response=await fetch('/api/jimport-flyer-ai',{method:'POST',headers:await authHeaders(),body:JSON.stringify({action:'photo',url})});
    if(!response.ok)throw Error('No se pudo recuperar la foto original.');
    const objectUrl=URL.createObjectURL(await response.blob());
    try{img=await loadClipboardImage(objectUrl);}finally{URL.revokeObjectURL(objectUrl);}
  }
  const canvas=document.createElement('canvas');
  canvas.width=img.naturalWidth;canvas.height=img.naturalHeight;
  canvas.getContext('2d').drawImage(img,0,0);
  return new Promise((resolve,reject)=>canvas.toBlob(blob=>blob&&blob.type==='image/png'?resolve(blob):reject(Error('No se pudo preparar PNG.')),'image/png'));
}
function prepareImage(url){
  if(!url)return null;
  let entry=clipboardImages.get(url);
  if(entry)return entry;
  entry={blob:null,error:null};
  clipboardImages.set(url,entry);
  entry.promise=imagePng(url).then(blob=>{entry.blob=blob;},error=>{entry.error=error;});
  if(clipboardImages.size>12){for(const key of clipboardImages.keys()){if(key!==logoUrl&&key!==url){clipboardImages.delete(key);break;}}}
  return entry;
}
function prepareClipboardImages(){
  prepareImage(logoUrl);
  if(state.activeProduct)prepareImage(chosenPhoto(state.activeProduct));
}
function showImageFallback(url){
  const box=$('aiCopyFallback'),img=$('aiCopyFallbackImage');
  if(box&&img){img.src=url;box.hidden=false;}
}
async function copyImageOnly(id,url,success){
  if(!url||state.busy)return;
  const box=$('aiCopyFallback');if(box)box.hidden=true;
  const entry=prepareImage(url);
  if(!entry.blob&&!entry.error){
    copyFeedback(id,'pending','');
    await entry.promise;
    if(entry.blob){copyFeedback(id,'pending','');}else{copyFeedback(id,'error','No se pudo preparar');}
    const status=$('aiCopyStatus');if(status){status.textContent=entry.blob?'Imagen preparada. Pulsa otra vez para copiarla; todavía no se ha copiado nada.':'No se pudo preparar la imagen. Usa la alternativa de abajo.';status.dataset.kind=entry.blob?'pending':'error';}
    const button=$(id);if(button&&entry.blob){button.classList.remove('ai-copy-success');button.textContent=button.dataset.originalLabel;}
    if(!entry.blob)showImageFallback(url);
    return;
  }
  copyFeedback(id,'pending','');
  try{
    if(entry.error)throw entry.error;
    if(!navigator.clipboard?.write||!window.ClipboardItem)throw Error('Este navegador no permite copiar imágenes.');
    await navigator.clipboard.write([new ClipboardItem({'image/png':entry.blob})]);
    copyFeedback(id,'success',success);
  }catch(e){
    copyFeedback(id,'error','No se pudo copiar');
    const status=$('aiCopyStatus');if(status)status.textContent='No se copió la imagen. El portapapeles conserva su contenido anterior. Usa la alternativa de abajo.';
    showImageFallback(url);
  }
}
function copyProductImage(){
  if(!state.activeProduct)return;
  return copyImageOnly('aiCampaignCopyProductImage',chosenPhoto(state.activeProduct),'Imagen copiada');
}
function copyLogoImage(){
  return copyImageOnly('aiCampaignCopyLogo',logoUrl,'Logo copiado');
}
prepareClipboardImages();
function copyPrompt(){
  window.open('https://chatgpt.com/','_blank','noopener,noreferrer');
}
const BUSINESS_FOOTER = "⚡ JIMPORT ECUADOR | TECNOLOGÍA PREMIUM\nDescubre tecnología innovadora, productos de calidad y las mejores marcas: UGREEN, ANKER, DJI y más.\n📍 Ubicación: Latacunga, calle 10 de Agosto y Paraguay.\n📲 WhatsApp: 099 264 9832\n🌐 Tienda online: https://jimport-web.vercel.app/\n🚚 Envíos a todo Ecuador.\n🎵 TikTok: https://www.tiktok.com/@jimport._\n✨ ¡Eleva tu experiencia tecnológica con JIMPORT!";
function withBusinessFooter(input, limit=2200) {
  let body=String(input||'').replace(/^[ \t]*🎵 TikTok: (?:@?jimport\._|https:\/\/www\.tiktok\.com\/@jimport\._(?:\?[^\r\n]*)?)[ \t]*(?=\r?$)/gm,'🎵 TikTok: https://www.tiktok.com/@jimport._').split(BUSINESS_FOOTER).join('').replace(/^[ \t]*(?:🛒[ \t]*)?Consulta disponibilidad y ficha completa:[^\n\r]*$/gim,'').trim();
  const tags=body.match(/(?:^|\n)(#[^\s#]+(?:[ \t]+#[^\s#]+)*[ \t]*)$/u);
  const tail=tags?'\n\n'+tags[1].trim():'';
  if(tags)body=body.slice(0,tags.index).trim();
  const room=Math.max(0,limit-BUSINESS_FOOTER.length-tail.length-2);
  body=body.slice(0,room).trimEnd().replace(/[\uD800-\uDBFF]$/,'');
  return (body?body+'\n\n':'')+BUSINESS_FOOTER+tail;
}
function productCaption(p) {
  const raw=String(p.description||'').replace(/<[^>]+>/g,' ').replace(/&nbsp;/gi,' ').replace(/#{1,6}\s*/g,' ').replace(/\*\*/g,'');
  const sentences=raw.split(/(?<=[.!?])\s+|\n+/).filter(x=>!/precio|descuento|\$|USD/i.test(x)).map(x=>clean(x)).filter(x=>x.length>20&&x.length<340);
  const icons=/micr[oó]fono|audio|aud[ií]fono/i.test(p.title)?['🎙️','🔊','🎧']:/cargador|power bank|bater[ií]a|\b\d+\s*mAh\b/i.test(p.title)?['⚡','🔋','🔌']:/cable|adaptador/i.test(p.title)?['🔌','⚡','🔗']:['✨','⚙️','🔹'];
  return withBusinessFooter(['✨ '+p.title,'Descubre tecnología premium con JIMPORT Ecuador.',...sentences.slice(0,3).map((s,i)=>icons[i]+' '+s),'#JIMPORT #TecnologíaPremium #Ecuador'].join('\n\n'),1800);
}
function renderCaptionPreview(){
 const box=$('aiCaptionPreview');if(!box)return;box.replaceChildren();
 const title=document.createElement('strong');title.textContent='Vista previa · Facebook e Instagram';box.append(title);
 const lines=$('aiCampaignCaption').value.split(/\n+/).filter(x=>x.trim());
 lines.forEach((line,i)=>{const p=document.createElement(i===0?'h3':'p');p.textContent=line.replace(/^#{1,6}\s+/,'');box.append(p);});
 const count=$('aiCaptionCount');if(count)count.textContent=$('aiCampaignCaption').value.length+' / 2200 caracteres';

}
async function selectProduct(id,force=false,campaignId=null) {
  if(state.busy&&!force){$('aiCampaignProduct').value=state.activeProduct?.id||'';return;}
  const p=productById(id);if(!p)return;
  if(!force&&state.activeProduct?.id===id)return;
  if(state.activeProduct&&(state.activeProduct.id!==id||force)&&(state.imageDirty||state.metaDirty)){
    if(!confirm('Hay cambios sin guardar en la campaña actual. ¿Descartarlos y cambiar de producto?')){
      $('aiCampaignProduct').value=state.activeProduct.id;return;
    }
  }
  state.uploadedSlides.forEach(x=>{if(x.previewUrl?.startsWith('blob:'))URL.revokeObjectURL(x.previewUrl);});
  state.uploadedSlides=[];
  state.activeProduct=p;state.activeCampaign=campaignId?state.campaigns.find(c=>c.id===campaignId)||null:state.campaigns.find(c=>c.product_id===id&&c.status!=='archived')||null;
  state.selectedItems=new Set([id]);state.items=[];state.photoChoices=new Map();state.photoSelection=null;
  $('aiCampaignProduct').value=id;
  $('aiCampaignCaption').value=withBusinessFooter(state.activeCampaign?.caption||productCaption(p));
  $('aiCampaignNoPrice').checked=false;
  if(state.activeCampaign){
    try{
      const {data,error}=await db.from('jimport_ai_campaign_items').select('*').eq('campaign_id',state.activeCampaign.id).order('position');
      if(error)throw error;state.items=data||[];
      state.selectedItems=new Set([id]);state.photoChoices=new Map();state.photoSelection=restorePhotoSelection();
      await loadUploadedSlides(state.activeCampaign.id);
      await loadFacebookPhotoLog(state.activeCampaign);
      $('aiCampaignCaption').value=withBusinessFooter(state.activeCampaign.caption||productCaption(p));
      const url=imageUrl(state.activeCampaign.image_path);
      const response=await fetch(url);if(!response.ok)throw Error('No se pudo recuperar la imagen guardada.');
      const savedBlob=await response.blob();setPreview(isVideoPath(state.activeCampaign.image_path)?new Blob([savedBlob],{type:'video/mp4'}):savedBlob,/-animated\.mp4$/i.test(state.activeCampaign.image_path));state.imageDirty=false;state.metaDirty=false;
      $('aiCampaignImageState').textContent='Imagen guardada · '+new Date(state.activeCampaign.created_at).toLocaleDateString('es-EC');
    }catch(e){setPreview(null);$('aiCampaignImageState').textContent='No se pudo cargar la campaña guardada: '+e.message;}
  } else {
    setPreview(null);state.metaDirty=false;$('aiCampaignCaption').value=productCaption(p);
  }
  renderCarouselOptions();syncPrompt();renderProductList();updateButtons();
}
async function refreshCampaigns() {
  const [campaigns,catalog,legacy,marketingLog]=await Promise.all([
    db.from('jimport_ai_campaigns').select('*').order('created_at',{ascending:false}).limit(1000),
    fetch('/api/meta-catalog.csv',{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('No se pudo cargar el catálogo');return r.text();}),
    db.from('jimport_social_queue').select('product_id,approved_at,facebook_status,instagram_status,last_error').limit(2000),
    db.from('jimport_marketing_posts').select('job,platform,status,external_id,created_at').order('created_at',{ascending:false}).limit(1000)
  ]);
  if(campaigns.error)throw campaigns.error;
  state.products=parseCSV(catalog).filter(p=>p.id&&p.availability==='in stock'&&p.image_link?.startsWith('https://')&&p.link?.startsWith('https://'));
  state.legacyQueue=new Map((legacy.error?[]:(legacy.data||[])).map(x=>[x.product_id,x]));
  const logs=new Map((marketingLog.error?[]:(marketingLog.data||[])).map(x=>[x.job+'|'+x.platform,x]));
  const campaignRows=campaigns.data||[],now=Date.now();
  state.fbPhotoLogs.clear();
  for(const c of campaignRows.filter(c=>isVideoPath(c.image_path)))state.fbPhotoLogs.set(c.id,marketingLog.error?{status:"uncertain"}:logs.get((await facebookPhotoJob(c.id))+"|Facebook")||null);
  for(const c of campaignRows){
    if(c.status==='archived')continue;
    const patch={};
    for(const [platform,key,idKey,dateKey] of [
      ['Facebook','facebook_status','facebook_post_id','facebook_published_at'],
      ['Instagram','instagram_status','instagram_post_id','instagram_published_at']
    ]){
      const log=logs.get(c.id+'|'+platform);
      if(log?.status==='published'){
        if(c[key]!=='published')patch[key]='published';
        if(log.external_id&&c[idKey]!==log.external_id)patch[idKey]=log.external_id;
        if(!c[dateKey])patch[dateKey]=log.created_at||new Date().toISOString();
      }else if(log?.status==='uncertain'){
        if(c[key]!=='uncertain')patch[key]='uncertain';
      }else if(c[key]==='publishing'&&(!log||log.status==='pending')&&now-new Date(log?.created_at||c.updated_at||c.created_at).getTime()>15*60*1000){
        patch[key]='uncertain';
        patch.last_error='El envío quedó sin confirmación. Verifica la red social antes de reintentar.';
      }
    }
    const fb=patch.facebook_status||c.facebook_status,ig=patch.instagram_status||c.instagram_status;
    const overall=fb==='published'&&ig==='published'?'published':(fb==='published'||ig==='published'?'partially_published':c.status);
    if(overall!==c.status)patch.status=overall;
    if(Object.keys(patch).length){
      patch.updated_at=new Date().toISOString();
      const {error}=await db.from('jimport_ai_campaigns').update(patch).eq('id',c.id);
      if(!error)Object.assign(c,patch);
    }
  }
  state.campaigns=campaignRows;
  updateCounts();renderProductList();fillProductSelectors();
  if(!state.activeProduct&&state.products.length)await selectProduct(state.products[0].id);
  else if(state.activeProduct)await selectProduct(state.activeProduct.id,true);
  renderHistory();
}
async function normalizeImage(blob) {
  const url=URL.createObjectURL(blob);
  try{
    const image=await new Promise((resolve,reject)=>{const i=new Image();i.onload=()=>resolve(i);i.onerror=()=>reject(Error('La imagen no se puede abrir.'));i.src=url;});
    const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1350;
    const ctx=canvas.getContext('2d');ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1080,1350);
    const scale=Math.min(1080/image.naturalWidth,1350/image.naturalHeight);
    const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,(1080-w)/2,(1350-h)/2,w,h);
    for(const quality of [.98,.95,.92,.88,.84,.8,.74,.68]){
      const out=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
      if(out&&out.size<=2_450_000)return out;
    }
    throw Error('La imagen sigue siendo demasiado pesada. Exporta una versión más ligera.');
  }finally{URL.revokeObjectURL(url);}
}
async function sha256(blob) {
  const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return [...new Uint8Array(digest)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function saveCampaign() {
  if(!state.activeProduct||state.busy)return;
  if(!selectedProductItems().length){alert('Selecciona un producto del catálogo.');return;}
  if(animationJob)return;
  state.busy=true;updateButtons();$('aiCampaignSave').textContent='Guardando carrusel…';
  let path=null,rowSaved=false;
  try{
    const p=state.activeProduct;
    $('aiCampaignSave').textContent='Guardando portada original…';
    const automatic=!hasCustomCover();
    if(automatic&&!selectedCatalogPhotos(p).length)throw Error('Selecciona al menos una foto.');
    const video=!automatic&&isPrimaryVideo(),blob=video?state.imageBlob:await normalizeImage(automatic?await imagePng(selectedCatalogPhotos(p)[0]):state.imageBlob),hash=await sha256(blob);
    if(blob.size>50*1024*1024)throw Error('El archivo principal supera los 50 MB. Reduce su duración o tamaño.');
    if(video||state.uploadedSlides.some(x=>x.type==='video')){
    const storageResponse=await fetch('/api/marketing-ai',{method:'POST',headers:await authHeaders(),body:JSON.stringify({action:'prepare-video-storage'})});
    const storageResult=await storageResponse.json().catch(()=>({}));
    if(!storageResponse.ok||storageResult.ok!==true)throw Error(storageResult.error||'No se pudo preparar el almacenamiento MP4.');
    }
    const id=state.activeCampaign?.status==='generated'?state.activeCampaign.id:crypto.randomUUID();
    path='campaigns/'+p.id+'/'+id+(automatic?'-catalog-':'-')+hash.slice(0,12)+(video?'.mp4':'.jpg');
    const {error:uploadError}=await db.storage.from(BUCKET).upload(path,blob,{contentType:video?'video/mp4':'image/jpeg',upsert:true});
    if(uploadError)throw uploadError;
    const row={
      product_id:p.id,title:p.title,caption:withBusinessFooter($('aiCampaignCaption').value.trim()||productCaption(p)),
      image_path:path,image_sha256:hash,status:'generated',
      facebook_status:'not_started',instagram_status:'not_started',
      facebook_post_id:null,instagram_post_id:null,approved_at:null,
      updated_at:new Date().toISOString()
    };
    let result;
    if(id===state.activeCampaign?.id){
      result=await db.from('jimport_ai_campaigns').update(row).eq('id',id).select('*').single();
    }else{
      result=await db.from('jimport_ai_campaigns').insert({...row,id}).select('*').single();
    }
    if(result.error)throw result.error;
    const campaign=result.data;rowSaved=true;state.activeCampaign=campaign;
    await loadFacebookPhotoLog(campaign);
    state.campaigns=[campaign,...state.campaigns.filter(x=>x.id!==campaign.id)];
    const itemRows=selectedProductItems().map((item,index)=>({
      product_id:item.id,position:index,title_snapshot:item.title,brand_snapshot:item.brand||'',
      description_snapshot:clean(item.description)+PHOTO_SELECTION_MARK+JSON.stringify(selectedCatalogPhotos(item).slice(0,10-(automatic?0:1))),image_url:selectedCatalogPhotos(item)[0]||catalogPhotos(item)[0],product_url:item.link
    }));
    const {error:itemError}=await db.rpc('jimport_ai_campaign_replace_items',{p_campaign_id:campaign.id,p_items:itemRows});
    if(itemError)throw itemError;
    if(automatic)setPreview(blob);
    state.items=itemRows;state.photoSelection=restorePhotoSelection();state.imageBlob=blob;state.imageDirty=false;state.metaDirty=false;state.activeCampaign=campaign;renderPublicationPreview();
    $('aiCampaignImageState').textContent='Publicidad principal guardada en la nube.';
    setMessage('Publicidad guardada. El producto salió de Pendientes.');
    updateCounts();renderProductList();renderHistory();updateButtons();
  }catch(e){
    if(path&&!rowSaved&&path!==state.activeCampaign?.image_path)await db.storage.from(BUCKET).remove([path]);
    if(rowSaved){updateCounts();renderProductList();renderHistory();updateButtons();}
    setMessage('No se pudo guardar la campaña: '+e.message+'. Si la imagen ya se guardó, puedes volver a pulsar Guardar para completar el carrusel.',true);
  }finally{state.busy=false;$('aiCampaignSave').textContent='Guardar carrusel del producto';updateButtons();}
}
async function approveCampaign() {
  const c=state.activeCampaign;if(!c||c.status!=='generated'||state.busy||!savedComposition(c))return;
  if(!$('aiCampaignNoPrice').checked){setMessage('Confirma que revisaste la imagen y que no tiene precios.',true);return;}
  if(!confirm('¿Aprobar esta publicidad y el carrusel de productos? Después podrás publicar por separado en Facebook e Instagram.'))return;
  state.busy=true;updateButtons();
  try{
    const {data,error}=await db.from('jimport_ai_campaigns').update({
      status:'approved',caption:withBusinessFooter($('aiCampaignCaption').value.trim()||c.caption),facebook_status:'ready',instagram_status:'ready',
      approved_at:new Date().toISOString(),updated_at:new Date().toISOString(),last_error:null
    }).eq('id',c.id).eq('status','generated').select('*').single();
    if(error)throw error;state.activeCampaign=data;state.metaDirty=false;state.campaigns=[data,...state.campaigns.filter(x=>x.id!==data.id)];
    setMessage('Campaña aprobada. Ya puedes publicar en cada red social.');
    updateCounts();renderProductList();renderHistory();updateButtons();
  }catch(e){setMessage('No se pudo aprobar: '+e.message,true);}
  finally{state.busy=false;updateButtons();}
}
async function authHeaders() {
  const {data}=await db.auth.getSession();
  if(!data.session?.access_token)throw Error('La sesión de administrador expiró. Inicia sesión otra vez.');
  return {Authorization:'Bearer '+data.session.access_token,'Content-Type':'application/json'};
}
async function blobToDataUrl(blob) {
  return await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.readAsDataURL(blob);});
}
async function resetPublication(c,legacy=false,confirmed=false){
 if(state.busy)return false;
 const id=legacy?c.product_id:c.id;
 if(!confirmed&&!confirm('¿Eliminar definitivamente esta campaña y sus publicaciones de Facebook e Instagram? Se cancelarán los envíos pendientes y podrás crear una campaña nueva. El catálogo no se modificará.'))return false;
 state.busy=true;updateButtons();
 try{
  const headers=await authHeaders();
  const call=async(manuallyRemoved=[])=>{const r=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'reset-publication',job:id,legacy,manuallyRemoved})});return {ok:r.ok,data:await r.json()};};
  let result=await call();
  if(!result.ok&&result.data.errors?.length){
   const detail=result.data.errors.map(e=>e.platform+': '+e.error).join('\n');
   setMessage(detail,true);
   const manual=confirm(detail+'\n\nSi ya eliminaste MANUALMENTE todas las publicaciones indicadas en Meta y comprobaste que no existen, pulsa Aceptar para registrar esa confirmación y reiniciar. Si todavía existen, pulsa Cancelar.');
   if(manual)result=await call(result.data.errors.map(e=>e.platform));
  }
  if(!result.ok)throw Error(result.data.error||'Eliminación no confirmada.');
  state.campaigns=state.campaigns.filter(x=>legacy||x.id!==id);state.fbPhotoLogs.delete(id);state.resetSelection.delete((legacy?'legacy:':'campaign:')+id);
  if(state.activeProduct?.id===c.product_id)resetCampaignDraft(state.activeProduct,'Sin crear flyer. Puedes comenzar desde cero.');
  await refreshCampaigns();
  if(state.activeProduct?.id===c.product_id)resetCampaignDraft(state.activeProduct,'Sin crear flyer. Puedes comenzar desde cero.');setMessage('Reinicio completado. El producto está nuevamente en Pendientes, sin flyer activo.');
  return true;
 }catch(e){setMessage('No se pudo completar: '+e.message,true);return false;}
 finally{state.busy=false;updateButtons();renderHistory();}
}
function resetCampaignDraft(p,message='Nuevo borrador. Puedes generar un flyer para comenzar.') {
  if(!p)return;
  state.uploadedSlides.forEach(x=>{if(x.previewUrl?.startsWith('blob:'))URL.revokeObjectURL(x.previewUrl);});
  state.uploadedSlides=[];
  state.activeCampaign=null;state.items=[];state.selectedItems=new Set([p.id]);state.photoChoices=new Map();state.photoSelection=null;
  state.imageDirty=false;state.metaDirty=false;$('aiCampaignNoPrice').checked=false;
  setPreview(null);$('aiCampaignCaption').value=productCaption(p);
  $('aiCampaignImageState').textContent=message;
  renderCarouselOptions();renderProductList();renderHistory();updateCounts();updateButtons();
}
async function startOver() {
  const p=state.activeProduct;if(!p||state.busy)return;
  const c=state.activeCampaign;
  if(!c){const legacy=state.legacyQueue.get(p.id);if(legacy&&(legacy.approved_at||legacy.facebook_status!=='pending'||legacy.instagram_status!=='pending')){await resetPublication(legacy,true);return;}}
  if(c){
    const ok=await resetPublication(c);if(!ok)return;return;
  }
  resetCampaignDraft(p,'Nueva versión lista. Genera un flyer para comenzar.');
  setMessage('Nuevo borrador listo.');
}
let progressTimer=null,progressStarted=0,progressActivity=0,progressPercent=0,progressRunning=false;
function startPublishProgress(channel){
 clearInterval(progressTimer);progressStarted=progressActivity=Date.now();progressPercent=0;progressRunning=true;
 $('aiPublishProgress').hidden=false;$('aiPublishProgressTitle').textContent='Publicando · '+channel;
 updatePublishProgress(2,'Validando campaña y preparando archivos');
 progressTimer=setInterval(renderPublishClock,1000);
}
function renderPublishClock(){
 const elapsed=Math.floor((Date.now()-progressStarted)/1000),idle=Math.floor((Date.now()-progressActivity)/1000);
 const time=n=>Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
 $('aiPublishClock').textContent='Tiempo transcurrido: '+time(elapsed)+(progressRunning?' · '+(idle>=60?'Sin respuesta reciente ('+time(idle)+'). No repitas el envío todavía.':'Última actividad hace '+idle+' s'):' · Proceso finalizado');
}
function updatePublishProgress(percent,stage){
 progressActivity=Date.now();progressPercent=Math.max(progressPercent,Math.min(100,percent));
 $('aiPublishBar').value=progressPercent;$('aiPublishPercent').textContent=progressPercent+'%';$('aiPublishStage').textContent=stage;renderPublishClock();
}
function finishPublishProgress(ok,stage){
 progressRunning=false;clearInterval(progressTimer);progressTimer=null;
 updatePublishProgress(ok?100:progressPercent,stage);
}
async function prepareCarouselMedia(campaign) {
  let items=state.items;
  if(!items.length){
    const {data,error}=await db.from('jimport_ai_campaign_items').select('*').eq('campaign_id',campaign.id).order('position');
    if(error)throw error;
    items=data||[];state.items=items;
  }
  if(!items.length)throw Error('Esta campaña no tiene productos guardados para construir el carrusel.');
  const unique=getCarouselSlides({forPublish:true,campaign,items}).slice(0,10);
  if(!unique.length)throw Error('No hay fotografías disponibles.');
  if(unique.some(x=>x.pending))throw Error('Importa y guarda el flyer principal antes de publicar.');
  const media=[];
  for(let i=0;i<unique.length;i++){
    const item=unique[i];
    if(progressRunning)updatePublishProgress(5+Math.floor(20*i/unique.length),'Preparando archivo '+(i+1)+' de '+unique.length);
    if(item.type==='video'){
      if(!item.url||!item.url.toLowerCase().includes('.mp4'))throw Error('Los videos del carrusel deben estar guardados como MP4.');
      media.push({type:'video',url:item.url});continue;
    }
    if(item.primary||item.storageReady){media.push({type:'image',url:item.url});continue;}
    const jpeg=await normalizeImage(await imagePng(item.url));
    const hash=await sha256(jpeg);
    const path='social-carousel/'+campaign.id+'/'+i+'-'+hash.slice(0,12)+'.jpg';
    const {error}=await db.storage.from(BUCKET).upload(path,jpeg,{contentType:'image/jpeg',upsert:true});
    if(error)throw Error('No se pudo guardar una diapositiva del carrusel: '+error.message);
    media.push({type:'image',url:db.storage.from(BUCKET).getPublicUrl(path).data.publicUrl});
  }
  if(progressRunning)updatePublishProgress(25,'Archivos preparados');
  return media;
}
async function publishFacebookPhotos(){
 const c=state.activeCampaign;if(!c||!isPrimaryVideo()||state.busy||state.imageDirty||state.metaDirty||!['approved','partially_published','published'].includes(c.status)||!['not_started','failed'].includes(fbPhotosStatus(c)))return;
 if(!confirm('¿Publicar hasta las primeras 5 fotos seleccionadas como carrusel de enlaces en Facebook, separado del video? No tiene costo publicitario.'))return;
 state.busy=true;updateButtons();startPublishProgress('Facebook · fotos');
 let attempted=false;
 try{
  const media=(await prepareCarouselMedia(c)).filter(x=>x.type==='image').slice(0,5);
  if(!media.length)throw Error('Selecciona al menos una fotografía.');
  const url=state.items.find(x=>x.product_id===c.product_id)?.product_url||state.activeProduct?.link||'';
  const suffix='Ver producto: '+url;
  const caption=withBusinessFooter($('aiCampaignCaption').value.trim()||c.caption||'',2200-suffix.length-2)+'\n\n'+suffix;
  const headers=await authHeaders();attempted=true;updatePublishProgress(35,'Enviando fotos a Facebook; esperando confirmación de Meta');
  const response=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'publish',platform:'Facebook',variant:'photos',format:'link-carousel',job:c.id,caption,media})});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw Error(payload.error||'Facebook no confirmó la publicación de fotos (HTTP '+response.status+').');
  state.fbPhotoLogs.set(c.id,{status:'published',external_id:payload.id});
  finishPublishProgress(true,'Facebook confirmó la publicación de fotos.');
  if(!payload.logged)setMessage('Fotos publicadas, pero falta confirmar el registro. No repitas el envío.',true);
  else setMessage('Fotografías publicadas en Facebook. ID: '+payload.id);
 }catch(e){finishPublishProgress(false,'Envío detenido: '+e.message);if(attempted)await loadFacebookPhotoLog(c);setMessage('Facebook · fotos: '+e.message,true);}
 finally{state.busy=false;renderHistory();updateButtons();}
}
async function recoverInstagram(){
 const c=state.activeCampaign;if(!c||c.instagram_status!=='uncertain'||state.busy)return;
 if(!confirm('Revisa primero tu perfil de Instagram. ¿Confirmas que la publicación de esta campaña NO aparece y que ya pasaron al menos 15 minutos? Esto habilita un nuevo intento, sin publicar nada ahora.'))return;
 state.busy=true;updateButtons();
 try{const response=await fetch('/api/marketing-ai',{method:'POST',headers:await authHeaders(),body:JSON.stringify({action:'recover-instagram',job:c.id,confirmedAbsent:true})});const payload=await response.json().catch(()=>({}));if(!response.ok)throw Error(payload.error||'Error HTTP '+response.status);await reloadCampaign(c.id);setMessage('Instagram listo para reintentar.');}catch(e){setMessage(e.message,true);}finally{state.busy=false;updateButtons();}
}
async function publishChannel(channel) {
  const c=state.activeCampaign;if(!c||!['approved','partially_published'].includes(c.status)||state.busy||!savedComposition(c)||state.imageDirty||state.metaDirty)return;
  const key=channel==='Facebook'?'facebook_status':'instagram_status';
  const idKey=channel==='Facebook'?'facebook_post_id':'instagram_post_id';
  const dateKey=channel==='Facebook'?'facebook_published_at':'instagram_published_at';
  if(c[key]==='published'){setMessage(channel+' ya está publicado.');return;}
  if(c[key]==='uncertain'){setMessage('El resultado de '+channel+' es incierto. Comprueba la red social antes de intentar otra publicación.',true);return;}
  if(!confirm(channel==='Facebook'&&isPrimaryVideo()?'¿Publicar el video principal en Facebook? Esta conexión no permite combinar video y fotos en una misma publicación; se publicará solo el video, sin gastos.':channel==='Facebook'?'¿Publicar hasta 5 fotos como carrusel de enlaces gratuito en Facebook?':'¿Publicar el carrusel del producto en '+channel+'? Se enviará ahora a la cuenta conectada.'))return;
  state.busy=true;updateButtons();startPublishProgress(channel);
  let apiAttempted=false,responseHandled=false;
  try{
    const editedCaption=withBusinessFooter($('aiCampaignCaption').value.trim()||c.caption||'');
    const {data:marked,error:markError}=await db.from('jimport_ai_campaigns').update({[key]:'publishing',caption:editedCaption,status:c.facebook_status==='published'||c.instagram_status==='published'?'partially_published':'approved',updated_at:new Date().toISOString()}).eq('id',c.id).in('status',['approved','partially_published']).in(key,['ready','failed','not_started']).select('id');
    if(markError||!marked?.length)throw markError||Error('El estado cambió. Actualiza el historial.');
    const carouselMedia=channel==='Facebook'&&isPrimaryVideo()?[{type:'video',url:imageUrl(c.image_path)}]:(await prepareCarouselMedia(c)).slice(0,channel==='Facebook'?5:10);
    const primaryItem=state.items.find(x=>x.product_id===c.product_id);
    const productUrl=primaryItem?.product_url||state.activeProduct?.link||'';
    const landingUrl=campaignUrl(c.id);
    const suffix=channel==='Instagram'?'Más información en JIMPORT Ecuador: '+productUrl:'Ver producto: '+productUrl;
    const rawCaption=withBusinessFooter($('aiCampaignCaption').value.trim()||c.caption||'');
    const caption=withBusinessFooter(rawCaption,2200-suffix.length-2)+'\n\n'+suffix;
    const headers=await authHeaders();
    apiAttempted=true;updatePublishProgress(35,'Enviando archivos a Meta; esperando respuesta');
    let api=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({
      action:'publish',platform:channel,job:c.id,caption,media:carouselMedia,format:channel==='Facebook'&&!isPrimaryVideo()?'link-carousel':undefined
    })});
    let payload=await api.json().catch(()=>({}));
    const deadline=Date.now()+8*60*1000;
    while(api.ok&&payload.processing){
      if(Date.now()>deadline)throw Error('Meta sigue procesando. Verifica Instagram antes de reintentar.');
      const total=Number(payload.totalCount)||carouselMedia.length,ready=Number(payload.readyCount)||0;
      updatePublishProgress(payload.stage==='carrusel'?85:40+Math.floor(35*ready/Math.max(1,total)),payload.stage==='carrusel'?'Archivos listos · Meta está preparando el carrusel final':('Meta confirmó '+ready+' de '+total+' archivos. Procesamiento en curso.'));
      setMessage('Instagram está procesando '+(payload.stage==='carrusel'?'el carrusel':'las imágenes y el video')+'. Mantén Studio abierto.');
      await new Promise(resolve=>setTimeout(resolve,5000));
      api=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'instagram-continue',job:c.id,ticket:payload.ticket})});
      payload=await api.json().catch(()=>({}));
      if(!api.ok&&payload.retryable!==true)payload.uncertain=true;
    }
    if(!api.ok){
      const uncertain=payload.uncertain===true||api.status===409||api.status===504;
      const next=uncertain?'uncertain':'failed';
      await db.from('jimport_ai_campaigns').update({[key]:next,last_error:payload.error||'La plataforma no devolvió detalles (HTTP '+api.status+'). Comprueba el estado de Meta.',updated_at:new Date().toISOString()}).eq('id',c.id);
      responseHandled=true;
      throw Error((payload.error||'Error de publicación')+(uncertain?' Revisa '+channel+' antes de volver a intentarlo.':''));
    }
    if(!payload.id)throw Error('Meta no devolvió el ID de publicación. Verifica antes de reintentar.');
    updatePublishProgress(95,'Meta confirmó la publicación; guardando el registro');
    const update={
      [key]:'published',[idKey]:String(payload.id||''),[dateKey]:new Date().toISOString(),
      updated_at:new Date().toISOString(),last_error:null
    };
    const other=channel==='Facebook'?c.instagram_status:c.facebook_status;
    update.status=other==='published'?'published':'partially_published';
    const {data,error}=await db.from('jimport_ai_campaigns').update(update).eq('id',c.id).select('*').single();
    if(error)throw error;
    state.activeCampaign=data;state.campaigns=[data,...state.campaigns.filter(x=>x.id!==data.id)];
    finishPublishProgress(true,channel+' publicó correctamente.');
    setMessage(channel+' publicado y confirmado. ID: '+payload.id+'.');
    updateCounts();renderProductList();renderHistory();updateButtons();
  }catch(e){
    finishPublishProgress(false,'Envío detenido: '+e.message);
    if(!apiAttempted){
      await db.from('jimport_ai_campaigns').update({[key]:'failed',last_error:e.message,updated_at:new Date().toISOString()}).eq('id',c.id).eq(key,'publishing');
    }else if(!responseHandled){
      await db.from('jimport_ai_campaigns').update({[key]:'uncertain',last_error:'La respuesta de la plataforma no pudo confirmarse. Comprueba la publicación antes de reintentar.',updated_at:new Date().toISOString()}).eq('id',c.id).eq(key,'publishing');
    }
    setMessage('Publicación '+channel+': '+e.message,true);
    await reloadCampaign(c.id);
  }finally{state.busy=false;updateButtons();}
}
async function reloadCampaign(id) {
  const {data}=await db.from('jimport_ai_campaigns').select('*').eq('id',id).maybeSingle();
  if(data){state.activeCampaign=data;state.campaigns=[data,...state.campaigns.filter(x=>x.id!==data.id)];updateCounts();renderProductList();renderHistory();}
}
function resetCheckbox(c,legacy=false){const key=(legacy?'legacy:':'campaign:')+(legacy?c.product_id:c.id),label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=state.resetSelection.has(key);input.disabled=state.busy||c.facebook_status==='publishing'||c.instagram_status==='publishing';input.onchange=()=>{if(input.checked)state.resetSelection.set(key,{c,legacy});else state.resetSelection.delete(key);$('aiResetSelected').textContent='Volver a cero seleccionados ('+state.resetSelection.size+')';};label.append(input,document.createTextNode(' Seleccionar para reiniciar'));return label;}
function renderHistory() {
  const box=$('aiCampaignHistory');box.replaceChildren();$('aiResetSelected').textContent='Volver a cero seleccionados ('+state.resetSelection.size+')';
  const visibleCampaigns=state.campaigns.filter(c=>c.status!=='archived'||c.facebook_post_id||c.instagram_post_id||['published','uncertain','publishing'].some(x=>[c.facebook_status,c.instagram_status,fbPhotosStatus(c)].includes(x)));
  if(!visibleCampaigns.length&&!state.legacyQueue.size){const p=document.createElement('p');p.className='muted';p.textContent='Todavía no hay campañas activas. Los productos aparecerán aquí después de guardar su primer flyer.';box.append(p);return;}
  for(const c of visibleCampaigns.slice(0,80)){
    const p=productById(c.product_id),row=document.createElement('div');row.className='ai-history-item';
    const img=document.createElement(isVideoPath(c.image_path)?'video':'img');img.src=imageUrl(c.image_path);if(isVideoPath(c.image_path)){img.muted=true;img.preload='metadata';img.playsInline=true;img.style.maxWidth='90px';}else{img.alt='Flyer '+c.title;img.loading='lazy';}
    const info=document.createElement('div');const title=document.createElement('strong');title.textContent=p?.title||c.title;
    const date=document.createElement('small');date.textContent=new Date(c.created_at).toLocaleString('es-EC')+' · '+statusNames[c.status];
    const link=document.createElement('small');link.textContent=c.status==='archived'?'Publicación anterior pendiente de eliminar':c.status==='generated'?'En revisión':campaignUrl(c.id);
    info.append(title,date,link);
    const channels=document.createElement('div');channels.className='ai-history-channels';
    for(const [name,status] of [['Facebook'+(isVideoPath(c.image_path)?' · video':''),c.facebook_status],...(isVideoPath(c.image_path)?[['Facebook · fotos',fbPhotosStatus(c)]]:[]),['Instagram',c.instagram_status]]){
      const line=document.createElement('span');line.textContent=name+': '+channelLabel(status);line.className=statusClass(status);channels.append(line);
    }
    const actions=document.createElement('div');actions.className='ai-history-actions';
    const open=document.createElement('button');open.type='button';open.textContent='Abrir campaña';open.onclick=()=>selectProduct(c.product_id,true,c.id);
    const restart=document.createElement('button');restart.type='button';restart.className='restart';restart.textContent='Volver a cero';restart.disabled=c.facebook_status==='publishing'||c.instagram_status==='publishing';restart.onclick=()=>resetPublication(c);
    actions.append(open,restart);
    if(c.status!=='archived'){
      const remove=document.createElement('button');remove.type='button';remove.className='remove';remove.textContent='Eliminar y reiniciar';remove.disabled=c.facebook_status==='publishing'||c.instagram_status==='publishing';remove.onclick=()=>resetPublication(c);actions.append(remove);
    }
    info.append(actions);info.append(resetCheckbox(c));row.append(img,info,channels);box.append(row);
  }
  for(const [productId,legacy] of state.legacyQueue){
    if(state.campaigns.some(c=>c.product_id===productId&&c.status!=='archived'))continue;
    if(!legacy.approved_at&&legacy.facebook_status==='pending'&&legacy.instagram_status==='pending')continue;
    const p=productById(productId);if(!p)continue;
    const row=document.createElement('div');row.className='ai-history-item';
    const img=document.createElement('img');img.src=p.image_link;img.alt=p.title;
    const info=document.createElement('div');const title=document.createElement('strong');title.textContent=p.title;
    const date=document.createElement('small');date.textContent='Registro anterior · '+(legacy.approved_at?new Date(legacy.approved_at).toLocaleDateString('es-EC'):'sin fecha');
    const note=document.createElement('small');note.textContent='Publicación gestionada por la cola social existente.';
    info.append(title,date,note);
    const channels=document.createElement('div');channels.className='ai-history-channels';
    for(const [name,status] of [['Facebook',legacy.facebook_status],['Instagram',legacy.instagram_status]]){const line=document.createElement('span');line.textContent=name+': '+channelLabel(status);line.className=statusClass(status);channels.append(line);}
    const reset=document.createElement('button');reset.type='button';reset.className='remove';reset.textContent='Eliminar y volver a cero';reset.disabled=state.busy||legacy.facebook_status==='publishing'||legacy.instagram_status==='publishing';reset.onclick=()=>resetPublication(legacy,true);info.append(reset,resetCheckbox(legacy,true));
    row.append(img,info,channels);box.append(row);
  }
}
function metaDiagnosticSummary(data){
  const d=data?.diagnostics||{},parts=[];
  if(data?.networks)parts.push('Facebook: '+(data.networks.Facebook?'conectado':'pendiente'),'Instagram: '+(data.networks.Instagram?'conectado':'pendiente'));
  if(data?.account)parts.push('Página: '+data.account);
  if(d.appId)parts.push('App ID: '+d.appId);
  if(d.domain)parts.push('Dominio: '+d.domain);
  if(d.redirectUri)parts.push('URI de retorno: '+d.redirectUri);
  if(d.graphVersion)parts.push('Graph API: '+d.graphVersion);
  if(Array.isArray(d.missing)&&d.missing.length)parts.push('Faltan variables en Vercel: '+d.missing.join(', '));
  else if(d.ready)parts.push('Variables privadas completas.');
  if(data?.connectionStoreReady===false)parts.push(data.connectionStoreError||'No se pudo leer la conexión guardada en Supabase.');
  const appCheck=data?.appCredentialCheck;
  if(appCheck?.status==='verified')parts.push('Credenciales App ID + App Secret verificadas por Meta.');
  else if(appCheck?.status==='failed')parts.push('Credenciales de la app rechazadas: '+(appCheck.message||'Meta no aceptó el App ID y App Secret.')+(appCheck.code?' Código Meta: '+appCheck.code+'.':'')+(appCheck.trace?' Referencia: '+appCheck.trace+'.':''));
  const params=new URLSearchParams(location.search),result=params.get('meta'),reason=params.get('reason'),detail=params.get('detail'),trace=params.get('trace');
  const callbackMessages={connected:'Autorización de Facebook e Instagram completada.',facebook_connected:'Facebook conectado. Falta vincular una cuenta profesional de Instagram a la página.',cancelled:'Se canceló la autorización de Meta.',error:'Meta no pudo completar la autorización.'};
  if(result&&callbackMessages[result])parts.push(callbackMessages[result]+(reason?' Código: '+reason+'.':''));
  if(detail)parts.push('Respuesta de Meta: '+detail);
  if(trace)parts.push('Referencia de diagnóstico Meta: '+trace);
  return parts.join(' · ')||'Meta todavía no tiene un diagnóstico disponible.';
}
async function checkMeta() {
  try{
    const headers=await authHeaders();
    const r=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'status'})});
    const data=await r.json().catch(()=>({}));
    if(!r.ok)throw Error(data.error||metaDiagnosticSummary(data));
    setMessage(metaDiagnosticSummary(data),!!data.diagnostics?.missing?.length||data.connectionStoreReady===false||data.appCredentialCheck?.status==='failed');
  }catch(e){setMessage('No se pudo comprobar Meta: '+e.message,true);}
}
async function copyCampaignLink() {
  const link=$('aiCampaignPublicLink').value;if(!link)return;
  try{await navigator.clipboard.writeText(link);setMessage('Enlace del carrusel copiado.');}
  catch{ $('aiCampaignPublicLink').focus();$('aiCampaignPublicLink').select();setMessage('Selecciona y copia el enlace.');}
}
function setBusyFile(v){state.busy=v;updateButtons();}
async function importPrimaryVideo(file){
  if(!file||!state.activeProduct||state.busy)return;
  if((file.type!=='video/mp4'&&!/\.mp4$/i.test(file.name))||!file.size||file.size>50*1024*1024){const msg='Selecciona un MP4 válido de hasta 50 MB.';setMessage(msg,true);$('aiCopyStatus').textContent=msg;return;}
  const product=state.activeProduct.id;const status=$('aiCopyStatus');setBusyFile(true);status.textContent='Verificando video…';try{const blob=file.type==='video/mp4'?file:new Blob([file],{type:'video/mp4'});const duration=await getVideoDuration(blob);if(!Number.isFinite(duration)||duration<3||duration>180)throw Error('El video debe durar entre 3 y 180 segundos.');if(state.activeProduct?.id!==product)return;setPreview(blob);$('aiCampaignNoPrice').checked=false;status.textContent='100% · Video seleccionado. Guarda para subirlo al almacenamiento.';setMessage('Video principal seleccionado. Se conserva el archivo original y su audio.');}catch(e){status.textContent='Error: '+e.message+' Puedes volver a seleccionar el video.';setMessage(e.message,true);}finally{setBusyFile(false);}
}
function importFile(file) {
  if(!file||!state.activeProduct||state.busy)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024){setMessage('Elige JPG, PNG o WebP de hasta 20 MB.',true);return;}
  setPreview(file);$('aiCampaignNoPrice').checked=false;
  setMessage('Imagen importada. Revisa el resultado, el logo y que no aparezcan precios.');
}

async function downloadReference(url,name) {
  try{
    const response=await fetch(url,{mode:'cors',cache:'no-store'});
    if(!response.ok)throw Error('No se pudo descargar el archivo.');
    const blob=await response.blob();
    const objectUrl=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=objectUrl;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(objectUrl),15000);
    setMessage('Archivo de referencia descargado: '+name);
  }catch(e){setMessage('No se pudo descargar la referencia: '+e.message+'. Puedes usar las descargas de Creative Studio.',true);}
}
async function checkMetaStatus() {
  $('aiCampaignMetaStatus').textContent='Consultando conexión de Meta…';
  try{
    const headers=await authHeaders();
    const response=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'status'})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw Error(data.error||'No se pudo consultar Meta.');
    $('aiCampaignMetaStatus').textContent=metaDiagnosticSummary(data);
  }catch(e){$('aiCampaignMetaStatus').textContent='No se pudo comprobar la conexión: '+e.message;}
}
async function connectMetaAccount() {
  const button=$('aiCampaignConnectMeta');button.disabled=true;
  try{
    const headers=await authHeaders();
    const response=await fetch('/api/marketing-ai',{method:'POST',headers,body:JSON.stringify({action:'connect-meta'})});
    const data=await response.json().catch(()=>({}));
    if(!response.ok||!data.url)throw Error([data.error,metaDiagnosticSummary(data)].filter(Boolean).join(' · ')||'No se pudo iniciar la conexión.');
    location.href=data.url;
  }catch(e){$('aiCampaignMetaStatus').textContent='Conexión Meta pendiente: '+e.message;button.disabled=false;}
}

function proButtons(){
 const ready=!!state.activeProduct&&!state.busy;
 for(const id of ['proCheck'])$(id).disabled=!ready;
 $('proTrim').disabled=!ready||!isPrimaryVideo();
 $('proRefresh').disabled=state.busy;
 let recovery=$('proRecoverFacebookPhotos');
 if(!recovery){recovery=document.createElement('button');recovery.id='proRecoverFacebookPhotos';recovery.type='button';recovery.textContent='Desbloquear carrusel de Facebook';$('proRefresh').after(recovery);recovery.onclick=async()=>{
 const c=state.activeCampaign;if(!c||state.busy||!['uncertain','failed'].includes(fbPhotosStatus(c)))return;
 if(!confirm('Revisa la página de Facebook. ¿Confirmas que estas fotos NO se publicaron y que pasaron al menos 15 minutos desde el intento? No se publicará nada ahora.'))return;
 state.busy=true;updateButtons();
 try{const response=await fetch('/api/marketing-ai',{method:'POST',headers:await authHeaders(),body:JSON.stringify({action:'recover-facebook-photos',job:c.id,confirmedAbsent:true})});const payload=await response.json().catch(()=>({}));if(!response.ok)throw Error(payload.error||'Error HTTP '+response.status);state.fbPhotoLogs.set(c.id,null);renderHistory();$('proCheckStatus').textContent='Carrusel desbloqueado. Ya puedes publicar las fotos.';setMessage('Carrusel de Facebook listo para reintentar.');}catch(e){$('proCheckStatus').textContent='No se pudo desbloquear: '+e.message;setMessage(e.message,true);}finally{state.busy=false;updateButtons();}
 };}
 recovery.hidden=!['uncertain','failed'].includes(fbPhotosStatus(state.activeCampaign));recovery.disabled=state.busy;

}
function proDashboard(){
 const latest=state.products.map(p=>state.campaigns.find(c=>c.product_id===p.id&&c.status!=='archived')||state.legacyQueue.get(p.id)||{});
 const values=[['Facebook publicado',latest.filter(c=>c.facebook_status==='published').length],['Instagram publicado',latest.filter(c=>c.instagram_status==='published').length],['Ambas redes',latest.filter(c=>c.facebook_status==='published'&&c.instagram_status==='published').length],['Revisar errores',latest.filter(c=>['failed','uncertain'].some(x=>[c.facebook_status,c.instagram_status].includes(x))).length]];
 $('proStats').replaceChildren(...values.map(([label,n])=>{const d=document.createElement('div');d.className='progress-tile';const strong=document.createElement('strong'),small=document.createElement('small');strong.textContent=n;small.textContent=label;d.append(strong,small);return d;}));
 const bank=$('proBank');bank.replaceChildren();const entries=state.campaigns.filter(c=>c.image_path&&c.status!=='archived').slice(0,80);
 if(!entries.length)bank.textContent='Todavía no hay archivos guardados.';
 for(const c of entries){const line=document.createElement('div');line.className='actions';const label=document.createElement('span');label.textContent=c.title+' · '+(isVideoPath(c.image_path)?'Video':'Flyer')+' · '+new Date(c.created_at).toLocaleDateString('es-EC');const download=document.createElement('button');download.textContent='Descargar';download.onclick=()=>downloadReference(imageUrl(c.image_path),'JIMPORT-'+c.id+(isVideoPath(c.image_path)?'.mp4':'.jpg'));const reuse=document.createElement('button');reuse.textContent='Reutilizar';reuse.onclick=async()=>{if(state.busy||!state.activeProduct||state.activeProduct.id!==c.product_id){setMessage('Selecciona primero el mismo producto del archivo.',true);return;}if(!confirm('¿Usar este archivo como portada de una nueva versión?'))return;try{const r=await fetch(imageUrl(c.image_path));if(!r.ok)throw Error('Archivo no disponible');const b=await r.blob();if(state.activeProduct?.id!==c.product_id||state.busy)return;setPreview(isVideoPath(c.image_path)?new Blob([b],{type:'video/mp4'}):b);$('aiCampaignNoPrice').checked=false;}catch(e){setMessage(e.message,true);}};line.append(label,download,reuse);bank.append(line);}
}
$('proRefresh').onclick=async()=>{if(state.busy)return;if(state.imageDirty||state.metaDirty){setMessage('Guarda los cambios antes de actualizar los estados.',true);return;}state.busy=true;updateButtons();try{await refreshCampaigns();setMessage('Estados actualizados. No se envió ninguna publicación.');}catch(e){setMessage(e.message,true);}finally{state.busy=false;updateButtons();}};
$('proCheck').onclick=async()=>{if(!state.activeProduct||state.busy)return;state.busy=true;updateButtons();const status=$('proCheckStatus');try{const slides=getCarouselSlides().slice(0,10);if(!slides.length)throw Error('Selecciona al menos una fotografía o video.');for(let i=0;i<slides.length;i++){const x=slides[i];status.textContent='Verificando archivo '+(i+1)+' de '+slides.length;if(x.type==='video'){const duration=await getVideoDuration(state.imageBlob);if(!Number.isFinite(duration)||duration<3||duration>180)throw Error('Video fuera de 3–180 segundos.');}else{const blob=await imagePng(x.url);const bitmap=await createImageBitmap(blob);if(!bitmap.width||!bitmap.height)throw Error('Imagen inválida');bitmap.close();}}status.textContent='Archivos legibles. Consultando Meta…';await checkMetaStatus();status.textContent='Archivos comprobados ('+slides.length+'). '+$('aiCampaignMetaStatus').textContent+' · Verifica y aprueba antes de publicar.';}catch(e){status.textContent='Revisión: '+e.message;}finally{state.busy=false;updateButtons();}};
$('proTrim').onclick=async()=>{if(!isPrimaryVideo()||state.busy)return;const status=$('proEditStatus'),v=document.createElement('video');const source=state.imageBlob,url=URL.createObjectURL(source);let stream,rec, timer;state.busy=true;updateButtons();try{const mime=['video/mp4;codecs=avc1,mp4a.40.2','video/mp4'].find(x=>window.MediaRecorder&&MediaRecorder.isTypeSupported(x));if(!mime||!v.captureStream)throw Error('Este navegador no admite recorte MP4 con audio. Prueba Chrome o Edge actualizado.');v.preload='auto';v.playsInline=true;v.src=url;await new Promise((resolve,reject)=>{v.onloadeddata=resolve;v.onerror=()=>reject(Error('Video ilegible'));setTimeout(()=>reject(Error('Tiempo de carga agotado')),15000);});const a=Number($('proStart').value),b=Number($('proEnd').value);if(!Number.isFinite(a)||!Number.isFinite(b)||a<0||b>v.duration||b-a<3||b-a>60)throw Error('Selecciona un intervalo válido de 3 a 60 segundos dentro del video.');v.currentTime=a;await new Promise((resolve,reject)=>{if(!v.seeking)return resolve();v.onseeked=resolve;setTimeout(()=>reject(Error('No se pudo posicionar el video')),10000);});stream=v.captureStream();if(!stream.getVideoTracks().length)throw Error('No se pudo capturar el video.');const parts=[];rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:12000000,audioBitsPerSecond:192000});const result=new Promise((resolve,reject)=>{rec.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};rec.onstop=()=>resolve(new Blob(parts,{type:'video/mp4'}));rec.onerror=()=>reject(Error('Error de exportación'));});rec.start();await v.play();timer=setInterval(()=>{status.textContent='Recortando: '+Math.min(99,Math.round((v.currentTime-a)/(b-a)*100))+'%';if(v.currentTime>=b||v.ended){clearInterval(timer);if(rec.state!=='inactive')rec.stop();v.pause();}},50);const blob=await Promise.race([result,new Promise((_,reject)=>setTimeout(()=>reject(Error('El recorte excedió el tiempo de espera.')),75000))]);if(!blob.size||blob.size>50*1024*1024)throw Error('El resultado vacío o superior a 50 MB no se aplicó.');const duration=await getVideoDuration(blob);if(!Number.isFinite(duration)||duration<3||duration>60)throw Error('El MP4 resultante no cumple la duración admitida.');setPreview(blob);$('aiCampaignNoPrice').checked=false;status.textContent='Recorte listo. Revisa el video y su audio antes de guardar.';}catch(e){status.textContent=e.message;}finally{clearInterval(timer);v.pause();if(rec&&rec.state!=='inactive')rec.stop();stream?.getTracks().forEach(t=>t.stop());URL.revokeObjectURL(url);state.busy=false;updateButtons();}};


let marketProductKey='';
function renderMarketplace(){
 const p=state.activeProduct,fields=$('marketFields');if(!fields)return;
 fields.hidden=!p;if(!p){marketProductKey='';$('marketStatus').textContent='Selecciona un producto.';return;}
 const key=JSON.stringify([p.id,p.title,p.price,p.description,p.product_type,p.link,photoOptions(p)]);
 if(key===marketProductKey)return;marketProductKey=key;
 const title=String(p.title||'').replace(/\s+/g,' ').trim();
 $('marketTitle').value=title;
 const price=Number(String(p.price||'').replace(/\s*USD$/i,'').trim());
 $('marketPrice').value=Number.isFinite(price)&&price>0?price.toFixed(2):'';
 $('marketCategory').value=p.product_type||'Electrónica';
 $('marketLink').value=p.link;
 const desc=String(p.description||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/gi,' ').replace(/#{1,6}\s*/g,' ').replace(/\*\*/g,'').replace(/\s+/g,' ').trim();
 $('marketDescription').value=[title,desc&&desc!==title?desc:'', '📍 JIMPORT Ecuador · Latacunga, calle 10 de Agosto y Paraguay.','📲 WhatsApp: 099 264 9832','🚚 Envíos a todo Ecuador.','🌐 Más detalles: '+p.link].filter(Boolean).join('\n\n');
 const photos=$('marketPhotos');photos.replaceChildren();
 photoOptions(p).forEach((url,i)=>{
  const card=document.createElement('div');card.style.cssText='width:142px;display:grid;gap:6px';
  const img=document.createElement('img');img.src=url;img.alt='Foto '+(i+1);img.loading='lazy';img.style.cssText='width:100%;height:132px;object-fit:contain;background:white;border-radius:8px';
  const btn=document.createElement('button');btn.type='button';btn.textContent='Descargar';btn.onclick=async()=>{
   btn.disabled=true;const status=$('marketStatus');try{
    const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);const blob=await r.blob();
    if(!blob.type.startsWith('image/')||!blob.size)throw Error('Archivo no válido');
    const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/avif':'avif','image/gif':'gif'})[blob.type]||'img';
    const local=URL.createObjectURL(blob),a=document.createElement('a');a.href=local;a.download='JIMPORT-'+p.id+'-'+(i+1)+'.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(local),15000);status.textContent='Fotografía '+(i+1)+' descargada.';
   }catch(e){status.textContent='No se pudo descargar la fotografía. Abre la foto original para guardarla.';}finally{btn.disabled=false;}
  };
  const original=document.createElement('a');original.href=url;original.target='_blank';original.rel='noopener noreferrer';original.textContent='Ver original';
  card.append(img,btn,original);photos.append(card);
 });
 $('marketStatus').textContent='Ficha preparada. Revisa precio, estado y categoría antes de publicar.';
}
$('marketPanel').addEventListener('click',async e=>{
 const btn=e.target.closest('[data-market-copy]');if(!btn)return;const field=$(btn.dataset.marketCopy),status=$('marketStatus');
 if(!field.value.trim()){status.textContent='No hay información para copiar.';return;}
 try{await navigator.clipboard.writeText(field.value);status.textContent='✓ Copiado: '+btn.textContent.replace('Copiar ','');}catch{field.focus();field.select();status.textContent='No se pudo copiar automáticamente. Usa Ctrl+C sobre el campo seleccionado.';}
});

$('aiCampaignCheckMeta').addEventListener('click',checkMetaStatus);
$('aiCampaignConnectMeta').addEventListener('click',connectMetaAccount);
$('aiCampaignProduct').addEventListener('change',e=>selectProduct(e.target.value));
$('aiCampaignSearch').addEventListener('input',renderProductList);
$('aiCampaignFilter').addEventListener('change',renderProductList);
$('aiCarouselSearch').addEventListener('input',renderCarouselOptions);
$('aiCampaignGenerate').addEventListener('click',copyPrompt);
$('aiCampaignCopyPrompt').addEventListener('click',copyPromptOnly);
$('aiCampaignCopyProductImage').addEventListener('click',copyProductImage);
$('aiCampaignCopyLogo').addEventListener('click',copyLogoImage);
$('aiPrimaryVideoUpload').addEventListener('click',()=>$('aiPrimaryVideoFile').click());
$('aiPrimaryVideoFile').addEventListener('change',e=>{importPrimaryVideo(e.target.files?.[0]);e.target.value='';});
$('aiCarouselUpload').addEventListener('click',()=>$('aiCarouselMediaFile').click());
$('aiCarouselMediaFile').addEventListener('change',e=>{handleCarouselMediaFiles(e.target.files);e.target.value='';});
$('aiCampaignChoose').addEventListener('click',()=>$('aiCampaignFile').click());
$('aiCampaignFile').addEventListener('change',e=>{importFile(e.target.files?.[0]);e.target.value='';});
$('aiCampaignStartOver').addEventListener('click',()=>startOver());
$('aiResetSelected').addEventListener('click',async()=>{const selected=[...state.resetSelection.entries()];if(state.busy||!selected.length)return;if(!confirm('¿Eliminar y reiniciar '+selected.length+' registros seleccionados?'))return;let count=0;for(const [key,{c,legacy}] of selected){if(await resetPublication(c,legacy,true)){state.resetSelection.delete(key);count++;}}renderHistory();setMessage('Reiniciados '+count+' de '+selected.length+' registros. Los no confirmados permanecen en el historial.',count!==selected.length);});
$('aiCampaignClear').addEventListener('click',()=>{setPreview(null);$('aiCampaignNoPrice').checked=false;setMessage('Flyer retirado. Puedes importar otro o empezar una nueva versión.');});
$('aiCaptionRegenerate').addEventListener('click',()=>{if(state.activeProduct&&confirm('¿Sustituir el texto actual por una descripción profesional?')){$('aiCampaignCaption').value=productCaption(state.activeProduct);state.metaDirty=true;updateButtons();}});
$('aiCampaignCaption').addEventListener('input',()=>{state.metaDirty=true;updateButtons();});
$('aiCampaignSave').addEventListener('click',saveCampaign);
$('aiCampaignApprove').addEventListener('click',approveCampaign);
$('aiCampaignNoPrice').addEventListener('change',updateButtons);
$('aiCampaignPublishFB').addEventListener('click',()=>publishChannel('Facebook'));
$('aiCampaignPublishFBPhotos').addEventListener('click',publishFacebookPhotos);
$('aiCampaignPublishIG').addEventListener('click',()=>publishChannel('Instagram'));
$('aiCampaignRecoverIG').addEventListener('click',recoverInstagram);
$('aiCampaignRefresh').addEventListener('click',()=>refreshCampaigns().catch(e=>setMessage('No se pudo actualizar: '+e.message,true)));
$('aiCampaignProductList').addEventListener('click',()=>{});
$('aiCampaignFilter').addEventListener('change',renderProductList);


function installManualAlternative(){
 const panel=document.createElement('details');panel.className='step';panel.style.marginTop='16px';
 panel.innerHTML='<summary><strong>ALTERNATIVA JIMPORT STUDIO · Publicación manual</strong></summary><p class="muted">Copia el texto y las imágenes o descarga los archivos originales para subirlos a Facebook e Instagram. No requiere autorización de la API.</p><div class="actions"><button type="button" data-manual="caption">Copiar descripción</button><button type="button" data-manual="link">Copiar enlace</button><button type="button" data-manual="refresh">Ver archivos seleccionados</button><a href="https://business.facebook.com/" target="_blank" rel="noopener">Abrir Facebook / Meta Business Suite ↗</a><a href="https://www.instagram.com/" target="_blank" rel="noopener">Abrir Instagram ↗</a></div><p role="status" aria-live="polite" data-manual-status></p><div class="ai-carousel-publication-preview" data-manual-assets></div><p class="muted">Para carruseles y videos, descarga los archivos y selecciónalos al crear la publicación. Pegar imágenes depende del navegador y de la red social.</p>';
 const anchor=$('aiCampaignPublishIG').closest('.actions');anchor.after(panel);
 const status=panel.querySelector('[data-manual-status]'), assets=panel.querySelector('[data-manual-assets]');
 const say=t=>status.textContent=t;
 async function getBlob(item){if(item.blob)return item.blob;try{const res=await fetch(item.url);if(!res.ok)throw Error('Archivo no disponible');return await res.blob();}catch(e){if(item.type==='video')throw e;return await imagePng(item.url);}}
 function render(){
 assets.replaceChildren();const items=[];
 if(state.imageBlob&&state.imageObjectUrl)items.push({url:state.imageObjectUrl,blob:state.imageBlob,type:isPrimaryVideo()?'video':'image',name:'Portada'});
 for(const url of selectedCatalogPhotos().slice(0,10-(items.length?1:0)))items.push({url,type:'image',name:'Foto '+(items.length+1)});
 for(const slide of state.uploadedSlides||[]){const url=slide.previewUrl||slide.url;if(url)items.push({url,blob:slide.file,type:slide.type,name:slide.name||'Archivo propio'});}
 if(!items.length){assets.textContent='Selecciona un producto o importa contenido.';return;}
 for(const item of items){const card=document.createElement('div');card.className='ai-publication-slide';const media=document.createElement(item.type==='video'?'video':'img');media.src=item.url;if(item.type==='video'){media.controls=true;media.preload='metadata';}else media.alt=item.name;card.append(media);
 const title=document.createElement('strong');title.textContent=item.name;card.append(title);
 if(item.type!=='video'){const copy=document.createElement('button');copy.type='button';copy.textContent='Copiar imagen';copy.onclick=async()=>{try{if(!navigator.clipboard?.write||!window.ClipboardItem)throw Error('Portapapeles no compatible');await navigator.clipboard.write([new ClipboardItem({'image/png':imagePng(item.url)})]);say('Imagen copiada. Pega donde la plataforma lo permita.');}catch(e){say('No se pudo copiar. Usa Descargar imagen.');}};card.append(copy);}
 const download=document.createElement('button');download.type='button';download.textContent=item.type==='video'?'Descargar video HD':'Descargar imagen';download.onclick=async()=>{try{const blob=await getBlob(item);const ext=({'video/mp4':'mp4','video/webm':'webm','image/png':'png','image/jpeg':'jpg','image/webp':'webp'})[blob.type]||'bin';const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='JIMPORT-'+item.name.replace(/[^a-zA-Z0-9_-]/g,'-').replace(/-?(mp4|jpg|png|webp)$/i,'')+'.'+ext;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);say('Descarga iniciada.');}catch(e){say('No se pudo descargar: '+e.message);}};card.append(download);assets.append(card);}
 }
 panel.addEventListener('toggle',()=>{if(panel.open)render();});
 panel.querySelector('[data-manual="refresh"]').onclick=render;
 for(const key of ['caption','link'])panel.querySelector('[data-manual="'+key+'"]').onclick=async()=>{const field=$(key==='caption'?'aiCampaignCaption':'aiCampaignPublicLink');const value=key==='caption'?withBusinessFooter(field.value.trim()):field.value.trim();if(!field.value.trim()){say('Todavía no hay contenido para copiar.');return;}try{await navigator.clipboard.writeText(value);say('Copiado.');}catch(e){field.focus();field.select();say('Usa Ctrl+C para copiar el campo seleccionado.');}};
 const preview=$('aiCarouselPublicationPreview');if(preview)new MutationObserver(()=>{if(panel.open)render();}).observe(preview,{childList:true});
}
installManualAlternative();

// Daily creative drafts. Independent of the manual editor and publishing queue.
async function dailyStudio(){
 const panel=document.createElement('section');
 panel.className='step';
 panel.innerHTML='<div class="eyebrow">JIMPORT · CAMPAÑA DEL DÍA</div><h3>Creación automática</h3><p role="status"></p><div style="display:flex;flex-wrap:wrap;gap:18px"><div style="flex:1 1 210px;max-width:300px"></div><div style="flex:2 1 270px;min-width:0"><div class="actions"></div><textarea readonly aria-label="Textos para redes" rows="11" style="width:100%;margin-top:12px"></textarea></div></div>';
 root.prepend(panel);
 const note=panel.querySelector('p'),links=panel.querySelector('.actions'),copy=panel.querySelector('textarea'),preview=panel.querySelector('h3+p+div>div');
 const day=Math.floor((Date.now()-5*3600000)/86400000);
 const recent=new Set(state.campaigns.filter(c=>Date.now()-Date.parse(c.created_at)<7*86400000).map(c=>String(c.product_id)));
 const all=state.products.filter(p=>p.title&&p.link&&p.image_link&&p.availability==='in stock').sort((a,b)=>String(a.id).localeCompare(String(b.id)));
 const fresh=all.filter(p=>!recent.has(String(p.id)));
 const pool=fresh.length?fresh:all;
 if(!pool.length){note.textContent='No hay productos disponibles con foto.';return;}
 note.textContent='Seleccionando fotos del catálogo…';
 let p,photo,logo;
 try{logo=await animatedImage(logoUrl)}catch{}
 for(let n=0;n<Math.min(5,pool.length);n++){
   p=pool[(day+n)%pool.length];
   try{photo=await animatedImage(p.image_link);break}catch{}
 }
 if(!photo){note.textContent='No se pudieron cargar las fotos. El editor manual sigue disponible.';logo?.close();return}
 const name=String(p.title).trim(),contact='https://wa.me/593992649832?text='+encodeURIComponent('Hola JIMPORT, quiero consultar por '+name);
 const hook=/cargador|carga|power bank/i.test(name)?'¿Te falta batería?':/audio|micrófono|audífono/i.test(name)?'Que se escuche bien':/cable|hub|adaptador/i.test(name)?'Conecta tu equipo':['Mira este detalle','Tu próxima elección','Para tu día a día'][day%3];
 const caption=['INSTAGRAM',productCaption(p),'','FACEBOOK',hook+' Conoce '+name+'. Consulta disponibilidad y compatibilidad con JIMPORT Ecuador. '+p.link,'','TIKTOK / REELS',hook+' 👀 '+name+' ¿Con qué equipo lo usarías? #JIMPORT #Ecuador #Tecnología','','WHATSAPP',name+' · Mira los detalles: '+p.link+'\nEscríbenos: '+contact].join('\n');
 copy.value=caption;
 panel.querySelector('h3').textContent=name;
 function asset(blob,label,ext){
   if(!blob||!blob.size)throw Error('Archivo vacío');
   const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='JIMPORT-'+day+'-'+label+'.'+ext;a.textContent='↓ '+label;a.style.cssText='display:inline-block;padding:10px 14px;background:#11382f;color:#baffdf;border-radius:10px;margin:3px';links.append(a);return a.href
 }
 asset(new Blob([caption],{type:'text/plain;charset=utf-8'}),'Textos','txt');
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d');
 canvas.width=1080;
 function line(t,y,size,color,width=940){
   ctx.font='800 '+size+'px Arial, sans-serif';ctx.textAlign='center';ctx.fillStyle=color;ctx.fillText(t,540,y,width)
 }
 function paint(t=-1){
   const h=canvas.height,v=h===1920,top=v?355:225,bottom=h-(v?475:350);
   const grad=ctx.createLinearGradient(0,0,1080,h);grad.addColorStop(0,'#16122f');grad.addColorStop(1,'#462061');ctx.fillStyle=grad;ctx.fillRect(0,0,1080,h);
   const phase=t<0?0:Math.floor(t/4);
   line([hook,p.brand||'JIMPORT','¿Quieres saber más?'][phase%3],top-65,78,'#b6ffe0');
   ctx.fillStyle='white';ctx.beginPath();ctx.roundRect(60,top,960,bottom-top,54);ctx.fill();
   const pad=t<0?38:36+24*Math.cos(t*Math.PI/2);
   fitAnimated(ctx,photo,60+pad,top+pad,960-2*pad,bottom-top-2*pad);
   const words=name.split(/\s+/),rows=[''];
   for(const word of words){if(rows.at(-1).length+word.length>29&&rows.length<3&&rows.at(-1))rows.push('');rows[rows.length-1]=(rows.at(-1)+' '+word).trim()}
   rows.forEach((r,i)=>line(r,bottom+70+i*57,53,'white'));
   line('WhatsApp  ·  099 264 9832',bottom+255,52,'#b6ffe0');
   if(logo)fitAnimated(ctx,logo,395,top-218,290,90);else line('JIMPORT',top-145,47,'white');
   if(t>=0){ctx.fillStyle='#b6ffe0';ctx.fillRect(60,bottom+293,960*t/12,8)}
 }
 try{
   for(const h of [1350,1920]){
     canvas.height=h;paint();
     const url=asset(await new Promise(r=>canvas.toBlob(r,'image/jpeg',.93)),h===1350?'Flyer':'Historia','jpg');
     if(h===1350){const img=new Image();img.src=url;img.alt=name;img.style.cssText='width:100%;border-radius:14px';preview.append(img)}
   }
   note.textContent='Flyer, historia y textos listos. Creando video de 12 segundos…';
   const mime=['video/mp4;codecs=avc1.420034','video/mp4','video/webm;codecs=vp8','video/webm'].find(x=>MediaRecorder.isTypeSupported(x));
   if(!mime)throw Error('Formato incompatible');
   const stream=canvas.captureStream(24);
   try{
    const rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:4500000}),chunks=[];
    rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    await new Promise((resolve,reject)=>{
      let timer;rec.onerror=()=>{clearInterval(timer);reject(Error('Grabación interrumpida'))};rec.onstop=resolve;
      rec.start();const start=performance.now();
      timer=setInterval(()=>{const t=(performance.now()-start)/1000;if(t>=12||rec.state==='inactive'){clearInterval(timer);if(rec.state!=='inactive')rec.stop();return}paint(t)},1000/24)
    });
    const url=asset(new Blob(chunks,{type:mime}),'Video',mime.includes('mp4')?'mp4':'webm');
    const video=document.createElement('video');video.controls=true;video.playsInline=true;video.src=url;video.style.width='100%';preview.replaceChildren(video);
    note.textContent='Borradores listos · Video vertical sin audio, flyer, historia y textos. No se publicó nada.';
   }finally{stream.getTracks().forEach(track=>track.stop())}
 }catch(e){note.textContent='Generación parcial. Descarga los archivos disponibles. Para el video prueba con Chrome actualizado.'}
 finally{photo.close();logo?.close()}
}

(async()=>{
  proButtons();
  try{
    const {data,error}=await db.rpc('jimport_is_admin');
    if(error||!data){setMessage('Inicia sesión como administrador para usar el catálogo social.',true);return;}
    await refreshCampaigns();
    dailyStudio().catch(e=>console.warn('Campaña automática',e.message));
    setMessage('Catálogo social listo. Los productos salen de Pendientes cuando guardas su imagen generada.');
  }catch(e){
    setMessage('No se pudo iniciar el módulo: '+e.message+'. Ejecuta JIMPORT_AI_IMAGE_CATALOG.sql en Supabase.',true);
  }
})();
})();
